(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const s of i)if(s.type==="childList")for(const a of s.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&n(a)}).observe(document,{childList:!0,subtree:!0});function t(i){const s={};return i.integrity&&(s.integrity=i.integrity),i.referrerPolicy&&(s.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?s.credentials="include":i.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function n(i){if(i.ep)return;i.ep=!0;const s=t(i);fetch(i.href,s)}})();/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const Wo="170",_d=0,gl=1,Md=2,xh=1,Sd=2,wn=3,Xn=0,Ot=1,kt=2,Vn=0,ai=1,Fi=2,xl=3,vl=4,wd=5,ni=100,bd=101,Ed=102,Td=103,Ad=104,Cd=200,Rd=201,Pd=202,Id=203,za=204,Ha=205,Dd=206,Ld=207,Nd=208,Ud=209,kd=210,Od=211,Fd=212,Bd=213,zd=214,Va=0,Ga=1,Wa=2,Bi=3,Xa=4,qa=5,gr=6,Ya=7,Xo=0,Hd=1,Vd=2,Gn=0,Gd=1,Wd=2,Xd=3,qd=4,Yd=5,$d=6,Kd=7,vh=300,zi=301,Hi=302,$a=303,Ka=304,Sr=306,Vi=1e3,Hn=1001,ja=1002,ht=1003,jd=1004,Rs=1005,Kt=1006,Pr=1007,ri=1008,Tn=1009,yh=1010,_h=1011,Ss=1012,qo=1013,li=1014,un=1015,bs=1016,Yo=1017,$o=1018,Gi=1020,Mh=35902,Sh=1021,wh=1022,jt=1023,bh=1024,Eh=1025,ki=1026,Wi=1027,Ko=1028,jo=1029,Th=1030,Zo=1031,Jo=1033,cr=33776,hr=33777,dr=33778,ur=33779,Za=35840,Ja=35841,Qa=35842,eo=35843,to=36196,no=37492,io=37496,so=37808,ro=37809,ao=37810,oo=37811,lo=37812,co=37813,ho=37814,uo=37815,fo=37816,po=37817,mo=37818,go=37819,xo=37820,vo=37821,fr=36492,yo=36494,_o=36495,Ah=36283,Mo=36284,So=36285,wo=36286,Zd=3200,Jd=3201,Ch=0,Qd=1,Bn="",Lt="srgb",qi="srgb-linear",wr="linear",Qe="srgb",mi=7680,yl=519,eu=512,tu=513,nu=514,Rh=515,iu=516,su=517,ru=518,au=519,bo=35044,ms=35048,_l="300 es",bn=2e3,xr=2001;class Yi{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){if(this._listeners===void 0)return!1;const n=this._listeners;return n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){if(this._listeners===void 0)return;const i=this._listeners[e];if(i!==void 0){const s=i.indexOf(t);s!==-1&&i.splice(s,1)}}dispatchEvent(e){if(this._listeners===void 0)return;const n=this._listeners[e.type];if(n!==void 0){e.target=this;const i=n.slice(0);for(let s=0,a=i.length;s<a;s++)i[s].call(this,e);e.target=null}}}const Tt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Ir=Math.PI/180,Eo=180/Math.PI;function Wn(){const r=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Tt[r&255]+Tt[r>>8&255]+Tt[r>>16&255]+Tt[r>>24&255]+"-"+Tt[e&255]+Tt[e>>8&255]+"-"+Tt[e>>16&15|64]+Tt[e>>24&255]+"-"+Tt[t&63|128]+Tt[t>>8&255]+"-"+Tt[t>>16&255]+Tt[t>>24&255]+Tt[n&255]+Tt[n>>8&255]+Tt[n>>16&255]+Tt[n>>24&255]).toLowerCase()}function Nt(r,e,t){return Math.max(e,Math.min(t,r))}function ou(r,e){return(r%e+e)%e}function Dr(r,e,t){return(1-t)*r+t*e}function hn(r,e){switch(e.constructor){case Float32Array:return r;case Uint32Array:return r/4294967295;case Uint16Array:return r/65535;case Uint8Array:return r/255;case Int32Array:return Math.max(r/2147483647,-1);case Int16Array:return Math.max(r/32767,-1);case Int8Array:return Math.max(r/127,-1);default:throw new Error("Invalid component type.")}}function et(r,e){switch(e.constructor){case Float32Array:return r;case Uint32Array:return Math.round(r*4294967295);case Uint16Array:return Math.round(r*65535);case Uint8Array:return Math.round(r*255);case Int32Array:return Math.round(r*2147483647);case Int16Array:return Math.round(r*32767);case Int8Array:return Math.round(r*127);default:throw new Error("Invalid component type.")}}class Ue{constructor(e=0,t=0){Ue.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6],this.y=i[1]*t+i[4]*n+i[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Nt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),i=Math.sin(t),s=this.x-e.x,a=this.y-e.y;return this.x=s*n-a*i+e.x,this.y=s*i+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Fe{constructor(e,t,n,i,s,a,l,o,c){Fe.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,i,s,a,l,o,c)}set(e,t,n,i,s,a,l,o,c){const h=this.elements;return h[0]=e,h[1]=i,h[2]=l,h[3]=t,h[4]=s,h[5]=o,h[6]=n,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,s=this.elements,a=n[0],l=n[3],o=n[6],c=n[1],h=n[4],d=n[7],u=n[2],f=n[5],x=n[8],g=i[0],m=i[3],p=i[6],S=i[1],y=i[4],M=i[7],I=i[2],w=i[5],b=i[8];return s[0]=a*g+l*S+o*I,s[3]=a*m+l*y+o*w,s[6]=a*p+l*M+o*b,s[1]=c*g+h*S+d*I,s[4]=c*m+h*y+d*w,s[7]=c*p+h*M+d*b,s[2]=u*g+f*S+x*I,s[5]=u*m+f*y+x*w,s[8]=u*p+f*M+x*b,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],i=e[2],s=e[3],a=e[4],l=e[5],o=e[6],c=e[7],h=e[8];return t*a*h-t*l*c-n*s*h+n*l*o+i*s*c-i*a*o}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],s=e[3],a=e[4],l=e[5],o=e[6],c=e[7],h=e[8],d=h*a-l*c,u=l*o-h*s,f=c*s-a*o,x=t*d+n*u+i*f;if(x===0)return this.set(0,0,0,0,0,0,0,0,0);const g=1/x;return e[0]=d*g,e[1]=(i*c-h*n)*g,e[2]=(l*n-i*a)*g,e[3]=u*g,e[4]=(h*t-i*o)*g,e[5]=(i*s-l*t)*g,e[6]=f*g,e[7]=(n*o-c*t)*g,e[8]=(a*t-n*s)*g,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,i,s,a,l){const o=Math.cos(s),c=Math.sin(s);return this.set(n*o,n*c,-n*(o*a+c*l)+a+e,-i*c,i*o,-i*(-c*a+o*l)+l+t,0,0,1),this}scale(e,t){return this.premultiply(Lr.makeScale(e,t)),this}rotate(e){return this.premultiply(Lr.makeRotation(-e)),this}translate(e,t){return this.premultiply(Lr.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<9;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}}const Lr=new Fe;function Ph(r){for(let e=r.length-1;e>=0;--e)if(r[e]>=65535)return!0;return!1}function vr(r){return document.createElementNS("http://www.w3.org/1999/xhtml",r)}function lu(){const r=vr("canvas");return r.style.display="block",r}const Ml={};function gs(r){r in Ml||(Ml[r]=!0,console.warn(r))}function cu(r,e,t){return new Promise(function(n,i){function s(){switch(r.clientWaitSync(e,r.SYNC_FLUSH_COMMANDS_BIT,0)){case r.WAIT_FAILED:i();break;case r.TIMEOUT_EXPIRED:setTimeout(s,t);break;default:n()}}setTimeout(s,t)})}function hu(r){const e=r.elements;e[2]=.5*e[2]+.5*e[3],e[6]=.5*e[6]+.5*e[7],e[10]=.5*e[10]+.5*e[11],e[14]=.5*e[14]+.5*e[15]}function du(r){const e=r.elements;e[11]===-1?(e[10]=-e[10]-1,e[14]=-e[14]):(e[10]=-e[10],e[14]=-e[14]+1)}const $e={enabled:!0,workingColorSpace:qi,spaces:{},convert:function(r,e,t){return this.enabled===!1||e===t||!e||!t||(this.spaces[e].transfer===Qe&&(r.r=En(r.r),r.g=En(r.g),r.b=En(r.b)),this.spaces[e].primaries!==this.spaces[t].primaries&&(r.applyMatrix3(this.spaces[e].toXYZ),r.applyMatrix3(this.spaces[t].fromXYZ)),this.spaces[t].transfer===Qe&&(r.r=Oi(r.r),r.g=Oi(r.g),r.b=Oi(r.b))),r},fromWorkingColorSpace:function(r,e){return this.convert(r,this.workingColorSpace,e)},toWorkingColorSpace:function(r,e){return this.convert(r,e,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===Bn?wr:this.spaces[r].transfer},getLuminanceCoefficients:function(r,e=this.workingColorSpace){return r.fromArray(this.spaces[e].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,e,t){return r.copy(this.spaces[e].toXYZ).multiply(this.spaces[t].fromXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace}};function En(r){return r<.04045?r*.0773993808:Math.pow(r*.9478672986+.0521327014,2.4)}function Oi(r){return r<.0031308?r*12.92:1.055*Math.pow(r,.41666)-.055}const Sl=[.64,.33,.3,.6,.15,.06],wl=[.2126,.7152,.0722],bl=[.3127,.329],El=new Fe().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Tl=new Fe().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);$e.define({[qi]:{primaries:Sl,whitePoint:bl,transfer:wr,toXYZ:El,fromXYZ:Tl,luminanceCoefficients:wl,workingColorSpaceConfig:{unpackColorSpace:Lt},outputColorSpaceConfig:{drawingBufferColorSpace:Lt}},[Lt]:{primaries:Sl,whitePoint:bl,transfer:Qe,toXYZ:El,fromXYZ:Tl,luminanceCoefficients:wl,outputColorSpaceConfig:{drawingBufferColorSpace:Lt}}});let gi;class uu{static getDataURL(e){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let t;if(e instanceof HTMLCanvasElement)t=e;else{gi===void 0&&(gi=vr("canvas")),gi.width=e.width,gi.height=e.height;const n=gi.getContext("2d");e instanceof ImageData?n.putImageData(e,0,0):n.drawImage(e,0,0,e.width,e.height),t=gi}return t.width>2048||t.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",e),t.toDataURL("image/jpeg",.6)):t.toDataURL("image/png")}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=vr("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const i=n.getImageData(0,0,e.width,e.height),s=i.data;for(let a=0;a<s.length;a++)s[a]=En(s[a]/255)*255;return n.putImageData(i,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(En(t[n]/255)*255):t[n]=En(t[n]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let fu=0;class Ih{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:fu++}),this.uuid=Wn(),this.data=e,this.dataReady=!0,this.version=0}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let s;if(Array.isArray(i)){s=[];for(let a=0,l=i.length;a<l;a++)i[a].isDataTexture?s.push(Nr(i[a].image)):s.push(Nr(i[a]))}else s=Nr(i);n.url=s}return t||(e.images[this.uuid]=n),n}}function Nr(r){return typeof HTMLImageElement<"u"&&r instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&r instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&r instanceof ImageBitmap?uu.getDataURL(r):r.data?{data:Array.from(r.data),width:r.width,height:r.height,type:r.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let pu=0;class bt extends Yi{constructor(e=bt.DEFAULT_IMAGE,t=bt.DEFAULT_MAPPING,n=Hn,i=Hn,s=Kt,a=ri,l=jt,o=Tn,c=bt.DEFAULT_ANISOTROPY,h=Bn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:pu++}),this.uuid=Wn(),this.name="",this.source=new Ih(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=s,this.minFilter=a,this.anisotropy=c,this.format=l,this.internalFormat=null,this.type=o,this.offset=new Ue(0,0),this.repeat=new Ue(1,1),this.center=new Ue(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Fe,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==vh)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Vi:e.x=e.x-Math.floor(e.x);break;case Hn:e.x=e.x<0?0:1;break;case ja:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Vi:e.y=e.y-Math.floor(e.y);break;case Hn:e.y=e.y<0?0:1;break;case ja:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}bt.DEFAULT_IMAGE=null;bt.DEFAULT_MAPPING=vh;bt.DEFAULT_ANISOTROPY=1;class ut{constructor(e=0,t=0,n=0,i=1){ut.prototype.isVector4=!0,this.x=e,this.y=t,this.z=n,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,i){return this.x=e,this.y=t,this.z=n,this.w=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,s=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*i+a[12]*s,this.y=a[1]*t+a[5]*n+a[9]*i+a[13]*s,this.z=a[2]*t+a[6]*n+a[10]*i+a[14]*s,this.w=a[3]*t+a[7]*n+a[11]*i+a[15]*s,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,i,s;const o=e.elements,c=o[0],h=o[4],d=o[8],u=o[1],f=o[5],x=o[9],g=o[2],m=o[6],p=o[10];if(Math.abs(h-u)<.01&&Math.abs(d-g)<.01&&Math.abs(x-m)<.01){if(Math.abs(h+u)<.1&&Math.abs(d+g)<.1&&Math.abs(x+m)<.1&&Math.abs(c+f+p-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const y=(c+1)/2,M=(f+1)/2,I=(p+1)/2,w=(h+u)/4,b=(d+g)/4,T=(x+m)/4;return y>M&&y>I?y<.01?(n=0,i=.707106781,s=.707106781):(n=Math.sqrt(y),i=w/n,s=b/n):M>I?M<.01?(n=.707106781,i=0,s=.707106781):(i=Math.sqrt(M),n=w/i,s=T/i):I<.01?(n=.707106781,i=.707106781,s=0):(s=Math.sqrt(I),n=b/s,i=T/s),this.set(n,i,s,t),this}let S=Math.sqrt((m-x)*(m-x)+(d-g)*(d-g)+(u-h)*(u-h));return Math.abs(S)<.001&&(S=1),this.x=(m-x)/S,this.y=(d-g)/S,this.z=(u-h)/S,this.w=Math.acos((c+f+p-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this.w=Math.max(e.w,Math.min(t.w,this.w)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this.w=Math.max(e,Math.min(t,this.w)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class mu extends Yi{constructor(e=1,t=1,n={}){super(),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=1,this.scissor=new ut(0,0,e,t),this.scissorTest=!1,this.viewport=new ut(0,0,e,t);const i={width:e,height:t,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Kt,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);const s=new bt(i,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);s.flipY=!1,s.generateMipmaps=n.generateMipmaps,s.internalFormat=n.internalFormat,this.textures=[];const a=n.count;for(let l=0;l<a;l++)this.textures[l]=s.clone(),this.textures[l].isRenderTargetTexture=!0;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let i=0,s=this.textures.length;i<s;i++)this.textures[i].image.width=e,this.textures[i].image.height=t,this.textures[i].image.depth=n;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let n=0,i=e.textures.length;n<i;n++)this.textures[n]=e.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0;const t=Object.assign({},e.texture.image);return this.texture.source=new Ih(t),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class ci extends mu{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class Dh extends bt{constructor(e=null,t=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=ht,this.minFilter=ht,this.wrapR=Hn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class gu extends bt{constructor(e=null,t=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=ht,this.minFilter=ht,this.wrapR=Hn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Es{constructor(e=0,t=0,n=0,i=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=i}static slerpFlat(e,t,n,i,s,a,l){let o=n[i+0],c=n[i+1],h=n[i+2],d=n[i+3];const u=s[a+0],f=s[a+1],x=s[a+2],g=s[a+3];if(l===0){e[t+0]=o,e[t+1]=c,e[t+2]=h,e[t+3]=d;return}if(l===1){e[t+0]=u,e[t+1]=f,e[t+2]=x,e[t+3]=g;return}if(d!==g||o!==u||c!==f||h!==x){let m=1-l;const p=o*u+c*f+h*x+d*g,S=p>=0?1:-1,y=1-p*p;if(y>Number.EPSILON){const I=Math.sqrt(y),w=Math.atan2(I,p*S);m=Math.sin(m*w)/I,l=Math.sin(l*w)/I}const M=l*S;if(o=o*m+u*M,c=c*m+f*M,h=h*m+x*M,d=d*m+g*M,m===1-l){const I=1/Math.sqrt(o*o+c*c+h*h+d*d);o*=I,c*=I,h*=I,d*=I}}e[t]=o,e[t+1]=c,e[t+2]=h,e[t+3]=d}static multiplyQuaternionsFlat(e,t,n,i,s,a){const l=n[i],o=n[i+1],c=n[i+2],h=n[i+3],d=s[a],u=s[a+1],f=s[a+2],x=s[a+3];return e[t]=l*x+h*d+o*f-c*u,e[t+1]=o*x+h*u+c*d-l*f,e[t+2]=c*x+h*f+l*u-o*d,e[t+3]=h*x-l*d-o*u-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,i){return this._x=e,this._y=t,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,i=e._y,s=e._z,a=e._order,l=Math.cos,o=Math.sin,c=l(n/2),h=l(i/2),d=l(s/2),u=o(n/2),f=o(i/2),x=o(s/2);switch(a){case"XYZ":this._x=u*h*d+c*f*x,this._y=c*f*d-u*h*x,this._z=c*h*x+u*f*d,this._w=c*h*d-u*f*x;break;case"YXZ":this._x=u*h*d+c*f*x,this._y=c*f*d-u*h*x,this._z=c*h*x-u*f*d,this._w=c*h*d+u*f*x;break;case"ZXY":this._x=u*h*d-c*f*x,this._y=c*f*d+u*h*x,this._z=c*h*x+u*f*d,this._w=c*h*d-u*f*x;break;case"ZYX":this._x=u*h*d-c*f*x,this._y=c*f*d+u*h*x,this._z=c*h*x-u*f*d,this._w=c*h*d+u*f*x;break;case"YZX":this._x=u*h*d+c*f*x,this._y=c*f*d+u*h*x,this._z=c*h*x-u*f*d,this._w=c*h*d-u*f*x;break;case"XZY":this._x=u*h*d-c*f*x,this._y=c*f*d-u*h*x,this._z=c*h*x+u*f*d,this._w=c*h*d+u*f*x;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,i=Math.sin(n);return this._x=e.x*i,this._y=e.y*i,this._z=e.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],i=t[4],s=t[8],a=t[1],l=t[5],o=t[9],c=t[2],h=t[6],d=t[10],u=n+l+d;if(u>0){const f=.5/Math.sqrt(u+1);this._w=.25/f,this._x=(h-o)*f,this._y=(s-c)*f,this._z=(a-i)*f}else if(n>l&&n>d){const f=2*Math.sqrt(1+n-l-d);this._w=(h-o)/f,this._x=.25*f,this._y=(i+a)/f,this._z=(s+c)/f}else if(l>d){const f=2*Math.sqrt(1+l-n-d);this._w=(s-c)/f,this._x=(i+a)/f,this._y=.25*f,this._z=(o+h)/f}else{const f=2*Math.sqrt(1+d-n-l);this._w=(a-i)/f,this._x=(s+c)/f,this._y=(o+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<Number.EPSILON?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Nt(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const i=Math.min(1,t/n);return this.slerp(e,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,i=e._y,s=e._z,a=e._w,l=t._x,o=t._y,c=t._z,h=t._w;return this._x=n*h+a*l+i*c-s*o,this._y=i*h+a*o+s*l-n*c,this._z=s*h+a*c+n*o-i*l,this._w=a*h-n*l-i*o-s*c,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);const n=this._x,i=this._y,s=this._z,a=this._w;let l=a*e._w+n*e._x+i*e._y+s*e._z;if(l<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,l=-l):this.copy(e),l>=1)return this._w=a,this._x=n,this._y=i,this._z=s,this;const o=1-l*l;if(o<=Number.EPSILON){const f=1-t;return this._w=f*a+t*this._w,this._x=f*n+t*this._x,this._y=f*i+t*this._y,this._z=f*s+t*this._z,this.normalize(),this}const c=Math.sqrt(o),h=Math.atan2(c,l),d=Math.sin((1-t)*h)/c,u=Math.sin(t*h)/c;return this._w=a*d+this._w*u,this._x=n*d+this._x*u,this._y=i*d+this._y*u,this._z=s*d+this._z*u,this._onChangeCallback(),this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(i*Math.sin(e),i*Math.cos(e),s*Math.sin(t),s*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class G{constructor(e=0,t=0,n=0){G.prototype.isVector3=!0,this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Al.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Al.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,i=this.z,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6]*i,this.y=s[1]*t+s[4]*n+s[7]*i,this.z=s[2]*t+s[5]*n+s[8]*i,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,s=e.elements,a=1/(s[3]*t+s[7]*n+s[11]*i+s[15]);return this.x=(s[0]*t+s[4]*n+s[8]*i+s[12])*a,this.y=(s[1]*t+s[5]*n+s[9]*i+s[13])*a,this.z=(s[2]*t+s[6]*n+s[10]*i+s[14])*a,this}applyQuaternion(e){const t=this.x,n=this.y,i=this.z,s=e.x,a=e.y,l=e.z,o=e.w,c=2*(a*i-l*n),h=2*(l*t-s*i),d=2*(s*n-a*t);return this.x=t+o*c+a*d-l*h,this.y=n+o*h+l*c-s*d,this.z=i+o*d+s*h-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,i=this.z,s=e.elements;return this.x=s[0]*t+s[4]*n+s[8]*i,this.y=s[1]*t+s[5]*n+s[9]*i,this.z=s[2]*t+s[6]*n+s[10]*i,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,i=e.y,s=e.z,a=t.x,l=t.y,o=t.z;return this.x=i*o-s*l,this.y=s*a-n*o,this.z=n*l-i*a,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Ur.copy(this).projectOnVector(e),this.sub(Ur)}reflect(e){return this.sub(Ur.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Nt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,i=this.z-e.z;return t*t+n*n+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const i=Math.sin(t)*e;return this.x=i*Math.sin(n),this.y=Math.cos(t)*e,this.z=i*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),i=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=i,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Ur=new G,Al=new Es;class hi{constructor(e=new G(1/0,1/0,1/0),t=new G(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Qt.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Qt.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=Qt.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const s=n.getAttribute("position");if(t===!0&&s!==void 0&&e.isInstancedMesh!==!0)for(let a=0,l=s.count;a<l;a++)e.isMesh===!0?e.getVertexPosition(a,Qt):Qt.fromBufferAttribute(s,a),Qt.applyMatrix4(e.matrixWorld),this.expandByPoint(Qt);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Ps.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Ps.copy(n.boundingBox)),Ps.applyMatrix4(e.matrixWorld),this.union(Ps)}const i=e.children;for(let s=0,a=i.length;s<a;s++)this.expandByObject(i[s],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Qt),Qt.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Ji),Is.subVectors(this.max,Ji),xi.subVectors(e.a,Ji),vi.subVectors(e.b,Ji),yi.subVectors(e.c,Ji),Pn.subVectors(vi,xi),In.subVectors(yi,vi),$n.subVectors(xi,yi);let t=[0,-Pn.z,Pn.y,0,-In.z,In.y,0,-$n.z,$n.y,Pn.z,0,-Pn.x,In.z,0,-In.x,$n.z,0,-$n.x,-Pn.y,Pn.x,0,-In.y,In.x,0,-$n.y,$n.x,0];return!kr(t,xi,vi,yi,Is)||(t=[1,0,0,0,1,0,0,0,1],!kr(t,xi,vi,yi,Is))?!1:(Ds.crossVectors(Pn,In),t=[Ds.x,Ds.y,Ds.z],kr(t,xi,vi,yi,Is))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Qt).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Qt).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(xn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),xn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),xn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),xn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),xn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),xn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),xn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),xn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(xn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}}const xn=[new G,new G,new G,new G,new G,new G,new G,new G],Qt=new G,Ps=new hi,xi=new G,vi=new G,yi=new G,Pn=new G,In=new G,$n=new G,Ji=new G,Is=new G,Ds=new G,Kn=new G;function kr(r,e,t,n,i){for(let s=0,a=r.length-3;s<=a;s+=3){Kn.fromArray(r,s);const l=i.x*Math.abs(Kn.x)+i.y*Math.abs(Kn.y)+i.z*Math.abs(Kn.z),o=e.dot(Kn),c=t.dot(Kn),h=n.dot(Kn);if(Math.max(-Math.max(o,c,h),Math.min(o,c,h))>l)return!1}return!0}const xu=new hi,Qi=new G,Or=new G;class $i{constructor(e=new G,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):xu.setFromPoints(e).getCenter(n);let i=0;for(let s=0,a=e.length;s<a;s++)i=Math.max(i,n.distanceToSquared(e[s]));return this.radius=Math.sqrt(i),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Qi.subVectors(e,this.center);const t=Qi.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),i=(n-this.radius)*.5;this.center.addScaledVector(Qi,i/n),this.radius+=i}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Or.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Qi.copy(e.center).add(Or)),this.expandByPoint(Qi.copy(e.center).sub(Or))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}}const vn=new G,Fr=new G,Ls=new G,Dn=new G,Br=new G,Ns=new G,zr=new G;class Lh{constructor(e=new G,t=new G(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,vn)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=vn.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(vn.copy(this.origin).addScaledVector(this.direction,t),vn.distanceToSquared(e))}distanceSqToSegment(e,t,n,i){Fr.copy(e).add(t).multiplyScalar(.5),Ls.copy(t).sub(e).normalize(),Dn.copy(this.origin).sub(Fr);const s=e.distanceTo(t)*.5,a=-this.direction.dot(Ls),l=Dn.dot(this.direction),o=-Dn.dot(Ls),c=Dn.lengthSq(),h=Math.abs(1-a*a);let d,u,f,x;if(h>0)if(d=a*o-l,u=a*l-o,x=s*h,d>=0)if(u>=-x)if(u<=x){const g=1/h;d*=g,u*=g,f=d*(d+a*u+2*l)+u*(a*d+u+2*o)+c}else u=s,d=Math.max(0,-(a*u+l)),f=-d*d+u*(u+2*o)+c;else u=-s,d=Math.max(0,-(a*u+l)),f=-d*d+u*(u+2*o)+c;else u<=-x?(d=Math.max(0,-(-a*s+l)),u=d>0?-s:Math.min(Math.max(-s,-o),s),f=-d*d+u*(u+2*o)+c):u<=x?(d=0,u=Math.min(Math.max(-s,-o),s),f=u*(u+2*o)+c):(d=Math.max(0,-(a*s+l)),u=d>0?s:Math.min(Math.max(-s,-o),s),f=-d*d+u*(u+2*o)+c);else u=a>0?-s:s,d=Math.max(0,-(a*u+l)),f=-d*d+u*(u+2*o)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,d),i&&i.copy(Fr).addScaledVector(Ls,u),f}intersectSphere(e,t){vn.subVectors(e.center,this.origin);const n=vn.dot(this.direction),i=vn.dot(vn)-n*n,s=e.radius*e.radius;if(i>s)return null;const a=Math.sqrt(s-i),l=n-a,o=n+a;return o<0?null:l<0?this.at(o,t):this.at(l,t)}intersectsSphere(e){return this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,i,s,a,l,o;const c=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,u=this.origin;return c>=0?(n=(e.min.x-u.x)*c,i=(e.max.x-u.x)*c):(n=(e.max.x-u.x)*c,i=(e.min.x-u.x)*c),h>=0?(s=(e.min.y-u.y)*h,a=(e.max.y-u.y)*h):(s=(e.max.y-u.y)*h,a=(e.min.y-u.y)*h),n>a||s>i||((s>n||isNaN(n))&&(n=s),(a<i||isNaN(i))&&(i=a),d>=0?(l=(e.min.z-u.z)*d,o=(e.max.z-u.z)*d):(l=(e.max.z-u.z)*d,o=(e.min.z-u.z)*d),n>o||l>i)||((l>n||n!==n)&&(n=l),(o<i||i!==i)&&(i=o),i<0)?null:this.at(n>=0?n:i,t)}intersectsBox(e){return this.intersectBox(e,vn)!==null}intersectTriangle(e,t,n,i,s){Br.subVectors(t,e),Ns.subVectors(n,e),zr.crossVectors(Br,Ns);let a=this.direction.dot(zr),l;if(a>0){if(i)return null;l=1}else if(a<0)l=-1,a=-a;else return null;Dn.subVectors(this.origin,e);const o=l*this.direction.dot(Ns.crossVectors(Dn,Ns));if(o<0)return null;const c=l*this.direction.dot(Br.cross(Dn));if(c<0||o+c>a)return null;const h=-l*Dn.dot(zr);return h<0?null:this.at(h/a,s)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class tt{constructor(e,t,n,i,s,a,l,o,c,h,d,u,f,x,g,m){tt.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,i,s,a,l,o,c,h,d,u,f,x,g,m)}set(e,t,n,i,s,a,l,o,c,h,d,u,f,x,g,m){const p=this.elements;return p[0]=e,p[4]=t,p[8]=n,p[12]=i,p[1]=s,p[5]=a,p[9]=l,p[13]=o,p[2]=c,p[6]=h,p[10]=d,p[14]=u,p[3]=f,p[7]=x,p[11]=g,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new tt().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){const t=this.elements,n=e.elements,i=1/_i.setFromMatrixColumn(e,0).length(),s=1/_i.setFromMatrixColumn(e,1).length(),a=1/_i.setFromMatrixColumn(e,2).length();return t[0]=n[0]*i,t[1]=n[1]*i,t[2]=n[2]*i,t[3]=0,t[4]=n[4]*s,t[5]=n[5]*s,t[6]=n[6]*s,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,i=e.y,s=e.z,a=Math.cos(n),l=Math.sin(n),o=Math.cos(i),c=Math.sin(i),h=Math.cos(s),d=Math.sin(s);if(e.order==="XYZ"){const u=a*h,f=a*d,x=l*h,g=l*d;t[0]=o*h,t[4]=-o*d,t[8]=c,t[1]=f+x*c,t[5]=u-g*c,t[9]=-l*o,t[2]=g-u*c,t[6]=x+f*c,t[10]=a*o}else if(e.order==="YXZ"){const u=o*h,f=o*d,x=c*h,g=c*d;t[0]=u+g*l,t[4]=x*l-f,t[8]=a*c,t[1]=a*d,t[5]=a*h,t[9]=-l,t[2]=f*l-x,t[6]=g+u*l,t[10]=a*o}else if(e.order==="ZXY"){const u=o*h,f=o*d,x=c*h,g=c*d;t[0]=u-g*l,t[4]=-a*d,t[8]=x+f*l,t[1]=f+x*l,t[5]=a*h,t[9]=g-u*l,t[2]=-a*c,t[6]=l,t[10]=a*o}else if(e.order==="ZYX"){const u=a*h,f=a*d,x=l*h,g=l*d;t[0]=o*h,t[4]=x*c-f,t[8]=u*c+g,t[1]=o*d,t[5]=g*c+u,t[9]=f*c-x,t[2]=-c,t[6]=l*o,t[10]=a*o}else if(e.order==="YZX"){const u=a*o,f=a*c,x=l*o,g=l*c;t[0]=o*h,t[4]=g-u*d,t[8]=x*d+f,t[1]=d,t[5]=a*h,t[9]=-l*h,t[2]=-c*h,t[6]=f*d+x,t[10]=u-g*d}else if(e.order==="XZY"){const u=a*o,f=a*c,x=l*o,g=l*c;t[0]=o*h,t[4]=-d,t[8]=c*h,t[1]=u*d+g,t[5]=a*h,t[9]=f*d-x,t[2]=x*d-f,t[6]=l*h,t[10]=g*d+u}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(vu,e,yu)}lookAt(e,t,n){const i=this.elements;return Bt.subVectors(e,t),Bt.lengthSq()===0&&(Bt.z=1),Bt.normalize(),Ln.crossVectors(n,Bt),Ln.lengthSq()===0&&(Math.abs(n.z)===1?Bt.x+=1e-4:Bt.z+=1e-4,Bt.normalize(),Ln.crossVectors(n,Bt)),Ln.normalize(),Us.crossVectors(Bt,Ln),i[0]=Ln.x,i[4]=Us.x,i[8]=Bt.x,i[1]=Ln.y,i[5]=Us.y,i[9]=Bt.y,i[2]=Ln.z,i[6]=Us.z,i[10]=Bt.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,s=this.elements,a=n[0],l=n[4],o=n[8],c=n[12],h=n[1],d=n[5],u=n[9],f=n[13],x=n[2],g=n[6],m=n[10],p=n[14],S=n[3],y=n[7],M=n[11],I=n[15],w=i[0],b=i[4],T=i[8],v=i[12],_=i[1],E=i[5],R=i[9],P=i[13],L=i[2],k=i[6],O=i[10],W=i[14],B=i[3],te=i[7],ie=i[11],ae=i[15];return s[0]=a*w+l*_+o*L+c*B,s[4]=a*b+l*E+o*k+c*te,s[8]=a*T+l*R+o*O+c*ie,s[12]=a*v+l*P+o*W+c*ae,s[1]=h*w+d*_+u*L+f*B,s[5]=h*b+d*E+u*k+f*te,s[9]=h*T+d*R+u*O+f*ie,s[13]=h*v+d*P+u*W+f*ae,s[2]=x*w+g*_+m*L+p*B,s[6]=x*b+g*E+m*k+p*te,s[10]=x*T+g*R+m*O+p*ie,s[14]=x*v+g*P+m*W+p*ae,s[3]=S*w+y*_+M*L+I*B,s[7]=S*b+y*E+M*k+I*te,s[11]=S*T+y*R+M*O+I*ie,s[15]=S*v+y*P+M*W+I*ae,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],i=e[8],s=e[12],a=e[1],l=e[5],o=e[9],c=e[13],h=e[2],d=e[6],u=e[10],f=e[14],x=e[3],g=e[7],m=e[11],p=e[15];return x*(+s*o*d-i*c*d-s*l*u+n*c*u+i*l*f-n*o*f)+g*(+t*o*f-t*c*u+s*a*u-i*a*f+i*c*h-s*o*h)+m*(+t*c*d-t*l*f-s*a*d+n*a*f+s*l*h-n*c*h)+p*(-i*l*h-t*o*d+t*l*u+i*a*d-n*a*u+n*o*h)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const i=this.elements;return e.isVector3?(i[12]=e.x,i[13]=e.y,i[14]=e.z):(i[12]=e,i[13]=t,i[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],s=e[3],a=e[4],l=e[5],o=e[6],c=e[7],h=e[8],d=e[9],u=e[10],f=e[11],x=e[12],g=e[13],m=e[14],p=e[15],S=d*m*c-g*u*c+g*o*f-l*m*f-d*o*p+l*u*p,y=x*u*c-h*m*c-x*o*f+a*m*f+h*o*p-a*u*p,M=h*g*c-x*d*c+x*l*f-a*g*f-h*l*p+a*d*p,I=x*d*o-h*g*o-x*l*u+a*g*u+h*l*m-a*d*m,w=t*S+n*y+i*M+s*I;if(w===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const b=1/w;return e[0]=S*b,e[1]=(g*u*s-d*m*s-g*i*f+n*m*f+d*i*p-n*u*p)*b,e[2]=(l*m*s-g*o*s+g*i*c-n*m*c-l*i*p+n*o*p)*b,e[3]=(d*o*s-l*u*s-d*i*c+n*u*c+l*i*f-n*o*f)*b,e[4]=y*b,e[5]=(h*m*s-x*u*s+x*i*f-t*m*f-h*i*p+t*u*p)*b,e[6]=(x*o*s-a*m*s-x*i*c+t*m*c+a*i*p-t*o*p)*b,e[7]=(a*u*s-h*o*s+h*i*c-t*u*c-a*i*f+t*o*f)*b,e[8]=M*b,e[9]=(x*d*s-h*g*s-x*n*f+t*g*f+h*n*p-t*d*p)*b,e[10]=(a*g*s-x*l*s+x*n*c-t*g*c-a*n*p+t*l*p)*b,e[11]=(h*l*s-a*d*s-h*n*c+t*d*c+a*n*f-t*l*f)*b,e[12]=I*b,e[13]=(h*g*i-x*d*i+x*n*u-t*g*u-h*n*m+t*d*m)*b,e[14]=(x*l*i-a*g*i-x*n*o+t*g*o+a*n*m-t*l*m)*b,e[15]=(a*d*i-h*l*i+h*n*o-t*d*o-a*n*u+t*l*u)*b,this}scale(e){const t=this.elements,n=e.x,i=e.y,s=e.z;return t[0]*=n,t[4]*=i,t[8]*=s,t[1]*=n,t[5]*=i,t[9]*=s,t[2]*=n,t[6]*=i,t[10]*=s,t[3]*=n,t[7]*=i,t[11]*=s,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],i=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,i))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),i=Math.sin(t),s=1-n,a=e.x,l=e.y,o=e.z,c=s*a,h=s*l;return this.set(c*a+n,c*l-i*o,c*o+i*l,0,c*l+i*o,h*l+n,h*o-i*a,0,c*o-i*l,h*o+i*a,s*o*o+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,i,s,a){return this.set(1,n,s,0,e,1,a,0,t,i,1,0,0,0,0,1),this}compose(e,t,n){const i=this.elements,s=t._x,a=t._y,l=t._z,o=t._w,c=s+s,h=a+a,d=l+l,u=s*c,f=s*h,x=s*d,g=a*h,m=a*d,p=l*d,S=o*c,y=o*h,M=o*d,I=n.x,w=n.y,b=n.z;return i[0]=(1-(g+p))*I,i[1]=(f+M)*I,i[2]=(x-y)*I,i[3]=0,i[4]=(f-M)*w,i[5]=(1-(u+p))*w,i[6]=(m+S)*w,i[7]=0,i[8]=(x+y)*b,i[9]=(m-S)*b,i[10]=(1-(u+g))*b,i[11]=0,i[12]=e.x,i[13]=e.y,i[14]=e.z,i[15]=1,this}decompose(e,t,n){const i=this.elements;let s=_i.set(i[0],i[1],i[2]).length();const a=_i.set(i[4],i[5],i[6]).length(),l=_i.set(i[8],i[9],i[10]).length();this.determinant()<0&&(s=-s),e.x=i[12],e.y=i[13],e.z=i[14],en.copy(this);const c=1/s,h=1/a,d=1/l;return en.elements[0]*=c,en.elements[1]*=c,en.elements[2]*=c,en.elements[4]*=h,en.elements[5]*=h,en.elements[6]*=h,en.elements[8]*=d,en.elements[9]*=d,en.elements[10]*=d,t.setFromRotationMatrix(en),n.x=s,n.y=a,n.z=l,this}makePerspective(e,t,n,i,s,a,l=bn){const o=this.elements,c=2*s/(t-e),h=2*s/(n-i),d=(t+e)/(t-e),u=(n+i)/(n-i);let f,x;if(l===bn)f=-(a+s)/(a-s),x=-2*a*s/(a-s);else if(l===xr)f=-a/(a-s),x=-a*s/(a-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+l);return o[0]=c,o[4]=0,o[8]=d,o[12]=0,o[1]=0,o[5]=h,o[9]=u,o[13]=0,o[2]=0,o[6]=0,o[10]=f,o[14]=x,o[3]=0,o[7]=0,o[11]=-1,o[15]=0,this}makeOrthographic(e,t,n,i,s,a,l=bn){const o=this.elements,c=1/(t-e),h=1/(n-i),d=1/(a-s),u=(t+e)*c,f=(n+i)*h;let x,g;if(l===bn)x=(a+s)*d,g=-2*d;else if(l===xr)x=s*d,g=-1*d;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+l);return o[0]=2*c,o[4]=0,o[8]=0,o[12]=-u,o[1]=0,o[5]=2*h,o[9]=0,o[13]=-f,o[2]=0,o[6]=0,o[10]=g,o[14]=-x,o[3]=0,o[7]=0,o[11]=0,o[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<16;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}}const _i=new G,en=new tt,vu=new G(0,0,0),yu=new G(1,1,1),Ln=new G,Us=new G,Bt=new G,Cl=new tt,Rl=new Es;class pn{constructor(e=0,t=0,n=0,i=pn.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,i=this._order){return this._x=e,this._y=t,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const i=e.elements,s=i[0],a=i[4],l=i[8],o=i[1],c=i[5],h=i[9],d=i[2],u=i[6],f=i[10];switch(t){case"XYZ":this._y=Math.asin(Nt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-a,s)):(this._x=Math.atan2(u,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Nt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(l,f),this._z=Math.atan2(o,c)):(this._y=Math.atan2(-d,s),this._z=0);break;case"ZXY":this._x=Math.asin(Nt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-d,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(o,s));break;case"ZYX":this._y=Math.asin(-Nt(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(u,f),this._z=Math.atan2(o,s)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(Nt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,s)):(this._x=0,this._y=Math.atan2(l,f));break;case"XZY":this._z=Math.asin(-Nt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(u,c),this._y=Math.atan2(l,s)):(this._x=Math.atan2(-h,f),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Cl.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Cl,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Rl.setFromEuler(this),this.setFromQuaternion(Rl,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}pn.DEFAULT_ORDER="XYZ";class Nh{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let _u=0;const Pl=new G,Mi=new Es,yn=new tt,ks=new G,es=new G,Mu=new G,Su=new Es,Il=new G(1,0,0),Dl=new G(0,1,0),Ll=new G(0,0,1),Nl={type:"added"},wu={type:"removed"},Si={type:"childadded",child:null},Hr={type:"childremoved",child:null};class pt extends Yi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:_u++}),this.uuid=Wn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=pt.DEFAULT_UP.clone();const e=new G,t=new pn,n=new Es,i=new G(1,1,1);function s(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(s),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new tt},normalMatrix:{value:new Fe}}),this.matrix=new tt,this.matrixWorld=new tt,this.matrixAutoUpdate=pt.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=pt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Nh,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Mi.setFromAxisAngle(e,t),this.quaternion.multiply(Mi),this}rotateOnWorldAxis(e,t){return Mi.setFromAxisAngle(e,t),this.quaternion.premultiply(Mi),this}rotateX(e){return this.rotateOnAxis(Il,e)}rotateY(e){return this.rotateOnAxis(Dl,e)}rotateZ(e){return this.rotateOnAxis(Ll,e)}translateOnAxis(e,t){return Pl.copy(e).applyQuaternion(this.quaternion),this.position.add(Pl.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Il,e)}translateY(e){return this.translateOnAxis(Dl,e)}translateZ(e){return this.translateOnAxis(Ll,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(yn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?ks.copy(e):ks.set(e,t,n);const i=this.parent;this.updateWorldMatrix(!0,!1),es.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?yn.lookAt(es,ks,this.up):yn.lookAt(ks,es,this.up),this.quaternion.setFromRotationMatrix(yn),i&&(yn.extractRotation(i.matrixWorld),Mi.setFromRotationMatrix(yn),this.quaternion.premultiply(Mi.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Nl),Si.child=e,this.dispatchEvent(Si),Si.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(wu),Hr.child=e,this.dispatchEvent(Hr),Hr.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),yn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),yn.multiply(e.parent.matrixWorld)),e.applyMatrix4(yn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Nl),Si.child=e,this.dispatchEvent(Si),Si.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,i=this.children.length;n<i;n++){const a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const i=this.children;for(let s=0,a=i.length;s<a;s++)i[s].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(es,e,Mu),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(es,Su,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t){const n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){const i=this.children;for(let s=0,a=i.length;s<a;s++)i[s].updateWorldMatrix(!1,!0)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const i={};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.castShadow===!0&&(i.castShadow=!0),this.receiveShadow===!0&&(i.receiveShadow=!0),this.visible===!1&&(i.visible=!1),this.frustumCulled===!1&&(i.frustumCulled=!1),this.renderOrder!==0&&(i.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(i.matrixAutoUpdate=!1),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.visibility=this._visibility,i.active=this._active,i.bounds=this._bounds.map(l=>({boxInitialized:l.boxInitialized,boxMin:l.box.min.toArray(),boxMax:l.box.max.toArray(),sphereInitialized:l.sphereInitialized,sphereRadius:l.sphere.radius,sphereCenter:l.sphere.center.toArray()})),i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.geometryCount=this._geometryCount,i.matricesTexture=this._matricesTexture.toJSON(e),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(i.boundingSphere={center:i.boundingSphere.center.toArray(),radius:i.boundingSphere.radius}),this.boundingBox!==null&&(i.boundingBox={min:i.boundingBox.min.toArray(),max:i.boundingBox.max.toArray()}));function s(l,o){return l[o.uuid]===void 0&&(l[o.uuid]=o.toJSON(e)),o.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=s(e.geometries,this.geometry);const l=this.geometry.parameters;if(l!==void 0&&l.shapes!==void 0){const o=l.shapes;if(Array.isArray(o))for(let c=0,h=o.length;c<h;c++){const d=o[c];s(e.shapes,d)}else s(e.shapes,o)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(e.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const l=[];for(let o=0,c=this.material.length;o<c;o++)l.push(s(e.materials,this.material[o]));i.material=l}else i.material=s(e.materials,this.material);if(this.children.length>0){i.children=[];for(let l=0;l<this.children.length;l++)i.children.push(this.children[l].toJSON(e).object)}if(this.animations.length>0){i.animations=[];for(let l=0;l<this.animations.length;l++){const o=this.animations[l];i.animations.push(s(e.animations,o))}}if(t){const l=a(e.geometries),o=a(e.materials),c=a(e.textures),h=a(e.images),d=a(e.shapes),u=a(e.skeletons),f=a(e.animations),x=a(e.nodes);l.length>0&&(n.geometries=l),o.length>0&&(n.materials=o),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),u.length>0&&(n.skeletons=u),f.length>0&&(n.animations=f),x.length>0&&(n.nodes=x)}return n.object=i,n;function a(l){const o=[];for(const c in l){const h=l[c];delete h.metadata,o.push(h)}return o}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const i=e.children[n];this.add(i.clone())}return this}}pt.DEFAULT_UP=new G(0,1,0);pt.DEFAULT_MATRIX_AUTO_UPDATE=!0;pt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const tn=new G,_n=new G,Vr=new G,Mn=new G,wi=new G,bi=new G,Ul=new G,Gr=new G,Wr=new G,Xr=new G,qr=new ut,Yr=new ut,$r=new ut;class $t{constructor(e=new G,t=new G,n=new G){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,i){i.subVectors(n,t),tn.subVectors(e,t),i.cross(tn);const s=i.lengthSq();return s>0?i.multiplyScalar(1/Math.sqrt(s)):i.set(0,0,0)}static getBarycoord(e,t,n,i,s){tn.subVectors(i,t),_n.subVectors(n,t),Vr.subVectors(e,t);const a=tn.dot(tn),l=tn.dot(_n),o=tn.dot(Vr),c=_n.dot(_n),h=_n.dot(Vr),d=a*c-l*l;if(d===0)return s.set(0,0,0),null;const u=1/d,f=(c*o-l*h)*u,x=(a*h-l*o)*u;return s.set(1-f-x,x,f)}static containsPoint(e,t,n,i){return this.getBarycoord(e,t,n,i,Mn)===null?!1:Mn.x>=0&&Mn.y>=0&&Mn.x+Mn.y<=1}static getInterpolation(e,t,n,i,s,a,l,o){return this.getBarycoord(e,t,n,i,Mn)===null?(o.x=0,o.y=0,"z"in o&&(o.z=0),"w"in o&&(o.w=0),null):(o.setScalar(0),o.addScaledVector(s,Mn.x),o.addScaledVector(a,Mn.y),o.addScaledVector(l,Mn.z),o)}static getInterpolatedAttribute(e,t,n,i,s,a){return qr.setScalar(0),Yr.setScalar(0),$r.setScalar(0),qr.fromBufferAttribute(e,t),Yr.fromBufferAttribute(e,n),$r.fromBufferAttribute(e,i),a.setScalar(0),a.addScaledVector(qr,s.x),a.addScaledVector(Yr,s.y),a.addScaledVector($r,s.z),a}static isFrontFacing(e,t,n,i){return tn.subVectors(n,t),_n.subVectors(e,t),tn.cross(_n).dot(i)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,i){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[i]),this}setFromAttributeAndIndices(e,t,n,i){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,i),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return tn.subVectors(this.c,this.b),_n.subVectors(this.a,this.b),tn.cross(_n).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return $t.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return $t.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,i,s){return $t.getInterpolation(e,this.a,this.b,this.c,t,n,i,s)}containsPoint(e){return $t.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return $t.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,i=this.b,s=this.c;let a,l;wi.subVectors(i,n),bi.subVectors(s,n),Gr.subVectors(e,n);const o=wi.dot(Gr),c=bi.dot(Gr);if(o<=0&&c<=0)return t.copy(n);Wr.subVectors(e,i);const h=wi.dot(Wr),d=bi.dot(Wr);if(h>=0&&d<=h)return t.copy(i);const u=o*d-h*c;if(u<=0&&o>=0&&h<=0)return a=o/(o-h),t.copy(n).addScaledVector(wi,a);Xr.subVectors(e,s);const f=wi.dot(Xr),x=bi.dot(Xr);if(x>=0&&f<=x)return t.copy(s);const g=f*c-o*x;if(g<=0&&c>=0&&x<=0)return l=c/(c-x),t.copy(n).addScaledVector(bi,l);const m=h*x-f*d;if(m<=0&&d-h>=0&&f-x>=0)return Ul.subVectors(s,i),l=(d-h)/(d-h+(f-x)),t.copy(i).addScaledVector(Ul,l);const p=1/(m+g+u);return a=g*p,l=u*p,t.copy(n).addScaledVector(wi,a).addScaledVector(bi,l)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}const Uh={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Nn={h:0,s:0,l:0},Os={h:0,s:0,l:0};function Kr(r,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?r+(e-r)*6*t:t<1/2?e:t<2/3?r+(e-r)*6*(2/3-t):r}class Ve{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const i=e;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Lt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,$e.toWorkingColorSpace(this,t),this}setRGB(e,t,n,i=$e.workingColorSpace){return this.r=e,this.g=t,this.b=n,$e.toWorkingColorSpace(this,i),this}setHSL(e,t,n,i=$e.workingColorSpace){if(e=ou(e,1),t=Nt(t,0,1),n=Nt(n,0,1),t===0)this.r=this.g=this.b=n;else{const s=n<=.5?n*(1+t):n+t-n*t,a=2*n-s;this.r=Kr(a,s,e+1/3),this.g=Kr(a,s,e),this.b=Kr(a,s,e-1/3)}return $e.toWorkingColorSpace(this,i),this}setStyle(e,t=Lt){function n(s){s!==void 0&&parseFloat(s)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(e)){let s;const a=i[1],l=i[2];switch(a){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(l))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,t);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(l))return n(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,t);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(l))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(e)){const s=i[1],a=s.length;if(a===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(s,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Lt){const n=Uh[e.toLowerCase()];return n!==void 0?this.setHex(n,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=En(e.r),this.g=En(e.g),this.b=En(e.b),this}copyLinearToSRGB(e){return this.r=Oi(e.r),this.g=Oi(e.g),this.b=Oi(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Lt){return $e.fromWorkingColorSpace(At.copy(this),e),Math.round(Nt(At.r*255,0,255))*65536+Math.round(Nt(At.g*255,0,255))*256+Math.round(Nt(At.b*255,0,255))}getHexString(e=Lt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=$e.workingColorSpace){$e.fromWorkingColorSpace(At.copy(this),t);const n=At.r,i=At.g,s=At.b,a=Math.max(n,i,s),l=Math.min(n,i,s);let o,c;const h=(l+a)/2;if(l===a)o=0,c=0;else{const d=a-l;switch(c=h<=.5?d/(a+l):d/(2-a-l),a){case n:o=(i-s)/d+(i<s?6:0);break;case i:o=(s-n)/d+2;break;case s:o=(n-i)/d+4;break}o/=6}return e.h=o,e.s=c,e.l=h,e}getRGB(e,t=$e.workingColorSpace){return $e.fromWorkingColorSpace(At.copy(this),t),e.r=At.r,e.g=At.g,e.b=At.b,e}getStyle(e=Lt){$e.fromWorkingColorSpace(At.copy(this),e);const t=At.r,n=At.g,i=At.b;return e!==Lt?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(e,t,n){return this.getHSL(Nn),this.setHSL(Nn.h+e,Nn.s+t,Nn.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Nn),e.getHSL(Os);const n=Dr(Nn.h,Os.h,t),i=Dr(Nn.s,Os.s,t),s=Dr(Nn.l,Os.l,t);return this.setHSL(n,i,s),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,i=this.b,s=e.elements;return this.r=s[0]*t+s[3]*n+s[6]*i,this.g=s[1]*t+s[4]*n+s[7]*i,this.b=s[2]*t+s[5]*n+s[8]*i,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const At=new Ve;Ve.NAMES=Uh;let bu=0;class di extends Yi{static get type(){return"Material"}get type(){return this.constructor.type}set type(e){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:bu++}),this.uuid=Wn(),this.name="",this.blending=ai,this.side=Xn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=za,this.blendDst=Ha,this.blendEquation=ni,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ve(0,0,0),this.blendAlpha=0,this.depthFunc=Bi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=yl,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=mi,this.stencilZFail=mi,this.stencilZPass=mi,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);continue}const i=this[t];if(i===void 0){console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==ai&&(n.blending=this.blending),this.side!==Xn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==za&&(n.blendSrc=this.blendSrc),this.blendDst!==Ha&&(n.blendDst=this.blendDst),this.blendEquation!==ni&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Bi&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==yl&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==mi&&(n.stencilFail=this.stencilFail),this.stencilZFail!==mi&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==mi&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(s){const a=[];for(const l in s){const o=s[l];delete o.metadata,a.push(o)}return a}if(t){const s=i(e.textures),a=i(e.images);s.length>0&&(n.textures=s),a.length>0&&(n.images=a)}return n}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const i=t.length;n=new Array(i);for(let s=0;s!==i;++s)n[s]=t[s].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class vt extends di{static get type(){return"MeshBasicMaterial"}constructor(e){super(),this.isMeshBasicMaterial=!0,this.color=new Ve(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pn,this.combine=Xo,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const mt=new G,Fs=new Ue;class gt{constructor(e,t,n=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=bo,this.updateRanges=[],this.gpuType=un,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let i=0,s=this.itemSize;i<s;i++)this.array[e+i]=t.array[n+i];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Fs.fromBufferAttribute(this,t),Fs.applyMatrix3(e),this.setXY(t,Fs.x,Fs.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)mt.fromBufferAttribute(this,t),mt.applyMatrix3(e),this.setXYZ(t,mt.x,mt.y,mt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)mt.fromBufferAttribute(this,t),mt.applyMatrix4(e),this.setXYZ(t,mt.x,mt.y,mt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)mt.fromBufferAttribute(this,t),mt.applyNormalMatrix(e),this.setXYZ(t,mt.x,mt.y,mt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)mt.fromBufferAttribute(this,t),mt.transformDirection(e),this.setXYZ(t,mt.x,mt.y,mt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=hn(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=et(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=hn(t,this.array)),t}setX(e,t){return this.normalized&&(t=et(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=hn(t,this.array)),t}setY(e,t){return this.normalized&&(t=et(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=hn(t,this.array)),t}setZ(e,t){return this.normalized&&(t=et(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=hn(t,this.array)),t}setW(e,t){return this.normalized&&(t=et(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=et(t,this.array),n=et(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,i){return e*=this.itemSize,this.normalized&&(t=et(t,this.array),n=et(n,this.array),i=et(i,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this}setXYZW(e,t,n,i,s){return e*=this.itemSize,this.normalized&&(t=et(t,this.array),n=et(n,this.array),i=et(i,this.array),s=et(s,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this.array[e+3]=s,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==bo&&(e.usage=this.usage),e}}class kh extends gt{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class Oh extends gt{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class xt extends gt{constructor(e,t,n){super(new Float32Array(e),t,n)}}let Eu=0;const Xt=new tt,jr=new pt,Ei=new G,zt=new hi,ts=new hi,Mt=new G;class Ct extends Yi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Eu++}),this.uuid=Wn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Ph(e)?Oh:kh)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const s=new Fe().getNormalMatrix(e);n.applyNormalMatrix(s),n.needsUpdate=!0}const i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(e),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return Xt.makeRotationFromQuaternion(e),this.applyMatrix4(Xt),this}rotateX(e){return Xt.makeRotationX(e),this.applyMatrix4(Xt),this}rotateY(e){return Xt.makeRotationY(e),this.applyMatrix4(Xt),this}rotateZ(e){return Xt.makeRotationZ(e),this.applyMatrix4(Xt),this}translate(e,t,n){return Xt.makeTranslation(e,t,n),this.applyMatrix4(Xt),this}scale(e,t,n){return Xt.makeScale(e,t,n),this.applyMatrix4(Xt),this}lookAt(e){return jr.lookAt(e),jr.updateMatrix(),this.applyMatrix4(jr.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ei).negate(),this.translate(Ei.x,Ei.y,Ei.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let i=0,s=e.length;i<s;i++){const a=e[i];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new xt(n,3))}else{for(let n=0,i=t.count;n<i;n++){const s=e[n];t.setXYZ(n,s.x,s.y,s.z||0)}e.length>t.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new hi);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new G(-1/0,-1/0,-1/0),new G(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,i=t.length;n<i;n++){const s=t[n];zt.setFromBufferAttribute(s),this.morphTargetsRelative?(Mt.addVectors(this.boundingBox.min,zt.min),this.boundingBox.expandByPoint(Mt),Mt.addVectors(this.boundingBox.max,zt.max),this.boundingBox.expandByPoint(Mt)):(this.boundingBox.expandByPoint(zt.min),this.boundingBox.expandByPoint(zt.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new $i);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new G,1/0);return}if(e){const n=this.boundingSphere.center;if(zt.setFromBufferAttribute(e),t)for(let s=0,a=t.length;s<a;s++){const l=t[s];ts.setFromBufferAttribute(l),this.morphTargetsRelative?(Mt.addVectors(zt.min,ts.min),zt.expandByPoint(Mt),Mt.addVectors(zt.max,ts.max),zt.expandByPoint(Mt)):(zt.expandByPoint(ts.min),zt.expandByPoint(ts.max))}zt.getCenter(n);let i=0;for(let s=0,a=e.count;s<a;s++)Mt.fromBufferAttribute(e,s),i=Math.max(i,n.distanceToSquared(Mt));if(t)for(let s=0,a=t.length;s<a;s++){const l=t[s],o=this.morphTargetsRelative;for(let c=0,h=l.count;c<h;c++)Mt.fromBufferAttribute(l,c),o&&(Ei.fromBufferAttribute(e,c),Mt.add(Ei)),i=Math.max(i,n.distanceToSquared(Mt))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,i=t.normal,s=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new gt(new Float32Array(4*n.count),4));const a=this.getAttribute("tangent"),l=[],o=[];for(let T=0;T<n.count;T++)l[T]=new G,o[T]=new G;const c=new G,h=new G,d=new G,u=new Ue,f=new Ue,x=new Ue,g=new G,m=new G;function p(T,v,_){c.fromBufferAttribute(n,T),h.fromBufferAttribute(n,v),d.fromBufferAttribute(n,_),u.fromBufferAttribute(s,T),f.fromBufferAttribute(s,v),x.fromBufferAttribute(s,_),h.sub(c),d.sub(c),f.sub(u),x.sub(u);const E=1/(f.x*x.y-x.x*f.y);isFinite(E)&&(g.copy(h).multiplyScalar(x.y).addScaledVector(d,-f.y).multiplyScalar(E),m.copy(d).multiplyScalar(f.x).addScaledVector(h,-x.x).multiplyScalar(E),l[T].add(g),l[v].add(g),l[_].add(g),o[T].add(m),o[v].add(m),o[_].add(m))}let S=this.groups;S.length===0&&(S=[{start:0,count:e.count}]);for(let T=0,v=S.length;T<v;++T){const _=S[T],E=_.start,R=_.count;for(let P=E,L=E+R;P<L;P+=3)p(e.getX(P+0),e.getX(P+1),e.getX(P+2))}const y=new G,M=new G,I=new G,w=new G;function b(T){I.fromBufferAttribute(i,T),w.copy(I);const v=l[T];y.copy(v),y.sub(I.multiplyScalar(I.dot(v))).normalize(),M.crossVectors(w,v);const E=M.dot(o[T])<0?-1:1;a.setXYZW(T,y.x,y.y,y.z,E)}for(let T=0,v=S.length;T<v;++T){const _=S[T],E=_.start,R=_.count;for(let P=E,L=E+R;P<L;P+=3)b(e.getX(P+0)),b(e.getX(P+1)),b(e.getX(P+2))}}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new gt(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let u=0,f=n.count;u<f;u++)n.setXYZ(u,0,0,0);const i=new G,s=new G,a=new G,l=new G,o=new G,c=new G,h=new G,d=new G;if(e)for(let u=0,f=e.count;u<f;u+=3){const x=e.getX(u+0),g=e.getX(u+1),m=e.getX(u+2);i.fromBufferAttribute(t,x),s.fromBufferAttribute(t,g),a.fromBufferAttribute(t,m),h.subVectors(a,s),d.subVectors(i,s),h.cross(d),l.fromBufferAttribute(n,x),o.fromBufferAttribute(n,g),c.fromBufferAttribute(n,m),l.add(h),o.add(h),c.add(h),n.setXYZ(x,l.x,l.y,l.z),n.setXYZ(g,o.x,o.y,o.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let u=0,f=t.count;u<f;u+=3)i.fromBufferAttribute(t,u+0),s.fromBufferAttribute(t,u+1),a.fromBufferAttribute(t,u+2),h.subVectors(a,s),d.subVectors(i,s),h.cross(d),n.setXYZ(u+0,h.x,h.y,h.z),n.setXYZ(u+1,h.x,h.y,h.z),n.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Mt.fromBufferAttribute(e,t),Mt.normalize(),e.setXYZ(t,Mt.x,Mt.y,Mt.z)}toNonIndexed(){function e(l,o){const c=l.array,h=l.itemSize,d=l.normalized,u=new c.constructor(o.length*h);let f=0,x=0;for(let g=0,m=o.length;g<m;g++){l.isInterleavedBufferAttribute?f=o[g]*l.data.stride+l.offset:f=o[g]*h;for(let p=0;p<h;p++)u[x++]=c[f++]}return new gt(u,h,d)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new Ct,n=this.index.array,i=this.attributes;for(const l in i){const o=i[l],c=e(o,n);t.setAttribute(l,c)}const s=this.morphAttributes;for(const l in s){const o=[],c=s[l];for(let h=0,d=c.length;h<d;h++){const u=c[h],f=e(u,n);o.push(f)}t.morphAttributes[l]=o}t.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let l=0,o=a.length;l<o;l++){const c=a[l];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){const e={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){const o=this.parameters;for(const c in o)o[c]!==void 0&&(e[c]=o[c]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const o in n){const c=n[o];e.data.attributes[o]=c.toJSON(e.data)}const i={};let s=!1;for(const o in this.morphAttributes){const c=this.morphAttributes[o],h=[];for(let d=0,u=c.length;d<u;d++){const f=c[d];h.push(f.toJSON(e.data))}h.length>0&&(i[o]=h,s=!0)}s&&(e.data.morphAttributes=i,e.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));const l=this.boundingSphere;return l!==null&&(e.data.boundingSphere={center:l.center.toArray(),radius:l.radius}),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone(t));const i=e.attributes;for(const c in i){const h=i[c];this.setAttribute(c,h.clone(t))}const s=e.morphAttributes;for(const c in s){const h=[],d=s[c];for(let u=0,f=d.length;u<f;u++)h.push(d[u].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;const a=e.groups;for(let c=0,h=a.length;c<h;c++){const d=a[c];this.addGroup(d.start,d.count,d.materialIndex)}const l=e.boundingBox;l!==null&&(this.boundingBox=l.clone());const o=e.boundingSphere;return o!==null&&(this.boundingSphere=o.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const kl=new tt,jn=new Lh,Bs=new $i,Ol=new G,zs=new G,Hs=new G,Vs=new G,Zr=new G,Gs=new G,Fl=new G,Ws=new G;class Ge extends pt{constructor(e=new Ct,t=new vt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,a=i.length;s<a;s++){const l=i[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[l]=s}}}}getVertexPosition(e,t){const n=this.geometry,i=n.attributes.position,s=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(i,e);const l=this.morphTargetInfluences;if(s&&l){Gs.set(0,0,0);for(let o=0,c=s.length;o<c;o++){const h=l[o],d=s[o];h!==0&&(Zr.fromBufferAttribute(d,e),a?Gs.addScaledVector(Zr,h):Gs.addScaledVector(Zr.sub(t),h))}t.add(Gs)}return t}raycast(e,t){const n=this.geometry,i=this.material,s=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Bs.copy(n.boundingSphere),Bs.applyMatrix4(s),jn.copy(e.ray).recast(e.near),!(Bs.containsPoint(jn.origin)===!1&&(jn.intersectSphere(Bs,Ol)===null||jn.origin.distanceToSquared(Ol)>(e.far-e.near)**2))&&(kl.copy(s).invert(),jn.copy(e.ray).applyMatrix4(kl),!(n.boundingBox!==null&&jn.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,jn)))}_computeIntersections(e,t,n){let i;const s=this.geometry,a=this.material,l=s.index,o=s.attributes.position,c=s.attributes.uv,h=s.attributes.uv1,d=s.attributes.normal,u=s.groups,f=s.drawRange;if(l!==null)if(Array.isArray(a))for(let x=0,g=u.length;x<g;x++){const m=u[x],p=a[m.materialIndex],S=Math.max(m.start,f.start),y=Math.min(l.count,Math.min(m.start+m.count,f.start+f.count));for(let M=S,I=y;M<I;M+=3){const w=l.getX(M),b=l.getX(M+1),T=l.getX(M+2);i=Xs(this,p,e,n,c,h,d,w,b,T),i&&(i.faceIndex=Math.floor(M/3),i.face.materialIndex=m.materialIndex,t.push(i))}}else{const x=Math.max(0,f.start),g=Math.min(l.count,f.start+f.count);for(let m=x,p=g;m<p;m+=3){const S=l.getX(m),y=l.getX(m+1),M=l.getX(m+2);i=Xs(this,a,e,n,c,h,d,S,y,M),i&&(i.faceIndex=Math.floor(m/3),t.push(i))}}else if(o!==void 0)if(Array.isArray(a))for(let x=0,g=u.length;x<g;x++){const m=u[x],p=a[m.materialIndex],S=Math.max(m.start,f.start),y=Math.min(o.count,Math.min(m.start+m.count,f.start+f.count));for(let M=S,I=y;M<I;M+=3){const w=M,b=M+1,T=M+2;i=Xs(this,p,e,n,c,h,d,w,b,T),i&&(i.faceIndex=Math.floor(M/3),i.face.materialIndex=m.materialIndex,t.push(i))}}else{const x=Math.max(0,f.start),g=Math.min(o.count,f.start+f.count);for(let m=x,p=g;m<p;m+=3){const S=m,y=m+1,M=m+2;i=Xs(this,a,e,n,c,h,d,S,y,M),i&&(i.faceIndex=Math.floor(m/3),t.push(i))}}}}function Tu(r,e,t,n,i,s,a,l){let o;if(e.side===Ot?o=n.intersectTriangle(a,s,i,!0,l):o=n.intersectTriangle(i,s,a,e.side===Xn,l),o===null)return null;Ws.copy(l),Ws.applyMatrix4(r.matrixWorld);const c=t.ray.origin.distanceTo(Ws);return c<t.near||c>t.far?null:{distance:c,point:Ws.clone(),object:r}}function Xs(r,e,t,n,i,s,a,l,o,c){r.getVertexPosition(l,zs),r.getVertexPosition(o,Hs),r.getVertexPosition(c,Vs);const h=Tu(r,e,t,n,zs,Hs,Vs,Fl);if(h){const d=new G;$t.getBarycoord(Fl,zs,Hs,Vs,d),i&&(h.uv=$t.getInterpolatedAttribute(i,l,o,c,d,new Ue)),s&&(h.uv1=$t.getInterpolatedAttribute(s,l,o,c,d,new Ue)),a&&(h.normal=$t.getInterpolatedAttribute(a,l,o,c,d,new G),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const u={a:l,b:o,c,normal:new G,materialIndex:0};$t.getNormal(zs,Hs,Vs,u.normal),h.face=u,h.barycoord=d}return h}class Ut extends Ct{constructor(e=1,t=1,n=1,i=1,s=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:i,heightSegments:s,depthSegments:a};const l=this;i=Math.floor(i),s=Math.floor(s),a=Math.floor(a);const o=[],c=[],h=[],d=[];let u=0,f=0;x("z","y","x",-1,-1,n,t,e,a,s,0),x("z","y","x",1,-1,n,t,-e,a,s,1),x("x","z","y",1,1,e,n,t,i,a,2),x("x","z","y",1,-1,e,n,-t,i,a,3),x("x","y","z",1,-1,e,t,n,i,s,4),x("x","y","z",-1,-1,e,t,-n,i,s,5),this.setIndex(o),this.setAttribute("position",new xt(c,3)),this.setAttribute("normal",new xt(h,3)),this.setAttribute("uv",new xt(d,2));function x(g,m,p,S,y,M,I,w,b,T,v){const _=M/b,E=I/T,R=M/2,P=I/2,L=w/2,k=b+1,O=T+1;let W=0,B=0;const te=new G;for(let ie=0;ie<O;ie++){const ae=ie*E-P;for(let ve=0;ve<k;ve++){const $=ve*_-R;te[g]=$*S,te[m]=ae*y,te[p]=L,c.push(te.x,te.y,te.z),te[g]=0,te[m]=0,te[p]=w>0?1:-1,h.push(te.x,te.y,te.z),d.push(ve/b),d.push(1-ie/T),W+=1}}for(let ie=0;ie<T;ie++)for(let ae=0;ae<b;ae++){const ve=u+ae+k*ie,$=u+ae+k*(ie+1),N=u+(ae+1)+k*(ie+1),V=u+(ae+1)+k*ie;o.push(ve,$,V),o.push($,N,V),B+=6}l.addGroup(f,B,v),f+=B,u+=W}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Ut(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}function Xi(r){const e={};for(const t in r){e[t]={};for(const n in r[t]){const i=r[t][n];i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)?i.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=i.clone():Array.isArray(i)?e[t][n]=i.slice():e[t][n]=i}}return e}function Pt(r){const e={};for(let t=0;t<r.length;t++){const n=Xi(r[t]);for(const i in n)e[i]=n[i]}return e}function Au(r){const e=[];for(let t=0;t<r.length;t++)e.push(r[t].clone());return e}function Fh(r){const e=r.getRenderTarget();return e===null?r.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:$e.workingColorSpace}const Cu={clone:Xi,merge:Pt};var Ru=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Pu=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class An extends di{static get type(){return"ShaderMaterial"}constructor(e){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Ru,this.fragmentShader=Pu,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Xi(e.uniforms),this.uniformsGroups=Au(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const i in this.uniforms){const a=this.uniforms[i].value;a&&a.isTexture?t.uniforms[i]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[i]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[i]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[i]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[i]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[i]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[i]={type:"m4",value:a.toArray()}:t.uniforms[i]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}}class Bh extends pt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new tt,this.projectionMatrix=new tt,this.projectionMatrixInverse=new tt,this.coordinateSystem=bn}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const Un=new G,Bl=new Ue,zl=new Ue;class qt extends Bh{constructor(e=50,t=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=Eo*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(Ir*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Eo*2*Math.atan(Math.tan(Ir*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Un.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Un.x,Un.y).multiplyScalar(-e/Un.z),Un.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Un.x,Un.y).multiplyScalar(-e/Un.z)}getViewSize(e,t){return this.getViewBounds(e,Bl,zl),t.subVectors(zl,Bl)}setViewOffset(e,t,n,i,s,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(Ir*.5*this.fov)/this.zoom,n=2*t,i=this.aspect*n,s=-.5*i;const a=this.view;if(this.view!==null&&this.view.enabled){const o=a.fullWidth,c=a.fullHeight;s+=a.offsetX*i/o,t-=a.offsetY*n/c,i*=a.width/o,n*=a.height/c}const l=this.filmOffset;l!==0&&(s+=e*l/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+i,t,t-n,e,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}const Ti=-90,Ai=1;class Iu extends pt{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const i=new qt(Ti,Ai,e,t);i.layers=this.layers,this.add(i);const s=new qt(Ti,Ai,e,t);s.layers=this.layers,this.add(s);const a=new qt(Ti,Ai,e,t);a.layers=this.layers,this.add(a);const l=new qt(Ti,Ai,e,t);l.layers=this.layers,this.add(l);const o=new qt(Ti,Ai,e,t);o.layers=this.layers,this.add(o);const c=new qt(Ti,Ai,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,i,s,a,l,o]=t;for(const c of t)this.remove(c);if(e===bn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),l.up.set(0,1,0),l.lookAt(0,0,1),o.up.set(0,1,0),o.lookAt(0,0,-1);else if(e===xr)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),l.up.set(0,-1,0),l.lookAt(0,0,1),o.up.set(0,-1,0),o.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[s,a,l,o,c,h]=this.children,d=e.getRenderTarget(),u=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),x=e.xr.enabled;e.xr.enabled=!1;const g=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,e.setRenderTarget(n,0,i),e.render(t,s),e.setRenderTarget(n,1,i),e.render(t,a),e.setRenderTarget(n,2,i),e.render(t,l),e.setRenderTarget(n,3,i),e.render(t,o),e.setRenderTarget(n,4,i),e.render(t,c),n.texture.generateMipmaps=g,e.setRenderTarget(n,5,i),e.render(t,h),e.setRenderTarget(d,u,f),e.xr.enabled=x,n.texture.needsPMREMUpdate=!0}}class zh extends bt{constructor(e,t,n,i,s,a,l,o,c,h){e=e!==void 0?e:[],t=t!==void 0?t:zi,super(e,t,n,i,s,a,l,o,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class Du extends ci{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},i=[n,n,n,n,n,n];this.texture=new zh(i,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.format,t.type,t.anisotropy,t.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=t.generateMipmaps!==void 0?t.generateMipmaps:!1,this.texture.minFilter=t.minFilter!==void 0?t.minFilter:Kt}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new Ut(5,5,5),s=new An({name:"CubemapFromEquirect",uniforms:Xi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ot,blending:Vn});s.uniforms.tEquirect.value=t;const a=new Ge(i,s),l=t.minFilter;return t.minFilter===ri&&(t.minFilter=Kt),new Iu(1,10,this).update(e,a),t.minFilter=l,a.geometry.dispose(),a.material.dispose(),this}clear(e,t,n,i){const s=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,i);e.setRenderTarget(s)}}const Jr=new G,Lu=new G,Nu=new Fe;class ei{constructor(e=new G(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,i){return this.normal.set(e,t,n),this.constant=i,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const i=Jr.subVectors(n,t).cross(Lu.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(i,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){const n=e.delta(Jr),i=this.normal.dot(n);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const s=-(e.start.dot(this.normal)+this.constant)/i;return s<0||s>1?null:t.copy(e.start).addScaledVector(n,s)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||Nu.getNormalMatrix(e),i=this.coplanarPoint(Jr).applyMatrix4(e),s=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(s),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Zn=new $i,qs=new G;class Qo{constructor(e=new ei,t=new ei,n=new ei,i=new ei,s=new ei,a=new ei){this.planes=[e,t,n,i,s,a]}set(e,t,n,i,s,a){const l=this.planes;return l[0].copy(e),l[1].copy(t),l[2].copy(n),l[3].copy(i),l[4].copy(s),l[5].copy(a),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=bn){const n=this.planes,i=e.elements,s=i[0],a=i[1],l=i[2],o=i[3],c=i[4],h=i[5],d=i[6],u=i[7],f=i[8],x=i[9],g=i[10],m=i[11],p=i[12],S=i[13],y=i[14],M=i[15];if(n[0].setComponents(o-s,u-c,m-f,M-p).normalize(),n[1].setComponents(o+s,u+c,m+f,M+p).normalize(),n[2].setComponents(o+a,u+h,m+x,M+S).normalize(),n[3].setComponents(o-a,u-h,m-x,M-S).normalize(),n[4].setComponents(o-l,u-d,m-g,M-y).normalize(),t===bn)n[5].setComponents(o+l,u+d,m+g,M+y).normalize();else if(t===xr)n[5].setComponents(l,d,g,y).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Zn.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Zn.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Zn)}intersectsSprite(e){return Zn.center.set(0,0,0),Zn.radius=.7071067811865476,Zn.applyMatrix4(e.matrixWorld),this.intersectsSphere(Zn)}intersectsSphere(e){const t=this.planes,n=e.center,i=-e.radius;for(let s=0;s<6;s++)if(t[s].distanceToPoint(n)<i)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const i=t[n];if(qs.x=i.normal.x>0?e.max.x:e.min.x,qs.y=i.normal.y>0?e.max.y:e.min.y,qs.z=i.normal.z>0?e.max.z:e.min.z,i.distanceToPoint(qs)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function Hh(){let r=null,e=!1,t=null,n=null;function i(s,a){t(s,a),n=r.requestAnimationFrame(i)}return{start:function(){e!==!0&&t!==null&&(n=r.requestAnimationFrame(i),e=!0)},stop:function(){r.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(s){t=s},setContext:function(s){r=s}}}function Uu(r){const e=new WeakMap;function t(l,o){const c=l.array,h=l.usage,d=c.byteLength,u=r.createBuffer();r.bindBuffer(o,u),r.bufferData(o,c,h),l.onUploadCallback();let f;if(c instanceof Float32Array)f=r.FLOAT;else if(c instanceof Uint16Array)l.isFloat16BufferAttribute?f=r.HALF_FLOAT:f=r.UNSIGNED_SHORT;else if(c instanceof Int16Array)f=r.SHORT;else if(c instanceof Uint32Array)f=r.UNSIGNED_INT;else if(c instanceof Int32Array)f=r.INT;else if(c instanceof Int8Array)f=r.BYTE;else if(c instanceof Uint8Array)f=r.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)f=r.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:u,type:f,bytesPerElement:c.BYTES_PER_ELEMENT,version:l.version,size:d}}function n(l,o,c){const h=o.array,d=o.updateRanges;if(r.bindBuffer(c,l),d.length===0)r.bufferSubData(c,0,h);else{d.sort((f,x)=>f.start-x.start);let u=0;for(let f=1;f<d.length;f++){const x=d[u],g=d[f];g.start<=x.start+x.count+1?x.count=Math.max(x.count,g.start+g.count-x.start):(++u,d[u]=g)}d.length=u+1;for(let f=0,x=d.length;f<x;f++){const g=d[f];r.bufferSubData(c,g.start*h.BYTES_PER_ELEMENT,h,g.start,g.count)}o.clearUpdateRanges()}o.onUploadCallback()}function i(l){return l.isInterleavedBufferAttribute&&(l=l.data),e.get(l)}function s(l){l.isInterleavedBufferAttribute&&(l=l.data);const o=e.get(l);o&&(r.deleteBuffer(o.buffer),e.delete(l))}function a(l,o){if(l.isInterleavedBufferAttribute&&(l=l.data),l.isGLBufferAttribute){const h=e.get(l);(!h||h.version<l.version)&&e.set(l,{buffer:l.buffer,type:l.type,bytesPerElement:l.elementSize,version:l.version});return}const c=e.get(l);if(c===void 0)e.set(l,t(l,o));else if(c.version<l.version){if(c.size!==l.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,l,o),c.version=l.version}}return{get:i,remove:s,update:a}}class sn extends Ct{constructor(e=1,t=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:i};const s=e/2,a=t/2,l=Math.floor(n),o=Math.floor(i),c=l+1,h=o+1,d=e/l,u=t/o,f=[],x=[],g=[],m=[];for(let p=0;p<h;p++){const S=p*u-a;for(let y=0;y<c;y++){const M=y*d-s;x.push(M,-S,0),g.push(0,0,1),m.push(y/l),m.push(1-p/o)}}for(let p=0;p<o;p++)for(let S=0;S<l;S++){const y=S+c*p,M=S+c*(p+1),I=S+1+c*(p+1),w=S+1+c*p;f.push(y,M,w),f.push(M,I,w)}this.setIndex(f),this.setAttribute("position",new xt(x,3)),this.setAttribute("normal",new xt(g,3)),this.setAttribute("uv",new xt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new sn(e.width,e.height,e.widthSegments,e.heightSegments)}}var ku=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Ou=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Fu=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Bu=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,zu=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Hu=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Vu=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Gu=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Wu=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Xu=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,qu=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Yu=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,$u=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Ku=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,ju=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Zu=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Ju=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Qu=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,ef=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,tf=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,nf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,sf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,rf=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,af=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,of=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,lf=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,cf=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,hf=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,df=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,uf=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,ff="gl_FragColor = linearToOutputTexel( gl_FragColor );",pf=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,mf=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,gf=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,xf=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,vf=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,yf=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,_f=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Mf=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Sf=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,wf=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,bf=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Ef=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Tf=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Af=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Cf=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,Rf=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,Pf=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,If=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Df=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Lf=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Nf=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Uf=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,kf=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Of=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Ff=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Bf=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,zf=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Hf=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Vf=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Gf=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Wf=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Xf=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,qf=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Yf=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,$f=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Kf=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,jf=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Zf=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Jf=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Qf=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ep=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,tp=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,np=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ip=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,sp=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,rp=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,ap=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,op=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,lp=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,cp=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,hp=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,dp=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,up=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,fp=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,pp=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,mp=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,gp=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,xp=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,vp=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,yp=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,_p=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Mp=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Sp=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,wp=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,bp=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Ep=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Tp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Ap=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Cp=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Rp=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Pp=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Ip=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
		
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
		
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		
		#else
		
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Dp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Lp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Np=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Up=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const kp=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Op=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Fp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Bp=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,zp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Hp=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Vp=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Gp=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Wp=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Xp=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,qp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Yp=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,$p=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Kp=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,jp=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Zp=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Jp=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Qp=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,em=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,tm=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,nm=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,im=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,sm=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,rm=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,am=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,om=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,lm=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,cm=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,hm=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,dm=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,um=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,fm=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,pm=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,mm=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,ze={alphahash_fragment:ku,alphahash_pars_fragment:Ou,alphamap_fragment:Fu,alphamap_pars_fragment:Bu,alphatest_fragment:zu,alphatest_pars_fragment:Hu,aomap_fragment:Vu,aomap_pars_fragment:Gu,batching_pars_vertex:Wu,batching_vertex:Xu,begin_vertex:qu,beginnormal_vertex:Yu,bsdfs:$u,iridescence_fragment:Ku,bumpmap_pars_fragment:ju,clipping_planes_fragment:Zu,clipping_planes_pars_fragment:Ju,clipping_planes_pars_vertex:Qu,clipping_planes_vertex:ef,color_fragment:tf,color_pars_fragment:nf,color_pars_vertex:sf,color_vertex:rf,common:af,cube_uv_reflection_fragment:of,defaultnormal_vertex:lf,displacementmap_pars_vertex:cf,displacementmap_vertex:hf,emissivemap_fragment:df,emissivemap_pars_fragment:uf,colorspace_fragment:ff,colorspace_pars_fragment:pf,envmap_fragment:mf,envmap_common_pars_fragment:gf,envmap_pars_fragment:xf,envmap_pars_vertex:vf,envmap_physical_pars_fragment:Rf,envmap_vertex:yf,fog_vertex:_f,fog_pars_vertex:Mf,fog_fragment:Sf,fog_pars_fragment:wf,gradientmap_pars_fragment:bf,lightmap_pars_fragment:Ef,lights_lambert_fragment:Tf,lights_lambert_pars_fragment:Af,lights_pars_begin:Cf,lights_toon_fragment:Pf,lights_toon_pars_fragment:If,lights_phong_fragment:Df,lights_phong_pars_fragment:Lf,lights_physical_fragment:Nf,lights_physical_pars_fragment:Uf,lights_fragment_begin:kf,lights_fragment_maps:Of,lights_fragment_end:Ff,logdepthbuf_fragment:Bf,logdepthbuf_pars_fragment:zf,logdepthbuf_pars_vertex:Hf,logdepthbuf_vertex:Vf,map_fragment:Gf,map_pars_fragment:Wf,map_particle_fragment:Xf,map_particle_pars_fragment:qf,metalnessmap_fragment:Yf,metalnessmap_pars_fragment:$f,morphinstance_vertex:Kf,morphcolor_vertex:jf,morphnormal_vertex:Zf,morphtarget_pars_vertex:Jf,morphtarget_vertex:Qf,normal_fragment_begin:ep,normal_fragment_maps:tp,normal_pars_fragment:np,normal_pars_vertex:ip,normal_vertex:sp,normalmap_pars_fragment:rp,clearcoat_normal_fragment_begin:ap,clearcoat_normal_fragment_maps:op,clearcoat_pars_fragment:lp,iridescence_pars_fragment:cp,opaque_fragment:hp,packing:dp,premultiplied_alpha_fragment:up,project_vertex:fp,dithering_fragment:pp,dithering_pars_fragment:mp,roughnessmap_fragment:gp,roughnessmap_pars_fragment:xp,shadowmap_pars_fragment:vp,shadowmap_pars_vertex:yp,shadowmap_vertex:_p,shadowmask_pars_fragment:Mp,skinbase_vertex:Sp,skinning_pars_vertex:wp,skinning_vertex:bp,skinnormal_vertex:Ep,specularmap_fragment:Tp,specularmap_pars_fragment:Ap,tonemapping_fragment:Cp,tonemapping_pars_fragment:Rp,transmission_fragment:Pp,transmission_pars_fragment:Ip,uv_pars_fragment:Dp,uv_pars_vertex:Lp,uv_vertex:Np,worldpos_vertex:Up,background_vert:kp,background_frag:Op,backgroundCube_vert:Fp,backgroundCube_frag:Bp,cube_vert:zp,cube_frag:Hp,depth_vert:Vp,depth_frag:Gp,distanceRGBA_vert:Wp,distanceRGBA_frag:Xp,equirect_vert:qp,equirect_frag:Yp,linedashed_vert:$p,linedashed_frag:Kp,meshbasic_vert:jp,meshbasic_frag:Zp,meshlambert_vert:Jp,meshlambert_frag:Qp,meshmatcap_vert:em,meshmatcap_frag:tm,meshnormal_vert:nm,meshnormal_frag:im,meshphong_vert:sm,meshphong_frag:rm,meshphysical_vert:am,meshphysical_frag:om,meshtoon_vert:lm,meshtoon_frag:cm,points_vert:hm,points_frag:dm,shadow_vert:um,shadow_frag:fm,sprite_vert:pm,sprite_frag:mm},ce={common:{diffuse:{value:new Ve(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Fe},alphaMap:{value:null},alphaMapTransform:{value:new Fe},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Fe}},envmap:{envMap:{value:null},envMapRotation:{value:new Fe},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Fe}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Fe}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Fe},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Fe},normalScale:{value:new Ue(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Fe},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Fe}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Fe}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Fe}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ve(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Ve(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Fe},alphaTest:{value:0},uvTransform:{value:new Fe}},sprite:{diffuse:{value:new Ve(16777215)},opacity:{value:1},center:{value:new Ue(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Fe},alphaMap:{value:null},alphaMapTransform:{value:new Fe},alphaTest:{value:0}}},cn={basic:{uniforms:Pt([ce.common,ce.specularmap,ce.envmap,ce.aomap,ce.lightmap,ce.fog]),vertexShader:ze.meshbasic_vert,fragmentShader:ze.meshbasic_frag},lambert:{uniforms:Pt([ce.common,ce.specularmap,ce.envmap,ce.aomap,ce.lightmap,ce.emissivemap,ce.bumpmap,ce.normalmap,ce.displacementmap,ce.fog,ce.lights,{emissive:{value:new Ve(0)}}]),vertexShader:ze.meshlambert_vert,fragmentShader:ze.meshlambert_frag},phong:{uniforms:Pt([ce.common,ce.specularmap,ce.envmap,ce.aomap,ce.lightmap,ce.emissivemap,ce.bumpmap,ce.normalmap,ce.displacementmap,ce.fog,ce.lights,{emissive:{value:new Ve(0)},specular:{value:new Ve(1118481)},shininess:{value:30}}]),vertexShader:ze.meshphong_vert,fragmentShader:ze.meshphong_frag},standard:{uniforms:Pt([ce.common,ce.envmap,ce.aomap,ce.lightmap,ce.emissivemap,ce.bumpmap,ce.normalmap,ce.displacementmap,ce.roughnessmap,ce.metalnessmap,ce.fog,ce.lights,{emissive:{value:new Ve(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ze.meshphysical_vert,fragmentShader:ze.meshphysical_frag},toon:{uniforms:Pt([ce.common,ce.aomap,ce.lightmap,ce.emissivemap,ce.bumpmap,ce.normalmap,ce.displacementmap,ce.gradientmap,ce.fog,ce.lights,{emissive:{value:new Ve(0)}}]),vertexShader:ze.meshtoon_vert,fragmentShader:ze.meshtoon_frag},matcap:{uniforms:Pt([ce.common,ce.bumpmap,ce.normalmap,ce.displacementmap,ce.fog,{matcap:{value:null}}]),vertexShader:ze.meshmatcap_vert,fragmentShader:ze.meshmatcap_frag},points:{uniforms:Pt([ce.points,ce.fog]),vertexShader:ze.points_vert,fragmentShader:ze.points_frag},dashed:{uniforms:Pt([ce.common,ce.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ze.linedashed_vert,fragmentShader:ze.linedashed_frag},depth:{uniforms:Pt([ce.common,ce.displacementmap]),vertexShader:ze.depth_vert,fragmentShader:ze.depth_frag},normal:{uniforms:Pt([ce.common,ce.bumpmap,ce.normalmap,ce.displacementmap,{opacity:{value:1}}]),vertexShader:ze.meshnormal_vert,fragmentShader:ze.meshnormal_frag},sprite:{uniforms:Pt([ce.sprite,ce.fog]),vertexShader:ze.sprite_vert,fragmentShader:ze.sprite_frag},background:{uniforms:{uvTransform:{value:new Fe},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ze.background_vert,fragmentShader:ze.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Fe}},vertexShader:ze.backgroundCube_vert,fragmentShader:ze.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ze.cube_vert,fragmentShader:ze.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ze.equirect_vert,fragmentShader:ze.equirect_frag},distanceRGBA:{uniforms:Pt([ce.common,ce.displacementmap,{referencePosition:{value:new G},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ze.distanceRGBA_vert,fragmentShader:ze.distanceRGBA_frag},shadow:{uniforms:Pt([ce.lights,ce.fog,{color:{value:new Ve(0)},opacity:{value:1}}]),vertexShader:ze.shadow_vert,fragmentShader:ze.shadow_frag}};cn.physical={uniforms:Pt([cn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Fe},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Fe},clearcoatNormalScale:{value:new Ue(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Fe},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Fe},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Fe},sheen:{value:0},sheenColor:{value:new Ve(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Fe},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Fe},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Fe},transmissionSamplerSize:{value:new Ue},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Fe},attenuationDistance:{value:0},attenuationColor:{value:new Ve(0)},specularColor:{value:new Ve(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Fe},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Fe},anisotropyVector:{value:new Ue},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Fe}}]),vertexShader:ze.meshphysical_vert,fragmentShader:ze.meshphysical_frag};const Ys={r:0,b:0,g:0},Jn=new pn,gm=new tt;function xm(r,e,t,n,i,s,a){const l=new Ve(0);let o=s===!0?0:1,c,h,d=null,u=0,f=null;function x(S){let y=S.isScene===!0?S.background:null;return y&&y.isTexture&&(y=(S.backgroundBlurriness>0?t:e).get(y)),y}function g(S){let y=!1;const M=x(S);M===null?p(l,o):M&&M.isColor&&(p(M,1),y=!0);const I=r.xr.getEnvironmentBlendMode();I==="additive"?n.buffers.color.setClear(0,0,0,1,a):I==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,a),(r.autoClear||y)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),r.clear(r.autoClearColor,r.autoClearDepth,r.autoClearStencil))}function m(S,y){const M=x(y);M&&(M.isCubeTexture||M.mapping===Sr)?(h===void 0&&(h=new Ge(new Ut(1,1,1),new An({name:"BackgroundCubeMaterial",uniforms:Xi(cn.backgroundCube.uniforms),vertexShader:cn.backgroundCube.vertexShader,fragmentShader:cn.backgroundCube.fragmentShader,side:Ot,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(I,w,b){this.matrixWorld.copyPosition(b.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(h)),Jn.copy(y.backgroundRotation),Jn.x*=-1,Jn.y*=-1,Jn.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(Jn.y*=-1,Jn.z*=-1),h.material.uniforms.envMap.value=M,h.material.uniforms.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=y.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(gm.makeRotationFromEuler(Jn)),h.material.toneMapped=$e.getTransfer(M.colorSpace)!==Qe,(d!==M||u!==M.version||f!==r.toneMapping)&&(h.material.needsUpdate=!0,d=M,u=M.version,f=r.toneMapping),h.layers.enableAll(),S.unshift(h,h.geometry,h.material,0,0,null)):M&&M.isTexture&&(c===void 0&&(c=new Ge(new sn(2,2),new An({name:"BackgroundMaterial",uniforms:Xi(cn.background.uniforms),vertexShader:cn.background.vertexShader,fragmentShader:cn.background.fragmentShader,side:Xn,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(c)),c.material.uniforms.t2D.value=M,c.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,c.material.toneMapped=$e.getTransfer(M.colorSpace)!==Qe,M.matrixAutoUpdate===!0&&M.updateMatrix(),c.material.uniforms.uvTransform.value.copy(M.matrix),(d!==M||u!==M.version||f!==r.toneMapping)&&(c.material.needsUpdate=!0,d=M,u=M.version,f=r.toneMapping),c.layers.enableAll(),S.unshift(c,c.geometry,c.material,0,0,null))}function p(S,y){S.getRGB(Ys,Fh(r)),n.buffers.color.setClear(Ys.r,Ys.g,Ys.b,y,a)}return{getClearColor:function(){return l},setClearColor:function(S,y=1){l.set(S),o=y,p(l,o)},getClearAlpha:function(){return o},setClearAlpha:function(S){o=S,p(l,o)},render:g,addToRenderList:m}}function vm(r,e){const t=r.getParameter(r.MAX_VERTEX_ATTRIBS),n={},i=u(null);let s=i,a=!1;function l(_,E,R,P,L){let k=!1;const O=d(P,R,E);s!==O&&(s=O,c(s.object)),k=f(_,P,R,L),k&&x(_,P,R,L),L!==null&&e.update(L,r.ELEMENT_ARRAY_BUFFER),(k||a)&&(a=!1,M(_,E,R,P),L!==null&&r.bindBuffer(r.ELEMENT_ARRAY_BUFFER,e.get(L).buffer))}function o(){return r.createVertexArray()}function c(_){return r.bindVertexArray(_)}function h(_){return r.deleteVertexArray(_)}function d(_,E,R){const P=R.wireframe===!0;let L=n[_.id];L===void 0&&(L={},n[_.id]=L);let k=L[E.id];k===void 0&&(k={},L[E.id]=k);let O=k[P];return O===void 0&&(O=u(o()),k[P]=O),O}function u(_){const E=[],R=[],P=[];for(let L=0;L<t;L++)E[L]=0,R[L]=0,P[L]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:E,enabledAttributes:R,attributeDivisors:P,object:_,attributes:{},index:null}}function f(_,E,R,P){const L=s.attributes,k=E.attributes;let O=0;const W=R.getAttributes();for(const B in W)if(W[B].location>=0){const ie=L[B];let ae=k[B];if(ae===void 0&&(B==="instanceMatrix"&&_.instanceMatrix&&(ae=_.instanceMatrix),B==="instanceColor"&&_.instanceColor&&(ae=_.instanceColor)),ie===void 0||ie.attribute!==ae||ae&&ie.data!==ae.data)return!0;O++}return s.attributesNum!==O||s.index!==P}function x(_,E,R,P){const L={},k=E.attributes;let O=0;const W=R.getAttributes();for(const B in W)if(W[B].location>=0){let ie=k[B];ie===void 0&&(B==="instanceMatrix"&&_.instanceMatrix&&(ie=_.instanceMatrix),B==="instanceColor"&&_.instanceColor&&(ie=_.instanceColor));const ae={};ae.attribute=ie,ie&&ie.data&&(ae.data=ie.data),L[B]=ae,O++}s.attributes=L,s.attributesNum=O,s.index=P}function g(){const _=s.newAttributes;for(let E=0,R=_.length;E<R;E++)_[E]=0}function m(_){p(_,0)}function p(_,E){const R=s.newAttributes,P=s.enabledAttributes,L=s.attributeDivisors;R[_]=1,P[_]===0&&(r.enableVertexAttribArray(_),P[_]=1),L[_]!==E&&(r.vertexAttribDivisor(_,E),L[_]=E)}function S(){const _=s.newAttributes,E=s.enabledAttributes;for(let R=0,P=E.length;R<P;R++)E[R]!==_[R]&&(r.disableVertexAttribArray(R),E[R]=0)}function y(_,E,R,P,L,k,O){O===!0?r.vertexAttribIPointer(_,E,R,L,k):r.vertexAttribPointer(_,E,R,P,L,k)}function M(_,E,R,P){g();const L=P.attributes,k=R.getAttributes(),O=E.defaultAttributeValues;for(const W in k){const B=k[W];if(B.location>=0){let te=L[W];if(te===void 0&&(W==="instanceMatrix"&&_.instanceMatrix&&(te=_.instanceMatrix),W==="instanceColor"&&_.instanceColor&&(te=_.instanceColor)),te!==void 0){const ie=te.normalized,ae=te.itemSize,ve=e.get(te);if(ve===void 0)continue;const $=ve.buffer,N=ve.type,V=ve.bytesPerElement,Z=N===r.INT||N===r.UNSIGNED_INT||te.gpuType===qo;if(te.isInterleavedBufferAttribute){const j=te.data,oe=j.stride,le=te.offset;if(j.isInstancedInterleavedBuffer){for(let ye=0;ye<B.locationSize;ye++)p(B.location+ye,j.meshPerAttribute);_.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=j.meshPerAttribute*j.count)}else for(let ye=0;ye<B.locationSize;ye++)m(B.location+ye);r.bindBuffer(r.ARRAY_BUFFER,$);for(let ye=0;ye<B.locationSize;ye++)y(B.location+ye,ae/B.locationSize,N,ie,oe*V,(le+ae/B.locationSize*ye)*V,Z)}else{if(te.isInstancedBufferAttribute){for(let j=0;j<B.locationSize;j++)p(B.location+j,te.meshPerAttribute);_.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=te.meshPerAttribute*te.count)}else for(let j=0;j<B.locationSize;j++)m(B.location+j);r.bindBuffer(r.ARRAY_BUFFER,$);for(let j=0;j<B.locationSize;j++)y(B.location+j,ae/B.locationSize,N,ie,ae*V,ae/B.locationSize*j*V,Z)}}else if(O!==void 0){const ie=O[W];if(ie!==void 0)switch(ie.length){case 2:r.vertexAttrib2fv(B.location,ie);break;case 3:r.vertexAttrib3fv(B.location,ie);break;case 4:r.vertexAttrib4fv(B.location,ie);break;default:r.vertexAttrib1fv(B.location,ie)}}}}S()}function I(){T();for(const _ in n){const E=n[_];for(const R in E){const P=E[R];for(const L in P)h(P[L].object),delete P[L];delete E[R]}delete n[_]}}function w(_){if(n[_.id]===void 0)return;const E=n[_.id];for(const R in E){const P=E[R];for(const L in P)h(P[L].object),delete P[L];delete E[R]}delete n[_.id]}function b(_){for(const E in n){const R=n[E];if(R[_.id]===void 0)continue;const P=R[_.id];for(const L in P)h(P[L].object),delete P[L];delete R[_.id]}}function T(){v(),a=!0,s!==i&&(s=i,c(s.object))}function v(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:l,reset:T,resetDefaultState:v,dispose:I,releaseStatesOfGeometry:w,releaseStatesOfProgram:b,initAttributes:g,enableAttribute:m,disableUnusedAttributes:S}}function ym(r,e,t){let n;function i(c){n=c}function s(c,h){r.drawArrays(n,c,h),t.update(h,n,1)}function a(c,h,d){d!==0&&(r.drawArraysInstanced(n,c,h,d),t.update(h,n,d))}function l(c,h,d){if(d===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,h,0,d);let f=0;for(let x=0;x<d;x++)f+=h[x];t.update(f,n,1)}function o(c,h,d,u){if(d===0)return;const f=e.get("WEBGL_multi_draw");if(f===null)for(let x=0;x<c.length;x++)a(c[x],h[x],u[x]);else{f.multiDrawArraysInstancedWEBGL(n,c,0,h,0,u,0,d);let x=0;for(let g=0;g<d;g++)x+=h[g]*u[g];t.update(x,n,1)}}this.setMode=i,this.render=s,this.renderInstances=a,this.renderMultiDraw=l,this.renderMultiDrawInstances=o}function _m(r,e,t,n){let i;function s(){if(i!==void 0)return i;if(e.has("EXT_texture_filter_anisotropic")===!0){const b=e.get("EXT_texture_filter_anisotropic");i=r.getParameter(b.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function a(b){return!(b!==jt&&n.convert(b)!==r.getParameter(r.IMPLEMENTATION_COLOR_READ_FORMAT))}function l(b){const T=b===bs&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(b!==Tn&&n.convert(b)!==r.getParameter(r.IMPLEMENTATION_COLOR_READ_TYPE)&&b!==un&&!T)}function o(b){if(b==="highp"){if(r.getShaderPrecisionFormat(r.VERTEX_SHADER,r.HIGH_FLOAT).precision>0&&r.getShaderPrecisionFormat(r.FRAGMENT_SHADER,r.HIGH_FLOAT).precision>0)return"highp";b="mediump"}return b==="mediump"&&r.getShaderPrecisionFormat(r.VERTEX_SHADER,r.MEDIUM_FLOAT).precision>0&&r.getShaderPrecisionFormat(r.FRAGMENT_SHADER,r.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp";const h=o(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const d=t.logarithmicDepthBuffer===!0,u=t.reverseDepthBuffer===!0&&e.has("EXT_clip_control"),f=r.getParameter(r.MAX_TEXTURE_IMAGE_UNITS),x=r.getParameter(r.MAX_VERTEX_TEXTURE_IMAGE_UNITS),g=r.getParameter(r.MAX_TEXTURE_SIZE),m=r.getParameter(r.MAX_CUBE_MAP_TEXTURE_SIZE),p=r.getParameter(r.MAX_VERTEX_ATTRIBS),S=r.getParameter(r.MAX_VERTEX_UNIFORM_VECTORS),y=r.getParameter(r.MAX_VARYING_VECTORS),M=r.getParameter(r.MAX_FRAGMENT_UNIFORM_VECTORS),I=x>0,w=r.getParameter(r.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:s,getMaxPrecision:o,textureFormatReadable:a,textureTypeReadable:l,precision:c,logarithmicDepthBuffer:d,reverseDepthBuffer:u,maxTextures:f,maxVertexTextures:x,maxTextureSize:g,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:S,maxVaryings:y,maxFragmentUniforms:M,vertexTextures:I,maxSamples:w}}function Mm(r){const e=this;let t=null,n=0,i=!1,s=!1;const a=new ei,l=new Fe,o={value:null,needsUpdate:!1};this.uniform=o,this.numPlanes=0,this.numIntersection=0,this.init=function(d,u){const f=d.length!==0||u||n!==0||i;return i=u,n=d.length,f},this.beginShadows=function(){s=!0,h(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(d,u){t=h(d,u,0)},this.setState=function(d,u,f){const x=d.clippingPlanes,g=d.clipIntersection,m=d.clipShadows,p=r.get(d);if(!i||x===null||x.length===0||s&&!m)s?h(null):c();else{const S=s?0:n,y=S*4;let M=p.clippingState||null;o.value=M,M=h(x,u,y,f);for(let I=0;I!==y;++I)M[I]=t[I];p.clippingState=M,this.numIntersection=g?this.numPlanes:0,this.numPlanes+=S}};function c(){o.value!==t&&(o.value=t,o.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(d,u,f,x){const g=d!==null?d.length:0;let m=null;if(g!==0){if(m=o.value,x!==!0||m===null){const p=f+g*4,S=u.matrixWorldInverse;l.getNormalMatrix(S),(m===null||m.length<p)&&(m=new Float32Array(p));for(let y=0,M=f;y!==g;++y,M+=4)a.copy(d[y]).applyMatrix4(S,l),a.normal.toArray(m,M),m[M+3]=a.constant}o.value=m,o.needsUpdate=!0}return e.numPlanes=g,e.numIntersection=0,m}}function Sm(r){let e=new WeakMap;function t(a,l){return l===$a?a.mapping=zi:l===Ka&&(a.mapping=Hi),a}function n(a){if(a&&a.isTexture){const l=a.mapping;if(l===$a||l===Ka)if(e.has(a)){const o=e.get(a).texture;return t(o,a.mapping)}else{const o=a.image;if(o&&o.height>0){const c=new Du(o.height);return c.fromEquirectangularTexture(r,a),e.set(a,c),a.addEventListener("dispose",i),t(c.texture,a.mapping)}else return null}}return a}function i(a){const l=a.target;l.removeEventListener("dispose",i);const o=e.get(l);o!==void 0&&(e.delete(l),o.dispose())}function s(){e=new WeakMap}return{get:n,dispose:s}}class Vh extends Bh{constructor(e=-1,t=1,n=1,i=-1,s=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=i,this.near=s,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,i,s,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2;let s=n-e,a=n+e,l=i+t,o=i-t;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=c*this.view.offsetX,a=s+c*this.view.width,l-=h*this.view.offsetY,o=l-h*this.view.height}this.projectionMatrix.makeOrthographic(s,a,l,o,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}const Ui=4,Hl=[.125,.215,.35,.446,.526,.582],ii=20,Qr=new Vh,Vl=new Ve;let ea=null,ta=0,na=0,ia=!1;const ti=(1+Math.sqrt(5))/2,Ci=1/ti,Gl=[new G(-ti,Ci,0),new G(ti,Ci,0),new G(-Ci,0,ti),new G(Ci,0,ti),new G(0,ti,-Ci),new G(0,ti,Ci),new G(-1,1,-1),new G(1,1,-1),new G(-1,1,1),new G(1,1,1)];class Wl{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,n=.1,i=100){ea=this._renderer.getRenderTarget(),ta=this._renderer.getActiveCubeFace(),na=this._renderer.getActiveMipmapLevel(),ia=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(e,n,i,s),t>0&&this._blur(s,0,0,t),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Yl(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=ql(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(ea,ta,na),this._renderer.xr.enabled=ia,e.scissorTest=!1,$s(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===zi||e.mapping===Hi?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),ea=this._renderer.getRenderTarget(),ta=this._renderer.getActiveCubeFace(),na=this._renderer.getActiveMipmapLevel(),ia=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:Kt,minFilter:Kt,generateMipmaps:!1,type:bs,format:jt,colorSpace:qi,depthBuffer:!1},i=Xl(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Xl(e,t,n);const{_lodMax:s}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=wm(s)),this._blurMaterial=bm(s,e,t)}return i}_compileMaterial(e){const t=new Ge(this._lodPlanes[0],e);this._renderer.compile(t,Qr)}_sceneToCubeUV(e,t,n,i){const l=new qt(90,1,t,n),o=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],h=this._renderer,d=h.autoClear,u=h.toneMapping;h.getClearColor(Vl),h.toneMapping=Gn,h.autoClear=!1;const f=new vt({name:"PMREM.Background",side:Ot,depthWrite:!1,depthTest:!1}),x=new Ge(new Ut,f);let g=!1;const m=e.background;m?m.isColor&&(f.color.copy(m),e.background=null,g=!0):(f.color.copy(Vl),g=!0);for(let p=0;p<6;p++){const S=p%3;S===0?(l.up.set(0,o[p],0),l.lookAt(c[p],0,0)):S===1?(l.up.set(0,0,o[p]),l.lookAt(0,c[p],0)):(l.up.set(0,o[p],0),l.lookAt(0,0,c[p]));const y=this._cubeSize;$s(i,S*y,p>2?y:0,y,y),h.setRenderTarget(i),g&&h.render(x,l),h.render(e,l)}x.geometry.dispose(),x.material.dispose(),h.toneMapping=u,h.autoClear=d,e.background=m}_textureToCubeUV(e,t){const n=this._renderer,i=e.mapping===zi||e.mapping===Hi;i?(this._cubemapMaterial===null&&(this._cubemapMaterial=Yl()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=ql());const s=i?this._cubemapMaterial:this._equirectMaterial,a=new Ge(this._lodPlanes[0],s),l=s.uniforms;l.envMap.value=e;const o=this._cubeSize;$s(t,0,0,3*o,2*o),n.setRenderTarget(t),n.render(a,Qr)}_applyPMREM(e){const t=this._renderer,n=t.autoClear;t.autoClear=!1;const i=this._lodPlanes.length;for(let s=1;s<i;s++){const a=Math.sqrt(this._sigmas[s]*this._sigmas[s]-this._sigmas[s-1]*this._sigmas[s-1]),l=Gl[(i-s-1)%Gl.length];this._blur(e,s-1,s,a,l)}t.autoClear=n}_blur(e,t,n,i,s){const a=this._pingPongRenderTarget;this._halfBlur(e,a,t,n,i,"latitudinal",s),this._halfBlur(a,e,n,n,i,"longitudinal",s)}_halfBlur(e,t,n,i,s,a,l){const o=this._renderer,c=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,d=new Ge(this._lodPlanes[i],c),u=c.uniforms,f=this._sizeLods[n]-1,x=isFinite(s)?Math.PI/(2*f):2*Math.PI/(2*ii-1),g=s/x,m=isFinite(s)?1+Math.floor(h*g):ii;m>ii&&console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${ii}`);const p=[];let S=0;for(let b=0;b<ii;++b){const T=b/g,v=Math.exp(-T*T/2);p.push(v),b===0?S+=v:b<m&&(S+=2*v)}for(let b=0;b<p.length;b++)p[b]=p[b]/S;u.envMap.value=e.texture,u.samples.value=m,u.weights.value=p,u.latitudinal.value=a==="latitudinal",l&&(u.poleAxis.value=l);const{_lodMax:y}=this;u.dTheta.value=x,u.mipInt.value=y-n;const M=this._sizeLods[i],I=3*M*(i>y-Ui?i-y+Ui:0),w=4*(this._cubeSize-M);$s(t,I,w,3*M,2*M),o.setRenderTarget(t),o.render(d,Qr)}}function wm(r){const e=[],t=[],n=[];let i=r;const s=r-Ui+1+Hl.length;for(let a=0;a<s;a++){const l=Math.pow(2,i);t.push(l);let o=1/l;a>r-Ui?o=Hl[a-r+Ui-1]:a===0&&(o=0),n.push(o);const c=1/(l-2),h=-c,d=1+c,u=[h,h,d,h,d,d,h,h,d,d,h,d],f=6,x=6,g=3,m=2,p=1,S=new Float32Array(g*x*f),y=new Float32Array(m*x*f),M=new Float32Array(p*x*f);for(let w=0;w<f;w++){const b=w%3*2/3-1,T=w>2?0:-1,v=[b,T,0,b+2/3,T,0,b+2/3,T+1,0,b,T,0,b+2/3,T+1,0,b,T+1,0];S.set(v,g*x*w),y.set(u,m*x*w);const _=[w,w,w,w,w,w];M.set(_,p*x*w)}const I=new Ct;I.setAttribute("position",new gt(S,g)),I.setAttribute("uv",new gt(y,m)),I.setAttribute("faceIndex",new gt(M,p)),e.push(I),i>Ui&&i--}return{lodPlanes:e,sizeLods:t,sigmas:n}}function Xl(r,e,t){const n=new ci(r,e,t);return n.texture.mapping=Sr,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function $s(r,e,t,n,i){r.viewport.set(e,t,n,i),r.scissor.set(e,t,n,i)}function bm(r,e,t){const n=new Float32Array(ii),i=new G(0,1,0);return new An({name:"SphericalGaussianBlur",defines:{n:ii,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${r}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:el(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Vn,depthTest:!1,depthWrite:!1})}function ql(){return new An({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:el(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Vn,depthTest:!1,depthWrite:!1})}function Yl(){return new An({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:el(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Vn,depthTest:!1,depthWrite:!1})}function el(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function Em(r){let e=new WeakMap,t=null;function n(l){if(l&&l.isTexture){const o=l.mapping,c=o===$a||o===Ka,h=o===zi||o===Hi;if(c||h){let d=e.get(l);const u=d!==void 0?d.texture.pmremVersion:0;if(l.isRenderTargetTexture&&l.pmremVersion!==u)return t===null&&(t=new Wl(r)),d=c?t.fromEquirectangular(l,d):t.fromCubemap(l,d),d.texture.pmremVersion=l.pmremVersion,e.set(l,d),d.texture;if(d!==void 0)return d.texture;{const f=l.image;return c&&f&&f.height>0||h&&f&&i(f)?(t===null&&(t=new Wl(r)),d=c?t.fromEquirectangular(l):t.fromCubemap(l),d.texture.pmremVersion=l.pmremVersion,e.set(l,d),l.addEventListener("dispose",s),d.texture):null}}}return l}function i(l){let o=0;const c=6;for(let h=0;h<c;h++)l[h]!==void 0&&o++;return o===c}function s(l){const o=l.target;o.removeEventListener("dispose",s);const c=e.get(o);c!==void 0&&(e.delete(o),c.dispose())}function a(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:n,dispose:a}}function Tm(r){const e={};function t(n){if(e[n]!==void 0)return e[n];let i;switch(n){case"WEBGL_depth_texture":i=r.getExtension("WEBGL_depth_texture")||r.getExtension("MOZ_WEBGL_depth_texture")||r.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":i=r.getExtension("EXT_texture_filter_anisotropic")||r.getExtension("MOZ_EXT_texture_filter_anisotropic")||r.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":i=r.getExtension("WEBGL_compressed_texture_s3tc")||r.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||r.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":i=r.getExtension("WEBGL_compressed_texture_pvrtc")||r.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:i=r.getExtension(n)}return e[n]=i,i}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const i=t(n);return i===null&&gs("THREE.WebGLRenderer: "+n+" extension not supported."),i}}}function Am(r,e,t,n){const i={},s=new WeakMap;function a(d){const u=d.target;u.index!==null&&e.remove(u.index);for(const x in u.attributes)e.remove(u.attributes[x]);for(const x in u.morphAttributes){const g=u.morphAttributes[x];for(let m=0,p=g.length;m<p;m++)e.remove(g[m])}u.removeEventListener("dispose",a),delete i[u.id];const f=s.get(u);f&&(e.remove(f),s.delete(u)),n.releaseStatesOfGeometry(u),u.isInstancedBufferGeometry===!0&&delete u._maxInstanceCount,t.memory.geometries--}function l(d,u){return i[u.id]===!0||(u.addEventListener("dispose",a),i[u.id]=!0,t.memory.geometries++),u}function o(d){const u=d.attributes;for(const x in u)e.update(u[x],r.ARRAY_BUFFER);const f=d.morphAttributes;for(const x in f){const g=f[x];for(let m=0,p=g.length;m<p;m++)e.update(g[m],r.ARRAY_BUFFER)}}function c(d){const u=[],f=d.index,x=d.attributes.position;let g=0;if(f!==null){const S=f.array;g=f.version;for(let y=0,M=S.length;y<M;y+=3){const I=S[y+0],w=S[y+1],b=S[y+2];u.push(I,w,w,b,b,I)}}else if(x!==void 0){const S=x.array;g=x.version;for(let y=0,M=S.length/3-1;y<M;y+=3){const I=y+0,w=y+1,b=y+2;u.push(I,w,w,b,b,I)}}else return;const m=new(Ph(u)?Oh:kh)(u,1);m.version=g;const p=s.get(d);p&&e.remove(p),s.set(d,m)}function h(d){const u=s.get(d);if(u){const f=d.index;f!==null&&u.version<f.version&&c(d)}else c(d);return s.get(d)}return{get:l,update:o,getWireframeAttribute:h}}function Cm(r,e,t){let n;function i(u){n=u}let s,a;function l(u){s=u.type,a=u.bytesPerElement}function o(u,f){r.drawElements(n,f,s,u*a),t.update(f,n,1)}function c(u,f,x){x!==0&&(r.drawElementsInstanced(n,f,s,u*a,x),t.update(f,n,x))}function h(u,f,x){if(x===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,f,0,s,u,0,x);let m=0;for(let p=0;p<x;p++)m+=f[p];t.update(m,n,1)}function d(u,f,x,g){if(x===0)return;const m=e.get("WEBGL_multi_draw");if(m===null)for(let p=0;p<u.length;p++)c(u[p]/a,f[p],g[p]);else{m.multiDrawElementsInstancedWEBGL(n,f,0,s,u,0,g,0,x);let p=0;for(let S=0;S<x;S++)p+=f[S]*g[S];t.update(p,n,1)}}this.setMode=i,this.setIndex=l,this.render=o,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=d}function Rm(r){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(s,a,l){switch(t.calls++,a){case r.TRIANGLES:t.triangles+=l*(s/3);break;case r.LINES:t.lines+=l*(s/2);break;case r.LINE_STRIP:t.lines+=l*(s-1);break;case r.LINE_LOOP:t.lines+=l*s;break;case r.POINTS:t.points+=l*s;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function i(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:i,update:n}}function Pm(r,e,t){const n=new WeakMap,i=new ut;function s(a,l,o){const c=a.morphTargetInfluences,h=l.morphAttributes.position||l.morphAttributes.normal||l.morphAttributes.color,d=h!==void 0?h.length:0;let u=n.get(l);if(u===void 0||u.count!==d){let _=function(){T.dispose(),n.delete(l),l.removeEventListener("dispose",_)};var f=_;u!==void 0&&u.texture.dispose();const x=l.morphAttributes.position!==void 0,g=l.morphAttributes.normal!==void 0,m=l.morphAttributes.color!==void 0,p=l.morphAttributes.position||[],S=l.morphAttributes.normal||[],y=l.morphAttributes.color||[];let M=0;x===!0&&(M=1),g===!0&&(M=2),m===!0&&(M=3);let I=l.attributes.position.count*M,w=1;I>e.maxTextureSize&&(w=Math.ceil(I/e.maxTextureSize),I=e.maxTextureSize);const b=new Float32Array(I*w*4*d),T=new Dh(b,I,w,d);T.type=un,T.needsUpdate=!0;const v=M*4;for(let E=0;E<d;E++){const R=p[E],P=S[E],L=y[E],k=I*w*4*E;for(let O=0;O<R.count;O++){const W=O*v;x===!0&&(i.fromBufferAttribute(R,O),b[k+W+0]=i.x,b[k+W+1]=i.y,b[k+W+2]=i.z,b[k+W+3]=0),g===!0&&(i.fromBufferAttribute(P,O),b[k+W+4]=i.x,b[k+W+5]=i.y,b[k+W+6]=i.z,b[k+W+7]=0),m===!0&&(i.fromBufferAttribute(L,O),b[k+W+8]=i.x,b[k+W+9]=i.y,b[k+W+10]=i.z,b[k+W+11]=L.itemSize===4?i.w:1)}}u={count:d,texture:T,size:new Ue(I,w)},n.set(l,u),l.addEventListener("dispose",_)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)o.getUniforms().setValue(r,"morphTexture",a.morphTexture,t);else{let x=0;for(let m=0;m<c.length;m++)x+=c[m];const g=l.morphTargetsRelative?1:1-x;o.getUniforms().setValue(r,"morphTargetBaseInfluence",g),o.getUniforms().setValue(r,"morphTargetInfluences",c)}o.getUniforms().setValue(r,"morphTargetsTexture",u.texture,t),o.getUniforms().setValue(r,"morphTargetsTextureSize",u.size)}return{update:s}}function Im(r,e,t,n){let i=new WeakMap;function s(o){const c=n.render.frame,h=o.geometry,d=e.get(o,h);if(i.get(d)!==c&&(e.update(d),i.set(d,c)),o.isInstancedMesh&&(o.hasEventListener("dispose",l)===!1&&o.addEventListener("dispose",l),i.get(o)!==c&&(t.update(o.instanceMatrix,r.ARRAY_BUFFER),o.instanceColor!==null&&t.update(o.instanceColor,r.ARRAY_BUFFER),i.set(o,c))),o.isSkinnedMesh){const u=o.skeleton;i.get(u)!==c&&(u.update(),i.set(u,c))}return d}function a(){i=new WeakMap}function l(o){const c=o.target;c.removeEventListener("dispose",l),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:s,dispose:a}}class Gh extends bt{constructor(e,t,n,i,s,a,l,o,c,h=ki){if(h!==ki&&h!==Wi)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===ki&&(n=li),n===void 0&&h===Wi&&(n=Gi),super(null,i,s,a,l,o,h,n,c),this.isDepthTexture=!0,this.image={width:e,height:t},this.magFilter=l!==void 0?l:ht,this.minFilter=o!==void 0?o:ht,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}}const Wh=new bt,$l=new Gh(1,1),Xh=new Dh,qh=new gu,Yh=new zh,Kl=[],jl=[],Zl=new Float32Array(16),Jl=new Float32Array(9),Ql=new Float32Array(4);function Ki(r,e,t){const n=r[0];if(n<=0||n>0)return r;const i=e*t;let s=Kl[i];if(s===void 0&&(s=new Float32Array(i),Kl[i]=s),e!==0){n.toArray(s,0);for(let a=1,l=0;a!==e;++a)l+=t,r[a].toArray(s,l)}return s}function yt(r,e){if(r.length!==e.length)return!1;for(let t=0,n=r.length;t<n;t++)if(r[t]!==e[t])return!1;return!0}function _t(r,e){for(let t=0,n=e.length;t<n;t++)r[t]=e[t]}function br(r,e){let t=jl[e];t===void 0&&(t=new Int32Array(e),jl[e]=t);for(let n=0;n!==e;++n)t[n]=r.allocateTextureUnit();return t}function Dm(r,e){const t=this.cache;t[0]!==e&&(r.uniform1f(this.addr,e),t[0]=e)}function Lm(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(r.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(yt(t,e))return;r.uniform2fv(this.addr,e),_t(t,e)}}function Nm(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(r.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(r.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(yt(t,e))return;r.uniform3fv(this.addr,e),_t(t,e)}}function Um(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(r.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(yt(t,e))return;r.uniform4fv(this.addr,e),_t(t,e)}}function km(r,e){const t=this.cache,n=e.elements;if(n===void 0){if(yt(t,e))return;r.uniformMatrix2fv(this.addr,!1,e),_t(t,e)}else{if(yt(t,n))return;Ql.set(n),r.uniformMatrix2fv(this.addr,!1,Ql),_t(t,n)}}function Om(r,e){const t=this.cache,n=e.elements;if(n===void 0){if(yt(t,e))return;r.uniformMatrix3fv(this.addr,!1,e),_t(t,e)}else{if(yt(t,n))return;Jl.set(n),r.uniformMatrix3fv(this.addr,!1,Jl),_t(t,n)}}function Fm(r,e){const t=this.cache,n=e.elements;if(n===void 0){if(yt(t,e))return;r.uniformMatrix4fv(this.addr,!1,e),_t(t,e)}else{if(yt(t,n))return;Zl.set(n),r.uniformMatrix4fv(this.addr,!1,Zl),_t(t,n)}}function Bm(r,e){const t=this.cache;t[0]!==e&&(r.uniform1i(this.addr,e),t[0]=e)}function zm(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(r.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(yt(t,e))return;r.uniform2iv(this.addr,e),_t(t,e)}}function Hm(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(r.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(yt(t,e))return;r.uniform3iv(this.addr,e),_t(t,e)}}function Vm(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(r.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(yt(t,e))return;r.uniform4iv(this.addr,e),_t(t,e)}}function Gm(r,e){const t=this.cache;t[0]!==e&&(r.uniform1ui(this.addr,e),t[0]=e)}function Wm(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(r.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(yt(t,e))return;r.uniform2uiv(this.addr,e),_t(t,e)}}function Xm(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(r.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(yt(t,e))return;r.uniform3uiv(this.addr,e),_t(t,e)}}function qm(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(r.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(yt(t,e))return;r.uniform4uiv(this.addr,e),_t(t,e)}}function Ym(r,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(r.uniform1i(this.addr,i),n[0]=i);let s;this.type===r.SAMPLER_2D_SHADOW?($l.compareFunction=Rh,s=$l):s=Wh,t.setTexture2D(e||s,i)}function $m(r,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(r.uniform1i(this.addr,i),n[0]=i),t.setTexture3D(e||qh,i)}function Km(r,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(r.uniform1i(this.addr,i),n[0]=i),t.setTextureCube(e||Yh,i)}function jm(r,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(r.uniform1i(this.addr,i),n[0]=i),t.setTexture2DArray(e||Xh,i)}function Zm(r){switch(r){case 5126:return Dm;case 35664:return Lm;case 35665:return Nm;case 35666:return Um;case 35674:return km;case 35675:return Om;case 35676:return Fm;case 5124:case 35670:return Bm;case 35667:case 35671:return zm;case 35668:case 35672:return Hm;case 35669:case 35673:return Vm;case 5125:return Gm;case 36294:return Wm;case 36295:return Xm;case 36296:return qm;case 35678:case 36198:case 36298:case 36306:case 35682:return Ym;case 35679:case 36299:case 36307:return $m;case 35680:case 36300:case 36308:case 36293:return Km;case 36289:case 36303:case 36311:case 36292:return jm}}function Jm(r,e){r.uniform1fv(this.addr,e)}function Qm(r,e){const t=Ki(e,this.size,2);r.uniform2fv(this.addr,t)}function eg(r,e){const t=Ki(e,this.size,3);r.uniform3fv(this.addr,t)}function tg(r,e){const t=Ki(e,this.size,4);r.uniform4fv(this.addr,t)}function ng(r,e){const t=Ki(e,this.size,4);r.uniformMatrix2fv(this.addr,!1,t)}function ig(r,e){const t=Ki(e,this.size,9);r.uniformMatrix3fv(this.addr,!1,t)}function sg(r,e){const t=Ki(e,this.size,16);r.uniformMatrix4fv(this.addr,!1,t)}function rg(r,e){r.uniform1iv(this.addr,e)}function ag(r,e){r.uniform2iv(this.addr,e)}function og(r,e){r.uniform3iv(this.addr,e)}function lg(r,e){r.uniform4iv(this.addr,e)}function cg(r,e){r.uniform1uiv(this.addr,e)}function hg(r,e){r.uniform2uiv(this.addr,e)}function dg(r,e){r.uniform3uiv(this.addr,e)}function ug(r,e){r.uniform4uiv(this.addr,e)}function fg(r,e,t){const n=this.cache,i=e.length,s=br(t,i);yt(n,s)||(r.uniform1iv(this.addr,s),_t(n,s));for(let a=0;a!==i;++a)t.setTexture2D(e[a]||Wh,s[a])}function pg(r,e,t){const n=this.cache,i=e.length,s=br(t,i);yt(n,s)||(r.uniform1iv(this.addr,s),_t(n,s));for(let a=0;a!==i;++a)t.setTexture3D(e[a]||qh,s[a])}function mg(r,e,t){const n=this.cache,i=e.length,s=br(t,i);yt(n,s)||(r.uniform1iv(this.addr,s),_t(n,s));for(let a=0;a!==i;++a)t.setTextureCube(e[a]||Yh,s[a])}function gg(r,e,t){const n=this.cache,i=e.length,s=br(t,i);yt(n,s)||(r.uniform1iv(this.addr,s),_t(n,s));for(let a=0;a!==i;++a)t.setTexture2DArray(e[a]||Xh,s[a])}function xg(r){switch(r){case 5126:return Jm;case 35664:return Qm;case 35665:return eg;case 35666:return tg;case 35674:return ng;case 35675:return ig;case 35676:return sg;case 5124:case 35670:return rg;case 35667:case 35671:return ag;case 35668:case 35672:return og;case 35669:case 35673:return lg;case 5125:return cg;case 36294:return hg;case 36295:return dg;case 36296:return ug;case 35678:case 36198:case 36298:case 36306:case 35682:return fg;case 35679:case 36299:case 36307:return pg;case 35680:case 36300:case 36308:case 36293:return mg;case 36289:case 36303:case 36311:case 36292:return gg}}class vg{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Zm(t.type)}}class yg{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=xg(t.type)}}class _g{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const i=this.seq;for(let s=0,a=i.length;s!==a;++s){const l=i[s];l.setValue(e,t[l.id],n)}}}const sa=/(\w+)(\])?(\[|\.)?/g;function ec(r,e){r.seq.push(e),r.map[e.id]=e}function Mg(r,e,t){const n=r.name,i=n.length;for(sa.lastIndex=0;;){const s=sa.exec(n),a=sa.lastIndex;let l=s[1];const o=s[2]==="]",c=s[3];if(o&&(l=l|0),c===void 0||c==="["&&a+2===i){ec(t,c===void 0?new vg(l,r,e):new yg(l,r,e));break}else{let d=t.map[l];d===void 0&&(d=new _g(l),ec(t,d)),t=d}}}class pr{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let i=0;i<n;++i){const s=e.getActiveUniform(t,i),a=e.getUniformLocation(t,s.name);Mg(s,a,this)}}setValue(e,t,n,i){const s=this.map[t];s!==void 0&&s.setValue(e,n,i)}setOptional(e,t,n){const i=t[n];i!==void 0&&this.setValue(e,n,i)}static upload(e,t,n,i){for(let s=0,a=t.length;s!==a;++s){const l=t[s],o=n[l.id];o.needsUpdate!==!1&&l.setValue(e,o.value,i)}}static seqWithValue(e,t){const n=[];for(let i=0,s=e.length;i!==s;++i){const a=e[i];a.id in t&&n.push(a)}return n}}function tc(r,e,t){const n=r.createShader(e);return r.shaderSource(n,t),r.compileShader(n),n}const Sg=37297;let wg=0;function bg(r,e){const t=r.split(`
`),n=[],i=Math.max(e-6,0),s=Math.min(e+6,t.length);for(let a=i;a<s;a++){const l=a+1;n.push(`${l===e?">":" "} ${l}: ${t[a]}`)}return n.join(`
`)}const nc=new Fe;function Eg(r){$e._getMatrix(nc,$e.workingColorSpace,r);const e=`mat3( ${nc.elements.map(t=>t.toFixed(4))} )`;switch($e.getTransfer(r)){case wr:return[e,"LinearTransferOETF"];case Qe:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",r),[e,"LinearTransferOETF"]}}function ic(r,e,t){const n=r.getShaderParameter(e,r.COMPILE_STATUS),i=r.getShaderInfoLog(e).trim();if(n&&i==="")return"";const s=/ERROR: 0:(\d+)/.exec(i);if(s){const a=parseInt(s[1]);return t.toUpperCase()+`

`+i+`

`+bg(r.getShaderSource(e),a)}else return i}function Tg(r,e){const t=Eg(e);return[`vec4 ${r}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}function Ag(r,e){let t;switch(e){case Gd:t="Linear";break;case Wd:t="Reinhard";break;case Xd:t="Cineon";break;case qd:t="ACESFilmic";break;case $d:t="AgX";break;case Kd:t="Neutral";break;case Yd:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+r+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const Ks=new G;function Cg(){$e.getLuminanceCoefficients(Ks);const r=Ks.x.toFixed(4),e=Ks.y.toFixed(4),t=Ks.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${r}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Rg(r){return[r.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",r.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(xs).join(`
`)}function Pg(r){const e=[];for(const t in r){const n=r[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function Ig(r,e){const t={},n=r.getProgramParameter(e,r.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const s=r.getActiveAttrib(e,i),a=s.name;let l=1;s.type===r.FLOAT_MAT2&&(l=2),s.type===r.FLOAT_MAT3&&(l=3),s.type===r.FLOAT_MAT4&&(l=4),t[a]={type:s.type,location:r.getAttribLocation(e,a),locationSize:l}}return t}function xs(r){return r!==""}function sc(r,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return r.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function rc(r,e){return r.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const Dg=/^[ \t]*#include +<([\w\d./]+)>/gm;function To(r){return r.replace(Dg,Ng)}const Lg=new Map;function Ng(r,e){let t=ze[e];if(t===void 0){const n=Lg.get(e);if(n!==void 0)t=ze[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,n);else throw new Error("Can not resolve #include <"+e+">")}return To(t)}const Ug=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function ac(r){return r.replace(Ug,kg)}function kg(r,e,t,n){let i="";for(let s=parseInt(e);s<parseInt(t);s++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return i}function oc(r){let e=`precision ${r.precision} float;
	precision ${r.precision} int;
	precision ${r.precision} sampler2D;
	precision ${r.precision} samplerCube;
	precision ${r.precision} sampler3D;
	precision ${r.precision} sampler2DArray;
	precision ${r.precision} sampler2DShadow;
	precision ${r.precision} samplerCubeShadow;
	precision ${r.precision} sampler2DArrayShadow;
	precision ${r.precision} isampler2D;
	precision ${r.precision} isampler3D;
	precision ${r.precision} isamplerCube;
	precision ${r.precision} isampler2DArray;
	precision ${r.precision} usampler2D;
	precision ${r.precision} usampler3D;
	precision ${r.precision} usamplerCube;
	precision ${r.precision} usampler2DArray;
	`;return r.precision==="highp"?e+=`
#define HIGH_PRECISION`:r.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:r.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function Og(r){let e="SHADOWMAP_TYPE_BASIC";return r.shadowMapType===xh?e="SHADOWMAP_TYPE_PCF":r.shadowMapType===Sd?e="SHADOWMAP_TYPE_PCF_SOFT":r.shadowMapType===wn&&(e="SHADOWMAP_TYPE_VSM"),e}function Fg(r){let e="ENVMAP_TYPE_CUBE";if(r.envMap)switch(r.envMapMode){case zi:case Hi:e="ENVMAP_TYPE_CUBE";break;case Sr:e="ENVMAP_TYPE_CUBE_UV";break}return e}function Bg(r){let e="ENVMAP_MODE_REFLECTION";if(r.envMap)switch(r.envMapMode){case Hi:e="ENVMAP_MODE_REFRACTION";break}return e}function zg(r){let e="ENVMAP_BLENDING_NONE";if(r.envMap)switch(r.combine){case Xo:e="ENVMAP_BLENDING_MULTIPLY";break;case Hd:e="ENVMAP_BLENDING_MIX";break;case Vd:e="ENVMAP_BLENDING_ADD";break}return e}function Hg(r){const e=r.envMapCubeUVHeight;if(e===null)return null;const t=Math.log2(e)-2,n=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:n,maxMip:t}}function Vg(r,e,t,n){const i=r.getContext(),s=t.defines;let a=t.vertexShader,l=t.fragmentShader;const o=Og(t),c=Fg(t),h=Bg(t),d=zg(t),u=Hg(t),f=Rg(t),x=Pg(s),g=i.createProgram();let m,p,S=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,x].filter(xs).join(`
`),m.length>0&&(m+=`
`),p=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,x].filter(xs).join(`
`),p.length>0&&(p+=`
`)):(m=[oc(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,x,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+o:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(xs).join(`
`),p=[oc(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,x,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+d:"",u?"#define CUBEUV_TEXEL_WIDTH "+u.texelWidth:"",u?"#define CUBEUV_TEXEL_HEIGHT "+u.texelHeight:"",u?"#define CUBEUV_MAX_MIP "+u.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+o:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Gn?"#define TONE_MAPPING":"",t.toneMapping!==Gn?ze.tonemapping_pars_fragment:"",t.toneMapping!==Gn?Ag("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",ze.colorspace_pars_fragment,Tg("linearToOutputTexel",t.outputColorSpace),Cg(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(xs).join(`
`)),a=To(a),a=sc(a,t),a=rc(a,t),l=To(l),l=sc(l,t),l=rc(l,t),a=ac(a),l=ac(l),t.isRawShaderMaterial!==!0&&(S=`#version 300 es
`,m=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,p=["#define varying in",t.glslVersion===_l?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===_l?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);const y=S+m+a,M=S+p+l,I=tc(i,i.VERTEX_SHADER,y),w=tc(i,i.FRAGMENT_SHADER,M);i.attachShader(g,I),i.attachShader(g,w),t.index0AttributeName!==void 0?i.bindAttribLocation(g,0,t.index0AttributeName):t.morphTargets===!0&&i.bindAttribLocation(g,0,"position"),i.linkProgram(g);function b(E){if(r.debug.checkShaderErrors){const R=i.getProgramInfoLog(g).trim(),P=i.getShaderInfoLog(I).trim(),L=i.getShaderInfoLog(w).trim();let k=!0,O=!0;if(i.getProgramParameter(g,i.LINK_STATUS)===!1)if(k=!1,typeof r.debug.onShaderError=="function")r.debug.onShaderError(i,g,I,w);else{const W=ic(i,I,"vertex"),B=ic(i,w,"fragment");console.error("THREE.WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(g,i.VALIDATE_STATUS)+`

Material Name: `+E.name+`
Material Type: `+E.type+`

Program Info Log: `+R+`
`+W+`
`+B)}else R!==""?console.warn("THREE.WebGLProgram: Program Info Log:",R):(P===""||L==="")&&(O=!1);O&&(E.diagnostics={runnable:k,programLog:R,vertexShader:{log:P,prefix:m},fragmentShader:{log:L,prefix:p}})}i.deleteShader(I),i.deleteShader(w),T=new pr(i,g),v=Ig(i,g)}let T;this.getUniforms=function(){return T===void 0&&b(this),T};let v;this.getAttributes=function(){return v===void 0&&b(this),v};let _=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return _===!1&&(_=i.getProgramParameter(g,Sg)),_},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(g),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=wg++,this.cacheKey=e,this.usedTimes=1,this.program=g,this.vertexShader=I,this.fragmentShader=w,this}let Gg=0;class Wg{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const t=e.vertexShader,n=e.fragmentShader,i=this._getShaderStage(t),s=this._getShaderStage(n),a=this._getShaderCacheForMaterial(e);return a.has(i)===!1&&(a.add(i),i.usedTimes++),a.has(s)===!1&&(a.add(s),s.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new Xg(e),t.set(e,n)),n}}class Xg{constructor(e){this.id=Gg++,this.code=e,this.usedTimes=0}}function qg(r,e,t,n,i,s,a){const l=new Nh,o=new Wg,c=new Set,h=[],d=i.logarithmicDepthBuffer,u=i.vertexTextures;let f=i.precision;const x={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function g(v){return c.add(v),v===0?"uv":`uv${v}`}function m(v,_,E,R,P){const L=R.fog,k=P.geometry,O=v.isMeshStandardMaterial?R.environment:null,W=(v.isMeshStandardMaterial?t:e).get(v.envMap||O),B=W&&W.mapping===Sr?W.image.height:null,te=x[v.type];v.precision!==null&&(f=i.getMaxPrecision(v.precision),f!==v.precision&&console.warn("THREE.WebGLProgram.getParameters:",v.precision,"not supported, using",f,"instead."));const ie=k.morphAttributes.position||k.morphAttributes.normal||k.morphAttributes.color,ae=ie!==void 0?ie.length:0;let ve=0;k.morphAttributes.position!==void 0&&(ve=1),k.morphAttributes.normal!==void 0&&(ve=2),k.morphAttributes.color!==void 0&&(ve=3);let $,N,V,Z;if(te){const Je=cn[te];$=Je.vertexShader,N=Je.fragmentShader}else $=v.vertexShader,N=v.fragmentShader,o.update(v),V=o.getVertexShaderID(v),Z=o.getFragmentShaderID(v);const j=r.getRenderTarget(),oe=r.state.buffers.depth.getReversed(),le=P.isInstancedMesh===!0,ye=P.isBatchedMesh===!0,Te=!!v.map,Ee=!!v.matcap,Le=!!W,F=!!v.aoMap,Gt=!!v.lightMap,We=!!v.bumpMap,Xe=!!v.normalMap,Re=!!v.displacementMap,st=!!v.emissiveMap,Ae=!!v.metalnessMap,D=!!v.roughnessMap,A=v.anisotropy>0,X=v.clearcoat>0,Q=v.dispersion>0,ne=v.iridescence>0,J=v.sheen>0,we=v.transmission>0,de=A&&!!v.anisotropyMap,me=X&&!!v.clearcoatMap,Ye=X&&!!v.clearcoatNormalMap,se=X&&!!v.clearcoatRoughnessMap,ge=ne&&!!v.iridescenceMap,Pe=ne&&!!v.iridescenceThicknessMap,Ie=J&&!!v.sheenColorMap,xe=J&&!!v.sheenRoughnessMap,qe=!!v.specularMap,Be=!!v.specularColorMap,nt=!!v.specularIntensityMap,U=we&&!!v.transmissionMap,he=we&&!!v.thicknessMap,K=!!v.gradientMap,ee=!!v.alphaMap,pe=v.alphaTest>0,ue=!!v.alphaHash,ke=!!v.extensions;let dt=Gn;v.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(dt=r.toneMapping);const Et={shaderID:te,shaderType:v.type,shaderName:v.name,vertexShader:$,fragmentShader:N,defines:v.defines,customVertexShaderID:V,customFragmentShaderID:Z,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:f,batching:ye,batchingColor:ye&&P._colorsTexture!==null,instancing:le,instancingColor:le&&P.instanceColor!==null,instancingMorph:le&&P.morphTexture!==null,supportsVertexTextures:u,outputColorSpace:j===null?r.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:qi,alphaToCoverage:!!v.alphaToCoverage,map:Te,matcap:Ee,envMap:Le,envMapMode:Le&&W.mapping,envMapCubeUVHeight:B,aoMap:F,lightMap:Gt,bumpMap:We,normalMap:Xe,displacementMap:u&&Re,emissiveMap:st,normalMapObjectSpace:Xe&&v.normalMapType===Qd,normalMapTangentSpace:Xe&&v.normalMapType===Ch,metalnessMap:Ae,roughnessMap:D,anisotropy:A,anisotropyMap:de,clearcoat:X,clearcoatMap:me,clearcoatNormalMap:Ye,clearcoatRoughnessMap:se,dispersion:Q,iridescence:ne,iridescenceMap:ge,iridescenceThicknessMap:Pe,sheen:J,sheenColorMap:Ie,sheenRoughnessMap:xe,specularMap:qe,specularColorMap:Be,specularIntensityMap:nt,transmission:we,transmissionMap:U,thicknessMap:he,gradientMap:K,opaque:v.transparent===!1&&v.blending===ai&&v.alphaToCoverage===!1,alphaMap:ee,alphaTest:pe,alphaHash:ue,combine:v.combine,mapUv:Te&&g(v.map.channel),aoMapUv:F&&g(v.aoMap.channel),lightMapUv:Gt&&g(v.lightMap.channel),bumpMapUv:We&&g(v.bumpMap.channel),normalMapUv:Xe&&g(v.normalMap.channel),displacementMapUv:Re&&g(v.displacementMap.channel),emissiveMapUv:st&&g(v.emissiveMap.channel),metalnessMapUv:Ae&&g(v.metalnessMap.channel),roughnessMapUv:D&&g(v.roughnessMap.channel),anisotropyMapUv:de&&g(v.anisotropyMap.channel),clearcoatMapUv:me&&g(v.clearcoatMap.channel),clearcoatNormalMapUv:Ye&&g(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:se&&g(v.clearcoatRoughnessMap.channel),iridescenceMapUv:ge&&g(v.iridescenceMap.channel),iridescenceThicknessMapUv:Pe&&g(v.iridescenceThicknessMap.channel),sheenColorMapUv:Ie&&g(v.sheenColorMap.channel),sheenRoughnessMapUv:xe&&g(v.sheenRoughnessMap.channel),specularMapUv:qe&&g(v.specularMap.channel),specularColorMapUv:Be&&g(v.specularColorMap.channel),specularIntensityMapUv:nt&&g(v.specularIntensityMap.channel),transmissionMapUv:U&&g(v.transmissionMap.channel),thicknessMapUv:he&&g(v.thicknessMap.channel),alphaMapUv:ee&&g(v.alphaMap.channel),vertexTangents:!!k.attributes.tangent&&(Xe||A),vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!k.attributes.color&&k.attributes.color.itemSize===4,pointsUvs:P.isPoints===!0&&!!k.attributes.uv&&(Te||ee),fog:!!L,useFog:v.fog===!0,fogExp2:!!L&&L.isFogExp2,flatShading:v.flatShading===!0,sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:d,reverseDepthBuffer:oe,skinning:P.isSkinnedMesh===!0,morphTargets:k.morphAttributes.position!==void 0,morphNormals:k.morphAttributes.normal!==void 0,morphColors:k.morphAttributes.color!==void 0,morphTargetsCount:ae,morphTextureStride:ve,numDirLights:_.directional.length,numPointLights:_.point.length,numSpotLights:_.spot.length,numSpotLightMaps:_.spotLightMap.length,numRectAreaLights:_.rectArea.length,numHemiLights:_.hemi.length,numDirLightShadows:_.directionalShadowMap.length,numPointLightShadows:_.pointShadowMap.length,numSpotLightShadows:_.spotShadowMap.length,numSpotLightShadowsWithMaps:_.numSpotLightShadowsWithMaps,numLightProbes:_.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:v.dithering,shadowMapEnabled:r.shadowMap.enabled&&E.length>0,shadowMapType:r.shadowMap.type,toneMapping:dt,decodeVideoTexture:Te&&v.map.isVideoTexture===!0&&$e.getTransfer(v.map.colorSpace)===Qe,decodeVideoTextureEmissive:st&&v.emissiveMap.isVideoTexture===!0&&$e.getTransfer(v.emissiveMap.colorSpace)===Qe,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===kt,flipSided:v.side===Ot,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:ke&&v.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(ke&&v.extensions.multiDraw===!0||ye)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return Et.vertexUv1s=c.has(1),Et.vertexUv2s=c.has(2),Et.vertexUv3s=c.has(3),c.clear(),Et}function p(v){const _=[];if(v.shaderID?_.push(v.shaderID):(_.push(v.customVertexShaderID),_.push(v.customFragmentShaderID)),v.defines!==void 0)for(const E in v.defines)_.push(E),_.push(v.defines[E]);return v.isRawShaderMaterial===!1&&(S(_,v),y(_,v),_.push(r.outputColorSpace)),_.push(v.customProgramCacheKey),_.join()}function S(v,_){v.push(_.precision),v.push(_.outputColorSpace),v.push(_.envMapMode),v.push(_.envMapCubeUVHeight),v.push(_.mapUv),v.push(_.alphaMapUv),v.push(_.lightMapUv),v.push(_.aoMapUv),v.push(_.bumpMapUv),v.push(_.normalMapUv),v.push(_.displacementMapUv),v.push(_.emissiveMapUv),v.push(_.metalnessMapUv),v.push(_.roughnessMapUv),v.push(_.anisotropyMapUv),v.push(_.clearcoatMapUv),v.push(_.clearcoatNormalMapUv),v.push(_.clearcoatRoughnessMapUv),v.push(_.iridescenceMapUv),v.push(_.iridescenceThicknessMapUv),v.push(_.sheenColorMapUv),v.push(_.sheenRoughnessMapUv),v.push(_.specularMapUv),v.push(_.specularColorMapUv),v.push(_.specularIntensityMapUv),v.push(_.transmissionMapUv),v.push(_.thicknessMapUv),v.push(_.combine),v.push(_.fogExp2),v.push(_.sizeAttenuation),v.push(_.morphTargetsCount),v.push(_.morphAttributeCount),v.push(_.numDirLights),v.push(_.numPointLights),v.push(_.numSpotLights),v.push(_.numSpotLightMaps),v.push(_.numHemiLights),v.push(_.numRectAreaLights),v.push(_.numDirLightShadows),v.push(_.numPointLightShadows),v.push(_.numSpotLightShadows),v.push(_.numSpotLightShadowsWithMaps),v.push(_.numLightProbes),v.push(_.shadowMapType),v.push(_.toneMapping),v.push(_.numClippingPlanes),v.push(_.numClipIntersection),v.push(_.depthPacking)}function y(v,_){l.disableAll(),_.supportsVertexTextures&&l.enable(0),_.instancing&&l.enable(1),_.instancingColor&&l.enable(2),_.instancingMorph&&l.enable(3),_.matcap&&l.enable(4),_.envMap&&l.enable(5),_.normalMapObjectSpace&&l.enable(6),_.normalMapTangentSpace&&l.enable(7),_.clearcoat&&l.enable(8),_.iridescence&&l.enable(9),_.alphaTest&&l.enable(10),_.vertexColors&&l.enable(11),_.vertexAlphas&&l.enable(12),_.vertexUv1s&&l.enable(13),_.vertexUv2s&&l.enable(14),_.vertexUv3s&&l.enable(15),_.vertexTangents&&l.enable(16),_.anisotropy&&l.enable(17),_.alphaHash&&l.enable(18),_.batching&&l.enable(19),_.dispersion&&l.enable(20),_.batchingColor&&l.enable(21),v.push(l.mask),l.disableAll(),_.fog&&l.enable(0),_.useFog&&l.enable(1),_.flatShading&&l.enable(2),_.logarithmicDepthBuffer&&l.enable(3),_.reverseDepthBuffer&&l.enable(4),_.skinning&&l.enable(5),_.morphTargets&&l.enable(6),_.morphNormals&&l.enable(7),_.morphColors&&l.enable(8),_.premultipliedAlpha&&l.enable(9),_.shadowMapEnabled&&l.enable(10),_.doubleSided&&l.enable(11),_.flipSided&&l.enable(12),_.useDepthPacking&&l.enable(13),_.dithering&&l.enable(14),_.transmission&&l.enable(15),_.sheen&&l.enable(16),_.opaque&&l.enable(17),_.pointsUvs&&l.enable(18),_.decodeVideoTexture&&l.enable(19),_.decodeVideoTextureEmissive&&l.enable(20),_.alphaToCoverage&&l.enable(21),v.push(l.mask)}function M(v){const _=x[v.type];let E;if(_){const R=cn[_];E=Cu.clone(R.uniforms)}else E=v.uniforms;return E}function I(v,_){let E;for(let R=0,P=h.length;R<P;R++){const L=h[R];if(L.cacheKey===_){E=L,++E.usedTimes;break}}return E===void 0&&(E=new Vg(r,_,v,s),h.push(E)),E}function w(v){if(--v.usedTimes===0){const _=h.indexOf(v);h[_]=h[h.length-1],h.pop(),v.destroy()}}function b(v){o.remove(v)}function T(){o.dispose()}return{getParameters:m,getProgramCacheKey:p,getUniforms:M,acquireProgram:I,releaseProgram:w,releaseShaderCache:b,programs:h,dispose:T}}function Yg(){let r=new WeakMap;function e(a){return r.has(a)}function t(a){let l=r.get(a);return l===void 0&&(l={},r.set(a,l)),l}function n(a){r.delete(a)}function i(a,l,o){r.get(a)[l]=o}function s(){r=new WeakMap}return{has:e,get:t,remove:n,update:i,dispose:s}}function $g(r,e){return r.groupOrder!==e.groupOrder?r.groupOrder-e.groupOrder:r.renderOrder!==e.renderOrder?r.renderOrder-e.renderOrder:r.material.id!==e.material.id?r.material.id-e.material.id:r.z!==e.z?r.z-e.z:r.id-e.id}function lc(r,e){return r.groupOrder!==e.groupOrder?r.groupOrder-e.groupOrder:r.renderOrder!==e.renderOrder?r.renderOrder-e.renderOrder:r.z!==e.z?e.z-r.z:r.id-e.id}function cc(){const r=[];let e=0;const t=[],n=[],i=[];function s(){e=0,t.length=0,n.length=0,i.length=0}function a(d,u,f,x,g,m){let p=r[e];return p===void 0?(p={id:d.id,object:d,geometry:u,material:f,groupOrder:x,renderOrder:d.renderOrder,z:g,group:m},r[e]=p):(p.id=d.id,p.object=d,p.geometry=u,p.material=f,p.groupOrder=x,p.renderOrder=d.renderOrder,p.z=g,p.group=m),e++,p}function l(d,u,f,x,g,m){const p=a(d,u,f,x,g,m);f.transmission>0?n.push(p):f.transparent===!0?i.push(p):t.push(p)}function o(d,u,f,x,g,m){const p=a(d,u,f,x,g,m);f.transmission>0?n.unshift(p):f.transparent===!0?i.unshift(p):t.unshift(p)}function c(d,u){t.length>1&&t.sort(d||$g),n.length>1&&n.sort(u||lc),i.length>1&&i.sort(u||lc)}function h(){for(let d=e,u=r.length;d<u;d++){const f=r[d];if(f.id===null)break;f.id=null,f.object=null,f.geometry=null,f.material=null,f.group=null}}return{opaque:t,transmissive:n,transparent:i,init:s,push:l,unshift:o,finish:h,sort:c}}function Kg(){let r=new WeakMap;function e(n,i){const s=r.get(n);let a;return s===void 0?(a=new cc,r.set(n,[a])):i>=s.length?(a=new cc,s.push(a)):a=s[i],a}function t(){r=new WeakMap}return{get:e,dispose:t}}function jg(){const r={};return{get:function(e){if(r[e.id]!==void 0)return r[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new G,color:new Ve};break;case"SpotLight":t={position:new G,direction:new G,color:new Ve,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new G,color:new Ve,distance:0,decay:0};break;case"HemisphereLight":t={direction:new G,skyColor:new Ve,groundColor:new Ve};break;case"RectAreaLight":t={color:new Ve,position:new G,halfWidth:new G,halfHeight:new G};break}return r[e.id]=t,t}}}function Zg(){const r={};return{get:function(e){if(r[e.id]!==void 0)return r[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ue};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ue};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ue,shadowCameraNear:1,shadowCameraFar:1e3};break}return r[e.id]=t,t}}}let Jg=0;function Qg(r,e){return(e.castShadow?2:0)-(r.castShadow?2:0)+(e.map?1:0)-(r.map?1:0)}function e0(r){const e=new jg,t=Zg(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new G);const i=new G,s=new tt,a=new tt;function l(c){let h=0,d=0,u=0;for(let v=0;v<9;v++)n.probe[v].set(0,0,0);let f=0,x=0,g=0,m=0,p=0,S=0,y=0,M=0,I=0,w=0,b=0;c.sort(Qg);for(let v=0,_=c.length;v<_;v++){const E=c[v],R=E.color,P=E.intensity,L=E.distance,k=E.shadow&&E.shadow.map?E.shadow.map.texture:null;if(E.isAmbientLight)h+=R.r*P,d+=R.g*P,u+=R.b*P;else if(E.isLightProbe){for(let O=0;O<9;O++)n.probe[O].addScaledVector(E.sh.coefficients[O],P);b++}else if(E.isDirectionalLight){const O=e.get(E);if(O.color.copy(E.color).multiplyScalar(E.intensity),E.castShadow){const W=E.shadow,B=t.get(E);B.shadowIntensity=W.intensity,B.shadowBias=W.bias,B.shadowNormalBias=W.normalBias,B.shadowRadius=W.radius,B.shadowMapSize=W.mapSize,n.directionalShadow[f]=B,n.directionalShadowMap[f]=k,n.directionalShadowMatrix[f]=E.shadow.matrix,S++}n.directional[f]=O,f++}else if(E.isSpotLight){const O=e.get(E);O.position.setFromMatrixPosition(E.matrixWorld),O.color.copy(R).multiplyScalar(P),O.distance=L,O.coneCos=Math.cos(E.angle),O.penumbraCos=Math.cos(E.angle*(1-E.penumbra)),O.decay=E.decay,n.spot[g]=O;const W=E.shadow;if(E.map&&(n.spotLightMap[I]=E.map,I++,W.updateMatrices(E),E.castShadow&&w++),n.spotLightMatrix[g]=W.matrix,E.castShadow){const B=t.get(E);B.shadowIntensity=W.intensity,B.shadowBias=W.bias,B.shadowNormalBias=W.normalBias,B.shadowRadius=W.radius,B.shadowMapSize=W.mapSize,n.spotShadow[g]=B,n.spotShadowMap[g]=k,M++}g++}else if(E.isRectAreaLight){const O=e.get(E);O.color.copy(R).multiplyScalar(P),O.halfWidth.set(E.width*.5,0,0),O.halfHeight.set(0,E.height*.5,0),n.rectArea[m]=O,m++}else if(E.isPointLight){const O=e.get(E);if(O.color.copy(E.color).multiplyScalar(E.intensity),O.distance=E.distance,O.decay=E.decay,E.castShadow){const W=E.shadow,B=t.get(E);B.shadowIntensity=W.intensity,B.shadowBias=W.bias,B.shadowNormalBias=W.normalBias,B.shadowRadius=W.radius,B.shadowMapSize=W.mapSize,B.shadowCameraNear=W.camera.near,B.shadowCameraFar=W.camera.far,n.pointShadow[x]=B,n.pointShadowMap[x]=k,n.pointShadowMatrix[x]=E.shadow.matrix,y++}n.point[x]=O,x++}else if(E.isHemisphereLight){const O=e.get(E);O.skyColor.copy(E.color).multiplyScalar(P),O.groundColor.copy(E.groundColor).multiplyScalar(P),n.hemi[p]=O,p++}}m>0&&(r.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ce.LTC_FLOAT_1,n.rectAreaLTC2=ce.LTC_FLOAT_2):(n.rectAreaLTC1=ce.LTC_HALF_1,n.rectAreaLTC2=ce.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=d,n.ambient[2]=u;const T=n.hash;(T.directionalLength!==f||T.pointLength!==x||T.spotLength!==g||T.rectAreaLength!==m||T.hemiLength!==p||T.numDirectionalShadows!==S||T.numPointShadows!==y||T.numSpotShadows!==M||T.numSpotMaps!==I||T.numLightProbes!==b)&&(n.directional.length=f,n.spot.length=g,n.rectArea.length=m,n.point.length=x,n.hemi.length=p,n.directionalShadow.length=S,n.directionalShadowMap.length=S,n.pointShadow.length=y,n.pointShadowMap.length=y,n.spotShadow.length=M,n.spotShadowMap.length=M,n.directionalShadowMatrix.length=S,n.pointShadowMatrix.length=y,n.spotLightMatrix.length=M+I-w,n.spotLightMap.length=I,n.numSpotLightShadowsWithMaps=w,n.numLightProbes=b,T.directionalLength=f,T.pointLength=x,T.spotLength=g,T.rectAreaLength=m,T.hemiLength=p,T.numDirectionalShadows=S,T.numPointShadows=y,T.numSpotShadows=M,T.numSpotMaps=I,T.numLightProbes=b,n.version=Jg++)}function o(c,h){let d=0,u=0,f=0,x=0,g=0;const m=h.matrixWorldInverse;for(let p=0,S=c.length;p<S;p++){const y=c[p];if(y.isDirectionalLight){const M=n.directional[d];M.direction.setFromMatrixPosition(y.matrixWorld),i.setFromMatrixPosition(y.target.matrixWorld),M.direction.sub(i),M.direction.transformDirection(m),d++}else if(y.isSpotLight){const M=n.spot[f];M.position.setFromMatrixPosition(y.matrixWorld),M.position.applyMatrix4(m),M.direction.setFromMatrixPosition(y.matrixWorld),i.setFromMatrixPosition(y.target.matrixWorld),M.direction.sub(i),M.direction.transformDirection(m),f++}else if(y.isRectAreaLight){const M=n.rectArea[x];M.position.setFromMatrixPosition(y.matrixWorld),M.position.applyMatrix4(m),a.identity(),s.copy(y.matrixWorld),s.premultiply(m),a.extractRotation(s),M.halfWidth.set(y.width*.5,0,0),M.halfHeight.set(0,y.height*.5,0),M.halfWidth.applyMatrix4(a),M.halfHeight.applyMatrix4(a),x++}else if(y.isPointLight){const M=n.point[u];M.position.setFromMatrixPosition(y.matrixWorld),M.position.applyMatrix4(m),u++}else if(y.isHemisphereLight){const M=n.hemi[g];M.direction.setFromMatrixPosition(y.matrixWorld),M.direction.transformDirection(m),g++}}}return{setup:l,setupView:o,state:n}}function hc(r){const e=new e0(r),t=[],n=[];function i(h){c.camera=h,t.length=0,n.length=0}function s(h){t.push(h)}function a(h){n.push(h)}function l(){e.setup(t)}function o(h){e.setupView(t,h)}const c={lightsArray:t,shadowsArray:n,camera:null,lights:e,transmissionRenderTarget:{}};return{init:i,state:c,setupLights:l,setupLightsView:o,pushLight:s,pushShadow:a}}function t0(r){let e=new WeakMap;function t(i,s=0){const a=e.get(i);let l;return a===void 0?(l=new hc(r),e.set(i,[l])):s>=a.length?(l=new hc(r),a.push(l)):l=a[s],l}function n(){e=new WeakMap}return{get:t,dispose:n}}class n0 extends di{static get type(){return"MeshDepthMaterial"}constructor(e){super(),this.isMeshDepthMaterial=!0,this.depthPacking=Zd,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class i0 extends di{static get type(){return"MeshDistanceMaterial"}constructor(e){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}const s0=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,r0=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function a0(r,e,t){let n=new Qo;const i=new Ue,s=new Ue,a=new ut,l=new n0({depthPacking:Jd}),o=new i0,c={},h=t.maxTextureSize,d={[Xn]:Ot,[Ot]:Xn,[kt]:kt},u=new An({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ue},radius:{value:4}},vertexShader:s0,fragmentShader:r0}),f=u.clone();f.defines.HORIZONTAL_PASS=1;const x=new Ct;x.setAttribute("position",new gt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const g=new Ge(x,u),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=xh;let p=this.type;this.render=function(w,b,T){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||w.length===0)return;const v=r.getRenderTarget(),_=r.getActiveCubeFace(),E=r.getActiveMipmapLevel(),R=r.state;R.setBlending(Vn),R.buffers.color.setClear(1,1,1,1),R.buffers.depth.setTest(!0),R.setScissorTest(!1);const P=p!==wn&&this.type===wn,L=p===wn&&this.type!==wn;for(let k=0,O=w.length;k<O;k++){const W=w[k],B=W.shadow;if(B===void 0){console.warn("THREE.WebGLShadowMap:",W,"has no shadow.");continue}if(B.autoUpdate===!1&&B.needsUpdate===!1)continue;i.copy(B.mapSize);const te=B.getFrameExtents();if(i.multiply(te),s.copy(B.mapSize),(i.x>h||i.y>h)&&(i.x>h&&(s.x=Math.floor(h/te.x),i.x=s.x*te.x,B.mapSize.x=s.x),i.y>h&&(s.y=Math.floor(h/te.y),i.y=s.y*te.y,B.mapSize.y=s.y)),B.map===null||P===!0||L===!0){const ae=this.type!==wn?{minFilter:ht,magFilter:ht}:{};B.map!==null&&B.map.dispose(),B.map=new ci(i.x,i.y,ae),B.map.texture.name=W.name+".shadowMap",B.camera.updateProjectionMatrix()}r.setRenderTarget(B.map),r.clear();const ie=B.getViewportCount();for(let ae=0;ae<ie;ae++){const ve=B.getViewport(ae);a.set(s.x*ve.x,s.y*ve.y,s.x*ve.z,s.y*ve.w),R.viewport(a),B.updateMatrices(W,ae),n=B.getFrustum(),M(b,T,B.camera,W,this.type)}B.isPointLightShadow!==!0&&this.type===wn&&S(B,T),B.needsUpdate=!1}p=this.type,m.needsUpdate=!1,r.setRenderTarget(v,_,E)};function S(w,b){const T=e.update(g);u.defines.VSM_SAMPLES!==w.blurSamples&&(u.defines.VSM_SAMPLES=w.blurSamples,f.defines.VSM_SAMPLES=w.blurSamples,u.needsUpdate=!0,f.needsUpdate=!0),w.mapPass===null&&(w.mapPass=new ci(i.x,i.y)),u.uniforms.shadow_pass.value=w.map.texture,u.uniforms.resolution.value=w.mapSize,u.uniforms.radius.value=w.radius,r.setRenderTarget(w.mapPass),r.clear(),r.renderBufferDirect(b,null,T,u,g,null),f.uniforms.shadow_pass.value=w.mapPass.texture,f.uniforms.resolution.value=w.mapSize,f.uniforms.radius.value=w.radius,r.setRenderTarget(w.map),r.clear(),r.renderBufferDirect(b,null,T,f,g,null)}function y(w,b,T,v){let _=null;const E=T.isPointLight===!0?w.customDistanceMaterial:w.customDepthMaterial;if(E!==void 0)_=E;else if(_=T.isPointLight===!0?o:l,r.localClippingEnabled&&b.clipShadows===!0&&Array.isArray(b.clippingPlanes)&&b.clippingPlanes.length!==0||b.displacementMap&&b.displacementScale!==0||b.alphaMap&&b.alphaTest>0||b.map&&b.alphaTest>0){const R=_.uuid,P=b.uuid;let L=c[R];L===void 0&&(L={},c[R]=L);let k=L[P];k===void 0&&(k=_.clone(),L[P]=k,b.addEventListener("dispose",I)),_=k}if(_.visible=b.visible,_.wireframe=b.wireframe,v===wn?_.side=b.shadowSide!==null?b.shadowSide:b.side:_.side=b.shadowSide!==null?b.shadowSide:d[b.side],_.alphaMap=b.alphaMap,_.alphaTest=b.alphaTest,_.map=b.map,_.clipShadows=b.clipShadows,_.clippingPlanes=b.clippingPlanes,_.clipIntersection=b.clipIntersection,_.displacementMap=b.displacementMap,_.displacementScale=b.displacementScale,_.displacementBias=b.displacementBias,_.wireframeLinewidth=b.wireframeLinewidth,_.linewidth=b.linewidth,T.isPointLight===!0&&_.isMeshDistanceMaterial===!0){const R=r.properties.get(_);R.light=T}return _}function M(w,b,T,v,_){if(w.visible===!1)return;if(w.layers.test(b.layers)&&(w.isMesh||w.isLine||w.isPoints)&&(w.castShadow||w.receiveShadow&&_===wn)&&(!w.frustumCulled||n.intersectsObject(w))){w.modelViewMatrix.multiplyMatrices(T.matrixWorldInverse,w.matrixWorld);const P=e.update(w),L=w.material;if(Array.isArray(L)){const k=P.groups;for(let O=0,W=k.length;O<W;O++){const B=k[O],te=L[B.materialIndex];if(te&&te.visible){const ie=y(w,te,v,_);w.onBeforeShadow(r,w,b,T,P,ie,B),r.renderBufferDirect(T,null,P,ie,w,B),w.onAfterShadow(r,w,b,T,P,ie,B)}}}else if(L.visible){const k=y(w,L,v,_);w.onBeforeShadow(r,w,b,T,P,k,null),r.renderBufferDirect(T,null,P,k,w,null),w.onAfterShadow(r,w,b,T,P,k,null)}}const R=w.children;for(let P=0,L=R.length;P<L;P++)M(R[P],b,T,v,_)}function I(w){w.target.removeEventListener("dispose",I);for(const T in c){const v=c[T],_=w.target.uuid;_ in v&&(v[_].dispose(),delete v[_])}}}const o0={[Va]:Ga,[Wa]:gr,[Xa]:Ya,[Bi]:qa,[Ga]:Va,[gr]:Wa,[Ya]:Xa,[qa]:Bi};function l0(r,e){function t(){let U=!1;const he=new ut;let K=null;const ee=new ut(0,0,0,0);return{setMask:function(pe){K!==pe&&!U&&(r.colorMask(pe,pe,pe,pe),K=pe)},setLocked:function(pe){U=pe},setClear:function(pe,ue,ke,dt,Et){Et===!0&&(pe*=dt,ue*=dt,ke*=dt),he.set(pe,ue,ke,dt),ee.equals(he)===!1&&(r.clearColor(pe,ue,ke,dt),ee.copy(he))},reset:function(){U=!1,K=null,ee.set(-1,0,0,0)}}}function n(){let U=!1,he=!1,K=null,ee=null,pe=null;return{setReversed:function(ue){if(he!==ue){const ke=e.get("EXT_clip_control");he?ke.clipControlEXT(ke.LOWER_LEFT_EXT,ke.ZERO_TO_ONE_EXT):ke.clipControlEXT(ke.LOWER_LEFT_EXT,ke.NEGATIVE_ONE_TO_ONE_EXT);const dt=pe;pe=null,this.setClear(dt)}he=ue},getReversed:function(){return he},setTest:function(ue){ue?j(r.DEPTH_TEST):oe(r.DEPTH_TEST)},setMask:function(ue){K!==ue&&!U&&(r.depthMask(ue),K=ue)},setFunc:function(ue){if(he&&(ue=o0[ue]),ee!==ue){switch(ue){case Va:r.depthFunc(r.NEVER);break;case Ga:r.depthFunc(r.ALWAYS);break;case Wa:r.depthFunc(r.LESS);break;case Bi:r.depthFunc(r.LEQUAL);break;case Xa:r.depthFunc(r.EQUAL);break;case qa:r.depthFunc(r.GEQUAL);break;case gr:r.depthFunc(r.GREATER);break;case Ya:r.depthFunc(r.NOTEQUAL);break;default:r.depthFunc(r.LEQUAL)}ee=ue}},setLocked:function(ue){U=ue},setClear:function(ue){pe!==ue&&(he&&(ue=1-ue),r.clearDepth(ue),pe=ue)},reset:function(){U=!1,K=null,ee=null,pe=null,he=!1}}}function i(){let U=!1,he=null,K=null,ee=null,pe=null,ue=null,ke=null,dt=null,Et=null;return{setTest:function(Je){U||(Je?j(r.STENCIL_TEST):oe(r.STENCIL_TEST))},setMask:function(Je){he!==Je&&!U&&(r.stencilMask(Je),he=Je)},setFunc:function(Je,Zt,mn){(K!==Je||ee!==Zt||pe!==mn)&&(r.stencilFunc(Je,Zt,mn),K=Je,ee=Zt,pe=mn)},setOp:function(Je,Zt,mn){(ue!==Je||ke!==Zt||dt!==mn)&&(r.stencilOp(Je,Zt,mn),ue=Je,ke=Zt,dt=mn)},setLocked:function(Je){U=Je},setClear:function(Je){Et!==Je&&(r.clearStencil(Je),Et=Je)},reset:function(){U=!1,he=null,K=null,ee=null,pe=null,ue=null,ke=null,dt=null,Et=null}}}const s=new t,a=new n,l=new i,o=new WeakMap,c=new WeakMap;let h={},d={},u=new WeakMap,f=[],x=null,g=!1,m=null,p=null,S=null,y=null,M=null,I=null,w=null,b=new Ve(0,0,0),T=0,v=!1,_=null,E=null,R=null,P=null,L=null;const k=r.getParameter(r.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let O=!1,W=0;const B=r.getParameter(r.VERSION);B.indexOf("WebGL")!==-1?(W=parseFloat(/^WebGL (\d)/.exec(B)[1]),O=W>=1):B.indexOf("OpenGL ES")!==-1&&(W=parseFloat(/^OpenGL ES (\d)/.exec(B)[1]),O=W>=2);let te=null,ie={};const ae=r.getParameter(r.SCISSOR_BOX),ve=r.getParameter(r.VIEWPORT),$=new ut().fromArray(ae),N=new ut().fromArray(ve);function V(U,he,K,ee){const pe=new Uint8Array(4),ue=r.createTexture();r.bindTexture(U,ue),r.texParameteri(U,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(U,r.TEXTURE_MAG_FILTER,r.NEAREST);for(let ke=0;ke<K;ke++)U===r.TEXTURE_3D||U===r.TEXTURE_2D_ARRAY?r.texImage3D(he,0,r.RGBA,1,1,ee,0,r.RGBA,r.UNSIGNED_BYTE,pe):r.texImage2D(he+ke,0,r.RGBA,1,1,0,r.RGBA,r.UNSIGNED_BYTE,pe);return ue}const Z={};Z[r.TEXTURE_2D]=V(r.TEXTURE_2D,r.TEXTURE_2D,1),Z[r.TEXTURE_CUBE_MAP]=V(r.TEXTURE_CUBE_MAP,r.TEXTURE_CUBE_MAP_POSITIVE_X,6),Z[r.TEXTURE_2D_ARRAY]=V(r.TEXTURE_2D_ARRAY,r.TEXTURE_2D_ARRAY,1,1),Z[r.TEXTURE_3D]=V(r.TEXTURE_3D,r.TEXTURE_3D,1,1),s.setClear(0,0,0,1),a.setClear(1),l.setClear(0),j(r.DEPTH_TEST),a.setFunc(Bi),We(!1),Xe(gl),j(r.CULL_FACE),F(Vn);function j(U){h[U]!==!0&&(r.enable(U),h[U]=!0)}function oe(U){h[U]!==!1&&(r.disable(U),h[U]=!1)}function le(U,he){return d[U]!==he?(r.bindFramebuffer(U,he),d[U]=he,U===r.DRAW_FRAMEBUFFER&&(d[r.FRAMEBUFFER]=he),U===r.FRAMEBUFFER&&(d[r.DRAW_FRAMEBUFFER]=he),!0):!1}function ye(U,he){let K=f,ee=!1;if(U){K=u.get(he),K===void 0&&(K=[],u.set(he,K));const pe=U.textures;if(K.length!==pe.length||K[0]!==r.COLOR_ATTACHMENT0){for(let ue=0,ke=pe.length;ue<ke;ue++)K[ue]=r.COLOR_ATTACHMENT0+ue;K.length=pe.length,ee=!0}}else K[0]!==r.BACK&&(K[0]=r.BACK,ee=!0);ee&&r.drawBuffers(K)}function Te(U){return x!==U?(r.useProgram(U),x=U,!0):!1}const Ee={[ni]:r.FUNC_ADD,[bd]:r.FUNC_SUBTRACT,[Ed]:r.FUNC_REVERSE_SUBTRACT};Ee[Td]=r.MIN,Ee[Ad]=r.MAX;const Le={[Cd]:r.ZERO,[Rd]:r.ONE,[Pd]:r.SRC_COLOR,[za]:r.SRC_ALPHA,[kd]:r.SRC_ALPHA_SATURATE,[Nd]:r.DST_COLOR,[Dd]:r.DST_ALPHA,[Id]:r.ONE_MINUS_SRC_COLOR,[Ha]:r.ONE_MINUS_SRC_ALPHA,[Ud]:r.ONE_MINUS_DST_COLOR,[Ld]:r.ONE_MINUS_DST_ALPHA,[Od]:r.CONSTANT_COLOR,[Fd]:r.ONE_MINUS_CONSTANT_COLOR,[Bd]:r.CONSTANT_ALPHA,[zd]:r.ONE_MINUS_CONSTANT_ALPHA};function F(U,he,K,ee,pe,ue,ke,dt,Et,Je){if(U===Vn){g===!0&&(oe(r.BLEND),g=!1);return}if(g===!1&&(j(r.BLEND),g=!0),U!==wd){if(U!==m||Je!==v){if((p!==ni||M!==ni)&&(r.blendEquation(r.FUNC_ADD),p=ni,M=ni),Je)switch(U){case ai:r.blendFuncSeparate(r.ONE,r.ONE_MINUS_SRC_ALPHA,r.ONE,r.ONE_MINUS_SRC_ALPHA);break;case Fi:r.blendFunc(r.ONE,r.ONE);break;case xl:r.blendFuncSeparate(r.ZERO,r.ONE_MINUS_SRC_COLOR,r.ZERO,r.ONE);break;case vl:r.blendFuncSeparate(r.ZERO,r.SRC_COLOR,r.ZERO,r.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",U);break}else switch(U){case ai:r.blendFuncSeparate(r.SRC_ALPHA,r.ONE_MINUS_SRC_ALPHA,r.ONE,r.ONE_MINUS_SRC_ALPHA);break;case Fi:r.blendFunc(r.SRC_ALPHA,r.ONE);break;case xl:r.blendFuncSeparate(r.ZERO,r.ONE_MINUS_SRC_COLOR,r.ZERO,r.ONE);break;case vl:r.blendFunc(r.ZERO,r.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",U);break}S=null,y=null,I=null,w=null,b.set(0,0,0),T=0,m=U,v=Je}return}pe=pe||he,ue=ue||K,ke=ke||ee,(he!==p||pe!==M)&&(r.blendEquationSeparate(Ee[he],Ee[pe]),p=he,M=pe),(K!==S||ee!==y||ue!==I||ke!==w)&&(r.blendFuncSeparate(Le[K],Le[ee],Le[ue],Le[ke]),S=K,y=ee,I=ue,w=ke),(dt.equals(b)===!1||Et!==T)&&(r.blendColor(dt.r,dt.g,dt.b,Et),b.copy(dt),T=Et),m=U,v=!1}function Gt(U,he){U.side===kt?oe(r.CULL_FACE):j(r.CULL_FACE);let K=U.side===Ot;he&&(K=!K),We(K),U.blending===ai&&U.transparent===!1?F(Vn):F(U.blending,U.blendEquation,U.blendSrc,U.blendDst,U.blendEquationAlpha,U.blendSrcAlpha,U.blendDstAlpha,U.blendColor,U.blendAlpha,U.premultipliedAlpha),a.setFunc(U.depthFunc),a.setTest(U.depthTest),a.setMask(U.depthWrite),s.setMask(U.colorWrite);const ee=U.stencilWrite;l.setTest(ee),ee&&(l.setMask(U.stencilWriteMask),l.setFunc(U.stencilFunc,U.stencilRef,U.stencilFuncMask),l.setOp(U.stencilFail,U.stencilZFail,U.stencilZPass)),st(U.polygonOffset,U.polygonOffsetFactor,U.polygonOffsetUnits),U.alphaToCoverage===!0?j(r.SAMPLE_ALPHA_TO_COVERAGE):oe(r.SAMPLE_ALPHA_TO_COVERAGE)}function We(U){_!==U&&(U?r.frontFace(r.CW):r.frontFace(r.CCW),_=U)}function Xe(U){U!==_d?(j(r.CULL_FACE),U!==E&&(U===gl?r.cullFace(r.BACK):U===Md?r.cullFace(r.FRONT):r.cullFace(r.FRONT_AND_BACK))):oe(r.CULL_FACE),E=U}function Re(U){U!==R&&(O&&r.lineWidth(U),R=U)}function st(U,he,K){U?(j(r.POLYGON_OFFSET_FILL),(P!==he||L!==K)&&(r.polygonOffset(he,K),P=he,L=K)):oe(r.POLYGON_OFFSET_FILL)}function Ae(U){U?j(r.SCISSOR_TEST):oe(r.SCISSOR_TEST)}function D(U){U===void 0&&(U=r.TEXTURE0+k-1),te!==U&&(r.activeTexture(U),te=U)}function A(U,he,K){K===void 0&&(te===null?K=r.TEXTURE0+k-1:K=te);let ee=ie[K];ee===void 0&&(ee={type:void 0,texture:void 0},ie[K]=ee),(ee.type!==U||ee.texture!==he)&&(te!==K&&(r.activeTexture(K),te=K),r.bindTexture(U,he||Z[U]),ee.type=U,ee.texture=he)}function X(){const U=ie[te];U!==void 0&&U.type!==void 0&&(r.bindTexture(U.type,null),U.type=void 0,U.texture=void 0)}function Q(){try{r.compressedTexImage2D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function ne(){try{r.compressedTexImage3D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function J(){try{r.texSubImage2D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function we(){try{r.texSubImage3D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function de(){try{r.compressedTexSubImage2D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function me(){try{r.compressedTexSubImage3D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Ye(){try{r.texStorage2D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function se(){try{r.texStorage3D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function ge(){try{r.texImage2D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Pe(){try{r.texImage3D.apply(r,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Ie(U){$.equals(U)===!1&&(r.scissor(U.x,U.y,U.z,U.w),$.copy(U))}function xe(U){N.equals(U)===!1&&(r.viewport(U.x,U.y,U.z,U.w),N.copy(U))}function qe(U,he){let K=c.get(he);K===void 0&&(K=new WeakMap,c.set(he,K));let ee=K.get(U);ee===void 0&&(ee=r.getUniformBlockIndex(he,U.name),K.set(U,ee))}function Be(U,he){const ee=c.get(he).get(U);o.get(he)!==ee&&(r.uniformBlockBinding(he,ee,U.__bindingPointIndex),o.set(he,ee))}function nt(){r.disable(r.BLEND),r.disable(r.CULL_FACE),r.disable(r.DEPTH_TEST),r.disable(r.POLYGON_OFFSET_FILL),r.disable(r.SCISSOR_TEST),r.disable(r.STENCIL_TEST),r.disable(r.SAMPLE_ALPHA_TO_COVERAGE),r.blendEquation(r.FUNC_ADD),r.blendFunc(r.ONE,r.ZERO),r.blendFuncSeparate(r.ONE,r.ZERO,r.ONE,r.ZERO),r.blendColor(0,0,0,0),r.colorMask(!0,!0,!0,!0),r.clearColor(0,0,0,0),r.depthMask(!0),r.depthFunc(r.LESS),a.setReversed(!1),r.clearDepth(1),r.stencilMask(4294967295),r.stencilFunc(r.ALWAYS,0,4294967295),r.stencilOp(r.KEEP,r.KEEP,r.KEEP),r.clearStencil(0),r.cullFace(r.BACK),r.frontFace(r.CCW),r.polygonOffset(0,0),r.activeTexture(r.TEXTURE0),r.bindFramebuffer(r.FRAMEBUFFER,null),r.bindFramebuffer(r.DRAW_FRAMEBUFFER,null),r.bindFramebuffer(r.READ_FRAMEBUFFER,null),r.useProgram(null),r.lineWidth(1),r.scissor(0,0,r.canvas.width,r.canvas.height),r.viewport(0,0,r.canvas.width,r.canvas.height),h={},te=null,ie={},d={},u=new WeakMap,f=[],x=null,g=!1,m=null,p=null,S=null,y=null,M=null,I=null,w=null,b=new Ve(0,0,0),T=0,v=!1,_=null,E=null,R=null,P=null,L=null,$.set(0,0,r.canvas.width,r.canvas.height),N.set(0,0,r.canvas.width,r.canvas.height),s.reset(),a.reset(),l.reset()}return{buffers:{color:s,depth:a,stencil:l},enable:j,disable:oe,bindFramebuffer:le,drawBuffers:ye,useProgram:Te,setBlending:F,setMaterial:Gt,setFlipSided:We,setCullFace:Xe,setLineWidth:Re,setPolygonOffset:st,setScissorTest:Ae,activeTexture:D,bindTexture:A,unbindTexture:X,compressedTexImage2D:Q,compressedTexImage3D:ne,texImage2D:ge,texImage3D:Pe,updateUBOMapping:qe,uniformBlockBinding:Be,texStorage2D:Ye,texStorage3D:se,texSubImage2D:J,texSubImage3D:we,compressedTexSubImage2D:de,compressedTexSubImage3D:me,scissor:Ie,viewport:xe,reset:nt}}function dc(r,e,t,n){const i=c0(n);switch(t){case Sh:return r*e;case bh:return r*e;case Eh:return r*e*2;case Ko:return r*e/i.components*i.byteLength;case jo:return r*e/i.components*i.byteLength;case Th:return r*e*2/i.components*i.byteLength;case Zo:return r*e*2/i.components*i.byteLength;case wh:return r*e*3/i.components*i.byteLength;case jt:return r*e*4/i.components*i.byteLength;case Jo:return r*e*4/i.components*i.byteLength;case cr:case hr:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*8;case dr:case ur:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*16;case Ja:case eo:return Math.max(r,16)*Math.max(e,8)/4;case Za:case Qa:return Math.max(r,8)*Math.max(e,8)/2;case to:case no:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*8;case io:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*16;case so:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*16;case ro:return Math.floor((r+4)/5)*Math.floor((e+3)/4)*16;case ao:return Math.floor((r+4)/5)*Math.floor((e+4)/5)*16;case oo:return Math.floor((r+5)/6)*Math.floor((e+4)/5)*16;case lo:return Math.floor((r+5)/6)*Math.floor((e+5)/6)*16;case co:return Math.floor((r+7)/8)*Math.floor((e+4)/5)*16;case ho:return Math.floor((r+7)/8)*Math.floor((e+5)/6)*16;case uo:return Math.floor((r+7)/8)*Math.floor((e+7)/8)*16;case fo:return Math.floor((r+9)/10)*Math.floor((e+4)/5)*16;case po:return Math.floor((r+9)/10)*Math.floor((e+5)/6)*16;case mo:return Math.floor((r+9)/10)*Math.floor((e+7)/8)*16;case go:return Math.floor((r+9)/10)*Math.floor((e+9)/10)*16;case xo:return Math.floor((r+11)/12)*Math.floor((e+9)/10)*16;case vo:return Math.floor((r+11)/12)*Math.floor((e+11)/12)*16;case fr:case yo:case _o:return Math.ceil(r/4)*Math.ceil(e/4)*16;case Ah:case Mo:return Math.ceil(r/4)*Math.ceil(e/4)*8;case So:case wo:return Math.ceil(r/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function c0(r){switch(r){case Tn:case yh:return{byteLength:1,components:1};case Ss:case _h:case bs:return{byteLength:2,components:1};case Yo:case $o:return{byteLength:2,components:4};case li:case qo:case un:return{byteLength:4,components:1};case Mh:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${r}.`)}function h0(r,e,t,n,i,s,a){const l=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,o=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Ue,h=new WeakMap;let d;const u=new WeakMap;let f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function x(D,A){return f?new OffscreenCanvas(D,A):vr("canvas")}function g(D,A,X){let Q=1;const ne=Ae(D);if((ne.width>X||ne.height>X)&&(Q=X/Math.max(ne.width,ne.height)),Q<1)if(typeof HTMLImageElement<"u"&&D instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&D instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&D instanceof ImageBitmap||typeof VideoFrame<"u"&&D instanceof VideoFrame){const J=Math.floor(Q*ne.width),we=Math.floor(Q*ne.height);d===void 0&&(d=x(J,we));const de=A?x(J,we):d;return de.width=J,de.height=we,de.getContext("2d").drawImage(D,0,0,J,we),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+ne.width+"x"+ne.height+") to ("+J+"x"+we+")."),de}else return"data"in D&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+ne.width+"x"+ne.height+")."),D;return D}function m(D){return D.generateMipmaps}function p(D){r.generateMipmap(D)}function S(D){return D.isWebGLCubeRenderTarget?r.TEXTURE_CUBE_MAP:D.isWebGL3DRenderTarget?r.TEXTURE_3D:D.isWebGLArrayRenderTarget||D.isCompressedArrayTexture?r.TEXTURE_2D_ARRAY:r.TEXTURE_2D}function y(D,A,X,Q,ne=!1){if(D!==null){if(r[D]!==void 0)return r[D];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+D+"'")}let J=A;if(A===r.RED&&(X===r.FLOAT&&(J=r.R32F),X===r.HALF_FLOAT&&(J=r.R16F),X===r.UNSIGNED_BYTE&&(J=r.R8)),A===r.RED_INTEGER&&(X===r.UNSIGNED_BYTE&&(J=r.R8UI),X===r.UNSIGNED_SHORT&&(J=r.R16UI),X===r.UNSIGNED_INT&&(J=r.R32UI),X===r.BYTE&&(J=r.R8I),X===r.SHORT&&(J=r.R16I),X===r.INT&&(J=r.R32I)),A===r.RG&&(X===r.FLOAT&&(J=r.RG32F),X===r.HALF_FLOAT&&(J=r.RG16F),X===r.UNSIGNED_BYTE&&(J=r.RG8)),A===r.RG_INTEGER&&(X===r.UNSIGNED_BYTE&&(J=r.RG8UI),X===r.UNSIGNED_SHORT&&(J=r.RG16UI),X===r.UNSIGNED_INT&&(J=r.RG32UI),X===r.BYTE&&(J=r.RG8I),X===r.SHORT&&(J=r.RG16I),X===r.INT&&(J=r.RG32I)),A===r.RGB_INTEGER&&(X===r.UNSIGNED_BYTE&&(J=r.RGB8UI),X===r.UNSIGNED_SHORT&&(J=r.RGB16UI),X===r.UNSIGNED_INT&&(J=r.RGB32UI),X===r.BYTE&&(J=r.RGB8I),X===r.SHORT&&(J=r.RGB16I),X===r.INT&&(J=r.RGB32I)),A===r.RGBA_INTEGER&&(X===r.UNSIGNED_BYTE&&(J=r.RGBA8UI),X===r.UNSIGNED_SHORT&&(J=r.RGBA16UI),X===r.UNSIGNED_INT&&(J=r.RGBA32UI),X===r.BYTE&&(J=r.RGBA8I),X===r.SHORT&&(J=r.RGBA16I),X===r.INT&&(J=r.RGBA32I)),A===r.RGB&&X===r.UNSIGNED_INT_5_9_9_9_REV&&(J=r.RGB9_E5),A===r.RGBA){const we=ne?wr:$e.getTransfer(Q);X===r.FLOAT&&(J=r.RGBA32F),X===r.HALF_FLOAT&&(J=r.RGBA16F),X===r.UNSIGNED_BYTE&&(J=we===Qe?r.SRGB8_ALPHA8:r.RGBA8),X===r.UNSIGNED_SHORT_4_4_4_4&&(J=r.RGBA4),X===r.UNSIGNED_SHORT_5_5_5_1&&(J=r.RGB5_A1)}return(J===r.R16F||J===r.R32F||J===r.RG16F||J===r.RG32F||J===r.RGBA16F||J===r.RGBA32F)&&e.get("EXT_color_buffer_float"),J}function M(D,A){let X;return D?A===null||A===li||A===Gi?X=r.DEPTH24_STENCIL8:A===un?X=r.DEPTH32F_STENCIL8:A===Ss&&(X=r.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):A===null||A===li||A===Gi?X=r.DEPTH_COMPONENT24:A===un?X=r.DEPTH_COMPONENT32F:A===Ss&&(X=r.DEPTH_COMPONENT16),X}function I(D,A){return m(D)===!0||D.isFramebufferTexture&&D.minFilter!==ht&&D.minFilter!==Kt?Math.log2(Math.max(A.width,A.height))+1:D.mipmaps!==void 0&&D.mipmaps.length>0?D.mipmaps.length:D.isCompressedTexture&&Array.isArray(D.image)?A.mipmaps.length:1}function w(D){const A=D.target;A.removeEventListener("dispose",w),T(A),A.isVideoTexture&&h.delete(A)}function b(D){const A=D.target;A.removeEventListener("dispose",b),_(A)}function T(D){const A=n.get(D);if(A.__webglInit===void 0)return;const X=D.source,Q=u.get(X);if(Q){const ne=Q[A.__cacheKey];ne.usedTimes--,ne.usedTimes===0&&v(D),Object.keys(Q).length===0&&u.delete(X)}n.remove(D)}function v(D){const A=n.get(D);r.deleteTexture(A.__webglTexture);const X=D.source,Q=u.get(X);delete Q[A.__cacheKey],a.memory.textures--}function _(D){const A=n.get(D);if(D.depthTexture&&(D.depthTexture.dispose(),n.remove(D.depthTexture)),D.isWebGLCubeRenderTarget)for(let Q=0;Q<6;Q++){if(Array.isArray(A.__webglFramebuffer[Q]))for(let ne=0;ne<A.__webglFramebuffer[Q].length;ne++)r.deleteFramebuffer(A.__webglFramebuffer[Q][ne]);else r.deleteFramebuffer(A.__webglFramebuffer[Q]);A.__webglDepthbuffer&&r.deleteRenderbuffer(A.__webglDepthbuffer[Q])}else{if(Array.isArray(A.__webglFramebuffer))for(let Q=0;Q<A.__webglFramebuffer.length;Q++)r.deleteFramebuffer(A.__webglFramebuffer[Q]);else r.deleteFramebuffer(A.__webglFramebuffer);if(A.__webglDepthbuffer&&r.deleteRenderbuffer(A.__webglDepthbuffer),A.__webglMultisampledFramebuffer&&r.deleteFramebuffer(A.__webglMultisampledFramebuffer),A.__webglColorRenderbuffer)for(let Q=0;Q<A.__webglColorRenderbuffer.length;Q++)A.__webglColorRenderbuffer[Q]&&r.deleteRenderbuffer(A.__webglColorRenderbuffer[Q]);A.__webglDepthRenderbuffer&&r.deleteRenderbuffer(A.__webglDepthRenderbuffer)}const X=D.textures;for(let Q=0,ne=X.length;Q<ne;Q++){const J=n.get(X[Q]);J.__webglTexture&&(r.deleteTexture(J.__webglTexture),a.memory.textures--),n.remove(X[Q])}n.remove(D)}let E=0;function R(){E=0}function P(){const D=E;return D>=i.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+D+" texture units while this GPU supports only "+i.maxTextures),E+=1,D}function L(D){const A=[];return A.push(D.wrapS),A.push(D.wrapT),A.push(D.wrapR||0),A.push(D.magFilter),A.push(D.minFilter),A.push(D.anisotropy),A.push(D.internalFormat),A.push(D.format),A.push(D.type),A.push(D.generateMipmaps),A.push(D.premultiplyAlpha),A.push(D.flipY),A.push(D.unpackAlignment),A.push(D.colorSpace),A.join()}function k(D,A){const X=n.get(D);if(D.isVideoTexture&&Re(D),D.isRenderTargetTexture===!1&&D.version>0&&X.__version!==D.version){const Q=D.image;if(Q===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Q.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{N(X,D,A);return}}t.bindTexture(r.TEXTURE_2D,X.__webglTexture,r.TEXTURE0+A)}function O(D,A){const X=n.get(D);if(D.version>0&&X.__version!==D.version){N(X,D,A);return}t.bindTexture(r.TEXTURE_2D_ARRAY,X.__webglTexture,r.TEXTURE0+A)}function W(D,A){const X=n.get(D);if(D.version>0&&X.__version!==D.version){N(X,D,A);return}t.bindTexture(r.TEXTURE_3D,X.__webglTexture,r.TEXTURE0+A)}function B(D,A){const X=n.get(D);if(D.version>0&&X.__version!==D.version){V(X,D,A);return}t.bindTexture(r.TEXTURE_CUBE_MAP,X.__webglTexture,r.TEXTURE0+A)}const te={[Vi]:r.REPEAT,[Hn]:r.CLAMP_TO_EDGE,[ja]:r.MIRRORED_REPEAT},ie={[ht]:r.NEAREST,[jd]:r.NEAREST_MIPMAP_NEAREST,[Rs]:r.NEAREST_MIPMAP_LINEAR,[Kt]:r.LINEAR,[Pr]:r.LINEAR_MIPMAP_NEAREST,[ri]:r.LINEAR_MIPMAP_LINEAR},ae={[eu]:r.NEVER,[au]:r.ALWAYS,[tu]:r.LESS,[Rh]:r.LEQUAL,[nu]:r.EQUAL,[ru]:r.GEQUAL,[iu]:r.GREATER,[su]:r.NOTEQUAL};function ve(D,A){if(A.type===un&&e.has("OES_texture_float_linear")===!1&&(A.magFilter===Kt||A.magFilter===Pr||A.magFilter===Rs||A.magFilter===ri||A.minFilter===Kt||A.minFilter===Pr||A.minFilter===Rs||A.minFilter===ri)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),r.texParameteri(D,r.TEXTURE_WRAP_S,te[A.wrapS]),r.texParameteri(D,r.TEXTURE_WRAP_T,te[A.wrapT]),(D===r.TEXTURE_3D||D===r.TEXTURE_2D_ARRAY)&&r.texParameteri(D,r.TEXTURE_WRAP_R,te[A.wrapR]),r.texParameteri(D,r.TEXTURE_MAG_FILTER,ie[A.magFilter]),r.texParameteri(D,r.TEXTURE_MIN_FILTER,ie[A.minFilter]),A.compareFunction&&(r.texParameteri(D,r.TEXTURE_COMPARE_MODE,r.COMPARE_REF_TO_TEXTURE),r.texParameteri(D,r.TEXTURE_COMPARE_FUNC,ae[A.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(A.magFilter===ht||A.minFilter!==Rs&&A.minFilter!==ri||A.type===un&&e.has("OES_texture_float_linear")===!1)return;if(A.anisotropy>1||n.get(A).__currentAnisotropy){const X=e.get("EXT_texture_filter_anisotropic");r.texParameterf(D,X.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(A.anisotropy,i.getMaxAnisotropy())),n.get(A).__currentAnisotropy=A.anisotropy}}}function $(D,A){let X=!1;D.__webglInit===void 0&&(D.__webglInit=!0,A.addEventListener("dispose",w));const Q=A.source;let ne=u.get(Q);ne===void 0&&(ne={},u.set(Q,ne));const J=L(A);if(J!==D.__cacheKey){ne[J]===void 0&&(ne[J]={texture:r.createTexture(),usedTimes:0},a.memory.textures++,X=!0),ne[J].usedTimes++;const we=ne[D.__cacheKey];we!==void 0&&(ne[D.__cacheKey].usedTimes--,we.usedTimes===0&&v(A)),D.__cacheKey=J,D.__webglTexture=ne[J].texture}return X}function N(D,A,X){let Q=r.TEXTURE_2D;(A.isDataArrayTexture||A.isCompressedArrayTexture)&&(Q=r.TEXTURE_2D_ARRAY),A.isData3DTexture&&(Q=r.TEXTURE_3D);const ne=$(D,A),J=A.source;t.bindTexture(Q,D.__webglTexture,r.TEXTURE0+X);const we=n.get(J);if(J.version!==we.__version||ne===!0){t.activeTexture(r.TEXTURE0+X);const de=$e.getPrimaries($e.workingColorSpace),me=A.colorSpace===Bn?null:$e.getPrimaries(A.colorSpace),Ye=A.colorSpace===Bn||de===me?r.NONE:r.BROWSER_DEFAULT_WEBGL;r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,A.flipY),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,A.premultiplyAlpha),r.pixelStorei(r.UNPACK_ALIGNMENT,A.unpackAlignment),r.pixelStorei(r.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ye);let se=g(A.image,!1,i.maxTextureSize);se=st(A,se);const ge=s.convert(A.format,A.colorSpace),Pe=s.convert(A.type);let Ie=y(A.internalFormat,ge,Pe,A.colorSpace,A.isVideoTexture);ve(Q,A);let xe;const qe=A.mipmaps,Be=A.isVideoTexture!==!0,nt=we.__version===void 0||ne===!0,U=J.dataReady,he=I(A,se);if(A.isDepthTexture)Ie=M(A.format===Wi,A.type),nt&&(Be?t.texStorage2D(r.TEXTURE_2D,1,Ie,se.width,se.height):t.texImage2D(r.TEXTURE_2D,0,Ie,se.width,se.height,0,ge,Pe,null));else if(A.isDataTexture)if(qe.length>0){Be&&nt&&t.texStorage2D(r.TEXTURE_2D,he,Ie,qe[0].width,qe[0].height);for(let K=0,ee=qe.length;K<ee;K++)xe=qe[K],Be?U&&t.texSubImage2D(r.TEXTURE_2D,K,0,0,xe.width,xe.height,ge,Pe,xe.data):t.texImage2D(r.TEXTURE_2D,K,Ie,xe.width,xe.height,0,ge,Pe,xe.data);A.generateMipmaps=!1}else Be?(nt&&t.texStorage2D(r.TEXTURE_2D,he,Ie,se.width,se.height),U&&t.texSubImage2D(r.TEXTURE_2D,0,0,0,se.width,se.height,ge,Pe,se.data)):t.texImage2D(r.TEXTURE_2D,0,Ie,se.width,se.height,0,ge,Pe,se.data);else if(A.isCompressedTexture)if(A.isCompressedArrayTexture){Be&&nt&&t.texStorage3D(r.TEXTURE_2D_ARRAY,he,Ie,qe[0].width,qe[0].height,se.depth);for(let K=0,ee=qe.length;K<ee;K++)if(xe=qe[K],A.format!==jt)if(ge!==null)if(Be){if(U)if(A.layerUpdates.size>0){const pe=dc(xe.width,xe.height,A.format,A.type);for(const ue of A.layerUpdates){const ke=xe.data.subarray(ue*pe/xe.data.BYTES_PER_ELEMENT,(ue+1)*pe/xe.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(r.TEXTURE_2D_ARRAY,K,0,0,ue,xe.width,xe.height,1,ge,ke)}A.clearLayerUpdates()}else t.compressedTexSubImage3D(r.TEXTURE_2D_ARRAY,K,0,0,0,xe.width,xe.height,se.depth,ge,xe.data)}else t.compressedTexImage3D(r.TEXTURE_2D_ARRAY,K,Ie,xe.width,xe.height,se.depth,0,xe.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Be?U&&t.texSubImage3D(r.TEXTURE_2D_ARRAY,K,0,0,0,xe.width,xe.height,se.depth,ge,Pe,xe.data):t.texImage3D(r.TEXTURE_2D_ARRAY,K,Ie,xe.width,xe.height,se.depth,0,ge,Pe,xe.data)}else{Be&&nt&&t.texStorage2D(r.TEXTURE_2D,he,Ie,qe[0].width,qe[0].height);for(let K=0,ee=qe.length;K<ee;K++)xe=qe[K],A.format!==jt?ge!==null?Be?U&&t.compressedTexSubImage2D(r.TEXTURE_2D,K,0,0,xe.width,xe.height,ge,xe.data):t.compressedTexImage2D(r.TEXTURE_2D,K,Ie,xe.width,xe.height,0,xe.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Be?U&&t.texSubImage2D(r.TEXTURE_2D,K,0,0,xe.width,xe.height,ge,Pe,xe.data):t.texImage2D(r.TEXTURE_2D,K,Ie,xe.width,xe.height,0,ge,Pe,xe.data)}else if(A.isDataArrayTexture)if(Be){if(nt&&t.texStorage3D(r.TEXTURE_2D_ARRAY,he,Ie,se.width,se.height,se.depth),U)if(A.layerUpdates.size>0){const K=dc(se.width,se.height,A.format,A.type);for(const ee of A.layerUpdates){const pe=se.data.subarray(ee*K/se.data.BYTES_PER_ELEMENT,(ee+1)*K/se.data.BYTES_PER_ELEMENT);t.texSubImage3D(r.TEXTURE_2D_ARRAY,0,0,0,ee,se.width,se.height,1,ge,Pe,pe)}A.clearLayerUpdates()}else t.texSubImage3D(r.TEXTURE_2D_ARRAY,0,0,0,0,se.width,se.height,se.depth,ge,Pe,se.data)}else t.texImage3D(r.TEXTURE_2D_ARRAY,0,Ie,se.width,se.height,se.depth,0,ge,Pe,se.data);else if(A.isData3DTexture)Be?(nt&&t.texStorage3D(r.TEXTURE_3D,he,Ie,se.width,se.height,se.depth),U&&t.texSubImage3D(r.TEXTURE_3D,0,0,0,0,se.width,se.height,se.depth,ge,Pe,se.data)):t.texImage3D(r.TEXTURE_3D,0,Ie,se.width,se.height,se.depth,0,ge,Pe,se.data);else if(A.isFramebufferTexture){if(nt)if(Be)t.texStorage2D(r.TEXTURE_2D,he,Ie,se.width,se.height);else{let K=se.width,ee=se.height;for(let pe=0;pe<he;pe++)t.texImage2D(r.TEXTURE_2D,pe,Ie,K,ee,0,ge,Pe,null),K>>=1,ee>>=1}}else if(qe.length>0){if(Be&&nt){const K=Ae(qe[0]);t.texStorage2D(r.TEXTURE_2D,he,Ie,K.width,K.height)}for(let K=0,ee=qe.length;K<ee;K++)xe=qe[K],Be?U&&t.texSubImage2D(r.TEXTURE_2D,K,0,0,ge,Pe,xe):t.texImage2D(r.TEXTURE_2D,K,Ie,ge,Pe,xe);A.generateMipmaps=!1}else if(Be){if(nt){const K=Ae(se);t.texStorage2D(r.TEXTURE_2D,he,Ie,K.width,K.height)}U&&t.texSubImage2D(r.TEXTURE_2D,0,0,0,ge,Pe,se)}else t.texImage2D(r.TEXTURE_2D,0,Ie,ge,Pe,se);m(A)&&p(Q),we.__version=J.version,A.onUpdate&&A.onUpdate(A)}D.__version=A.version}function V(D,A,X){if(A.image.length!==6)return;const Q=$(D,A),ne=A.source;t.bindTexture(r.TEXTURE_CUBE_MAP,D.__webglTexture,r.TEXTURE0+X);const J=n.get(ne);if(ne.version!==J.__version||Q===!0){t.activeTexture(r.TEXTURE0+X);const we=$e.getPrimaries($e.workingColorSpace),de=A.colorSpace===Bn?null:$e.getPrimaries(A.colorSpace),me=A.colorSpace===Bn||we===de?r.NONE:r.BROWSER_DEFAULT_WEBGL;r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,A.flipY),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,A.premultiplyAlpha),r.pixelStorei(r.UNPACK_ALIGNMENT,A.unpackAlignment),r.pixelStorei(r.UNPACK_COLORSPACE_CONVERSION_WEBGL,me);const Ye=A.isCompressedTexture||A.image[0].isCompressedTexture,se=A.image[0]&&A.image[0].isDataTexture,ge=[];for(let ee=0;ee<6;ee++)!Ye&&!se?ge[ee]=g(A.image[ee],!0,i.maxCubemapSize):ge[ee]=se?A.image[ee].image:A.image[ee],ge[ee]=st(A,ge[ee]);const Pe=ge[0],Ie=s.convert(A.format,A.colorSpace),xe=s.convert(A.type),qe=y(A.internalFormat,Ie,xe,A.colorSpace),Be=A.isVideoTexture!==!0,nt=J.__version===void 0||Q===!0,U=ne.dataReady;let he=I(A,Pe);ve(r.TEXTURE_CUBE_MAP,A);let K;if(Ye){Be&&nt&&t.texStorage2D(r.TEXTURE_CUBE_MAP,he,qe,Pe.width,Pe.height);for(let ee=0;ee<6;ee++){K=ge[ee].mipmaps;for(let pe=0;pe<K.length;pe++){const ue=K[pe];A.format!==jt?Ie!==null?Be?U&&t.compressedTexSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe,0,0,ue.width,ue.height,Ie,ue.data):t.compressedTexImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe,qe,ue.width,ue.height,0,ue.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Be?U&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe,0,0,ue.width,ue.height,Ie,xe,ue.data):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe,qe,ue.width,ue.height,0,Ie,xe,ue.data)}}}else{if(K=A.mipmaps,Be&&nt){K.length>0&&he++;const ee=Ae(ge[0]);t.texStorage2D(r.TEXTURE_CUBE_MAP,he,qe,ee.width,ee.height)}for(let ee=0;ee<6;ee++)if(se){Be?U&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0,0,0,ge[ee].width,ge[ee].height,Ie,xe,ge[ee].data):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0,qe,ge[ee].width,ge[ee].height,0,Ie,xe,ge[ee].data);for(let pe=0;pe<K.length;pe++){const ke=K[pe].image[ee].image;Be?U&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe+1,0,0,ke.width,ke.height,Ie,xe,ke.data):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe+1,qe,ke.width,ke.height,0,Ie,xe,ke.data)}}else{Be?U&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0,0,0,Ie,xe,ge[ee]):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0,qe,Ie,xe,ge[ee]);for(let pe=0;pe<K.length;pe++){const ue=K[pe];Be?U&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe+1,0,0,Ie,xe,ue.image[ee]):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe+1,qe,Ie,xe,ue.image[ee])}}}m(A)&&p(r.TEXTURE_CUBE_MAP),J.__version=ne.version,A.onUpdate&&A.onUpdate(A)}D.__version=A.version}function Z(D,A,X,Q,ne,J){const we=s.convert(X.format,X.colorSpace),de=s.convert(X.type),me=y(X.internalFormat,we,de,X.colorSpace),Ye=n.get(A),se=n.get(X);if(se.__renderTarget=A,!Ye.__hasExternalTextures){const ge=Math.max(1,A.width>>J),Pe=Math.max(1,A.height>>J);ne===r.TEXTURE_3D||ne===r.TEXTURE_2D_ARRAY?t.texImage3D(ne,J,me,ge,Pe,A.depth,0,we,de,null):t.texImage2D(ne,J,me,ge,Pe,0,we,de,null)}t.bindFramebuffer(r.FRAMEBUFFER,D),Xe(A)?l.framebufferTexture2DMultisampleEXT(r.FRAMEBUFFER,Q,ne,se.__webglTexture,0,We(A)):(ne===r.TEXTURE_2D||ne>=r.TEXTURE_CUBE_MAP_POSITIVE_X&&ne<=r.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&r.framebufferTexture2D(r.FRAMEBUFFER,Q,ne,se.__webglTexture,J),t.bindFramebuffer(r.FRAMEBUFFER,null)}function j(D,A,X){if(r.bindRenderbuffer(r.RENDERBUFFER,D),A.depthBuffer){const Q=A.depthTexture,ne=Q&&Q.isDepthTexture?Q.type:null,J=M(A.stencilBuffer,ne),we=A.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT,de=We(A);Xe(A)?l.renderbufferStorageMultisampleEXT(r.RENDERBUFFER,de,J,A.width,A.height):X?r.renderbufferStorageMultisample(r.RENDERBUFFER,de,J,A.width,A.height):r.renderbufferStorage(r.RENDERBUFFER,J,A.width,A.height),r.framebufferRenderbuffer(r.FRAMEBUFFER,we,r.RENDERBUFFER,D)}else{const Q=A.textures;for(let ne=0;ne<Q.length;ne++){const J=Q[ne],we=s.convert(J.format,J.colorSpace),de=s.convert(J.type),me=y(J.internalFormat,we,de,J.colorSpace),Ye=We(A);X&&Xe(A)===!1?r.renderbufferStorageMultisample(r.RENDERBUFFER,Ye,me,A.width,A.height):Xe(A)?l.renderbufferStorageMultisampleEXT(r.RENDERBUFFER,Ye,me,A.width,A.height):r.renderbufferStorage(r.RENDERBUFFER,me,A.width,A.height)}}r.bindRenderbuffer(r.RENDERBUFFER,null)}function oe(D,A){if(A&&A.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(r.FRAMEBUFFER,D),!(A.depthTexture&&A.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const Q=n.get(A.depthTexture);Q.__renderTarget=A,(!Q.__webglTexture||A.depthTexture.image.width!==A.width||A.depthTexture.image.height!==A.height)&&(A.depthTexture.image.width=A.width,A.depthTexture.image.height=A.height,A.depthTexture.needsUpdate=!0),k(A.depthTexture,0);const ne=Q.__webglTexture,J=We(A);if(A.depthTexture.format===ki)Xe(A)?l.framebufferTexture2DMultisampleEXT(r.FRAMEBUFFER,r.DEPTH_ATTACHMENT,r.TEXTURE_2D,ne,0,J):r.framebufferTexture2D(r.FRAMEBUFFER,r.DEPTH_ATTACHMENT,r.TEXTURE_2D,ne,0);else if(A.depthTexture.format===Wi)Xe(A)?l.framebufferTexture2DMultisampleEXT(r.FRAMEBUFFER,r.DEPTH_STENCIL_ATTACHMENT,r.TEXTURE_2D,ne,0,J):r.framebufferTexture2D(r.FRAMEBUFFER,r.DEPTH_STENCIL_ATTACHMENT,r.TEXTURE_2D,ne,0);else throw new Error("Unknown depthTexture format")}function le(D){const A=n.get(D),X=D.isWebGLCubeRenderTarget===!0;if(A.__boundDepthTexture!==D.depthTexture){const Q=D.depthTexture;if(A.__depthDisposeCallback&&A.__depthDisposeCallback(),Q){const ne=()=>{delete A.__boundDepthTexture,delete A.__depthDisposeCallback,Q.removeEventListener("dispose",ne)};Q.addEventListener("dispose",ne),A.__depthDisposeCallback=ne}A.__boundDepthTexture=Q}if(D.depthTexture&&!A.__autoAllocateDepthBuffer){if(X)throw new Error("target.depthTexture not supported in Cube render targets");oe(A.__webglFramebuffer,D)}else if(X){A.__webglDepthbuffer=[];for(let Q=0;Q<6;Q++)if(t.bindFramebuffer(r.FRAMEBUFFER,A.__webglFramebuffer[Q]),A.__webglDepthbuffer[Q]===void 0)A.__webglDepthbuffer[Q]=r.createRenderbuffer(),j(A.__webglDepthbuffer[Q],D,!1);else{const ne=D.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT,J=A.__webglDepthbuffer[Q];r.bindRenderbuffer(r.RENDERBUFFER,J),r.framebufferRenderbuffer(r.FRAMEBUFFER,ne,r.RENDERBUFFER,J)}}else if(t.bindFramebuffer(r.FRAMEBUFFER,A.__webglFramebuffer),A.__webglDepthbuffer===void 0)A.__webglDepthbuffer=r.createRenderbuffer(),j(A.__webglDepthbuffer,D,!1);else{const Q=D.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT,ne=A.__webglDepthbuffer;r.bindRenderbuffer(r.RENDERBUFFER,ne),r.framebufferRenderbuffer(r.FRAMEBUFFER,Q,r.RENDERBUFFER,ne)}t.bindFramebuffer(r.FRAMEBUFFER,null)}function ye(D,A,X){const Q=n.get(D);A!==void 0&&Z(Q.__webglFramebuffer,D,D.texture,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,0),X!==void 0&&le(D)}function Te(D){const A=D.texture,X=n.get(D),Q=n.get(A);D.addEventListener("dispose",b);const ne=D.textures,J=D.isWebGLCubeRenderTarget===!0,we=ne.length>1;if(we||(Q.__webglTexture===void 0&&(Q.__webglTexture=r.createTexture()),Q.__version=A.version,a.memory.textures++),J){X.__webglFramebuffer=[];for(let de=0;de<6;de++)if(A.mipmaps&&A.mipmaps.length>0){X.__webglFramebuffer[de]=[];for(let me=0;me<A.mipmaps.length;me++)X.__webglFramebuffer[de][me]=r.createFramebuffer()}else X.__webglFramebuffer[de]=r.createFramebuffer()}else{if(A.mipmaps&&A.mipmaps.length>0){X.__webglFramebuffer=[];for(let de=0;de<A.mipmaps.length;de++)X.__webglFramebuffer[de]=r.createFramebuffer()}else X.__webglFramebuffer=r.createFramebuffer();if(we)for(let de=0,me=ne.length;de<me;de++){const Ye=n.get(ne[de]);Ye.__webglTexture===void 0&&(Ye.__webglTexture=r.createTexture(),a.memory.textures++)}if(D.samples>0&&Xe(D)===!1){X.__webglMultisampledFramebuffer=r.createFramebuffer(),X.__webglColorRenderbuffer=[],t.bindFramebuffer(r.FRAMEBUFFER,X.__webglMultisampledFramebuffer);for(let de=0;de<ne.length;de++){const me=ne[de];X.__webglColorRenderbuffer[de]=r.createRenderbuffer(),r.bindRenderbuffer(r.RENDERBUFFER,X.__webglColorRenderbuffer[de]);const Ye=s.convert(me.format,me.colorSpace),se=s.convert(me.type),ge=y(me.internalFormat,Ye,se,me.colorSpace,D.isXRRenderTarget===!0),Pe=We(D);r.renderbufferStorageMultisample(r.RENDERBUFFER,Pe,ge,D.width,D.height),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0+de,r.RENDERBUFFER,X.__webglColorRenderbuffer[de])}r.bindRenderbuffer(r.RENDERBUFFER,null),D.depthBuffer&&(X.__webglDepthRenderbuffer=r.createRenderbuffer(),j(X.__webglDepthRenderbuffer,D,!0)),t.bindFramebuffer(r.FRAMEBUFFER,null)}}if(J){t.bindTexture(r.TEXTURE_CUBE_MAP,Q.__webglTexture),ve(r.TEXTURE_CUBE_MAP,A);for(let de=0;de<6;de++)if(A.mipmaps&&A.mipmaps.length>0)for(let me=0;me<A.mipmaps.length;me++)Z(X.__webglFramebuffer[de][me],D,A,r.COLOR_ATTACHMENT0,r.TEXTURE_CUBE_MAP_POSITIVE_X+de,me);else Z(X.__webglFramebuffer[de],D,A,r.COLOR_ATTACHMENT0,r.TEXTURE_CUBE_MAP_POSITIVE_X+de,0);m(A)&&p(r.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(we){for(let de=0,me=ne.length;de<me;de++){const Ye=ne[de],se=n.get(Ye);t.bindTexture(r.TEXTURE_2D,se.__webglTexture),ve(r.TEXTURE_2D,Ye),Z(X.__webglFramebuffer,D,Ye,r.COLOR_ATTACHMENT0+de,r.TEXTURE_2D,0),m(Ye)&&p(r.TEXTURE_2D)}t.unbindTexture()}else{let de=r.TEXTURE_2D;if((D.isWebGL3DRenderTarget||D.isWebGLArrayRenderTarget)&&(de=D.isWebGL3DRenderTarget?r.TEXTURE_3D:r.TEXTURE_2D_ARRAY),t.bindTexture(de,Q.__webglTexture),ve(de,A),A.mipmaps&&A.mipmaps.length>0)for(let me=0;me<A.mipmaps.length;me++)Z(X.__webglFramebuffer[me],D,A,r.COLOR_ATTACHMENT0,de,me);else Z(X.__webglFramebuffer,D,A,r.COLOR_ATTACHMENT0,de,0);m(A)&&p(de),t.unbindTexture()}D.depthBuffer&&le(D)}function Ee(D){const A=D.textures;for(let X=0,Q=A.length;X<Q;X++){const ne=A[X];if(m(ne)){const J=S(D),we=n.get(ne).__webglTexture;t.bindTexture(J,we),p(J),t.unbindTexture()}}}const Le=[],F=[];function Gt(D){if(D.samples>0){if(Xe(D)===!1){const A=D.textures,X=D.width,Q=D.height;let ne=r.COLOR_BUFFER_BIT;const J=D.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT,we=n.get(D),de=A.length>1;if(de)for(let me=0;me<A.length;me++)t.bindFramebuffer(r.FRAMEBUFFER,we.__webglMultisampledFramebuffer),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0+me,r.RENDERBUFFER,null),t.bindFramebuffer(r.FRAMEBUFFER,we.__webglFramebuffer),r.framebufferTexture2D(r.DRAW_FRAMEBUFFER,r.COLOR_ATTACHMENT0+me,r.TEXTURE_2D,null,0);t.bindFramebuffer(r.READ_FRAMEBUFFER,we.__webglMultisampledFramebuffer),t.bindFramebuffer(r.DRAW_FRAMEBUFFER,we.__webglFramebuffer);for(let me=0;me<A.length;me++){if(D.resolveDepthBuffer&&(D.depthBuffer&&(ne|=r.DEPTH_BUFFER_BIT),D.stencilBuffer&&D.resolveStencilBuffer&&(ne|=r.STENCIL_BUFFER_BIT)),de){r.framebufferRenderbuffer(r.READ_FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.RENDERBUFFER,we.__webglColorRenderbuffer[me]);const Ye=n.get(A[me]).__webglTexture;r.framebufferTexture2D(r.DRAW_FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,Ye,0)}r.blitFramebuffer(0,0,X,Q,0,0,X,Q,ne,r.NEAREST),o===!0&&(Le.length=0,F.length=0,Le.push(r.COLOR_ATTACHMENT0+me),D.depthBuffer&&D.resolveDepthBuffer===!1&&(Le.push(J),F.push(J),r.invalidateFramebuffer(r.DRAW_FRAMEBUFFER,F)),r.invalidateFramebuffer(r.READ_FRAMEBUFFER,Le))}if(t.bindFramebuffer(r.READ_FRAMEBUFFER,null),t.bindFramebuffer(r.DRAW_FRAMEBUFFER,null),de)for(let me=0;me<A.length;me++){t.bindFramebuffer(r.FRAMEBUFFER,we.__webglMultisampledFramebuffer),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0+me,r.RENDERBUFFER,we.__webglColorRenderbuffer[me]);const Ye=n.get(A[me]).__webglTexture;t.bindFramebuffer(r.FRAMEBUFFER,we.__webglFramebuffer),r.framebufferTexture2D(r.DRAW_FRAMEBUFFER,r.COLOR_ATTACHMENT0+me,r.TEXTURE_2D,Ye,0)}t.bindFramebuffer(r.DRAW_FRAMEBUFFER,we.__webglMultisampledFramebuffer)}else if(D.depthBuffer&&D.resolveDepthBuffer===!1&&o){const A=D.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT;r.invalidateFramebuffer(r.DRAW_FRAMEBUFFER,[A])}}}function We(D){return Math.min(i.maxSamples,D.samples)}function Xe(D){const A=n.get(D);return D.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&A.__useRenderToTexture!==!1}function Re(D){const A=a.render.frame;h.get(D)!==A&&(h.set(D,A),D.update())}function st(D,A){const X=D.colorSpace,Q=D.format,ne=D.type;return D.isCompressedTexture===!0||D.isVideoTexture===!0||X!==qi&&X!==Bn&&($e.getTransfer(X)===Qe?(Q!==jt||ne!==Tn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",X)),A}function Ae(D){return typeof HTMLImageElement<"u"&&D instanceof HTMLImageElement?(c.width=D.naturalWidth||D.width,c.height=D.naturalHeight||D.height):typeof VideoFrame<"u"&&D instanceof VideoFrame?(c.width=D.displayWidth,c.height=D.displayHeight):(c.width=D.width,c.height=D.height),c}this.allocateTextureUnit=P,this.resetTextureUnits=R,this.setTexture2D=k,this.setTexture2DArray=O,this.setTexture3D=W,this.setTextureCube=B,this.rebindTextures=ye,this.setupRenderTarget=Te,this.updateRenderTargetMipmap=Ee,this.updateMultisampleRenderTarget=Gt,this.setupDepthRenderbuffer=le,this.setupFrameBufferTexture=Z,this.useMultisampledRTT=Xe}function d0(r,e){function t(n,i=Bn){let s;const a=$e.getTransfer(i);if(n===Tn)return r.UNSIGNED_BYTE;if(n===Yo)return r.UNSIGNED_SHORT_4_4_4_4;if(n===$o)return r.UNSIGNED_SHORT_5_5_5_1;if(n===Mh)return r.UNSIGNED_INT_5_9_9_9_REV;if(n===yh)return r.BYTE;if(n===_h)return r.SHORT;if(n===Ss)return r.UNSIGNED_SHORT;if(n===qo)return r.INT;if(n===li)return r.UNSIGNED_INT;if(n===un)return r.FLOAT;if(n===bs)return r.HALF_FLOAT;if(n===Sh)return r.ALPHA;if(n===wh)return r.RGB;if(n===jt)return r.RGBA;if(n===bh)return r.LUMINANCE;if(n===Eh)return r.LUMINANCE_ALPHA;if(n===ki)return r.DEPTH_COMPONENT;if(n===Wi)return r.DEPTH_STENCIL;if(n===Ko)return r.RED;if(n===jo)return r.RED_INTEGER;if(n===Th)return r.RG;if(n===Zo)return r.RG_INTEGER;if(n===Jo)return r.RGBA_INTEGER;if(n===cr||n===hr||n===dr||n===ur)if(a===Qe)if(s=e.get("WEBGL_compressed_texture_s3tc_srgb"),s!==null){if(n===cr)return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===hr)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===dr)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===ur)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(s=e.get("WEBGL_compressed_texture_s3tc"),s!==null){if(n===cr)return s.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===hr)return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===dr)return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===ur)return s.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Za||n===Ja||n===Qa||n===eo)if(s=e.get("WEBGL_compressed_texture_pvrtc"),s!==null){if(n===Za)return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Ja)return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Qa)return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===eo)return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===to||n===no||n===io)if(s=e.get("WEBGL_compressed_texture_etc"),s!==null){if(n===to||n===no)return a===Qe?s.COMPRESSED_SRGB8_ETC2:s.COMPRESSED_RGB8_ETC2;if(n===io)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:s.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===so||n===ro||n===ao||n===oo||n===lo||n===co||n===ho||n===uo||n===fo||n===po||n===mo||n===go||n===xo||n===vo)if(s=e.get("WEBGL_compressed_texture_astc"),s!==null){if(n===so)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:s.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===ro)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:s.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===ao)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:s.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===oo)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:s.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===lo)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:s.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===co)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:s.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===ho)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:s.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===uo)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:s.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===fo)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:s.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===po)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:s.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===mo)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:s.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===go)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:s.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===xo)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:s.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===vo)return a===Qe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:s.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===fr||n===yo||n===_o)if(s=e.get("EXT_texture_compression_bptc"),s!==null){if(n===fr)return a===Qe?s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:s.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===yo)return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===_o)return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Ah||n===Mo||n===So||n===wo)if(s=e.get("EXT_texture_compression_rgtc"),s!==null){if(n===fr)return s.COMPRESSED_RED_RGTC1_EXT;if(n===Mo)return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===So)return s.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===wo)return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Gi?r.UNSIGNED_INT_24_8:r[n]!==void 0?r[n]:null}return{convert:t}}class u0 extends qt{constructor(e=[]){super(),this.isArrayCamera=!0,this.cameras=e}}class ft extends pt{constructor(){super(),this.isGroup=!0,this.type="Group"}}const f0={type:"move"};class ra{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new ft,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new ft,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new G,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new G),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new ft,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new G,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new G),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let i=null,s=null,a=null;const l=this._targetRay,o=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){a=!0;for(const g of e.hand.values()){const m=t.getJointPose(g,n),p=this._getHandJoint(c,g);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}const h=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],u=h.position.distanceTo(d.position),f=.02,x=.005;c.inputState.pinching&&u>f+x?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&u<=f-x&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else o!==null&&e.gripSpace&&(s=t.getPose(e.gripSpace,n),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1));l!==null&&(i=t.getPose(e.targetRaySpace,n),i===null&&s!==null&&(i=s),i!==null&&(l.matrix.fromArray(i.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,i.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(i.linearVelocity)):l.hasLinearVelocity=!1,i.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(i.angularVelocity)):l.hasAngularVelocity=!1,this.dispatchEvent(f0)))}return l!==null&&(l.visible=i!==null),o!==null&&(o.visible=s!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new ft;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const p0=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,m0=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class g0{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,n){if(this.texture===null){const i=new bt,s=e.properties.get(i);s.__webglTexture=t.texture,(t.depthNear!=n.depthNear||t.depthFar!=n.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=i}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new An({vertexShader:p0,fragmentShader:m0,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Ge(new sn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class x0 extends Yi{constructor(e,t){super();const n=this;let i=null,s=1,a=null,l="local-floor",o=1,c=null,h=null,d=null,u=null,f=null,x=null;const g=new g0,m=t.getContextAttributes();let p=null,S=null;const y=[],M=[],I=new Ue;let w=null;const b=new qt;b.viewport=new ut;const T=new qt;T.viewport=new ut;const v=[b,T],_=new u0;let E=null,R=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(N){let V=y[N];return V===void 0&&(V=new ra,y[N]=V),V.getTargetRaySpace()},this.getControllerGrip=function(N){let V=y[N];return V===void 0&&(V=new ra,y[N]=V),V.getGripSpace()},this.getHand=function(N){let V=y[N];return V===void 0&&(V=new ra,y[N]=V),V.getHandSpace()};function P(N){const V=M.indexOf(N.inputSource);if(V===-1)return;const Z=y[V];Z!==void 0&&(Z.update(N.inputSource,N.frame,c||a),Z.dispatchEvent({type:N.type,data:N.inputSource}))}function L(){i.removeEventListener("select",P),i.removeEventListener("selectstart",P),i.removeEventListener("selectend",P),i.removeEventListener("squeeze",P),i.removeEventListener("squeezestart",P),i.removeEventListener("squeezeend",P),i.removeEventListener("end",L),i.removeEventListener("inputsourceschange",k);for(let N=0;N<y.length;N++){const V=M[N];V!==null&&(M[N]=null,y[N].disconnect(V))}E=null,R=null,g.reset(),e.setRenderTarget(p),f=null,u=null,d=null,i=null,S=null,$.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(I.width,I.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(N){s=N,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(N){l=N,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(N){c=N},this.getBaseLayer=function(){return u!==null?u:f},this.getBinding=function(){return d},this.getFrame=function(){return x},this.getSession=function(){return i},this.setSession=async function(N){if(i=N,i!==null){if(p=e.getRenderTarget(),i.addEventListener("select",P),i.addEventListener("selectstart",P),i.addEventListener("selectend",P),i.addEventListener("squeeze",P),i.addEventListener("squeezestart",P),i.addEventListener("squeezeend",P),i.addEventListener("end",L),i.addEventListener("inputsourceschange",k),m.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(I),i.renderState.layers===void 0){const V={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:s};f=new XRWebGLLayer(i,t,V),i.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),S=new ci(f.framebufferWidth,f.framebufferHeight,{format:jt,type:Tn,colorSpace:e.outputColorSpace,stencilBuffer:m.stencil})}else{let V=null,Z=null,j=null;m.depth&&(j=m.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,V=m.stencil?Wi:ki,Z=m.stencil?Gi:li);const oe={colorFormat:t.RGBA8,depthFormat:j,scaleFactor:s};d=new XRWebGLBinding(i,t),u=d.createProjectionLayer(oe),i.updateRenderState({layers:[u]}),e.setPixelRatio(1),e.setSize(u.textureWidth,u.textureHeight,!1),S=new ci(u.textureWidth,u.textureHeight,{format:jt,type:Tn,depthTexture:new Gh(u.textureWidth,u.textureHeight,Z,void 0,void 0,void 0,void 0,void 0,void 0,V),stencilBuffer:m.stencil,colorSpace:e.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(o),c=null,a=await i.requestReferenceSpace(l),$.setContext(i),$.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function k(N){for(let V=0;V<N.removed.length;V++){const Z=N.removed[V],j=M.indexOf(Z);j>=0&&(M[j]=null,y[j].disconnect(Z))}for(let V=0;V<N.added.length;V++){const Z=N.added[V];let j=M.indexOf(Z);if(j===-1){for(let le=0;le<y.length;le++)if(le>=M.length){M.push(Z),j=le;break}else if(M[le]===null){M[le]=Z,j=le;break}if(j===-1)break}const oe=y[j];oe&&oe.connect(Z)}}const O=new G,W=new G;function B(N,V,Z){O.setFromMatrixPosition(V.matrixWorld),W.setFromMatrixPosition(Z.matrixWorld);const j=O.distanceTo(W),oe=V.projectionMatrix.elements,le=Z.projectionMatrix.elements,ye=oe[14]/(oe[10]-1),Te=oe[14]/(oe[10]+1),Ee=(oe[9]+1)/oe[5],Le=(oe[9]-1)/oe[5],F=(oe[8]-1)/oe[0],Gt=(le[8]+1)/le[0],We=ye*F,Xe=ye*Gt,Re=j/(-F+Gt),st=Re*-F;if(V.matrixWorld.decompose(N.position,N.quaternion,N.scale),N.translateX(st),N.translateZ(Re),N.matrixWorld.compose(N.position,N.quaternion,N.scale),N.matrixWorldInverse.copy(N.matrixWorld).invert(),oe[10]===-1)N.projectionMatrix.copy(V.projectionMatrix),N.projectionMatrixInverse.copy(V.projectionMatrixInverse);else{const Ae=ye+Re,D=Te+Re,A=We-st,X=Xe+(j-st),Q=Ee*Te/D*Ae,ne=Le*Te/D*Ae;N.projectionMatrix.makePerspective(A,X,Q,ne,Ae,D),N.projectionMatrixInverse.copy(N.projectionMatrix).invert()}}function te(N,V){V===null?N.matrixWorld.copy(N.matrix):N.matrixWorld.multiplyMatrices(V.matrixWorld,N.matrix),N.matrixWorldInverse.copy(N.matrixWorld).invert()}this.updateCamera=function(N){if(i===null)return;let V=N.near,Z=N.far;g.texture!==null&&(g.depthNear>0&&(V=g.depthNear),g.depthFar>0&&(Z=g.depthFar)),_.near=T.near=b.near=V,_.far=T.far=b.far=Z,(E!==_.near||R!==_.far)&&(i.updateRenderState({depthNear:_.near,depthFar:_.far}),E=_.near,R=_.far),b.layers.mask=N.layers.mask|2,T.layers.mask=N.layers.mask|4,_.layers.mask=b.layers.mask|T.layers.mask;const j=N.parent,oe=_.cameras;te(_,j);for(let le=0;le<oe.length;le++)te(oe[le],j);oe.length===2?B(_,b,T):_.projectionMatrix.copy(b.projectionMatrix),ie(N,_,j)};function ie(N,V,Z){Z===null?N.matrix.copy(V.matrixWorld):(N.matrix.copy(Z.matrixWorld),N.matrix.invert(),N.matrix.multiply(V.matrixWorld)),N.matrix.decompose(N.position,N.quaternion,N.scale),N.updateMatrixWorld(!0),N.projectionMatrix.copy(V.projectionMatrix),N.projectionMatrixInverse.copy(V.projectionMatrixInverse),N.isPerspectiveCamera&&(N.fov=Eo*2*Math.atan(1/N.projectionMatrix.elements[5]),N.zoom=1)}this.getCamera=function(){return _},this.getFoveation=function(){if(!(u===null&&f===null))return o},this.setFoveation=function(N){o=N,u!==null&&(u.fixedFoveation=N),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=N)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(_)};let ae=null;function ve(N,V){if(h=V.getViewerPose(c||a),x=V,h!==null){const Z=h.views;f!==null&&(e.setRenderTargetFramebuffer(S,f.framebuffer),e.setRenderTarget(S));let j=!1;Z.length!==_.cameras.length&&(_.cameras.length=0,j=!0);for(let le=0;le<Z.length;le++){const ye=Z[le];let Te=null;if(f!==null)Te=f.getViewport(ye);else{const Le=d.getViewSubImage(u,ye);Te=Le.viewport,le===0&&(e.setRenderTargetTextures(S,Le.colorTexture,u.ignoreDepthValues?void 0:Le.depthStencilTexture),e.setRenderTarget(S))}let Ee=v[le];Ee===void 0&&(Ee=new qt,Ee.layers.enable(le),Ee.viewport=new ut,v[le]=Ee),Ee.matrix.fromArray(ye.transform.matrix),Ee.matrix.decompose(Ee.position,Ee.quaternion,Ee.scale),Ee.projectionMatrix.fromArray(ye.projectionMatrix),Ee.projectionMatrixInverse.copy(Ee.projectionMatrix).invert(),Ee.viewport.set(Te.x,Te.y,Te.width,Te.height),le===0&&(_.matrix.copy(Ee.matrix),_.matrix.decompose(_.position,_.quaternion,_.scale)),j===!0&&_.cameras.push(Ee)}const oe=i.enabledFeatures;if(oe&&oe.includes("depth-sensing")){const le=d.getDepthInformation(Z[0]);le&&le.isValid&&le.texture&&g.init(e,le,i.renderState)}}for(let Z=0;Z<y.length;Z++){const j=M[Z],oe=y[Z];j!==null&&oe!==void 0&&oe.update(j,V,c||a)}ae&&ae(N,V),V.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:V}),x=null}const $=new Hh;$.setAnimationLoop(ve),this.setAnimationLoop=function(N){ae=N},this.dispose=function(){}}}const Qn=new pn,v0=new tt;function y0(r,e){function t(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,Fh(r)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function i(m,p,S,y,M){p.isMeshBasicMaterial||p.isMeshLambertMaterial?s(m,p):p.isMeshToonMaterial?(s(m,p),d(m,p)):p.isMeshPhongMaterial?(s(m,p),h(m,p)):p.isMeshStandardMaterial?(s(m,p),u(m,p),p.isMeshPhysicalMaterial&&f(m,p,M)):p.isMeshMatcapMaterial?(s(m,p),x(m,p)):p.isMeshDepthMaterial?s(m,p):p.isMeshDistanceMaterial?(s(m,p),g(m,p)):p.isMeshNormalMaterial?s(m,p):p.isLineBasicMaterial?(a(m,p),p.isLineDashedMaterial&&l(m,p)):p.isPointsMaterial?o(m,p,S,y):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function s(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,t(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===Ot&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,t(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===Ot&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,t(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,t(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,t(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);const S=e.get(p),y=S.envMap,M=S.envMapRotation;y&&(m.envMap.value=y,Qn.copy(M),Qn.x*=-1,Qn.y*=-1,Qn.z*=-1,y.isCubeTexture&&y.isRenderTargetTexture===!1&&(Qn.y*=-1,Qn.z*=-1),m.envMapRotation.value.setFromMatrix4(v0.makeRotationFromEuler(Qn)),m.flipEnvMap.value=y.isCubeTexture&&y.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,t(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,t(p.aoMap,m.aoMapTransform))}function a(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform))}function l(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function o(m,p,S,y){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*S,m.scale.value=y*.5,p.map&&(m.map.value=p.map,t(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function d(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function u(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,t(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,t(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function f(m,p,S){m.ior.value=p.ior,p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,t(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,t(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,t(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,t(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,t(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Ot&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,t(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,t(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=S.texture,m.transmissionSamplerSize.value.set(S.width,S.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,t(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,t(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,t(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,t(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,t(p.specularIntensityMap,m.specularIntensityMapTransform))}function x(m,p){p.matcap&&(m.matcap.value=p.matcap)}function g(m,p){const S=e.get(p).light;m.referencePosition.value.setFromMatrixPosition(S.matrixWorld),m.nearDistance.value=S.shadow.camera.near,m.farDistance.value=S.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function _0(r,e,t,n){let i={},s={},a=[];const l=r.getParameter(r.MAX_UNIFORM_BUFFER_BINDINGS);function o(S,y){const M=y.program;n.uniformBlockBinding(S,M)}function c(S,y){let M=i[S.id];M===void 0&&(x(S),M=h(S),i[S.id]=M,S.addEventListener("dispose",m));const I=y.program;n.updateUBOMapping(S,I);const w=e.render.frame;s[S.id]!==w&&(u(S),s[S.id]=w)}function h(S){const y=d();S.__bindingPointIndex=y;const M=r.createBuffer(),I=S.__size,w=S.usage;return r.bindBuffer(r.UNIFORM_BUFFER,M),r.bufferData(r.UNIFORM_BUFFER,I,w),r.bindBuffer(r.UNIFORM_BUFFER,null),r.bindBufferBase(r.UNIFORM_BUFFER,y,M),M}function d(){for(let S=0;S<l;S++)if(a.indexOf(S)===-1)return a.push(S),S;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function u(S){const y=i[S.id],M=S.uniforms,I=S.__cache;r.bindBuffer(r.UNIFORM_BUFFER,y);for(let w=0,b=M.length;w<b;w++){const T=Array.isArray(M[w])?M[w]:[M[w]];for(let v=0,_=T.length;v<_;v++){const E=T[v];if(f(E,w,v,I)===!0){const R=E.__offset,P=Array.isArray(E.value)?E.value:[E.value];let L=0;for(let k=0;k<P.length;k++){const O=P[k],W=g(O);typeof O=="number"||typeof O=="boolean"?(E.__data[0]=O,r.bufferSubData(r.UNIFORM_BUFFER,R+L,E.__data)):O.isMatrix3?(E.__data[0]=O.elements[0],E.__data[1]=O.elements[1],E.__data[2]=O.elements[2],E.__data[3]=0,E.__data[4]=O.elements[3],E.__data[5]=O.elements[4],E.__data[6]=O.elements[5],E.__data[7]=0,E.__data[8]=O.elements[6],E.__data[9]=O.elements[7],E.__data[10]=O.elements[8],E.__data[11]=0):(O.toArray(E.__data,L),L+=W.storage/Float32Array.BYTES_PER_ELEMENT)}r.bufferSubData(r.UNIFORM_BUFFER,R,E.__data)}}}r.bindBuffer(r.UNIFORM_BUFFER,null)}function f(S,y,M,I){const w=S.value,b=y+"_"+M;if(I[b]===void 0)return typeof w=="number"||typeof w=="boolean"?I[b]=w:I[b]=w.clone(),!0;{const T=I[b];if(typeof w=="number"||typeof w=="boolean"){if(T!==w)return I[b]=w,!0}else if(T.equals(w)===!1)return T.copy(w),!0}return!1}function x(S){const y=S.uniforms;let M=0;const I=16;for(let b=0,T=y.length;b<T;b++){const v=Array.isArray(y[b])?y[b]:[y[b]];for(let _=0,E=v.length;_<E;_++){const R=v[_],P=Array.isArray(R.value)?R.value:[R.value];for(let L=0,k=P.length;L<k;L++){const O=P[L],W=g(O),B=M%I,te=B%W.boundary,ie=B+te;M+=te,ie!==0&&I-ie<W.storage&&(M+=I-ie),R.__data=new Float32Array(W.storage/Float32Array.BYTES_PER_ELEMENT),R.__offset=M,M+=W.storage}}}const w=M%I;return w>0&&(M+=I-w),S.__size=M,S.__cache={},this}function g(S){const y={boundary:0,storage:0};return typeof S=="number"||typeof S=="boolean"?(y.boundary=4,y.storage=4):S.isVector2?(y.boundary=8,y.storage=8):S.isVector3||S.isColor?(y.boundary=16,y.storage=12):S.isVector4?(y.boundary=16,y.storage=16):S.isMatrix3?(y.boundary=48,y.storage=48):S.isMatrix4?(y.boundary=64,y.storage=64):S.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",S),y}function m(S){const y=S.target;y.removeEventListener("dispose",m);const M=a.indexOf(y.__bindingPointIndex);a.splice(M,1),r.deleteBuffer(i[y.id]),delete i[y.id],delete s[y.id]}function p(){for(const S in i)r.deleteBuffer(i[S]);a=[],i={},s={}}return{bind:o,update:c,dispose:p}}class M0{constructor(e={}){const{canvas:t=lu(),context:n=null,depth:i=!0,stencil:s=!1,alpha:a=!1,antialias:l=!1,premultipliedAlpha:o=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reverseDepthBuffer:u=!1}=e;this.isWebGLRenderer=!0;let f;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");f=n.getContextAttributes().alpha}else f=a;const x=new Uint32Array(4),g=new Int32Array(4);let m=null,p=null;const S=[],y=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Lt,this.toneMapping=Gn,this.toneMappingExposure=1;const M=this;let I=!1,w=0,b=0,T=null,v=-1,_=null;const E=new ut,R=new ut;let P=null;const L=new Ve(0);let k=0,O=t.width,W=t.height,B=1,te=null,ie=null;const ae=new ut(0,0,O,W),ve=new ut(0,0,O,W);let $=!1;const N=new Qo;let V=!1,Z=!1;const j=new tt,oe=new tt,le=new G,ye=new ut,Te={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Ee=!1;function Le(){return T===null?B:1}let F=n;function Gt(C,z){return t.getContext(C,z)}try{const C={alpha:!0,depth:i,stencil:s,antialias:l,premultipliedAlpha:o,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Wo}`),t.addEventListener("webglcontextlost",ee,!1),t.addEventListener("webglcontextrestored",pe,!1),t.addEventListener("webglcontextcreationerror",ue,!1),F===null){const z="webgl2";if(F=Gt(z,C),F===null)throw Gt(z)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(C){throw console.error("THREE.WebGLRenderer: "+C.message),C}let We,Xe,Re,st,Ae,D,A,X,Q,ne,J,we,de,me,Ye,se,ge,Pe,Ie,xe,qe,Be,nt,U;function he(){We=new Tm(F),We.init(),Be=new d0(F,We),Xe=new _m(F,We,e,Be),Re=new l0(F,We),Xe.reverseDepthBuffer&&u&&Re.buffers.depth.setReversed(!0),st=new Rm(F),Ae=new Yg,D=new h0(F,We,Re,Ae,Xe,Be,st),A=new Sm(M),X=new Em(M),Q=new Uu(F),nt=new vm(F,Q),ne=new Am(F,Q,st,nt),J=new Im(F,ne,Q,st),Ie=new Pm(F,Xe,D),se=new Mm(Ae),we=new qg(M,A,X,We,Xe,nt,se),de=new y0(M,Ae),me=new Kg,Ye=new t0(We),Pe=new xm(M,A,X,Re,J,f,o),ge=new a0(M,J,Xe),U=new _0(F,st,Xe,Re),xe=new ym(F,We,st),qe=new Cm(F,We,st),st.programs=we.programs,M.capabilities=Xe,M.extensions=We,M.properties=Ae,M.renderLists=me,M.shadowMap=ge,M.state=Re,M.info=st}he();const K=new x0(M,F);this.xr=K,this.getContext=function(){return F},this.getContextAttributes=function(){return F.getContextAttributes()},this.forceContextLoss=function(){const C=We.get("WEBGL_lose_context");C&&C.loseContext()},this.forceContextRestore=function(){const C=We.get("WEBGL_lose_context");C&&C.restoreContext()},this.getPixelRatio=function(){return B},this.setPixelRatio=function(C){C!==void 0&&(B=C,this.setSize(O,W,!1))},this.getSize=function(C){return C.set(O,W)},this.setSize=function(C,z,q=!0){if(K.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}O=C,W=z,t.width=Math.floor(C*B),t.height=Math.floor(z*B),q===!0&&(t.style.width=C+"px",t.style.height=z+"px"),this.setViewport(0,0,C,z)},this.getDrawingBufferSize=function(C){return C.set(O*B,W*B).floor()},this.setDrawingBufferSize=function(C,z,q){O=C,W=z,B=q,t.width=Math.floor(C*q),t.height=Math.floor(z*q),this.setViewport(0,0,C,z)},this.getCurrentViewport=function(C){return C.copy(E)},this.getViewport=function(C){return C.copy(ae)},this.setViewport=function(C,z,q,Y){C.isVector4?ae.set(C.x,C.y,C.z,C.w):ae.set(C,z,q,Y),Re.viewport(E.copy(ae).multiplyScalar(B).round())},this.getScissor=function(C){return C.copy(ve)},this.setScissor=function(C,z,q,Y){C.isVector4?ve.set(C.x,C.y,C.z,C.w):ve.set(C,z,q,Y),Re.scissor(R.copy(ve).multiplyScalar(B).round())},this.getScissorTest=function(){return $},this.setScissorTest=function(C){Re.setScissorTest($=C)},this.setOpaqueSort=function(C){te=C},this.setTransparentSort=function(C){ie=C},this.getClearColor=function(C){return C.copy(Pe.getClearColor())},this.setClearColor=function(){Pe.setClearColor.apply(Pe,arguments)},this.getClearAlpha=function(){return Pe.getClearAlpha()},this.setClearAlpha=function(){Pe.setClearAlpha.apply(Pe,arguments)},this.clear=function(C=!0,z=!0,q=!0){let Y=0;if(C){let H=!1;if(T!==null){const re=T.texture.format;H=re===Jo||re===Zo||re===jo}if(H){const re=T.texture.type,fe=re===Tn||re===li||re===Ss||re===Gi||re===Yo||re===$o,_e=Pe.getClearColor(),Me=Pe.getClearAlpha(),De=_e.r,Oe=_e.g,Se=_e.b;fe?(x[0]=De,x[1]=Oe,x[2]=Se,x[3]=Me,F.clearBufferuiv(F.COLOR,0,x)):(g[0]=De,g[1]=Oe,g[2]=Se,g[3]=Me,F.clearBufferiv(F.COLOR,0,g))}else Y|=F.COLOR_BUFFER_BIT}z&&(Y|=F.DEPTH_BUFFER_BIT),q&&(Y|=F.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),F.clear(Y)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",ee,!1),t.removeEventListener("webglcontextrestored",pe,!1),t.removeEventListener("webglcontextcreationerror",ue,!1),me.dispose(),Ye.dispose(),Ae.dispose(),A.dispose(),X.dispose(),J.dispose(),nt.dispose(),U.dispose(),we.dispose(),K.dispose(),K.removeEventListener("sessionstart",ll),K.removeEventListener("sessionend",cl),Yn.stop()};function ee(C){C.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),I=!0}function pe(){console.log("THREE.WebGLRenderer: Context Restored."),I=!1;const C=st.autoReset,z=ge.enabled,q=ge.autoUpdate,Y=ge.needsUpdate,H=ge.type;he(),st.autoReset=C,ge.enabled=z,ge.autoUpdate=q,ge.needsUpdate=Y,ge.type=H}function ue(C){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",C.statusMessage)}function ke(C){const z=C.target;z.removeEventListener("dispose",ke),dt(z)}function dt(C){Et(C),Ae.remove(C)}function Et(C){const z=Ae.get(C).programs;z!==void 0&&(z.forEach(function(q){we.releaseProgram(q)}),C.isShaderMaterial&&we.releaseShaderCache(C))}this.renderBufferDirect=function(C,z,q,Y,H,re){z===null&&(z=Te);const fe=H.isMesh&&H.matrixWorld.determinant()<0,_e=xd(C,z,q,Y,H);Re.setMaterial(Y,fe);let Me=q.index,De=1;if(Y.wireframe===!0){if(Me=ne.getWireframeAttribute(q),Me===void 0)return;De=2}const Oe=q.drawRange,Se=q.attributes.position;let Ke=Oe.start*De,it=(Oe.start+Oe.count)*De;re!==null&&(Ke=Math.max(Ke,re.start*De),it=Math.min(it,(re.start+re.count)*De)),Me!==null?(Ke=Math.max(Ke,0),it=Math.min(it,Me.count)):Se!=null&&(Ke=Math.max(Ke,0),it=Math.min(it,Se.count));const rt=it-Ke;if(rt<0||rt===1/0)return;nt.setup(H,Y,_e,q,Me);let Dt,je=xe;if(Me!==null&&(Dt=Q.get(Me),je=qe,je.setIndex(Dt)),H.isMesh)Y.wireframe===!0?(Re.setLineWidth(Y.wireframeLinewidth*Le()),je.setMode(F.LINES)):je.setMode(F.TRIANGLES);else if(H.isLine){let be=Y.linewidth;be===void 0&&(be=1),Re.setLineWidth(be*Le()),H.isLineSegments?je.setMode(F.LINES):H.isLineLoop?je.setMode(F.LINE_LOOP):je.setMode(F.LINE_STRIP)}else H.isPoints?je.setMode(F.POINTS):H.isSprite&&je.setMode(F.TRIANGLES);if(H.isBatchedMesh)if(H._multiDrawInstances!==null)je.renderMultiDrawInstances(H._multiDrawStarts,H._multiDrawCounts,H._multiDrawCount,H._multiDrawInstances);else if(We.get("WEBGL_multi_draw"))je.renderMultiDraw(H._multiDrawStarts,H._multiDrawCounts,H._multiDrawCount);else{const be=H._multiDrawStarts,gn=H._multiDrawCounts,Ze=H._multiDrawCount,Jt=Me?Q.get(Me).bytesPerElement:1,pi=Ae.get(Y).currentProgram.getUniforms();for(let Ft=0;Ft<Ze;Ft++)pi.setValue(F,"_gl_DrawID",Ft),je.render(be[Ft]/Jt,gn[Ft])}else if(H.isInstancedMesh)je.renderInstances(Ke,rt,H.count);else if(q.isInstancedBufferGeometry){const be=q._maxInstanceCount!==void 0?q._maxInstanceCount:1/0,gn=Math.min(q.instanceCount,be);je.renderInstances(Ke,rt,gn)}else je.render(Ke,rt)};function Je(C,z,q){C.transparent===!0&&C.side===kt&&C.forceSinglePass===!1?(C.side=Ot,C.needsUpdate=!0,Cs(C,z,q),C.side=Xn,C.needsUpdate=!0,Cs(C,z,q),C.side=kt):Cs(C,z,q)}this.compile=function(C,z,q=null){q===null&&(q=C),p=Ye.get(q),p.init(z),y.push(p),q.traverseVisible(function(H){H.isLight&&H.layers.test(z.layers)&&(p.pushLight(H),H.castShadow&&p.pushShadow(H))}),C!==q&&C.traverseVisible(function(H){H.isLight&&H.layers.test(z.layers)&&(p.pushLight(H),H.castShadow&&p.pushShadow(H))}),p.setupLights();const Y=new Set;return C.traverse(function(H){if(!(H.isMesh||H.isPoints||H.isLine||H.isSprite))return;const re=H.material;if(re)if(Array.isArray(re))for(let fe=0;fe<re.length;fe++){const _e=re[fe];Je(_e,q,H),Y.add(_e)}else Je(re,q,H),Y.add(re)}),y.pop(),p=null,Y},this.compileAsync=function(C,z,q=null){const Y=this.compile(C,z,q);return new Promise(H=>{function re(){if(Y.forEach(function(fe){Ae.get(fe).currentProgram.isReady()&&Y.delete(fe)}),Y.size===0){H(C);return}setTimeout(re,10)}We.get("KHR_parallel_shader_compile")!==null?re():setTimeout(re,10)})};let Zt=null;function mn(C){Zt&&Zt(C)}function ll(){Yn.stop()}function cl(){Yn.start()}const Yn=new Hh;Yn.setAnimationLoop(mn),typeof self<"u"&&Yn.setContext(self),this.setAnimationLoop=function(C){Zt=C,K.setAnimationLoop(C),C===null?Yn.stop():Yn.start()},K.addEventListener("sessionstart",ll),K.addEventListener("sessionend",cl),this.render=function(C,z){if(z!==void 0&&z.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(I===!0)return;if(C.matrixWorldAutoUpdate===!0&&C.updateMatrixWorld(),z.parent===null&&z.matrixWorldAutoUpdate===!0&&z.updateMatrixWorld(),K.enabled===!0&&K.isPresenting===!0&&(K.cameraAutoUpdate===!0&&K.updateCamera(z),z=K.getCamera()),C.isScene===!0&&C.onBeforeRender(M,C,z,T),p=Ye.get(C,y.length),p.init(z),y.push(p),oe.multiplyMatrices(z.projectionMatrix,z.matrixWorldInverse),N.setFromProjectionMatrix(oe),Z=this.localClippingEnabled,V=se.init(this.clippingPlanes,Z),m=me.get(C,S.length),m.init(),S.push(m),K.enabled===!0&&K.isPresenting===!0){const re=M.xr.getDepthSensingMesh();re!==null&&Rr(re,z,-1/0,M.sortObjects)}Rr(C,z,0,M.sortObjects),m.finish(),M.sortObjects===!0&&m.sort(te,ie),Ee=K.enabled===!1||K.isPresenting===!1||K.hasDepthSensing()===!1,Ee&&Pe.addToRenderList(m,C),this.info.render.frame++,V===!0&&se.beginShadows();const q=p.state.shadowsArray;ge.render(q,C,z),V===!0&&se.endShadows(),this.info.autoReset===!0&&this.info.reset();const Y=m.opaque,H=m.transmissive;if(p.setupLights(),z.isArrayCamera){const re=z.cameras;if(H.length>0)for(let fe=0,_e=re.length;fe<_e;fe++){const Me=re[fe];dl(Y,H,C,Me)}Ee&&Pe.render(C);for(let fe=0,_e=re.length;fe<_e;fe++){const Me=re[fe];hl(m,C,Me,Me.viewport)}}else H.length>0&&dl(Y,H,C,z),Ee&&Pe.render(C),hl(m,C,z);T!==null&&(D.updateMultisampleRenderTarget(T),D.updateRenderTargetMipmap(T)),C.isScene===!0&&C.onAfterRender(M,C,z),nt.resetDefaultState(),v=-1,_=null,y.pop(),y.length>0?(p=y[y.length-1],V===!0&&se.setGlobalState(M.clippingPlanes,p.state.camera)):p=null,S.pop(),S.length>0?m=S[S.length-1]:m=null};function Rr(C,z,q,Y){if(C.visible===!1)return;if(C.layers.test(z.layers)){if(C.isGroup)q=C.renderOrder;else if(C.isLOD)C.autoUpdate===!0&&C.update(z);else if(C.isLight)p.pushLight(C),C.castShadow&&p.pushShadow(C);else if(C.isSprite){if(!C.frustumCulled||N.intersectsSprite(C)){Y&&ye.setFromMatrixPosition(C.matrixWorld).applyMatrix4(oe);const fe=J.update(C),_e=C.material;_e.visible&&m.push(C,fe,_e,q,ye.z,null)}}else if((C.isMesh||C.isLine||C.isPoints)&&(!C.frustumCulled||N.intersectsObject(C))){const fe=J.update(C),_e=C.material;if(Y&&(C.boundingSphere!==void 0?(C.boundingSphere===null&&C.computeBoundingSphere(),ye.copy(C.boundingSphere.center)):(fe.boundingSphere===null&&fe.computeBoundingSphere(),ye.copy(fe.boundingSphere.center)),ye.applyMatrix4(C.matrixWorld).applyMatrix4(oe)),Array.isArray(_e)){const Me=fe.groups;for(let De=0,Oe=Me.length;De<Oe;De++){const Se=Me[De],Ke=_e[Se.materialIndex];Ke&&Ke.visible&&m.push(C,fe,Ke,q,ye.z,Se)}}else _e.visible&&m.push(C,fe,_e,q,ye.z,null)}}const re=C.children;for(let fe=0,_e=re.length;fe<_e;fe++)Rr(re[fe],z,q,Y)}function hl(C,z,q,Y){const H=C.opaque,re=C.transmissive,fe=C.transparent;p.setupLightsView(q),V===!0&&se.setGlobalState(M.clippingPlanes,q),Y&&Re.viewport(E.copy(Y)),H.length>0&&As(H,z,q),re.length>0&&As(re,z,q),fe.length>0&&As(fe,z,q),Re.buffers.depth.setTest(!0),Re.buffers.depth.setMask(!0),Re.buffers.color.setMask(!0),Re.setPolygonOffset(!1)}function dl(C,z,q,Y){if((q.isScene===!0?q.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[Y.id]===void 0&&(p.state.transmissionRenderTarget[Y.id]=new ci(1,1,{generateMipmaps:!0,type:We.has("EXT_color_buffer_half_float")||We.has("EXT_color_buffer_float")?bs:Tn,minFilter:ri,samples:4,stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:$e.workingColorSpace}));const re=p.state.transmissionRenderTarget[Y.id],fe=Y.viewport||E;re.setSize(fe.z,fe.w);const _e=M.getRenderTarget();M.setRenderTarget(re),M.getClearColor(L),k=M.getClearAlpha(),k<1&&M.setClearColor(16777215,.5),M.clear(),Ee&&Pe.render(q);const Me=M.toneMapping;M.toneMapping=Gn;const De=Y.viewport;if(Y.viewport!==void 0&&(Y.viewport=void 0),p.setupLightsView(Y),V===!0&&se.setGlobalState(M.clippingPlanes,Y),As(C,q,Y),D.updateMultisampleRenderTarget(re),D.updateRenderTargetMipmap(re),We.has("WEBGL_multisampled_render_to_texture")===!1){let Oe=!1;for(let Se=0,Ke=z.length;Se<Ke;Se++){const it=z[Se],rt=it.object,Dt=it.geometry,je=it.material,be=it.group;if(je.side===kt&&rt.layers.test(Y.layers)){const gn=je.side;je.side=Ot,je.needsUpdate=!0,ul(rt,q,Y,Dt,je,be),je.side=gn,je.needsUpdate=!0,Oe=!0}}Oe===!0&&(D.updateMultisampleRenderTarget(re),D.updateRenderTargetMipmap(re))}M.setRenderTarget(_e),M.setClearColor(L,k),De!==void 0&&(Y.viewport=De),M.toneMapping=Me}function As(C,z,q){const Y=z.isScene===!0?z.overrideMaterial:null;for(let H=0,re=C.length;H<re;H++){const fe=C[H],_e=fe.object,Me=fe.geometry,De=Y===null?fe.material:Y,Oe=fe.group;_e.layers.test(q.layers)&&ul(_e,z,q,Me,De,Oe)}}function ul(C,z,q,Y,H,re){C.onBeforeRender(M,z,q,Y,H,re),C.modelViewMatrix.multiplyMatrices(q.matrixWorldInverse,C.matrixWorld),C.normalMatrix.getNormalMatrix(C.modelViewMatrix),H.onBeforeRender(M,z,q,Y,C,re),H.transparent===!0&&H.side===kt&&H.forceSinglePass===!1?(H.side=Ot,H.needsUpdate=!0,M.renderBufferDirect(q,z,Y,H,C,re),H.side=Xn,H.needsUpdate=!0,M.renderBufferDirect(q,z,Y,H,C,re),H.side=kt):M.renderBufferDirect(q,z,Y,H,C,re),C.onAfterRender(M,z,q,Y,H,re)}function Cs(C,z,q){z.isScene!==!0&&(z=Te);const Y=Ae.get(C),H=p.state.lights,re=p.state.shadowsArray,fe=H.state.version,_e=we.getParameters(C,H.state,re,z,q),Me=we.getProgramCacheKey(_e);let De=Y.programs;Y.environment=C.isMeshStandardMaterial?z.environment:null,Y.fog=z.fog,Y.envMap=(C.isMeshStandardMaterial?X:A).get(C.envMap||Y.environment),Y.envMapRotation=Y.environment!==null&&C.envMap===null?z.environmentRotation:C.envMapRotation,De===void 0&&(C.addEventListener("dispose",ke),De=new Map,Y.programs=De);let Oe=De.get(Me);if(Oe!==void 0){if(Y.currentProgram===Oe&&Y.lightsStateVersion===fe)return pl(C,_e),Oe}else _e.uniforms=we.getUniforms(C),C.onBeforeCompile(_e,M),Oe=we.acquireProgram(_e,Me),De.set(Me,Oe),Y.uniforms=_e.uniforms;const Se=Y.uniforms;return(!C.isShaderMaterial&&!C.isRawShaderMaterial||C.clipping===!0)&&(Se.clippingPlanes=se.uniform),pl(C,_e),Y.needsLights=yd(C),Y.lightsStateVersion=fe,Y.needsLights&&(Se.ambientLightColor.value=H.state.ambient,Se.lightProbe.value=H.state.probe,Se.directionalLights.value=H.state.directional,Se.directionalLightShadows.value=H.state.directionalShadow,Se.spotLights.value=H.state.spot,Se.spotLightShadows.value=H.state.spotShadow,Se.rectAreaLights.value=H.state.rectArea,Se.ltc_1.value=H.state.rectAreaLTC1,Se.ltc_2.value=H.state.rectAreaLTC2,Se.pointLights.value=H.state.point,Se.pointLightShadows.value=H.state.pointShadow,Se.hemisphereLights.value=H.state.hemi,Se.directionalShadowMap.value=H.state.directionalShadowMap,Se.directionalShadowMatrix.value=H.state.directionalShadowMatrix,Se.spotShadowMap.value=H.state.spotShadowMap,Se.spotLightMatrix.value=H.state.spotLightMatrix,Se.spotLightMap.value=H.state.spotLightMap,Se.pointShadowMap.value=H.state.pointShadowMap,Se.pointShadowMatrix.value=H.state.pointShadowMatrix),Y.currentProgram=Oe,Y.uniformsList=null,Oe}function fl(C){if(C.uniformsList===null){const z=C.currentProgram.getUniforms();C.uniformsList=pr.seqWithValue(z.seq,C.uniforms)}return C.uniformsList}function pl(C,z){const q=Ae.get(C);q.outputColorSpace=z.outputColorSpace,q.batching=z.batching,q.batchingColor=z.batchingColor,q.instancing=z.instancing,q.instancingColor=z.instancingColor,q.instancingMorph=z.instancingMorph,q.skinning=z.skinning,q.morphTargets=z.morphTargets,q.morphNormals=z.morphNormals,q.morphColors=z.morphColors,q.morphTargetsCount=z.morphTargetsCount,q.numClippingPlanes=z.numClippingPlanes,q.numIntersection=z.numClipIntersection,q.vertexAlphas=z.vertexAlphas,q.vertexTangents=z.vertexTangents,q.toneMapping=z.toneMapping}function xd(C,z,q,Y,H){z.isScene!==!0&&(z=Te),D.resetTextureUnits();const re=z.fog,fe=Y.isMeshStandardMaterial?z.environment:null,_e=T===null?M.outputColorSpace:T.isXRRenderTarget===!0?T.texture.colorSpace:qi,Me=(Y.isMeshStandardMaterial?X:A).get(Y.envMap||fe),De=Y.vertexColors===!0&&!!q.attributes.color&&q.attributes.color.itemSize===4,Oe=!!q.attributes.tangent&&(!!Y.normalMap||Y.anisotropy>0),Se=!!q.morphAttributes.position,Ke=!!q.morphAttributes.normal,it=!!q.morphAttributes.color;let rt=Gn;Y.toneMapped&&(T===null||T.isXRRenderTarget===!0)&&(rt=M.toneMapping);const Dt=q.morphAttributes.position||q.morphAttributes.normal||q.morphAttributes.color,je=Dt!==void 0?Dt.length:0,be=Ae.get(Y),gn=p.state.lights;if(V===!0&&(Z===!0||C!==_)){const Wt=C===_&&Y.id===v;se.setState(Y,C,Wt)}let Ze=!1;Y.version===be.__version?(be.needsLights&&be.lightsStateVersion!==gn.state.version||be.outputColorSpace!==_e||H.isBatchedMesh&&be.batching===!1||!H.isBatchedMesh&&be.batching===!0||H.isBatchedMesh&&be.batchingColor===!0&&H.colorTexture===null||H.isBatchedMesh&&be.batchingColor===!1&&H.colorTexture!==null||H.isInstancedMesh&&be.instancing===!1||!H.isInstancedMesh&&be.instancing===!0||H.isSkinnedMesh&&be.skinning===!1||!H.isSkinnedMesh&&be.skinning===!0||H.isInstancedMesh&&be.instancingColor===!0&&H.instanceColor===null||H.isInstancedMesh&&be.instancingColor===!1&&H.instanceColor!==null||H.isInstancedMesh&&be.instancingMorph===!0&&H.morphTexture===null||H.isInstancedMesh&&be.instancingMorph===!1&&H.morphTexture!==null||be.envMap!==Me||Y.fog===!0&&be.fog!==re||be.numClippingPlanes!==void 0&&(be.numClippingPlanes!==se.numPlanes||be.numIntersection!==se.numIntersection)||be.vertexAlphas!==De||be.vertexTangents!==Oe||be.morphTargets!==Se||be.morphNormals!==Ke||be.morphColors!==it||be.toneMapping!==rt||be.morphTargetsCount!==je)&&(Ze=!0):(Ze=!0,be.__version=Y.version);let Jt=be.currentProgram;Ze===!0&&(Jt=Cs(Y,z,H));let pi=!1,Ft=!1,ji=!1;const at=Jt.getUniforms(),rn=be.uniforms;if(Re.useProgram(Jt.program)&&(pi=!0,Ft=!0,ji=!0),Y.id!==v&&(v=Y.id,Ft=!0),pi||_!==C){Re.buffers.depth.getReversed()?(j.copy(C.projectionMatrix),hu(j),du(j),at.setValue(F,"projectionMatrix",j)):at.setValue(F,"projectionMatrix",C.projectionMatrix),at.setValue(F,"viewMatrix",C.matrixWorldInverse);const Cn=at.map.cameraPosition;Cn!==void 0&&Cn.setValue(F,le.setFromMatrixPosition(C.matrixWorld)),Xe.logarithmicDepthBuffer&&at.setValue(F,"logDepthBufFC",2/(Math.log(C.far+1)/Math.LN2)),(Y.isMeshPhongMaterial||Y.isMeshToonMaterial||Y.isMeshLambertMaterial||Y.isMeshBasicMaterial||Y.isMeshStandardMaterial||Y.isShaderMaterial)&&at.setValue(F,"isOrthographic",C.isOrthographicCamera===!0),_!==C&&(_=C,Ft=!0,ji=!0)}if(H.isSkinnedMesh){at.setOptional(F,H,"bindMatrix"),at.setOptional(F,H,"bindMatrixInverse");const Wt=H.skeleton;Wt&&(Wt.boneTexture===null&&Wt.computeBoneTexture(),at.setValue(F,"boneTexture",Wt.boneTexture,D))}H.isBatchedMesh&&(at.setOptional(F,H,"batchingTexture"),at.setValue(F,"batchingTexture",H._matricesTexture,D),at.setOptional(F,H,"batchingIdTexture"),at.setValue(F,"batchingIdTexture",H._indirectTexture,D),at.setOptional(F,H,"batchingColorTexture"),H._colorsTexture!==null&&at.setValue(F,"batchingColorTexture",H._colorsTexture,D));const Zi=q.morphAttributes;if((Zi.position!==void 0||Zi.normal!==void 0||Zi.color!==void 0)&&Ie.update(H,q,Jt),(Ft||be.receiveShadow!==H.receiveShadow)&&(be.receiveShadow=H.receiveShadow,at.setValue(F,"receiveShadow",H.receiveShadow)),Y.isMeshGouraudMaterial&&Y.envMap!==null&&(rn.envMap.value=Me,rn.flipEnvMap.value=Me.isCubeTexture&&Me.isRenderTargetTexture===!1?-1:1),Y.isMeshStandardMaterial&&Y.envMap===null&&z.environment!==null&&(rn.envMapIntensity.value=z.environmentIntensity),Ft&&(at.setValue(F,"toneMappingExposure",M.toneMappingExposure),be.needsLights&&vd(rn,ji),re&&Y.fog===!0&&de.refreshFogUniforms(rn,re),de.refreshMaterialUniforms(rn,Y,B,W,p.state.transmissionRenderTarget[C.id]),pr.upload(F,fl(be),rn,D)),Y.isShaderMaterial&&Y.uniformsNeedUpdate===!0&&(pr.upload(F,fl(be),rn,D),Y.uniformsNeedUpdate=!1),Y.isSpriteMaterial&&at.setValue(F,"center",H.center),at.setValue(F,"modelViewMatrix",H.modelViewMatrix),at.setValue(F,"normalMatrix",H.normalMatrix),at.setValue(F,"modelMatrix",H.matrixWorld),Y.isShaderMaterial||Y.isRawShaderMaterial){const Wt=Y.uniformsGroups;for(let Cn=0,Rn=Wt.length;Cn<Rn;Cn++){const ml=Wt[Cn];U.update(ml,Jt),U.bind(ml,Jt)}}return Jt}function vd(C,z){C.ambientLightColor.needsUpdate=z,C.lightProbe.needsUpdate=z,C.directionalLights.needsUpdate=z,C.directionalLightShadows.needsUpdate=z,C.pointLights.needsUpdate=z,C.pointLightShadows.needsUpdate=z,C.spotLights.needsUpdate=z,C.spotLightShadows.needsUpdate=z,C.rectAreaLights.needsUpdate=z,C.hemisphereLights.needsUpdate=z}function yd(C){return C.isMeshLambertMaterial||C.isMeshToonMaterial||C.isMeshPhongMaterial||C.isMeshStandardMaterial||C.isShadowMaterial||C.isShaderMaterial&&C.lights===!0}this.getActiveCubeFace=function(){return w},this.getActiveMipmapLevel=function(){return b},this.getRenderTarget=function(){return T},this.setRenderTargetTextures=function(C,z,q){Ae.get(C.texture).__webglTexture=z,Ae.get(C.depthTexture).__webglTexture=q;const Y=Ae.get(C);Y.__hasExternalTextures=!0,Y.__autoAllocateDepthBuffer=q===void 0,Y.__autoAllocateDepthBuffer||We.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),Y.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(C,z){const q=Ae.get(C);q.__webglFramebuffer=z,q.__useDefaultFramebuffer=z===void 0},this.setRenderTarget=function(C,z=0,q=0){T=C,w=z,b=q;let Y=!0,H=null,re=!1,fe=!1;if(C){const Me=Ae.get(C);if(Me.__useDefaultFramebuffer!==void 0)Re.bindFramebuffer(F.FRAMEBUFFER,null),Y=!1;else if(Me.__webglFramebuffer===void 0)D.setupRenderTarget(C);else if(Me.__hasExternalTextures)D.rebindTextures(C,Ae.get(C.texture).__webglTexture,Ae.get(C.depthTexture).__webglTexture);else if(C.depthBuffer){const Se=C.depthTexture;if(Me.__boundDepthTexture!==Se){if(Se!==null&&Ae.has(Se)&&(C.width!==Se.image.width||C.height!==Se.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");D.setupDepthRenderbuffer(C)}}const De=C.texture;(De.isData3DTexture||De.isDataArrayTexture||De.isCompressedArrayTexture)&&(fe=!0);const Oe=Ae.get(C).__webglFramebuffer;C.isWebGLCubeRenderTarget?(Array.isArray(Oe[z])?H=Oe[z][q]:H=Oe[z],re=!0):C.samples>0&&D.useMultisampledRTT(C)===!1?H=Ae.get(C).__webglMultisampledFramebuffer:Array.isArray(Oe)?H=Oe[q]:H=Oe,E.copy(C.viewport),R.copy(C.scissor),P=C.scissorTest}else E.copy(ae).multiplyScalar(B).floor(),R.copy(ve).multiplyScalar(B).floor(),P=$;if(Re.bindFramebuffer(F.FRAMEBUFFER,H)&&Y&&Re.drawBuffers(C,H),Re.viewport(E),Re.scissor(R),Re.setScissorTest(P),re){const Me=Ae.get(C.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_CUBE_MAP_POSITIVE_X+z,Me.__webglTexture,q)}else if(fe){const Me=Ae.get(C.texture),De=z||0;F.framebufferTextureLayer(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,Me.__webglTexture,q||0,De)}v=-1},this.readRenderTargetPixels=function(C,z,q,Y,H,re,fe){if(!(C&&C.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let _e=Ae.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&fe!==void 0&&(_e=_e[fe]),_e){Re.bindFramebuffer(F.FRAMEBUFFER,_e);try{const Me=C.texture,De=Me.format,Oe=Me.type;if(!Xe.textureFormatReadable(De)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Xe.textureTypeReadable(Oe)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}z>=0&&z<=C.width-Y&&q>=0&&q<=C.height-H&&F.readPixels(z,q,Y,H,Be.convert(De),Be.convert(Oe),re)}finally{const Me=T!==null?Ae.get(T).__webglFramebuffer:null;Re.bindFramebuffer(F.FRAMEBUFFER,Me)}}},this.readRenderTargetPixelsAsync=async function(C,z,q,Y,H,re,fe){if(!(C&&C.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let _e=Ae.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&fe!==void 0&&(_e=_e[fe]),_e){const Me=C.texture,De=Me.format,Oe=Me.type;if(!Xe.textureFormatReadable(De))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Xe.textureTypeReadable(Oe))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(z>=0&&z<=C.width-Y&&q>=0&&q<=C.height-H){Re.bindFramebuffer(F.FRAMEBUFFER,_e);const Se=F.createBuffer();F.bindBuffer(F.PIXEL_PACK_BUFFER,Se),F.bufferData(F.PIXEL_PACK_BUFFER,re.byteLength,F.STREAM_READ),F.readPixels(z,q,Y,H,Be.convert(De),Be.convert(Oe),0);const Ke=T!==null?Ae.get(T).__webglFramebuffer:null;Re.bindFramebuffer(F.FRAMEBUFFER,Ke);const it=F.fenceSync(F.SYNC_GPU_COMMANDS_COMPLETE,0);return F.flush(),await cu(F,it,4),F.bindBuffer(F.PIXEL_PACK_BUFFER,Se),F.getBufferSubData(F.PIXEL_PACK_BUFFER,0,re),F.deleteBuffer(Se),F.deleteSync(it),re}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(C,z=null,q=0){C.isTexture!==!0&&(gs("WebGLRenderer: copyFramebufferToTexture function signature has changed."),z=arguments[0]||null,C=arguments[1]);const Y=Math.pow(2,-q),H=Math.floor(C.image.width*Y),re=Math.floor(C.image.height*Y),fe=z!==null?z.x:0,_e=z!==null?z.y:0;D.setTexture2D(C,0),F.copyTexSubImage2D(F.TEXTURE_2D,q,0,0,fe,_e,H,re),Re.unbindTexture()},this.copyTextureToTexture=function(C,z,q=null,Y=null,H=0){C.isTexture!==!0&&(gs("WebGLRenderer: copyTextureToTexture function signature has changed."),Y=arguments[0]||null,C=arguments[1],z=arguments[2],H=arguments[3]||0,q=null);let re,fe,_e,Me,De,Oe,Se,Ke,it;const rt=C.isCompressedTexture?C.mipmaps[H]:C.image;q!==null?(re=q.max.x-q.min.x,fe=q.max.y-q.min.y,_e=q.isBox3?q.max.z-q.min.z:1,Me=q.min.x,De=q.min.y,Oe=q.isBox3?q.min.z:0):(re=rt.width,fe=rt.height,_e=rt.depth||1,Me=0,De=0,Oe=0),Y!==null?(Se=Y.x,Ke=Y.y,it=Y.z):(Se=0,Ke=0,it=0);const Dt=Be.convert(z.format),je=Be.convert(z.type);let be;z.isData3DTexture?(D.setTexture3D(z,0),be=F.TEXTURE_3D):z.isDataArrayTexture||z.isCompressedArrayTexture?(D.setTexture2DArray(z,0),be=F.TEXTURE_2D_ARRAY):(D.setTexture2D(z,0),be=F.TEXTURE_2D),F.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,z.flipY),F.pixelStorei(F.UNPACK_PREMULTIPLY_ALPHA_WEBGL,z.premultiplyAlpha),F.pixelStorei(F.UNPACK_ALIGNMENT,z.unpackAlignment);const gn=F.getParameter(F.UNPACK_ROW_LENGTH),Ze=F.getParameter(F.UNPACK_IMAGE_HEIGHT),Jt=F.getParameter(F.UNPACK_SKIP_PIXELS),pi=F.getParameter(F.UNPACK_SKIP_ROWS),Ft=F.getParameter(F.UNPACK_SKIP_IMAGES);F.pixelStorei(F.UNPACK_ROW_LENGTH,rt.width),F.pixelStorei(F.UNPACK_IMAGE_HEIGHT,rt.height),F.pixelStorei(F.UNPACK_SKIP_PIXELS,Me),F.pixelStorei(F.UNPACK_SKIP_ROWS,De),F.pixelStorei(F.UNPACK_SKIP_IMAGES,Oe);const ji=C.isDataArrayTexture||C.isData3DTexture,at=z.isDataArrayTexture||z.isData3DTexture;if(C.isRenderTargetTexture||C.isDepthTexture){const rn=Ae.get(C),Zi=Ae.get(z),Wt=Ae.get(rn.__renderTarget),Cn=Ae.get(Zi.__renderTarget);Re.bindFramebuffer(F.READ_FRAMEBUFFER,Wt.__webglFramebuffer),Re.bindFramebuffer(F.DRAW_FRAMEBUFFER,Cn.__webglFramebuffer);for(let Rn=0;Rn<_e;Rn++)ji&&F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,Ae.get(C).__webglTexture,H,Oe+Rn),C.isDepthTexture?(at&&F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,Ae.get(z).__webglTexture,H,it+Rn),F.blitFramebuffer(Me,De,re,fe,Se,Ke,re,fe,F.DEPTH_BUFFER_BIT,F.NEAREST)):at?F.copyTexSubImage3D(be,H,Se,Ke,it+Rn,Me,De,re,fe):F.copyTexSubImage2D(be,H,Se,Ke,it+Rn,Me,De,re,fe);Re.bindFramebuffer(F.READ_FRAMEBUFFER,null),Re.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else at?C.isDataTexture||C.isData3DTexture?F.texSubImage3D(be,H,Se,Ke,it,re,fe,_e,Dt,je,rt.data):z.isCompressedArrayTexture?F.compressedTexSubImage3D(be,H,Se,Ke,it,re,fe,_e,Dt,rt.data):F.texSubImage3D(be,H,Se,Ke,it,re,fe,_e,Dt,je,rt):C.isDataTexture?F.texSubImage2D(F.TEXTURE_2D,H,Se,Ke,re,fe,Dt,je,rt.data):C.isCompressedTexture?F.compressedTexSubImage2D(F.TEXTURE_2D,H,Se,Ke,rt.width,rt.height,Dt,rt.data):F.texSubImage2D(F.TEXTURE_2D,H,Se,Ke,re,fe,Dt,je,rt);F.pixelStorei(F.UNPACK_ROW_LENGTH,gn),F.pixelStorei(F.UNPACK_IMAGE_HEIGHT,Ze),F.pixelStorei(F.UNPACK_SKIP_PIXELS,Jt),F.pixelStorei(F.UNPACK_SKIP_ROWS,pi),F.pixelStorei(F.UNPACK_SKIP_IMAGES,Ft),H===0&&z.generateMipmaps&&F.generateMipmap(be),Re.unbindTexture()},this.copyTextureToTexture3D=function(C,z,q=null,Y=null,H=0){return C.isTexture!==!0&&(gs("WebGLRenderer: copyTextureToTexture3D function signature has changed."),q=arguments[0]||null,Y=arguments[1]||null,C=arguments[2],z=arguments[3],H=arguments[4]||0),gs('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(C,z,q,Y,H)},this.initRenderTarget=function(C){Ae.get(C).__webglFramebuffer===void 0&&D.setupRenderTarget(C)},this.initTexture=function(C){C.isCubeTexture?D.setTextureCube(C,0):C.isData3DTexture?D.setTexture3D(C,0):C.isDataArrayTexture||C.isCompressedArrayTexture?D.setTexture2DArray(C,0):D.setTexture2D(C,0),Re.unbindTexture()},this.resetState=function(){w=0,b=0,T=null,Re.reset(),nt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return bn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorspace=$e._getDrawingBufferColorSpace(e),t.unpackColorSpace=$e._getUnpackColorSpace()}}class S0 extends pt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new pn,this.environmentIntensity=1,this.environmentRotation=new pn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}}class w0{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=bo,this.updateRanges=[],this.version=0,this.uuid=Wn()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let i=0,s=this.stride;i<s;i++)this.array[e+i]=t.array[n+i];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Wn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const t=new this.array.constructor(e.arrayBuffers[this.array.buffer._uuid]),n=new this.constructor(t,this.stride);return n.setUsage(this.usage),n}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){return e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Wn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const Rt=new G;class yr{constructor(e,t,n,i=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=i}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)Rt.fromBufferAttribute(this,t),Rt.applyMatrix4(e),this.setXYZ(t,Rt.x,Rt.y,Rt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Rt.fromBufferAttribute(this,t),Rt.applyNormalMatrix(e),this.setXYZ(t,Rt.x,Rt.y,Rt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Rt.fromBufferAttribute(this,t),Rt.transformDirection(e),this.setXYZ(t,Rt.x,Rt.y,Rt.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=hn(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=et(n,this.array)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=et(t,this.array)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=et(t,this.array)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=et(t,this.array)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=et(t,this.array)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=hn(t,this.array)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=hn(t,this.array)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=hn(t,this.array)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=hn(t,this.array)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=et(t,this.array),n=et(n,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=et(t,this.array),n=et(n,this.array),i=et(i,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this}setXYZW(e,t,n,i,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=et(t,this.array),n=et(n,this.array),i=et(i,this.array),s=et(s,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this.data.array[e+3]=s,this}clone(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)t.push(this.data.array[i+s])}return new gt(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new yr(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)t.push(this.data.array[i+s])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class Ao extends di{static get type(){return"SpriteMaterial"}constructor(e){super(),this.isSpriteMaterial=!0,this.color=new Ve(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}let Ri;const ns=new G,Pi=new G,Ii=new G,Di=new Ue,is=new Ue,$h=new tt,js=new G,ss=new G,Zs=new G,uc=new Ue,aa=new Ue,fc=new Ue;class pc extends pt{constructor(e=new Ao){if(super(),this.isSprite=!0,this.type="Sprite",Ri===void 0){Ri=new Ct;const t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new w0(t,5);Ri.setIndex([0,1,2,0,2,3]),Ri.setAttribute("position",new yr(n,3,0,!1)),Ri.setAttribute("uv",new yr(n,2,3,!1))}this.geometry=Ri,this.material=e,this.center=new Ue(.5,.5)}raycast(e,t){e.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Pi.setFromMatrixScale(this.matrixWorld),$h.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),Ii.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Pi.multiplyScalar(-Ii.z);const n=this.material.rotation;let i,s;n!==0&&(s=Math.cos(n),i=Math.sin(n));const a=this.center;Js(js.set(-.5,-.5,0),Ii,a,Pi,i,s),Js(ss.set(.5,-.5,0),Ii,a,Pi,i,s),Js(Zs.set(.5,.5,0),Ii,a,Pi,i,s),uc.set(0,0),aa.set(1,0),fc.set(1,1);let l=e.ray.intersectTriangle(js,ss,Zs,!1,ns);if(l===null&&(Js(ss.set(-.5,.5,0),Ii,a,Pi,i,s),aa.set(0,1),l=e.ray.intersectTriangle(js,Zs,ss,!1,ns),l===null))return;const o=e.ray.origin.distanceTo(ns);o<e.near||o>e.far||t.push({distance:o,point:ns.clone(),uv:$t.getInterpolation(ns,js,ss,Zs,uc,aa,fc,new Ue),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}}function Js(r,e,t,n,i,s){Di.subVectors(r,t).addScalar(.5).multiply(n),i!==void 0?(is.x=s*Di.x-i*Di.y,is.y=i*Di.x+s*Di.y):is.copy(Di),r.copy(e),r.x+=is.x,r.y+=is.y,r.applyMatrix4($h)}class Kh extends bt{constructor(e=null,t=1,n=1,i,s,a,l,o,c=ht,h=ht,d,u){super(null,a,l,o,c,h,i,s,d,u),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class vs extends gt{constructor(e,t,n,i=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const Li=new tt,mc=new tt,Qs=[],gc=new hi,b0=new tt,rs=new Ge,as=new $i;class Fn extends Ge{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new vs(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,b0)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new hi),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Li),gc.copy(e.boundingBox).applyMatrix4(Li),this.boundingBox.union(gc)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new $i),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Li),as.copy(e.boundingSphere).applyMatrix4(Li),this.boundingSphere.union(as)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){const n=t.morphTargetInfluences,i=this.morphTexture.source.data.data,s=n.length+1,a=e*s+1;for(let l=0;l<n.length;l++)n[l]=i[a+l]}raycast(e,t){const n=this.matrixWorld,i=this.count;if(rs.geometry=this.geometry,rs.material=this.material,rs.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),as.copy(this.boundingSphere),as.applyMatrix4(n),e.ray.intersectsSphere(as)!==!1))for(let s=0;s<i;s++){this.getMatrixAt(s,Li),mc.multiplyMatrices(n,Li),rs.matrixWorld=mc,rs.raycast(e,Qs);for(let a=0,l=Qs.length;a<l;a++){const o=Qs[a];o.instanceId=s,o.object=this,t.push(o)}Qs.length=0}}setColorAt(e,t){this.instanceColor===null&&(this.instanceColor=new vs(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3)}setMatrixAt(e,t){t.toArray(this.instanceMatrix.array,e*16)}setMorphAt(e,t){const n=t.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new Kh(new Float32Array(i*this.count),i,this.count,Ko,un));const s=this.morphTexture.source.data.data;let a=0;for(let c=0;c<n.length;c++)a+=n[c];const l=this.geometry.morphTargetsRelative?1:1-a,o=i*e;s[o]=l,s.set(n,o+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}class Co extends di{static get type(){return"LineBasicMaterial"}constructor(e){super(),this.isLineBasicMaterial=!0,this.color=new Ve(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}}const _r=new G,Mr=new G,xc=new tt,os=new Lh,er=new $i,oa=new G,vc=new G;class yc extends pt{constructor(e=new Ct,t=new Co){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){const e=this.geometry;if(e.index===null){const t=e.attributes.position,n=[0];for(let i=1,s=t.count;i<s;i++)_r.fromBufferAttribute(t,i-1),Mr.fromBufferAttribute(t,i),n[i]=n[i-1],n[i]+=_r.distanceTo(Mr);e.setAttribute("lineDistance",new xt(n,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(e,t){const n=this.geometry,i=this.matrixWorld,s=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),er.copy(n.boundingSphere),er.applyMatrix4(i),er.radius+=s,e.ray.intersectsSphere(er)===!1)return;xc.copy(i).invert(),os.copy(e.ray).applyMatrix4(xc);const l=s/((this.scale.x+this.scale.y+this.scale.z)/3),o=l*l,c=this.isLineSegments?2:1,h=n.index,u=n.attributes.position;if(h!==null){const f=Math.max(0,a.start),x=Math.min(h.count,a.start+a.count);for(let g=f,m=x-1;g<m;g+=c){const p=h.getX(g),S=h.getX(g+1),y=tr(this,e,os,o,p,S);y&&t.push(y)}if(this.isLineLoop){const g=h.getX(x-1),m=h.getX(f),p=tr(this,e,os,o,g,m);p&&t.push(p)}}else{const f=Math.max(0,a.start),x=Math.min(u.count,a.start+a.count);for(let g=f,m=x-1;g<m;g+=c){const p=tr(this,e,os,o,g,g+1);p&&t.push(p)}if(this.isLineLoop){const g=tr(this,e,os,o,x-1,f);g&&t.push(g)}}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,a=i.length;s<a;s++){const l=i[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[l]=s}}}}}function tr(r,e,t,n,i,s){const a=r.geometry.attributes.position;if(_r.fromBufferAttribute(a,i),Mr.fromBufferAttribute(a,s),t.distanceSqToSegment(_r,Mr,oa,vc)>n)return;oa.applyMatrix4(r.matrixWorld);const o=e.ray.origin.distanceTo(oa);if(!(o<e.near||o>e.far))return{distance:o,point:vc.clone().applyMatrix4(r.matrixWorld),index:i,face:null,faceIndex:null,barycoord:null,object:r}}class Ts extends bt{constructor(e,t,n,i,s,a,l,o,c){super(e,t,n,i,s,a,l,o,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class ys extends Ct{constructor(e=1,t=32,n=0,i=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:i},t=Math.max(3,t);const s=[],a=[],l=[],o=[],c=new G,h=new Ue;a.push(0,0,0),l.push(0,0,1),o.push(.5,.5);for(let d=0,u=3;d<=t;d++,u+=3){const f=n+d/t*i;c.x=e*Math.cos(f),c.y=e*Math.sin(f),a.push(c.x,c.y,c.z),l.push(0,0,1),h.x=(a[u]/e+1)/2,h.y=(a[u+1]/e+1)/2,o.push(h.x,h.y)}for(let d=1;d<=t;d++)s.push(d,d+1,0);this.setIndex(s),this.setAttribute("position",new xt(a,3)),this.setAttribute("normal",new xt(l,3)),this.setAttribute("uv",new xt(o,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ys(e.radius,e.segments,e.thetaStart,e.thetaLength)}}class oi extends Ct{constructor(e=1,t=1,n=1,i=32,s=1,a=!1,l=0,o=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:i,heightSegments:s,openEnded:a,thetaStart:l,thetaLength:o};const c=this;i=Math.floor(i),s=Math.floor(s);const h=[],d=[],u=[],f=[];let x=0;const g=[],m=n/2;let p=0;S(),a===!1&&(e>0&&y(!0),t>0&&y(!1)),this.setIndex(h),this.setAttribute("position",new xt(d,3)),this.setAttribute("normal",new xt(u,3)),this.setAttribute("uv",new xt(f,2));function S(){const M=new G,I=new G;let w=0;const b=(t-e)/n;for(let T=0;T<=s;T++){const v=[],_=T/s,E=_*(t-e)+e;for(let R=0;R<=i;R++){const P=R/i,L=P*o+l,k=Math.sin(L),O=Math.cos(L);I.x=E*k,I.y=-_*n+m,I.z=E*O,d.push(I.x,I.y,I.z),M.set(k,b,O).normalize(),u.push(M.x,M.y,M.z),f.push(P,1-_),v.push(x++)}g.push(v)}for(let T=0;T<i;T++)for(let v=0;v<s;v++){const _=g[v][T],E=g[v+1][T],R=g[v+1][T+1],P=g[v][T+1];(e>0||v!==0)&&(h.push(_,E,P),w+=3),(t>0||v!==s-1)&&(h.push(E,R,P),w+=3)}c.addGroup(p,w,0),p+=w}function y(M){const I=x,w=new Ue,b=new G;let T=0;const v=M===!0?e:t,_=M===!0?1:-1;for(let R=1;R<=i;R++)d.push(0,m*_,0),u.push(0,_,0),f.push(.5,.5),x++;const E=x;for(let R=0;R<=i;R++){const L=R/i*o+l,k=Math.cos(L),O=Math.sin(L);b.x=v*O,b.y=m*_,b.z=v*k,d.push(b.x,b.y,b.z),u.push(0,_,0),w.x=k*.5+.5,w.y=O*.5*_+.5,f.push(w.x,w.y),x++}for(let R=0;R<i;R++){const P=I+R,L=E+R;M===!0?h.push(L,L+1,P):h.push(L+1,L,P),T+=3}c.addGroup(p,T,M===!0?1:2),p+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new oi(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class tl extends oi{constructor(e=1,t=1,n=32,i=1,s=!1,a=0,l=Math.PI*2){super(0,e,t,n,i,s,a,l),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:i,openEnded:s,thetaStart:a,thetaLength:l}}static fromJSON(e){return new tl(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class nl extends Ct{constructor(e=.5,t=1,n=32,i=1,s=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:i,thetaStart:s,thetaLength:a},n=Math.max(3,n),i=Math.max(1,i);const l=[],o=[],c=[],h=[];let d=e;const u=(t-e)/i,f=new G,x=new Ue;for(let g=0;g<=i;g++){for(let m=0;m<=n;m++){const p=s+m/n*a;f.x=d*Math.cos(p),f.y=d*Math.sin(p),o.push(f.x,f.y,f.z),c.push(0,0,1),x.x=(f.x/t+1)/2,x.y=(f.y/t+1)/2,h.push(x.x,x.y)}d+=u}for(let g=0;g<i;g++){const m=g*(n+1);for(let p=0;p<n;p++){const S=p+m,y=S,M=S+n+1,I=S+n+2,w=S+1;l.push(y,M,w),l.push(M,I,w)}}this.setIndex(l),this.setAttribute("position",new xt(o,3)),this.setAttribute("normal",new xt(c,3)),this.setAttribute("uv",new xt(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new nl(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}}class _s extends Ct{constructor(e=1,t=32,n=16,i=0,s=Math.PI*2,a=0,l=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:i,phiLength:s,thetaStart:a,thetaLength:l},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const o=Math.min(a+l,Math.PI);let c=0;const h=[],d=new G,u=new G,f=[],x=[],g=[],m=[];for(let p=0;p<=n;p++){const S=[],y=p/n;let M=0;p===0&&a===0?M=.5/t:p===n&&o===Math.PI&&(M=-.5/t);for(let I=0;I<=t;I++){const w=I/t;d.x=-e*Math.cos(i+w*s)*Math.sin(a+y*l),d.y=e*Math.cos(a+y*l),d.z=e*Math.sin(i+w*s)*Math.sin(a+y*l),x.push(d.x,d.y,d.z),u.copy(d).normalize(),g.push(u.x,u.y,u.z),m.push(w+M,1-y),S.push(c++)}h.push(S)}for(let p=0;p<n;p++)for(let S=0;S<t;S++){const y=h[p][S+1],M=h[p][S],I=h[p+1][S],w=h[p+1][S+1];(p!==0||a>0)&&f.push(y,M,w),(p!==n-1||o<Math.PI)&&f.push(M,I,w)}this.setIndex(f),this.setAttribute("position",new xt(x,3)),this.setAttribute("normal",new xt(g,3)),this.setAttribute("uv",new xt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new _s(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class Yt extends di{static get type(){return"MeshLambertMaterial"}constructor(e){super(),this.isMeshLambertMaterial=!0,this.color=new Ve(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ve(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Ch,this.normalScale=new Ue(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new pn,this.combine=Xo,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class jh extends pt{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Ve(e),this.intensity=t}dispose(){}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,this.groundColor!==void 0&&(t.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(t.object.distance=this.distance),this.angle!==void 0&&(t.object.angle=this.angle),this.decay!==void 0&&(t.object.decay=this.decay),this.penumbra!==void 0&&(t.object.penumbra=this.penumbra),this.shadow!==void 0&&(t.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(t.object.target=this.target.uuid),t}}const la=new tt,_c=new G,Mc=new G;class E0{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ue(512,512),this.map=null,this.mapPass=null,this.matrix=new tt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Qo,this._frameExtents=new Ue(1,1),this._viewportCount=1,this._viewports=[new ut(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera,n=this.matrix;_c.setFromMatrixPosition(e.matrixWorld),t.position.copy(_c),Mc.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Mc),t.updateMatrixWorld(),la.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(la),n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(la)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}class T0 extends E0{constructor(){super(new Vh(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class A0 extends jh{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(pt.DEFAULT_UP),this.updateMatrix(),this.target=new pt,this.shadow=new T0}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}}class C0 extends jh{constructor(e,t){super(e,t),this.isAmbientLight=!0,this.type="AmbientLight"}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Wo}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Wo);function R0(r){return r&&r.__esModule&&Object.prototype.hasOwnProperty.call(r,"default")?r.default:r}var Ni={},ca,Sc;function P0(){return Sc||(Sc=1,ca=function(){return typeof Promise=="function"&&Promise.prototype&&Promise.prototype.then}),ca}var ha={},kn={},wc;function ui(){if(wc)return kn;wc=1;let r;const e=[0,26,44,70,100,134,172,196,242,292,346,404,466,532,581,655,733,815,901,991,1085,1156,1258,1364,1474,1588,1706,1828,1921,2051,2185,2323,2465,2611,2761,2876,3034,3196,3362,3532,3706];return kn.getSymbolSize=function(n){if(!n)throw new Error('"version" cannot be null or undefined');if(n<1||n>40)throw new Error('"version" should be in range from 1 to 40');return n*4+17},kn.getSymbolTotalCodewords=function(n){return e[n]},kn.getBCHDigit=function(t){let n=0;for(;t!==0;)n++,t>>>=1;return n},kn.setToSJISFunction=function(n){if(typeof n!="function")throw new Error('"toSJISFunc" is not a valid function.');r=n},kn.isKanjiModeEnabled=function(){return typeof r<"u"},kn.toSJIS=function(n){return r(n)},kn}var da={},bc;function il(){return bc||(bc=1,(function(r){r.L={bit:1},r.M={bit:0},r.Q={bit:3},r.H={bit:2};function e(t){if(typeof t!="string")throw new Error("Param is not a string");switch(t.toLowerCase()){case"l":case"low":return r.L;case"m":case"medium":return r.M;case"q":case"quartile":return r.Q;case"h":case"high":return r.H;default:throw new Error("Unknown EC Level: "+t)}}r.isValid=function(n){return n&&typeof n.bit<"u"&&n.bit>=0&&n.bit<4},r.from=function(n,i){if(r.isValid(n))return n;try{return e(n)}catch{return i}}})(da)),da}var ua,Ec;function I0(){if(Ec)return ua;Ec=1;function r(){this.buffer=[],this.length=0}return r.prototype={get:function(e){const t=Math.floor(e/8);return(this.buffer[t]>>>7-e%8&1)===1},put:function(e,t){for(let n=0;n<t;n++)this.putBit((e>>>t-n-1&1)===1)},getLengthInBits:function(){return this.length},putBit:function(e){const t=Math.floor(this.length/8);this.buffer.length<=t&&this.buffer.push(0),e&&(this.buffer[t]|=128>>>this.length%8),this.length++}},ua=r,ua}var fa,Tc;function D0(){if(Tc)return fa;Tc=1;function r(e){if(!e||e<1)throw new Error("BitMatrix size must be defined and greater than 0");this.size=e,this.data=new Uint8Array(e*e),this.reservedBit=new Uint8Array(e*e)}return r.prototype.set=function(e,t,n,i){const s=e*this.size+t;this.data[s]=n,i&&(this.reservedBit[s]=!0)},r.prototype.get=function(e,t){return this.data[e*this.size+t]},r.prototype.xor=function(e,t,n){this.data[e*this.size+t]^=n},r.prototype.isReserved=function(e,t){return this.reservedBit[e*this.size+t]},fa=r,fa}var pa={},Ac;function L0(){return Ac||(Ac=1,(function(r){const e=ui().getSymbolSize;r.getRowColCoords=function(n){if(n===1)return[];const i=Math.floor(n/7)+2,s=e(n),a=s===145?26:Math.ceil((s-13)/(2*i-2))*2,l=[s-7];for(let o=1;o<i-1;o++)l[o]=l[o-1]-a;return l.push(6),l.reverse()},r.getPositions=function(n){const i=[],s=r.getRowColCoords(n),a=s.length;for(let l=0;l<a;l++)for(let o=0;o<a;o++)l===0&&o===0||l===0&&o===a-1||l===a-1&&o===0||i.push([s[l],s[o]]);return i}})(pa)),pa}var ma={},Cc;function N0(){if(Cc)return ma;Cc=1;const r=ui().getSymbolSize,e=7;return ma.getPositions=function(n){const i=r(n);return[[0,0],[i-e,0],[0,i-e]]},ma}var ga={},Rc;function U0(){return Rc||(Rc=1,(function(r){r.Patterns={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7};const e={N1:3,N2:3,N3:40,N4:10};r.isValid=function(i){return i!=null&&i!==""&&!isNaN(i)&&i>=0&&i<=7},r.from=function(i){return r.isValid(i)?parseInt(i,10):void 0},r.getPenaltyN1=function(i){const s=i.size;let a=0,l=0,o=0,c=null,h=null;for(let d=0;d<s;d++){l=o=0,c=h=null;for(let u=0;u<s;u++){let f=i.get(d,u);f===c?l++:(l>=5&&(a+=e.N1+(l-5)),c=f,l=1),f=i.get(u,d),f===h?o++:(o>=5&&(a+=e.N1+(o-5)),h=f,o=1)}l>=5&&(a+=e.N1+(l-5)),o>=5&&(a+=e.N1+(o-5))}return a},r.getPenaltyN2=function(i){const s=i.size;let a=0;for(let l=0;l<s-1;l++)for(let o=0;o<s-1;o++){const c=i.get(l,o)+i.get(l,o+1)+i.get(l+1,o)+i.get(l+1,o+1);(c===4||c===0)&&a++}return a*e.N2},r.getPenaltyN3=function(i){const s=i.size;let a=0,l=0,o=0;for(let c=0;c<s;c++){l=o=0;for(let h=0;h<s;h++)l=l<<1&2047|i.get(c,h),h>=10&&(l===1488||l===93)&&a++,o=o<<1&2047|i.get(h,c),h>=10&&(o===1488||o===93)&&a++}return a*e.N3},r.getPenaltyN4=function(i){let s=0;const a=i.data.length;for(let o=0;o<a;o++)s+=i.data[o];return Math.abs(Math.ceil(s*100/a/5)-10)*e.N4};function t(n,i,s){switch(n){case r.Patterns.PATTERN000:return(i+s)%2===0;case r.Patterns.PATTERN001:return i%2===0;case r.Patterns.PATTERN010:return s%3===0;case r.Patterns.PATTERN011:return(i+s)%3===0;case r.Patterns.PATTERN100:return(Math.floor(i/2)+Math.floor(s/3))%2===0;case r.Patterns.PATTERN101:return i*s%2+i*s%3===0;case r.Patterns.PATTERN110:return(i*s%2+i*s%3)%2===0;case r.Patterns.PATTERN111:return(i*s%3+(i+s)%2)%2===0;default:throw new Error("bad maskPattern:"+n)}}r.applyMask=function(i,s){const a=s.size;for(let l=0;l<a;l++)for(let o=0;o<a;o++)s.isReserved(o,l)||s.xor(o,l,t(i,o,l))},r.getBestMask=function(i,s){const a=Object.keys(r.Patterns).length;let l=0,o=1/0;for(let c=0;c<a;c++){s(c),r.applyMask(c,i);const h=r.getPenaltyN1(i)+r.getPenaltyN2(i)+r.getPenaltyN3(i)+r.getPenaltyN4(i);r.applyMask(c,i),h<o&&(o=h,l=c)}return l}})(ga)),ga}var nr={},Pc;function Zh(){if(Pc)return nr;Pc=1;const r=il(),e=[1,1,1,1,1,1,1,1,1,1,2,2,1,2,2,4,1,2,4,4,2,4,4,4,2,4,6,5,2,4,6,6,2,5,8,8,4,5,8,8,4,5,8,11,4,8,10,11,4,9,12,16,4,9,16,16,6,10,12,18,6,10,17,16,6,11,16,19,6,13,18,21,7,14,21,25,8,16,20,25,8,17,23,25,9,17,23,34,9,18,25,30,10,20,27,32,12,21,29,35,12,23,34,37,12,25,34,40,13,26,35,42,14,28,38,45,15,29,40,48,16,31,43,51,17,33,45,54,18,35,48,57,19,37,51,60,19,38,53,63,20,40,56,66,21,43,59,70,22,45,62,74,24,47,65,77,25,49,68,81],t=[7,10,13,17,10,16,22,28,15,26,36,44,20,36,52,64,26,48,72,88,36,64,96,112,40,72,108,130,48,88,132,156,60,110,160,192,72,130,192,224,80,150,224,264,96,176,260,308,104,198,288,352,120,216,320,384,132,240,360,432,144,280,408,480,168,308,448,532,180,338,504,588,196,364,546,650,224,416,600,700,224,442,644,750,252,476,690,816,270,504,750,900,300,560,810,960,312,588,870,1050,336,644,952,1110,360,700,1020,1200,390,728,1050,1260,420,784,1140,1350,450,812,1200,1440,480,868,1290,1530,510,924,1350,1620,540,980,1440,1710,570,1036,1530,1800,570,1064,1590,1890,600,1120,1680,1980,630,1204,1770,2100,660,1260,1860,2220,720,1316,1950,2310,750,1372,2040,2430];return nr.getBlocksCount=function(i,s){switch(s){case r.L:return e[(i-1)*4+0];case r.M:return e[(i-1)*4+1];case r.Q:return e[(i-1)*4+2];case r.H:return e[(i-1)*4+3];default:return}},nr.getTotalCodewordsCount=function(i,s){switch(s){case r.L:return t[(i-1)*4+0];case r.M:return t[(i-1)*4+1];case r.Q:return t[(i-1)*4+2];case r.H:return t[(i-1)*4+3];default:return}},nr}var xa={},ls={},Ic;function k0(){if(Ic)return ls;Ic=1;const r=new Uint8Array(512),e=new Uint8Array(256);return(function(){let n=1;for(let i=0;i<255;i++)r[i]=n,e[n]=i,n<<=1,n&256&&(n^=285);for(let i=255;i<512;i++)r[i]=r[i-255]})(),ls.log=function(n){if(n<1)throw new Error("log("+n+")");return e[n]},ls.exp=function(n){return r[n]},ls.mul=function(n,i){return n===0||i===0?0:r[e[n]+e[i]]},ls}var Dc;function O0(){return Dc||(Dc=1,(function(r){const e=k0();r.mul=function(n,i){const s=new Uint8Array(n.length+i.length-1);for(let a=0;a<n.length;a++)for(let l=0;l<i.length;l++)s[a+l]^=e.mul(n[a],i[l]);return s},r.mod=function(n,i){let s=new Uint8Array(n);for(;s.length-i.length>=0;){const a=s[0];for(let o=0;o<i.length;o++)s[o]^=e.mul(i[o],a);let l=0;for(;l<s.length&&s[l]===0;)l++;s=s.slice(l)}return s},r.generateECPolynomial=function(n){let i=new Uint8Array([1]);for(let s=0;s<n;s++)i=r.mul(i,new Uint8Array([1,e.exp(s)]));return i}})(xa)),xa}var va,Lc;function F0(){if(Lc)return va;Lc=1;const r=O0();function e(t){this.genPoly=void 0,this.degree=t,this.degree&&this.initialize(this.degree)}return e.prototype.initialize=function(n){this.degree=n,this.genPoly=r.generateECPolynomial(this.degree)},e.prototype.encode=function(n){if(!this.genPoly)throw new Error("Encoder not initialized");const i=new Uint8Array(n.length+this.degree);i.set(n);const s=r.mod(i,this.genPoly),a=this.degree-s.length;if(a>0){const l=new Uint8Array(this.degree);return l.set(s,a),l}return s},va=e,va}var ya={},_a={},Ma={},Nc;function Jh(){return Nc||(Nc=1,Ma.isValid=function(e){return!isNaN(e)&&e>=1&&e<=40}),Ma}var an={},Uc;function Qh(){if(Uc)return an;Uc=1;const r="[0-9]+",e="[A-Z $%*+\\-./:]+";let t="(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";t=t.replace(/u/g,"\\u");const n="(?:(?![A-Z0-9 $%*+\\-./:]|"+t+`)(?:.|[\r
]))+`;an.KANJI=new RegExp(t,"g"),an.BYTE_KANJI=new RegExp("[^A-Z0-9 $%*+\\-./:]+","g"),an.BYTE=new RegExp(n,"g"),an.NUMERIC=new RegExp(r,"g"),an.ALPHANUMERIC=new RegExp(e,"g");const i=new RegExp("^"+t+"$"),s=new RegExp("^"+r+"$"),a=new RegExp("^[A-Z0-9 $%*+\\-./:]+$");return an.testKanji=function(o){return i.test(o)},an.testNumeric=function(o){return s.test(o)},an.testAlphanumeric=function(o){return a.test(o)},an}var kc;function fi(){return kc||(kc=1,(function(r){const e=Jh(),t=Qh();r.NUMERIC={id:"Numeric",bit:1,ccBits:[10,12,14]},r.ALPHANUMERIC={id:"Alphanumeric",bit:2,ccBits:[9,11,13]},r.BYTE={id:"Byte",bit:4,ccBits:[8,16,16]},r.KANJI={id:"Kanji",bit:8,ccBits:[8,10,12]},r.MIXED={bit:-1},r.getCharCountIndicator=function(s,a){if(!s.ccBits)throw new Error("Invalid mode: "+s);if(!e.isValid(a))throw new Error("Invalid version: "+a);return a>=1&&a<10?s.ccBits[0]:a<27?s.ccBits[1]:s.ccBits[2]},r.getBestModeForData=function(s){return t.testNumeric(s)?r.NUMERIC:t.testAlphanumeric(s)?r.ALPHANUMERIC:t.testKanji(s)?r.KANJI:r.BYTE},r.toString=function(s){if(s&&s.id)return s.id;throw new Error("Invalid mode")},r.isValid=function(s){return s&&s.bit&&s.ccBits};function n(i){if(typeof i!="string")throw new Error("Param is not a string");switch(i.toLowerCase()){case"numeric":return r.NUMERIC;case"alphanumeric":return r.ALPHANUMERIC;case"kanji":return r.KANJI;case"byte":return r.BYTE;default:throw new Error("Unknown mode: "+i)}}r.from=function(s,a){if(r.isValid(s))return s;try{return n(s)}catch{return a}}})(_a)),_a}var Oc;function B0(){return Oc||(Oc=1,(function(r){const e=ui(),t=Zh(),n=il(),i=fi(),s=Jh(),a=7973,l=e.getBCHDigit(a);function o(u,f,x){for(let g=1;g<=40;g++)if(f<=r.getCapacity(g,x,u))return g}function c(u,f){return i.getCharCountIndicator(u,f)+4}function h(u,f){let x=0;return u.forEach(function(g){const m=c(g.mode,f);x+=m+g.getBitsLength()}),x}function d(u,f){for(let x=1;x<=40;x++)if(h(u,x)<=r.getCapacity(x,f,i.MIXED))return x}r.from=function(f,x){return s.isValid(f)?parseInt(f,10):x},r.getCapacity=function(f,x,g){if(!s.isValid(f))throw new Error("Invalid QR Code version");typeof g>"u"&&(g=i.BYTE);const m=e.getSymbolTotalCodewords(f),p=t.getTotalCodewordsCount(f,x),S=(m-p)*8;if(g===i.MIXED)return S;const y=S-c(g,f);switch(g){case i.NUMERIC:return Math.floor(y/10*3);case i.ALPHANUMERIC:return Math.floor(y/11*2);case i.KANJI:return Math.floor(y/13);case i.BYTE:default:return Math.floor(y/8)}},r.getBestVersionForData=function(f,x){let g;const m=n.from(x,n.M);if(Array.isArray(f)){if(f.length>1)return d(f,m);if(f.length===0)return 1;g=f[0]}else g=f;return o(g.mode,g.getLength(),m)},r.getEncodedBits=function(f){if(!s.isValid(f)||f<7)throw new Error("Invalid QR Code version");let x=f<<12;for(;e.getBCHDigit(x)-l>=0;)x^=a<<e.getBCHDigit(x)-l;return f<<12|x}})(ya)),ya}var Sa={},Fc;function z0(){if(Fc)return Sa;Fc=1;const r=ui(),e=1335,t=21522,n=r.getBCHDigit(e);return Sa.getEncodedBits=function(s,a){const l=s.bit<<3|a;let o=l<<10;for(;r.getBCHDigit(o)-n>=0;)o^=e<<r.getBCHDigit(o)-n;return(l<<10|o)^t},Sa}var wa={},ba,Bc;function H0(){if(Bc)return ba;Bc=1;const r=fi();function e(t){this.mode=r.NUMERIC,this.data=t.toString()}return e.getBitsLength=function(n){return 10*Math.floor(n/3)+(n%3?n%3*3+1:0)},e.prototype.getLength=function(){return this.data.length},e.prototype.getBitsLength=function(){return e.getBitsLength(this.data.length)},e.prototype.write=function(n){let i,s,a;for(i=0;i+3<=this.data.length;i+=3)s=this.data.substr(i,3),a=parseInt(s,10),n.put(a,10);const l=this.data.length-i;l>0&&(s=this.data.substr(i),a=parseInt(s,10),n.put(a,l*3+1))},ba=e,ba}var Ea,zc;function V0(){if(zc)return Ea;zc=1;const r=fi(),e=["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"," ","$","%","*","+","-",".","/",":"];function t(n){this.mode=r.ALPHANUMERIC,this.data=n}return t.getBitsLength=function(i){return 11*Math.floor(i/2)+6*(i%2)},t.prototype.getLength=function(){return this.data.length},t.prototype.getBitsLength=function(){return t.getBitsLength(this.data.length)},t.prototype.write=function(i){let s;for(s=0;s+2<=this.data.length;s+=2){let a=e.indexOf(this.data[s])*45;a+=e.indexOf(this.data[s+1]),i.put(a,11)}this.data.length%2&&i.put(e.indexOf(this.data[s]),6)},Ea=t,Ea}var Ta,Hc;function G0(){if(Hc)return Ta;Hc=1;const r=fi();function e(t){this.mode=r.BYTE,typeof t=="string"?this.data=new TextEncoder().encode(t):this.data=new Uint8Array(t)}return e.getBitsLength=function(n){return n*8},e.prototype.getLength=function(){return this.data.length},e.prototype.getBitsLength=function(){return e.getBitsLength(this.data.length)},e.prototype.write=function(t){for(let n=0,i=this.data.length;n<i;n++)t.put(this.data[n],8)},Ta=e,Ta}var Aa,Vc;function W0(){if(Vc)return Aa;Vc=1;const r=fi(),e=ui();function t(n){this.mode=r.KANJI,this.data=n}return t.getBitsLength=function(i){return i*13},t.prototype.getLength=function(){return this.data.length},t.prototype.getBitsLength=function(){return t.getBitsLength(this.data.length)},t.prototype.write=function(n){let i;for(i=0;i<this.data.length;i++){let s=e.toSJIS(this.data[i]);if(s>=33088&&s<=40956)s-=33088;else if(s>=57408&&s<=60351)s-=49472;else throw new Error("Invalid SJIS character: "+this.data[i]+`
Make sure your charset is UTF-8`);s=(s>>>8&255)*192+(s&255),n.put(s,13)}},Aa=t,Aa}var Ca={exports:{}},Gc;function X0(){return Gc||(Gc=1,(function(r){var e={single_source_shortest_paths:function(t,n,i){var s={},a={};a[n]=0;var l=e.PriorityQueue.make();l.push(n,0);for(var o,c,h,d,u,f,x,g,m;!l.empty();){o=l.pop(),c=o.value,d=o.cost,u=t[c]||{};for(h in u)u.hasOwnProperty(h)&&(f=u[h],x=d+f,g=a[h],m=typeof a[h]>"u",(m||g>x)&&(a[h]=x,l.push(h,x),s[h]=c))}if(typeof i<"u"&&typeof a[i]>"u"){var p=["Could not find a path from ",n," to ",i,"."].join("");throw new Error(p)}return s},extract_shortest_path_from_predecessor_list:function(t,n){for(var i=[],s=n;s;)i.push(s),t[s],s=t[s];return i.reverse(),i},find_path:function(t,n,i){var s=e.single_source_shortest_paths(t,n,i);return e.extract_shortest_path_from_predecessor_list(s,i)},PriorityQueue:{make:function(t){var n=e.PriorityQueue,i={},s;t=t||{};for(s in n)n.hasOwnProperty(s)&&(i[s]=n[s]);return i.queue=[],i.sorter=t.sorter||n.default_sorter,i},default_sorter:function(t,n){return t.cost-n.cost},push:function(t,n){var i={value:t,cost:n};this.queue.push(i),this.queue.sort(this.sorter)},pop:function(){return this.queue.shift()},empty:function(){return this.queue.length===0}}};r.exports=e})(Ca)),Ca.exports}var Wc;function q0(){return Wc||(Wc=1,(function(r){const e=fi(),t=H0(),n=V0(),i=G0(),s=W0(),a=Qh(),l=ui(),o=X0();function c(p){return unescape(encodeURIComponent(p)).length}function h(p,S,y){const M=[];let I;for(;(I=p.exec(y))!==null;)M.push({data:I[0],index:I.index,mode:S,length:I[0].length});return M}function d(p){const S=h(a.NUMERIC,e.NUMERIC,p),y=h(a.ALPHANUMERIC,e.ALPHANUMERIC,p);let M,I;return l.isKanjiModeEnabled()?(M=h(a.BYTE,e.BYTE,p),I=h(a.KANJI,e.KANJI,p)):(M=h(a.BYTE_KANJI,e.BYTE,p),I=[]),S.concat(y,M,I).sort(function(b,T){return b.index-T.index}).map(function(b){return{data:b.data,mode:b.mode,length:b.length}})}function u(p,S){switch(S){case e.NUMERIC:return t.getBitsLength(p);case e.ALPHANUMERIC:return n.getBitsLength(p);case e.KANJI:return s.getBitsLength(p);case e.BYTE:return i.getBitsLength(p)}}function f(p){return p.reduce(function(S,y){const M=S.length-1>=0?S[S.length-1]:null;return M&&M.mode===y.mode?(S[S.length-1].data+=y.data,S):(S.push(y),S)},[])}function x(p){const S=[];for(let y=0;y<p.length;y++){const M=p[y];switch(M.mode){case e.NUMERIC:S.push([M,{data:M.data,mode:e.ALPHANUMERIC,length:M.length},{data:M.data,mode:e.BYTE,length:M.length}]);break;case e.ALPHANUMERIC:S.push([M,{data:M.data,mode:e.BYTE,length:M.length}]);break;case e.KANJI:S.push([M,{data:M.data,mode:e.BYTE,length:c(M.data)}]);break;case e.BYTE:S.push([{data:M.data,mode:e.BYTE,length:c(M.data)}])}}return S}function g(p,S){const y={},M={start:{}};let I=["start"];for(let w=0;w<p.length;w++){const b=p[w],T=[];for(let v=0;v<b.length;v++){const _=b[v],E=""+w+v;T.push(E),y[E]={node:_,lastCount:0},M[E]={};for(let R=0;R<I.length;R++){const P=I[R];y[P]&&y[P].node.mode===_.mode?(M[P][E]=u(y[P].lastCount+_.length,_.mode)-u(y[P].lastCount,_.mode),y[P].lastCount+=_.length):(y[P]&&(y[P].lastCount=_.length),M[P][E]=u(_.length,_.mode)+4+e.getCharCountIndicator(_.mode,S))}}I=T}for(let w=0;w<I.length;w++)M[I[w]].end=0;return{map:M,table:y}}function m(p,S){let y;const M=e.getBestModeForData(p);if(y=e.from(S,M),y!==e.BYTE&&y.bit<M.bit)throw new Error('"'+p+'" cannot be encoded with mode '+e.toString(y)+`.
 Suggested mode is: `+e.toString(M));switch(y===e.KANJI&&!l.isKanjiModeEnabled()&&(y=e.BYTE),y){case e.NUMERIC:return new t(p);case e.ALPHANUMERIC:return new n(p);case e.KANJI:return new s(p);case e.BYTE:return new i(p)}}r.fromArray=function(S){return S.reduce(function(y,M){return typeof M=="string"?y.push(m(M,null)):M.data&&y.push(m(M.data,M.mode)),y},[])},r.fromString=function(S,y){const M=d(S,l.isKanjiModeEnabled()),I=x(M),w=g(I,y),b=o.find_path(w.map,"start","end"),T=[];for(let v=1;v<b.length-1;v++)T.push(w.table[b[v]].node);return r.fromArray(f(T))},r.rawSplit=function(S){return r.fromArray(d(S,l.isKanjiModeEnabled()))}})(wa)),wa}var Xc;function Y0(){if(Xc)return ha;Xc=1;const r=ui(),e=il(),t=I0(),n=D0(),i=L0(),s=N0(),a=U0(),l=Zh(),o=F0(),c=B0(),h=z0(),d=fi(),u=q0();function f(w,b){const T=w.size,v=s.getPositions(b);for(let _=0;_<v.length;_++){const E=v[_][0],R=v[_][1];for(let P=-1;P<=7;P++)if(!(E+P<=-1||T<=E+P))for(let L=-1;L<=7;L++)R+L<=-1||T<=R+L||(P>=0&&P<=6&&(L===0||L===6)||L>=0&&L<=6&&(P===0||P===6)||P>=2&&P<=4&&L>=2&&L<=4?w.set(E+P,R+L,!0,!0):w.set(E+P,R+L,!1,!0))}}function x(w){const b=w.size;for(let T=8;T<b-8;T++){const v=T%2===0;w.set(T,6,v,!0),w.set(6,T,v,!0)}}function g(w,b){const T=i.getPositions(b);for(let v=0;v<T.length;v++){const _=T[v][0],E=T[v][1];for(let R=-2;R<=2;R++)for(let P=-2;P<=2;P++)R===-2||R===2||P===-2||P===2||R===0&&P===0?w.set(_+R,E+P,!0,!0):w.set(_+R,E+P,!1,!0)}}function m(w,b){const T=w.size,v=c.getEncodedBits(b);let _,E,R;for(let P=0;P<18;P++)_=Math.floor(P/3),E=P%3+T-8-3,R=(v>>P&1)===1,w.set(_,E,R,!0),w.set(E,_,R,!0)}function p(w,b,T){const v=w.size,_=h.getEncodedBits(b,T);let E,R;for(E=0;E<15;E++)R=(_>>E&1)===1,E<6?w.set(E,8,R,!0):E<8?w.set(E+1,8,R,!0):w.set(v-15+E,8,R,!0),E<8?w.set(8,v-E-1,R,!0):E<9?w.set(8,15-E-1+1,R,!0):w.set(8,15-E-1,R,!0);w.set(v-8,8,1,!0)}function S(w,b){const T=w.size;let v=-1,_=T-1,E=7,R=0;for(let P=T-1;P>0;P-=2)for(P===6&&P--;;){for(let L=0;L<2;L++)if(!w.isReserved(_,P-L)){let k=!1;R<b.length&&(k=(b[R]>>>E&1)===1),w.set(_,P-L,k),E--,E===-1&&(R++,E=7)}if(_+=v,_<0||T<=_){_-=v,v=-v;break}}}function y(w,b,T){const v=new t;T.forEach(function(L){v.put(L.mode.bit,4),v.put(L.getLength(),d.getCharCountIndicator(L.mode,w)),L.write(v)});const _=r.getSymbolTotalCodewords(w),E=l.getTotalCodewordsCount(w,b),R=(_-E)*8;for(v.getLengthInBits()+4<=R&&v.put(0,4);v.getLengthInBits()%8!==0;)v.putBit(0);const P=(R-v.getLengthInBits())/8;for(let L=0;L<P;L++)v.put(L%2?17:236,8);return M(v,w,b)}function M(w,b,T){const v=r.getSymbolTotalCodewords(b),_=l.getTotalCodewordsCount(b,T),E=v-_,R=l.getBlocksCount(b,T),P=v%R,L=R-P,k=Math.floor(v/R),O=Math.floor(E/R),W=O+1,B=k-O,te=new o(B);let ie=0;const ae=new Array(R),ve=new Array(R);let $=0;const N=new Uint8Array(w.buffer);for(let le=0;le<R;le++){const ye=le<L?O:W;ae[le]=N.slice(ie,ie+ye),ve[le]=te.encode(ae[le]),ie+=ye,$=Math.max($,ye)}const V=new Uint8Array(v);let Z=0,j,oe;for(j=0;j<$;j++)for(oe=0;oe<R;oe++)j<ae[oe].length&&(V[Z++]=ae[oe][j]);for(j=0;j<B;j++)for(oe=0;oe<R;oe++)V[Z++]=ve[oe][j];return V}function I(w,b,T,v){let _;if(Array.isArray(w))_=u.fromArray(w);else if(typeof w=="string"){let k=b;if(!k){const O=u.rawSplit(w);k=c.getBestVersionForData(O,T)}_=u.fromString(w,k||40)}else throw new Error("Invalid data");const E=c.getBestVersionForData(_,T);if(!E)throw new Error("The amount of data is too big to be stored in a QR Code");if(!b)b=E;else if(b<E)throw new Error(`
The chosen QR Code version cannot contain this amount of data.
Minimum version required to store current data is: `+E+`.
`);const R=y(b,T,_),P=r.getSymbolSize(b),L=new n(P);return f(L,b),x(L),g(L,b),p(L,T,0),b>=7&&m(L,b),S(L,R),isNaN(v)&&(v=a.getBestMask(L,p.bind(null,L,T))),a.applyMask(v,L),p(L,T,v),{modules:L,version:b,errorCorrectionLevel:T,maskPattern:v,segments:_}}return ha.create=function(b,T){if(typeof b>"u"||b==="")throw new Error("No input text");let v=e.M,_,E;return typeof T<"u"&&(v=e.from(T.errorCorrectionLevel,e.M),_=c.from(T.version),E=a.from(T.maskPattern),T.toSJISFunc&&r.setToSJISFunction(T.toSJISFunc)),I(b,_,v,E)},ha}var Ra={},Pa={},qc;function ed(){return qc||(qc=1,(function(r){function e(t){if(typeof t=="number"&&(t=t.toString()),typeof t!="string")throw new Error("Color should be defined as hex string");let n=t.slice().replace("#","").split("");if(n.length<3||n.length===5||n.length>8)throw new Error("Invalid hex color: "+t);(n.length===3||n.length===4)&&(n=Array.prototype.concat.apply([],n.map(function(s){return[s,s]}))),n.length===6&&n.push("F","F");const i=parseInt(n.join(""),16);return{r:i>>24&255,g:i>>16&255,b:i>>8&255,a:i&255,hex:"#"+n.slice(0,6).join("")}}r.getOptions=function(n){n||(n={}),n.color||(n.color={});const i=typeof n.margin>"u"||n.margin===null||n.margin<0?4:n.margin,s=n.width&&n.width>=21?n.width:void 0,a=n.scale||4;return{width:s,scale:s?4:a,margin:i,color:{dark:e(n.color.dark||"#000000ff"),light:e(n.color.light||"#ffffffff")},type:n.type,rendererOpts:n.rendererOpts||{}}},r.getScale=function(n,i){return i.width&&i.width>=n+i.margin*2?i.width/(n+i.margin*2):i.scale},r.getImageWidth=function(n,i){const s=r.getScale(n,i);return Math.floor((n+i.margin*2)*s)},r.qrToImageData=function(n,i,s){const a=i.modules.size,l=i.modules.data,o=r.getScale(a,s),c=Math.floor((a+s.margin*2)*o),h=s.margin*o,d=[s.color.light,s.color.dark];for(let u=0;u<c;u++)for(let f=0;f<c;f++){let x=(u*c+f)*4,g=s.color.light;if(u>=h&&f>=h&&u<c-h&&f<c-h){const m=Math.floor((u-h)/o),p=Math.floor((f-h)/o);g=d[l[m*a+p]?1:0]}n[x++]=g.r,n[x++]=g.g,n[x++]=g.b,n[x]=g.a}}})(Pa)),Pa}var Yc;function $0(){return Yc||(Yc=1,(function(r){const e=ed();function t(i,s,a){i.clearRect(0,0,s.width,s.height),s.style||(s.style={}),s.height=a,s.width=a,s.style.height=a+"px",s.style.width=a+"px"}function n(){try{return document.createElement("canvas")}catch{throw new Error("You need to specify a canvas element")}}r.render=function(s,a,l){let o=l,c=a;typeof o>"u"&&(!a||!a.getContext)&&(o=a,a=void 0),a||(c=n()),o=e.getOptions(o);const h=e.getImageWidth(s.modules.size,o),d=c.getContext("2d"),u=d.createImageData(h,h);return e.qrToImageData(u.data,s,o),t(d,c,h),d.putImageData(u,0,0),c},r.renderToDataURL=function(s,a,l){let o=l;typeof o>"u"&&(!a||!a.getContext)&&(o=a,a=void 0),o||(o={});const c=r.render(s,a,o),h=o.type||"image/png",d=o.rendererOpts||{};return c.toDataURL(h,d.quality)}})(Ra)),Ra}var Ia={},$c;function K0(){if($c)return Ia;$c=1;const r=ed();function e(i,s){const a=i.a/255,l=s+'="'+i.hex+'"';return a<1?l+" "+s+'-opacity="'+a.toFixed(2).slice(1)+'"':l}function t(i,s,a){let l=i+s;return typeof a<"u"&&(l+=" "+a),l}function n(i,s,a){let l="",o=0,c=!1,h=0;for(let d=0;d<i.length;d++){const u=Math.floor(d%s),f=Math.floor(d/s);!u&&!c&&(c=!0),i[d]?(h++,d>0&&u>0&&i[d-1]||(l+=c?t("M",u+a,.5+f+a):t("m",o,0),o=0,c=!1),u+1<s&&i[d+1]||(l+=t("h",h),h=0)):o++}return l}return Ia.render=function(s,a,l){const o=r.getOptions(a),c=s.modules.size,h=s.modules.data,d=c+o.margin*2,u=o.color.light.a?"<path "+e(o.color.light,"fill")+' d="M0 0h'+d+"v"+d+'H0z"/>':"",f="<path "+e(o.color.dark,"stroke")+' d="'+n(h,c,o.margin)+'"/>',x='viewBox="0 0 '+d+" "+d+'"',m='<svg xmlns="http://www.w3.org/2000/svg" '+(o.width?'width="'+o.width+'" height="'+o.width+'" ':"")+x+' shape-rendering="crispEdges">'+u+f+`</svg>
`;return typeof l=="function"&&l(null,m),m},Ia}var Kc;function j0(){if(Kc)return Ni;Kc=1;const r=P0(),e=Y0(),t=$0(),n=K0();function i(s,a,l,o,c){const h=[].slice.call(arguments,1),d=h.length,u=typeof h[d-1]=="function";if(!u&&!r())throw new Error("Callback required as last argument");if(u){if(d<2)throw new Error("Too few arguments provided");d===2?(c=l,l=a,a=o=void 0):d===3&&(a.getContext&&typeof c>"u"?(c=o,o=void 0):(c=o,o=l,l=a,a=void 0))}else{if(d<1)throw new Error("Too few arguments provided");return d===1?(l=a,a=o=void 0):d===2&&!a.getContext&&(o=l,l=a,a=void 0),new Promise(function(f,x){try{const g=e.create(l,o);f(s(g,a,o))}catch(g){x(g)}})}try{const f=e.create(l,o);c(null,s(f,a,o))}catch(f){c(f)}}return Ni.create=e.create,Ni.toCanvas=i.bind(null,t.render),Ni.toDataURL=i.bind(null,t.renderToDataURL),Ni.toString=i.bind(null,function(s,a,l){return n.render(s,l)}),Ni}var Z0=j0();const J0=R0(Z0),Er={EXPLODE_SMALL:{radiusMeters:6.5,hasRing:!0,shakeAmplitude:.45,shakeDurationSec:.28},EXPLODE_NORMAL:{radiusMeters:11,hasRing:!0,shakeAmplitude:.8,shakeDurationSec:.36},EXPLODE_LARGE:{radiusMeters:18,hasRing:!0,shakeAmplitude:1.2,shakeDurationSec:.45},EXPLODE_NO_RING:{radiusMeters:7,hasRing:!1,shakeAmplitude:.3,shakeDurationSec:.25}},Q0=48,zn=28,It={maxHp:100,maxArmor:100,walkSpeed:4.5,sprintSpeed:7,respawnWaitSec:3,respawnInvulnSec:2,tileSizeMeters:4},si={fist:{id:"fist",name:"素手",damage:15,pellets:1,fireIntervalSec:.4,rangeMeters:1.8,pickupAmmo:1/0,maxAmmo:1/0,explosionRadius:0,isThrowable:!1,appliesBurn:!1},pistol:{id:"pistol",name:"ピストル",damage:25,pellets:1,fireIntervalSec:.3,rangeMeters:24,pickupAmmo:24,maxAmmo:99,explosionRadius:0,isThrowable:!1,appliesBurn:!1},dual_pistol:{id:"dual_pistol",name:"二丁拳銃",damage:25,pellets:2,fireIntervalSec:.25,rangeMeters:24,pickupAmmo:40,maxAmmo:120,explosionRadius:0,isThrowable:!1,appliesBurn:!1},smg:{id:"smg",name:"サブマシンガン",damage:15,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1},silenced_smg:{id:"silenced_smg",name:"サイレンサーSMG",damage:14,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isSilenced:!0},shotgun:{id:"shotgun",name:"ショットガン",damage:18,pellets:6,fireIntervalSec:.85,rangeMeters:14,pickupAmmo:12,maxAmmo:50,explosionRadius:0,isThrowable:!1,appliesBurn:!1},flamethrower:{id:"flamethrower",name:"火炎放射器",damage:8,pellets:1,fireIntervalSec:.08,rangeMeters:9,pickupAmmo:40,maxAmmo:100,explosionRadius:0,isThrowable:!1,appliesBurn:!0},rocket:{id:"rocket",name:"ロケットランチャー",damage:120,pellets:1,fireIntervalSec:1.2,rangeMeters:36,pickupAmmo:5,maxAmmo:20,explosionRadius:5,isThrowable:!1,appliesBurn:!1},grenade:{id:"grenade",name:"手榴弾",damage:110,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:4.5,isThrowable:!0,appliesBurn:!1},molotov:{id:"molotov",name:"火炎瓶",damage:50,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:3.5,isThrowable:!0,appliesBurn:!0},electro_gun:{id:"electro_gun",name:"エレクトロガン",damage:40,pellets:1,fireIntervalSec:.05,rangeMeters:14,pickupAmmo:100,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isElectro:!0}},ct={compact:{category:"compact",name:"コンパクトカー",maxSpeed:22,accel:18,turnRate:3.4,maxHp:100,massRatio:.8,rearEndStability:1.8,brakeFriction:2.2,handbrakeSlide:.65,skidThreshold:.45,antiStrength:1.4,colorHex:3718648,widthMeters:1.8,lengthMeters:3.6,heightMeters:1.5,specialAction:"none"},sedan:{category:"sedan",name:"東京タクシー / セダン",maxSpeed:26,accel:16,turnRate:2.8,maxHp:130,massRatio:1,rearEndStability:2.2,brakeFriction:2,handbrakeSlide:.55,skidThreshold:.5,antiStrength:1,colorHex:16436245,widthMeters:1.9,lengthMeters:4.3,heightMeters:1.7,specialAction:"none"},sports:{category:"sports",name:"スポーツクーペ",maxSpeed:34,accel:24,turnRate:3.3,maxHp:100,massRatio:.9,rearEndStability:1.4,brakeFriction:3,handbrakeSlide:.8,skidThreshold:.3,antiStrength:1.2,colorHex:15680580,widthMeters:1.9,lengthMeters:4.2,heightMeters:1.45,specialAction:"none"},truck:{category:"truck",name:"配送トラック",maxSpeed:20,accel:11,turnRate:2,maxHp:200,massRatio:2.4,rearEndStability:2.8,brakeFriction:1.2,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.65,colorHex:14870768,widthMeters:2.3,lengthMeters:5.4,heightMeters:2.35,specialAction:"none"},police:{category:"police",name:"警視庁パトカー",maxSpeed:30,accel:20,turnRate:3.1,maxHp:150,massRatio:1.15,rearEndStability:2.6,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.4,antiStrength:.85,colorHex:1976635,widthMeters:1.9,lengthMeters:4.4,heightMeters:1.85,specialAction:"siren",isLawEnforcement:!0},ambulance:{category:"ambulance",name:"救急車",maxSpeed:26,accel:15,turnRate:2.5,maxHp:170,massRatio:1.4,rearEndStability:2.5,brakeFriction:1.8,handbrakeSlide:.45,skidThreshold:.55,antiStrength:.8,colorHex:16317180,widthMeters:2.1,lengthMeters:4.8,heightMeters:2,specialAction:"siren_heal"},firetruck:{category:"firetruck",name:"ポンプ消防車",maxSpeed:23,accel:12,turnRate:2.1,maxHp:240,massRatio:2.2,rearEndStability:3,brakeFriction:1.4,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.55,colorHex:14427686,widthMeters:2.3,lengthMeters:5.8,heightMeters:2.2,specialAction:"water_cannon"},swat:{category:"swat",name:"SWAT 装甲車",maxSpeed:24,aiMaxSpeed:30,accel:13,turnRate:2,maxHp:350,massRatio:2.8,rearEndStability:3.4,brakeFriction:1.8,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.35,colorHex:3359061,widthMeters:2.4,lengthMeters:5.6,heightMeters:2.55,specialAction:"armored",isLawEnforcement:!0},train:{category:"train",name:"山手線 E235系",maxSpeed:28,accel:10,turnRate:0,maxHp:1/0,massRatio:1/0,rearEndStability:4,brakeFriction:4,handbrakeSlide:0,skidThreshold:1,antiStrength:0,colorHex:8702998,widthMeters:2.9,lengthMeters:12,heightMeters:2.6,specialAction:"rail"},bus:{category:"bus",name:"都営バス",maxSpeed:19,accel:10,turnRate:1.9,maxHp:260,massRatio:2.6,rearEndStability:3,brakeFriction:1.3,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.6,colorHex:2278750,widthMeters:2.4,lengthMeters:7.2,heightMeters:2.9,specialAction:"none"},taxi:{category:"taxi",name:"タクシー",maxSpeed:27,accel:17,turnRate:2.9,maxHp:130,massRatio:1,rearEndStability:2.2,brakeFriction:2.1,handbrakeSlide:.55,skidThreshold:.48,antiStrength:1,colorHex:16436245,widthMeters:1.9,lengthMeters:4.3,heightMeters:1.75,specialAction:"none"},tv_van:{category:"tv_van",name:"TV中継車",maxSpeed:22,accel:13,turnRate:2.2,maxHp:180,massRatio:1.8,rearEndStability:2.6,brakeFriction:1.6,handbrakeSlide:.4,skidThreshold:.6,antiStrength:.8,colorHex:9741240,widthMeters:2.2,lengthMeters:5,heightMeters:2,specialAction:"none"},agent_car:{category:"agent_car",name:"特殊エージェント車",maxSpeed:33,aiMaxSpeed:34,accel:22,turnRate:3.2,maxHp:200,massRatio:1.3,rearEndStability:2.8,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.38,antiStrength:.7,colorHex:988970,widthMeters:1.95,lengthMeters:4.5,heightMeters:1.65,specialAction:"siren",isLawEnforcement:!0},tank:{category:"tank",name:"戦車",maxSpeed:16,accel:8,turnRate:1.5,maxHp:1e3,massRatio:8,rearEndStability:4,brakeFriction:3,handbrakeSlide:.1,skidThreshold:.9,antiStrength:.1,colorHex:4153874,widthMeters:2.8,lengthMeters:6.2,heightMeters:2.45,specialAction:"cannon",isLawEnforcement:!0},apc:{category:"apc",name:"装甲輸送車",maxSpeed:22,accel:12,turnRate:2,maxHp:480,massRatio:3.8,rearEndStability:3.5,brakeFriction:2,handbrakeSlide:.25,skidThreshold:.75,antiStrength:.25,colorHex:5078031,widthMeters:2.5,lengthMeters:5.8,heightMeters:2.3,specialAction:"armored",isLawEnforcement:!0},land_roamer:{category:"land_roamer",name:"ランドローマー",maxSpeed:27,accel:17,turnRate:2.7,maxHp:240,massRatio:1.7,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.65,colorHex:6660877,widthMeters:2.1,lengthMeters:4.6,heightMeters:2,specialAction:"armored",isLawEnforcement:!0},armed_land_roamer:{category:"armed_land_roamer",name:"武装ランドローマー",maxSpeed:27,accel:17,turnRate:2.7,maxHp:280,massRatio:1.9,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.6,colorHex:3560212,widthMeters:2.1,lengthMeters:4.7,heightMeters:2.1,specialAction:"turret",isLawEnforcement:!0},gang_car:{category:"gang_car",name:"勢力専用車",maxSpeed:30,accel:20,turnRate:3.1,maxHp:150,massRatio:1.1,rearEndStability:2.2,brakeFriction:2.5,handbrakeSlide:.65,skidThreshold:.4,antiStrength:.9,colorHex:9647082,widthMeters:1.95,lengthMeters:4.4,heightMeters:1.65,specialAction:"none"}},dn={civilianKill:25,civilianVehicleExplode:100,copKill:180,policeCarExplode:250,swatKill:220,swatVehicleExplode:350,agentKill:300,agentVehicleExplode:450,militaryKill:350,militaryVehicleExplode:500},Ms=[{level:1,crimeScoreThreshold:100,maxPoliceCars:1,cooldownSec:15,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:2,crimeScoreThreshold:300,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:3,crimeScoreThreshold:600,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:4,crimeScoreThreshold:1e3,maxPoliceCars:4,cooldownSec:0,deployVehicles:["police","swat"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:5,crimeScoreThreshold:1600,maxPoliceCars:5,cooldownSec:0,deployVehicles:["agent_car"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0},{level:6,crimeScoreThreshold:2400,maxPoliceCars:6,cooldownSec:0,deployVehicles:["land_roamer","apc","tank","armed_land_roamer"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0}],Ro=[{id:"shibuya",name:"渋谷スクランブル・アリーナ",description:"密集商業ビルと交差点での乱戦向き（1〜6人）",width:96,height:96,seed:101,hasCircularTrain:!1},{id:"shinjuku",name:"新宿西口・歌舞伎町エリア",description:"高層ビル街とネオン路地裏の二面性（2〜6人）",width:112,height:112,seed:202,hasCircularTrain:!1},{id:"tokyo",name:"東京・皇居外苑エリア",description:"広い大通りとお濠を巡る高速チェイス（2〜6人）",width:128,height:96,seed:303,hasCircularTrain:!1},{id:"yamanote_full",name:"山手線 全域マップ",description:"環状列車が走るフルスケール都市（4〜6人/探索）",width:256,height:512,seed:404,hasCircularTrain:!0}],wt=["#38bdf8","#f43f5e","#22c55e","#facc15","#c084fc","#fb923c"];var Ce=(r=>(r[r.SIDEWALK=0]="SIDEWALK",r[r.ROAD=1]="ROAD",r[r.BUILDING=2]="BUILDING",r[r.PARK=3]="PARK",r[r.WATER=4]="WATER",r[r.RAIL=5]="RAIL",r[r.PAINT_SHOP=6]="PAINT_SHOP",r[r.CRUSHER=7]="CRUSHER",r))(Ce||{});const Po=1,Io=2,Do=4,Lo=8;function ex(r){let e=r>>>0;return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function tx(r){const e=Ro.find($=>$.id===r)??Ro[0],{width:t,height:n,seed:i,hasCircularTrain:s}=e,a=It.tileSizeMeters,l=ex(i),o=new Uint8Array(t*n),c=new Uint8Array(t*n),h=new Uint8Array(t*n),d=($,N)=>N*t+$,u=14,f=($,N)=>{if($<=2||$>=N-3)return!1;const V=($-4)%u;return V===0||V===1},x=($,N)=>{if($<=1||$>=N-2)return!1;const V=($-4)%u;return V===u-1||V===2};for(let $=0;$<n;$++)for(let N=0;N<t;N++){const V=d(N,$),Z=N>=3&&$>=3&&N<t-3&&$<n-3,j=Z&&f(N,t),oe=Z&&f($,n);if(j||oe)o[V]=1,c[V]=0;else if(x(N,t)||x($,n)||N<=3||$<=3||N>=t-4||$>=n-4)o[V]=0,c[V]=0;else{const le=Math.floor((N-4)/u),ye=Math.floor(($-4)/u);if((le+ye*3)%7===0)o[V]=3,c[V]=0;else{const Ee=(N-4)%u,Le=($-4)%u;if(Ee>=6&&Ee<=8&&Le>=6&&Le<=8&&l()<.5)o[V]=0,c[V]=0;else{o[V]=2;const F=r==="shinjuku"?4+Math.floor(l()*6):2+Math.floor(l()*5);c[V]=F}}}}if(r==="tokyo"){const $=Math.floor(t/2),N=Math.floor(n/2);for(let V=N-10;V<=N+10;V++)for(let Z=$-14;Z<=$+14;Z++){const j=d(Z,V);if(o[j]===1)continue;const oe=Math.abs(Z-$),le=Math.abs(V-N);oe>=10||le>=7?(o[j]=4,c[j]=0):(o[j]=3,c[j]=0)}}const g=[];if(s){for(let N=2;N<t-2;N++)o[d(N,2)]=5,o[d(N,n-1-2)]=5;for(let N=2;N<n-2;N++)o[d(2,N)]=5,o[d(t-1-2,N)]=5;g.push({x:(2+.5)*a,y:(2+.5)*a},{x:(t-2-.5)*a,y:(2+.5)*a},{x:(t-2-.5)*a,y:(n-2-.5)*a},{x:(2+.5)*a,y:(n-2-.5)*a})}const m=new Uint8Array(t*n),p=new Uint8Array(t*n),S=new Uint8Array(t*n),y=[];for(let $=1;$<n-1;$++)for(let N=1;N<t-1;N++){const V=d(N,$);if(o[V]!==1)continue;let Z=0;o[d(N,$-1)]===1&&(Z|=1),o[d(N+1,$)]===1&&(Z|=2),o[d(N,$+1)]===1&&(Z|=4),o[d(N-1,$)]===1&&(Z|=8),h[V]=Z;const j=f(N,t),oe=f($,n),le=(N-4)%u,ye=($-4)%u;let Te=0;if(j&&(le===0&&Z&1&&(Te|=Po),le===1&&Z&4&&(Te|=Do)),oe&&(ye===0&&Z&8&&(Te|=Lo),ye===1&&Z&2&&(Te|=Io)),Te===0&&(Z&1&&(Te|=Po),Z&2&&(Te|=Io),Z&4&&(Te|=Do),Z&8&&(Te|=Lo)),m[V]=Te,j&&oe&&le===0&&ye===0){const Ee=(N+1)*a,Le=($+1)*a;$-1>=0&&o[d(N,$-1)]===1&&(p[d(N,$-1)]=1),N+2<t&&o[d(N+2,$)]===1&&(p[d(N+2,$)]=1),$+2<n&&o[d(N+1,$+2)]===1&&(p[d(N+1,$+2)]=1),N-1>=0&&o[d(N-1,$+1)]===1&&(p[d(N-1,$+1)]=1),((N+$)/u%2===0||y.length<4)&&y.push({id:`tl_${N}_${$}`,x:Ee,y:Le,radius:a*2.5,cycleSec:12,phaseOffsetSec:(N+$)%3*2})}}const M=[],I=Math.min(t-6,20),w=Math.min(n-6,20);for(let $=0;$<2;$++)for(let N=0;N<2;N++){const V=d(I+N,w+$);o[V]=6,c[V]=0}M.push({x:(I+1)*a,y:(w+1)*a});const b=[],T=Math.min(t-6,34),v=Math.min(n-6,20);for(let $=0;$<2;$++)for(let N=0;N<2;N++){const V=d(T+N,v+$);o[V]=7,c[V]=0}b.push({x:(T+1)*a,y:(v+1)*a});const _=[],E=[],R=[],P=["pistol","smg","shotgun","dual_pistol","flamethrower","rocket","grenade","molotov"];let L=0;for(let $=6;$<n-6;$+=u)for(let N=6;N<t-6;N+=u){(o[d(N,$)]===0||o[d(N,$)]===3)&&_.push({x:(N+.5)*a,y:($+.5)*a});const V=N-2,Z=$-2;if(V>4&&Z>4&&o[d(V,Z)]===1&&E.push({x:(V+.5)*a,y:(Z+.5)*a,angle:l()<.5?0:Math.PI/2}),L%2===0){const j=P[L/2%P.length];R.push({id:`pk_${L}`,x:(N+1.5)*a,y:($+.5)*a,kind:"weapon",weaponId:j})}else{const j=L%6===1?"armor":L%6===3?"health":"powerup";R.push({id:`pk_${L}`,x:(N+1.5)*a,y:($+.5)*a,kind:j,powerupType:j==="powerup"?"invuln":void 0})}L++}if(_.length<6)for(let $=0;$<6;$++)_.push({x:(5+$*4)*a,y:5*a});const k=t*a,O=n*a,W=k/2,B=O/2,te=[{id:"zone_nw",name:"商業・繁華街北西",rect:{x:0,y:0,w:W,h:B},car_density:650,good_car_ratio:350,bad_car_ratio:400,police_car_ratio:100,gang_car_ratio:100,carthief_ratio:50,ped_density:600,mugger_ratio:50,elvis_ratio:20,gang_char_ratio:100,police_ped_ratio:80,gangId:"gang_alpha"},{id:"zone_ne",name:"オフィス・高級街北東",rect:{x:W,y:0,w:W,h:B},car_density:700,good_car_ratio:500,bad_car_ratio:300,police_car_ratio:120,gang_car_ratio:30,carthief_ratio:50,ped_density:500,mugger_ratio:30,elvis_ratio:30,gang_char_ratio:50,police_ped_ratio:120},{id:"zone_sw",name:"下町・工業南西",rect:{x:0,y:B,w:W,h:B},car_density:550,good_car_ratio:150,bad_car_ratio:550,police_car_ratio:60,gang_car_ratio:160,carthief_ratio:80,ped_density:550,mugger_ratio:100,elvis_ratio:20,gang_char_ratio:180,police_ped_ratio:50,gangId:"gang_beta"},{id:"zone_se",name:"歓楽・湾岸南東",rect:{x:W,y:B,w:W,h:B},car_density:600,good_car_ratio:300,bad_car_ratio:400,police_car_ratio:80,gang_car_ratio:140,carthief_ratio:80,ped_density:650,mugger_ratio:80,elvis_ratio:40,gang_char_ratio:140,police_ped_ratio:60,gangId:"gang_gamma"}],ie=[{id:"fac_police_1",kind:"police_station",x:k*.25,y:O*.25,radius:40},{id:"fac_fire_1",kind:"fire_station",x:k*.75,y:O*.25,radius:40},{id:"fac_hospital_1",kind:"hospital",x:k*.25,y:O*.75,radius:40},{id:"fac_church_1",kind:"church",x:k*.5,y:O*.5,radius:24}];for(let $=0;$<Math.min(4,y.length);$++){const N=y[$];ie.push({id:`fac_bus_${$}`,kind:"bus_stop",x:N.x+a*2,y:N.y,radius:24})}const ae=[{id:"gang_alpha",name:"ザイバツ・コーポレーション",rect:{x:0,y:0,w:W,h:B},colorHex:9647082,hostileGangIds:["gang_beta"],weapons:{basic:"pistol",angry:"smg",hate:"rocket"}},{id:"gang_beta",name:"ヤクザ・シンジケート",rect:{x:0,y:B,w:W,h:B},colorHex:2450411,hostileGangIds:["gang_alpha","gang_gamma"],weapons:{basic:"pistol",angry:"shotgun",hate:"flamethrower"}},{id:"gang_gamma",name:"ルーニー・ギャング",rect:{x:W,y:B,w:W,h:B},colorHex:1483594,hostileGangIds:["gang_beta"],weapons:{basic:"pistol",angry:"dual_pistol",hate:"molotov"}}],ve=[];if(s&&g.length>=4){const N=[[2,2],[t-1-2,2],[t-1-2,n-1-2],[2,n-1-2]];for(const[oe,le]of N)for(let ye=-1;ye<=1;ye++)for(let Te=-1;Te<=1;Te++){const Ee=oe+Te,Le=le+ye;Ee>=0&&Le>=0&&Ee<t&&Le<n&&(S[d(Ee,Le)]=1)}const V=(2+.5)*a,Z=k*.5;ve.push({id:"station_north",name:"池袋駅",entry:{x:Z-36,y:V-6,w:20,h:12},stop:{x:Z-4,y:V-6,w:8,h:12},platform:{x:Z-12,y:V-8,w:24,h:16},exit:{x:Z+16,y:V-6,w:20,h:12}});const j=(n-2-.5)*a;ve.push({id:"station_south",name:"品川駅",entry:{x:Z+16,y:j-6,w:20,h:12},stop:{x:Z-4,y:j-6,w:8,h:12},platform:{x:Z-12,y:j-8,w:24,h:16},exit:{x:Z-36,y:j-6,w:20,h:12}})}return{id:r,width:t,height:n,tileSize:a,tiles:o,heights:c,roadMask:h,roadArrows:m,stopLines:p,tunnelBlockers:S,spawnPoints:_,vehicleSpawns:E,pickupSpawns:R,paintShops:M,crushers:b,trainLoopWaypoints:g,mapZones:te,facilityZones:ie,trafficLightZones:y,gangZones:ae,trainStations:ve}}var Ne=(r=>(r[r.NONE=0]="NONE",r[r.FIRE=1]="FIRE",r[r.ENTER_EXIT=2]="ENTER_EXIT",r[r.SPECIAL=4]="SPECIAL",r[r.NEXT_WEAPON=8]="NEXT_WEAPON",r[r.PREV_WEAPON=16]="PREV_WEAPON",r[r.SPRINT=32]="SPRINT",r[r.RADIO=64]="RADIO",r[r.JUMP_HANDBRAKE=128]="JUMP_HANDBRAKE",r[r.CAMERA_PAN=256]="CAMERA_PAN",r[r.TANK_MODE=512]="TANK_MODE",r[r.WEAPON_1=1024]="WEAPON_1",r[r.WEAPON_2=2048]="WEAPON_2",r[r.WEAPON_3=4096]="WEAPON_3",r))(Ne||{});const jc={type1:{up:["ArrowUp"],down:["ArrowDown"],left:["ArrowLeft"],right:["ArrowRight"],fire:["ControlLeft","ControlRight"],enterExit:["Enter"],jumpHandbrake:["Space"],prevWeapon:["KeyZ"],nextWeapon:["KeyX"],special:["Tab"],cameraPan:["AltLeft","AltRight"],sprint:["ShiftLeft","ShiftRight"],radio:["KeyR"],isTank:!0},type2:{up:["KeyU"],down:["KeyI"],left:["KeyZ"],right:["KeyX"],fire:["Space"],enterExit:["KeyW"],jumpHandbrake:["KeyP"],prevWeapon:["ShiftLeft"],nextWeapon:["Tab"],special:["KeyS"],cameraPan:["KeyA"],sprint:[],radio:["KeyR"],isTank:!0},wasd_direct:{up:["KeyW","ArrowUp"],down:["KeyS","ArrowDown"],left:["KeyA","ArrowLeft"],right:["KeyD","ArrowRight"],fire:["Space","ControlLeft","KeyJ"],enterExit:["KeyF","Enter"],jumpHandbrake:["KeyC"],prevWeapon:["KeyZ"],nextWeapon:["KeyQ","KeyX"],special:["KeyH","KeyE","Tab"],cameraPan:["AltLeft"],sprint:["ShiftLeft","ShiftRight"],radio:["KeyR"],isTank:!1}},ir=.15;class nx{preset="type1";pressedKeys=new Set;touchMoveX=0;touchMoveY=0;touchPedalY=0;touchActions=0;oneShotActions=0;aimAngle=0;hasExplicitAim=!1;seq=0;setPreset(e){this.preset=e in jc?e:"type1"}getPreset(){return this.preset}handleKeyDown(e){this.pressedKeys.add(e)}handleKeyUp(e){this.pressedKeys.delete(e)}setMouseAim(e){this.aimAngle=e,this.hasExplicitAim=!0}setTouchStick(e,t){const n=Math.hypot(e,t);if(n<ir){this.touchMoveX=0,this.touchMoveY=0;return}const s=(Math.min(1,n)-ir)/(1-ir);this.touchMoveX=e/n*s,this.touchMoveY=t/n*s}setTouchPedal(e){this.touchPedalY=Math.max(-1,Math.min(1,e))}setTouchAction(e,t){t?this.touchActions|=e:this.touchActions&=~e}triggerOneShotAction(e){this.oneShotActions|=e}clearAll(){this.pressedKeys.clear(),this.touchMoveX=0,this.touchMoveY=0,this.touchPedalY=0,this.touchActions=0,this.oneShotActions=0}anyPressed(e){return e.some(t=>this.pressedKeys.has(t))}sampleState(){const e=jc[this.preset];let t=0,n=0;if(this.anyPressed(e.left)&&(t-=1),this.anyPressed(e.right)&&(t+=1),this.anyPressed(e.up)&&(n-=1),this.anyPressed(e.down)&&(n+=1),!e.isTank&&t!==0&&n!==0){const d=Math.SQRT1_2;t*=d,n*=d}let i=0,s=0,a=0;if(typeof navigator<"u"&&typeof navigator.getGamepads=="function"){const u=navigator.getGamepads()[0];if(u){const f=u.axes[0]??0,x=u.axes[1]??0;Math.hypot(f,x)>ir&&(i=f,s=x),(u.buttons[0]?.pressed||u.buttons[7]?.pressed)&&(a|=1),u.buttons[3]?.pressed&&(a|=2),u.buttons[2]?.pressed&&(a|=4),(u.buttons[1]?.pressed||u.buttons[5]?.pressed)&&(a|=128),u.buttons[4]?.pressed&&(a|=8)}}const l=Math.abs(this.touchMoveX)>0||Math.abs(this.touchMoveY)>0,o=Math.max(-1,Math.min(1,t+this.touchMoveX+i)),c=Math.max(-1,Math.min(1,n+this.touchMoveY+this.touchPedalY+s));(!e.isTank||l)&&!this.hasExplicitAim&&(Math.abs(o)>.05||Math.abs(c)>.05)&&(this.aimAngle=Math.atan2(c,o));let h=this.touchActions|this.oneShotActions|a;return e.isTank&&!l&&(h|=512),this.anyPressed(e.fire)&&(h|=1),this.anyPressed(e.enterExit)&&(h|=2),this.anyPressed(e.jumpHandbrake)&&(h|=128),this.anyPressed(e.prevWeapon)&&(h|=16),this.anyPressed(e.nextWeapon)&&(h|=8),this.anyPressed(e.special)&&(h|=4),this.anyPressed(e.cameraPan)&&(h|=256),this.anyPressed(e.sprint)&&(h|=32),this.anyPressed(e.radio)&&(h|=64),this.pressedKeys.has("Digit1")&&(h|=1024),this.pressedKeys.has("Digit2")&&(h|=2048),this.pressedKeys.has("Digit3")&&(h|=4096),this.oneShotActions=0,this.seq+=1,{seq:this.seq,moveX:o,moveY:c,aimAngle:this.aimAngle,actions:h}}}var ot=(r=>(r.VEHICLE_RAM="vehicle_ram",r.WEAPON="weapon",r.CAR_BOMB="car_bomb",r.SUICIDE_OR_COP="suicide_or_cop",r))(ot||{});class ix{config;combatants;killFeed=[];killsMatrix={};elapsedSec=0;finished=!1;winner=null;constructor(e,t){this.config=e,this.combatants=t;for(const n of t)this.killsMatrix[n.id]={};this.config.mode==="tag"&&this.combatants.length>=2&&(this.combatants.forEach(n=>{n.isTagTarget=!1}),this.combatants[0].isTagTarget=!0)}tick(e){if(!this.finished){if(this.elapsedSec+=e,this.config.mode==="tag"){const t=this.combatants.find(n=>n.isTagTarget);t&&(t.tagTimeSec+=e)}this.config.timeLimitSec>0&&this.elapsedSec>=this.config.timeLimitSec&&this.finishMatch()}}addActionPoints(e,t){if(this.finished||t<=0)return;const n=this.combatants.find(i=>i.id===e);n&&(n.score+=t,this.checkTargetWin(n))}recordKill(e,t,n){if(this.finished)return;const i=this.combatants.find(l=>l.id===t);if(!i)return;if(i.deaths+=1,!e||e===t||n==="suicide_or_cop"){if(i.kills-=1,this.pushFeed(`${i.name} committed suicide`),this.config.mode==="tag"&&i.isTagTarget&&this.combatants.length>=2){i.isTagTarget=!1;const l=this.combatants.find(o=>o.id!==i.id)??this.combatants[0];l.isTagTarget=!0}return}const s=this.combatants.find(l=>l.id===e);if(!s)return;s.kills+=1,this.killsMatrix[s.id]||(this.killsMatrix[s.id]={}),this.killsMatrix[s.id][i.id]=(this.killsMatrix[s.id][i.id]??0)+1;let a=2e3;n==="vehicle_ram"&&(a=1e3),n==="car_bomb"&&(a=3e3),s.score+=a,this.pushFeed(`${s.name} wasted ${i.name}`),this.config.mode==="tag"&&i.isTagTarget&&(i.isTagTarget=!1,s.isTagTarget=!0,this.pushFeed(`${s.name} が新たなターゲット！`)),this.checkTargetWin(s)}checkTargetWin(e){this.config.targetValue<=0||(this.config.mode==="frag"&&e.kills>=this.config.targetValue?(this.finished=!0,this.winner=e):this.config.mode==="points"&&e.score>=this.config.targetValue&&(this.finished=!0,this.winner=e))}forceFinish(){this.finished||this.finishMatch()}finishMatch(){this.finished=!0;const e=this.getRankedCombatants();this.winner=e[0]??null}getRankedCombatants(){return[...this.combatants].sort((e,t)=>this.config.mode==="frag"?t.kills-e.kills||t.score-e.score:this.config.mode==="tag"?t.tagTimeSec-e.tagTimeSec||t.score-e.score:t.score-e.score||t.kills-e.kills)}isFinished(){return this.finished}getWinner(){return this.winner}getRemainingSec(){return this.config.timeLimitSec<=0?null:Math.max(0,this.config.timeLimitSec-this.elapsedSec)}pushFeed(e){this.killFeed.unshift({timeSec:this.elapsedSec,message:e}),this.killFeed.length>5&&this.killFeed.pop()}}const sx=[{bit:Io,angle:0},{bit:Do,angle:Math.PI/2},{bit:Lo,angle:Math.PI},{bit:Po,angle:-Math.PI/2}];function Ht(r,e){return Math.atan2(Math.sin(r-e),Math.cos(r-e))}function sr(r,e,t,n){const i=[];for(const h of sx)(r&h.bit)!==0&&i.push(h.angle);if(i.length===0)return e;if(i.length===1)return i[0];let s=i[0],a=1/0;for(const h of i){const d=Math.abs(Ht(h,e));d<a&&(a=d,s=h)}if(!t)return s;const l=i.filter(h=>Math.abs(Ht(h,e))<Math.PI*.75),c=(l.length>0?l:i).filter(h=>Math.abs(Ht(h,s))>.1);if(n>=.6&&c.length>0){const h=Math.min(c.length-1,Math.floor((n-.6)/.4*c.length));return c[h]}return s}function No(r,e,t){const n=Math.max(2,r.cycleSec),s=((e-r.phaseOffsetSec)%n+n)%n<n*.5;return Math.abs(Math.cos(t))>=Math.abs(Math.sin(t))===s?"green":"red"}function mr(r,e,t){for(const n of r.trafficLightZones)if(Math.hypot(n.x-e,n.y-t)<=n.radius)return n;return null}function rx(r,e,t,n,i,s,a){if(s)return!1;const l=Math.floor(e/r.tileSize),o=Math.floor(t/r.tileSize);if(l>=0&&o>=0&&l<r.width&&o<r.height){const h=o*r.width+l;if(!a&&r.stopLines[h]>0)return!0}const c=mr(r,e,t);return!!(c&&No(c,i,n)==="red")}function ax(r,e,t,n){if(n)return!1;const i=Math.floor(e/r.tileSize),s=Math.floor(t/r.tileSize);return i<0||s<0||i>=r.width||s>=r.height?!0:r.tiles[s*r.width+i]===Ce.SIDEWALK}function Zc(r,e,t,n){if(n==="train")return!1;const i=Math.floor(e/r.tileSize),s=Math.floor(t/r.tileSize);return i<0||s<0||i>=r.width||s>=r.height?!1:r.tunnelBlockers[s*r.width+i]>0}const Jc=18,Qc=24,ox=140,lx=85,eh=140,cx=24,hx=140,dx=30,ux=50,fx=30,px=5.5,Da=9.5,th=100,cs=5,mx=.6,gx=4,rr=30,xx=72,vx=58,ar=2,yx=20;class _x{constructor(e){this.world=e}pedestrians=[];policeSpottingPlayer=new Map;gangRespect=new Map;seq=1;spawnTimer=0;spawnCycleCount=0;busSpawnTimer=0;emergencyCooldown=0;roadblockSpawnedForLevel=new Map;spawnPedestrian(e,t,n,i,s="fist"){const a=this.seq++,l={id:`ped_${a}`,numericId:3e4+a%29e3,role:e,state:"walk",x:t,y:n,vx:0,vy:0,angle:a*.7%(Math.PI*2),hp:e==="swat_trooper"||e==="soldier"?120:60,maxHp:e==="swat_trooper"||e==="soldier"?120:60,alive:!0,downed:!1,timer:0,weaponId:s,fireCooldown:0,gangId:i};return this.pedestrians.push(l),l}damagePedestrian(e,t,n=null){if(!(!e.alive||e.state==="dead"))if(e.hp=Math.max(0,e.hp-t),e.hp<=0){if(this.killPedestrian(e),n&&this.world.players.has(n)&&this.world.rules.config.copsEnabled){let i=dn.civilianKill;e.role==="cop"?i=dn.copKill:e.role==="swat_trooper"?i=dn.swatKill:e.role==="agent"?i=dn.agentKill:e.role==="soldier"&&(i=dn.militaryKill),this.world.addCrimeScore(n,i)}}else n&&e.state!=="combat"&&(e.role==="cop"||e.role==="swat_trooper"||e.role==="agent"||e.role==="soldier"||e.role==="gang_member")&&(e.state="retaliate",e.targetId=n)}killPedestrian(e,t=yx){e.state!=="dead"&&(e.hp=0,e.alive=!1,e.downed=!0,e.state="dead",e.vx=0,e.vy=0,e.timer=t)}getRespect(e,t){return this.gangRespect.get(`${e}:${t}`)??0}setRespect(e,t,n){this.gangRespect.set(`${e}:${t}`,Math.max(-100,Math.min(100,n)))}getMapZoneAt(e,t){for(const n of this.world.map.mapZones)if(e>=n.rect.x&&e<n.rect.x+n.rect.w&&t>=n.rect.y&&t<n.rect.y+n.rect.h)return n;return this.world.map.mapZones[0]??null}getGangZoneAt(e,t){for(const n of this.world.map.gangZones)if(e>=n.rect.x&&e<n.rect.x+n.rect.w&&t>=n.rect.y&&t<n.rect.y+n.rect.h)return n;return null}pickCategoryForZone(e,t){if(!e)return"sedan";const n=e.good_car_ratio+e.bad_car_ratio+e.police_car_ratio+e.gang_car_ratio;if(n<=0)return"sedan";let i=t%1*n;if(i<e.good_car_ratio)return t*10%2<1?"sports":"taxi";if(i-=e.good_car_ratio,i<e.bad_car_ratio){const s=["compact","sedan","truck","tv_van"];return s[Math.floor(t*100%s.length)]}return i-=e.bad_car_ratio,i<e.police_car_ratio?"police":"gang_car"}getSpawnAttemptsForCycle(e,t,n){const i=Math.max(0,Math.min(1e3,e));if(i===0)return 0;const s=i*t/1e3;return Math.floor((n+1)*s)-Math.floor(n*s)}pickPedRoleForZone(e,t){if(!e)return"civilian";const n=Math.max(0,e.mugger_ratio),i=Math.max(0,e.carthief_ratio),s=Math.max(0,e.elvis_ratio),a=Math.max(0,e.gang_char_ratio),l=Math.max(0,e.police_ped_ratio),o=n+i+s+a+l,c=Math.max(1e3,o);let d=(t%1+1)%1*c;return d<n?"mugger":(d-=n,d<i?"car_thief":(d-=i,d<s?"elvis":(d-=s,d<a?"gang_member":(d-=a,d<l?"cop":"civilian"))))}spawnNpcVehicle(e,t,n,i,s){const a=s==="police"||s==="swat"||s==="agent"||s==="military"||e==="police"||e==="swat"||e==="agent_car",l=this.world.spawnVehicle(e,t,n,i,a);l.isNpc=!0,l.aiControlMode=a?"physics":"dummy",l.driverId=`npc_${l.id}`;let o=s??"civilian";s||(e==="police"?o="police":e==="swat"?o="swat":e==="agent_car"?o="agent":e==="ambulance"?o="paramedic":e==="firetruck"?o="firefighter":e==="bus"?o="bus_driver":e==="taxi"?o="taxi_driver":e==="tv_van"?o="tv_crew":e==="gang_car"?o="gang":(e==="tank"||e==="apc"||e==="land_roamer"||e==="armed_land_roamer")&&(o="civilian"));const c=e==="gang_car"?this.getGangZoneAt(t,n):null;return l.gangId=c?.id,l.aiDriver={role:o,state:a?"pursuing":"patrol",aggression:a,maxDriveSpeed:null,stayInCar:!1,useCarWeapon:!1,isAggressivePersonality:this.seq%5===0,isDummyTraffic:!a,gangId:c?.id,targetEntityId:null,stateTimer:0,stopLineCooldown:0,lastTileKey:"",threatSearch:e==="gang_car"?"line_of_sight":"none",threatReaction:e==="gang_car"?"attack":"none",crewDeployed:!1,missionOrder:null,blockedTime:0,avoidanceMode:"none",avoidanceTimer:0,avoidanceDir:1},(e==="ambulance"||e==="firetruck")&&(l.sirenActive=!0,l.aiDriver.aggression=!0,l.aiControlMode="physics"),this.seq++,l}getEffectiveMaxSpeed(e){const t=ct[e.category];let n=t.maxSpeed;return e.isNpc&&e.aiDriver&&(t.aiMaxSpeed!==void 0&&(n=t.aiMaxSpeed),e.aiDriver.maxDriveSpeed!==null&&(n=Math.min(n,e.aiDriver.maxDriveSpeed)),!e.aiDriver.aggression&&e.aiDriver.state==="patrol"&&(n=Math.min(n,14))),n}notifyDangerEvent(e,t,n,i){const s=n==="explosion"?32:22;for(const a of this.world.vehicles.values())!a.isNpc||a.exploded||!a.aiDriver||!a.driverId||a.aiDriver.stayInCar||Math.hypot(a.x-e,a.y-t)>s||(a.aiDriver.role==="gang"?(a.aiControlMode="physics",this.ejectDriverAsPedestrian(a,"combat",i??null)):(a.aiDriver.role==="civilian"||a.aiDriver.role==="taxi_driver"||a.aiDriver.role==="tv_crew"||a.aiDriver.role==="bus_driver")&&(a.aiControlMode="physics",a.aiDriver.aggression=!0,this.seq++%2===0?(a.aiDriver.state="panic_drive",a.aiDriver.stateTimer=5):this.ejectDriverAsPedestrian(a,"flee",i??null)));(n==="explosion"||n==="fire")&&this.emergencyCooldown<=0&&(this.dispatchEmergencyVehicle("firetruck",e,t),this.emergencyCooldown=4)}handleCarjack(e,t){if(!e.aiDriver)return;const n=e.aiDriver.isAggressivePersonality||e.aiDriver.role==="gang",i=this.ejectDriverAsPedestrian(e,"knockdown",t);i&&(i.timer=.8,i.state="knockdown",i.targetId=n?t:null,i.fleeOriginX=e.x,i.fleeOriginY=e.y),e.isNpc=!1,e.aiDriver=void 0,e.aiControlMode="physics",e.honking=!1}ejectDriverAsPedestrian(e,t,n){if(!e.driverId)return null;const i=e.aiDriver?.role??"civilian",s=i==="gang"?"gang_member":i==="police"?"cop":i==="swat"?"swat_trooper":i==="agent"?"agent":i==="military"?"soldier":i==="paramedic"?"paramedic":i==="firefighter"?"firefighter":"civilian",a=e.x+Math.cos(e.angle+Math.PI/2)*2,l=e.y+Math.sin(e.angle+Math.PI/2)*2,o=this.seq++,c={id:`driver_${e.id}_${o}`,numericId:3e4+o%29e3,role:s,state:t,x:a,y:l,vx:0,vy:0,angle:e.angle+Math.PI/2,hp:60,maxHp:60,alive:!0,downed:!1,timer:t==="flee"?6:4,weaponId:s==="gang_member"?"pistol":"fist",fireCooldown:0,gangId:e.gangId,sourceVehicleId:e.id,targetId:n,fleeOriginX:e.x,fleeOriginY:e.y};return this.pedestrians.push(c),e.driverId=null,e.isNpc=!1,c}step(e){this.spawnTimer-=e,this.busSpawnTimer-=e,this.emergencyCooldown>0&&(this.emergencyCooldown-=e),this.manageTrafficPopulation(),this.busSpawnTimer<=0&&(this.busSpawnTimer=3,this.trySpawnBusNearBusStop());for(const t of this.world.vehicles.values())!t.isNpc||t.exploded||!t.aiDriver||this.updateNpcVehicle(t,e);this.updateSpecialVehicleFeatures(e),this.updatePedestrians(e),this.checkVehiclePedestrianCollisions()}checkVehiclePedestrianCollisions(){for(const e of this.pedestrians)if(e.alive)for(const t of this.world.vehicles.values()){if(t.exploded||t.category==="train"||e.sourceVehicleId===t.id)continue;const n=ln(e.x,e.y,.4,t);if(!n.hit)continue;const i=e.x+n.nx*n.penetration,s=e.y+n.ny*n.penetration;if(this.world.isPointBlocked(i,s,.4)||(e.x=i,e.y=s),(e.vehicleRamCooldown??0)>0)continue;const a=td(t,n.damageNx,n.damageNy,e.downed);if(a<=0)continue;e.vehicleRamCooldown=.45;const l=e.x+n.nx*.5,o=e.y+n.ny*.5;this.world.isPointBlocked(l,o,.4)||(e.x=l,e.y=o),t.tireCoat=2,this.damagePedestrian(e,a,t.driverId),e.hp<=0&&this.emergencyCooldown<=0&&!this.hasActiveAmbulanceResponseAt(e.x,e.y)&&(this.dispatchEmergencyVehicle("ambulance",e.x,e.y),this.emergencyCooldown=4)}}manageTrafficPopulation(){const e=Array.from(this.world.players.values()).filter(g=>g.alive);if(e.length===0)return;for(const[g,m]of this.world.vehicles.entries()){if(!m.isNpc||m.aiDriver?.state==="responding_emergency")continue;const p=Math.min(...e.map(y=>Math.hypot(y.x-m.x,y.y-m.y)));m.isPoliceNpc||m.aiDriver?.role==="police"||m.aiDriver?.role==="swat"||m.aiDriver?.role==="agent"||m.aiDriver?.role==="military"?p>=eh&&this.isOutsideAllPlayersVisibility(m.x,m.y)&&this.world.vehicles.delete(g):!m.isRoadblock&&p>ox&&this.world.vehicles.delete(g)}if(this.spawnTimer>0)return;this.spawnTimer=.6;const t=this.spawnCycleCount++,n=e[this.seq%e.length],i=this.getMapZoneAt(n.x,n.y),s=this.world.map,a=Math.max(0,...e.map(g=>g.wantedLevel)),l=i?i.car_density:500,o=this.getSpawnAttemptsForCycle(l,2,t),c=l<=0?0:Math.max(1,Math.round(Jc*(l/1e3)));let h=Array.from(this.world.vehicles.values()).filter(g=>g.isNpc&&!g.exploded&&!g.isPoliceNpc).length;for(let g=0;g<o&&h<Jc&&h<c;g++)for(let m=0;m<8;m++){const p=this.seq+g*17+m,S=p*1.618%(Math.PI*2),y=rr+(p*13+m*7)%(xx-rr),M=n.x+Math.cos(S)*y,I=n.y+Math.sin(S)*y,w=Math.floor(M/s.tileSize),b=Math.floor(I/s.tileSize);if(w<3||b<3||w>=s.width-3||b>=s.height-3)continue;const T=b*s.width+w;if(s.tiles[T]!==Ce.ROAD||s.tunnelBlockers[T]>0)continue;const v=s.roadArrows[T],_=sr(v,0,!1,.2),E=(w+.5)*s.tileSize,R=(b+.5)*s.tileSize;if(!this.isOutsideAllPlayersVisibility(E,R))continue;let P=this.pickCategoryForZone(i,(p+1)*.37%1);P==="police"&&a>=5&&(P=a===5?"agent_car":"sedan"),this.spawnNpcVehicle(P,E,R,_),h++;break}const d=i?i.ped_density:500,u=this.getSpawnAttemptsForCycle(d,3,t),f=d<=0?0:Math.max(1,Math.round(Qc*(d/1e3)));let x=this.pedestrians.filter(g=>g.alive).length;for(let g=0;g<u&&x<Qc&&x<f;g++)for(let m=0;m<16;m++){const p=this.seq+g*23+m+5,S=p*2.399%(Math.PI*2),y=rr+(p*11+m*5)%(vx-rr),M=n.x+Math.cos(S)*y,I=n.y+Math.sin(S)*y,w=Math.floor(M/s.tileSize),b=Math.floor(I/s.tileSize);if(w<3||b<3||w>=s.width-3||b>=s.height-3)continue;const T=b*s.width+w;if(s.tiles[T]!==Ce.SIDEWALK&&s.tiles[T]!==Ce.PARK)continue;const v=(w+.5)*s.tileSize,_=(b+.5)*s.tileSize;if(!this.isOutsideAllPlayersVisibility(v,_))continue;const E=this.pickPedRoleForZone(i,p*.29%1),R=E==="gang_member"?this.getGangZoneAt(v,_):null,P=E==="cop"||E==="gang_member"?"pistol":"fist",L=this.spawnPedestrian(E,v,_,R?.id??i?.gangId,P);L.angle=this.pickSidewalkWalkAngle(w,b,p),x++;break}}isOutsideAllPlayersVisibility(e,t){return this.world.isOutsideAllPlayersVisibility(e,t)}trySpawnBusNearBusStop(){const e=Array.from(this.world.players.values()).filter(n=>n.alive);if(!(Array.from(this.world.vehicles.values()).filter(n=>n.category==="bus"&&!n.exploded).length>=2))for(const n of this.world.map.facilityZones){if(n.kind!=="bus_stop"||!e.some(l=>Math.hypot(l.x-n.x,l.y-n.y)<55))continue;const s=Math.floor(n.x/this.world.map.tileSize),a=Math.floor(n.y/this.world.map.tileSize);for(let l=1;l<=10;l++)for(let o=-l;o<=l;o++)for(let c=-l;c<=l;c++){if(Math.abs(c)!==l&&Math.abs(o)!==l)continue;const h=s+c,d=a+o;if(h<=2||d<=2||h>=this.world.map.width-2||d>=this.world.map.height-2)continue;const u=d*this.world.map.width+h;if(this.world.map.tiles[u]===Ce.ROAD&&this.world.map.tunnelBlockers[u]===0){const f=(h+.5)*this.world.map.tileSize,x=(d+.5)*this.world.map.tileSize;if(!this.isOutsideAllPlayersVisibility(f,x))continue;const g=sr(this.world.map.roadArrows[u],0,!1,.2);this.spawnNpcVehicle("bus",f,x,g,"bus_driver");return}}}}updateNpcVehicle(e,t){const n=e.aiDriver;if(n.stateTimer=Math.max(0,n.stateTimer-t),n.stopLineCooldown>0&&(n.stopLineCooldown=Math.max(0,n.stopLineCooldown-t)),e.isBurning&&!n.stayInCar){this.ejectDriverAsPedestrian(e,"flee",null);return}if(e.isPoliceNpc&&e.policeTargetId)return;if(n.state==="leaving_scene"){e.sirenActive=!1,e.braking=!1;const h=Array.from(this.world.players.values()).filter(S=>S.alive);if(h.length===0){this.world.vehicles.delete(e.id);return}let d=h[0],u=Math.hypot(d.x-e.x,d.y-e.y);for(let S=1;S<h.length;S++){const y=Math.hypot(h[S].x-e.x,h[S].y-e.y);y<u&&(u=y,d=h[S])}const f=this.world.map.width*this.world.map.tileSize,x=this.world.map.height*this.world.map.tileSize,g=e.x<4||e.y<4||e.x>f-4||e.y>x-4;if(u>hx||g){this.world.vehicles.delete(e.id);return}const m=Math.atan2(e.y-d.y,e.x-d.x),p=ct[e.category].maxSpeed*.85;this.tryObstacleAvoidance(e,t,p,null,!1)||this.steerTowards(e,m,p,t);return}if(n.state==="responding_emergency"&&n.targetX!==void 0&&n.targetY!==void 0){const h=Math.hypot(n.targetX-e.x,n.targetY-e.y),d=e.category==="ambulance"?px:5.5;let u=h<d||n.crewDeployed;if(!u&&e.category==="ambulance"&&(h<Da+3.5||(n.emergencyApproachTimer??0)>0)){n.emergencyApproachTimer=(n.emergencyApproachTimer??0)+t;const f=Math.atan2(n.targetY-e.y,n.targetX-e.x),x=this.isPathBlocked(e,f,3.6,null).blocked;if(h<Da&&x||n.emergencyApproachTimer>=1.8)u=!0;else if(h<Da){const g=Math.max(2,Math.min(8,(h-d)*1.5+2));this.steerTowards(e,f,g,t),e.braking=!0;return}}if(u){if(e.braking=!0,e.vx*=Math.max(0,1-12*t),e.vy*=Math.max(0,1-12*t),n.crewDeployed)this.pedestrians.filter(x=>x.alive&&x.sourceVehicleId===e.id&&(x.role==="paramedic"||x.role==="firefighter")).length===0&&(n.state="leaving_scene",e.sirenActive=!1,e.braking=!1);else if(n.crewDeployed=!0,e.category==="ambulance")for(let f=0;f<2;f++){const x=e.angle+(f===0?Math.PI/2:-Math.PI/2),g=this.spawnPedestrian("paramedic",e.x+Math.cos(x)*2,e.y+Math.sin(x)*2);g.state="reviving",g.timer=cs,g.sourceVehicleId=e.id,g.targetX=n.targetX,g.targetY=n.targetY}else if(e.category==="firetruck")for(let f=0;f<2;f++){const x=e.angle+(f===0?Math.PI/2:-Math.PI/2),g=this.spawnPedestrian("firefighter",e.x+Math.cos(x)*2,e.y+Math.sin(x)*2);g.state="firefighting",g.timer=gx,g.sourceVehicleId=e.id}return}}if(n.role==="gang"&&n.gangId){const h=this.world.map.gangZones.find(d=>d.id===n.gangId);if(h)for(const d of this.world.players.values()){if(!d.alive)continue;const u=this.getRespect(d.id,h.id);if(u<-20&&Math.hypot(d.x-e.x,d.y-e.y)<18){const f=u<=-75?h.weapons.hate:u<=-45?h.weapons.angry:h.weapons.basic;e.braking=!0,e.vx=0,e.vy=0;const x=this.ejectDriverAsPedestrian(e,"combat",d.id);x&&(x.weaponId=f,x.gangId=h.id);return}}}if(e.jammedAccelerator){const h=this.getEffectiveMaxSpeed(e);e.vx=Math.cos(e.angle)*h,e.vy=Math.sin(e.angle)*h,e.braking=!1,e.throttleActive=!0;return}if(n.state==="braking_stop"&&(e.isPoliceNpc&&!e.isRoadblock&&n.crewDeployed&&!e.policeTargetId&&(this.pedestrians.some(d=>d.alive&&d.sourceVehicleId===e.id&&(d.role==="cop"||d.role==="swat_trooper"||d.role==="agent"))||(n.crewDeployed=!1,n.state="patrol",n.targetEntityId=null,e.sirenActive=!1,e.braking=!1)),n.state==="braking_stop")){e.braking=!0,e.vx*=Math.max(0,1-12*t),e.vy*=Math.max(0,1-12*t),Math.hypot(e.vx,e.vy)<.3&&(e.vx=0,e.vy=0);return}if(!n.aggression&&e.category!=="ambulance"&&e.category!=="firetruck"&&!e.isPoliceNpc){let h=!1;for(const d of this.world.vehicles.values())if(!(d.id===e.id||d.exploded||!d.sirenActive)&&Math.hypot(d.x-e.x,d.y-e.y)<18){h=!0;break}if(h){n.state="yielding_to_siren",e.braking=!0,e.vx*=Math.max(0,1-5*t),e.vy*=Math.max(0,1-5*t);return}else n.state==="yielding_to_siren"&&(n.state="patrol")}e.honking=!1;const i=this.world.map,s=this.getEffectiveMaxSpeed(e),a=n.targetEntityId&&this.world.vehicles.has(n.targetEntityId)?n.targetEntityId:n.targetEntityId?this.world.players.get(n.targetEntityId)?.vehicleId??null:null;if(!(e.isPoliceNpc&&e.policeTargetId)&&this.tryObstacleAvoidance(e,t,s,a,!n.aggression)||(n.state==="blocked_honking"&&(n.state="patrol"),(n.roadAlignTimer??0)>0&&(n.roadAlignTimer=Math.max(0,(n.roadAlignTimer??0)-t),this.alignVehicleToNearestRoad(e,t,s))))return;if(n.missionOrder==="goto_area"&&n.targetX!==void 0&&n.targetY!==void 0){const h=n.targetX-e.x,d=n.targetY-e.y;if(Math.hypot(h,d)<4){e.braking=!0,e.vx*=.5,e.vy*=.5;return}const u=Math.atan2(d,h);this.steerTowards(e,u,s,t);return}if((n.missionOrder==="follow_car"||n.state==="pursuing")&&n.targetEntityId){const h=this.world.vehicles.get(n.targetEntityId),d=this.world.players.get(n.targetEntityId),u=h?.x??d?.x,f=h?.y??d?.y;if(u!==void 0&&f!==void 0){const x=Math.atan2(f-e.y,u-e.x);this.steerTowards(e,x,s,t);return}}const l=Math.floor(e.x/i.tileSize),o=Math.floor(e.y/i.tileSize),c=`${l},${o}`;if(l>=0&&o>=0&&l<i.width&&o<i.height){const h=o*i.width+l,d=n.stopLineCooldown>0||n.lastTileKey===c;if(rx(i,e.x,e.y,e.angle,this.world.elapsedSec,n.aggression,d)){i.stopLines[h]>0&&n.stopLineCooldown<=0&&n.lastTileKey!==c&&(n.stopLineCooldown=.8,n.lastTileKey=c),e.braking=!0,e.vx*=Math.max(0,1-6*t),e.vy*=Math.max(0,1-6*t);return}if(n.lastTileKey!==c){n.lastTileKey=c;const x=i.roadArrows[h];if(x>0){const g=mr(i,e.x,e.y),m=sr(x,e.angle,g!==null,(this.seq*37+l*13+o*7)%100/100);if(e.aiControlMode==="dummy")e.angle=m;else{this.steerTowards(e,m,s,t);return}}}const u=e.x+Math.cos(e.angle)*i.tileSize*.8,f=e.y+Math.sin(e.angle)*i.tileSize*.8;(ax(i,u,f,n.aggression)||Zc(i,u,f,e.category))&&(e.angle+=Math.PI*.5*t*2)}e.braking=!1,e.throttleActive=!0,e.vx=Math.cos(e.angle)*s,e.vy=Math.sin(e.angle)*s}updatePoliceAndMilitary(e){if(!this.world.rules.config.copsEnabled)return;for(const i of this.world.players.values()){if(!i.alive||i.wantedLevel<=0){this.policeSpottingPlayer.set(i.id,!1),this.roadblockSpawnedForLevel.delete(i.id);continue}const s=Ms[Math.min(Ms.length-1,i.wantedLevel-1)];if(s.replacesPolice)for(const[c,h]of this.world.vehicles.entries())h.isPoliceNpc&&!h.isRoadblock&&h.policeTargetId===i.id&&(s.deployVehicles.includes(h.category)||this.world.vehicles.delete(c));const a=Array.from(this.world.vehicles.values()).filter(c=>c.isPoliceNpc&&!c.isRoadblock&&!c.exploded&&c.policeTargetId===i.id),o=this.world.map.facilityZones.some(c=>c.kind==="police_station"&&Math.hypot(c.x-i.x,c.y-i.y)<=c.radius)?zn+2:zn+6;if(a.length<s.maxPoliceCars){const c=Math.hypot(i.vx,i.vy),h=a.length>=1&&c>2?Math.atan2(i.vy,i.vx):(this.world.elapsedSec+a.length)%(Math.PI*2);for(let d=0;d<8;d++){const u=d===0?0:(d%2===1?1:-1)*Math.ceil(d/2)*(Math.PI/4),f=h+u,x=Math.max(8,Math.min(this.world.map.width*this.world.map.tileSize-8,i.x+Math.cos(f)*o)),g=Math.max(8,Math.min(this.world.map.height*this.world.map.tileSize-8,i.y+Math.sin(f)*o));if(!this.isOutsideAllPlayersVisibility(x,g))continue;const m=s.deployVehicles,p=m[a.length%m.length],S=i.wantedLevel>=6?"military":i.wantedLevel===5?"agent":p==="swat"?"swat":"police",y=this.spawnNpcVehicle(p,x,g,f+Math.PI,S);y.isPoliceNpc=!0,y.policeTargetId=i.id,y.sirenActive=p!=="tank",y.aiDriver.targetEntityId=i.id,y.aiDriver.state="pursuing";break}}if(s.hasRoadblock&&this.roadblockSpawnedForLevel.get(i.id)!==i.wantedLevel){const c=i.wantedLevel>=6?"tank":i.wantedLevel===5?"agent_car":"police",h=i.wantedLevel>=6?"military":i.wantedLevel===5?"agent":"police",u=Math.hypot(i.vx,i.vy)>1?Math.atan2(i.vy,i.vx):i.angle,f=zn+4,x=Math.max(12,Math.min(this.world.map.width*this.world.map.tileSize-12,i.x+Math.cos(u)*f)),g=Math.max(12,Math.min(this.world.map.height*this.world.map.tileSize-12,i.y+Math.sin(u)*f)),m=u+Math.PI/2,p=[-3.2,0,3.2];if(p.every(y=>{const M=Math.max(8,Math.min(this.world.map.width*this.world.map.tileSize-8,x+Math.cos(m)*y)),I=Math.max(8,Math.min(this.world.map.height*this.world.map.tileSize-8,g+Math.sin(m)*y));return this.isOutsideAllPlayersVisibility(M,I)})){this.roadblockSpawnedForLevel.set(i.id,i.wantedLevel);for(const y of p){const M=Math.max(8,Math.min(this.world.map.width*this.world.map.tileSize-8,x+Math.cos(m)*y)),I=Math.max(8,Math.min(this.world.map.height*this.world.map.tileSize-8,g+Math.sin(m)*y)),w=this.spawnNpcVehicle(c,M,I,m,h);w.isPoliceNpc=!0,w.isRoadblock=!0,w.policeTargetId=i.id,w.aiDriver.state="braking_stop",w.aiDriver.useCarWeapon=c==="tank",w.aiDriver.stayInCar=!0}if(i.wantedLevel>=3&&i.wantedLevel<=4)for(const y of[-2,2]){const M=x+Math.cos(m)*y,I=g+Math.sin(m)*y;if(!this.isOutsideAllPlayersVisibility(M,I))continue;const w=this.spawnPedestrian("cop",M,I,void 0,"pistol");w.state="combat",w.targetId=i.id}else if(i.wantedLevel===5)for(const y of[-2,2]){const M=x+Math.cos(m)*y,I=g+Math.sin(m)*y;if(!this.isOutsideAllPlayersVisibility(M,I))continue;const w=this.spawnPedestrian("agent",M,I,void 0,y<0?"shotgun":"silenced_smg");w.state="combat",w.targetId=i.id}}}if(i.wantedLevel>=6){const c=this.pedestrians.filter(h=>h.alive&&h.role==="soldier"&&h.targetId===i.id);if(c.length<6){const h=(this.world.elapsedSec*2+c.length*1.1)%(Math.PI*2),d=Math.max(8,Math.min(this.world.map.width*this.world.map.tileSize-8,i.x+Math.cos(h)*(zn+2))),u=Math.max(8,Math.min(this.world.map.height*this.world.map.tileSize-8,i.y+Math.sin(h)*(zn+2)));if(this.isOutsideAllPlayersVisibility(d,u)){const f=this.spawnPedestrian("soldier",d,u,void 0,"smg");f.state="combat",f.targetId=i.id}}}}const t=new Map;for(const i of this.world.vehicles.values()){if(!i.isPoliceNpc||i.exploded||i.isRoadblock||!i.policeTargetId)continue;const s=t.get(i.policeTargetId)??[];s.push(i),t.set(i.policeTargetId,s)}const n=new Set;for(const i of this.world.vehicles.values()){if(!i.isPoliceNpc||i.exploded||!i.policeTargetId)continue;const s=this.world.players.get(i.policeTargetId);if(!s||!s.alive||s.wantedLevel<=0){i.policeTargetId=null,i.aiDriver&&!i.aiDriver.crewDeployed&&!i.isRoadblock&&(i.aiDriver.state="patrol",i.aiDriver.targetEntityId=null,i.sirenActive=!1);continue}const a=s.x-i.x,l=s.y-i.y,o=Math.hypot(a,l);if(o<40&&(o<14||this.hasLineOfSight(i.x,i.y,s.x,s.y))&&n.add(s.id),i.isRoadblock){i.vx=0,i.vy=0,i.category==="tank"&&o<32&&i.vehicleFireCooldown<=0&&(i.turretAngle=Math.atan2(l,a),i.vehicleFireCooldown=2.5,this.world.damagePlayer(s.id,35,null,ot.SUICIDE_OR_COP)),i.vehicleFireCooldown=Math.max(0,i.vehicleFireCooldown-e);continue}if(this.isRestrictedArea(s.x,s.y)){const R=i.x+Math.cos(i.angle)*this.world.map.tileSize*.9,P=i.y+Math.sin(i.angle)*this.world.map.tileSize*.9;if(o<14||this.isRestrictedArea(R,P)){i.vx=0,i.vy=0,i.braking=!0,i.skidding=!1,i.aiDriver&&(i.aiDriver.state="braking_stop");continue}}else i.aiDriver&&i.aiDriver.state==="braking_stop"&&!i.aiDriver.crewDeployed&&(i.aiDriver.state="pursuing");const h=Math.hypot(s.vx,s.vy);if(i.aiDriver?.crewDeployed){i.vx=0,i.vy=0,i.braking=!0,i.skidding=!1,i.aiDriver.state="braking_stop",o>16&&h>=2.5&&(i.policeTargetId=null);continue}if(o<7.5&&(h<2.5||s.vehicleId===null)){if(i.vx=0,i.vy=0,i.braking=!0,i.skidding=!1,i.aiDriver&&!i.aiDriver.crewDeployed){if(i.aiDriver.crewDeployed=!0,i.aiDriver.state="braking_stop",i.category==="police"){const R=s.wantedLevel===1?1:2,P=[1,-1];for(let L=0;L<R;L++){const k=P[L%2],O=i.x+Math.cos(i.angle+Math.PI/2*k)*1.8,W=i.y+Math.sin(i.angle+Math.PI/2*k)*1.8,B=this.spawnPedestrian("cop",O,W,void 0,"pistol");B.sourceVehicleId=i.id,B.state=s.vehicleId?"arrest":"combat",B.targetId=s.id}}else if(i.category==="swat"){const R=i.angle+Math.PI/2,P=Math.cos(R)*1.8,L=Math.sin(R)*1.8;for(let k=0;k<4;k++){const O=i.x+P-Math.cos(i.angle)*(k*1.1),W=i.y+L-Math.sin(i.angle)*(k*1.1),B=this.spawnPedestrian("swat_trooper",O,W,void 0,"smg");B.sourceVehicleId=i.id,B.state=k===0?"arrest":"combat",B.targetId=s.id}}else if(i.category==="agent_car")for(let R=0;R<2;R++){const P=R===0?1:-1,L=i.x+Math.cos(i.angle+Math.PI/2*P)*1.8,k=i.y+Math.sin(i.angle+Math.PI/2*P)*1.8,O=this.spawnPedestrian("agent",L,k,void 0,R===0?"shotgun":"silenced_smg");O.sourceVehicleId=i.id,O.state="combat",O.targetId=s.id}}continue}i.aiDriver&&i.aiDriver.state!=="pursuing"&&(i.aiDriver.state="pursuing");const d=t.get(s.id)??[i],u=h>2.5?Math.atan2(s.vy,s.vx):s.angle,f=Math.cos(u),x=Math.sin(u);let g=null;if(d.length>=2){let R=-1/0;for(const P of d){if(P.aiDriver?.crewDeployed)continue;const L=(P.x-s.x)*f+(P.y-s.y)*x;L>R&&(R=L,g=P.id)}}const m=g===i.id,p=(i.x-s.x)*f+(i.y-s.y)*x,S=Math.abs((i.x-s.x)*-x+(i.y-s.y)*f),y=m&&h>2.5&&p>-1&&p<7.5&&S<3.8;let M=s.x,I=s.y;if(h>2.5)if(m){const R=o<10?.35:.9;M=s.x+s.vx*R,I=s.y+s.vy*R}else d.length>=2&&(M=s.x-f*1.2+s.vx*.15,I=s.y-x*1.2+s.vy*.15);const w=Math.atan2(I-i.y,M-i.x),b=Ht(w,i.angle),T=this.getEffectiveMaxSpeed(i)*(s.wantedLevel>=3?.95:.85);if(!y&&o>10&&((i.aiDriver?.avoidanceMode??"none")!=="none"||Math.abs(b)<=.45)&&this.tryObstacleAvoidance(i,e,T,s.vehicleId,!1))continue;const _=s.wantedLevel>=3?4.2:3.2;i.angle+=Math.max(-_*e,Math.min(_*e,b*3.5));const E=Math.hypot(i.vx,i.vy);if(i.skidding=Math.abs(b)>.45&&(E>8||T>10&&E>3),i.braking=!1,i.throttleActive=!0,y){const R=u+Math.PI/2,P=u-Math.PI/2,L=Math.abs(Ht(R,i.angle))<=Math.abs(Ht(P,i.angle))?R:P,k=Ht(L,i.angle);i.angle+=Math.max(-6.5*e,Math.min(6.5*e,k*5)),i.braking=!0,i.skidding=!0,i.vx*=Math.max(0,1-6*e),i.vy*=Math.max(0,1-6*e)}else if(i.skidding){const R=Math.cos(i.angle)*T,P=Math.sin(i.angle)*T,L=Math.min(1,5.5*e);i.vx=i.vx*(1-L)+R*L,i.vy=i.vy*(1-L)+P*L}else i.vx=Math.cos(i.angle)*T,i.vy=Math.sin(i.angle)*T;o<2.2&&this.world.damagePlayer(s.id,25*e,null,ot.SUICIDE_OR_COP)}for(const i of this.pedestrians)if(!(!i.alive||!i.targetId)&&(i.role==="cop"||i.role==="swat_trooper"||i.role==="agent"||i.role==="soldier")){const s=this.world.players.get(i.targetId);if(s&&s.alive&&s.wantedLevel>0){const a=Math.hypot(s.x-i.x,s.y-i.y);a<28&&(a<12||this.hasLineOfSight(i.x,i.y,s.x,s.y))&&n.add(s.id)}}for(const i of this.world.players.values())this.policeSpottingPlayer.set(i.id,n.has(i.id))}isRestrictedArea(e,t){const n=this.world.map,i=Math.floor(e/n.tileSize),s=Math.floor(t/n.tileSize);if(i<0||s<0||i>=n.width||s>=n.height)return!0;const a=n.tiles[s*n.width+i];return a===Ce.BUILDING||a===Ce.WATER||a===Ce.RAIL}fireNpcWeapon(e,t,n,i,s,a){const l=Math.atan2(n-e.y,t-e.x);e.angle=l;const c=e.role==="cop"||e.role==="swat_trooper"||e.role==="agent"||e.role==="soldier"?ot.SUICIDE_OR_COP:ot.WEAPON,h=i==="shotgun"?3:1,d=s/h,u=45;for(let f=0;f<h;f++){const x=h>1?(f-(h-1)/2)*.1:0,g=l+x;this.world.spawnNpcProjectile(e.id,i,e.x+Math.cos(g)*.6,e.y+Math.sin(g)*.6,Math.cos(g)*u,Math.sin(g)*u,a/u,d,c)}this.world.recentShots.push({playerId:e.id,weaponId:i,x:e.x,y:e.y,angle:l,isSilenced:i==="silenced_smg"})}hasLineOfSight(e,t,n,i){const s=this.world.map,a=Math.hypot(n-e,i-t),l=Math.max(1,Math.ceil(a/(s.tileSize*.5)));for(let o=1;o<l;o++){const c=o/l,h=e+(n-e)*c,d=t+(i-t)*c,u=Math.floor(h/s.tileSize),f=Math.floor(d/s.tileSize);if(u<0||f<0||u>=s.width||f>=s.height||s.tiles[f*s.width+u]===Ce.BUILDING)return!1}return!0}steerTowards(e,t,n,i,s=1.4){const a=Ht(t,e.angle),l=ct[e.category].turnRate*s*i;e.angle+=Math.max(-l,Math.min(l,a*3)),e.braking=!1,e.throttleActive=!0,e.vx=Math.cos(e.angle)*n,e.vy=Math.sin(e.angle)*n}isPathBlocked(e,t,n,i){const s=Math.cos(t),a=Math.sin(t),l=[2.4,4,n].filter(o=>o<=n+.01);for(const o of l){const c=e.x+s*o,h=e.y+a*o;if(this.world.isPointBlocked(c,h,.9)||this.isRestrictedArea(c,h)||Zc(this.world.map,c,h,e.category))return{blocked:!0,staticOnly:!0};for(const d of this.world.vehicles.values())if(!(d.id===e.id||d.exploded||d.id===i)&&Math.hypot(d.x-c,d.y-h)<2)return{blocked:!0,staticOnly:!1}}return{blocked:!1,staticOnly:!1}}findOpenDetourSide(e,t){const n=[.55,.95,1.3];for(const i of n){const s=!this.isPathBlocked(e,e.angle-i,4.8,t).blocked,a=!this.isPathBlocked(e,e.angle+i,4.8,t).blocked;if(s&&!a)return{side:-1,offsetAngle:i};if(a&&!s)return{side:1,offsetAngle:i};if(s&&a)return{side:(e.aiDriver?.avoidanceDir??1)===-1?-1:1,offsetAngle:i}}return null}applyReverseTurn(e,t,n,i,s){const l=this.isPathBlocked(e,e.angle+Math.PI,2.5,s).blocked?0:Math.min(n*.55,7.5),o=ct[e.category].turnRate*1.4;e.angle+=i*o*t,e.braking=!1,e.throttleActive=!1,e.vx=-Math.cos(e.angle)*l,e.vy=-Math.sin(e.angle)*l}tryObstacleAvoidance(e,t,n,i,s){const a=e.aiDriver;if(!a)return!1;if(a.avoidanceMode==="reverse"&&(a.avoidanceTimer??0)>0){a.avoidanceTimer=Math.max(0,(a.avoidanceTimer??0)-t);const c=a.avoidanceDir??1;return this.applyReverseTurn(e,t,n,c,i),a.avoidanceTimer<=0&&(a.avoidanceMode="none",a.blockedTime=0,a.roadAlignTimer=2),!0}if(a.avoidanceMode==="detour"&&(a.avoidanceTimer??0)>0){a.avoidanceTimer=Math.max(0,(a.avoidanceTimer??0)-t);const c=a.avoidanceDir??1,h=a.avoidanceBaseAngle??e.angle,d=a.avoidanceTargetAngle??e.angle+c*.65;if(a.avoidanceTimer<.35&&!this.isPathBlocked(e,h,4.8,i).blocked)return this.steerTowards(e,h,Math.min(n,10),t),a.avoidanceTimer<=0&&(a.avoidanceMode="none",a.blockedTime=0,a.roadAlignTimer=2),!0;if(!this.isPathBlocked(e,d,2.8,i).blocked)return this.steerTowards(e,d,Math.min(n,10),t,2.2),a.avoidanceTimer<=0&&(a.avoidanceMode="none",a.blockedTime=0,a.roadAlignTimer=2),!0;const u=this.findOpenDetourSide(e,i);return u?(a.avoidanceDir=u.side,a.avoidanceTargetAngle=e.angle+u.side*u.offsetAngle,this.steerTowards(e,a.avoidanceTargetAngle,Math.min(n,9),t,2.2)):(a.avoidanceMode="reverse",a.avoidanceTimer=.9,a.avoidanceDir=c,this.applyReverseTurn(e,t,n,c,i)),!0}const l=this.isPathBlocked(e,e.angle,5.5,i);if(!l.blocked)return a.blockedTime=0,a.avoidanceMode="none",!1;if(a.blockedTime=(a.blockedTime??0)+t,s&&!l.staticOnly&&a.blockedTime<.85)return a.state="blocked_honking",e.honking=!0,e.braking=!0,e.vx*=Math.max(0,1-7*t),e.vy*=Math.max(0,1-7*t),!0;const o=this.findOpenDetourSide(e,i);if(o)a.avoidanceMode="detour",a.avoidanceDir=o.side,a.avoidanceBaseAngle=e.angle,a.avoidanceTargetAngle=e.angle+o.side*o.offsetAngle,a.avoidanceTimer=1.15,a.state==="blocked_honking"&&(a.state="patrol"),this.steerTowards(e,a.avoidanceTargetAngle,Math.min(n,10),t,2.2);else{const c=!this.isPathBlocked(e,e.angle+Math.PI-.6,3.5,i).blocked,h=!this.isPathBlocked(e,e.angle+Math.PI+.6,3.5,i).blocked,d=c&&!h?-1:1;a.avoidanceMode="reverse",a.avoidanceDir=d,a.avoidanceTimer=.9,a.state==="blocked_honking"&&(a.state="patrol"),this.applyReverseTurn(e,t,n,d,i)}return!0}alignVehicleToNearestRoad(e,t,n){const i=e.aiDriver;if(!i)return!1;const s=this.world.map,a=Math.floor(e.x/s.tileSize),l=Math.floor(e.y/s.tileSize);if(a>=0&&l>=0&&a<s.width&&l<s.height){const d=l*s.width+a;if(s.tiles[d]===Ce.ROAD&&s.tunnelBlockers[d]===0){const u=s.roadArrows[d];if(u>0){const f=sr(u,e.angle,!1,0);if(Math.abs(Ht(f,e.angle))>.12)return this.steerTowards(e,f,Math.min(n,11),t,2),!0}return i.roadAlignTimer=0,!1}}let o=1/0,c=-1,h=-1;for(let d=1;d<=8;d++){for(let u=-d;u<=d;u++)for(let f=-d;f<=d;f++){if(Math.abs(f)!==d&&Math.abs(u)!==d)continue;const x=a+f,g=l+u;if(x<1||g<1||x>=s.width-1||g>=s.height-1)continue;const m=g*s.width+x;if(s.tiles[m]===Ce.ROAD&&s.tunnelBlockers[m]===0){const p=(x+.5)*s.tileSize,S=(g+.5)*s.tileSize,y=Math.hypot(p-e.x,S-e.y);y<o&&(o=y,c=p,h=S)}}if(c>=0)break}if(c>=0){const d=Math.atan2(h-e.y,c-e.x);return this.steerTowards(e,d,Math.min(n,11),t,2.2),!0}return i.roadAlignTimer=0,!1}updateSpecialVehicleFeatures(e){const t=this.world.map.facilityZones.find(n=>n.kind==="church");for(const n of this.world.vehicles.values()){if(n.exploded)continue;n.category==="tv_van"&&t&&(n.antennaAngle=Math.atan2(t.y-n.y,t.x-n.x));const i=Math.hypot(n.vx,n.vy);if(n.category==="bus"&&i<2.5&&this.world.map.facilityZones.some(a=>a.kind==="bus_stop"&&Math.hypot(a.x-n.x,a.y-n.y)<=a.radius)){for(const a of this.pedestrians)if(!(!a.alive||a.role!=="civilian"||a.downed)&&Math.hypot(a.x-n.x,a.y-n.y)<6){n.passengersCount=(n.passengersCount??0)+1,a.alive=!1;break}}if(n.category==="taxi"&&!n.isNpc&&n.driverId&&i<1.5)if((n.passengersCount??0)===0){for(const s of this.pedestrians)if(!(!s.alive||s.role!=="civilian"||s.downed)&&Math.hypot(s.x-n.x,s.y-n.y)<5){n.passengersCount=1,n.taxiFareTimer=5,s.alive=!1;break}}else n.taxiFareTimer=(n.taxiFareTimer??5)-e,n.taxiFareTimer<=0&&(n.passengersCount=0,n.taxiFareTimer=0,this.world.rules.addActionPoints(n.driverId,150))}}steerPedAroundObstacles(e,t,n,i,s){const a=Math.atan2(n-e.y,t-e.x),l=Math.hypot(t-e.x,n-e.y);if(l<.5)return a;let o=null,c=Math.min(l,3.2);const h=e.x+Math.cos(a)*1.4,d=e.y+Math.sin(a)*1.4;for(const b of this.world.vehicles.values()){if(b.exploded||b.id===i)continue;const T=ln(h,d,.55,b),v=ln(e.x,e.y,.55,b);if(T.surfaceDist<=.35||v.surfaceDist<=.25){const _=Math.hypot(b.x-e.x,b.y-e.y);_<c&&(c=_,o=b)}}if(o){const b=Math.atan2(o.y-e.y,o.x-e.x),v=ln(e.x,e.y,.55,o).surfaceDist<=.3?Math.PI*.62:Math.PI*.52,_=b-v,E=b+v;return Math.abs(Ht(a,_))<=Math.abs(Ht(a,E))?_:E}let u=Math.min(l+.6,2.8),f=0,x=!1;const g=(b,T,v,_)=>{if(b===e.id||b===s)return;const E=T-e.x,R=v-e.y,P=Math.hypot(E,R);if(P<=1e-4||P>=u)return;const L=Ht(a,Math.atan2(R,E));if(Math.abs(L)>Math.PI*.42)return;Math.abs(Math.sin(L)*P)<.4+_+.15&&(u=P,f=L,x=!0)};for(const b of this.world.players.values())!b.alive||b.vehicleId!==null||b.z>=1||g(b.id,b.x,b.y,.45);for(const b of this.pedestrians)b.alive&&g(b.id,b.x,b.y,.4);for(const b of this.world.guards)b.hp<=0||g(b.id,b.x,b.y,.4);if(!x)return a;let m;(e.avoidTimer??0)>0&&e.avoidSide?m=e.avoidSide:Math.abs(f)<.08?m=1:m=f<0?1:-1;const p=u<1.3?Math.PI*.48:Math.PI*.36,S=a+m*p,y=a-m*p,M=this.world.isPointBlocked(e.x+Math.cos(S)*.9,e.y+Math.sin(S)*.9,.35),I=this.world.isPointBlocked(e.x+Math.cos(y)*.9,e.y+Math.sin(y)*.9,.35),w=M&&!I?-m:m;return e.avoidSide=w,e.avoidTimer=.45,a+w*p}tryReturnPoliceToVehicle(e){if(e.targetId=null,e.sourceVehicleId){const t=this.world.vehicles.get(e.sourceVehicleId);if(t&&!t.exploded&&t.isNpc&&Math.hypot(t.x-e.x,t.y-e.y)<=cx){e.state="returning_to_vehicle";return}}e.state="walk",e.sourceVehicleId=void 0}isWalkablePedTile(e,t){const n=this.world.map;if(e<1||t<1||e>=n.width-1||t>=n.height-1)return!1;const i=n.tiles[t*n.width+e];return i===Ce.SIDEWALK||i===Ce.PARK}pickSidewalkWalkAngle(e,t,n){const s=[{dx:1,dy:0,angle:0},{dx:0,dy:1,angle:Math.PI/2},{dx:-1,dy:0,angle:Math.PI},{dx:0,dy:-1,angle:-Math.PI/2}].filter(a=>this.isWalkablePedTile(e+a.dx,t+a.dy));return s.length>0?s[Math.abs(Math.floor(n))%s.length].angle:n*.7%(Math.PI*2)}updatePedestrians(e){const t=this.world.map,n=t.tileSize,i=Array.from(this.world.players.values()).filter(s=>s.alive);for(let s=this.pedestrians.length-1;s>=0;s--){const a=this.pedestrians[s];if(i.length>0){const o=a.role==="cop"||a.role==="swat_trooper"||a.role==="agent"||a.role==="soldier",c=a.state==="reviving"||a.state==="firefighting"||a.state==="returning_to_vehicle",h=Math.min(...i.map(d=>Math.hypot(d.x-a.x,d.y-a.y)));if(o){if(h>=eh&&this.isOutsideAllPlayersVisibility(a.x,a.y)){this.pedestrians.splice(s,1);continue}}else if(!c&&h>=lx&&this.isOutsideAllPlayersVisibility(a.x,a.y)){this.pedestrians.splice(s,1);continue}}if(!a.alive){a.state==="dead"&&(a.timer-=e,a.timer<=0&&this.pedestrians.splice(s,1));continue}const l=a.timer;if(a.timer=Math.max(0,a.timer-e),a.fireCooldown>0&&(a.fireCooldown=Math.max(0,a.fireCooldown-e)),(a.vehicleRamCooldown??0)>0&&(a.vehicleRamCooldown=Math.max(0,(a.vehicleRamCooldown??0)-e)),(a.avoidTimer??0)>0&&(a.avoidTimer=Math.max(0,(a.avoidTimer??0)-e)),(a.shockProgress??0)>0){a.vx=0,a.vy=0;continue}if(a.state==="wait_crosswalk"){a.vx=0,a.vy=0;const o=mr(t,a.x,a.y);(!o||No(o,this.world.elapsedSec,a.angle)==="red")&&(a.state="walk");continue}if(a.state==="steal_car"&&a.role==="car_thief"){const o=a.targetId?this.world.vehicles.get(a.targetId):null;if(o&&!o.exploded&&!ct[o.category].isLawEnforcement){const c=o.x-a.x,h=o.y-a.y,d=Math.hypot(c,h),u=ln(a.x,a.y,.4,o).surfaceDist;if(a.angle=Math.atan2(h,c),d>2.2&&u>.9){const f=this.steerPedAroundObstacles(a,o.x,o.y,o.id);a.angle=f,a.x+=Math.cos(f)*6*e,a.y+=Math.sin(f)*6*e}else if(o.isNpc&&o.driverId&&this.ejectDriverAsPedestrian(o,"flee",a.id),o.driverId=a.id,o.isNpc=!0,o.aiControlMode="physics",o.aiDriver={role:"car_thief",state:"panic_drive",aggression:!0,maxDriveSpeed:null,stayInCar:!1,useCarWeapon:!1,isAggressivePersonality:!0,isDummyTraffic:!1,stateTimer:8,stopLineCooldown:0,lastTileKey:"",threatSearch:"none",threatReaction:"none",crewDeployed:!1,missionOrder:null},a.alive=!1,o.gangId)for(const f of this.pedestrians)f.alive&&f.role==="gang_member"&&f.gangId===o.gangId&&Math.hypot(f.x-o.x,f.y-o.y)<25&&(f.state="combat",f.targetId=a.id)}continue}if(a.role==="gang_member"&&a.gangId&&a.state==="walk"){const o=this.world.map.gangZones.find(c=>c.id===a.gangId);if(o){const c=this.pedestrians.find(h=>h.id!==a.id&&h.alive&&!h.downed&&h.role==="gang_member"&&h.gangId&&o.hostileGangIds.includes(h.gangId)&&Math.hypot(h.x-a.x,h.y-a.y)<20);c&&(a.state="combat",a.targetId=c.id)}}if(a.state==="knockdown"){a.timer<=0&&(a.hp<=0?l>0&&this.pedestrians.splice(s,1):(a.downed=!1,a.state=a.targetId?"retaliate":"flee",a.timer=5));continue}if(a.state==="flee"){const o=a.fleeOriginX??a.x,c=a.fleeOriginY??a.y;if(Math.hypot(a.x-o,a.y-c)<n*6){const u=this.steerPedAroundObstacles(a,a.x+Math.cos(a.angle)*3,a.y+Math.sin(a.angle)*3);a.vx=Math.cos(u)*6.5,a.vy=Math.sin(u)*6.5,a.x+=a.vx*e,a.y+=a.vy*e}else a.vx=0,a.vy=0;continue}if(a.state==="reviving"&&a.role==="paramedic"){const o=this.findNearestRevivablePatient(a.x,a.y,24);if(o){const c=o.x-a.x,h=o.y-a.y,d=Math.hypot(c,h);if(a.angle=Math.atan2(h,c),d>1.5){const u=this.steerPedAroundObstacles(a,o.x,o.y,null,o.id);a.angle=u,a.x+=Math.cos(u)*5*e,a.y+=Math.sin(u)*5*e,a.timer=cs}else a.timer<=0&&(Math.random()<mx?(o.alive=!0,o.downed=!1,o.hp=o.maxHp,o.state="walk",this.findNearestRevivablePatient(a.x,a.y,24)?a.timer=cs:a.state="returning_to_vehicle"):a.timer=cs)}else a.state="returning_to_vehicle";continue}if(a.state==="firefighting"&&a.role==="firefighter"){a.timer=Math.max(0,a.timer-e),a.timer<=0&&(a.state="returning_to_vehicle");continue}if(a.state==="returning_to_vehicle"){if(a.role==="paramedic"&&this.findNearestRevivablePatient(a.x,a.y,24)){a.state="reviving",a.timer=cs;continue}const o=a.sourceVehicleId?this.world.vehicles.get(a.sourceVehicleId):void 0;if(!o||o.exploded||!o.isNpc){a.state="walk",a.sourceVehicleId=void 0;continue}const c=o.x-a.x,h=o.y-a.y,d=Math.hypot(c,h),u=ln(a.x,a.y,.4,o).surfaceDist;if(a.angle=Math.atan2(h,c),d>2.5&&u>1){const f=this.steerPedAroundObstacles(a,o.x,o.y,o.id);a.angle=f,a.x+=Math.cos(f)*5.5*e,a.y+=Math.sin(f)*5.5*e}else this.pedestrians.splice(s,1);continue}if((a.state==="retaliate"||a.state==="combat"||a.state==="arrest")&&a.targetId){const o=this.world.players.get(a.targetId),c=o?null:this.pedestrians.find(f=>f.id===a.targetId&&f.alive&&!f.downed),h=!o&&!c?Array.from(this.world.vehicles.values()).find(f=>f.driverId===a.targetId&&!f.exploded):null,d=o?.alive?o.x:c?c.x:h?.x,u=o?.alive?o.y:c?c.y:h?.y;if(d!==void 0&&u!==void 0){const f=d-a.x,x=u-a.y,g=Math.hypot(f,x);a.angle=Math.atan2(x,f);let m=5;if(a.role==="cop"?m=(o?.wantedLevel??1)<=2?3.6:It.sprintSpeed:(a.role==="swat_trooper"||a.role==="agent"||a.role==="soldier")&&(m=6.5),o&&(a.role==="cop"||a.role==="swat_trooper"||a.role==="agent")){const y=o.vehicleId?this.world.vehicles.get(o.vehicleId):null,M=y?Math.hypot(y.vx,y.vy):0,I=y?ln(a.x,a.y,.4,y).surfaceDist:g;if(a.role==="cop"){const w=this.hasLineOfSight(a.x,a.y,d,u),b=o.wantedLevel>0&&w;if(y&&M<2.5){if(b&&I<=.48){y.doorTimer=Math.max(y.doorTimer,.6),this.world.bustPlayer(o.id),this.tryReturnPoliceToVehicle(a);continue}const v=y.x+Math.cos(y.angle-Math.PI/2)*1.1,_=y.y+Math.sin(y.angle-Math.PI/2)*1.1;a.angle=this.steerPedAroundObstacles(a,v,_,y.id,o.id),a.x+=Math.cos(a.angle)*m*e,a.y+=Math.sin(a.angle)*m*e;continue}const T=.95;if(!y&&b&&o.z<1&&g<=T){this.world.bustPlayer(o.id),this.tryReturnPoliceToVehicle(a);continue}g>T&&(a.angle=this.steerPedAroundObstacles(a,d,u,null,o.id),a.x+=Math.cos(a.angle)*m*e,a.y+=Math.sin(a.angle)*m*e),g<=14&&a.fireCooldown<=0&&w&&(this.fireNpcWeapon(a,d,u,"pistol",10,14),a.fireCooldown=.6);continue}if(a.role==="swat_trooper"){if(a.state==="arrest"&&y&&M<2.5)if(g>2.4&&I>1.1){const w=y.x+Math.cos(y.angle-Math.PI/2)*1.1,b=y.y+Math.sin(y.angle-Math.PI/2)*1.1;a.angle=this.steerPedAroundObstacles(a,w,b,y.id,o.id),a.x+=Math.cos(a.angle)*m*e,a.y+=Math.sin(a.angle)*m*e}else y.doorTimer=Math.max(y.doorTimer,.6),this.world.forceExitVehicle(o.id),a.state="combat";else{const w=a.sourceVehicleId?this.pedestrians.filter(T=>T.alive&&T.role==="swat_trooper"&&T.sourceVehicleId===a.sourceVehicleId&&T.state==="combat"&&T.targetId===a.targetId):[a],b=w.indexOf(a);if(b>0){const T=w[b-1],v=T.x-Math.cos(T.angle)*1.25,_=T.y-Math.sin(T.angle)*1.25,E=Math.hypot(v-a.x,_-a.y);if(E>.35){a.angle=this.steerPedAroundObstacles(a,v,_,null,T.id);const R=Math.min(m,E/Math.max(e,1/60));a.x+=Math.cos(a.angle)*R*e,a.y+=Math.sin(a.angle)*R*e}a.angle=Math.atan2(x,f)}else g>5&&(a.angle=this.steerPedAroundObstacles(a,d,u,null,o.id),a.x+=Math.cos(a.angle)*m*e,a.y+=Math.sin(a.angle)*m*e);g<=16&&a.fireCooldown<=0&&this.hasLineOfSight(a.x,a.y,d,u)&&(this.fireNpcWeapon(a,d,u,"smg",14,16),a.fireCooldown=.25)}continue}if(a.role==="agent"){if(y&&M<2.5){if(g<=2.4||I<=1.1)y.doorTimer=Math.max(y.doorTimer,.6),this.world.forceExitVehicle(o.id);else{const w=y.x+Math.cos(y.angle-Math.PI/2)*1.1,b=y.y+Math.sin(y.angle-Math.PI/2)*1.1;a.angle=this.steerPedAroundObstacles(a,w,b,y.id,o.id),a.x+=Math.cos(a.angle)*m*e,a.y+=Math.sin(a.angle)*m*e}continue}if(g>2.2&&(a.angle=this.steerPedAroundObstacles(a,d,u,null,o.id),a.x+=Math.cos(a.angle)*m*e,a.y+=Math.sin(a.angle)*m*e),g<=14&&a.fireCooldown<=0&&this.hasLineOfSight(a.x,a.y,d,u)){const w=a.weaponId==="shotgun"?28:16;this.fireNpcWeapon(a,d,u,a.weaponId,w,14),a.fireCooldown=a.weaponId==="shotgun"?.7:.22}continue}}const p=a.weaponId==="fist";if(g>(p?1.3:14)){const y=this.steerPedAroundObstacles(a,d,u,null,a.targetId);a.angle=y,a.x+=Math.cos(y)*m*e,a.y+=Math.sin(y)*m*e}else if(a.fireCooldown<=0&&this.hasLineOfSight(a.x,a.y,d,u)){if(p){const y=g>1e-4?1/g:1,M=g>1e-4?f*y:Math.cos(a.angle),I=g>1e-4?x*y:Math.sin(a.angle);o?(this.world.damagePlayer(o.id,15,a.id,ot.WEAPON),this.world.recordMeleeHit(a.id,o.x,o.y,M,I,!0,!o.alive,!!o.isCharred)):c?(this.damagePedestrian(c,15,a.id),this.world.recordMeleeHit(a.id,c.x,c.y,M,I,!0,!c.alive,!!c.isCharred)):h&&(h.hp=Math.max(0,h.hp-12),this.world.recordMeleeHit(a.id,h.x,h.y,M,I,!1,!1,!1))}else this.fireNpcWeapon(a,d,u,a.weaponId,10,14);a.fireCooldown=.6}}else(a.role==="cop"||a.role==="swat_trooper"||a.role==="agent"||a.role==="soldier")&&this.tryReturnPoliceToVehicle(a);continue}a.state==="walk"&&this.updateWalkingPedestrian(a,e,i)}}updateWalkingPedestrian(e,t,n){const i=this.world.map,s=i.tileSize;if(e.role==="car_thief"){let T=null,v=16;for(const _ of this.world.vehicles.values()){if(_.exploded||_.category==="train"||ct[_.category].isLawEnforcement||Math.hypot(_.vx,_.vy)>18)continue;const E=Math.hypot(_.x-e.x,_.y-e.y);E<v&&(v=E,T=_)}if(T){e.state="steal_car",e.targetId=T.id;return}}else if(e.role==="cop"){const T=n.find(v=>v.wantedLevel>0&&v.invisTimer<=0&&Math.hypot(v.x-e.x,v.y-e.y)<20&&this.hasLineOfSight(e.x,e.y,v.x,v.y));if(T){e.state="arrest",e.targetId=T.id;return}}else if(e.role==="gang_member"&&e.gangId){const T=n.find(v=>v.invisTimer<=0&&this.getRespect(v.id,e.gangId)<0&&Math.hypot(v.x-e.x,v.y-e.y)<18&&this.hasLineOfSight(e.x,e.y,v.x,v.y));if(T){e.state="combat",e.targetId=T.id;return}}else if(e.role==="mugger"){const T=n.find(v=>!v.vehicleId&&v.invisTimer<=0&&Math.hypot(v.x-e.x,v.y-e.y)<9&&this.hasLineOfSight(e.x,e.y,v.x,v.y));if(T){e.state="retaliate",e.targetId=T.id;return}}else if(e.role==="elvis"){const T=this.pedestrians.find(v=>v.id!==e.id&&v.alive&&v.role==="elvis"&&v.state==="walk"&&Math.hypot(v.x-e.x,v.y-e.y)<8);if(T&&T.id<e.id){const v=Ht(T.angle,e.angle);e.angle+=Math.max(-2.5*t,Math.min(2.5*t,v*3))}}const a=Math.floor(e.x/s),l=Math.floor(e.y/s),o=l>=0&&a>=0&&a<i.width&&l<i.height?l*i.width+a:-1,c=o>=0?i.tiles[o]:Ce.SIDEWALK,h=c===Ce.SIDEWALK||c===Ce.PARK,d=1.1,u=e.x+Math.cos(e.angle)*d,f=e.y+Math.sin(e.angle)*d,x=Math.floor(u/s),g=Math.floor(f/s),m=x>=1&&g>=1&&x<i.width-1&&g<i.height-1,p=m?i.tiles[g*i.width+x]:Ce.BUILDING;if(!m||this.world.isPointBlocked(u,f,.35)||p===Ce.BUILDING||p===Ce.WATER||p===Ce.RAIL){const T=[Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4,Math.PI];let v=null;for(const _ of T){const E=e.angle+_,R=e.x+Math.cos(E)*d,P=e.y+Math.sin(E)*d,L=Math.floor(R/s),k=Math.floor(P/s);if(L<1||k<1||L>=i.width-1||k>=i.height-1)continue;const O=i.tiles[k*i.width+L];if(!this.world.isPointBlocked(R,P,.35)&&O!==Ce.BUILDING&&O!==Ce.WATER&&O!==Ce.RAIL){v=E;break}}e.angle=v??e.angle+Math.PI}else if(h&&p===Ce.ROAD){const T=mr(i,u,f);if(T){if(No(T,this.world.elapsedSec,e.angle)!=="red"){e.state="wait_crosswalk",e.vx=0,e.vy=0;return}}else{const v=((this.seq+Math.floor(this.world.elapsedSec*10))%2===0?1:-1)*(Math.PI/2),_=[v,-v];for(const E of _){const R=e.angle+E,P=e.x+Math.cos(R)*s*.55,L=e.y+Math.sin(R)*s*.55,k=Math.floor(P/s),O=Math.floor(L/s);if(this.isWalkablePedTile(k,O)&&!this.world.isPointBlocked(P,L,.35)){e.angle=R;break}}}}const y=e.x+Math.cos(e.angle)*3,M=e.y+Math.sin(e.angle)*3,I=this.steerPedAroundObstacles(e,y,M,null,null),w=e.x+Math.cos(I)*ar*t,b=e.y+Math.sin(I)*ar*t;this.world.isPointBlocked(w,b,.35)?(e.vx=0,e.vy=0,e.angle+=Math.PI/2):(e.vx=Math.cos(I)*ar,e.vy=Math.sin(I)*ar,e.x=w,e.y=b)}findNearestRevivablePatient(e,t,n){let i,s=n;for(const a of this.pedestrians){if(!a.downed||!a.alive&&a.state!=="dead")continue;const l=Math.hypot(a.x-e,a.y-t);l<s&&(s=l,i=a)}return i}hasActiveAmbulanceResponseAt(e,t){if(this.pedestrians.some(i=>i.alive&&i.role==="paramedic"&&Math.hypot(i.x-e,i.y-t)<=th))return!0;for(const i of this.world.vehicles.values())if(!(!i.isNpc||i.exploded||i.category!=="ambulance"||!i.aiDriver)&&i.aiDriver.state==="responding_emergency"&&Math.hypot(i.x-e,i.y-t)<=th)return!0;return!1}dispatchEmergencyVehicle(e,t,n){const i=this.world.map,s=e==="ambulance"?"hospital":"fire_station",a=i.facilityZones.some(g=>g.kind===s&&Math.hypot(g.x-t,g.y-n)<=g.radius*1.5),l=e==="ambulance"?fx:a?dx:ux;let o=null,c=null;for(let g=1;g<i.height-1;g++)for(let m=1;m<i.width-1;m++){const p=g*i.width+m;if(i.tiles[p]!==Ce.ROAD||i.tunnelBlockers[p]>0)continue;const S=(m+.5)*i.tileSize,y=(g+.5)*i.tileSize,M=Math.abs(Math.hypot(S-t,y-n)-l);(!c||M<c.err)&&(c={x:S,y,err:M}),this.isOutsideAllPlayersVisibility(S,y)&&(!o||M<o.err)&&(o={x:S,y,err:M})}const h=o??c,d=h?h.x:Math.max(8,Math.min(i.width*i.tileSize-8,t-l)),u=h?h.y:Math.max(8,Math.min(i.height*i.tileSize-8,n)),f=Math.atan2(n-u,t-d),x=this.spawnNpcVehicle(e,d,u,f,e==="ambulance"?"paramedic":"firefighter");return x.aiDriver.state="responding_emergency",x.aiDriver.missionOrder="goto_area",x.aiDriver.targetX=t,x.aiDriver.targetY=n,x.sirenActive=!0,x}ensureAiDriver(e){const t=this.world.vehicles.get(e);return!t||t.exploded?null:(t.aiDriver||(t.isNpc=!0,t.driverId=t.driverId??`npc_${t.id}`,t.aiDriver={role:"civilian",state:"patrol",aggression:!1,maxDriveSpeed:null,stayInCar:!1,useCarWeapon:!1,isAggressivePersonality:!1,isDummyTraffic:!0,stateTimer:0,stopLineCooldown:0,lastTileKey:"",threatSearch:"none",threatReaction:"none",crewDeployed:!1,missionOrder:null}),t)}gotoAreaInCar(e,t,n){const i=this.ensureAiDriver(e);!i||!i.aiDriver||(i.aiControlMode="physics",i.aiDriver.state="goto_area",i.aiDriver.missionOrder="goto_area",i.aiDriver.targetX=t,i.aiDriver.targetY=n)}followCarInCar(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiControlMode="physics",n.aiDriver.state="follow_car",n.aiDriver.missionOrder="follow_car",n.aiDriver.targetEntityId=t)}setCharToStayInCar(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiDriver.stayInCar=t)}setCharDriveAggression(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiDriver.aggression=t)}setCharMaxDriveSpeed(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiDriver.maxDriveSpeed=t)}setCharToUseCarWeapon(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiDriver.useCarWeapon=t)}makeCarADummy(e){const t=this.ensureAiDriver(e);!t||!t.aiDriver||(t.isNpc=!0,t.aiControlMode="dummy",t.aiDriver.state="patrol",t.aiDriver.missionOrder=null,t.aiDriver.aggression=!1,t.aiDriver.isDummyTraffic=!0)}makeCarDriveAway(e){const t=this.ensureAiDriver(e);!t||!t.aiDriver||(t.aiDriver.state="panic_drive",t.aiDriver.missionOrder="drive_away",t.aiDriver.aggression=!0)}giveDriverAndBrake(e){const t=this.ensureAiDriver(e);!t||!t.aiDriver||(t.aiDriver.state="braking_stop",t.aiDriver.missionOrder=null)}setCarJammedAccelerator(e,t){const n=this.ensureAiDriver(e);n&&(n.jammedAccelerator=t)}setCharThreatSearch(e,t,n){const i=this.ensureAiDriver(e);!i||!i.aiDriver||(i.aiDriver.threatSearch=t,i.aiDriver.threatReaction=n)}}function ln(r,e,t,n){const i=ct[n.category],s=i.lengthMeters*.5,a=i.widthMeters*.5,l=r-n.x,o=e-n.y,c=Math.cos(-n.angle),h=Math.sin(-n.angle),d=l*c-o*h,u=l*h+o*c,f=Math.max(-s,Math.min(s,d)),x=Math.max(-a,Math.min(a,u)),g=d-f,m=u-x,p=Math.hypot(g,m);let S=0,y=0,M=0,I=0,w=0,b=!1;if(p<t)if(b=!0,p>1e-5)S=g/p,y=m/p,M=S,I=y,w=t-p;else{const L=s-Math.abs(d),k=a-Math.abs(u);L<k?(S=d>=0?1:-1,y=0,w=L+t):(S=0,y=u>=0?1:-1,w=k+t);const O=d/Math.max(.1,s),W=u/Math.max(.1,a),B=Math.hypot(O,W);B>1e-5?(M=O/B,I=W/B):(M=S,I=y)}else p>1e-5&&(S=g/p,y=m/p,M=S,I=y);const T=Math.cos(n.angle),v=Math.sin(n.angle),_=S*T-y*v,E=S*v+y*T,R=M*T-I*v,P=M*v+I*T;return{hit:b,nx:_,ny:E,damageNx:R,damageNy:P,penetration:w,surfaceDist:p}}function td(r,e,t,n){if(Math.hypot(r.vx,r.vy)<=.001)return 0;const s=r.vx*e+r.vy*t,a=2.5;if(s<=a)return 0;if(n)return 100;const l=ct[r.category],o=Math.max(.85,Math.min(1.4,Math.sqrt(l.massRatio)));return(s-a)*6.5*o}function nd(r){if(r.exploded)return 5;if(r.hp<=0||r.burnGraceTimer>0)return 4;if(!Number.isFinite(r.maxHp)||r.maxHp<=0)return 0;const e=r.hp/r.maxHp;return e<=.2?3:e<=.45?2:e<=.75?1:0}const Mx=20;class nh{map;rules;players=new Map;vehicles=new Map;pickups=[];projectiles=[];hazards=[];fireZones=[];guards=[];playerCorpses=[];recentExplosions=[];recentSparks=[];recentBloodSparks=[];recentCollisions=[];recentShots=[];recentMeleeHits=[];recentPickups=[];recentScorePopups=[];recentHudNotices=[];recentWantedIncreases=[];activeLightningArcs=[];recentWaterJets=[];train={active:!1,x:0,y:0,angle:0,waypointIndex:0};npcManager;elapsedSec=0;latestInputs=new Map;nextEntitySeq=1;constructor(e){this.map=tx(e.mapId),this.rules=new ix(e,[]),this.npcManager=new _x(this);const t=["compact","sedan","sports","truck","police","ambulance","firetruck"];this.map.vehicleSpawns.slice(0,Q0).forEach((n,i)=>{const s=t[i%t.length];this.spawnVehicle(s,n.x,n.y,n.angle)});for(const n of this.map.pickupSpawns)this.pickups.push({id:n.id,x:n.x,y:n.y,kind:n.kind,weaponId:n.weaponId,vehicleWeapon:n.vehicleWeapon,powerupType:n.powerupType,respawnTimer:0});this.map.trainLoopWaypoints.length>=2&&(this.train.active=!0,this.train.x=this.map.trainLoopWaypoints[0].x,this.train.y=this.map.trainLoopWaypoints[0].y,this.train.waypointIndex=1)}addPlayer(e,t,n,i){const s=this.players.size,a=this.selectSafeSpawnPoint(),l=wt.length,o=new Set(Array.from(this.players.values(),d=>d.colorIndex%l));let c=((i??s)%l+l)%l;if(o.has(c)&&o.size<l){for(let d=0;d<l;d++)if(!o.has(d)){c=d;break}}const h={id:e,name:t,isBot:n,colorIndex:c,score:0,kills:0,deaths:0,tagTimeSec:0,isTagTarget:this.rules.config.mode==="tag"&&s===0,x:a.x,y:a.y,z:0,vz:0,vx:0,vy:0,angle:0,hp:It.maxHp,armor:0,alive:!0,respawnTimer:0,invulnTimer:It.respawnInvulnSec,invisTimer:0,electroTimer:0,electroCooldown:0,doubleDamageTimer:0,fastReloadTimer:0,stunTimer:0,stunCooldown:0,throwChargeSec:0,pendingExit:!1,wantedLevel:0,crimeScore:0,wantedCooldownTimer:0,vehicleId:null,weapons:[{id:"fist",ammo:1/0}],activeWeaponIndex:0,fireCooldown:0,lastEnterExitPressed:!1,lastNextWeaponPressed:!1,lastPrevWeaponPressed:!1,lastWeaponSlotMask:0,lastJumpPressed:!1,lastSpecialPressed:!1,lastDamageBy:null};return this.players.set(e,h),this.rules.combatants.push(h),h}spawnVehicle(e,t,n,i,s=!1){const a=ct[e],l=this.nextEntitySeq++,o=`veh_${l}`,c={id:o,numericId:1e3+l,category:e,x:t,y:n,z:0,vz:0,vx:0,vy:0,angle:i,turretAngle:i,gear:1,hp:a.maxHp,maxHp:a.maxHp,driverId:null,sirenActive:!1,honking:!1,braking:!1,handbraking:!1,skidding:!1,tireCoat:0,throttleActive:!1,isSmoking:!1,isBurning:!1,onFire:!1,burnTimer:0,burnGraceTimer:0,bombTimer:0,chainExplosionTimer:0,doorTimer:0,damageMask:0,hitFlashTimer:0,exploded:!1,isPoliceNpc:s,policeTargetId:null,vehicleWeapon:null,vehicleWeaponAmmo:0,vehicleFireCooldown:0};return this.vehicles.set(o,c),c}applyInput(e,t){this.latestInputs.set(e,t)}step(e){if(!this.rules.isFinished()){this.elapsedSec+=e,this.recentExplosions.length=0,this.recentSparks.length=0,this.recentBloodSparks.length=0,this.recentCollisions.length=0,this.recentShots.length=0,this.recentMeleeHits.length=0,this.recentPickups.length=0,this.recentScorePopups.length=0,this.recentHudNotices.length=0,this.recentWantedIncreases.length=0,this.activeLightningArcs.length=0,this.recentWaterJets.length=0;for(const t of this.players.values())t.isShockedThisTick=!1;for(const t of this.npcManager.pedestrians)t.isShockedThisTick=!1;for(const t of this.players.values())t.isBot&&t.alive&&this.latestInputs.set(t.id,this.computeBotInput(t,e));for(const t of this.players.values())this.updatePlayer(t,e);for(const t of this.vehicles.values())this.updateVehicle(t,e);this.resolveVehicleCollisions(),this.npcManager.step(e),this.updatePoliceAI(e),this.updateGuards(e),this.resolveActorCollisions(),this.updateHazards(e),this.updateFireZones(e),this.updateProjectiles(e),this.updatePickups(e),this.updateTrain(e),this.updatePlayerCorpses(e);for(const t of this.players.values())!t.isShockedThisTick&&t.shockProgress&&(t.shockProgress=0);for(const t of this.npcManager.pedestrians)!t.isShockedThisTick&&t.shockProgress&&(t.shockProgress=0);this.updateBurningEntities(e),this.rules.tick(e)}}updatePlayer(e,t){if(!e.alive){e.respawnTimer-=t,e.respawnTimer<=0&&this.respawnPlayer(e);return}if(e.invulnTimer>0&&(e.invulnTimer=Math.max(0,e.invulnTimer-t)),e.invisTimer>0&&(e.invisTimer=Math.max(0,e.invisTimer-t)),e.electroTimer>0&&(e.electroTimer=Math.max(0,e.electroTimer-t)),e.electroCooldown>0&&(e.electroCooldown=Math.max(0,e.electroCooldown-t)),e.doubleDamageTimer>0&&(e.doubleDamageTimer=Math.max(0,e.doubleDamageTimer-t)),e.fastReloadTimer>0&&(e.fastReloadTimer=Math.max(0,e.fastReloadTimer-t)),e.stunCooldown>0&&(e.stunCooldown=Math.max(0,e.stunCooldown-t)),e.fireCooldown>0&&(e.fireCooldown=Math.max(0,e.fireCooldown-t)),(e.vehicleRamCooldown??0)>0&&(e.vehicleRamCooldown=Math.max(0,(e.vehicleRamCooldown??0)-t)),e.electroTimer>0&&e.electroCooldown<=0&&e.vehicleId===null){for(const g of this.players.values())if(!(g.id===e.id||!g.alive||g.vehicleId!==null)&&Math.hypot(g.x-e.x,g.y-e.y)<=1.2){this.damagePlayer(g.id,50,e.id,ot.WEAPON),g.stunTimer=1.5,e.electroCooldown=1;break}}if(e.stunTimer>0){e.stunTimer=Math.max(0,e.stunTimer-t),e.vx=0,e.vy=0,e.stunTimer===0&&(e.stunCooldown=1.5);return}if(e.wantedLevel===1){const g=Ms[0];this.npcManager.policeSpottingPlayer.get(e.id)??!1?e.wantedCooldownTimer=0:g.cooldownSec>0&&(e.wantedCooldownTimer+=t,e.wantedCooldownTimer>=g.cooldownSec&&this.clearWantedLevel(e.id))}const n=this.latestInputs.get(e.id);if(!n)return;const i=(n.actions&Ne.NEXT_WEAPON)!==0,s=(n.actions&Ne.PREV_WEAPON)!==0;i&&!e.lastNextWeaponPressed&&e.weapons.length>1&&(e.activeWeaponIndex=(e.activeWeaponIndex+1)%e.weapons.length,e.throwChargeSec=0),s&&!e.lastPrevWeaponPressed&&e.weapons.length>1&&(e.activeWeaponIndex=(e.activeWeaponIndex-1+e.weapons.length)%e.weapons.length,e.throwChargeSec=0),e.lastNextWeaponPressed=i,e.lastPrevWeaponPressed=s;const a=n.actions&(Ne.WEAPON_1|Ne.WEAPON_2|Ne.WEAPON_3);if(!e.vehicleId){const g=a&~e.lastWeaponSlotMask,m=(g&Ne.WEAPON_1)!==0?0:(g&Ne.WEAPON_2)!==0?1:(g&Ne.WEAPON_3)!==0?2:-1;m>=0&&m<e.weapons.length&&(e.activeWeaponIndex=m,e.throwChargeSec=0)}e.lastWeaponSlotMask=a;const l=(n.actions&Ne.ENTER_EXIT)!==0;if(l&&!e.lastEnterExitPressed)if(e.vehicleId){const g=this.vehicles.get(e.vehicleId);g&&Math.hypot(g.vx,g.vy)>4?e.pendingExit=!0:this.exitVehicle(e)}else this.tryEnterNearestVehicle(e);if(e.lastEnterExitPressed=l,e.vehicleId){const g=this.vehicles.get(e.vehicleId);if(!g||g.exploded)e.vehicleId=null,e.pendingExit=!1;else{if(e.pendingExit){if(g.vx*=Math.max(0,1-5.5*t),g.vy*=Math.max(0,1-5.5*t),Math.hypot(g.vx,g.vy)<=4){this.exitVehicle(e);return}}else this.driveVehicle(e,g,n,t);if(e.x=g.x,e.y=g.y,e.angle=g.angle,g.category==="ambulance"&&e.hp<It.maxHp&&(e.hp=Math.min(It.maxHp,e.hp+5*t)),!["police","ambulance","firetruck","swat"].includes(g.category))for(const p of this.map.paintShops)Math.hypot(g.x-p.x,g.y-p.y)<4.5&&(e.wantedLevel>0||g.hp<g.maxHp)&&e.score>=1e3&&(e.score-=1e3,g.hp=g.maxHp,g.burnTimer=0,g.isSmoking=!1,g.isBurning=!1,this.clearWantedLevel(e.id));return}}const o=(n.actions&Ne.CAMERA_PAN)!==0;if(o)o&&e.z===0&&(e.vx=0,e.vy=0);else{const g=(n.actions&Ne.TANK_MODE)!==0,m=(n.actions&Ne.SPRINT)!==0?It.sprintSpeed:It.walkSpeed;if(g){e.angle+=n.moveX*4.2*t;const p=-n.moveY;if(e.z===0){const S=p>=0?m:m*.65;e.vx=Math.cos(e.angle)*p*S,e.vy=Math.sin(e.angle)*p*S}else{const S=p!==0?p*(p>=0?m:m*.65):Math.hypot(e.vx,e.vy);e.vx=Math.cos(e.angle)*S,e.vy=Math.sin(e.angle)*S}}else e.vx=n.moveX*m,e.vy=n.moveY*m,e.angle=n.aimAngle}const c=(n.actions&Ne.JUMP_HANDBRAKE)!==0;if(c&&!e.lastJumpPressed&&e.z===0&&(e.vz=10.8),e.lastJumpPressed=c,e.z>0||e.vz!==0){e.z+=e.vz*t,e.vz-=18*t;const g=this.getVehicleTopAtPoint(e.x,e.y);g!==null&&e.vz<=0&&e.z<=g+.05?(e.z=g+.05,e.vz=4.5):e.z<=0&&(g!==null?(e.z=g+.05,e.vz=4.5):(e.z=0,e.vz=0))}const h=e.x+e.vx*t,d=e.y+e.vy*t;if(this.isPointBlocked(h,e.y,.45)||(e.x=h),this.isPointBlocked(e.x,d,.45)||(e.y=d),this.resolveActorVehicleBlocking(e,.45,e.z),e.z===0&&this.getTileAtWorld(e.x,e.y)===Ce.WATER){this.killPlayer(e,null,ot.SUICIDE_OR_COP);return}const u=e.weapons[e.activeWeaponIndex]??e.weapons[0],f=si[u.id],x=(n.actions&Ne.FIRE)!==0;f.isThrowable?x&&e.fireCooldown<=0&&u.ammo>0?e.throwChargeSec=Math.min(1.5,e.throwChargeSec+t):!x&&e.throwChargeSec>0&&(this.fireWeapon(e,e.throwChargeSec),e.throwChargeSec=0):x&&e.fireCooldown<=0&&this.fireWeapon(e,0)}getVehicleTopAtPoint(e,t,n=.4){let i=null;for(const s of this.vehicles.values())if(!(s.exploded||s.category==="train")&&ln(e,t,n,s).hit){const a=s.z+ct[s.category].heightMeters;(i===null||a>i)&&(i=a)}return i}resolveActorVehicleBlocking(e,t,n=0){for(const i of this.vehicles.values()){if(i.exploded||i.category==="train")continue;const s=i.z+ct[i.category].heightMeters;if(n>=s-.1)continue;const a=ln(e.x,e.y,t,i);if(!a.hit)continue;const l=e.x+a.nx*a.penetration,o=e.y+a.ny*a.penetration;this.isPointBlocked(l,o,t)?(this.isPointBlocked(l,e.y,t)||(e.x=l),this.isPointBlocked(e.x,o,t)||(e.y=o)):(e.x=l,e.y=o)}}tryMoveActorWithBlocking(e,t,n,i){const s=e.x+n,a=e.y+i;if(!this.isPointBlocked(s,a,t))return e.x=s,e.y=a,!0;let l=!1;return Math.abs(n)>1e-6&&!this.isPointBlocked(s,e.y,t)&&(e.x=s,l=!0),Math.abs(i)>1e-6&&!this.isPointBlocked(e.x,a,t)&&(e.y=a,l=!0),l}resolveActorCollisions(){const e=[];for(const n of this.players.values())!n.alive||n.vehicleId!==null||n.z>=1||e.push({ref:n,radius:.45,z:n.z,id:n.id});for(const n of this.npcManager.pedestrians)n.alive&&e.push({ref:n,radius:.4,z:0,id:n.id});for(const n of this.guards)n.hp<=0||e.push({ref:n,radius:.4,z:0,id:n.id});if(e.length<2)return;const t=8;for(let n=0;n<t;n++){let i=!1;for(let s=0;s<e.length;s++){const a=e[s];for(let l=s+1;l<e.length;l++){const o=e[l],c=a.radius+o.radius,h=o.ref.x-a.ref.x,d=o.ref.y-a.ref.y;if(Math.abs(h)>=c||Math.abs(d)>=c)continue;const u=Math.hypot(h,d);if(u>=c)continue;i=!0;let f,x;if(u>1e-6)f=h/u,x=d/u;else{const y=(s*7+l*13)%8*(Math.PI/4);f=Math.cos(y),x=Math.sin(y)}const m=(c-u)*.5,p=this.tryMoveActorWithBlocking(a.ref,a.radius,-f*m,-x*m),S=this.tryMoveActorWithBlocking(o.ref,o.radius,f*m,x*m);!p&&S?this.tryMoveActorWithBlocking(o.ref,o.radius,f*m,x*m):p&&!S&&this.tryMoveActorWithBlocking(a.ref,a.radius,-f*m,-x*m)}}if(!i)break}for(const n of e)this.resolveActorVehicleBlocking(n.ref,n.radius,n.z)}hasNearbyPoliceWitness(e,t,n,i=28){for(const s of this.npcManager.pedestrians)if(s.alive&&(s.role==="cop"||s.role==="swat_trooper"||s.role==="agent"||s.role==="soldier")&&Math.hypot(s.x-e,s.y-t)<=i)return!0;for(const s of this.vehicles.values()){if(s.id===n||s.exploded||s.category!=="police")continue;if(s.driverId!==null&&!this.players.has(s.driverId)&&(s.isPoliceNpc||s.aiDriver?.role==="police")&&Math.hypot(s.x-e,s.y-t)<=i)return!0}return!1}tryEnterNearestVehicle(e){let t=null,n=3.5;for(const i of this.vehicles.values()){if(i.exploded||i.category==="train")continue;const s=Math.hypot(i.x-e.x,i.y-e.y);s<n&&(n=s,t=i)}if(t){const i=t.driverId!==null&&!this.players.has(t.driverId),s=t.category==="police"&&i&&(t.isPoliceNpc||t.aiDriver?.role==="police");if((t.isNpc||i)&&t.driverId!==null)this.npcManager.handleCarjack(t,e.id);else if(t.driverId!==null&&t.driverId!==e.id){const a=this.players.get(t.driverId);a&&this.exitVehicle(a)}t.isPoliceNpc=!1,t.policeTargetId=null,t.driverId=e.id,t.doorTimer=.4,e.vehicleId=t.id,e.pendingExit=!1,e.x=t.x,e.y=t.y,t.category==="police"&&e.wantedLevel<1&&(s||this.hasNearbyPoliceWitness(e.x,e.y,t.id))&&this.addCrimeScore(e.id,Ms[0].crimeScoreThreshold),this.rules.addActionPoints(e.id,50),this.recentScorePopups.push({x:t.x,y:t.y,z:t.z+.8,amount:50,category:"carjack"}),this.recentHudNotices.push({playerId:e.id,kind:"vehicle",text:ct[t.category].name.toUpperCase()})}}exitVehicle(e){const t=e.vehicleId?this.vehicles.get(e.vehicleId):null;if(t){t.driverId=null,t.honking=!1,t.doorTimer=.4;const n=t.x+Math.cos(t.angle+Math.PI/2)*2,i=t.y+Math.sin(t.angle+Math.PI/2)*2;if(!this.isPointBlocked(n,i,.45))e.x=n,e.y=i;else{const s=t.x+Math.cos(t.angle-Math.PI/2)*2,a=t.y+Math.sin(t.angle-Math.PI/2)*2;this.isPointBlocked(s,a,.45)||(e.x=s,e.y=a)}for(const s of this.map.crushers)if(Math.hypot(t.x-s.x,t.y-s.y)<4.5&&!t.exploded){t.exploded=!0,t.hp=0;const a=Math.round(t.maxHp*10);this.rules.addActionPoints(e.id,a);break}}e.vehicleId=null,e.pendingExit=!1}driveVehicle(e,t,n,i){if((n.actions&Ne.CAMERA_PAN)!==0){t.honking=!1;return}if(t.z>.1){t.throttleActive=!1,t.braking=!1,t.honking=!1;return}const s=ct[t.category],a=(n.actions&Ne.SPECIAL)!==0;a&&s.specialAction==="water_cannon"&&(t.turretAngle+=n.moveX*2.5*i);const l=-n.moveY,o=a&&s.specialAction==="water_cannon"?0:n.moveX,c=(n.actions&Ne.JUMP_HANDBRAKE)!==0,h=Math.cos(t.angle),d=Math.sin(t.angle),u=t.vx*h+t.vy*d,f=nd(t),x=f>=3?.78:f===2?.9:1,g=s.maxSpeed*x,p=Math.hypot(t.vx,t.vy)/Math.max(1,g);t.gear=p<.35?1:p<.7?2:3;const S=t.gear===1?1.35:t.gear===2?1:.82;if(t.throttleActive=l>.05,t.handbraking=c,t.braking=u>.5&&l<-.05||c,!c&&Math.abs(l)>.05){const b=l<0&&u>.5?s.accel*(.45+s.brakeFriction*.25):s.accel*S;t.vx+=h*l*b*i,t.vy+=d*l*b*i}else c&&(t.vx*=Math.max(0,1-1.1*i),t.vy*=Math.max(0,1-1.1*i));const y=Math.min(1,Math.hypot(t.vx,t.vy)/6),M=u>=-.5?1:-1,I=c?1+s.handbrakeSlide*.8:1;t.angle+=o*s.turnRate*I*y*M*i;const w=Math.hypot(t.vx,t.vy);if(w>g&&(t.vx=t.vx/w*g,t.vy=t.vy/w*g),a&&!e.lastSpecialPressed&&(s.specialAction==="siren"||s.specialAction==="siren_heal")&&(t.sirenActive=!t.sirenActive),s.specialAction==="siren"||s.specialAction==="siren_heal"||s.specialAction==="water_cannon"?t.honking=!1:t.honking=a,e.lastSpecialPressed=a,(n.actions&Ne.FIRE)!==0&&s.specialAction==="water_cannon"&&this.fireWaterCannon(t,i),t.vehicleFireCooldown>0&&(t.vehicleFireCooldown=Math.max(0,t.vehicleFireCooldown-i)),(n.actions&Ne.FIRE)!==0&&t.vehicleWeapon&&t.vehicleWeaponAmmo>0&&t.vehicleFireCooldown<=0&&(t.vehicleWeaponAmmo-=1,t.vehicleWeapon==="car_bomb"?(t.bombTimer=5,t.vehicleFireCooldown=1):t.vehicleWeapon==="machine_gun"?(t.vehicleFireCooldown=.1,this.projectiles.push({id:`prj_${this.nextEntitySeq++}`,ownerId:e.id,weaponId:"smg",x:t.x+Math.cos(t.angle)*2.4,y:t.y+Math.sin(t.angle)*2.4,vx:Math.cos(t.angle)*48,vy:Math.sin(t.angle)*48,ttl:.6,damage:18,explosionRadius:0})):t.vehicleWeapon==="oil_slick"?(t.vehicleFireCooldown=.5,this.hazards.push({id:`haz_${this.nextEntitySeq++}`,kind:"oil",ownerId:e.id,x:t.x-Math.cos(t.angle)*2.6,y:t.y-Math.sin(t.angle)*2.6,armTimer:.3,ttl:20})):t.vehicleWeapon==="mine"&&(t.vehicleFireCooldown=.6,this.hazards.push({id:`haz_${this.nextEntitySeq++}`,kind:"mine",ownerId:e.id,x:t.x-Math.cos(t.angle)*2.6,y:t.y-Math.sin(t.angle)*2.6,armTimer:1,ttl:40})),t.vehicleWeaponAmmo<=0&&(t.vehicleWeapon=null)),s.specialAction==="water_cannon"&&(n.actions&Ne.FIRE)!==0)for(const b of this.players.values()){if(b.id===e.id||!b.alive||b.vehicleId)continue;const T=b.x-t.x,v=b.y-t.y,_=Math.hypot(T,v);_<10&&_>.1&&(b.x+=T/_*12*i,b.y+=v/_*12*i)}}updateVehicle(e,t){if(e.exploded){e.honking=!1;return}!e.driverId&&!e.isNpc&&(e.honking=!1);const n=ct[e.category];if(e.doorTimer>0&&(e.doorTimer=Math.max(0,e.doorTimer-t)),e.hitFlashTimer>0&&(e.hitFlashTimer=Math.max(0,e.hitFlashTimer-t)),(e.z>0||e.vz!==0)&&(e.z+=e.vz*t,e.vz-=18*t,e.z<=0&&(e.z=0,e.vz=0)),e.chainExplosionTimer>0&&(e.chainExplosionTimer-=t,e.chainExplosionTimer<=0)){e.chainExplosionTimer=0,this.explodeVehicle(e);return}if(e.bombTimer>0&&(e.bombTimer-=t,e.bombTimer<=0)){this.explodeVehicle(e,"EXPLODE_LARGE");return}const i=Math.cos(e.angle),s=Math.sin(e.angle),a=-s,l=i,o=e.vx*i+e.vy*s,c=e.vx*a+e.vy*l,h=e.handbraking?Math.max(.45,(1-n.handbrakeSlide)*2.2):Math.max(1.8,n.rearEndStability*2),d=c*Math.max(0,1-h*t),u=o*Math.max(0,1-(e.driverId?.55:2.5)*t);e.vx=i*u+a*d,e.vy=s*u+l*d;const f=Math.hypot(e.vx,e.vy),x=e.throttleActive&&f<6&&n.skidThreshold<.7;e.skidding=e.z<=.1&&(Math.abs(c)>n.skidThreshold*4.5||e.handbraking&&f>4||e.braking&&f>6||x),e.driverId||(e.handbraking=!1,e.braking=!1);const g=Math.hypot(e.vx*t,e.vy*t),m=Math.min(8,Math.max(1,Math.ceil(g/.5))),p=t/m;for(let w=0;w<m;w++)e.x+=e.vx*p,e.y+=e.vy*p,this.resolveVehicleBuildingCollisions(e);const S=this.getTileAtWorld(e.x,e.y);S===Ce.PARK?e.tireCoat=1:S===Ce.WATER?e.tireCoat=3:e.tireCoat!==2&&(e.tireCoat=0);const y=Math.hypot(e.vx,e.vy),M=e.z+n.heightMeters;let I=!1;for(const w of this.players.values()){if(!w.alive||w.vehicleId||w.id===e.driverId||w.z>=M-.1)continue;const b=ln(w.x,w.y,.45,e);if(!b.hit)continue;const T=w.x+b.nx*b.penetration,v=w.y+b.ny*b.penetration;if(this.isPointBlocked(T,v,.45)||(w.x=T,w.y=v),y>2.5&&(w.vehicleRamCooldown??0)<=0){const _=td(e,b.damageNx,b.damageNy,w.stunTimer>0);if(_>0){this.damagePlayer(w.id,_,e.driverId,ot.VEHICLE_RAM),w.vehicleRamCooldown=.45;const E=w.x+b.nx*.6,R=w.y+b.ny*.6;this.isPointBlocked(E,R,.45)||(w.x=E,w.y=R),e.tireCoat=2,I=!0}}}!I&&e.tireCoat===2&&y>.5&&(e.tireCoat=0),e.isSmoking=e.hp<=e.maxHp*.45,e.isBurning=e.hp<=e.maxHp*.2||e.onFire,e.hp>0&&e.isBurning&&(e.hp-=5*t),e.hp<=0&&!e.exploded&&e.chainExplosionTimer<=0&&e.bombTimer<=0&&(e.burnGraceTimer<=0?(e.burnGraceTimer=3,e.onFire=!0,e.isBurning=!0):(e.burnGraceTimer-=t,e.burnGraceTimer<=0&&this.explodeVehicle(e)))}applyVehicleQuadrantDamage(e,t,n){const i=t-e.x,s=n-e.y,a=Math.cos(e.angle),l=Math.sin(e.angle),o=i*a+s*l,c=-i*l+s*a;let h=0;o>=0?h=c<0?1:2:h=c<0?4:8,e.damageMask|=h,e.hitFlashTimer=.05}isBuildingTile(e,t){return e<0||t<0||e>=this.map.width||t>=this.map.height?!0:this.map.tiles[t*this.map.width+e]===Ce.BUILDING}resolveVehicleBuildingCollisions(e,t=!0){const n=ct[e.category],i=n.lengthMeters*.5,s=n.widthMeters*.5,a=this.map.tileSize,l=a*.5,o=Math.cos(e.angle),c=Math.sin(e.angle),h=-c,d=o,u=Math.abs(o)*i+Math.abs(h)*s,f=Math.abs(c)*i+Math.abs(d)*s,x=[[1,0],[0,1],[o,c],[h,d]];let g=0,m=e.x,p=e.y,S=0,y=0;for(let M=0;M<4;M++){const I=Math.floor((e.x-u)/a),w=Math.floor((e.x+u)/a),b=Math.floor((e.y-f)/a),T=Math.floor((e.y+f)/a);let v=0,_=0,E=0;for(let P=b;P<=T;P++)for(let L=I;L<=w;L++){if(!this.isBuildingTile(L,P))continue;const k=(L+.5)*a,O=(P+.5)*a,W=e.x-k,B=e.y-O;let te=!1,ie=1/0,ae=0,ve=0;for(let $=0;$<x.length;$++){const N=x[$][0],V=x[$][1],Z=W*N+B*V,j=Math.abs(o*N+c*V)*i+Math.abs(h*N+d*V)*s,oe=(Math.abs(N)+Math.abs(V))*l,le=j+oe-Math.abs(Z);if(le<=0){te=!0;break}const ye=Z>=0?1:-1,Te=N*ye,Ee=V*ye;let Le=!1;$===0?Le=this.isBuildingTile(L+(Te>0?1:-1),P):$===1?Le=this.isBuildingTile(L,P+(Ee>0?1:-1)):(Math.abs(Te)>.25&&this.isBuildingTile(L+Math.sign(Te),P)&&(Le=!0),Math.abs(Ee)>.25&&this.isBuildingTile(L,P+Math.sign(Ee))&&(Le=!0)),!Le&&le<ie&&(ie=le,ae=Te,ve=Ee)}te||ie===1/0||ie>v&&(v=ie,_=ae,E=ve)}if(v<=1e-4)break;e.x+=_*(v+.001),e.y+=E*(v+.001);const R=e.vx*_+e.vy*E;if(R<0){const P=-R;if(P>g){g=P,S=_,y=E;const L=Math.abs(o*_+c*E)*i+Math.abs(h*_+d*E)*s;m=e.x-_*L,p=e.y-E*L}e.vx-=1.3*R*_,e.vy-=1.3*R*E}}t&&g>3&&(this.recentSparks.push({x:m,y:p,vx:S*g*.35+e.vx*.5,vy:y*g*.35+e.vy*.5,paintHex:n.colorHex,kind:"scrape_spark"}),this.applyVehicleQuadrantDamage(e,m,p),g>12&&(e.hp-=g*.8*n.antiStrength))}resolveVehicleCollisions(){const e=Array.from(this.vehicles.values()).filter(t=>!t.exploded);for(let t=0;t<e.length;t++)for(let n=t+1;n<e.length;n++){const i=e[t],s=e[n],a=s.x-i.x,l=s.y-i.y,o=Math.hypot(a,l),c=2.8;if(o>.001&&o<c){const h=a/o,d=l/o,u=i.vx-s.vx,f=i.vy-s.vy,x=u*h+f*d,g=ct[i.category],m=ct[s.category],p=g.massRatio+m.massRatio,S=m.massRatio/p,y=g.massRatio/p,M=(c-o)*.5;if(i.x-=h*M,i.y-=d*M,s.x+=h*M,s.y+=d*M,this.resolveVehicleBuildingCollisions(i,!1),this.resolveVehicleBuildingCollisions(s,!1),x>3){i.isNpc&&(i.aiControlMode="physics"),s.isNpc&&(s.aiControlMode="physics");const I=x*.85;i.vx-=h*I*S,i.vy-=d*I*S,s.vx+=h*I*y,s.vy+=d*I*y;const w=Math.hypot(i.vx,i.vy),b=Math.hypot(s.vx,s.vy),T=w>.1?Math.max(.25,(i.vx*h+i.vy*d)/w):1,v=b>.1?Math.max(.25,(-s.vx*h-s.vy*d)/b):1;i.category==="tank"&&s.category!=="tank"?s.hp=0:s.category==="tank"&&i.category!=="tank"?i.hp=0:(i.category!=="tank"&&(i.hp-=x*.9*T*S*g.antiStrength),s.category!=="tank"&&(s.hp-=x*.9*v*y*m.antiStrength)),this.recentCollisions.push({x:(i.x+s.x)*.5,y:(i.y+s.y)*.5,speed:x})}}}}explodeVehicle(e,t="EXPLODE_NORMAL",n=null){if(e.exploded)return;e.exploded=!0,e.chainExplosionTimer=0,e.hp=0;const i=n??e.lastDamageBy??null,s=e.driverId;if(s){const l=this.players.get(s);l&&l.alive&&this.damagePlayer(l.id,999,s,ot.SUICIDE_OR_COP)}if(i&&i!==s&&this.rules.config.copsEnabled){let l=dn.civilianVehicleExplode;e.category==="police"?l=dn.policeCarExplode:e.category==="swat"?l=dn.swatVehicleExplode:e.category==="agent_car"?l=dn.agentVehicleExplode:(e.category==="tank"||e.category==="apc"||e.category==="land_roamer"||e.category==="armed_land_roamer")&&(l=dn.militaryVehicleExplode),this.addCrimeScore(i,l)}const a=e.category==="tank"||e.category==="truck"?"EXPLODE_LARGE":t;this.triggerExplosionEvent(e.x,e.y,a,120,i??s,t==="EXPLODE_LARGE"?ot.CAR_BOMB:ot.WEAPON,e.z)}findAutoAimAngle(e,t){let n=e.angle,i=.35;for(const s of this.players.values()){if(s.id===e.id||!s.alive)continue;const a=s.x-e.x,l=s.y-e.y,o=Math.hypot(a,l);if(o>t||o<.1)continue;const c=Math.atan2(l,a),h=Math.abs(Math.atan2(Math.sin(c-e.angle),Math.cos(c-e.angle)));h<i&&(i=h,n=c)}return n}fireWeapon(e,t){const n=e.weapons[e.activeWeaponIndex]??e.weapons[0],i=si[n.id];if(e.fireCooldown=e.fastReloadTimer>0?i.fireIntervalSec*.5:i.fireIntervalSec,e.invulnTimer=0,n.id==="fist"){this.recentShots.push({playerId:e.id,weaponId:"fist",x:e.x,y:e.y,isSilenced:!0});for(const a of this.players.values()){if(a.id===e.id||!a.alive||a.vehicleId!==null||a.invulnTimer>0||a.stunTimer>0||a.stunCooldown>0)continue;const l=Math.hypot(a.x-e.x,a.y-e.y);if(l<=i.rangeMeters){a.stunTimer=3;const o=l>1e-4?1/l:1;this.recordMeleeHit(e.id,a.x,a.y,l>1e-4?(a.x-e.x)*o:Math.cos(e.angle),l>1e-4?(a.y-e.y)*o:Math.sin(e.angle),!1,!1,!1)}}for(const a of this.npcManager.pedestrians){if(!a.alive||a.downed)continue;const l=Math.hypot(a.x-e.x,a.y-e.y);if(l<=i.rangeMeters){this.npcManager.damagePedestrian(a,i.damage,e.id);const o=l>1e-4?1/l:1;this.recordMeleeHit(e.id,a.x,a.y,l>1e-4?(a.x-e.x)*o:Math.cos(e.angle),l>1e-4?(a.y-e.y)*o:Math.sin(e.angle),!0,!a.alive,!!a.isCharred)}}return}if(n.ammo<=0){e.activeWeaponIndex=0;return}const s=this.findAutoAimAngle(e,i.rangeMeters);if(this.recentShots.push({playerId:e.id,weaponId:i.id,x:e.x,y:e.y,isSilenced:!!i.isSilenced}),i.id==="electro_gun"){Number.isFinite(n.ammo)&&(n.ammo=Math.max(0,n.ammo-10*(1/60)),n.ammo<=0&&(e.weapons.splice(e.activeWeaponIndex,1),e.activeWeaponIndex=0)),e.fireCooldown=0,this.fireElectroGun(e,s,i.rangeMeters);return}if(Number.isFinite(n.ammo)&&(n.ammo-=1,n.ammo<=0&&(e.weapons.splice(e.activeWeaponIndex,1),e.activeWeaponIndex=0)),i.isThrowable){const a=8+t*12,l=Math.cos(s)*a+e.vx*.65,o=Math.sin(s)*a+e.vy*.65;this.projectiles.push({id:`prj_${this.nextEntitySeq++}`,ownerId:e.id,weaponId:i.id,x:e.x+Math.cos(s)*.6,y:e.y+Math.sin(s)*.6,z:.6,vx:l,vy:o,vz:4.2+t*3,ttl:i.id==="grenade"?2.2:3,damage:e.doubleDamageTimer>0?i.damage*2:i.damage,explosionRadius:i.explosionRadius,isThrowable:!0,fuseTimer:i.id==="grenade"?2.2:void 0})}else{const a=i.id==="rocket"?28:i.id==="flamethrower"?16:45;for(let l=0;l<i.pellets;l++){const o=i.pellets>1?(l-(i.pellets-1)/2)*.1:0,c=s+o;this.projectiles.push({id:`prj_${this.nextEntitySeq++}`,ownerId:e.id,weaponId:i.id,x:e.x+Math.cos(c)*.8,y:e.y+Math.sin(c)*.8,vx:Math.cos(c)*a,vy:Math.sin(c)*a,ttl:i.rangeMeters/a,damage:e.doubleDamageTimer>0?i.damage*2:i.damage,explosionRadius:i.explosionRadius})}}this.rules.config.copsEnabled&&!i.isSilenced&&this.addCrimeScore(e.id,15)}fireElectroGun(e,t,n){const i=.016666666666666666,s=Math.PI/4;let a=0;const l=4;for(const o of this.npcManager.pedestrians){if(!o.alive||a>=l)continue;const c=o.x-e.x,h=o.y-e.y;if(Math.hypot(c,h)>n)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(h,c)-t),Math.cos(Math.atan2(h,c)-t)))<=s&&(a++,o.isShockedThisTick=!0,o.shockProgress=(o.shockProgress??0)+i,o.vx*=.2,o.vy*=.2,this.activeLightningArcs.push({startX:e.x,startY:e.y,startZ:e.z+.6,endX:o.x,endY:o.y,endZ:.6}),o.shockProgress>=2&&(o.isCharred=!0,this.npcManager.damagePedestrian(o,o.hp+999,e.id)))}for(const o of this.players.values()){if(!o.alive||o.id===e.id||o.vehicleId!==null||a>=l)continue;const c=o.x-e.x,h=o.y-e.y;if(Math.hypot(c,h)>n)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(h,c)-t),Math.cos(Math.atan2(h,c)-t)))<=s&&(a++,o.isShockedThisTick=!0,o.shockProgress=(o.shockProgress??0)+i,o.vx*=.2,o.vy*=.2,this.activeLightningArcs.push({startX:e.x,startY:e.y,startZ:e.z+.6,endX:o.x,endY:o.y,endZ:o.z+.6}),o.shockProgress>=2&&(o.isCharred=!0,this.damagePlayer(o.id,999,e.id,ot.WEAPON)))}for(const o of this.vehicles.values()){if(o.exploded||a>=l)continue;const c=o.x-e.x,h=o.y-e.y;if(Math.hypot(c,h)>n)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(h,c)-t),Math.cos(Math.atan2(h,c)-t)))<=s&&(a++,o.hp=Math.max(1,o.hp-3*i),this.activeLightningArcs.push({startX:e.x,startY:e.y,startZ:e.z+.6,endX:o.x,endY:o.y,endZ:o.z+.5}))}}fireWaterCannon(e,t){this.recentWaterJets.push({x:e.x,y:e.y,angle:e.angle,rangeMeters:14});const s=Math.cos(e.angle),a=Math.sin(e.angle);for(const l of this.npcManager.pedestrians){if(!l.alive)continue;const o=l.x-e.x,c=l.y-e.y,h=Math.hypot(o,c);if(h>14||h<.5)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(c,o)-e.angle),Math.cos(Math.atan2(c,o)-e.angle)))<=.4&&(l.onFire=!1,l.fireTimer=0,l.x+=s*12*t,l.y+=a*12*t)}for(const l of this.vehicles.values()){if(l.exploded||l.id===e.id)continue;const o=l.x-e.x,c=l.y-e.y;if(Math.hypot(o,c)>14)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(c,o)-e.angle),Math.cos(Math.atan2(c,o)-e.angle)))<=.4&&(l.onFire=!1,l.isBurning=!1,l.burnGraceTimer=0,l.hp<=l.maxHp*.2&&(l.hp=Math.ceil(l.maxHp*.25)))}for(let l=this.fireZones.length-1;l>=0;l--){const o=this.fireZones[l],c=o.x-e.x,h=o.y-e.y;Math.hypot(c,h)<=14&&Math.abs(Math.atan2(Math.sin(Math.atan2(h,c)-e.angle),Math.cos(Math.atan2(h,c)-e.angle)))<=.4&&this.fireZones.splice(l,1)}}updateProjectiles(e){for(let t=this.projectiles.length-1;t>=0;t--){const n=this.projectiles[t],i=n.x,s=n.y;if(n.x+=n.vx*e,n.y+=n.vy*e,n.ttl-=e,n.isThrowable){const c=(n.z??.5)+(n.vz??0)*e;let h=(n.vz??0)-16*e;if(c<=0){if(n.z=0,n.weaponId==="molotov"){this.detonateMolotov(n.x,n.y,n.ownerId),this.projectiles.splice(t,1);continue}n.vz=Math.abs(h)*.45,n.vx*=.72,n.vy*=.72}else n.z=c,n.vz=h;n.fuseTimer!==void 0&&(n.fuseTimer-=e)}let a=!1,l=!1;if(this.isPointBlocked(n.x,n.y,.15))n.weaponId==="grenade"?(this.isPointBlocked(n.x,s,.15)&&(n.vx=-n.vx*.65),this.isPointBlocked(i,n.y,.15)&&(n.vy=-n.vy*.65),n.x=i,n.y=s):(a=!0,l=!0,this.recentSparks.push({x:n.x,y:n.y,vx:-n.vx*.2,vy:-n.vy*.2,kind:"bullet_spark"}));else if(!n.isThrowable){for(const c of this.players.values())if(!(!c.alive||c.id===n.ownerId)&&Math.hypot(c.x-n.x,c.y-n.y)<1){if(n.weaponId==="flamethrower"&&(c.onFire=!0,c.fireTimer=5),n.explosionRadius===0){this.damagePlayer(c.id,n.damage,n.ownerId,n.killCause??ot.WEAPON);const h=Math.hypot(n.vx,n.vy)||1;this.recentBloodSparks.push({x:c.x,y:c.y,dirX:n.vx/h,dirY:n.vy/h,isFatal:!c.alive,isCharred:!!c.isCharred})}a=!0;break}if(!a){for(const c of this.npcManager.pedestrians)if(!(!c.alive||c.downed||c.id===n.ownerId)&&Math.hypot(c.x-n.x,c.y-n.y)<.9){if(n.weaponId==="flamethrower"&&(c.onFire=!0,c.fireTimer=5),n.explosionRadius===0){this.npcManager.damagePedestrian(c,n.damage,n.ownerId);const h=Math.hypot(n.vx,n.vy)||1;this.recentBloodSparks.push({x:c.x,y:c.y,dirX:n.vx/h,dirY:n.vy/h,isFatal:!c.alive,isCharred:!!c.isCharred})}a=!0;break}}if(!a){for(const c of this.vehicles.values())if(!c.exploded&&c.driverId!==n.ownerId&&Math.hypot(c.x-n.x,c.y-n.y)<1.6){n.weaponId==="flamethrower"&&(c.onFire=!0),this.recentSparks.push({x:n.x,y:n.y,vx:-n.vx*.2,vy:-n.vy*.2,kind:"bullet_spark"}),this.applyVehicleQuadrantDamage(c,n.x,n.y),c.hp-=n.damage,n.ownerId&&(c.lastDamageBy=n.ownerId),a=!0;break}}}const o=n.fuseTimer!==void 0?n.fuseTimer<=0:n.ttl<=0;(a||o)&&(n.weaponId==="molotov"?this.detonateMolotov(n.x,n.y,n.ownerId):l&&n.weaponId==="rocket"?this.spawnFireZone(n.x,n.y,1.8,4,n.ownerId,!0):n.weaponId==="flamethrower"&&this.spawnFireZone(n.x,n.y,1.2,2.5,n.ownerId,!1),n.explosionRadius>0&&n.weaponId!=="molotov"&&this.triggerExplosionEvent(n.x,n.y,"EXPLODE_NORMAL",n.damage,n.ownerId,ot.WEAPON,0,n.explosionRadius),this.projectiles.splice(t,1))}}detonateMolotov(e,t,n){this.spawnFireZone(e,t,3.5,5,n,!1);for(const s of this.vehicles.values())s.exploded||Math.hypot(s.x-e,s.y-t)<=3.5&&(s.onFire=!0);for(const s of this.npcManager.pedestrians)s.alive&&Math.hypot(s.x-e,s.y-t)<=3.5&&(s.onFire=!0,s.fireTimer=5);for(const s of this.players.values())s.alive&&Math.hypot(s.x-e,s.y-t)<=3.5&&(s.onFire=!0,s.fireTimer=5)}spawnFireZone(e,t,n,i,s,a=!1){const l={id:`fire_${this.nextEntitySeq++}`,x:e,y:t,z:0,radius:n,ttl:i,maxTtl:i,ownerId:s,isWallFire:a};return this.fireZones.push(l),l}updateBurningEntities(e){const t=this.npcManager.pedestrians;for(const n of t)if(!(!n.alive||!n.onFire)){n.state="flee",n.hp-=12*e,n.fireTimer!==void 0&&(n.fireTimer-=e,n.fireTimer<=0&&(n.onFire=!1));for(const i of t)!i.alive||i.id===n.id||i.onFire||Math.hypot(i.x-n.x,i.y-n.y)<=1.1&&(i.onFire=!0,i.fireTimer=5,i.state="flee");n.hp<=0&&(n.isCharred=!0,n.onFire=!1,this.npcManager.damagePedestrian(n,n.hp+10,null))}for(const n of this.players.values())if(!(!n.alive||!n.onFire)){if(n.fireTimer!==void 0&&(n.fireTimer-=e,n.fireTimer<=0)){n.onFire=!1;continue}this.damagePlayer(n.id,12*e,n.lastDamageBy,ot.WEAPON),n.alive||(n.isCharred=!0,n.onFire=!1)}}updateFireZones(e){for(let t=this.fireZones.length-1;t>=0;t--){const n=this.fireZones[t];n.ttl-=e,n.ttl<=0&&this.fireZones.splice(t,1)}}triggerExplosionEvent(e,t,n,i,s,a=ot.WEAPON,l=0,o){const c=Er[n],h=o??c.radiusMeters,d={eventId:this.nextEntitySeq++,x:e,y:t,z:l,radius:h,explosionClass:n,attackerId:s};this.recentExplosions.push(d),this.npcManager.notifyDangerEvent(e,t,"explosion",s);const u=n==="EXPLODE_LARGE"?16:n==="EXPLODE_SMALL"?8:12;for(const f of this.players.values()){if(!f.alive)continue;const x=f.x-e,g=f.y-t,m=Math.hypot(x,g);if(m<=h){const p=1-m/(h+.5),S=i*p;this.damagePlayer(f.id,S,s,a);const y=m>.001?x/m:1,M=m>.001?g/m:0;f.vx+=y*u*p,f.vy+=M*u*p,f.vz=Math.max(f.vz,4+4.5*p)}}for(const f of this.npcManager.pedestrians){if(!f.alive)continue;const x=Math.hypot(f.x-e,f.y-t);if(x<=h){const g=i*(1-x/(h+.5));this.npcManager.damagePedestrian(f,g,s)}}for(const f of this.vehicles.values()){if(f.exploded)continue;const x=f.x-e,g=f.y-t,m=Math.hypot(x,g);if(m<=h){const p=1-m/(h+.5);f.hp-=i*p,s&&(f.lastDamageBy=s);const S=m>.001?x/m:1,y=m>.001?g/m:0,M=Math.max(.5,ct[f.category].massRatio);f.vx+=S*u*p/M,f.vy+=y*u*p/M,f.vz=Math.max(f.vz,(3.2+4*p)/M),f.hp<=0&&f.chainExplosionTimer<=0&&(f.chainExplosionTimer=.12+this.nextEntitySeq++%23*.01)}}return d}triggerExplosion(e,t,n,i,s,a,l="EXPLODE_NORMAL"){this.triggerExplosionEvent(e,t,l,i,s,a,0,n)}updatePoliceAI(e){this.npcManager.updatePoliceAndMilitary(e)}summonGang(e){const t=this.players.get(e);if(!t||!t.alive)return;const i=4-this.guards.filter(s=>s.ownerId===e).length;for(let s=0;s<i;s++){const a=s/4*Math.PI*2;this.guards.push({id:`grd_${this.nextEntitySeq++}`,ownerId:e,x:t.x+Math.cos(a)*1.8,y:t.y+Math.sin(a)*1.8,hp:60,fireCooldown:0})}}updateGuards(e){for(let t=this.guards.length-1;t>=0;t--){const n=this.guards[t];if(n.hp<=0){this.guards.splice(t,1);continue}const i=this.players.get(n.ownerId);if(!i||!i.alive){this.guards.splice(t,1);continue}n.fireCooldown>0&&(n.fireCooldown=Math.max(0,n.fireCooldown-e));const s=i.x-n.x,a=i.y-n.y,l=Math.hypot(s,a);if(l>3.5&&(n.x+=s/l*5*e,n.y+=a/l*5*e),this.resolveActorVehicleBlocking(n,.4,0),n.fireCooldown<=0){let o=null,c=18;for(const h of this.players.values()){if(h.id===n.ownerId||!h.alive)continue;const d=Math.hypot(h.x-n.x,h.y-n.y);d<c&&(c=d,o=h)}if(o){n.fireCooldown=.45;const h=Math.atan2(o.y-n.y,o.x-n.x);this.projectiles.push({id:`prj_${this.nextEntitySeq++}`,ownerId:n.ownerId,weaponId:"pistol",x:n.x+Math.cos(h)*.6,y:n.y+Math.sin(h)*.6,vx:Math.cos(h)*42,vy:Math.sin(h)*42,ttl:.6,damage:20,explosionRadius:0})}}}}updateHazards(e){for(let t=this.hazards.length-1;t>=0;t--){const n=this.hazards[t];if(n.ttl-=e,n.armTimer>0&&(n.armTimer=Math.max(0,n.armTimer-e)),n.ttl<=0){this.hazards.splice(t,1);continue}if(n.armTimer>0)continue;let i=!1;for(const s of this.vehicles.values())if(!s.exploded&&Math.hypot(s.x-n.x,s.y-n.y)<2){if(n.kind==="oil"){s.throttleActive&&(s.angle+=.45),i=!0;break}else if(n.kind==="mine"){this.triggerExplosion(n.x,n.y,5.5,110,n.ownerId,ot.WEAPON,"EXPLODE_SMALL"),i=!0;break}}i&&this.hazards.splice(t,1)}}updatePickups(e){for(const t of this.pickups){if(t.respawnTimer>0){t.respawnTimer=Math.max(0,t.respawnTimer-e);continue}for(const n of this.players.values())if(n.alive&&Math.hypot(n.x-t.x,n.y-t.y)<1.8){if(t.kind==="health")n.hp=It.maxHp,t.respawnTimer=25,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Health"});else if(t.kind==="armor")n.armor=It.maxArmor,t.respawnTimer=25,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Armor"});else if(t.kind==="bribe")this.clearWantedLevel(n.id),t.respawnTimer=45,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Police Bribe"});else if(t.kind==="powerup")t.powerupType==="invuln"&&(n.invulnTimer=15,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Invulnerability"})),t.powerupType==="invis"&&(n.invisTimer=20,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Invisibility"})),t.powerupType==="electro"&&(n.electroTimer=15,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"ElectroFingers"})),t.powerupType==="double_damage"&&(n.doubleDamageTimer=15,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Double Damage"})),t.powerupType==="fast_reload"&&(n.fastReloadTimer=15,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Fast Reload"})),t.powerupType==="gang"&&(this.summonGang(n.id),this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Gang Support"})),t.respawnTimer=45;else if(t.kind==="vehicle_weapon"&&t.vehicleWeapon&&n.vehicleId){const i=this.vehicles.get(n.vehicleId);i&&(i.vehicleWeapon=t.vehicleWeapon,i.vehicleWeaponAmmo=t.vehicleWeapon==="machine_gun"?50:10,t.respawnTimer=25,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:t.vehicleWeapon==="machine_gun"?"Vehicle Machine Guns":t.vehicleWeapon}))}else t.kind==="weapon"&&t.weaponId&&(this.giveWeapon(n,t.weaponId),t.respawnTimer=25,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:si[t.weaponId].name}));t.respawnTimer>0&&this.recentPickups.push({playerId:n.id,x:n.x,y:n.y});break}}}giveWeapon(e,t){const n=si[t],i=e.weapons.find(s=>s.id===t);i?i.ammo=Math.min(n.maxAmmo,i.ammo+n.pickupAmmo):(e.weapons.push({id:t,ammo:n.pickupAmmo}),e.activeWeaponIndex=e.weapons.length-1)}updateTrain(e){if(!this.train.active||this.map.trainLoopWaypoints.length<2)return;const t=ct.train.maxSpeed;this.train.speed===void 0&&(this.train.speed=t),this.train.stationPhase||(this.train.stationPhase="cruise"),this.train.stationTimer===void 0&&(this.train.stationTimer=0);const n=c=>this.train.x>=c.x&&this.train.x<=c.x+c.w&&this.train.y>=c.y&&this.train.y<=c.y+c.h;for(const c of this.map.trainStations)n(c.stop)&&this.train.stationPhase==="entry"?(this.train.stationPhase="platform",this.train.stationTimer=2,this.train.speed=0,this.train.currentStationId=c.id):n(c.entry)&&this.train.stationPhase==="cruise"?(this.train.stationPhase="entry",this.train.currentStationId=c.id):n(c.exit)&&(this.train.stationPhase==="exit"||this.train.stationPhase==="entry")&&(this.train.stationPhase="cruise",this.train.currentStationId=null);if(this.train.stationPhase==="platform"){this.train.stationTimer-=e,this.train.speed=0,this.train.stationTimer<=0&&(this.train.stationPhase="exit");return}this.train.stationPhase==="entry"?this.train.speed=Math.max(4,this.train.speed-14*e):this.train.speed=Math.min(t,this.train.speed+12*e);const i=this.map.trainLoopWaypoints[this.train.waypointIndex],s=i.x-this.train.x,a=i.y-this.train.y,l=Math.hypot(s,a),o=this.train.speed;l<o*e?(this.train.x=i.x,this.train.y=i.y,this.train.waypointIndex=(this.train.waypointIndex+1)%this.map.trainLoopWaypoints.length):(this.train.angle=Math.atan2(a,s),this.train.x+=s/l*o*e,this.train.y+=a/l*o*e)}damagePlayer(e,t,n,i=ot.WEAPON){const s=this.players.get(e);if(!s||!s.alive||s.invulnTimer>0)return;s.lastDamageBy=n;let a=t;if(s.armor>0){const l=Math.min(s.armor,a);s.armor-=l,a-=l}s.hp=Math.max(0,s.hp-a),s.hp<=0&&this.killPlayer(s,n,i)}updatePlayerCorpses(e){for(let t=this.playerCorpses.length-1;t>=0;t--)this.playerCorpses[t].timer-=e,this.playerCorpses[t].timer<=0&&this.playerCorpses.splice(t,1)}killPlayer(e,t,n){if(e.alive=!1,e.respawnTimer=It.respawnWaitSec,e.pendingExit=!1,e.throwChargeSec=0,this.playerCorpses.push({id:`pcorpse_${this.nextEntitySeq++}`,playerId:e.id,x:e.x,y:e.y,angle:e.angle,colorIndex:e.colorIndex,isCharred:!!e.isCharred,timer:Mx}),e.vehicleId){const i=this.vehicles.get(e.vehicleId);i&&(i.driverId=null),e.vehicleId=null}if(this.clearWantedLevel(e.id),this.rules.recordKill(t,e.id,n),t&&t!==e.id&&n!==ot.SUICIDE_OR_COP){const i=n===ot.VEHICLE_RAM?1e3:n===ot.CAR_BOMB?3e3:2e3,s=n===ot.VEHICLE_RAM?"kill_ram":n===ot.CAR_BOMB?"kill_bomb":"kill_weapon";this.recentScorePopups.push({x:e.x,y:e.y,z:e.z+1,amount:i,category:s}),this.players.get(t)&&this.recentHudNotices.push({playerId:t,kind:"kill",text:`You wasted ${e.name}`}),this.rules.config.copsEnabled&&this.addCrimeScore(t,50)}else this.recentHudNotices.push({playerId:e.id,kind:"kill",text:`${e.name} committed suicide`})}minDistanceToPlayers(e,t,n){let i=1/0;for(const s of this.players.values()){if(n&&s.id===n)continue;const a=Math.hypot(s.x-e,s.y-t);a<i&&(i=a)}return i}isOutsideAllPlayersVisibility(e,t,n){return this.minDistanceToPlayers(e,t,n)>zn}selectSafeSpawnPoint(e){if(!Array.from(this.players.values()).some(c=>c.id!==e))return this.map.spawnPoints[0];let n=null,i=null;for(const c of this.map.spawnPoints){const h=this.minDistanceToPlayers(c.x,c.y,e);(!i||h>i.minDist)&&(i={x:c.x,y:c.y,minDist:h}),h>zn&&(!n||h>n.minDist)&&(n={x:c.x,y:c.y,minDist:h})}if(n)return{x:n.x,y:n.y};const{width:s,height:a,tileSize:l,tiles:o}=this.map;for(let c=2;c<a-2;c++)for(let h=2;h<s-2;h++){const d=o[c*s+h];if(d!==Ce.SIDEWALK&&d!==Ce.PARK)continue;const u=(h+.5)*l,f=(c+.5)*l,x=this.minDistanceToPlayers(u,f,e);(!i||x>i.minDist)&&(i={x:u,y:f,minDist:x}),x>zn&&(!n||x>n.minDist)&&(n={x:u,y:f,minDist:x})}return n?{x:n.x,y:n.y}:i?{x:i.x,y:i.y}:this.map.spawnPoints[0]}respawnPlayer(e){const t=this.selectSafeSpawnPoint(e.id);e.x=t.x,e.y=t.y,e.z=0,e.vz=0,e.vx=0,e.vy=0,e.stunTimer=0,e.stunCooldown=0,e.hp=It.maxHp,e.armor=0,e.alive=!0,e.invulnTimer=It.respawnInvulnSec,e.invisTimer=0,e.electroTimer=0,e.electroCooldown=0,e.doubleDamageTimer=0,e.fastReloadTimer=0,e.weapons=[{id:"fist",ammo:1/0}],e.activeWeaponIndex=0,e.botTargetId=null,e.botTargetTimer=0}addCrimeScore(e,t){const n=this.players.get(e);if(!n||!this.rules.config.copsEnabled)return;n.crimeScore+=t,n.wantedCooldownTimer=0;let i=0;for(const s of Ms)s.level<=this.rules.config.maxWantedLevel&&n.crimeScore>=s.crimeScoreThreshold&&(i=s.level);i>n.wantedLevel&&this.recentWantedIncreases.push(e),n.wantedLevel=i}clearWantedLevel(e){const t=this.players.get(e);t&&(t.wantedLevel=0,t.crimeScore=0,t.wantedCooldownTimer=0)}forceExitVehicle(e){const t=this.players.get(e);return!t||!t.alive||!t.vehicleId?!1:(this.exitVehicle(t),!0)}recordMeleeHit(e,t,n,i,s,a,l,o){this.recentMeleeHits.push({attackerId:e,x:t,y:n}),this.recentSparks.push({x:t,y:n,vx:i*4.5,vy:s*4.5,paintHex:16707722,kind:"bullet_spark"}),a&&this.recentBloodSparks.push({x:t,y:n,dirX:i,dirY:s,isFatal:l,isCharred:o})}spawnNpcProjectile(e,t,n,i,s,a,l,o,c=ot.WEAPON){this.projectiles.push({id:`prj_${this.nextEntitySeq++}`,ownerId:e,weaponId:t,x:n,y:i,vx:s,vy:a,ttl:l,damage:o,explosionRadius:0,killCause:c})}bustPlayer(e){const t=this.players.get(e);!t||!t.alive||(t.vehicleId&&this.exitVehicle(t),t.alive=!1,t.respawnTimer=It.respawnWaitSec,t.pendingExit=!1,t.throwChargeSec=0,t.vx=0,t.vy=0,this.clearWantedLevel(e),this.recentHudNotices.push({playerId:t.id,kind:"busted",text:"BUSTED!"}))}findNearestAvailableVehicle(e,t,n){let i=null,s=n;for(const a of this.vehicles.values()){if(a.exploded||a.category==="train"||a.driverId!==null)continue;const l=Math.hypot(a.x-e,a.y-t);l<s&&(s=l,i=a)}return i}driveBotTowards(e,t,n,i=!1){const s=e.vehicleId?this.vehicles.get(e.vehicleId):null,a=s?s.angle:e.angle,l=Math.atan2(n-e.y,t-e.x),o=Math.atan2(Math.sin(l-a),Math.cos(l-a)),c=Math.max(-1,Math.min(1,o*2)),h=i&&!e.lastEnterExitPressed?Ne.ENTER_EXIT:0;return{seq:0,moveX:c,moveY:i?0:-1,aimAngle:l,actions:h}}computeBotInput(e,t=1/60){const n=e.weapons.findIndex(m=>m.id!=="fist"&&m.ammo>0),i=n>=0;i&&e.weapons[e.activeWeaponIndex]?.id==="fist"&&(e.activeWeaponIndex=n);const s=[];for(const m of this.players.values())m.id===e.id||!m.alive||s.push({player:m,dist:Math.hypot(m.x-e.x,m.y-e.y)});if(s.sort((m,p)=>m.dist-p.dist),!i){const m=s[0],p=e.vehicleId?24:12;if(m&&m.dist<=p){const M=e.x+(e.x-m.player.x),I=e.y+(e.y-m.player.y);if(e.vehicleId)return this.driveBotTowards(e,M,I,!1);const w=this.findNearestAvailableVehicle(e.x,e.y,8);if(w){const T=Math.hypot(w.x-e.x,w.y-e.y),v=Math.atan2(w.y-e.y,w.x-e.x),_=T<=3&&!e.lastEnterExitPressed?Ne.ENTER_EXIT:0;return{seq:0,moveX:Math.cos(v),moveY:Math.sin(v),aimAngle:v,actions:Ne.SPRINT|_}}const b=Math.atan2(e.y-m.player.y,e.x-m.player.x);return{seq:0,moveX:Math.cos(b),moveY:Math.sin(b),aimAngle:b,actions:Ne.SPRINT}}if(e.vehicleId)return this.driveBotTowards(e,e.x,e.y,!0);let S=null,y=1/0;for(const M of this.pickups){if(M.kind!=="weapon"||M.respawnTimer>0)continue;const I=Math.hypot(M.x-e.x,M.y-e.y);I<y&&(y=I,S=M)}if(S){const M=S.x-e.x,I=S.y-e.y,w=Math.hypot(M,I)||1;return{seq:0,moveX:M/w,moveY:I/w,aimAngle:Math.atan2(I,M),actions:Ne.SPRINT}}return{seq:0,moveX:0,moveY:0,aimAngle:e.angle,actions:0}}if(s.length===0)return{seq:0,moveX:0,moveY:0,aimAngle:e.angle,actions:0};e.botTargetTimer=Math.max(0,(e.botTargetTimer??0)-t);const a=e.botTargetId?this.players.get(e.botTargetId):void 0;if(!a||!a.alive||e.botTargetTimer<=0){const m=s.slice(0,Math.min(2,s.length)),p=m[Math.floor(Math.random()*m.length)].player;e.botTargetId=p.id,e.botTargetTimer=4}const l=this.players.get(e.botTargetId),o=l.x-e.x,c=l.y-e.y,h=Math.hypot(o,c),d=Math.atan2(c,o);if(e.vehicleId){const m=h<=14;return this.driveBotTowards(e,l.x,l.y,m)}if(h>26){const m=this.findNearestAvailableVehicle(e.x,e.y,Math.min(24,h*.7));if(m){const p=Math.hypot(m.x-e.x,m.y-e.y),S=Math.atan2(m.y-e.y,m.x-e.x),y=p<=3&&!e.lastEnterExitPressed?Ne.ENTER_EXIT:0;return{seq:0,moveX:Math.cos(S),moveY:Math.sin(S),aimAngle:S,actions:Ne.SPRINT|y}}}const u=e.weapons[e.activeWeaponIndex]??e.weapons[0],f=si[u.id]?.rangeMeters??18,g=h<=Math.min(22,f)?Ne.FIRE:Ne.SPRINT;return{seq:0,moveX:h>4?o/h:0,moveY:h>4?c/h:0,aimAngle:d,actions:g}}getTileAtWorld(e,t){const n=Math.floor(e/this.map.tileSize),i=Math.floor(t/this.map.tileSize);return n<0||i<0||n>=this.map.width||i>=this.map.height?Ce.BUILDING:this.map.tiles[i*this.map.width+n]}isPointBlocked(e,t,n){const i=[[e-n,t-n],[e+n,t-n],[e-n,t+n],[e+n,t+n]];for(const[s,a]of i)if(this.getTileAtWorld(s,a)===Ce.BUILDING)return!0;return!1}}class Sx{constructor(e){this.input=e,this.root=document.createElement("div"),this.root.className="touch-overlay";const t=document.createElement("div");t.className="touch-left-zone",this.stickBase=document.createElement("div"),this.stickBase.className="touch-stick-base",this.stickKnob=document.createElement("div"),this.stickKnob.className="touch-stick-knob",this.stickBase.appendChild(this.stickKnob),t.appendChild(this.stickBase);const n=document.createElement("div");n.className="touch-right-zone",this.fireBtn=this.makeHoldBtn("🔫 攻撃","touch-btn touch-btn-fire",Ne.FIRE),this.enterBtn=this.makeTapBtn("🚗 乗降","touch-btn touch-btn-enter",Ne.ENTER_EXIT),this.weaponBtn=document.createElement("button"),this.weaponBtn.type="button",this.weaponBtn.className="touch-btn touch-btn-small",this.weaponBtn.textContent="🔄 武器",this.preventDoubleTapZoom(this.weaponBtn),this.weaponBtn.addEventListener("pointerdown",i=>{i.preventDefault(),this.input.triggerOneShotAction(this.inVehicle?Ne.RADIO:Ne.NEXT_WEAPON)}),this.jumpBtn=this.makeHoldBtn("🦘 跳躍","touch-btn touch-btn-small",Ne.JUMP_HANDBRAKE),this.accelBtn=this.makePedalBtn("🔼 アクセル",-1,"accel"),this.brakeBtn=this.makePedalBtn("🔽 ブレーキ",1,"brake"),this.accelBtn.style.display="none",this.brakeBtn.style.display="none",n.append(this.enterBtn,this.weaponBtn,this.jumpBtn,this.fireBtn,this.brakeBtn,this.accelBtn),this.root.append(t,n),this.preventDoubleTapZoom(this.root),this.bindStickEvents(t)}root;stickBase;stickKnob;fireBtn;enterBtn;weaponBtn;jumpBtn;accelBtn;brakeBtn;stickPointerId=null;stickCenterX=0;stickCenterY=0;maxRadius=52;inVehicle=!1;controlMode="single_stick";preventDoubleTapZoom(e){e.addEventListener("touchend",t=>t.preventDefault(),{passive:!1}),e.addEventListener("dblclick",t=>t.preventDefault()),e.addEventListener("gesturestart",t=>t.preventDefault())}makePedalBtn(e,t,n){const i=document.createElement("button");i.type="button",i.className="touch-btn touch-btn-small",i.dataset.pedal=n,i.textContent=e,this.preventDoubleTapZoom(i),i.addEventListener("pointerdown",a=>{a.preventDefault(),this.input.setTouchPedal(t)});const s=()=>this.input.setTouchPedal(0);return i.addEventListener("pointerup",s),i.addEventListener("pointercancel",s),i.addEventListener("pointerleave",s),i}setControlMode(e){this.controlMode!==e&&(this.controlMode=e,this.refreshLayout())}makeHoldBtn(e,t,n){const i=document.createElement("button");i.type="button",i.className=t,i.textContent=e,this.preventDoubleTapZoom(i),i.addEventListener("pointerdown",a=>{a.preventDefault(),this.input.setTouchAction(n,!0)});const s=()=>this.input.setTouchAction(n,!1);return i.addEventListener("pointerup",s),i.addEventListener("pointercancel",s),i.addEventListener("pointerleave",s),i}makeTapBtn(e,t,n){const i=document.createElement("button");return i.type="button",i.className=t,i.textContent=e,this.preventDoubleTapZoom(i),i.addEventListener("pointerdown",s=>{s.preventDefault(),this.input.triggerOneShotAction(n)}),i}bindStickEvents(e){e.addEventListener("pointerdown",n=>{if(this.stickPointerId!==null)return;n.preventDefault(),this.stickPointerId=n.pointerId,e.setPointerCapture(n.pointerId);const i=this.stickBase.getBoundingClientRect();this.stickCenterX=i.left+i.width/2,this.stickCenterY=i.top+i.height/2,this.updateStick(n.clientX,n.clientY)}),e.addEventListener("pointermove",n=>{n.pointerId===this.stickPointerId&&this.updateStick(n.clientX,n.clientY)});const t=n=>{n.pointerId===this.stickPointerId&&(this.stickPointerId=null,this.stickKnob.style.transform="translate(0px, 0px)",this.input.setTouchStick(0,0))};e.addEventListener("pointerup",t),e.addEventListener("pointercancel",t)}updateStick(e,t){const n=e-this.stickCenterX,i=t-this.stickCenterY,s=Math.hypot(n,i),a=Math.min(this.maxRadius,s),l=Math.atan2(i,n),o=Math.cos(l)*a,c=Math.sin(l)*a;this.stickKnob.style.transform=`translate(${o}px, ${c}px)`,this.input.setTouchStick(o/this.maxRadius,c/this.maxRadius)}setInVehicle(e){this.inVehicle!==e&&(this.inVehicle=e,this.refreshLayout())}reset(){this.stickPointerId=null,this.stickKnob.style.transform="translate(0px, 0px)",this.input.clearAll(),this.inVehicle&&(this.inVehicle=!1,this.refreshLayout())}refreshLayout(){const e=this.inVehicle,t=e&&this.controlMode==="two_pedal";this.enterBtn.textContent=e?"🚶 降車":"🚗 乗車",this.fireBtn.textContent=e?"🚨 特殊/撃":"🔫 攻撃",this.weaponBtn.textContent=e?"📻 ラジオ":"🔄 武器",this.weaponBtn.style.display="flex",this.jumpBtn.textContent=e?"🛑 ブレーキ":"🦘 跳躍",this.accelBtn.style.display=t?"flex":"none",this.brakeBtn.style.display=t?"flex":"none"}}function wx(r,e,t=72){const n=Er[r].shakeAmplitude,i=Math.max(0,1-e/Math.max(.001,t));return n*i*i}class bx{camera;currentX=0;currentY=0;currentHeight=32;shakeAmplitude=0;shakeTimer=0;shakeDuration=.35;shakePhase=0;constructor(e){this.camera=new qt(48,e,1,400),this.camera.up.set(0,0,-1)}resize(e,t){this.camera.aspect=Math.max(.5,e/Math.max(1,t)),this.camera.updateProjectionMatrix()}snapTo(e,t){this.currentX=e,this.currentY=t}triggerExplosionShake(e,t,n,i=72){const s=Math.hypot(e-this.currentX,t-this.currentY),a=wx(n,s,i);if(a<=.001)return;const l=Er[n].shakeDurationSec;a>=this.shakeAmplitude*(this.shakeTimer/Math.max(.001,this.shakeDuration))&&(this.shakeAmplitude=a,this.shakeDuration=l,this.shakeTimer=l)}update(e,t,n,i,s,a,l=0,o=0,c=!1){const h=Math.hypot(n,i),d=c?0:s?.45:.15,u=e+n*d+(c?0:l),f=t+i*d+(c?0:o),m=c?14:Math.min(64,(c?14:s?36:26)+h*.9),p=1-Math.exp(-8*a);this.currentX+=(u-this.currentX)*p,this.currentY+=(f-this.currentY)*p,this.currentHeight+=(m-this.currentHeight)*(1-Math.exp(-4*a));let S=0,y=0;if(this.shakeTimer>0){this.shakeTimer=Math.max(0,this.shakeTimer-a),this.shakePhase+=a*55;const M=this.shakeTimer/Math.max(.001,this.shakeDuration),I=this.shakeAmplitude*M;S=Math.sin(this.shakePhase*1.7)*I,y=Math.cos(this.shakePhase*2.3)*I}this.camera.position.set(this.currentX+S,this.currentHeight,this.currentY+1.5+y),this.camera.lookAt(this.currentX+S*.5,0,this.currentY+y*.5)}}const He={TERRAIN:{yOffset:0,renderOrder:1},DECAL:{yOffset:.04,renderOrder:2},SHADOW:{yOffset:.08,renderOrder:3},VEHICLE:{yOffset:.12,renderOrder:4},PED:{yOffset:.16,renderOrder:5},XRAY:{renderOrder:7},VFX:{yOffset:.25,renderOrder:8}},Ex={noon:{mode:"noon",skyHex:988970,ambientHex:16777215,ambientIntensity:.8,sunHex:16776171,sunIntensity:.85,shadowTintRgb:[.68,.74,.88],enableHeadlights:!1},dusk:{mode:"dusk",skyHex:1973038,ambientHex:12891645,ambientIntensity:.45,sunHex:16486972,sunIntensity:.65,shadowTintRgb:[.46,.48,.68],enableHeadlights:!0},night:{mode:"night",skyHex:329745,ambientHex:6583435,ambientIntensity:.25,sunHex:3718648,sunIntensity:.3,shadowTintRgb:[.35,.4,.6],enableHeadlights:!0}};function sl(r){return Ex[r]}function Tx(r,e={x:1,y:1}){const t=new Uint8Array(r.width*r.height),n=Math.hypot(e.x,e.y)||1,i=-e.x/n,s=-e.y/n;for(let a=0;a<r.height;a++)for(let l=0;l<r.width;l++){const o=a*r.width+l;if(r.tiles[o]===Ce.BUILDING){t[o]=0;continue}let c=0;for(let h=1;h<=4;h++){const d=Math.round(l+i*h),u=Math.round(a+s*h);if(d<0||u<0||d>=r.width||u>=r.height)break;const f=u*r.width+d;r.tiles[f]===Ce.BUILDING&&r.heights[f]>=h*1.5&&(c=Math.max(c,h===1?3:h===2?2:1))}t[o]=c}return t}function La(r,e,t,n=0,i={x:.707,y:.707}){const o=.28+.55*Math.max(0,t-n);return{x:r+i.x*o,y:e+i.y*o,groundY:n+He.SHADOW.yOffset}}function Ax(r,e,t,n,i){const s=Math.hypot(n-e,i-t);if(s<.1)return!1;const a=r.tileSize*.4,l=Math.ceil(s/a);for(let o=1;o<l;o++){const c=o/l,h=e+(n-e)*c,d=t+(i-t)*c,u=Math.floor(h/r.tileSize),f=Math.floor(d/r.tileSize);if(u<0||f<0||u>=r.width||f>=r.height||r.tiles[f*r.width+u]===Ce.BUILDING)return!0}return!1}function Na(r,e=32){const t=document.createElement("canvas");t.width=e,t.height=e;const n=t.getContext("2d");r(n,e);const i=new Ts(t);return i.magFilter=ht,i.minFilter=ht,i.wrapS=Vi,i.wrapT=Vi,i}class Cx{group=new ft;bldgUniforms={uPlayerScreenPos:{value:new Ue(.5,.5)},uPlayerDepth:{value:1},uCutoutRadiusPx:{value:64},uResolution:{value:new Ue(1280,720)},uOccludedFactor:{value:0}};constructor(e,t="noon"){const n=e.tileSize,i=e.width*n,s=e.height*n,a=sl(t),l=Tx(e,{x:1,y:1}),o=Na((v,_)=>{v.fillStyle="#3b4252",v.fillRect(0,0,_,_),v.fillStyle="#434c5e",v.fillRect(0,0,_/2,_/2),v.fillRect(_/2,_/2,_/2,_/2)});o.repeat.set(e.width,e.height);const c=new Yt({map:o}),h=new Ge(new sn(i,s),c);h.rotation.x=-Math.PI/2,h.position.set(i/2,He.TERRAIN.yOffset,s/2),h.renderOrder=He.TERRAIN.renderOrder,this.group.add(h);const d=[],u=[],f=[],x=[],g=[],m=[],p=[];for(let v=0;v<e.tiles.length;v++)switch(e.tiles[v]){case Ce.ROAD:d.push(v);break;case Ce.PARK:u.push(v);break;case Ce.WATER:f.push(v);break;case Ce.RAIL:x.push(v);break;case Ce.PAINT_SHOP:g.push(v);break;case Ce.CRUSHER:m.push(v);break;case Ce.BUILDING:p.push(v);break}const S=new pt,y=new Ve,M=(v,_,E)=>{E.setHex(v);const R=l[_];if(R>0){const P=R===1?.84:R===2?.68:.54,[L,k,O]=a.shadowTintRgb;E.r*=P*(.5+.5*L),E.g*=P*(.5+.5*k),E.b*=P*(.5+.5*O)}};if(d.length>0){const v=Na((R,P)=>{R.fillStyle="#e2e8f0",R.fillRect(0,0,P,P),R.fillStyle="#cbd5e1",R.fillRect(2,2,4,4),R.fillRect(18,18,4,4)}),_=new sn(n,n),E=new Fn(_,new Yt({map:v}),d.length);E.renderOrder=He.TERRAIN.renderOrder,d.forEach((R,P)=>{const L=R%e.width,k=Math.floor(R/e.width);S.position.set((L+.5)*n,.01,(k+.5)*n),S.rotation.set(-Math.PI/2,0,0),S.scale.set(1,1,1),S.updateMatrix(),E.setMatrixAt(P,S.matrix),M(2238776,R,y),E.setColorAt(P,y)}),E.instanceMatrix.needsUpdate=!0,E.instanceColor&&(E.instanceColor.needsUpdate=!0),this.group.add(E)}const I=(v,_,E)=>{if(v.length===0)return;const R=new Fn(new sn(n,n),new Yt({color:16777215}),v.length);R.renderOrder=He.TERRAIN.renderOrder,v.forEach((P,L)=>{const k=P%e.width,O=Math.floor(P/e.width);S.position.set((k+.5)*n,E,(O+.5)*n),S.rotation.set(-Math.PI/2,0,0),S.scale.set(1,1,1),S.updateMatrix(),R.setMatrixAt(L,S.matrix),M(_,P,y),R.setColorAt(L,y)}),R.instanceMatrix.needsUpdate=!0,R.instanceColor&&(R.instanceColor.needsUpdate=!0),this.group.add(R)};if(I(u,2976335,.015),I(f,165063,.012),I(x,7434618,.02),I(g,16096779,.02),I(m,9647082,.02),p.length>0){const v=Na((P,L)=>{P.fillStyle="#334155",P.fillRect(0,0,L,L),P.fillStyle=t==="noon"?"#94a3b8":"#fef08a";for(let k=4;k<L;k+=8)for(let O=4;O<L;O+=8)P.fillRect(O,k,4,4)}),_=new Ut(n*.96,1,n*.96),E=new Yt({map:v});E.onBeforeCompile=P=>{Object.assign(P.uniforms,this.bldgUniforms),P.fragmentShader=`
          uniform vec2 uPlayerScreenPos;
          uniform float uPlayerDepth;
          uniform float uCutoutRadiusPx;
          uniform vec2 uResolution;
          uniform float uOccludedFactor;
          float bayer4x4(vec2 p) {
            int x = int(mod(p.x, 4.0));
            int y = int(mod(p.y, 4.0));
            int idx = y * 4 + x;
            if (idx == 0) return 0.0/16.0;
            if (idx == 1) return 8.0/16.0;
            if (idx == 2) return 2.0/16.0;
            if (idx == 3) return 10.0/16.0;
            if (idx == 4) return 12.0/16.0;
            if (idx == 5) return 4.0/16.0;
            if (idx == 6) return 14.0/16.0;
            if (idx == 7) return 6.0/16.0;
            if (idx == 8) return 3.0/16.0;
            if (idx == 9) return 11.0/16.0;
            if (idx == 10) return 1.0/16.0;
            if (idx == 11) return 9.0/16.0;
            if (idx == 12) return 15.0/16.0;
            if (idx == 13) return 7.0/16.0;
            if (idx == 14) return 13.0/16.0;
            return 5.0/16.0;
          }
          `+P.fragmentShader.replace("#include <dithering_fragment>",`
            if (uOccludedFactor > 0.001 && gl_FragCoord.z < uPlayerDepth) {
              vec2 playerPx = uPlayerScreenPos * uResolution;
              float dist = distance(gl_FragCoord.xy, playerPx);
              if (dist < uCutoutRadiusPx) {
                float normDist = dist / uCutoutRadiusPx;
                float fade = (1.0 - smoothstep(0.35, 1.0, normDist)) * uOccludedFactor * 0.85;
                if (fade > bayer4x4(gl_FragCoord.xy)) {
                  discard;
                }
              }
            }
            #include <dithering_fragment>
            `)};const R=new Fn(_,E,p.length);R.renderOrder=He.TERRAIN.renderOrder,p.forEach((P,L)=>{const k=P%e.width,O=Math.floor(P/e.width),W=Math.max(1,e.heights[P])*n*.85;S.position.set((k+.5)*n,W/2,(O+.5)*n),S.rotation.set(0,0,0),S.scale.set(1,W,1),S.updateMatrix(),R.setMatrixAt(L,S.matrix);const B=.65+(k*7+O*13)%5*.08;y.setRGB(B,B,B+.08),R.setColorAt(L,y)}),R.instanceMatrix.needsUpdate=!0,R.instanceColor&&(R.instanceColor.needsUpdate=!0),this.group.add(R)}const w=[];for(let v=6;v<e.height-6;v+=14)for(let _=6;_<e.width-6;_+=14)e.tiles[v*e.width+_]===Ce.SIDEWALK&&(w.push({x:(_+.25)*n,y:(v+.25)*n,kind:"lamp"}),(_+v)%28===12&&w.push({x:(_+.8)*n,y:(v+.25)*n,kind:"vending"}));const b=w.filter(v=>v.kind==="lamp");if(b.length>0){const v=new Fn(new oi(.1,.12,3.2,6),new Yt({color:6583435}),b.length),_=new Fn(new Ut(.45,.2,.45),new vt({color:t==="noon"?13358561:16707722}),b.length);b.forEach((E,R)=>{S.position.set(E.x,1.6,E.y),S.rotation.set(0,0,0),S.scale.set(1,1,1),S.updateMatrix(),v.setMatrixAt(R,S.matrix),S.position.set(E.x,3.25,E.y),S.updateMatrix(),_.setMatrixAt(R,S.matrix)}),this.group.add(v,_)}const T=w.filter(v=>v.kind==="vending");if(T.length>0){const v=new Fn(new Ut(.85,1.6,.6),new vt({color:959977}),T.length);T.forEach((_,E)=>{S.position.set(_.x,.8,_.y),S.rotation.set(0,0,0),S.scale.set(1,1,1),S.updateMatrix(),v.setMatrixAt(E,S.matrix)}),this.group.add(v)}}updateSeeThrough(e,t,n,i,s,a,l){this.bldgUniforms.uPlayerScreenPos.value.set(e,t),this.bldgUniforms.uPlayerDepth.value=n,this.bldgUniforms.uResolution.value.set(i,s);const o=a?1:0,c=this.bldgUniforms.uOccludedFactor.value;this.bldgUniforms.uOccludedFactor.value+=(o-c)*Math.min(1,l*12)}}const Ua={small:{sx:.75,sy:.72},medium:{sx:1,sy:1},big:{sx:1.3,sy:1.35},huge:{sx:1.65,sy:1.75}};class Rx{constructor(e=2048){this.maxDecals=e;const t=new sn(1.15,.32),n=new vt({color:16777215,transparent:!0,opacity:.85,depthTest:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1});this.mesh=new Fn(t,n,e),this.mesh.renderOrder=He.DECAL.renderOrder,this.mesh.instanceMatrix.setUsage(ms),this.dummy.scale.set(0,0,0),this.dummy.updateMatrix();for(let i=0;i<e;i++)this.mesh.setMatrixAt(i,this.dummy.matrix),this.mesh.setColorAt(i,this.color.setHex(329482))}mesh;totalAdded=0;cursor=0;dummy=new pt;color=new Ve;addSkidMark(e,t,n,i="medium"){const s=Ua[i];this.putDecal(e,t,n,s.sx,s.sy,329482)}addMudSkidMark(e,t,n,i="medium"){const s=Ua[i];this.putDecal(e,t,n,s.sx*1.05,s.sy*1.1,7877903)}addWhiteSkidMark(e,t,n,i="medium"){const s=Ua[i];this.putDecal(e,t,n,s.sx*.9,s.sy*.9,14870768)}addScorchMark(e,t,n){this.putDecal(e,t,0,n*1.4,n*4.5,1579035)}addBloodPool(e,t){this.putDecal(e,t,this.totalAdded*.7%Math.PI,.9,2.8,10033947)}putDecal(e,t,n,i,s,a){const l=this.cursor;this.cursor=(this.cursor+1)%this.maxDecals,this.totalAdded+=1,this.dummy.position.set(e,He.DECAL.yOffset,t),this.dummy.rotation.set(-Math.PI/2,0,-n),this.dummy.scale.set(i,s,1),this.dummy.updateMatrix(),this.mesh.setMatrixAt(l,this.dummy.matrix),this.mesh.setColorAt(l,this.color.setHex(a)),this.mesh.instanceMatrix.needsUpdate=!0,this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0)}}const Px={GREY:{rgb:[.015,.02,.03],lifetime:32},BROWN:{rgb:[.47,.25,.08],lifetime:28},RED:{rgb:[.75,.08,.08],lifetime:45},WHITE:{rgb:[.88,.91,.95],lifetime:6},OIL_BLACK:{rgb:[.01,.01,.02],lifetime:35}},hs={1:{color:"BROWN",maxDist:10},2:{color:"RED",maxDist:16},3:{color:"WHITE",maxDist:12}},Ix=`
attribute vec4 aColor;
attribute vec2 aTiming;

varying vec2 vUv;
varying vec4 vColor;
varying vec2 vTiming;

void main() {
  vUv = uv;
  vColor = aColor;
  vTiming = aTiming;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,Dx=`
uniform sampler2D uSkidAtlas;
uniform float uTime;
uniform float uUsePixelDither;

varying vec2 vUv;
varying vec4 vColor;
varying vec2 vTiming;

const mat4 BAYER_4X4 = mat4(
   0.0/16.0,  8.0/16.0,  2.0/16.0, 10.0/16.0,
  12.0/16.0,  4.0/16.0, 14.0/16.0,  6.0/16.0,
   3.0/16.0, 11.0/16.0,  1.0/16.0,  9.0/16.0,
  15.0/16.0,  7.0/16.0, 13.0/16.0,  5.0/16.0
);

void main() {
  float age = uTime - vTiming.x;
  float life = vTiming.y;
  if (age < 0.0 || age >= life) discard;

  float lifeRatio = age / life;
  float lifeFade = 1.0 - smoothstep(0.7, 1.0, lifeRatio);

  vec4 tex = texture2D(uSkidAtlas, vUv);
  float finalAlpha = tex.a * vColor.a * lifeFade;
  if (finalAlpha <= 0.02) discard;

  if (uUsePixelDither > 0.5 && lifeFade < 0.99) {
    int bx = int(mod(gl_FragCoord.x, 4.0));
    int by = int(mod(gl_FragCoord.y, 4.0));
    if (lifeFade < BAYER_4X4[by][bx]) discard;
    finalAlpha = tex.a * vColor.a;
  }

  gl_FragColor = vec4(tex.rgb * vColor.rgb, min(finalAlpha, 0.85));
}
`;function Lx(){const t=new Uint8Array(1024);for(let i=0;i<8;i++)for(let s=0;s<32;s++){const a=Math.floor(s/8),l=s%8;let o=248;(l===0||l===7)&&(o=150),a===1&&(l===3||l===4)&&(o=95),a===2&&i%2===0&&(o=115),a===3&&(l+i)%3===0&&(o=175);const c=(i*32+s)*4;t[c+0]=255,t[c+1]=255,t[c+2]=255,t[c+3]=o}const n=new Kh(t,32,8,jt);return n.magFilter=ht,n.minFilter=ht,n.wrapS=Hn,n.wrapT=Vi,n.needsUpdate=!0,n}function Nx(r,e,t,n,i){const s=Math.cos(t),a=Math.sin(t),l=n*.32,o=-n*.34,c=i*.36,h=(d,u)=>({x:r+s*d-a*u,y:e+a*d+s*u});return[h(l,-c),h(l,c),h(o,-c),h(o,c)]}function Ux(r,e,t,n){const a=Math.abs(r),l=a<=2.2?0:Math.min(1,(a-2.2)/(12-2.2)),o=e?.8:0,c=t?.75:0,h=Math.max(0,Math.min(1,n));return Math.max(l,o,c,h)}function kx(r){return r==="truck"||r==="firetruck"||r==="swat"?{halfWidth:.24,uStart:.25,uEnd:.5}:r==="train"?{halfWidth:.28,uStart:.5,uEnd:.75}:r==="compact"?{halfWidth:.13,uStart:0,uEnd:.25}:{halfWidth:.17,uStart:0,uEnd:.25}}class Ox{maxSegments;writeIndex=0;totalSegmentsPushed=0;positions;uvs;colors;timings;geometry;mesh;isDirty=!1;wheelStates=new Map;constructor(e=4096,t=!0){this.maxSegments=e;const n=e*4;this.positions=new Float32Array(n*3),this.uvs=new Float32Array(n*2),this.colors=new Float32Array(n*4),this.timings=new Float32Array(n*2);const i=n<=65535?new Uint16Array(e*6):new Uint32Array(e*6);for(let a=0;a<e;a++){const l=a*4,o=a*6;i[o+0]=l+0,i[o+1]=l+1,i[o+2]=l+2,i[o+3]=l+2,i[o+4]=l+1,i[o+5]=l+3}this.geometry=new Ct,this.geometry.setAttribute("position",new gt(this.positions,3)),this.geometry.setAttribute("uv",new gt(this.uvs,2)),this.geometry.setAttribute("aColor",new gt(this.colors,4)),this.geometry.setAttribute("aTiming",new gt(this.timings,2)),this.geometry.setIndex(new gt(i,1));const s=new An({uniforms:{uSkidAtlas:{value:Lx()},uTime:{value:0},uUsePixelDither:{value:t?1:0}},vertexShader:Ix,fragmentShader:Dx,transparent:!0,depthTest:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:kt});this.mesh=new Ge(this.geometry,s),this.mesh.frustumCulled=!1,this.mesh.renderOrder=He.DECAL.renderOrder}writeVertex(e,t,n,i,s,a,l,o,c,h){const d=e*3;this.positions[d+0]=t.x,this.positions[d+1]=t.y,this.positions[d+2]=t.z;const u=e*2;this.uvs[u+0]=n,this.uvs[u+1]=i;const f=e*4;this.colors[f+0]=s,this.colors[f+1]=a,this.colors[f+2]=l,this.colors[f+3]=o,this.timings[u+0]=c,this.timings[u+1]=h}pushSegment(e,t,n,i,s,a,l,o,c,h,d,u,f,x,g){const p=this.writeIndex*4;this.writeVertex(p+0,e,s,l,c,h,d,u,x,g),this.writeVertex(p+1,t,a,l,c,h,d,u,x,g),this.writeVertex(p+2,n,s,o,c,h,d,f,x,g),this.writeVertex(p+3,i,a,o,c,h,d,f,x,g),this.isDirty=!0,this.writeIndex=(this.writeIndex+1)%this.maxSegments,this.totalSegmentsPushed+=1}createEmptyWheelState(){return{isEmitting:!1,lastPos:{x:0,y:0,z:0},lastRight:{x:0,y:0},lastLeftEdge:{x:0,y:0,z:0},lastRightEdge:{x:0,y:0,z:0},lastAlpha:0,cumDist:0,coatType:null,coatRemainingDist:0,coatMaxDist:1}}updateVehicleTrails(e,t,n){let i=this.wheelStates.get(e.id);if(i||(i=[this.createEmptyWheelState(),this.createEmptyWheelState(),this.createEmptyWheelState(),this.createEmptyWheelState()],this.wheelStates.set(e.id,i)),e.exploded||e.z>.05){for(const S of i)S.isEmitting=!1;return}const s=ct[e.category],a=Nx(e.x,e.y,e.angle,s.lengthMeters,s.widthMeters),{halfWidth:l,uStart:o,uEnd:c}=kx(e.category),h=Math.cos(e.angle),u=-Math.sin(e.angle),f=h,x=e.vx*u+e.vy*f,g=Math.hypot(e.vx,e.vy),m=e.handbraking&&g>4||e.braking&&g>6,p=e.throttleActive&&g<6&&s.skidThreshold<.7;for(let S=0;S<4;S++){const y=i[S],M=a[S],I=t.getTileAtWorld(M.x,M.y);if(e.tireCoat!==0){const le=hs[e.tireCoat];y.coatType=le.color,y.coatRemainingDist=le.maxDist,y.coatMaxDist=le.maxDist}else I===Ce.PARK?(y.coatType="BROWN",y.coatRemainingDist=hs[1].maxDist,y.coatMaxDist=hs[1].maxDist):I===Ce.WATER&&(y.coatType="WHITE",y.coatRemainingDist=hs[3].maxDist,y.coatMaxDist=hs[3].maxDist);const w=M.x-y.lastPos.x,b=M.y-y.lastPos.z,T=y.isEmitting?Math.hypot(w,b):0;if(y.coatRemainingDist>0&&y.lastPos.x!==0){const le=Math.hypot(M.x-y.lastPos.x,M.y-y.lastPos.z);le<1.5&&(y.coatRemainingDist=Math.max(0,y.coatRemainingDist-le)),y.coatRemainingDist<=0&&(y.coatType=null)}const v=y.coatType!==null&&y.coatMaxDist>0?Math.pow(y.coatRemainingDist/y.coatMaxDist,1.5):0,_=S>=2,E=Math.abs(x)>5||e.braking&&g>8,R=e.skidding&&(_||E),P=Ux(R?Math.max(Math.abs(x),4):0,R&&m,R&&p,v);if(P<=.02){y.isEmitting=!1,y.lastPos={x:M.x,y:He.DECAL.yOffset,z:M.y};continue}y.isEmitting&&T>1.5&&(y.isEmitting=!1);const L={x:M.x,y:He.DECAL.yOffset,z:M.y};if(!y.isEmitting){y.isEmitting=!0,y.lastPos=L,y.lastRight={x:u,y:f},y.lastLeftEdge={x:L.x-u*l,y:L.y,z:L.z-f*l},y.lastRightEdge={x:L.x+u*l,y:L.y,z:L.z+f*l},y.lastAlpha=0;continue}if(T<.25)continue;const k=w/T,W=-(b/T),B=k;if(W*y.lastRight.x+B*y.lastRight.y<0){y.isEmitting=!1;continue}const te={x:L.x-W*l,y:L.y,z:L.z-B*l},ie={x:L.x+W*l,y:L.y,z:L.z+B*l},ae=y.coatType??(I===Ce.PARK?"BROWN":"GREY"),ve=Px[ae],[$,N,V]=ve.rgb,Z=ae==="GREY"?Math.min(.85,.25+P*.6):Math.min(.72,P*.72),j=y.cumDist,oe=y.cumDist+T;this.pushSegment(y.lastLeftEdge,y.lastRightEdge,te,ie,o,c,j,oe,$,N,V,y.lastAlpha,Z,n,ve.lifetime),y.lastPos=L,y.lastRight={x:W,y:B},y.lastLeftEdge=te,y.lastRightEdge=ie,y.lastAlpha=Z,y.cumDist=oe}}flushToGPU(e){this.mesh.material.uniforms.uTime.value=e,this.isDirty&&(this.geometry.attributes.position.needsUpdate=!0,this.geometry.attributes.uv.needsUpdate=!0,this.geometry.attributes.aColor.needsUpdate=!0,this.geometry.attributes.aTiming.needsUpdate=!0,this.isDirty=!1)}getTotalSegmentsPushed(){return this.totalSegmentsPushed}getWriteIndex(){return this.writeIndex}getVehicleWheelStates(e){return this.wheelStates.get(e)}}class Fx{meta=null;textures=new Map;images=new Map;composedCharTextures=new Map;loadPromise=null;ready=!1;loadAll(){return this.loadPromise?this.loadPromise:typeof window>"u"||typeof fetch>"u"?Promise.resolve():(this.loadPromise=(async()=>{try{const e=await fetch("./assets/assets_atlas_meta.json");if(!e.ok)return;const t=await e.json();this.meta=t;const n=[];for(const[i,s]of Object.entries(t.assets))n.push(this.loadTextureEntry(i,`./${s.path}`));for(const i of["sedan","sports","police","truck"])t.assets[`vehicles/${i}`]&&n.push(this.loadTextureEntry(`vehicles/${i}_damaged`,`./assets/vehicles/${i}_damaged_slices.png`),this.loadTextureEntry(`vehicles/${i}_burned`,`./assets/vehicles/${i}_burned_slices.png`));await Promise.all(n),this.ready=!0}catch{}})(),this.loadPromise)}loadTextureEntry(e,t){return new Promise(n=>{const i=new Image;i.onload=()=>{const s=new bt(i);s.magFilter=ht,s.minFilter=ht,s.generateMipmaps=!1,s.colorSpace=Lt,s.needsUpdate=!0,this.images.set(e,i),this.textures.set(e,s),n()},i.onerror=()=>n(),i.src=t})}getMeta(e){return this.meta?.assets[e]}getTexture(e){return this.textures.get(e)}getComposedCharacterTexture(e,t,n){const i=`${e}|w${t}|${n}`,s=this.composedCharTextures.get(i);if(s)return s;const a=this.images.get(e),l=this.getMeta(e);if(!a||!l||typeof document>"u")return this.textures.get(e);const o=document.createElement("canvas");o.width=l.sliceW*l.sliceCount,o.height=l.sliceH;const c=o.getContext("2d");if(!c)return this.textures.get(e);c.imageSmoothingEnabled=!1,c.drawImage(a,0,0);const h=this.images.get(`characters/walk_${t}`);h&&t!==0&&(c.clearRect(0,0,l.sliceW*4,l.sliceH),c.drawImage(h,0,0));const d=this.images.get(`characters/weapon_${n}`);d&&c.drawImage(d,l.sliceW*4,0);const u=new Ts(o);return u.magFilter=ht,u.minFilter=ht,u.generateMipmaps=!1,u.colorSpace=Lt,u.needsUpdate=!0,this.composedCharTextures.set(i,u),u}}function Bx(r){const{sliceCount:e,widthMeters:t,lengthMeters:n,heightMeters:i,yBase:s=0}=r,a=e>1?i/e:i,l=new Float32Array(e*4*3),o=new Float32Array(e*4*3),c=new Float32Array(e*4*2),h=[],d=t*.5,u=n*.5,f=5e-4/Math.max(1,e);for(let g=0;g<e;g++){const m=s+g*a,p=g/e+f,S=(g+1)/e-f,y=g*4,M=y*3,I=y*2;l[M+0]=-u,l[M+1]=m,l[M+2]=d,c[I+0]=p,c[I+1]=1,l[M+3]=-u,l[M+4]=m,l[M+5]=-d,c[I+2]=S,c[I+3]=1,l[M+6]=u,l[M+7]=m,l[M+8]=d,c[I+4]=p,c[I+5]=0,l[M+9]=u,l[M+10]=m,l[M+11]=-d,c[I+6]=S,c[I+7]=0;for(let w=0;w<4;w++)o[M+w*3+0]=0,o[M+w*3+1]=1,o[M+w*3+2]=0;h.push(y+0,y+2,y+1,y+1,y+2,y+3)}const x=new Ct;return x.setAttribute("position",new gt(l,3)),x.setAttribute("normal",new gt(o,3)),x.setAttribute("uv",new gt(c,2)),x.setIndex(h),x.computeBoundingSphere(),x}function ds(r){return new Yt({map:r,alphaTest:.5,transparent:!1,depthTest:!0,depthWrite:!0,side:kt})}class ih{mesh;posScaleAttr;rotAlphaAttr;uvRectAttr;slots;cursor=0;activeCount=0;dummy=new pt;color=new Ve;constructor(e,t){const n=new sn(1,1),i=new Float32Array(e*4),s=new Float32Array(e*4),a=new Float32Array(e*4);this.posScaleAttr=new vs(i,4),this.rotAlphaAttr=new vs(s,4),this.uvRectAttr=new vs(a,4),this.posScaleAttr.setUsage(ms),this.rotAlphaAttr.setUsage(ms),this.uvRectAttr.setUsage(ms),n.setAttribute("aPosScale",this.posScaleAttr),n.setAttribute("aRotAlpha",this.rotAlphaAttr),n.setAttribute("aUvRect",this.uvRectAttr);const l=new vt({color:16777215,transparent:!0,opacity:t?.92:.78,blending:t?Fi:ai,depthWrite:!1,side:kt});this.mesh=new Fn(n,l,e),this.mesh.renderOrder=He.VFX.renderOrder,this.mesh.instanceMatrix.setUsage(ms),this.mesh.frustumCulled=!1,this.slots=new Array(e),this.dummy.scale.set(0,0,0),this.dummy.updateMatrix();for(let o=0;o<e;o++)this.slots[o]={active:!1,kind:"spark",x:0,y:0,z:0,vx:0,vy:0,vz:0,delay:0,age:0,ttl:.1,startScale:1,endScale:1,rotation:0,spin:0,startAlpha:1,horizontal:!1,gravity:0,bounce:0,colorHex:16777215},this.mesh.setMatrixAt(o,this.dummy.matrix),this.mesh.setColorAt(o,this.color.setHex(16777215))}allocate(e){const t=this.slots.length,n=this.cursor;this.cursor=(this.cursor+1)%t;const i=this.slots[n];i.active=!0,i.kind=e.kind,i.x=e.x,i.y=e.y,i.z=e.z,i.vx=e.vx,i.vy=e.vy,i.vz=e.vz,i.delay=e.delay,i.age=0,i.ttl=e.ttl,i.startScale=e.startScale,i.endScale=e.endScale,i.rotation=e.rotation,i.spin=e.spin,i.startAlpha=e.startAlpha,i.horizontal=e.horizontal,i.gravity=e.gravity,i.bounce=e.bounce,i.colorHex=e.colorHex}update(e){let t=0,n=!1;const i=this.posScaleAttr.array,s=this.rotAlphaAttr.array,a=this.uvRectAttr.array;for(let l=0;l<this.slots.length;l++){const o=this.slots[l];if(!o.active)continue;if(o.delay>0){o.delay-=e;continue}if(o.age+=e,o.age>=o.ttl){o.active=!1,this.dummy.scale.set(0,0,0),this.dummy.updateMatrix(),this.mesh.setMatrixAt(l,this.dummy.matrix),n=!0;continue}t++,n=!0,o.x+=o.vx*e,o.y+=o.vy*e,o.z+=o.vz*e,o.gravity!==0&&(o.vz-=o.gravity*e,o.z<=0&&(o.z=0,o.vz=Math.abs(o.vz)*o.bounce,o.vx*=.75,o.vy*=.75)),o.rotation+=o.spin*e;const c=Math.min(1,o.age/Math.max(.001,o.ttl)),h=o.kind==="blast_ring"?1-Math.pow(1-c,3):c,d=o.startScale+(o.endScale-o.startScale)*h,u=o.startAlpha*(1-c);this.dummy.position.set(o.x,He.VFX.yOffset+o.z,o.y),o.horizontal?this.dummy.rotation.set(-Math.PI/2,0,o.rotation):this.dummy.rotation.set(-Math.PI/3,0,o.rotation),this.dummy.scale.set(d,d,1),this.dummy.updateMatrix(),this.mesh.setMatrixAt(l,this.dummy.matrix),this.mesh.setColorAt(l,this.color.setHex(o.colorHex));const f=l*4;i[f+0]=o.x,i[f+1]=o.y,i[f+2]=o.z,i[f+3]=d,s[f+0]=o.rotation,s[f+1]=u,s[f+2]=c,s[f+3]=1,a[f+0]=0,a[f+1]=0,a[f+2]=1,a[f+3]=1}this.activeCount=t,n&&(this.mesh.instanceMatrix.needsUpdate=!0,this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0),this.posScaleAttr.needsUpdate=!0,this.rotAlphaAttr.needsUpdate=!0,this.uvRectAttr.needsUpdate=!0)}getActiveCount(){return this.activeCount}hasActiveKind(e){for(let t=0;t<this.slots.length;t++)if(this.slots[t].active&&this.slots[t].kind===e)return!0;return!1}}class zx{group=new ft;additivePool;alphaPool;get additiveMesh(){return this.additivePool.mesh}get alphaMesh(){return this.alphaPool.mesh}constructor(e=2048){this.additivePool=new ih(e,!0),this.alphaPool=new ih(e,!1),this.group.add(this.additivePool.mesh,this.alphaPool.mesh)}spawnExplosion(e){const t=Er[e.explosionClass],n=e.radius||t.radiusMeters;this.additivePool.allocate({kind:"core_flash",x:e.x,y:e.y,z:e.z+.3,vx:0,vy:0,vz:0,delay:0,ttl:.08,startScale:1.8,endScale:3.4,rotation:0,spin:0,startAlpha:1,horizontal:!1,gravity:0,bounce:0,colorHex:16777215}),t.hasRing&&this.additivePool.allocate({kind:"blast_ring",x:e.x,y:e.y,z:e.z+.05,vx:0,vy:0,vz:0,delay:0,ttl:.26,startScale:.6,endScale:n*1.4,rotation:0,spin:0,startAlpha:.85,horizontal:!0,gravity:0,bounce:0,colorHex:16710083}),this.additivePool.allocate({kind:"fireball",x:e.x,y:e.y,z:e.z+.35,vx:0,vy:0,vz:.8,delay:.02,ttl:.44,startScale:1.5,endScale:n*.55,rotation:0,spin:1.2,startAlpha:.95,horizontal:!1,gravity:0,bounce:0,colorHex:16347926});for(let i=0;i<4;i++){const s=i/4*Math.PI*2+.3,a=n*.22;this.additivePool.allocate({kind:"fireball",x:e.x+Math.cos(s)*a,y:e.y+Math.sin(s)*a,z:e.z+.25,vx:Math.cos(s)*1.5,vy:Math.sin(s)*1.5,vz:1.1,delay:.02+i*.02,ttl:.38,startScale:1,endScale:n*.38,rotation:s,spin:-1.5,startAlpha:.9,horizontal:!1,gravity:0,bounce:0,colorHex:i%2===0?16436245:15357964})}for(let i=0;i<8;i++){const s=i/8*Math.PI*2;this.alphaPool.allocate({kind:"smoke_plume",x:e.x+Math.cos(s)*.9,y:e.y+Math.sin(s)*.9,z:e.z+.4,vx:Math.cos(s)*1.2+.4,vy:Math.sin(s)*1.2,vz:2+i%3*.5,delay:.12+i%4*.03,ttl:1.1,startScale:1.2,endScale:3.8,rotation:s,spin:.6,startAlpha:.72,horizontal:!1,gravity:0,bounce:0,colorHex:1976635})}for(let i=0;i<12;i++){const s=i/12*Math.PI*2,a=6+i%4*2.5;this.additivePool.allocate({kind:"spark",x:e.x,y:e.y,z:e.z+.3,vx:Math.cos(s)*a,vy:Math.sin(s)*a,vz:4.5+i%3*1.8,delay:0,ttl:.65,startScale:.25,endScale:.08,rotation:s,spin:0,startAlpha:1,horizontal:!1,gravity:16,bounce:.4,colorHex:16638023})}for(let i=0;i<5;i++){const s=i/5*Math.PI*2+.2,a=4.5+i*1.2;this.alphaPool.allocate({kind:"debris",x:e.x,y:e.y,z:e.z+.35,vx:Math.cos(s)*a,vy:Math.sin(s)*a,vz:6.5,delay:0,ttl:.85,startScale:.32,endScale:.26,rotation:s,spin:6,startAlpha:.95,horizontal:!1,gravity:18,bounce:.4,colorHex:3359061})}}spawnMuzzleFlash(e,t,n,i=!1){this.additivePool.allocate({kind:"muzzle_flash",x:e+Math.cos(n)*.7,y:t+Math.sin(n)*.7,z:.65,vx:0,vy:0,vz:0,delay:0,ttl:.05,startScale:i?.28:.75,endScale:i?.15:.35,rotation:n,spin:0,startAlpha:i?.25:.95,horizontal:!0,gravity:0,bounce:0,colorHex:16707722})}spawnSpark(e,t,n,i,s){this.additivePool.allocate({kind:"spark",x:e,y:t,z:.45,vx:n,vy:i,vz:2.2,delay:0,ttl:.18,startScale:.35,endScale:.1,rotation:Math.atan2(i,n),spin:0,startAlpha:.95,horizontal:!1,gravity:14,bounce:.4,colorHex:14742270}),s!==void 0&&this.alphaPool.allocate({kind:"debris",x:e,y:t,z:.35,vx:n*.7,vy:i*.7,vz:2.5,delay:0,ttl:.32,startScale:.16,endScale:.12,rotation:0,spin:8,startAlpha:.9,horizontal:!1,gravity:16,bounce:.4,colorHex:s})}spawnBloodSpark(e,t,n,i){for(let s=-1;s<=1;s++)this.alphaPool.allocate({kind:"blood_spark",x:e,y:t,z:.5,vx:n*4+s*1.4,vy:i*4-s*1.4,vz:1.8,delay:0,ttl:.25,startScale:.28,endScale:.12,rotation:Math.atan2(i,n),spin:0,startAlpha:.92,horizontal:!1,gravity:12,bounce:.1,colorHex:14427686})}spawnSmoke(e,t,n=!1){this.alphaPool.allocate({kind:"smoke_plume",x:e,y:t,z:.65,vx:0,vy:0,vz:1.4,delay:0,ttl:.6,startScale:.45,endScale:1.5,rotation:0,spin:.8,startAlpha:n?.68:.45,horizontal:!1,gravity:0,bounce:0,colorHex:n?1976635:14870768})}spawnFirePuff(e,t){this.additivePool.allocate({kind:"fire_puff",x:e,y:t,z:.55,vx:0,vy:0,vz:1.6,delay:0,ttl:.28,startScale:.7,endScale:1.2,rotation:0,spin:1.5,startAlpha:.9,horizontal:!1,gravity:0,bounce:0,colorHex:16347926})}spawnWaterSplash(e,t,n){this.alphaPool.allocate({kind:"water_splash",x:e+Math.cos(n)*2.5,y:t+Math.sin(n)*2.5,z:.5,vx:Math.cos(n)*14,vy:Math.sin(n)*14,vz:.4,delay:0,ttl:.35,startScale:.4,endScale:1.1,rotation:n,spin:0,startAlpha:.8,horizontal:!1,gravity:2,bounce:0,colorHex:8246268})}update(e){this.additivePool.update(e),this.alphaPool.update(e)}getActiveCount(e){return e==="additive"?this.additivePool.getActiveCount():this.alphaPool.getActiveCount()}hasActiveKind(e){return this.additivePool.hasActiveKind(e)||this.alphaPool.hasActiveKind(e)}}const Hx={explosion:3,fire:2,electro:2,muzzle:1},Vx={explosion:16750899,fire:16347926,electro:52479,muzzle:16707722},Gx={explosion:2.5,fire:1.2,electro:1.4,muzzle:.9};class Wx{constructor(e=16){this.maxLights=e}slots=[];spawnLight(e){const t=e.intensity??Gx[e.kind];this.slots.push({active:!0,x:e.x,y:e.y,z:e.z,kind:e.kind,priority:Hx[e.kind],baseIntensity:t,intensity:t,colorHex:e.colorHex??Vx[e.kind],age:0,ttl:e.ttl})}update(e,t,n){for(let i=this.slots.length-1;i>=0;i--){const s=this.slots[i];if(s.age+=e,s.age>=s.ttl){this.slots.splice(i,1);continue}s.kind==="explosion"?s.intensity=s.baseIntensity*Math.exp(-s.age/.14):s.intensity=s.baseIntensity*Math.max(0,1-s.age/Math.max(.001,s.ttl))}this.slots.length>this.maxLights&&(this.slots.sort((i,s)=>{if(s.priority!==i.priority)return s.priority-i.priority;const a=Math.hypot(i.x-t,i.y-n),l=Math.hypot(s.x-t,s.y-n);return a-l}),this.slots.length=this.maxLights)}getSortedActiveLights(e,t){return[...this.slots].sort((n,i)=>{if(i.priority!==n.priority)return i.priority-n.priority;const s=Math.hypot(n.x-e,n.y-t),a=Math.hypot(i.x-e,i.y-t);return s-a}).slice(0,this.maxLights)}computeVisibleIntensityAt(e,t,n,i){const s=this.slots[e];return!s||!s.active||Ax(t,s.x,s.y,n,i)?0:s.intensity}}function Xx(r,e,t=8,n=.28,i){const s=e.x-r.x,a=e.y-r.y,l=Math.hypot(s,a)||1,o=-a/l,c=s/l;for(let h=0;h<=t;h++){const d=h/t,u=Math.sin(d*Math.PI),f=h===0||h===t?0:(Math.random()*2-1)*n*u;i[h].x=r.x+s*d+o*f,i[h].y=r.y+a*d+c*f,i[h].z=r.z+(e.z-r.z)*d+.25}}class qx{group=new ft;refreshAccum=0;refreshInterval=.05;cachedLines=[];pointsBuffer=Array.from({length:9},()=>({x:0,y:0,z:0}));sync(e,t){if(this.refreshAccum+=t,e.length===0){if(this.cachedLines.length>0){for(const n of this.cachedLines)this.group.remove(n);this.cachedLines.length=0}return}if(!(this.refreshAccum<this.refreshInterval&&this.cachedLines.length>0)){this.refreshAccum=0;for(const n of this.cachedLines)this.group.remove(n);this.cachedLines.length=0;for(const n of e){Xx({x:n.startX,y:n.startY,z:n.startZ},{x:n.endX,y:n.endY,z:n.endZ},8,.28,this.pointsBuffer);const i=this.pointsBuffer.map(o=>new G(o.x,He.VFX.yOffset+o.z,o.y)),s=new Ct().setFromPoints(i),a=new yc(s,new Co({color:52479,transparent:!0,opacity:.85,blending:Fi,depthWrite:!1}));a.renderOrder=He.VFX.renderOrder;const l=new yc(s,new Co({color:16777215,transparent:!0,opacity:.95,blending:Fi,depthWrite:!1}));l.renderOrder=He.VFX.renderOrder+1,this.group.add(a,l),this.cachedLines.push(a,l)}}}}const or=["characters/player_sky","characters/player_rose","characters/player_green","characters/player_yellow","characters/player_purple","characters/player_orange"],Yx={fist:"fist",pistol:"pistol",dual_pistol:"dual_pistol",smg:"smg",shotgun:"shotgun",flamethrower:"flamethrower",rocket:"rocket",grenade:"fist",molotov:"fist"};class $x{group=new ft;decals;skidMarks;assets=new Fx;vfxPool=new zx(2048);lightPool=new Wx(16);lightningRenderer=new qx;lastSkidPos=new Map;vehicleMeshes=new Map;vehicleShadows=new Map;playerMeshes=new Map;playerShadows=new Map;playerCorpseMeshes=new Map;pedestrianMeshes=new Map;pedestrianShadows=new Map;xrayMesh;pickupMeshes=new Map;projectileGroup=new ft;hazardGroup=new ft;explosionGroup=new ft;smokeGroup=new ft;sparkGroup=new ft;staticPropGroup=new ft;trainGroup=null;activeSmokes=[];enableHeadlights;stackGeoCache=new Map;constructor(e="noon",t=2048){this.decals=new Rx(t),this.skidMarks=new Ox(Math.max(4096,t)),this.enableHeadlights=sl(e).enableHeadlights,this.assets.loadAll();const n=new vt({color:3718648,transparent:!0,opacity:.45,depthTest:!0,depthFunc:gr,depthWrite:!1});this.xrayMesh=new Ge(new oi(.55,.55,1.3,10),n),this.xrayMesh.renderOrder=He.XRAY.renderOrder,this.xrayMesh.visible=!1,this.group.add(this.decals.mesh,this.skidMarks.mesh,this.staticPropGroup,this.hazardGroup,this.projectileGroup,this.explosionGroup,this.smokeGroup,this.sparkGroup,this.vfxPool.group,this.lightningRenderer.group,this.xrayMesh)}getOrCreateStackGeometry(e,t,n,i,s=0){const a=`${e}|${t}|${n}|${i}|${s}`,l=this.stackGeoCache.get(a);if(l)return l;const o=this.assets.getMeta(e);if(!o)return null;const c=Bx({sliceW:o.sliceW,sliceH:o.sliceH,sliceCount:o.sliceCount,widthMeters:t,lengthMeters:n,heightMeters:i,yBase:s});return this.stackGeoCache.set(a,c),c}upgradeVehicleToSpriteStack(e,t){if(e.userData.usingSpriteStack||!this.assets.ready)return;const n=`vehicles/${t}`,i=this.assets.getTexture(n),s=this.assets.getMeta(n);if(!i||!s)return;const a=ct[t],l=a.lengthMeters/s.sliceH,o=s.sliceCount*l*1.15,c=this.getOrCreateStackGeometry(n,a.widthMeters,a.lengthMeters,o,He.VEHICLE.yOffset);if(!c)return;const h=e.userData.bodyGroup;h&&e.remove(h);const d=new Ge(c,ds(i));d.renderOrder=He.VEHICLE.renderOrder,e.add(d),e.userData.stackMesh=d,e.userData.usingSpriteStack=!0,e.userData.damageState="normal"}upgradeCharacterToSpriteStack(e){if(e.userData.usingSpriteStack||!this.assets.ready)return;const t=e.userData.baseKey;if(!t)return;const n=this.assets.getTexture(t);if(!n)return;const i=this.getOrCreateStackGeometry(t,1.35,1.35,1.45,0);if(!i)return;const s=e.userData.bodyGroup;s&&e.remove(s);const a=new Ge(i,ds(n));a.renderOrder=He.PED.renderOrder,e.add(a),e.userData.stackMesh=a;const l=`${t}_downed`,o=this.assets.getTexture(l),c=o?this.getOrCreateStackGeometry(l,1.35,1.68,.45,0):null;if(o&&c){const h=new Ge(c,ds(o));h.renderOrder=He.PED.renderOrder,h.visible=!1,e.add(h),e.userData.downedStackMesh=h}e.userData.usingSpriteStack=!0,this.applyCharacterDownedPose(e,!!e.userData.isDowned)}applyCharacterDownedPose(e,t){e.userData.isDowned=t;const n=e.userData.stackMesh,i=e.userData.downedStackMesh;if(n&&i){n.visible=!t,i.visible=t,n.rotation.z=0,n.position.y=0,i.rotation.z=0,i.position.y=0;return}const s=n??e.userData.bodyGroup;s&&(t?(s.rotation.z=Math.PI/2,s.position.y=.675):(s.rotation.z=0,s.position.y=0))}updateCharacterTexture(e,t,n,i){if(e.userData.isDowned)return;const s=e.userData.stackMesh,a=e.userData.baseKey;if(!s||!a||!this.assets.ready)return;const l=t>.4?Math.floor(i*8)%4:0,o=Yx[n]??"fist",c=`${l}|${o}`;if(e.userData.partKey!==c){const h=this.assets.getComposedCharacterTexture(a,l,o);if(h){const d=s.material;d.map=h,d.needsUpdate=!0}e.userData.partKey=c}}getPedestrianAppearance(e,t){return e==="cop"||e==="swat_trooper"||e==="soldier"?{baseKey:"characters/police_officer",fallbackColor:1981066}:e==="paramedic"?{baseKey:"characters/ped_casual",fallbackColor:16317180}:e==="firefighter"?{baseKey:"characters/ped_suit",fallbackColor:14427686}:e==="gang_member"||e==="agent"?{baseKey:"characters/ped_suit",fallbackColor:4674921}:t.charCodeAt(t.length-1)%2===0?{baseKey:"characters/ped_suit",fallbackColor:4674921}:{baseKey:"characters/ped_casual",fallbackColor:16053493}}addStaticProp(e,t,n,i,s=0,a=1.8){const l=`props/${e}`,o=this.assets.getTexture(l),c=this.assets.getMeta(l);if(!o||!c)return null;const h=a/Math.max(c.sliceW,c.sliceH),d=this.getOrCreateStackGeometry(l,c.sliceW*h,c.sliceH*h,c.sliceCount*h*1.15,0);if(!d)return null;const u=new Ge(d,ds(o));return u.position.set(t,n+He.VEHICLE.yOffset,i),u.rotation.y=-s,u.renderOrder=He.VEHICLE.renderOrder,this.staticPropGroup.add(u),u}createVehicleStack(e){const t=ct[e],n=new ft,i=new ft,s=6,a=new Ve(t.colorHex);for(let l=0;l<s;l++){const o=l>=4?.72:1,c=new Ut(t.lengthMeters*o,.24,t.widthMeters*(l>=4?.82:1)),h=a.clone().multiplyScalar(.75+l*.05);l===4&&e!=="truck"&&h.setHex(1976635);const d=new Yt({color:h}),u=new Ge(c,d);u.position.y=He.VEHICLE.yOffset+l*.24,i.add(u)}if(n.add(i),n.userData.bodyGroup=i,n.userData.category=e,this.upgradeVehicleToSpriteStack(n,e),e==="police"||e==="ambulance"||e==="firetruck"){const l=new Ge(new Ut(.4,.22,.9),new vt({color:15680580}));l.position.y=1.65,n.userData.sirenLight=l,n.add(l)}if(e!=="train"){const l=new Ge(new Ut(.15,.2,t.widthMeters*.72),new vt({color:16719426}));l.position.set(-t.lengthMeters*.5,.55,0),l.visible=!1,n.userData.brakeLight=l,n.add(l);const o=new Ge(new _s(.45,6,6),new vt({color:6583435,transparent:!0,opacity:.75}));o.position.set(t.lengthMeters*.25,1.5,0),o.visible=!1,n.userData.damageMarker=o,n.add(o);const c=new ft;c.position.set(t.lengthMeters*.15,.58,t.widthMeters*.5);const h=new Ge(new Ut(t.lengthMeters*.28,.42,.12),new Yt({color:a.clone().multiplyScalar(.9)}));h.position.set(-t.lengthMeters*.14,0,0),c.add(h),n.userData.driverDoor=c,n.add(c)}if(this.enableHeadlights&&e!=="train"){const l=new Ge(new tl(2.2,8.5,12,1,!0),new vt({color:16710083,transparent:!0,opacity:.22,blending:Fi,depthWrite:!1,side:kt}));l.rotation.z=Math.PI/2,l.position.set(t.lengthMeters*.5+4.2,.35,0),n.add(l)}return n}createVehicleShadow(e){const t=ct[e],n=new vt({color:0,transparent:!0,opacity:.55,depthTest:!0,depthWrite:!1}),i=new Ge(new sn(t.lengthMeters*1.02,t.widthMeters*1.02),n);return i.rotation.x=-Math.PI/2,i.renderOrder=He.SHADOW.renderOrder,i}createCharacterMesh(e,t,n=!1){const i=new ft,s=new ft,a=new Ge(new oi(.42,.48,1.1,8),new Yt({color:e}));a.position.y=.65,s.add(a);const l=new Ge(new _s(.32,8,8),new Yt({color:16639626}));l.position.y=1.35,s.add(l);const o=new Ge(new Ut(.65,.18,.18),new Yt({color:988970}));if(o.position.set(.45,.9,.15),s.add(o),i.add(s),i.userData.bodyGroup=s,i.userData.baseKey=t,this.upgradeCharacterToSpriteStack(i),n){const c=new Ge(new nl(.7,.95,16),new vt({color:16007006,side:kt}));c.rotation.x=-Math.PI/2,c.position.y=.08,i.add(c)}return i}createPickupObject(e){const t=new ft,n=e==="health"?2278750:e==="armor"?3718648:e==="powerup"?12616956:16436245,i=new Ge(new Ut(.9,.9,.9),new vt({color:n}));return t.add(i),t.userData.fallback=i,t.userData.kind=e,this.upgradePickupToSpriteStack(t),t}upgradePickupToSpriteStack(e){if(e.userData.usingSpriteStack||!this.assets.ready)return;const t=e.userData.kind??"health",i=`items/${t==="health"?"pickup_health":t==="armor"?"pickup_armor":t==="powerup"?"pickup_powerup":t==="weapon"?"pickup_weapon":"pickup_money"}`,s=this.assets.getTexture(i),a=this.assets.getMeta(i);if(!s||!a)return;const l=1.05/Math.max(a.sliceW,a.sliceH),o=this.getOrCreateStackGeometry(i,a.sliceW*l,a.sliceH*l,a.sliceCount*l*1.15,-.35);if(!o)return;const c=e.userData.fallback;c&&e.remove(c);const h=new Ge(o,ds(s));h.renderOrder=He.PED.renderOrder,e.add(h),e.userData.usingSpriteStack=!0}createPlayerShadow(){const e=new vt({color:0,transparent:!0,opacity:.6,depthTest:!0,depthWrite:!1}),t=new Ge(new ys(.55,12),e);return t.rotation.x=-Math.PI/2,t.renderOrder=He.SHADOW.renderOrder,t}sync(e,t,n="p1"){const i=new Set;for(const o of e.vehicles.values()){i.add(o.id);let c=this.vehicleMeshes.get(o.id),h=this.vehicleShadows.get(o.id);c||(c=this.createVehicleStack(o.category),c.renderOrder=He.VEHICLE.renderOrder,this.vehicleMeshes.set(o.id,c),this.group.add(c),h=this.createVehicleShadow(o.category),this.vehicleShadows.set(o.id,h),this.group.add(h)),this.upgradeVehicleToSpriteStack(c,o.category),c.position.set(o.x,o.z,o.y),c.rotation.y=-o.angle,c.visible=!o.exploded;const d=c.userData.stackMesh;if(d&&this.assets.ready){const S=o.isBurning?"burned":o.isSmoking?"damaged":"normal";if(c.userData.damageState!==S){const y=S==="normal"?"":`_${S}`,M=this.assets.getTexture(`vehicles/${o.category}${y}`)??this.assets.getTexture(`vehicles/${o.category}`);if(M){const I=d.material;I.map=M,I.needsUpdate=!0}c.userData.damageState=S}}const u=c.userData.brakeLight;u&&(u.visible=o.braking);const f=c.userData.sirenLight;if(f){const S=f.material;o.sirenActive?S.color.setHex(Math.floor(e.elapsedSec*10)%2===0?15680580:3900150):S.color.setHex(10033947)}const x=c.userData.damageMarker;x&&(x.visible=o.isSmoking||o.isBurning,x.visible&&x.material.color.setHex(o.isBurning?16347926:6583435));const g=nd(o),m=c.userData.stackMesh;if(m&&m.material instanceof Yt&&(o.hitFlashTimer>0?(m.material.emissive.setHex(16707722),m.material.emissiveIntensity=.7):o.exploded?(m.material.color.setHex(2565930),m.material.emissive.setHex(0),m.material.emissiveIntensity=0):(m.material.color.setHex(16777215),m.material.emissive.setHex(0),m.material.emissiveIntensity=0)),!o.exploded&&(g===2||g===3||g===4)&&Math.random()<.35){const S=o.x+Math.cos(o.angle)*1.1,y=o.y+Math.sin(o.angle)*1.1;g===4||o.onFire?this.vfxPool.spawnFirePuff(S,y):this.vfxPool.spawnSmoke(S,y,g===3)}const p=c.userData.driverDoor;if(p)if(o.doorTimer>0){const S=Math.min(1,o.doorTimer/.4),y=Math.ceil(Math.sin(S*Math.PI)*4)/4;p.rotation.y=y*(Math.PI/3)}else p.rotation.y=0;if(h){const S=La(o.x,o.y,o.z,0);h.position.set(S.x,S.groundY,S.y),h.rotation.z=-o.angle,h.visible=!o.exploded}if(this.skidMarks.updateVehicleTrails(o,e,e.elapsedSec),!o.exploded&&o.skidding){const S=this.lastSkidPos.get(o.id);if((S?Math.hypot(o.x-S.x,o.y-S.y):1/0)>=.65){this.lastSkidPos.set(o.id,{x:o.x,y:o.y});const M=ct[o.category],I=-M.lengthMeters*.34,w=M.widthMeters*.36,b=Math.cos(o.angle),T=Math.sin(o.angle),v=o.x+b*I,_=o.y+T*I,E=v-T*w,R=_+b*w,P=v+T*w,L=_-b*w;e.getTileAtWorld(o.x,o.y)!==Ce.PARK&&(this.spawnTireSmoke(E,R),this.spawnTireSmoke(P,L))}}}for(const[o,c]of this.vehicleMeshes.entries())if(!i.has(o)){this.group.remove(c),this.vehicleMeshes.delete(o),this.lastSkidPos.delete(o);const h=this.vehicleShadows.get(o);h&&(this.group.remove(h),this.vehicleShadows.delete(o))}for(const o of e.players.values()){let c=this.playerMeshes.get(o.id),h=this.playerShadows.get(o.id);if(!c){const x=wt[o.colorIndex%wt.length],g=or[o.colorIndex%or.length];c=this.createCharacterMesh(x,g,o.isTagTarget),c.renderOrder=He.PED.renderOrder,this.playerMeshes.set(o.id,c),this.group.add(c),h=this.createPlayerShadow(),this.playerShadows.set(o.id,h),this.group.add(h)}this.upgradeCharacterToSpriteStack(c);const d=o.alive&&o.vehicleId===null,u=!o.alive&&o.respawnTimer>0,f=d||u;if(c.visible=f,h&&(h.visible=d),f){c.position.set(o.x,o.z+He.PED.yOffset,o.y),c.rotation.y=-o.angle,c.scale.setScalar(o.alive&&o.invisTimer>0?.85:1),this.applyCharacterDownedPose(c,u);const x=o.weapons[o.activeWeaponIndex]?.id??"fist";if(this.updateCharacterTexture(c,u?0:Math.hypot(o.vx,o.vy),x,e.elapsedSec),h&&d){const g=La(o.x,o.y,o.z,0);h.position.set(g.x,g.groundY,g.y)}}o.id===n&&(this.xrayMesh.visible=o.alive,this.xrayMesh.position.set(o.x,o.z+.7,o.y))}const s=new Set;for(const o of e.playerCorpses){const c=e.players.get(o.playerId);if(c&&!c.alive&&c.respawnTimer>0)continue;s.add(o.id);let h=this.playerCorpseMeshes.get(o.id);if(!h){const d=wt[o.colorIndex%wt.length],u=or[o.colorIndex%or.length];h=this.createCharacterMesh(d,u,!1),h.renderOrder=He.PED.renderOrder,this.playerCorpseMeshes.set(o.id,h),this.group.add(h)}this.upgradeCharacterToSpriteStack(h),h.visible=!0,h.position.set(o.x,He.PED.yOffset,o.y),h.rotation.y=-o.angle,this.applyCharacterDownedPose(h,!0),this.updateCharacterTexture(h,0,"fist",e.elapsedSec)}for(const[o,c]of this.playerCorpseMeshes.entries())s.has(o)||(this.group.remove(c),this.playerCorpseMeshes.delete(o));const a=new Set;for(const o of e.npcManager.pedestrians){a.add(o.id);let c=this.pedestrianMeshes.get(o.id),h=this.pedestrianShadows.get(o.id);if(!c){const{baseKey:f,fallbackColor:x}=this.getPedestrianAppearance(o.role,o.id);c=this.createCharacterMesh(x,f,!1),c.renderOrder=He.PED.renderOrder,this.pedestrianMeshes.set(o.id,c),this.group.add(c),h=this.createPlayerShadow(),this.pedestrianShadows.set(o.id,h),this.group.add(h)}this.upgradeCharacterToSpriteStack(c);const d=o.downed||o.state==="dead",u=o.alive||o.state==="dead"&&o.timer>0;if(c.visible=u,h&&(h.visible=o.alive&&!d),u&&(c.position.set(o.x,He.PED.yOffset,o.y),c.rotation.y=-o.angle,this.applyCharacterDownedPose(c,d),this.updateCharacterTexture(c,d?0:Math.hypot(o.vx,o.vy),o.weaponId,e.elapsedSec),h&&o.alive&&!d)){const f=La(o.x,o.y,0,0);h.position.set(f.x,f.groundY,f.y)}}for(const[o,c]of this.pedestrianMeshes.entries())if(!a.has(o)){this.group.remove(c),this.pedestrianMeshes.delete(o);const h=this.pedestrianShadows.get(o);h&&(this.group.remove(h),this.pedestrianShadows.delete(o))}for(const o of e.pickups){let c=this.pickupMeshes.get(o.id);c||(c=this.createPickupObject(o.kind),c.renderOrder=He.PED.renderOrder,this.pickupMeshes.set(o.id,c),this.group.add(c)),this.upgradePickupToSpriteStack(c),c.visible=o.respawnTimer<=0,c.position.set(o.x,.7+Math.sin(e.elapsedSec*4)*.2,o.y),c.rotation.y=e.elapsedSec*2}for(;this.projectileGroup.children.length>0;)this.projectileGroup.remove(this.projectileGroup.children[0]);for(const o of e.projectiles){const c=o.weaponId==="electro_gun"?3718648:o.weaponId==="flamethrower"||o.explosionRadius>0?16347926:16707722,h=o.explosionRadius>0?.35:o.weaponId==="flamethrower"?.24:.16,d=new Ge(new _s(h,6,6),new vt({color:c}));d.position.set(o.x,o.z??.9,o.y),this.projectileGroup.add(d)}for(;this.hazardGroup.children.length>0;)this.hazardGroup.remove(this.hazardGroup.children[0]);for(const o of e.hazards){const c=new Ge(o.kind==="oil"?new ys(1.1,10):new oi(.35,.4,.2,8),new vt({color:o.kind==="oil"?592139:15680580}));o.kind==="oil"&&(c.rotation.x=-Math.PI/2),c.position.set(o.x,He.DECAL.yOffset+.02,o.y),c.renderOrder=He.DECAL.renderOrder,this.hazardGroup.add(c)}e.train.active&&(this.trainGroup||(this.trainGroup=this.createVehicleStack("train"),this.group.add(this.trainGroup)),this.upgradeVehicleToSpriteStack(this.trainGroup,"train"),this.trainGroup.position.set(e.train.x,.4,e.train.y),this.trainGroup.rotation.y=-e.train.angle);for(const o of e.recentExplosions)this.decals.addScorchMark(o.x,o.y,o.radius),this.vfxPool.spawnExplosion(o),this.lightPool.spawnLight({x:o.x,y:o.y,z:o.z+.3,kind:"explosion",ttl:.45});for(const o of e.recentShots){if(o.weaponId==="fist")continue;const c=e.players.get(o.playerId),h=o.angle??c?.angle??0;this.vfxPool.spawnMuzzleFlash(o.x,o.y,h,!!o.isSilenced),this.lightPool.spawnLight({x:o.x,y:o.y,z:.6,kind:"muzzle",ttl:.08,intensity:o.isSilenced?.25:.9})}for(const o of e.recentBloodSparks)this.vfxPool.spawnBloodSpark(o.x,o.y,o.dirX,o.dirY),o.isFatal&&!o.isCharred&&this.decals.addBloodPool(o.x,o.y);for(const o of e.recentWaterJets)this.vfxPool.spawnWaterSplash(o.x,o.y,o.angle);for(const o of e.fireZones)Math.random()<.45&&this.vfxPool.spawnFirePuff(o.x,o.y);this.lightningRenderer.sync(e.activeLightningArcs,t);for(let o=this.activeSmokes.length-1;o>=0;o--){const c=this.activeSmokes[o];c.ttl-=t;const h=1-c.ttl/c.maxTtl;c.mesh.scale.setScalar(1+h*1.4),c.mesh.position.y+=t*.7,c.mesh.material.opacity=Math.max(0,.55*(1-h)),c.ttl<=0&&(this.smokeGroup.remove(c.mesh),this.activeSmokes.splice(o,1))}for(const o of e.recentSparks)this.vfxPool.spawnSpark(o.x,o.y,o.vx,o.vy,o.paintHex);const l=n?e.players.get(n):void 0;this.vfxPool.update(t),this.lightPool.update(t,l?.x??0,l?.y??0),this.skidMarks.flushToGPU(e.elapsedSec)}spawnTireSmoke(e,t){const n=new Ge(new ys(.32,8),new vt({color:15857145,transparent:!0,opacity:.55,depthWrite:!1}));n.rotation.x=-Math.PI/2,n.position.set(e,He.VFX.yOffset,t),n.renderOrder=He.VFX.renderOrder,this.smokeGroup.add(n),this.activeSmokes.push({mesh:n,ttl:.35,maxTtl:.35})}getActiveSmokeCount(){return this.activeSmokes.length}getActiveSparkCount(){return this.vfxPool.getActiveCount("additive")}getVehicleDoorAngle(e){const n=this.vehicleMeshes.get(e)?.userData.driverDoor;return n?n.rotation.y:0}}const lr=[{id:"off",name:"RADIO OFF",tempoBpm:0,notesHz:[]},{id:"kirakira",name:"CH1: キラキラ (MusMus)",tempoBpm:124,notesHz:[523.25,587.33,659.25,783.99,659.25,587.33,523.25,440],assetKey:"bgm/radio_kirakira"},{id:"summertime_accel",name:"CH2: サマータイム・アクセル (MusMus)",tempoBpm:136,notesHz:[329.63,392,440,493.88,587.33,493.88,440,392],assetKey:"bgm/radio_summertime_accel"},{id:"curiosity",name:"CH3: キュリオシティ (MusMus)",tempoBpm:108,notesHz:[293.66,349.23,440,523.25,493.88,440,349.23,329.63],assetKey:"bgm/radio_curiosity"},{id:"shibuya_fm",name:"FM SHIBUYA (City Pop)",tempoBpm:112,notesHz:[261.63,329.63,392,493.88,440,392,349.23,329.63],assetKey:"bgm/radio_shibuya_fm"},{id:"tokyo_synth",name:"TOKYO SYNTH (Electro)",tempoBpm:128,notesHz:[220,220,261.63,329.63,293.66,261.63,246.94,196],assetKey:"bgm/radio_tokyo_synth"},{id:"shinjuku_rock",name:"SHINJUKU ROCK",tempoBpm:140,notesHz:[164.81,196,220,246.94,220,196,164.81,146.83],assetKey:"bgm/radio_shinjuku_rock"},{id:"akiba_lofi",name:"AKIBA LO-FI (Hip-Hop)",tempoBpm:92,notesHz:[293.66,349.23,440,392,349.23,329.63,293.66,261.63],assetKey:"bgm/radio_akiba_lofi"}];function id(r){return r?r==="sports"||r==="agent_car"?"sports":r==="truck"||r==="bus"||r==="tank"||r==="apc"||r==="land_roamer"||r==="armed_land_roamer"?"truck":r==="police"||r==="ambulance"||r==="firetruck"||r==="swat"?"emergency":"sedan":"sedan"}function Kx(r){return r==="truck"||r==="bus"||r==="swat"||r==="apc"||r==="tank"||r==="land_roamer"||r==="armed_land_roamer"?"truck":"car"}function jx(r,e,t){const n=Math.hypot(r,e),i=Math.max(0,1-n/t),s=Math.max(-.85,Math.min(.85,r/25));return{distance:n,attenuation:i,pan:s}}function Zx(r,e,t){const n=Math.max(0,Math.min(36,r)),i=id(t),s=i==="sports"?1.25:i==="truck"?.72:i==="emergency"?1.08:1,l=((e===1?46:e===2?60:76)+n*2.6)*s,o=(280+n*45+e*90)*(i==="truck"?.78:1),c=Math.max(.65,Math.min(2.4,.75+(e-1)*.22+n/36*.95));return{pitchHz:l,cutoffHz:o,playbackRate:c}}const Jx={"sfx/engine_sedan":"assets/sfx/engine_sedan.wav","sfx/engine_sports":"assets/sfx/engine_sports.wav","sfx/engine_truck":"assets/sfx/engine_truck.wav","sfx/engine_emergency":"assets/sfx/engine_emergency.wav","sfx/siren_police_jp":"assets/sfx/siren_police_jp.wav","sfx/siren_ambulance_jp":"assets/sfx/siren_ambulance_jp.wav","sfx/horn_car":"assets/sfx/horn_car.wav","sfx/horn_truck":"assets/sfx/horn_truck.wav","sfx/train_loop":"assets/sfx/train_loop.wav","sfx/city_ambience":"assets/sfx/city_ambience.wav","sfx/shot_pistol":"assets/sfx/shot_pistol.wav","sfx/shot_smg":"assets/sfx/shot_smg.wav","sfx/shot_shotgun":"assets/sfx/shot_shotgun.wav","sfx/shot_rocket":"assets/sfx/shot_rocket.wav","sfx/shot_flame":"assets/sfx/shot_flame.wav","sfx/explosion":"assets/sfx/explosion.wav","sfx/collision":"assets/sfx/collision.wav","sfx/pickup":"assets/sfx/pickup.wav","sfx/ui_click":"assets/sfx/ui_click.wav","sfx/radio_static":"assets/sfx/radio_static.wav","sfx/police_radio_squelch":"assets/sfx/police_radio_squelch.wav","bgm/radio_kirakira":["assets/bgm/radio_kirakira.ogg","assets/bgm/radio_kirakira.mp3"],"bgm/radio_summertime_accel":["assets/bgm/radio_summertime_accel.ogg","assets/bgm/radio_summertime_accel.mp3"],"bgm/radio_curiosity":["assets/bgm/radio_curiosity.ogg","assets/bgm/radio_curiosity.mp3"],"bgm/radio_shibuya_fm":["assets/bgm/radio_shibuya_fm.ogg","assets/bgm/radio_shibuya_fm.mp3"],"bgm/radio_tokyo_synth":["assets/bgm/radio_tokyo_synth.ogg","assets/bgm/radio_tokyo_synth.mp3"],"bgm/radio_shinjuku_rock":["assets/bgm/radio_shinjuku_rock.ogg","assets/bgm/radio_shinjuku_rock.mp3"],"bgm/radio_akiba_lofi":["assets/bgm/radio_akiba_lofi.ogg","assets/bgm/radio_akiba_lofi.mp3"],"bgm/title_theme":["assets/bgm/title_theme.ogg","assets/bgm/title_theme.mp3"]};class Qx{ctx=null;masterGain=null;buffers=new Map;preloadStarted=!1;menuBgmDesired=!1;silentUnlocked=!1;noiseBuffer=null;engineBufSource=null;engineOsc=null;engineFilter=null;engineGain=null;engineProfile=null;radioLoop=null;radioNoiseSource=null;radioNoiseGain=null;menuBgmLoop=null;ambienceLoop=null;sirenLoop=null;hornLoop=null;trainLoop=null;volume=.6;stationIndex=0;radioStep=0;radioTimer=0;lastCollisionMs=0;lastPoliceRadioMs=0;unlock(){try{const t=typeof navigator<"u"?navigator:void 0;t?.audioSession&&t.audioSession.type!=="playback"&&(t.audioSession.type="playback")}catch{}const e=typeof AudioContext<"u"?AudioContext:globalThis.webkitAudioContext;if(!this.ctx&&e&&(this.ctx=new e,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.volume,this.masterGain.connect(this.ctx.destination),this.noiseBuffer=this.createWhiteNoiseBuffer(this.ctx,2)),this.ctx&&this.ctx.state!=="running"&&typeof this.ctx.resume=="function"&&this.ctx.resume(),this.ctx&&!this.silentUnlocked){this.silentUnlocked=!0;try{const t=this.ctx.createBuffer(1,1,this.ctx.sampleRate||22050),n=this.ctx.createBufferSource();n.buffer=t,n.connect(this.ctx.destination),n.start(0)}catch{}}this.ctx&&!this.preloadStarted&&(this.preloadStarted=!0,this.preloadAssets())}async preloadAssets(){if(!this.ctx||typeof fetch>"u")return;const e=Object.entries(Jx);await Promise.allSettled(e.map(async([t,n])=>{if(this.buffers.has(t)||!this.ctx)return;const i=Array.isArray(n)?n:[n];for(const s of i)try{const a=await fetch(s);if(!a.ok)continue;const l=await a.arrayBuffer(),o=await this.ctx.decodeAudioData(l);this.buffers.set(t,o);return}catch{}})),this.menuBgmDesired&&!this.menuBgmLoop&&this.startMenuBgm()}setVolume(e){this.volume=Math.max(0,Math.min(1,e)),this.masterGain&&(this.masterGain.gain.value=this.volume)}getCurrentStation(){return lr[this.stationIndex]}cycleRadioStation(){return this.stationIndex=(this.stationIndex+1)%lr.length,this.radioStep=0,this.radioTimer=0,this.stopRadioLoop(),this.playBufferOrFallback("sfx/radio_static",.25,()=>this.playProceduralNoiseBurst(.18,1200,.14)),this.getCurrentStation()}selectRadioStation(e){return e<0||e>=lr.length?this.getCurrentStation():(this.stationIndex!==e&&(this.stationIndex=e,this.radioStep=0,this.radioTimer=0,this.stopRadioLoop(),this.playBufferOrFallback("sfx/radio_static",.25,()=>this.playProceduralNoiseBurst(.18,1200,.14))),this.getCurrentStation())}selectRandomRadioStation(e=Math.random){const t=lr.length-1;if(t<=0)return this.getCurrentStation();const n=1+Math.floor(e()*t)%t;return this.stationIndex=n,this.radioStep=0,this.radioTimer=0,this.stopRadioLoop(),this.getCurrentStation()}playShot(e="pistol"){if(!this.ctx||!this.masterGain)return;if(e==="fist"){this.playProceduralNoiseBurst(.08,700,.14);return}const n={pistol:"sfx/shot_pistol",dual_pistol:"sfx/shot_pistol",smg:"sfx/shot_smg",shotgun:"sfx/shot_shotgun",rocket:"sfx/shot_rocket",flamethrower:"sfx/shot_flame",grenade:"sfx/shot_pistol",molotov:"sfx/shot_flame"}[e]??"sfx/shot_pistol";this.playBufferOrFallback(n,.34,()=>{if(!this.ctx||!this.masterGain)return;const i=this.ctx.currentTime,s=this.ctx.createOscillator(),a=this.ctx.createGain();s.type="sawtooth",s.frequency.setValueAtTime(e==="shotgun"?140:220,i),s.frequency.exponentialRampToValueAtTime(45,i+.09),a.gain.setValueAtTime(.25,i),a.gain.exponentialRampToValueAtTime(.001,i+.09),s.connect(a).connect(this.masterGain),s.start(i),s.stop(i+.1)})}playPunchHit(){!this.ctx||!this.masterGain||this.playBufferOrFallback("sfx/punch_hit",.36,()=>{if(!this.ctx||!this.masterGain)return;const e=this.ctx.currentTime,t=this.ctx.createOscillator(),n=this.ctx.createGain();t.type="sine",t.frequency.setValueAtTime(160,e),t.frequency.exponentialRampToValueAtTime(48,e+.08),n.gain.setValueAtTime(.32,e),n.gain.exponentialRampToValueAtTime(.001,e+.09),t.connect(n).connect(this.masterGain),t.start(e),t.stop(e+.1),this.playProceduralNoiseBurst(.055,520,.22)})}playExplosion(e=0){if(!this.ctx||!this.masterGain)return;const t=Math.max(.12,1-Math.min(80,e)/85);this.playBufferOrFallback("sfx/explosion",.55*t,()=>{if(!this.ctx||!this.masterGain)return;const n=this.ctx.currentTime,i=this.ctx.createOscillator(),s=this.ctx.createGain();i.type="triangle",i.frequency.setValueAtTime(110,n),i.frequency.exponentialRampToValueAtTime(28,n+.35),s.gain.setValueAtTime(.5*t,n),s.gain.exponentialRampToValueAtTime(.001,n+.35),i.connect(s).connect(this.masterGain),i.start(n),i.stop(n+.36)})}playCollision(e=8){if(!this.ctx||!this.masterGain)return;const t=Date.now();if(t-this.lastCollisionMs<85)return;this.lastCollisionMs=t;const n=Math.max(.15,Math.min(1,e/22));this.playBufferOrFallback("sfx/collision",.38*n,()=>this.playProceduralNoiseBurst(.15,420,.28*n),.85+n*.25)}playPickup(){!this.ctx||!this.masterGain||this.playBufferOrFallback("sfx/pickup",.32,()=>{if(!this.ctx||!this.masterGain)return;const e=this.ctx.currentTime,t=this.ctx.createOscillator(),n=this.ctx.createGain();t.type="sine",t.frequency.setValueAtTime(587.33,e),t.frequency.setValueAtTime(880,e+.08),n.gain.setValueAtTime(.22,e),n.gain.exponentialRampToValueAtTime(.001,e+.2),t.connect(n).connect(this.masterGain),t.start(e),t.stop(e+.21)})}playUiClick(){!this.ctx||!this.masterGain||this.playBufferOrFallback("sfx/ui_click",.26,()=>{if(!this.ctx||!this.masterGain)return;const e=this.ctx.currentTime,t=this.ctx.createOscillator(),n=this.ctx.createGain();t.type="triangle",t.frequency.setValueAtTime(900,e),t.frequency.exponentialRampToValueAtTime(500,e+.05),n.gain.setValueAtTime(.18,e),n.gain.exponentialRampToValueAtTime(.001,e+.05),t.connect(n).connect(this.masterGain),t.start(e),t.stop(e+.06)})}playPoliceRadio(){if(!this.ctx||!this.masterGain)return;const e=Date.now();e-this.lastPoliceRadioMs<2500||(this.lastPoliceRadioMs=e,this.playBufferOrFallback("sfx/police_radio_squelch",.3,()=>this.playProceduralNoiseBurst(.25,1350,.16)))}startMenuBgm(){if(this.menuBgmDesired=!0,!this.ctx||!this.masterGain)return;const e=this.buffers.get("bgm/title_theme");if(!e||this.menuBgmLoop)return;const t=this.ctx.createBufferSource();t.buffer=e,t.loop=!0;const n=this.ctx.createGain();n.gain.value=.22,t.connect(n).connect(this.masterGain),t.start(),this.menuBgmLoop={key:"bgm/title_theme",source:t,gain:n}}stopMenuBgm(){if(this.menuBgmDesired=!1,!!this.menuBgmLoop){try{this.menuBgmLoop.source.stop(),this.menuBgmLoop.source.disconnect(),this.menuBgmLoop.gain.disconnect()}catch{}this.menuBgmLoop=null}}updateEngine(e,t,n=1,i=.016,s){if(!(!this.ctx||!this.masterGain))if(e){const a=id(s),l=`sfx/engine_${a}`,o=this.buffers.get(l);this.engineProfile!==a&&(this.stopEngineNodes(),this.engineProfile=a),(!this.engineFilter||!this.engineGain)&&(this.engineFilter=this.ctx.createBiquadFilter(),this.engineFilter.type="lowpass",this.engineGain=this.ctx.createGain(),this.engineGain.gain.value=o?.16:.06,this.engineFilter.connect(this.engineGain).connect(this.masterGain),o?(this.engineBufSource=this.ctx.createBufferSource(),this.engineBufSource.buffer=o,this.engineBufSource.loop=!0,this.engineBufSource.connect(this.engineFilter),this.engineBufSource.start()):(this.engineOsc=this.ctx.createOscillator(),this.engineOsc.type="sawtooth",this.engineOsc.connect(this.engineFilter),this.engineOsc.start()));const{pitchHz:c,cutoffHz:h,playbackRate:d}=Zx(t,n,s);this.engineBufSource?this.engineBufSource.playbackRate.setTargetAtTime(d,this.ctx.currentTime,.05):this.engineOsc&&this.engineOsc.frequency.setTargetAtTime(c,this.ctx.currentTime,.05),this.engineFilter.frequency.setTargetAtTime(h,this.ctx.currentTime,.05),this.updateCarRadio(i)}else this.stopEngineNodes(),this.stopRadioLoop()}updateSpatialAmbience(e){if(!this.ctx||!this.masterGain)return;if(!e.inGame){this.stopAmbienceAndSpatial();return}const t=this.buffers.get("sfx/city_ambience");if(t){const i=e.inVehicle?.04:.11;this.ambienceLoop?this.ambienceLoop.gain.gain.setTargetAtTime(i,this.ctx.currentTime,.15):this.ambienceLoop=this.startSimpleLoop("sfx/city_ambience",t,i)}if(e.sirenType!=="none"&&e.sirenDistance<65){const i=e.sirenType==="ambulance"?"sfx/siren_ambulance_jp":"sfx/siren_police_jp",s=this.buffers.get(i),a=Math.max(0,1-e.sirenDistance/65)*.22;s&&(!this.sirenLoop||this.sirenLoop.key!==i?(this.stopLoopHandle(this.sirenLoop),this.sirenLoop=this.startSimpleLoop(i,s,a)):this.sirenLoop.gain.gain.setTargetAtTime(a,this.ctx.currentTime,.08))}else this.sirenLoop&&(this.stopLoopHandle(this.sirenLoop),this.sirenLoop=null);if(e.trainActive&&e.trainSpeed>.5&&e.trainDistance<70){const i=this.buffers.get("sfx/train_loop"),s=Math.max(0,1-e.trainDistance/70)*.24*Math.min(1,e.trainSpeed/12);i&&(this.trainLoop?this.trainLoop.gain.gain.setTargetAtTime(s,this.ctx.currentTime,.1):this.trainLoop=this.startSimpleLoop("sfx/train_loop",i,s))}else this.trainLoop&&(this.stopLoopHandle(this.trainLoop),this.trainLoop=null);const n=e.hornDistance??1/0;if(e.hornActive&&n<55){const i=e.hornProfile==="truck"?"sfx/horn_truck":"sfx/horn_car",s=this.buffers.get(i)??this.createProceduralHornBuffer(e.hornProfile==="truck"?"truck":"car"),a=Math.max(0,1-n/55)*.28,l=Math.max(-.85,Math.min(.85,e.hornPan??0));!this.hornLoop||this.hornLoop.key!==i?(this.stopLoopHandle(this.hornLoop),this.hornLoop=this.startSimpleLoop(i,s,a,l)):(this.hornLoop.gain.gain.setTargetAtTime(a,this.ctx.currentTime,.04),this.hornLoop.panner&&this.hornLoop.panner.pan.setTargetAtTime(l,this.ctx.currentTime,.04))}else this.hornLoop&&(this.stopLoopHandle(this.hornLoop),this.hornLoop=null)}stopAllGameLoops(){this.stopEngineNodes(),this.stopRadioLoop(),this.stopAmbienceAndSpatial()}updateCarRadio(e){if(!this.ctx||!this.masterGain)return;const t=this.getCurrentStation();if(t.id==="off"){this.stopRadioLoop();return}const n=t.assetKey?this.buffers.get(t.assetKey):void 0;if(n){if(!this.radioLoop||this.radioLoop.key!==t.assetKey){this.stopRadioLoop();const i=this.ctx.createBufferSource();i.buffer=n,i.loop=!0;const s=this.ctx.createBiquadFilter();s.type="bandpass",s.frequency.value=1150,s.Q.value=.75;const a=this.ctx.createGain();if(a.gain.value=.2,i.connect(s).connect(a).connect(this.masterGain),i.start(),this.radioLoop={key:t.assetKey??t.id,source:i,gain:a,filter:s},this.noiseBuffer){const l=this.ctx.createBufferSource();l.buffer=this.noiseBuffer,l.loop=!0;const o=this.ctx.createGain();o.gain.value=.012,l.connect(o).connect(s),l.start(),this.radioNoiseSource=l,this.radioNoiseGain=o}}return}if(t.notesHz.length>0){const i=60/t.tempoBpm/2;if(this.radioTimer+=e,this.radioTimer>=i){this.radioTimer-=i;const s=t.notesHz[this.radioStep%t.notesHz.length];this.radioStep++;const a=this.ctx.currentTime,l=this.ctx.createOscillator(),o=this.ctx.createBiquadFilter();o.type="bandpass",o.frequency.value=1200;const c=this.ctx.createGain();l.type="triangle",l.frequency.setValueAtTime(s,a),c.gain.setValueAtTime(.06,a),c.gain.exponentialRampToValueAtTime(.001,a+i*.9),l.connect(o).connect(c).connect(this.masterGain),l.start(a),l.stop(a+i*.95)}}}playBufferOrFallback(e,t,n,i=1){if(!this.ctx||!this.masterGain)return;const s=this.buffers.get(e);if(s){const a=this.ctx.createBufferSource();a.buffer=s,a.playbackRate.value=i;const l=this.ctx.createGain();l.gain.value=t,a.connect(l).connect(this.masterGain),a.start()}else n()}playProceduralNoiseBurst(e,t,n){if(!this.ctx||!this.masterGain||!this.noiseBuffer)return;const i=this.ctx.currentTime,s=this.ctx.createBufferSource();s.buffer=this.noiseBuffer;const a=this.ctx.createBiquadFilter();a.type="bandpass",a.frequency.value=t,a.Q.value=1;const l=this.ctx.createGain();l.gain.setValueAtTime(n,i),l.gain.exponentialRampToValueAtTime(.001,i+e),s.connect(a).connect(l).connect(this.masterGain),s.start(i),s.stop(i+e+.01)}createWhiteNoiseBuffer(e,t){const n=Math.floor(e.sampleRate*t),i=e.createBuffer(1,n,e.sampleRate),s=i.getChannelData(0);for(let a=0;a<n;a++)s[a]=Math.random()*2-1;return i}createProceduralHornBuffer(e){const t=this.ctx,n=.2,i=Math.floor(t.sampleRate*n),s=t.createBuffer(1,i,t.sampleRate),a=s.getChannelData(0),l=e==="truck"?185:415,o=e==="truck"?233:523,c=Math.max(1,Math.round(l*n))/n,h=Math.max(1,Math.round(o*n))/n;for(let d=0;d<i;d++){const u=d/t.sampleRate,f=2*Math.PI*c*u,x=2*Math.PI*h*u;a[d]=(Math.sin(f)*.5+Math.sin(x)*.45)*.45}return s}startSimpleLoop(e,t,n,i){const s=this.ctx.createBufferSource();s.buffer=t,s.loop=!0;const a=this.ctx.createGain();a.gain.value=n;let l;return i!==void 0&&typeof this.ctx.createStereoPanner=="function"?(l=this.ctx.createStereoPanner(),l.pan.value=Math.max(-1,Math.min(1,i)),s.connect(a).connect(l).connect(this.masterGain)):s.connect(a).connect(this.masterGain),s.start(),{key:e,source:s,gain:a,panner:l}}stopLoopHandle(e){if(e)try{e.source.stop(),e.source.disconnect(),e.filter?.disconnect(),e.panner?.disconnect(),e.gain.disconnect()}catch{}}stopEngineNodes(){try{this.engineBufSource?.stop(),this.engineBufSource?.disconnect(),this.engineOsc?.stop(),this.engineOsc?.disconnect(),this.engineFilter?.disconnect(),this.engineGain?.disconnect()}catch{}this.engineBufSource=null,this.engineOsc=null,this.engineFilter=null,this.engineGain=null,this.engineProfile=null}stopRadioLoop(){if(this.stopLoopHandle(this.radioLoop),this.radioLoop=null,this.radioNoiseSource){try{this.radioNoiseSource.stop(),this.radioNoiseSource.disconnect(),this.radioNoiseGain?.disconnect()}catch{}this.radioNoiseSource=null,this.radioNoiseGain=null}}stopAmbienceAndSpatial(){this.stopLoopHandle(this.ambienceLoop),this.ambienceLoop=null,this.stopLoopHandle(this.sirenLoop),this.sirenLoop=null,this.stopLoopHandle(this.hornLoop),this.hornLoop=null,this.stopLoopHandle(this.trainLoop),this.trainLoop=null}}const sh="urban25d_v1_",ev={name:"Player1",colorIndex:0,lastMapId:"shibuya"},tv={masterVolume:.7,seVolume:.8,bgmVolume:.5,quality:"medium",mobileControlMode:"single_stick",joystickSensitivity:1},nv={totalMatches:0,totalKills:0,highScores:{}};class iv{readJson(e,t){try{const n=localStorage.getItem(sh+e);return n?{...structuredClone(t),...JSON.parse(n)}:structuredClone(t)}catch{return structuredClone(t)}}writeJson(e,t){try{localStorage.setItem(sh+e,JSON.stringify(t))}catch{}}loadProfile(){return this.readJson("profile",ev)}saveProfile(e){this.writeJson("profile",e)}loadSettings(){return this.readJson("settings",tv)}saveSettings(e){this.writeJson("settings",e)}loadStats(){return this.readJson("stats",nv)}recordMatchResult(e,t,n){const i=this.loadStats();i.totalMatches+=1,i.totalKills+=n;const s=i.highScores[e]??0;return t>s&&(i.highScores[e]=t),this.writeJson("stats",i),i}}function sv(r){const e=r.split(/\r?\n/).map(n=>n.trim()).filter(n=>n.length>0);if(e.length<=1)return[];const t=[];for(let n=1;n<e.length;n++){const i=e[n].split(",").map(s=>s.trim());i.length<9||t.push({assetPath:i[0],category:i[1],sourceName:i[2],sourceUrl:i[3],author:i[4],licenseType:i[5],attributionRequired:i[6].toLowerCase()==="true",modificationAllowed:i[7].toLowerCase()==="true",notes:i.slice(8).join(",")})}return t}function rv(r,e){const t=[];for(const n of e){if(n.id===r.id||!n.alive||n.invisTimer>0)continue;const i=n.x-r.x,s=n.y-r.y;t.push({id:n.id,angleRad:Math.atan2(s,i),distanceMeters:Math.hypot(i,s),colorHex:wt[n.colorIndex%wt.length],isTagTarget:n.isTagTarget})}return t}function av(r,e,t,n,i=6){const a=(t?1.1:.7)*It.tileSizeMeters;return n.map(l=>{const o=r+a*Math.cos(l.angleRad),c=e+a*Math.sin(l.angleRad);let h=1,d=1;if(l.distanceMeters<i){const u=Math.max(0,l.distanceMeters/Math.max(.001,i));h=Math.max(.15,u),d=.55+.45*u}return{...l,worldX:o,worldY:c,alpha:h,scale:d}})}function ov(r,e){const t=[];for(const n of e)n.id===r||!n.alive||n.invisTimer>0||t.push({id:n.id,name:n.name,worldX:n.x,worldY:n.y+(n.inVehicle?1.4:.9),worldZ:n.z,colorHex:wt[n.colorIndex%wt.length],inVehicle:n.inVehicle});return t}function lv(r,e){const t=r.targetScore-r.displayScore;if(t===0)return;const n=Math.min(1,e*12),i=Math.sign(t)*Math.max(1,Math.ceil(Math.abs(t)*n));r.displayScore+=Math.abs(i)>Math.abs(t)?t:i}class rh{states=new Map;setTargetScore(e,t){let n=this.states.get(e);n?n.targetScore=t:(n={targetScore:t,displayScore:0},this.states.set(e,n))}snapScore(e,t){this.states.set(e,{targetScore:t,displayScore:t})}getDisplayScore(e){return this.states.get(e)?.displayScore??0}update(e){for(const t of this.states.values())lv(t,e)}}function cv(r,e=100){return r<=0||e<=0?0:Math.max(0,Math.min(5,Math.ceil(r/e*5)))}function hv(r,e){if(e&&e.vehicleWeapon){const n={machine_gun:"Vehicle Machine Guns",oil_slick:"Oil Slick",mine:"Vehicle Mine",car_bomb:"Car Bomb"};return{weaponKey:e.vehicleWeapon,label:n[e.vehicleWeapon]??e.vehicleWeapon,ammoText:Number.isFinite(e.vehicleWeaponAmmo)?`${Math.max(0,Math.floor(e.vehicleWeaponAmmo))}`:"∞",isVehicleWeapon:!0}}const t=si[r.id];return{weaponKey:r.id,label:t.name,ammoText:Number.isFinite(r.ammo)?`${Math.max(0,Math.floor(r.ammo))}`:"∞",isVehicleWeapon:!1}}function dv(r){if(!r.alive)return[];const e=[];return r.armor>0&&e.push({type:"armor",label:"Armor",color:"#38bdf8",symbol:"🛡",valueText:`${Math.round(r.armor)}`}),r.doubleDamageTimer>0&&e.push({type:"double_damage",label:"Double Damage",color:"#22c55e",symbol:"✚"}),r.fastReloadTimer>0&&e.push({type:"fast_reload",label:"Fast Reload",color:"#ef4444",symbol:"✚"}),r.electroTimer>0&&e.push({type:"electro",label:"ElectroFingers",color:"#67e8f9",symbol:"⚡"}),r.invulnTimer>0&&e.push({type:"invuln",label:"Invulnerability",color:"#facc15",symbol:"★"}),r.invisTimer>0&&e.push({type:"invis",label:"Invisibility",color:"#cbd5e1",symbol:"👻"}),r.guardCount>0&&e.push({type:"gang",label:"Gang",color:"#a855f7",symbol:"👥",valueText:`${r.guardCount}`}),e}class ah{visibleTimerSec=0;initialized=!1;triggeredMilestones=new Set;milestonesSec;displayDurationSec;constructor(e=[600,300,120,60,30,10],t=10){this.milestonesSec=e,this.displayDurationSec=t}update(e,t){if(e===null){this.visibleTimerSec=0;return}if(!this.initialized){this.initialized=!0,this.visibleTimerSec=this.displayDurationSec;for(const n of this.milestonesSec)e<=n&&this.triggeredMilestones.add(n);return}for(const n of this.milestonesSec)!this.triggeredMilestones.has(n)&&e<=n&&(this.triggeredMilestones.add(n),this.visibleTimerSec=this.displayDurationSec);this.visibleTimerSec>0&&(this.visibleTimerSec=Math.max(0,this.visibleTimerSec-t))}triggerCheckpoint(){this.visibleTimerSec=this.displayDurationSec}isVisible(){return this.visibleTimerSec>0}formatTime(e){if(e===null)return"ENDLESS";const t=Math.max(0,Math.floor(e)),n=Math.floor(t/60),i=t%60;return`${String(n).padStart(2,"0")}:${String(i).padStart(2,"0")}`}}class oh{vehicleBanner=null;centerNotices=[];chatMessages=[];wastedVisible=!1;nextId=1;showVehicleBanner(e,t=2.6){this.vehicleBanner={text:e,ttl:t}}pushCenterNotice(e,t,n=4){this.centerNotices.unshift({id:this.nextId++,text:e,kind:t,ttl:n}),this.centerNotices.length>4&&(this.centerNotices.length=4)}setWasted(e){this.wastedVisible=e}pushChatMessage(e,t,n,i,s=8){const a=i.trim();a&&(this.chatMessages.push({id:this.nextId++,senderId:e,senderName:t,colorHex:n,text:a,ttl:s}),this.chatMessages.length>6&&this.chatMessages.shift())}update(e){this.vehicleBanner&&(this.vehicleBanner.ttl-=e,this.vehicleBanner.ttl<=0&&(this.vehicleBanner=null));for(let t=this.centerNotices.length-1;t>=0;t--)this.centerNotices[t].ttl-=e,this.centerNotices[t].ttl<=0&&this.centerNotices.splice(t,1);for(let t=this.chatMessages.length-1;t>=0;t--)this.chatMessages[t].ttl-=e,this.chatMessages[t].ttl<=0&&this.chatMessages.splice(t,1)}getLayoutState(){return{vehicleBanner:this.vehicleBanner?{...this.vehicleBanner}:null,centerNotices:this.centerNotices.map(e=>({...e})),wastedVisible:this.wastedVisible,chatMessages:this.chatMessages.map(e=>({...e}))}}}const sd=32;function lh(r,e){return e==="kill_weapon"||e==="kill_bomb"||r>=2e3?{topColor:"#fef08a",bottomColor:"#ef4444",scaleMultiplier:1.25}:e==="kill_ram"||r>=1e3?{topColor:"#ffffff",bottomColor:"#84cc16",scaleMultiplier:1.15}:e==="vehicle_destroy"||r>=250?{topColor:"#f8fafc",bottomColor:"#94a3b8",scaleMultiplier:1}:e==="vehicle_hit"||r>=100?{topColor:"#fef08a",bottomColor:"#38bdf8",scaleMultiplier:.9}:e==="carjack"||r>=50?{topColor:"#ffffff",bottomColor:"#bae6fd",scaleMultiplier:.95}:{topColor:"#86efac",bottomColor:"#22c55e",scaleMultiplier:.6}}function uv(r){const e=1-r;return 1-e*e*e}class ch{capacity=sd;slots=[];nextSeq=1;constructor(){const e=lh(1,"minor_hit");for(let t=0;t<this.capacity;t++)this.slots.push({active:!1,seq:0,x:0,y:0,z:0,amount:0,category:"minor_hit",elapsed:0,duration:.95,scale:.6,alpha:.95,style:e})}get activeCount(){let e=0;for(const t of this.slots)t.active&&e++;return e}spawn(e,t,n,i,s,a=.95){let l=this.slots.find(o=>!o.active);if(!l){l=this.slots[0];for(let o=1;o<this.slots.length;o++)this.slots[o].seq<l.seq&&(l=this.slots[o])}l.active=!0,l.seq=this.nextSeq++,l.x=e,l.y=t,l.z=n,l.amount=i,l.category=s,l.elapsed=0,l.duration=Math.max(.8,Math.min(1.1,a)),l.scale=.6,l.alpha=.95,l.style=lh(i,s)}update(e){for(const t of this.slots){if(!t.active)continue;t.elapsed+=e;const n=t.elapsed/t.duration;if(n>=1){t.active=!1;continue}const i=.6,s=2.7;if(n<=.25){const a=uv(n/.25);t.scale=i+(s-i)*a}else t.scale=s;if(n<=.35)t.alpha=.95;else{const a=(n-.35)/.65;t.alpha=Math.max(0,.55*(1-a))}}}getActiveItems(){return this.slots.filter(e=>e.active)}}function fv(){const r=document.createElement("canvas");r.width=64,r.height=64;const e=r.getContext("2d");e.clearRect(0,0,64,64),e.beginPath(),e.moveTo(32,6),e.lineTo(54,54),e.lineTo(32,42),e.lineTo(10,54),e.closePath(),e.lineWidth=6,e.strokeStyle="#000000",e.stroke(),e.fillStyle="#ffffff",e.fill();const t=new Ts(r);return t.magFilter=ht,t.minFilter=ht,t}function pv(r,e,t){const n=document.createElement("canvas");n.width=256,n.height=96;const i=n.getContext("2d");i.clearRect(0,0,256,96);const s=`${r}`;i.font='900 58px Impact, "Arial Black", sans-serif',i.textAlign="center",i.textBaseline="middle";const a=i.createLinearGradient(0,16,0,80);a.addColorStop(0,e),a.addColorStop(1,t),i.lineWidth=10,i.strokeStyle="#000000",i.strokeText(s,128,48),i.fillStyle=a,i.fillText(s,128,48);const l=new Ts(n);return l.minFilter=Kt,l}function mv(r,e){const t=document.createElement("canvas");t.width=256,t.height=48;const n=t.getContext("2d");n.clearRect(0,0,256,48),n.font="bold 26px system-ui, sans-serif",n.textAlign="center",n.textBaseline="middle",n.lineWidth=6,n.strokeStyle="#000000",n.strokeText(r,128,24),n.fillStyle=e,n.fillText(r,128,24);const i=new Ts(t);return i.minFilter=Kt,i}class gv{group=new ft;scoreSprites=[];scoreTexCache=new Map;arrowMeshes=[];arrowGeo=new sn(1.5,1.5);arrowTex;nameSprites=[];nameTexCache=new Map;constructor(){this.arrowTex=fv();for(let e=0;e<sd;e++){const t=new Ao({transparent:!0,depthTest:!1,depthWrite:!1}),n=new pc(t);n.visible=!1,n.renderOrder=30,this.scoreSprites.push(n),this.group.add(n)}for(let e=0;e<8;e++){const t=new vt({map:this.arrowTex,transparent:!0,depthTest:!1,depthWrite:!1}),n=new Ge(this.arrowGeo,t);n.rotation.x=-Math.PI/2,n.visible=!1,n.renderOrder=25,this.arrowMeshes.push(n),this.group.add(n)}for(let e=0;e<8;e++){const t=new Ao({transparent:!0,depthTest:!1,depthWrite:!1}),n=new pc(t);n.visible=!1,n.renderOrder=26,this.nameSprites.push(n),this.group.add(n)}}sync(e,t,n){const i=e.getActiveItems();for(let s=0;s<this.scoreSprites.length;s++){const a=this.scoreSprites[s],l=i[s];if(!l){a.visible=!1;continue}const o=`${l.amount}_${l.style.topColor}_${l.style.bottomColor}`;let c=this.scoreTexCache.get(o);c||(c=pv(l.amount,l.style.topColor,l.style.bottomColor),this.scoreTexCache.set(o,c));const h=a.material;h.map!==c&&(h.map=c,h.needsUpdate=!0),h.opacity=l.alpha;const d=l.z+1.2+l.scale*1.4;a.position.set(l.x,d,l.y);const u=3.2*l.scale*l.style.scaleMultiplier,f=1.2*l.scale*l.style.scaleMultiplier;a.scale.set(u,f,1),a.visible=!0}for(let s=0;s<this.arrowMeshes.length;s++){const a=this.arrowMeshes[s],l=t[s];if(!l){a.visible=!1;continue}const o=a.material;o.color.set(l.colorHex),o.opacity=l.alpha,a.position.set(l.worldX,.45,l.worldY),a.rotation.z=-l.angleRad-Math.PI/2,a.scale.setScalar(l.scale),a.visible=!0}for(let s=0;s<this.nameSprites.length;s++){const a=this.nameSprites[s],l=n[s];if(!l){a.visible=!1;continue}const o=`${l.name}_${l.colorHex}`;let c=this.nameTexCache.get(o);c||(c=mv(l.name,l.colorHex),this.nameTexCache.set(o,c));const h=a.material;h.map!==c&&(h.map=c,h.needsUpdate=!0),a.position.set(l.worldX,l.worldZ+.5,l.worldY),a.scale.set(4.5,.85,1),a.visible=!0}}}function xv(r,e,t){const n=r.getRankedCombatants(),i=r.getWinner(),s=i?.id===e?"YOU WIN!":"YOU LOSE!",a=n.map((c,h)=>({rank:h+1,id:c.id,name:c.name,colorHex:t[c.id]??"#38bdf8",kills:c.kills,deaths:c.deaths,score:c.score})),l=n.map(c=>({id:c.id,name:c.name,colorHex:t[c.id]??"#38bdf8"})),o=n.map(c=>{const h={};for(const d of n)h[d.id]=r.killsMatrix[c.id]?.[d.id]??0;return{killerId:c.id,killerName:c.name,colorHex:t[c.id]??"#38bdf8",killsByTarget:h}});return{outcomeLabel:s,winnerName:i?.name??"-",fragsRows:a,killsMatrix:o,columns:l}}function us(r){return r.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}class hh{participants=[];messages=[];countEl=null;participantsEl=null;logEl=null;mount(e,t){e.innerHTML=`
      <div class="lobby-comm-panel">
        <div class="lobby-section">
          <div id="lobby-participants-title" class="lobby-section-title">参加プレイヤー (0名)</div>
          <div id="lobby-participants" class="lobby-participants-list"></div>
        </div>
        <div class="lobby-section">
          <div class="lobby-section-title">ロビーチャット</div>
          <div id="lobby-chat-log" class="lobby-chat-log"></div>
          <div class="lobby-chat-form">
            <input id="lobby-chat-input" type="text" maxlength="160" placeholder="メッセージを入力..." />
            <button id="lobby-chat-send" class="btn" type="button">送信</button>
          </div>
        </div>
      </div>
    `,this.countEl=e.querySelector("#lobby-participants-title"),this.participantsEl=e.querySelector("#lobby-participants"),this.logEl=e.querySelector("#lobby-chat-log");const n=e.querySelector("#lobby-chat-input"),i=e.querySelector("#lobby-chat-send"),s=()=>{const a=n.value.trim();a&&(n.value="",t(a))};i.addEventListener("click",s),n.addEventListener("keydown",a=>{a.key==="Enter"&&(a.preventDefault(),s())}),this.renderParticipants(),this.renderMessages()}setParticipants(e){this.participants=[...e],this.renderParticipants()}getParticipants(){return[...this.participants]}addChatMessage(e){this.messages.push(e),this.messages.length>50&&this.messages.shift(),this.renderMessages()}addSystemMessage(e){this.addChatMessage({senderId:"system",senderName:"システム",colorHex:"#22c55e",text:e,isSystem:!0})}getMessages(){return[...this.messages]}renderParticipants(){if(this.countEl&&(this.countEl.textContent=`参加プレイヤー (${this.participants.length}名)`),!!this.participantsEl){if(this.participants.length===0){this.participantsEl.innerHTML='<div class="lobby-empty">接続中のプレイヤーはいません</div>';return}this.participantsEl.innerHTML=this.participants.map(e=>{const t=wt[e.colorIndex%wt.length],n=e.role==="host"?"ホスト":"ゲスト";return`<div class="lobby-participant-item">
          <span class="lobby-color-dot" style="background:${t}"></span>
          <span style="font-weight:700;color:${t}">${us(e.name)}</span>
          <span class="lobby-role-badge">${n}</span>
        </div>`}).join("")}}renderMessages(){if(this.logEl){if(this.messages.length===0){this.logEl.innerHTML='<div class="lobby-empty">チャットメッセージはまだありません</div>';return}this.logEl.innerHTML=this.messages.map(e=>e.isSystem?`<div class="lobby-chat-line lobby-chat-system">[${us(e.senderName)}] ${us(e.text)}</div>`:`<div class="lobby-chat-line"><span style="color:${e.colorHex};font-weight:700">${us(e.senderName)}:</span> ${us(e.text)}</div>`).join(""),this.logEl.scrollTop=this.logEl.scrollHeight}}}const vv=`asset_path,category,source_name,source_url,author,license_type,attribution_required,modification_allowed,notes
procedural/vehicles/taxi_jp,vehicle,Procedural Sprite Stack,-,Project Team,Original,false,true,Tokyo Taxi 6-layer stack
procedural/vehicles/yamanote_e235,vehicle,Procedural Sprite Stack,-,Project Team,Original,false,true,Yamanote Line E235 circular train
procedural/props/tokyo_street,prop,Procedural Tokyo Props,-,Project Team,Original,false,true,Streetlights and vending machines
procedural/audio/synth_se,se,Web Audio API Procedural,-,Project Team,Original,false,true,Gunshot / explosion / engine modulation
procedural/audio/car_radio,bgm,Web Audio API Synth Radio,-,Project Team,Original,false,true,3 procedural radio channels
threejs/core,engine,Three.js,https://threejs.org/,Three.js Authors,MIT,true,true,3D WebGL renderer
dimforge/rapier2d-compat,physics,Rapier2D,https://rapier.rs/,Dimforge,Apache-2.0,true,true,Single-thread WASM physics
fflate/core,net,fflate,https://github.com/101arrowz/fflate,101arrowz,MIT,true,true,SDP Deflate compression
`;var St=Uint8Array,Vt=Uint16Array,rl=Int32Array,Tr=new St([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Ar=new St([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Uo=new St([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),rd=function(r,e){for(var t=new Vt(31),n=0;n<31;++n)t[n]=e+=1<<r[n-1];for(var i=new rl(t[30]),n=1;n<30;++n)for(var s=t[n];s<t[n+1];++s)i[s]=s-t[n]<<5|n;return{b:t,r:i}},ad=rd(Tr,2),od=ad.b,ko=ad.r;od[28]=258,ko[258]=28;var ld=rd(Ar,0),yv=ld.b,dh=ld.r,Oo=new Vt(32768);for(var lt=0;lt<32768;++lt){var On=(lt&43690)>>1|(lt&21845)<<1;On=(On&52428)>>2|(On&13107)<<2,On=(On&61680)>>4|(On&3855)<<4,Oo[lt]=((On&65280)>>8|(On&255)<<8)>>1}var fn=(function(r,e,t){for(var n=r.length,i=0,s=new Vt(e);i<n;++i)r[i]&&++s[r[i]-1];var a=new Vt(e);for(i=1;i<e;++i)a[i]=a[i-1]+s[i-1]<<1;var l;if(t){l=new Vt(1<<e);var o=15-e;for(i=0;i<n;++i)if(r[i])for(var c=i<<4|r[i],h=e-r[i],d=a[r[i]-1]++<<h,u=d|(1<<h)-1;d<=u;++d)l[Oo[d]>>o]=c}else for(l=new Vt(n),i=0;i<n;++i)r[i]&&(l[i]=Oo[a[r[i]-1]++]>>15-r[i]);return l}),qn=new St(288);for(var lt=0;lt<144;++lt)qn[lt]=8;for(var lt=144;lt<256;++lt)qn[lt]=9;for(var lt=256;lt<280;++lt)qn[lt]=7;for(var lt=280;lt<288;++lt)qn[lt]=8;var ws=new St(32);for(var lt=0;lt<32;++lt)ws[lt]=5;var _v=fn(qn,9,0),Mv=fn(qn,9,1),Sv=fn(ws,5,0),wv=fn(ws,5,1),ka=function(r){for(var e=r[0],t=1;t<r.length;++t)r[t]>e&&(e=r[t]);return e},nn=function(r,e,t){var n=e/8|0;return(r[n]|r[n+1]<<8)>>(e&7)&t},Oa=function(r,e){var t=e/8|0;return(r[t]|r[t+1]<<8|r[t+2]<<16)>>(e&7)},al=function(r){return(r+7)/8|0},Cr=function(r,e,t){return(e==null||e<0)&&(e=0),(t==null||t>r.length)&&(t=r.length),new St(r.subarray(e,t))},bv=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],on=function(r,e,t){var n=new Error(e||bv[r]);if(n.code=r,Error.captureStackTrace&&Error.captureStackTrace(n,on),!t)throw n;return n},Ev=function(r,e,t,n){var i=r.length,s=0;if(!i||e.f&&!e.l)return t||new St(0);var a=!t,l=a||e.i!=2,o=e.i;a&&(t=new St(i*3));var c=function(Te){var Ee=t.length;if(Te>Ee){var Le=new St(Math.max(Ee*2,Te));Le.set(t),t=Le}},h=e.f||0,d=e.p||0,u=e.b||0,f=e.l,x=e.d,g=e.m,m=e.n,p=i*8;do{if(!f){h=nn(r,d,1);var S=nn(r,d+1,3);if(d+=3,S)if(S==1)f=Mv,x=wv,g=9,m=5;else if(S==2){var w=nn(r,d,31)+257,b=nn(r,d+10,15)+4,T=w+nn(r,d+5,31)+1;d+=14;for(var v=new St(T),_=new St(19),E=0;E<b;++E)_[Uo[E]]=nn(r,d+E*3,7);d+=b*3;for(var R=ka(_),P=(1<<R)-1,L=fn(_,R,1),E=0;E<T;){var k=L[nn(r,d,P)];d+=k&15;var y=k>>4;if(y<16)v[E++]=y;else{var O=0,W=0;for(y==16?(W=3+nn(r,d,3),d+=2,O=v[E-1]):y==17?(W=3+nn(r,d,7),d+=3):y==18&&(W=11+nn(r,d,127),d+=7);W--;)v[E++]=O}}var B=v.subarray(0,w),te=v.subarray(w);g=ka(B),m=ka(te),f=fn(B,g,1),x=fn(te,m,1)}else on(1);else{var y=al(d)+4,M=r[y-4]|r[y-3]<<8,I=y+M;if(I>i){o&&on(0);break}l&&c(u+M),t.set(r.subarray(y,I),u),e.b=u+=M,e.p=d=I*8,e.f=h;continue}if(d>p){o&&on(0);break}}l&&c(u+131072);for(var ie=(1<<g)-1,ae=(1<<m)-1,ve=d;;ve=d){var O=f[Oa(r,d)&ie],$=O>>4;if(d+=O&15,d>p){o&&on(0);break}if(O||on(2),$<256)t[u++]=$;else if($==256){ve=d,f=null;break}else{var N=$-254;if($>264){var E=$-257,V=Tr[E];N=nn(r,d,(1<<V)-1)+od[E],d+=V}var Z=x[Oa(r,d)&ae],j=Z>>4;Z||on(3),d+=Z&15;var te=yv[j];if(j>3){var V=Ar[j];te+=Oa(r,d)&(1<<V)-1,d+=V}if(d>p){o&&on(0);break}l&&c(u+131072);var oe=u+N;if(u<te){var le=s-te,ye=Math.min(te,oe);for(le+u<0&&on(3);u<ye;++u)t[u]=n[le+u]}for(;u<oe;++u)t[u]=t[u-te]}}e.l=f,e.p=ve,e.b=u,e.f=h,f&&(h=1,e.m=g,e.d=x,e.n=m)}while(!h);return u!=t.length&&a?Cr(t,0,u):t.subarray(0,u)},Sn=function(r,e,t){t<<=e&7;var n=e/8|0;r[n]|=t,r[n+1]|=t>>8},fs=function(r,e,t){t<<=e&7;var n=e/8|0;r[n]|=t,r[n+1]|=t>>8,r[n+2]|=t>>16},Fa=function(r,e){for(var t=[],n=0;n<r.length;++n)r[n]&&t.push({s:n,f:r[n]});var i=t.length,s=t.slice();if(!i)return{t:hd,l:0};if(i==1){var a=new St(t[0].s+1);return a[t[0].s]=1,{t:a,l:1}}t.sort(function(I,w){return I.f-w.f}),t.push({s:-1,f:25001});var l=t[0],o=t[1],c=0,h=1,d=2;for(t[0]={s:-1,f:l.f+o.f,l,r:o};h!=i-1;)l=t[t[c].f<t[d].f?c++:d++],o=t[c!=h&&t[c].f<t[d].f?c++:d++],t[h++]={s:-1,f:l.f+o.f,l,r:o};for(var u=s[0].s,n=1;n<i;++n)s[n].s>u&&(u=s[n].s);var f=new Vt(u+1),x=Fo(t[h-1],f,0);if(x>e){var n=0,g=0,m=x-e,p=1<<m;for(s.sort(function(w,b){return f[b.s]-f[w.s]||w.f-b.f});n<i;++n){var S=s[n].s;if(f[S]>e)g+=p-(1<<x-f[S]),f[S]=e;else break}for(g>>=m;g>0;){var y=s[n].s;f[y]<e?g-=1<<e-f[y]++-1:++n}for(;n>=0&&g;--n){var M=s[n].s;f[M]==e&&(--f[M],++g)}x=e}return{t:new St(f),l:x}},Fo=function(r,e,t){return r.s==-1?Math.max(Fo(r.l,e,t+1),Fo(r.r,e,t+1)):e[r.s]=t},uh=function(r){for(var e=r.length;e&&!r[--e];);for(var t=new Vt(++e),n=0,i=r[0],s=1,a=function(o){t[n++]=o},l=1;l<=e;++l)if(r[l]==i&&l!=e)++s;else{if(!i&&s>2){for(;s>138;s-=138)a(32754);s>2&&(a(s>10?s-11<<5|28690:s-3<<5|12305),s=0)}else if(s>3){for(a(i),--s;s>6;s-=6)a(8304);s>2&&(a(s-3<<5|8208),s=0)}for(;s--;)a(i);s=1,i=r[l]}return{c:t.subarray(0,n),n:e}},ps=function(r,e){for(var t=0,n=0;n<e.length;++n)t+=r[n]*e[n];return t},cd=function(r,e,t){var n=t.length,i=al(e+2);r[i]=n&255,r[i+1]=n>>8,r[i+2]=r[i]^255,r[i+3]=r[i+1]^255;for(var s=0;s<n;++s)r[i+s+4]=t[s];return(i+4+n)*8},fh=function(r,e,t,n,i,s,a,l,o,c,h){Sn(e,h++,t),++i[256];for(var d=Fa(i,15),u=d.t,f=d.l,x=Fa(s,15),g=x.t,m=x.l,p=uh(u),S=p.c,y=p.n,M=uh(g),I=M.c,w=M.n,b=new Vt(19),T=0;T<S.length;++T)++b[S[T]&31];for(var T=0;T<I.length;++T)++b[I[T]&31];for(var v=Fa(b,7),_=v.t,E=v.l,R=19;R>4&&!_[Uo[R-1]];--R);var P=c+5<<3,L=ps(i,qn)+ps(s,ws)+a,k=ps(i,u)+ps(s,g)+a+14+3*R+ps(b,_)+2*b[16]+3*b[17]+7*b[18];if(o>=0&&P<=L&&P<=k)return cd(e,h,r.subarray(o,o+c));var O,W,B,te;if(Sn(e,h,1+(k<L)),h+=2,k<L){O=fn(u,f,0),W=u,B=fn(g,m,0),te=g;var ie=fn(_,E,0);Sn(e,h,y-257),Sn(e,h+5,w-1),Sn(e,h+10,R-4),h+=14;for(var T=0;T<R;++T)Sn(e,h+3*T,_[Uo[T]]);h+=3*R;for(var ae=[S,I],ve=0;ve<2;++ve)for(var $=ae[ve],T=0;T<$.length;++T){var N=$[T]&31;Sn(e,h,ie[N]),h+=_[N],N>15&&(Sn(e,h,$[T]>>5&127),h+=$[T]>>12)}}else O=_v,W=qn,B=Sv,te=ws;for(var T=0;T<l;++T){var V=n[T];if(V>255){var N=V>>18&31;fs(e,h,O[N+257]),h+=W[N+257],N>7&&(Sn(e,h,V>>23&31),h+=Tr[N]);var Z=V&31;fs(e,h,B[Z]),h+=te[Z],Z>3&&(fs(e,h,V>>5&8191),h+=Ar[Z])}else fs(e,h,O[V]),h+=W[V]}return fs(e,h,O[256]),h+W[256]},Tv=new rl([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),hd=new St(0),Av=function(r,e,t,n,i,s){var a=s.z||r.length,l=new St(n+a+5*(1+Math.ceil(a/7e3))+i),o=l.subarray(n,l.length-i),c=s.l,h=(s.r||0)&7;if(e){h&&(o[0]=s.r>>3);for(var d=Tv[e-1],u=d>>13,f=d&8191,x=(1<<t)-1,g=s.p||new Vt(32768),m=s.h||new Vt(x+1),p=Math.ceil(t/3),S=2*p,y=function(F){return(r[F]^r[F+1]<<p^r[F+2]<<S)&x},M=new rl(25e3),I=new Vt(288),w=new Vt(32),b=0,T=0,v=s.i||0,_=0,E=s.w||0,R=0;v+2<a;++v){var P=y(v),L=v&32767,k=m[P];if(g[L]=k,m[P]=L,E<=v){var O=a-v;if((b>7e3||_>24576)&&(O>423||!c)){h=fh(r,o,0,M,I,w,T,_,R,v-R,h),_=b=T=0,R=v;for(var W=0;W<286;++W)I[W]=0;for(var W=0;W<30;++W)w[W]=0}var B=2,te=0,ie=f,ae=L-k&32767;if(O>2&&P==y(v-ae))for(var ve=Math.min(u,O)-1,$=Math.min(32767,v),N=Math.min(258,O);ae<=$&&--ie&&L!=k;){if(r[v+B]==r[v+B-ae]){for(var V=0;V<N&&r[v+V]==r[v+V-ae];++V);if(V>B){if(B=V,te=ae,V>ve)break;for(var Z=Math.min(ae,V-2),j=0,W=0;W<Z;++W){var oe=v-ae+W&32767,le=g[oe],ye=oe-le&32767;ye>j&&(j=ye,k=oe)}}}L=k,k=g[L],ae+=L-k&32767}if(te){M[_++]=268435456|ko[B]<<18|dh[te];var Te=ko[B]&31,Ee=dh[te]&31;T+=Tr[Te]+Ar[Ee],++I[257+Te],++w[Ee],E=v+B,++b}else M[_++]=r[v],++I[r[v]]}}for(v=Math.max(v,E);v<a;++v)M[_++]=r[v],++I[r[v]];h=fh(r,o,c,M,I,w,T,_,R,v-R,h),c||(s.r=h&7|o[h/8|0]<<3,h-=7,s.h=m,s.p=g,s.i=v,s.w=E)}else{for(var v=s.w||0;v<a+c;v+=65535){var Le=v+65535;Le>=a&&(o[h/8|0]=c,Le=a),h=cd(o,h+1,r.subarray(v,Le))}s.i=a}return Cr(l,0,n+al(h)+i)},Cv=function(r,e,t,n,i){if(!i&&(i={l:1},e.dictionary)){var s=e.dictionary.subarray(-32768),a=new St(s.length+r.length);a.set(s),a.set(r,s.length),r=a,i.w=s.length}return Av(r,e.level==null?6:e.level,e.mem==null?i.l?Math.ceil(Math.max(8,Math.min(13,Math.log(r.length)))*1.5):20:12+e.mem,t,n,i)};function Rv(r,e){return Cv(r,e||{},0,0)}function Pv(r,e){return Ev(r,{i:2},e,e)}var ph=typeof TextEncoder<"u"&&new TextEncoder,Bo=typeof TextDecoder<"u"&&new TextDecoder,Iv=0;try{Bo.decode(hd,{stream:!0}),Iv=1}catch{}var Dv=function(r){for(var e="",t=0;;){var n=r[t++],i=(n>127)+(n>223)+(n>239);if(t+i>r.length)return{s:e,r:Cr(r,t-1)};i?i==3?(n=((n&15)<<18|(r[t++]&63)<<12|(r[t++]&63)<<6|r[t++]&63)-65536,e+=String.fromCharCode(55296|n>>10,56320|n&1023)):i&1?e+=String.fromCharCode((n&31)<<6|r[t++]&63):e+=String.fromCharCode((n&15)<<12|(r[t++]&63)<<6|r[t++]&63):e+=String.fromCharCode(n)}};function Lv(r,e){var t;if(ph)return ph.encode(r);for(var n=r.length,i=new St(r.length+(r.length>>1)),s=0,a=function(c){i[s++]=c},t=0;t<n;++t){if(s+5>i.length){var l=new St(s+8+(n-t<<1));l.set(i),i=l}var o=r.charCodeAt(t);o<128||e?a(o):o<2048?(a(192|o>>6),a(128|o&63)):o>55295&&o<57344?(o=65536+(o&1047552)|r.charCodeAt(++t)&1023,a(240|o>>18),a(128|o>>12&63),a(128|o>>6&63),a(128|o&63)):(a(224|o>>12),a(128|o>>6&63),a(128|o&63))}return Cr(i,0,s)}function Nv(r,e){var t;if(Bo)return Bo.decode(r);var n=Dv(r),i=n.s,t=n.r;return t.length&&on(8),i}function Uv(r){let e="";for(let t=0;t<r.length;t++)e+=String.fromCharCode(r[t]);return btoa(e).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function kv(r){const e=r.replace(/-/g,"+").replace(/_/g,"/"),t=e.length%4===0?"":"=".repeat(4-e.length%4),n=atob(e+t),i=new Uint8Array(n.length);for(let s=0;s<n.length;s++)i[s]=n.charCodeAt(s);return i}function dd(r){const e=Lv(JSON.stringify(r)),t=Rv(e,{level:9});return Uv(t)}function ud(r){const e=kv(r.trim()),t=Pv(e);return JSON.parse(Nv(t))}function Ov(r,e){return`${r.split("#")[0]}#offer=${e}`}function Fv(r){return r.startsWith("#")?new URLSearchParams(r.slice(1)).get("offer"):null}const fd={iceServers:[{urls:"stun:stun.l.google.com:19302"}]};function pd(r,e=3e3){return r.iceGatheringState==="complete"?Promise.resolve():new Promise(t=>{const n=setTimeout(()=>{r.removeEventListener("icegatheringstatechange",i),t()},e),i=()=>{r.iceGatheringState==="complete"&&(clearTimeout(n),r.removeEventListener("icegatheringstatechange",i),t())};r.addEventListener("icegatheringstatechange",i)})}async function Bv(){const r=new RTCPeerConnection(fd),e=r.createDataChannel("realtime_state",{ordered:!1,maxRetransmits:0}),t=r.createDataChannel("reliable_events",{ordered:!0});e.binaryType="arraybuffer";const n=await r.createOffer();await r.setLocalDescription(n),await pd(r);const i=r.localDescription;if(!i?.sdp)throw new Error("SDP offer generation failed");const s=dd({type:"offer",sdp:i.sdp});return{session:{pc:r,stateChannel:e,eventChannel:t},offerToken:s}}async function zv(r,e){const t=ud(e);await r.setRemoteDescription(new RTCSessionDescription({type:"answer",sdp:t.sdp}))}async function Hv(r,e){const t=new RTCPeerConnection(fd);let n=null,i=null;t.ondatachannel=c=>{c.channel.label==="realtime_state"?(n=c.channel,n.binaryType="arraybuffer"):c.channel.label==="reliable_events"&&(i=c.channel),n&&i&&e(n,i)};const s=ud(r);await t.setRemoteDescription(new RTCSessionDescription({type:"offer",sdp:s.sdp}));const a=await t.createAnswer();await t.setLocalDescription(a),await pd(t);const l=t.localDescription;if(!l?.sdp)throw new Error("SDP answer generation failed");const o=dd({type:"answer",sdp:l.sdp});return{pc:t,answerToken:o}}const Vv=12,zo=6,Ho=12;function Gv(r){const e=new ArrayBuffer(Vv),t=new DataView(e);t.setUint32(0,r.seq>>>0,!0),t.setInt16(4,Math.round(Math.max(-1,Math.min(1,r.moveX))*1e4),!0),t.setInt16(6,Math.round(Math.max(-1,Math.min(1,r.moveY))*1e4),!0);const n=Math.atan2(Math.sin(r.aimAngle),Math.cos(r.aimAngle));return t.setInt16(8,Math.round(n/Math.PI*32767),!0),t.setUint16(10,r.actions&65535,!0),e}function Wv(r){const e=new DataView(r);return{seq:e.getUint32(0,!0),moveX:e.getInt16(4,!0)/1e4,moveY:e.getInt16(6,!0)/1e4,aimAngle:e.getInt16(8,!0)/32767*Math.PI,actions:e.getUint16(10,!0)}}function Xv(r,e){const t=new ArrayBuffer(zo+e.length*Ho),n=new DataView(t);n.setUint32(0,r>>>0,!0),n.setUint16(4,e.length,!0);let i=zo;for(const s of e){n.setUint16(i,s.numericId&65535,!0),n.setUint8(i+2,s.kind&255),n.setUint8(i+3,Math.max(0,Math.min(255,Math.round(s.z)))),n.setUint16(i+4,Math.max(0,Math.min(65535,Math.round(s.x*10))),!0),n.setUint16(i+6,Math.max(0,Math.min(65535,Math.round(s.y*10))),!0);const a=(s.angle%(Math.PI*2)+Math.PI*2)%(Math.PI*2);n.setUint8(i+8,Math.round(a/(Math.PI*2)*255)&255),n.setInt8(i+9,Math.max(-127,Math.min(127,Math.round(s.vx*2)))),n.setInt8(i+10,Math.max(-127,Math.min(127,Math.round(s.vy*2)))),n.setUint8(i+11,s.flags&255),i+=Ho}return t}function qv(r){const e=new DataView(r),t=e.getUint32(0,!0),n=e.getUint16(4,!0),i=[];let s=zo;for(let a=0;a<n;a++)i.push({numericId:e.getUint16(s,!0),kind:e.getUint8(s+2),z:e.getUint8(s+3),x:e.getUint16(s+4,!0)/10,y:e.getUint16(s+6,!0)/10,angle:e.getUint8(s+8)/255*Math.PI*2,vx:e.getInt8(s+9)/2,vy:e.getInt8(s+10)/2,flags:e.getUint8(s+11)}),s+=Ho;return{serverTick:t,entities:i}}function Yv(r,e,t,n){const i=n*n;return r.filter(s=>{const a=s.x-e,l=s.y-t;return a*a+l*l<=i})}function $v(r){const e=new ArrayBuffer(r.length*4),t=new DataView(e);let n=0;for(const i of r)t.setUint16(n,Math.max(0,Math.min(65535,Math.round(i.x*10))),!0),t.setUint16(n+2,Math.max(0,Math.min(65535,Math.round(i.y*10))),!0),n+=4;return e}function Kv(r){const e=new DataView(r),t=Math.floor(r.byteLength/4),n=[];let i=0;for(let s=0;s<t;s++)n.push({x:e.getUint16(i,!0)/10,y:e.getUint16(i+2,!0)/10}),i+=4;return n}const md=["civilian","mugger","elvis","car_thief","paramedic","firefighter","cop","swat_trooper","agent","soldier","gang_member"];function Vo(r){if(typeof r.numericId=="number")return r.numericId;const e=/(\d+)$/.exec(r.id);return e?3e4+Number(e[1])%29e3:3e4}const gd=["fist","pistol","dual_pistol","smg","silenced_smg","shotgun","flamethrower","rocket","grenade","molotov","electro_gun"],ol=["compact","sedan","sports","truck","police","ambulance","firetruck","swat","train","bus","taxi","tv_van","agent_car","tank","apc","land_roamer","armed_land_roamer","gang_car"];function jv(r){return r===1||r>=10&&r<10+ol.length}function Zv(r){const e=r===1?0:r-10;return ol[e]??"sedan"}function Go(r){if(typeof r.numericId=="number")return r.numericId;const e=/(\d+)$/.exec(r.id);return e?1e3+Number(e[1]):1e3}function Jv(r){const e=/(\d+)$/.exec(r.id);return e?2e4+Number(e[1])%4e4:2e4}function Qv(r){const e=[];let t=1;for(const n of r.players.values())e.push({numericId:t++,kind:0,x:n.x,y:n.y,z:n.z,angle:n.angle,vx:n.vx,vy:n.vy,flags:(n.alive?1:0)|(n.vehicleId?2:0)});for(const n of r.vehicles.values()){const i=Math.max(0,ol.indexOf(n.category)),s=i===0?1:10+i;e.push({numericId:Go(n),kind:s,x:n.x,y:n.y,z:n.z,angle:n.angle,vx:n.vx,vy:n.vy,flags:(n.exploded?0:1)|(n.sirenActive?2:0)|(n.skidding?4:0)|(n.tireCoat&3)<<3|(n.honking?32:0)})}for(const n of r.projectiles){const i=Math.max(0,gd.indexOf(n.weaponId));e.push({numericId:Jv(n),kind:2,x:n.x,y:n.y,z:n.z??.9,angle:Math.atan2(n.vy,n.vx),vx:n.vx,vy:n.vy,flags:i&15})}for(const n of r.npcManager.pedestrians){if(!n.alive&&!(n.state==="dead"&&n.timer>0))continue;const i=Math.max(0,md.indexOf(n.role)),s=n.weaponId!=="fist"?1:0;e.push({numericId:Vo(n),kind:3,x:n.x,y:n.y,z:0,angle:n.angle,vx:n.vx,vy:n.vy,flags:(n.alive?1:0)|(n.downed||n.state==="dead"?2:0)|(i&15)<<2|s<<6})}return e}function ey(r,e){if(e.length===0)return;const t=Array.from(r.players.values()),n=new Map;for(const l of r.vehicles.values())n.set(Go(l),l);const i=new Set;for(const l of e)if(jv(l.kind)){i.add(l.numericId);const o=Zv(l.kind);let c=n.get(l.numericId);if(c)c.category!==o&&(c.category=o);else{const h=r.spawnVehicle(o,l.x,l.y,l.angle);r.vehicles.delete(h.id);const d=`veh_${l.numericId-1e3}`;h.id=d,h.numericId=l.numericId,r.vehicles.set(d,h),n.set(l.numericId,h),c=h}c.x=l.x,c.y=l.y,c.z=l.z,c.angle=l.angle,c.vx=l.vx,c.vy=l.vy,c.exploded=(l.flags&1)===0,c.sirenActive=(l.flags&2)!==0,c.skidding=(l.flags&4)!==0,c.tireCoat=l.flags>>3&3,c.honking=(l.flags&32)!==0}for(const[l,o]of r.vehicles.entries())i.has(Go(o))||r.vehicles.delete(l);for(const l of e)if(l.kind===0){const o=t[l.numericId-1];if(o)if(o.x=l.x,o.y=l.y,o.z=l.z,o.angle=l.angle,o.vx=l.vx,o.vy=l.vy,o.alive=(l.flags&1)!==0,!((l.flags&2)!==0))o.vehicleId=null;else{let h=o.vehicleId,d=1/0;for(const u of r.vehicles.values()){if(u.exploded)continue;const f=Math.hypot(u.x-o.x,u.y-o.y);f<d&&(d=f,h=u.id)}o.vehicleId=d<6?h:o.vehicleId}}r.projectiles.length=0;for(const l of e)if(l.kind===2){const o=gd[l.flags&15]??"pistol",c=si[o];r.projectiles.push({id:`prj_${l.numericId-2e4}`,ownerId:"p1",weaponId:o,x:l.x,y:l.y,z:l.z,vx:l.vx,vy:l.vy,ttl:1,damage:c?.damage??0,explosionRadius:c?.explosionRadius??0})}const s=new Map;for(const l of r.npcManager.pedestrians)s.set(Vo(l),l);const a=new Set;for(const l of e){if(l.kind!==3)continue;a.add(l.numericId);const o=md[l.flags>>2&15]??"civilian",c=(l.flags&1)!==0,h=(l.flags&2)!==0,d=(l.flags&64)!==0;let u=s.get(l.numericId);u?(u.role=o,u.x=l.x,u.y=l.y,u.vx=l.vx,u.vy=l.vy,u.angle=l.angle,u.alive=c,u.downed=h,u.state=c?h?"knockdown":"walk":"dead",u.timer=c?0:1,u.weaponId=d?"pistol":"fist"):(u={id:`ped_${l.numericId}`,numericId:l.numericId,role:o,state:c?"walk":"dead",x:l.x,y:l.y,vx:l.vx,vy:l.vy,angle:l.angle,hp:c?60:0,maxHp:60,alive:c,downed:h,timer:c?0:1,weaponId:d?"pistol":"fist",fireCooldown:0},r.npcManager.pedestrians.push(u),s.set(l.numericId,u))}for(let l=r.npcManager.pedestrians.length-1;l>=0;l--){const o=r.npcManager.pedestrians[l];a.has(Vo(o))||r.npcManager.pedestrians.splice(l,1)}}function ty(r){const e=Array.from(r.players.values()).map(s=>({id:s.id,hp:s.hp,armor:s.armor,score:s.score,kills:s.kills,deaths:s.deaths,wantedLevel:s.wantedLevel,activeWeaponIndex:s.activeWeaponIndex,weapons:s.weapons.map(a=>({id:a.id,ammo:Number.isFinite(a.ammo)?a.ammo:null})),invulnTimer:s.invulnTimer,invisTimer:s.invisTimer,electroTimer:s.electroTimer,doubleDamageTimer:s.doubleDamageTimer,fastReloadTimer:s.fastReloadTimer})),t=r.pickups.filter(s=>s.respawnTimer>0).map(s=>s.id),n=Array.from(r.vehicles.values()).filter(s=>s.vehicleWeapon!==null).map(s=>({id:s.id,vehicleWeapon:s.vehicleWeapon,vehicleWeaponAmmo:s.vehicleWeaponAmmo})),i=r.rules.combatants.map(s=>({id:s.id,score:s.score,kills:s.kills,deaths:s.deaths,tagTimeSec:s.tagTimeSec,isTagTarget:s.isTagTarget}));return{players:e,respawningPickupIds:t,vehicleWeapons:n,combatants:i}}function ny(r,e){for(const i of e.players){const s=r.players.get(i.id);s&&(s.hp=i.hp,s.armor=i.armor,s.score=i.score,s.kills=i.kills,s.deaths=i.deaths,s.wantedLevel=i.wantedLevel,s.weapons=i.weapons.map(a=>({id:a.id,ammo:a.ammo===null||a.id==="fist"?1/0:a.ammo})),s.weapons.length===0&&(s.weapons=[{id:"fist",ammo:1/0}]),s.activeWeaponIndex=Math.max(0,Math.min(s.weapons.length-1,i.activeWeaponIndex)),s.invulnTimer=i.invulnTimer,s.invisTimer=i.invisTimer,s.electroTimer=i.electroTimer,s.doubleDamageTimer=i.doubleDamageTimer,s.fastReloadTimer=i.fastReloadTimer)}const t=new Set(e.respawningPickupIds);for(const i of r.pickups)i.respawnTimer=t.has(i.id)?Math.max(i.respawnTimer,1):0;const n=new Map;for(const i of e.vehicleWeapons)n.set(i.id,i);for(const i of r.vehicles.values()){const s=n.get(i.id);s?(i.vehicleWeapon=s.vehicleWeapon,i.vehicleWeaponAmmo=s.vehicleWeaponAmmo):(i.vehicleWeapon=null,i.vehicleWeaponAmmo=0)}for(const i of e.combatants){const s=r.rules.combatants.find(a=>a.id===i.id);s&&(s.score=i.score,s.kills=i.kills,s.deaths=i.deaths,s.tagTimeSec=i.tagTimeSec,s.isTagTarget=i.isTagTarget)}}function Ba(r,e,t=0){const n=r.players.get(e)?.colorIndex??t;return wt[n%wt.length]}function iy(r){return{combatants:r.rules.combatants.map(e=>({id:e.id,score:e.score,kills:e.kills,deaths:e.deaths,tagTimeSec:e.tagTimeSec,isTagTarget:e.isTagTarget})),killsMatrix:r.rules.killsMatrix}}function sy(r,e){for(const t of e.combatants){const n=r.rules.combatants.find(i=>i.id===t.id);n&&(n.score=t.score,n.kills=t.kills,n.deaths=t.deaths,n.tagTimeSec=t.tagTimeSec,n.isTagTarget=t.isTagTarget)}if(e.killsMatrix)for(const[t,n]of Object.entries(e.killsMatrix))r.rules.killsMatrix[t]={...n};r.rules.forceFinish()}function ry(r,e){const t=Array.from(r.players.values());for(let n=0;n<t.length&&n<e.length;n++)t[n].x=e[n].x,t[n].y=e[n].y}function ay(r,e,t){const n=Math.atan2(Math.sin(e-r),Math.cos(e-r));return r+n*t}class mh{constructor(e=80){this.delayMs=e}buffer=[];pushSnapshot(e,t){const n=new Map;for(const i of t)n.set(i.numericId,i);this.buffer.push({timeMs:e,byId:n}),this.buffer.length>20&&this.buffer.shift()}sample(e){if(this.buffer.length===0)return[];const t=e-this.delayMs;if(t<=this.buffer[0].timeMs)return Array.from(this.buffer[0].byId.values());const n=this.buffer[this.buffer.length-1];if(t>=n.timeMs)return Array.from(n.byId.values());let i=this.buffer[0],s=n;for(let c=0;c<this.buffer.length-1;c++)if(this.buffer[c].timeMs<=t&&this.buffer[c+1].timeMs>=t){i=this.buffer[c],s=this.buffer[c+1];break}const a=Math.max(1,s.timeMs-i.timeMs),l=Math.max(0,Math.min(1,(t-i.timeMs)/a)),o=[];for(const[c,h]of s.byId){const d=i.byId.get(c);d?o.push({numericId:h.numericId,kind:h.kind,x:d.x+(h.x-d.x)*l,y:d.y+(h.y-d.y)*l,z:d.z+(h.z-d.z)*l,angle:ay(d.angle,h.angle,l),vx:d.vx+(h.vx-d.vx)*l,vy:d.vy+(h.vy-d.vy)*l,flags:h.flags}):o.push(h)}return o}}class oy{constructor(e){this.container=e,this.bindGlobalInputs()}storage=new iv;input=new nx;audio=new Qx;touchOverlay=new Sx(this.input);renderer=null;scene=null;cameraCtrl=null;chunkRenderer=null;spriteRenderer=null;worldHudRenderer=null;scoreHud=new rh;timerHud=new ah;noticeStack=new oh;floatingPool=new ch;world=null;localPlayerId="p1";rafId=null;paused=!1;hostSessions=[];guestStateChannel=null;guestEventChannel=null;guestInterpolator=new mh(80);isGuest=!1;matchEndedSent=!1;lastRadioPressed=!1;lastInVehicle=!1;lastRadioSlotMask=0;hudLayer=null;overlayLayer=null;lobbyPanel=null;onGuestLobbyConnected=null;start(){const e=this.storage.loadSettings();e.controlPreset&&this.input.setPreset(e.controlPreset),this.touchOverlay.setControlMode(e.mobileControlMode);const t=Fv(window.location.hash);t?this.showGuestJoinScreen(t):this.showTitleScreen()}bindGlobalInputs(){const e=()=>this.audio.unlock();window.addEventListener("touchstart",e,{capture:!0,passive:!0}),window.addEventListener("pointerdown",e,{capture:!0,passive:!0}),window.addEventListener("keydown",t=>{this.audio.unlock(),["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","Tab","AltLeft","AltRight"].includes(t.code)&&t.preventDefault(),this.input.handleKeyDown(t.code)}),window.addEventListener("keyup",t=>{this.input.handleKeyUp(t.code)}),window.addEventListener("blur",()=>{this.touchOverlay.reset()}),window.addEventListener("resize",()=>{if(this.renderer&&this.cameraCtrl){const t=window.innerWidth,n=window.innerHeight;this.renderer.setSize(t,n),this.cameraCtrl.resize(t,n)}})}clearOverlay(){this.overlayLayer&&(this.overlayLayer.remove(),this.overlayLayer=null)}createOverlay(e){this.clearOverlay();const t=document.createElement("div");return t.className="screen-overlay",t.innerHTML=`<div class="card">${e}</div>`,this.container.appendChild(t),this.overlayLayer=t,t}showTitleScreen(){this.stopGameLoop();const e=this.storage.loadProfile(),t=this.storage.loadStats(),n=this.createOverlay(`
      <div class="title-logo">TOKYO 2.5D ACTION</div>
      <div class="subtitle">完全クライアントサイド / PC・スマホ対応 / 1〜6人マルチプレイ</div>
      <div class="field" style="margin-bottom:14px">
        <label>プレイヤー名（戦績: ${t.totalMatches}戦 / ${t.totalKills}キル）</label>
        <input id="inp-name" type="text" maxlength="16" value="${e.name}" />
      </div>
      <div class="btn-stack">
        <button id="btn-solo" class="btn btn-primary">🚗 すぐ遊ぶ（1人 / Bot対戦）</button>
        <button id="btn-host" class="btn">📡 ルームを作る（ホスト）</button>
        <button id="btn-join" class="btn">🔗 ルームに参加（ゲスト）</button>
        <button id="btn-settings" class="btn">⚙️ 画質・音量・操作設定</button>
        <button id="btn-credits" class="btn">📜 ライセンス・クレジット</button>
      </div>
    `),i=()=>{const s=n.querySelector("#inp-name").value.trim()||"Player1";this.storage.saveProfile({...e,name:s})};n.querySelector("#btn-solo").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),i(),this.showLobbyScreen(!1)}),n.querySelector("#btn-host").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),i(),this.showLobbyScreen(!0)}),n.querySelector("#btn-join").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),i(),this.showGuestJoinScreen("")}),n.querySelector("#btn-settings").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),this.showSettingsScreen()}),n.querySelector("#btn-credits").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),this.showCreditsScreen()}),this.audio.startMenuBgm()}showCreditsScreen(){const t=sv(vv).map(i=>`<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.78rem">
          <strong>${i.sourceName}</strong> (${i.licenseType}) — ${i.author}
          <div style="color:#94a3b8">${i.notes}</div>
        </div>`).join("");this.createOverlay(`
      <h2 style="margin-bottom:10px">📜 クレジット・ライセンス台帳</h2>
      <div style="max-height:280px;overflow-y:auto;margin-bottom:14px">${t}</div>
      <button id="btn-back" class="btn btn-primary" style="width:100%">← 戻る</button>
    `).querySelector("#btn-back").addEventListener("click",()=>{this.lobbyPanel=null,this.onGuestLobbyConnected=null,this.showTitleScreen()})}showLobbyScreen(e){const t=this.storage.loadProfile(),n=Ro.map(s=>`<option value="${s.id}" ${s.id===t.lastMapId?"selected":""}>${s.name}</option>`).join(""),i=this.createOverlay(`
      <h2 style="margin-bottom:12px">${e?"📡 ホストロビー設定":"🚗 マッチ設定（1人 / Bot戦）"}</h2>
      <div class="form-grid">
        <div class="field">
          <label>マップ</label>
          <select id="sel-map">${n}</select>
        </div>
        <div class="field">
          <label>ゲームモード</label>
          <select id="sel-mode">
            <option value="points">Points（スコア戦）</option>
            <option value="frag">Frag（キル数戦）</option>
            <option value="tag">Tag（鬼ごっこ）</option>
          </select>
        </div>
        <div class="field">
          <label>AI Bot 数</label>
          <select id="sel-bots">
            <option value="0">0体（完全ソロ）</option>
            <option value="2" selected>2体</option>
            <option value="3">3体</option>
            <option value="5">5体（フル6人）</option>
          </select>
        </div>
        <div class="field">
          <label>制限時間</label>
          <select id="sel-time">
            <option value="180">3分</option>
            <option value="300" selected>5分</option>
            <option value="600">10分</option>
            <option value="0">無制限</option>
          </select>
        </div>
        <div class="field">
          <label>警察（手配度）</label>
          <select id="sel-cops">
            <option value="1" selected>ON</option>
            <option value="0">OFF</option>
          </select>
        </div>
        <div class="field">
          <label>勝利規定値</label>
          <input id="inp-target" type="number" value="50000" min="0" step="1000" />
        </div>
      </div>
      ${e?`<div id="host-lobby-panel"></div>
             <div id="invite-area" style="margin-bottom:12px">
               <button id="btn-gen-invite" class="btn" style="width:100%">🔑 ゲスト招待コード / QR を生成</button>
               <div id="invite-output"></div>
             </div>`:""}
      <div class="btn-stack">
        <button id="btn-start-match" class="btn btn-primary">▶ ゲーム開始</button>
        <button id="btn-back" class="btn">← 戻る</button>
      </div>
    `);if(e){const s=i.querySelector("#host-lobby-panel"),a=new hh;this.lobbyPanel=a;const l=()=>{const d=[{id:"p1",name:t.name,colorIndex:t.colorIndex,role:"host"}];for(const u of this.hostSessions)u.session.eventChannel.readyState==="open"&&d.push({id:u.peerId,name:u.guestName??`Guest-${u.peerId}`,colorIndex:u.guestColorIndex??1,role:"guest"});return d},o=()=>{const d=l();a.setParticipants(d);for(const u of this.hostSessions)u.session.eventChannel.readyState==="open"&&u.session.eventChannel.send(JSON.stringify({type:"lobby_players",players:d}))},c=d=>{a.addChatMessage(d);for(const u of this.hostSessions)u.session.eventChannel.readyState==="open"&&u.session.eventChannel.send(JSON.stringify({type:"lobby_chat",...d}))};a.mount(s,d=>{const u=wt[t.colorIndex%wt.length];c({senderId:"p1",senderName:t.name,colorHex:u,text:d})}),o();const h=i.querySelector("#invite-output");h.style.maxHeight="240px",h.style.overflowY="auto",i.querySelector("#btn-gen-invite").addEventListener("click",async()=>{const d=this.hostSessions.length+1,u=`guest_${d}`,f=document.createElement("div");f.className="invite-card",f.dataset.peerId=u,f.style.marginTop="10px",f.style.paddingTop="10px",f.style.borderTop="1px solid var(--border)",f.innerHTML=`<p style="font-size:0.8rem">ゲスト #${d} の ICE 収集中...</p>`,h.appendChild(f);const{session:x,offerToken:g}=await Bv(),m={peerId:u,session:x};x.eventChannel.onopen=()=>{o()},x.eventChannel.onclose=()=>{o()},x.eventChannel.onmessage=T=>{try{const v=JSON.parse(T.data);if(v.type==="guest_profile")typeof v.name=="string"&&v.name.trim()&&(m.guestName=v.name.trim()),typeof v.colorIndex=="number"&&(m.guestColorIndex=v.colorIndex),o();else if(v.type==="lobby_chat"&&typeof v.text=="string"&&v.text.trim()){const _=m.guestColorIndex??1;c({senderId:m.peerId,senderName:m.guestName??`Guest-${m.peerId}`,colorHex:wt[_%wt.length],text:v.text.trim()})}}catch{}},this.hostSessions.push(m);const p=Ov(window.location.href,g),S=await J0.toDataURL(p,{width:140,margin:1}),y=d===1?"":`-${d}`;f.innerHTML=`
          <div style="font-size:0.82rem;font-weight:700;margin-bottom:6px">ゲスト #${d} (${u})</div>
          <div class="qr-box">
            <img src="${S}" alt="Invite QR ${d}" />
            <div style="font-size:0.75rem">招待URLをゲスト #${d} へ共有後、下の欄に Answer コードを貼付</div>
          </div>
          <div class="field">
            <div style="display:flex;gap:6px;align-items:center">
              <input id="inp-invite-url${y}" class="inp-invite-url" style="flex:1" readonly value="${p}" />
              <button id="btn-copy-invite${y}" class="btn btn-copy-invite" type="button" style="white-space:nowrap">📋 コピー</button>
            </div>
            <textarea id="inp-answer${y}" class="inp-answer" rows="2" placeholder="ゲスト #${d} の Answer コードを貼り付け"></textarea>
            <button id="btn-accept-ans${y}" class="btn btn-primary btn-accept-ans">接続を承認 (#${d})</button>
          </div>
        `;const M=f.querySelector(".btn-copy-invite"),I=f.querySelector(".inp-invite-url");M.addEventListener("click",()=>{this.copyWithFeedback(p,M,I)});const w=f.querySelector(".btn-accept-ans"),b=f.querySelector(".inp-answer");w.addEventListener("click",async()=>{const T=b.value.trim();T&&(await zv(x.pc,T),w.textContent=`✅ ゲスト #${d} 承認済み（接続待機中）`)})})}i.querySelector("#btn-start-match").addEventListener("click",()=>{const s=i.querySelector("#sel-map").value,a=i.querySelector("#sel-mode").value,l=Number(i.querySelector("#sel-bots").value),o=Number(i.querySelector("#sel-time").value),c=i.querySelector("#sel-cops").value==="1",h=Number(i.querySelector("#inp-target").value);if(a==="tag"&&l===0&&this.hostSessions.length===0){alert("Tagモードは最低2名（Bot 1体以上またはゲスト）が必要です。");return}this.storage.saveProfile({...t,lastMapId:s}),this.startMatchAsHost({mode:a,mapId:s,targetValue:h,timeLimitSec:o,copsEnabled:c,maxWantedLevel:4},l)}),i.querySelector("#btn-back").addEventListener("click",()=>{this.lobbyPanel=null,this.onGuestLobbyConnected=null,this.showTitleScreen()})}showGuestJoinScreen(e){const t=this.createOverlay(`
      <h2 style="margin-bottom:12px">🔗 ルームに参加（サーバーレス P2P）</h2>
      <div class="field" style="margin-bottom:10px">
        <label>ホストからの招待コード（または招待URL）</label>
        <textarea id="inp-offer" rows="3" placeholder="Offer コードまたは #offer=... URLを貼り付け">${e}</textarea>
      </div>
      <button id="btn-make-answer" class="btn btn-primary" style="width:100%;margin-bottom:10px">Answer コードを生成</button>
      <div id="answer-out"></div>
      <div id="guest-lobby-panel" style="display:none;margin-top:10px"></div>
      <button id="btn-back" class="btn" style="width:100%;margin-top:8px">← 戻る</button>
    `),n=t.querySelector("#guest-lobby-panel"),i=new hh;this.lobbyPanel=i,i.mount(n,s=>{this.guestEventChannel?.readyState==="open"&&this.guestEventChannel.send(JSON.stringify({type:"lobby_chat",text:s}))}),this.onGuestLobbyConnected=()=>{n.style.display="block",i.addSystemMessage("ホストとの接続に成功しました！ロビーチャットが利用できます。")},t.querySelector("#btn-make-answer").addEventListener("click",async()=>{let s=t.querySelector("#inp-offer").value.trim();s.includes("#offer=")&&(s=s.split("#offer=")[1]);const a=t.querySelector("#answer-out");a.innerHTML='<p style="font-size:0.8rem">ICE 収集中...</p>';const{answerToken:l}=await Hv(s,(h,d)=>{this.guestStateChannel=h,this.guestEventChannel=d,this.isGuest=!0,this.setupGuestReceivers()});a.innerHTML=`
        <div class="field">
          <label>この Answer コードをホストへ送ってください（接続完了で自動開始）</label>
          <textarea id="inp-answer-out" readonly rows="3">${l}</textarea>
          <button id="btn-copy-answer" class="btn" type="button" style="width:100%">📋 Answer コードをコピー</button>
        </div>
      `;const o=a.querySelector("#btn-copy-answer"),c=a.querySelector("#inp-answer-out");o.addEventListener("click",()=>{this.copyWithFeedback(l,o,c)})}),t.querySelector("#btn-back").addEventListener("click",()=>{this.lobbyPanel=null,this.onGuestLobbyConnected=null,this.showTitleScreen()})}async copyWithFeedback(e,t,n){const i=t.textContent??"コピー";try{navigator.clipboard?.writeText?await navigator.clipboard.writeText(e):n&&(n.focus(),n.select(),document.execCommand("copy")),t.textContent="✅ コピー済み"}catch{n&&(n.focus(),n.select(),document.execCommand("copy"),t.textContent="✅ コピー済み")}window.setTimeout(()=>{t.textContent=i},1500)}showSettingsScreen(){const e=this.storage.loadSettings(),t=e.controlPreset??"type1",n=e.timeOfDay??"noon",i=this.createOverlay(`
      <h2 style="margin-bottom:12px">⚙️ 設定</h2>
      <div class="form-grid">
        <div class="field">
          <label>画質プリセット</label>
          <select id="sel-qual">
            <option value="low" ${e.quality==="low"?"selected":""}>Low（軽量）</option>
            <option value="medium" ${e.quality==="medium"?"selected":""}>Medium（標準）</option>
            <option value="high" ${e.quality==="high"?"selected":""}>High（高画質）</option>
          </select>
        </div>
        <div class="field">
          <label>操作方式（PC）</label>
          <select id="sel-ctrl">
            <option value="type1" ${t==="type1"?"selected":""}>Type1 (矢印タンク)</option>
            <option value="type2" ${t==="type2"?"selected":""}>Type2 (U/I/Z/X)</option>
            <option value="wasd_direct" ${t==="wasd_direct"?"selected":""}>WASD モダン (8方向)</option>
          </select>
        </div>
        <div class="field">
          <label>時間帯ライティング</label>
          <select id="sel-tod">
            <option value="noon" ${n==="noon"?"selected":""}>Noon（昼・標準）</option>
            <option value="dusk" ${n==="dusk"?"selected":""}>Dusk（夕方・ライト点灯）</option>
            <option value="night" ${n==="night"?"selected":""}>Night（夜・ヘッドライト）</option>
          </select>
        </div>
        <div class="field">
          <label>モバイル操作</label>
          <select id="sel-mob">
            <option value="single_stick" ${e.mobileControlMode==="single_stick"?"selected":""}>1スティック</option>
            <option value="two_pedal" ${e.mobileControlMode==="two_pedal"?"selected":""}>2ペダル (車)</option>
          </select>
        </div>
        <div class="field">
          <label>マスター音量 (${Math.round(e.masterVolume*100)}%)</label>
          <input id="inp-vol" type="range" min="0" max="1" step="0.1" value="${e.masterVolume}" />
        </div>
      </div>
      <div class="btn-stack">
        <button id="btn-save" class="btn btn-primary">保存して戻る</button>
      </div>
    `);i.querySelector("#btn-save").addEventListener("click",()=>{const s=i.querySelector("#sel-qual").value,a=i.querySelector("#sel-ctrl").value,l=i.querySelector("#sel-tod").value,o=i.querySelector("#sel-mob").value,c=Number(i.querySelector("#inp-vol").value);this.storage.saveSettings({...e,quality:s,masterVolume:c,controlPreset:a,timeOfDay:l,mobileControlMode:o}),this.input.setPreset(a),this.touchOverlay.setControlMode(o),this.audio.setVolume(c),this.showTitleScreen()})}setupGuestReceivers(){if(!this.guestEventChannel||!this.guestStateChannel)return;let e=!1;const t=()=>{if(this.guestEventChannel?.readyState!=="open")return;const n=this.storage.loadProfile();this.guestEventChannel.send(JSON.stringify({type:"guest_profile",name:n.name,colorIndex:n.colorIndex})),e||(e=!0,this.onGuestLobbyConnected?.())};this.guestEventChannel.readyState==="open"?t():this.guestEventChannel.addEventListener("open",t,{once:!0}),this.guestEventChannel.onmessage=n=>{const i=JSON.parse(n.data);i.type==="lobby_players"&&Array.isArray(i.players)?this.lobbyPanel?.setParticipants(i.players):i.type==="lobby_chat"?this.lobbyPanel?.addChatMessage({senderId:String(i.senderId??""),senderName:String(i.senderName??"Player"),colorHex:String(i.colorHex??"#38bdf8"),text:String(i.text??""),isSystem:!!i.isSystem}):i.type==="match_start"?this.startMatchAsGuest(i.config,i.peerId,i.guestCount,i.players):i.type==="match_end"&&this.world&&i.payload?(sy(this.world,i.payload),this.showResultScreen()):i.type==="world_sync"&&this.world&&i.payload?ny(this.world,i.payload):i.type==="SCORE_POPUP"?this.floatingPool.spawn(Number(i.x??0),Number(i.y??0),Number(i.z??.5),Number(i.amount??0),i.category??"minor_hit"):i.type==="HUD_NOTICE"?i.kind==="vehicle"?this.noticeStack.showVehicleBanner(String(i.text??"")):this.noticeStack.pushCenterNotice(String(i.text??""),i.kind==="pickup"?"pickup":"kill"):i.type==="CHAT"&&this.noticeStack.pushChatMessage(String(i.senderId??""),String(i.senderName??"Player"),String(i.colorHex??"#38bdf8"),String(i.text??""))},this.guestStateChannel.onmessage=n=>{if(n.data instanceof ArrayBuffer)if(n.data.byteLength%12!==6&&this.world)ry(this.world,Kv(n.data));else{const i=qv(n.data);this.guestInterpolator.pushSnapshot(performance.now(),i.entities)}}}startMatchAsGuest(e,t,n,i){if(this.lobbyPanel=null,this.onGuestLobbyConnected=null,this.audio.stopMenuBgm(),this.clearOverlay(),this.paused=!1,this.matchEndedSent=!1,this.guestInterpolator=new mh(80),this.world=new nh(e),i&&i.length>0)for(const a of i)this.world.addPlayer(a.id,a.name,a.isBot,a.colorIndex);else{this.world.addPlayer("p1","Host",!1,0);for(let a=1;a<=n;a++)this.world.addPlayer(`guest_${a}`,`Guest-${a}`,!1,a%6)}this.localPlayerId=t;const s=this.world.players.get(this.localPlayerId)??this.world.players.get("p1");this.initThreeScene(this.world),this.cameraCtrl?.snapTo(s.x,s.y),this.mountHud(),this.startGameLoop()}startMatchAsHost(e,t){this.lobbyPanel=null,this.onGuestLobbyConnected=null,this.audio.stopMenuBgm(),this.clearOverlay(),this.paused=!1,this.isGuest=!1,this.matchEndedSent=!1,this.world=new nh(e);const n=this.storage.loadProfile();this.localPlayerId="p1";const i=this.world.addPlayer(this.localPlayerId,n.name,!1,n.colorIndex);for(let l=0;l<t;l++)this.world.addPlayer(`bot_${l+1}`,`Bot-${l+1}`,!0);const s=this.hostSessions.filter(l=>l.session.eventChannel.readyState==="open");for(const l of s)this.world.addPlayer(l.peerId,l.guestName??`Guest-${l.peerId}`,!1,l.guestColorIndex),l.session.stateChannel.onmessage=o=>{if(o.data instanceof ArrayBuffer){const c=Wv(o.data);this.world?.applyInput(l.peerId,c)}};const a=Array.from(this.world.players.values()).map(l=>({id:l.id,name:l.name,isBot:l.isBot,colorIndex:l.colorIndex}));for(const l of s)l.session.eventChannel.send(JSON.stringify({type:"match_start",config:e,peerId:l.peerId,guestCount:s.length,players:a}));this.initThreeScene(this.world),this.cameraCtrl?.snapTo(i.x,i.y),this.mountHud(),this.startGameLoop()}initThreeScene(e){this.container.querySelectorAll("canvas").forEach(c=>c.remove());const t=this.storage.loadSettings(),n=t.timeOfDay??"noon",i=sl(n),s=t.quality==="low"?1:t.quality==="medium"?1.5:2,a=t.quality==="low"?256:t.quality==="medium"?1024:2048;this.renderer=new M0({antialias:!1,powerPreference:"high-performance"}),this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,s)),this.renderer.setSize(window.innerWidth,window.innerHeight),this.container.appendChild(this.renderer.domElement),this.scene=new S0,this.scene.background=new Ve(i.skyHex);const l=new C0(i.ambientHex,i.ambientIntensity),o=new A0(i.sunHex,i.sunIntensity);o.position.set(40,80,30),this.scene.add(l,o),this.chunkRenderer=new Cx(e.map,n),this.spriteRenderer=new $x(n,a),this.worldHudRenderer=new gv,this.scene.add(this.chunkRenderer.group,this.spriteRenderer.group,this.worldHudRenderer.group),this.cameraCtrl=new bx(window.innerWidth/Math.max(1,window.innerHeight))}mountHud(){this.hudLayer?.remove(),this.scoreHud=new rh,this.timerHud=new ah,this.noticeStack=new oh,this.floatingPool=new ch;const e=document.createElement("div");e.className="hud-layer",e.innerHTML=`
      <div class="hud-top-left">
        <div id="hud-ranks" style="display:flex;flex-direction:column;gap:4px"></div>
        <div id="hud-timer"></div>
      </div>
      <div id="hud-center" class="hud-top-center"></div>
      <div id="hud-wasted"></div>
      <div id="hud-chat" class="hud-bottom-left"></div>
      <div class="hud-top-right">
        <button id="hud-pause" class="hud-pause-btn">⏸ メニュー</button>
        <div id="hud-self" class="hud-box"></div>
      </div>
    `,this.container.appendChild(e),this.container.appendChild(this.touchOverlay.root),this.hudLayer=e,e.querySelector("#hud-pause").addEventListener("click",()=>{this.paused=!0,this.showPauseMenu()})}showPauseMenu(){this.touchOverlay.reset();const e=this.createOverlay(`
      <h2 style="margin-bottom:12px">⏸ ポーズメニュー</h2>
      <p style="font-size:0.8rem;color:#94a3b8;margin-bottom:14px">
        Type1: ↑↓←→=移動・旋回 / LeftCtrl=攻撃 / Enter=乗降 / Space=ジャンプ・ハンドブレーキ / Z・X=武器切替 / 1・2・3=武器切替(徒歩)・ラジオ局切替(車) / R=ラジオ切替 / Tab=Special / LeftAlt+方向=カメラ移動
      </p>
      <div class="btn-stack">
        <button id="btn-resume" class="btn btn-primary">▶ ゲームに戻る</button>
        <button id="btn-finish" class="btn btn-danger">🏁 試合を終了してリザルトへ</button>
        <button id="btn-quit" class="btn">🏠 タイトルへ戻る</button>
      </div>
    `);e.querySelector("#btn-resume").addEventListener("click",()=>{this.paused=!1,this.clearOverlay()}),e.querySelector("#btn-finish").addEventListener("click",()=>{this.clearOverlay(),this.world?.rules.forceFinish(),this.paused=!1}),e.querySelector("#btn-quit").addEventListener("click",()=>{this.showTitleScreen()})}startGameLoop(){this.lastInVehicle=!1,this.lastRadioSlotMask=0,this.lastRadioPressed=!1;let e=performance.now(),t=0;const n=1/60;let i=0,s=null;const a=l=>{if(this.rafId=requestAnimationFrame(a),!this.world||!this.renderer||!this.scene||!this.cameraCtrl||!this.spriteRenderer)return;const o=Math.min(.05,(l-e)/1e3);if(e=l,!this.paused)for(t+=o;t>=n;){const h=this.input.sampleState();if(s=h,this.isGuest)this.guestStateChannel?.readyState==="open"&&this.guestStateChannel.send(Gv(h));else{this.world.applyInput(this.localPlayerId,h),this.world.step(n);const d=this.world.players.get(this.localPlayerId),u=d?.x??0,f=d?.y??0;for(const x of this.world.recentShots)(x.playerId===this.localPlayerId||Math.hypot(x.x-u,x.y-f)<35)&&this.audio.playShot(x.weaponId);for(const x of this.world.recentMeleeHits)(x.attackerId===this.localPlayerId||Math.hypot(x.x-u,x.y-f)<35)&&this.audio.playPunchHit();for(const x of this.world.recentExplosions)this.audio.playExplosion(Math.hypot(x.x-u,x.y-f)),this.cameraCtrl?.triggerExplosionShake(x.x,x.y,x.explosionClass);for(const x of this.world.recentCollisions)Math.hypot(x.x-u,x.y-f)<40&&this.audio.playCollision(x.speed);for(const x of this.world.recentPickups)x.playerId===this.localPlayerId&&this.audio.playPickup();this.world.recentWantedIncreases.includes(this.localPlayerId)&&this.audio.playPoliceRadio();for(const x of this.world.recentScorePopups){this.floatingPool.spawn(x.x,x.y,x.z,x.amount,x.category);for(const g of this.hostSessions)g.session.eventChannel.readyState==="open"&&g.session.eventChannel.send(JSON.stringify({type:"SCORE_POPUP",...x}))}for(const x of this.world.recentHudNotices)if((x.kind==="kill"||x.playerId===this.localPlayerId)&&(x.kind==="vehicle"?this.noticeStack.showVehicleBanner(x.text):this.noticeStack.pushCenterNotice(x.text,x.kind)),x.kind==="kill")for(const g of this.hostSessions)g.session.eventChannel.readyState==="open"&&g.session.eventChannel.send(JSON.stringify({type:"HUD_NOTICE",kind:x.kind,text:x.text}));else{const g=this.hostSessions.find(m=>m.peerId===x.playerId);g&&g.session.eventChannel.readyState==="open"&&g.session.eventChannel.send(JSON.stringify({type:"HUD_NOTICE",kind:x.kind,text:x.text}))}}if(i++,!this.isGuest&&i%3===0&&this.hostSessions.length>0&&this.broadcastSnapshots(i),!this.isGuest&&this.hostSessions.length>0&&(i%6===0||this.world.recentPickups.length>0)){const d=ty(this.world);for(const u of this.hostSessions)u.session.eventChannel.readyState==="open"&&u.session.eventChannel.send(JSON.stringify({type:"world_sync",payload:d}))}if(!this.isGuest&&i%12===0&&this.hostSessions.length>0){const d=Array.from(this.world.players.values()).map(f=>({x:f.x,y:f.y})),u=$v(d);for(const f of this.hostSessions)f.session.stateChannel.readyState==="open"&&f.session.stateChannel.send(u)}t-=n}if(this.isGuest){const h=this.guestInterpolator.sample(performance.now());ey(this.world,h)}const c=this.world.players.get(this.localPlayerId);if(c){const h=c.vehicleId?this.world.vehicles.get(c.vehicleId):null,d=!!h;d&&!this.lastInVehicle&&this.audio.selectRandomRadioStation(),this.lastInVehicle=d;const u=s?s.actions&(Ne.WEAPON_1|Ne.WEAPON_2|Ne.WEAPON_3):0;if(d){const v=u&~this.lastRadioSlotMask;(v&Ne.WEAPON_1)!==0?this.audio.selectRadioStation(1):(v&Ne.WEAPON_2)!==0?this.audio.selectRadioStation(2):(v&Ne.WEAPON_3)!==0&&this.audio.selectRadioStation(3)}this.lastRadioSlotMask=u;const f=s?(s.actions&Ne.RADIO)!==0:!1;h&&f&&!this.lastRadioPressed&&this.audio.cycleRadioStation(),this.lastRadioPressed=f;const x=h?Math.hypot(h.vx,h.vy):Math.hypot(c.vx,c.vy);this.audio.updateEngine(!!h,x,h?h.gear:1,o,h?.category);let g="none",m=1/0,p=!1,S="car",y=1/0,M=0;for(const v of this.world.vehicles.values()){if(v.exploded)continue;const _=v.x-c.x,E=v.y-c.y,R=Math.hypot(_,E);v.sirenActive&&R<m&&(m=R,g=v.category==="ambulance"?"ambulance":"police"),v.honking&&R<y&&(p=!0,y=R,S=Kx(v.category),M=jx(_,E,55).pan)}const I=this.world.train.active?Math.hypot(this.world.train.x-c.x,this.world.train.y-c.y):1/0;this.audio.updateSpatialAmbience({inGame:!0,inVehicle:!!h,sirenType:g,sirenDistance:m,hornActive:p,hornProfile:S,hornDistance:y,hornPan:M,trainActive:this.world.train.active,trainSpeed:this.world.train.speed??0,trainDistance:I}),this.touchOverlay.setInVehicle(!!h),this.noticeStack.setWasted(!c.alive);const w=s?(s.actions&Ne.CAMERA_PAN)!==0:!1,b=w&&s?s.moveX*16:0,T=w&&s?s.moveY*16:0;if(this.cameraCtrl.update(c.x,c.y,h?h.vx:c.vx,h?h.vy:c.vy,!!h,o,b,T,!c.alive),this.chunkRenderer){const v=new G(c.x,c.z+.8,c.y).project(this.cameraCtrl.camera),_=(v.x+1)*.5,E=(v.y+1)*.5,R=(v.z+1)*.5,L=this.world.getTileAtWorld(c.x,c.y+this.world.map.tileSize)===Ce.BUILDING,k=this.renderer.getSize(new Ue),O=this.renderer.getPixelRatio();this.chunkRenderer.updateSeeThrough(_,E,R,k.x*O,k.y*O,L,o)}}for(const h of this.world.rules.combatants)this.scoreHud.setTargetScore(h.id,h.score);if(this.scoreHud.update(o),this.timerHud.update(this.world.rules.getRemainingSec(),o),this.noticeStack.update(o),this.floatingPool.update(o),this.worldHudRenderer&&c){const h=Array.from(this.world.players.values()),d=rv(c,h),u=av(c.x,c.y,!!c.vehicleId,d),f=ov(c.id,h.map(x=>({id:x.id,name:x.name,x:x.x,y:x.y,z:x.z,alive:x.alive,invisTimer:x.invisTimer,colorIndex:x.colorIndex,inVehicle:!!x.vehicleId})));this.worldHudRenderer.sync(this.floatingPool,u,f)}if(this.spriteRenderer.sync(this.world,o,this.localPlayerId),this.renderer.render(this.scene,this.cameraCtrl.camera),this.updateHud(),this.world.rules.isFinished()){if(!this.isGuest&&!this.matchEndedSent){this.matchEndedSent=!0;const h=iy(this.world);for(const d of this.hostSessions)d.session.eventChannel.readyState==="open"&&d.session.eventChannel.send(JSON.stringify({type:"match_end",payload:h}))}this.showResultScreen()}};this.rafId=requestAnimationFrame(a)}broadcastSnapshots(e){if(!this.world)return;const t=Qv(this.world);for(const n of this.hostSessions){if(n.session.stateChannel.readyState!=="open")continue;const i=this.world.players.get(n.peerId),s=i?Yv(t,i.x,i.y,90):t;n.session.stateChannel.send(Xv(e,s))}}updateHud(){if(!this.world||!this.hudLayer)return;const e=this.hudLayer.querySelector("#hud-ranks"),t=this.hudLayer.querySelector("#hud-timer"),n=this.hudLayer.querySelector("#hud-center"),i=this.hudLayer.querySelector("#hud-wasted"),s=this.hudLayer.querySelector("#hud-chat"),a=this.hudLayer.querySelector("#hud-self"),l=this.world.rules.getRankedCombatants().slice(0,4),o=this.world;e.innerHTML=l.map((m,p)=>{const S=Ba(o,m.id,p),y=this.scoreHud.getDisplayScore(m.id);return`<div class="hud-rank-item" style="border-left-color:${S};color:${S}">
          ${m.isTagTarget?"👑 ":""}${m.name}: $${y.toLocaleString()} (${m.kills}K)
        </div>`}).join("");const c=this.world.rules.getRemainingSec();t&&(t.innerHTML=this.timerHud.isVisible()?`<div class="hud-lcd-timer">${this.timerHud.formatTime(c)}</div>`:"");const h=this.world.players.get(this.localPlayerId),d=h&&h.wantedLevel>0?"👮".repeat(h.wantedLevel):"",u=h?this.world.npcManager.policeSpottingPlayer.get(h.id)??!1:!1,f=this.noticeStack.getLayoutState(),x=f.vehicleBanner?`<div class="hud-vehicle-banner">${f.vehicleBanner.text}</div>`:"",g=f.centerNotices.map(m=>`<div class="hud-center-notice">${m.text}</div>`).join("");if(n.innerHTML=`
      ${d?`<div class="hud-wanted-icons${u?" hud-wanted-spotting":""}" style="font-size:1.1rem;text-shadow:0 1px 3px #000">${d}</div>`:""}
      ${x}
      ${g}
    `,i&&(i.innerHTML=f.wastedVisible?'<div class="hud-wasted-overlay">WASTED!</div>':""),s&&(s.innerHTML=f.chatMessages.map(m=>`<div class="hud-chat-line" style="color:${m.colorHex}">${m.senderName}: ${m.text}</div>`).join("")),h){const m=Ba(o,h.id,0),p=cv(h.hp,100),S=p>0?"❤️".repeat(p):"💀",y=h.weapons[h.activeWeaponIndex]??h.weapons[0],M=h.vehicleId?this.world.vehicles.get(h.vehicleId)??null:null,I=hv(y,M),w=this.world.guards.filter(E=>E.ownerId===h.id).length,b=dv({alive:h.alive,armor:h.armor,doubleDamageTimer:h.doubleDamageTimer,fastReloadTimer:h.fastReloadTimer,electroTimer:h.electroTimer,invulnTimer:h.invulnTimer,invisTimer:h.invisTimer,guardCount:w}),T=b.length?`<div class="hud-buffs-row">${b.map(E=>`<div class="hud-buff-item" style="color:${E.color}" title="${E.label}"><span>${E.symbol}</span>${E.valueText?`<span style="font-size:0.7rem">${E.valueText}</span>`:""}</div>`).join("")}</div>`:"",v=h.vehicleId?`📻 ${this.audio.getCurrentStation().name}`:"",_=this.scoreHud.getDisplayScore(h.id);a.innerHTML=`
        <div style="color:${m};font-weight:900">${h.kills}K | $${_.toLocaleString()}</div>
        <div style="text-align:left;min-width:110px">${S}</div>
        <div>🔫 ${I.label} <span style="color:#22d3ee;font-weight:900">[${I.ammoText}]</span></div>
        ${T}
        ${v?`<div style="font-size:0.72rem;color:#38bdf8">${v}</div>`:""}
      `}}showResultScreen(){const e=this.world;if(this.stopGameLoop(),!e)return;const t=e.players.get(this.localPlayerId);t&&this.storage.recordMatchResult(e.map.id,t.score,t.kills);const n={};e.rules.combatants.forEach((c,h)=>{n[c.id]=Ba(e,c.id,h)});const i=xv(e.rules,this.localPlayerId,n),s=i.fragsRows.map(c=>`<tr>
          <td style="color:${c.colorHex};font-weight:800">#${c.rank} ${c.name}</td>
          <td>${c.kills}</td>
          <td>${c.deaths}</td>
          <td>$${c.score.toLocaleString()}</td>
        </tr>`).join(""),a=i.columns.map(c=>`<th style="color:${c.colorHex}">${c.name}</th>`).join(""),l=i.killsMatrix.map(c=>{const h=i.columns.map(d=>`<td>${c.killsByTarget[d.id]??0}</td>`).join("");return`<tr><td style="color:${c.colorHex};font-weight:800">${c.killerName}</td>${h}</tr>`}).join(""),o=this.createOverlay(`
      <div class="result-ribbon">${i.outcomeLabel}</div>
      <h2 style="margin-bottom:4px">🏆 GAME OVER!</h2>
      <div class="subtitle">勝者: ${i.winnerName}</div>
      <h3 style="font-size:0.85rem;margin-bottom:4px;color:#38bdf8">FRAGS</h3>
      <table class="result-table">
        <thead><tr><th>Player</th><th>Frags</th><th>Deaths</th><th>Score</th></tr></thead>
        <tbody>${s}</tbody>
      </table>
      <h3 style="font-size:0.85rem;margin-bottom:4px;color:#facc15">KILLS</h3>
      <table class="result-table">
        <thead><tr><th>Killer \\ Victim</th>${a}</tr></thead>
        <tbody>${l}</tbody>
      </table>
      <div class="btn-stack">
        <button id="btn-again" class="btn btn-primary">🔄 もう一度遊ぶ</button>
        <button id="btn-title" class="btn">🏠 タイトルへ戻る</button>
      </div>
    `);o.querySelector("#btn-again").addEventListener("click",()=>this.showLobbyScreen(!1)),o.querySelector("#btn-title").addEventListener("click",()=>this.showTitleScreen())}stopGameLoop(){this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.audio.stopAllGameLoops(),this.hudLayer?.remove(),this.hudLayer=null,this.touchOverlay.reset(),this.touchOverlay.root.remove()}}const gh=document.getElementById("app");gh&&new oy(gh).start();
