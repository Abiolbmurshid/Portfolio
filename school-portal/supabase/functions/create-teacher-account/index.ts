import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Only POST is allowed.' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
  const secretKey = secretKeys.default;
  const authorization = request.headers.get('Authorization');
  const publishableKey = request.headers.get('apikey');
  if (!supabaseUrl || !secretKey || !authorization || !publishableKey) {
    return json({ error: 'The secure teacher account service is not configured.' }, 500);
  }

  const callerClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await callerClient.auth.getUser();
  if (userError || !userData.user) return json({ error: 'Please sign in again as an admin.' }, 401);

  const adminClient = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: membership, error: membershipError } = await callerClient
    .from('admins')
    .select('user_id')
    .eq('user_id', userData.user.id)
    .maybeSingle();
  if (membershipError) {
    return json({ error: `Could not verify admin access: ${membershipError.message}` }, 403);
  }
  if (!membership) return json({ error: 'This signed-in account is not listed as a school admin.' }, 403);

  let input: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return json({ error: 'The request details are invalid.' }, 400);
    }
    input = parsed as Record<string, unknown>;
  } catch {
    return json({ error: 'The request could not be read.' }, 400);
  }

  const action = typeof input.action === 'string' ? input.action : 'create';
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const classLevel = typeof input.classLevel === 'string' ? input.classLevel : '';
  const teacherId = typeof input.teacherId === 'string' ? input.teacherId : '';
  const validClasses = ['JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3'];

  if (action === 'reset-password') {
    if (!teacherId) return json({ error: 'Choose a teacher before resetting a password.' }, 400);
    if (password.length < 8 || password.length > 100) {
      return json({ error: 'Use a new password between 8 and 100 characters.' }, 400);
    }

    const { data: teacher, error: teacherError } = await callerClient
      .from('teachers')
      .select('id,email')
      .eq('id', teacherId)
      .maybeSingle();
    if (teacherError || !teacher?.email) return json({ error: 'Teacher account was not found.' }, 404);

    let matchedUser: { id: string; email?: string } | null = null;
    const pageSize = 1000;
    for (let page = 1; page <= 100; page += 1) {
      const { data: usersPage, error: listError } = await adminClient.auth.admin.listUsers({ page, perPage: pageSize });
      if (listError) return json({ error: 'Could not look up the teacher login. Try again.' }, 500);
      matchedUser = usersPage.users.find((user) => user.email?.toLowerCase() === teacher.email.toLowerCase()) || null;
      if (matchedUser || usersPage.users.length < pageSize) break;
    }
    if (!matchedUser) return json({ error: 'No login was found for this teacher email.' }, 404);

    const { error: passwordError } = await adminClient.auth.admin.updateUserById(matchedUser.id, { password });
    if (passwordError) return json({ error: passwordError.message || 'The password could not be reset.' }, 400);
    return json({ message: 'Teacher password reset successfully.' });
  }

  if (action !== 'create') return json({ error: 'Choose a valid account action.' }, 400);

  if (name.length < 2 || name.length > 100) return json({ error: 'Enter a teacher name from 2 to 100 characters.' }, 400);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Enter a valid teacher email address.' }, 400);
  if (!validClasses.includes(classLevel)) return json({ error: 'Choose a class from JSS1 to SS3.' }, 400);
  if (password.length < 8 || password.length > 100) return json({ error: 'Use an initial password between 8 and 100 characters.' }, 400);

  let existingTeacherId = '';
  if (teacherId) {
    const { data: currentTeacher, error: findError } = await callerClient
      .from('teachers')
      .select('id,email')
      .eq('id', teacherId)
      .maybeSingle();
    if (findError || !currentTeacher) return json({ error: 'Teacher record not found. Refresh and try again.' }, 404);
    if (currentTeacher.email && currentTeacher.email.toLowerCase() !== email) {
      return json({ error: 'The login email on an existing teacher account cannot be changed here.' }, 400);
    }
    existingTeacherId = currentTeacher.id;
  }

  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: name, account_type: 'teacher' },
  });
  if (authError || !authData.user) {
    return json({ error: authError?.message || 'The teacher login could not be created.' }, 400);
  }

  const teacherQuery = existingTeacherId
    ? callerClient.from('teachers').update({ name, email, class_level: classLevel }).eq('id', existingTeacherId)
    : callerClient.from('teachers').insert({ name, email, class_level: classLevel });
  const { data: teacher, error: saveError } = await teacherQuery
    .select('id,name,email,class_level,created_at')
    .single();

  if (saveError || !teacher) {
    await adminClient.auth.admin.deleteUser(authData.user.id);
    return json({ error: saveError?.message || 'The teacher details could not be saved.' }, 400);
  }

  return json({
    teacher,
    message: 'Teacher account created. Share the initial password privately.',
  });
});
