import {NextRequest, NextResponse} from 'next/server'
import {createClient} from '@supabase/supabase-js'
import {login,page} from '../../lib/render.mjs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store','Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}
function html(body:string,status=200){return new NextResponse(body,{headers,status})}
function redirect(token='',age=0){
 const res=new NextResponse(null,{status:303,headers:{...headers,location:'/'}})
 if(age>=0)res.cookies.set('sar',token,{httpOnly:true,sameSite:'lax',secure:process.env.APP_ORIGIN?.startsWith('https://')??true,maxAge:age,path:'/'})
 return res
}
function client(token?:string){
 return createClient(process.env.SUPABASE_URL!,process.env.SUPABASE_PUBLISHABLE_KEY!,{
 auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
 global:{headers:token?{Authorization:'Bearer '+token}:{},fetch:(url,init)=>fetch(url,{...init,cache:'no-store'})}})
}
async function session(req:NextRequest){
 const token=req.cookies.get('sar')?.value
 if(!token)return
 const db=client(token)
 const {data,error}=await db.auth.getUser(token)
 if(error||!data.user)return
 const role=(await db.rpc('my_role').throwOnError()).data
 if(['sales','leadership','branch','zone'].includes(role))return {role,db}
}
export async function GET(req:NextRequest){
 if(req.nextUrl.pathname!=='/')return html('Not found',404)
 try{
 const user=await session(req)
 if(!user)return html(login())
 const {db,role}=user
 if(role!=='sales')return html(page(role,(await db.rpc('dashboard').throwOnError()).data))
 const [jobs,entries]=await Promise.all([db.rpc('my_shipments').throwOnError(),db.from('enquiries').select('*').order('follow_up').order('id').throwOnError()])
 return html(page(role,jobs.data,entries.data))
 }catch{return html('Workspace unavailable. Check the server configuration and retry.',503)}
}
export async function POST(req:NextRequest){
 const path=req.nextUrl.pathname
 if(!process.env.APP_ORIGIN||req.headers.get('origin')!==process.env.APP_ORIGIN)return html('Invalid origin',403)
 if(path==='/logout')return redirect()
 try{
 const body=await req.formData()
 const field=(key:string)=>String(body.get(key)??'').trim()
 if(path==='/login'){
 const {data,error}=await client().auth.signInWithPassword({email:field('email'),password:String(body.get('password')??'')})
 if(error||!data.session)return html(login('Sign-in failed. Check your credentials.'),401)
 return redirect(data.session.access_token,data.session.expires_in)
 }
 const user=await session(req)
 if(user?.role!=='sales')return html('Access denied',403)
 const table=user.db.from('enquiries')
 if(path==='/add'){
 await table.insert({customer:field('customer'),contact:field('contact'),mode:field('mode'),origin:field('origin'),destination:field('destination'),expected_volume:field('expected_volume'),follow_up:field('follow_up')}).throwOnError()
 }else if(path==='/change'){
 const result=await table.update({stage:field('stage'),follow_up:field('follow_up')}).eq('id',field('id')).select('id').throwOnError()
 if(!result.data.length)return html('Record unavailable',404)
 }else return html('Not found',404)
 return redirect('',-1)
 }catch{return html('Could not save. Check your details and try again. <a href="/">Return</a>',400)}
}
