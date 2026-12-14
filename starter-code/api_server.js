const http = require('node:http');
const data = { '/api/hello': {message:'Hello!'}, '/api/status': {live:false} };
http.createServer((req,res)=>{
  const body = data[req.url];
  res.writeHead(body ? 200 : 404, {'Content-Type':'application/json'});
  res.end(JSON.stringify(body || {error:'Not found'}));
}).listen(3000,()=>console.log('Sample API at http://localhost:3000'));
