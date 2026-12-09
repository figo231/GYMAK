// Native HTTP bypasses Capacitor's packaged same-origin asset server. Keep the
// existing signed channel URL and trust anchor, rather than changing origins.
import {CapacitorHttp} from '@capacitor/core';
// Build 30 reads its own manifest line, so 29 installs keep /ota/stable.json untouched.
export const NATIVE_BUILD=Number(import.meta.env.VITE_NATIVE_BUILD||29);
export const OTA_MANIFEST_URL=NATIVE_BUILD===29?'https://gymak-eight.vercel.app/ota/stable.json':`https://gymak-eight.vercel.app/ota/stable-${NATIVE_BUILD}.json`;
export async function fetchNativeOtaEnvelope(timeoutMs=2800){
 const response=await CapacitorHttp.get({url:OTA_MANIFEST_URL,headers:{'Cache-Control':'no-cache'},connectTimeout:timeoutMs,readTimeout:timeoutMs,responseType:'json',disableRedirects:true});
 if(response.status!==200)throw Error('manifest_http');
 return typeof response.data==='string'?JSON.parse(response.data):response.data;
}
