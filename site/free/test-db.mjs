import {DatabaseSync} from "node:sqlite";
import {onRequest} from "../functions/api/[[path]].js";
const sqlite=new DatabaseSync(":memory:");
export const code=crypto.randomUUID();
const env={ACTIVATION_CODE:code,DB:{
  prepare(query){
    const statement=()=>sqlite.prepare(query);
    let values=[];
    return {
      bind(...args){values=args.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x);return this},
      first(){return statement().get(...values)},
      all(){return {results:statement().all(...values)}},
      run(){return {meta:statement().run(...values)}}
    };
  },
  batch(statements){return statements.map(statement=>statement.run())}
}};
export async function handle(req,res){
  const bytes=[];
  for await(const chunk of req)bytes.push(chunk);
  const request=new Request("http://"+req.headers.host+req.url,{method:req.method,headers:req.headers,body:bytes.length?Buffer.concat(bytes):undefined});
  const response=await onRequest({request,env});
  res.writeHead(response.status,Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}
