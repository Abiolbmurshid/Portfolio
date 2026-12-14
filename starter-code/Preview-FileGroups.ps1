$names = @('portrait.png','notes.txt','app.py','styles.css')
$names | Group-Object { [IO.Path]::GetExtension($_).TrimStart('.').ToUpperInvariant() }
# Sample names only. This does not read or move files.
