(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))i(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const o of r.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&i(o)}).observe(document,{childList:!0,subtree:!0});function e(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function i(s){if(s.ep)return;s.ep=!0;const r=e(s);fetch(s.href,r)}})();/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const Bu="170",j_=0,td=1,J_=2,Wm=1,Q_=2,jn=3,si=0,Ge=1,Qt=2,Ai=0,Ns=1,Ea=2,ed=3,nd=4,tx=5,Yi=100,ex=101,nx=102,ix=103,sx=104,rx=200,ox=201,ax=202,cx=203,Tl=204,Al=205,lx=206,ux=207,hx=208,dx=209,fx=210,px=211,mx=212,gx=213,_x=214,bl=0,wl=1,Rl=2,Hs=3,Cl=4,Il=5,Pl=6,Ll=7,Hu=0,xx=1,Mx=2,bi=0,vx=1,yx=2,Sx=3,Xm=4,Ex=5,Tx=6,Ax=7,id="attached",bx="detached",Ym=300,zs=301,Gs=302,Dl=303,Nl=304,Qa=306,Ke=1e3,yi=1001,Ta=1002,Pe=1003,Km=1004,Lr=1005,xe=1006,ha=1007,Cn=1008,Nn=1009,qm=1010,$m=1011,jr=1012,zu=1013,$i=1014,yn=1015,nr=1016,Gu=1017,Vu=1018,Vs=1020,Zm=35902,jm=1021,Jm=1022,ke=1023,Qm=1024,tg=1025,Us=1026,Ws=1027,Wu=1028,Xu=1029,eg=1030,Yu=1031,Ku=1033,da=33776,fa=33777,pa=33778,ma=33779,Ul=35840,Ol=35841,Fl=35842,kl=35843,Bl=36196,Hl=37492,zl=37496,Gl=37808,Vl=37809,Wl=37810,Xl=37811,Yl=37812,Kl=37813,ql=37814,$l=37815,Zl=37816,jl=37817,Jl=37818,Ql=37819,tu=37820,eu=37821,ga=36492,nu=36494,iu=36495,ng=36283,su=36284,ru=36285,ou=36286,Jr=2300,Qr=2301,mc=2302,sd=2400,rd=2401,od=2402,wx=2500,Rx=0,ig=1,au=2,Cx=3200,Ix=3201,qu=0,Px=1,Qn="",Te="srgb",Ve="srgb-linear",tc="linear",ae="srgb",ns=7680,Lx=7681,Dx=517,ad=519,Nx=512,Ux=513,Ox=514,sg=515,Fx=516,kx=517,Bx=518,Hx=519,cu=35044,KU=35048,cd="300 es",ti=2e3,Aa=2001;class ir{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});const i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){if(this._listeners===void 0)return!1;const i=this._listeners;return i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){if(this._listeners===void 0)return;const s=this._listeners[t];if(s!==void 0){const r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;const i=this._listeners[t.type];if(i!==void 0){t.target=this;const s=i.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,t);t.target=null}}}const Ne=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let ld=1234567;const zr=Math.PI/180,Xs=180/Math.PI;function En(){const n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Ne[n&255]+Ne[n>>8&255]+Ne[n>>16&255]+Ne[n>>24&255]+"-"+Ne[t&255]+Ne[t>>8&255]+"-"+Ne[t>>16&15|64]+Ne[t>>24&255]+"-"+Ne[e&63|128]+Ne[e>>8&255]+"-"+Ne[e>>16&255]+Ne[e>>24&255]+Ne[i&255]+Ne[i>>8&255]+Ne[i>>16&255]+Ne[i>>24&255]).toLowerCase()}function Oe(n,t,e){return Math.max(t,Math.min(e,n))}function $u(n,t){return(n%t+t)%t}function zx(n,t,e,i,s){return i+(n-t)*(s-i)/(e-t)}function Gx(n,t,e){return n!==t?(e-n)/(t-n):0}function Gr(n,t,e){return(1-e)*n+e*t}function Vx(n,t,e,i){return Gr(n,t,1-Math.exp(-e*i))}function Wx(n,t=1){return t-Math.abs($u(n,t*2)-t)}function Xx(n,t,e){return n<=t?0:n>=e?1:(n=(n-t)/(e-t),n*n*(3-2*n))}function Yx(n,t,e){return n<=t?0:n>=e?1:(n=(n-t)/(e-t),n*n*n*(n*(n*6-15)+10))}function Kx(n,t){return n+Math.floor(Math.random()*(t-n+1))}function qx(n,t){return n+Math.random()*(t-n)}function $x(n){return n*(.5-Math.random())}function Zx(n){n!==void 0&&(ld=n);let t=ld+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function jx(n){return n*zr}function Jx(n){return n*Xs}function Qx(n){return(n&n-1)===0&&n!==0}function tM(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))}function eM(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))}function nM(n,t,e,i,s){const r=Math.cos,o=Math.sin,a=r(e/2),c=o(e/2),l=r((t+i)/2),u=o((t+i)/2),h=r((t-i)/2),d=o((t-i)/2),f=r((i-t)/2),p=o((i-t)/2);switch(s){case"XYX":n.set(a*u,c*h,c*d,a*l);break;case"YZY":n.set(c*d,a*u,c*h,a*l);break;case"ZXZ":n.set(c*h,c*d,a*u,a*l);break;case"XZX":n.set(a*u,c*p,c*f,a*l);break;case"YXY":n.set(c*f,a*u,c*p,a*l);break;case"ZYZ":n.set(c*p,c*f,a*u,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function vn(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("Invalid component type.")}}function ie(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("Invalid component type.")}}const iM={DEG2RAD:zr,RAD2DEG:Xs,generateUUID:En,clamp:Oe,euclideanModulo:$u,mapLinear:zx,inverseLerp:Gx,lerp:Gr,damp:Vx,pingpong:Wx,smoothstep:Xx,smootherstep:Yx,randInt:Kx,randFloat:qx,randFloatSpread:$x,seededRandom:Zx,degToRad:jx,radToDeg:Jx,isPowerOfTwo:Qx,ceilPowerOfTwo:tM,floorPowerOfTwo:eM,setQuaternionFromProperEuler:nM,normalize:ie,denormalize:vn};class St{constructor(t=0,e=0){St.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const e=this.x,i=this.y,s=t.elements;return this.x=s[0]*e+s[3]*i+s[6],this.y=s[1]*e+s[4]*i+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this}clampLength(t,e){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const i=this.dot(t)/e;return Math.acos(Oe(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){const i=Math.cos(e),s=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*i-o*s+t.x,this.y=r*s+o*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Ot{constructor(t,e,i,s,r,o,a,c,l){Ot.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,o,a,c,l)}set(t,e,i,s,r,o,a,c,l){const u=this.elements;return u[0]=t,u[1]=s,u[2]=a,u[3]=e,u[4]=r,u[5]=c,u[6]=i,u[7]=o,u[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const i=t.elements,s=e.elements,r=this.elements,o=i[0],a=i[3],c=i[6],l=i[1],u=i[4],h=i[7],d=i[2],f=i[5],p=i[8],_=s[0],g=s[3],m=s[6],M=s[1],v=s[4],x=s[7],w=s[2],E=s[5],b=s[8];return r[0]=o*_+a*M+c*w,r[3]=o*g+a*v+c*E,r[6]=o*m+a*x+c*b,r[1]=l*_+u*M+h*w,r[4]=l*g+u*v+h*E,r[7]=l*m+u*x+h*b,r[2]=d*_+f*M+p*w,r[5]=d*g+f*v+p*E,r[8]=d*m+f*x+p*b,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){const t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],u=t[8];return e*o*u-e*a*l-i*r*u+i*a*c+s*r*l-s*o*c}invert(){const t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],u=t[8],h=u*o-a*l,d=a*c-u*r,f=l*r-o*c,p=e*h+i*d+s*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/p;return t[0]=h*_,t[1]=(s*l-u*i)*_,t[2]=(a*i-s*o)*_,t[3]=d*_,t[4]=(u*e-s*c)*_,t[5]=(s*r-a*e)*_,t[6]=f*_,t[7]=(i*c-l*e)*_,t[8]=(o*e-i*r)*_,this}transpose(){let t;const e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,s,r,o,a){const c=Math.cos(r),l=Math.sin(r);return this.set(i*c,i*l,-i*(c*o+l*a)+o+t,-s*l,s*c,-s*(-l*o+c*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(gc.makeScale(t,e)),this}rotate(t){return this.premultiply(gc.makeRotation(-t)),this}translate(t,e){return this.premultiply(gc.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){const e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){const e=this.elements,i=t.elements;for(let s=0;s<9;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){const i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const gc=new Ot;function rg(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function to(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function sM(){const n=to("canvas");return n.style.display="block",n}const ud={};function Dr(n){n in ud||(ud[n]=!0,console.warn(n))}function rM(n,t,e){return new Promise(function(i,s){function r(){switch(n.clientWaitSync(t,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:s();break;case n.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:i()}}setTimeout(r,e)})}function oM(n){const t=n.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function aM(n){const t=n.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}const Wt={enabled:!0,workingColorSpace:Ve,spaces:{},convert:function(n,t,e){return this.enabled===!1||t===e||!t||!e||(this.spaces[t].transfer===ae&&(n.r=ii(n.r),n.g=ii(n.g),n.b=ii(n.b)),this.spaces[t].primaries!==this.spaces[e].primaries&&(n.applyMatrix3(this.spaces[t].toXYZ),n.applyMatrix3(this.spaces[e].fromXYZ)),this.spaces[e].transfer===ae&&(n.r=Os(n.r),n.g=Os(n.g),n.b=Os(n.b))),n},fromWorkingColorSpace:function(n,t){return this.convert(n,this.workingColorSpace,t)},toWorkingColorSpace:function(n,t){return this.convert(n,t,this.workingColorSpace)},getPrimaries:function(n){return this.spaces[n].primaries},getTransfer:function(n){return n===Qn?tc:this.spaces[n].transfer},getLuminanceCoefficients:function(n,t=this.workingColorSpace){return n.fromArray(this.spaces[t].luminanceCoefficients)},define:function(n){Object.assign(this.spaces,n)},_getMatrix:function(n,t,e){return n.copy(this.spaces[t].toXYZ).multiply(this.spaces[e].fromXYZ)},_getDrawingBufferColorSpace:function(n){return this.spaces[n].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(n=this.workingColorSpace){return this.spaces[n].workingColorSpaceConfig.unpackColorSpace}};function ii(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function Os(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}const hd=[.64,.33,.3,.6,.15,.06],dd=[.2126,.7152,.0722],fd=[.3127,.329],pd=new Ot().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),md=new Ot().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Wt.define({[Ve]:{primaries:hd,whitePoint:fd,transfer:tc,toXYZ:pd,fromXYZ:md,luminanceCoefficients:dd,workingColorSpaceConfig:{unpackColorSpace:Te},outputColorSpaceConfig:{drawingBufferColorSpace:Te}},[Te]:{primaries:hd,whitePoint:fd,transfer:ae,toXYZ:pd,fromXYZ:md,luminanceCoefficients:dd,outputColorSpaceConfig:{drawingBufferColorSpace:Te}}});let is;class cM{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{is===void 0&&(is=to("canvas")),is.width=t.width,is.height=t.height;const i=is.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),e=is}return e.width>2048||e.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),e.toDataURL("image/jpeg",.6)):e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const e=to("canvas");e.width=t.width,e.height=t.height;const i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);const s=i.getImageData(0,0,t.width,t.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=ii(r[o]/255)*255;return i.putImageData(s,0,0),e}else if(t.data){const e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(ii(e[i]/255)*255):e[i]=ii(e[i]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let lM=0;class og{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:lM++}),this.uuid=En(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(_c(s[o].image)):r.push(_c(s[o]))}else r=_c(s);i.url=r}return e||(t.images[this.uuid]=i),i}}function _c(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?cM.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let uM=0;class be extends ir{constructor(t=be.DEFAULT_IMAGE,e=be.DEFAULT_MAPPING,i=yi,s=yi,r=xe,o=Cn,a=ke,c=Nn,l=be.DEFAULT_ANISOTROPY,u=Qn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:uM++}),this.uuid=En(),this.name="",this.source=new og(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new St(0,0),this.repeat=new St(1,1),this.center=new St(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ot,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Ym)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Ke:t.x=t.x-Math.floor(t.x);break;case yi:t.x=t.x<0?0:1;break;case Ta:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Ke:t.y=t.y-Math.floor(t.y);break;case yi:t.y=t.y<0?0:1;break;case Ta:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}be.DEFAULT_IMAGE=null;be.DEFAULT_MAPPING=Ym;be.DEFAULT_ANISOTROPY=1;class Jt{constructor(t=0,e=0,i=0,s=1){Jt.prototype.isVector4=!0,this.x=t,this.y=e,this.z=i,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,s){return this.x=t,this.y=e,this.z=i,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const e=this.x,i=this.y,s=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*s+o[12]*r,this.y=o[1]*e+o[5]*i+o[9]*s+o[13]*r,this.z=o[2]*e+o[6]*i+o[10]*s+o[14]*r,this.w=o[3]*e+o[7]*i+o[11]*s+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,s,r;const c=t.elements,l=c[0],u=c[4],h=c[8],d=c[1],f=c[5],p=c[9],_=c[2],g=c[6],m=c[10];if(Math.abs(u-d)<.01&&Math.abs(h-_)<.01&&Math.abs(p-g)<.01){if(Math.abs(u+d)<.1&&Math.abs(h+_)<.1&&Math.abs(p+g)<.1&&Math.abs(l+f+m-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;const v=(l+1)/2,x=(f+1)/2,w=(m+1)/2,E=(u+d)/4,b=(h+_)/4,C=(p+g)/4;return v>x&&v>w?v<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(v),s=E/i,r=b/i):x>w?x<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(x),i=E/s,r=C/s):w<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(w),i=b/r,s=C/r),this.set(i,s,r,e),this}let M=Math.sqrt((g-p)*(g-p)+(h-_)*(h-_)+(d-u)*(d-u));return Math.abs(M)<.001&&(M=1),this.x=(g-p)/M,this.y=(h-_)/M,this.z=(d-u)/M,this.w=Math.acos((l+f+m-1)/2),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this.w=Math.max(t.w,Math.min(e.w,this.w)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this.w=Math.max(t,Math.min(e,this.w)),this}clampLength(t,e){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class hM extends ir{constructor(t=1,e=1,i={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new Jt(0,0,t,e),this.scissorTest=!1,this.viewport=new Jt(0,0,t,e);const s={width:t,height:e,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:xe,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);const r=new be(s,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);r.flipY=!1,r.generateMipmaps=i.generateMipmaps,r.internalFormat=i.internalFormat,this.textures=[];const o=i.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,e,i=1){if(this.width!==t||this.height!==e||this.depth!==i){this.width=t,this.height=e,this.depth=i;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=i;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let i=0,s=t.textures.length;i<s;i++)this.textures[i]=t.textures[i].clone(),this.textures[i].isRenderTargetTexture=!0;const e=Object.assign({},t.texture.image);return this.texture.source=new og(e),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Ri extends hM{constructor(t=1,e=1,i={}){super(t,e,i),this.isWebGLRenderTarget=!0}}class ag extends be{constructor(t=null,e=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=Pe,this.minFilter=Pe,this.wrapR=yi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class dM extends be{constructor(t=null,e=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=Pe,this.minFilter=Pe,this.wrapR=yi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Li{constructor(t=0,e=0,i=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=s}static slerpFlat(t,e,i,s,r,o,a){let c=i[s+0],l=i[s+1],u=i[s+2],h=i[s+3];const d=r[o+0],f=r[o+1],p=r[o+2],_=r[o+3];if(a===0){t[e+0]=c,t[e+1]=l,t[e+2]=u,t[e+3]=h;return}if(a===1){t[e+0]=d,t[e+1]=f,t[e+2]=p,t[e+3]=_;return}if(h!==_||c!==d||l!==f||u!==p){let g=1-a;const m=c*d+l*f+u*p+h*_,M=m>=0?1:-1,v=1-m*m;if(v>Number.EPSILON){const w=Math.sqrt(v),E=Math.atan2(w,m*M);g=Math.sin(g*E)/w,a=Math.sin(a*E)/w}const x=a*M;if(c=c*g+d*x,l=l*g+f*x,u=u*g+p*x,h=h*g+_*x,g===1-a){const w=1/Math.sqrt(c*c+l*l+u*u+h*h);c*=w,l*=w,u*=w,h*=w}}t[e]=c,t[e+1]=l,t[e+2]=u,t[e+3]=h}static multiplyQuaternionsFlat(t,e,i,s,r,o){const a=i[s],c=i[s+1],l=i[s+2],u=i[s+3],h=r[o],d=r[o+1],f=r[o+2],p=r[o+3];return t[e]=a*p+u*h+c*f-l*d,t[e+1]=c*p+u*d+l*h-a*f,t[e+2]=l*p+u*f+a*d-c*h,t[e+3]=u*p-a*h-c*d-l*f,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,s){return this._x=t,this._y=e,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){const i=t._x,s=t._y,r=t._z,o=t._order,a=Math.cos,c=Math.sin,l=a(i/2),u=a(s/2),h=a(r/2),d=c(i/2),f=c(s/2),p=c(r/2);switch(o){case"XYZ":this._x=d*u*h+l*f*p,this._y=l*f*h-d*u*p,this._z=l*u*p+d*f*h,this._w=l*u*h-d*f*p;break;case"YXZ":this._x=d*u*h+l*f*p,this._y=l*f*h-d*u*p,this._z=l*u*p-d*f*h,this._w=l*u*h+d*f*p;break;case"ZXY":this._x=d*u*h-l*f*p,this._y=l*f*h+d*u*p,this._z=l*u*p+d*f*h,this._w=l*u*h-d*f*p;break;case"ZYX":this._x=d*u*h-l*f*p,this._y=l*f*h+d*u*p,this._z=l*u*p-d*f*h,this._w=l*u*h+d*f*p;break;case"YZX":this._x=d*u*h+l*f*p,this._y=l*f*h+d*u*p,this._z=l*u*p-d*f*h,this._w=l*u*h-d*f*p;break;case"XZY":this._x=d*u*h-l*f*p,this._y=l*f*h-d*u*p,this._z=l*u*p+d*f*h,this._w=l*u*h+d*f*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){const i=e/2,s=Math.sin(i);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){const e=t.elements,i=e[0],s=e[4],r=e[8],o=e[1],a=e[5],c=e[9],l=e[2],u=e[6],h=e[10],d=i+a+h;if(d>0){const f=.5/Math.sqrt(d+1);this._w=.25/f,this._x=(u-c)*f,this._y=(r-l)*f,this._z=(o-s)*f}else if(i>a&&i>h){const f=2*Math.sqrt(1+i-a-h);this._w=(u-c)/f,this._x=.25*f,this._y=(s+o)/f,this._z=(r+l)/f}else if(a>h){const f=2*Math.sqrt(1+a-i-h);this._w=(r-l)/f,this._x=(s+o)/f,this._y=.25*f,this._z=(c+u)/f}else{const f=2*Math.sqrt(1+h-i-a);this._w=(o-s)/f,this._x=(r+l)/f,this._y=(c+u)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Oe(this.dot(t),-1,1)))}rotateTowards(t,e){const i=this.angleTo(t);if(i===0)return this;const s=Math.min(1,e/i);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){const i=t._x,s=t._y,r=t._z,o=t._w,a=e._x,c=e._y,l=e._z,u=e._w;return this._x=i*u+o*a+s*l-r*c,this._y=s*u+o*c+r*a-i*l,this._z=r*u+o*l+i*c-s*a,this._w=o*u-i*a-s*c-r*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);const i=this._x,s=this._y,r=this._z,o=this._w;let a=o*t._w+i*t._x+s*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=i,this._y=s,this._z=r,this;const c=1-a*a;if(c<=Number.EPSILON){const f=1-e;return this._w=f*o+e*this._w,this._x=f*i+e*this._x,this._y=f*s+e*this._y,this._z=f*r+e*this._z,this.normalize(),this}const l=Math.sqrt(c),u=Math.atan2(l,a),h=Math.sin((1-e)*u)/l,d=Math.sin(e*u)/l;return this._w=o*h+this._w*d,this._x=i*h+this._x*d,this._y=s*h+this._y*d,this._z=r*h+this._z*d,this._onChangeCallback(),this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){const t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class P{constructor(t=0,e=0,i=0){P.prototype.isVector3=!0,this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(gd.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(gd.setFromAxisAngle(t,e))}applyMatrix3(t){const e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6]*s,this.y=r[1]*e+r[4]*i+r[7]*s,this.z=r[2]*e+r[5]*i+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const e=this.x,i=this.y,s=this.z,r=t.elements,o=1/(r[3]*e+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*i+r[8]*s+r[12])*o,this.y=(r[1]*e+r[5]*i+r[9]*s+r[13])*o,this.z=(r[2]*e+r[6]*i+r[10]*s+r[14])*o,this}applyQuaternion(t){const e=this.x,i=this.y,s=this.z,r=t.x,o=t.y,a=t.z,c=t.w,l=2*(o*s-a*i),u=2*(a*e-r*s),h=2*(r*i-o*e);return this.x=e+c*l+o*h-a*u,this.y=i+c*u+a*l-r*h,this.z=s+c*h+r*u-o*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*i+r[8]*s,this.y=r[1]*e+r[5]*i+r[9]*s,this.z=r[2]*e+r[6]*i+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this}clampLength(t,e){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){const i=t.x,s=t.y,r=t.z,o=e.x,a=e.y,c=e.z;return this.x=s*c-r*a,this.y=r*o-i*c,this.z=i*a-s*o,this}projectOnVector(t){const e=t.lengthSq();if(e===0)return this.set(0,0,0);const i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return xc.copy(this).projectOnVector(t),this.sub(xc)}reflect(t){return this.sub(xc.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const i=this.dot(t)/e;return Math.acos(Oe(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,i=this.y-t.y,s=this.z-t.z;return e*e+i*i+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){const s=Math.sin(e)*t;return this.x=s*Math.sin(i),this.y=Math.cos(e)*t,this.z=s*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){const e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const xc=new P,gd=new Li;class un{constructor(t=new P(1/0,1/0,1/0),e=new P(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(mn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(mn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){const i=mn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);const i=t.geometry;if(i!==void 0){const r=i.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,mn):mn.fromBufferAttribute(r,o),mn.applyMatrix4(t.matrixWorld),this.expandByPoint(mn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),go.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),go.copy(i.boundingBox)),go.applyMatrix4(t.matrixWorld),this.union(go)}const s=t.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,mn),mn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(pr),_o.subVectors(this.max,pr),ss.subVectors(t.a,pr),rs.subVectors(t.b,pr),os.subVectors(t.c,pr),li.subVectors(rs,ss),ui.subVectors(os,rs),Ni.subVectors(ss,os);let e=[0,-li.z,li.y,0,-ui.z,ui.y,0,-Ni.z,Ni.y,li.z,0,-li.x,ui.z,0,-ui.x,Ni.z,0,-Ni.x,-li.y,li.x,0,-ui.y,ui.x,0,-Ni.y,Ni.x,0];return!Mc(e,ss,rs,os,_o)||(e=[1,0,0,0,1,0,0,0,1],!Mc(e,ss,rs,os,_o))?!1:(xo.crossVectors(li,ui),e=[xo.x,xo.y,xo.z],Mc(e,ss,rs,os,_o))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,mn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(mn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Xn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Xn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Xn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Xn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Xn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Xn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Xn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Xn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Xn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const Xn=[new P,new P,new P,new P,new P,new P,new P,new P],mn=new P,go=new un,ss=new P,rs=new P,os=new P,li=new P,ui=new P,Ni=new P,pr=new P,_o=new P,xo=new P,Ui=new P;function Mc(n,t,e,i,s){for(let r=0,o=n.length-3;r<=o;r+=3){Ui.fromArray(n,r);const a=s.x*Math.abs(Ui.x)+s.y*Math.abs(Ui.y)+s.z*Math.abs(Ui.z),c=t.dot(Ui),l=e.dot(Ui),u=i.dot(Ui);if(Math.max(-Math.max(c,l,u),Math.min(c,l,u))>a)return!1}return!0}const fM=new un,mr=new P,vc=new P;class Hn{constructor(t=new P,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){const i=this.center;e!==void 0?i.copy(e):fM.setFromPoints(t).getCenter(i);let s=0;for(let r=0,o=t.length;r<o;r++)s=Math.max(s,i.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){const i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;mr.subVectors(t,this.center);const e=mr.lengthSq();if(e>this.radius*this.radius){const i=Math.sqrt(e),s=(i-this.radius)*.5;this.center.addScaledVector(mr,s/i),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(vc.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(mr.copy(t.center).add(vc)),this.expandByPoint(mr.copy(t.center).sub(vc))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const Yn=new P,yc=new P,Mo=new P,hi=new P,Sc=new P,vo=new P,Ec=new P;class co{constructor(t=new P,e=new P(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Yn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);const i=e.dot(this.direction);return i<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const e=Yn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Yn.copy(this.origin).addScaledVector(this.direction,e),Yn.distanceToSquared(t))}distanceSqToSegment(t,e,i,s){yc.copy(t).add(e).multiplyScalar(.5),Mo.copy(e).sub(t).normalize(),hi.copy(this.origin).sub(yc);const r=t.distanceTo(e)*.5,o=-this.direction.dot(Mo),a=hi.dot(this.direction),c=-hi.dot(Mo),l=hi.lengthSq(),u=Math.abs(1-o*o);let h,d,f,p;if(u>0)if(h=o*c-a,d=o*a-c,p=r*u,h>=0)if(d>=-p)if(d<=p){const _=1/u;h*=_,d*=_,f=h*(h+o*d+2*a)+d*(o*h+d+2*c)+l}else d=r,h=Math.max(0,-(o*d+a)),f=-h*h+d*(d+2*c)+l;else d=-r,h=Math.max(0,-(o*d+a)),f=-h*h+d*(d+2*c)+l;else d<=-p?(h=Math.max(0,-(-o*r+a)),d=h>0?-r:Math.min(Math.max(-r,-c),r),f=-h*h+d*(d+2*c)+l):d<=p?(h=0,d=Math.min(Math.max(-r,-c),r),f=d*(d+2*c)+l):(h=Math.max(0,-(o*r+a)),d=h>0?r:Math.min(Math.max(-r,-c),r),f=-h*h+d*(d+2*c)+l);else d=o>0?-r:r,h=Math.max(0,-(o*d+a)),f=-h*h+d*(d+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,h),s&&s.copy(yc).addScaledVector(Mo,d),f}intersectSphere(t,e){Yn.subVectors(t.center,this.origin);const i=Yn.dot(this.direction),s=Yn.dot(Yn)-i*i,r=t.radius*t.radius;if(s>r)return null;const o=Math.sqrt(r-s),a=i-o,c=i+o;return c<0?null:a<0?this.at(c,e):this.at(a,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;const i=-(this.origin.dot(t.normal)+t.constant)/e;return i>=0?i:null}intersectPlane(t,e){const i=this.distanceToPlane(t);return i===null?null:this.at(i,e)}intersectsPlane(t){const e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let i,s,r,o,a,c;const l=1/this.direction.x,u=1/this.direction.y,h=1/this.direction.z,d=this.origin;return l>=0?(i=(t.min.x-d.x)*l,s=(t.max.x-d.x)*l):(i=(t.max.x-d.x)*l,s=(t.min.x-d.x)*l),u>=0?(r=(t.min.y-d.y)*u,o=(t.max.y-d.y)*u):(r=(t.max.y-d.y)*u,o=(t.min.y-d.y)*u),i>o||r>s||((r>i||isNaN(i))&&(i=r),(o<s||isNaN(s))&&(s=o),h>=0?(a=(t.min.z-d.z)*h,c=(t.max.z-d.z)*h):(a=(t.max.z-d.z)*h,c=(t.min.z-d.z)*h),i>c||a>s)||((a>i||i!==i)&&(i=a),(c<s||s!==s)&&(s=c),s<0)?null:this.at(i>=0?i:s,e)}intersectsBox(t){return this.intersectBox(t,Yn)!==null}intersectTriangle(t,e,i,s,r){Sc.subVectors(e,t),vo.subVectors(i,t),Ec.crossVectors(Sc,vo);let o=this.direction.dot(Ec),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;hi.subVectors(this.origin,t);const c=a*this.direction.dot(vo.crossVectors(hi,vo));if(c<0)return null;const l=a*this.direction.dot(Sc.cross(hi));if(l<0||c+l>o)return null;const u=-a*hi.dot(Ec);return u<0?null:this.at(u/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class wt{constructor(t,e,i,s,r,o,a,c,l,u,h,d,f,p,_,g){wt.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,o,a,c,l,u,h,d,f,p,_,g)}set(t,e,i,s,r,o,a,c,l,u,h,d,f,p,_,g){const m=this.elements;return m[0]=t,m[4]=e,m[8]=i,m[12]=s,m[1]=r,m[5]=o,m[9]=a,m[13]=c,m[2]=l,m[6]=u,m[10]=h,m[14]=d,m[3]=f,m[7]=p,m[11]=_,m[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new wt().fromArray(this.elements)}copy(t){const e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){const e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){const e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){const e=this.elements,i=t.elements,s=1/as.setFromMatrixColumn(t,0).length(),r=1/as.setFromMatrixColumn(t,1).length(),o=1/as.setFromMatrixColumn(t,2).length();return e[0]=i[0]*s,e[1]=i[1]*s,e[2]=i[2]*s,e[3]=0,e[4]=i[4]*r,e[5]=i[5]*r,e[6]=i[6]*r,e[7]=0,e[8]=i[8]*o,e[9]=i[9]*o,e[10]=i[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){const e=this.elements,i=t.x,s=t.y,r=t.z,o=Math.cos(i),a=Math.sin(i),c=Math.cos(s),l=Math.sin(s),u=Math.cos(r),h=Math.sin(r);if(t.order==="XYZ"){const d=o*u,f=o*h,p=a*u,_=a*h;e[0]=c*u,e[4]=-c*h,e[8]=l,e[1]=f+p*l,e[5]=d-_*l,e[9]=-a*c,e[2]=_-d*l,e[6]=p+f*l,e[10]=o*c}else if(t.order==="YXZ"){const d=c*u,f=c*h,p=l*u,_=l*h;e[0]=d+_*a,e[4]=p*a-f,e[8]=o*l,e[1]=o*h,e[5]=o*u,e[9]=-a,e[2]=f*a-p,e[6]=_+d*a,e[10]=o*c}else if(t.order==="ZXY"){const d=c*u,f=c*h,p=l*u,_=l*h;e[0]=d-_*a,e[4]=-o*h,e[8]=p+f*a,e[1]=f+p*a,e[5]=o*u,e[9]=_-d*a,e[2]=-o*l,e[6]=a,e[10]=o*c}else if(t.order==="ZYX"){const d=o*u,f=o*h,p=a*u,_=a*h;e[0]=c*u,e[4]=p*l-f,e[8]=d*l+_,e[1]=c*h,e[5]=_*l+d,e[9]=f*l-p,e[2]=-l,e[6]=a*c,e[10]=o*c}else if(t.order==="YZX"){const d=o*c,f=o*l,p=a*c,_=a*l;e[0]=c*u,e[4]=_-d*h,e[8]=p*h+f,e[1]=h,e[5]=o*u,e[9]=-a*u,e[2]=-l*u,e[6]=f*h+p,e[10]=d-_*h}else if(t.order==="XZY"){const d=o*c,f=o*l,p=a*c,_=a*l;e[0]=c*u,e[4]=-h,e[8]=l*u,e[1]=d*h+_,e[5]=o*u,e[9]=f*h-p,e[2]=p*h-f,e[6]=a*u,e[10]=_*h+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(pM,t,mM)}lookAt(t,e,i){const s=this.elements;return $e.subVectors(t,e),$e.lengthSq()===0&&($e.z=1),$e.normalize(),di.crossVectors(i,$e),di.lengthSq()===0&&(Math.abs(i.z)===1?$e.x+=1e-4:$e.z+=1e-4,$e.normalize(),di.crossVectors(i,$e)),di.normalize(),yo.crossVectors($e,di),s[0]=di.x,s[4]=yo.x,s[8]=$e.x,s[1]=di.y,s[5]=yo.y,s[9]=$e.y,s[2]=di.z,s[6]=yo.z,s[10]=$e.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const i=t.elements,s=e.elements,r=this.elements,o=i[0],a=i[4],c=i[8],l=i[12],u=i[1],h=i[5],d=i[9],f=i[13],p=i[2],_=i[6],g=i[10],m=i[14],M=i[3],v=i[7],x=i[11],w=i[15],E=s[0],b=s[4],C=s[8],A=s[12],y=s[1],I=s[5],F=s[9],D=s[13],z=s[2],X=s[6],B=s[10],Z=s[14],V=s[3],et=s[7],lt=s[11],_t=s[15];return r[0]=o*E+a*y+c*z+l*V,r[4]=o*b+a*I+c*X+l*et,r[8]=o*C+a*F+c*B+l*lt,r[12]=o*A+a*D+c*Z+l*_t,r[1]=u*E+h*y+d*z+f*V,r[5]=u*b+h*I+d*X+f*et,r[9]=u*C+h*F+d*B+f*lt,r[13]=u*A+h*D+d*Z+f*_t,r[2]=p*E+_*y+g*z+m*V,r[6]=p*b+_*I+g*X+m*et,r[10]=p*C+_*F+g*B+m*lt,r[14]=p*A+_*D+g*Z+m*_t,r[3]=M*E+v*y+x*z+w*V,r[7]=M*b+v*I+x*X+w*et,r[11]=M*C+v*F+x*B+w*lt,r[15]=M*A+v*D+x*Z+w*_t,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){const t=this.elements,e=t[0],i=t[4],s=t[8],r=t[12],o=t[1],a=t[5],c=t[9],l=t[13],u=t[2],h=t[6],d=t[10],f=t[14],p=t[3],_=t[7],g=t[11],m=t[15];return p*(+r*c*h-s*l*h-r*a*d+i*l*d+s*a*f-i*c*f)+_*(+e*c*f-e*l*d+r*o*d-s*o*f+s*l*u-r*c*u)+g*(+e*l*h-e*a*f-r*o*h+i*o*f+r*a*u-i*l*u)+m*(-s*a*u-e*c*h+e*a*d+s*o*h-i*o*d+i*c*u)}transpose(){const t=this.elements;let e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){const s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=i),this}invert(){const t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],u=t[8],h=t[9],d=t[10],f=t[11],p=t[12],_=t[13],g=t[14],m=t[15],M=h*g*l-_*d*l+_*c*f-a*g*f-h*c*m+a*d*m,v=p*d*l-u*g*l-p*c*f+o*g*f+u*c*m-o*d*m,x=u*_*l-p*h*l+p*a*f-o*_*f-u*a*m+o*h*m,w=p*h*c-u*_*c-p*a*d+o*_*d+u*a*g-o*h*g,E=e*M+i*v+s*x+r*w;if(E===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const b=1/E;return t[0]=M*b,t[1]=(_*d*r-h*g*r-_*s*f+i*g*f+h*s*m-i*d*m)*b,t[2]=(a*g*r-_*c*r+_*s*l-i*g*l-a*s*m+i*c*m)*b,t[3]=(h*c*r-a*d*r-h*s*l+i*d*l+a*s*f-i*c*f)*b,t[4]=v*b,t[5]=(u*g*r-p*d*r+p*s*f-e*g*f-u*s*m+e*d*m)*b,t[6]=(p*c*r-o*g*r-p*s*l+e*g*l+o*s*m-e*c*m)*b,t[7]=(o*d*r-u*c*r+u*s*l-e*d*l-o*s*f+e*c*f)*b,t[8]=x*b,t[9]=(p*h*r-u*_*r-p*i*f+e*_*f+u*i*m-e*h*m)*b,t[10]=(o*_*r-p*a*r+p*i*l-e*_*l-o*i*m+e*a*m)*b,t[11]=(u*a*r-o*h*r-u*i*l+e*h*l+o*i*f-e*a*f)*b,t[12]=w*b,t[13]=(u*_*s-p*h*s+p*i*d-e*_*d-u*i*g+e*h*g)*b,t[14]=(p*a*s-o*_*s-p*i*c+e*_*c+o*i*g-e*a*g)*b,t[15]=(o*h*s-u*a*s+u*i*c-e*h*c-o*i*d+e*a*d)*b,this}scale(t){const e=this.elements,i=t.x,s=t.y,r=t.z;return e[0]*=i,e[4]*=s,e[8]*=r,e[1]*=i,e[5]*=s,e[9]*=r,e[2]*=i,e[6]*=s,e[10]*=r,e[3]*=i,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){const t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,s))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){const e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){const e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){const e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){const i=Math.cos(e),s=Math.sin(e),r=1-i,o=t.x,a=t.y,c=t.z,l=r*o,u=r*a;return this.set(l*o+i,l*a-s*c,l*c+s*a,0,l*a+s*c,u*a+i,u*c-s*o,0,l*c-s*a,u*c+s*o,r*c*c+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,s,r,o){return this.set(1,i,r,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,i){const s=this.elements,r=e._x,o=e._y,a=e._z,c=e._w,l=r+r,u=o+o,h=a+a,d=r*l,f=r*u,p=r*h,_=o*u,g=o*h,m=a*h,M=c*l,v=c*u,x=c*h,w=i.x,E=i.y,b=i.z;return s[0]=(1-(_+m))*w,s[1]=(f+x)*w,s[2]=(p-v)*w,s[3]=0,s[4]=(f-x)*E,s[5]=(1-(d+m))*E,s[6]=(g+M)*E,s[7]=0,s[8]=(p+v)*b,s[9]=(g-M)*b,s[10]=(1-(d+_))*b,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,i){const s=this.elements;let r=as.set(s[0],s[1],s[2]).length();const o=as.set(s[4],s[5],s[6]).length(),a=as.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],gn.copy(this);const l=1/r,u=1/o,h=1/a;return gn.elements[0]*=l,gn.elements[1]*=l,gn.elements[2]*=l,gn.elements[4]*=u,gn.elements[5]*=u,gn.elements[6]*=u,gn.elements[8]*=h,gn.elements[9]*=h,gn.elements[10]*=h,e.setFromRotationMatrix(gn),i.x=r,i.y=o,i.z=a,this}makePerspective(t,e,i,s,r,o,a=ti){const c=this.elements,l=2*r/(e-t),u=2*r/(i-s),h=(e+t)/(e-t),d=(i+s)/(i-s);let f,p;if(a===ti)f=-(o+r)/(o-r),p=-2*o*r/(o-r);else if(a===Aa)f=-o/(o-r),p=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=l,c[4]=0,c[8]=h,c[12]=0,c[1]=0,c[5]=u,c[9]=d,c[13]=0,c[2]=0,c[6]=0,c[10]=f,c[14]=p,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,i,s,r,o,a=ti){const c=this.elements,l=1/(e-t),u=1/(i-s),h=1/(o-r),d=(e+t)*l,f=(i+s)*u;let p,_;if(a===ti)p=(o+r)*h,_=-2*h;else if(a===Aa)p=r*h,_=-1*h;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-d,c[1]=0,c[5]=2*u,c[9]=0,c[13]=-f,c[2]=0,c[6]=0,c[10]=_,c[14]=-p,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){const e=this.elements,i=t.elements;for(let s=0;s<16;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){const i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}}const as=new P,gn=new wt,pM=new P(0,0,0),mM=new P(1,1,1),di=new P,yo=new P,$e=new P,_d=new wt,xd=new Li;class Tn{constructor(t=0,e=0,i=0,s=Tn.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,s=this._order){return this._x=t,this._y=e,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){const s=t.elements,r=s[0],o=s[4],a=s[8],c=s[1],l=s[5],u=s[9],h=s[2],d=s[6],f=s[10];switch(e){case"XYZ":this._y=Math.asin(Oe(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Oe(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-h,r),this._z=0);break;case"ZXY":this._x=Math.asin(Oe(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-h,f),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-Oe(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(Oe(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,l),this._y=Math.atan2(-h,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-Oe(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,l),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-u,f),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return _d.makeRotationFromQuaternion(t),this.setFromRotationMatrix(_d,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return xd.setFromEuler(this),this.setFromQuaternion(xd,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Tn.DEFAULT_ORDER="XYZ";class Zu{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let gM=0;const Md=new P,cs=new Li,Kn=new wt,So=new P,gr=new P,_M=new P,xM=new Li,vd=new P(1,0,0),yd=new P(0,1,0),Sd=new P(0,0,1),Ed={type:"added"},MM={type:"removed"},ls={type:"childadded",child:null},Tc={type:"childremoved",child:null};class oe extends ir{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:gM++}),this.uuid=En(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=oe.DEFAULT_UP.clone();const t=new P,e=new Tn,i=new Li,s=new P(1,1,1);function r(){i.setFromEuler(e,!1)}function o(){e.setFromQuaternion(i,void 0,!1)}e._onChange(r),i._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new wt},normalMatrix:{value:new Ot}}),this.matrix=new wt,this.matrixWorld=new wt,this.matrixAutoUpdate=oe.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=oe.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Zu,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return cs.setFromAxisAngle(t,e),this.quaternion.multiply(cs),this}rotateOnWorldAxis(t,e){return cs.setFromAxisAngle(t,e),this.quaternion.premultiply(cs),this}rotateX(t){return this.rotateOnAxis(vd,t)}rotateY(t){return this.rotateOnAxis(yd,t)}rotateZ(t){return this.rotateOnAxis(Sd,t)}translateOnAxis(t,e){return Md.copy(t).applyQuaternion(this.quaternion),this.position.add(Md.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(vd,t)}translateY(t){return this.translateOnAxis(yd,t)}translateZ(t){return this.translateOnAxis(Sd,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Kn.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?So.copy(t):So.set(t,e,i);const s=this.parent;this.updateWorldMatrix(!0,!1),gr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Kn.lookAt(gr,So,this.up):Kn.lookAt(So,gr,this.up),this.quaternion.setFromRotationMatrix(Kn),s&&(Kn.extractRotation(s.matrixWorld),cs.setFromRotationMatrix(Kn),this.quaternion.premultiply(cs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Ed),ls.child=t,this.dispatchEvent(ls),ls.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}const e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(MM),Tc.child=t,this.dispatchEvent(Tc),Tc.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Kn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Kn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Kn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Ed),ls.child=t,this.dispatchEvent(ls),ls.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,s=this.children.length;i<s;i++){const o=this.children[i].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);const s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(gr,t,_M),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(gr,xM,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);const e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverseVisible(t)}traverseAncestors(t){const e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e){const i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){const s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){const e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const c=a.shapes;if(Array.isArray(c))for(let l=0,u=c.length;l<u;l++){const h=c[l];r(t.shapes,h)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(r(t.materials,this.material[c]));s.material=a}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){const c=this.animations[a];s.animations.push(r(t.animations,c))}}if(e){const a=o(t.geometries),c=o(t.materials),l=o(t.textures),u=o(t.images),h=o(t.shapes),d=o(t.skeletons),f=o(t.animations),p=o(t.nodes);a.length>0&&(i.geometries=a),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),u.length>0&&(i.images=u),h.length>0&&(i.shapes=h),d.length>0&&(i.skeletons=d),f.length>0&&(i.animations=f),p.length>0&&(i.nodes=p)}return i.object=s,i;function o(a){const c=[];for(const l in a){const u=a[l];delete u.metadata,c.push(u)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){const s=t.children[i];this.add(s.clone())}return this}}oe.DEFAULT_UP=new P(0,1,0);oe.DEFAULT_MATRIX_AUTO_UPDATE=!0;oe.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const _n=new P,qn=new P,Ac=new P,$n=new P,us=new P,hs=new P,Td=new P,bc=new P,wc=new P,Rc=new P,Cc=new Jt,Ic=new Jt,Pc=new Jt;class on{constructor(t=new P,e=new P,i=new P){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,s){s.subVectors(i,e),_n.subVectors(t,e),s.cross(_n);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,i,s,r){_n.subVectors(s,e),qn.subVectors(i,e),Ac.subVectors(t,e);const o=_n.dot(_n),a=_n.dot(qn),c=_n.dot(Ac),l=qn.dot(qn),u=qn.dot(Ac),h=o*l-a*a;if(h===0)return r.set(0,0,0),null;const d=1/h,f=(l*c-a*u)*d,p=(o*u-a*c)*d;return r.set(1-f-p,p,f)}static containsPoint(t,e,i,s){return this.getBarycoord(t,e,i,s,$n)===null?!1:$n.x>=0&&$n.y>=0&&$n.x+$n.y<=1}static getInterpolation(t,e,i,s,r,o,a,c){return this.getBarycoord(t,e,i,s,$n)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,$n.x),c.addScaledVector(o,$n.y),c.addScaledVector(a,$n.z),c)}static getInterpolatedAttribute(t,e,i,s,r,o){return Cc.setScalar(0),Ic.setScalar(0),Pc.setScalar(0),Cc.fromBufferAttribute(t,e),Ic.fromBufferAttribute(t,i),Pc.fromBufferAttribute(t,s),o.setScalar(0),o.addScaledVector(Cc,r.x),o.addScaledVector(Ic,r.y),o.addScaledVector(Pc,r.z),o}static isFrontFacing(t,e,i,s){return _n.subVectors(i,e),qn.subVectors(t,e),_n.cross(qn).dot(s)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,s){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,i,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return _n.subVectors(this.c,this.b),qn.subVectors(this.a,this.b),_n.cross(qn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return on.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return on.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,s,r){return on.getInterpolation(t,this.a,this.b,this.c,e,i,s,r)}containsPoint(t){return on.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return on.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){const i=this.a,s=this.b,r=this.c;let o,a;us.subVectors(s,i),hs.subVectors(r,i),bc.subVectors(t,i);const c=us.dot(bc),l=hs.dot(bc);if(c<=0&&l<=0)return e.copy(i);wc.subVectors(t,s);const u=us.dot(wc),h=hs.dot(wc);if(u>=0&&h<=u)return e.copy(s);const d=c*h-u*l;if(d<=0&&c>=0&&u<=0)return o=c/(c-u),e.copy(i).addScaledVector(us,o);Rc.subVectors(t,r);const f=us.dot(Rc),p=hs.dot(Rc);if(p>=0&&f<=p)return e.copy(r);const _=f*l-c*p;if(_<=0&&l>=0&&p<=0)return a=l/(l-p),e.copy(i).addScaledVector(hs,a);const g=u*p-f*h;if(g<=0&&h-u>=0&&f-p>=0)return Td.subVectors(r,s),a=(h-u)/(h-u+(f-p)),e.copy(s).addScaledVector(Td,a);const m=1/(g+_+d);return o=_*m,a=d*m,e.copy(i).addScaledVector(us,o).addScaledVector(hs,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const cg={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},fi={h:0,s:0,l:0},Eo={h:0,s:0,l:0};function Lc(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}class xt{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){const s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Te){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Wt.toWorkingColorSpace(this,e),this}setRGB(t,e,i,s=Wt.workingColorSpace){return this.r=t,this.g=e,this.b=i,Wt.toWorkingColorSpace(this,s),this}setHSL(t,e,i,s=Wt.workingColorSpace){if(t=$u(t,1),e=Oe(e,0,1),i=Oe(i,0,1),e===0)this.r=this.g=this.b=i;else{const r=i<=.5?i*(1+e):i+e-i*e,o=2*i-r;this.r=Lc(o,r,t+1/3),this.g=Lc(o,r,t),this.b=Lc(o,r,t-1/3)}return Wt.toWorkingColorSpace(this,s),this}setStyle(t,e=Te){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r;const o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){const r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Te){const i=cg[t.toLowerCase()];return i!==void 0?this.setHex(i,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=ii(t.r),this.g=ii(t.g),this.b=ii(t.b),this}copyLinearToSRGB(t){return this.r=Os(t.r),this.g=Os(t.g),this.b=Os(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Te){return Wt.fromWorkingColorSpace(Ue.copy(this),t),Math.round(Oe(Ue.r*255,0,255))*65536+Math.round(Oe(Ue.g*255,0,255))*256+Math.round(Oe(Ue.b*255,0,255))}getHexString(t=Te){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Wt.workingColorSpace){Wt.fromWorkingColorSpace(Ue.copy(this),e);const i=Ue.r,s=Ue.g,r=Ue.b,o=Math.max(i,s,r),a=Math.min(i,s,r);let c,l;const u=(a+o)/2;if(a===o)c=0,l=0;else{const h=o-a;switch(l=u<=.5?h/(o+a):h/(2-o-a),o){case i:c=(s-r)/h+(s<r?6:0);break;case s:c=(r-i)/h+2;break;case r:c=(i-s)/h+4;break}c/=6}return t.h=c,t.s=l,t.l=u,t}getRGB(t,e=Wt.workingColorSpace){return Wt.fromWorkingColorSpace(Ue.copy(this),e),t.r=Ue.r,t.g=Ue.g,t.b=Ue.b,t}getStyle(t=Te){Wt.fromWorkingColorSpace(Ue.copy(this),t);const e=Ue.r,i=Ue.g,s=Ue.b;return t!==Te?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(t,e,i){return this.getHSL(fi),this.setHSL(fi.h+t,fi.s+e,fi.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(fi),t.getHSL(Eo);const i=Gr(fi.h,Eo.h,e),s=Gr(fi.s,Eo.s,e),r=Gr(fi.l,Eo.l,e);return this.setHSL(i,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const e=this.r,i=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*i+r[6]*s,this.g=r[1]*e+r[4]*i+r[7]*s,this.b=r[2]*e+r[5]*i+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Ue=new xt;xt.NAMES=cg;let vM=0;class an extends ir{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:vM++}),this.uuid=En(),this.name="",this.blending=Ns,this.side=si,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Tl,this.blendDst=Al,this.blendEquation=Yi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new xt(0,0,0),this.blendAlpha=0,this.depthFunc=Hs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=ad,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ns,this.stencilZFail=ns,this.stencilZPass=ns,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const e in t){const i=t[e];if(i===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}const s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[e]=i}}toJSON(t){const e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});const i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==Ns&&(i.blending=this.blending),this.side!==si&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==Tl&&(i.blendSrc=this.blendSrc),this.blendDst!==Al&&(i.blendDst=this.blendDst),this.blendEquation!==Yi&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==Hs&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==ad&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==ns&&(i.stencilFail=this.stencilFail),this.stencilZFail!==ns&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==ns&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){const o=[];for(const a in r){const c=r[a];delete c.metadata,o.push(c)}return o}if(e){const r=s(t.textures),o=s(t.images);r.length>0&&(i.textures=r),o.length>0&&(i.images=o)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const e=t.clippingPlanes;let i=null;if(e!==null){const s=e.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=e[r].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Be extends an{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new xt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Tn,this.combine=Hu,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const Se=new P,To=new St;class $t{constructor(t,e,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=cu,this.updateRanges=[],this.gpuType=yn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[i+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)To.fromBufferAttribute(this,e),To.applyMatrix3(t),this.setXY(e,To.x,To.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)Se.fromBufferAttribute(this,e),Se.applyMatrix3(t),this.setXYZ(e,Se.x,Se.y,Se.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)Se.fromBufferAttribute(this,e),Se.applyMatrix4(t),this.setXYZ(e,Se.x,Se.y,Se.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)Se.fromBufferAttribute(this,e),Se.applyNormalMatrix(t),this.setXYZ(e,Se.x,Se.y,Se.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)Se.fromBufferAttribute(this,e),Se.transformDirection(t),this.setXYZ(e,Se.x,Se.y,Se.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=vn(i,this.array)),i}setComponent(t,e,i){return this.normalized&&(i=ie(i,this.array)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=vn(e,this.array)),e}setX(t,e){return this.normalized&&(e=ie(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=vn(e,this.array)),e}setY(t,e){return this.normalized&&(e=ie(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=vn(e,this.array)),e}setZ(t,e){return this.normalized&&(e=ie(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=vn(e,this.array)),e}setW(t,e){return this.normalized&&(e=ie(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=ie(e,this.array),i=ie(i,this.array)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,s){return t*=this.itemSize,this.normalized&&(e=ie(e,this.array),i=ie(i,this.array),s=ie(s,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this}setXYZW(t,e,i,s,r){return t*=this.itemSize,this.normalized&&(e=ie(e,this.array),i=ie(i,this.array),s=ie(s,this.array),r=ie(r,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==cu&&(t.usage=this.usage),t}}class lg extends $t{constructor(t,e,i){super(new Uint16Array(t),e,i)}}class ug extends $t{constructor(t,e,i){super(new Uint32Array(t),e,i)}}class Zt extends $t{constructor(t,e,i){super(new Float32Array(t),e,i)}}let yM=0;const nn=new wt,Dc=new oe,ds=new P,Ze=new un,_r=new un,Ie=new P;class he extends ir{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:yM++}),this.uuid=En(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(rg(t)?ug:lg)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){const e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);const i=this.attributes.normal;if(i!==void 0){const r=new Ot().getNormalMatrix(t);i.applyNormalMatrix(r),i.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return nn.makeRotationFromQuaternion(t),this.applyMatrix4(nn),this}rotateX(t){return nn.makeRotationX(t),this.applyMatrix4(nn),this}rotateY(t){return nn.makeRotationY(t),this.applyMatrix4(nn),this}rotateZ(t){return nn.makeRotationZ(t),this.applyMatrix4(nn),this}translate(t,e,i){return nn.makeTranslation(t,e,i),this.applyMatrix4(nn),this}scale(t,e,i){return nn.makeScale(t,e,i),this.applyMatrix4(nn),this}lookAt(t){return Dc.lookAt(t),Dc.updateMatrix(),this.applyMatrix4(Dc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ds).negate(),this.translate(ds.x,ds.y,ds.z),this}setFromPoints(t){const e=this.getAttribute("position");if(e===void 0){const i=[];for(let s=0,r=t.length;s<r;s++){const o=t[s];i.push(o.x,o.y,o.z||0)}this.setAttribute("position",new Zt(i,3))}else{for(let i=0,s=e.count;i<s;i++){const r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new un);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new P(-1/0,-1/0,-1/0),new P(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,s=e.length;i<s;i++){const r=e[i];Ze.setFromBufferAttribute(r),this.morphTargetsRelative?(Ie.addVectors(this.boundingBox.min,Ze.min),this.boundingBox.expandByPoint(Ie),Ie.addVectors(this.boundingBox.max,Ze.max),this.boundingBox.expandByPoint(Ie)):(this.boundingBox.expandByPoint(Ze.min),this.boundingBox.expandByPoint(Ze.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Hn);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new P,1/0);return}if(t){const i=this.boundingSphere.center;if(Ze.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){const a=e[r];_r.setFromBufferAttribute(a),this.morphTargetsRelative?(Ie.addVectors(Ze.min,_r.min),Ze.expandByPoint(Ie),Ie.addVectors(Ze.max,_r.max),Ze.expandByPoint(Ie)):(Ze.expandByPoint(_r.min),Ze.expandByPoint(_r.max))}Ze.getCenter(i);let s=0;for(let r=0,o=t.count;r<o;r++)Ie.fromBufferAttribute(t,r),s=Math.max(s,i.distanceToSquared(Ie));if(e)for(let r=0,o=e.length;r<o;r++){const a=e[r],c=this.morphTargetsRelative;for(let l=0,u=a.count;l<u;l++)Ie.fromBufferAttribute(a,l),c&&(ds.fromBufferAttribute(t,l),Ie.add(ds)),s=Math.max(s,i.distanceToSquared(Ie))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const i=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new $t(new Float32Array(4*i.count),4));const o=this.getAttribute("tangent"),a=[],c=[];for(let C=0;C<i.count;C++)a[C]=new P,c[C]=new P;const l=new P,u=new P,h=new P,d=new St,f=new St,p=new St,_=new P,g=new P;function m(C,A,y){l.fromBufferAttribute(i,C),u.fromBufferAttribute(i,A),h.fromBufferAttribute(i,y),d.fromBufferAttribute(r,C),f.fromBufferAttribute(r,A),p.fromBufferAttribute(r,y),u.sub(l),h.sub(l),f.sub(d),p.sub(d);const I=1/(f.x*p.y-p.x*f.y);isFinite(I)&&(_.copy(u).multiplyScalar(p.y).addScaledVector(h,-f.y).multiplyScalar(I),g.copy(h).multiplyScalar(f.x).addScaledVector(u,-p.x).multiplyScalar(I),a[C].add(_),a[A].add(_),a[y].add(_),c[C].add(g),c[A].add(g),c[y].add(g))}let M=this.groups;M.length===0&&(M=[{start:0,count:t.count}]);for(let C=0,A=M.length;C<A;++C){const y=M[C],I=y.start,F=y.count;for(let D=I,z=I+F;D<z;D+=3)m(t.getX(D+0),t.getX(D+1),t.getX(D+2))}const v=new P,x=new P,w=new P,E=new P;function b(C){w.fromBufferAttribute(s,C),E.copy(w);const A=a[C];v.copy(A),v.sub(w.multiplyScalar(w.dot(A))).normalize(),x.crossVectors(E,A);const I=x.dot(c[C])<0?-1:1;o.setXYZW(C,v.x,v.y,v.z,I)}for(let C=0,A=M.length;C<A;++C){const y=M[C],I=y.start,F=y.count;for(let D=I,z=I+F;D<z;D+=3)b(t.getX(D+0)),b(t.getX(D+1)),b(t.getX(D+2))}}computeVertexNormals(){const t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new $t(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let d=0,f=i.count;d<f;d++)i.setXYZ(d,0,0,0);const s=new P,r=new P,o=new P,a=new P,c=new P,l=new P,u=new P,h=new P;if(t)for(let d=0,f=t.count;d<f;d+=3){const p=t.getX(d+0),_=t.getX(d+1),g=t.getX(d+2);s.fromBufferAttribute(e,p),r.fromBufferAttribute(e,_),o.fromBufferAttribute(e,g),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),a.fromBufferAttribute(i,p),c.fromBufferAttribute(i,_),l.fromBufferAttribute(i,g),a.add(u),c.add(u),l.add(u),i.setXYZ(p,a.x,a.y,a.z),i.setXYZ(_,c.x,c.y,c.z),i.setXYZ(g,l.x,l.y,l.z)}else for(let d=0,f=e.count;d<f;d+=3)s.fromBufferAttribute(e,d+0),r.fromBufferAttribute(e,d+1),o.fromBufferAttribute(e,d+2),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),i.setXYZ(d+0,u.x,u.y,u.z),i.setXYZ(d+1,u.x,u.y,u.z),i.setXYZ(d+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)Ie.fromBufferAttribute(t,e),Ie.normalize(),t.setXYZ(e,Ie.x,Ie.y,Ie.z)}toNonIndexed(){function t(a,c){const l=a.array,u=a.itemSize,h=a.normalized,d=new l.constructor(c.length*u);let f=0,p=0;for(let _=0,g=c.length;_<g;_++){a.isInterleavedBufferAttribute?f=c[_]*a.data.stride+a.offset:f=c[_]*u;for(let m=0;m<u;m++)d[p++]=l[f++]}return new $t(d,u,h)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const e=new he,i=this.index.array,s=this.attributes;for(const a in s){const c=s[a],l=t(c,i);e.setAttribute(a,l)}const r=this.morphAttributes;for(const a in r){const c=[],l=r[a];for(let u=0,h=l.length;u<h;u++){const d=l[u],f=t(d,i);c.push(f)}e.morphAttributes[a]=c}e.morphTargetsRelative=this.morphTargetsRelative;const o=this.groups;for(let a=0,c=o.length;a<c;a++){const l=o[a];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const c=this.parameters;for(const l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};const e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});const i=this.attributes;for(const c in i){const l=i[c];t.data.attributes[c]=l.toJSON(t.data)}const s={};let r=!1;for(const c in this.morphAttributes){const l=this.morphAttributes[c],u=[];for(let h=0,d=l.length;h<d;h++){const f=l[h];u.push(f.toJSON(t.data))}u.length>0&&(s[c]=u,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);const o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));const a=this.boundingSphere;return a!==null&&(t.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const e={};this.name=t.name;const i=t.index;i!==null&&this.setIndex(i.clone(e));const s=t.attributes;for(const l in s){const u=s[l];this.setAttribute(l,u.clone(e))}const r=t.morphAttributes;for(const l in r){const u=[],h=r[l];for(let d=0,f=h.length;d<f;d++)u.push(h[d].clone(e));this.morphAttributes[l]=u}this.morphTargetsRelative=t.morphTargetsRelative;const o=t.groups;for(let l=0,u=o.length;l<u;l++){const h=o[l];this.addGroup(h.start,h.count,h.materialIndex)}const a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());const c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const Ad=new wt,Oi=new co,Ao=new Hn,bd=new P,bo=new P,wo=new P,Ro=new P,Nc=new P,Co=new P,wd=new P,Io=new P;class Lt extends oe{constructor(t=new he,e=new Be){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){const s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){const a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){const i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,o=i.morphTargetsRelative;e.fromBufferAttribute(s,t);const a=this.morphTargetInfluences;if(r&&a){Co.set(0,0,0);for(let c=0,l=r.length;c<l;c++){const u=a[c],h=r[c];u!==0&&(Nc.fromBufferAttribute(h,t),o?Co.addScaledVector(Nc,u):Co.addScaledVector(Nc.sub(e),u))}e.add(Co)}return e}raycast(t,e){const i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Ao.copy(i.boundingSphere),Ao.applyMatrix4(r),Oi.copy(t.ray).recast(t.near),!(Ao.containsPoint(Oi.origin)===!1&&(Oi.intersectSphere(Ao,bd)===null||Oi.origin.distanceToSquared(bd)>(t.far-t.near)**2))&&(Ad.copy(r).invert(),Oi.copy(t.ray).applyMatrix4(Ad),!(i.boundingBox!==null&&Oi.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,e,Oi)))}_computeIntersections(t,e,i){let s;const r=this.geometry,o=this.material,a=r.index,c=r.attributes.position,l=r.attributes.uv,u=r.attributes.uv1,h=r.attributes.normal,d=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let p=0,_=d.length;p<_;p++){const g=d[p],m=o[g.materialIndex],M=Math.max(g.start,f.start),v=Math.min(a.count,Math.min(g.start+g.count,f.start+f.count));for(let x=M,w=v;x<w;x+=3){const E=a.getX(x),b=a.getX(x+1),C=a.getX(x+2);s=Po(this,m,t,i,l,u,h,E,b,C),s&&(s.faceIndex=Math.floor(x/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{const p=Math.max(0,f.start),_=Math.min(a.count,f.start+f.count);for(let g=p,m=_;g<m;g+=3){const M=a.getX(g),v=a.getX(g+1),x=a.getX(g+2);s=Po(this,o,t,i,l,u,h,M,v,x),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}else if(c!==void 0)if(Array.isArray(o))for(let p=0,_=d.length;p<_;p++){const g=d[p],m=o[g.materialIndex],M=Math.max(g.start,f.start),v=Math.min(c.count,Math.min(g.start+g.count,f.start+f.count));for(let x=M,w=v;x<w;x+=3){const E=x,b=x+1,C=x+2;s=Po(this,m,t,i,l,u,h,E,b,C),s&&(s.faceIndex=Math.floor(x/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{const p=Math.max(0,f.start),_=Math.min(c.count,f.start+f.count);for(let g=p,m=_;g<m;g+=3){const M=g,v=g+1,x=g+2;s=Po(this,o,t,i,l,u,h,M,v,x),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}}}function SM(n,t,e,i,s,r,o,a){let c;if(t.side===Ge?c=i.intersectTriangle(o,r,s,!0,a):c=i.intersectTriangle(s,r,o,t.side===si,a),c===null)return null;Io.copy(a),Io.applyMatrix4(n.matrixWorld);const l=e.ray.origin.distanceTo(Io);return l<e.near||l>e.far?null:{distance:l,point:Io.clone(),object:n}}function Po(n,t,e,i,s,r,o,a,c,l){n.getVertexPosition(a,bo),n.getVertexPosition(c,wo),n.getVertexPosition(l,Ro);const u=SM(n,t,e,i,bo,wo,Ro,wd);if(u){const h=new P;on.getBarycoord(wd,bo,wo,Ro,h),s&&(u.uv=on.getInterpolatedAttribute(s,a,c,l,h,new St)),r&&(u.uv1=on.getInterpolatedAttribute(r,a,c,l,h,new St)),o&&(u.normal=on.getInterpolatedAttribute(o,a,c,l,h,new P),u.normal.dot(i.direction)>0&&u.normal.multiplyScalar(-1));const d={a,b:c,c:l,normal:new P,materialIndex:0};on.getNormal(bo,wo,Ro,d.normal),u.face=d,u.barycoord=h}return u}class Ji extends he{constructor(t=1,e=1,i=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:i,widthSegments:s,heightSegments:r,depthSegments:o};const a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);const c=[],l=[],u=[],h=[];let d=0,f=0;p("z","y","x",-1,-1,i,e,t,o,r,0),p("z","y","x",1,-1,i,e,-t,o,r,1),p("x","z","y",1,1,t,i,e,s,o,2),p("x","z","y",1,-1,t,i,-e,s,o,3),p("x","y","z",1,-1,t,e,i,s,r,4),p("x","y","z",-1,-1,t,e,-i,s,r,5),this.setIndex(c),this.setAttribute("position",new Zt(l,3)),this.setAttribute("normal",new Zt(u,3)),this.setAttribute("uv",new Zt(h,2));function p(_,g,m,M,v,x,w,E,b,C,A){const y=x/b,I=w/C,F=x/2,D=w/2,z=E/2,X=b+1,B=C+1;let Z=0,V=0;const et=new P;for(let lt=0;lt<B;lt++){const _t=lt*I-D;for(let Dt=0;Dt<X;Dt++){const zt=Dt*y-F;et[_]=zt*M,et[g]=_t*v,et[m]=z,l.push(et.x,et.y,et.z),et[_]=0,et[g]=0,et[m]=E>0?1:-1,u.push(et.x,et.y,et.z),h.push(Dt/b),h.push(1-lt/C),Z+=1}}for(let lt=0;lt<C;lt++)for(let _t=0;_t<b;_t++){const Dt=d+_t+X*lt,zt=d+_t+X*(lt+1),Y=d+(_t+1)+X*(lt+1),Q=d+(_t+1)+X*lt;c.push(Dt,zt,Q),c.push(zt,Y,Q),V+=6}a.addGroup(f,V,A),f+=V,d+=Z}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ji(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function Ys(n){const t={};for(const e in n){t[e]={};for(const i in n[e]){const s=n[e][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=s.clone():Array.isArray(s)?t[e][i]=s.slice():t[e][i]=s}}return t}function ze(n){const t={};for(let e=0;e<n.length;e++){const i=Ys(n[e]);for(const s in i)t[s]=i[s]}return t}function EM(n){const t=[];for(let e=0;e<n.length;e++)t.push(n[e].clone());return t}function hg(n){const t=n.getRenderTarget();return t===null?n.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Wt.workingColorSpace}const TM={clone:Ys,merge:ze};var AM=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,bM=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class An extends an{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=AM,this.fragmentShader=bM,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Ys(t.uniforms),this.uniformsGroups=EM(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(const s in this.uniforms){const o=this.uniforms[s].value;o&&o.isTexture?e.uniforms[s]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[s]={type:"m4",value:o.toArray()}:e.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;const i={};for(const s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(e.extensions=i),e}}class dg extends oe{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new wt,this.projectionMatrix=new wt,this.projectionMatrixInverse=new wt,this.coordinateSystem=ti}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const pi=new P,Rd=new St,Cd=new St;class Fe extends dg{constructor(t=50,e=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const e=.5*this.getFilmHeight()/t;this.fov=Xs*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(zr*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Xs*2*Math.atan(Math.tan(zr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,i){pi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(pi.x,pi.y).multiplyScalar(-t/pi.z),pi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(pi.x,pi.y).multiplyScalar(-t/pi.z)}getViewSize(t,e){return this.getViewBounds(t,Rd,Cd),e.subVectors(Cd,Rd)}setViewOffset(t,e,i,s,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let e=t*Math.tan(zr*.5*this.fov)/this.zoom,i=2*e,s=this.aspect*i,r=-.5*s;const o=this.view;if(this.view!==null&&this.view.enabled){const c=o.fullWidth,l=o.fullHeight;r+=o.offsetX*s/c,e-=o.offsetY*i/l,s*=o.width/c,i*=o.height/l}const a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-i,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}}const fs=-90,ps=1;class wM extends oe{constructor(t,e,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new Fe(fs,ps,t,e);s.layers=this.layers,this.add(s);const r=new Fe(fs,ps,t,e);r.layers=this.layers,this.add(r);const o=new Fe(fs,ps,t,e);o.layers=this.layers,this.add(o);const a=new Fe(fs,ps,t,e);a.layers=this.layers,this.add(a);const c=new Fe(fs,ps,t,e);c.layers=this.layers,this.add(c);const l=new Fe(fs,ps,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){const t=this.coordinateSystem,e=this.children.concat(),[i,s,r,o,a,c]=e;for(const l of e)this.remove(l);if(t===ti)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===Aa)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();const{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[r,o,a,c,l,u]=this.children,h=t.getRenderTarget(),d=t.getActiveCubeFace(),f=t.getActiveMipmapLevel(),p=t.xr.enabled;t.xr.enabled=!1;const _=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,s),t.render(e,r),t.setRenderTarget(i,1,s),t.render(e,o),t.setRenderTarget(i,2,s),t.render(e,a),t.setRenderTarget(i,3,s),t.render(e,c),t.setRenderTarget(i,4,s),t.render(e,l),i.texture.generateMipmaps=_,t.setRenderTarget(i,5,s),t.render(e,u),t.setRenderTarget(h,d,f),t.xr.enabled=p,i.texture.needsPMREMUpdate=!0}}class fg extends be{constructor(t,e,i,s,r,o,a,c,l,u){t=t!==void 0?t:[],e=e!==void 0?e:zs,super(t,e,i,s,r,o,a,c,l,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class RM extends Ri{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;const i={width:t,height:t,depth:1},s=[i,i,i,i,i,i];this.texture=new fg(s,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:xe}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;const i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new Ji(5,5,5),r=new An({name:"CubemapFromEquirect",uniforms:Ys(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:Ge,blending:Ai});r.uniforms.tEquirect.value=e;const o=new Lt(s,r),a=e.minFilter;return e.minFilter===Cn&&(e.minFilter=xe),new wM(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e,i,s){const r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,i,s);t.setRenderTarget(r)}}const Uc=new P,CM=new P,IM=new Ot;class Wi{constructor(t=new P(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,i,s){return this.normal.set(t,e,i),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,i){const s=Uc.subVectors(i,e).cross(CM.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){const i=t.delta(Uc),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;const r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(i,r)}intersectsLine(t){const e=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return e<0&&i>0||i<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){const i=e||IM.getNormalMatrix(t),s=this.coplanarPoint(Uc).applyMatrix4(t),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Fi=new Hn,Lo=new P;class ju{constructor(t=new Wi,e=new Wi,i=new Wi,s=new Wi,r=new Wi,o=new Wi){this.planes=[t,e,i,s,r,o]}set(t,e,i,s,r,o){const a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(i),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(t){const e=this.planes;for(let i=0;i<6;i++)e[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,e=ti){const i=this.planes,s=t.elements,r=s[0],o=s[1],a=s[2],c=s[3],l=s[4],u=s[5],h=s[6],d=s[7],f=s[8],p=s[9],_=s[10],g=s[11],m=s[12],M=s[13],v=s[14],x=s[15];if(i[0].setComponents(c-r,d-l,g-f,x-m).normalize(),i[1].setComponents(c+r,d+l,g+f,x+m).normalize(),i[2].setComponents(c+o,d+u,g+p,x+M).normalize(),i[3].setComponents(c-o,d-u,g-p,x-M).normalize(),i[4].setComponents(c-a,d-h,g-_,x-v).normalize(),e===ti)i[5].setComponents(c+a,d+h,g+_,x+v).normalize();else if(e===Aa)i[5].setComponents(a,h,_,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Fi.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Fi.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Fi)}intersectsSprite(t){return Fi.center.set(0,0,0),Fi.radius=.7071067811865476,Fi.applyMatrix4(t.matrixWorld),this.intersectsSphere(Fi)}intersectsSphere(t){const e=this.planes,i=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(t){const e=this.planes;for(let i=0;i<6;i++){const s=e[i];if(Lo.x=s.normal.x>0?t.max.x:t.min.x,Lo.y=s.normal.y>0?t.max.y:t.min.y,Lo.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(Lo)<0)return!1}return!0}containsPoint(t){const e=this.planes;for(let i=0;i<6;i++)if(e[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function pg(){let n=null,t=!1,e=null,i=null;function s(r,o){e(r,o),i=n.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(i=n.requestAnimationFrame(s),t=!0)},stop:function(){n.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){n=r}}}function PM(n){const t=new WeakMap;function e(a,c){const l=a.array,u=a.usage,h=l.byteLength,d=n.createBuffer();n.bindBuffer(c,d),n.bufferData(c,l,u),a.onUploadCallback();let f;if(l instanceof Float32Array)f=n.FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?f=n.HALF_FLOAT:f=n.UNSIGNED_SHORT;else if(l instanceof Int16Array)f=n.SHORT;else if(l instanceof Uint32Array)f=n.UNSIGNED_INT;else if(l instanceof Int32Array)f=n.INT;else if(l instanceof Int8Array)f=n.BYTE;else if(l instanceof Uint8Array)f=n.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)f=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:d,type:f,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:h}}function i(a,c,l){const u=c.array,h=c.updateRanges;if(n.bindBuffer(l,a),h.length===0)n.bufferSubData(l,0,u);else{h.sort((f,p)=>f.start-p.start);let d=0;for(let f=1;f<h.length;f++){const p=h[d],_=h[f];_.start<=p.start+p.count+1?p.count=Math.max(p.count,_.start+_.count-p.start):(++d,h[d]=_)}h.length=d+1;for(let f=0,p=h.length;f<p;f++){const _=h[f];n.bufferSubData(l,_.start*u.BYTES_PER_ELEMENT,u,_.start,_.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);const c=t.get(a);c&&(n.deleteBuffer(c.buffer),t.delete(a))}function o(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const u=t.get(a);(!u||u.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const l=t.get(a);if(l===void 0)t.set(a,e(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(l.buffer,a,c),l.version=a.version}}return{get:s,remove:r,update:o}}class sr extends he{constructor(t=1,e=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:i,heightSegments:s};const r=t/2,o=e/2,a=Math.floor(i),c=Math.floor(s),l=a+1,u=c+1,h=t/a,d=e/c,f=[],p=[],_=[],g=[];for(let m=0;m<u;m++){const M=m*d-o;for(let v=0;v<l;v++){const x=v*h-r;p.push(x,-M,0),_.push(0,0,1),g.push(v/a),g.push(1-m/c)}}for(let m=0;m<c;m++)for(let M=0;M<a;M++){const v=M+l*m,x=M+l*(m+1),w=M+1+l*(m+1),E=M+1+l*m;f.push(v,x,E),f.push(x,w,E)}this.setIndex(f),this.setAttribute("position",new Zt(p,3)),this.setAttribute("normal",new Zt(_,3)),this.setAttribute("uv",new Zt(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new sr(t.width,t.height,t.widthSegments,t.heightSegments)}}var LM=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,DM=`#ifdef USE_ALPHAHASH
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
#endif`,NM=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,UM=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,OM=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,FM=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,kM=`#ifdef USE_AOMAP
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
#endif`,BM=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,HM=`#ifdef USE_BATCHING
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
#endif`,zM=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,GM=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,VM=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,WM=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,XM=`#ifdef USE_IRIDESCENCE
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
#endif`,YM=`#ifdef USE_BUMPMAP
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
#endif`,KM=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,qM=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,$M=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,ZM=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,jM=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,JM=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,QM=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,t1=`#if defined( USE_COLOR_ALPHA )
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
#endif`,e1=`#define PI 3.141592653589793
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
} // validated`,n1=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,i1=`vec3 transformedNormal = objectNormal;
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
#endif`,s1=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,r1=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,o1=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,a1=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,c1="gl_FragColor = linearToOutputTexel( gl_FragColor );",l1=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,u1=`#ifdef USE_ENVMAP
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
#endif`,h1=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,d1=`#ifdef USE_ENVMAP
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
#endif`,f1=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,p1=`#ifdef USE_ENVMAP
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
#endif`,m1=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,g1=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,_1=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,x1=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,M1=`#ifdef USE_GRADIENTMAP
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
}`,v1=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,y1=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,S1=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,E1=`uniform bool receiveShadow;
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
#endif`,T1=`#ifdef USE_ENVMAP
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
#endif`,A1=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,b1=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,w1=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,R1=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,C1=`PhysicalMaterial material;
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
#endif`,I1=`struct PhysicalMaterial {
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
}`,P1=`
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
#endif`,L1=`#if defined( RE_IndirectDiffuse )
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
#endif`,D1=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,N1=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,U1=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,O1=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,F1=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,k1=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,B1=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,H1=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,z1=`#if defined( USE_POINTS_UV )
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
#endif`,G1=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,V1=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,W1=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,X1=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Y1=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,K1=`#ifdef USE_MORPHTARGETS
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
#endif`,q1=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,$1=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Z1=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,j1=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,J1=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Q1=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,tv=`#ifdef USE_NORMALMAP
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
#endif`,ev=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,nv=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,iv=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,sv=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,rv=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,ov=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,av=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,cv=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,lv=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,uv=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,hv=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,dv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,fv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,pv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,mv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,gv=`float getShadowMask() {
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
}`,_v=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,xv=`#ifdef USE_SKINNING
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
#endif`,Mv=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,vv=`#ifdef USE_SKINNING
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
#endif`,yv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Sv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Ev=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Tv=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Av=`#ifdef USE_TRANSMISSION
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
#endif`,bv=`#ifdef USE_TRANSMISSION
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
#endif`,wv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Rv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Cv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Iv=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const Pv=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Lv=`uniform sampler2D t2D;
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
}`,Dv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Nv=`#ifdef ENVMAP_TYPE_CUBE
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
}`,Uv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ov=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Fv=`#include <common>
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
}`,kv=`#if DEPTH_PACKING == 3200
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
}`,Bv=`#define DISTANCE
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
}`,Hv=`#define DISTANCE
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
}`,zv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Gv=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Vv=`uniform float scale;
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
}`,Wv=`uniform vec3 diffuse;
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
}`,Xv=`#include <common>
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
}`,Yv=`uniform vec3 diffuse;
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
}`,Kv=`#define LAMBERT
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
}`,qv=`#define LAMBERT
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
}`,$v=`#define MATCAP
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
}`,Zv=`#define MATCAP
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
}`,jv=`#define NORMAL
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
}`,Jv=`#define NORMAL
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
}`,Qv=`#define PHONG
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
}`,ty=`#define PHONG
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
}`,ey=`#define STANDARD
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
}`,ny=`#define STANDARD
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
}`,iy=`#define TOON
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
}`,sy=`#define TOON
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
}`,ry=`uniform float size;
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
}`,oy=`uniform vec3 diffuse;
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
}`,ay=`#include <common>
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
}`,cy=`uniform vec3 color;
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
}`,ly=`uniform float rotation;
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
}`,uy=`uniform vec3 diffuse;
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
}`,kt={alphahash_fragment:LM,alphahash_pars_fragment:DM,alphamap_fragment:NM,alphamap_pars_fragment:UM,alphatest_fragment:OM,alphatest_pars_fragment:FM,aomap_fragment:kM,aomap_pars_fragment:BM,batching_pars_vertex:HM,batching_vertex:zM,begin_vertex:GM,beginnormal_vertex:VM,bsdfs:WM,iridescence_fragment:XM,bumpmap_pars_fragment:YM,clipping_planes_fragment:KM,clipping_planes_pars_fragment:qM,clipping_planes_pars_vertex:$M,clipping_planes_vertex:ZM,color_fragment:jM,color_pars_fragment:JM,color_pars_vertex:QM,color_vertex:t1,common:e1,cube_uv_reflection_fragment:n1,defaultnormal_vertex:i1,displacementmap_pars_vertex:s1,displacementmap_vertex:r1,emissivemap_fragment:o1,emissivemap_pars_fragment:a1,colorspace_fragment:c1,colorspace_pars_fragment:l1,envmap_fragment:u1,envmap_common_pars_fragment:h1,envmap_pars_fragment:d1,envmap_pars_vertex:f1,envmap_physical_pars_fragment:T1,envmap_vertex:p1,fog_vertex:m1,fog_pars_vertex:g1,fog_fragment:_1,fog_pars_fragment:x1,gradientmap_pars_fragment:M1,lightmap_pars_fragment:v1,lights_lambert_fragment:y1,lights_lambert_pars_fragment:S1,lights_pars_begin:E1,lights_toon_fragment:A1,lights_toon_pars_fragment:b1,lights_phong_fragment:w1,lights_phong_pars_fragment:R1,lights_physical_fragment:C1,lights_physical_pars_fragment:I1,lights_fragment_begin:P1,lights_fragment_maps:L1,lights_fragment_end:D1,logdepthbuf_fragment:N1,logdepthbuf_pars_fragment:U1,logdepthbuf_pars_vertex:O1,logdepthbuf_vertex:F1,map_fragment:k1,map_pars_fragment:B1,map_particle_fragment:H1,map_particle_pars_fragment:z1,metalnessmap_fragment:G1,metalnessmap_pars_fragment:V1,morphinstance_vertex:W1,morphcolor_vertex:X1,morphnormal_vertex:Y1,morphtarget_pars_vertex:K1,morphtarget_vertex:q1,normal_fragment_begin:$1,normal_fragment_maps:Z1,normal_pars_fragment:j1,normal_pars_vertex:J1,normal_vertex:Q1,normalmap_pars_fragment:tv,clearcoat_normal_fragment_begin:ev,clearcoat_normal_fragment_maps:nv,clearcoat_pars_fragment:iv,iridescence_pars_fragment:sv,opaque_fragment:rv,packing:ov,premultiplied_alpha_fragment:av,project_vertex:cv,dithering_fragment:lv,dithering_pars_fragment:uv,roughnessmap_fragment:hv,roughnessmap_pars_fragment:dv,shadowmap_pars_fragment:fv,shadowmap_pars_vertex:pv,shadowmap_vertex:mv,shadowmask_pars_fragment:gv,skinbase_vertex:_v,skinning_pars_vertex:xv,skinning_vertex:Mv,skinnormal_vertex:vv,specularmap_fragment:yv,specularmap_pars_fragment:Sv,tonemapping_fragment:Ev,tonemapping_pars_fragment:Tv,transmission_fragment:Av,transmission_pars_fragment:bv,uv_pars_fragment:wv,uv_pars_vertex:Rv,uv_vertex:Cv,worldpos_vertex:Iv,background_vert:Pv,background_frag:Lv,backgroundCube_vert:Dv,backgroundCube_frag:Nv,cube_vert:Uv,cube_frag:Ov,depth_vert:Fv,depth_frag:kv,distanceRGBA_vert:Bv,distanceRGBA_frag:Hv,equirect_vert:zv,equirect_frag:Gv,linedashed_vert:Vv,linedashed_frag:Wv,meshbasic_vert:Xv,meshbasic_frag:Yv,meshlambert_vert:Kv,meshlambert_frag:qv,meshmatcap_vert:$v,meshmatcap_frag:Zv,meshnormal_vert:jv,meshnormal_frag:Jv,meshphong_vert:Qv,meshphong_frag:ty,meshphysical_vert:ey,meshphysical_frag:ny,meshtoon_vert:iy,meshtoon_frag:sy,points_vert:ry,points_frag:oy,shadow_vert:ay,shadow_frag:cy,sprite_vert:ly,sprite_frag:uy},nt={common:{diffuse:{value:new xt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ot},alphaMap:{value:null},alphaMapTransform:{value:new Ot},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ot}},envmap:{envMap:{value:null},envMapRotation:{value:new Ot},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ot}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ot}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ot},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ot},normalScale:{value:new St(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ot},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ot}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ot}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ot}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new xt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new xt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ot},alphaTest:{value:0},uvTransform:{value:new Ot}},sprite:{diffuse:{value:new xt(16777215)},opacity:{value:1},center:{value:new St(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ot},alphaMap:{value:null},alphaMapTransform:{value:new Ot},alphaTest:{value:0}}},Rn={basic:{uniforms:ze([nt.common,nt.specularmap,nt.envmap,nt.aomap,nt.lightmap,nt.fog]),vertexShader:kt.meshbasic_vert,fragmentShader:kt.meshbasic_frag},lambert:{uniforms:ze([nt.common,nt.specularmap,nt.envmap,nt.aomap,nt.lightmap,nt.emissivemap,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.fog,nt.lights,{emissive:{value:new xt(0)}}]),vertexShader:kt.meshlambert_vert,fragmentShader:kt.meshlambert_frag},phong:{uniforms:ze([nt.common,nt.specularmap,nt.envmap,nt.aomap,nt.lightmap,nt.emissivemap,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.fog,nt.lights,{emissive:{value:new xt(0)},specular:{value:new xt(1118481)},shininess:{value:30}}]),vertexShader:kt.meshphong_vert,fragmentShader:kt.meshphong_frag},standard:{uniforms:ze([nt.common,nt.envmap,nt.aomap,nt.lightmap,nt.emissivemap,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.roughnessmap,nt.metalnessmap,nt.fog,nt.lights,{emissive:{value:new xt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag},toon:{uniforms:ze([nt.common,nt.aomap,nt.lightmap,nt.emissivemap,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.gradientmap,nt.fog,nt.lights,{emissive:{value:new xt(0)}}]),vertexShader:kt.meshtoon_vert,fragmentShader:kt.meshtoon_frag},matcap:{uniforms:ze([nt.common,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.fog,{matcap:{value:null}}]),vertexShader:kt.meshmatcap_vert,fragmentShader:kt.meshmatcap_frag},points:{uniforms:ze([nt.points,nt.fog]),vertexShader:kt.points_vert,fragmentShader:kt.points_frag},dashed:{uniforms:ze([nt.common,nt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:kt.linedashed_vert,fragmentShader:kt.linedashed_frag},depth:{uniforms:ze([nt.common,nt.displacementmap]),vertexShader:kt.depth_vert,fragmentShader:kt.depth_frag},normal:{uniforms:ze([nt.common,nt.bumpmap,nt.normalmap,nt.displacementmap,{opacity:{value:1}}]),vertexShader:kt.meshnormal_vert,fragmentShader:kt.meshnormal_frag},sprite:{uniforms:ze([nt.sprite,nt.fog]),vertexShader:kt.sprite_vert,fragmentShader:kt.sprite_frag},background:{uniforms:{uvTransform:{value:new Ot},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:kt.background_vert,fragmentShader:kt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ot}},vertexShader:kt.backgroundCube_vert,fragmentShader:kt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:kt.cube_vert,fragmentShader:kt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:kt.equirect_vert,fragmentShader:kt.equirect_frag},distanceRGBA:{uniforms:ze([nt.common,nt.displacementmap,{referencePosition:{value:new P},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:kt.distanceRGBA_vert,fragmentShader:kt.distanceRGBA_frag},shadow:{uniforms:ze([nt.lights,nt.fog,{color:{value:new xt(0)},opacity:{value:1}}]),vertexShader:kt.shadow_vert,fragmentShader:kt.shadow_frag}};Rn.physical={uniforms:ze([Rn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ot},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ot},clearcoatNormalScale:{value:new St(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ot},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ot},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ot},sheen:{value:0},sheenColor:{value:new xt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ot},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ot},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ot},transmissionSamplerSize:{value:new St},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ot},attenuationDistance:{value:0},attenuationColor:{value:new xt(0)},specularColor:{value:new xt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ot},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ot},anisotropyVector:{value:new St},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ot}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag};const Do={r:0,b:0,g:0},ki=new Tn,hy=new wt;function dy(n,t,e,i,s,r,o){const a=new xt(0);let c=r===!0?0:1,l,u,h=null,d=0,f=null;function p(M){let v=M.isScene===!0?M.background:null;return v&&v.isTexture&&(v=(M.backgroundBlurriness>0?e:t).get(v)),v}function _(M){let v=!1;const x=p(M);x===null?m(a,c):x&&x.isColor&&(m(x,1),v=!0);const w=n.xr.getEnvironmentBlendMode();w==="additive"?i.buffers.color.setClear(0,0,0,1,o):w==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,o),(n.autoClear||v)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function g(M,v){const x=p(v);x&&(x.isCubeTexture||x.mapping===Qa)?(u===void 0&&(u=new Lt(new Ji(1,1,1),new An({name:"BackgroundCubeMaterial",uniforms:Ys(Rn.backgroundCube.uniforms),vertexShader:Rn.backgroundCube.vertexShader,fragmentShader:Rn.backgroundCube.fragmentShader,side:Ge,depthTest:!1,depthWrite:!1,fog:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(w,E,b){this.matrixWorld.copyPosition(b.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(u)),ki.copy(v.backgroundRotation),ki.x*=-1,ki.y*=-1,ki.z*=-1,x.isCubeTexture&&x.isRenderTargetTexture===!1&&(ki.y*=-1,ki.z*=-1),u.material.uniforms.envMap.value=x,u.material.uniforms.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(hy.makeRotationFromEuler(ki)),u.material.toneMapped=Wt.getTransfer(x.colorSpace)!==ae,(h!==x||d!==x.version||f!==n.toneMapping)&&(u.material.needsUpdate=!0,h=x,d=x.version,f=n.toneMapping),u.layers.enableAll(),M.unshift(u,u.geometry,u.material,0,0,null)):x&&x.isTexture&&(l===void 0&&(l=new Lt(new sr(2,2),new An({name:"BackgroundMaterial",uniforms:Ys(Rn.background.uniforms),vertexShader:Rn.background.vertexShader,fragmentShader:Rn.background.fragmentShader,side:si,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=x,l.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,l.material.toneMapped=Wt.getTransfer(x.colorSpace)!==ae,x.matrixAutoUpdate===!0&&x.updateMatrix(),l.material.uniforms.uvTransform.value.copy(x.matrix),(h!==x||d!==x.version||f!==n.toneMapping)&&(l.material.needsUpdate=!0,h=x,d=x.version,f=n.toneMapping),l.layers.enableAll(),M.unshift(l,l.geometry,l.material,0,0,null))}function m(M,v){M.getRGB(Do,hg(n)),i.buffers.color.setClear(Do.r,Do.g,Do.b,v,o)}return{getClearColor:function(){return a},setClearColor:function(M,v=1){a.set(M),c=v,m(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(M){c=M,m(a,c)},render:_,addToRenderList:g}}function fy(n,t){const e=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},s=d(null);let r=s,o=!1;function a(y,I,F,D,z){let X=!1;const B=h(D,F,I);r!==B&&(r=B,l(r.object)),X=f(y,D,F,z),X&&p(y,D,F,z),z!==null&&t.update(z,n.ELEMENT_ARRAY_BUFFER),(X||o)&&(o=!1,x(y,I,F,D),z!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,t.get(z).buffer))}function c(){return n.createVertexArray()}function l(y){return n.bindVertexArray(y)}function u(y){return n.deleteVertexArray(y)}function h(y,I,F){const D=F.wireframe===!0;let z=i[y.id];z===void 0&&(z={},i[y.id]=z);let X=z[I.id];X===void 0&&(X={},z[I.id]=X);let B=X[D];return B===void 0&&(B=d(c()),X[D]=B),B}function d(y){const I=[],F=[],D=[];for(let z=0;z<e;z++)I[z]=0,F[z]=0,D[z]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:I,enabledAttributes:F,attributeDivisors:D,object:y,attributes:{},index:null}}function f(y,I,F,D){const z=r.attributes,X=I.attributes;let B=0;const Z=F.getAttributes();for(const V in Z)if(Z[V].location>=0){const lt=z[V];let _t=X[V];if(_t===void 0&&(V==="instanceMatrix"&&y.instanceMatrix&&(_t=y.instanceMatrix),V==="instanceColor"&&y.instanceColor&&(_t=y.instanceColor)),lt===void 0||lt.attribute!==_t||_t&&lt.data!==_t.data)return!0;B++}return r.attributesNum!==B||r.index!==D}function p(y,I,F,D){const z={},X=I.attributes;let B=0;const Z=F.getAttributes();for(const V in Z)if(Z[V].location>=0){let lt=X[V];lt===void 0&&(V==="instanceMatrix"&&y.instanceMatrix&&(lt=y.instanceMatrix),V==="instanceColor"&&y.instanceColor&&(lt=y.instanceColor));const _t={};_t.attribute=lt,lt&&lt.data&&(_t.data=lt.data),z[V]=_t,B++}r.attributes=z,r.attributesNum=B,r.index=D}function _(){const y=r.newAttributes;for(let I=0,F=y.length;I<F;I++)y[I]=0}function g(y){m(y,0)}function m(y,I){const F=r.newAttributes,D=r.enabledAttributes,z=r.attributeDivisors;F[y]=1,D[y]===0&&(n.enableVertexAttribArray(y),D[y]=1),z[y]!==I&&(n.vertexAttribDivisor(y,I),z[y]=I)}function M(){const y=r.newAttributes,I=r.enabledAttributes;for(let F=0,D=I.length;F<D;F++)I[F]!==y[F]&&(n.disableVertexAttribArray(F),I[F]=0)}function v(y,I,F,D,z,X,B){B===!0?n.vertexAttribIPointer(y,I,F,z,X):n.vertexAttribPointer(y,I,F,D,z,X)}function x(y,I,F,D){_();const z=D.attributes,X=F.getAttributes(),B=I.defaultAttributeValues;for(const Z in X){const V=X[Z];if(V.location>=0){let et=z[Z];if(et===void 0&&(Z==="instanceMatrix"&&y.instanceMatrix&&(et=y.instanceMatrix),Z==="instanceColor"&&y.instanceColor&&(et=y.instanceColor)),et!==void 0){const lt=et.normalized,_t=et.itemSize,Dt=t.get(et);if(Dt===void 0)continue;const zt=Dt.buffer,Y=Dt.type,Q=Dt.bytesPerElement,ft=Y===n.INT||Y===n.UNSIGNED_INT||et.gpuType===zu;if(et.isInterleavedBufferAttribute){const it=et.data,Tt=it.stride,It=et.offset;if(it.isInstancedInterleavedBuffer){for(let Bt=0;Bt<V.locationSize;Bt++)m(V.location+Bt,it.meshPerAttribute);y.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=it.meshPerAttribute*it.count)}else for(let Bt=0;Bt<V.locationSize;Bt++)g(V.location+Bt);n.bindBuffer(n.ARRAY_BUFFER,zt);for(let Bt=0;Bt<V.locationSize;Bt++)v(V.location+Bt,_t/V.locationSize,Y,lt,Tt*Q,(It+_t/V.locationSize*Bt)*Q,ft)}else{if(et.isInstancedBufferAttribute){for(let it=0;it<V.locationSize;it++)m(V.location+it,et.meshPerAttribute);y.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=et.meshPerAttribute*et.count)}else for(let it=0;it<V.locationSize;it++)g(V.location+it);n.bindBuffer(n.ARRAY_BUFFER,zt);for(let it=0;it<V.locationSize;it++)v(V.location+it,_t/V.locationSize,Y,lt,_t*Q,_t/V.locationSize*it*Q,ft)}}else if(B!==void 0){const lt=B[Z];if(lt!==void 0)switch(lt.length){case 2:n.vertexAttrib2fv(V.location,lt);break;case 3:n.vertexAttrib3fv(V.location,lt);break;case 4:n.vertexAttrib4fv(V.location,lt);break;default:n.vertexAttrib1fv(V.location,lt)}}}}M()}function w(){C();for(const y in i){const I=i[y];for(const F in I){const D=I[F];for(const z in D)u(D[z].object),delete D[z];delete I[F]}delete i[y]}}function E(y){if(i[y.id]===void 0)return;const I=i[y.id];for(const F in I){const D=I[F];for(const z in D)u(D[z].object),delete D[z];delete I[F]}delete i[y.id]}function b(y){for(const I in i){const F=i[I];if(F[y.id]===void 0)continue;const D=F[y.id];for(const z in D)u(D[z].object),delete D[z];delete F[y.id]}}function C(){A(),o=!0,r!==s&&(r=s,l(r.object))}function A(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:C,resetDefaultState:A,dispose:w,releaseStatesOfGeometry:E,releaseStatesOfProgram:b,initAttributes:_,enableAttribute:g,disableUnusedAttributes:M}}function py(n,t,e){let i;function s(l){i=l}function r(l,u){n.drawArrays(i,l,u),e.update(u,i,1)}function o(l,u,h){h!==0&&(n.drawArraysInstanced(i,l,u,h),e.update(u,i,h))}function a(l,u,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,u,0,h);let f=0;for(let p=0;p<h;p++)f+=u[p];e.update(f,i,1)}function c(l,u,h,d){if(h===0)return;const f=t.get("WEBGL_multi_draw");if(f===null)for(let p=0;p<l.length;p++)o(l[p],u[p],d[p]);else{f.multiDrawArraysInstancedWEBGL(i,l,0,u,0,d,0,h);let p=0;for(let _=0;_<h;_++)p+=u[_]*d[_];e.update(p,i,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function my(n,t,e,i){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){const b=t.get("EXT_texture_filter_anisotropic");s=n.getParameter(b.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(b){return!(b!==ke&&i.convert(b)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(b){const C=b===nr&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(b!==Nn&&i.convert(b)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&b!==yn&&!C)}function c(b){if(b==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";b="mediump"}return b==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp";const u=c(l);u!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",u,"instead."),l=u);const h=e.logarithmicDepthBuffer===!0,d=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),f=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),p=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=n.getParameter(n.MAX_TEXTURE_SIZE),g=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),m=n.getParameter(n.MAX_VERTEX_ATTRIBS),M=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),v=n.getParameter(n.MAX_VARYING_VECTORS),x=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),w=p>0,E=n.getParameter(n.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:h,reverseDepthBuffer:d,maxTextures:f,maxVertexTextures:p,maxTextureSize:_,maxCubemapSize:g,maxAttributes:m,maxVertexUniforms:M,maxVaryings:v,maxFragmentUniforms:x,vertexTextures:w,maxSamples:E}}function gy(n){const t=this;let e=null,i=0,s=!1,r=!1;const o=new Wi,a=new Ot,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(h,d){const f=h.length!==0||d||i!==0||s;return s=d,i=h.length,f},this.beginShadows=function(){r=!0,u(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(h,d){e=u(h,d,0)},this.setState=function(h,d,f){const p=h.clippingPlanes,_=h.clipIntersection,g=h.clipShadows,m=n.get(h);if(!s||p===null||p.length===0||r&&!g)r?u(null):l();else{const M=r?0:i,v=M*4;let x=m.clippingState||null;c.value=x,x=u(p,d,v,f);for(let w=0;w!==v;++w)x[w]=e[w];m.clippingState=x,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=M}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function u(h,d,f,p){const _=h!==null?h.length:0;let g=null;if(_!==0){if(g=c.value,p!==!0||g===null){const m=f+_*4,M=d.matrixWorldInverse;a.getNormalMatrix(M),(g===null||g.length<m)&&(g=new Float32Array(m));for(let v=0,x=f;v!==_;++v,x+=4)o.copy(h[v]).applyMatrix4(M,a),o.normal.toArray(g,x),g[x+3]=o.constant}c.value=g,c.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,g}}function _y(n){let t=new WeakMap;function e(o,a){return a===Dl?o.mapping=zs:a===Nl&&(o.mapping=Gs),o}function i(o){if(o&&o.isTexture){const a=o.mapping;if(a===Dl||a===Nl)if(t.has(o)){const c=t.get(o).texture;return e(c,o.mapping)}else{const c=o.image;if(c&&c.height>0){const l=new RM(c.height);return l.fromEquirectangularTexture(n,o),t.set(o,l),o.addEventListener("dispose",s),e(l.texture,o.mapping)}else return null}}return o}function s(o){const a=o.target;a.removeEventListener("dispose",s);const c=t.get(a);c!==void 0&&(t.delete(a),c.dispose())}function r(){t=new WeakMap}return{get:i,dispose:r}}class ec extends dg{constructor(t=-1,e=1,i=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=i,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,i,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=i-t,o=i+t,a=s+e,c=s-e;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,o=r+l*this.view.width,a-=u*this.view.offsetY,c=a-u*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}}const Rs=4,Id=[.125,.215,.35,.446,.526,.582],Ki=20,Oc=new ec,Pd=new xt;let Fc=null,kc=0,Bc=0,Hc=!1;const Xi=(1+Math.sqrt(5))/2,ms=1/Xi,Ld=[new P(-Xi,ms,0),new P(Xi,ms,0),new P(-ms,0,Xi),new P(ms,0,Xi),new P(0,Xi,-ms),new P(0,Xi,ms),new P(-1,1,-1),new P(1,1,-1),new P(-1,1,1),new P(1,1,1)];class lu{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,i=.1,s=100){Fc=this._renderer.getRenderTarget(),kc=this._renderer.getActiveCubeFace(),Bc=this._renderer.getActiveMipmapLevel(),Hc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,i,s,r),e>0&&this._blur(r,0,0,e),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Ud(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Nd(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Fc,kc,Bc),this._renderer.xr.enabled=Hc,t.scissorTest=!1,No(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===zs||t.mapping===Gs?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Fc=this._renderer.getRenderTarget(),kc=this._renderer.getActiveCubeFace(),Bc=this._renderer.getActiveMipmapLevel(),Hc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const i=e||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,i={magFilter:xe,minFilter:xe,generateMipmaps:!1,type:nr,format:ke,colorSpace:Ve,depthBuffer:!1},s=Dd(t,e,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Dd(t,e,i);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=xy(r)),this._blurMaterial=My(r,t,e)}return s}_compileMaterial(t){const e=new Lt(this._lodPlanes[0],t);this._renderer.compile(e,Oc)}_sceneToCubeUV(t,e,i,s){const a=new Fe(90,1,e,i),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],u=this._renderer,h=u.autoClear,d=u.toneMapping;u.getClearColor(Pd),u.toneMapping=bi,u.autoClear=!1;const f=new Be({name:"PMREM.Background",side:Ge,depthWrite:!1,depthTest:!1}),p=new Lt(new Ji,f);let _=!1;const g=t.background;g?g.isColor&&(f.color.copy(g),t.background=null,_=!0):(f.color.copy(Pd),_=!0);for(let m=0;m<6;m++){const M=m%3;M===0?(a.up.set(0,c[m],0),a.lookAt(l[m],0,0)):M===1?(a.up.set(0,0,c[m]),a.lookAt(0,l[m],0)):(a.up.set(0,c[m],0),a.lookAt(0,0,l[m]));const v=this._cubeSize;No(s,M*v,m>2?v:0,v,v),u.setRenderTarget(s),_&&u.render(p,a),u.render(t,a)}p.geometry.dispose(),p.material.dispose(),u.toneMapping=d,u.autoClear=h,t.background=g}_textureToCubeUV(t,e){const i=this._renderer,s=t.mapping===zs||t.mapping===Gs;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Ud()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Nd());const r=s?this._cubemapMaterial:this._equirectMaterial,o=new Lt(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;const c=this._cubeSize;No(e,0,0,3*c,2*c),i.setRenderTarget(e),i.render(o,Oc)}_applyPMREM(t){const e=this._renderer,i=e.autoClear;e.autoClear=!1;const s=this._lodPlanes.length;for(let r=1;r<s;r++){const o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Ld[(s-r-1)%Ld.length];this._blur(t,r-1,r,o,a)}e.autoClear=i}_blur(t,e,i,s,r){const o=this._pingPongRenderTarget;this._halfBlur(t,o,e,i,s,"latitudinal",r),this._halfBlur(o,t,i,i,s,"longitudinal",r)}_halfBlur(t,e,i,s,r,o,a){const c=this._renderer,l=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const u=3,h=new Lt(this._lodPlanes[s],l),d=l.uniforms,f=this._sizeLods[i]-1,p=isFinite(r)?Math.PI/(2*f):2*Math.PI/(2*Ki-1),_=r/p,g=isFinite(r)?1+Math.floor(u*_):Ki;g>Ki&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${Ki}`);const m=[];let M=0;for(let b=0;b<Ki;++b){const C=b/_,A=Math.exp(-C*C/2);m.push(A),b===0?M+=A:b<g&&(M+=2*A)}for(let b=0;b<m.length;b++)m[b]=m[b]/M;d.envMap.value=t.texture,d.samples.value=g,d.weights.value=m,d.latitudinal.value=o==="latitudinal",a&&(d.poleAxis.value=a);const{_lodMax:v}=this;d.dTheta.value=p,d.mipInt.value=v-i;const x=this._sizeLods[s],w=3*x*(s>v-Rs?s-v+Rs:0),E=4*(this._cubeSize-x);No(e,w,E,3*x,2*x),c.setRenderTarget(e),c.render(h,Oc)}}function xy(n){const t=[],e=[],i=[];let s=n;const r=n-Rs+1+Id.length;for(let o=0;o<r;o++){const a=Math.pow(2,s);e.push(a);let c=1/a;o>n-Rs?c=Id[o-n+Rs-1]:o===0&&(c=0),i.push(c);const l=1/(a-2),u=-l,h=1+l,d=[u,u,h,u,h,h,u,u,h,h,u,h],f=6,p=6,_=3,g=2,m=1,M=new Float32Array(_*p*f),v=new Float32Array(g*p*f),x=new Float32Array(m*p*f);for(let E=0;E<f;E++){const b=E%3*2/3-1,C=E>2?0:-1,A=[b,C,0,b+2/3,C,0,b+2/3,C+1,0,b,C,0,b+2/3,C+1,0,b,C+1,0];M.set(A,_*p*E),v.set(d,g*p*E);const y=[E,E,E,E,E,E];x.set(y,m*p*E)}const w=new he;w.setAttribute("position",new $t(M,_)),w.setAttribute("uv",new $t(v,g)),w.setAttribute("faceIndex",new $t(x,m)),t.push(w),s>Rs&&s--}return{lodPlanes:t,sizeLods:e,sigmas:i}}function Dd(n,t,e){const i=new Ri(n,t,e);return i.texture.mapping=Qa,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function No(n,t,e,i,s){n.viewport.set(t,e,i,s),n.scissor.set(t,e,i,s)}function My(n,t,e){const i=new Float32Array(Ki),s=new P(0,1,0);return new An({name:"SphericalGaussianBlur",defines:{n:Ki,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Ju(),fragmentShader:`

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
		`,blending:Ai,depthTest:!1,depthWrite:!1})}function Nd(){return new An({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Ju(),fragmentShader:`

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
		`,blending:Ai,depthTest:!1,depthWrite:!1})}function Ud(){return new An({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Ju(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Ai,depthTest:!1,depthWrite:!1})}function Ju(){return`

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
	`}function vy(n){let t=new WeakMap,e=null;function i(a){if(a&&a.isTexture){const c=a.mapping,l=c===Dl||c===Nl,u=c===zs||c===Gs;if(l||u){let h=t.get(a);const d=h!==void 0?h.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==d)return e===null&&(e=new lu(n)),h=l?e.fromEquirectangular(a,h):e.fromCubemap(a,h),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),h.texture;if(h!==void 0)return h.texture;{const f=a.image;return l&&f&&f.height>0||u&&f&&s(f)?(e===null&&(e=new lu(n)),h=l?e.fromEquirectangular(a):e.fromCubemap(a),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),a.addEventListener("dispose",r),h.texture):null}}}return a}function s(a){let c=0;const l=6;for(let u=0;u<l;u++)a[u]!==void 0&&c++;return c===l}function r(a){const c=a.target;c.removeEventListener("dispose",r);const l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:i,dispose:o}}function yy(n){const t={};function e(i){if(t[i]!==void 0)return t[i];let s;switch(i){case"WEBGL_depth_texture":s=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=n.getExtension(i)}return t[i]=s,s}return{has:function(i){return e(i)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(i){const s=e(i);return s===null&&Dr("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function Sy(n,t,e,i){const s={},r=new WeakMap;function o(h){const d=h.target;d.index!==null&&t.remove(d.index);for(const p in d.attributes)t.remove(d.attributes[p]);for(const p in d.morphAttributes){const _=d.morphAttributes[p];for(let g=0,m=_.length;g<m;g++)t.remove(_[g])}d.removeEventListener("dispose",o),delete s[d.id];const f=r.get(d);f&&(t.remove(f),r.delete(d)),i.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,e.memory.geometries--}function a(h,d){return s[d.id]===!0||(d.addEventListener("dispose",o),s[d.id]=!0,e.memory.geometries++),d}function c(h){const d=h.attributes;for(const p in d)t.update(d[p],n.ARRAY_BUFFER);const f=h.morphAttributes;for(const p in f){const _=f[p];for(let g=0,m=_.length;g<m;g++)t.update(_[g],n.ARRAY_BUFFER)}}function l(h){const d=[],f=h.index,p=h.attributes.position;let _=0;if(f!==null){const M=f.array;_=f.version;for(let v=0,x=M.length;v<x;v+=3){const w=M[v+0],E=M[v+1],b=M[v+2];d.push(w,E,E,b,b,w)}}else if(p!==void 0){const M=p.array;_=p.version;for(let v=0,x=M.length/3-1;v<x;v+=3){const w=v+0,E=v+1,b=v+2;d.push(w,E,E,b,b,w)}}else return;const g=new(rg(d)?ug:lg)(d,1);g.version=_;const m=r.get(h);m&&t.remove(m),r.set(h,g)}function u(h){const d=r.get(h);if(d){const f=h.index;f!==null&&d.version<f.version&&l(h)}else l(h);return r.get(h)}return{get:a,update:c,getWireframeAttribute:u}}function Ey(n,t,e){let i;function s(d){i=d}let r,o;function a(d){r=d.type,o=d.bytesPerElement}function c(d,f){n.drawElements(i,f,r,d*o),e.update(f,i,1)}function l(d,f,p){p!==0&&(n.drawElementsInstanced(i,f,r,d*o,p),e.update(f,i,p))}function u(d,f,p){if(p===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,f,0,r,d,0,p);let g=0;for(let m=0;m<p;m++)g+=f[m];e.update(g,i,1)}function h(d,f,p,_){if(p===0)return;const g=t.get("WEBGL_multi_draw");if(g===null)for(let m=0;m<d.length;m++)l(d[m]/o,f[m],_[m]);else{g.multiDrawElementsInstancedWEBGL(i,f,0,r,d,0,_,0,p);let m=0;for(let M=0;M<p;M++)m+=f[M]*_[M];e.update(m,i,1)}}this.setMode=s,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=u,this.renderMultiDrawInstances=h}function Ty(n){const t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,o,a){switch(e.calls++,o){case n.TRIANGLES:e.triangles+=a*(r/3);break;case n.LINES:e.lines+=a*(r/2);break;case n.LINE_STRIP:e.lines+=a*(r-1);break;case n.LINE_LOOP:e.lines+=a*r;break;case n.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:i}}function Ay(n,t,e){const i=new WeakMap,s=new Jt;function r(o,a,c){const l=o.morphTargetInfluences,u=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,h=u!==void 0?u.length:0;let d=i.get(a);if(d===void 0||d.count!==h){let A=function(){b.dispose(),i.delete(a),a.removeEventListener("dispose",A)};d!==void 0&&d.texture.dispose();const f=a.morphAttributes.position!==void 0,p=a.morphAttributes.normal!==void 0,_=a.morphAttributes.color!==void 0,g=a.morphAttributes.position||[],m=a.morphAttributes.normal||[],M=a.morphAttributes.color||[];let v=0;f===!0&&(v=1),p===!0&&(v=2),_===!0&&(v=3);let x=a.attributes.position.count*v,w=1;x>t.maxTextureSize&&(w=Math.ceil(x/t.maxTextureSize),x=t.maxTextureSize);const E=new Float32Array(x*w*4*h),b=new ag(E,x,w,h);b.type=yn,b.needsUpdate=!0;const C=v*4;for(let y=0;y<h;y++){const I=g[y],F=m[y],D=M[y],z=x*w*4*y;for(let X=0;X<I.count;X++){const B=X*C;f===!0&&(s.fromBufferAttribute(I,X),E[z+B+0]=s.x,E[z+B+1]=s.y,E[z+B+2]=s.z,E[z+B+3]=0),p===!0&&(s.fromBufferAttribute(F,X),E[z+B+4]=s.x,E[z+B+5]=s.y,E[z+B+6]=s.z,E[z+B+7]=0),_===!0&&(s.fromBufferAttribute(D,X),E[z+B+8]=s.x,E[z+B+9]=s.y,E[z+B+10]=s.z,E[z+B+11]=D.itemSize===4?s.w:1)}}d={count:h,texture:b,size:new St(x,w)},i.set(a,d),a.addEventListener("dispose",A)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)c.getUniforms().setValue(n,"morphTexture",o.morphTexture,e);else{let f=0;for(let _=0;_<l.length;_++)f+=l[_];const p=a.morphTargetsRelative?1:1-f;c.getUniforms().setValue(n,"morphTargetBaseInfluence",p),c.getUniforms().setValue(n,"morphTargetInfluences",l)}c.getUniforms().setValue(n,"morphTargetsTexture",d.texture,e),c.getUniforms().setValue(n,"morphTargetsTextureSize",d.size)}return{update:r}}function by(n,t,e,i){let s=new WeakMap;function r(c){const l=i.render.frame,u=c.geometry,h=t.get(c,u);if(s.get(h)!==l&&(t.update(h),s.set(h,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),s.get(c)!==l&&(e.update(c.instanceMatrix,n.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,n.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){const d=c.skeleton;s.get(d)!==l&&(d.update(),s.set(d,l))}return h}function o(){s=new WeakMap}function a(c){const l=c.target;l.removeEventListener("dispose",a),e.remove(l.instanceMatrix),l.instanceColor!==null&&e.remove(l.instanceColor)}return{update:r,dispose:o}}class mg extends be{constructor(t,e,i,s,r,o,a,c,l,u=Us){if(u!==Us&&u!==Ws)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&u===Us&&(i=$i),i===void 0&&u===Ws&&(i=Vs),super(null,s,r,o,a,c,u,i,l),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=a!==void 0?a:Pe,this.minFilter=c!==void 0?c:Pe,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){const e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}}const gg=new be,Od=new mg(1,1),_g=new ag,xg=new dM,Mg=new fg,Fd=[],kd=[],Bd=new Float32Array(16),Hd=new Float32Array(9),zd=new Float32Array(4);function rr(n,t,e){const i=n[0];if(i<=0||i>0)return n;const s=t*e;let r=Fd[s];if(r===void 0&&(r=new Float32Array(s),Fd[s]=r),t!==0){i.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,n[o].toArray(r,a)}return r}function we(n,t){if(n.length!==t.length)return!1;for(let e=0,i=n.length;e<i;e++)if(n[e]!==t[e])return!1;return!0}function Re(n,t){for(let e=0,i=t.length;e<i;e++)n[e]=t[e]}function nc(n,t){let e=kd[t];e===void 0&&(e=new Int32Array(t),kd[t]=e);for(let i=0;i!==t;++i)e[i]=n.allocateTextureUnit();return e}function wy(n,t){const e=this.cache;e[0]!==t&&(n.uniform1f(this.addr,t),e[0]=t)}function Ry(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(we(e,t))return;n.uniform2fv(this.addr,t),Re(e,t)}}function Cy(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(n.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(we(e,t))return;n.uniform3fv(this.addr,t),Re(e,t)}}function Iy(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(we(e,t))return;n.uniform4fv(this.addr,t),Re(e,t)}}function Py(n,t){const e=this.cache,i=t.elements;if(i===void 0){if(we(e,t))return;n.uniformMatrix2fv(this.addr,!1,t),Re(e,t)}else{if(we(e,i))return;zd.set(i),n.uniformMatrix2fv(this.addr,!1,zd),Re(e,i)}}function Ly(n,t){const e=this.cache,i=t.elements;if(i===void 0){if(we(e,t))return;n.uniformMatrix3fv(this.addr,!1,t),Re(e,t)}else{if(we(e,i))return;Hd.set(i),n.uniformMatrix3fv(this.addr,!1,Hd),Re(e,i)}}function Dy(n,t){const e=this.cache,i=t.elements;if(i===void 0){if(we(e,t))return;n.uniformMatrix4fv(this.addr,!1,t),Re(e,t)}else{if(we(e,i))return;Bd.set(i),n.uniformMatrix4fv(this.addr,!1,Bd),Re(e,i)}}function Ny(n,t){const e=this.cache;e[0]!==t&&(n.uniform1i(this.addr,t),e[0]=t)}function Uy(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(we(e,t))return;n.uniform2iv(this.addr,t),Re(e,t)}}function Oy(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(we(e,t))return;n.uniform3iv(this.addr,t),Re(e,t)}}function Fy(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(we(e,t))return;n.uniform4iv(this.addr,t),Re(e,t)}}function ky(n,t){const e=this.cache;e[0]!==t&&(n.uniform1ui(this.addr,t),e[0]=t)}function By(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(we(e,t))return;n.uniform2uiv(this.addr,t),Re(e,t)}}function Hy(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(we(e,t))return;n.uniform3uiv(this.addr,t),Re(e,t)}}function zy(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(we(e,t))return;n.uniform4uiv(this.addr,t),Re(e,t)}}function Gy(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_2D_SHADOW?(Od.compareFunction=sg,r=Od):r=gg,e.setTexture2D(t||r,s)}function Vy(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture3D(t||xg,s)}function Wy(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTextureCube(t||Mg,s)}function Xy(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture2DArray(t||_g,s)}function Yy(n){switch(n){case 5126:return wy;case 35664:return Ry;case 35665:return Cy;case 35666:return Iy;case 35674:return Py;case 35675:return Ly;case 35676:return Dy;case 5124:case 35670:return Ny;case 35667:case 35671:return Uy;case 35668:case 35672:return Oy;case 35669:case 35673:return Fy;case 5125:return ky;case 36294:return By;case 36295:return Hy;case 36296:return zy;case 35678:case 36198:case 36298:case 36306:case 35682:return Gy;case 35679:case 36299:case 36307:return Vy;case 35680:case 36300:case 36308:case 36293:return Wy;case 36289:case 36303:case 36311:case 36292:return Xy}}function Ky(n,t){n.uniform1fv(this.addr,t)}function qy(n,t){const e=rr(t,this.size,2);n.uniform2fv(this.addr,e)}function $y(n,t){const e=rr(t,this.size,3);n.uniform3fv(this.addr,e)}function Zy(n,t){const e=rr(t,this.size,4);n.uniform4fv(this.addr,e)}function jy(n,t){const e=rr(t,this.size,4);n.uniformMatrix2fv(this.addr,!1,e)}function Jy(n,t){const e=rr(t,this.size,9);n.uniformMatrix3fv(this.addr,!1,e)}function Qy(n,t){const e=rr(t,this.size,16);n.uniformMatrix4fv(this.addr,!1,e)}function tS(n,t){n.uniform1iv(this.addr,t)}function eS(n,t){n.uniform2iv(this.addr,t)}function nS(n,t){n.uniform3iv(this.addr,t)}function iS(n,t){n.uniform4iv(this.addr,t)}function sS(n,t){n.uniform1uiv(this.addr,t)}function rS(n,t){n.uniform2uiv(this.addr,t)}function oS(n,t){n.uniform3uiv(this.addr,t)}function aS(n,t){n.uniform4uiv(this.addr,t)}function cS(n,t,e){const i=this.cache,s=t.length,r=nc(e,s);we(i,r)||(n.uniform1iv(this.addr,r),Re(i,r));for(let o=0;o!==s;++o)e.setTexture2D(t[o]||gg,r[o])}function lS(n,t,e){const i=this.cache,s=t.length,r=nc(e,s);we(i,r)||(n.uniform1iv(this.addr,r),Re(i,r));for(let o=0;o!==s;++o)e.setTexture3D(t[o]||xg,r[o])}function uS(n,t,e){const i=this.cache,s=t.length,r=nc(e,s);we(i,r)||(n.uniform1iv(this.addr,r),Re(i,r));for(let o=0;o!==s;++o)e.setTextureCube(t[o]||Mg,r[o])}function hS(n,t,e){const i=this.cache,s=t.length,r=nc(e,s);we(i,r)||(n.uniform1iv(this.addr,r),Re(i,r));for(let o=0;o!==s;++o)e.setTexture2DArray(t[o]||_g,r[o])}function dS(n){switch(n){case 5126:return Ky;case 35664:return qy;case 35665:return $y;case 35666:return Zy;case 35674:return jy;case 35675:return Jy;case 35676:return Qy;case 5124:case 35670:return tS;case 35667:case 35671:return eS;case 35668:case 35672:return nS;case 35669:case 35673:return iS;case 5125:return sS;case 36294:return rS;case 36295:return oS;case 36296:return aS;case 35678:case 36198:case 36298:case 36306:case 35682:return cS;case 35679:case 36299:case 36307:return lS;case 35680:case 36300:case 36308:case 36293:return uS;case 36289:case 36303:case 36311:case 36292:return hS}}class fS{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.setValue=Yy(e.type)}}class pS{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=dS(e.type)}}class mS{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,i){const s=this.seq;for(let r=0,o=s.length;r!==o;++r){const a=s[r];a.setValue(t,e[a.id],i)}}}const zc=/(\w+)(\])?(\[|\.)?/g;function Gd(n,t){n.seq.push(t),n.map[t.id]=t}function gS(n,t,e){const i=n.name,s=i.length;for(zc.lastIndex=0;;){const r=zc.exec(i),o=zc.lastIndex;let a=r[1];const c=r[2]==="]",l=r[3];if(c&&(a=a|0),l===void 0||l==="["&&o+2===s){Gd(e,l===void 0?new fS(a,n,t):new pS(a,n,t));break}else{let h=e.map[a];h===void 0&&(h=new mS(a),Gd(e,h)),e=h}}}class _a{constructor(t,e){this.seq=[],this.map={};const i=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){const r=t.getActiveUniform(e,s),o=t.getUniformLocation(e,r.name);gS(r,o,this)}}setValue(t,e,i,s){const r=this.map[e];r!==void 0&&r.setValue(t,i,s)}setOptional(t,e,i){const s=e[i];s!==void 0&&this.setValue(t,i,s)}static upload(t,e,i,s){for(let r=0,o=e.length;r!==o;++r){const a=e[r],c=i[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,s)}}static seqWithValue(t,e){const i=[];for(let s=0,r=t.length;s!==r;++s){const o=t[s];o.id in e&&i.push(o)}return i}}function Vd(n,t,e){const i=n.createShader(t);return n.shaderSource(i,e),n.compileShader(i),i}const _S=37297;let xS=0;function MS(n,t){const e=n.split(`
`),i=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=s;o<r;o++){const a=o+1;i.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return i.join(`
`)}const Wd=new Ot;function vS(n){Wt._getMatrix(Wd,Wt.workingColorSpace,n);const t=`mat3( ${Wd.elements.map(e=>e.toFixed(4))} )`;switch(Wt.getTransfer(n)){case tc:return[t,"LinearTransferOETF"];case ae:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",n),[t,"LinearTransferOETF"]}}function Xd(n,t,e){const i=n.getShaderParameter(t,n.COMPILE_STATUS),s=n.getShaderInfoLog(t).trim();if(i&&s==="")return"";const r=/ERROR: 0:(\d+)/.exec(s);if(r){const o=parseInt(r[1]);return e.toUpperCase()+`

`+s+`

`+MS(n.getShaderSource(t),o)}else return s}function yS(n,t){const e=vS(t);return[`vec4 ${n}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function SS(n,t){let e;switch(t){case vx:e="Linear";break;case yx:e="Reinhard";break;case Sx:e="Cineon";break;case Xm:e="ACESFilmic";break;case Tx:e="AgX";break;case Ax:e="Neutral";break;case Ex:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+n+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}const Uo=new P;function ES(){Wt.getLuminanceCoefficients(Uo);const n=Uo.x.toFixed(4),t=Uo.y.toFixed(4),e=Uo.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function TS(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Nr).join(`
`)}function AS(n){const t=[];for(const e in n){const i=n[e];i!==!1&&t.push("#define "+e+" "+i)}return t.join(`
`)}function bS(n,t){const e={},i=n.getProgramParameter(t,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){const r=n.getActiveAttrib(t,s),o=r.name;let a=1;r.type===n.FLOAT_MAT2&&(a=2),r.type===n.FLOAT_MAT3&&(a=3),r.type===n.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:n.getAttribLocation(t,o),locationSize:a}}return e}function Nr(n){return n!==""}function Yd(n,t){const e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Kd(n,t){return n.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const wS=/^[ \t]*#include +<([\w\d./]+)>/gm;function uu(n){return n.replace(wS,CS)}const RS=new Map;function CS(n,t){let e=kt[t];if(e===void 0){const i=RS.get(t);if(i!==void 0)e=kt[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return uu(e)}const IS=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function qd(n){return n.replace(IS,PS)}function PS(n,t,e,i){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function $d(n){let t=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?t+=`
#define HIGH_PRECISION`:n.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function LS(n){let t="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===Wm?t="SHADOWMAP_TYPE_PCF":n.shadowMapType===Q_?t="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===jn&&(t="SHADOWMAP_TYPE_VSM"),t}function DS(n){let t="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case zs:case Gs:t="ENVMAP_TYPE_CUBE";break;case Qa:t="ENVMAP_TYPE_CUBE_UV";break}return t}function NS(n){let t="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case Gs:t="ENVMAP_MODE_REFRACTION";break}return t}function US(n){let t="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case Hu:t="ENVMAP_BLENDING_MULTIPLY";break;case xx:t="ENVMAP_BLENDING_MIX";break;case Mx:t="ENVMAP_BLENDING_ADD";break}return t}function OS(n){const t=n.envMapCubeUVHeight;if(t===null)return null;const e=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:i,maxMip:e}}function FS(n,t,e,i){const s=n.getContext(),r=e.defines;let o=e.vertexShader,a=e.fragmentShader;const c=LS(e),l=DS(e),u=NS(e),h=US(e),d=OS(e),f=TS(e),p=AS(r),_=s.createProgram();let g,m,M=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(g=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,p].filter(Nr).join(`
`),g.length>0&&(g+=`
`),m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,p].filter(Nr).join(`
`),m.length>0&&(m+=`
`)):(g=[$d(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,p,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+u:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Nr).join(`
`),m=[$d(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,p,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+u:"",e.envMap?"#define "+h:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==bi?"#define TONE_MAPPING":"",e.toneMapping!==bi?kt.tonemapping_pars_fragment:"",e.toneMapping!==bi?SS("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",kt.colorspace_pars_fragment,yS("linearToOutputTexel",e.outputColorSpace),ES(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Nr).join(`
`)),o=uu(o),o=Yd(o,e),o=Kd(o,e),a=uu(a),a=Yd(a,e),a=Kd(a,e),o=qd(o),a=qd(a),e.isRawShaderMaterial!==!0&&(M=`#version 300 es
`,g=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,m=["#define varying in",e.glslVersion===cd?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===cd?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);const v=M+g+o,x=M+m+a,w=Vd(s,s.VERTEX_SHADER,v),E=Vd(s,s.FRAGMENT_SHADER,x);s.attachShader(_,w),s.attachShader(_,E),e.index0AttributeName!==void 0?s.bindAttribLocation(_,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(_,0,"position"),s.linkProgram(_);function b(I){if(n.debug.checkShaderErrors){const F=s.getProgramInfoLog(_).trim(),D=s.getShaderInfoLog(w).trim(),z=s.getShaderInfoLog(E).trim();let X=!0,B=!0;if(s.getProgramParameter(_,s.LINK_STATUS)===!1)if(X=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,_,w,E);else{const Z=Xd(s,w,"vertex"),V=Xd(s,E,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(_,s.VALIDATE_STATUS)+`

Material Name: `+I.name+`
Material Type: `+I.type+`

Program Info Log: `+F+`
`+Z+`
`+V)}else F!==""?console.warn("THREE.WebGLProgram: Program Info Log:",F):(D===""||z==="")&&(B=!1);B&&(I.diagnostics={runnable:X,programLog:F,vertexShader:{log:D,prefix:g},fragmentShader:{log:z,prefix:m}})}s.deleteShader(w),s.deleteShader(E),C=new _a(s,_),A=bS(s,_)}let C;this.getUniforms=function(){return C===void 0&&b(this),C};let A;this.getAttributes=function(){return A===void 0&&b(this),A};let y=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=s.getProgramParameter(_,_S)),y},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(_),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=xS++,this.cacheKey=t,this.usedTimes=1,this.program=_,this.vertexShader=w,this.fragmentShader=E,this}let kS=0;class BS{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const e=t.vertexShader,i=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(i),o=this._getShaderCacheForMaterial(t);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){const e=this.materialCache.get(t);for(const i of e)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const e=this.materialCache;let i=e.get(t);return i===void 0&&(i=new Set,e.set(t,i)),i}_getShaderStage(t){const e=this.shaderCache;let i=e.get(t);return i===void 0&&(i=new HS(t),e.set(t,i)),i}}class HS{constructor(t){this.id=kS++,this.code=t,this.usedTimes=0}}function zS(n,t,e,i,s,r,o){const a=new Zu,c=new BS,l=new Set,u=[],h=s.logarithmicDepthBuffer,d=s.vertexTextures;let f=s.precision;const p={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(A){return l.add(A),A===0?"uv":`uv${A}`}function g(A,y,I,F,D){const z=F.fog,X=D.geometry,B=A.isMeshStandardMaterial?F.environment:null,Z=(A.isMeshStandardMaterial?e:t).get(A.envMap||B),V=Z&&Z.mapping===Qa?Z.image.height:null,et=p[A.type];A.precision!==null&&(f=s.getMaxPrecision(A.precision),f!==A.precision&&console.warn("THREE.WebGLProgram.getParameters:",A.precision,"not supported, using",f,"instead."));const lt=X.morphAttributes.position||X.morphAttributes.normal||X.morphAttributes.color,_t=lt!==void 0?lt.length:0;let Dt=0;X.morphAttributes.position!==void 0&&(Dt=1),X.morphAttributes.normal!==void 0&&(Dt=2),X.morphAttributes.color!==void 0&&(Dt=3);let zt,Y,Q,ft;if(et){const ne=Rn[et];zt=ne.vertexShader,Y=ne.fragmentShader}else zt=A.vertexShader,Y=A.fragmentShader,c.update(A),Q=c.getVertexShaderID(A),ft=c.getFragmentShaderID(A);const it=n.getRenderTarget(),Tt=n.state.buffers.depth.getReversed(),It=D.isInstancedMesh===!0,Bt=D.isBatchedMesh===!0,de=!!A.map,Gt=!!A.matcap,Vt=!!Z,U=!!A.aoMap,tn=!!A.lightMap,Xt=!!A.bumpMap,Yt=!!A.normalMap,At=!!A.displacementMap,fe=!!A.emissiveMap,Et=!!A.metalnessMap,R=!!A.roughnessMap,S=A.anisotropy>0,k=A.clearcoat>0,q=A.dispersion>0,j=A.iridescence>0,K=A.sheen>0,Mt=A.transmission>0,rt=S&&!!A.anisotropyMap,ut=k&&!!A.clearcoatMap,qt=k&&!!A.clearcoatNormalMap,J=k&&!!A.clearcoatRoughnessMap,ht=j&&!!A.iridescenceMap,bt=j&&!!A.iridescenceThicknessMap,Ct=K&&!!A.sheenColorMap,dt=K&&!!A.sheenRoughnessMap,Kt=!!A.specularMap,Ft=!!A.specularColorMap,le=!!A.specularIntensityMap,L=Mt&&!!A.transmissionMap,st=Mt&&!!A.thicknessMap,W=!!A.gradientMap,$=!!A.alphaMap,ct=A.alphaTest>0,ot=!!A.alphaHash,Nt=!!A.extensions;let ye=bi;A.toneMapped&&(it===null||it.isXRRenderTarget===!0)&&(ye=n.toneMapping);const De={shaderID:et,shaderType:A.type,shaderName:A.name,vertexShader:zt,fragmentShader:Y,defines:A.defines,customVertexShaderID:Q,customFragmentShaderID:ft,isRawShaderMaterial:A.isRawShaderMaterial===!0,glslVersion:A.glslVersion,precision:f,batching:Bt,batchingColor:Bt&&D._colorsTexture!==null,instancing:It,instancingColor:It&&D.instanceColor!==null,instancingMorph:It&&D.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:it===null?n.outputColorSpace:it.isXRRenderTarget===!0?it.texture.colorSpace:Ve,alphaToCoverage:!!A.alphaToCoverage,map:de,matcap:Gt,envMap:Vt,envMapMode:Vt&&Z.mapping,envMapCubeUVHeight:V,aoMap:U,lightMap:tn,bumpMap:Xt,normalMap:Yt,displacementMap:d&&At,emissiveMap:fe,normalMapObjectSpace:Yt&&A.normalMapType===Px,normalMapTangentSpace:Yt&&A.normalMapType===qu,metalnessMap:Et,roughnessMap:R,anisotropy:S,anisotropyMap:rt,clearcoat:k,clearcoatMap:ut,clearcoatNormalMap:qt,clearcoatRoughnessMap:J,dispersion:q,iridescence:j,iridescenceMap:ht,iridescenceThicknessMap:bt,sheen:K,sheenColorMap:Ct,sheenRoughnessMap:dt,specularMap:Kt,specularColorMap:Ft,specularIntensityMap:le,transmission:Mt,transmissionMap:L,thicknessMap:st,gradientMap:W,opaque:A.transparent===!1&&A.blending===Ns&&A.alphaToCoverage===!1,alphaMap:$,alphaTest:ct,alphaHash:ot,combine:A.combine,mapUv:de&&_(A.map.channel),aoMapUv:U&&_(A.aoMap.channel),lightMapUv:tn&&_(A.lightMap.channel),bumpMapUv:Xt&&_(A.bumpMap.channel),normalMapUv:Yt&&_(A.normalMap.channel),displacementMapUv:At&&_(A.displacementMap.channel),emissiveMapUv:fe&&_(A.emissiveMap.channel),metalnessMapUv:Et&&_(A.metalnessMap.channel),roughnessMapUv:R&&_(A.roughnessMap.channel),anisotropyMapUv:rt&&_(A.anisotropyMap.channel),clearcoatMapUv:ut&&_(A.clearcoatMap.channel),clearcoatNormalMapUv:qt&&_(A.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:J&&_(A.clearcoatRoughnessMap.channel),iridescenceMapUv:ht&&_(A.iridescenceMap.channel),iridescenceThicknessMapUv:bt&&_(A.iridescenceThicknessMap.channel),sheenColorMapUv:Ct&&_(A.sheenColorMap.channel),sheenRoughnessMapUv:dt&&_(A.sheenRoughnessMap.channel),specularMapUv:Kt&&_(A.specularMap.channel),specularColorMapUv:Ft&&_(A.specularColorMap.channel),specularIntensityMapUv:le&&_(A.specularIntensityMap.channel),transmissionMapUv:L&&_(A.transmissionMap.channel),thicknessMapUv:st&&_(A.thicknessMap.channel),alphaMapUv:$&&_(A.alphaMap.channel),vertexTangents:!!X.attributes.tangent&&(Yt||S),vertexColors:A.vertexColors,vertexAlphas:A.vertexColors===!0&&!!X.attributes.color&&X.attributes.color.itemSize===4,pointsUvs:D.isPoints===!0&&!!X.attributes.uv&&(de||$),fog:!!z,useFog:A.fog===!0,fogExp2:!!z&&z.isFogExp2,flatShading:A.flatShading===!0,sizeAttenuation:A.sizeAttenuation===!0,logarithmicDepthBuffer:h,reverseDepthBuffer:Tt,skinning:D.isSkinnedMesh===!0,morphTargets:X.morphAttributes.position!==void 0,morphNormals:X.morphAttributes.normal!==void 0,morphColors:X.morphAttributes.color!==void 0,morphTargetsCount:_t,morphTextureStride:Dt,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:A.dithering,shadowMapEnabled:n.shadowMap.enabled&&I.length>0,shadowMapType:n.shadowMap.type,toneMapping:ye,decodeVideoTexture:de&&A.map.isVideoTexture===!0&&Wt.getTransfer(A.map.colorSpace)===ae,decodeVideoTextureEmissive:fe&&A.emissiveMap.isVideoTexture===!0&&Wt.getTransfer(A.emissiveMap.colorSpace)===ae,premultipliedAlpha:A.premultipliedAlpha,doubleSided:A.side===Qt,flipSided:A.side===Ge,useDepthPacking:A.depthPacking>=0,depthPacking:A.depthPacking||0,index0AttributeName:A.index0AttributeName,extensionClipCullDistance:Nt&&A.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Nt&&A.extensions.multiDraw===!0||Bt)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:A.customProgramCacheKey()};return De.vertexUv1s=l.has(1),De.vertexUv2s=l.has(2),De.vertexUv3s=l.has(3),l.clear(),De}function m(A){const y=[];if(A.shaderID?y.push(A.shaderID):(y.push(A.customVertexShaderID),y.push(A.customFragmentShaderID)),A.defines!==void 0)for(const I in A.defines)y.push(I),y.push(A.defines[I]);return A.isRawShaderMaterial===!1&&(M(y,A),v(y,A),y.push(n.outputColorSpace)),y.push(A.customProgramCacheKey),y.join()}function M(A,y){A.push(y.precision),A.push(y.outputColorSpace),A.push(y.envMapMode),A.push(y.envMapCubeUVHeight),A.push(y.mapUv),A.push(y.alphaMapUv),A.push(y.lightMapUv),A.push(y.aoMapUv),A.push(y.bumpMapUv),A.push(y.normalMapUv),A.push(y.displacementMapUv),A.push(y.emissiveMapUv),A.push(y.metalnessMapUv),A.push(y.roughnessMapUv),A.push(y.anisotropyMapUv),A.push(y.clearcoatMapUv),A.push(y.clearcoatNormalMapUv),A.push(y.clearcoatRoughnessMapUv),A.push(y.iridescenceMapUv),A.push(y.iridescenceThicknessMapUv),A.push(y.sheenColorMapUv),A.push(y.sheenRoughnessMapUv),A.push(y.specularMapUv),A.push(y.specularColorMapUv),A.push(y.specularIntensityMapUv),A.push(y.transmissionMapUv),A.push(y.thicknessMapUv),A.push(y.combine),A.push(y.fogExp2),A.push(y.sizeAttenuation),A.push(y.morphTargetsCount),A.push(y.morphAttributeCount),A.push(y.numDirLights),A.push(y.numPointLights),A.push(y.numSpotLights),A.push(y.numSpotLightMaps),A.push(y.numHemiLights),A.push(y.numRectAreaLights),A.push(y.numDirLightShadows),A.push(y.numPointLightShadows),A.push(y.numSpotLightShadows),A.push(y.numSpotLightShadowsWithMaps),A.push(y.numLightProbes),A.push(y.shadowMapType),A.push(y.toneMapping),A.push(y.numClippingPlanes),A.push(y.numClipIntersection),A.push(y.depthPacking)}function v(A,y){a.disableAll(),y.supportsVertexTextures&&a.enable(0),y.instancing&&a.enable(1),y.instancingColor&&a.enable(2),y.instancingMorph&&a.enable(3),y.matcap&&a.enable(4),y.envMap&&a.enable(5),y.normalMapObjectSpace&&a.enable(6),y.normalMapTangentSpace&&a.enable(7),y.clearcoat&&a.enable(8),y.iridescence&&a.enable(9),y.alphaTest&&a.enable(10),y.vertexColors&&a.enable(11),y.vertexAlphas&&a.enable(12),y.vertexUv1s&&a.enable(13),y.vertexUv2s&&a.enable(14),y.vertexUv3s&&a.enable(15),y.vertexTangents&&a.enable(16),y.anisotropy&&a.enable(17),y.alphaHash&&a.enable(18),y.batching&&a.enable(19),y.dispersion&&a.enable(20),y.batchingColor&&a.enable(21),A.push(a.mask),a.disableAll(),y.fog&&a.enable(0),y.useFog&&a.enable(1),y.flatShading&&a.enable(2),y.logarithmicDepthBuffer&&a.enable(3),y.reverseDepthBuffer&&a.enable(4),y.skinning&&a.enable(5),y.morphTargets&&a.enable(6),y.morphNormals&&a.enable(7),y.morphColors&&a.enable(8),y.premultipliedAlpha&&a.enable(9),y.shadowMapEnabled&&a.enable(10),y.doubleSided&&a.enable(11),y.flipSided&&a.enable(12),y.useDepthPacking&&a.enable(13),y.dithering&&a.enable(14),y.transmission&&a.enable(15),y.sheen&&a.enable(16),y.opaque&&a.enable(17),y.pointsUvs&&a.enable(18),y.decodeVideoTexture&&a.enable(19),y.decodeVideoTextureEmissive&&a.enable(20),y.alphaToCoverage&&a.enable(21),A.push(a.mask)}function x(A){const y=p[A.type];let I;if(y){const F=Rn[y];I=TM.clone(F.uniforms)}else I=A.uniforms;return I}function w(A,y){let I;for(let F=0,D=u.length;F<D;F++){const z=u[F];if(z.cacheKey===y){I=z,++I.usedTimes;break}}return I===void 0&&(I=new FS(n,y,A,r),u.push(I)),I}function E(A){if(--A.usedTimes===0){const y=u.indexOf(A);u[y]=u[u.length-1],u.pop(),A.destroy()}}function b(A){c.remove(A)}function C(){c.dispose()}return{getParameters:g,getProgramCacheKey:m,getUniforms:x,acquireProgram:w,releaseProgram:E,releaseShaderCache:b,programs:u,dispose:C}}function GS(){let n=new WeakMap;function t(o){return n.has(o)}function e(o){let a=n.get(o);return a===void 0&&(a={},n.set(o,a)),a}function i(o){n.delete(o)}function s(o,a,c){n.get(o)[a]=c}function r(){n=new WeakMap}return{has:t,get:e,remove:i,update:s,dispose:r}}function VS(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.material.id!==t.material.id?n.material.id-t.material.id:n.z!==t.z?n.z-t.z:n.id-t.id}function Zd(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.z!==t.z?t.z-n.z:n.id-t.id}function jd(){const n=[];let t=0;const e=[],i=[],s=[];function r(){t=0,e.length=0,i.length=0,s.length=0}function o(h,d,f,p,_,g){let m=n[t];return m===void 0?(m={id:h.id,object:h,geometry:d,material:f,groupOrder:p,renderOrder:h.renderOrder,z:_,group:g},n[t]=m):(m.id=h.id,m.object=h,m.geometry=d,m.material=f,m.groupOrder=p,m.renderOrder=h.renderOrder,m.z=_,m.group=g),t++,m}function a(h,d,f,p,_,g){const m=o(h,d,f,p,_,g);f.transmission>0?i.push(m):f.transparent===!0?s.push(m):e.push(m)}function c(h,d,f,p,_,g){const m=o(h,d,f,p,_,g);f.transmission>0?i.unshift(m):f.transparent===!0?s.unshift(m):e.unshift(m)}function l(h,d){e.length>1&&e.sort(h||VS),i.length>1&&i.sort(d||Zd),s.length>1&&s.sort(d||Zd)}function u(){for(let h=t,d=n.length;h<d;h++){const f=n[h];if(f.id===null)break;f.id=null,f.object=null,f.geometry=null,f.material=null,f.group=null}}return{opaque:e,transmissive:i,transparent:s,init:r,push:a,unshift:c,finish:u,sort:l}}function WS(){let n=new WeakMap;function t(i,s){const r=n.get(i);let o;return r===void 0?(o=new jd,n.set(i,[o])):s>=r.length?(o=new jd,r.push(o)):o=r[s],o}function e(){n=new WeakMap}return{get:t,dispose:e}}function XS(){const n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new P,color:new xt};break;case"SpotLight":e={position:new P,direction:new P,color:new xt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new P,color:new xt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new P,skyColor:new xt,groundColor:new xt};break;case"RectAreaLight":e={color:new xt,position:new P,halfWidth:new P,halfHeight:new P};break}return n[t.id]=e,e}}}function YS(){const n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new St};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new St};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new St,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[t.id]=e,e}}}let KS=0;function qS(n,t){return(t.castShadow?2:0)-(n.castShadow?2:0)+(t.map?1:0)-(n.map?1:0)}function $S(n){const t=new XS,e=YS(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)i.probe.push(new P);const s=new P,r=new wt,o=new wt;function a(l){let u=0,h=0,d=0;for(let A=0;A<9;A++)i.probe[A].set(0,0,0);let f=0,p=0,_=0,g=0,m=0,M=0,v=0,x=0,w=0,E=0,b=0;l.sort(qS);for(let A=0,y=l.length;A<y;A++){const I=l[A],F=I.color,D=I.intensity,z=I.distance,X=I.shadow&&I.shadow.map?I.shadow.map.texture:null;if(I.isAmbientLight)u+=F.r*D,h+=F.g*D,d+=F.b*D;else if(I.isLightProbe){for(let B=0;B<9;B++)i.probe[B].addScaledVector(I.sh.coefficients[B],D);b++}else if(I.isDirectionalLight){const B=t.get(I);if(B.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){const Z=I.shadow,V=e.get(I);V.shadowIntensity=Z.intensity,V.shadowBias=Z.bias,V.shadowNormalBias=Z.normalBias,V.shadowRadius=Z.radius,V.shadowMapSize=Z.mapSize,i.directionalShadow[f]=V,i.directionalShadowMap[f]=X,i.directionalShadowMatrix[f]=I.shadow.matrix,M++}i.directional[f]=B,f++}else if(I.isSpotLight){const B=t.get(I);B.position.setFromMatrixPosition(I.matrixWorld),B.color.copy(F).multiplyScalar(D),B.distance=z,B.coneCos=Math.cos(I.angle),B.penumbraCos=Math.cos(I.angle*(1-I.penumbra)),B.decay=I.decay,i.spot[_]=B;const Z=I.shadow;if(I.map&&(i.spotLightMap[w]=I.map,w++,Z.updateMatrices(I),I.castShadow&&E++),i.spotLightMatrix[_]=Z.matrix,I.castShadow){const V=e.get(I);V.shadowIntensity=Z.intensity,V.shadowBias=Z.bias,V.shadowNormalBias=Z.normalBias,V.shadowRadius=Z.radius,V.shadowMapSize=Z.mapSize,i.spotShadow[_]=V,i.spotShadowMap[_]=X,x++}_++}else if(I.isRectAreaLight){const B=t.get(I);B.color.copy(F).multiplyScalar(D),B.halfWidth.set(I.width*.5,0,0),B.halfHeight.set(0,I.height*.5,0),i.rectArea[g]=B,g++}else if(I.isPointLight){const B=t.get(I);if(B.color.copy(I.color).multiplyScalar(I.intensity),B.distance=I.distance,B.decay=I.decay,I.castShadow){const Z=I.shadow,V=e.get(I);V.shadowIntensity=Z.intensity,V.shadowBias=Z.bias,V.shadowNormalBias=Z.normalBias,V.shadowRadius=Z.radius,V.shadowMapSize=Z.mapSize,V.shadowCameraNear=Z.camera.near,V.shadowCameraFar=Z.camera.far,i.pointShadow[p]=V,i.pointShadowMap[p]=X,i.pointShadowMatrix[p]=I.shadow.matrix,v++}i.point[p]=B,p++}else if(I.isHemisphereLight){const B=t.get(I);B.skyColor.copy(I.color).multiplyScalar(D),B.groundColor.copy(I.groundColor).multiplyScalar(D),i.hemi[m]=B,m++}}g>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=nt.LTC_FLOAT_1,i.rectAreaLTC2=nt.LTC_FLOAT_2):(i.rectAreaLTC1=nt.LTC_HALF_1,i.rectAreaLTC2=nt.LTC_HALF_2)),i.ambient[0]=u,i.ambient[1]=h,i.ambient[2]=d;const C=i.hash;(C.directionalLength!==f||C.pointLength!==p||C.spotLength!==_||C.rectAreaLength!==g||C.hemiLength!==m||C.numDirectionalShadows!==M||C.numPointShadows!==v||C.numSpotShadows!==x||C.numSpotMaps!==w||C.numLightProbes!==b)&&(i.directional.length=f,i.spot.length=_,i.rectArea.length=g,i.point.length=p,i.hemi.length=m,i.directionalShadow.length=M,i.directionalShadowMap.length=M,i.pointShadow.length=v,i.pointShadowMap.length=v,i.spotShadow.length=x,i.spotShadowMap.length=x,i.directionalShadowMatrix.length=M,i.pointShadowMatrix.length=v,i.spotLightMatrix.length=x+w-E,i.spotLightMap.length=w,i.numSpotLightShadowsWithMaps=E,i.numLightProbes=b,C.directionalLength=f,C.pointLength=p,C.spotLength=_,C.rectAreaLength=g,C.hemiLength=m,C.numDirectionalShadows=M,C.numPointShadows=v,C.numSpotShadows=x,C.numSpotMaps=w,C.numLightProbes=b,i.version=KS++)}function c(l,u){let h=0,d=0,f=0,p=0,_=0;const g=u.matrixWorldInverse;for(let m=0,M=l.length;m<M;m++){const v=l[m];if(v.isDirectionalLight){const x=i.directional[h];x.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),x.direction.sub(s),x.direction.transformDirection(g),h++}else if(v.isSpotLight){const x=i.spot[f];x.position.setFromMatrixPosition(v.matrixWorld),x.position.applyMatrix4(g),x.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),x.direction.sub(s),x.direction.transformDirection(g),f++}else if(v.isRectAreaLight){const x=i.rectArea[p];x.position.setFromMatrixPosition(v.matrixWorld),x.position.applyMatrix4(g),o.identity(),r.copy(v.matrixWorld),r.premultiply(g),o.extractRotation(r),x.halfWidth.set(v.width*.5,0,0),x.halfHeight.set(0,v.height*.5,0),x.halfWidth.applyMatrix4(o),x.halfHeight.applyMatrix4(o),p++}else if(v.isPointLight){const x=i.point[d];x.position.setFromMatrixPosition(v.matrixWorld),x.position.applyMatrix4(g),d++}else if(v.isHemisphereLight){const x=i.hemi[_];x.direction.setFromMatrixPosition(v.matrixWorld),x.direction.transformDirection(g),_++}}}return{setup:a,setupView:c,state:i}}function Jd(n){const t=new $S(n),e=[],i=[];function s(u){l.camera=u,e.length=0,i.length=0}function r(u){e.push(u)}function o(u){i.push(u)}function a(){t.setup(e)}function c(u){t.setupView(e,u)}const l={lightsArray:e,shadowsArray:i,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:a,setupLightsView:c,pushLight:r,pushShadow:o}}function ZS(n){let t=new WeakMap;function e(s,r=0){const o=t.get(s);let a;return o===void 0?(a=new Jd(n),t.set(s,[a])):r>=o.length?(a=new Jd(n),o.push(a)):a=o[r],a}function i(){t=new WeakMap}return{get:e,dispose:i}}class jS extends an{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=Cx,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class JS extends an{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}const QS=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,tE=`uniform sampler2D shadow_pass;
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
}`;function eE(n,t,e){let i=new ju;const s=new St,r=new St,o=new Jt,a=new jS({depthPacking:Ix}),c=new JS,l={},u=e.maxTextureSize,h={[si]:Ge,[Ge]:si,[Qt]:Qt},d=new An({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new St},radius:{value:4}},vertexShader:QS,fragmentShader:tE}),f=d.clone();f.defines.HORIZONTAL_PASS=1;const p=new he;p.setAttribute("position",new $t(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new Lt(p,d),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Wm;let m=this.type;this.render=function(E,b,C){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||E.length===0)return;const A=n.getRenderTarget(),y=n.getActiveCubeFace(),I=n.getActiveMipmapLevel(),F=n.state;F.setBlending(Ai),F.buffers.color.setClear(1,1,1,1),F.buffers.depth.setTest(!0),F.setScissorTest(!1);const D=m!==jn&&this.type===jn,z=m===jn&&this.type!==jn;for(let X=0,B=E.length;X<B;X++){const Z=E[X],V=Z.shadow;if(V===void 0){console.warn("THREE.WebGLShadowMap:",Z,"has no shadow.");continue}if(V.autoUpdate===!1&&V.needsUpdate===!1)continue;s.copy(V.mapSize);const et=V.getFrameExtents();if(s.multiply(et),r.copy(V.mapSize),(s.x>u||s.y>u)&&(s.x>u&&(r.x=Math.floor(u/et.x),s.x=r.x*et.x,V.mapSize.x=r.x),s.y>u&&(r.y=Math.floor(u/et.y),s.y=r.y*et.y,V.mapSize.y=r.y)),V.map===null||D===!0||z===!0){const _t=this.type!==jn?{minFilter:Pe,magFilter:Pe}:{};V.map!==null&&V.map.dispose(),V.map=new Ri(s.x,s.y,_t),V.map.texture.name=Z.name+".shadowMap",V.camera.updateProjectionMatrix()}n.setRenderTarget(V.map),n.clear();const lt=V.getViewportCount();for(let _t=0;_t<lt;_t++){const Dt=V.getViewport(_t);o.set(r.x*Dt.x,r.y*Dt.y,r.x*Dt.z,r.y*Dt.w),F.viewport(o),V.updateMatrices(Z,_t),i=V.getFrustum(),x(b,C,V.camera,Z,this.type)}V.isPointLightShadow!==!0&&this.type===jn&&M(V,C),V.needsUpdate=!1}m=this.type,g.needsUpdate=!1,n.setRenderTarget(A,y,I)};function M(E,b){const C=t.update(_);d.defines.VSM_SAMPLES!==E.blurSamples&&(d.defines.VSM_SAMPLES=E.blurSamples,f.defines.VSM_SAMPLES=E.blurSamples,d.needsUpdate=!0,f.needsUpdate=!0),E.mapPass===null&&(E.mapPass=new Ri(s.x,s.y)),d.uniforms.shadow_pass.value=E.map.texture,d.uniforms.resolution.value=E.mapSize,d.uniforms.radius.value=E.radius,n.setRenderTarget(E.mapPass),n.clear(),n.renderBufferDirect(b,null,C,d,_,null),f.uniforms.shadow_pass.value=E.mapPass.texture,f.uniforms.resolution.value=E.mapSize,f.uniforms.radius.value=E.radius,n.setRenderTarget(E.map),n.clear(),n.renderBufferDirect(b,null,C,f,_,null)}function v(E,b,C,A){let y=null;const I=C.isPointLight===!0?E.customDistanceMaterial:E.customDepthMaterial;if(I!==void 0)y=I;else if(y=C.isPointLight===!0?c:a,n.localClippingEnabled&&b.clipShadows===!0&&Array.isArray(b.clippingPlanes)&&b.clippingPlanes.length!==0||b.displacementMap&&b.displacementScale!==0||b.alphaMap&&b.alphaTest>0||b.map&&b.alphaTest>0){const F=y.uuid,D=b.uuid;let z=l[F];z===void 0&&(z={},l[F]=z);let X=z[D];X===void 0&&(X=y.clone(),z[D]=X,b.addEventListener("dispose",w)),y=X}if(y.visible=b.visible,y.wireframe=b.wireframe,A===jn?y.side=b.shadowSide!==null?b.shadowSide:b.side:y.side=b.shadowSide!==null?b.shadowSide:h[b.side],y.alphaMap=b.alphaMap,y.alphaTest=b.alphaTest,y.map=b.map,y.clipShadows=b.clipShadows,y.clippingPlanes=b.clippingPlanes,y.clipIntersection=b.clipIntersection,y.displacementMap=b.displacementMap,y.displacementScale=b.displacementScale,y.displacementBias=b.displacementBias,y.wireframeLinewidth=b.wireframeLinewidth,y.linewidth=b.linewidth,C.isPointLight===!0&&y.isMeshDistanceMaterial===!0){const F=n.properties.get(y);F.light=C}return y}function x(E,b,C,A,y){if(E.visible===!1)return;if(E.layers.test(b.layers)&&(E.isMesh||E.isLine||E.isPoints)&&(E.castShadow||E.receiveShadow&&y===jn)&&(!E.frustumCulled||i.intersectsObject(E))){E.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse,E.matrixWorld);const D=t.update(E),z=E.material;if(Array.isArray(z)){const X=D.groups;for(let B=0,Z=X.length;B<Z;B++){const V=X[B],et=z[V.materialIndex];if(et&&et.visible){const lt=v(E,et,A,y);E.onBeforeShadow(n,E,b,C,D,lt,V),n.renderBufferDirect(C,null,D,lt,E,V),E.onAfterShadow(n,E,b,C,D,lt,V)}}}else if(z.visible){const X=v(E,z,A,y);E.onBeforeShadow(n,E,b,C,D,X,null),n.renderBufferDirect(C,null,D,X,E,null),E.onAfterShadow(n,E,b,C,D,X,null)}}const F=E.children;for(let D=0,z=F.length;D<z;D++)x(F[D],b,C,A,y)}function w(E){E.target.removeEventListener("dispose",w);for(const C in l){const A=l[C],y=E.target.uuid;y in A&&(A[y].dispose(),delete A[y])}}}const nE={[bl]:wl,[Rl]:Pl,[Cl]:Ll,[Hs]:Il,[wl]:bl,[Pl]:Rl,[Ll]:Cl,[Il]:Hs};function iE(n,t){function e(){let L=!1;const st=new Jt;let W=null;const $=new Jt(0,0,0,0);return{setMask:function(ct){W!==ct&&!L&&(n.colorMask(ct,ct,ct,ct),W=ct)},setLocked:function(ct){L=ct},setClear:function(ct,ot,Nt,ye,De){De===!0&&(ct*=ye,ot*=ye,Nt*=ye),st.set(ct,ot,Nt,ye),$.equals(st)===!1&&(n.clearColor(ct,ot,Nt,ye),$.copy(st))},reset:function(){L=!1,W=null,$.set(-1,0,0,0)}}}function i(){let L=!1,st=!1,W=null,$=null,ct=null;return{setReversed:function(ot){if(st!==ot){const Nt=t.get("EXT_clip_control");st?Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.ZERO_TO_ONE_EXT):Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.NEGATIVE_ONE_TO_ONE_EXT);const ye=ct;ct=null,this.setClear(ye)}st=ot},getReversed:function(){return st},setTest:function(ot){ot?it(n.DEPTH_TEST):Tt(n.DEPTH_TEST)},setMask:function(ot){W!==ot&&!L&&(n.depthMask(ot),W=ot)},setFunc:function(ot){if(st&&(ot=nE[ot]),$!==ot){switch(ot){case bl:n.depthFunc(n.NEVER);break;case wl:n.depthFunc(n.ALWAYS);break;case Rl:n.depthFunc(n.LESS);break;case Hs:n.depthFunc(n.LEQUAL);break;case Cl:n.depthFunc(n.EQUAL);break;case Il:n.depthFunc(n.GEQUAL);break;case Pl:n.depthFunc(n.GREATER);break;case Ll:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}$=ot}},setLocked:function(ot){L=ot},setClear:function(ot){ct!==ot&&(st&&(ot=1-ot),n.clearDepth(ot),ct=ot)},reset:function(){L=!1,W=null,$=null,ct=null,st=!1}}}function s(){let L=!1,st=null,W=null,$=null,ct=null,ot=null,Nt=null,ye=null,De=null;return{setTest:function(ne){L||(ne?it(n.STENCIL_TEST):Tt(n.STENCIL_TEST))},setMask:function(ne){st!==ne&&!L&&(n.stencilMask(ne),st=ne)},setFunc:function(ne,fn,Vn){(W!==ne||$!==fn||ct!==Vn)&&(n.stencilFunc(ne,fn,Vn),W=ne,$=fn,ct=Vn)},setOp:function(ne,fn,Vn){(ot!==ne||Nt!==fn||ye!==Vn)&&(n.stencilOp(ne,fn,Vn),ot=ne,Nt=fn,ye=Vn)},setLocked:function(ne){L=ne},setClear:function(ne){De!==ne&&(n.clearStencil(ne),De=ne)},reset:function(){L=!1,st=null,W=null,$=null,ct=null,ot=null,Nt=null,ye=null,De=null}}}const r=new e,o=new i,a=new s,c=new WeakMap,l=new WeakMap;let u={},h={},d=new WeakMap,f=[],p=null,_=!1,g=null,m=null,M=null,v=null,x=null,w=null,E=null,b=new xt(0,0,0),C=0,A=!1,y=null,I=null,F=null,D=null,z=null;const X=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let B=!1,Z=0;const V=n.getParameter(n.VERSION);V.indexOf("WebGL")!==-1?(Z=parseFloat(/^WebGL (\d)/.exec(V)[1]),B=Z>=1):V.indexOf("OpenGL ES")!==-1&&(Z=parseFloat(/^OpenGL ES (\d)/.exec(V)[1]),B=Z>=2);let et=null,lt={};const _t=n.getParameter(n.SCISSOR_BOX),Dt=n.getParameter(n.VIEWPORT),zt=new Jt().fromArray(_t),Y=new Jt().fromArray(Dt);function Q(L,st,W,$){const ct=new Uint8Array(4),ot=n.createTexture();n.bindTexture(L,ot),n.texParameteri(L,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(L,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let Nt=0;Nt<W;Nt++)L===n.TEXTURE_3D||L===n.TEXTURE_2D_ARRAY?n.texImage3D(st,0,n.RGBA,1,1,$,0,n.RGBA,n.UNSIGNED_BYTE,ct):n.texImage2D(st+Nt,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,ct);return ot}const ft={};ft[n.TEXTURE_2D]=Q(n.TEXTURE_2D,n.TEXTURE_2D,1),ft[n.TEXTURE_CUBE_MAP]=Q(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),ft[n.TEXTURE_2D_ARRAY]=Q(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),ft[n.TEXTURE_3D]=Q(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),it(n.DEPTH_TEST),o.setFunc(Hs),Xt(!1),Yt(td),it(n.CULL_FACE),U(Ai);function it(L){u[L]!==!0&&(n.enable(L),u[L]=!0)}function Tt(L){u[L]!==!1&&(n.disable(L),u[L]=!1)}function It(L,st){return h[L]!==st?(n.bindFramebuffer(L,st),h[L]=st,L===n.DRAW_FRAMEBUFFER&&(h[n.FRAMEBUFFER]=st),L===n.FRAMEBUFFER&&(h[n.DRAW_FRAMEBUFFER]=st),!0):!1}function Bt(L,st){let W=f,$=!1;if(L){W=d.get(st),W===void 0&&(W=[],d.set(st,W));const ct=L.textures;if(W.length!==ct.length||W[0]!==n.COLOR_ATTACHMENT0){for(let ot=0,Nt=ct.length;ot<Nt;ot++)W[ot]=n.COLOR_ATTACHMENT0+ot;W.length=ct.length,$=!0}}else W[0]!==n.BACK&&(W[0]=n.BACK,$=!0);$&&n.drawBuffers(W)}function de(L){return p!==L?(n.useProgram(L),p=L,!0):!1}const Gt={[Yi]:n.FUNC_ADD,[ex]:n.FUNC_SUBTRACT,[nx]:n.FUNC_REVERSE_SUBTRACT};Gt[ix]=n.MIN,Gt[sx]=n.MAX;const Vt={[rx]:n.ZERO,[ox]:n.ONE,[ax]:n.SRC_COLOR,[Tl]:n.SRC_ALPHA,[fx]:n.SRC_ALPHA_SATURATE,[hx]:n.DST_COLOR,[lx]:n.DST_ALPHA,[cx]:n.ONE_MINUS_SRC_COLOR,[Al]:n.ONE_MINUS_SRC_ALPHA,[dx]:n.ONE_MINUS_DST_COLOR,[ux]:n.ONE_MINUS_DST_ALPHA,[px]:n.CONSTANT_COLOR,[mx]:n.ONE_MINUS_CONSTANT_COLOR,[gx]:n.CONSTANT_ALPHA,[_x]:n.ONE_MINUS_CONSTANT_ALPHA};function U(L,st,W,$,ct,ot,Nt,ye,De,ne){if(L===Ai){_===!0&&(Tt(n.BLEND),_=!1);return}if(_===!1&&(it(n.BLEND),_=!0),L!==tx){if(L!==g||ne!==A){if((m!==Yi||x!==Yi)&&(n.blendEquation(n.FUNC_ADD),m=Yi,x=Yi),ne)switch(L){case Ns:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Ea:n.blendFunc(n.ONE,n.ONE);break;case ed:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case nd:n.blendFuncSeparate(n.ZERO,n.SRC_COLOR,n.ZERO,n.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}else switch(L){case Ns:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Ea:n.blendFunc(n.SRC_ALPHA,n.ONE);break;case ed:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case nd:n.blendFunc(n.ZERO,n.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}M=null,v=null,w=null,E=null,b.set(0,0,0),C=0,g=L,A=ne}return}ct=ct||st,ot=ot||W,Nt=Nt||$,(st!==m||ct!==x)&&(n.blendEquationSeparate(Gt[st],Gt[ct]),m=st,x=ct),(W!==M||$!==v||ot!==w||Nt!==E)&&(n.blendFuncSeparate(Vt[W],Vt[$],Vt[ot],Vt[Nt]),M=W,v=$,w=ot,E=Nt),(ye.equals(b)===!1||De!==C)&&(n.blendColor(ye.r,ye.g,ye.b,De),b.copy(ye),C=De),g=L,A=!1}function tn(L,st){L.side===Qt?Tt(n.CULL_FACE):it(n.CULL_FACE);let W=L.side===Ge;st&&(W=!W),Xt(W),L.blending===Ns&&L.transparent===!1?U(Ai):U(L.blending,L.blendEquation,L.blendSrc,L.blendDst,L.blendEquationAlpha,L.blendSrcAlpha,L.blendDstAlpha,L.blendColor,L.blendAlpha,L.premultipliedAlpha),o.setFunc(L.depthFunc),o.setTest(L.depthTest),o.setMask(L.depthWrite),r.setMask(L.colorWrite);const $=L.stencilWrite;a.setTest($),$&&(a.setMask(L.stencilWriteMask),a.setFunc(L.stencilFunc,L.stencilRef,L.stencilFuncMask),a.setOp(L.stencilFail,L.stencilZFail,L.stencilZPass)),fe(L.polygonOffset,L.polygonOffsetFactor,L.polygonOffsetUnits),L.alphaToCoverage===!0?it(n.SAMPLE_ALPHA_TO_COVERAGE):Tt(n.SAMPLE_ALPHA_TO_COVERAGE)}function Xt(L){y!==L&&(L?n.frontFace(n.CW):n.frontFace(n.CCW),y=L)}function Yt(L){L!==j_?(it(n.CULL_FACE),L!==I&&(L===td?n.cullFace(n.BACK):L===J_?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):Tt(n.CULL_FACE),I=L}function At(L){L!==F&&(B&&n.lineWidth(L),F=L)}function fe(L,st,W){L?(it(n.POLYGON_OFFSET_FILL),(D!==st||z!==W)&&(n.polygonOffset(st,W),D=st,z=W)):Tt(n.POLYGON_OFFSET_FILL)}function Et(L){L?it(n.SCISSOR_TEST):Tt(n.SCISSOR_TEST)}function R(L){L===void 0&&(L=n.TEXTURE0+X-1),et!==L&&(n.activeTexture(L),et=L)}function S(L,st,W){W===void 0&&(et===null?W=n.TEXTURE0+X-1:W=et);let $=lt[W];$===void 0&&($={type:void 0,texture:void 0},lt[W]=$),($.type!==L||$.texture!==st)&&(et!==W&&(n.activeTexture(W),et=W),n.bindTexture(L,st||ft[L]),$.type=L,$.texture=st)}function k(){const L=lt[et];L!==void 0&&L.type!==void 0&&(n.bindTexture(L.type,null),L.type=void 0,L.texture=void 0)}function q(){try{n.compressedTexImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function j(){try{n.compressedTexImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function K(){try{n.texSubImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Mt(){try{n.texSubImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function rt(){try{n.compressedTexSubImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function ut(){try{n.compressedTexSubImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function qt(){try{n.texStorage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function J(){try{n.texStorage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function ht(){try{n.texImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function bt(){try{n.texImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Ct(L){zt.equals(L)===!1&&(n.scissor(L.x,L.y,L.z,L.w),zt.copy(L))}function dt(L){Y.equals(L)===!1&&(n.viewport(L.x,L.y,L.z,L.w),Y.copy(L))}function Kt(L,st){let W=l.get(st);W===void 0&&(W=new WeakMap,l.set(st,W));let $=W.get(L);$===void 0&&($=n.getUniformBlockIndex(st,L.name),W.set(L,$))}function Ft(L,st){const $=l.get(st).get(L);c.get(st)!==$&&(n.uniformBlockBinding(st,$,L.__bindingPointIndex),c.set(st,$))}function le(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),o.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),u={},et=null,lt={},h={},d=new WeakMap,f=[],p=null,_=!1,g=null,m=null,M=null,v=null,x=null,w=null,E=null,b=new xt(0,0,0),C=0,A=!1,y=null,I=null,F=null,D=null,z=null,zt.set(0,0,n.canvas.width,n.canvas.height),Y.set(0,0,n.canvas.width,n.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:it,disable:Tt,bindFramebuffer:It,drawBuffers:Bt,useProgram:de,setBlending:U,setMaterial:tn,setFlipSided:Xt,setCullFace:Yt,setLineWidth:At,setPolygonOffset:fe,setScissorTest:Et,activeTexture:R,bindTexture:S,unbindTexture:k,compressedTexImage2D:q,compressedTexImage3D:j,texImage2D:ht,texImage3D:bt,updateUBOMapping:Kt,uniformBlockBinding:Ft,texStorage2D:qt,texStorage3D:J,texSubImage2D:K,texSubImage3D:Mt,compressedTexSubImage2D:rt,compressedTexSubImage3D:ut,scissor:Ct,viewport:dt,reset:le}}function Qd(n,t,e,i){const s=sE(i);switch(e){case jm:return n*t;case Qm:return n*t;case tg:return n*t*2;case Wu:return n*t/s.components*s.byteLength;case Xu:return n*t/s.components*s.byteLength;case eg:return n*t*2/s.components*s.byteLength;case Yu:return n*t*2/s.components*s.byteLength;case Jm:return n*t*3/s.components*s.byteLength;case ke:return n*t*4/s.components*s.byteLength;case Ku:return n*t*4/s.components*s.byteLength;case da:case fa:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case pa:case ma:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case Ol:case kl:return Math.max(n,16)*Math.max(t,8)/4;case Ul:case Fl:return Math.max(n,8)*Math.max(t,8)/2;case Bl:case Hl:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case zl:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case Gl:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case Vl:return Math.floor((n+4)/5)*Math.floor((t+3)/4)*16;case Wl:return Math.floor((n+4)/5)*Math.floor((t+4)/5)*16;case Xl:return Math.floor((n+5)/6)*Math.floor((t+4)/5)*16;case Yl:return Math.floor((n+5)/6)*Math.floor((t+5)/6)*16;case Kl:return Math.floor((n+7)/8)*Math.floor((t+4)/5)*16;case ql:return Math.floor((n+7)/8)*Math.floor((t+5)/6)*16;case $l:return Math.floor((n+7)/8)*Math.floor((t+7)/8)*16;case Zl:return Math.floor((n+9)/10)*Math.floor((t+4)/5)*16;case jl:return Math.floor((n+9)/10)*Math.floor((t+5)/6)*16;case Jl:return Math.floor((n+9)/10)*Math.floor((t+7)/8)*16;case Ql:return Math.floor((n+9)/10)*Math.floor((t+9)/10)*16;case tu:return Math.floor((n+11)/12)*Math.floor((t+9)/10)*16;case eu:return Math.floor((n+11)/12)*Math.floor((t+11)/12)*16;case ga:case nu:case iu:return Math.ceil(n/4)*Math.ceil(t/4)*16;case ng:case su:return Math.ceil(n/4)*Math.ceil(t/4)*8;case ru:case ou:return Math.ceil(n/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function sE(n){switch(n){case Nn:case qm:return{byteLength:1,components:1};case jr:case $m:case nr:return{byteLength:2,components:1};case Gu:case Vu:return{byteLength:2,components:4};case $i:case zu:case yn:return{byteLength:4,components:1};case Zm:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${n}.`)}function rE(n,t,e,i,s,r,o){const a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new St,u=new WeakMap;let h;const d=new WeakMap;let f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(R,S){return f?new OffscreenCanvas(R,S):to("canvas")}function _(R,S,k){let q=1;const j=Et(R);if((j.width>k||j.height>k)&&(q=k/Math.max(j.width,j.height)),q<1)if(typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&R instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&R instanceof ImageBitmap||typeof VideoFrame<"u"&&R instanceof VideoFrame){const K=Math.floor(q*j.width),Mt=Math.floor(q*j.height);h===void 0&&(h=p(K,Mt));const rt=S?p(K,Mt):h;return rt.width=K,rt.height=Mt,rt.getContext("2d").drawImage(R,0,0,K,Mt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+j.width+"x"+j.height+") to ("+K+"x"+Mt+")."),rt}else return"data"in R&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+j.width+"x"+j.height+")."),R;return R}function g(R){return R.generateMipmaps}function m(R){n.generateMipmap(R)}function M(R){return R.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:R.isWebGL3DRenderTarget?n.TEXTURE_3D:R.isWebGLArrayRenderTarget||R.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function v(R,S,k,q,j=!1){if(R!==null){if(n[R]!==void 0)return n[R];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+R+"'")}let K=S;if(S===n.RED&&(k===n.FLOAT&&(K=n.R32F),k===n.HALF_FLOAT&&(K=n.R16F),k===n.UNSIGNED_BYTE&&(K=n.R8)),S===n.RED_INTEGER&&(k===n.UNSIGNED_BYTE&&(K=n.R8UI),k===n.UNSIGNED_SHORT&&(K=n.R16UI),k===n.UNSIGNED_INT&&(K=n.R32UI),k===n.BYTE&&(K=n.R8I),k===n.SHORT&&(K=n.R16I),k===n.INT&&(K=n.R32I)),S===n.RG&&(k===n.FLOAT&&(K=n.RG32F),k===n.HALF_FLOAT&&(K=n.RG16F),k===n.UNSIGNED_BYTE&&(K=n.RG8)),S===n.RG_INTEGER&&(k===n.UNSIGNED_BYTE&&(K=n.RG8UI),k===n.UNSIGNED_SHORT&&(K=n.RG16UI),k===n.UNSIGNED_INT&&(K=n.RG32UI),k===n.BYTE&&(K=n.RG8I),k===n.SHORT&&(K=n.RG16I),k===n.INT&&(K=n.RG32I)),S===n.RGB_INTEGER&&(k===n.UNSIGNED_BYTE&&(K=n.RGB8UI),k===n.UNSIGNED_SHORT&&(K=n.RGB16UI),k===n.UNSIGNED_INT&&(K=n.RGB32UI),k===n.BYTE&&(K=n.RGB8I),k===n.SHORT&&(K=n.RGB16I),k===n.INT&&(K=n.RGB32I)),S===n.RGBA_INTEGER&&(k===n.UNSIGNED_BYTE&&(K=n.RGBA8UI),k===n.UNSIGNED_SHORT&&(K=n.RGBA16UI),k===n.UNSIGNED_INT&&(K=n.RGBA32UI),k===n.BYTE&&(K=n.RGBA8I),k===n.SHORT&&(K=n.RGBA16I),k===n.INT&&(K=n.RGBA32I)),S===n.RGB&&k===n.UNSIGNED_INT_5_9_9_9_REV&&(K=n.RGB9_E5),S===n.RGBA){const Mt=j?tc:Wt.getTransfer(q);k===n.FLOAT&&(K=n.RGBA32F),k===n.HALF_FLOAT&&(K=n.RGBA16F),k===n.UNSIGNED_BYTE&&(K=Mt===ae?n.SRGB8_ALPHA8:n.RGBA8),k===n.UNSIGNED_SHORT_4_4_4_4&&(K=n.RGBA4),k===n.UNSIGNED_SHORT_5_5_5_1&&(K=n.RGB5_A1)}return(K===n.R16F||K===n.R32F||K===n.RG16F||K===n.RG32F||K===n.RGBA16F||K===n.RGBA32F)&&t.get("EXT_color_buffer_float"),K}function x(R,S){let k;return R?S===null||S===$i||S===Vs?k=n.DEPTH24_STENCIL8:S===yn?k=n.DEPTH32F_STENCIL8:S===jr&&(k=n.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):S===null||S===$i||S===Vs?k=n.DEPTH_COMPONENT24:S===yn?k=n.DEPTH_COMPONENT32F:S===jr&&(k=n.DEPTH_COMPONENT16),k}function w(R,S){return g(R)===!0||R.isFramebufferTexture&&R.minFilter!==Pe&&R.minFilter!==xe?Math.log2(Math.max(S.width,S.height))+1:R.mipmaps!==void 0&&R.mipmaps.length>0?R.mipmaps.length:R.isCompressedTexture&&Array.isArray(R.image)?S.mipmaps.length:1}function E(R){const S=R.target;S.removeEventListener("dispose",E),C(S),S.isVideoTexture&&u.delete(S)}function b(R){const S=R.target;S.removeEventListener("dispose",b),y(S)}function C(R){const S=i.get(R);if(S.__webglInit===void 0)return;const k=R.source,q=d.get(k);if(q){const j=q[S.__cacheKey];j.usedTimes--,j.usedTimes===0&&A(R),Object.keys(q).length===0&&d.delete(k)}i.remove(R)}function A(R){const S=i.get(R);n.deleteTexture(S.__webglTexture);const k=R.source,q=d.get(k);delete q[S.__cacheKey],o.memory.textures--}function y(R){const S=i.get(R);if(R.depthTexture&&(R.depthTexture.dispose(),i.remove(R.depthTexture)),R.isWebGLCubeRenderTarget)for(let q=0;q<6;q++){if(Array.isArray(S.__webglFramebuffer[q]))for(let j=0;j<S.__webglFramebuffer[q].length;j++)n.deleteFramebuffer(S.__webglFramebuffer[q][j]);else n.deleteFramebuffer(S.__webglFramebuffer[q]);S.__webglDepthbuffer&&n.deleteRenderbuffer(S.__webglDepthbuffer[q])}else{if(Array.isArray(S.__webglFramebuffer))for(let q=0;q<S.__webglFramebuffer.length;q++)n.deleteFramebuffer(S.__webglFramebuffer[q]);else n.deleteFramebuffer(S.__webglFramebuffer);if(S.__webglDepthbuffer&&n.deleteRenderbuffer(S.__webglDepthbuffer),S.__webglMultisampledFramebuffer&&n.deleteFramebuffer(S.__webglMultisampledFramebuffer),S.__webglColorRenderbuffer)for(let q=0;q<S.__webglColorRenderbuffer.length;q++)S.__webglColorRenderbuffer[q]&&n.deleteRenderbuffer(S.__webglColorRenderbuffer[q]);S.__webglDepthRenderbuffer&&n.deleteRenderbuffer(S.__webglDepthRenderbuffer)}const k=R.textures;for(let q=0,j=k.length;q<j;q++){const K=i.get(k[q]);K.__webglTexture&&(n.deleteTexture(K.__webglTexture),o.memory.textures--),i.remove(k[q])}i.remove(R)}let I=0;function F(){I=0}function D(){const R=I;return R>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+R+" texture units while this GPU supports only "+s.maxTextures),I+=1,R}function z(R){const S=[];return S.push(R.wrapS),S.push(R.wrapT),S.push(R.wrapR||0),S.push(R.magFilter),S.push(R.minFilter),S.push(R.anisotropy),S.push(R.internalFormat),S.push(R.format),S.push(R.type),S.push(R.generateMipmaps),S.push(R.premultiplyAlpha),S.push(R.flipY),S.push(R.unpackAlignment),S.push(R.colorSpace),S.join()}function X(R,S){const k=i.get(R);if(R.isVideoTexture&&At(R),R.isRenderTargetTexture===!1&&R.version>0&&k.__version!==R.version){const q=R.image;if(q===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(q.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Y(k,R,S);return}}e.bindTexture(n.TEXTURE_2D,k.__webglTexture,n.TEXTURE0+S)}function B(R,S){const k=i.get(R);if(R.version>0&&k.__version!==R.version){Y(k,R,S);return}e.bindTexture(n.TEXTURE_2D_ARRAY,k.__webglTexture,n.TEXTURE0+S)}function Z(R,S){const k=i.get(R);if(R.version>0&&k.__version!==R.version){Y(k,R,S);return}e.bindTexture(n.TEXTURE_3D,k.__webglTexture,n.TEXTURE0+S)}function V(R,S){const k=i.get(R);if(R.version>0&&k.__version!==R.version){Q(k,R,S);return}e.bindTexture(n.TEXTURE_CUBE_MAP,k.__webglTexture,n.TEXTURE0+S)}const et={[Ke]:n.REPEAT,[yi]:n.CLAMP_TO_EDGE,[Ta]:n.MIRRORED_REPEAT},lt={[Pe]:n.NEAREST,[Km]:n.NEAREST_MIPMAP_NEAREST,[Lr]:n.NEAREST_MIPMAP_LINEAR,[xe]:n.LINEAR,[ha]:n.LINEAR_MIPMAP_NEAREST,[Cn]:n.LINEAR_MIPMAP_LINEAR},_t={[Nx]:n.NEVER,[Hx]:n.ALWAYS,[Ux]:n.LESS,[sg]:n.LEQUAL,[Ox]:n.EQUAL,[Bx]:n.GEQUAL,[Fx]:n.GREATER,[kx]:n.NOTEQUAL};function Dt(R,S){if(S.type===yn&&t.has("OES_texture_float_linear")===!1&&(S.magFilter===xe||S.magFilter===ha||S.magFilter===Lr||S.magFilter===Cn||S.minFilter===xe||S.minFilter===ha||S.minFilter===Lr||S.minFilter===Cn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(R,n.TEXTURE_WRAP_S,et[S.wrapS]),n.texParameteri(R,n.TEXTURE_WRAP_T,et[S.wrapT]),(R===n.TEXTURE_3D||R===n.TEXTURE_2D_ARRAY)&&n.texParameteri(R,n.TEXTURE_WRAP_R,et[S.wrapR]),n.texParameteri(R,n.TEXTURE_MAG_FILTER,lt[S.magFilter]),n.texParameteri(R,n.TEXTURE_MIN_FILTER,lt[S.minFilter]),S.compareFunction&&(n.texParameteri(R,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(R,n.TEXTURE_COMPARE_FUNC,_t[S.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(S.magFilter===Pe||S.minFilter!==Lr&&S.minFilter!==Cn||S.type===yn&&t.has("OES_texture_float_linear")===!1)return;if(S.anisotropy>1||i.get(S).__currentAnisotropy){const k=t.get("EXT_texture_filter_anisotropic");n.texParameterf(R,k.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(S.anisotropy,s.getMaxAnisotropy())),i.get(S).__currentAnisotropy=S.anisotropy}}}function zt(R,S){let k=!1;R.__webglInit===void 0&&(R.__webglInit=!0,S.addEventListener("dispose",E));const q=S.source;let j=d.get(q);j===void 0&&(j={},d.set(q,j));const K=z(S);if(K!==R.__cacheKey){j[K]===void 0&&(j[K]={texture:n.createTexture(),usedTimes:0},o.memory.textures++,k=!0),j[K].usedTimes++;const Mt=j[R.__cacheKey];Mt!==void 0&&(j[R.__cacheKey].usedTimes--,Mt.usedTimes===0&&A(S)),R.__cacheKey=K,R.__webglTexture=j[K].texture}return k}function Y(R,S,k){let q=n.TEXTURE_2D;(S.isDataArrayTexture||S.isCompressedArrayTexture)&&(q=n.TEXTURE_2D_ARRAY),S.isData3DTexture&&(q=n.TEXTURE_3D);const j=zt(R,S),K=S.source;e.bindTexture(q,R.__webglTexture,n.TEXTURE0+k);const Mt=i.get(K);if(K.version!==Mt.__version||j===!0){e.activeTexture(n.TEXTURE0+k);const rt=Wt.getPrimaries(Wt.workingColorSpace),ut=S.colorSpace===Qn?null:Wt.getPrimaries(S.colorSpace),qt=S.colorSpace===Qn||rt===ut?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,S.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,S.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,S.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,qt);let J=_(S.image,!1,s.maxTextureSize);J=fe(S,J);const ht=r.convert(S.format,S.colorSpace),bt=r.convert(S.type);let Ct=v(S.internalFormat,ht,bt,S.colorSpace,S.isVideoTexture);Dt(q,S);let dt;const Kt=S.mipmaps,Ft=S.isVideoTexture!==!0,le=Mt.__version===void 0||j===!0,L=K.dataReady,st=w(S,J);if(S.isDepthTexture)Ct=x(S.format===Ws,S.type),le&&(Ft?e.texStorage2D(n.TEXTURE_2D,1,Ct,J.width,J.height):e.texImage2D(n.TEXTURE_2D,0,Ct,J.width,J.height,0,ht,bt,null));else if(S.isDataTexture)if(Kt.length>0){Ft&&le&&e.texStorage2D(n.TEXTURE_2D,st,Ct,Kt[0].width,Kt[0].height);for(let W=0,$=Kt.length;W<$;W++)dt=Kt[W],Ft?L&&e.texSubImage2D(n.TEXTURE_2D,W,0,0,dt.width,dt.height,ht,bt,dt.data):e.texImage2D(n.TEXTURE_2D,W,Ct,dt.width,dt.height,0,ht,bt,dt.data);S.generateMipmaps=!1}else Ft?(le&&e.texStorage2D(n.TEXTURE_2D,st,Ct,J.width,J.height),L&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,J.width,J.height,ht,bt,J.data)):e.texImage2D(n.TEXTURE_2D,0,Ct,J.width,J.height,0,ht,bt,J.data);else if(S.isCompressedTexture)if(S.isCompressedArrayTexture){Ft&&le&&e.texStorage3D(n.TEXTURE_2D_ARRAY,st,Ct,Kt[0].width,Kt[0].height,J.depth);for(let W=0,$=Kt.length;W<$;W++)if(dt=Kt[W],S.format!==ke)if(ht!==null)if(Ft){if(L)if(S.layerUpdates.size>0){const ct=Qd(dt.width,dt.height,S.format,S.type);for(const ot of S.layerUpdates){const Nt=dt.data.subarray(ot*ct/dt.data.BYTES_PER_ELEMENT,(ot+1)*ct/dt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,W,0,0,ot,dt.width,dt.height,1,ht,Nt)}S.clearLayerUpdates()}else e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,W,0,0,0,dt.width,dt.height,J.depth,ht,dt.data)}else e.compressedTexImage3D(n.TEXTURE_2D_ARRAY,W,Ct,dt.width,dt.height,J.depth,0,dt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Ft?L&&e.texSubImage3D(n.TEXTURE_2D_ARRAY,W,0,0,0,dt.width,dt.height,J.depth,ht,bt,dt.data):e.texImage3D(n.TEXTURE_2D_ARRAY,W,Ct,dt.width,dt.height,J.depth,0,ht,bt,dt.data)}else{Ft&&le&&e.texStorage2D(n.TEXTURE_2D,st,Ct,Kt[0].width,Kt[0].height);for(let W=0,$=Kt.length;W<$;W++)dt=Kt[W],S.format!==ke?ht!==null?Ft?L&&e.compressedTexSubImage2D(n.TEXTURE_2D,W,0,0,dt.width,dt.height,ht,dt.data):e.compressedTexImage2D(n.TEXTURE_2D,W,Ct,dt.width,dt.height,0,dt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Ft?L&&e.texSubImage2D(n.TEXTURE_2D,W,0,0,dt.width,dt.height,ht,bt,dt.data):e.texImage2D(n.TEXTURE_2D,W,Ct,dt.width,dt.height,0,ht,bt,dt.data)}else if(S.isDataArrayTexture)if(Ft){if(le&&e.texStorage3D(n.TEXTURE_2D_ARRAY,st,Ct,J.width,J.height,J.depth),L)if(S.layerUpdates.size>0){const W=Qd(J.width,J.height,S.format,S.type);for(const $ of S.layerUpdates){const ct=J.data.subarray($*W/J.data.BYTES_PER_ELEMENT,($+1)*W/J.data.BYTES_PER_ELEMENT);e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,$,J.width,J.height,1,ht,bt,ct)}S.clearLayerUpdates()}else e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,J.width,J.height,J.depth,ht,bt,J.data)}else e.texImage3D(n.TEXTURE_2D_ARRAY,0,Ct,J.width,J.height,J.depth,0,ht,bt,J.data);else if(S.isData3DTexture)Ft?(le&&e.texStorage3D(n.TEXTURE_3D,st,Ct,J.width,J.height,J.depth),L&&e.texSubImage3D(n.TEXTURE_3D,0,0,0,0,J.width,J.height,J.depth,ht,bt,J.data)):e.texImage3D(n.TEXTURE_3D,0,Ct,J.width,J.height,J.depth,0,ht,bt,J.data);else if(S.isFramebufferTexture){if(le)if(Ft)e.texStorage2D(n.TEXTURE_2D,st,Ct,J.width,J.height);else{let W=J.width,$=J.height;for(let ct=0;ct<st;ct++)e.texImage2D(n.TEXTURE_2D,ct,Ct,W,$,0,ht,bt,null),W>>=1,$>>=1}}else if(Kt.length>0){if(Ft&&le){const W=Et(Kt[0]);e.texStorage2D(n.TEXTURE_2D,st,Ct,W.width,W.height)}for(let W=0,$=Kt.length;W<$;W++)dt=Kt[W],Ft?L&&e.texSubImage2D(n.TEXTURE_2D,W,0,0,ht,bt,dt):e.texImage2D(n.TEXTURE_2D,W,Ct,ht,bt,dt);S.generateMipmaps=!1}else if(Ft){if(le){const W=Et(J);e.texStorage2D(n.TEXTURE_2D,st,Ct,W.width,W.height)}L&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,ht,bt,J)}else e.texImage2D(n.TEXTURE_2D,0,Ct,ht,bt,J);g(S)&&m(q),Mt.__version=K.version,S.onUpdate&&S.onUpdate(S)}R.__version=S.version}function Q(R,S,k){if(S.image.length!==6)return;const q=zt(R,S),j=S.source;e.bindTexture(n.TEXTURE_CUBE_MAP,R.__webglTexture,n.TEXTURE0+k);const K=i.get(j);if(j.version!==K.__version||q===!0){e.activeTexture(n.TEXTURE0+k);const Mt=Wt.getPrimaries(Wt.workingColorSpace),rt=S.colorSpace===Qn?null:Wt.getPrimaries(S.colorSpace),ut=S.colorSpace===Qn||Mt===rt?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,S.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,S.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,S.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,ut);const qt=S.isCompressedTexture||S.image[0].isCompressedTexture,J=S.image[0]&&S.image[0].isDataTexture,ht=[];for(let $=0;$<6;$++)!qt&&!J?ht[$]=_(S.image[$],!0,s.maxCubemapSize):ht[$]=J?S.image[$].image:S.image[$],ht[$]=fe(S,ht[$]);const bt=ht[0],Ct=r.convert(S.format,S.colorSpace),dt=r.convert(S.type),Kt=v(S.internalFormat,Ct,dt,S.colorSpace),Ft=S.isVideoTexture!==!0,le=K.__version===void 0||q===!0,L=j.dataReady;let st=w(S,bt);Dt(n.TEXTURE_CUBE_MAP,S);let W;if(qt){Ft&&le&&e.texStorage2D(n.TEXTURE_CUBE_MAP,st,Kt,bt.width,bt.height);for(let $=0;$<6;$++){W=ht[$].mipmaps;for(let ct=0;ct<W.length;ct++){const ot=W[ct];S.format!==ke?Ct!==null?Ft?L&&e.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,ct,0,0,ot.width,ot.height,Ct,ot.data):e.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,ct,Kt,ot.width,ot.height,0,ot.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ft?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,ct,0,0,ot.width,ot.height,Ct,dt,ot.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,ct,Kt,ot.width,ot.height,0,Ct,dt,ot.data)}}}else{if(W=S.mipmaps,Ft&&le){W.length>0&&st++;const $=Et(ht[0]);e.texStorage2D(n.TEXTURE_CUBE_MAP,st,Kt,$.width,$.height)}for(let $=0;$<6;$++)if(J){Ft?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,0,0,ht[$].width,ht[$].height,Ct,dt,ht[$].data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,Kt,ht[$].width,ht[$].height,0,Ct,dt,ht[$].data);for(let ct=0;ct<W.length;ct++){const Nt=W[ct].image[$].image;Ft?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,ct+1,0,0,Nt.width,Nt.height,Ct,dt,Nt.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,ct+1,Kt,Nt.width,Nt.height,0,Ct,dt,Nt.data)}}else{Ft?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,0,0,Ct,dt,ht[$]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,Kt,Ct,dt,ht[$]);for(let ct=0;ct<W.length;ct++){const ot=W[ct];Ft?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,ct+1,0,0,Ct,dt,ot.image[$]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+$,ct+1,Kt,Ct,dt,ot.image[$])}}}g(S)&&m(n.TEXTURE_CUBE_MAP),K.__version=j.version,S.onUpdate&&S.onUpdate(S)}R.__version=S.version}function ft(R,S,k,q,j,K){const Mt=r.convert(k.format,k.colorSpace),rt=r.convert(k.type),ut=v(k.internalFormat,Mt,rt,k.colorSpace),qt=i.get(S),J=i.get(k);if(J.__renderTarget=S,!qt.__hasExternalTextures){const ht=Math.max(1,S.width>>K),bt=Math.max(1,S.height>>K);j===n.TEXTURE_3D||j===n.TEXTURE_2D_ARRAY?e.texImage3D(j,K,ut,ht,bt,S.depth,0,Mt,rt,null):e.texImage2D(j,K,ut,ht,bt,0,Mt,rt,null)}e.bindFramebuffer(n.FRAMEBUFFER,R),Yt(S)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,q,j,J.__webglTexture,0,Xt(S)):(j===n.TEXTURE_2D||j>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&j<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,q,j,J.__webglTexture,K),e.bindFramebuffer(n.FRAMEBUFFER,null)}function it(R,S,k){if(n.bindRenderbuffer(n.RENDERBUFFER,R),S.depthBuffer){const q=S.depthTexture,j=q&&q.isDepthTexture?q.type:null,K=x(S.stencilBuffer,j),Mt=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,rt=Xt(S);Yt(S)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,rt,K,S.width,S.height):k?n.renderbufferStorageMultisample(n.RENDERBUFFER,rt,K,S.width,S.height):n.renderbufferStorage(n.RENDERBUFFER,K,S.width,S.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,Mt,n.RENDERBUFFER,R)}else{const q=S.textures;for(let j=0;j<q.length;j++){const K=q[j],Mt=r.convert(K.format,K.colorSpace),rt=r.convert(K.type),ut=v(K.internalFormat,Mt,rt,K.colorSpace),qt=Xt(S);k&&Yt(S)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,qt,ut,S.width,S.height):Yt(S)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,qt,ut,S.width,S.height):n.renderbufferStorage(n.RENDERBUFFER,ut,S.width,S.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function Tt(R,S){if(S&&S.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(n.FRAMEBUFFER,R),!(S.depthTexture&&S.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const q=i.get(S.depthTexture);q.__renderTarget=S,(!q.__webglTexture||S.depthTexture.image.width!==S.width||S.depthTexture.image.height!==S.height)&&(S.depthTexture.image.width=S.width,S.depthTexture.image.height=S.height,S.depthTexture.needsUpdate=!0),X(S.depthTexture,0);const j=q.__webglTexture,K=Xt(S);if(S.depthTexture.format===Us)Yt(S)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,j,0,K):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,j,0);else if(S.depthTexture.format===Ws)Yt(S)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,j,0,K):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,j,0);else throw new Error("Unknown depthTexture format")}function It(R){const S=i.get(R),k=R.isWebGLCubeRenderTarget===!0;if(S.__boundDepthTexture!==R.depthTexture){const q=R.depthTexture;if(S.__depthDisposeCallback&&S.__depthDisposeCallback(),q){const j=()=>{delete S.__boundDepthTexture,delete S.__depthDisposeCallback,q.removeEventListener("dispose",j)};q.addEventListener("dispose",j),S.__depthDisposeCallback=j}S.__boundDepthTexture=q}if(R.depthTexture&&!S.__autoAllocateDepthBuffer){if(k)throw new Error("target.depthTexture not supported in Cube render targets");Tt(S.__webglFramebuffer,R)}else if(k){S.__webglDepthbuffer=[];for(let q=0;q<6;q++)if(e.bindFramebuffer(n.FRAMEBUFFER,S.__webglFramebuffer[q]),S.__webglDepthbuffer[q]===void 0)S.__webglDepthbuffer[q]=n.createRenderbuffer(),it(S.__webglDepthbuffer[q],R,!1);else{const j=R.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,K=S.__webglDepthbuffer[q];n.bindRenderbuffer(n.RENDERBUFFER,K),n.framebufferRenderbuffer(n.FRAMEBUFFER,j,n.RENDERBUFFER,K)}}else if(e.bindFramebuffer(n.FRAMEBUFFER,S.__webglFramebuffer),S.__webglDepthbuffer===void 0)S.__webglDepthbuffer=n.createRenderbuffer(),it(S.__webglDepthbuffer,R,!1);else{const q=R.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,j=S.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,j),n.framebufferRenderbuffer(n.FRAMEBUFFER,q,n.RENDERBUFFER,j)}e.bindFramebuffer(n.FRAMEBUFFER,null)}function Bt(R,S,k){const q=i.get(R);S!==void 0&&ft(q.__webglFramebuffer,R,R.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),k!==void 0&&It(R)}function de(R){const S=R.texture,k=i.get(R),q=i.get(S);R.addEventListener("dispose",b);const j=R.textures,K=R.isWebGLCubeRenderTarget===!0,Mt=j.length>1;if(Mt||(q.__webglTexture===void 0&&(q.__webglTexture=n.createTexture()),q.__version=S.version,o.memory.textures++),K){k.__webglFramebuffer=[];for(let rt=0;rt<6;rt++)if(S.mipmaps&&S.mipmaps.length>0){k.__webglFramebuffer[rt]=[];for(let ut=0;ut<S.mipmaps.length;ut++)k.__webglFramebuffer[rt][ut]=n.createFramebuffer()}else k.__webglFramebuffer[rt]=n.createFramebuffer()}else{if(S.mipmaps&&S.mipmaps.length>0){k.__webglFramebuffer=[];for(let rt=0;rt<S.mipmaps.length;rt++)k.__webglFramebuffer[rt]=n.createFramebuffer()}else k.__webglFramebuffer=n.createFramebuffer();if(Mt)for(let rt=0,ut=j.length;rt<ut;rt++){const qt=i.get(j[rt]);qt.__webglTexture===void 0&&(qt.__webglTexture=n.createTexture(),o.memory.textures++)}if(R.samples>0&&Yt(R)===!1){k.__webglMultisampledFramebuffer=n.createFramebuffer(),k.__webglColorRenderbuffer=[],e.bindFramebuffer(n.FRAMEBUFFER,k.__webglMultisampledFramebuffer);for(let rt=0;rt<j.length;rt++){const ut=j[rt];k.__webglColorRenderbuffer[rt]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,k.__webglColorRenderbuffer[rt]);const qt=r.convert(ut.format,ut.colorSpace),J=r.convert(ut.type),ht=v(ut.internalFormat,qt,J,ut.colorSpace,R.isXRRenderTarget===!0),bt=Xt(R);n.renderbufferStorageMultisample(n.RENDERBUFFER,bt,ht,R.width,R.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+rt,n.RENDERBUFFER,k.__webglColorRenderbuffer[rt])}n.bindRenderbuffer(n.RENDERBUFFER,null),R.depthBuffer&&(k.__webglDepthRenderbuffer=n.createRenderbuffer(),it(k.__webglDepthRenderbuffer,R,!0)),e.bindFramebuffer(n.FRAMEBUFFER,null)}}if(K){e.bindTexture(n.TEXTURE_CUBE_MAP,q.__webglTexture),Dt(n.TEXTURE_CUBE_MAP,S);for(let rt=0;rt<6;rt++)if(S.mipmaps&&S.mipmaps.length>0)for(let ut=0;ut<S.mipmaps.length;ut++)ft(k.__webglFramebuffer[rt][ut],R,S,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+rt,ut);else ft(k.__webglFramebuffer[rt],R,S,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0);g(S)&&m(n.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Mt){for(let rt=0,ut=j.length;rt<ut;rt++){const qt=j[rt],J=i.get(qt);e.bindTexture(n.TEXTURE_2D,J.__webglTexture),Dt(n.TEXTURE_2D,qt),ft(k.__webglFramebuffer,R,qt,n.COLOR_ATTACHMENT0+rt,n.TEXTURE_2D,0),g(qt)&&m(n.TEXTURE_2D)}e.unbindTexture()}else{let rt=n.TEXTURE_2D;if((R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(rt=R.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),e.bindTexture(rt,q.__webglTexture),Dt(rt,S),S.mipmaps&&S.mipmaps.length>0)for(let ut=0;ut<S.mipmaps.length;ut++)ft(k.__webglFramebuffer[ut],R,S,n.COLOR_ATTACHMENT0,rt,ut);else ft(k.__webglFramebuffer,R,S,n.COLOR_ATTACHMENT0,rt,0);g(S)&&m(rt),e.unbindTexture()}R.depthBuffer&&It(R)}function Gt(R){const S=R.textures;for(let k=0,q=S.length;k<q;k++){const j=S[k];if(g(j)){const K=M(R),Mt=i.get(j).__webglTexture;e.bindTexture(K,Mt),m(K),e.unbindTexture()}}}const Vt=[],U=[];function tn(R){if(R.samples>0){if(Yt(R)===!1){const S=R.textures,k=R.width,q=R.height;let j=n.COLOR_BUFFER_BIT;const K=R.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Mt=i.get(R),rt=S.length>1;if(rt)for(let ut=0;ut<S.length;ut++)e.bindFramebuffer(n.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ut,n.RENDERBUFFER,null),e.bindFramebuffer(n.FRAMEBUFFER,Mt.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+ut,n.TEXTURE_2D,null,0);e.bindFramebuffer(n.READ_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Mt.__webglFramebuffer);for(let ut=0;ut<S.length;ut++){if(R.resolveDepthBuffer&&(R.depthBuffer&&(j|=n.DEPTH_BUFFER_BIT),R.stencilBuffer&&R.resolveStencilBuffer&&(j|=n.STENCIL_BUFFER_BIT)),rt){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,Mt.__webglColorRenderbuffer[ut]);const qt=i.get(S[ut]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,qt,0)}n.blitFramebuffer(0,0,k,q,0,0,k,q,j,n.NEAREST),c===!0&&(Vt.length=0,U.length=0,Vt.push(n.COLOR_ATTACHMENT0+ut),R.depthBuffer&&R.resolveDepthBuffer===!1&&(Vt.push(K),U.push(K),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,U)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,Vt))}if(e.bindFramebuffer(n.READ_FRAMEBUFFER,null),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),rt)for(let ut=0;ut<S.length;ut++){e.bindFramebuffer(n.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ut,n.RENDERBUFFER,Mt.__webglColorRenderbuffer[ut]);const qt=i.get(S[ut]).__webglTexture;e.bindFramebuffer(n.FRAMEBUFFER,Mt.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+ut,n.TEXTURE_2D,qt,0)}e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer)}else if(R.depthBuffer&&R.resolveDepthBuffer===!1&&c){const S=R.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[S])}}}function Xt(R){return Math.min(s.maxSamples,R.samples)}function Yt(R){const S=i.get(R);return R.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&S.__useRenderToTexture!==!1}function At(R){const S=o.render.frame;u.get(R)!==S&&(u.set(R,S),R.update())}function fe(R,S){const k=R.colorSpace,q=R.format,j=R.type;return R.isCompressedTexture===!0||R.isVideoTexture===!0||k!==Ve&&k!==Qn&&(Wt.getTransfer(k)===ae?(q!==ke||j!==Nn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",k)),S}function Et(R){return typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement?(l.width=R.naturalWidth||R.width,l.height=R.naturalHeight||R.height):typeof VideoFrame<"u"&&R instanceof VideoFrame?(l.width=R.displayWidth,l.height=R.displayHeight):(l.width=R.width,l.height=R.height),l}this.allocateTextureUnit=D,this.resetTextureUnits=F,this.setTexture2D=X,this.setTexture2DArray=B,this.setTexture3D=Z,this.setTextureCube=V,this.rebindTextures=Bt,this.setupRenderTarget=de,this.updateRenderTargetMipmap=Gt,this.updateMultisampleRenderTarget=tn,this.setupDepthRenderbuffer=It,this.setupFrameBufferTexture=ft,this.useMultisampledRTT=Yt}function oE(n,t){function e(i,s=Qn){let r;const o=Wt.getTransfer(s);if(i===Nn)return n.UNSIGNED_BYTE;if(i===Gu)return n.UNSIGNED_SHORT_4_4_4_4;if(i===Vu)return n.UNSIGNED_SHORT_5_5_5_1;if(i===Zm)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===qm)return n.BYTE;if(i===$m)return n.SHORT;if(i===jr)return n.UNSIGNED_SHORT;if(i===zu)return n.INT;if(i===$i)return n.UNSIGNED_INT;if(i===yn)return n.FLOAT;if(i===nr)return n.HALF_FLOAT;if(i===jm)return n.ALPHA;if(i===Jm)return n.RGB;if(i===ke)return n.RGBA;if(i===Qm)return n.LUMINANCE;if(i===tg)return n.LUMINANCE_ALPHA;if(i===Us)return n.DEPTH_COMPONENT;if(i===Ws)return n.DEPTH_STENCIL;if(i===Wu)return n.RED;if(i===Xu)return n.RED_INTEGER;if(i===eg)return n.RG;if(i===Yu)return n.RG_INTEGER;if(i===Ku)return n.RGBA_INTEGER;if(i===da||i===fa||i===pa||i===ma)if(o===ae)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===da)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===fa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===pa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===ma)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===da)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===fa)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===pa)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===ma)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===Ul||i===Ol||i===Fl||i===kl)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===Ul)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===Ol)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===Fl)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===kl)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===Bl||i===Hl||i===zl)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(i===Bl||i===Hl)return o===ae?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===zl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===Gl||i===Vl||i===Wl||i===Xl||i===Yl||i===Kl||i===ql||i===$l||i===Zl||i===jl||i===Jl||i===Ql||i===tu||i===eu)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(i===Gl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===Vl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===Wl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===Xl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===Yl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===Kl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===ql)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===$l)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===Zl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===jl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===Jl)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===Ql)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===tu)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===eu)return o===ae?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===ga||i===nu||i===iu)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(i===ga)return o===ae?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===nu)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===iu)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===ng||i===su||i===ru||i===ou)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(i===ga)return r.COMPRESSED_RED_RGTC1_EXT;if(i===su)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===ru)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===ou)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Vs?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:e}}class aE extends Fe{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}}class In extends oe{constructor(){super(),this.isGroup=!0,this.type="Group"}}const cE={type:"move"};class Gc{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new In,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new In,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new P,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new P),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new In,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new P,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new P),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const e=this._hand;if(e)for(const i of t.hand.values())this._getHandJoint(e,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,i){let s=null,r=null,o=null;const a=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){o=!0;for(const _ of t.hand.values()){const g=e.getJointPose(_,i),m=this._getHandJoint(l,_);g!==null&&(m.matrix.fromArray(g.transform.matrix),m.matrix.decompose(m.position,m.rotation,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=g.radius),m.visible=g!==null}const u=l.joints["index-finger-tip"],h=l.joints["thumb-tip"],d=u.position.distanceTo(h.position),f=.02,p=.005;l.inputState.pinching&&d>f+p?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&d<=f-p&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,i),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(s=e.getPose(t.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(cE)))}return a!==null&&(a.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){const i=new In;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[e.jointName]=i,t.add(i)}return t.joints[e.jointName]}}const lE=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,uE=`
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

}`;class hE{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,i){if(this.texture===null){const s=new be,r=t.properties.get(s);r.__webglTexture=e.texture,(e.depthNear!=i.depthNear||e.depthFar!=i.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=s}}getMesh(t){if(this.texture!==null&&this.mesh===null){const e=t.cameras[0].viewport,i=new An({vertexShader:lE,fragmentShader:uE,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Lt(new sr(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class dE extends ir{constructor(t,e){super();const i=this;let s=null,r=1,o=null,a="local-floor",c=1,l=null,u=null,h=null,d=null,f=null,p=null;const _=new hE,g=e.getContextAttributes();let m=null,M=null;const v=[],x=[],w=new St;let E=null;const b=new Fe;b.viewport=new Jt;const C=new Fe;C.viewport=new Jt;const A=[b,C],y=new aE;let I=null,F=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Y){let Q=v[Y];return Q===void 0&&(Q=new Gc,v[Y]=Q),Q.getTargetRaySpace()},this.getControllerGrip=function(Y){let Q=v[Y];return Q===void 0&&(Q=new Gc,v[Y]=Q),Q.getGripSpace()},this.getHand=function(Y){let Q=v[Y];return Q===void 0&&(Q=new Gc,v[Y]=Q),Q.getHandSpace()};function D(Y){const Q=x.indexOf(Y.inputSource);if(Q===-1)return;const ft=v[Q];ft!==void 0&&(ft.update(Y.inputSource,Y.frame,l||o),ft.dispatchEvent({type:Y.type,data:Y.inputSource}))}function z(){s.removeEventListener("select",D),s.removeEventListener("selectstart",D),s.removeEventListener("selectend",D),s.removeEventListener("squeeze",D),s.removeEventListener("squeezestart",D),s.removeEventListener("squeezeend",D),s.removeEventListener("end",z),s.removeEventListener("inputsourceschange",X);for(let Y=0;Y<v.length;Y++){const Q=x[Y];Q!==null&&(x[Y]=null,v[Y].disconnect(Q))}I=null,F=null,_.reset(),t.setRenderTarget(m),f=null,d=null,h=null,s=null,M=null,zt.stop(),i.isPresenting=!1,t.setPixelRatio(E),t.setSize(w.width,w.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Y){r=Y,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Y){a=Y,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(Y){l=Y},this.getBaseLayer=function(){return d!==null?d:f},this.getBinding=function(){return h},this.getFrame=function(){return p},this.getSession=function(){return s},this.setSession=async function(Y){if(s=Y,s!==null){if(m=t.getRenderTarget(),s.addEventListener("select",D),s.addEventListener("selectstart",D),s.addEventListener("selectend",D),s.addEventListener("squeeze",D),s.addEventListener("squeezestart",D),s.addEventListener("squeezeend",D),s.addEventListener("end",z),s.addEventListener("inputsourceschange",X),g.xrCompatible!==!0&&await e.makeXRCompatible(),E=t.getPixelRatio(),t.getSize(w),s.renderState.layers===void 0){const Q={antialias:g.antialias,alpha:!0,depth:g.depth,stencil:g.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,e,Q),s.updateRenderState({baseLayer:f}),t.setPixelRatio(1),t.setSize(f.framebufferWidth,f.framebufferHeight,!1),M=new Ri(f.framebufferWidth,f.framebufferHeight,{format:ke,type:Nn,colorSpace:t.outputColorSpace,stencilBuffer:g.stencil})}else{let Q=null,ft=null,it=null;g.depth&&(it=g.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,Q=g.stencil?Ws:Us,ft=g.stencil?Vs:$i);const Tt={colorFormat:e.RGBA8,depthFormat:it,scaleFactor:r};h=new XRWebGLBinding(s,e),d=h.createProjectionLayer(Tt),s.updateRenderState({layers:[d]}),t.setPixelRatio(1),t.setSize(d.textureWidth,d.textureHeight,!1),M=new Ri(d.textureWidth,d.textureHeight,{format:ke,type:Nn,depthTexture:new mg(d.textureWidth,d.textureHeight,ft,void 0,void 0,void 0,void 0,void 0,void 0,Q),stencilBuffer:g.stencil,colorSpace:t.outputColorSpace,samples:g.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await s.requestReferenceSpace(a),zt.setContext(s),zt.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function X(Y){for(let Q=0;Q<Y.removed.length;Q++){const ft=Y.removed[Q],it=x.indexOf(ft);it>=0&&(x[it]=null,v[it].disconnect(ft))}for(let Q=0;Q<Y.added.length;Q++){const ft=Y.added[Q];let it=x.indexOf(ft);if(it===-1){for(let It=0;It<v.length;It++)if(It>=x.length){x.push(ft),it=It;break}else if(x[It]===null){x[It]=ft,it=It;break}if(it===-1)break}const Tt=v[it];Tt&&Tt.connect(ft)}}const B=new P,Z=new P;function V(Y,Q,ft){B.setFromMatrixPosition(Q.matrixWorld),Z.setFromMatrixPosition(ft.matrixWorld);const it=B.distanceTo(Z),Tt=Q.projectionMatrix.elements,It=ft.projectionMatrix.elements,Bt=Tt[14]/(Tt[10]-1),de=Tt[14]/(Tt[10]+1),Gt=(Tt[9]+1)/Tt[5],Vt=(Tt[9]-1)/Tt[5],U=(Tt[8]-1)/Tt[0],tn=(It[8]+1)/It[0],Xt=Bt*U,Yt=Bt*tn,At=it/(-U+tn),fe=At*-U;if(Q.matrixWorld.decompose(Y.position,Y.quaternion,Y.scale),Y.translateX(fe),Y.translateZ(At),Y.matrixWorld.compose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldInverse.copy(Y.matrixWorld).invert(),Tt[10]===-1)Y.projectionMatrix.copy(Q.projectionMatrix),Y.projectionMatrixInverse.copy(Q.projectionMatrixInverse);else{const Et=Bt+At,R=de+At,S=Xt-fe,k=Yt+(it-fe),q=Gt*de/R*Et,j=Vt*de/R*Et;Y.projectionMatrix.makePerspective(S,k,q,j,Et,R),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert()}}function et(Y,Q){Q===null?Y.matrixWorld.copy(Y.matrix):Y.matrixWorld.multiplyMatrices(Q.matrixWorld,Y.matrix),Y.matrixWorldInverse.copy(Y.matrixWorld).invert()}this.updateCamera=function(Y){if(s===null)return;let Q=Y.near,ft=Y.far;_.texture!==null&&(_.depthNear>0&&(Q=_.depthNear),_.depthFar>0&&(ft=_.depthFar)),y.near=C.near=b.near=Q,y.far=C.far=b.far=ft,(I!==y.near||F!==y.far)&&(s.updateRenderState({depthNear:y.near,depthFar:y.far}),I=y.near,F=y.far),b.layers.mask=Y.layers.mask|2,C.layers.mask=Y.layers.mask|4,y.layers.mask=b.layers.mask|C.layers.mask;const it=Y.parent,Tt=y.cameras;et(y,it);for(let It=0;It<Tt.length;It++)et(Tt[It],it);Tt.length===2?V(y,b,C):y.projectionMatrix.copy(b.projectionMatrix),lt(Y,y,it)};function lt(Y,Q,ft){ft===null?Y.matrix.copy(Q.matrixWorld):(Y.matrix.copy(ft.matrixWorld),Y.matrix.invert(),Y.matrix.multiply(Q.matrixWorld)),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.updateMatrixWorld(!0),Y.projectionMatrix.copy(Q.projectionMatrix),Y.projectionMatrixInverse.copy(Q.projectionMatrixInverse),Y.isPerspectiveCamera&&(Y.fov=Xs*2*Math.atan(1/Y.projectionMatrix.elements[5]),Y.zoom=1)}this.getCamera=function(){return y},this.getFoveation=function(){if(!(d===null&&f===null))return c},this.setFoveation=function(Y){c=Y,d!==null&&(d.fixedFoveation=Y),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=Y)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(y)};let _t=null;function Dt(Y,Q){if(u=Q.getViewerPose(l||o),p=Q,u!==null){const ft=u.views;f!==null&&(t.setRenderTargetFramebuffer(M,f.framebuffer),t.setRenderTarget(M));let it=!1;ft.length!==y.cameras.length&&(y.cameras.length=0,it=!0);for(let It=0;It<ft.length;It++){const Bt=ft[It];let de=null;if(f!==null)de=f.getViewport(Bt);else{const Vt=h.getViewSubImage(d,Bt);de=Vt.viewport,It===0&&(t.setRenderTargetTextures(M,Vt.colorTexture,d.ignoreDepthValues?void 0:Vt.depthStencilTexture),t.setRenderTarget(M))}let Gt=A[It];Gt===void 0&&(Gt=new Fe,Gt.layers.enable(It),Gt.viewport=new Jt,A[It]=Gt),Gt.matrix.fromArray(Bt.transform.matrix),Gt.matrix.decompose(Gt.position,Gt.quaternion,Gt.scale),Gt.projectionMatrix.fromArray(Bt.projectionMatrix),Gt.projectionMatrixInverse.copy(Gt.projectionMatrix).invert(),Gt.viewport.set(de.x,de.y,de.width,de.height),It===0&&(y.matrix.copy(Gt.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),it===!0&&y.cameras.push(Gt)}const Tt=s.enabledFeatures;if(Tt&&Tt.includes("depth-sensing")){const It=h.getDepthInformation(ft[0]);It&&It.isValid&&It.texture&&_.init(t,It,s.renderState)}}for(let ft=0;ft<v.length;ft++){const it=x[ft],Tt=v[ft];it!==null&&Tt!==void 0&&Tt.update(it,Q,l||o)}_t&&_t(Y,Q),Q.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:Q}),p=null}const zt=new pg;zt.setAnimationLoop(Dt),this.setAnimationLoop=function(Y){_t=Y},this.dispose=function(){}}}const Bi=new Tn,fE=new wt;function pE(n,t){function e(g,m){g.matrixAutoUpdate===!0&&g.updateMatrix(),m.value.copy(g.matrix)}function i(g,m){m.color.getRGB(g.fogColor.value,hg(n)),m.isFog?(g.fogNear.value=m.near,g.fogFar.value=m.far):m.isFogExp2&&(g.fogDensity.value=m.density)}function s(g,m,M,v,x){m.isMeshBasicMaterial||m.isMeshLambertMaterial?r(g,m):m.isMeshToonMaterial?(r(g,m),h(g,m)):m.isMeshPhongMaterial?(r(g,m),u(g,m)):m.isMeshStandardMaterial?(r(g,m),d(g,m),m.isMeshPhysicalMaterial&&f(g,m,x)):m.isMeshMatcapMaterial?(r(g,m),p(g,m)):m.isMeshDepthMaterial?r(g,m):m.isMeshDistanceMaterial?(r(g,m),_(g,m)):m.isMeshNormalMaterial?r(g,m):m.isLineBasicMaterial?(o(g,m),m.isLineDashedMaterial&&a(g,m)):m.isPointsMaterial?c(g,m,M,v):m.isSpriteMaterial?l(g,m):m.isShadowMaterial?(g.color.value.copy(m.color),g.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function r(g,m){g.opacity.value=m.opacity,m.color&&g.diffuse.value.copy(m.color),m.emissive&&g.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(g.map.value=m.map,e(m.map,g.mapTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,e(m.alphaMap,g.alphaMapTransform)),m.bumpMap&&(g.bumpMap.value=m.bumpMap,e(m.bumpMap,g.bumpMapTransform),g.bumpScale.value=m.bumpScale,m.side===Ge&&(g.bumpScale.value*=-1)),m.normalMap&&(g.normalMap.value=m.normalMap,e(m.normalMap,g.normalMapTransform),g.normalScale.value.copy(m.normalScale),m.side===Ge&&g.normalScale.value.negate()),m.displacementMap&&(g.displacementMap.value=m.displacementMap,e(m.displacementMap,g.displacementMapTransform),g.displacementScale.value=m.displacementScale,g.displacementBias.value=m.displacementBias),m.emissiveMap&&(g.emissiveMap.value=m.emissiveMap,e(m.emissiveMap,g.emissiveMapTransform)),m.specularMap&&(g.specularMap.value=m.specularMap,e(m.specularMap,g.specularMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest);const M=t.get(m),v=M.envMap,x=M.envMapRotation;v&&(g.envMap.value=v,Bi.copy(x),Bi.x*=-1,Bi.y*=-1,Bi.z*=-1,v.isCubeTexture&&v.isRenderTargetTexture===!1&&(Bi.y*=-1,Bi.z*=-1),g.envMapRotation.value.setFromMatrix4(fE.makeRotationFromEuler(Bi)),g.flipEnvMap.value=v.isCubeTexture&&v.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=m.reflectivity,g.ior.value=m.ior,g.refractionRatio.value=m.refractionRatio),m.lightMap&&(g.lightMap.value=m.lightMap,g.lightMapIntensity.value=m.lightMapIntensity,e(m.lightMap,g.lightMapTransform)),m.aoMap&&(g.aoMap.value=m.aoMap,g.aoMapIntensity.value=m.aoMapIntensity,e(m.aoMap,g.aoMapTransform))}function o(g,m){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,m.map&&(g.map.value=m.map,e(m.map,g.mapTransform))}function a(g,m){g.dashSize.value=m.dashSize,g.totalSize.value=m.dashSize+m.gapSize,g.scale.value=m.scale}function c(g,m,M,v){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,g.size.value=m.size*M,g.scale.value=v*.5,m.map&&(g.map.value=m.map,e(m.map,g.uvTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,e(m.alphaMap,g.alphaMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest)}function l(g,m){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,g.rotation.value=m.rotation,m.map&&(g.map.value=m.map,e(m.map,g.mapTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,e(m.alphaMap,g.alphaMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest)}function u(g,m){g.specular.value.copy(m.specular),g.shininess.value=Math.max(m.shininess,1e-4)}function h(g,m){m.gradientMap&&(g.gradientMap.value=m.gradientMap)}function d(g,m){g.metalness.value=m.metalness,m.metalnessMap&&(g.metalnessMap.value=m.metalnessMap,e(m.metalnessMap,g.metalnessMapTransform)),g.roughness.value=m.roughness,m.roughnessMap&&(g.roughnessMap.value=m.roughnessMap,e(m.roughnessMap,g.roughnessMapTransform)),m.envMap&&(g.envMapIntensity.value=m.envMapIntensity)}function f(g,m,M){g.ior.value=m.ior,m.sheen>0&&(g.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),g.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(g.sheenColorMap.value=m.sheenColorMap,e(m.sheenColorMap,g.sheenColorMapTransform)),m.sheenRoughnessMap&&(g.sheenRoughnessMap.value=m.sheenRoughnessMap,e(m.sheenRoughnessMap,g.sheenRoughnessMapTransform))),m.clearcoat>0&&(g.clearcoat.value=m.clearcoat,g.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(g.clearcoatMap.value=m.clearcoatMap,e(m.clearcoatMap,g.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,e(m.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(g.clearcoatNormalMap.value=m.clearcoatNormalMap,e(m.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===Ge&&g.clearcoatNormalScale.value.negate())),m.dispersion>0&&(g.dispersion.value=m.dispersion),m.iridescence>0&&(g.iridescence.value=m.iridescence,g.iridescenceIOR.value=m.iridescenceIOR,g.iridescenceThicknessMinimum.value=m.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=m.iridescenceThicknessRange[1],m.iridescenceMap&&(g.iridescenceMap.value=m.iridescenceMap,e(m.iridescenceMap,g.iridescenceMapTransform)),m.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=m.iridescenceThicknessMap,e(m.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),m.transmission>0&&(g.transmission.value=m.transmission,g.transmissionSamplerMap.value=M.texture,g.transmissionSamplerSize.value.set(M.width,M.height),m.transmissionMap&&(g.transmissionMap.value=m.transmissionMap,e(m.transmissionMap,g.transmissionMapTransform)),g.thickness.value=m.thickness,m.thicknessMap&&(g.thicknessMap.value=m.thicknessMap,e(m.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=m.attenuationDistance,g.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(g.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(g.anisotropyMap.value=m.anisotropyMap,e(m.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=m.specularIntensity,g.specularColor.value.copy(m.specularColor),m.specularColorMap&&(g.specularColorMap.value=m.specularColorMap,e(m.specularColorMap,g.specularColorMapTransform)),m.specularIntensityMap&&(g.specularIntensityMap.value=m.specularIntensityMap,e(m.specularIntensityMap,g.specularIntensityMapTransform))}function p(g,m){m.matcap&&(g.matcap.value=m.matcap)}function _(g,m){const M=t.get(m).light;g.referencePosition.value.setFromMatrixPosition(M.matrixWorld),g.nearDistance.value=M.shadow.camera.near,g.farDistance.value=M.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function mE(n,t,e,i){let s={},r={},o=[];const a=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function c(M,v){const x=v.program;i.uniformBlockBinding(M,x)}function l(M,v){let x=s[M.id];x===void 0&&(p(M),x=u(M),s[M.id]=x,M.addEventListener("dispose",g));const w=v.program;i.updateUBOMapping(M,w);const E=t.render.frame;r[M.id]!==E&&(d(M),r[M.id]=E)}function u(M){const v=h();M.__bindingPointIndex=v;const x=n.createBuffer(),w=M.__size,E=M.usage;return n.bindBuffer(n.UNIFORM_BUFFER,x),n.bufferData(n.UNIFORM_BUFFER,w,E),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,v,x),x}function h(){for(let M=0;M<a;M++)if(o.indexOf(M)===-1)return o.push(M),M;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(M){const v=s[M.id],x=M.uniforms,w=M.__cache;n.bindBuffer(n.UNIFORM_BUFFER,v);for(let E=0,b=x.length;E<b;E++){const C=Array.isArray(x[E])?x[E]:[x[E]];for(let A=0,y=C.length;A<y;A++){const I=C[A];if(f(I,E,A,w)===!0){const F=I.__offset,D=Array.isArray(I.value)?I.value:[I.value];let z=0;for(let X=0;X<D.length;X++){const B=D[X],Z=_(B);typeof B=="number"||typeof B=="boolean"?(I.__data[0]=B,n.bufferSubData(n.UNIFORM_BUFFER,F+z,I.__data)):B.isMatrix3?(I.__data[0]=B.elements[0],I.__data[1]=B.elements[1],I.__data[2]=B.elements[2],I.__data[3]=0,I.__data[4]=B.elements[3],I.__data[5]=B.elements[4],I.__data[6]=B.elements[5],I.__data[7]=0,I.__data[8]=B.elements[6],I.__data[9]=B.elements[7],I.__data[10]=B.elements[8],I.__data[11]=0):(B.toArray(I.__data,z),z+=Z.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,F,I.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function f(M,v,x,w){const E=M.value,b=v+"_"+x;if(w[b]===void 0)return typeof E=="number"||typeof E=="boolean"?w[b]=E:w[b]=E.clone(),!0;{const C=w[b];if(typeof E=="number"||typeof E=="boolean"){if(C!==E)return w[b]=E,!0}else if(C.equals(E)===!1)return C.copy(E),!0}return!1}function p(M){const v=M.uniforms;let x=0;const w=16;for(let b=0,C=v.length;b<C;b++){const A=Array.isArray(v[b])?v[b]:[v[b]];for(let y=0,I=A.length;y<I;y++){const F=A[y],D=Array.isArray(F.value)?F.value:[F.value];for(let z=0,X=D.length;z<X;z++){const B=D[z],Z=_(B),V=x%w,et=V%Z.boundary,lt=V+et;x+=et,lt!==0&&w-lt<Z.storage&&(x+=w-lt),F.__data=new Float32Array(Z.storage/Float32Array.BYTES_PER_ELEMENT),F.__offset=x,x+=Z.storage}}}const E=x%w;return E>0&&(x+=w-E),M.__size=x,M.__cache={},this}function _(M){const v={boundary:0,storage:0};return typeof M=="number"||typeof M=="boolean"?(v.boundary=4,v.storage=4):M.isVector2?(v.boundary=8,v.storage=8):M.isVector3||M.isColor?(v.boundary=16,v.storage=12):M.isVector4?(v.boundary=16,v.storage=16):M.isMatrix3?(v.boundary=48,v.storage=48):M.isMatrix4?(v.boundary=64,v.storage=64):M.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",M),v}function g(M){const v=M.target;v.removeEventListener("dispose",g);const x=o.indexOf(v.__bindingPointIndex);o.splice(x,1),n.deleteBuffer(s[v.id]),delete s[v.id],delete r[v.id]}function m(){for(const M in s)n.deleteBuffer(s[M]);o=[],s={},r={}}return{bind:c,update:l,dispose:m}}class qU{constructor(t={}){const{canvas:e=sM(),context:i=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:h=!1,reverseDepthBuffer:d=!1}=t;this.isWebGLRenderer=!0;let f;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");f=i.getContextAttributes().alpha}else f=o;const p=new Uint32Array(4),_=new Int32Array(4);let g=null,m=null;const M=[],v=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Te,this.toneMapping=bi,this.toneMappingExposure=1;const x=this;let w=!1,E=0,b=0,C=null,A=-1,y=null;const I=new Jt,F=new Jt;let D=null;const z=new xt(0);let X=0,B=e.width,Z=e.height,V=1,et=null,lt=null;const _t=new Jt(0,0,B,Z),Dt=new Jt(0,0,B,Z);let zt=!1;const Y=new ju;let Q=!1,ft=!1;const it=new wt,Tt=new wt,It=new P,Bt=new Jt,de={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Gt=!1;function Vt(){return C===null?V:1}let U=i;function tn(T,N){return e.getContext(T,N)}try{const T={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:u,failIfMajorPerformanceCaveat:h};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${Bu}`),e.addEventListener("webglcontextlost",$,!1),e.addEventListener("webglcontextrestored",ct,!1),e.addEventListener("webglcontextcreationerror",ot,!1),U===null){const N="webgl2";if(U=tn(N,T),U===null)throw tn(N)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(T){throw console.error("THREE.WebGLRenderer: "+T.message),T}let Xt,Yt,At,fe,Et,R,S,k,q,j,K,Mt,rt,ut,qt,J,ht,bt,Ct,dt,Kt,Ft,le,L;function st(){Xt=new yy(U),Xt.init(),Ft=new oE(U,Xt),Yt=new my(U,Xt,t,Ft),At=new iE(U,Xt),Yt.reverseDepthBuffer&&d&&At.buffers.depth.setReversed(!0),fe=new Ty(U),Et=new GS,R=new rE(U,Xt,At,Et,Yt,Ft,fe),S=new _y(x),k=new vy(x),q=new PM(U),le=new fy(U,q),j=new Sy(U,q,fe,le),K=new by(U,j,q,fe),Ct=new Ay(U,Yt,R),J=new gy(Et),Mt=new zS(x,S,k,Xt,Yt,le,J),rt=new pE(x,Et),ut=new WS,qt=new ZS(Xt),bt=new dy(x,S,k,At,K,f,c),ht=new eE(x,K,Yt),L=new mE(U,fe,Yt,At),dt=new py(U,Xt,fe),Kt=new Ey(U,Xt,fe),fe.programs=Mt.programs,x.capabilities=Yt,x.extensions=Xt,x.properties=Et,x.renderLists=ut,x.shadowMap=ht,x.state=At,x.info=fe}st();const W=new dE(x,U);this.xr=W,this.getContext=function(){return U},this.getContextAttributes=function(){return U.getContextAttributes()},this.forceContextLoss=function(){const T=Xt.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){const T=Xt.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return V},this.setPixelRatio=function(T){T!==void 0&&(V=T,this.setSize(B,Z,!1))},this.getSize=function(T){return T.set(B,Z)},this.setSize=function(T,N,H=!0){if(W.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}B=T,Z=N,e.width=Math.floor(T*V),e.height=Math.floor(N*V),H===!0&&(e.style.width=T+"px",e.style.height=N+"px"),this.setViewport(0,0,T,N)},this.getDrawingBufferSize=function(T){return T.set(B*V,Z*V).floor()},this.setDrawingBufferSize=function(T,N,H){B=T,Z=N,V=H,e.width=Math.floor(T*H),e.height=Math.floor(N*H),this.setViewport(0,0,T,N)},this.getCurrentViewport=function(T){return T.copy(I)},this.getViewport=function(T){return T.copy(_t)},this.setViewport=function(T,N,H,G){T.isVector4?_t.set(T.x,T.y,T.z,T.w):_t.set(T,N,H,G),At.viewport(I.copy(_t).multiplyScalar(V).round())},this.getScissor=function(T){return T.copy(Dt)},this.setScissor=function(T,N,H,G){T.isVector4?Dt.set(T.x,T.y,T.z,T.w):Dt.set(T,N,H,G),At.scissor(F.copy(Dt).multiplyScalar(V).round())},this.getScissorTest=function(){return zt},this.setScissorTest=function(T){At.setScissorTest(zt=T)},this.setOpaqueSort=function(T){et=T},this.setTransparentSort=function(T){lt=T},this.getClearColor=function(T){return T.copy(bt.getClearColor())},this.setClearColor=function(){bt.setClearColor.apply(bt,arguments)},this.getClearAlpha=function(){return bt.getClearAlpha()},this.setClearAlpha=function(){bt.setClearAlpha.apply(bt,arguments)},this.clear=function(T=!0,N=!0,H=!0){let G=0;if(T){let O=!1;if(C!==null){const tt=C.texture.format;O=tt===Ku||tt===Yu||tt===Xu}if(O){const tt=C.texture.type,at=tt===Nn||tt===$i||tt===jr||tt===Vs||tt===Gu||tt===Vu,pt=bt.getClearColor(),mt=bt.getClearAlpha(),Pt=pt.r,Ut=pt.g,gt=pt.b;at?(p[0]=Pt,p[1]=Ut,p[2]=gt,p[3]=mt,U.clearBufferuiv(U.COLOR,0,p)):(_[0]=Pt,_[1]=Ut,_[2]=gt,_[3]=mt,U.clearBufferiv(U.COLOR,0,_))}else G|=U.COLOR_BUFFER_BIT}N&&(G|=U.DEPTH_BUFFER_BIT),H&&(G|=U.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),U.clear(G)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",$,!1),e.removeEventListener("webglcontextrestored",ct,!1),e.removeEventListener("webglcontextcreationerror",ot,!1),ut.dispose(),qt.dispose(),Et.dispose(),S.dispose(),k.dispose(),K.dispose(),le.dispose(),L.dispose(),Mt.dispose(),W.dispose(),W.removeEventListener("sessionstart",Yh),W.removeEventListener("sessionend",Kh),Di.stop()};function $(T){T.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),w=!0}function ct(){console.log("THREE.WebGLRenderer: Context Restored."),w=!1;const T=fe.autoReset,N=ht.enabled,H=ht.autoUpdate,G=ht.needsUpdate,O=ht.type;st(),fe.autoReset=T,ht.enabled=N,ht.autoUpdate=H,ht.needsUpdate=G,ht.type=O}function ot(T){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function Nt(T){const N=T.target;N.removeEventListener("dispose",Nt),ye(N)}function ye(T){De(T),Et.remove(T)}function De(T){const N=Et.get(T).programs;N!==void 0&&(N.forEach(function(H){Mt.releaseProgram(H)}),T.isShaderMaterial&&Mt.releaseShaderCache(T))}this.renderBufferDirect=function(T,N,H,G,O,tt){N===null&&(N=de);const at=O.isMesh&&O.matrixWorld.determinant()<0,pt=q_(T,N,H,G,O);At.setMaterial(G,at);let mt=H.index,Pt=1;if(G.wireframe===!0){if(mt=j.getWireframeAttribute(H),mt===void 0)return;Pt=2}const Ut=H.drawRange,gt=H.attributes.position;let jt=Ut.start*Pt,ue=(Ut.start+Ut.count)*Pt;tt!==null&&(jt=Math.max(jt,tt.start*Pt),ue=Math.min(ue,(tt.start+tt.count)*Pt)),mt!==null?(jt=Math.max(jt,0),ue=Math.min(ue,mt.count)):gt!=null&&(jt=Math.max(jt,0),ue=Math.min(ue,gt.count));const pe=ue-jt;if(pe<0||pe===1/0)return;le.setup(O,G,pt,H,mt);let Xe,te=dt;if(mt!==null&&(Xe=q.get(mt),te=Kt,te.setIndex(Xe)),O.isMesh)G.wireframe===!0?(At.setLineWidth(G.wireframeLinewidth*Vt()),te.setMode(U.LINES)):te.setMode(U.TRIANGLES);else if(O.isLine){let vt=G.linewidth;vt===void 0&&(vt=1),At.setLineWidth(vt*Vt()),O.isLineSegments?te.setMode(U.LINES):O.isLineLoop?te.setMode(U.LINE_LOOP):te.setMode(U.LINE_STRIP)}else O.isPoints?te.setMode(U.POINTS):O.isSprite&&te.setMode(U.TRIANGLES);if(O.isBatchedMesh)if(O._multiDrawInstances!==null)te.renderMultiDrawInstances(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount,O._multiDrawInstances);else if(Xt.get("WEBGL_multi_draw"))te.renderMultiDraw(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount);else{const vt=O._multiDrawStarts,Wn=O._multiDrawCounts,ee=O._multiDrawCount,pn=mt?q.get(mt).bytesPerElement:1,es=Et.get(G).currentProgram.getUniforms();for(let qe=0;qe<ee;qe++)es.setValue(U,"_gl_DrawID",qe),te.render(vt[qe]/pn,Wn[qe])}else if(O.isInstancedMesh)te.renderInstances(jt,pe,O.count);else if(H.isInstancedBufferGeometry){const vt=H._maxInstanceCount!==void 0?H._maxInstanceCount:1/0,Wn=Math.min(H.instanceCount,vt);te.renderInstances(jt,pe,Wn)}else te.render(jt,pe)};function ne(T,N,H){T.transparent===!0&&T.side===Qt&&T.forceSinglePass===!1?(T.side=Ge,T.needsUpdate=!0,mo(T,N,H),T.side=si,T.needsUpdate=!0,mo(T,N,H),T.side=Qt):mo(T,N,H)}this.compile=function(T,N,H=null){H===null&&(H=T),m=qt.get(H),m.init(N),v.push(m),H.traverseVisible(function(O){O.isLight&&O.layers.test(N.layers)&&(m.pushLight(O),O.castShadow&&m.pushShadow(O))}),T!==H&&T.traverseVisible(function(O){O.isLight&&O.layers.test(N.layers)&&(m.pushLight(O),O.castShadow&&m.pushShadow(O))}),m.setupLights();const G=new Set;return T.traverse(function(O){if(!(O.isMesh||O.isPoints||O.isLine||O.isSprite))return;const tt=O.material;if(tt)if(Array.isArray(tt))for(let at=0;at<tt.length;at++){const pt=tt[at];ne(pt,H,O),G.add(pt)}else ne(tt,H,O),G.add(tt)}),v.pop(),m=null,G},this.compileAsync=function(T,N,H=null){const G=this.compile(T,N,H);return new Promise(O=>{function tt(){if(G.forEach(function(at){Et.get(at).currentProgram.isReady()&&G.delete(at)}),G.size===0){O(T);return}setTimeout(tt,10)}Xt.get("KHR_parallel_shader_compile")!==null?tt():setTimeout(tt,10)})};let fn=null;function Vn(T){fn&&fn(T)}function Yh(){Di.stop()}function Kh(){Di.start()}const Di=new pg;Di.setAnimationLoop(Vn),typeof self<"u"&&Di.setContext(self),this.setAnimationLoop=function(T){fn=T,W.setAnimationLoop(T),T===null?Di.stop():Di.start()},W.addEventListener("sessionstart",Yh),W.addEventListener("sessionend",Kh),this.render=function(T,N){if(N!==void 0&&N.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(w===!0)return;if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),N.parent===null&&N.matrixWorldAutoUpdate===!0&&N.updateMatrixWorld(),W.enabled===!0&&W.isPresenting===!0&&(W.cameraAutoUpdate===!0&&W.updateCamera(N),N=W.getCamera()),T.isScene===!0&&T.onBeforeRender(x,T,N,C),m=qt.get(T,v.length),m.init(N),v.push(m),Tt.multiplyMatrices(N.projectionMatrix,N.matrixWorldInverse),Y.setFromProjectionMatrix(Tt),ft=this.localClippingEnabled,Q=J.init(this.clippingPlanes,ft),g=ut.get(T,M.length),g.init(),M.push(g),W.enabled===!0&&W.isPresenting===!0){const tt=x.xr.getDepthSensingMesh();tt!==null&&pc(tt,N,-1/0,x.sortObjects)}pc(T,N,0,x.sortObjects),g.finish(),x.sortObjects===!0&&g.sort(et,lt),Gt=W.enabled===!1||W.isPresenting===!1||W.hasDepthSensing()===!1,Gt&&bt.addToRenderList(g,T),this.info.render.frame++,Q===!0&&J.beginShadows();const H=m.state.shadowsArray;ht.render(H,T,N),Q===!0&&J.endShadows(),this.info.autoReset===!0&&this.info.reset();const G=g.opaque,O=g.transmissive;if(m.setupLights(),N.isArrayCamera){const tt=N.cameras;if(O.length>0)for(let at=0,pt=tt.length;at<pt;at++){const mt=tt[at];$h(G,O,T,mt)}Gt&&bt.render(T);for(let at=0,pt=tt.length;at<pt;at++){const mt=tt[at];qh(g,T,mt,mt.viewport)}}else O.length>0&&$h(G,O,T,N),Gt&&bt.render(T),qh(g,T,N);C!==null&&(R.updateMultisampleRenderTarget(C),R.updateRenderTargetMipmap(C)),T.isScene===!0&&T.onAfterRender(x,T,N),le.resetDefaultState(),A=-1,y=null,v.pop(),v.length>0?(m=v[v.length-1],Q===!0&&J.setGlobalState(x.clippingPlanes,m.state.camera)):m=null,M.pop(),M.length>0?g=M[M.length-1]:g=null};function pc(T,N,H,G){if(T.visible===!1)return;if(T.layers.test(N.layers)){if(T.isGroup)H=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(N);else if(T.isLight)m.pushLight(T),T.castShadow&&m.pushShadow(T);else if(T.isSprite){if(!T.frustumCulled||Y.intersectsSprite(T)){G&&Bt.setFromMatrixPosition(T.matrixWorld).applyMatrix4(Tt);const at=K.update(T),pt=T.material;pt.visible&&g.push(T,at,pt,H,Bt.z,null)}}else if((T.isMesh||T.isLine||T.isPoints)&&(!T.frustumCulled||Y.intersectsObject(T))){const at=K.update(T),pt=T.material;if(G&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),Bt.copy(T.boundingSphere.center)):(at.boundingSphere===null&&at.computeBoundingSphere(),Bt.copy(at.boundingSphere.center)),Bt.applyMatrix4(T.matrixWorld).applyMatrix4(Tt)),Array.isArray(pt)){const mt=at.groups;for(let Pt=0,Ut=mt.length;Pt<Ut;Pt++){const gt=mt[Pt],jt=pt[gt.materialIndex];jt&&jt.visible&&g.push(T,at,jt,H,Bt.z,gt)}}else pt.visible&&g.push(T,at,pt,H,Bt.z,null)}}const tt=T.children;for(let at=0,pt=tt.length;at<pt;at++)pc(tt[at],N,H,G)}function qh(T,N,H,G){const O=T.opaque,tt=T.transmissive,at=T.transparent;m.setupLightsView(H),Q===!0&&J.setGlobalState(x.clippingPlanes,H),G&&At.viewport(I.copy(G)),O.length>0&&po(O,N,H),tt.length>0&&po(tt,N,H),at.length>0&&po(at,N,H),At.buffers.depth.setTest(!0),At.buffers.depth.setMask(!0),At.buffers.color.setMask(!0),At.setPolygonOffset(!1)}function $h(T,N,H,G){if((H.isScene===!0?H.overrideMaterial:null)!==null)return;m.state.transmissionRenderTarget[G.id]===void 0&&(m.state.transmissionRenderTarget[G.id]=new Ri(1,1,{generateMipmaps:!0,type:Xt.has("EXT_color_buffer_half_float")||Xt.has("EXT_color_buffer_float")?nr:Nn,minFilter:Cn,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Wt.workingColorSpace}));const tt=m.state.transmissionRenderTarget[G.id],at=G.viewport||I;tt.setSize(at.z,at.w);const pt=x.getRenderTarget();x.setRenderTarget(tt),x.getClearColor(z),X=x.getClearAlpha(),X<1&&x.setClearColor(16777215,.5),x.clear(),Gt&&bt.render(H);const mt=x.toneMapping;x.toneMapping=bi;const Pt=G.viewport;if(G.viewport!==void 0&&(G.viewport=void 0),m.setupLightsView(G),Q===!0&&J.setGlobalState(x.clippingPlanes,G),po(T,H,G),R.updateMultisampleRenderTarget(tt),R.updateRenderTargetMipmap(tt),Xt.has("WEBGL_multisampled_render_to_texture")===!1){let Ut=!1;for(let gt=0,jt=N.length;gt<jt;gt++){const ue=N[gt],pe=ue.object,Xe=ue.geometry,te=ue.material,vt=ue.group;if(te.side===Qt&&pe.layers.test(G.layers)){const Wn=te.side;te.side=Ge,te.needsUpdate=!0,Zh(pe,H,G,Xe,te,vt),te.side=Wn,te.needsUpdate=!0,Ut=!0}}Ut===!0&&(R.updateMultisampleRenderTarget(tt),R.updateRenderTargetMipmap(tt))}x.setRenderTarget(pt),x.setClearColor(z,X),Pt!==void 0&&(G.viewport=Pt),x.toneMapping=mt}function po(T,N,H){const G=N.isScene===!0?N.overrideMaterial:null;for(let O=0,tt=T.length;O<tt;O++){const at=T[O],pt=at.object,mt=at.geometry,Pt=G===null?at.material:G,Ut=at.group;pt.layers.test(H.layers)&&Zh(pt,N,H,mt,Pt,Ut)}}function Zh(T,N,H,G,O,tt){T.onBeforeRender(x,N,H,G,O,tt),T.modelViewMatrix.multiplyMatrices(H.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),O.onBeforeRender(x,N,H,G,T,tt),O.transparent===!0&&O.side===Qt&&O.forceSinglePass===!1?(O.side=Ge,O.needsUpdate=!0,x.renderBufferDirect(H,N,G,O,T,tt),O.side=si,O.needsUpdate=!0,x.renderBufferDirect(H,N,G,O,T,tt),O.side=Qt):x.renderBufferDirect(H,N,G,O,T,tt),T.onAfterRender(x,N,H,G,O,tt)}function mo(T,N,H){N.isScene!==!0&&(N=de);const G=Et.get(T),O=m.state.lights,tt=m.state.shadowsArray,at=O.state.version,pt=Mt.getParameters(T,O.state,tt,N,H),mt=Mt.getProgramCacheKey(pt);let Pt=G.programs;G.environment=T.isMeshStandardMaterial?N.environment:null,G.fog=N.fog,G.envMap=(T.isMeshStandardMaterial?k:S).get(T.envMap||G.environment),G.envMapRotation=G.environment!==null&&T.envMap===null?N.environmentRotation:T.envMapRotation,Pt===void 0&&(T.addEventListener("dispose",Nt),Pt=new Map,G.programs=Pt);let Ut=Pt.get(mt);if(Ut!==void 0){if(G.currentProgram===Ut&&G.lightsStateVersion===at)return Jh(T,pt),Ut}else pt.uniforms=Mt.getUniforms(T),T.onBeforeCompile(pt,x),Ut=Mt.acquireProgram(pt,mt),Pt.set(mt,Ut),G.uniforms=pt.uniforms;const gt=G.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(gt.clippingPlanes=J.uniform),Jh(T,pt),G.needsLights=Z_(T),G.lightsStateVersion=at,G.needsLights&&(gt.ambientLightColor.value=O.state.ambient,gt.lightProbe.value=O.state.probe,gt.directionalLights.value=O.state.directional,gt.directionalLightShadows.value=O.state.directionalShadow,gt.spotLights.value=O.state.spot,gt.spotLightShadows.value=O.state.spotShadow,gt.rectAreaLights.value=O.state.rectArea,gt.ltc_1.value=O.state.rectAreaLTC1,gt.ltc_2.value=O.state.rectAreaLTC2,gt.pointLights.value=O.state.point,gt.pointLightShadows.value=O.state.pointShadow,gt.hemisphereLights.value=O.state.hemi,gt.directionalShadowMap.value=O.state.directionalShadowMap,gt.directionalShadowMatrix.value=O.state.directionalShadowMatrix,gt.spotShadowMap.value=O.state.spotShadowMap,gt.spotLightMatrix.value=O.state.spotLightMatrix,gt.spotLightMap.value=O.state.spotLightMap,gt.pointShadowMap.value=O.state.pointShadowMap,gt.pointShadowMatrix.value=O.state.pointShadowMatrix),G.currentProgram=Ut,G.uniformsList=null,Ut}function jh(T){if(T.uniformsList===null){const N=T.currentProgram.getUniforms();T.uniformsList=_a.seqWithValue(N.seq,T.uniforms)}return T.uniformsList}function Jh(T,N){const H=Et.get(T);H.outputColorSpace=N.outputColorSpace,H.batching=N.batching,H.batchingColor=N.batchingColor,H.instancing=N.instancing,H.instancingColor=N.instancingColor,H.instancingMorph=N.instancingMorph,H.skinning=N.skinning,H.morphTargets=N.morphTargets,H.morphNormals=N.morphNormals,H.morphColors=N.morphColors,H.morphTargetsCount=N.morphTargetsCount,H.numClippingPlanes=N.numClippingPlanes,H.numIntersection=N.numClipIntersection,H.vertexAlphas=N.vertexAlphas,H.vertexTangents=N.vertexTangents,H.toneMapping=N.toneMapping}function q_(T,N,H,G,O){N.isScene!==!0&&(N=de),R.resetTextureUnits();const tt=N.fog,at=G.isMeshStandardMaterial?N.environment:null,pt=C===null?x.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:Ve,mt=(G.isMeshStandardMaterial?k:S).get(G.envMap||at),Pt=G.vertexColors===!0&&!!H.attributes.color&&H.attributes.color.itemSize===4,Ut=!!H.attributes.tangent&&(!!G.normalMap||G.anisotropy>0),gt=!!H.morphAttributes.position,jt=!!H.morphAttributes.normal,ue=!!H.morphAttributes.color;let pe=bi;G.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(pe=x.toneMapping);const Xe=H.morphAttributes.position||H.morphAttributes.normal||H.morphAttributes.color,te=Xe!==void 0?Xe.length:0,vt=Et.get(G),Wn=m.state.lights;if(Q===!0&&(ft===!0||T!==y)){const en=T===y&&G.id===A;J.setState(G,T,en)}let ee=!1;G.version===vt.__version?(vt.needsLights&&vt.lightsStateVersion!==Wn.state.version||vt.outputColorSpace!==pt||O.isBatchedMesh&&vt.batching===!1||!O.isBatchedMesh&&vt.batching===!0||O.isBatchedMesh&&vt.batchingColor===!0&&O.colorTexture===null||O.isBatchedMesh&&vt.batchingColor===!1&&O.colorTexture!==null||O.isInstancedMesh&&vt.instancing===!1||!O.isInstancedMesh&&vt.instancing===!0||O.isSkinnedMesh&&vt.skinning===!1||!O.isSkinnedMesh&&vt.skinning===!0||O.isInstancedMesh&&vt.instancingColor===!0&&O.instanceColor===null||O.isInstancedMesh&&vt.instancingColor===!1&&O.instanceColor!==null||O.isInstancedMesh&&vt.instancingMorph===!0&&O.morphTexture===null||O.isInstancedMesh&&vt.instancingMorph===!1&&O.morphTexture!==null||vt.envMap!==mt||G.fog===!0&&vt.fog!==tt||vt.numClippingPlanes!==void 0&&(vt.numClippingPlanes!==J.numPlanes||vt.numIntersection!==J.numIntersection)||vt.vertexAlphas!==Pt||vt.vertexTangents!==Ut||vt.morphTargets!==gt||vt.morphNormals!==jt||vt.morphColors!==ue||vt.toneMapping!==pe||vt.morphTargetsCount!==te)&&(ee=!0):(ee=!0,vt.__version=G.version);let pn=vt.currentProgram;ee===!0&&(pn=mo(G,N,O));let es=!1,qe=!1,dr=!1;const me=pn.getUniforms(),bn=vt.uniforms;if(At.useProgram(pn.program)&&(es=!0,qe=!0,dr=!0),G.id!==A&&(A=G.id,qe=!0),es||y!==T){At.buffers.depth.getReversed()?(it.copy(T.projectionMatrix),oM(it),aM(it),me.setValue(U,"projectionMatrix",it)):me.setValue(U,"projectionMatrix",T.projectionMatrix),me.setValue(U,"viewMatrix",T.matrixWorldInverse);const ai=me.map.cameraPosition;ai!==void 0&&ai.setValue(U,It.setFromMatrixPosition(T.matrixWorld)),Yt.logarithmicDepthBuffer&&me.setValue(U,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(G.isMeshPhongMaterial||G.isMeshToonMaterial||G.isMeshLambertMaterial||G.isMeshBasicMaterial||G.isMeshStandardMaterial||G.isShaderMaterial)&&me.setValue(U,"isOrthographic",T.isOrthographicCamera===!0),y!==T&&(y=T,qe=!0,dr=!0)}if(O.isSkinnedMesh){me.setOptional(U,O,"bindMatrix"),me.setOptional(U,O,"bindMatrixInverse");const en=O.skeleton;en&&(en.boneTexture===null&&en.computeBoneTexture(),me.setValue(U,"boneTexture",en.boneTexture,R))}O.isBatchedMesh&&(me.setOptional(U,O,"batchingTexture"),me.setValue(U,"batchingTexture",O._matricesTexture,R),me.setOptional(U,O,"batchingIdTexture"),me.setValue(U,"batchingIdTexture",O._indirectTexture,R),me.setOptional(U,O,"batchingColorTexture"),O._colorsTexture!==null&&me.setValue(U,"batchingColorTexture",O._colorsTexture,R));const fr=H.morphAttributes;if((fr.position!==void 0||fr.normal!==void 0||fr.color!==void 0)&&Ct.update(O,H,pn),(qe||vt.receiveShadow!==O.receiveShadow)&&(vt.receiveShadow=O.receiveShadow,me.setValue(U,"receiveShadow",O.receiveShadow)),G.isMeshGouraudMaterial&&G.envMap!==null&&(bn.envMap.value=mt,bn.flipEnvMap.value=mt.isCubeTexture&&mt.isRenderTargetTexture===!1?-1:1),G.isMeshStandardMaterial&&G.envMap===null&&N.environment!==null&&(bn.envMapIntensity.value=N.environmentIntensity),qe&&(me.setValue(U,"toneMappingExposure",x.toneMappingExposure),vt.needsLights&&$_(bn,dr),tt&&G.fog===!0&&rt.refreshFogUniforms(bn,tt),rt.refreshMaterialUniforms(bn,G,V,Z,m.state.transmissionRenderTarget[T.id]),_a.upload(U,jh(vt),bn,R)),G.isShaderMaterial&&G.uniformsNeedUpdate===!0&&(_a.upload(U,jh(vt),bn,R),G.uniformsNeedUpdate=!1),G.isSpriteMaterial&&me.setValue(U,"center",O.center),me.setValue(U,"modelViewMatrix",O.modelViewMatrix),me.setValue(U,"normalMatrix",O.normalMatrix),me.setValue(U,"modelMatrix",O.matrixWorld),G.isShaderMaterial||G.isRawShaderMaterial){const en=G.uniformsGroups;for(let ai=0,ci=en.length;ai<ci;ai++){const Qh=en[ai];L.update(Qh,pn),L.bind(Qh,pn)}}return pn}function $_(T,N){T.ambientLightColor.needsUpdate=N,T.lightProbe.needsUpdate=N,T.directionalLights.needsUpdate=N,T.directionalLightShadows.needsUpdate=N,T.pointLights.needsUpdate=N,T.pointLightShadows.needsUpdate=N,T.spotLights.needsUpdate=N,T.spotLightShadows.needsUpdate=N,T.rectAreaLights.needsUpdate=N,T.hemisphereLights.needsUpdate=N}function Z_(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return E},this.getActiveMipmapLevel=function(){return b},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(T,N,H){Et.get(T.texture).__webglTexture=N,Et.get(T.depthTexture).__webglTexture=H;const G=Et.get(T);G.__hasExternalTextures=!0,G.__autoAllocateDepthBuffer=H===void 0,G.__autoAllocateDepthBuffer||Xt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),G.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(T,N){const H=Et.get(T);H.__webglFramebuffer=N,H.__useDefaultFramebuffer=N===void 0},this.setRenderTarget=function(T,N=0,H=0){C=T,E=N,b=H;let G=!0,O=null,tt=!1,at=!1;if(T){const mt=Et.get(T);if(mt.__useDefaultFramebuffer!==void 0)At.bindFramebuffer(U.FRAMEBUFFER,null),G=!1;else if(mt.__webglFramebuffer===void 0)R.setupRenderTarget(T);else if(mt.__hasExternalTextures)R.rebindTextures(T,Et.get(T.texture).__webglTexture,Et.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){const gt=T.depthTexture;if(mt.__boundDepthTexture!==gt){if(gt!==null&&Et.has(gt)&&(T.width!==gt.image.width||T.height!==gt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");R.setupDepthRenderbuffer(T)}}const Pt=T.texture;(Pt.isData3DTexture||Pt.isDataArrayTexture||Pt.isCompressedArrayTexture)&&(at=!0);const Ut=Et.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(Ut[N])?O=Ut[N][H]:O=Ut[N],tt=!0):T.samples>0&&R.useMultisampledRTT(T)===!1?O=Et.get(T).__webglMultisampledFramebuffer:Array.isArray(Ut)?O=Ut[H]:O=Ut,I.copy(T.viewport),F.copy(T.scissor),D=T.scissorTest}else I.copy(_t).multiplyScalar(V).floor(),F.copy(Dt).multiplyScalar(V).floor(),D=zt;if(At.bindFramebuffer(U.FRAMEBUFFER,O)&&G&&At.drawBuffers(T,O),At.viewport(I),At.scissor(F),At.setScissorTest(D),tt){const mt=Et.get(T.texture);U.framebufferTexture2D(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_CUBE_MAP_POSITIVE_X+N,mt.__webglTexture,H)}else if(at){const mt=Et.get(T.texture),Pt=N||0;U.framebufferTextureLayer(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,mt.__webglTexture,H||0,Pt)}A=-1},this.readRenderTargetPixels=function(T,N,H,G,O,tt,at){if(!(T&&T.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let pt=Et.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&at!==void 0&&(pt=pt[at]),pt){At.bindFramebuffer(U.FRAMEBUFFER,pt);try{const mt=T.texture,Pt=mt.format,Ut=mt.type;if(!Yt.textureFormatReadable(Pt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Yt.textureTypeReadable(Ut)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}N>=0&&N<=T.width-G&&H>=0&&H<=T.height-O&&U.readPixels(N,H,G,O,Ft.convert(Pt),Ft.convert(Ut),tt)}finally{const mt=C!==null?Et.get(C).__webglFramebuffer:null;At.bindFramebuffer(U.FRAMEBUFFER,mt)}}},this.readRenderTargetPixelsAsync=async function(T,N,H,G,O,tt,at){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let pt=Et.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&at!==void 0&&(pt=pt[at]),pt){const mt=T.texture,Pt=mt.format,Ut=mt.type;if(!Yt.textureFormatReadable(Pt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Yt.textureTypeReadable(Ut))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(N>=0&&N<=T.width-G&&H>=0&&H<=T.height-O){At.bindFramebuffer(U.FRAMEBUFFER,pt);const gt=U.createBuffer();U.bindBuffer(U.PIXEL_PACK_BUFFER,gt),U.bufferData(U.PIXEL_PACK_BUFFER,tt.byteLength,U.STREAM_READ),U.readPixels(N,H,G,O,Ft.convert(Pt),Ft.convert(Ut),0);const jt=C!==null?Et.get(C).__webglFramebuffer:null;At.bindFramebuffer(U.FRAMEBUFFER,jt);const ue=U.fenceSync(U.SYNC_GPU_COMMANDS_COMPLETE,0);return U.flush(),await rM(U,ue,4),U.bindBuffer(U.PIXEL_PACK_BUFFER,gt),U.getBufferSubData(U.PIXEL_PACK_BUFFER,0,tt),U.deleteBuffer(gt),U.deleteSync(ue),tt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(T,N=null,H=0){T.isTexture!==!0&&(Dr("WebGLRenderer: copyFramebufferToTexture function signature has changed."),N=arguments[0]||null,T=arguments[1]);const G=Math.pow(2,-H),O=Math.floor(T.image.width*G),tt=Math.floor(T.image.height*G),at=N!==null?N.x:0,pt=N!==null?N.y:0;R.setTexture2D(T,0),U.copyTexSubImage2D(U.TEXTURE_2D,H,0,0,at,pt,O,tt),At.unbindTexture()},this.copyTextureToTexture=function(T,N,H=null,G=null,O=0){T.isTexture!==!0&&(Dr("WebGLRenderer: copyTextureToTexture function signature has changed."),G=arguments[0]||null,T=arguments[1],N=arguments[2],O=arguments[3]||0,H=null);let tt,at,pt,mt,Pt,Ut,gt,jt,ue;const pe=T.isCompressedTexture?T.mipmaps[O]:T.image;H!==null?(tt=H.max.x-H.min.x,at=H.max.y-H.min.y,pt=H.isBox3?H.max.z-H.min.z:1,mt=H.min.x,Pt=H.min.y,Ut=H.isBox3?H.min.z:0):(tt=pe.width,at=pe.height,pt=pe.depth||1,mt=0,Pt=0,Ut=0),G!==null?(gt=G.x,jt=G.y,ue=G.z):(gt=0,jt=0,ue=0);const Xe=Ft.convert(N.format),te=Ft.convert(N.type);let vt;N.isData3DTexture?(R.setTexture3D(N,0),vt=U.TEXTURE_3D):N.isDataArrayTexture||N.isCompressedArrayTexture?(R.setTexture2DArray(N,0),vt=U.TEXTURE_2D_ARRAY):(R.setTexture2D(N,0),vt=U.TEXTURE_2D),U.pixelStorei(U.UNPACK_FLIP_Y_WEBGL,N.flipY),U.pixelStorei(U.UNPACK_PREMULTIPLY_ALPHA_WEBGL,N.premultiplyAlpha),U.pixelStorei(U.UNPACK_ALIGNMENT,N.unpackAlignment);const Wn=U.getParameter(U.UNPACK_ROW_LENGTH),ee=U.getParameter(U.UNPACK_IMAGE_HEIGHT),pn=U.getParameter(U.UNPACK_SKIP_PIXELS),es=U.getParameter(U.UNPACK_SKIP_ROWS),qe=U.getParameter(U.UNPACK_SKIP_IMAGES);U.pixelStorei(U.UNPACK_ROW_LENGTH,pe.width),U.pixelStorei(U.UNPACK_IMAGE_HEIGHT,pe.height),U.pixelStorei(U.UNPACK_SKIP_PIXELS,mt),U.pixelStorei(U.UNPACK_SKIP_ROWS,Pt),U.pixelStorei(U.UNPACK_SKIP_IMAGES,Ut);const dr=T.isDataArrayTexture||T.isData3DTexture,me=N.isDataArrayTexture||N.isData3DTexture;if(T.isRenderTargetTexture||T.isDepthTexture){const bn=Et.get(T),fr=Et.get(N),en=Et.get(bn.__renderTarget),ai=Et.get(fr.__renderTarget);At.bindFramebuffer(U.READ_FRAMEBUFFER,en.__webglFramebuffer),At.bindFramebuffer(U.DRAW_FRAMEBUFFER,ai.__webglFramebuffer);for(let ci=0;ci<pt;ci++)dr&&U.framebufferTextureLayer(U.READ_FRAMEBUFFER,U.COLOR_ATTACHMENT0,Et.get(T).__webglTexture,O,Ut+ci),T.isDepthTexture?(me&&U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER,U.COLOR_ATTACHMENT0,Et.get(N).__webglTexture,O,ue+ci),U.blitFramebuffer(mt,Pt,tt,at,gt,jt,tt,at,U.DEPTH_BUFFER_BIT,U.NEAREST)):me?U.copyTexSubImage3D(vt,O,gt,jt,ue+ci,mt,Pt,tt,at):U.copyTexSubImage2D(vt,O,gt,jt,ue+ci,mt,Pt,tt,at);At.bindFramebuffer(U.READ_FRAMEBUFFER,null),At.bindFramebuffer(U.DRAW_FRAMEBUFFER,null)}else me?T.isDataTexture||T.isData3DTexture?U.texSubImage3D(vt,O,gt,jt,ue,tt,at,pt,Xe,te,pe.data):N.isCompressedArrayTexture?U.compressedTexSubImage3D(vt,O,gt,jt,ue,tt,at,pt,Xe,pe.data):U.texSubImage3D(vt,O,gt,jt,ue,tt,at,pt,Xe,te,pe):T.isDataTexture?U.texSubImage2D(U.TEXTURE_2D,O,gt,jt,tt,at,Xe,te,pe.data):T.isCompressedTexture?U.compressedTexSubImage2D(U.TEXTURE_2D,O,gt,jt,pe.width,pe.height,Xe,pe.data):U.texSubImage2D(U.TEXTURE_2D,O,gt,jt,tt,at,Xe,te,pe);U.pixelStorei(U.UNPACK_ROW_LENGTH,Wn),U.pixelStorei(U.UNPACK_IMAGE_HEIGHT,ee),U.pixelStorei(U.UNPACK_SKIP_PIXELS,pn),U.pixelStorei(U.UNPACK_SKIP_ROWS,es),U.pixelStorei(U.UNPACK_SKIP_IMAGES,qe),O===0&&N.generateMipmaps&&U.generateMipmap(vt),At.unbindTexture()},this.copyTextureToTexture3D=function(T,N,H=null,G=null,O=0){return T.isTexture!==!0&&(Dr("WebGLRenderer: copyTextureToTexture3D function signature has changed."),H=arguments[0]||null,G=arguments[1]||null,T=arguments[2],N=arguments[3],O=arguments[4]||0),Dr('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(T,N,H,G,O)},this.initRenderTarget=function(T){Et.get(T).__webglFramebuffer===void 0&&R.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?R.setTextureCube(T,0):T.isData3DTexture?R.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?R.setTexture2DArray(T,0):R.setTexture2D(T,0),At.unbindTexture()},this.resetState=function(){E=0,b=0,C=null,At.reset(),le.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return ti}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const e=this.getContext();e.drawingBufferColorspace=Wt._getDrawingBufferColorSpace(t),e.unpackColorSpace=Wt._getUnpackColorSpace()}}class Qu{constructor(t,e=1,i=1e3){this.isFog=!0,this.name="",this.color=new xt(t),this.near=e,this.far=i}clone(){return new Qu(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class vg extends oe{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Tn,this.environmentIntensity=1,this.environmentRotation=new Tn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}}class yg{constructor(t,e){this.isInterleavedBuffer=!0,this.array=t,this.stride=e,this.count=t!==void 0?t.length/e:0,this.usage=cu,this.updateRanges=[],this.version=0,this.uuid=En()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,e,i){t*=this.stride,i*=e.stride;for(let s=0,r=this.stride;s<r;s++)this.array[t+s]=e.array[i+s];return this}set(t,e=0){return this.array.set(t,e),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=En()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const e=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),i=new this.constructor(e,this.stride);return i.setUsage(this.usage),i}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=En()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const He=new P;class eo{constructor(t,e,i,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=e,this.offset=i,this.normalized=s}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let e=0,i=this.data.count;e<i;e++)He.fromBufferAttribute(this,e),He.applyMatrix4(t),this.setXYZ(e,He.x,He.y,He.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)He.fromBufferAttribute(this,e),He.applyNormalMatrix(t),this.setXYZ(e,He.x,He.y,He.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)He.fromBufferAttribute(this,e),He.transformDirection(t),this.setXYZ(e,He.x,He.y,He.z);return this}getComponent(t,e){let i=this.array[t*this.data.stride+this.offset+e];return this.normalized&&(i=vn(i,this.array)),i}setComponent(t,e,i){return this.normalized&&(i=ie(i,this.array)),this.data.array[t*this.data.stride+this.offset+e]=i,this}setX(t,e){return this.normalized&&(e=ie(e,this.array)),this.data.array[t*this.data.stride+this.offset]=e,this}setY(t,e){return this.normalized&&(e=ie(e,this.array)),this.data.array[t*this.data.stride+this.offset+1]=e,this}setZ(t,e){return this.normalized&&(e=ie(e,this.array)),this.data.array[t*this.data.stride+this.offset+2]=e,this}setW(t,e){return this.normalized&&(e=ie(e,this.array)),this.data.array[t*this.data.stride+this.offset+3]=e,this}getX(t){let e=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(e=vn(e,this.array)),e}getY(t){let e=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(e=vn(e,this.array)),e}getZ(t){let e=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(e=vn(e,this.array)),e}getW(t){let e=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(e=vn(e,this.array)),e}setXY(t,e,i){return t=t*this.data.stride+this.offset,this.normalized&&(e=ie(e,this.array),i=ie(i,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=i,this}setXYZ(t,e,i,s){return t=t*this.data.stride+this.offset,this.normalized&&(e=ie(e,this.array),i=ie(i,this.array),s=ie(s,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=i,this.data.array[t+2]=s,this}setXYZW(t,e,i,s,r){return t=t*this.data.stride+this.offset,this.normalized&&(e=ie(e,this.array),i=ie(i,this.array),s=ie(s,this.array),r=ie(r,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=i,this.data.array[t+2]=s,this.data.array[t+3]=r,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const e=[];for(let i=0;i<this.count;i++){const s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return new $t(new this.array.constructor(e),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new eo(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const e=[];for(let i=0;i<this.count;i++){const s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class gE extends an{static get type(){return"SpriteMaterial"}constructor(t){super(),this.isSpriteMaterial=!0,this.color=new xt(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.rotation=t.rotation,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}let gs;const xr=new P,_s=new P,xs=new P,Ms=new St,Mr=new St,Sg=new wt,Oo=new P,vr=new P,Fo=new P,tf=new St,Vc=new St,ef=new St;class $U extends oe{constructor(t=new gE){if(super(),this.isSprite=!0,this.type="Sprite",gs===void 0){gs=new he;const e=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),i=new yg(e,5);gs.setIndex([0,1,2,0,2,3]),gs.setAttribute("position",new eo(i,3,0,!1)),gs.setAttribute("uv",new eo(i,2,3,!1))}this.geometry=gs,this.material=t,this.center=new St(.5,.5)}raycast(t,e){t.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),_s.setFromMatrixScale(this.matrixWorld),Sg.copy(t.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(t.camera.matrixWorldInverse,this.matrixWorld),xs.setFromMatrixPosition(this.modelViewMatrix),t.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&_s.multiplyScalar(-xs.z);const i=this.material.rotation;let s,r;i!==0&&(r=Math.cos(i),s=Math.sin(i));const o=this.center;ko(Oo.set(-.5,-.5,0),xs,o,_s,s,r),ko(vr.set(.5,-.5,0),xs,o,_s,s,r),ko(Fo.set(.5,.5,0),xs,o,_s,s,r),tf.set(0,0),Vc.set(1,0),ef.set(1,1);let a=t.ray.intersectTriangle(Oo,vr,Fo,!1,xr);if(a===null&&(ko(vr.set(-.5,.5,0),xs,o,_s,s,r),Vc.set(0,1),a=t.ray.intersectTriangle(Oo,Fo,vr,!1,xr),a===null))return;const c=t.ray.origin.distanceTo(xr);c<t.near||c>t.far||e.push({distance:c,point:xr.clone(),uv:on.getInterpolation(xr,Oo,vr,Fo,tf,Vc,ef,new St),face:null,object:this})}copy(t,e){return super.copy(t,e),t.center!==void 0&&this.center.copy(t.center),this.material=t.material,this}}function ko(n,t,e,i,s,r){Ms.subVectors(n,e).addScalar(.5).multiply(i),s!==void 0?(Mr.x=r*Ms.x-s*Ms.y,Mr.y=s*Ms.x+r*Ms.y):Mr.copy(Ms),n.copy(t),n.x+=Mr.x,n.y+=Mr.y,n.applyMatrix4(Sg)}const nf=new P,sf=new Jt,rf=new Jt,_E=new P,of=new wt,Bo=new P,Wc=new Hn,af=new wt,Xc=new co;class xE extends Lt{constructor(t,e){super(t,e),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=id,this.bindMatrix=new wt,this.bindMatrixInverse=new wt,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){const t=this.geometry;this.boundingBox===null&&(this.boundingBox=new un),this.boundingBox.makeEmpty();const e=t.getAttribute("position");for(let i=0;i<e.count;i++)this.getVertexPosition(i,Bo),this.boundingBox.expandByPoint(Bo)}computeBoundingSphere(){const t=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new Hn),this.boundingSphere.makeEmpty();const e=t.getAttribute("position");for(let i=0;i<e.count;i++)this.getVertexPosition(i,Bo),this.boundingSphere.expandByPoint(Bo)}copy(t,e){return super.copy(t,e),this.bindMode=t.bindMode,this.bindMatrix.copy(t.bindMatrix),this.bindMatrixInverse.copy(t.bindMatrixInverse),this.skeleton=t.skeleton,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}raycast(t,e){const i=this.material,s=this.matrixWorld;i!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Wc.copy(this.boundingSphere),Wc.applyMatrix4(s),t.ray.intersectsSphere(Wc)!==!1&&(af.copy(s).invert(),Xc.copy(t.ray).applyMatrix4(af),!(this.boundingBox!==null&&Xc.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(t,e,Xc)))}getVertexPosition(t,e){return super.getVertexPosition(t,e),this.applyBoneTransform(t,e),e}bind(t,e){this.skeleton=t,e===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),e=this.matrixWorld),this.bindMatrix.copy(e),this.bindMatrixInverse.copy(e).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){const t=new Jt,e=this.geometry.attributes.skinWeight;for(let i=0,s=e.count;i<s;i++){t.fromBufferAttribute(e,i);const r=1/t.manhattanLength();r!==1/0?t.multiplyScalar(r):t.set(1,0,0,0),e.setXYZW(i,t.x,t.y,t.z,t.w)}}updateMatrixWorld(t){super.updateMatrixWorld(t),this.bindMode===id?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===bx?this.bindMatrixInverse.copy(this.bindMatrix).invert():console.warn("THREE.SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(t,e){const i=this.skeleton,s=this.geometry;sf.fromBufferAttribute(s.attributes.skinIndex,t),rf.fromBufferAttribute(s.attributes.skinWeight,t),nf.copy(e).applyMatrix4(this.bindMatrix),e.set(0,0,0);for(let r=0;r<4;r++){const o=rf.getComponent(r);if(o!==0){const a=sf.getComponent(r);of.multiplyMatrices(i.bones[a].matrixWorld,i.boneInverses[a]),e.addScaledVector(_E.copy(nf).applyMatrix4(of),o)}}return e.applyMatrix4(this.bindMatrixInverse)}}class Eg extends oe{constructor(){super(),this.isBone=!0,this.type="Bone"}}class Qi extends be{constructor(t=null,e=1,i=1,s,r,o,a,c,l=Pe,u=Pe,h,d){super(null,o,a,c,l,u,s,r,h,d),this.isDataTexture=!0,this.image={data:t,width:e,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}const cf=new wt,ME=new wt;class th{constructor(t=[],e=[]){this.uuid=En(),this.bones=t.slice(0),this.boneInverses=e,this.boneMatrices=null,this.boneTexture=null,this.init()}init(){const t=this.bones,e=this.boneInverses;if(this.boneMatrices=new Float32Array(t.length*16),e.length===0)this.calculateInverses();else if(t.length!==e.length){console.warn("THREE.Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let i=0,s=this.bones.length;i<s;i++)this.boneInverses.push(new wt)}}calculateInverses(){this.boneInverses.length=0;for(let t=0,e=this.bones.length;t<e;t++){const i=new wt;this.bones[t]&&i.copy(this.bones[t].matrixWorld).invert(),this.boneInverses.push(i)}}pose(){for(let t=0,e=this.bones.length;t<e;t++){const i=this.bones[t];i&&i.matrixWorld.copy(this.boneInverses[t]).invert()}for(let t=0,e=this.bones.length;t<e;t++){const i=this.bones[t];i&&(i.parent&&i.parent.isBone?(i.matrix.copy(i.parent.matrixWorld).invert(),i.matrix.multiply(i.matrixWorld)):i.matrix.copy(i.matrixWorld),i.matrix.decompose(i.position,i.quaternion,i.scale))}}update(){const t=this.bones,e=this.boneInverses,i=this.boneMatrices,s=this.boneTexture;for(let r=0,o=t.length;r<o;r++){const a=t[r]?t[r].matrixWorld:ME;cf.multiplyMatrices(a,e[r]),cf.toArray(i,r*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new th(this.bones,this.boneInverses)}computeBoneTexture(){let t=Math.sqrt(this.bones.length*4);t=Math.ceil(t/4)*4,t=Math.max(t,4);const e=new Float32Array(t*t*4);e.set(this.boneMatrices);const i=new Qi(e,t,t,ke,yn);return i.needsUpdate=!0,this.boneMatrices=e,this.boneTexture=i,this}getBoneByName(t){for(let e=0,i=this.bones.length;e<i;e++){const s=this.bones[e];if(s.name===t)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null)}fromJSON(t,e){this.uuid=t.uuid;for(let i=0,s=t.bones.length;i<s;i++){const r=t.bones[i];let o=e[r];o===void 0&&(console.warn("THREE.Skeleton: No bone found with UUID:",r),o=new Eg),this.bones.push(o),this.boneInverses.push(new wt().fromArray(t.boneInverses[i]))}return this.init(),this}toJSON(){const t={metadata:{version:4.6,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};t.uuid=this.uuid;const e=this.bones,i=this.boneInverses;for(let s=0,r=e.length;s<r;s++){const o=e[s];t.bones.push(o.uuid);const a=i[s];t.boneInverses.push(a.toArray())}return t}}class hu extends $t{constructor(t,e,i,s=1){super(t,e,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){const t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}}const vs=new wt,lf=new wt,Ho=[],uf=new un,vE=new wt,yr=new Lt,Sr=new Hn;class or extends Lt{constructor(t,e,i){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new hu(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<i;s++)this.setMatrixAt(s,vE)}computeBoundingBox(){const t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new un),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<e;i++)this.getMatrixAt(i,vs),uf.copy(t.boundingBox).applyMatrix4(vs),this.boundingBox.union(uf)}computeBoundingSphere(){const t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new Hn),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<e;i++)this.getMatrixAt(i,vs),Sr.copy(t.boundingSphere).applyMatrix4(vs),this.boundingSphere.union(Sr)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,e){e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){const i=e.morphTargetInfluences,s=this.morphTexture.source.data.data,r=i.length+1,o=t*r+1;for(let a=0;a<i.length;a++)i[a]=s[o+a]}raycast(t,e){const i=this.matrixWorld,s=this.count;if(yr.geometry=this.geometry,yr.material=this.material,yr.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Sr.copy(this.boundingSphere),Sr.applyMatrix4(i),t.ray.intersectsSphere(Sr)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,vs),lf.multiplyMatrices(i,vs),yr.matrixWorld=lf,yr.raycast(t,Ho);for(let o=0,a=Ho.length;o<a;o++){const c=Ho[o];c.instanceId=r,c.object=this,e.push(c)}Ho.length=0}}setColorAt(t,e){this.instanceColor===null&&(this.instanceColor=new hu(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,e){e.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,e){const i=e.morphTargetInfluences,s=i.length+1;this.morphTexture===null&&(this.morphTexture=new Qi(new Float32Array(s*this.count),s,this.count,Wu,yn));const r=this.morphTexture.source.data.data;let o=0;for(let l=0;l<i.length;l++)o+=i[l];const a=this.geometry.morphTargetsRelative?1:1-o,c=s*t;r[c]=a,r.set(i,c+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}class Tg extends an{static get type(){return"LineBasicMaterial"}constructor(t){super(),this.isLineBasicMaterial=!0,this.color=new xt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}}const ba=new P,wa=new P,hf=new wt,Er=new co,zo=new Hn,Yc=new P,df=new P;class eh extends oe{constructor(t=new he,e=new Tg){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){const t=this.geometry;if(t.index===null){const e=t.attributes.position,i=[0];for(let s=1,r=e.count;s<r;s++)ba.fromBufferAttribute(e,s-1),wa.fromBufferAttribute(e,s),i[s]=i[s-1],i[s]+=ba.distanceTo(wa);t.setAttribute("lineDistance",new Zt(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,e){const i=this.geometry,s=this.matrixWorld,r=t.params.Line.threshold,o=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),zo.copy(i.boundingSphere),zo.applyMatrix4(s),zo.radius+=r,t.ray.intersectsSphere(zo)===!1)return;hf.copy(s).invert(),Er.copy(t.ray).applyMatrix4(hf);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=this.isLineSegments?2:1,u=i.index,d=i.attributes.position;if(u!==null){const f=Math.max(0,o.start),p=Math.min(u.count,o.start+o.count);for(let _=f,g=p-1;_<g;_+=l){const m=u.getX(_),M=u.getX(_+1),v=Go(this,t,Er,c,m,M);v&&e.push(v)}if(this.isLineLoop){const _=u.getX(p-1),g=u.getX(f),m=Go(this,t,Er,c,_,g);m&&e.push(m)}}else{const f=Math.max(0,o.start),p=Math.min(d.count,o.start+o.count);for(let _=f,g=p-1;_<g;_+=l){const m=Go(this,t,Er,c,_,_+1);m&&e.push(m)}if(this.isLineLoop){const _=Go(this,t,Er,c,p-1,f);_&&e.push(_)}}}updateMorphTargets(){const e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){const s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){const a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function Go(n,t,e,i,s,r){const o=n.geometry.attributes.position;if(ba.fromBufferAttribute(o,s),wa.fromBufferAttribute(o,r),e.distanceSqToSegment(ba,wa,Yc,df)>i)return;Yc.applyMatrix4(n.matrixWorld);const c=t.ray.origin.distanceTo(Yc);if(!(c<t.near||c>t.far))return{distance:c,point:df.clone().applyMatrix4(n.matrixWorld),index:s,face:null,faceIndex:null,barycoord:null,object:n}}const ff=new P,pf=new P;class yE extends eh{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){const t=this.geometry;if(t.index===null){const e=t.attributes.position,i=[];for(let s=0,r=e.count;s<r;s+=2)ff.fromBufferAttribute(e,s),pf.fromBufferAttribute(e,s+1),i[s]=s===0?0:i[s-1],i[s+1]=i[s]+ff.distanceTo(pf);t.setAttribute("lineDistance",new Zt(i,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}}class SE extends eh{constructor(t,e){super(t,e),this.isLineLoop=!0,this.type="LineLoop"}}class Ag extends an{static get type(){return"PointsMaterial"}constructor(t){super(),this.isPointsMaterial=!0,this.color=new xt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}const mf=new wt,du=new co,Vo=new Hn,Wo=new P;class EE extends oe{constructor(t=new he,e=new Ag){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,e){const i=this.geometry,s=this.matrixWorld,r=t.params.Points.threshold,o=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),Vo.copy(i.boundingSphere),Vo.applyMatrix4(s),Vo.radius+=r,t.ray.intersectsSphere(Vo)===!1)return;mf.copy(s).invert(),du.copy(t.ray).applyMatrix4(mf);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=i.index,h=i.attributes.position;if(l!==null){const d=Math.max(0,o.start),f=Math.min(l.count,o.start+o.count);for(let p=d,_=f;p<_;p++){const g=l.getX(p);Wo.fromBufferAttribute(h,g),gf(Wo,g,c,s,t,e,this)}}else{const d=Math.max(0,o.start),f=Math.min(h.count,o.start+o.count);for(let p=d,_=f;p<_;p++)Wo.fromBufferAttribute(h,p),gf(Wo,p,c,s,t,e,this)}}updateMorphTargets(){const e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){const s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){const a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function gf(n,t,e,i,s,r,o){const a=du.distanceSqToPoint(n);if(a<e){const c=new P;du.closestPointToPoint(n,c),c.applyMatrix4(i);const l=s.ray.origin.distanceTo(c);if(l<s.near||l>s.far)return;r.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}class TE extends be{constructor(t,e,i,s,r,o,a,c,l){super(t,e,i,s,r,o,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}}class nh extends he{constructor(t=1,e=32,i=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:e,thetaStart:i,thetaLength:s},e=Math.max(3,e);const r=[],o=[],a=[],c=[],l=new P,u=new St;o.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let h=0,d=3;h<=e;h++,d+=3){const f=i+h/e*s;l.x=t*Math.cos(f),l.y=t*Math.sin(f),o.push(l.x,l.y,l.z),a.push(0,0,1),u.x=(o[d]/t+1)/2,u.y=(o[d+1]/t+1)/2,c.push(u.x,u.y)}for(let h=1;h<=e;h++)r.push(h,h+1,0);this.setIndex(r),this.setAttribute("position",new Zt(o,3)),this.setAttribute("normal",new Zt(a,3)),this.setAttribute("uv",new Zt(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new nh(t.radius,t.segments,t.thetaStart,t.thetaLength)}}class ih extends he{constructor(t=1,e=1,i=1,s=32,r=1,o=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:i,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:c};const l=this;s=Math.floor(s),r=Math.floor(r);const u=[],h=[],d=[],f=[];let p=0;const _=[],g=i/2;let m=0;M(),o===!1&&(t>0&&v(!0),e>0&&v(!1)),this.setIndex(u),this.setAttribute("position",new Zt(h,3)),this.setAttribute("normal",new Zt(d,3)),this.setAttribute("uv",new Zt(f,2));function M(){const x=new P,w=new P;let E=0;const b=(e-t)/i;for(let C=0;C<=r;C++){const A=[],y=C/r,I=y*(e-t)+t;for(let F=0;F<=s;F++){const D=F/s,z=D*c+a,X=Math.sin(z),B=Math.cos(z);w.x=I*X,w.y=-y*i+g,w.z=I*B,h.push(w.x,w.y,w.z),x.set(X,b,B).normalize(),d.push(x.x,x.y,x.z),f.push(D,1-y),A.push(p++)}_.push(A)}for(let C=0;C<s;C++)for(let A=0;A<r;A++){const y=_[A][C],I=_[A+1][C],F=_[A+1][C+1],D=_[A][C+1];(t>0||A!==0)&&(u.push(y,I,D),E+=3),(e>0||A!==r-1)&&(u.push(I,F,D),E+=3)}l.addGroup(m,E,0),m+=E}function v(x){const w=p,E=new St,b=new P;let C=0;const A=x===!0?t:e,y=x===!0?1:-1;for(let F=1;F<=s;F++)h.push(0,g*y,0),d.push(0,y,0),f.push(.5,.5),p++;const I=p;for(let F=0;F<=s;F++){const z=F/s*c+a,X=Math.cos(z),B=Math.sin(z);b.x=A*B,b.y=g*y,b.z=A*X,h.push(b.x,b.y,b.z),d.push(0,y,0),E.x=X*.5+.5,E.y=B*.5*y+.5,f.push(E.x,E.y),p++}for(let F=0;F<s;F++){const D=w+F,z=I+F;x===!0?u.push(z,z+1,D):u.push(z+1,z,D),C+=3}l.addGroup(m,C,x===!0?1:2),m+=C}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new ih(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class bg extends ih{constructor(t=1,e=1,i=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,t,e,i,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:i,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(t){return new bg(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class wg extends he{constructor(t=.5,e=1,i=32,s=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:i,phiSegments:s,thetaStart:r,thetaLength:o},i=Math.max(3,i),s=Math.max(1,s);const a=[],c=[],l=[],u=[];let h=t;const d=(e-t)/s,f=new P,p=new St;for(let _=0;_<=s;_++){for(let g=0;g<=i;g++){const m=r+g/i*o;f.x=h*Math.cos(m),f.y=h*Math.sin(m),c.push(f.x,f.y,f.z),l.push(0,0,1),p.x=(f.x/e+1)/2,p.y=(f.y/e+1)/2,u.push(p.x,p.y)}h+=d}for(let _=0;_<s;_++){const g=_*(i+1);for(let m=0;m<i;m++){const M=m+g,v=M,x=M+i+1,w=M+i+2,E=M+1;a.push(v,x,E),a.push(x,w,E)}}this.setIndex(a),this.setAttribute("position",new Zt(c,3)),this.setAttribute("normal",new Zt(l,3)),this.setAttribute("uv",new Zt(u,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new wg(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}}class Rg extends he{constructor(t=1,e=32,i=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:i,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),i=Math.max(2,Math.floor(i));const c=Math.min(o+a,Math.PI);let l=0;const u=[],h=new P,d=new P,f=[],p=[],_=[],g=[];for(let m=0;m<=i;m++){const M=[],v=m/i;let x=0;m===0&&o===0?x=.5/e:m===i&&c===Math.PI&&(x=-.5/e);for(let w=0;w<=e;w++){const E=w/e;h.x=-t*Math.cos(s+E*r)*Math.sin(o+v*a),h.y=t*Math.cos(o+v*a),h.z=t*Math.sin(s+E*r)*Math.sin(o+v*a),p.push(h.x,h.y,h.z),d.copy(h).normalize(),_.push(d.x,d.y,d.z),g.push(E+x,1-v),M.push(l++)}u.push(M)}for(let m=0;m<i;m++)for(let M=0;M<e;M++){const v=u[m][M+1],x=u[m][M],w=u[m+1][M],E=u[m+1][M+1];(m!==0||o>0)&&f.push(v,x,E),(m!==i-1||c<Math.PI)&&f.push(x,w,E)}this.setIndex(f),this.setAttribute("position",new Zt(p,3)),this.setAttribute("normal",new Zt(_,3)),this.setAttribute("uv",new Zt(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Rg(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}}class no extends an{static get type(){return"MeshStandardMaterial"}constructor(t){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.color=new xt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new xt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=qu,this.normalScale=new St(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Tn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class zn extends no{static get type(){return"MeshPhysicalMaterial"}constructor(t){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new St(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Oe(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(e){this.ior=(1+.4*e)/(1-.4*e)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new xt(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new xt(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new xt(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(t)}get anisotropy(){return this._anisotropy}set anisotropy(t){this._anisotropy>0!=t>0&&this.version++,this._anisotropy=t}get clearcoat(){return this._clearcoat}set clearcoat(t){this._clearcoat>0!=t>0&&this.version++,this._clearcoat=t}get iridescence(){return this._iridescence}set iridescence(t){this._iridescence>0!=t>0&&this.version++,this._iridescence=t}get dispersion(){return this._dispersion}set dispersion(t){this._dispersion>0!=t>0&&this.version++,this._dispersion=t}get sheen(){return this._sheen}set sheen(t){this._sheen>0!=t>0&&this.version++,this._sheen=t}get transmission(){return this._transmission}set transmission(t){this._transmission>0!=t>0&&this.version++,this._transmission=t}copy(t){return super.copy(t),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=t.anisotropy,this.anisotropyRotation=t.anisotropyRotation,this.anisotropyMap=t.anisotropyMap,this.clearcoat=t.clearcoat,this.clearcoatMap=t.clearcoatMap,this.clearcoatRoughness=t.clearcoatRoughness,this.clearcoatRoughnessMap=t.clearcoatRoughnessMap,this.clearcoatNormalMap=t.clearcoatNormalMap,this.clearcoatNormalScale.copy(t.clearcoatNormalScale),this.dispersion=t.dispersion,this.ior=t.ior,this.iridescence=t.iridescence,this.iridescenceMap=t.iridescenceMap,this.iridescenceIOR=t.iridescenceIOR,this.iridescenceThicknessRange=[...t.iridescenceThicknessRange],this.iridescenceThicknessMap=t.iridescenceThicknessMap,this.sheen=t.sheen,this.sheenColor.copy(t.sheenColor),this.sheenColorMap=t.sheenColorMap,this.sheenRoughness=t.sheenRoughness,this.sheenRoughnessMap=t.sheenRoughnessMap,this.transmission=t.transmission,this.transmissionMap=t.transmissionMap,this.thickness=t.thickness,this.thicknessMap=t.thicknessMap,this.attenuationDistance=t.attenuationDistance,this.attenuationColor.copy(t.attenuationColor),this.specularIntensity=t.specularIntensity,this.specularIntensityMap=t.specularIntensityMap,this.specularColor.copy(t.specularColor),this.specularColorMap=t.specularColorMap,this}}class Ye extends an{static get type(){return"MeshLambertMaterial"}constructor(t){super(),this.isMeshLambertMaterial=!0,this.color=new xt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new xt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=qu,this.normalScale=new St(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Tn,this.combine=Hu,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}function Xo(n,t,e){return!n||!e&&n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function AE(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function bE(n){function t(s,r){return n[s]-n[r]}const e=n.length,i=new Array(e);for(let s=0;s!==e;++s)i[s]=s;return i.sort(t),i}function _f(n,t,e){const i=n.length,s=new n.constructor(i);for(let r=0,o=0;o!==i;++r){const a=e[r]*t;for(let c=0;c!==t;++c)s[o++]=n[a+c]}return s}function Cg(n,t,e,i){let s=1,r=n[0];for(;r!==void 0&&r[i]===void 0;)r=n[s++];if(r===void 0)return;let o=r[i];if(o!==void 0)if(Array.isArray(o))do o=r[i],o!==void 0&&(t.push(r.time),e.push.apply(e,o)),r=n[s++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[i],o!==void 0&&(t.push(r.time),o.toArray(e,e.length)),r=n[s++];while(r!==void 0);else do o=r[i],o!==void 0&&(t.push(r.time),e.push(o)),r=n[s++];while(r!==void 0)}class lo{constructor(t,e,i,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){const e=this.parameterPositions;let i=this._cachedIndex,s=e[i],r=e[i-1];n:{t:{let o;e:{i:if(!(t<s)){for(let a=i+2;;){if(s===void 0){if(t<r)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(r=s,s=e[++i],t<s)break t}o=e.length;break e}if(!(t>=r)){const a=e[1];t<a&&(i=2,r=a);for(let c=i-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===c)break;if(s=r,r=e[--i-1],t>=r)break t}o=i,i=0;break e}break n}for(;i<o;){const a=i+o>>>1;t<e[a]?o=a:i=a+1}if(s=e[i],r=e[i-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,r,s)}return this.interpolate_(i,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){const e=this.resultBuffer,i=this.sampleValues,s=this.valueSize,r=t*s;for(let o=0;o!==s;++o)e[o]=i[r+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}}class wE extends lo{constructor(t,e,i,s){super(t,e,i,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:sd,endingEnd:sd}}intervalChanged_(t,e,i){const s=this.parameterPositions;let r=t-2,o=t+1,a=s[r],c=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case rd:r=t,a=2*e-i;break;case od:r=s.length-2,a=e+s[r]-s[r+1];break;default:r=t,a=i}if(c===void 0)switch(this.getSettings_().endingEnd){case rd:o=t,c=2*i-e;break;case od:o=1,c=i+s[1]-s[0];break;default:o=t-1,c=e}const l=(i-e)*.5,u=this.valueSize;this._weightPrev=l/(e-a),this._weightNext=l/(c-i),this._offsetPrev=r*u,this._offsetNext=o*u}interpolate_(t,e,i,s){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,u=this._offsetPrev,h=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(i-e)/(s-e),_=p*p,g=_*p,m=-d*g+2*d*_-d*p,M=(1+d)*g+(-1.5-2*d)*_+(-.5+d)*p+1,v=(-1-f)*g+(1.5+f)*_+.5*p,x=f*g-f*_;for(let w=0;w!==a;++w)r[w]=m*o[u+w]+M*o[l+w]+v*o[c+w]+x*o[h+w];return r}}class RE extends lo{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t,e,i,s){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,u=(i-e)/(s-e),h=1-u;for(let d=0;d!==a;++d)r[d]=o[l+d]*h+o[c+d]*u;return r}}class CE extends lo{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t){return this.copySampleValue_(t-1)}}class Gn{constructor(t,e,i,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Xo(e,this.TimeBufferType),this.values=Xo(i,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){const e=t.constructor;let i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:Xo(t.times,Array),values:Xo(t.values,Array)};const s=t.getInterpolation();s!==t.DefaultInterpolation&&(i.interpolation=s)}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new CE(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new RE(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new wE(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case Jr:e=this.InterpolantFactoryMethodDiscrete;break;case Qr:e=this.InterpolantFactoryMethodLinear;break;case mc:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){const i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return console.warn("THREE.KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Jr;case this.InterpolantFactoryMethodLinear:return Qr;case this.InterpolantFactoryMethodSmooth:return mc}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){const e=this.times;for(let i=0,s=e.length;i!==s;++i)e[i]+=t}return this}scale(t){if(t!==1){const e=this.times;for(let i=0,s=e.length;i!==s;++i)e[i]*=t}return this}trim(t,e){const i=this.times,s=i.length;let r=0,o=s-1;for(;r!==s&&i[r]<t;)++r;for(;o!==-1&&i[o]>e;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);const a=this.getValueSize();this.times=i.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0;const e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);const i=this.times,s=this.values,r=i.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){const c=i[a];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,c),t=!1;break}if(o!==null&&o>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,c,o),t=!1;break}o=c}if(s!==void 0&&AE(s))for(let a=0,c=s.length;a!==c;++a){const l=s[a];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,l),t=!1;break}}return t}optimize(){const t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),s=this.getInterpolation()===mc,r=t.length-1;let o=1;for(let a=1;a<r;++a){let c=!1;const l=t[a],u=t[a+1];if(l!==u&&(a!==1||l!==t[0]))if(s)c=!0;else{const h=a*i,d=h-i,f=h+i;for(let p=0;p!==i;++p){const _=e[h+p];if(_!==e[d+p]||_!==e[f+p]){c=!0;break}}}if(c){if(a!==o){t[o]=t[a];const h=a*i,d=o*i;for(let f=0;f!==i;++f)e[d+f]=e[h+f]}++o}}if(r>0){t[o]=t[r];for(let a=r*i,c=o*i,l=0;l!==i;++l)e[c+l]=e[a+l];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*i)):(this.times=t,this.values=e),this}clone(){const t=this.times.slice(),e=this.values.slice(),i=this.constructor,s=new i(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}}Gn.prototype.TimeBufferType=Float32Array;Gn.prototype.ValueBufferType=Float32Array;Gn.prototype.DefaultInterpolation=Qr;class ar extends Gn{constructor(t,e,i){super(t,e,i)}}ar.prototype.ValueTypeName="bool";ar.prototype.ValueBufferType=Array;ar.prototype.DefaultInterpolation=Jr;ar.prototype.InterpolantFactoryMethodLinear=void 0;ar.prototype.InterpolantFactoryMethodSmooth=void 0;class Ig extends Gn{}Ig.prototype.ValueTypeName="color";class Ks extends Gn{}Ks.prototype.ValueTypeName="number";class IE extends lo{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t,e,i,s){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=(i-e)/(s-e);let l=t*a;for(let u=l+a;l!==u;l+=4)Li.slerpFlat(r,0,o,l-a,o,l,c);return r}}class qs extends Gn{InterpolantFactoryMethodLinear(t){return new IE(this.times,this.values,this.getValueSize(),t)}}qs.prototype.ValueTypeName="quaternion";qs.prototype.InterpolantFactoryMethodSmooth=void 0;class cr extends Gn{constructor(t,e,i){super(t,e,i)}}cr.prototype.ValueTypeName="string";cr.prototype.ValueBufferType=Array;cr.prototype.DefaultInterpolation=Jr;cr.prototype.InterpolantFactoryMethodLinear=void 0;cr.prototype.InterpolantFactoryMethodSmooth=void 0;class $s extends Gn{}$s.prototype.ValueTypeName="vector";class PE{constructor(t="",e=-1,i=[],s=wx){this.name=t,this.tracks=i,this.duration=e,this.blendMode=s,this.uuid=En(),this.duration<0&&this.resetDuration()}static parse(t){const e=[],i=t.tracks,s=1/(t.fps||1);for(let o=0,a=i.length;o!==a;++o)e.push(DE(i[o]).scale(s));const r=new this(t.name,t.duration,e,t.blendMode);return r.uuid=t.uuid,r}static toJSON(t){const e=[],i=t.tracks,s={name:t.name,duration:t.duration,tracks:e,uuid:t.uuid,blendMode:t.blendMode};for(let r=0,o=i.length;r!==o;++r)e.push(Gn.toJSON(i[r]));return s}static CreateFromMorphTargetSequence(t,e,i,s){const r=e.length,o=[];for(let a=0;a<r;a++){let c=[],l=[];c.push((a+r-1)%r,a,(a+1)%r),l.push(0,1,0);const u=bE(c);c=_f(c,1,u),l=_f(l,1,u),!s&&c[0]===0&&(c.push(r),l.push(l[0])),o.push(new Ks(".morphTargetInfluences["+e[a].name+"]",c,l).scale(1/i))}return new this(t,-1,o)}static findByName(t,e){let i=t;if(!Array.isArray(t)){const s=t;i=s.geometry&&s.geometry.animations||s.animations}for(let s=0;s<i.length;s++)if(i[s].name===e)return i[s];return null}static CreateClipsFromMorphTargetSequences(t,e,i){const s={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,c=t.length;a<c;a++){const l=t[a],u=l.name.match(r);if(u&&u.length>1){const h=u[1];let d=s[h];d||(s[h]=d=[]),d.push(l)}}const o=[];for(const a in s)o.push(this.CreateFromMorphTargetSequence(a,s[a],e,i));return o}static parseAnimation(t,e){if(!t)return console.error("THREE.AnimationClip: No animation in JSONLoader data."),null;const i=function(h,d,f,p,_){if(f.length!==0){const g=[],m=[];Cg(f,g,m,p),g.length!==0&&_.push(new h(d,g,m))}},s=[],r=t.name||"default",o=t.fps||30,a=t.blendMode;let c=t.length||-1;const l=t.hierarchy||[];for(let h=0;h<l.length;h++){const d=l[h].keys;if(!(!d||d.length===0))if(d[0].morphTargets){const f={};let p;for(p=0;p<d.length;p++)if(d[p].morphTargets)for(let _=0;_<d[p].morphTargets.length;_++)f[d[p].morphTargets[_]]=-1;for(const _ in f){const g=[],m=[];for(let M=0;M!==d[p].morphTargets.length;++M){const v=d[p];g.push(v.time),m.push(v.morphTarget===_?1:0)}s.push(new Ks(".morphTargetInfluence["+_+"]",g,m))}c=f.length*o}else{const f=".bones["+e[h].name+"]";i($s,f+".position",d,"pos",s),i(qs,f+".quaternion",d,"rot",s),i($s,f+".scale",d,"scl",s)}}return s.length===0?null:new this(r,c,s,a)}resetDuration(){const t=this.tracks;let e=0;for(let i=0,s=t.length;i!==s;++i){const r=this.tracks[i];e=Math.max(e,r.times[r.times.length-1])}return this.duration=e,this}trim(){for(let t=0;t<this.tracks.length;t++)this.tracks[t].trim(0,this.duration);return this}validate(){let t=!0;for(let e=0;e<this.tracks.length;e++)t=t&&this.tracks[e].validate();return t}optimize(){for(let t=0;t<this.tracks.length;t++)this.tracks[t].optimize();return this}clone(){const t=[];for(let e=0;e<this.tracks.length;e++)t.push(this.tracks[e].clone());return new this.constructor(this.name,this.duration,t,this.blendMode)}toJSON(){return this.constructor.toJSON(this)}}function LE(n){switch(n.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return Ks;case"vector":case"vector2":case"vector3":case"vector4":return $s;case"color":return Ig;case"quaternion":return qs;case"bool":case"boolean":return ar;case"string":return cr}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+n)}function DE(n){if(n.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");const t=LE(n.type);if(n.times===void 0){const e=[],i=[];Cg(n.keys,e,i,"value"),n.times=e,n.values=i}return t.parse!==void 0?t.parse(n):new t(n.name,n.times,n.values,n.interpolation)}const Si={enabled:!1,files:{},add:function(n,t){this.enabled!==!1&&(this.files[n]=t)},get:function(n){if(this.enabled!==!1)return this.files[n]},remove:function(n){delete this.files[n]},clear:function(){this.files={}}};class NE{constructor(t,e,i){const s=this;let r=!1,o=0,a=0,c;const l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this.itemStart=function(u){a++,r===!1&&s.onStart!==void 0&&s.onStart(u,o,a),r=!0},this.itemEnd=function(u){o++,s.onProgress!==void 0&&s.onProgress(u,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(u){s.onError!==void 0&&s.onError(u)},this.resolveURL=function(u){return c?c(u):u},this.setURLModifier=function(u){return c=u,this},this.addHandler=function(u,h){return l.push(u,h),this},this.removeHandler=function(u){const h=l.indexOf(u);return h!==-1&&l.splice(h,2),this},this.getHandler=function(u){for(let h=0,d=l.length;h<d;h+=2){const f=l[h],p=l[h+1];if(f.global&&(f.lastIndex=0),f.test(u))return p}return null}}}const UE=new NE;class lr{constructor(t){this.manager=t!==void 0?t:UE,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){const i=this;return new Promise(function(s,r){i.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}}lr.DEFAULT_MATERIAL_NAME="__DEFAULT";const Zn={};class OE extends Error{constructor(t,e){super(t),this.response=e}}class Pg extends lr{constructor(t){super(t)}load(t,e,i,s){t===void 0&&(t=""),this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);const r=Si.get(t);if(r!==void 0)return this.manager.itemStart(t),setTimeout(()=>{e&&e(r),this.manager.itemEnd(t)},0),r;if(Zn[t]!==void 0){Zn[t].push({onLoad:e,onProgress:i,onError:s});return}Zn[t]=[],Zn[t].push({onLoad:e,onProgress:i,onError:s});const o=new Request(t,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin"}),a=this.mimeType,c=this.responseType;fetch(o).then(l=>{if(l.status===200||l.status===0){if(l.status===0&&console.warn("THREE.FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||l.body===void 0||l.body.getReader===void 0)return l;const u=Zn[t],h=l.body.getReader(),d=l.headers.get("X-File-Size")||l.headers.get("Content-Length"),f=d?parseInt(d):0,p=f!==0;let _=0;const g=new ReadableStream({start(m){M();function M(){h.read().then(({done:v,value:x})=>{if(v)m.close();else{_+=x.byteLength;const w=new ProgressEvent("progress",{lengthComputable:p,loaded:_,total:f});for(let E=0,b=u.length;E<b;E++){const C=u[E];C.onProgress&&C.onProgress(w)}m.enqueue(x),M()}},v=>{m.error(v)})}}});return new Response(g)}else throw new OE(`fetch for "${l.url}" responded with ${l.status}: ${l.statusText}`,l)}).then(l=>{switch(c){case"arraybuffer":return l.arrayBuffer();case"blob":return l.blob();case"document":return l.text().then(u=>new DOMParser().parseFromString(u,a));case"json":return l.json();default:if(a===void 0)return l.text();{const h=/charset="?([^;"\s]*)"?/i.exec(a),d=h&&h[1]?h[1].toLowerCase():void 0,f=new TextDecoder(d);return l.arrayBuffer().then(p=>f.decode(p))}}}).then(l=>{Si.add(t,l);const u=Zn[t];delete Zn[t];for(let h=0,d=u.length;h<d;h++){const f=u[h];f.onLoad&&f.onLoad(l)}}).catch(l=>{const u=Zn[t];if(u===void 0)throw this.manager.itemError(t),l;delete Zn[t];for(let h=0,d=u.length;h<d;h++){const f=u[h];f.onError&&f.onError(l)}this.manager.itemError(t)}).finally(()=>{this.manager.itemEnd(t)}),this.manager.itemStart(t)}setResponseType(t){return this.responseType=t,this}setMimeType(t){return this.mimeType=t,this}}class FE extends lr{constructor(t){super(t)}load(t,e,i,s){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);const r=this,o=Si.get(t);if(o!==void 0)return r.manager.itemStart(t),setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0),o;const a=to("img");function c(){u(),Si.add(t,this),e&&e(this),r.manager.itemEnd(t)}function l(h){u(),s&&s(h),r.manager.itemError(t),r.manager.itemEnd(t)}function u(){a.removeEventListener("load",c,!1),a.removeEventListener("error",l,!1)}return a.addEventListener("load",c,!1),a.addEventListener("error",l,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),r.manager.itemStart(t),a.src=t,a}}class Lg extends lr{constructor(t){super(t)}load(t,e,i,s){const r=new be,o=new FE(this.manager);return o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(t,function(a){r.image=a,r.needsUpdate=!0,e!==void 0&&e(r)},i,s),r}}class ic extends oe{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new xt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}}class kE extends ic{constructor(t,e,i){super(t,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(oe.DEFAULT_UP),this.updateMatrix(),this.groundColor=new xt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}}const Kc=new wt,xf=new P,Mf=new P;class sh{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new St(512,512),this.map=null,this.mapPass=null,this.matrix=new wt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new ju,this._frameExtents=new St(1,1),this._viewportCount=1,this._viewports=[new Jt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){const e=this.camera,i=this.matrix;xf.setFromMatrixPosition(t.matrixWorld),e.position.copy(xf),Mf.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Mf),e.updateMatrixWorld(),Kc.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Kc),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(Kc)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}class BE extends sh{constructor(){super(new Fe(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1}updateMatrices(t){const e=this.camera,i=Xs*2*t.angle*this.focus,s=this.mapSize.width/this.mapSize.height,r=t.distance||e.far;(i!==e.fov||s!==e.aspect||r!==e.far)&&(e.fov=i,e.aspect=s,e.far=r,e.updateProjectionMatrix()),super.updateMatrices(t)}copy(t){return super.copy(t),this.focus=t.focus,this}}class HE extends ic{constructor(t,e,i=0,s=Math.PI/3,r=0,o=2){super(t,e),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(oe.DEFAULT_UP),this.updateMatrix(),this.target=new oe,this.distance=i,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new BE}get power(){return this.intensity*Math.PI}set power(t){this.intensity=t/Math.PI}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.angle=t.angle,this.penumbra=t.penumbra,this.decay=t.decay,this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}const vf=new wt,Tr=new P,qc=new P;class zE extends sh{constructor(){super(new Fe(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new St(4,2),this._viewportCount=6,this._viewports=[new Jt(2,1,1,1),new Jt(0,1,1,1),new Jt(3,1,1,1),new Jt(1,1,1,1),new Jt(3,0,1,1),new Jt(1,0,1,1)],this._cubeDirections=[new P(1,0,0),new P(-1,0,0),new P(0,0,1),new P(0,0,-1),new P(0,1,0),new P(0,-1,0)],this._cubeUps=[new P(0,1,0),new P(0,1,0),new P(0,1,0),new P(0,1,0),new P(0,0,1),new P(0,0,-1)]}updateMatrices(t,e=0){const i=this.camera,s=this.matrix,r=t.distance||i.far;r!==i.far&&(i.far=r,i.updateProjectionMatrix()),Tr.setFromMatrixPosition(t.matrixWorld),i.position.copy(Tr),qc.copy(i.position),qc.add(this._cubeDirections[e]),i.up.copy(this._cubeUps[e]),i.lookAt(qc),i.updateMatrixWorld(),s.makeTranslation(-Tr.x,-Tr.y,-Tr.z),vf.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),this._frustum.setFromProjectionMatrix(vf)}}class Dg extends ic{constructor(t,e,i=0,s=2){super(t,e),this.isPointLight=!0,this.type="PointLight",this.distance=i,this.decay=s,this.shadow=new zE}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}}class GE extends sh{constructor(){super(new ec(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Ng extends ic{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(oe.DEFAULT_UP),this.updateMatrix(),this.target=new oe,this.shadow=new GE}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}class Vr{static decodeText(t){if(console.warn("THREE.LoaderUtils: decodeText() has been deprecated with r165 and will be removed with r175. Use TextDecoder instead."),typeof TextDecoder<"u")return new TextDecoder().decode(t);let e="";for(let i=0,s=t.length;i<s;i++)e+=String.fromCharCode(t[i]);try{return decodeURIComponent(escape(e))}catch{return e}}static extractUrlBase(t){const e=t.lastIndexOf("/");return e===-1?"./":t.slice(0,e+1)}static resolveURL(t,e){return typeof t!="string"||t===""?"":(/^https?:\/\//i.test(e)&&/^\//.test(t)&&(e=e.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(t)||/^data:.*,.*$/i.test(t)||/^blob:.*$/i.test(t)?t:e+t)}}class VE extends lr{constructor(t){super(t),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&console.warn("THREE.ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&console.warn("THREE.ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"}}setOptions(t){return this.options=t,this}load(t,e,i,s){t===void 0&&(t=""),this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);const r=this,o=Si.get(t);if(o!==void 0){if(r.manager.itemStart(t),o.then){o.then(l=>{e&&e(l),r.manager.itemEnd(t)}).catch(l=>{s&&s(l)});return}return setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0),o}const a={};a.credentials=this.crossOrigin==="anonymous"?"same-origin":"include",a.headers=this.requestHeader;const c=fetch(t,a).then(function(l){return l.blob()}).then(function(l){return createImageBitmap(l,Object.assign(r.options,{colorSpaceConversion:"none"}))}).then(function(l){return Si.add(t,l),e&&e(l),r.manager.itemEnd(t),l}).catch(function(l){s&&s(l),Si.remove(t),r.manager.itemError(t),r.manager.itemEnd(t)});Si.add(t,c),r.manager.itemStart(t)}}const rh="\\[\\]\\.:\\/",WE=new RegExp("["+rh+"]","g"),oh="[^"+rh+"]",XE="[^"+rh.replace("\\.","")+"]",YE=/((?:WC+[\/:])*)/.source.replace("WC",oh),KE=/(WCOD+)?/.source.replace("WCOD",XE),qE=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",oh),$E=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",oh),ZE=new RegExp("^"+YE+KE+qE+$E+"$"),jE=["material","materials","bones","map"];class JE{constructor(t,e,i){const s=i||se.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();const i=this._targetGroup.nCachedObjects_,s=this._bindings[i];s!==void 0&&s.getValue(t,e)}setValue(t,e){const i=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=i.length;s!==r;++s)i[s].setValue(t,e)}bind(){const t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){const t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}}class se{constructor(t,e,i){this.path=e,this.parsedPath=i||se.parseTrackName(e),this.node=se.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new se.Composite(t,e,i):new se(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(WE,"")}static parseTrackName(t){const e=ZE.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);const i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=i.nodeName&&i.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){const r=i.nodeName.substring(s+1);jE.indexOf(r)!==-1&&(i.nodeName=i.nodeName.substring(0,s),i.objectName=r)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){const i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){const i=function(r){for(let o=0;o<r.length;o++){const a=r[o];if(a.name===e||a.uuid===e)return a;const c=i(a.children);if(c)return c}return null},s=i(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){const i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)t[e++]=i[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){const i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){const i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){const i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node;const e=this.parsedPath,i=e.objectName,s=e.propertyName;let r=e.propertyIndex;if(t||(t=se.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let l=e.objectIndex;switch(i){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let u=0;u<t.length;u++)if(t[u].name===l){l=u;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(l!==void 0){if(t[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}const o=t[s];if(o===void 0){const l=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.needsUpdate!==void 0?a=this.Versioning.NeedsUpdate:t.matrixWorldNeedsUpdate!==void 0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}}se.Composite=JE;se.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};se.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};se.prototype.GetterByBindingType=[se.prototype._getValue_direct,se.prototype._getValue_array,se.prototype._getValue_arrayElement,se.prototype._getValue_toArray];se.prototype.SetterByBindingTypeAndVersioning=[[se.prototype._setValue_direct,se.prototype._setValue_direct_setNeedsUpdate,se.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[se.prototype._setValue_array,se.prototype._setValue_array_setNeedsUpdate,se.prototype._setValue_array_setMatrixWorldNeedsUpdate],[se.prototype._setValue_arrayElement,se.prototype._setValue_arrayElement_setNeedsUpdate,se.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[se.prototype._setValue_fromArray,se.prototype._setValue_fromArray_setNeedsUpdate,se.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];const yf=new wt;class ZU{constructor(t,e,i=0,s=1/0){this.ray=new co(t,e),this.near=i,this.far=s,this.camera=null,this.layers=new Zu,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,(e.near+e.far)/(e.near-e.far)).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):console.error("THREE.Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return yf.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(yf),this}intersectObject(t,e=!0,i=[]){return fu(t,this,i,e),i.sort(Sf),i}intersectObjects(t,e=!0,i=[]){for(let s=0,r=t.length;s<r;s++)fu(t[s],this,i,e);return i.sort(Sf),i}}function Sf(n,t){return n.distance-t.distance}function fu(n,t,e,i){let s=!0;if(n.layers.test(t.layers)&&n.raycast(t,e)===!1&&(s=!1),s===!0&&i===!0){const r=n.children;for(let o=0,a=r.length;o<a;o++)fu(r[o],t,e,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Bu}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Bu);const ge=200,Ef=4,_e=25,Pn=ge/_e,re=10,Ce=ge/re,QE=1;function Ug(n,t,e=!1){if(!(!!e&&n>=3&&t>=3))return{minX:0,maxX:n*ge,minY:0,maxY:t*ge,hasBorder:!1};const s=QE*ge;return{minX:s,maxX:n*ge-s,minY:s,maxY:t*ge-s,hasBorder:!0}}const Rt=4,ce=_e/Rt,tT=ce*Math.SQRT2/2,eT=.05,Ar=1e-6;function nT(n,t,e,i){const s=i[0]-e[0],r=i[1]-e[1],o=s*s+r*r,a=o>0?Math.max(0,Math.min(1,((n-e[0])*s+(t-e[1])*r)/o)):0;return Math.hypot(e[0]+s*a-n,e[1]+r*a-t)}function iT(n,t,e){let i=!1;for(let s=0,r=e.length-1;s<e.length;r=s++){const[o,a]=e[s],[c,l]=e[r];a>t!=l>t&&n<(c-o)*(t-a)/(l-a)+o&&(i=!i)}return i}function sT(n,t,e){if(n.kind==="polygon"&&iT(t,e,n.polygon))return 0;const i=n.kind==="band"?n.pts:n.polygon;if(i.length===1)return Math.hypot(i[0][0]-t,i[0][1]-e);let s=1/0;const r=n.kind==="band"?i.length-1:i.length;for(let o=0;o<r;o++)s=Math.min(s,nT(t,e,i[o],i[(o+1)%i.length]));return s}class rT{constructor(t,e){this.subCols=t,this.subRows=e}sources=new Map;range(t,e){const i=t.map(r=>r[0]),s=t.map(r=>r[1]);return{sx0:Math.max(0,Math.floor((Math.min(...i)-e)/ce)),sx1:Math.min(this.subCols-1,Math.floor((Math.max(...i)+e)/ce)),sy0:Math.max(0,Math.floor((Math.min(...s)-e)/ce)),sy1:Math.min(this.subRows-1,Math.floor((Math.max(...s)+e)/ce))}}add(t){const e=t.kind==="band"?t.pts:t.polygon;if(e.length===0)return;const i=(t.kind==="band"?t.halfWidth:t.margin)+tT,s=this.range(e,i);for(let r=s.sy0;r<=s.sy1;r++)for(let o=s.sx0;o<=s.sx1;o++)sT(t,(o+.5)*ce,(r+.5)*ce)<=i&&this.mark(r*this.subCols+o,t.sourceId)}mark(t,e){const i=this.sources.get(t);i?i.includes(e)||i.push(e):this.sources.set(t,[e])}has(t,e){return t>=0&&e>=0&&t<this.subCols&&e<this.subRows&&this.sources.has(e*this.subCols+t)}}function oT(n,t){return n.side!==t.side?n.side<t.side?-1:1:n.line!==t.line?n.line-t.line:n.t0-t.t0}function aT(n){const t=(n.t0+n.t1)/2,e=Math.floor(t/_e),i=n.side==="east";return{side:n.side,cellX:i?n.cell:e,cellY:i?e:n.cell,x:i?n.line:t,y:i?t:n.line,dropMeters:n.drop,grade:n.drop/_e,sourceIds:[...n.sources].sort()}}function cT(n){const t=[];for(const e of[...n].sort(oT)){const i=t[t.length-1];i&&lT(i,e)?uT(i,e):t.push({...e,sources:[...e.sources]})}return t.map(aT)}function lT(n,t){return n.side===t.side&&n.line===t.line&&Math.abs(n.t1-t.t0)<1e-6}function uT(n,t){n.t1=t.t1,n.drop=Math.max(n.drop,t.drop);for(const e of t.sources)n.sources.includes(e)||n.sources.push(e)}function ys(n,t,e){return(n.z00*(1-t)+n.z10*t)*(1-e)+(n.z01*(1-t)+n.z11*t)*e}class hT{constructor(t,e,i){if(this.cells=t,this.cols=e*Pn,this.cols<=0||t.length===0)throw new Error("buildTerrainSurface: invalid terrain grid");this.rows=Math.floor(t.length/this.cols),this.subCols=this.cols*Rt,this.subRows=this.rows*Rt,this.mask=new rT(this.subCols,this.subRows);for(const s of i)this.mask.add(s);this.cliffRamps=cT(this.collectRampPieces())}cols;rows;cliffRamps;subCols;subRows;mask;cellAt(t,e){return this.cells[Math.max(0,Math.min(this.rows-1,e))*this.cols+Math.max(0,Math.min(this.cols-1,t))]}isEastEdgeSlope(t,e){return this.cellAt(t,e).slopeEast&&(this.cellAt(t+1,e).slopeWest??!0)}isSouthEdgeSlope(t,e){return this.cellAt(t,e).slopeSouth&&(this.cellAt(t,e+1).slopeNorth??!0)}corners(t,e,i){const s=this.cellAt(t,e),r=i||this.isEastEdgeSlope(t,e),o=i||this.isSouthEdgeSlope(t,e),a=s.z;return{z00:a,z10:r?this.cellAt(t+1,e).z:a,z01:o?this.cellAt(t,e+1).z:a,z11:r&&o?this.cellAt(t+1,e+1).z:a,east:r,south:o}}locate(t,e){const i=Math.max(0,Math.min(this.cols-1e-6,t/_e)),s=Math.max(0,Math.min(this.rows-1e-6,e/_e)),r=Math.floor(i),o=Math.floor(s),a=Math.min(this.subCols-1,Math.floor(i*Rt)),c=Math.min(this.subRows-1,Math.floor(s*Rt));return{k:this.corners(r,o,this.mask.has(a,c)),u:i-r,v:s-o}}heightAt(t,e){const i=this.locate(t,e);return ys(i.k,i.u,i.v)}evaluate(t,e){const{k:i,u:s,v:r}=this.locate(t,e),o=(i.z10-i.z00)/_e,a=(i.z01-i.z00)/_e;return{z:ys(i,s,r),slopeRadians:Math.atan(Math.hypot(o,a)),isCliffEdge:!i.east||!i.south}}subQuadCorners(t,e){if(t<0||e<0||t>=this.subCols||e>=this.subRows){const u=t*ce,h=e*ce,d=u+ce,f=h+ce;return[this.heightAt(u,h),this.heightAt(d,h),this.heightAt(u,f),this.heightAt(d,f)]}const i=Math.floor(t/Rt),s=Math.floor(e/Rt),r=this.corners(i,s,this.mask.has(t,e)),o=(t-i*Rt)/Rt,a=(e-s*Rt)/Rt,c=o+1/Rt,l=a+1/Rt;return[ys(r,o,a),ys(r,c,a),ys(r,o,l),ys(r,c,l)]}meshHeightAt(t,e){const i=t/ce,s=e/ce,r=Math.floor(i),o=Math.floor(s),a=i-r,c=s-o;if(r<0||o<0||r>=this.subCols||o>=this.subRows){const F=r*ce,D=o*ce,z=F+ce,X=D+ce,B=this.heightAt(F,D),Z=this.heightAt(z,D),V=this.heightAt(F,X),et=this.heightAt(z,X);return c<=a?B+(Z-B)*a+(et-Z)*c:B+(V-B)*c+(et-V)*a}const l=Math.floor(r/Rt),u=Math.floor(o/Rt),h=this.cellAt(l,u),d=this.mask.has(r,o),f=d||this.isEastEdgeSlope(l,u),p=d||this.isSouthEdgeSlope(l,u),_=h.z,g=f?this.cellAt(l+1,u).z:_,m=p?this.cellAt(l,u+1).z:_,M=f&&p?this.cellAt(l+1,u+1).z:_,v=1/Rt,x=(r-l*Rt)*v,w=(o-u*Rt)*v,E=x+v,b=w+v,C=_*(1-x)*(1-w)+g*x*(1-w)+m*(1-x)*w+M*x*w,A=_*(1-E)*(1-w)+g*E*(1-w)+m*(1-E)*w+M*E*w,y=_*(1-x)*(1-b)+g*x*(1-b)+m*(1-x)*b+M*x*b,I=_*(1-E)*(1-b)+g*E*(1-b)+m*(1-E)*b+M*E*b;return c<=a?C+(A-C)*a+(I-A)*c:C+(y-C)*c+(I-y)*a}isRamp(t,e){return this.mask.has(t,e)}isPlanarCell(t,e){for(let s=0;s<Rt*Rt;s++)if(this.mask.has(t*Rt+s%Rt,e*Rt+Math.floor(s/Rt)))return!1;const i=this.corners(t,e,!1);return Math.abs(i.z00+i.z11-i.z10-i.z01)<Ar}subQuadPlane(t,e){const[i,s,r,o]=this.subQuadCorners(t,e);if(Math.abs(i+o-s-r)>=Ar)return null;const a=(s-i)/ce,c=(r-i)/ce;return{c:i-a*t*ce-c*e*ce,gx:a,gy:c}}planeOver(t,e,i,s){const r=this.subQuadPlane(t,e);if(!r)return null;for(let o=e;o<=s;o++)for(let a=t;a<=i;a++){const c=this.subQuadPlane(a,o);if(!c||Math.abs(c.c-r.c)>=Ar||Math.abs(c.gx-r.gx)>=Ar||Math.abs(c.gy-r.gy)>=Ar)return null}return r}collectRampPieces(){const t=[];for(const[e,i]of this.mask.sources){const s=e%this.subCols,r=Math.floor(e/this.subCols),o=this.rampPiece("east",s,r,i),a=this.rampPiece("south",s,r,i);o&&t.push(o),a&&t.push(a)}return t}rampPiece(t,e,i,s){const r=Math.floor(e/Rt),o=Math.floor(i/Rt),a=this.cellAt(r,o),c=t==="east";if((c?e:i)%Rt!==Rt-1||(c?this.isEastEdgeSlope(r,o)||r+1>=this.cols:this.isSouthEdgeSlope(r,o)||o+1>=this.rows))return null;const u=Math.abs((c?this.cellAt(r+1,o):this.cellAt(r,o+1)).z-a.z);if(u<=eT)return null;const h=c?i:e;return{side:t,line:((c?r:o)+1)*_e,t0:h*ce,t1:(h+1)*ce,cell:c?r:o,drop:u,sources:s}}}function Ra(n){return new hT(n.cells,n.chunksX,n.corridors??[])}const pu=1e-8;function Ca(n){let t=0;for(let e=0;e<n.length;e++){const i=n[e],s=n[(e+1)%n.length];t+=i[0]*s[1]-s[0]*i[1]}return t}function Tf(n,t,e,i){return i*((t[0]-n[0])*(e[1]-n[1])-(t[1]-n[1])*(e[0]-n[0]))}function dT(n,t,e,i){const s=[];for(let r=0;r<n.length;r++){const o=n[r],a=n[(r+1)%n.length],c=Tf(t,e,o,i),l=Tf(t,e,a,i);if(c>=0&&s.push(o),c>=0!=l>=0){const u=c/(c-l);s.push([o[0]+(a[0]-o[0])*u,o[1]+(a[1]-o[1])*u])}}return s}function fT(n,t){const e=Math.sign(Ca(t));let i=n;for(let s=0;s<t.length&&i.length>0;s++)i=dT(i,t[s],t[(s+1)%t.length],e);return i}function pT(n,t,e){const i=ce,[s,r,o,a]=n.subQuadCorners(t,e),c=t*i,l=e*i,u=c+i,h=l+i;return[{poly:[[c,l],[u,l],[u,h]],z0:s,x0:c,y0:l,gx:(r-s)/i,gy:(a-r)/i},{poly:[[c,l],[u,h],[c,h]],z0:s,x0:c,y0:l,gx:(a-o)/i,gy:(o-s)/i}]}function $c(n,t){return n.z0+n.gx*(t[0]-n.x0)+n.gy*(t[1]-n.y0)}function mT(n,t,e,i){const s=fT(n,t.poly);if(!(s.length<3||Math.abs(Ca(s))<pu*2))for(let r=1;r+1<s.length;r++){const[o,a,c]=[s[0],s[r],s[r+1]];Math.abs(Ca([o,a,c]))<pu*2||i.push(o[0],$c(t,o)+e,o[1],a[0],$c(t,a)+e,a[1],c[0],$c(t,c)+e,c[1])}}function Dn(n,t,e,i,s,r){const o=[t,e,i];if(Math.abs(Ca(o))<pu*2)return;const a=ce,c=Math.floor(Math.min(t[0],e[0],i[0])/a),l=Math.floor(Math.max(t[0],e[0],i[0])/a),u=Math.floor(Math.min(t[1],e[1],i[1])/a),h=Math.floor(Math.max(t[1],e[1],i[1])/a),d=n.planeOver(c,u,l,h);if(d){for(const f of o)r.push(f[0],d.c+d.gx*f[0]+d.gy*f[1]+s,f[1]);return}for(let f=u;f<=h;f++)for(let p=c;p<=l;p++)for(const _ of pT(n,p,f))mT(o,_,s,r)}const ri={R1_1L:3.5,R1_2L:6.5,R2_4L:13,R3_4L_MED:16,R4_6L_MED:22.5},hn={S1_STANDARD:2.5,S2_BOULEVARD:4.5,S3_COMMERCIAL:4.5,S4_ARCADE:3.5,S5_WATERFRONT:3},Ia={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:4,R4_6L_MED:6};function oi(n){return ri[n]*.5}const gT=2,_T=4*Math.PI/180,Af=8,bf=257,xT=7,MT=5*Math.PI/180,wf=2;function Ln(n,t){return Math.hypot(t[0]-n[0],t[1]-n[1])}function Pa(n,t,e){return[n[0]+(t[0]-n[0])*e,n[1]+(t[1]-n[1])*e]}function Zi(n,t,e,i){const s=1-i;return[s*s*n[0]+2*s*i*t[0]+i*i*e[0],s*s*n[1]+2*s*i*t[1]+i*i*e[1]]}function Rf(n,t,e,i){const s=2*(1-i)*(t[0]-n[0])+2*i*(e[0]-t[0]),r=2*(1-i)*(t[1]-n[1])+2*i*(e[1]-t[1]);return Math.atan2(r,s)}function Og(n,t){const e=Math.abs(n-t)%(Math.PI*2);return e>Math.PI?Math.PI*2-e:e}function Cf(n,t){const e=Ln(n,t);return e<1e-9?null:[-(t[1]-n[1])/e,(t[0]-n[0])/e]}function ah(n,t,e){let i=Array.from({length:Af+1},(s,r)=>r/Af);for(let s=0;s<8&&i.length<bf;s++){const r=[i[0]];let o=!1;for(let a=1;a<i.length;a++){const c=i[a-1],l=i[a],u=Ln(Zi(n,t,e,c),Zi(n,t,e,l))>gT,h=Og(Rf(n,t,e,c),Rf(n,t,e,l))>_T;(u||h)&&r.length+(i.length-a)<bf&&(r.push((c+l)/2),o=!0),r.push(l)}if(i=r,!o)break}return i}function If(n,t){return[(n[0]+t[0])*.5,(n[1]+t[1])*.5]}function vT(n,t,e){const i=[n];for(let s=0;s<t.length;s++){const r=[t[s][0],t[s][1]],o=s===0?n:If([t[s-1][0],t[s-1][1]],r),a=s===t.length-1?e:If(r,[t[s+1][0],t[s+1][1]]),c=ah(o,r,a).map(l=>Zi(o,r,a,l));for(let l=1;l<c.length;l++)i.push(c[l])}return i[0]=n,i[i.length-1]=e,i}function sc(n,t,e){const i=[t.x,t.y],s=[e.x,e.y];if(n.geometryType==="spline"&&n.controlPoints.length===1){const o=[n.controlPoints[0][0],n.controlPoints[0][1]],a=ah(i,o,s).map(c=>Zi(i,o,s,c));return a[0]=i,a[a.length-1]=s,a}if(n.geometryType==="spline"&&n.controlPoints.length>=2)return vT(i,n.controlPoints,s);const r=[i,...n.controlPoints.map(o=>[o[0],o[1]]),s];return r.length<=2?r:Fg(r,Math.max(xT,oi(n.roadProfile)+1))}function Un(n){let t=0;for(let e=1;e<n.length;e++)t+=Ln(n[e-1],n[e]);return t}function On(n,t){if(n.length===0)return{point:[0,0],tangent:[1,0]};if(n.length===1)return{point:[n[0][0],n[0][1]],tangent:[1,0]};let e=Math.max(0,t),i=[1,0];for(let r=1;r<n.length;r++){const o=Ln(n[r-1],n[r]);if(!(o<1e-9)){if(i=[(n[r][0]-n[r-1][0])/o,(n[r][1]-n[r-1][1])/o],e<=o)return{point:Pa(n[r-1],n[r],e/o),tangent:i};e-=o}}const s=n[n.length-1];return{point:[s[0],s[1]],tangent:i}}function Zs(n,t,e){const i=Un(n);let s=Math.max(0,t),r=Math.max(0,e);if(s+r>i*.98){const c=i*.98/(s+r||1);s*=c,r*=c}const o=[On(n,s).point];let a=0;for(let c=1;c<n.length-1;c++)a+=Ln(n[c-1],n[c]),a>s+1e-6&&a<i-r-1e-6&&o.push([n[c][0],n[c][1]]);return o.push(On(n,i-r).point),o}function ei(n,t){const e=n.length,i=[];for(let s=0;s<e;s++){const r=s>0?Cf(n[s-1],n[s]):null,o=s<e-1?Cf(n[s],n[s+1]):null,a=r??o??[0,0],c=o??r??[0,0];let l=a[0]+c[0],u=a[1]+c[1];const h=Math.hypot(l,u)||1;l/=h,u/=h;const d=Math.min(wf,1/Math.max(1/wf,l*a[0]+u*a[1]));i.push([n[s][0]+l*t*d,n[s][1]+u*t*d])}return i}function Fg(n,t){const e=n.filter((r,o)=>o===0||Ln(n[o-1],r)>1e-6);if(e.length<=2)return e.map(r=>[r[0],r[1]]);const i=[[e[0][0],e[0][1]]];for(let r=1;r<e.length-1;r++){const o=e[r],a=e[r-1],c=e[r+1],l=Ln(o,a),u=Ln(o,c),h=Og(Math.atan2(o[1]-a[1],o[0]-a[0]),Math.atan2(c[1]-o[1],c[0]-o[0]));if(h<.001){i.push([o[0],o[1]]);continue}const d=Math.min(t,l/2,u/2),f=Pa(o,a,d/l),p=Pa(o,c,d/u),_=Math.max(2,Math.ceil(h/MT));for(let g=0;g<=_;g++)i.push(Zi(f,o,p,g/_))}const s=e[e.length-1];return i.push([s[0],s[1]]),i.filter((r,o)=>o===0||Ln(i[o-1],r)>1e-6)}function kg(n,t){if(n.length<2)return n.map(i=>[i[0],i[1]]);const e=[[n[0][0],n[0][1]]];for(let i=1;i<n.length;i++){const s=Math.max(1,Math.ceil(Ln(n[i-1],n[i])/t));for(let r=1;r<=s;r++)e.push(Pa(n[i-1],n[i],r/s))}return e}function yT(n,t,e,i){const s=t[0]*i[1]-t[1]*i[0];if(Math.abs(s)<1e-6)return null;const r=e[0]-n[0],o=e[1]-n[1];return{s:(r*i[1]-o*i[0])/s,r:(r*t[1]-o*t[0])/s}}const ST={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3},ET=.65,TT=new Set(["R3_4L_MED","R4_6L_MED"]);function Bg(n){return Math.max(1.2,oi(n)-.35)}function ch(n){const t=Bg(n);if(n==="R1_1L")return[t,-t];const e=TT.has(n)?ET:0,i=ST[n];return i===2?[t,oi(n)*.5,e]:Array.from({length:i+1},(s,r)=>t-(t-e)*r/i)}function AT(n){const t=ch(n);return t.slice(0,-1).map((e,i)=>(e+t[i+1])/2)}function bT(n){return n==="R1_1L"?[]:ch(n).slice(1,-1)}const xa=.17,wT=2.4,Pf=.48,Lf=1.05,RT=.45,Df=2.6,CT=.25;function IT(n){if(n.kind==="stop_line")return[Nf(n,RT,n.width??4,0)];const t=n.kind==="scramble_crosswalk",e=t?Df:wT,i=t?Df/2+CT+Pf/2:-1,s=Math.max(3,Math.floor((n.width??6)/Lf)),r=[];for(let o=0;o<s;o++){const a=(o-(s-1)/2)*Lf;Math.abs(a)>=i&&r.push(Nf(n,e,Pf,a))}return r}function Nf(n,t,e,i){const s=Math.cos(n.angle),r=Math.sin(n.angle);return[[-t/2,i-e/2],[t/2,i-e/2],[t/2,i+e/2],[-t/2,i+e/2]].map(([a,c])=>[n.x+a*s-c*r,n.y+a*r+c*s])}function PT(n,t,e){for(const i of n)for(const[s,r,o,a]of IT(i)){if(e){Dn(e,s,r,o,xa,t),Dn(e,s,o,a,xa,t);continue}const c=i.z+xa;t.push(s[0],c,s[1],r[0],c,r[1],o[0],c,o[1],s[0],c,s[1],o[0],c,o[1],a[0],c,a[1])}}const Hg=4869200,LT=10263188,DT=7027250,NT=5988456,UT=2829876,OT=11054515,FT=4156213,kT=.1,Uf=.05,Of=1,Ma=3,zg=.4,BT=Ma*3+zg*2,HT=2,io=5,zT=[5,17],GT=[30,50],Yo=.75,Ur=2.5,VT=.2,js=12,WT=.82,XT=.75,Ff=.25,kf=6,Bf=30,YT=30,mu=.45,KT=.2,Zc=.14,Hf=.36,zf=12,gu=.45,qT=.12,$T=.15,ZT=.35,jT=.15,JT=2,Gg=new Set(["R3_4L_MED","R4_6L_MED"]),QT={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3};function ji(n){const t=e=>{const i=e/255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4};return[t(n>>16&255),t(n>>8&255),t(n&255)]}function Mn(n,t,e,i){return[[n,t],[e,t],[e,i],[n,i]]}const Or=80,La=240;function Vg(n,t){const e=[];for(let i=0;i+1<n.length;i++)e.push([n[i],n[i+1],t[i+1]],[n[i],t[i+1],t[i]]);return e}const jc=Mn(32.5,0,47.5,La),tA=[{char:"れ",polys:[jc,Mn(0,50,32.5,80),[[0,180],[32.5,104],[32.5,141],[0,217]],[[47.5,65],[57.5,40],[57.5,80],[47.5,104]],Mn(57.5,40,72.5,200),[[57.5,200],[80,200],[80,230],[57.5,240]]]},{char:"ま",polys:[jc,Mn(0,35,Or,65),Mn(0,90,Or,120),...Vg([[32.5,151.5],[18,155],[5.8,166],[0,181],[0,208],[5.8,222.6],[18,235],[27.8,238.6],[32.5,La]],[[32.5,166],[25.3,166.3],[16.8,178],[14.4,192],[15.6,212.7],[20,220],[25.3,224],[30,225],[32.5,225]]),[[47.5,151.5],[54.6,154.8],[61.9,158.4],[80,200.4],[80,237.4],[47.5,166]]]},{char:"止",polys:[jc,Mn(47.5,60,Or,90),Mn(9,80,24,210),Mn(0,210,Or,La)]}];function Wg(n){let t=0;for(let e=0;e<n.length;e++){const[i,s]=n[e],[r,o]=n[(e+1)%n.length];t+=i*o-r*s}return t<0?[...n].reverse():n}function eA(){const n=Of/Or,t=Ma/La;return tA.map((e,i)=>{const s=i*(Ma+zg)+Ma;return{char:e.char,polys:e.polys.map(r=>Wg(r.map(([o,a])=>[-Of/2+o*n,s-a*t])))}})}const so=.075,Gf=.225;function Xg(n){const t=io-n;return[Mn(-so,0,so,t),[[-Gf,t],[Gf,t],[0,io]]]}function Vf(){const n=-so-.2;return[...Xg(2.2),Mn(n,.9,-so,1.65),[[n,.15],[n,2.35],[n-.35,1.25]]]}function nA(){const n=so,t=-.28;return[Mn(-n,0,n,3.44),[[t,io-2.2],[t,io],[n-.75,3.85]],...Vg([[t,4.18],[-.08,4.1],[.04,3.95],[n,3.75],[n,3.44]],[[t,3.6],[-.2,3.59],[-.13,3.53],[-.09,3.47],[-n,3.44]])]}function Wf(n){return n.map(t=>t.map(([e,i])=>[-e,i]))}function iA(n){let t;return n==="straight"?t=Xg(2.5):n==="straight_left"?t=Vf():n==="straight_right"?t=Wf(Vf()):t=Wf(nA()),t.map(Wg)}function sA(){const n=[[0,-Ur],[Yo,0],[0,Ur],[-Yo,0]],t=Yo*Ur/Math.hypot(Yo,Ur),e=1-VT/t,i=n.map(([s,r])=>[s*e,r*e]);return n.map((s,r)=>{const o=(r+1)%4;return[s,n[o],i[o],i[r]]})}function rA(){const n=[],t=gu,e=t*2;for(let i=.3;i+.3+e<=js;i+=1.2)n.push([[-t,-i],[-t,-(i+.3)],[t,-(i+.3+e)],[t,-(i+e)]]);return n}function lh(n){let t=2166136261;for(let i=0;i<n.length;i++)t=Math.imul(t^n.charCodeAt(i),16777619);let e=t>>>0;return()=>{e=e+1831565813|0;let i=Math.imul(e^e>>>15,1|e);return i=i+Math.imul(i^i>>>7,61|i)^i,((i^i>>>14)>>>0)/4294967296}}function oA(n,t){const e=t===1?1:-1;return n.profile!=="R1_1L"||n.onewayDirection!=="backward"===(e===1)?e:null}function aA(n,t){return AT(n).map(e=>-t*e)}function cA(n){return n>=3?["straight_left",...Array(n-2).fill("straight"),"right"]:["straight_left","straight_right"]}function Da(n,t,e,i,s,r,o=!1){if(i>n.input.length/2)return;const a=(o?n.sCross:n.sStop)-n.dir*e;n.plan.shapes.push({kind:t,s:a,offset:s,dir:n.dir,polys:r})}function lA(n){if(!(n.input.profile==="R1_1L"||n.input.profile==="R1_2L")||!n.end.isJunction||n.end.signalized)return;const e=eA().flatMap(s=>s.polys),i=HT+BT;for(const s of n.lanes)Da(n,"stop_text",i,n.end.stopLineFromMouth+i,s,e)}function uA(n){const t=QT[n.input.profile];if(!n.end.signalized||t<2)return;const e=cA(t);n.lanes.forEach((i,s)=>{for(const r of zT){const o=r+io;Da(n,`arrow_${e[s]}`,o,n.end.stopLineFromMouth+o,i,iA(e[s]))}})}function hA(n){for(const t of n.lanes)for(const e of GT)Da(n,"diamond",e,n.end.crosswalkFromMouth+e+Ur,t,sA(),!0);Gg.has(n.input.profile)&&Da(n,"median_zebra",0,n.end.stopLineFromMouth+js,0,rA())}function dA(n){if(n.end.stopLineFromMouth+js>n.input.length/2)return;const t=ji(Hg),e=va(t,WT),i=n.sStop-n.dir*js,[s,r]=n.dir===1?[t,e]:[e,t];for(const o of n.lanes)for(const a of[-1,1]){const c=o+a*XT;n.plan.strips.push({kind:"grime",s0:Math.min(i,n.sStop),s1:Math.max(i,n.sStop),o0:c-Ff,o1:c+Ff,color0:s,color1:r})}}function Xf(n,t,e){const i=n.ends[t],s=oA(n,t);if(!i.hasStopLine||s===null)return;const r=t===0,o={input:n,end:i,dir:s,sStop:r?i.stopLineFromMouth:n.length-i.stopLineFromMouth,sCross:r?i.crosswalkFromMouth:n.length-i.crosswalkFromMouth,lanes:aA(n.profile,s),plan:e};lA(o),uA(o),hA(o),dA(o)}function Yf(n,t){return n.hasStopLine?n.stopLineFromMouth+(t?js:0):0}function fA(n,t){if(n.profile!=="R4_6L_MED")return;const[e,i]=ch(n.profile),s=ji(DT),[r,o]=n.ends;for(const a of[1,-1]){const c=Yf(r,a===-1),l=n.length-Yf(o,a===1);l-c<1||t.strips.push({kind:"bus_lane",s0:c,s1:l,o0:-a*e,o1:-a*i,color0:s,color1:s})}}function pA(n,t){const e=oi(n.profile),i=KT+mu,s=[1,-1].map(c=>({side:c,width:n.sidewalkWidths[c===1?0:1]})).filter(c=>c.width>=i*2);if(s.length===0)return;const r=n.length-kf,o=lh(`manhole:${n.edgeId}`);let a=kf+o()*Bf;for(;a<=r;){const{side:c,width:l}=s[Math.floor(o()*s.length)%s.length],u=i+o()*(l-i*2);t.manholes.push({s:a,offset:c*(e+u)}),a+=Bf+o()*YT}}function Kf(n){return n.hasStopLine?n.stopLineFromMouth+js:JT}function mA(n,t){if(!Gg.has(n.profile)||n.medianStyle!=="planted_trees")return;const e=Kf(n.ends[0]),i=n.length-Kf(n.ends[1]);i-e>=2&&(t.planter={s0:e,s1:i,seed:Math.floor(lh(`planter:${n.edgeId}`)()*1e9)})}function gA(n){const t={shapes:[],strips:[],manholes:[],planter:null};return n.ground&&(Xf(n,0,t),Xf(n,1,t),fA(n,t),pA(n,t),mA(n,t)),t}function Js(n,t){const e=On(n,t);return{p:e.point,t:e.tangent,n:[-e.tangent[1],e.tangent[0]]}}function qi(n,t){return[n.p[0]+n.n[0]*t,n.p[1]+n.n[1]*t]}function Yg(n,t,e,i,s,r){if(n.drape){Dn(n.drape,e,i,s,r,t);return}for(const o of[e,i,s])t.push(o[0],n.surfaceAt(o)+r,o[1])}function Wr(n,t,e,i,s,r,o,a=kT){const c=n.out.tintVertices,l=c.length;Yg(n,c,t,e,i,a);const u=(e[1]-i[1])*(t[0]-i[0])+(i[0]-e[0])*(t[1]-i[1]);for(let h=l;h<c.length;h+=3){let d=.3333333333333333,f=1/3;Math.abs(u)>1e-12&&(d=((e[1]-i[1])*(c[h]-i[0])+(i[0]-e[0])*(c[h+2]-i[1]))/u,f=((i[1]-t[1])*(c[h]-i[0])+(t[0]-i[0])*(c[h+2]-i[1]))/u);const p=1-d-f;for(let _=0;_<3;_++)n.out.tintColors.push(s[_]*d+r[_]*f+o[_]*p)}}function _A(n,t,e){const i=Js(t,e.s),s=qi(i,e.offset),r=[i.t[0]*e.dir,i.t[1]*e.dir],o=[-r[1],r[0]];for(const a of e.polys){const c=a.map(([l,u])=>[s[0]+o[0]*l+r[0]*u,s[1]+o[1]*l+r[1]*u]);for(let l=1;l+1<c.length;l++)Yg(n,n.out.white,c[0],c[l],c[l+1],xa)}}function Kg(n,t,e){const i=Math.max(1,Math.ceil((t-n)/e));return Array.from({length:i+1},(s,r)=>n+(t-n)*r/i)}function xA(n,t,e){const i=Kg(e.s0,e.s1,2),s=r=>{const o=e.s1>e.s0?(r-e.s0)/(e.s1-e.s0):0;return[0,1,2].map(a=>e.color0[a]+(e.color1[a]-e.color0[a])*o)};for(let r=0;r+1<i.length;r++){const o=Js(t,i[r]),a=Js(t,i[r+1]),c=s(i[r]),l=s(i[r+1]),u=qi(o,e.o0),h=qi(o,e.o1),d=qi(a,e.o0),f=qi(a,e.o1);Wr(n,u,h,d,c,c,l),Wr(n,h,f,d,c,l,l)}}function MA(n,t,e){const i=qi(Js(t,e.s),e.offset),s=ji(NT),r=ji(UT),o=(a,c)=>{const l=a/zf*Math.PI*2;return[i[0]+Math.cos(l)*c,i[1]+Math.sin(l)*c]};for(let a=0;a<zf;a++){const c=o(a,mu),l=o(a+1,mu),u=o(a,Hf),h=o(a+1,Hf);Wr(n,c,l,h,s,s,s,Zc),Wr(n,c,h,u,s,s,s,Zc),Wr(n,i,u,h,r,r,r,Zc)}}function br(n,t,e){for(const i of[0,1,2,0,2,3])n.planterVertices.push(t[i][0],t[i][1],t[i][2]),n.planterColors.push(e[0],e[1],e[2])}function va(n,t){return[n[0]*t,n[1]*t,n[2]*t]}function vA(n,t,e){const i=lh(`shrub:${e.seed}`),s=ji(OT),r=ji(FT),o=Kg(e.s0,e.s1,1),a=gu-qT;for(let c=0;c+1<o.length;c++){const l=Js(t,o[c]),u=Js(t,o[c+1]),h=n.surfaceAt(l.p)+Uf,d=n.surfaceAt(u.p)+Uf,f=(v,x,w)=>{const E=qi(v,x);return[E[0],w,E[1]]},p=$T;for(const v of[-1,1]){const x=v*gu,w=v*a;br(n.out,[f(l,x,h+p),f(u,x,d+p),f(u,w,d+p),f(l,w,h+p)],s),br(n.out,[f(l,x,h),f(u,x,d),f(u,x,d+p),f(l,x,h+p)],va(s,.8))}const _=ZT+i()*jT,g=.85+i()*.3,m=va(r,g),M=va(r,g*.7);br(n.out,[f(l,-a,h+_),f(u,-a,d+_),f(u,a,d+_),f(l,a,h+_)],m);for(const v of[-a,a])br(n.out,[f(l,v,h+p),f(u,v,d+p),f(u,v,d+_),f(l,v,h+_)],M);for(const[v,x]of[[l,h],[u,d]])br(n.out,[f(v,-a,x+p),f(v,a,x+p),f(v,a,x+_),f(v,-a,x+_)],M)}}function yA(n,t,e,i,s={white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]}){const r={surfaceAt:e,drape:i,out:s};for(const o of n.shapes)_A(r,t,o);for(const o of n.strips)xA(r,t,o);for(const o of n.manholes)MA(r,t,o);return n.planter&&vA(r,t,n.planter),s}const SA=.65,qf=2.4,EA=3.4,$f=6.5,TA=9.5,AA=1.5,bA=[1,.35],Xr=.38;function Hi(n,t,e){let i=Math.imul(n|0,668265261)^Math.imul(t|0,374761393)^Math.imul(e|0,2654435761);return i=Math.imul(i^i>>>16,2246822507),i=Math.imul(i^i>>>13,3266489909),((i^i>>>16)>>>0)/4294967296}function wA(n,t){const e=Math.round(n.cx),i=Math.round(n.cy);if(Hi(e,i,n.seed+101)>=SA)return;const s=Math.max(0,n.size/2-AA),r=Hi(e,i,n.seed+103)*2-1,o=Hi(e,i,n.seed+107)*2-1,a=bA.find(h=>n.isClear(n.cx+r*s*h,n.cy+o*s*h));if(a===void 0)return;const c=n.cx+r*s*a,l=n.cy+o*s*a,u=Hi(e,i,n.seed+109);t.push({x:c,y:l,z:n.groundAt(c,l),canopyRadius:qf+(EA-qf)*u,height:$f+(TA-$f)*(.5*u+.5*Hi(e,i,n.seed+113)),rotationRad:Hi(e,i,n.seed+127)*Math.PI*2,tint:Hi(e,i,n.seed+131)})}function RA(n){const t=(n-.35)/.7;return Math.sqrt(Math.max(.08,1-t*t))}const Zf=5,jf=.5,CA=2,IA=35,PA=.45,rc=Math.PI/180,_u=60*rc,LA=.5*rc,DA=30*rc,qg=20*rc,NA=40,UA=10,OA=2,FA=.85,Jf=10,kA=8,BA="_wp_",Yr=Math.PI*2;function Na(n){return(n%Yr+Yr)%Yr}function $g(n,t){const e=Na(n-t);return e>Math.PI?Yr-e:e}function oc(n,t){return Na(t-n)||Yr}function Zg(n,t){return Math.hypot(t[0]-n[0],t[1]-n[1])}function jg(n){return n.includes(BA)}function uh(n,t){const e=n.lines.get(t.edge.id)??[];return t.end==="from"?e:[...e].reverse()}function Jg(n){const t=On(n,Math.min(.5,Un(n)/2));return Math.atan2(t.tangent[1],t.tangent[0])}function Qg(n){const t=hn[n.edge.sidewalkLeft],e=hn[n.edge.sidewalkRight];return n.end==="from"?{plus:t,minus:e}:{plus:e,minus:t}}function Qf(n){const t=Qg(n);return oi(n.edge.roadProfile)+Math.max(t.plus,t.minus)}function t0(n,t){return(n.incident.get(t)??[]).map(e=>({...e,angle:Jg(uh(n,e))})).sort((e,i)=>e.angle-i.angle)}function HA(n,t){const e={nodeMap:new Map(n.map(i=>[i.id,i])),lines:new Map,incident:new Map,valid:[],bent:new Set,warnings:[]};for(const i of t){const s=e.nodeMap.get(i.from),r=e.nodeMap.get(i.to);if(!s||!r)continue;if(i.from===i.to){e.warnings.push({code:"SELF_LOOP_EDGE",edgeId:i.id,x:s.x,y:s.y});continue}const o=sc(i,s,r);if(!(Un(o)<.5)){e.lines.set(i.id,o),e.valid.push(i);for(const a of[{id:i.from,end:"from"},{id:i.to,end:"to"}]){const c=e.incident.get(a.id)??[];c.push({edge:i,end:a.end}),e.incident.set(a.id,c)}}}return e}function zA(n,t){const e=t0(n,t.id);if(e.length<2)return;e.some((s,r)=>oc(s.angle,e[(r+1)%e.length].angle)<DA)&&n.warnings.push({code:"ACUTE_INTERSECTION",nodeId:t.id,x:t.x,y:t.y})}function tp(n,t){return t.some(e=>e!==n&&$g(e.angle,n.angle)>=Math.PI-qg)}function GA(n,t,e){const i=Ia[n.edge.roadProfile],s=Ia[t.edge.roadProfile];if(i!==s)return i<s;const r=ri[n.edge.roadProfile],o=ri[t.edge.roadProfile];if(r!==o)return r<o;const a=tp(n,e),c=tp(t,e);return a!==c?!a:n.edge.id>t.edge.id}function VA(n,t,e){const i=n.angle+e*(Math.PI/2);if($g(i,t.angle)>=_u)return i;const s=e>0?Na(t.angle-n.angle):Na(n.angle-t.angle);return s/2<_u?null:n.angle+e*(s/2)}function WA(n,t,e){const i=n.length,s=n[t],r=n[(t+1)%i],o=oc(s.angle,r.angle);if(o>=_u-LA)return null;const a=GA(s,r,n),c=a?s:r,l=`${c.edge.id}|${c.end}`;if(e.has(l))return null;e.add(l);const u=a?-1:1,h=n[(n.indexOf(c)+u+i)%i],d=a?r:s,f=VA(d,h,u);return f===null?null:{bendee:c,partner:d,target:f,gap:o}}function XA(n,t){for(let e=0;e<n.length;e++){const i=WA(n,e,t);if(i)return i}return null}function YA(n,t,e){const i=Un(t);if(i<NA)return null;const s=Qf(e.partner),r=Math.min(s+UA,.35*i),o=Math.max(Math.sin(e.gap),.001),a=(s+Qf(e.bendee)+OA)/o,c=Math.min(Math.max(r/o,a,1.5*r),FA*i),l=[n[0]+Math.cos(e.target)*r,n[1]+Math.sin(e.target)*r],u=Zs(t,c,0);return Fg([n,l,...u],Math.max(7,oi(e.bendee.edge.roadProfile)+1))}function KA(n,t){const e=n.incident.get(t.id)?.length??0;if(e<3||jg(t.id))return;const i=new Set;for(let s=0;s<e;s++){const r=XA(t0(n,t.id),i);if(!r)return;const o=YA([t.x,t.y],uh(n,r.bendee),r);o&&(n.lines.set(r.bendee.edge.id,r.bendee.end==="from"?o:[...o].reverse()),n.bent.add(`${t.id}|${r.bendee.edge.id}|${r.bendee.end}`),n.warnings.push({code:"SHALLOW_ARM_BENT",nodeId:t.id,edgeId:r.bendee.edge.id,x:t.x,y:t.y}))}}function qA(n,t){return(n.incident.get(t.id)??[]).map(e=>{const i=uh(n,e),s=Qg(e),r=Jg(i);return{edgeId:e.edge.id,end:e.end,angle:r,trim:0,mouth:[t.x,t.y],dir:[Math.cos(r),Math.sin(r)],halfWidth:oi(e.edge.roadProfile),sidewalkPlus:s.plus,sidewalkMinus:s.minus,bent:n.bent.has(`${t.id}|${e.edge.id}|${e.end}`),outward:i}}).sort((e,i)=>e.angle-i.angle)}function $A(n,t,e){return t===1?"dead_end":e==="none"?"none":t===2?jg(n)?"waypoint":"pedestrian_crossing":"junction"}function ZA(n,t){const e=oc(n.angle,t.angle);if(e>=Math.PI-1e-6)return[0,0];const i=Math.sin(e),s=Math.cos(e),r=n.halfWidth,o=t.halfWidth,a=r+n.sidewalkPlus,c=o+t.sidewalkMinus;return[Math.max((o+r*s)/i+Zf,(c+a*s)/i+jf),Math.max((r+o*s)/i+Zf,(a+c*s)/i+jf)]}function jA(n,t=!1){const e=n.length;if(e<2)return;const i=n.map(()=>t?0:CA);for(let s=0;s<e;s++){const r=(s+1)%e,[o,a]=ZA(n[s],n[r]);i[s]=Math.max(i[s],o),i[r]=Math.max(i[r],a)}n.forEach((s,r)=>{s.trim=Math.min(i[r],IA,PA*Un(s.outward));const o=On(s.outward,s.trim);s.mouth=o.point,s.dir=o.tangent})}function wr(n,t){return[n.mouth[0]-n.dir[1]*t,n.mouth[1]+n.dir[0]*t]}function ep(n,t,e){const i=[];for(let s=0;s<=Jf;s++){const r=s/Jf;i.push(t?Zi(n,t,e,r):[n[0]+(e[0]-n[0])*r,n[1]+(e[1]-n[1])*r])}return i}function np(n,t,e,i,s){const r=yT(t,e,i,s);if(!r||r.s>1e-6||r.r>1e-6)return null;const o=[t[0]+e[0]*r.s,t[1]+e[1]*r.s];return n.reflex&&Zg(o,n.center)>n.reach?null:o}function JA(n,t){const{arms:e}=n;if(e.length<2)return;const i=[];e.forEach((s,r)=>{const o=e[(r+1)%e.length],a={center:t,reflex:oc(s.angle,o.angle)>=Math.PI-1e-6,reach:Math.max(s.trim,o.trim)+2*Math.max(s.halfWidth,o.halfWidth)},c=wr(s,s.halfWidth),l=wr(o,-o.halfWidth),u=ep(c,np(a,c,s.dir,l,o.dir),l),h=wr(s,s.halfWidth+s.sidewalkPlus),d=wr(o,-(o.halfWidth+o.sidewalkMinus)),f={...a,reach:a.reach+kA},p=ep(h,np(f,h,s.dir,d,o.dir),d);i.push(wr(s,-s.halfWidth),...u.slice(0,-1)),n.sidewalkCorners.push({inner:u,outer:p})}),n.carriageway=i.filter((s,r)=>Zg(s,i[(r+i.length-1)%i.length])>1e-6)}function ac(n,t){const e=HA(n,t);for(const o of n)zA(e,o),KA(e,o);const i=new Map,s=new Map;for(const o of n){const a=qA(e,o);if(a.length===0)continue;jA(a,o.override==="none");for(const l of a)s.set(`${l.edgeId}|${l.end}`,l.trim);const c={nodeId:o.id,kind:$A(o.id,a.length,o.override),arms:a,carriageway:[],sidewalkCorners:[]};JA(c,[o.x,o.y]),i.set(o.id,c)}const r=new Map;for(const o of e.valid){const a=e.lines.get(o.id)??[],c=s.get(`${o.id}|from`)??0,l=s.get(`${o.id}|to`)??0;r.set(o.id,{edgeId:o.id,centerline:a,trimStart:c,trimEnd:l,base:Zs(a,c,l)})}return{nodes:i,edges:r,warnings:e.warnings}}const ip=new WeakMap;function hh(n,t){const e=ip.get(t);if(e&&e.nodes===n)return e.layout;const i=ac(n,t);return ip.set(t,{nodes:n,layout:i}),i}const sp=1;function e0(n,t,e=ac(n,t)){const i=new Map(t.map(r=>[r.id,r])),s=[];for(const[r,o]of e.edges){const a=i.get(r);if(!a||a.elevationMode!=="ground"||o.centerline.length<2)continue;const c=Math.max(hn[a.sidewalkLeft],hn[a.sidewalkRight]);s.push({kind:"band",sourceId:r,pts:o.centerline,halfWidth:ri[a.roadProfile]/2+c+sp})}for(const[r,o]of e.nodes){if(o.carriageway.length<3||!o.arms.every(c=>i.get(c.edgeId)?.elevationMode==="ground"))continue;const a=Math.max(0,...o.arms.map(c=>Math.max(c.sidewalkPlus,c.sidewalkMinus)));s.push({kind:"polygon",sourceId:r,polygon:o.carriageway,margin:a+sp})}return s}function QA(n){return Ra({cells:n.terrainCells,chunksX:n.spec.chunksX,corridors:e0(n.nodes,n.edges)})}const rp=new WeakMap;function We(n){const t=rp.get(n);if(t&&t.terrainCells===n.terrainCells&&t.chunksX===n.spec.chunksX&&t.nodes===n.nodes&&t.edges===n.edges)return t.surface;const e=QA(n);return rp.set(n,{terrainCells:n.terrainCells,chunksX:n.spec.chunksX,nodes:n.nodes,edges:n.edges,surface:e}),e}function dh(n,t,e){if(t.kind!=="junction"||n.override==="roundabout"||n.hasTrafficLight===!1)return!1;const i=t.arms.map(s=>e.get(s.edgeId)).filter(s=>!!s&&s.kind==="road");return i.length<3?!1:i.every(s=>s.elevationMode!=="viaduct"&&s.elevationMode!=="ramp")}function tb(n,t){const e=hh(n,t),i=new Map(t.map(r=>[r.id,r])),s=[];for(let r=0;r<n.length;r++){const o=n[r],a=e.nodes.get(o.id);if(!a||!dh(o,a,i))continue;const c=a.arms.reduce((u,h)=>Math.max(u,Math.hypot(h.mouth[0]-o.x,h.mouth[1]-o.y)),8),l=o.override==="scramble";s.push({nodeId:o.id,x:o.x,y:o.y,radius:Math.max(l?22:14,Math.ceil(c+6)),phaseOffsetSec:r%2*6,isScramble:l})}return s}const n0=1,eb=1,nb=1e3;function i0(n,t,e){const i=[t.x,t.y],s=[e.x,e.y];if(n.geometryType==="spline"&&n.controlPoints.length>0){const o=[n.controlPoints[0][0],n.controlPoints[0][1]];return ah(i,o,s).map(a=>({p:Zi(i,o,s,a),param:a}))}return[i,...n.controlPoints.map(o=>[o[0],o[1]]),s].map((o,a)=>({p:o,param:a}))}function ib(n,t){return n.kind!==t.kind||n.elevationMode!==t.elevationMode?!1:n.elevationMode==="custom"?Math.abs((n.customHeightMeters??0)-(t.customHeightMeters??0))<.5:!0}function sb(n,t){const e=new Map(n.map(s=>[s.id,s])),i=[];for(const s of t){const r=e.get(s.from),o=e.get(s.to);if(!r||!o||s.from===s.to)continue;const a=i0(s,r,o),c=a.map(u=>u.p[0]),l=a.map(u=>u.p[1]);i.push({e:s,a:r,b:o,pts:a,box:[Math.min(...c),Math.min(...l),Math.max(...c),Math.max(...l)]})}return i}function rb(n,t,e,i){return e&&!e.has(n.e.id)&&!e.has(t.e.id)||(i?!i(n.e,t.e):!ib(n.e,t.e))?!1:!(n.box[0]>t.box[2]||t.box[0]>n.box[2]||n.box[1]>t.box[3]||t.box[1]>n.box[3])}function ob(n,t,e,i){const s=t[0]*i[1]-t[1]*i[0];if(Math.abs(s)<1e-9)return null;const r=((e[0]-n[0])*i[1]-(e[1]-n[1])*i[0])/s,o=((e[0]-n[0])*t[1]-(e[1]-n[1])*t[0])/s;return r<0||r>1||o<0||o>1?null:{t:r,u:o}}function ab(n,t){const e=[n.a,n.b,t.a,t.b],i=[];for(let s=0;s<n.pts.length-1;s++){const r=n.pts[s].p,o=[n.pts[s+1].p[0]-r[0],n.pts[s+1].p[1]-r[1]];for(let a=0;a<t.pts.length-1;a++){const c=t.pts[a].p,l=ob(r,o,c,[t.pts[a+1].p[0]-c[0],t.pts[a+1].p[1]-c[1]]);if(!l)continue;const u=[r[0]+o[0]*l.t,r[1]+o[1]*l.t],h=e.some(f=>Math.hypot(f.x-u[0],f.y-u[1])<n0),d=i.some(f=>Math.hypot(f.point[0]-u[0],f.point[1]-u[1])<eb);h||d||i.push({edgeA:n.e.id,edgeB:t.e.id,point:u,paramA:n.pts[s].param+(n.pts[s+1].param-n.pts[s].param)*l.t,paramB:t.pts[a].param+(t.pts[a+1].param-t.pts[a].param)*l.u})}}return i}function s0(n,t,e={}){const i=e.edgeIds?new Set(e.edgeIds):null,s=sb(n,t),r=[];for(let o=0;o<s.length;o++)for(let a=o+1;a<s.length;a++)rb(s[o],s[a],i,e.pairFilter)&&r.push(...ab(s[o],s[a]));return r}function Ua(n,t,e){if(e&&!t.has(n))return n;for(let i=1;;i++){const s=e?`${n}_${i}`:`${n}${i}`;if(!t.has(s))return s}}function r0(n,t,e,i,s,r){if(n.geometryType==="spline"&&n.controlPoints.length===1){const[c,l]=n.controlPoints[0],u=Math.min(1,Math.max(0,i)),h=[t.x+(c-t.x)*u,t.y+(l-t.y)*u],d=[c+(e.x-c)*u,l+(e.y-l)*u];return[{...n,to:s.id,controlPoints:[h]},{...n,id:r,from:s.id,controlPoints:[d]}]}const o=Math.max(0,Math.min(n.controlPoints.length,Math.round(i*n.controlPoints.length))),a=n.geometryType==="spline"?o:Math.floor(i);return[{...n,to:s.id,controlPoints:n.controlPoints.slice(0,a).map(c=>[c[0],c[1]])},{...n,id:r,from:s.id,controlPoints:n.controlPoints.slice(a).map(c=>[c[0],c[1]])}]}function o0(n,t,e,i){const r=n.geometryType==="spline"&&n.controlPoints.length>0?i:i/(n.controlPoints.length+1);return t.z+(e.z-t.z)*Math.min(1,Math.max(0,r))}function cb(n,t){const e=new Map(n.nodes.map(o=>[o.id,o])),i=[{edge:n.edges.find(o=>o.id===t.edgeA),param:t.paramA},{edge:n.edges.find(o=>o.id===t.edgeB),param:t.paramB}].map(o=>({...o,a:o.edge&&e.get(o.edge.from),b:o.edge&&e.get(o.edge.to)})),[s]=i;if(i.some(o=>!o.edge||!o.a||!o.b)||!s.edge||!s.a||!s.b)return null;const r={id:Ua(`${t.edgeA}_x_${t.edgeB}`,n.usedNodeIds,!0),x:t.point[0],y:t.point[1],z:o0(s.edge,s.a,s.b,t.paramA)};n.usedNodeIds.add(r.id),n.nodes.push(r);for(const o of i){if(!o.edge||!o.a||!o.b)continue;const a=Ua(`${o.edge.id}_p`,n.usedEdgeIds,!1);n.usedEdgeIds.add(a),n.edges.splice(n.edges.indexOf(o.edge),1,...r0(o.edge,o.a,o.b,o.param,r,a)),n.only?.has(o.edge.id)&&n.only.add(a)}return r.id}function jU(n,t={}){const e={nodes:[...n.nodes],edges:[...n.edges],usedNodeIds:new Set(n.nodes.map(s=>s.id)),usedEdgeIds:new Set(n.edges.map(s=>s.id)),only:t.edgeIds?new Set(t.edgeIds):null},i=[];for(let s=0;s<nb;s++){const r=s0(e.nodes,e.edges,e.only?{edgeIds:[...e.only]}:{}),o=r.length>0?cb(e,r[0]):null;if(!o)break;i.push(o)}return{nodes:e.nodes,edges:e.edges,insertedNodeIds:i}}function lb(n,t,e,i){const s=i0(n,t,e);let r={point:s[0].p,param:s[0].param,distance:Math.hypot(i[0]-s[0].p[0],i[1]-s[0].p[1])};for(let o=1;o<s.length;o++){const a=s[o-1],c=s[o],l=c.p[0]-a.p[0],u=c.p[1]-a.p[1],h=l*l+u*u,d=h>1e-9?Math.max(0,Math.min(1,((i[0]-a.p[0])*l+(i[1]-a.p[1])*u)/h)):0,f=[a.p[0]+l*d,a.p[1]+u*d],p=Math.hypot(i[0]-f[0],i[1]-f[1]);p<r.distance&&(r={point:f,param:a.param+(c.param-a.param)*d,distance:p})}return r}function JU(n,t,e,i){const s=n.edges.find(d=>d.id===t),r=s&&n.nodes.find(d=>d.id===s.from),o=s&&n.nodes.find(d=>d.id===s.to);if(!s||!r||!o)return null;const a=lb(s,r,o,e);if([r,o].some(d=>Math.hypot(d.x-a.point[0],d.y-a.point[1])<=n0))return null;const l={id:Ua(i,new Set(n.nodes.map(d=>d.id)),!0),x:a.point[0],y:a.point[1],z:o0(s,r,o,a.param)},u=Ua(`${s.id}_p`,new Set(n.edges.map(d=>d.id)),!1),h=[...n.edges];return h.splice(h.indexOf(s),1,...r0(s,r,o,a.param,l,u)),{nodes:[...n.nodes,l],edges:h,nodeId:l.id}}const op=10,ub=60,xu=10,hb=10,db=20,fb=80,ap={rail:0,river:1,road:2,sidewalk:3};function Qs(n){if(typeof n!="number"||!Number.isFinite(n))return op;const t=Math.round(n/xu)*xu;return Math.max(op,Math.min(ub,t))}function pb(n,t){return n.elevationMode==="viaduct"&&t.elevationMode==="viaduct"&&n.kind!==t.kind&&Math.abs(Qs(n.viaductHeightMeters)-Qs(t.viaductHeightMeters))<xu}function mb(n,t){const e=new Map(t.map(r=>[r.id,r])),i=s0(n,t,{pairFilter:pb}),s=new Map;for(const r of i){const o=e.get(r.edgeA),a=e.get(r.edgeB);if(!o||!a)continue;const c=ap[o.kind],l=ap[a.kind],u=c>l||c===l&&o.id>a.id?o.id:a.id,h=s.get(u);h?h.push({point:r.point}):s.set(u,[{point:r.point}])}return s}function gb(n,t){if(!n||n.length===0)return 0;let e=0;for(const i of n){const s=Math.hypot(t[0]-i.point[0],t[1]-i.point[1]),r=Math.max(0,Math.min(1,1-(s-db)/fb)),o=hb*r;o>e&&(e=o)}return e}const ro=.05;function Ei(n){return n>ro?_e:0}function _b(n){const{chunksX:t,chunksY:e}=n.spec;if(n.terrainCells.length>0)return Ra({cells:n.terrainCells,chunksX:t});const i=[],s=t*e*Pn*Pn;for(let r=0;r<s;r++)i.push({z:0,slopeEast:!0,slopeSouth:!0});return Ra({cells:i,chunksX:t})}function xb(n,t,e,i,s,r){if(t+1>=n.cols*Rt)return;const[o,,a]=n.subQuadCorners(t+1,e);if(Math.abs(i-o)<=ro&&Math.abs(s-a)<=ro)return;const c=ce,l=(t+1)*c,u=e*c,h=u+c,d=l-Ei(o-i),f=l+Ei(i-o),p=l-Ei(a-s),_=l+Ei(s-a);r.push(d,i,u,f,o,u,_,a,h,d,i,u,_,a,h,p,s,h)}function Mb(n,t,e,i,s,r){if(e+1>=n.rows*Rt)return;const[o,a]=n.subQuadCorners(t,e+1);if(Math.abs(i-o)<=ro&&Math.abs(s-a)<=ro)return;const c=ce,l=t*c,u=l+c,h=(e+1)*c,d=h-Ei(o-i),f=h+Ei(i-o),p=h-Ei(a-s),_=h+Ei(s-a);r.push(l,i,d,u,s,p,u,a,_,l,i,d,u,a,_,l,o,f)}function Mu(n,t,e,i,s,r){const[,o,a,c]=i;r!=="south"&&xb(n,t,e,o,c,s),r!=="east"&&Mb(n,t,e,a,c,s)}function vb(n,t,e,i){const s=Rt,r=t*s,o=e*s,a=n.subQuadCorners(r,o)[0],c=n.subQuadCorners(r+s-1,o)[1],l=n.subQuadCorners(r,o+s-1)[2],u=n.subQuadCorners(r+s-1,o+s-1)[3],h=t*_e,d=e*_e,f=_e;i.push(h,a,d,h+f,c,d,h+f,u,d+f,h,a,d,h+f,u,d+f,h,l,d+f);for(let p=0;p<s;p++)Mu(n,r+s-1,o+p,n.subQuadCorners(r+s-1,o+p),i,"east"),Mu(n,r+p,o+s-1,n.subQuadCorners(r+p,o+s-1),i,"south")}function yb(n,t,e,i){const s=ce;for(let r=e*Rt;r<(e+1)*Rt;r++)for(let o=t*Rt;o<(t+1)*Rt;o++){const a=n.subQuadCorners(o,r),[c,l,u,h]=a,d=o*s,f=r*s;i.push(d,c,f,d+s,l,f,d+s,h,f+s,d,c,f,d+s,h,f+s,d,u,f+s),Mu(n,o,r,a,i,"both")}}function a0(n,t,e,i=_b(n)){const s=[],r=Math.min(i.rows,(e+1)*Pn),o=Math.min(i.cols,(t+1)*Pn);for(let a=e*Pn;a<r;a++)for(let c=t*Pn;c<o;c++)i.isPlanarCell(c,a)?vb(i,c,a,s):yb(i,c,a,s);return new Float32Array(s)}function Sb(n,t,e,i){const s=t*Pn;if(s<=0||n.length===0)throw new Error("evaluateTerrainElevation: invalid terrain grid");const r=Math.floor(n.length/s),o=Math.max(0,Math.min(s-1e-6,e/_e)),a=Math.max(0,Math.min(r-1e-6,i/_e)),c=Math.floor(o),l=Math.floor(a),u=o-c,h=a-l,d=(D,z)=>Math.min(r-1,Math.max(0,z))*s+Math.min(s-1,Math.max(0,D)),f=n[d(c,l)],p=n[d(c+1,l)],_=n[d(c,l+1)],g=n[d(c+1,l+1)],m=f.slopeEast&&(p.slopeWest??!0),M=f.slopeSouth&&(_.slopeNorth??!0),v=m?p.z:f.z,x=M?_.z:f.z,w=m&&M?g.z:f.z,E=f.z*(1-u)+v*u,b=x*(1-u)+w*u,C=E*(1-h)+b*h,A=(v-f.z)/_e,y=(x-f.z)/_e,I=Math.atan(Math.hypot(A,y));return{z:C,slopeRadians:I,isCliffEdge:!m||!M}}const Fn=.8,Oa=.35,Fa=1,cp=28,lp=.7;function up(n,t,e,i){n.push(t[0],t[1],t[2],e[0],e[1],e[2],i[0],i[1],i[2])}function Ae(n,t,e,i,s){up(n,t,e,i),up(n,t,i,s)}function Ko(n,t,e,i,s,r,o){const a=i*.5,c=s*.5,l=t-a,u=t+a,h=e-c,d=e+c;Ae(n,[l,r,h],[u,r,h],[u,o,h],[l,o,h]),Ae(n,[u,r,d],[l,r,d],[l,o,d],[u,o,d]),Ae(n,[l,r,d],[l,r,h],[l,o,h],[l,o,d]),Ae(n,[u,r,h],[u,r,d],[u,o,d],[u,o,h]),Ae(n,[l,o,h],[u,o,h],[u,o,d],[l,o,d])}function c0(n,t,e,i,s,r){const o=e[0]-t[0],a=e[1]-t[1],c=Math.hypot(o,a);if(c<1e-4)return;const l=-a/c*i,u=o/c*i,h=[t[0]+l,t[1]+u],d=[e[0]+l,e[1]+u],f=[t[0]-l,t[1]-u],p=[e[0]-l,e[1]-u];Ae(n,[h[0],s,h[1]],[d[0],s,d[1]],[d[0],r,d[1]],[h[0],r,h[1]]),Ae(n,[p[0],s,p[1]],[f[0],s,f[1]],[f[0],r,f[1]],[p[0],r,p[1]]),Ae(n,[h[0],r,h[1]],[d[0],r,d[1]],[p[0],r,p[1]],[f[0],r,f[1]]),Ae(n,[f[0],s,f[1]],[p[0],s,p[1]],[d[0],s,d[1]],[h[0],s,h[1]])}function l0(n,t,e,i,s,r){if(n.length<2)return;const o=ei(n,t),a=ei(n,t+Oa),c=ei(n,-t),l=ei(n,-(t+Oa));r?.push({left:a.map((u,h)=>[u[0],u[1],e(n[h],h)]),right:l.map((u,h)=>[u[0],u[1],e(n[h],h)])});for(let u=0;u<n.length-1;u++){const h=e(n[u],u),d=e(n[u+1],u+1),f=h-Fn,p=d-Fn,_=h+Fa,g=d+Fa;Ae(i,[a[u][0],f,a[u][1]],[l[u][0],f,l[u][1]],[l[u+1][0],p,l[u+1][1]],[a[u+1][0],p,a[u+1][1]]),Ae(i,[a[u][0],f,a[u][1]],[a[u+1][0],p,a[u+1][1]],[a[u+1][0],g,a[u+1][1]],[a[u][0],_,a[u][1]]),Ae(i,[o[u+1][0],d,o[u+1][1]],[o[u][0],h,o[u][1]],[o[u][0],_,o[u][1]],[o[u+1][0],g,o[u+1][1]]),Ae(i,[o[u][0],_,o[u][1]],[a[u][0],_,a[u][1]],[a[u+1][0],g,a[u+1][1]],[o[u+1][0],g,o[u+1][1]]),Ae(i,[l[u+1][0],p,l[u+1][1]],[l[u][0],f,l[u][1]],[l[u][0],_,l[u][1]],[l[u+1][0],g,l[u+1][1]]),Ae(i,[c[u][0],h,c[u][1]],[c[u+1][0],d,c[u+1][1]],[c[u+1][0],g,c[u+1][1]],[c[u][0],_,c[u][1]]),Ae(i,[l[u][0],_,l[u][1]],[c[u][0],_,c[u][1]],[c[u+1][0],g,c[u+1][1]],[l[u+1][0],g,l[u+1][1]]);const m=(h+d)*.5,M=(_+g)*.5;s.push({x0:o[u][0],y0:o[u][1],x1:o[u+1][0],y1:o[u+1][1],zBottom:m,zTop:M},{x0:c[u][0],y0:c[u][1],x1:c[u+1][0],y1:c[u+1][1],zBottom:m,zTop:M})}}const Cs=5;function hp(n,t,e){return[n[0]+(t[0]-n[0])*e,n[1]+(t[1]-n[1])*e]}function vu(n,t,e,i,s,r,o,a,c,l){const u=s-Fn,h=r-Fn;(u>o||h>a)&&(Ae(c,[n[0],Math.min(u,o-.5),n[1]],[t[0],Math.min(h,a-.5),t[1]],[t[0],h,t[1]],[n[0],u,n[1]]),Ae(c,[i[0],Math.min(h,a-.5),i[1]],[e[0],Math.min(u,o-.5),e[1]],[e[0],u,e[1]],[i[0],h,i[1]]));const d=(s+r)*.5,f=(o+a)*.5;if(d-f>=.45){const p=f-.5,_=d-.2;l.push({x0:n[0],y0:n[1],x1:t[0],y1:t[1],zBottom:p,zTop:_},{x0:e[0],y0:e[1],x1:i[0],y1:i[1],zBottom:p,zTop:_})}}function Eb(n,t,e,i,s,r){const o=i-.5,a=e-Fn;a>i&&(Ae(s,[n[0],o,n[1]],[t[0],o,t[1]],[t[0],a,t[1]],[n[0],a,n[1]]),Ae(s,[t[0],o,t[1]],[n[0],o,n[1]],[n[0],a,n[1]],[t[0],a,t[1]])),r.push({x0:n[0],y0:n[1],x1:t[0],y1:t[1],zBottom:o,zTop:e-.2})}function Tb(n,t,e,i,s,r,o,a,c,l){const u=s-o,h=r-a,d=Math.max(0,Math.min(1,(Cs-u)/(h-u))),f=hp(n,t,d),p=hp(e,i,d),_=s+(r-s)*d,g=o+(a-o)*d;u<Cs?vu(n,f,e,p,s,_,o,g,c,l):vu(f,t,p,i,_,r,g,a,c,l),Eb(f,p,_,g,c,l)}function u0(n,t,e,i,s,r){if(n.length<2)return;const o=t+Oa,a=ei(n,o),c=ei(n,-o);for(let l=0;l<n.length-1;l++){const u=e(n[l],l),h=e(n[l+1],l+1),d=(i(a[l])+i(c[l]))*.5,f=(i(a[l+1])+i(c[l+1]))*.5,p=u-d,_=h-f;if(!(p>=Cs&&_>=Cs)){if(p<Cs&&_<Cs){vu(a[l],a[l+1],c[l],c[l+1],u,h,d,f,s,r);continue}Tb(a[l],a[l+1],c[l],c[l+1],u,h,d,f,s,r)}}}function Ab(n,t,e,i){for(let s=0;s<n.length-1;s++){const r=n[s],o=n[s+1],a=(t(r)+t(o))*.5;c0(e,r,o,Oa*.5,a-Fn,a+Fa),i.push({x0:r[0],y0:r[1],x1:o[0],y1:o[1],zBottom:a,zTop:a+Fa})}}function bb(n,t){let e=1/0,i=t[0],s=[1,0];for(let r=0;r<t.length-1;r++){const o=t[r],a=t[r+1],c=a[0]-o[0],l=a[1]-o[1],u=c*c+l*l;if(u<1e-8)continue;const h=Math.max(0,Math.min(1,((n[0]-o[0])*c+(n[1]-o[1])*l)/u)),d=o[0]+c*h,f=o[1]+l*h,p=Math.hypot(n[0]-d,n[1]-f);if(p<e){e=p,i=[d,f];const _=Math.sqrt(u);s=[c/_,l/_]}}return{dist:e,closest:i,dir:s}}function ka(n,t,e,i,s,r,o=2){if(n.length<2)return;const a=[0];for(let d=1;d<n.length;d++)a.push(a[d-1]+Math.hypot(n[d][0]-n[d-1][0],n[d][1]-n[d-1][1]));const c=a[a.length-1];if(c<16)return;let l=Math.min(c*.5,cp*.5);const u=c-6,h=Math.max(o,2+Fn);for(let d=0;d<n.length-1&&l<=u;d++){if(a[d+1]<l)continue;const f=Math.max(1e-4,a[d+1]-a[d]),p=(l-a[d])/f,_=[n[d][0]+(n[d+1][0]-n[d][0])*p,n[d][1]+(n[d+1][1]-n[d][1])*p],g=t(n[d],d),m=g+(t(n[d+1],d+1)-g)*p,M=e(_);m-M>=h&&wb(_,M,m-Fn,i,s,r),l+=cp}}function wb(n,t,e,i,s,r){let o=null,a=null;for(const p of i){const _=bb(n,p.pts),g=p.halfWidth+p.sidewalkWidth;_.dist<=g+1&&(!a||_.dist<a.dist)&&(o=p,a=_)}if(!o||!a){Ko(s,n[0],n[1],1.8,1.8,t,e),r.push({x:n[0],y:n[1],w:1.8,d:1.8,zBottom:t,zTop:e,kind:"column"});return}if(o.hasMedian){const p=a.closest[0],_=a.closest[1];Ko(s,p,_,1.1,1.1,t,e),r.push({x:p,y:_,w:1.1,d:1.1,zBottom:t,zTop:e,kind:"column"});return}const c=-a.dir[1],l=a.dir[0],u=o.halfWidth+o.sidewalkWidth+1.5,h=[a.closest[0]+c*u,a.closest[1]+l*u],d=[a.closest[0]-c*u,a.closest[1]-l*u],f=Math.max(t+4.5,e-1.2);Ko(s,h[0],h[1],1.2,1.2,t,e),Ko(s,d[0],d[1],1.2,1.2,t,e),c0(s,h,d,lp,f,e),r.push({x:h[0],y:h[1],w:1.2,d:1.2,zBottom:t,zTop:e,kind:"portal",beam:{toX:d[0],toY:d[1],zBottom:f,halfThick:lp}},{x:d[0],y:d[1],w:1.2,d:1.2,zBottom:t,zTop:e,kind:"portal"})}const fh=10,cc=.05,tr=.12,ni=.15,h0=6,Ba=2,yu=3.2,Rb=8,Cb=Ba+yu,Kr=3,Ib="traffic_light_standard",Pb="traffic-light-object-vertical",lc=new Set(["R3_4L_MED","R4_6L_MED"]);function Lb(n,t){if(n.elevationMode==="viaduct")return"viaduct";if(n.elevationMode==="ramp")return"ramp";if(n.elevationMode==="custom"){const e=(n.customHeightMeters??0)-t;return e<=-2?"tunnel":e>=2?"cliff":"ground"}return"ground"}const Db=.15;function cn(n,t,e,i){return n.surface?n.surface.heightAt(t,e):n.cells&&n.chunksX?Sb(n.cells,n.chunksX,t,e).z:i}function dp(n,t){let e=0;for(const i of n??[])i.id!==t&&i.elevationMode==="viaduct"&&(e=Math.max(e,Qs(i.viaductHeightMeters)));return e}function Nb(n,t){const e=dp(t.get(n.from),n.id),i=dp(t.get(n.to),n.id);return e===0&&i===0?[0,fh]:[e,i]}function Ub(n,t,e,i,s=0,r=[0,fh],o){if(n.elevationMode==="viaduct")return cn(t,e[0],e[1],i)+Qs(n.viaductHeightMeters)+gb(o,e);if(n.elevationMode==="ramp"){const a=r[0]+(r[1]-r[0])*Math.max(0,Math.min(1,s));return cn(t,e[0],e[1],i)+a}return n.elevationMode==="custom"?n.customHeightMeters??i:cn(t,e[0],e[1],i)}function ph(n){return n.length===0||!n.some(e=>e.elevationMode==="viaduct")?!1:n.every(e=>e.elevationMode==="viaduct"||e.elevationMode==="ramp")}function Ob(n,t,e,i){if(ph(n)){let s=fh;for(const r of n)r.elevationMode==="viaduct"&&(s=Math.max(s,Qs(r.viaductHeightMeters)));return cn(t,e[0],e[1],i)+s}return n.length>0&&n.every(s=>s.elevationMode==="custom")?n.reduce((s,r)=>s+(r.customHeightMeters??i),0)/n.length:cn(t,e[0],e[1],i)}function fp(n,t){const e=t.map(i=>[i[0],i[1]]);for(let i=1;i<e.length;i++){const s=e[i][0]-e[i-1][0],r=e[i][1]-e[i-1][1],o=n[i][0]-n[i-1][0],a=n[i][1]-n[i-1][1];s*o+r*a<0&&(e[i]=e[i-1])}return e}class Ss{data=[];tri(t,e,i,s){this.data.push(t[0],s[0],t[1],e[0],s[1],e[1],i[0],s[2],i[1])}ribbon(t,e,i,s,r,o){if(t.length<2)return;const a=fp(t,ei(t,e)),c=fp(t,ei(t,i));for(let l=0;l<t.length-1;l++){if(o){Dn(o,a[l],c[l],a[l+1],s,this.data),Dn(o,c[l],c[l+1],a[l+1],s,this.data);continue}const u=r(a[l],l)+s,h=r(a[l+1],l+1)+s,d=r(c[l],l)+s,f=r(c[l+1],l+1)+s;this.tri(a[l],c[l],a[l+1],[u,d,h]),this.tri(c[l],c[l+1],a[l+1],[d,f,h])}}}function mh(n){const t=[0];for(let e=1;e<n.length;e++)t.push(t[e-1]+Math.hypot(n[e][0]-n[e-1][0],n[e][1]-n[e-1][1]));return t}function Fb(n,t,e,i){const s=[On(n,e).point];for(let r=1;r<n.length-1;r++)t[r]>e+.05&&t[r]<i-.05&&s.push(n[r]);return s.push(On(n,i).point),s}function kb(n,t,e,i,s,r){const c=ei(t,e),l=mh(c),u=l[l.length-1];for(let h=0;h+.05<u;h+=6)n.ribbon(Fb(c,l,h,Math.min(u,h+3)),-i,i,ni,d=>s(d),r)}function qo(n,t,e){return(t[0]-n[0])*(e[1]-n[1])-(t[1]-n[1])*(e[0]-n[0])}function Bb(n){let t=0;for(let e=0;e<n.length;e++){const i=n[e],s=n[(e+1)%n.length];t+=i[0]*s[1]-s[0]*i[1]}return t>=0?1:-1}function Hb(n,t,e,i){const s=t[(e+t.length-1)%t.length],r=t[e],o=t[(e+1)%t.length],[a,c,l]=[n[s],n[r],n[o]];return qo(a,c,l)*i<=1e-12?!1:!t.some(u=>u!==s&&u!==r&&u!==o&&qo(a,c,n[u])*i>=-1e-9&&qo(c,l,n[u])*i>=-1e-9&&qo(l,a,n[u])*i>=-1e-9)}function d0(n){const t=n.length;if(t<3)return[];const e=Bb(n),i=n.map((r,o)=>o),s=[];for(;i.length>3;){const r=i.findIndex((o,a)=>Hb(n,i,a,e));if(r<0)break;s.push([i[(r+i.length-1)%i.length],i[r],i[(r+1)%i.length]]),i.splice(r,1)}return i.length===3?[...s,[i[0],i[1],i[2]]]:Array.from({length:t-2},(r,o)=>[0,o+1,o+2])}const f0=3.2,$o=.72,Zo=.08,mi=1.25,jo=.14,pp=1.2;function p0(n){const t=Math.max(1,Ia[n]);return Math.max(2,t*f0*.5+.4)}function zb(n,t,e,i,s,r,o){const[a]=t,c=n.elevationMode==="ground"?s.surface:void 0,l=Math.max(1,Ia[n.roadProfile]),u=p0(n.roadProfile);o.road.ribbon(e,-u,u,cc,i,c),(n.elevationMode==="viaduct"||n.elevationMode==="ramp")&&(l0(e,u,i,o.viaductVerts,o.viaductBarriers,o.viaductDecks),n.elevationMode==="viaduct"?ka(e,i,_=>cn(s,_[0],_[1],a.z),r,o.viaductVerts,o.viaductPillars):(u0(e,u,i,_=>cn(s,_[0],_[1],a.z),o.viaductVerts,o.viaductBarriers),ka(e,i,_=>cn(s,_[0],_[1],a.z),r,o.viaductVerts,o.viaductPillars,5)));const d=Array.from({length:l},(_,g)=>(g-(l-1)*.5)*f0),f=mh(e),p=f[f.length-1];for(let _=pp*.5;_<p;_+=pp){const g=On(e,_),m=-g.tangent[1],M=g.tangent[0],v=[g.point[0]-g.tangent[0]*jo,g.point[1]-g.tangent[1]*jo],x=[g.point[0]+g.tangent[0]*jo,g.point[1]+g.tangent[1]*jo],w=Math.min(e.length-1,Math.max(0,Math.round(_/Math.max(1e-4,p)*(e.length-1)))),E=i(g.point,w)+tr*.85;for(const b of d){const C=v[0]+m*b,A=v[1]+M*b,y=x[0]+m*b,I=x[1]+M*b,F=[C+m*mi,A+M*mi],D=[C-m*mi,A-M*mi],z=[y+m*mi,I+M*mi],X=[y-m*mi,I-M*mi];o.railSleepers.tri(F,D,z,[E,E,E]),o.railSleepers.tri(D,X,z,[E,E,E])}}for(const _ of d)o.railTracks.ribbon(e,_-$o-Zo,_-$o+Zo,ni,i,c),o.railTracks.ribbon(e,_+$o-Zo,_+$o+Zo,ni,i,c)}function Gb(n,t,e,i){if(lc.has(n.roadProfile)&&n.medianStyle!=="none"&&Math.hypot(e.x-t.x,e.y-t.y)<20&&i.push({code:"SHORT_MEDIAN_FALLBACK",edgeId:n.id,x:(t.x+e.x)*.5,y:(t.y+e.y)*.5}),n.geometryType!=="spline"||n.controlPoints.length===0)return;const s=n.controlPoints[0],r=ri[n.roadProfile]*.5+3;(Math.hypot(s[0]-t.x,s[1]-t.y)<r||Math.hypot(e.x-s[0],e.y-s[1])<r)&&i.push({code:"SHARP_CURVE",edgeId:n.id,x:s[0],y:s[1]})}function Vb(n,t,e,i,s,r,o,a,c){const[l,u]=t,h=kg(e.base,h0);if(Un(h)<.05)return;const d=mh(h),f=Un(e.centerline)||1,p=n.elevationMode==="ramp"?Nb(n,o):[0,0],_=(E,b)=>{const C=Math.min(1,(e.trimStart+d[b])/f);return Ub(n,i,E,l.z+(u.z-l.z)*C,C,p,c)},g=E=>{let b=0;return h.forEach((C,A)=>{Math.hypot(C[0]-E[0],C[1]-E[1])<Math.hypot(h[b][0]-E[0],h[b][1]-E[1])&&(b=A)}),_(E,b)};if(n.kind==="rail"){zb(n,t,h,_,i,a,s);return}const m=n.elevationMode==="ground"?i.surface:void 0,M=ri[n.roadProfile]*.5;s.road.ribbon(h,-M,M,cc,_,m),n.elevationMode==="viaduct"||n.elevationMode==="ramp"?(l0(h,M,_,s.viaductVerts,s.viaductBarriers,s.viaductDecks),n.elevationMode==="viaduct"?ka(h,_,E=>cn(i,E[0],E[1],l.z),a,s.viaductVerts,s.viaductPillars):(u0(h,M,_,E=>cn(i,E[0],E[1],l.z),s.viaductVerts,s.viaductBarriers),ka(h,_,E=>cn(i,E[0],E[1],l.z),a,s.viaductVerts,s.viaductPillars,5))):(s.sidewalk.ribbon(h,M,M+hn[n.sidewalkLeft],tr,_,m),s.sidewalk.ribbon(h,-(M+hn[n.sidewalkRight]),-M,tr,_,m));const x=Bg(n.roadProfile);s.lines.ribbon(h,x-.09,x+.09,ni,_,m),s.lines.ribbon(h,-x-.09,-x+.09,ni,_,m),lc.has(n.roadProfile)&&(s.lines.ribbon(h,.45,.65,ni,_,m),s.lines.ribbon(h,-.65,-.45,ni,_,m));const w=d[d.length-1];Wb(n,h,w,r,g,m,s)}function Jc(n,t,e,i,s,r,o){for(const a of t)n.lines.ribbon(a,i-s,i+s,ni,r,o);e&&kb(n.lines,e,i,s,r,o)}function Wb(n,t,e,i,s,r,o){if(n.roadProfile==="R1_1L"||e-i[0]-i[1]<1)return;const a=bT(n.roadProfile),c=Xb(t,e,i),l=i[0]>0?i[0]+Kr:0,u=i[1]>0?i[1]+Kr:0,h=e-l-u>=1?Zs(t,l,u):null;if(!lc.has(n.roadProfile))if(a.length===1){const d=Zs(t,i[0],i[1]);o.lines.ribbon(d,-.1,.1,ni,s,r)}else Jc(o,c,h,0,.1,s,r);for(const d of a)Jc(o,c,h,d,.08,s,r),Jc(o,c,h,-d,.08,s,r)}function Xb(n,t,e){const i=[];if(e[0]>0){const s=Math.min(t-e[1],e[0]+Kr);s-e[0]>=.5&&i.push(Zs(n,e[0],t-s))}if(e[1]>0){const s=Math.max(e[0]+Kr,t-e[1]-Kr);t-e[1]-s>=.5&&i.push(Zs(n,s,e[1]))}return i}function mp(n,t,e,i){return{hasStopLine:e>0,stopLineFromMouth:e,crosswalkFromMouth:Ba,signalized:n?dh(t,n,i):!1,isJunction:n?.kind==="junction"}}function Yb(n,t,e,i,s,r){if(n.kind==="rail"||n.elevationMode!=="ground")return;const o=kg(t.base,h0),a=Un(o);if(a<1)return;const c=gA({edgeId:n.id,profile:n.roadProfile,length:a,onewayDirection:n.onewayDirection,medianStyle:n.medianStyle,ground:!0,sidewalkWidths:[hn[n.sidewalkLeft],hn[n.sidewalkRight]],ends:i});yA(c,o,l=>cn(e,l[0],l[1],r),e.surface,s)}function gp(n,t,e){return!n||t.override==="no_crosswalk"||ph(e.get(t.id)??[])?0:n.kind==="junction"||n.kind==="pedestrian_crossing"?Cb:0}function Kb(n,t,e,i,s=!1){if(i&&!s){qb(n,i,e);return}const r=n.carriageway;for(const[o,a,c]of d0(r)){const l=[r[o],r[a],r[c]].map(u=>t(u)+cc);e.road.tri(r[o],r[a],r[c],l)}if(s){for(const o of n.sidewalkCorners)Ab(o.inner,t,e.viaductVerts,e.viaductBarriers);return}for(const o of n.sidewalkCorners)for(let a=0;a<o.inner.length-1;a++){const[c,l,u,h]=[o.inner[a],o.inner[a+1],o.outer[a],o.outer[a+1]],[d,f,p,_]=[c,l,u,h].map(g=>t(g)+tr);e.sidewalk.tri(c,u,l,[d,p,f]),e.sidewalk.tri(u,h,l,[p,_,f])}}function qb(n,t,e){const i=n.carriageway;for(const[s,r,o]of d0(i))Dn(t,i[s],i[r],i[o],cc,e.road.data);for(const s of n.sidewalkCorners)for(let r=0;r<s.inner.length-1;r++){const[o,a,c,l]=[s.inner[r],s.inner[r+1],s.outer[r],s.outer[r+1]];Dn(t,o,c,a,tr,e.sidewalk.data),Dn(t,c,l,a,tr,e.sidewalk.data)}}function $b(n,t){const e=Math.abs(n.angle-t.angle)%(Math.PI*2);return e>Math.PI?Math.PI*2-e:e}function m0(n,t){const e=On(n.outward,t);return{p:e.point,angle:Math.atan2(e.tangent[1],e.tangent[0]),n:[-e.tangent[1],e.tangent[0]]}}function _p(n,t,e,i,s){const r=m0(n,t);if(i?.roadProfile==="R1_1L")return(i.onewayDirection==="backward"?i.to:i.from)===e?null:{kind:"stop_line",x:r.p[0],y:r.p[1],z:s(r.p),angle:r.angle,width:n.halfWidth*1.5};const o=n.halfWidth*.48,a=[r.p[0]+r.n[0]*o,r.p[1]+r.n[1]*o];return{kind:"stop_line",x:a[0],y:a[1],z:s(a),angle:r.angle,width:n.halfWidth*.85}}function Zb(n,t,e,i,s){if(n.kind==="dead_end"||n.kind==="waypoint"||n.kind==="none"||t.override==="no_crosswalk"||t.override==="none")return[];const r=n.arms.filter(a=>Un(e.get(a.edgeId)?.base??[])>=Rb);if(n.kind==="pedestrian_crossing"&&$b(n.arms[0],n.arms[1])>=Math.PI-qg){if(r.length<n.arms.length)return[];const a=Math.max(...n.arms.map(u=>u.halfWidth)),c=[t.x,t.y],l=n.arms.map(u=>_p(u,yu,t.id,i.get(u.edgeId),s)).filter(u=>u!==null);return[{kind:"crosswalk",x:t.x,y:t.y,z:s(c),angle:n.arms[0].angle,width:a*1.9},...l]}return r.flatMap(a=>{const c=m0(a,a.trim+Ba),l=[{kind:"crosswalk",x:c.p[0],y:c.p[1],z:s(c.p),angle:c.angle,width:a.halfWidth*1.9}],u=_p(a,a.trim+Ba+yu,t.id,i.get(a.edgeId),s);return u&&l.push(u),l})}function jb(n,t,e,i){let s=null;if(n.kind==="pedestrian_crossing"&&t.override!=="no_crosswalk"&&(s=Pb),dh(t,n,e)&&(s=Ib),!s)return[];const r=s;return n.arms.map(o=>{const a=o.halfWidth+o.sidewalkPlus*.5,c=[o.mouth[0]-o.dir[1]*a,o.mouth[1]+o.dir[0]*a];return{assetId:r,x:c[0],y:c[1],z:i(c),angle:Math.atan2(o.dir[1],o.dir[0])}})}function Jb(n,t,e,i,s,r){const o=n.arms.map(f=>e.get(f.edgeId)).filter(f=>!!f);if(o.length>0&&o.every(f=>f.kind==="rail"))return{core:null,decals:[],props:[]};const a=f=>Ob(o,s,f,t.z),c=ph(o),l=c||o.length>0&&o.every(f=>f.elevationMode==="custom"),u=l?void 0:s.surface;let h=null;n.carriageway.length>=3&&(h={nodeId:t.id,polygon:n.carriageway},Kb(n,a,r,u,c));const d=c?[]:Zb(n,t,i,e,a);if(t.override==="scramble"&&!l){const f=n.arms[0]?.angle??0,p=n.arms.reduce((m,M)=>Math.max(m,Math.hypot(M.mouth[0]-t.x,M.mouth[1]-t.y)),8),_=Math.max(6,p*1.35),g=a([t.x,t.y]);d.unshift({kind:"scramble_crosswalk",x:t.x,y:t.y,z:g,angle:f+Math.PI/4,width:_},{kind:"scramble_crosswalk",x:t.x,y:t.y,z:g,angle:f-Math.PI/4,width:_})}return PT(d,r.decals.data,u),{core:h,decals:d,props:c?[]:jb(n,t,e,a)}}function Qb(n,t,e,i,s){if(!(!i||i.length===0||!s))return Ra({cells:i,chunksX:s,corridors:e0(n,t,e)})}function tw(n){const t=new Map;for(const e of n){const i=t.get(e.from)??[];i.push(e),t.set(e.from,i);const s=t.get(e.to)??[];s.push(e),t.set(e.to,s)}return t}function ew(n,t){const e=[];for(const[i,s]of n.edges){const r=t.get(i);!r||r.kind!=="road"||r.elevationMode!=="ground"||e.push({pts:s.centerline,halfWidth:ri[r.roadProfile]*.5,hasMedian:lc.has(r.roadProfile),sidewalkWidth:Math.max(hn[r.sidewalkLeft],hn[r.sidewalkRight])})}return e}function g0(n,t,e,i,s){const r=new Map(n.map(M=>[M.id,M])),o=new Map(t.map(M=>[M.id,M])),a=ac(n,t),c={cells:e,chunksX:i,surface:s??Qb(n,t,a,e,i)},l=[...a.warnings,...iw(c.surface,n,t)],u={road:new Ss,sidewalk:new Ss,lines:new Ss,decals:new Ss,markings:{white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]},railSleepers:new Ss,railTracks:new Ss,viaductVerts:[],viaductBarriers:[],viaductPillars:[],viaductDecks:[]},h=tw(t),d=ew(a,o),f=mb(n,t),p=[],_=[],g=[];for(const[M,v]of a.edges){const x=o.get(M),w=x&&r.get(x.from),E=x&&r.get(x.to);if(!x||!w||!E)continue;Gb(x,w,E,l);const b=[gp(a.nodes.get(x.from),w,h),gp(a.nodes.get(x.to),E,h)];Vb(x,[w,E],v,c,u,b,h,d,f.get(M));const C=[mp(a.nodes.get(x.from),w,b[0],o),mp(a.nodes.get(x.to),E,b[1],o)];Yb(x,v,c,C,u.markings,(w.z+E.z)/2)}for(const[M,v]of a.nodes){const x=r.get(M);if(!x)continue;const w=Jb(v,x,o,a.edges,c,u);w.core&&g.push(w.core),p.push(...w.decals),_.push(...w.props)}const m=nw(u.viaductPillars);return{layer1RoadVertices:new Float32Array(u.road.data),layer1SidewalkVertices:new Float32Array(u.sidewalk.data),layer2LineVertices:new Float32Array(u.lines.data),layer3DecalVertices:new Float32Array(u.decals.data),layer3MarkingVertices:new Float32Array(u.markings.white),layer3TintVertices:new Float32Array(u.markings.tintVertices),layer3TintColors:new Float32Array(u.markings.tintColors),medianPlanterVertices:new Float32Array(u.markings.planterVertices),medianPlanterColors:new Float32Array(u.markings.planterColors),railSleeperVertices:new Float32Array(u.railSleepers.data),railTrackVertices:new Float32Array(u.railTracks.data),viaductPillarCapVertices:new Float32Array(m),viaductStructureVertices:new Float32Array(u.viaductVerts),viaductBarriers:u.viaductBarriers,viaductPillars:u.viaductPillars,viaductDecks:u.viaductDecks,layer3DecalPlacements:p,layer4PropPlacements:_,intersectionCores:g,junctions:[...a.nodes.values()].map(M=>({nodeId:M.nodeId,kind:M.kind,arms:M.arms.map(v=>({edgeId:v.edgeId,trim:v.trim,angle:v.angle,bent:v.bent}))})),warnings:l}}function nw(n){const t=[];for(const e of n){const i=Math.min(e.zTop-.15,e.zBottom+1.85),s=e.x-e.w*.5,r=e.x+e.w*.5,o=e.y-e.d*.5,a=e.y+e.d*.5;t.push(s,i,o,r,i,o,r,i,a),t.push(s,i,o,r,i,a,s,i,a)}return t}function QU(n){return n==="CLIFF_RAMP"?"info":"warning"}function iw(n,t,e){if(!n)return[];const i=new Set([...t.map(r=>r.id),...e.map(r=>r.id)]),s=[];for(const r of n.cliffRamps)r.sourceIds.some(o=>i.has(o))&&(s.push({code:"CLIFF_RAMP",x:r.x,y:r.y}),r.grade>Db&&s.push({code:"STEEP_CLIFF_RAMP",x:r.x,y:r.y}));return s}const sw=1,rw=2,ow=4,aw=8;function cw(n,t,e,i){return(n?sw:0)|(t?rw:0)|(e?ow:0)|(i?aw:0)}const lw={3:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:-1},12:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:1},5:{x0:0,y0:-1,x1:0,y1:1,nx:-1,ny:0},10:{x0:0,y0:-1,x1:0,y1:1,nx:1,ny:0}},uw={1:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1}],14:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:1}],2:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1}],13:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:1}],4:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],11:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:1}],8:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}],7:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:1}],6:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1},{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],9:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1},{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}]},Qc=6;function hw(n){const t=n&15,e=lw[t];if(e)return[{...e}];const i=[];for(const s of uw[t]??[])for(let r=0;r<Qc;r++){const o=s.a0+(s.a1-s.a0)*r/Qc,a=s.a0+(s.a1-s.a0)*(r+1)/Qc,c=(o+a)*.5;i.push({x0:s.ox+Math.cos(o),y0:s.oy+Math.sin(o),x1:s.ox+Math.cos(a),y1:s.oy+Math.sin(a),nx:Math.cos(c)*s.sign,ny:Math.sin(c)*s.sign})}return i}function _0(n){let t=n>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}const dw={R1_1L:7,R1_2L:8.5,R2_4L:12,R3_4L_MED:14,R4_6L_MED:17.5};function fw(n,t,e,i){if(t.elevationMode!=="custom")return!1;const s=n.terrainCells.length>0?We(n).evaluate(e,i).z:0;return(t.customHeightMeters??0)-s<=-2}function pw(n,t,e){let i={dist:1/0,nx:0,ny:1};for(let s=0;s<n.length-1;s++){const r=_w(t,e,n[s][0],n[s][1],n[s+1][0],n[s+1][1]);r.dist<i.dist&&(i=r)}return i}function mw(n,t,e,i,s,r){return n.geometryType!=="line"?!1:i<Math.min(t.x,e.x)-r||i>Math.max(t.x,e.x)+r||s<Math.min(t.y,e.y)-r||s>Math.max(t.y,e.y)+r}function gh(n,t,e,i){let s=!1,r=1/0,o=0,a={nx:0,ny:1};const c=hh(n.nodes,n.edges);for(const l of n.edges){const u=t.get(l.from),h=t.get(l.to);if(!u||!h||fw(n,l,e,i))continue;const d=dw[l.roadProfile];if(mw(l,u,h,e,i,Math.max(d,r)+25))continue;const f=c.edges.get(l.id)?.centerline??sc(l,u,h),p=pw(f,e,i);p.dist<d&&(s=!0),p.dist<r&&(r=p.dist,o=d,a={nx:p.nx,ny:p.ny})}return{blocked:s,minRoadDist:r,minClearance:o,bestNormal:a}}function gw(n,t,e){let i=!1;for(let s=0,r=e.length-1;s<e.length;r=s++){const[o,a]=e[s],[c,l]=e[r];a>t!=l>t&&n<(c-o)*(t-a)/(l-a+1e-9)+o&&(i=!i)}return i}function _w(n,t,e,i,s,r){const o=s-e,a=r-i,c=o*o+a*a,l=c>1e-9?Math.max(0,Math.min(1,((n-e)*o+(t-i)*a)/c)):0,u=e+o*l,h=i+a*l,d=n-u,f=t-h,p=Math.hypot(d,f);return{dist:p,nx:p>1e-6?d/p:0,ny:p>1e-6?f/p:1}}function x0(n,t,e){let i;for(const s of n)gw(t,e,s.polygon)&&(!i||s.priority>i.priority||s.priority===i.priority&&s.id<i.id)&&(i=s);return i}function xw(n,t){const e=Math.atan2(-t,-n);return Math.round(e/(Math.PI/2))*(Math.PI/2)}function uo(n,t,e,i){return[n*ge+(e+.5)*re,t*ge+(i+.5)*re]}const Mw=1.5,Ha=.12,M0=.02,vw={office:[{value:"office_building",weight:62},{value:"commercial_building",weight:23},{value:"plaza_pavement",weight:8},{value:"park_greenery",weight:7}],commercial:[{value:"commercial_building",weight:58},{value:"office_building",weight:18},{value:"mansion_building",weight:10},{value:"plaza_pavement",weight:7},{value:"park_greenery",weight:7}],residential:[{value:"detached_house",weight:50},{value:"apartment_building",weight:25},{value:"mansion_building",weight:15},{value:"park_greenery",weight:10}],industrial:[{value:"warehouse",weight:70},{value:"office_building",weight:20},{value:"park_greenery",weight:10}],park:[{value:"park_greenery",weight:100}],plaza:[{value:"plaza_pavement",weight:100}],station:[{value:"station_complex",weight:100}]},yw={office_building:[{value:"flat_parapet",weight:75},{value:"stepped_crown",weight:25}],commercial_building:[{value:"flat_parapet",weight:85},{value:"shed",weight:15}],apartment_building:[{value:"gable",weight:50},{value:"hip",weight:30},{value:"shed",weight:20}],mansion_building:[{value:"flat_parapet",weight:85},{value:"stepped_crown",weight:15}],warehouse:[{value:"gable",weight:55},{value:"shed",weight:45}],detached_house:[{value:"gable",weight:45},{value:"hip",weight:35},{value:"shed",weight:20}],station_complex:[{value:"flat_parapet",weight:65},{value:"stepped_crown",weight:35}]},Sw={office_building:[9741240,9684477,10859772,13358561,8246268],commercial_building:[14870768,16639626,16557477,12248829,14202110],apartment_building:[15197668,16708551,14412542,14078929],mansion_building:[14078929,13358561,16639626,14870768],warehouse:[10265519,9741240,6583435,11051678],detached_house:[16710083,16639626,15197668,14415103,16698835],station_complex:[14870768,13358561,9684477,16639626]},Ew={flat_parapet:[6583435,4674921],stepped_crown:[4674921,3359061],gable:[10105874,3621201,1981066,1332013],hip:[8138002,3359061,4153874],shed:[4674921,5722958,1982639]},Tw={gable:2.4,hip:2.4,shed:1.8,stepped_crown:2.2,flat_parapet:.4};function za(n,t,e,i){let s=n*374761393+t*668265263+e*1442695041+i*2147483647|0;return s=(s^s>>13)*1274126177|0,(s^s>>16)>>>0}function v0(n,t){const e=n.reduce((s,r)=>s+r.weight,0);let i=t%e;for(const s of n){if(i<s.weight)return s.value;i-=s.weight}return n[0].value}function xp(n){const t=(n??"").toLowerCase();return t.includes("station")?"station":t.includes("plaza")||t.includes("square")?"plaza":t.includes("park")||t.includes("green")?"park":t.includes("water")||t.includes("river")?"water":t.includes("res")||t.includes("house")||t.includes("suburb")?"residential":t.includes("ind")||t.includes("ware")||t.includes("factory")?"industrial":t.includes("com")||t.includes("shop")||t.includes("retail")?"commercial":t.includes("off")||t.includes("down")||t.includes("cbd")?"office":"commercial"}function Aw(n,t,e,i,s,r,o){const a=Ce,c=t*a+i,l=e*a+s,u=x0(n.zoningAreas,r,o),h=Math.max(.4,u?.heightMultiplier??1),d=u?.id??"",f=n.tileRoles?.[`${c},${l}`];return f!==void 0?{role:xp(f),zoneId:d,heightMultiplier:h}:u?{role:xp(u.archetype),zoneId:d,heightMultiplier:h}:n.tileRoles!==void 0?{role:"plaza",zoneId:d,heightMultiplier:h}:{role:"commercial",zoneId:d,heightMultiplier:h}}function y0(n,t,e,i,s){if(!n)return{minZ:0,maxZ:0,centerZ:0};const r=i*.5,o=s*.5,a=[[t,e],[t-r,e-o],[t+r,e-o],[t-r,e+o],[t+r,e+o]];let c=1/0,l=-1/0;for(const[u,h]of a){const d=n.meshHeightAt(u,h);d<c&&(c=d),d>l&&(l=d)}return{minZ:c,maxZ:l,centerZ:n.meshHeightAt(t,e)}}function bw(n){return n==="detached_house"||n==="apartment_building"?"ground_house":n==="office_building"?"ground_lobby":"ground_shop"}const ww=60,Mp=3.2,vp=1.2,Rw=5,Cw=4;function Iw(n,t,e){const i=Math.max(.5,Math.min(2.5,t));if(n==="office_building"){const s=Math.floor(e/7)%Rw===0?Cw:0;return{floors:Math.max(2,Math.round((3+e%7)*i))+s,moduleId:"mid_office"}}return n==="commercial_building"||n==="station_complex"?{floors:Math.max(2,Math.round((2+e%4)*i)),moduleId:"mid_office"}:n==="mansion_building"?{floors:Math.max(2,Math.round((2+e%4)*i)),moduleId:"mid_apartment"}:n==="apartment_building"?{floors:1,moduleId:"mid_apartment"}:n==="warehouse"?{floors:1,moduleId:"mid_warehouse"}:{floors:e%2===0?1:0,moduleId:"mid_house"}}function _h(n,t,e,i,s,r){const o=[],c=n==="detached_house"||n==="apartment_building"||n==="mansion_building"?"base_stone":"base_concrete",l=Math.min(e-2,i-1.2);o.push({role:"base",moduleId:c,zBottom:l,height:i-l,repeatY:1,insetMeters:0});const u=n==="detached_house"||n==="apartment_building"?3.2:4;let h=i;if(o.push({role:"ground",moduleId:bw(n),zBottom:h,height:u,repeatY:1,insetMeters:0}),h+=u,n==="office_building"||n==="commercial_building"||n==="station_complex"){const m=r%3===0?2:1,M=m*3.4;o.push({role:"lower",moduleId:"lower_sign",zBottom:h,height:M,repeatY:m,insetMeters:.12}),h+=M}const d=Iw(n,s,r),f=t==="flat_parapet"||t==="stepped_crown"?vp:0,p=Math.floor((ww-(h-i)-f+1e-6)/Mp),_=Math.min(d.floors,Math.max(0,p)),g=_*Mp;return o.push({role:"mid",moduleId:d.moduleId,zBottom:h,height:g,repeatY:_,insetMeters:n==="office_building"?.2:.1}),h+=g,(t==="flat_parapet"||t==="stepped_crown")&&o.push({role:"crown",moduleId:"crown_parapet",zBottom:h,height:vp,repeatY:1,insetMeters:t==="stepped_crown"?.65:.15}),o}function S0(n,t,e,i,s,r,o,a,c,l){const u=n.edges.length>0;for(let h=0;h<c;h++){const d=za(h,Math.round(s),Math.round(r),l+11),f=za(h,Math.round(r),Math.round(s),l+29),p=s+(d%1e3/1e3-.5)*(o-.8),_=r+(f%1e3/1e3-.5)*(a-.8);if(u){const g=gh(n,t,p,_);if(g.blocked||g.minRoadDist<g.minClearance+.9)continue}e.push({x:p,y:_,z:i?i.meshHeightAt(p,_):0,rotationRad:d%360*Math.PI/180,scale:.8+f%81/100,scaleY:.4+(d>>8)%200/100})}}function Pw(n,t,e,i,s,r,o){const a=Ce;if(t+r>a||e+o>a)return!1;for(let c=0;c<o;c++){const l=(e+c)*a+t;for(let u=0;u<r;u++){const h=l+u;if(n.blocked[h]||n.occupied[h]||n.roles[h]!==i||n.zoneIds[h]!==s)return!1}}return!0}function Lw(n,t){return n==="office"?t%4===0?[[3,3],[3,2],[2,3],[2,2],[3,1],[1,3],[2,1],[1,2]]:t%2===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:[[2,2],[2,1],[1,2]]:t%3===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:t%2===0?[[2,2],[2,1],[1,2]]:[[2,1],[1,2]]}function Dw(n,t,e,i,s){if(i!=="office"&&i!=="commercial"&&i!=="industrial"&&i!=="station")return[1,1];const r=n.zoneIds[e*Ce+t];for(const[o,a]of Lw(i,s))if(Pw(n,t,e,i,r,o,a))return[o,a];return[1,1]}const Nw=["tetromino_l","tetromino_l","tetromino_t","tetromino_t","tetromino_z","rounded_barrel","rounded_barrel","box","box","box"],Uw=["rounded_barrel","rounded_barrel","box","box","box","box","box","box","box","box"];function Ow(n,t,e){if(n!=="office_building"&&n!=="commercial_building")return"box";const[i,s]=t,r=(e>>6)%10;return i>=2&&s>=2?Nw[r]:Uw[r]}function xh(n,t,e,i){const s=e*.5,r=i*.5,o=Math.min(s,r)*.45;return[[n-s+o,t+r],[n+s-o,t+r],[n+s,t+r-o],[n+s,t-r+o],[n+s-o,t-r],[n-s+o,t-r],[n-s,t-r+o],[n-s,t+r-o]]}function Fw(n,t,e,i,s){const r=e*.25,o=i*.25;return s==="tetromino_l"?[{x:n-r,y:t,w:e*.5,d:i},{x:n+r,y:t+o,w:e*.5,d:i*.5}]:s==="tetromino_t"?[{x:n,y:t-o,w:e,d:i*.5},{x:n,y:t+o,w:e*.5,d:i*.5}]:s==="tetromino_z"?[{x:n-r,y:t-o,w:e*.5,d:i*.5},{x:n+r,y:t+o,w:e*.5,d:i*.5},{x:n,y:t,w:e*.5,d:i*.5}]:[{x:n,y:t,w:e,d:i}]}function kw(n,t,e,i,s,r,o,a,c,l,u,h){if(l==="detached_house"){const d=i+((u>>8)%3-1)*.6,f=s+((u>>10)%3-1)*.6;return h&&S0(n,t,h,e,i,s,re*.94,re*.94,8+u%7,n.spec.seed+r*13+o*37),{x:d,y:f,w:5.4+u%15*.1,d:5.4+(u>>4)%15*.1}}return l==="apartment_building"?{x:i,y:s,w:8,d:5.8}:{x:i,y:s,w:Math.max(4,a*re-2),d:Math.max(4,c*re-2)}}function Bw(n,t,e,i,s,r,o,a,c,l,u,h,d,f){const[p,_]=a,g=i*ge+(r+p*.5)*re,m=s*ge+(o+_*.5)*re,M=kw(n,t,e,g,m,r,o,p,_,c,h,f),{x:v,y:x,w,d:E}=zw(M.x,M.y,M.w,M.d,d),{minZ:b,centerZ:C}=y0(e,v,x,w,E),A=Ow(c,a,h),y=A==="box"&&c!=="detached_house"?MR(v,x,w,E,d):void 0,I=A==="box"&&!y?v0(yw[c],h>>3):"flat_parapet",F=Sw[c],D=Ew[I],z=_h(c,I,b,C,l,h).filter(Z=>Z.height>.05),X=Fw(v,x,w,E,A),B=Jw(v,x,w,E,u,c,z,h,d,y,A.startsWith("tetromino_")?X:void 0);return{kind:c,footprintShape:A,cx:i,cy:s,bx:r,by:o,x:v,y:x,w,d:E,baseZ:C,facingRad:u,colorHex:F[h%F.length],roofShape:I,roofHeight:Tw[I],roofColorHex:D[(h>>5)%D.length],layers:z,collisionParts:X,...y?{footprintPolygon:y}:{},...B?{projectingSigns:B}:{}}}const yp=[15680580,3900150,16096779,1096065,14870768,15485081];function Hw(n,t){const e=t.clearanceHalf;if(e===void 0)return;const i=hc(n.x,n.y,t);if(i.dist<=1e-4||i.dist>=e+Math.max(n.w,n.d)*.5)return;const s=(n.x-i.x)/i.dist,r=(n.y-i.y)/i.dist,o=Math.abs(s)>=Math.abs(r),a=o?n.w:n.d,c=Math.abs(o?n.x-i.x:n.y-i.y)-a*.5,l=Math.min(e-c,a-4);l<=.01||(o?(n.w-=l,n.x+=Math.sign(s)*l*.5):(n.d-=l,n.y+=Math.sign(r)*l*.5))}function zw(n,t,e,i,s){const r={x:n,y:t,w:e,d:i};for(const o of s)o.clearanceHalf!==void 0&&Hw(r,o);return r}function Gw(n,t,e,i){for(const s of i)if(hc(n,t,s).dist<=e)return!0;return!1}const uc=1,Mh=.18;function Vw(n,t,e,i,s){const r=(s>>9)%5===0?1:2+(s>>10)%2,o=1.35,a=.25,c=[];for(let l=0;l<r;l++)c.push({x:n,y:t,zBottom:e+l*(o+a),height:o,width:uc,depth:.28,angleRad:i,colorHex:yp[(s>>4+l*3)%yp.length]});return c}function E0(n,t,e){let i=1/0;for(const s of e){const r=hc(n,t,s).dist;r<i&&(i=r)}return i}function Ww(n,t){if(t<=.001)return n.map(([o,a])=>[o,a]);let e=0,i=0;for(const[o,a]of n)e+=o,i+=a;e/=n.length,i/=n.length;let s=.5;for(const[o,a]of n)s=Math.max(s,Math.hypot(o-e,a-i));const r=Math.max(.25,1-t/s);return n.map(([o,a])=>[e+(o-e)*r,i+(a-i)*r])}function Xw(n){let t=0;for(let e=0;e<n.length;e++){const[i,s]=n[e],[r,o]=n[(e+1)%n.length];t+=i*o-r*s}return t}function Yw(n,t,e){const i=t[0]-n[0],s=t[1]-n[1],r=Math.hypot(i,s);return r<1e-6?[1,0]:e?[s/r,-i/r]:[-s/r,i/r]}function Kw(n,t,e,i){if(n.length<3||i.length===0)return null;const s=Ww(n,t),r=Xw(s)>=0;let o=null;for(let d=0;d<s.length;d++){const f=s[d],p=s[(d+1)%s.length],_=Math.hypot(p[0]-f[0],p[1]-f[1]);if(_<1.5)continue;const g=(f[0]+p[0])*.5,m=(f[1]+p[1])*.5,M=E0(g,m,i);if(!o||M<o.dist){const[v,x]=Yw(f,p,r);o={mx:g,my:m,nx:v,ny:x,len:_,dist:M}}}if(!o)return null;const a=-o.ny,c=o.nx,l=Math.max(0,o.len*.5-1.2),u=((e>>11)%3-1)*Math.min(1.5,l),h=uc*.5-Mh;return{sx:o.mx+a*u+o.nx*h,sy:o.my+c*u+o.ny*h,angleRad:Math.atan2(o.ny,o.nx)}}function qw(n,t,e,i){return n.some((s,r)=>r!==i&&Math.abs(t-s.x)<s.hw-.05&&Math.abs(e-s.y)<s.hd-.05)}function $w(n,t,e){const i=n[t],s=[[i.x+i.hw,i.y,1,0,i.hd*2],[i.x-i.hw,i.y,-1,0,i.hd*2],[i.x,i.y+i.hd,0,1,i.hw*2],[i.x,i.y-i.hd,0,-1,i.hw*2]];let r=null;for(const[o,a,c,l,u]of s){if(qw(n,o+c*.2,a+l*.2,t))continue;const h=E0(o,a,e);(!r||h<r.dist)&&(r={mx:o,my:a,nx:c,ny:l,span:u,dist:h})}return r}function Zw(n,t,e,i){if(n.length===0||i.length===0)return null;const s=n.map(l=>({x:l.x,y:l.y,hw:Math.max(1.2,l.w-t*2)*.5,hd:Math.max(1.2,l.d-t*2)*.5}));let r=null;for(let l=0;l<s.length;l++){const u=$w(s,l,i);u&&(!r||u.dist<r.dist)&&(r=u)}if(!r)return null;const o=Math.max(0,r.span*.5-1.2),a=((e>>11)%3-1)*Math.min(1.5,o),c=uc*.5-Mh;return{sx:r.mx+-r.ny*a+r.nx*c,sy:r.my+r.nx*a+r.ny*c,angleRad:Math.atan2(r.ny,r.nx)}}function jw(n,t,e,i,s,r,o){const a=Math.round(Math.cos(s)),c=Math.round(Math.sin(s)),l=Math.abs(a)>=Math.abs(c),u=l?Math.sign(a)||1:0,h=l?0:Math.sign(c)||1,d=uc*.5-Mh,f=(l?e:i)*.5-r+d,p=Math.max(.5,(l?i:e)*.25),_=((o>>11)%3-1)*p*.6;return{sx:n+u*f+(l?0:_),sy:t+h*f+(l?_:0),angleRad:Math.atan2(h,u)}}function Jw(n,t,e,i,s,r,o,a,c,l,u){if(r==="detached_house"||r==="warehouse")return;const h=o.find(m=>m.role==="lower"),d=h??o.find(m=>m.role==="ground");if(!d||(a>>7)%10>=8||!Gw(n,t,Math.max(e,i)*.5+18,c))return;const f=h?h.zBottom+.25:d.zBottom+d.height+.25,p=l&&l.length>=3?Kw(l,d.insetMeters,a,c):null,_=!p&&u&&u.length>0?Zw(u,d.insetMeters,a,c):null,g=p??_??jw(n,t,e,i,s,d.insetMeters,a);return Vw(g.sx,g.sy,f,g.angleRad,a)}function Qw(n,t,e,i,s,r,o){if(Math.abs(e-i)<.5)return;const c=(s+1)*_e,l=r*_e,u=s*Rt+Rt-1,h=(s+1)*Rt,d=_e,f=e>i?1:-1;for(let p=0;p<Rt;p++){const _=r*Rt+p;t.isRamp(u,_)||t.isRamp(h,_)||n.push({x0:c,y0:l+p*o,x1:c,y1:l+(p+1)*o,zBottom:Math.min(e,i),zTop:Math.max(e,i),batterX:f*d,batterY:0})}}function tR(n,t,e,i,s,r,o){if(Math.abs(e-i)<.5)return;const c=s*_e,l=(r+1)*_e,u=r*Rt+Rt-1,h=(r+1)*Rt,d=_e,f=e>i?1:-1;for(let p=0;p<Rt;p++){const _=s*Rt+p;t.isRamp(_,u)||t.isRamp(_,h)||n.push({x0:c+p*o,y0:l,x1:c+(p+1)*o,y1:l,zBottom:Math.min(e,i),zTop:Math.max(e,i),batterX:0,batterY:f*d})}}function eR(n,t,e,i,s,r,o,a){const c=s*r+i,l=t.terrainCells[c];if(l){if(i+1<r&&!l.slopeEast){const u=t.terrainCells[c+1];u&&Qw(n,e,l.z,u.z,i,s,a)}if(s+1<o&&!l.slopeSouth){const u=t.terrainCells[c+r];u&&tR(n,e,l.z,u.z,i,s,a)}}}function nR(n,t){if(!t||n.terrainCells.length===0)return[];const e=n.spec.chunksX*Pn,i=n.spec.chunksY*Pn,s=_e/Rt,r=[];for(let o=0;o<i;o++)for(let a=0;a<e;a++)eR(r,n,t,a,o,e,i,s);return r}function T0(n,t,e){const i=Math.max(0,Math.min(1,e)),s=Math.round((n>>16&255)*(1-i)+(t>>16&255)*i),r=Math.round((n>>8&255)*(1-i)+(t>>8&255)*i),o=Math.round((n&255)*(1-i)+(t&255)*i);return s<<16|r<<8|o}function vh(n,t,e){const i=.5+.5*Math.sin(n*.03+e%17)*Math.cos(t*.03-e%13);return T0(4153874,5078031,i)}function A0(n,t,e){const i=.5+.5*Math.sin(n*.04+e%11)*Math.cos(t*.04+e%7);return T0(13358561,14870768,i)}function Sp(n,t,e,i,s,r){if(!n)return{z:r,zNW:r,zNE:r,zSW:r,zSE:r};const o=i*.5,a=s*.5;return{z:n.meshHeightAt(t,e)+r,zNW:n.meshHeightAt(t-o,e-a)+r,zNE:n.meshHeightAt(t+o,e-a)+r,zSW:n.meshHeightAt(t-o,e+a)+r,zSE:n.meshHeightAt(t+o,e+a)+r}}function b0(n,t,e,i,s,r){const o=s-e,a=r-i,c=o*o+a*a,l=c>1e-6?Math.max(0,Math.min(1,((n-e)*o+(t-i)*a)/c)):0;return Math.hypot(n-(e+o*l),t-(i+a*l))}function w0(n,t){let e=1/0,i=-1/0,s=1/0,r=-1/0;for(const[o,a]of n)o<e&&(e=o),o>i&&(i=o),a<s&&(s=a),a>r&&(r=a);return{minX:e-t,maxX:i+t,minY:s-t,maxY:r+t}}function Rr(n,t,e){let i=!1;for(let s=0,r=e.length-1;s<e.length;r=s++){const[o,a]=e[s],[c,l]=e[r];a>t!=l>t&&n<(c-o)*(t-a)/(l-a+1e-12)+o&&(i=!i)}return i}function iR(n,t,e,i,s,r){if(n+e<r.minX||n-e>r.maxX||t+i<r.minY||t-i>r.maxY)return!1;const o=r.polygon;if(Rr(n,t,o)||Rr(n-e,t-i,o)||Rr(n+e,t-i,o)||Rr(n-e,t+i,o)||Rr(n+e,t+i,o))return!0;for(let a=0,c=o.length-1;a<o.length;c=a++)if(b0(n,t,o[c][0],o[c][1],o[a][0],o[a][1])<=s)return!0;return!1}function sR(n,t,e,i,s,r){if(n+e<r.minX||n-e>r.maxX||t+i<r.minY||t-i>r.maxY)return!1;const o=r.halfWidth+s,a=r.points;for(let c=0;c+1<a.length;c++)if(b0(n,t,a[c][0],a[c][1],a[c+1][0],a[c+1][1])<=o)return!0;return!1}function Ep(n,t,e,i,s){if(!n)return!1;const r=Math.hypot(i,s);for(const o of n.edges)if(sR(t,e,i,s,r,o))return!0;for(const o of n.junctions)if(iR(t,e,i,s,r,o))return!0;return!1}function rR(n,t,e){const i=[];for(const[s,r]of n.edges){const o=t.get(s);if(!o||o.kind!=="road"||r.centerline.length<2)continue;const a=r.centerline[Math.floor(r.centerline.length/2)],c=e?e.heightAt(a[0],a[1]):0;if(Lb(o,c)!=="ground")continue;const l=oi(o.roadProfile);i.push({points:r.centerline,halfWidth:l,...w0(r.centerline,l)})}return i}function oR(n,t){const e=[];for(const i of n.nodes.values()){if(i.carriageway.length<3)continue;i.arms.some(r=>t.get(r.edgeId)?.elevationMode!=="viaduct")&&e.push({polygon:i.carriageway,...w0(i.carriageway,0)})}return e}function aR(n,t){const e=ac(n.nodes,n.edges),i=new Map(n.edges.map(s=>[s.id,s]));return{edges:rR(e,i,t),junctions:oR(e,i)}}function yh(n,t,e,i,s,r,o,a,c){const l=Sp(n,e,i,s,r,o),u=Math.max(l.zNW,l.zNE,l.zSW,l.zSE)-Math.min(l.zNW,l.zNE,l.zSW,l.zSE),h=Ep(c,e,i,s*.5,r*.5);if(!h&&(!n||u<=.05)){t.push({x:e,y:i,...l,w:s,d:r,colorHex:a});return}const d=h?2:2.5,f=Math.max(1,Math.round(s/d)),p=Math.max(1,Math.round(r/d)),_=s/f,g=r/p,m=e-s*.5,M=i-r*.5;for(let v=0;v<p;v++)for(let x=0;x<f;x++){const w=m+(x+.5)*_,E=M+(v+.5)*g;if(h&&Ep(c,w,E,_*.5,g*.5))continue;const b=Sp(n,w,E,_,g,o);t.push({x:w,y:E,...b,w:_,d:g,colorHex:a})}}function cR(n,t,e){if(!n)return!1;if(n.evaluate(t,e).slopeRadians>.25)return!0;const{minZ:i,maxZ:s}=y0(n,t,e,re*.9,re*.9);return s-i>=1.5}const lR=new Set(["paint_shop","crusher"]),uR=6;function hR(n,t,e,i,s){const r=Ce,o=re,a=uR;for(const c of n.objects??[]){if(!lR.has(c.kind))continue;const l=Math.max(0,Math.floor((c.x-a)/o)-t*r),u=Math.min(r-1,Math.floor((c.x+a)/o)-t*r),h=Math.max(0,Math.floor((c.y-a)/o)-e*r),d=Math.min(r-1,Math.floor((c.y+a)/o)-e*r);for(let f=h;f<=d;f++){const p=f*r;for(let _=l;_<=u;_++)i[p+_]=1,s[p+_]=1}}}function dR(n,t,e,i,s,r,o,a){const c=o*Ce+r,[l,u]=uo(i,s,r,o),h=gh(n,e,l,u),d=cR(t,l,u),f=Aw(n,i,s,r,o,l,u);a.roles[c]=f.role,a.zoneIds[c]=f.zoneId,a.heightMults[c]=f.heightMultiplier,a.graphBlocked[c]=h.blocked?1:0,a.steepSlope[c]=d?1:0,a.blocked[c]=h.blocked||f.role!=="water"&&f.role!=="plaza"&&d?1:0,a.facings[c]=xw(h.bestNormal.nx,h.bestNormal.ny)}function fR(n,t,e,i,s){const r=Ce,o=r*r,a={blocked:new Uint8Array(o),graphBlocked:new Uint8Array(o),steepSlope:new Uint8Array(o),occupied:new Uint8Array(o),roles:new Array(o).fill("plaza"),zoneIds:new Array(o).fill(""),heightMults:new Float32Array(o),facings:new Float32Array(o),surfaceKinds:new Array(o).fill("plaza")};for(let c=0;c<r;c++)for(let l=0;l<r;l++)dR(n,t,e,i,s,l,c,a);return hR(n,i,s,a.blocked,a.graphBlocked),a}function Tp(n,t,e,i,s,r,o,a,c,l){const u=a*Ce+o;if(i.occupied[u]=1,i.surfaceKinds[u]="park",!l.includeVisualDetails)return;const[h,d]=uo(s,r,o,a);yh(e,l.parkPads,h,d,re,re,Ha,vh(h,d,n.spec.seed),l.carriagewayMask),S0(n,t,l.grassClumps,e,h,d,re*.96,re*.96,18+c%13,n.spec.seed+o*17+a*31),wA({cx:h,cy:d,size:re,seed:n.spec.seed,isClear:(f,p)=>pR(n,t,f,p),groundAt:(f,p)=>(e?e.meshHeightAt(f,p):0)+Ha},l.parkTrees)}function pR(n,t,e,i){if(n.edges.length===0)return!0;const s=gh(n,t,e,i);return!s.blocked&&s.minRoadDist>=s.minClearance+Mw}function ya(n,t,e,i,s,r,o,a){if(!a.includeVisualDetails)return;const[c,l]=o,u=c*re,h=l*re,d=e*ge+(s+c*.5)*re,f=i*ge+(r+l*.5)*re;yh(t,a.plazaPads,d,f,u,h,Ha,A0(d,f,n.spec.seed),a.carriagewayMask)}function mR(n,t,e,i,s,r,o){const a=r*Ce+s;t.occupied[a]=1,t.surfaceKinds[a]="water";const[c,l]=uo(e,i,s,r);yh(n,o.waterPads,c,l,re,re,M0,165063)}function Sa(n,t,e,i,s){const r=Ce;for(let o=0;o<i[1];o++){const a=(e+o)*r+t;for(let c=0;c<i[0];c++)n.occupied[a+c]=1,n.surfaceKinds[a+c]=s}}function hc(n,t,e){const i=e.x1-e.x0,s=e.y1-e.y0,r=i*i+s*s,o=r>1e-6?Math.max(0,Math.min(1,((n-e.x0)*i+(t-e.y0)*s)/r)):0,a=e.x0+i*o,c=e.y0+s*o;return{x:a,y:c,dist:Math.hypot(n-a,t-c)}}function gR(n,t,e,i,s,r){const o=[];for(let a=0;a<n.length;a++){const c=n[a],l=n[(a+1)%n.length],u=(c[0]-t)*i+(c[1]-e)*s-r,h=(l[0]-t)*i+(l[1]-e)*s-r;if(u<=0&&o.push(c),u<=0&&h>0||u>0&&h<=0){const d=u/(u-h);o.push([c[0]+(l[0]-c[0])*d,c[1]+(l[1]-c[1])*d])}}return o}function _R(n){let t=0;for(let e=0;e<n.length;e++){const[i,s]=n[e],[r,o]=n[(e+1)%n.length];t+=i*o-r*s}return Math.abs(t)*.5}function xR(n,t,e,i){let s=e,r=0,o=0;for(const a of i){const c=Math.hypot(a.x1-a.x0,a.y1-a.y0);if(c<1)continue;const l=(a.x1-a.x0)/c,u=(a.y1-a.y0)/c;if(Math.abs(l)<=.12||Math.abs(u)<=.12)continue;const h=hc(n,t,a);h.dist>=s||h.dist<.5||(s=h.dist,r=(h.x-n)/h.dist,o=(h.y-t)/h.dist)}return r!==0||o!==0?{nx:r,ny:o}:null}function MR(n,t,e,i,s){const r=xR(n,t,Math.max(e,i)*.5+18,s);if(!r)return;const o=e*.5,a=i*.5,c=[[n-o,t+a],[n+o,t+a],[n+o,t-a],[n-o,t-a]];let l=1/0,u=-1/0;for(const[f,p]of c){const _=(f-n)*r.nx+(p-t)*r.ny;l=Math.min(l,_),u=Math.max(u,_)}const h=u-Math.min(3.8,(u-l)*.35),d=gR(c,n,t,r.nx,r.ny,h);if(!(d.length<3||_R(d)<e*i*.45))return d}function vR(n,t,e,i){const s=i.x-e.x,r=i.y-e.y,o=s*s+r*r;if(o<1e-6)return 1/0;const a=Math.max(0,Math.min(1,((n-e.x)*s+(t-e.y)*r)/o));return Math.hypot(n-(e.x+s*a),t-(e.y+r*a))}function R0(n,t,e,i){for(const s of n.edges){if(s.kind!=="rail")continue;const r=t.get(s.from),o=t.get(s.to);if(!r||!o||vR(e,i,r,o)>9)continue;const a=Math.abs(o.x-r.x)>=Math.abs(o.y-r.y);let c=8;s.elevationMode==="viaduct"?c=Qs(s.viaductHeightMeters):s.elevationMode==="custom"&&(c=s.customHeightMeters??8);const l=p0(s.roadProfile),u=o.x-r.x,h=o.y-r.y,d=Math.max(1e-6,u*u+h*h),f=Math.max(0,Math.min(1,((e-r.x)*u+(i-r.y)*h)/d));return{offset:c,alongX:a,railHalfWidth:l,railCenterX:r.x+u*f,railCenterY:r.y+h*f}}return null}function yR(n,t,e,i,s){for(const r of s){const[o,a]=uo(e,i,r.bx,r.by),c=R0(n,t,o,a);if(c)return c}return null}function SR(n,t,e,i,s,r,o,a){const c=i.railHalfWidth+1.2,l=n+i.offset,u=5.2,h=c+o*.5,d=i.alongX?{x:s,y:r-h,w:t,d:o}:{x:s-h,y:r,w:o,d:e},f=i.alongX?{x:s,y:r+h,w:t,d:o}:{x:s+h,y:r,w:o,d:e},p=_h("station_complex","flat_parapet",n,n,1,a),_=p.find(b=>b.role==="base"),g=p.find(b=>b.role==="ground"),m=g.zBottom+g.height,M=l-.8,v=2+a%4,x=v*3.2,w=l+u+1.4,E=[_,g];return M>m+.1&&E.push({role:"lower",moduleId:"lower_sign",zBottom:m,height:M-m,repeatY:1,insetMeters:.12}),E.push({role:"lower",moduleId:"base_stone",zBottom:M,height:.8,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:d},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:f},{role:"lower",moduleId:"lower_sign",zBottom:l+u,height:1.4,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:w,height:x,repeatY:v,insetMeters:.3},{role:"crown",moduleId:"crown_parapet",zBottom:w+x,height:1.2,repeatY:1,insetMeters:.35}),E}function ER(n,t,e,i,s,r,o,a,c){if(n+t-.8>n+3)return[{x:r,y:o,w:a,d:c}];const u=e+i*.5;return s?[{x:r,y:o-u,w:a,d:i},{x:r,y:o+u,w:a,d:i}]:[{x:r-u,y:o,w:i,d:c},{x:r+u,y:o,w:i,d:c}]}function TR(n,t,e,i,s,r){const o=re;let a=1/0,c=-1/0,l=1/0,u=-1/0;for(const y of i)a=Math.min(a,y.bx),c=Math.max(c,y.bx),l=Math.min(l,y.by),u=Math.max(u,y.by);const h=t*ge+(a+c+1)*.5*o,d=e*ge+(l+u+1)*.5*o,f=Math.max(8,(c-a+1)*o-1.2),p=Math.max(8,(u-l+1)*o-1.2),_=n?n.meshHeightAt(h,d):0,g=za(t*31+a,e*31+l,i.length,r);if(!s){const y=_h("station_complex","flat_parapet",_,_,1,g);return{kind:"station_complex",footprintShape:"box",cx:t,cy:e,bx:a,by:l,x:h,y:d,w:f,d:p,baseZ:_,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:y,collisionParts:[{x:h,y:d,w:f,d:p}]}}const m=s.railHalfWidth+1.2,M=Math.max(1.8,((s.alongX?p:f)-m*2)*.5),v=m*2+M*2,x=s.alongX?h:s.railCenterX,w=s.alongX?s.railCenterY:d,E=s.alongX?f:Math.max(f,v),b=s.alongX?Math.max(p,v):p,C=ER(_,s.offset,m,M,s.alongX,x,w,E,b),A=SR(_,E,b,s,x,w,M,g);return{kind:"station_complex",footprintShape:"box",cx:t,cy:e,bx:a,by:l,x,y:w,w:E,d:b,baseZ:_,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:A,collisionParts:C}}function C0(n,t,e,i,s,r,o){const a=Ce;if(r<0||o<0||r>=a||o>=a)return!1;const c=o*a+r;if(e.occupied[c]||e.roles[c]!=="station"||e.steepSlope[c])return!1;if(!e.graphBlocked[c])return!0;const[l,u]=uo(i,s,r,o);return R0(n,t,l,u)!==null}function AR(n,t,e,i,s,r,o,a){const c=Ce,l=[],u=[{bx:r,by:o}];for(a[o*c+r]=1;u.length>0;){const h=u.pop();l.push(h);for(const[d,f]of[[1,0],[-1,0],[0,1],[0,-1]]){const p=h.bx+d,_=h.by+f;if(!C0(n,t,e,i,s,p,_))continue;const g=_*c+p;a[g]||(a[g]=1,u.push({bx:p,by:_}))}}return l}function bR(n,t,e,i,s,r,o){for(const a of r)Sa(e,a.bx,a.by,[1,1],"plaza"),ya(n,t,i,s,a.bx,a.by,[1,1],o)}function wR(n,t,e,i,s,r,o){const a=Ce,c=new Uint8Array(a*a);for(let l=0;l<a;l++)for(let u=0;u<a;u++){if(c[l*a+u]||!C0(n,t,i,s,r,u,l))continue;const h=AR(n,t,i,s,r,u,l,c);if(bR(n,e,i,s,r,h,o),o.skipBuildings)continue;const d=yR(n,t,s,r,h);o.buildings.push(TR(e,s,r,h,d,n.spec.seed))}}function RR(n,t,e,i,s,r,o,a,c){const l=Ce,u=a*l+o;if(i.occupied[u])return;const h=i.roles[u],d=za(s*l+o,r*l+a,h.length,n.spec.seed);if(i.graphBlocked[u]){Sa(i,o,a,[1,1],"plaza"),ya(n,e,s,r,o,a,[1,1],c);return}if(h==="water"){mR(e,i,s,r,o,a,c);return}if(i.steepSlope[u]){Tp(n,t,e,i,s,r,o,a,d,c);return}const f=v0(vw[h],d);if(f==="park_greenery"){Tp(n,t,e,i,s,r,o,a,d,c);return}if(f==="plaza_pavement"){Sa(i,o,a,[1,1],"plaza"),ya(n,e,s,r,o,a,[1,1],c);return}const p=Dw(i,o,a,h,d);Sa(i,o,a,p,"plaza"),ya(n,e,s,r,o,a,p,c),c.skipBuildings||c.buildings.push(Bw(n,t,e,s,r,o,a,p,f,i.heightMults[u],i.facings[u],d,c.roadSegments,c.includeVisualDetails?c.grassClumps:void 0))}function Jo(n,t,e){const i=Math.max(0,Math.min(n.length-1,e)),s=n[i];return s[Math.max(0,Math.min(s.length-1,t))]}function CR(n,t,e,i){return n==="plaza"?A0(t,e,i):vh(t,e,i)}function IR(n,t,e,i,s){const r=[Jo(e,i,s),Jo(e,i+1,s),Jo(e,i,s+1),Jo(e,i+1,s+1)],o=cw(r[0]==="water",r[1]==="water",r[2]==="water",r[3]==="water");if(o===0)return null;const a=re,c=(i+1)*a,l=(s+1)*a,u=a*.5,h=[[c-u,l-u],[c+u,l-u],[c-u,l+u],[c+u,l+u]],d=(m,M)=>t?t.meshHeightAt(m,M):0,f=h.map(([m,M])=>d(m,M)),p=r.findIndex(m=>m!=="water"),_=p>=0?CR(r[p],h[p][0],h[p][1],n.spec.seed):vh(c,l,n.spec.seed),g=d(c,l);return{cx:c,cy:l,size:a,mask:o,mode:r.includes("park")?"park_curve":"plaza_wall",zLand:g+Ha,zWater:g+M0,zCorners:f,landColorHex:_}}function PR(n,t,e){const i=e.surfaceGrid;if(!i||i.length===0)return;const s=i[0].length,r=i.length;for(let o=-1;o<r;o++)for(let a=-1;a<s;a++){const c=IR(n,t,i,a,o);c&&e.dualWaterCells.push(c)}}function LR(n,t,e,i){const s=i.surfaceGrid;if(!s)return;const r=Ce;for(let o=0;o<r;o++){const a=o*r,c=s[e*r+o];for(let l=0;l<r;l++)c[t*r+l]=n.surfaceKinds[a+l]}}function I0(n,t,e,i,s,r){const o=Ce,a=fR(n,t,e,i,s);wR(n,e,t,a,i,s,r);for(let c=0;c<o;c++)for(let l=0;l<o;l++)RR(n,e,t,a,i,s,l,c,r);LR(a,i,s,r)}function Sh(n,t){const e=[];for(const i of n.edges){if(i.kind!=="road")continue;const s=t.get(i.from),r=t.get(i.to);if(!s||!r)continue;const o=[{x:s.x,y:s.y},...(i.controlPoints??[]).map(([c,l])=>({x:c,y:l})),{x:r.x,y:r.y}],a=i.elevationMode==="viaduct"?void 0:oi(i.roadProfile)+Math.max(hn[i.sidewalkLeft],hn[i.sidewalkRight])+2;for(let c=0;c+1<o.length;c++)e.push({x0:o[c].x,y0:o[c].y,x1:o[c+1].x,y1:o[c+1].y,clearanceHalf:a})}return e}function Eh(n,t){const e=t?.includeVisualDetails??!0,i=n.terrainCells.length>0?We(n):void 0,s=new Map(n.nodes.map(a=>[a.id,a])),r=n.precomputed,o={includeVisualDetails:e,roadSegments:r?.roadSegments??Sh(n,s),carriagewayMask:e?aR(n,i):void 0,buildings:[],parkPads:[],plazaPads:[],waterPads:[],waterShoreCurves:[],dualWaterCells:r?.dualWaterCells?r.dualWaterCells.slice():[],grassClumps:[],parkTrees:[],retainingWalls:e?nR(n,i):[],surfaceGrid:e?Array.from({length:n.spec.chunksY*Ce},()=>Array(n.spec.chunksX*Ce).fill("plaza")):null};for(let a=0;a<n.spec.chunksY;a++)for(let c=0;c<n.spec.chunksX;c++)I0(n,i,s,c,a,o);return r?.dualWaterCells||PR(n,i,o),o.surfaceGrid=null,o}function DR(n){const t=n.terrainCells.length>0?We(n):void 0,e=new Map(n.nodes.map(s=>[s.id,s])),i={includeVisualDetails:!1,skipBuildings:!0,roadSegments:n.precomputed?.roadSegments??Sh(n,e),buildings:[],parkPads:[],plazaPads:[],waterPads:[],grassClumps:[],parkTrees:[],surfaceGrid:Array.from({length:n.spec.chunksY*Ce},()=>Array(n.spec.chunksX*Ce).fill("plaza"))};for(let s=0;s<n.spec.chunksY;s++)for(let r=0;r<n.spec.chunksX;r++)I0(n,t,e,r,s,i);return i.surfaceGrid??[]}function NR(n){const t=n.terrainCells.length>0?We(n):void 0,e=new Map(n.nodes.map(o=>[o.id,o])),i=Sh(n,e),s=Eh({...n,precomputed:void 0}),r=n.objects?.map(o=>o.heightMode==="manual"||!t?o:{...o,z:t.meshHeightAt(o.x,o.y)});return{...n,...r?{objects:r}:{},precomputed:{objectZPrebaked:!0,roadSegments:i,dualWaterCells:s.dualWaterCells}}}const Me={x:-Math.SQRT1_2,y:-Math.SQRT1_2},kn=.55;function Ap(n,t,e){return(t[0]-n[0])*(e[1]-n[1])-(t[1]-n[1])*(e[0]-n[0])}function P0(n){const t=[...n].sort((s,r)=>s[0]-r[0]||s[1]-r[1]);if(t.length<=2)return t;const e=[];for(const s of t){for(;e.length>=2&&Ap(e[e.length-2],e[e.length-1],s)<=0;)e.pop();e.push(s)}const i=[];for(let s=t.length-1;s>=0;s--){const r=t[s];for(;i.length>=2&&Ap(i[i.length-2],i[i.length-1],r)<=0;)i.pop();i.push(r)}return e.slice(0,-1).concat(i.slice(0,-1))}function Ga(n,t,e=0){const i=s=>{const r=Math.max(0,s)*kn;return n.map(([o,a])=>[o+Me.x*r,a+Me.y*r])};return P0([...i(e),...i(t)])}function Th(n){const e=n.layers.reduce((i,s)=>Math.max(i,s.zBottom+s.height),0)+(n.roofHeight??0);return n.footprintPolygon&&n.footprintPolygon.length>=3?[{polygon:P0(n.footprintPolygon),height:e}]:n.footprintShape==="rounded_barrel"?[{polygon:xh(n.x,n.y,n.w,n.d),height:e}]:n.collisionParts.map(i=>({polygon:[[i.x-i.w/2,i.y-i.d/2],[i.x+i.w/2,i.y-i.d/2],[i.x+i.w/2,i.y+i.d/2],[i.x-i.w/2,i.y+i.d/2]],height:e}))}function UR(n){const t=-Me.x*kn,e=-Me.y*kn,i=n/Math.hypot(t,1,e);return{x:t*i,y:i,z:e*i}}const ho=.06;function L0(n,t,e){const i=[];for(let s=0;s+8<n.length;s+=9){let r=!0;const o=[];for(let a=0;a<3;a++){const c=n[s+a*3],l=n[s+a*3+2],u=n[s+a*3+1]-t(c,l);u<e&&(r=!1),o.push(u)}if(r)for(let a=0;a<3;a++){const c=o[a]*kn,l=n[s+a*3]+Me.x*c,u=n[s+a*3+2]+Me.y*c;i.push(l,t(l,u)+ho,u)}}return new Float32Array(i)}const qr=.55,je=new Float64Array(8),Je=new Float64Array(8),ws=new Int32Array(8),$r=new Int32Array(16);function OR(n,t,e,i,s){return(n[i]-n[e])*(t[s]-t[e])-(t[i]-t[e])*(n[s]-n[e])}function FR(){for(let n=0;n<8;n++)ws[n]=n;for(let n=1;n<8;n++){const t=ws[n],e=je[t],i=Je[t];let s=n-1;for(;s>=0;){const r=ws[s],o=je[r];if(o<e||o===e&&Je[r]<=i)break;ws[s+1]=r,s--}ws[s+1]=t}}function bp(n,t,e,i){let s=0,r=n;for(;r!==t;){const o=ws[r];for(;s>=2&&OR(je,Je,$r[i+s-2],$r[i+s-1],o)<=0;)s--;$r[i+s++]=o,r+=e}return s}function tO(n,t,e,i,s,r,o,a,c){const l=Math.cos(s),u=Math.sin(s),h=r*.5,d=o*.5,f=Math.max(0,a)*kn,p=Math.max(0,c)*kn,_=Me.x*f,g=Me.y*f,m=Me.x*p,M=Me.y*p,v=e+l*h-u*d,x=i+u*h+l*d,w=e+l*h+u*d,E=i+u*h-l*d,b=e-l*h+u*d,C=i-u*h-l*d,A=e-l*h-u*d,y=i-u*h+l*d;je[0]=v+_,Je[0]=x+g,je[1]=w+_,Je[1]=E+g,je[2]=b+_,Je[2]=C+g,je[3]=A+_,Je[3]=y+g,je[4]=v+m,Je[4]=x+M,je[5]=w+m,Je[5]=E+M,je[6]=b+m,Je[6]=C+M,je[7]=A+m,Je[7]=y+M,FR();const I=bp(0,8,1,0),F=bp(7,-1,-1,8);let D=0;for(let B=0;B<I-1;B++){const Z=$r[B];n[D]=je[Z],t[D]=Je[Z],D++}for(let B=0;B<F-1;B++){const Z=$r[8+B];n[D]=je[Z],t[D]=Je[Z],D++}const z=n[D-1],X=t[D-1];for(let B=D;B<8;B++)n[B]=z,t[B]=X;return D}const D0=20;function N0(n,t){return(t+32768)*65536+(n+32768)}function Su(n,t,e){let i=!1;for(let s=0,r=n.length-1;s<n.length;r=s++){const o=n[s][0],a=n[s][1],c=n[r][0],l=n[r][1];a>e!=l>e&&t<(c-o)*(e-a)/(l-a)+o&&(i=!i)}return i}function kR(n){let t=1/0,e=-1/0,i=1/0,s=-1/0;for(let r=0;r<n.length;r++){const o=n[r][0],a=n[r][1];o<t&&(t=o),o>e&&(e=o),a<i&&(i=a),a>s&&(s=a)}return{poly:n,minX:t,maxX:e,minY:i,maxY:s}}function BR(n,t){const e=D0,i=kR(t),s=Math.floor(i.minX/e),r=Math.floor(i.maxX/e),o=Math.floor(i.minY/e),a=Math.floor(i.maxY/e);for(let c=o;c<=a;c++)for(let l=s;l<=r;l++){const u=N0(l,c),h=n.get(u);h?h.push(i):n.set(u,[i])}}function HR(n,t,e){return t<n.minX||t>n.maxX||e<n.minY||e>n.maxY?!1:Su(n.poly,t,e)}function zR(n){const t=D0,e=new Map;let i=0;for(let s=0;s<n.length;s++){const r=n[s];r.length<3||(i++,BR(e,r))}return{polygonCount:i,isShadowedAt(s,r){const o=e.get(N0(Math.floor(s/t),Math.floor(r/t)));if(!o)return!1;for(let a=0;a<o.length;a++)if(HR(o[a],s,r))return!0;return!1}}}function U0(n,t,e,i,s){if(s==="rounded_barrel")return xh(n,t,e,i);const r=e*.5,o=i*.5;return[[n-r,t+o],[n+r,t+o],[n+r,t-o],[n-r,t-o]]}function O0(n,t){if(t<=.001)return n.map(([o,a])=>[o,a]);let e=0,i=0;for(const[o,a]of n)e+=o,i+=a;e/=n.length,i/=n.length;let s=.5;for(const[o,a]of n)s=Math.max(s,Math.hypot(o-e,a-i));const r=Math.max(.25,1-t/s);return n.map(([o,a])=>[e+(o-e)*r,i+(a-i)*r])}function F0(n,t){return t.customBox?[t.customBox]:n.footprintShape.startsWith("tetromino_")&&n.collisionParts.length>0?n.collisionParts:[{x:n.x,y:n.y,w:n.w,d:n.d}]}function k0(n,t,e){if(!t.customBox&&n.footprintPolygon&&n.footprintPolygon.length>=3)return O0(n.footprintPolygon,t.insetMeters);const i=Math.max(1.2,e.w-t.insetMeters*2),s=Math.max(1.2,e.d-t.insetMeters*2),r=t.customBox?"box":n.footprintShape;return U0(e.x,e.y,i,s,r)}function B0(n){const t=n.layers[n.layers.length-1];return t?t.zBottom+t.height:n.baseZ}function H0(n){const t=n.layers[n.layers.length-1];return t?F0(n,t).map(e=>k0(n,t,e)):[]}function z0(n){return n.layers.reduce((t,e)=>e.role==="ground"||e.role==="lower"||e.role==="mid"?t+e.repeatY:t,0)}const GR=.36,VR=.035,WR=16,XR=.4,YR=6,wp=10;function Es(n,t,e,i){return[[n,t],[e,t],[e,i],[n,i]]}const KR={R:[Es(0,0,1.3,10),Es(1.3,0,4.6,1.3),[[4.6,0],[5.9,1.3],[5.9,4],[4.6,5.3]],Es(1.3,4,4.6,5.3),[[2.4,5.3],[3.9,5.3],[6,10],[4.5,10]]],H:[Es(0,0,1.3,10),Es(4.7,0,6,10),Es(1.3,4.35,4.7,5.65)]};function qR(n,t,e){const i=GR*e,s=i-VR*e,r=WR,o=(a,c)=>[n+a*Math.cos(c/r*Math.PI*2),t+a*Math.sin(c/r*Math.PI*2)];return Array.from({length:r},(a,c)=>[o(i,c),o(i,c+1),o(s,c+1),o(s,c)])}function $R(n,t,e,i){const s=XR*i/wp;return KR[n].map(r=>r.map(([o,a])=>[t+(o-YR/2)*s,e+(a-wp/2)*s]))}const ZR={concrete:12434356,urethane_gray:10988978,urethane_green:6262144,sheet:13225423},jR=[["concrete",.4],["urethane_gray",.3],["urethane_green",.08],["sheet",.22]],Rp=.92,JR=1.06,QR=13816009,tC=.7;function eC(n){let t=0;for(const[e,i]of jR)if(t+=i,n<t)return e;return"sheet"}function nC(n,t){const e=i=>Math.min(255,Math.round((n>>i&255)*t));return e(16)<<16|e(8)<<8|e(0)}function Ah(n){const t=_0((q0(n)^795548986)>>>0),e=eC(t()),i=Rp+t()*(JR-Rp),s=t()<tC?QR:n.colorHex;return{surface:e,colorHex:nC(ZR[e],i),penthouseColorHex:s}}const bh=.6,Qo=.6,iC=32,sC=3.5,Cp=3,Eu=.6,rC=2,oC=2.4,aC=2.8,Va=1.24,Ip=.76,cC=1.7,Wa=.05,Pp=1,lC=8,uC=200,hC=48,Lp=3,Dp=1.2,dC=2.2,Np=10,Up=20,fC=31,pC=45,mC=.5,gC=.1,_C=2,xC=400,MC=.3,vC=.15,Tu=1.65,Xa=1,Ya=10*Math.PI/180,G0=.8,yC=12,SC=5,Fr=.3,EC=1.5,TC=1,AC=["shibuya","akihabara","shinjuku"],Op=[15680580,3900150,16096779,1096065,14870768,15485081];function V0(n){return n.roofShape==="flat_parapet"||n.roofShape==="stepped_crown"}function Ci(n){let t=0;for(let e=0;e<n.length;e++){const[i,s]=n[e],[r,o]=n[(e+1)%n.length];t+=i*o-r*s}return t/2}function bC(n,t){const e=Ci(n)>=0?1:-1;let i=Number.POSITIVE_INFINITY;for(let s=0;s<n.length;s++){const[r,o]=n[s],[a,c]=n[(s+1)%n.length],l=Math.hypot(a-r,c-o);if(l<1e-9)continue;const u=((a-r)*(t[1]-o)-(c-o)*(t[0]-r))/l;i=Math.min(i,u*e)}return i}function W0(n,t,e){return[[e.x0,e.y0],[e.x1,e.y0],[e.x1,e.y1],[e.x0,e.y1]].every(s=>bC(n.rings[t],s)>=bh-1e-9)?n.taken.every(s=>s.ring!==t||e.x1+Qo<=s.x0||s.x1+Qo<=e.x0||e.y1+Qo<=s.y0||s.y1+Qo<=e.y0):!1}function wh(n){const t=n.map(i=>i[0]),e=n.map(i=>i[1]);return[Math.min(...t),Math.min(...e),Math.max(...t),Math.max(...e)]}function ts(n,t,e){const[i,s,r,o]=wh(n.rings[t]),a=e.w+(e.aisleX??0),c=e.d+(e.aisleY??0);for(let l=0;l<iC;l++){const u=i+n.rand()*Math.max(0,r-i-a),h=s+n.rand()*Math.max(0,o-s-c),d={x0:u,y0:h,x1:u+a,y1:h+c};if(W0(n,t,d))return n.taken.push({ring:t,...d}),[u+e.w/2,h+e.d/2]}return null}function fo(n){return n==="office_building"||n==="commercial_building"}function wC(n){let t=0;return n.forEach((e,i)=>{Math.abs(Ci(e))>Math.abs(Ci(n[t]))&&(t=i)}),t}function RC(n,t,e){if(t.b.roofShape!=="flat_parapet"||t.floors<4)return null;const i=Math.abs(Ci(n.rings[t.main]))*(.08+n.rand()*.07),s=1+n.rand();let r=Math.max(Cp,Math.sqrt(i*s)),o=Math.max(Cp,i/r);n.rand()<.5&&([r,o]=[o,r]);const a=ts(n,t.main,{w:r,d:o});if(!a)return null;const c={kind:"penthouse",x:a[0],y:a[1],w:r,d:o,z:t.z,h:sC,ring:t.main,colorHex:t.finish.penthouseColorHex};return e.push(c),c}function CC(n,t,e,i){if(t.floors<4||t.floors>9||n.rand()>=.5)return;const s=n.rand()<.5?3:2,r=2,o=Eu+rC;if(e&&e.w>=s+.4&&e.d>=r+.4){const c=e.z+e.h;i.push({kind:"water_tank",x:e.x,y:e.y,w:s,d:r,z:c,h:o,ring:e.ring});return}const a=ts(n,t.main,{w:s,d:r});a&&i.push({kind:"water_tank",x:a[0],y:a[1],w:s,d:r,z:t.z,h:o,ring:t.main})}function IC(n){return n.floors<10||!fo(n.b.kind)?0:n.roofArea*n.floors>5e3?2:1}function PC(n){const t=n.roofArea*n.floors;return n.floors<5||!fo(n.b.kind)||t<2e3?0:t>6e3?2:1}function LC(n,t){return n.b.kind==="mansion_building"?1+Math.floor(t()*2):Math.min(hC,Math.max(2,Math.round(n.roofArea*n.floors/uC)))}function Rh(n,t,e){const i=ts(n.ctx,t,e);return i?{c:i,ring:n.itemRing??t}:null}function X0(n,t,e,i){const s=oC;let r=0;for(let o=0;o<i;o++){const a=Rh(n,n.rings[0],{w:s,d:s});a?e.push({kind:"cooling_tower",x:a.c[0],y:a.c[1],w:s,d:s,z:t.z,h:aC,ring:a.ring}):r++}return r}function Y0(n,t,e,i){let s=0;for(let r=0;r<i;r++){const o=n.ctx.rand()<.5,a=o?Lp:Dp,c=o?Dp:Lp,l=Rh(n,n.rings[0],{w:a,d:c});l?e.push({kind:"cubicle",x:l.c[0],y:l.c[1],w:a,d:c,z:t.z,h:dC,ring:l.ring}):s++}return s}function Au(n,t,e,i){let s=i,r=0;const o=Math.ceil(s/K0(n));for(let a=0;a<o&&s>0;a++){const c=Math.min(s,Math.ceil(s/(o-a)));s-=c;const l=n.ctx.rand()<.5?"x":"y",u=UC(c,l),h=Rh(n,n.rings[a%n.rings.length],u);h?e.push({kind:"ac_row",x:h.c[0],y:h.c[1],w:u.w,d:u.d,z:t.z,h:cC,ring:h.ring,units:c,axis:l}):r+=c}return r}function K0(n){const[t,e,i,s]=wh(n.ctx.rings[n.rings[0]]),r=Math.min(i-t,s-e)-2*bh;return Math.max(1,Math.min(lC,Math.floor((r+Wa)/(Va+Wa))))}function DC(n,t,e){const i=t.z-t.b.baseZ;if(!fo(t.b.kind)||i<fC)return;let s=[];i>=pC?s=[Up,Np]:n.rand()<mC&&(s=[Np]);for(const r of s){const o=ts(n,t.main,{w:r,d:r});if(!o)continue;const a=r===Up?"H":"R";e.push({kind:"helipad",x:o[0],y:o[1],w:r,d:r,z:t.z,h:gC,ring:t.main,mark:a});return}}function NC(n,t,e,i){const s=Math.abs(Ci(n.rings[t.main]));if(!fo(t.b.kind)||s<xC)return i;const r=s*(MC+n.rand()*vC),o=1+n.rand()*.6;let a=Math.sqrt(r*o),c=r/a;n.rand()<.5&&([a,c]=[c,a]);for(let l=1;l>=.5-1e-9;l-=.1){const u=ts(n,t.main,{w:a*l,d:c*l});if(!u)continue;const h=a*l,d=c*l;e.push({kind:"mech_yard",x:u[0],y:u[1],w:h,d,z:t.z,h:_C,ring:t.main});const p={ctx:{rings:[[[u[0]-h/2,u[1]-d/2],[u[0]+h/2,u[1]-d/2],[u[0]+h/2,u[1]+d/2],[u[0]-h/2,u[1]+d/2]]],rand:n.rand,taken:[]},rings:[0],itemRing:t.main},_=e.length,g=Math.min(i.acUnits,K0(p)),m=Au(p,t,e,g),M=X0(p,t,e,i.towers),v=Y0(p,t,e,i.cubicles),x=m+Au(p,t,e,i.acUnits-g);for(let w=_;w<e.length;w++)e[w].inYard=!0;return{towers:M,cubicles:v,acUnits:x}}return i}function UC(n,t){const e=n*Va+(n-1)*Wa;return t==="x"?{w:e,d:Ip,aisleY:Pp}:{w:Ip,d:e,aisleX:Pp}}function OC(n,t,e){if(!fo(t.b.kind)||n.rand()>=.25)return;const i=1+Math.floor(n.rand()*3),s=Xa*Math.cos(Ya);for(let r=0;r<i;r++){const o=2+Math.floor(n.rand()*3);for(let a=4+Math.floor(n.rand()*7);a>=2;a-=2){const c=a*Tu,l=o*s+(o-1)*G0,u=ts(n,t.main,{w:c,d:l});if(!u)continue;const h=Xa*Math.sin(Ya)+.3;e.push({kind:"solar_array",x:u[0],y:u[1],w:c,d:l,z:t.z,h,ring:t.main,rows:o,modules:a});break}}}function FC(n,t,e){if(t.b.kind!=="commercial_building"||t.roofArea<200||n.rand()>=.2)return;const i=Math.abs(Ci(n.rings[t.main]))*(.2+n.rand()*.15),s=1+n.rand();for(let r=1;r>=.4;r-=.15){const o=Math.sqrt(i*s)*r,a=i/Math.sqrt(i*s)*r,c=ts(n,t.main,{w:o,d:a});if(c){e.push({kind:"green_roof",x:c[0],y:c[1],w:o,d:a,z:t.z,h:.15,ring:t.main});return}}}function kC(n){const t=Math.sin(n),e=Math.cos(n);return Math.abs(t)>=Math.abs(e)?[Math.sign(t),0]:[0,Math.sign(e)]}function BC(n,t,e){if(t.b.kind!=="commercial_building"||t.floors<4||!AC.some(o=>t.biome.includes(o))||n.rand()>=.35)return;const i=kC(t.b.facingRad),s=HC(n.rings[t.main],i),r=Op[Math.floor(n.rand()*Op.length)];for(let o=Math.min(s.span-2,yC);o>=4;o-=1){const a=s.alongX?o:s.depth,c=s.alongX?s.depth:o,l={x0:s.cx-a/2,y0:s.cy-c/2,x1:s.cx+a/2,y1:s.cy+c/2};if(!W0(n,t.main,l))continue;n.taken.push({ring:t.main,...l});const u=SC+1;e.push({kind:"billboard",x:s.cx,y:s.cy,w:a,d:c,z:t.z,h:u,ring:t.main,facing:i,colorHex:r});return}}function HC(n,t){const[e,i,s,r]=wh(n),o=t[1]!==0,a=t[0]+t[1],c=Fr+EC,l=o?i:e,u=o?r:s,h=(a>0?u:l)-a*(TC+c/2),d=(o?s-e:r-i)-2*bh;return{cx:o?(e+s)/2:h,cy:o?h:(i+r)/2,alongX:o,span:d,depth:c}}function q0(n){return(Math.imul(Math.round(n.x*10),73856093)^Math.imul(Math.round(n.y*10),19349663)^1540483477)>>>0}function zC(n,t={}){if(!V0(n))return null;const e=H0(n).filter(p=>p.length>=3);if(e.length===0)return null;const i=B0(n),s={rings:e,rand:_0(q0(n)),taken:[]};if(n.roofShape==="stepped_crown"){const p=n.w*.55/2,_=n.d*.55/2;s.taken.push({ring:0,x0:n.x-p,y0:n.y-_,x1:n.x+p,y1:n.y+_})}const r=e.reduce((p,_)=>p+Math.abs(Ci(_)),0),o=Ah(n),a=z0(n),c={b:n,floors:a,roofArea:r,main:wC(e),z:i,biome:t.biome??"",finish:o},l=[];BC(s,c,l),DC(s,c,l);const u={towers:IC(c),cubicles:PC(c),acUnits:LC(c,s.rand)},h=RC(s,c,l);FC(s,c,l);const d=NC(s,c,l,u),f={ctx:s,rings:[c.main]};return X0(f,c,l,d.towers),Y0(f,c,l,d.cubicles),CC(s,c,h,l),Au({ctx:s,rings:e.map((p,_)=>_)},c,l,d.acUnits),OC(s,c,l),{rings:e,z:i,surface:o.surface,surfaceColorHex:o.colorHex,roofColorHex:n.roofColorHex,wallColorHex:n.colorHex,items:l}}const GC={low:2e3,medium:6e3,high:12e3},ta=3,VC=.08,WC=.03,XC=.75,$0=.6,Z0=.3,YC=14473940,KC=.05,qC=.5,$C=.06,ZC=.07,jC=.08,Fp={deck:4173467,mark:14707260},JC=.1,QC=45,t2=.3,e2=2.5,Le={acBody:14210508,fan:3816770,tank:15129792,tankSeam:11905936,steel:7041144,towerBody:11452362,towerStack:9413552,solarFrame:12633804,solarCell:2043740,green:6261308,greenRim:13222576,fence:12172995,cubicle:13159632,vent:5988456};function tl(){return{positions:[],colors:[]}}function ve(n,t=1){const[e,i,s]=ji(n);return[Math.min(1,e*t),Math.min(1,i*t),Math.min(1,s*t)]}function Ii(n,t,e,i,s){n.positions.push(t[0],t[1],t[2],e[0],e[1],e[2],i[0],i[1],i[2]),n.colors.push(s[0],s[1],s[2])}function Qe(n,t,e,i){for(let s=1;s+1<t.length;s++)Ii(n,[t[0][0],e,t[0][1]],[t[s][0],e,t[s][1]],[t[s+1][0],e,t[s+1][1]],i)}function dn(n,t,e,i){return[[n,t],[e,t],[e,i],[n,i]]}function Sn(n,t,e,i=e){const s=dn(t.x0,t.y0,t.x1,t.y1);for(let r=0;r<4;r++){const[o,a]=s[r],[c,l]=s[(r+1)%4];Ii(n,[o,t.z0,a],[c,t.z0,l],[c,t.z1,l],e),Ii(n,[o,t.z0,a],[c,t.z1,l],[o,t.z1,a],e)}Qe(n,s,t.z1,i)}function j0(n,t,e,i){return Array.from({length:i},(s,r)=>[n+e*Math.cos(r/i*Math.PI*2),t+e*Math.sin(r/i*Math.PI*2)])}function n2(n,t,e,i,s,r){const o=j0(t[0],t[1],e,s);for(let a=0;a<s;a++){const c=o[a],l=o[(a+1)%s];Ii(n,[t[0],i,t[1]],[c[0],i,c[1]],[l[0],i,l[1]],r)}}const i2=.25,ea=12,kp=.9,el=.4,Bp=1,gi=.2;function Ch(n,t=1){return ve(n.surfaceColorHex,t)}function s2(n,t){if(n.surface!=="concrete")return;const e=Ch(n,XC),i=n.z+WC;for(const s of n.rings)for(const r of r2(s)){const o=Q0(r,s);o.length>0&&Qe(t,o,i,e)}}function r2(n){const t=n.map(l=>l[0]),e=n.map(l=>l[1]),[i,s,r,o]=[Math.min(...t),Math.max(...t),Math.min(...e),Math.max(...e)],a=VC/2,c=[];for(let l=i+ta;l<s-1e-6;l+=ta)c.push(dn(l-a,r-1,l+a,o+1));for(let l=r+ta;l<o-1e-6;l+=ta)c.push(dn(i-1,l-a,s+1,l+a));return c}function o2(n,t,e){const i=Bn(t,t.z,t.z+t.h);Sn(n,i,ve(t.colorHex??e.wallColorHex),Ch(e))}function a2(n,t){const e=Bn(t,t.z,t.z);Qe(n,dn(e.x0,e.y0,e.x1,e.y1),t.z+$C,ve(Fp.deck));const i=ve(Fp.mark);for(const s of qR(t.x,t.y,t.w))Qe(n,s,t.z+ZC,i);for(const s of $R(t.mark??"R",t.x,t.y,t.w))Qe(n,s,t.z+jC,i)}function J0(n){const t=Bn(n,n.z,n.z+n.h),e=JC;return[{...t,y1:t.y0+e},{...t,y0:t.y1-e},{...t,y0:t.y0+e,y1:t.y1-e,x1:t.x0+e},{...t,y0:t.y0+e,y1:t.y1-e,x0:t.x1-e}]}function c2(n,t){const e=ve(Le.fence);for(const i of J0(t))Sn(n,i,e,ve(Le.fence,1.1))}function l2(n,t){const e=t.z+t.h;Sn(n,Bn(t,t.z,e),ve(Le.cubicle));const i=ve(Le.vent),s=t.w>=t.d,r=(s?t.w:t.d)/2-.2;for(const o of[-.25,.25]){const a=s?dn(t.x-r,t.y+o-.075,t.x+r,t.y+o+.075):dn(t.x+o-.075,t.y-r,t.x+o+.075,t.y+r);Qe(n,a,e+.01,i)}}function Bn(n,t,e,i=0){return{x0:n.x-n.w/2+i,y0:n.y-n.d/2+i,x1:n.x+n.w/2-i,y1:n.y+n.d/2-i,z0:t,z1:e}}function u2(n,t){const e=t.z+t.h;Sn(n,Bn(t,t.z,t.z+Eu,.1),ve(Le.steel)),Sn(n,Bn(t,t.z+Eu,e),ve(Le.tank));const i=t.x-t.w/2,s=t.y-t.d/2,r=ve(Le.tankSeam);for(let o=1;o<Math.round(t.w);o++)Qe(n,dn(i+o-.03,s,i+o+.03,s+t.d),e+.01,r);for(let o=1;o<Math.round(t.d);o++)Qe(n,dn(i,s+o-.03,i+t.w,s+o+.03),e+.01,r)}function h2(n,t){const e=t.z+t.h-el;Sn(n,Bn(t,t.z,e),ve(Le.towerBody));const i=j0(t.x,t.y,kp,ea),s=ve(Le.towerStack);for(let r=0;r<ea;r++){const o=i[r],a=i[(r+1)%ea],c=e+el;Ii(n,[o[0],e,o[1]],[a[0],e,a[1]],[a[0],c,a[1]],s),Ii(n,[o[0],e,o[1]],[a[0],c,a[1]],[o[0],c,o[1]],s)}n2(n,[t.x,t.y],kp-.05,e+el-.05,ea,ve(Le.fan))}function d2(n,t){const e=t.z+t.h;Sn(n,Bn(t,t.z,e),ve(Le.acBody));const i=ve(Le.fan),s=t.axis==="x",r=(s?t.x-t.w/2:t.y-t.d/2)+Va/2;for(let o=0;o<(t.units??0);o++){const a=r+o*(Va+Wa);for(const c of[-.3,.3]){const l=s?[a+c,t.y]:[t.x,a+c],u=i2;Qe(n,dn(l[0]-u,l[1]-u,l[0]+u,l[1]+u),e+.01,i)}}}function Hp(n,t,e,i,s){const[r,o,a,c]=t;Ii(n,[r,i,c],[a,i,c],[a,e,o],s),Ii(n,[r,i,c],[a,e,o],[r,e,o],s)}function f2(n,t){const e=Xa*Math.cos(Ya),i=Xa*Math.sin(Ya),s=t.z+.3,r=t.x-t.w/2,o=ve(Le.solarFrame),a=ve(Le.solarCell);for(let c=0;c<(t.rows??0);c++){const l=t.y-t.d/2+c*(e+G0),u=l+e;Hp(n,[r,l,r+t.w,u],s+i,s,o);for(let h=0;h<(t.modules??0);h++){const d=r+h*Tu;Hp(n,[d+.03,l+.03,d+Tu-.03,u-.03],s+i+.01,s+.01,a)}}}function p2(n,t){const e=Bn(t,t.z,t.z);Qe(n,dn(e.x0,e.y0,e.x1,e.y1),t.z+.1,ve(Le.greenRim)),Qe(n,dn(e.x0+.15,e.y0+.15,e.x1-.15,e.y1-.15),t.z+t.h,ve(Le.green))}function na(n,t,e,i){const s=n.facing??[0,1],r=Math.abs(s[1]),o=Math.abs(s[0]),a=[n.x+r*t[0]+s[0]*e[0],n.x+r*t[1]+s[0]*e[1]],c=[n.y+o*t[0]+s[1]*e[0],n.y+o*t[1]+s[1]*e[1]];return{x0:Math.min(...a),x1:Math.max(...a),y0:Math.min(...c),y1:Math.max(...c),z0:n.z+i[0],z1:n.z+i[1]}}function m2(n,t){const e=t.facing??[0,1],i=e[1]!==0?t.w:t.d,s=e[1]!==0?t.d:t.w,r=i/2,o=s/2,a=-s/2,c=ve(Le.steel);Sn(n,na(t,[-r,r],[o-Fr,o],[Bp,t.h]),ve(t.colorHex??14870768));for(const l of[-1,0,1]){const u=[l*(r-gi)-gi/2,l*(r-gi)+gi/2];Sn(n,na(t,u,[a,a+gi],[0,t.h]),c),Sn(n,na(t,u,[a+gi,o-Fr],[t.h-gi,t.h]),c),Sn(n,na(t,u,[o-Fr,o-Fr+gi],[0,Bp]),c)}}function g2(n,t,e){switch(n.kind){case"penthouse":o2(e,n,t);break;case"water_tank":u2(e,n);break;case"cooling_tower":h2(e,n);break;case"ac_row":d2(e,n);break;case"solar_array":f2(e,n);break;case"green_roof":p2(e,n);break;case"helipad":a2(e,n);break;case"mech_yard":c2(e,n);break;case"cubicle":l2(e,n);break;default:m2(e,n)}}function dc(n){return Ci(n)<0?[...n].reverse():[...n]}function Q0(n,t){const e=dc(t);let i=[...n];for(let s=0;s<e.length&&i.length>0;s++)i=_2(i,e[s],e[(s+1)%e.length]);return i.length>=3?i:[]}function _2(n,t,e){const i=[],s=n.map(r=>(e[0]-t[0])*(r[1]-t[1])-(e[1]-t[1])*(r[0]-t[0]));for(let r=0;r<n.length;r++){const o=(r+1)%n.length,a=n[r],c=n[o];if(s[r]>=0&&i.push(a),s[r]>=0!=s[o]>=0){const l=s[r]/(s[r]-s[o]);i.push([a[0]+(c[0]-a[0])*l,a[1]+(c[1]-a[1])*l])}}return i}function t_(n,t,e,i,s){const r=Q0(Ga(n,t),e);r.length>0&&Qe(s,r,i.z+KC,Ch(i,qC))}function x2(n,t,e){if(n.z>t.z+1e-6||n.kind==="green_roof"||n.kind==="helipad")return;const i=t.rings[n.ring],s=n.kind==="mech_yard"?J0(n):[Bn(n,0,0)];for(const r of s)t_(dn(r.x0,r.y0,r.x1,r.y1),n.h,i,t,e)}function e_(n,t){const e=dc(n),i=e.length,s=e.map((r,o)=>{const a=e[(o+1)%i],c=Math.hypot(a[0]-r[0],a[1]-r[1])||1,l=-(a[1]-r[1])/c,u=(a[0]-r[0])/c;return{a:[r[0]+l*t,r[1]+u*t],d:[a[0]-r[0],a[1]-r[1]]}});return s.map((r,o)=>{const a=s[(o-1+i)%i],c=a.d[0]*r.d[1]-a.d[1]*r.d[0];if(Math.abs(c)<1e-12)return r.a;const l=((r.a[0]-a.a[0])*r.d[1]-(r.a[1]-a.a[1])*r.d[0])/c;return[a.a[0]+a.d[0]*l,a.a[1]+a.d[1]*l]})}function M2(n,t){const e=ve(YC),i=n.z+$0;for(const s of n.rings){const r=dc(s),o=e_(r,Z0);for(let a=0;a<r.length;a++){const c=(a+1)%r.length;Qe(t,[r[a],r[c],o[c],o[a]],i,e)}}}function v2(n,t){for(const e of n.rings){const i=dc(e),s=e_(i,Z0);for(let r=0;r<i.length;r++){const o=(r+1)%i.length,a=s[r][0]+s[o][0]-i[r][0]-i[o][0],c=s[r][1]+s[o][1]-i[r][1]-i[o][1];a*Me.x+c*Me.y<=1e-9||t_([i[r],i[o],s[o],s[r]],$0,e,n,t)}}}function zp(n,t){for(const e of t.positions)n.positions.push(e);for(const e of t.colors)n.colors.push(e)}function y2(n,t){if(!n.inYard)return n.w*n.d;const e=t.items.find(i=>i.kind==="mech_yard");return e?e.w*e.d-1e-6*(1+t.items.indexOf(n)):n.w*n.d}function S2(n,t,e={}){const i=e.parapets??!0,s=tl();if(i)for(const l of n)M2(l,s),v2(l,s);const r=n.flatMap(l=>l.items.map(u=>({plan:l,it:u,key:y2(u,l)})));r.sort((l,u)=>u.key-l.key);const o=new Set;let a=s.positions.length/9,c=0;for(const{plan:l,it:u}of r){const h=tl();x2(u,l,h),g2(u,l,h);const d=h.positions.length/9;if(c>0||a+d>t){c++;continue}zp(s,h),a+=d,o.add(u.kind)}for(const l of i?n:[]){const u=tl();if(s2(l,u),c>0||a+u.positions.length/9>t)break;zp(s,u),a+=u.positions.length/9}return{...s,droppedItems:c,keptKinds:o}}function E2(n){const t=B0(n);if(t-n.baseZ<QC)return[];const e=H0(n).flat();if(e.length===0)return[];const i=o=>e.reduce((a,c)=>o(c)>o(a)?c:a),r=[i(o=>-o[0]-o[1]),i(o=>o[0]-o[1]),i(o=>-o[0]+o[1]),i(o=>o[0]+o[1])].map(o=>[o[0],t+t2,o[1]]);return n.roofShape==="stepped_crown"&&r.push([n.x,t+n.roofHeight+e2,n.y]),r}const n_={low:{heightHaze:!0,footprintAo:!0,contactAo:!1,roadDetail:!0,roadMottle:!1,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!1,bloom:!1,cloudShadows:!0,dappledLight:!1,glassGlare:!0,parkTrees:!0,smokeShading:!1,vehicleSoot:!0,collisionDebris:!0},medium:{heightHaze:!0,footprintAo:!0,contactAo:!0,roadDetail:!0,roadMottle:!0,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!0,bloom:!1,cloudShadows:!0,dappledLight:!0,glassGlare:!0,parkTrees:!0,smokeShading:!0,vehicleSoot:!0,collisionDebris:!0},high:{heightHaze:!0,footprintAo:!0,contactAo:!0,roadDetail:!0,roadMottle:!0,roadSparkle:!0,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!0,bloom:!0,cloudShadows:!0,dappledLight:!0,glassGlare:!0,parkTrees:!0,smokeShading:!0,vehicleSoot:!0,collisionDebris:!0}},T2=new Set(Object.keys(n_.medium));function i_(n){return n==="low"||n==="medium"||n==="high"}function eO(n,t={}){return{...n_[i_(n)?n:"medium"],...t}}function A2(n){const t=n.trim().toLowerCase();return t==="on"?!0:t==="off"?!1:null}function nO(n){const t=new URLSearchParams(n).get("gfx"),e={};if(!t)return e;for(const i of t.split(",")){const s=i.indexOf(":");if(s<0)continue;const r=i.slice(0,s).trim(),o=A2(i.slice(s+1));!T2.has(r)||o===null||(e[r]=o)}return e}function b2(n){return{detail:n.roadDetail||n.roadMottle||n.roadSparkle?{grain:n.roadDetail,mottle:n.roadMottle,sparkle:n.roadSparkle}:void 0,markings:n.roadMarkings,medianPlanting:n.medianPlanting}}function w2(n,t){return{equipment:n.rooftopEquipment,triangleBudget:GC[i_(t)?t:"medium"],parapets:t!=="low",aviationLights:n.aviationLights}}function iO(n){return{enabled:n.postFx,bloom:n.postFx&&n.bloom}}function sO(n){return{cloudShadows:n.cloudShadows,dappledLight:n.dappledLight}}function rO(n,t){return{footprintAo:n.footprintAo,roadSurface:b2(n),rooftop:w2(n,t),glassGlare:n.glassGlare,parkTrees:n.parkTrees}}function oO(n){return{contactAo:n.contactAo,smokeShading:n.smokeShading,vehicleSoot:n.vehicleSoot,collisionDebris:n.collisionDebris}}class R2 extends vg{constructor(){super();const t=new Ji;t.deleteAttribute("uv");const e=new no({side:Ge}),i=new no,s=new Dg(16777215,900,28,2);s.position.set(.418,16.199,.3),this.add(s);const r=new Lt(t,e);r.position.set(-.757,13.219,.717),r.scale.set(31.713,28.305,28.591),this.add(r);const o=new Lt(t,i);o.position.set(-10.906,2.009,1.846),o.rotation.set(0,-.195,0),o.scale.set(2.328,7.905,4.651),this.add(o);const a=new Lt(t,i);a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),this.add(a);const c=new Lt(t,i);c.position.set(6.167,.857,7.803),c.rotation.set(0,.561,0),c.scale.set(3.927,6.285,3.687),this.add(c);const l=new Lt(t,i);l.position.set(-2.017,.018,6.124),l.rotation.set(0,.333,0),l.scale.set(2.002,4.566,2.064),this.add(l);const u=new Lt(t,i);u.position.set(2.291,-.756,-2.621),u.rotation.set(0,-.286,0),u.scale.set(1.546,1.552,1.496),this.add(u);const h=new Lt(t,i);h.position.set(-2.193,-.369,-5.547),h.rotation.set(0,.516,0),h.scale.set(3.875,3.487,2.986),this.add(h);const d=new Lt(t,Ts(50));d.position.set(-16.116,14.37,8.208),d.scale.set(.1,2.428,2.739),this.add(d);const f=new Lt(t,Ts(50));f.position.set(-16.109,18.021,-8.207),f.scale.set(.1,2.425,2.751),this.add(f);const p=new Lt(t,Ts(17));p.position.set(14.904,12.198,-1.832),p.scale.set(.15,4.265,6.331),this.add(p);const _=new Lt(t,Ts(43));_.position.set(-.462,8.89,14.52),_.scale.set(4.38,5.441,.088),this.add(_);const g=new Lt(t,Ts(20));g.position.set(3.235,11.486,-12.541),g.scale.set(2.5,2,.1),this.add(g);const m=new Lt(t,Ts(100));m.position.set(0,20,0),m.scale.set(1,.1,1),this.add(m)}dispose(){const t=new Set;this.traverse(e=>{e.isMesh&&(t.add(e.geometry),t.add(e.material))});for(const e of t)e.dispose()}}function Ts(n){const t=new Be;return t.color.setScalar(n),t}function nl(n,t,e){return n.terrainCells.length>0?We(n).evaluate(t,e).z:0}function C2(n,t,e){if(n.kind!=="road"||n.elevationMode==="viaduct")return null;const i=t.get(n.from),s=t.get(n.to);if(!i||!s||Math.hypot(s.x-i.x,s.y-i.y)<15)return null;const r=e.edges.get(n.id)?.centerline;if(!r)return null;const o=On(r,Un(r)*.5);return{midX:o.point[0],midY:o.point[1],nx:-o.tangent[1],ny:o.tangent[0],offset:ri[n.roadProfile]*.5+2}}function aO(n){const t=[],e=new Map(n.nodes.map(s=>[s.id,s])),i=hh(n.nodes,n.edges);for(const s of n.edges){const r=C2(s,e,i);if(!r)continue;const{midX:o,midY:a,nx:c,ny:l,offset:u}=r,h=Math.round(o+c*u),d=Math.round(a+l*u);t.push({id:`bulk_lamp_${s.id}`,kind:"lamp",x:h,y:d,z:nl(n,h,d),rotationRad:Math.atan2(-l,-c),heightMode:"terrain"});const f=Math.round(o-c*u),p=Math.round(a-l*u);t.push({id:`bulk_vend_${s.id}`,kind:"vending",x:f,y:p,z:nl(n,f,p),rotationRad:Math.atan2(l,c),heightMode:"terrain"});const _=Math.round(o+c*(u+2.5)),g=Math.round(a+l*(u+2.5));t.push({id:`bulk_pk_${s.id}`,kind:"pickup_weapon",x:_,y:g,z:nl(n,_,g),rotationRad:0,heightMode:"terrain",weaponId:"pistol"})}return t}function s_(n){return[...n.objects??[]]}const I2=60,P2=80,L2=26,Gp={along:20,across:12},D2={along:8,across:12},N2={along:24,across:16};function U2(n){if(!n)return[];const t=new Set;for(const[s,r]of Object.entries(n))r==="station"&&t.add(s);const e=[],i=new Set;for(const s of t)i.has(s)||e.push(O2(s,t,i));return e}function O2(n,t,e){e.add(n);const i=[n];let s=0,r=0,o=0;for(;i.length>0;){const[a,c]=i.pop().split(",").map(Number);s+=a+.5,r+=c+.5,o++;for(const l of[`${a+1},${c}`,`${a-1},${c}`,`${a},${c+1}`,`${a},${c-1}`])t.has(l)&&!e.has(l)&&(e.add(l),i.push(l))}return{x:s/o*re,y:r/o*re}}function F2(n,t){let e=null;for(const i of n){const s=i.points,r=i.closed?s.length:s.length-1;for(let o=0;o<r;o++){const a=k2(s[o],s[(o+1)%s.length],t);a&&(!e||a.dist<e.dist)&&(e=a)}}return e}function k2(n,t,e){const i=t.x-n.x,s=t.y-n.y,r=Math.hypot(i,s);if(r<1e-6)return null;const o=Math.max(0,Math.min(1,((e.x-n.x)*i+(e.y-n.y)*s)/(r*r))),a=n.x+i*o,c=n.y+s*o;return{x:a,y:c,dx:i/r,dy:s/r,dist:Math.hypot(e.x-a,e.y-c)}}function ia(n,t,e,i,s){const r=(Math.abs(e)*s.along+Math.abs(i)*s.across)/2,o=(Math.abs(i)*s.along+Math.abs(e)*s.across)/2;return{x:n-r,y:t-o,w:r*2,h:o*2}}function B2(n,t){const{x:e,y:i,dx:s,dy:r}=n,o=L2;return{id:`station_${t+1}`,name:`駅${t+1}`,entry:ia(e-s*o,i-r*o,s,r,Gp),stop:ia(e,i,s,r,D2),platform:ia(e,i,s,r,N2),exit:ia(e+s*o,i+r*o,s,r,Gp)}}function H2(n){let t=1/0,e=-1/0,i=1/0,s=-1/0;for(const o of n.points)t=Math.min(t,o.x),e=Math.max(e,o.x),i=Math.min(i,o.y),s=Math.max(s,o.y);const r=(t+e)/2;return[{x:r,y:i},{x:r,y:s}]}function z2(n,t){const e=n.filter(o=>o.points.length>=2);if(e.length===0)return[];const i=t.length>0?t.map(o=>({site:o,paths:e,maxDist:I2})):e.filter(o=>o.closed&&o.points.length>=3).flatMap(o=>H2(o).map(a=>({site:a,paths:[o],maxDist:1/0}))),s=[],r=[];for(const{site:o,paths:a,maxDist:c}of i){const l=F2(a,o);!l||l.dist>c||r.some(u=>Math.hypot(u.x-l.x,u.y-l.y)<P2)||(r.push({x:l.x,y:l.y}),s.push(B2(l,s.length)))}return s}const Mi=[{id:"shibuya",name:"渋谷スクランブル・アリーナ",description:"密集商業ビルと交差点での乱戦向き（1〜6人）",width:96,height:96,seed:101,hasCircularTrain:!1},{id:"shinjuku",name:"新宿西口・歌舞伎町エリア",description:"高層ビル街とネオン路地裏の二面性（2〜6人）",width:112,height:112,seed:202,hasCircularTrain:!1},{id:"tokyo",name:"東京・皇居外苑エリア",description:"広い大通りとお濠を巡る高速チェイス（2〜6人）",width:128,height:96,seed:303,hasCircularTrain:!1},{id:"yamanote_full",name:"山手線 全域マップ",description:"環状列車が走るフルスケール都市（4〜6人/探索）",width:320,height:560,seed:404,hasCircularTrain:!0},{id:"test_layers",name:"テスト区画（坂・段差・3レイヤー検証）",description:"坂・段差・高架・幹線/生活道路・抜け道を凝縮した検証専用マップ",width:96,height:96,seed:505,hasCircularTrain:!0}];let il=null;function cO(){return typeof fetch!="function"?Promise.resolve(Mi):(il||(il=fetch("./maps/v3/index.json").then(async n=>{if(!n.ok)return Mi;const t=await n.json();return Array.isArray(t)&&t.length>0&&Mi.splice(0,Mi.length,...t),Mi}).catch(()=>Mi)),il)}const G2=4;var yt=(n=>(n[n.SIDEWALK=0]="SIDEWALK",n[n.ROAD=1]="ROAD",n[n.BUILDING=2]="BUILDING",n[n.PARK=3]="PARK",n[n.WATER=4]="WATER",n[n.RAIL=5]="RAIL",n[n.PAINT_SHOP=6]="PAINT_SHOP",n[n.CRUSHER=7]="CRUSHER",n))(yt||{});const Ih=1,Ph=2,Lh=4,Dh=8,r_={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:5,R4_6L_MED:7},Vp={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:2,S4_ARCADE:1,S5_WATERFRONT:1},bu={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:3,S4_ARCADE:4,S5_WATERFRONT:5},V2={none:0,planted_trees:1,guardrail_lights:2,expressway_pillars:3},o_=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],a_={imperial_moat:0,marunouchi_cbd:1,shibuya_neon:2,shinjuku_west:3,akiba_rail:4,bunkyo_hill:5,ueno_shitamachi:6,bay_warehouse:7},lO={imperial_moat:"皇居・日比谷エリア",marunouchi_cbd:"丸の内・大手町ビジネス街",shibuya_neon:"渋谷・原宿繁華街",shinjuku_west:"西新宿高層ビル街",akiba_rail:"秋葉原・神田電気街",bunkyo_hill:"本郷・文京山の手台地",ueno_shitamachi:"上野・御徒町下町",bay_warehouse:"芝浦・東京湾岸埠頭"},Nh=.5,W2={imperial_moat:{car_density:500,ped_density:450,car_multiplier:1,ped_multiplier:1,police_car_ratio:150,police_ped_ratio:130},marunouchi_cbd:{car_density:850,ped_density:800,car_multiplier:1,ped_multiplier:1,good_car_ratio:500,police_car_ratio:120},shibuya_neon:{car_density:850,ped_density:950,car_multiplier:1,ped_multiplier:1,hansya_car_ratio:120,hansya_char_ratio:140},shinjuku_west:{car_density:800,ped_density:850,car_multiplier:1,ped_multiplier:1},akiba_rail:{car_density:650,ped_density:850,car_multiplier:1,ped_multiplier:1},bunkyo_hill:{car_density:450,ped_density:500,car_multiplier:1,ped_multiplier:1},ueno_shitamachi:{car_density:600,ped_density:750,car_multiplier:1,ped_multiplier:1,mugger_ratio:90,hansya_char_ratio:150},bay_warehouse:{car_density:550,ped_density:350,car_multiplier:1,ped_multiplier:1,bad_car_ratio:550,hansya_car_ratio:150}};function c_(n){let t=n>>>0;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}const X2={imperial_moat:["park_moat","courtyard"],marunouchi_cbd:["courtyard","tower_deck","station_plaza"],shibuya_neon:["dense_alley","station_plaza","parking_lot"],shinjuku_west:["tower_deck","parking_lot","courtyard"],akiba_rail:["dense_alley","rooftop_cluster","parking_lot"],bunkyo_hill:["courtyard","park_moat","rooftop_cluster"],ueno_shitamachi:["dense_alley","park_moat","rooftop_cluster"],bay_warehouse:["pier_warehouse","parking_lot","courtyard"]},Y2={imperial_moat:[0,2],marunouchi_cbd:[6,8],shibuya_neon:[4,7],shinjuku_west:[7,8],akiba_rail:[3,6],bunkyo_hill:[2,5],ueno_shitamachi:[2,4],bay_warehouse:[2,5]};function kr(n,t,e){let i=!1;for(let s=0,r=e.length-1;s<e.length;r=s++){const[o,a]=e[s],[c,l]=e[r];a>t!=l>t&&n<(c-o)*(t-a)/(l-a+1e-9)+o&&(i=!i)}return i}function K2(n,t,e,i){const{width:s,height:r,tiles:o,heights:a,sidewalkStyles:c,elevatedTiles:l,elevatedHeights:u}=n;if(t<0||e<0||t>=s||e>=r)return;const h=e*s+t;o[h]!==yt.ROAD&&(o[h]=yt.SIDEWALK,a[h]=0,c[h]=i,i===bu.S4_ARCADE&&(l[h]=3,u[h]=2))}function q2(n,t,e,i,s,r,o,a){const{width:c,height:l,tiles:u,heights:h,medianTiles:d,roadArrows:f}=n;if(t<0||e<0||t>=c||e>=l)return;const p=e*c+t;if(u[p]=yt.ROAD,h[p]=0,r>0&&i===0){s&&(d[p]=r);return}f[p]|=i<0?o:a}function Wp(n,t,e,i,s,r,o){for(let a=1;a<=r;a++){const c=i+s*a;K2(n,e?t:c,e?c:t,o)}}function $2(n){const{targets:t,c:e,isHorizontal:i,fixedCoord:s,halfNeg:r,halfPos:o}=n;Wp(t,e,i,s-r,-1,n.negSwW,n.negSwCode),Wp(t,e,i,s+o,1,n.posSwW,n.posSwCode);for(let a=-r;a<=o;a++){const c=i?e:s+a,l=i?s+a:e;q2(t,c,l,a,n.allowMedian,n.effMedianCode,n.negArrow,n.posArrow)}}function Z2(n,t,e,i,s,r){return(n?t>0:t<0)?{negSwW:e,negSwCode:i,posSwW:s,posSwCode:r}:{negSwW:s,negSwCode:r,posSwW:e,posSwCode:i}}function j2(n,t,e,i,s,r,o,a,c,l,u,h,d,f,p,_,g,m,M,v,x){const w={width:n,height:t,tiles:p,heights:_,sidewalkStyles:g,medianTiles:m,elevatedTiles:M,elevatedHeights:v,roadArrows:x},E=Math.abs(s-e)>=Math.abs(r-i),b=Math.floor(o/2),C=o-1-b,A=o===5||o===7?a:0,y=2,I=E?e:i,F=E?s:r,D=E?i:e,z=Math.min(I,F),X=Math.max(I,F),B=F>=I?1:-1,{negSwW:Z,negSwCode:V,posSwW:et,posSwCode:lt}=Z2(E,B,c,l,u,h),_t=E?Ph:Ih,Dt=E?Dh:Lh;for(let zt=z;zt<=X;zt++){const Y=A>0&&Math.abs(zt-I)>d+y&&Math.abs(zt-F)>f+y;$2({targets:w,c:zt,isHorizontal:E,fixedCoord:D,halfNeg:b,halfPos:C,negSwW:Z,negSwCode:V,posSwW:et,posSwCode:lt,allowMedian:Y,effMedianCode:A,negArrow:_t,posArrow:Dt})}}function J2(n,t,e,i,s,r,o,a,c,l,u,h){const d=Math.max(Math.abs(s-e),Math.abs(r-i),1);for(let f=0;f<=d;f++){const p=Math.round(e+(s-e)*f/d),_=Math.round(i+(r-i)*f/d);if(p<0||_<0||p>=n||_>=t)continue;const g=_*n+p;c[g]=o,l[g]=a,u&&(h[g]=yt.RAIL)}}function xn(n,t,e){n.tiles[n.i]=t?yt.BUILDING:yt.SIDEWALK,n.heights[n.i]=t?e:0}const Q2={park_moat:n=>{const t=n.lx===0||n.ly===0||n.lx===n.w-1||n.ly===n.h-1;n.tiles[n.i]=n.biome==="imperial_moat"&&t?yt.WATER:yt.PARK,n.heights[n.i]=0},courtyard:n=>{const t=n.lx>=2&&n.lx<=n.w-3&&n.ly>=2&&n.ly<=n.h-3,e=Math.floor(n.w/2);t?(n.tiles[n.i]=n.lx===e&&n.ly===Math.floor(n.h/2)?yt.PARK:yt.SIDEWALK,n.heights[n.i]=0):n.lx===e&&n.ly===0?xn(n,!1,0):xn(n,!0,n.pickH())},parking_lot:n=>{xn(n,n.lx===0&&n.ly===0,2)},dense_alley:n=>{const t=Math.floor(n.w/2);n.lx===t||n.ly===Math.floor(n.h/2)?(xn(n,!1,0),n.lx===t&&(n.elevatedTiles[n.i]=3,n.elevatedHeights[n.i]=2)):xn(n,!0,n.pickH(-1))},tower_deck:n=>{n.lx>=Math.floor(n.w*.25)&&n.lx<=Math.floor(n.w*.75)&&n.ly>=Math.floor(n.h*.25)&&n.ly<=Math.floor(n.h*.75)?xn(n,!0,Math.max(7,n.pickH(2))):(xn(n,!1,0),n.elevatedTiles[n.i]=3,n.elevatedHeights[n.i]=2)},station_plaza:n=>{xn(n,n.lx>=1&&n.lx<=n.w-2&&n.ly===0,3)},pier_warehouse:n=>{if(n.ly>=n.h-2&&n.biome==="bay_warehouse"){n.tiles[n.i]=yt.WATER,n.heights[n.i]=0;return}const t=n.lx>=1&&n.lx<=n.w-2&&n.ly>=1&&n.ly<=n.h-3&&n.lx%3!==0;xn(n,t,2)},rooftop_cluster:n=>{n.lx===Math.floor(n.w/2)?(xn(n,!1,0),n.ly===Math.floor(n.h/2)&&(n.elevatedTiles[n.i]=3,n.elevatedHeights[n.i]=3)):xn(n,!0,3+Math.max(0,n.heightBias))}};function tI(n,t,e,i,s,r,o,a){const{tileRect:c,archetype:l,biome:u,seed:h,heightBias:d}=n,f=c_(h),[p,_]=Y2[u],g=Q2[l],m=(E=0)=>{const b=p+Math.floor(f()*(_-p+1))+d+E;return Math.max(1,Math.min(10,b))},M=Math.max(0,c.x),v=Math.max(0,c.y),x=Math.min(t,c.x+c.w),w=Math.min(e,c.y+c.h);for(let E=v;E<w;E++)for(let b=M;b<x;b++){const C=E*t+b;i[C]===yt.ROAD||r[C]>0||i[C]===yt.RAIL||g({i:C,lx:b-c.x,ly:E-c.y,w:c.w,h:c.h,biome:u,heightBias:d,tiles:i,heights:s,elevatedTiles:o,elevatedHeights:a,pickH:m})}}const eI=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],Xp=["pistol","smg","shotgun","dual_pistol","flamethrower","rocket","grenade","molotov"];function nI(n,t){if(t.length===0)return;const{width:e,height:i,baseElevations:s,biomes:r}=n,o=4;for(let a=0;a<i;a+=o)for(let c=0;c<e;c+=o){const l=c+o*.5,u=a+o*.5,h=iI(t,l,u),d=a_[h.biome];sI(e,i,c,a,o,h.elevation,d,s,r)}}function iI(n,t,e){let i=n[0],s=1/0;for(const r of n){const o=(r.gridPos.x-t)**2+(r.gridPos.y-e)**2;o<s&&(s=o,i=r)}return i}function sI(n,t,e,i,s,r,o,a,c){for(let l=0;l<s&&i+l<t;l++)for(let u=0;u<s&&e+u<n;u++){const h=(i+l)*n+(e+u);a[h]=r,c[h]=o}}function rI(n,t,e){let i=t,s=0,r=e,o=0;for(const[a,c]of n)i=Math.min(i,a),s=Math.max(s,a),r=Math.min(r,c),o=Math.max(o,c);return{minX:Math.max(0,i),maxX:Math.min(t-1,s),minY:Math.max(0,r),maxY:Math.min(e-1,o)}}function oI(n,t){const{width:e,height:i,baseElevations:s,biomes:r}=n,{minX:o,maxX:a,minY:c,maxY:l}=rI(t.polygon,e,i),u=a_[t.biome];for(let h=c;h<=l;h++)for(let d=o;d<=a;d++){if(!kr(d+.5,h+.5,t.polygon))continue;const f=h*e+d;s[f]=t.baseElevation,r[f]=u}}function aI(n,t){for(const e of t)oI(n,e)}function cI(n,t){const e=t.get(n.from),i=t.get(n.to);if(!e||!i)return n;const s=Math.abs(e.gridPos.x-i.gridPos.x)+Math.abs(e.gridPos.y-i.gridPos.y),r=n.roadProfile==="R3_4L_MED"||n.roadProfile==="R4_6L_MED";return s<6&&r?{...n,roadProfile:"R2_4L",medianStyle:"none"}:n}function lI(n,t){const e=n.roads.map(s=>cI(s,t)),i=new Map;for(const s of n.anchors)i.set(s.id,{wBox:2,hBox:2});for(const s of e){const r=t.get(s.from),o=t.get(s.to);if(!r||!o)continue;const a=r_[s.roadProfile],c=Math.abs(r.gridPos.x-o.gridPos.x)>=Math.abs(r.gridPos.y-o.gridPos.y),l=i.get(r.id),u=i.get(o.id);!l||!u||(c?(l.hBox=Math.max(l.hBox,a),u.hBox=Math.max(u.hBox,a)):(l.wBox=Math.max(l.wBox,a),u.wBox=Math.max(u.wBox,a)))}return{resolvedRoads:e,nodeBox:i}}function uI(n,t,e,i){const s=e.get(t.from),r=e.get(t.to);if(!s||!r)return;const{width:o,height:a,tiles:c,heights:l,sidewalkStyles:u,medianTiles:h,elevatedTiles:d,elevatedHeights:f,roadArrows:p}=n,_=r_[t.roadProfile],g=V2[t.medianStyle],m=Vp[t.sidewalkLeft],M=bu[t.sidewalkLeft],v=Vp[t.sidewalkRight],x=bu[t.sidewalkRight],w=i.get(s.id),E=i.get(r.id);if(!w||!E)return;const b=Math.abs(s.gridPos.x-r.gridPos.x)>=Math.abs(s.gridPos.y-r.gridPos.y),C=Math.ceil(b?w.wBox/2:w.hBox/2),A=Math.ceil(b?E.wBox/2:E.hBox/2),I=s.gridPos.x===r.gridPos.x||s.gridPos.y===r.gridPos.y?[[s.gridPos.x,s.gridPos.y,r.gridPos.x,r.gridPos.y,C,A]]:[[s.gridPos.x,s.gridPos.y,r.gridPos.x,s.gridPos.y,C,1],[r.gridPos.x,s.gridPos.y,r.gridPos.x,r.gridPos.y,1,A]];for(const[F,D,z,X,B,Z]of I)j2(o,a,F,D,z,X,_,g,m,M,v,x,B,Z,c,l,u,h,d,f,p)}function hI(n,t,e,i){for(const s of t)uI(n,s,e,i)}function dI(n,t,e,i,s){const{width:r,height:o,tiles:a,heights:c,medianTiles:l,crosswalks:u,stopLines:h,roadArrows:d}=n,f=(_,g)=>g*r+_;for(let _=i;_<=s;_++)for(let g=t;g<=e;g++){const m=f(g,_);a[m]=yt.ROAD,c[m]=0,l[m]=0}const p=(_,g,m,M)=>{if(_<0||g<0||_>=r||g>=o)return;const v=f(_,g);a[v]===yt.ROAD&&(u[v]=1,((d[v]&m)!==0||M)&&(h[v]=1))};for(let _=t;_<=e;_++)p(_,i-1,Lh,t===e),p(_,s+1,Ih,t===e);for(let _=i;_<=s;_++)p(t-1,_,Ph,i===s),p(e+1,_,Dh,i===s)}function fI(n,t,e){const{width:i,height:s,tileSize:r}=n,o=[];for(const a of t){const c=e.get(a.id);if(!c)continue;const l=Math.max(1,a.gridPos.x-Math.floor(c.wBox/2)),u=Math.min(i-2,l+c.wBox-1),h=Math.max(1,a.gridPos.y-Math.floor(c.hBox/2)),d=Math.min(s-2,h+c.hBox-1);dI(n,l,u,h,d),a.hasTrafficLight&&o.push({id:`tl_${a.id}`,x:(l+u+1)*.5*r,y:(h+d+1)*.5*r,radius:Math.max(c.wBox,c.hBox)*r*.75+r,cycleSec:12,phaseOffsetSec:(a.gridPos.x+a.gridPos.y)%3*2})}return o}function pI(n,t,e){const{width:i,tiles:s,baseElevations:r,slopeTiles:o,roadMask:a,roadArrows:c}=n,l=(_,g)=>g*i+_,u=l(t,e);if(s[u]!==yt.ROAD)return;const h=[[l(t,e-1),1,Ih,1],[l(t+1,e),2,Ph,2],[l(t,e+1),4,Lh,3],[l(t-1,e),8,Dh,4]];let d=0,f=0;const p=r[u];for(const[_,g,m,M]of h)s[_]===yt.ROAD&&(d|=g,f|=m,o[u]===0&&r[_]>p&&(o[u]=M));a[u]=d,c[u]===0&&(c[u]=f)}function mI(n){const{width:t,height:e}=n;for(let i=1;i<e-1;i++)for(let s=1;s<t-1;s++)pI(n,s,i)}function Yp(n,t,e){let i=n,s=t;for(;i<s&&e(i);)i++;for(;s>i&&e(s);)s--;return[i,s]}function gI(n,t,e,i,s){const r=Math.floor((e+i)/2),o=Math.floor((n+t)/2),[a,c]=Yp(n,t,f=>s(f,r)),[l,u]=Yp(e,i,f=>s(o,f)),h=c-a+1,d=u-l+1;return h<3||d<3?null:{x:a,y:l,w:h,h:d}}function _I(n,t,e,i){if(n===t&&e>=1)return!0;const s=i.length>0?i[i.length-1].archetype:null,r=i.length>1?i[i.length-2].archetype:null;return n===s&&n===r}function xI(n,t,e,i,s,r,o,a){if(t)return t;const c=n[(e+i)%n.length];if(!_I(c,s,r,a))return c;const l=a.length>0?a[a.length-1].archetype:null,u=h=>h!==s&&h!==o&&h!==l;return n.find(u)??n.find(h=>h!==l)??n[0]}function MI(n,t,e,i,s,r,o,a,c,l,u){const{width:h,height:d,tiles:f,heights:p,sidewalkStyles:_,biomes:g,elevatedTiles:m,elevatedHeights:M}=n,v=Math.floor(t.y+t.h/2)*h+Math.floor(t.x+t.w/2),x=eI[g[v]]??"shibuya_neon",w=`blk_${o}_${e}_${i}`,E=s.blocks[w],b=X2[E?.biome??x],C=xI(b,E?.archetype,e,i,a,c,l,u),A={id:w,biome:E?.biome??x,archetype:C,seed:E?.seed??r+e*31+i*97,heightBias:E?.heightBias??0,tileRect:t};return tI(A,h,d,f,p,_,m,M),A}function vI(n,t,e,i,s){const{width:r,tiles:o,sidewalkStyles:a}=n,c=(f,p)=>{const _=p*r+f;return o[_]===yt.ROAD||a[_]>0},l=Array.from(new Set(t.map(f=>f.gridPos.x))).sort((f,p)=>f-p),u=Array.from(new Set(t.map(f=>f.gridPos.y))).sort((f,p)=>f-p),h=[],d=[];for(let f=0;f<u.length-1;f++){let p=null,_=0;for(let g=0;g<l.length-1;g++){const m=gI(l[g]+1,l[g+1]-1,u[f]+1,u[f+1]-1,c);if(!m)continue;const M=MI(n,m,g,f,e,i,s,p,_,d[g],h);h.push(M),_=M.archetype===p?_+1:1,p=M.archetype,d[g]=M.archetype}}return h}function yI(n,t,e){const{width:i,height:s,tileSize:r,tiles:o,elevatedTiles:a,elevatedHeights:c}=n,l=t.type==="expressway_2l"?1:2,u=t.type==="railway_loop"&&t.isOuterBoundary,h=t.waypoints;for(let d=0;d<h.length;d++){const[f,p]=h[d];u&&e.push({x:(f+.5)*r,y:(p+.5)*r});const _=d+1;if(_>=h.length&&!u)continue;const[g,m]=h[_%h.length];J2(i,s,f,p,g,m,l,2+t.elevationOffset,a,c,!!u,o)}}function SI(n,t){const e=[];for(const i of t)yI(n,i,e);return e}function EI(n,t){const{width:e,height:i,tiles:s,heights:r,baseElevations:o,elevatedTiles:a,medianTiles:c}=n;if(t.x<0||t.y<0||t.x>=e||t.y>=i)return;const l=t.y*e+t.x;t.tile!==void 0&&(s[l]=t.tile),t.height!==void 0&&(r[l]=t.height),t.baseElevation!==void 0&&(o[l]=t.baseElevation),t.elevatedTile!==void 0&&(a[l]=t.elevatedTile),t.medianTile!==void 0&&(c[l]=t.medianTile)}function TI(n,t){for(const e of t.patches)EI(n,e)}function AI(n){const t=n%6;return t===1?"armor":t===3?"health":"powerup"}function bI(n,t,e,i){const s=(t+.5)*i,r=(e+.5)*i;if(n%2===0)return{id:`pk_${n}`,x:s,y:r,kind:"weapon",weaponId:Xp[n/2%Xp.length]};const o=AI(n);return{id:`pk_${n}`,x:s,y:r,kind:o,powerupType:o==="powerup"?"invuln":void 0}}function wI(n,t,e,i,s){const{width:r,height:o,tileSize:a,tiles:c}=n;if(t<1||e<1||t>=r-1||e>=o-1)return!1;const l=e*r+t;if(i.has(l))return!1;const u=c[l];return u!==yt.SIDEWALK&&u!==yt.PARK?!1:(i.add(l),s.push(bI(s.length,t,e,a)),!0)}function RI(n,t,e,i,s,r){const{width:o,height:a}=n,c=Math.min(o-2,t.tileRect.x+t.tileRect.w),l=Math.min(a-2,t.tileRect.y+t.tileRect.h),u=Math.min(o-2,t.tileRect.x+Math.floor(t.tileRect.w*.5)),h=Math.min(a-2,t.tileRect.y+Math.floor(t.tileRect.h*.5)),d=[[c,l],[c,i],[e,l],[u,i],[u,l],[e,h],[c,h]];let f=0;for(const[p,_]of d)if(wI(n,p,_,s,r)&&(f+=1,f>=4))break}function CI(n,t,e){const{width:i,height:s,tileSize:r,tiles:o,heights:a}=n,c=(g,m)=>m*i+g,l=(g,m,M)=>{const v=Math.max(2,Math.min(i-4,g)),x=Math.max(2,Math.min(s-4,m));for(let w=0;w<2;w++)for(let E=0;E<2;E++){const b=c(v+E,x+w);o[b]!==yt.ROAD&&(o[b]=M,a[b]=0)}return{x:(v+1)*r,y:(x+1)*r}},u=[l(Math.min(i-6,18),Math.min(s-6,18),yt.PAINT_SHOP)],h=[l(Math.min(i-6,38),Math.min(s-6,18),yt.CRUSHER)],d=[],f=[],p=new Set;for(const g of t){const m=Math.max(1,g.tileRect.x-1),M=Math.max(1,g.tileRect.y-1),v=o[c(m,M)];(v===yt.SIDEWALK||v===yt.PARK)&&(d.push({x:(m+.5)*r,y:(M+.5)*r}),p.add(c(m,M))),RI(n,g,m,M,p,f)}const _=II(n,e);return PI(n,d),{paintShops:u,crushers:h,spawnPoints:d,vehicleSpawns:_,pickupSpawns:f}}function II(n,t){const{width:e,height:i,tileSize:s,tiles:r,medianTiles:o}=n,a=[];for(let c=4;c<i-4;c+=7)for(let l=4;l<e-4;l+=7){const u=c*e+l;r[u]!==yt.ROAD||o[u]!==0||a.push({x:(l+.5)*s,y:(c+.5)*s,angle:t()<.5?0:Math.PI/2})}return a}function PI(n,t){if(t.length>=6)return;const{width:e,height:i,tileSize:s,tiles:r}=n;for(let o=2;o<i-2&&t.length<6;o+=4)for(let a=2;a<e-2&&t.length<6;a+=4){const c=r[o*e+a];(c===yt.SIDEWALK||c===yt.PARK||c===yt.ROAD)&&t.push({x:(a+.5)*s,y:(o+.5)*s})}}function LI(n,t,e){const{width:i,height:s,tunnelBlockers:r}=n;for(let o=-1;o<=1;o++)for(let a=-1;a<=1;a++){const c=t+a,l=e+o;c>=0&&l>=0&&c<i&&l<s&&(r[l*i+c]=1)}}function DI(n,t,e){const i=[];e.length>=4&&i.push({points:e,closed:!0});for(const s of n.elevatedNetworks)(s.type==="railway_line"||s.type==="railway_loop"&&!s.isOuterBoundary)&&i.push({points:s.waypoints.map(([o,a])=>({x:(o+.5)*t,y:(a+.5)*t})),closed:s.type==="railway_loop"});for(const s of n.railPaths??[])i.push(s);return i}function NI(n,t,e){return e.length>=4&&UI(n),z2(DI(t,n.tileSize,e),t.stationSites??[])}function UI(n){const{width:t,height:e}=n,i=3,s=[[i,i],[t-1-i,i],[t-1-i,e-1-i],[i,e-1-i]];for(const[r,o]of s)LI(n,r,o)}function OI(n,t={blocks:{}},e={patches:[]},i,s){const r=Mi.find(Vt=>Vt.id===i)??Mi[0],o=s?{...r,...s}:r,a=i??o.id,c=n.gridSize.width,l=n.gridSize.height,u=n.chunkSize||16,h=n.tileMeters||4,d=c_(o.seed),f=c*l,p={width:c,height:l,tileSize:h,tiles:new Uint8Array(f),heights:new Uint8Array(f),baseElevations:new Uint8Array(f),slopeTiles:new Uint8Array(f),elevatedTiles:new Uint8Array(f),elevatedHeights:new Uint8Array(f),medianTiles:new Uint8Array(f),sidewalkStyles:new Uint8Array(f),biomes:new Uint8Array(f),crosswalks:new Uint8Array(f),roadMask:new Uint8Array(f),roadArrows:new Uint8Array(f),stopLines:new Uint8Array(f),tunnelBlockers:new Uint8Array(f)};nI(p,n.anchors),aI(p,n.zones);const _=new Map;for(const Vt of n.anchors)_.set(Vt.id,Vt);const{resolvedRoads:g,nodeBox:m}=lI(n,_);hI(p,g,_,m);const M=fI(p,n.anchors,m);mI(p);const v=vI(p,n.anchors,t,o.seed,a),x=SI(p,n.elevatedNetworks);TI(p,e);const{paintShops:w,crushers:E,spawnPoints:b,vehicleSpawns:C,pickupSpawns:A}=CI(p,v,d),y=c*h,I=l*h,F=y/2,D=I/2,z=[{id:"zone_nw",name:"商業・繁華街北西",rect:{x:0,y:0,w:F,h:D},car_density:650,good_car_ratio:350,bad_car_ratio:400,police_car_ratio:100,hansya_car_ratio:100,carthief_ratio:50,ped_density:600,mugger_ratio:50,side_by_side_walker_ratio:20,hansya_char_ratio:100,police_ped_ratio:80,hansyaId:"hansya_alpha"},{id:"zone_ne",name:"オフィス・高級街北東",rect:{x:F,y:0,w:F,h:D},car_density:700,good_car_ratio:500,bad_car_ratio:300,police_car_ratio:120,hansya_car_ratio:30,carthief_ratio:50,ped_density:500,mugger_ratio:30,side_by_side_walker_ratio:30,hansya_char_ratio:50,police_ped_ratio:120},{id:"zone_sw",name:"下町・工業南西",rect:{x:0,y:D,w:F,h:D},car_density:550,good_car_ratio:150,bad_car_ratio:550,police_car_ratio:60,hansya_car_ratio:160,carthief_ratio:80,ped_density:550,mugger_ratio:100,side_by_side_walker_ratio:20,hansya_char_ratio:180,police_ped_ratio:50,hansyaId:"hansya_beta"},{id:"zone_se",name:"歓楽・湾岸南東",rect:{x:F,y:D,w:F,h:D},car_density:600,good_car_ratio:300,bad_car_ratio:400,police_car_ratio:80,hansya_car_ratio:140,carthief_ratio:80,ped_density:650,mugger_ratio:80,side_by_side_walker_ratio:40,hansya_char_ratio:140,police_ped_ratio:60,hansyaId:"hansya_gamma"}],X=[{id:"fac_police_1",kind:"police_station",x:y*.25,y:I*.25,radius:40},{id:"fac_fire_1",kind:"fire_station",x:y*.75,y:I*.25,radius:40},{id:"fac_hospital_1",kind:"hospital",x:y*.25,y:I*.75,radius:40},{id:"fac_church_1",kind:"church",x:y*.5,y:I*.5,radius:24}];for(let Vt=0;Vt<Math.min(4,M.length);Vt++){const U=M[Vt];X.push({id:`fac_bus_${Vt}`,kind:"bus_stop",x:U.x+h*2,y:U.y,radius:24})}const B=[{id:"hansya_alpha",name:"ザイバツ・コーポレーション",rect:{x:0,y:0,w:F,h:D},colorHex:9647082,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"smg",hate:"rocket"}},{id:"hansya_beta",name:"ヤクザ・シンジケート",rect:{x:0,y:D,w:F,h:D},colorHex:2450411,hostileHansyaIds:["hansya_alpha","hansya_gamma"],weapons:{basic:"pistol",angry:"shotgun",hate:"flamethrower"}},{id:"hansya_gamma",name:"ルーニー・反社勢",rect:{x:F,y:D,w:F,h:D},colorHex:1483594,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"dual_pistol",hate:"molotov"}}],Z=NI(p,n,x),V={};for(const Vt of o_)V[Vt]={...W2[Vt],...n.biomeSpawns?.[Vt]??{}};const{tiles:et,heights:lt,baseElevations:_t,slopeTiles:Dt,elevatedTiles:zt,elevatedHeights:Y,medianTiles:Q,sidewalkStyles:ft,biomes:it,crosswalks:Tt,roadMask:It,roadArrows:Bt,stopLines:de,tunnelBlockers:Gt}=p;return{id:a,width:c,height:l,chunkSize:u,tileSize:h,tiles:et,heights:lt,baseElevations:_t,slopeTiles:Dt,elevatedTiles:zt,elevatedHeights:Y,medianTiles:Q,sidewalkStyles:ft,biomes:it,crosswalks:Tt,roadMask:It,roadArrows:Bt,stopLines:de,tunnelBlockers:Gt,blocks:v,topology:n,blockOverrides:t,manualPatches:e,spawnPoints:b,vehicleSpawns:C,pickupSpawns:A,paintShops:w,crushers:E,trainLoopWaypoints:x,mapZones:z,biomeSpawns:V,facilityZones:X,trafficLightZones:M,hansyaZones:B,trainStations:Z}}class uO{maxCachedRegions;regionLru=new Map;summaries=new Map;playerCx=0;playerCy=0;tickCounter=0;constructor(t){if(t.maxCachedRegions<1)throw new Error("RegionStreamManager: maxCachedRegions must be >= 1");this.maxCachedRegions=t.maxCachedRegions}updatePlayerPosition(t,e){this.playerCx=Math.floor(t/ge),this.playerCy=Math.floor(e/ge),this.tickCounter++;for(let i=-2;i<=2;i++)for(let s=-2;s<=2;s++){const r=this.playerCx+s,o=this.playerCy+i;if(r<0||o<0)continue;const a=Math.floor(r/Ef),c=Math.floor(o/Ef);this.touchRegion(`${a}_${c}`)}}touchRegion(t){for(this.regionLru.has(t)&&this.regionLru.delete(t),this.regionLru.set(t,this.tickCounter);this.regionLru.size>this.maxCachedRegions;){const e=this.regionLru.keys().next().value;e!==void 0&&this.regionLru.delete(e)}}getChunkRingState(t,e){const i=Math.abs(t-this.playerCx),s=Math.abs(e-this.playerCy);return i<=1&&s<=1?"active":i<=2&&s<=2?"visual":"summary_only"}getLoadedRegionKeys(){return Array.from(this.regionLru.keys())}setChunkSummary(t){this.summaries.set(`${t.cx}_${t.cy}`,t)}getChunkSummary(t,e){return this.summaries.get(`${t}_${e}`)}evaluateDelayedEvents(t,e,i){const s=this.summaries.get(`${t}_${e}`);if(!s)throw new Error(`ChunkSummary not found for (${t}, ${e})`);const r=Math.max(0,i-s.lastUpdatedTick);return s.lastUpdatedTick=i,{elapsedTicks:r,congestionFactor:s.congestionFactor}}}function hO(n,t){if(typeof BroadcastChannel>"u")throw new Error("BroadcastChannel is not available in this environment");const e=new BroadcastChannel(n);return e.onmessage=i=>{const s=i.data;s?.type==="MAP_PREVIEW_UPDATE"&&s.project&&t({project:s.project,focusCx:s.focusCx??0,focusCy:s.focusCy??0,focusX:s.focusX,focusY:s.focusY})},()=>{e.close()}}const FI={lamp:"light-square",vending:"vending_machine",paint_shop:"paint_shop_gate",crusher:"car_crusher_unit"};function kI(n,t,e,i){return t.heightMode==="manual"||!e||n.precomputed?.objectZPrebaked?t.z:(i??We(n)).meshHeightAt(t.x,t.y)}function BI(n,t,e,i){const s=[],r=n.terrainCells.length>0;for(const o of s_(n)){const a=kI(n,o,r,i);if(o.kind.startsWith("pickup")){s.push({id:o.id,kind:o.kind,x:o.x,y:o.y,z:a});continue}const c=o.kind==="other_asset"?o.assetId:FI[o.kind],l=c?t.items[c]:void 0;l?.modelPath&&e.push({assetId:l.assetId,modelPath:l.modelPath,x:o.x,y:o.y,z:a,rotationRad:o.rotationRad??0,scale:l.scaleFactor??1})}return s}function HI(n,t){const e=[],{chunksX:i,chunksY:s}=n.spec;for(let r=0;r<s;r++)for(let o=0;o<i;o++)e.push(a0(n,o,r,t));return e}function zI(n,t){const e=n.terrainCells.length>0?We(n):void 0,i=HI(n,e),s=g0(n.nodes,n.edges,n.terrainCells,n.spec.chunksX,e),r=[];for(const c of s.layer4PropPlacements){const l=t.items[c.assetId];l?.modelPath&&r.push({assetId:l.assetId,modelPath:l.modelPath,x:c.x,y:c.y,z:c.z,rotationRad:c.angle,scale:l.scaleFactor??1})}const o=Eh(n),a=BI(n,t,r,e);return{terrainVertices:i,roadVertices:s.layer1RoadVertices,sidewalkVertices:s.layer1SidewalkVertices,lineVertices:s.layer2LineVertices,decalVertices:s.layer3DecalVertices,markingVertices:s.layer3MarkingVertices,tintVertices:s.layer3TintVertices,tintColors:s.layer3TintColors,planterVertices:s.medianPlanterVertices,planterColors:s.medianPlanterColors,railSleeperVertices:s.railSleeperVertices,railTrackVertices:s.railTrackVertices,viaductPillarCapVertices:s.viaductPillarCapVertices,viaductStructureVertices:s.viaductStructureVertices,viaductDecks:s.viaductDecks,viaductPillars:s.viaductPillars,crosswalkDecals:s.layer3DecalPlacements,pickupMarkers:a,modelInstances:r,proceduralEnv:o}}const Ka=new Map;function dO(n,t){Ka.set(n,t)}function fO(n){return Ka.get(n)}async function pO(n){const t=Ka.get(n);if(t)return t;if(typeof fetch>"u")throw new Error(`loadV3MapProject: fetch is unavailable for ${n}`);const e=await fetch(`./maps/v3/${n}.json`);if(!e.ok)throw new Error(`Failed to load v3 map ${n}: HTTP ${e.status}`);const i=await e.json();return Ka.set(n,i),i}const qa="_wp_";function GI(n){const t=new Map;for(const i of n){const s=i.id.lastIndexOf(qa);if(s<=0)continue;const r=i.id.slice(0,s),o=t.get(r)??[];o.push({index:Number(i.id.slice(s+qa.length)),node:i}),t.set(r,o)}const e=new Map;for(const[i,s]of t)e.set(i,s.sort((r,o)=>r.index-o.index).map(r=>r.node));return e}function VI(n,t){const e=new Set(n.edges.filter(s=>s.kind==="rail").flatMap(s=>[s.from,s.to])),i=[];for(const[s,r]of GI(n.nodes)){if(r.length<2)continue;const o=r.some(l=>e.has(l.id)),a=o&&s.endsWith("_loop");let c="expressway_2l";o&&(c=a?"railway_loop":"railway_line"),i.push({id:s,type:c,elevationOffset:Math.max(1,Math.round(r[0].z/Nh)),isOuterBoundary:a,waypoints:r.map(l=>[Math.round(l.x/t),Math.round(l.y/t)])})}return i}function WI(n){const t=new Map(n.nodes.map(i=>[i.id,i])),e=[];for(const i of n.edges){if(i.kind!=="rail"||i.from.includes(qa)&&i.to.includes(qa))continue;const s=t.get(i.from),r=t.get(i.to);!s||!r||e.push({points:[{x:s.x,y:s.y},...(i.controlPoints??[]).map(([o,a])=>({x:o,y:a})),{x:r.x,y:r.y}],closed:!1})}return e}function l_(n,t,e){return{x:Math.max(1,Math.min(n.width-2,Math.round(t/n.ts))),y:Math.max(1,Math.min(n.height-2,Math.round(e/n.ts)))}}function XI(n,t){return n.nodes.filter(e=>!e.id.includes("_wp_")).map(e=>{const i=We(n).evaluate(e.x,e.y),s=Math.max(0,Math.min(2,Math.round((e.z||i.z)/Nh)));return{id:e.id,name:e.id,gridPos:l_(t,e.x,e.y),elevation:s,biome:"shibuya_neon",hasTrafficLight:!!e.hasTrafficLight}})}function wu(n,t,e,i,s){return{id:t,from:e,to:i,roadProfile:n.roadProfile,medianStyle:n.medianStyle,sidewalkLeft:n.sidewalkLeft,sidewalkRight:n.sidewalkRight,elevation:1,trafficDensity:.7,routingStyle:s}}function YI(n,t,e,i,s){return{id:t,name:t,gridPos:l_(n,e,i),elevation:s.elevation,biome:s.biome,hasTrafficLight:!1}}function KI(n,t,e,i,s){const r=sc(t,e,i),o=Math.min(8,Math.max(2,r.length-1));let a=t.from;for(let c=1;c<o;c++){const l=Math.floor(c*(r.length-1)/o),[u,h]=r[l],d=`${t.id}_cp_${c}`;n.anchors.push(YI(n.g,d,u,h,s)),n.roads.push(wu(t,`${t.id}_seg_${c-1}`,a,d,"diagonal_allowed")),a=d}n.roads.push(wu(t,`${t.id}_seg_last`,a,t.to,"diagonal_allowed"))}function qI(n,t,e,i){if(t.elevationMode!=="custom"||n.terrainCells.length===0)return!1;const s=We(n).evaluate((e.x+i.x)*.5,(e.y+i.y)*.5).z;return(t.customHeightMeters??0)-s<=-2}function $I(n,t){const e=new Map(t.anchors.map(s=>[s.id,s])),i=new Map(n.nodes.map(s=>[s.id,s]));for(const s of n.edges){const r=ZI(n,s,e,i);r&&jI(t,s,r)}}function ZI(n,t,e,i){if(t.elevationMode==="viaduct")return null;const s=e.get(t.from),r=i.get(t.from),o=i.get(t.to);return!s||!e.get(t.to)||!r||!o||qI(n,t,r,o)?null:{fromAnchor:s,a:r,b:o}}function jI(n,t,e){t.controlPoints.length>0?KI(n,t,e.a,e.b,e.fromAnchor):n.roads.push(wu(t,t.id,t.from,t.to,"diagonal_allowed"))}function JI(n,t,e){if(t.terrainCells.length!==0)for(let i=0;i<n.height;i++)for(let s=0;s<n.width;s++){const r=We(t).evaluate((s+.5)*e,(i+.5)*e).z;n.baseElevations[i*n.width+s]=Math.max(0,Math.min(255,Math.round(r/Nh)))}}function Uh(n){let t=1/0,e=-1/0,i=1/0,s=-1/0;for(const[r,o]of n)r<t&&(t=r),r>e&&(e=r),o<i&&(i=o),o>s&&(s=o);return{minX:t,maxX:e,minY:i,maxY:s}}function QI(n){let t=0,e=0;for(const[i,s]of n)t+=i,e+=s;return{cx:t/n.length,cy:e/n.length}}function u_(n,t,e,i){const s=Math.max(0,Math.floor(t.minX/e)),r=Math.max(0,Math.floor(t.minY/e)),o=Math.min(n.width-1,Math.floor(t.maxX/e)),a=Math.min(n.height-1,Math.floor(t.maxY/e));for(let c=r;c<=a;c++)for(let l=s;l<=o;l++)i(l,c)}function tP(n,t,e){const i=Uh(t);u_(n,i,e,(s,r)=>{const o=s*e,a=o+e,c=r*e,l=c+e;kr(o,c,t)&&kr(a,c,t)&&kr(a,l,t)&&kr(o,l,t)&&Oh(n,r*n.width+s)})}function h_(n){if(n.footprintPolygon&&n.footprintPolygon.length>=3)return n.footprintPolygon;if(n.footprintShape==="rounded_barrel")return xh(n.x,n.y,n.w,n.d)}function eP(n){const t=n.layers.reduce((i,s)=>Math.max(i,s.zBottom+s.height),n.baseZ)+n.roofHeight,e=h_(n);return e?[{...Uh(e),topZ:t,polygon:e}]:n.collisionParts.map(i=>({minX:i.x-i.w*.5,maxX:i.x+i.w*.5,minY:i.y-i.d*.5,maxY:i.y+i.d*.5,topZ:t}))}function sl(n,t,e,i,s=!1){const r=Math.max(0,Math.min(n.width-1,Math.floor(t/i))),a=Math.max(0,Math.min(n.height-1,Math.floor(e/i)))*n.width+r;if(s&&n.tiles[a]===yt.RAIL){n.tiles[a]=yt.BUILDING;return}Oh(n,a)}function nP(n,t,e){for(let r=0;r<n.tiles.length;r++)n.tiles[r]===yt.BUILDING&&(n.tiles[r]=yt.PARK);const{buildings:i,waterPads:s}=Eh(t,{includeVisualDetails:!1});for(const r of s)qp(n,r.x,r.y,r.w,r.d,e,yt.WATER);n.buildingBoxes=i.flatMap(r=>eP(r));for(const r of i){const o=h_(r);if(o){tP(n,o,e);const{cx:c,cy:l}=QI(o);sl(n,c,l,e);const u=Uh(o);sl(n,(u.minX+u.maxX)*.5,(u.minY+u.maxY)*.5,e);continue}const a=r.kind==="station_complex";for(const c of r.collisionParts)qp(n,c.x,c.y,c.w,c.d,e,yt.BUILDING),sl(n,c.x,c.y,e,a)}}function iP(n,t,e){if(e===yt.BUILDING){Oh(n,t);return}(n.tiles[t]===yt.SIDEWALK||n.tiles[t]===yt.PARK)&&(n.tiles[t]=e)}function Kp(n,t,e,i,s){const r=n*t;if(s)return r>=e&&r+t<=i;const o=r+t*.5;return o>=e&&o<=i}function qp(n,t,e,i,s,r,o){const a=t-i*.5,c=t+i*.5,l=e-s*.5,u=e+s*.5,h=o===yt.BUILDING;u_(n,{minX:a,maxX:c,minY:l,maxY:u},r,(d,f)=>{Kp(f,r,l,u,h)&&Kp(d,r,a,c,h)&&iP(n,f*n.width+d,o)})}const sP=new Set([yt.SIDEWALK,yt.PARK,yt.ROAD]);function Oh(n,t){sP.has(n.tiles[t])&&(n.tiles[t]===yt.ROAD&&(n.roadArrows[t]=0,n.stopLines[t]=0,n.crosswalks[t]=0,n.roadMask[t]=0),n.tiles[t]=yt.BUILDING,n.heights[t]=Math.max(2,n.heights[t]))}function rP(n,t,e){n.pickupSpawns=[],n.trafficLightZones=[],n.paintShops=[],n.crushers=[];for(let i=0;i<n.tiles.length;i++)(n.tiles[i]===yt.PAINT_SHOP||n.tiles[i]===yt.CRUSHER)&&(n.tiles[i]=yt.PARK);for(const i of t.objects??[]){const s=Math.max(0,Math.min(n.width-1,Math.floor(i.x/e))),o=Math.max(0,Math.min(n.height-1,Math.floor(i.y/e)))*n.width+s;switch(i.kind){case"pickup_weapon":n.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"weapon",weaponId:i.weaponId??"pistol"});break;case"pickup_health":n.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"health"});break;case"pickup_armor":n.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"armor"});break;case"pickup_powerup":n.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"powerup",powerupType:"invuln"});break;case"paint_shop":n.paintShops.push({x:i.x,y:i.y}),n.tiles[o]=yt.PAINT_SHOP;break;case"crusher":n.crushers.push({x:i.x,y:i.y}),n.tiles[o]=yt.CRUSHER;break}}oP(n,t)}function oP(n,t){const e=tb(t.nodes,t.edges);for(const i of e)n.trafficLightZones.push({id:`tl_${i.nodeId}`,x:i.x,y:i.y,radius:i.radius,cycleSec:i.isScramble?15:12,phaseOffsetSec:i.phaseOffsetSec,...i.isScramble?{isScramble:!0}:{}});for(const i of t.nodes)i.override==="scramble"&&(n.trafficLightZones.some(s=>Math.hypot(s.x-i.x,s.y-i.y)<=24)||n.trafficLightZones.push({id:`tl_scramble_${i.id}`,x:i.x,y:i.y,radius:24,cycleSec:15,phaseOffsetSec:0,isScramble:!0}))}function aP(n,t,e,i){if(!n)return!1;for(const s of n)if(t+i>s.minX&&t-i<s.maxX&&e+i>s.minY&&e-i<s.maxY)return!0;return!1}function Fh(n,t,e){if(t<1||e<1||t>=n.width-1||e>=n.height-1)return!1;const i=(t+.5)*n.tileSize,s=(e+.5)*n.tileSize,r=n.playableBounds;if(r?.hasBorder&&(i<r.minX+10||i>r.maxX-10||s<r.minY+10||s>r.maxY-10))return!1;for(let o=-1;o<=1;o++)for(let a=-1;a<=1;a++){const c=n.tiles[(e+o)*n.width+(t+a)];if(c===yt.BUILDING||c===yt.WATER)return!1}return!aP(n.buildingBoxes,i,s,.8)}function cP(n,t,e){n.spawnPoints=n.spawnPoints.filter(i=>Fh(n,Math.floor(i.x/e),Math.floor(i.y/e))),n.spawnPoints.length<6&&lP(n,t,e),n.spawnPoints.length<8&&dP(n,e)}function lP(n,t,e){for(const i of t.nodes){const s=Math.floor(i.x/e),r=Math.floor(i.y/e);Fh(n,s,r)&&n.spawnPoints.push({x:(s+.5)*e,y:(r+.5)*e})}}function uP(n,t){let e=1/0;for(const i of t)e=Math.min(e,Math.hypot(n.x-i.x,n.y-i.y));return e}function hP(n,t){const e=[];for(let i=2;i<n.height-2;i+=4)for(let s=2;s<n.width-2;s+=4)Fh(n,s,i)&&e.push({x:(s+.5)*t,y:(i+.5)*t});return e}function dP(n,t){const e=hP(n,t);for(;n.spawnPoints.length<8&&e.length>0;){let i=0,s=-1;for(let o=0;o<e.length;o++){const a=uP(e[o],n.spawnPoints);a>s&&(s=a,i=o)}const[r]=e.splice(i,1);n.spawnPoints.push(r)}}function $p(n){const t={};for(const e of n.spec.biomes){const i={civilian:Math.max(0,Math.round(e.civilianCount??0)),cop:Math.max(0,Math.round(e.policePedCount??0)),car_thief:Math.max(0,Math.round(e.carthiefCount??0)),mugger:Math.max(0,Math.round(e.muggerCount??0)),side_by_side_walker:Math.max(0,Math.round(e.sideBySideWalkerCount??0)),hansya_member:Math.max(0,Math.round(e.hansyaCharCount??0))},s=i.civilian+i.cop+i.car_thief+i.mugger+i.side_by_side_walker+i.hansya_member,r={good_car:Math.max(0,Math.round(e.goodCarCount??0)),bad_car:Math.max(0,Math.round(e.badCarCount??0)),police:Math.max(0,Math.round(e.policeCarCount??0)),hansya_car:Math.max(0,Math.round(e.hansyaCarCount??0))},o=r.good_car+r.bad_car+r.police+r.hansya_car;t[e.id]={car_density:o>0?600:0,ped_density:s>0?600:0,car_multiplier:e.carMultiplier??1,car_counts:r,ped_counts:i,good_car_ratio:e.goodCarRatio,bad_car_ratio:e.badCarRatio,police_car_ratio:e.policeCarRatio,hansya_car_ratio:e.hansyaCarRatio}}return t}function fP(n){const t=[...o_],e=new Map(t.map((i,s)=>[i,s]));for(const i of n.spec.biomes)e.has(i.id)||(e.set(i.id,t.length),t.push(i.id));return{biomeIds:t,idxOf:e}}function pP(n,t,e){const{biomeIds:i,idxOf:s}=fP(t);n.biomeIds=i;const r=t.chunkBiomes;if(r)for(let o=0;o<n.height;o++){const a=Math.floor(o*e/ge);for(let c=0;c<n.width;c++){const l=Math.floor(c*e/ge),u=r[`${l},${a}`],h=u!==void 0?s.get(u):void 0;h!==void 0&&(n.biomes[o*n.width+c]=h)}}}function mO(n,t){const e=G2,i={ts:e,width:Math.max(32,Math.round(n.spec.chunksX*ge/e)),height:Math.max(32,Math.round(n.spec.chunksY*ge/e))},s={g:i,anchors:XI(n,i),roads:[]};$I(n,s);const r=n.zoningAreas.map(l=>({id:l.id,biome:l.biome||"shibuya_neon",baseElevation:1,polygon:l.polygon.map(([u,h])=>[Math.round(u/e),Math.round(h/e)])})),o={version:"2.0",gridSize:{width:i.width,height:i.height},chunkSize:16,tileMeters:e,anchors:s.anchors,roads:s.roads,elevatedNetworks:VI(n,e),zones:r,biomeSpawns:$p(n),railPaths:WI(n),stationSites:U2(n.tileRoles)},a=OI(o,{blocks:{}},{patches:[]},t,{seed:n.spec.seed}),c=Ug(n.spec.chunksX,n.spec.chunksY,!!n.spec.hasBorderPadding);if(a.playableBounds=c,c.hasBorder){const l=c.maxX-c.minX,u=c.maxY-c.minY;for(const h of a.facilityZones)h.kind==="police_station"?(h.x=c.minX+l*.25,h.y=c.minY+u*.25):h.kind==="fire_station"?(h.x=c.minX+l*.75,h.y=c.minY+u*.25):h.kind==="hospital"&&(h.x=c.minX+l*.25,h.y=c.minY+u*.75)}return JI(a,n,e),a.biomeSpawns=$p(n),pP(a,n,e),nP(a,n,e),rP(a,n,e),cP(a,n,e),a}const d_={TERRAIN:{yOffset:0,renderOrder:1},DECAL:{yOffset:.04,renderOrder:2},SHADOW:{yOffset:.08,renderOrder:3},VEHICLE:{yOffset:.12,renderOrder:4},PED:{yOffset:.16,renderOrder:5},XRAY:{renderOrder:7},VFX:{yOffset:.25,renderOrder:8}},mP={noon:{mode:"noon",skyHex:8900331,fogHex:14477554,fogNear:110,fogFar:460,ambientHex:15331060,groundHex:7893356,ambientIntensity:1.45,sunHex:16776693,sunIntensity:2.6,environmentIntensity:1,shadowTintRgb:[.76,.82,.94],enableHeadlights:!1,hazeNearRatio:.3,hazeFarRatio:4,aviationLightRadius:.35,aviationLightIntensity:.55},dusk:{mode:"dusk",skyHex:1973038,fogHex:3878218,fogNear:120,fogFar:480,ambientHex:12891645,groundHex:3353402,ambientIntensity:.45,sunHex:16486972,sunIntensity:.65,environmentIntensity:.45,shadowTintRgb:[.46,.48,.68],enableHeadlights:!0,hazeNearRatio:.4,hazeFarRatio:6,aviationLightRadius:.8,aviationLightIntensity:.9},night:{mode:"night",skyHex:329745,fogHex:593436,fogNear:130,fogFar:520,ambientHex:6583435,groundHex:1120295,ambientIntensity:.25,sunHex:3718648,sunIntensity:.3,environmentIntensity:.2,shadowTintRgb:[.35,.4,.6],enableHeadlights:!0,hazeNearRatio:.5,hazeFarRatio:8,aviationLightRadius:1,aviationLightIntensity:1}};function gP(n){return mP[n]}function _P(n,t,e,i){if(!n||!n.isFog)return;const s=n;if(!i){s.near=t.fogNear,s.far=t.fogFar;return}const r=Math.max(1,e);s.near=r*t.hazeNearRatio,s.far=r*t.hazeFarRatio}const Zp=1.1,gO=.35;function _O(n,t,e,i,s,r){return{x:n,y:r+d_.SHADOW.yOffset,z:t,rotationY:-e,scaleX:i*Zp,scaleZ:s*Zp}}function xP(n,t,e,i,s){let r=0;for(let o=1;o<=4;o++){const a=Math.round(t+i*o),c=Math.round(e+s*o);if(a<0||c<0||a>=n.width||c>=n.height)break;const l=c*n.width+a;if(n.tiles[l]!==yt.BUILDING)continue;const u=n.baseElevations?n.baseElevations[l]:0;if(n.heights[l]+u*.5>=o*1.5){const d=Math.max(1,4-o);r=Math.max(r,d)}}return r}function xO(n,t={x:1,y:1}){const e=new Uint8Array(n.width*n.height),i=Math.hypot(t.x,t.y)||1,s=-t.x/i,r=-t.y/i;for(let o=0;o<n.height;o++)for(let a=0;a<n.width;a++){const c=o*n.width+a;e[c]=n.tiles[c]===yt.BUILDING?0:xP(n,a,o,s,r)}return e}function MO(n,t,e,i=0,s=Me){const c=.28+.55*Math.max(0,e-i);return{x:n+s.x*c,y:t+s.y*c,groundY:i+d_.SHADOW.yOffset}}function vO(n,t,e,i,s){const r=Math.hypot(i-t,s-e);if(r<.1)return!1;const o=n.tileSize*.4,a=Math.ceil(r/o);for(let c=1;c<a;c++){const l=c/a,u=t+(i-t)*l,h=e+(s-e)*l,d=Math.floor(u/n.tileSize),f=Math.floor(h/n.tileSize);if(d<0||f<0||d>=n.width||f>=n.height||n.tiles[f*n.width+d]===yt.BUILDING)return!0}return!1}const MP=1.15,vP=100;function yP(n){n.toneMapping=Xm,n.toneMappingExposure=MP}function SP(n){try{const t=new lu(n),e=new R2,i=t.fromScene(e,.04);return e.dispose(),t.dispose(),i}catch{return null}}function yO(n,t,e,i){const s=gP(e);yP(n),t.background=new xt(s.skyHex),t.fog=new Qu(s.fogHex,s.fogNear,s.fogFar),t.environmentIntensity=s.environmentIntensity;const r=SP(n);r&&(t.environment=r.texture);const o=new kE(s.ambientHex,s.groundHex,s.ambientIntensity),a=new Ng(s.sunHex,s.sunIntensity),c=UR(vP);return a.position.set(c.x,c.y,c.z),t.add(o,a),{hemi:o,sun:a,envRenderTarget:r,palette:s,updateHaze(l){_P(t.fog,s,l,i)}}}const EP={EXPLODE_SMALL:{radiusMeters:6.5,hasRing:!0,shakeAmplitude:.45,shakeDurationSec:.28},EXPLODE_NORMAL:{radiusMeters:11,hasRing:!0,shakeAmplitude:.8,shakeDurationSec:.36},EXPLODE_LARGE:{radiusMeters:18,hasRing:!0,shakeAmplitude:1.2,shakeDurationSec:.45},EXPLODE_NO_RING:{radiusMeters:7,hasRing:!1,shakeAmplitude:.3,shakeDurationSec:.25}},TP=28,AP={maxHp:100,maxArmor:100,walkSpeed:4.5,sprintSpeed:7,respawnWaitSec:3,respawnInvulnSec:2,tileSizeMeters:4},bP={civilianKill:25,civilianVehicleExplode:100,copKill:180,policeCarExplode:250,swatKill:220,swatVehicleExplode:350,agentKill:300,agentVehicleExplode:450,militaryKill:350,militaryVehicleExplode:500},wP=[{level:1,crimeScoreThreshold:100,maxPoliceCars:1,cooldownSec:15,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:2,crimeScoreThreshold:300,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:3,crimeScoreThreshold:600,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:4,crimeScoreThreshold:1e3,maxPoliceCars:3,cooldownSec:0,deployVehicles:["police","swat"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:5,crimeScoreThreshold:1600,maxPoliceCars:5,cooldownSec:0,deployVehicles:["agent_car"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0},{level:6,crimeScoreThreshold:2400,maxPoliceCars:6,cooldownSec:0,deployVehicles:["land_roamer","apc","tank","armed_land_roamer"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0}],RP=["#38bdf8","#f43f5e","#22c55e","#facc15","#c084fc","#fb923c"],ur={EXPLOSION_SPECS:EP,PLAYER_VISIBILITY_RADIUS:TP,PLAYER_CONFIG:AP,CRIME_SCORE_WEIGHTS:bP,WANTED_LEVELS:wP,PLAYER_COLORS:RP},CP={name:"宣伝トラック",maxSpeed:28,accel:21,turnRate:2,maxHp:400,massRatio:2.4,rearEndStability:2.8,brakeFriction:1.2,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.65,colorHex:"#f1f5f9",widthMeters:3,lengthMeters:7.9,heightMeters:3.5,specialAction:"none",music:{track:"bgm/甘露で決まり！夢の高収入ライフ",when:"always",volume:.3,refDistance:16,rolloff:1,maxDistance:60,randomStart:!0}},IP={name:"特殊エージェント車",maxSpeed:46,aiMaxSpeed:48,accel:35,turnRate:3.2,maxHp:400,massRatio:1.3,rearEndStability:2.8,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.38,antiStrength:.7,colorHex:"#0f172a",widthMeters:1.95,lengthMeters:4.5,heightMeters:1.65,specialAction:"siren",isLawEnforcement:!0},PP={name:"救急車",maxSpeed:36,accel:27,turnRate:2.5,maxHp:340,massRatio:1.4,rearEndStability:2.5,brakeFriction:1.8,handbrakeSlide:.45,skidThreshold:.55,antiStrength:.8,colorHex:"#f8fafc",widthMeters:2.1,lengthMeters:4.8,heightMeters:2,specialAction:"siren_heal"},LP={name:"装甲輸送車",maxSpeed:31,accel:24,turnRate:2,maxHp:960,massRatio:3.8,rearEndStability:3.5,brakeFriction:2,handbrakeSlide:.25,skidThreshold:.75,antiStrength:.25,colorHex:"#4d7c0f",widthMeters:2.5,lengthMeters:5.8,heightMeters:2.3,specialAction:"armored",isLawEnforcement:!0},DP={name:"武装ランドローマー",maxSpeed:38,accel:29,turnRate:2.7,maxHp:560,massRatio:1.9,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.6,colorHex:"#365314",widthMeters:2.1,lengthMeters:4.7,heightMeters:2.1,specialAction:"turret",isLawEnforcement:!0},NP={name:"都営バス",maxSpeed:27,accel:21,turnRate:1.9,maxHp:520,massRatio:2.6,rearEndStability:3,brakeFriction:1.3,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.6,colorHex:"#22c55e",widthMeters:2.4,lengthMeters:7.2,heightMeters:2.9,specialAction:"none"},UP={name:"コンパクトカー",maxSpeed:31,accel:24,turnRate:3.4,maxHp:200,massRatio:.8,rearEndStability:1.8,brakeFriction:2.2,handbrakeSlide:.65,skidThreshold:.45,antiStrength:1.4,colorHex:"#38bdf8",widthMeters:1.8,lengthMeters:3.6,heightMeters:1.5,specialAction:"none"},OP={name:"ポンプ消防車",maxSpeed:32,accel:24,turnRate:2.1,maxHp:480,massRatio:2.2,rearEndStability:3,brakeFriction:1.4,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.55,colorHex:"#dc2626",widthMeters:2.3,lengthMeters:5.8,heightMeters:2.2,specialAction:"water_cannon"},FP={name:"反社勢専用車",maxSpeed:42,accel:32,turnRate:3.1,maxHp:300,massRatio:1.1,rearEndStability:2.2,brakeFriction:2.5,handbrakeSlide:.65,skidThreshold:.4,antiStrength:.9,colorHex:"#9333ea",widthMeters:1.95,lengthMeters:4.4,heightMeters:1.65,specialAction:"none"},kP={name:"軽トラック",maxSpeed:31,accel:24,turnRate:3.4,maxHp:200,massRatio:.8,rearEndStability:1.8,brakeFriction:2.2,handbrakeSlide:.65,skidThreshold:.45,antiStrength:1.4,colorHex:"#374151",widthMeters:2.6,lengthMeters:4.4,heightMeters:1.7,specialAction:"none"},BP={name:"ランドローマー",maxSpeed:38,accel:29,turnRate:2.7,maxHp:480,massRatio:1.7,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.65,colorHex:"#65a30d",widthMeters:2.1,lengthMeters:4.6,heightMeters:2,specialAction:"armored",isLawEnforcement:!0},HP={name:"警視庁パトカー",maxSpeed:42,accel:32,turnRate:3.1,maxHp:300,massRatio:1.15,rearEndStability:2.6,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.4,antiStrength:.85,colorHex:"#1e293b",widthMeters:1.9,lengthMeters:4.4,heightMeters:1.85,specialAction:"siren",isLawEnforcement:!0},zP={name:"郵便配達バン",maxSpeed:31,accel:24,turnRate:2.2,maxHp:360,massRatio:1.8,rearEndStability:2.6,brakeFriction:1.6,handbrakeSlide:.4,skidThreshold:.6,antiStrength:.8,colorHex:"#dc2626",widthMeters:2.6,lengthMeters:4.3,heightMeters:1.7,specialAction:"none"},GP={name:"東京タクシー / セダン",maxSpeed:36,accel:27,turnRate:2.8,maxHp:260,massRatio:1,rearEndStability:2.2,brakeFriction:2,handbrakeSlide:.55,skidThreshold:.5,antiStrength:1,colorHex:"#facc15",widthMeters:1.9,lengthMeters:4.3,heightMeters:1.7,specialAction:"none"},VP={name:"スポーツクーペ",maxSpeed:48,accel:36,turnRate:3.3,maxHp:200,massRatio:.9,rearEndStability:1.4,brakeFriction:3,handbrakeSlide:.8,skidThreshold:.3,antiStrength:1.2,colorHex:"#ef4444",widthMeters:1.9,lengthMeters:4.2,heightMeters:1.45,specialAction:"none"},WP={name:"SWAT 装甲車",maxSpeed:34,aiMaxSpeed:42,accel:26,turnRate:2,maxHp:700,massRatio:2.8,rearEndStability:3.4,brakeFriction:1.8,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.35,colorHex:"#334155",widthMeters:2.4,lengthMeters:5.6,heightMeters:2.55,specialAction:"armored",isLawEnforcement:!0},XP={name:"戦車",maxSpeed:22,accel:17,turnRate:1.5,maxHp:2e3,massRatio:8,rearEndStability:4,brakeFriction:3,handbrakeSlide:.1,skidThreshold:.9,antiStrength:.1,colorHex:"#3f6212",widthMeters:2.8,lengthMeters:6.2,heightMeters:2.45,specialAction:"cannon",isLawEnforcement:!0},YP={name:"タクシー",maxSpeed:38,accel:29,turnRate:2.9,maxHp:260,massRatio:1,rearEndStability:2.2,brakeFriction:2.1,handbrakeSlide:.55,skidThreshold:.48,antiStrength:1,colorHex:"#facc15",widthMeters:1.9,lengthMeters:4.3,heightMeters:1.75,specialAction:"none"},KP={name:"山手線 E235系",maxSpeed:28,accel:10,turnRate:0,maxHp:null,massRatio:null,rearEndStability:4,brakeFriction:4,handbrakeSlide:0,skidThreshold:1,antiStrength:0,colorHex:"#84cc16",widthMeters:2.9,lengthMeters:12,heightMeters:2.6,specialAction:"rail"},qP={name:"配送トラック",maxSpeed:28,accel:21,turnRate:2,maxHp:400,massRatio:2.4,rearEndStability:2.8,brakeFriction:1.2,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.65,colorHex:"#e2e8f0",widthMeters:2.3,lengthMeters:5.4,heightMeters:2.35,specialAction:"none"},$P={name:"TV中継車",maxSpeed:31,accel:24,turnRate:2.2,maxHp:360,massRatio:1.8,rearEndStability:2.6,brakeFriction:1.6,handbrakeSlide:.4,skidThreshold:.6,antiStrength:.8,colorHex:"#94a3b8",widthMeters:2.2,lengthMeters:5,heightMeters:2,specialAction:"none"},ZP={adtruck:CP,agent_car:IP,ambulance:PP,apc:LP,armed_land_roamer:DP,bus:NP,compact:UP,firetruck:OP,hansya_car:FP,kei_truck:kP,land_roamer:BP,police:HP,postvan:zP,sedan:GP,sports:VP,swat:WP,tank:XP,taxi:YP,train:KP,truck:qP,tv_van:$P},jP={name:"二丁拳銃",damage:25,pellets:2,fireIntervalSec:.25,rangeMeters:24,pickupAmmo:40,maxAmmo:120,explosionRadius:0,isThrowable:!1,appliesBurn:!1},JP={name:"エレクトロガン",damage:40,pellets:1,fireIntervalSec:.05,rangeMeters:14,pickupAmmo:100,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isElectro:!0},QP={name:"素手",damage:15,pellets:1,fireIntervalSec:.4,rangeMeters:1.8,pickupAmmo:null,maxAmmo:null,explosionRadius:0,isThrowable:!1,appliesBurn:!1},tL={name:"火炎放射器",damage:8,pellets:1,fireIntervalSec:.08,rangeMeters:9,pickupAmmo:40,maxAmmo:100,explosionRadius:0,isThrowable:!1,appliesBurn:!0},eL={name:"手榴弾",damage:110,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:4.5,isThrowable:!0,appliesBurn:!1},nL={name:"火炎瓶",damage:50,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:3.5,isThrowable:!0,appliesBurn:!0},iL={name:"ピストル",damage:25,pellets:1,fireIntervalSec:.3,rangeMeters:24,pickupAmmo:24,maxAmmo:99,explosionRadius:0,isThrowable:!1,appliesBurn:!1},sL={name:"ロケットランチャー",damage:120,pellets:1,fireIntervalSec:1.2,rangeMeters:36,pickupAmmo:5,maxAmmo:20,explosionRadius:5,isThrowable:!1,appliesBurn:!1},rL={name:"ショットガン",damage:18,pellets:6,fireIntervalSec:.85,rangeMeters:14,pickupAmmo:12,maxAmmo:50,explosionRadius:0,isThrowable:!1,appliesBurn:!1},oL={name:"サイレンサーSMG",damage:14,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isSilenced:!0},aL={name:"サブマシンガン",damage:15,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1},cL={dual_pistol:jP,electro_gun:JP,fist:QP,flamethrower:tL,grenade:eL,molotov:nL,pistol:iL,rocket:sL,shotgun:rL,silenced_smg:oL,smg:aL},lL=/^#[0-9a-f]{6}$/i;function f_(n){return Object.fromEntries(Object.entries(n).map(([t,e])=>[t,e===null?1/0:e]))}const jp=["always","siren","driven"];function Cr(n,t){return typeof n=="number"&&Number.isFinite(n)&&n>=t}function uL(n){const t=[];return(typeof n.track!="string"||!n.track.startsWith("bgm/"))&&t.push('track は "bgm/<曲名>"'),jp.includes(n.when)||t.push(`when は ${jp.join(" / ")}`),(!Cr(n.volume,0)||n.volume>1)&&t.push("volume は 0〜1"),(!Cr(n.refDistance,0)||n.refDistance<=0)&&t.push("refDistance は正の数"),Cr(n.rolloff,0)||t.push("rolloff は 0 以上"),Cr(n.maxDistance,0)&&Cr(n.refDistance,0)&&n.maxDistance>n.refDistance||t.push("maxDistance は refDistance より大きい数"),n.randomStart!==void 0&&typeof n.randomStart!="boolean"&&t.push("randomStart は boolean"),t}function hL(n,t){const e=t,i=uL(e);if(i.length>0)throw new Error(`vehicles/${n}: music の設定が不正です（${i.join("、")}）`);return e}function dL(n){const t={};for(const[e,i]of Object.entries(n)){const s=i.colorHex;if(typeof s!="string"||!lL.test(s))throw new Error(`vehicles/${e}: colorHex は "#rrggbb" 形式で指定してください: ${String(s)}`);t[e]={...f_(i),category:e,colorHex:Number.parseInt(s.slice(1),16),...i.music===void 0?{}:{music:hL(e,i.music)}}}return t}function fL(n){const t={};for(const[e,i]of Object.entries(n))t[e]={...f_(i),id:e};return t}const p_=ur.EXPLOSION_SPECS,SO=ur.PLAYER_VISIBILITY_RADIUS,EO=ur.PLAYER_CONFIG,TO=fL(cL),pL=dL(ZP),AO=ur.CRIME_SCORE_WEIGHTS,bO=ur.WANTED_LEVELS,wO=ur.PLAYER_COLORS;function Ru(n,t,e=72){const i=p_[n].shakeAmplitude,s=Math.max(0,1-t/Math.max(.001,e));return i*s*s}const Jp=15*Math.PI/180,m_=48,mL=400,gL=1.5;function g_(n,t,e,i,s=0){const r={x:t,y:s,z:e};return n==="classic"?{position:{x:t,y:s+i,z:e+gL},lookAt:r}:{position:{x:t,y:s+i*Math.cos(Jp),z:e+i*Math.sin(Jp)},lookAt:r}}class _L{camera;mode;currentX=0;currentY=0;currentHeight=32;currentZ=null;shakeAmplitude=0;shakeTimer=0;shakeDuration=.35;shakePhase=0;constructor(t,e="aerial"){this.mode=e,this.camera=new Fe(m_,t,1,mL),this.camera.up.set(0,0,-1)}setMode(t){this.mode=t}getMode(){return this.mode}getHudZoomScale(){return Math.max(.4,this.currentHeight/32)}resize(t,e){this.camera.aspect=Math.max(.5,t/Math.max(1,e)),this.camera.updateProjectionMatrix()}snapTo(t,e){this.currentX=t,this.currentY=e}triggerExplosionShake(t,e,i,s=72){const r=Math.hypot(t-this.currentX,e-this.currentY),o=Ru(i,r,s);if(o<=.001)return;const a=p_[i].shakeDurationSec;o>=this.shakeAmplitude*(this.shakeTimer/Math.max(.001,this.shakeDuration))&&(this.shakeAmplitude=o,this.shakeDuration=a,this.shakeTimer=a)}update(t,e,i,s,r,o,a=0,c=0,l=!1,u=0,h=0){const d=Math.hypot(i,s),f=h>.1||d>.5,{desiredX:p,desiredY:_,desiredHeight:g}=this.computeDesiredTarget(t,e,i,s,r,a,c,l,h),m=l&&f?5.5:8,M=l&&f?3.2:4,v=1-Math.exp(-m*o);this.currentX+=(p-this.currentX)*v,this.currentY+=(_-this.currentY)*v,this.currentHeight+=(g-this.currentHeight)*(1-Math.exp(-M*o)),this.currentZ=this.currentZ===null?u:this.currentZ+(u-this.currentZ)*v;const{shakeOffsetX:x,shakeOffsetY:w}=this.advanceShake(o),{position:E,lookAt:b}=g_(this.mode,this.currentX,this.currentY,this.currentHeight,this.currentZ);this.camera.position.set(E.x+x,E.y,E.z+w),this.camera.lookAt(b.x+x*.5,b.y,b.z+w*.5)}getHeight(){return this.currentHeight}computeDesiredTarget(t,e,i,s,r,o,a,c,l=0){const u=Math.hypot(i,s),h=l>.1||u>.5;if(c&&!h)return{desiredX:t,desiredY:e,desiredHeight:14};let d=r?.45:.15;c&&(d=.05);const f=r?36:20.8,p=64,_=r?.9:.72,g=Math.max(0,l)*.45;return{desiredX:t+i*d+o,desiredY:e+s*d+a,desiredHeight:Math.min(p,f+u*_+g)}}advanceShake(t){if(this.shakeTimer<=0)return{shakeOffsetX:0,shakeOffsetY:0};this.shakeTimer=Math.max(0,this.shakeTimer-t),this.shakePhase+=t*55;const e=this.shakeTimer/Math.max(.001,this.shakeDuration),i=this.shakeAmplitude*e;return{shakeOffsetX:Math.sin(this.shakePhase*1.7)*i,shakeOffsetY:Math.cos(this.shakePhase*2.3)*i}}}const $a=32,xL={noon:{saturation:1.04,greenBoost:.14,shadowTint:[.97,.99,1.04],highlightTint:[1,1,1],contrast:.08},dusk:{saturation:1.06,greenBoost:.04,shadowTint:[.95,.95,1.06],highlightTint:[1.04,1,.9],contrast:.06},night:{saturation:.95,greenBoost:0,shadowTint:[.9,.97,1.12],highlightTint:[1,1,1.02],contrast:.05}};function Zr(n){return Math.min(1,Math.max(0,n))}function rl(n,t,e){const i=Zr((e-n)/(t-n));return i*i*(3-2*i)}function ML(n,t,e,i){const s=xL[n],r=.2126*t+.7152*e+.0722*i,o=Zr((e-Math.max(t,i))*4),a=s.saturation+s.greenBoost*o,c=1-rl(.05,.55,r),l=rl(.4,1,r),u=[0,0,0],h=[t,e,i];for(let d=0;d<3;d++){let f=r+(h[d]-r)*a;f*=1+(s.shadowTint[d]-1)*c,f*=1+(s.highlightTint[d]-1)*l,f=Zr(f),u[d]=Zr(f+(rl(0,1,f)-f)*s.contrast)}return u}function Qp(n,t=new Uint8Array($a**3*4)){const e=$a,i=1/(e-1);for(let s=0;s<e;s++)for(let r=0;r<e;r++)for(let o=0;o<e;o++){const a=ML(n,o*i,s*i,r*i),c=(s*e*e+r*e+o)*4;t[c]=Math.round(a[0]*255),t[c+1]=Math.round(a[1]*255),t[c+2]=Math.round(a[2]*255),t[c+3]=255}return t}const vL=.45;function RO(n,t){const e=Ru("EXPLODE_LARGE",0);return e<=0?0:Zr(Ru(n,t)/e)}function tm(n){const t=1-n/vL;return t<=0?0:t*t}const yL=.2,SL=.92,EL=.08,TL=.35,em=4,__=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,AL=`
uniform sampler2D tScene;
uniform sampler2D tLut;
uniform sampler2D tBloom;
uniform vec2 uTexel;
uniform float uAspect;
uniform vec4 uShock;
uniform float uVignette;
uniform float uLutSize;
uniform float uBloomStrength;
varying vec2 vUv;

vec3 sampleScene(vec2 uv) { return texture2D(tScene, uv).rgb; }

#ifdef FXAA
float lumaOf(vec3 c) { return sqrt(dot(min(c, vec3(1.0)), vec3(0.299, 0.587, 0.114))); }
vec3 fxaa(vec2 uv) {
  vec3 rgbM = sampleScene(uv);
  float lumaM = lumaOf(rgbM);
  float lumaNW = lumaOf(sampleScene(uv + vec2(-1.0, -1.0) * uTexel));
  float lumaNE = lumaOf(sampleScene(uv + vec2(1.0, -1.0) * uTexel));
  float lumaSW = lumaOf(sampleScene(uv + vec2(-1.0, 1.0) * uTexel));
  float lumaSE = lumaOf(sampleScene(uv + vec2(1.0, 1.0) * uTexel));
  float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
  float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));
  if (lumaMax - lumaMin < max(0.0312, lumaMax * 0.125)) return rgbM;
  vec2 dir = vec2(-((lumaNW + lumaNE) - (lumaSW + lumaSE)), (lumaNW + lumaSW) - (lumaNE + lumaSE));
  float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.03125, 0.0078125);
  float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
  dir = clamp(dir * rcpDirMin, vec2(-8.0), vec2(8.0)) * uTexel;
  vec3 rgbA = 0.5 * (sampleScene(uv - dir * 0.1667) + sampleScene(uv + dir * 0.1667));
  vec3 rgbB = rgbA * 0.5 + 0.25 * (sampleScene(uv - dir * 0.5) + sampleScene(uv + dir * 0.5));
  float lumaB = lumaOf(rgbB);
  return (lumaB < lumaMin || lumaB > lumaMax) ? rgbA : rgbB;
}
#endif

vec3 applyLut(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  float n = uLutSize;
  float b = c.b * (n - 1.0);
  float b0 = floor(b);
  float b1 = min(b0 + 1.0, n - 1.0);
  float x = (c.r * (n - 1.0) + 0.5) / (n * n);
  float y = (c.g * (n - 1.0) + 0.5) / n;
  vec3 s0 = texture2D(tLut, vec2(x + b0 / n, y)).rgb;
  vec3 s1 = texture2D(tLut, vec2(x + b1 / n, y)).rgb;
  return mix(s0, s1, b - b0);
}

void main() {
  vec3 color;
  if (uShock.z > 0.0) {
    // 爆発直後のみ: 中心の周りを揺らがせ（陽炎）、外向きに RGB をずらす（色収差）
    vec2 d = (vUv - uShock.xy) * vec2(uAspect, 1.0);
    float r = length(d);
    float fall = uShock.z * (1.0 - smoothstep(0.0, 0.35, r));
    vec2 dir = d / max(r, 1e-4) / vec2(uAspect, 1.0);
    vec2 wobble = vec2(sin(vUv.y * 90.0 + uShock.w * 40.0), cos(vUv.x * 90.0 + uShock.w * 37.0)) * 0.004 * fall;
    vec2 uvS = vUv + wobble;
    vec2 ca = dir * 0.008 * fall;
    color = vec3(texture2D(tScene, uvS + ca).r, texture2D(tScene, uvS).g, texture2D(tScene, uvS - ca).b);
  } else {
#ifdef FXAA
    color = fxaa(vUv);
#else
    color = sampleScene(vUv);
#endif
  }
#ifdef BLOOM
  color += texture2D(tBloom, vUv).rgb * uBloomStrength;
#endif
  gl_FragColor = vec4(applyLut(color), 1.0);
  vec2 vc = (vUv - 0.5) * 2.0;
  gl_FragColor.rgb *= 1.0 - uVignette * smoothstep(0.4, 2.0, dot(vc, vc));
}
`,bL=`
uniform sampler2D tSrc;
uniform vec2 uSrcTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 c = 0.25 * (
    texture2D(tSrc, vUv + uSrcTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uSrcTexel * vec2(1.0, -1.0)).rgb +
    texture2D(tSrc, vUv + uSrcTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uSrcTexel * vec2(1.0, 1.0)).rgb);
  float l = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * smoothstep(uThreshold, uThreshold + uKnee, l), 1.0);
}
`,wL=`
uniform sampler2D tSrc;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
  c += (texture2D(tSrc, vUv + uStep * 1.3846).rgb + texture2D(tSrc, vUv - uStep * 1.3846).rgb) * 0.3162;
  c += (texture2D(tSrc, vUv + uStep * 3.2308).rgb + texture2D(tSrc, vUv - uStep * 3.2308).rgb) * 0.0702;
  gl_FragColor = vec4(c, 1.0);
}
`;function RL(n){return n.extensions.has("EXT_color_buffer_float")||n.extensions.has("EXT_color_buffer_half_float")}function CO(n,t,e){return!t.enabled||!RL(n)?null:new IL(n,{bloom:t.bloom},e)}function nm(n,t){return new An({vertexShader:__,fragmentShader:n,uniforms:t,depthTest:!1,depthWrite:!1,toneMapped:!1})}function Cu(n){return new Ri(1,1,{type:nr,depthBuffer:n,stencilBuffer:n,minFilter:xe,magFilter:xe,generateMipmaps:!1})}function CL(){const n=Cu(!0);return n.texture.colorSpace=Te,n.isXRRenderTarget=!0,n}class IL{constructor(t,e,i){this.renderer=t;const s=$a;Qp(i,this.lutData),this.lutTexture=new Qi(this.lutData,s*s,s,ke,Nn),this.lutTexture.minFilter=xe,this.lutTexture.magFilter=xe,this.lutTexture.generateMipmaps=!1,this.lutTexture.needsUpdate=!0,this.bloomA=e.bloom?Cu(!1):null,this.bloomB=e.bloom?Cu(!1):null;const r={FXAA:""};e.bloom&&(r.BLOOM=""),this.uber=new An({vertexShader:__,fragmentShader:AL,defines:r,uniforms:{tScene:{value:this.sceneTarget.texture},tLut:{value:this.lutTexture},tBloom:{value:this.bloomA?.texture??null},uTexel:{value:new St(1,1)},uAspect:{value:1},uShock:{value:new Jt(.5,.5,0,0)},uVignette:{value:yL},uLutSize:{value:s},uBloomStrength:{value:TL}},depthTest:!1,depthWrite:!1,toneMapped:!1}),this.brightMat=e.bloom?nm(bL,{tSrc:{value:this.sceneTarget.texture},uSrcTexel:{value:new St(1,1)},uThreshold:{value:SL},uKnee:{value:EL}}):null,this.blurMat=e.bloom?nm(wL,{tSrc:{value:null},uStep:{value:new St(1,0)}}):null;const o=new he;o.setAttribute("position",new Zt([-1,-1,0,3,-1,0,-1,3,0],3)),this.quad=new Lt(o,this.uber),this.quad.frustumCulled=!1,this.quadScene.add(this.quad),this.setSize()}sceneTarget=CL();bloomA;bloomB;quadScene=new vg;quadCamera=new ec(-1,1,1,-1,0,1);quad;uber;brightMat;blurMat;lutData=new Uint8Array($a**3*4);lutTexture;bufSize=new St;shockWorld=new P;shockProj=new P;shockStrength=0;shockElapsed=0;getSceneTarget(){return this.sceneTarget}getUberMaterial(){return this.uber}getBloomTargetSize(){return{width:this.bloomA?.width??0,height:this.bloomA?.height??0}}setSize(){const{x:t,y:e}=this.renderer.getDrawingBufferSize(this.bufSize),i=Math.max(1,Math.floor(t)),s=Math.max(1,Math.floor(e));if(this.sceneTarget.setSize(i,s),this.uber.uniforms.uTexel.value.set(1/i,1/s),this.uber.uniforms.uAspect.value=i/s,this.bloomA&&this.bloomB&&this.brightMat){const r=Math.max(1,Math.floor(i/em)),o=Math.max(1,Math.floor(s/em));this.bloomA.setSize(r,o),this.bloomB.setSize(r,o),this.brightMat.uniforms.uSrcTexel.value.set(1/i,1/s)}}setTimeOfDay(t){Qp(t,this.lutData),this.lutTexture.needsUpdate=!0}triggerShock(t,e,i,s){s<=0||s<this.shockStrength*tm(this.shockElapsed)||(this.shockStrength=s,this.shockElapsed=0,this.shockWorld.set(t,i,e))}update(t,e){const i=this.uber.uniforms.uShock.value;if(this.shockStrength<=0){i.z=0;return}this.shockElapsed+=t;const s=this.shockStrength*tm(this.shockElapsed);if(s<=0){this.shockStrength=0,i.z=0;return}this.shockProj.copy(this.shockWorld).project(e),i.set(this.shockProj.x*.5+.5,this.shockProj.y*.5+.5,s,this.shockElapsed)}render(t,e){const i=this.renderer;i.setRenderTarget(this.sceneTarget),i.render(t,e),this.renderBloom(),i.setRenderTarget(null),this.quad.material=this.uber,i.render(this.quadScene,this.quadCamera)}renderBloom(){if(!this.bloomA||!this.bloomB||!this.brightMat||!this.blurMat)return;const t=this.renderer,e=this.blurMat.uniforms.uStep.value;this.quad.material=this.brightMat,t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera),this.quad.material=this.blurMat,this.blurMat.uniforms.tSrc.value=this.bloomA.texture,e.set(1/this.bloomA.width,0),t.setRenderTarget(this.bloomB),t.render(this.quadScene,this.quadCamera),this.blurMat.uniforms.tSrc.value=this.bloomB.texture,e.set(0,1/this.bloomA.height),t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera)}warmUp(t){const e=this.renderer;if(e.setRenderTarget(this.sceneTarget),t(),this.bloomA&&this.brightMat&&this.blurMat){e.setRenderTarget(this.bloomA);for(const i of[this.brightMat,this.blurMat])this.quad.material=i,e.compile(this.quadScene,this.quadCamera)}e.setRenderTarget(null),this.quad.material=this.uber,e.compile(this.quadScene,this.quadCamera)}dispose(){this.sceneTarget.dispose(),this.bloomA?.dispose(),this.bloomB?.dispose(),this.uber.dispose(),this.brightMat?.dispose(),this.blurMat?.dispose(),this.lutTexture.dispose(),this.quad.geometry.dispose()}}function im(n,t){if(t===Rx)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),n;if(t===au||t===ig){let e=n.getIndex();if(e===null){const o=[],a=n.getAttribute("position");if(a!==void 0){for(let c=0;c<a.count;c++)o.push(c);n.setIndex(o),e=n.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),n}const i=e.count-2,s=[];if(t===au)for(let o=1;o<=i;o++)s.push(e.getX(0)),s.push(e.getX(o)),s.push(e.getX(o+1));else for(let o=0;o<i;o++)o%2===0?(s.push(e.getX(o)),s.push(e.getX(o+1)),s.push(e.getX(o+2))):(s.push(e.getX(o+2)),s.push(e.getX(o+1)),s.push(e.getX(o)));s.length/3!==i&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");const r=n.clone();return r.setIndex(s),r.clearGroups(),r}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",t),n}class PL extends lr{constructor(t){super(t),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(e){return new OL(e)}),this.register(function(e){return new FL(e)}),this.register(function(e){return new YL(e)}),this.register(function(e){return new KL(e)}),this.register(function(e){return new qL(e)}),this.register(function(e){return new BL(e)}),this.register(function(e){return new HL(e)}),this.register(function(e){return new zL(e)}),this.register(function(e){return new GL(e)}),this.register(function(e){return new UL(e)}),this.register(function(e){return new VL(e)}),this.register(function(e){return new kL(e)}),this.register(function(e){return new XL(e)}),this.register(function(e){return new WL(e)}),this.register(function(e){return new DL(e)}),this.register(function(e){return new $L(e)}),this.register(function(e){return new ZL(e)})}load(t,e,i,s){const r=this;let o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){const l=Vr.extractUrlBase(t);o=Vr.resolveURL(l,this.path)}else o=Vr.extractUrlBase(t);this.manager.itemStart(t);const a=function(l){s?s(l):console.error(l),r.manager.itemError(t),r.manager.itemEnd(t)},c=new Pg(this.manager);c.setPath(this.path),c.setResponseType("arraybuffer"),c.setRequestHeader(this.requestHeader),c.setWithCredentials(this.withCredentials),c.load(t,function(l){try{r.parse(l,o,function(u){e(u),r.manager.itemEnd(t)},a)}catch(u){a(u)}},i,a)}setDRACOLoader(t){return this.dracoLoader=t,this}setKTX2Loader(t){return this.ktx2Loader=t,this}setMeshoptDecoder(t){return this.meshoptDecoder=t,this}register(t){return this.pluginCallbacks.indexOf(t)===-1&&this.pluginCallbacks.push(t),this}unregister(t){return this.pluginCallbacks.indexOf(t)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(t),1),this}parse(t,e,i,s){let r;const o={},a={},c=new TextDecoder;if(typeof t=="string")r=JSON.parse(t);else if(t instanceof ArrayBuffer)if(c.decode(new Uint8Array(t,0,4))===x_){try{o[Ht.KHR_BINARY_GLTF]=new jL(t)}catch(h){s&&s(h);return}r=JSON.parse(o[Ht.KHR_BINARY_GLTF].content)}else r=JSON.parse(c.decode(t));else r=t;if(r.asset===void 0||r.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}const l=new uD(r,{path:e||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});l.fileLoader.setRequestHeader(this.requestHeader);for(let u=0;u<this.pluginCallbacks.length;u++){const h=this.pluginCallbacks[u](l);h.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[h.name]=h,o[h.name]=!0}if(r.extensionsUsed)for(let u=0;u<r.extensionsUsed.length;++u){const h=r.extensionsUsed[u],d=r.extensionsRequired||[];switch(h){case Ht.KHR_MATERIALS_UNLIT:o[h]=new NL;break;case Ht.KHR_DRACO_MESH_COMPRESSION:o[h]=new JL(r,this.dracoLoader);break;case Ht.KHR_TEXTURE_TRANSFORM:o[h]=new QL;break;case Ht.KHR_MESH_QUANTIZATION:o[h]=new tD;break;default:d.indexOf(h)>=0&&a[h]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+h+'".')}}l.setExtensions(o),l.setPlugins(a),l.parse(i,s)}parseAsync(t,e){const i=this;return new Promise(function(s,r){i.parse(t,e,s,r)})}}function LL(){let n={};return{get:function(t){return n[t]},add:function(t,e){n[t]=e},remove:function(t){delete n[t]},removeAll:function(){n={}}}}const Ht={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"};class DL{constructor(t){this.parser=t,this.name=Ht.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){const t=this.parser,e=this.parser.json.nodes||[];for(let i=0,s=e.length;i<s;i++){const r=e[i];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&t._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(t){const e=this.parser,i="light:"+t;let s=e.cache.get(i);if(s)return s;const r=e.json,c=((r.extensions&&r.extensions[this.name]||{}).lights||[])[t];let l;const u=new xt(16777215);c.color!==void 0&&u.setRGB(c.color[0],c.color[1],c.color[2],Ve);const h=c.range!==void 0?c.range:0;switch(c.type){case"directional":l=new Ng(u),l.target.position.set(0,0,-1),l.add(l.target);break;case"point":l=new Dg(u),l.distance=h;break;case"spot":l=new HE(u),l.distance=h,c.spot=c.spot||{},c.spot.innerConeAngle=c.spot.innerConeAngle!==void 0?c.spot.innerConeAngle:0,c.spot.outerConeAngle=c.spot.outerConeAngle!==void 0?c.spot.outerConeAngle:Math.PI/4,l.angle=c.spot.outerConeAngle,l.penumbra=1-c.spot.innerConeAngle/c.spot.outerConeAngle,l.target.position.set(0,0,-1),l.add(l.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+c.type)}return l.position.set(0,0,0),l.decay=2,Jn(l,c),c.intensity!==void 0&&(l.intensity=c.intensity),l.name=e.createUniqueName(c.name||"light_"+t),s=Promise.resolve(l),e.cache.add(i,s),s}getDependency(t,e){if(t==="light")return this._loadLight(e)}createNodeAttachment(t){const e=this,i=this.parser,r=i.json.nodes[t],a=(r.extensions&&r.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(c){return i._getNodeRef(e.cache,a,c)})}}class NL{constructor(){this.name=Ht.KHR_MATERIALS_UNLIT}getMaterialType(){return Be}extendParams(t,e,i){const s=[];t.color=new xt(1,1,1),t.opacity=1;const r=e.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){const o=r.baseColorFactor;t.color.setRGB(o[0],o[1],o[2],Ve),t.opacity=o[3]}r.baseColorTexture!==void 0&&s.push(i.assignTexture(t,"map",r.baseColorTexture,Te))}return Promise.all(s)}}class UL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(t,e){const s=this.parser.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=s.extensions[this.name].emissiveStrength;return r!==void 0&&(e.emissiveIntensity=r),Promise.resolve()}}class OL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_CLEARCOAT}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const i=this.parser,s=i.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];if(o.clearcoatFactor!==void 0&&(e.clearcoat=o.clearcoatFactor),o.clearcoatTexture!==void 0&&r.push(i.assignTexture(e,"clearcoatMap",o.clearcoatTexture)),o.clearcoatRoughnessFactor!==void 0&&(e.clearcoatRoughness=o.clearcoatRoughnessFactor),o.clearcoatRoughnessTexture!==void 0&&r.push(i.assignTexture(e,"clearcoatRoughnessMap",o.clearcoatRoughnessTexture)),o.clearcoatNormalTexture!==void 0&&(r.push(i.assignTexture(e,"clearcoatNormalMap",o.clearcoatNormalTexture)),o.clearcoatNormalTexture.scale!==void 0)){const a=o.clearcoatNormalTexture.scale;e.clearcoatNormalScale=new St(a,a)}return Promise.all(r)}}class FL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_DISPERSION}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const s=this.parser.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=s.extensions[this.name];return e.dispersion=r.dispersion!==void 0?r.dispersion:0,Promise.resolve()}}class kL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_IRIDESCENCE}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const i=this.parser,s=i.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];return o.iridescenceFactor!==void 0&&(e.iridescence=o.iridescenceFactor),o.iridescenceTexture!==void 0&&r.push(i.assignTexture(e,"iridescenceMap",o.iridescenceTexture)),o.iridescenceIor!==void 0&&(e.iridescenceIOR=o.iridescenceIor),e.iridescenceThicknessRange===void 0&&(e.iridescenceThicknessRange=[100,400]),o.iridescenceThicknessMinimum!==void 0&&(e.iridescenceThicknessRange[0]=o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&(e.iridescenceThicknessRange[1]=o.iridescenceThicknessMaximum),o.iridescenceThicknessTexture!==void 0&&r.push(i.assignTexture(e,"iridescenceThicknessMap",o.iridescenceThicknessTexture)),Promise.all(r)}}class BL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_SHEEN}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const i=this.parser,s=i.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[];e.sheenColor=new xt(0,0,0),e.sheenRoughness=0,e.sheen=1;const o=s.extensions[this.name];if(o.sheenColorFactor!==void 0){const a=o.sheenColorFactor;e.sheenColor.setRGB(a[0],a[1],a[2],Ve)}return o.sheenRoughnessFactor!==void 0&&(e.sheenRoughness=o.sheenRoughnessFactor),o.sheenColorTexture!==void 0&&r.push(i.assignTexture(e,"sheenColorMap",o.sheenColorTexture,Te)),o.sheenRoughnessTexture!==void 0&&r.push(i.assignTexture(e,"sheenRoughnessMap",o.sheenRoughnessTexture)),Promise.all(r)}}class HL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_TRANSMISSION}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const i=this.parser,s=i.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];return o.transmissionFactor!==void 0&&(e.transmission=o.transmissionFactor),o.transmissionTexture!==void 0&&r.push(i.assignTexture(e,"transmissionMap",o.transmissionTexture)),Promise.all(r)}}class zL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_VOLUME}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const i=this.parser,s=i.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];e.thickness=o.thicknessFactor!==void 0?o.thicknessFactor:0,o.thicknessTexture!==void 0&&r.push(i.assignTexture(e,"thicknessMap",o.thicknessTexture)),e.attenuationDistance=o.attenuationDistance||1/0;const a=o.attenuationColor||[1,1,1];return e.attenuationColor=new xt().setRGB(a[0],a[1],a[2],Ve),Promise.all(r)}}class GL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_IOR}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const s=this.parser.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=s.extensions[this.name];return e.ior=r.ior!==void 0?r.ior:1.5,Promise.resolve()}}class VL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_SPECULAR}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const i=this.parser,s=i.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];e.specularIntensity=o.specularFactor!==void 0?o.specularFactor:1,o.specularTexture!==void 0&&r.push(i.assignTexture(e,"specularIntensityMap",o.specularTexture));const a=o.specularColorFactor||[1,1,1];return e.specularColor=new xt().setRGB(a[0],a[1],a[2],Ve),o.specularColorTexture!==void 0&&r.push(i.assignTexture(e,"specularColorMap",o.specularColorTexture,Te)),Promise.all(r)}}class WL{constructor(t){this.parser=t,this.name=Ht.EXT_MATERIALS_BUMP}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const i=this.parser,s=i.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];return e.bumpScale=o.bumpFactor!==void 0?o.bumpFactor:1,o.bumpTexture!==void 0&&r.push(i.assignTexture(e,"bumpMap",o.bumpTexture)),Promise.all(r)}}class XL{constructor(t){this.parser=t,this.name=Ht.KHR_MATERIALS_ANISOTROPY}getMaterialType(t){const i=this.parser.json.materials[t];return!i.extensions||!i.extensions[this.name]?null:zn}extendMaterialParams(t,e){const i=this.parser,s=i.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];return o.anisotropyStrength!==void 0&&(e.anisotropy=o.anisotropyStrength),o.anisotropyRotation!==void 0&&(e.anisotropyRotation=o.anisotropyRotation),o.anisotropyTexture!==void 0&&r.push(i.assignTexture(e,"anisotropyMap",o.anisotropyTexture)),Promise.all(r)}}class YL{constructor(t){this.parser=t,this.name=Ht.KHR_TEXTURE_BASISU}loadTexture(t){const e=this.parser,i=e.json,s=i.textures[t];if(!s.extensions||!s.extensions[this.name])return null;const r=s.extensions[this.name],o=e.options.ktx2Loader;if(!o){if(i.extensionsRequired&&i.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return e.loadTextureImage(t,r.source,o)}}class KL{constructor(t){this.parser=t,this.name=Ht.EXT_TEXTURE_WEBP,this.isSupported=null}loadTexture(t){const e=this.name,i=this.parser,s=i.json,r=s.textures[t];if(!r.extensions||!r.extensions[e])return null;const o=r.extensions[e],a=s.images[o.source];let c=i.textureLoader;if(a.uri){const l=i.options.manager.getHandler(a.uri);l!==null&&(c=l)}return this.detectSupport().then(function(l){if(l)return i.loadTextureImage(t,o.source,c);if(s.extensionsRequired&&s.extensionsRequired.indexOf(e)>=0)throw new Error("THREE.GLTFLoader: WebP required by asset but unsupported.");return i.loadTexture(t)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(t){const e=new Image;e.src="data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA",e.onload=e.onerror=function(){t(e.height===1)}})),this.isSupported}}class qL{constructor(t){this.parser=t,this.name=Ht.EXT_TEXTURE_AVIF,this.isSupported=null}loadTexture(t){const e=this.name,i=this.parser,s=i.json,r=s.textures[t];if(!r.extensions||!r.extensions[e])return null;const o=r.extensions[e],a=s.images[o.source];let c=i.textureLoader;if(a.uri){const l=i.options.manager.getHandler(a.uri);l!==null&&(c=l)}return this.detectSupport().then(function(l){if(l)return i.loadTextureImage(t,o.source,c);if(s.extensionsRequired&&s.extensionsRequired.indexOf(e)>=0)throw new Error("THREE.GLTFLoader: AVIF required by asset but unsupported.");return i.loadTexture(t)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(t){const e=new Image;e.src="data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABcAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAB9tZGF0EgAKCBgABogQEDQgMgkQAAAAB8dSLfI=",e.onload=e.onerror=function(){t(e.height===1)}})),this.isSupported}}class $L{constructor(t){this.name=Ht.EXT_MESHOPT_COMPRESSION,this.parser=t}loadBufferView(t){const e=this.parser.json,i=e.bufferViews[t];if(i.extensions&&i.extensions[this.name]){const s=i.extensions[this.name],r=this.parser.getDependency("buffer",s.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(e.extensionsRequired&&e.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(a){const c=s.byteOffset||0,l=s.byteLength||0,u=s.count,h=s.byteStride,d=new Uint8Array(a,c,l);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(u,h,d,s.mode,s.filter).then(function(f){return f.buffer}):o.ready.then(function(){const f=new ArrayBuffer(u*h);return o.decodeGltfBuffer(new Uint8Array(f),u,h,d,s.mode,s.filter),f})})}else return null}}class ZL{constructor(t){this.name=Ht.EXT_MESH_GPU_INSTANCING,this.parser=t}createNodeMesh(t){const e=this.parser.json,i=e.nodes[t];if(!i.extensions||!i.extensions[this.name]||i.mesh===void 0)return null;const s=e.meshes[i.mesh];for(const l of s.primitives)if(l.mode!==sn.TRIANGLES&&l.mode!==sn.TRIANGLE_STRIP&&l.mode!==sn.TRIANGLE_FAN&&l.mode!==void 0)return null;const o=i.extensions[this.name].attributes,a=[],c={};for(const l in o)a.push(this.parser.getDependency("accessor",o[l]).then(u=>(c[l]=u,c[l])));return a.length<1?null:(a.push(this.parser.createNodeMesh(t)),Promise.all(a).then(l=>{const u=l.pop(),h=u.isGroup?u.children:[u],d=l[0].count,f=[];for(const p of h){const _=new wt,g=new P,m=new Li,M=new P(1,1,1),v=new or(p.geometry,p.material,d);for(let x=0;x<d;x++)c.TRANSLATION&&g.fromBufferAttribute(c.TRANSLATION,x),c.ROTATION&&m.fromBufferAttribute(c.ROTATION,x),c.SCALE&&M.fromBufferAttribute(c.SCALE,x),v.setMatrixAt(x,_.compose(g,m,M));for(const x in c)if(x==="_COLOR_0"){const w=c[x];v.instanceColor=new hu(w.array,w.itemSize,w.normalized)}else x!=="TRANSLATION"&&x!=="ROTATION"&&x!=="SCALE"&&p.geometry.setAttribute(x,c[x]);oe.prototype.copy.call(v,p),this.parser.assignFinalMaterial(v),f.push(v)}return u.isGroup?(u.clear(),u.add(...f),u):f[0]}))}}const x_="glTF",Ir=12,sm={JSON:1313821514,BIN:5130562};class jL{constructor(t){this.name=Ht.KHR_BINARY_GLTF,this.content=null,this.body=null;const e=new DataView(t,0,Ir),i=new TextDecoder;if(this.header={magic:i.decode(new Uint8Array(t.slice(0,4))),version:e.getUint32(4,!0),length:e.getUint32(8,!0)},this.header.magic!==x_)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");const s=this.header.length-Ir,r=new DataView(t,Ir);let o=0;for(;o<s;){const a=r.getUint32(o,!0);o+=4;const c=r.getUint32(o,!0);if(o+=4,c===sm.JSON){const l=new Uint8Array(t,Ir+o,a);this.content=i.decode(l)}else if(c===sm.BIN){const l=Ir+o;this.body=t.slice(l,l+a)}o+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}}class JL{constructor(t,e){if(!e)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=Ht.KHR_DRACO_MESH_COMPRESSION,this.json=t,this.dracoLoader=e,this.dracoLoader.preload()}decodePrimitive(t,e){const i=this.json,s=this.dracoLoader,r=t.extensions[this.name].bufferView,o=t.extensions[this.name].attributes,a={},c={},l={};for(const u in o){const h=Iu[u]||u.toLowerCase();a[h]=o[u]}for(const u in t.attributes){const h=Iu[u]||u.toLowerCase();if(o[u]!==void 0){const d=i.accessors[t.attributes[u]],f=Fs[d.componentType];l[h]=f.name,c[h]=d.normalized===!0}}return e.getDependency("bufferView",r).then(function(u){return new Promise(function(h,d){s.decodeDracoFile(u,function(f){for(const p in f.attributes){const _=f.attributes[p],g=c[p];g!==void 0&&(_.normalized=g)}h(f)},a,l,Ve,d)})})}}class QL{constructor(){this.name=Ht.KHR_TEXTURE_TRANSFORM}extendTexture(t,e){return(e.texCoord===void 0||e.texCoord===t.channel)&&e.offset===void 0&&e.rotation===void 0&&e.scale===void 0||(t=t.clone(),e.texCoord!==void 0&&(t.channel=e.texCoord),e.offset!==void 0&&t.offset.fromArray(e.offset),e.rotation!==void 0&&(t.rotation=e.rotation),e.scale!==void 0&&t.repeat.fromArray(e.scale),t.needsUpdate=!0),t}}class tD{constructor(){this.name=Ht.KHR_MESH_QUANTIZATION}}class M_ extends lo{constructor(t,e,i,s){super(t,e,i,s)}copySampleValue_(t){const e=this.resultBuffer,i=this.sampleValues,s=this.valueSize,r=t*s*3+s;for(let o=0;o!==s;o++)e[o]=i[r+o];return e}interpolate_(t,e,i,s){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=a*2,l=a*3,u=s-e,h=(i-e)/u,d=h*h,f=d*h,p=t*l,_=p-l,g=-2*f+3*d,m=f-d,M=1-g,v=m-d+h;for(let x=0;x!==a;x++){const w=o[_+x+a],E=o[_+x+c]*u,b=o[p+x+a],C=o[p+x]*u;r[x]=M*w+v*E+g*b+m*C}return r}}const eD=new Li;class nD extends M_{interpolate_(t,e,i,s){const r=super.interpolate_(t,e,i,s);return eD.fromArray(r).normalize().toArray(r),r}}const sn={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6},Fs={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},rm={9728:Pe,9729:xe,9984:Km,9985:ha,9986:Lr,9987:Cn},om={33071:yi,33648:Ta,10497:Ke},ol={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Iu={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},_i={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},iD={CUBICSPLINE:void 0,LINEAR:Qr,STEP:Jr},al={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function sD(n){return n.DefaultMaterial===void 0&&(n.DefaultMaterial=new no({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:si})),n.DefaultMaterial}function zi(n,t,e){for(const i in e.extensions)n[i]===void 0&&(t.userData.gltfExtensions=t.userData.gltfExtensions||{},t.userData.gltfExtensions[i]=e.extensions[i])}function Jn(n,t){t.extras!==void 0&&(typeof t.extras=="object"?Object.assign(n.userData,t.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+t.extras))}function rD(n,t,e){let i=!1,s=!1,r=!1;for(let l=0,u=t.length;l<u;l++){const h=t[l];if(h.POSITION!==void 0&&(i=!0),h.NORMAL!==void 0&&(s=!0),h.COLOR_0!==void 0&&(r=!0),i&&s&&r)break}if(!i&&!s&&!r)return Promise.resolve(n);const o=[],a=[],c=[];for(let l=0,u=t.length;l<u;l++){const h=t[l];if(i){const d=h.POSITION!==void 0?e.getDependency("accessor",h.POSITION):n.attributes.position;o.push(d)}if(s){const d=h.NORMAL!==void 0?e.getDependency("accessor",h.NORMAL):n.attributes.normal;a.push(d)}if(r){const d=h.COLOR_0!==void 0?e.getDependency("accessor",h.COLOR_0):n.attributes.color;c.push(d)}}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(c)]).then(function(l){const u=l[0],h=l[1],d=l[2];return i&&(n.morphAttributes.position=u),s&&(n.morphAttributes.normal=h),r&&(n.morphAttributes.color=d),n.morphTargetsRelative=!0,n})}function oD(n,t){if(n.updateMorphTargets(),t.weights!==void 0)for(let e=0,i=t.weights.length;e<i;e++)n.morphTargetInfluences[e]=t.weights[e];if(t.extras&&Array.isArray(t.extras.targetNames)){const e=t.extras.targetNames;if(n.morphTargetInfluences.length===e.length){n.morphTargetDictionary={};for(let i=0,s=e.length;i<s;i++)n.morphTargetDictionary[e[i]]=i}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function aD(n){let t;const e=n.extensions&&n.extensions[Ht.KHR_DRACO_MESH_COMPRESSION];if(e?t="draco:"+e.bufferView+":"+e.indices+":"+cl(e.attributes):t=n.indices+":"+cl(n.attributes)+":"+n.mode,n.targets!==void 0)for(let i=0,s=n.targets.length;i<s;i++)t+=":"+cl(n.targets[i]);return t}function cl(n){let t="";const e=Object.keys(n).sort();for(let i=0,s=e.length;i<s;i++)t+=e[i]+":"+n[e[i]]+";";return t}function Pu(n){switch(n){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function cD(n){return n.search(/\.jpe?g($|\?)/i)>0||n.search(/^data\:image\/jpeg/)===0?"image/jpeg":n.search(/\.webp($|\?)/i)>0||n.search(/^data\:image\/webp/)===0?"image/webp":n.search(/\.ktx2($|\?)/i)>0||n.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}const lD=new wt;class uD{constructor(t={},e={}){this.json=t,this.extensions={},this.plugins={},this.options=e,this.cache=new LL,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let i=!1,s=-1,r=!1,o=-1;if(typeof navigator<"u"){const a=navigator.userAgent;i=/^((?!chrome|android).)*safari/i.test(a)===!0;const c=a.match(/Version\/(\d+)/);s=i&&c?parseInt(c[1],10):-1,r=a.indexOf("Firefox")>-1,o=r?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||i&&s<17||r&&o<98?this.textureLoader=new Lg(this.options.manager):this.textureLoader=new VE(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new Pg(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(t){this.extensions=t}setPlugins(t){this.plugins=t}parse(t,e){const i=this,s=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([i.getDependencies("scene"),i.getDependencies("animation"),i.getDependencies("camera")])}).then(function(o){const a={scene:o[0][s.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:s.asset,parser:i,userData:{}};return zi(r,a,s),Jn(a,s),Promise.all(i._invokeAll(function(c){return c.afterRoot&&c.afterRoot(a)})).then(function(){for(const c of a.scenes)c.updateMatrixWorld();t(a)})}).catch(e)}_markDefs(){const t=this.json.nodes||[],e=this.json.skins||[],i=this.json.meshes||[];for(let s=0,r=e.length;s<r;s++){const o=e[s].joints;for(let a=0,c=o.length;a<c;a++)t[o[a]].isBone=!0}for(let s=0,r=t.length;s<r;s++){const o=t[s];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(i[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(t,e){e!==void 0&&(t.refs[e]===void 0&&(t.refs[e]=t.uses[e]=0),t.refs[e]++)}_getNodeRef(t,e,i){if(t.refs[e]<=1)return i;const s=i.clone(),r=(o,a)=>{const c=this.associations.get(o);c!=null&&this.associations.set(a,c);for(const[l,u]of o.children.entries())r(u,a.children[l])};return r(i,s),s.name+="_instance_"+t.uses[e]++,s}_invokeOne(t){const e=Object.values(this.plugins);e.push(this);for(let i=0;i<e.length;i++){const s=t(e[i]);if(s)return s}return null}_invokeAll(t){const e=Object.values(this.plugins);e.unshift(this);const i=[];for(let s=0;s<e.length;s++){const r=t(e[s]);r&&i.push(r)}return i}getDependency(t,e){const i=t+":"+e;let s=this.cache.get(i);if(!s){switch(t){case"scene":s=this.loadScene(e);break;case"node":s=this._invokeOne(function(r){return r.loadNode&&r.loadNode(e)});break;case"mesh":s=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(e)});break;case"accessor":s=this.loadAccessor(e);break;case"bufferView":s=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(e)});break;case"buffer":s=this.loadBuffer(e);break;case"material":s=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(e)});break;case"texture":s=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(e)});break;case"skin":s=this.loadSkin(e);break;case"animation":s=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(e)});break;case"camera":s=this.loadCamera(e);break;default:if(s=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(t,e)}),!s)throw new Error("Unknown type: "+t);break}this.cache.add(i,s)}return s}getDependencies(t){let e=this.cache.get(t);if(!e){const i=this,s=this.json[t+(t==="mesh"?"es":"s")]||[];e=Promise.all(s.map(function(r,o){return i.getDependency(t,o)})),this.cache.add(t,e)}return e}loadBuffer(t){const e=this.json.buffers[t],i=this.fileLoader;if(e.type&&e.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+e.type+" buffer type is not supported.");if(e.uri===void 0&&t===0)return Promise.resolve(this.extensions[Ht.KHR_BINARY_GLTF].body);const s=this.options;return new Promise(function(r,o){i.load(Vr.resolveURL(e.uri,s.path),r,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+e.uri+'".'))})})}loadBufferView(t){const e=this.json.bufferViews[t];return this.getDependency("buffer",e.buffer).then(function(i){const s=e.byteLength||0,r=e.byteOffset||0;return i.slice(r,r+s)})}loadAccessor(t){const e=this,i=this.json,s=this.json.accessors[t];if(s.bufferView===void 0&&s.sparse===void 0){const o=ol[s.type],a=Fs[s.componentType],c=s.normalized===!0,l=new a(s.count*o);return Promise.resolve(new $t(l,o,c))}const r=[];return s.bufferView!==void 0?r.push(this.getDependency("bufferView",s.bufferView)):r.push(null),s.sparse!==void 0&&(r.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(r).then(function(o){const a=o[0],c=ol[s.type],l=Fs[s.componentType],u=l.BYTES_PER_ELEMENT,h=u*c,d=s.byteOffset||0,f=s.bufferView!==void 0?i.bufferViews[s.bufferView].byteStride:void 0,p=s.normalized===!0;let _,g;if(f&&f!==h){const m=Math.floor(d/f),M="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+m+":"+s.count;let v=e.cache.get(M);v||(_=new l(a,m*f,s.count*f/u),v=new yg(_,f/u),e.cache.add(M,v)),g=new eo(v,c,d%f/u,p)}else a===null?_=new l(s.count*c):_=new l(a,d,s.count*c),g=new $t(_,c,p);if(s.sparse!==void 0){const m=ol.SCALAR,M=Fs[s.sparse.indices.componentType],v=s.sparse.indices.byteOffset||0,x=s.sparse.values.byteOffset||0,w=new M(o[1],v,s.sparse.count*m),E=new l(o[2],x,s.sparse.count*c);a!==null&&(g=new $t(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let b=0,C=w.length;b<C;b++){const A=w[b];if(g.setX(A,E[b*c]),c>=2&&g.setY(A,E[b*c+1]),c>=3&&g.setZ(A,E[b*c+2]),c>=4&&g.setW(A,E[b*c+3]),c>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=p}return g})}loadTexture(t){const e=this.json,i=this.options,r=e.textures[t].source,o=e.images[r];let a=this.textureLoader;if(o.uri){const c=i.manager.getHandler(o.uri);c!==null&&(a=c)}return this.loadTextureImage(t,r,a)}loadTextureImage(t,e,i){const s=this,r=this.json,o=r.textures[t],a=r.images[e],c=(a.uri||a.bufferView)+":"+o.sampler;if(this.textureCache[c])return this.textureCache[c];const l=this.loadImageSource(e,i).then(function(u){u.flipY=!1,u.name=o.name||a.name||"",u.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(u.name=a.uri);const d=(r.samplers||{})[o.sampler]||{};return u.magFilter=rm[d.magFilter]||xe,u.minFilter=rm[d.minFilter]||Cn,u.wrapS=om[d.wrapS]||Ke,u.wrapT=om[d.wrapT]||Ke,u.generateMipmaps=!u.isCompressedTexture&&u.minFilter!==Pe&&u.minFilter!==xe,s.associations.set(u,{textures:t}),u}).catch(function(){return null});return this.textureCache[c]=l,l}loadImageSource(t,e){const i=this,s=this.json,r=this.options;if(this.sourceCache[t]!==void 0)return this.sourceCache[t].then(h=>h.clone());const o=s.images[t],a=self.URL||self.webkitURL;let c=o.uri||"",l=!1;if(o.bufferView!==void 0)c=i.getDependency("bufferView",o.bufferView).then(function(h){l=!0;const d=new Blob([h],{type:o.mimeType});return c=a.createObjectURL(d),c});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+t+" is missing URI and bufferView");const u=Promise.resolve(c).then(function(h){return new Promise(function(d,f){let p=d;e.isImageBitmapLoader===!0&&(p=function(_){const g=new be(_);g.needsUpdate=!0,d(g)}),e.load(Vr.resolveURL(h,r.path),p,void 0,f)})}).then(function(h){return l===!0&&a.revokeObjectURL(c),Jn(h,o),h.userData.mimeType=o.mimeType||cD(o.uri),h}).catch(function(h){throw console.error("THREE.GLTFLoader: Couldn't load texture",c),h});return this.sourceCache[t]=u,u}assignTexture(t,e,i,s){const r=this;return this.getDependency("texture",i.index).then(function(o){if(!o)return null;if(i.texCoord!==void 0&&i.texCoord>0&&(o=o.clone(),o.channel=i.texCoord),r.extensions[Ht.KHR_TEXTURE_TRANSFORM]){const a=i.extensions!==void 0?i.extensions[Ht.KHR_TEXTURE_TRANSFORM]:void 0;if(a){const c=r.associations.get(o);o=r.extensions[Ht.KHR_TEXTURE_TRANSFORM].extendTexture(o,a),r.associations.set(o,c)}}return s!==void 0&&(o.colorSpace=s),t[e]=o,o})}assignFinalMaterial(t){const e=t.geometry;let i=t.material;const s=e.attributes.tangent===void 0,r=e.attributes.color!==void 0,o=e.attributes.normal===void 0;if(t.isPoints){const a="PointsMaterial:"+i.uuid;let c=this.cache.get(a);c||(c=new Ag,an.prototype.copy.call(c,i),c.color.copy(i.color),c.map=i.map,c.sizeAttenuation=!1,this.cache.add(a,c)),i=c}else if(t.isLine){const a="LineBasicMaterial:"+i.uuid;let c=this.cache.get(a);c||(c=new Tg,an.prototype.copy.call(c,i),c.color.copy(i.color),c.map=i.map,this.cache.add(a,c)),i=c}if(s||r||o){let a="ClonedMaterial:"+i.uuid+":";s&&(a+="derivative-tangents:"),r&&(a+="vertex-colors:"),o&&(a+="flat-shading:");let c=this.cache.get(a);c||(c=i.clone(),r&&(c.vertexColors=!0),o&&(c.flatShading=!0),s&&(c.normalScale&&(c.normalScale.y*=-1),c.clearcoatNormalScale&&(c.clearcoatNormalScale.y*=-1)),this.cache.add(a,c),this.associations.set(c,this.associations.get(i))),i=c}t.material=i}getMaterialType(){return no}loadMaterial(t){const e=this,i=this.json,s=this.extensions,r=i.materials[t];let o;const a={},c=r.extensions||{},l=[];if(c[Ht.KHR_MATERIALS_UNLIT]){const h=s[Ht.KHR_MATERIALS_UNLIT];o=h.getMaterialType(),l.push(h.extendParams(a,r,e))}else{const h=r.pbrMetallicRoughness||{};if(a.color=new xt(1,1,1),a.opacity=1,Array.isArray(h.baseColorFactor)){const d=h.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],Ve),a.opacity=d[3]}h.baseColorTexture!==void 0&&l.push(e.assignTexture(a,"map",h.baseColorTexture,Te)),a.metalness=h.metallicFactor!==void 0?h.metallicFactor:1,a.roughness=h.roughnessFactor!==void 0?h.roughnessFactor:1,h.metallicRoughnessTexture!==void 0&&(l.push(e.assignTexture(a,"metalnessMap",h.metallicRoughnessTexture)),l.push(e.assignTexture(a,"roughnessMap",h.metallicRoughnessTexture))),o=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(t)}),l.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(t,a)})))}r.doubleSided===!0&&(a.side=Qt);const u=r.alphaMode||al.OPAQUE;if(u===al.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,u===al.MASK&&(a.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&o!==Be&&(l.push(e.assignTexture(a,"normalMap",r.normalTexture)),a.normalScale=new St(1,1),r.normalTexture.scale!==void 0)){const h=r.normalTexture.scale;a.normalScale.set(h,h)}if(r.occlusionTexture!==void 0&&o!==Be&&(l.push(e.assignTexture(a,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&o!==Be){const h=r.emissiveFactor;a.emissive=new xt().setRGB(h[0],h[1],h[2],Ve)}return r.emissiveTexture!==void 0&&o!==Be&&l.push(e.assignTexture(a,"emissiveMap",r.emissiveTexture,Te)),Promise.all(l).then(function(){const h=new o(a);return r.name&&(h.name=r.name),Jn(h,r),e.associations.set(h,{materials:t}),r.extensions&&zi(s,h,r),h})}createUniqueName(t){const e=se.sanitizeNodeName(t||"");return e in this.nodeNamesUsed?e+"_"+ ++this.nodeNamesUsed[e]:(this.nodeNamesUsed[e]=0,e)}loadGeometries(t){const e=this,i=this.extensions,s=this.primitiveCache;function r(a){return i[Ht.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,e).then(function(c){return am(c,a,e)})}const o=[];for(let a=0,c=t.length;a<c;a++){const l=t[a],u=aD(l),h=s[u];if(h)o.push(h.promise);else{let d;l.extensions&&l.extensions[Ht.KHR_DRACO_MESH_COMPRESSION]?d=r(l):d=am(new he,l,e),s[u]={primitive:l,promise:d},o.push(d)}}return Promise.all(o)}loadMesh(t){const e=this,i=this.json,s=this.extensions,r=i.meshes[t],o=r.primitives,a=[];for(let c=0,l=o.length;c<l;c++){const u=o[c].material===void 0?sD(this.cache):this.getDependency("material",o[c].material);a.push(u)}return a.push(e.loadGeometries(o)),Promise.all(a).then(function(c){const l=c.slice(0,c.length-1),u=c[c.length-1],h=[];for(let f=0,p=u.length;f<p;f++){const _=u[f],g=o[f];let m;const M=l[f];if(g.mode===sn.TRIANGLES||g.mode===sn.TRIANGLE_STRIP||g.mode===sn.TRIANGLE_FAN||g.mode===void 0)m=r.isSkinnedMesh===!0?new xE(_,M):new Lt(_,M),m.isSkinnedMesh===!0&&m.normalizeSkinWeights(),g.mode===sn.TRIANGLE_STRIP?m.geometry=im(m.geometry,ig):g.mode===sn.TRIANGLE_FAN&&(m.geometry=im(m.geometry,au));else if(g.mode===sn.LINES)m=new yE(_,M);else if(g.mode===sn.LINE_STRIP)m=new eh(_,M);else if(g.mode===sn.LINE_LOOP)m=new SE(_,M);else if(g.mode===sn.POINTS)m=new EE(_,M);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(m.geometry.morphAttributes).length>0&&oD(m,r),m.name=e.createUniqueName(r.name||"mesh_"+t),Jn(m,r),g.extensions&&zi(s,m,g),e.assignFinalMaterial(m),h.push(m)}for(let f=0,p=h.length;f<p;f++)e.associations.set(h[f],{meshes:t,primitives:f});if(h.length===1)return r.extensions&&zi(s,h[0],r),h[0];const d=new In;r.extensions&&zi(s,d,r),e.associations.set(d,{meshes:t});for(let f=0,p=h.length;f<p;f++)d.add(h[f]);return d})}loadCamera(t){let e;const i=this.json.cameras[t],s=i[i.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return i.type==="perspective"?e=new Fe(iM.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):i.type==="orthographic"&&(e=new ec(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),i.name&&(e.name=this.createUniqueName(i.name)),Jn(e,i),Promise.resolve(e)}loadSkin(t){const e=this.json.skins[t],i=[];for(let s=0,r=e.joints.length;s<r;s++)i.push(this._loadNodeShallow(e.joints[s]));return e.inverseBindMatrices!==void 0?i.push(this.getDependency("accessor",e.inverseBindMatrices)):i.push(null),Promise.all(i).then(function(s){const r=s.pop(),o=s,a=[],c=[];for(let l=0,u=o.length;l<u;l++){const h=o[l];if(h){a.push(h);const d=new wt;r!==null&&d.fromArray(r.array,l*16),c.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',e.joints[l])}return new th(a,c)})}loadAnimation(t){const e=this.json,i=this,s=e.animations[t],r=s.name?s.name:"animation_"+t,o=[],a=[],c=[],l=[],u=[];for(let h=0,d=s.channels.length;h<d;h++){const f=s.channels[h],p=s.samplers[f.sampler],_=f.target,g=_.node,m=s.parameters!==void 0?s.parameters[p.input]:p.input,M=s.parameters!==void 0?s.parameters[p.output]:p.output;_.node!==void 0&&(o.push(this.getDependency("node",g)),a.push(this.getDependency("accessor",m)),c.push(this.getDependency("accessor",M)),l.push(p),u.push(_))}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(c),Promise.all(l),Promise.all(u)]).then(function(h){const d=h[0],f=h[1],p=h[2],_=h[3],g=h[4],m=[];for(let M=0,v=d.length;M<v;M++){const x=d[M],w=f[M],E=p[M],b=_[M],C=g[M];if(x===void 0)continue;x.updateMatrix&&x.updateMatrix();const A=i._createAnimationTracks(x,w,E,b,C);if(A)for(let y=0;y<A.length;y++)m.push(A[y])}return new PE(r,void 0,m)})}createNodeMesh(t){const e=this.json,i=this,s=e.nodes[t];return s.mesh===void 0?null:i.getDependency("mesh",s.mesh).then(function(r){const o=i._getNodeRef(i.meshCache,s.mesh,r);return s.weights!==void 0&&o.traverse(function(a){if(a.isMesh)for(let c=0,l=s.weights.length;c<l;c++)a.morphTargetInfluences[c]=s.weights[c]}),o})}loadNode(t){const e=this.json,i=this,s=e.nodes[t],r=i._loadNodeShallow(t),o=[],a=s.children||[];for(let l=0,u=a.length;l<u;l++)o.push(i.getDependency("node",a[l]));const c=s.skin===void 0?Promise.resolve(null):i.getDependency("skin",s.skin);return Promise.all([r,Promise.all(o),c]).then(function(l){const u=l[0],h=l[1],d=l[2];d!==null&&u.traverse(function(f){f.isSkinnedMesh&&f.bind(d,lD)});for(let f=0,p=h.length;f<p;f++)u.add(h[f]);return u})}_loadNodeShallow(t){const e=this.json,i=this.extensions,s=this;if(this.nodeCache[t]!==void 0)return this.nodeCache[t];const r=e.nodes[t],o=r.name?s.createUniqueName(r.name):"",a=[],c=s._invokeOne(function(l){return l.createNodeMesh&&l.createNodeMesh(t)});return c&&a.push(c),r.camera!==void 0&&a.push(s.getDependency("camera",r.camera).then(function(l){return s._getNodeRef(s.cameraCache,r.camera,l)})),s._invokeAll(function(l){return l.createNodeAttachment&&l.createNodeAttachment(t)}).forEach(function(l){a.push(l)}),this.nodeCache[t]=Promise.all(a).then(function(l){let u;if(r.isBone===!0?u=new Eg:l.length>1?u=new In:l.length===1?u=l[0]:u=new oe,u!==l[0])for(let h=0,d=l.length;h<d;h++)u.add(l[h]);if(r.name&&(u.userData.name=r.name,u.name=o),Jn(u,r),r.extensions&&zi(i,u,r),r.matrix!==void 0){const h=new wt;h.fromArray(r.matrix),u.applyMatrix4(h)}else r.translation!==void 0&&u.position.fromArray(r.translation),r.rotation!==void 0&&u.quaternion.fromArray(r.rotation),r.scale!==void 0&&u.scale.fromArray(r.scale);return s.associations.has(u)||s.associations.set(u,{}),s.associations.get(u).nodes=t,u}),this.nodeCache[t]}loadScene(t){const e=this.extensions,i=this.json.scenes[t],s=this,r=new In;i.name&&(r.name=s.createUniqueName(i.name)),Jn(r,i),i.extensions&&zi(e,r,i);const o=i.nodes||[],a=[];for(let c=0,l=o.length;c<l;c++)a.push(s.getDependency("node",o[c]));return Promise.all(a).then(function(c){for(let u=0,h=c.length;u<h;u++)r.add(c[u]);const l=u=>{const h=new Map;for(const[d,f]of s.associations)(d instanceof an||d instanceof be)&&h.set(d,f);return u.traverse(d=>{const f=s.associations.get(d);f!=null&&h.set(d,f)}),h};return s.associations=l(r),r})}_createAnimationTracks(t,e,i,s,r){const o=[],a=t.name?t.name:t.uuid,c=[];_i[r.path]===_i.weights?t.traverse(function(d){d.morphTargetInfluences&&c.push(d.name?d.name:d.uuid)}):c.push(a);let l;switch(_i[r.path]){case _i.weights:l=Ks;break;case _i.rotation:l=qs;break;case _i.position:case _i.scale:l=$s;break;default:switch(i.itemSize){case 1:l=Ks;break;case 2:case 3:default:l=$s;break}break}const u=s.interpolation!==void 0?iD[s.interpolation]:Qr,h=this._getArrayFromAccessor(i);for(let d=0,f=c.length;d<f;d++){const p=new l(c[d]+"."+_i[r.path],e.array,h,u);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(p),o.push(p)}return o}_getArrayFromAccessor(t){let e=t.array;if(t.normalized){const i=Pu(e.constructor),s=new Float32Array(e.length);for(let r=0,o=e.length;r<o;r++)s[r]=e[r]*i;e=s}return e}_createCubicSplineTrackInterpolant(t){t.createInterpolant=function(i){const s=this instanceof qs?nD:M_;return new s(this.times,this.values,this.getValueSize()/3,i)},t.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}}function hD(n,t,e){const i=t.attributes,s=new un;if(i.POSITION!==void 0){const a=e.json.accessors[i.POSITION],c=a.min,l=a.max;if(c!==void 0&&l!==void 0){if(s.set(new P(c[0],c[1],c[2]),new P(l[0],l[1],l[2])),a.normalized){const u=Pu(Fs[a.componentType]);s.min.multiplyScalar(u),s.max.multiplyScalar(u)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;const r=t.targets;if(r!==void 0){const a=new P,c=new P;for(let l=0,u=r.length;l<u;l++){const h=r[l];if(h.POSITION!==void 0){const d=e.json.accessors[h.POSITION],f=d.min,p=d.max;if(f!==void 0&&p!==void 0){if(c.setX(Math.max(Math.abs(f[0]),Math.abs(p[0]))),c.setY(Math.max(Math.abs(f[1]),Math.abs(p[1]))),c.setZ(Math.max(Math.abs(f[2]),Math.abs(p[2]))),d.normalized){const _=Pu(Fs[d.componentType]);c.multiplyScalar(_)}a.max(c)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(a)}n.boundingBox=s;const o=new Hn;s.getCenter(o.center),o.radius=s.min.distanceTo(s.max)/2,n.boundingSphere=o}function am(n,t,e){const i=t.attributes,s=[];function r(o,a){return e.getDependency("accessor",o).then(function(c){n.setAttribute(a,c)})}for(const o in i){const a=Iu[o]||o.toLowerCase();a in n.attributes||s.push(r(i[o],a))}if(t.indices!==void 0&&!n.index){const o=e.getDependency("accessor",t.indices).then(function(a){n.setIndex(a)});s.push(o)}return Wt.workingColorSpace!==Ve&&"COLOR_0"in i&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${Wt.workingColorSpace}" not supported.`),Jn(n,t),hD(n,t,e),Promise.all(s).then(function(){return t.targets!==void 0?rD(n,t.targets,e):n})}const IO=.7,dD=1.5;function fD(n,t){const e=t.toX-n.x,i=t.toY-n.y,s=Math.hypot(e,i)||1,r=-i/s*t.halfThick,o=e/s*t.halfThick;return{polygon:[[n.x+r,n.y+o],[t.toX+r,t.toY+o],[t.toX-r,t.toY-o],[n.x-r,n.y-o]],height:n.zTop-n.zBottom,baseHeight:Math.max(0,t.zBottom-n.zBottom)}}function v_(n){const t=[];for(const e of n){const i=e.zTop-e.zBottom;if(i<=0)continue;e.beam&&t.push(fD(e,e.beam));const s=e.w/2,r=e.d/2;t.push({polygon:[[e.x-s,e.y-r],[e.x+s,e.y-r],[e.x+s,e.y+r],[e.x-s,e.y+r]],height:i})}return t}const y_=20;function Lu(n,t){return(t+32768)*65536+(n+32768)}function pD(n,t){const e=t.poly.map(r=>r[0]),i=t.poly.map(r=>r[1]),s=y_;for(let r=Math.floor(Math.min(...i)/s);r<=Math.floor(Math.max(...i)/s);r++)for(let o=Math.floor(Math.min(...e)/s);o<=Math.floor(Math.max(...e)/s);o++){const a=Lu(o,r),c=n.get(a);c?c.push(t):n.set(a,[t])}}function S_(n){const t=new Map;let e=0;for(const s of n)for(let r=0;r+1<s.left.length;r++){const o=s.left[r],a=s.left[r+1],c=s.right[r],l=s.right[r+1];pD(t,{poly:[[o[0],o[1]],[a[0],a[1]],[l[0],l[1]],[c[0],c[1]]],zMin:Math.min(o[2],a[2],c[2],l[2])}),e++}const i=y_;return{segmentCount:e,isUnderDeckAt(s,r,o){const a=t.get(Lu(Math.floor(s/i),Math.floor(r/i)));if(!a)return!1;for(let c=0;c<a.length;c++){const l=a[c];if(o<l.zMin-dD&&Su(l.poly,s,r))return!0}return!1},deckAbove(s,r,o){const a=t.get(Lu(Math.floor(s/i),Math.floor(r/i)));if(!a)return null;let c=null;for(let l=0;l<a.length;l++){const u=a[l];u.zMin-Fn<o-E_||c!==null&&u.zMin>=c||Su(u.poly,s,r)&&(c=u.zMin)}return c}}}const E_=.05,mD=.3,gD=qr;function _D(n,t,e,i){const s=n.deckAbove(t,e,i);if(s===null)return!1;const r=Math.max(0,s-Fn-i),o=r*kn+mD;return n.deckAbove(t-Me.x*o,e-Me.y*o,i+r-E_)!==null}function xD(n,t){const e=new Float32Array(n.length);for(let i=0;i+2<n.length;i+=3){const s=_D(t,n[i],n[i+2],n[i+1])?gD:1;e[i]=s,e[i+1]=s,e[i+2]=s}return e}const cm=.12,MD=1,Ti=4;function vD(n,t,e,i){const s=n[t],r=n[t+2],o=n[t+3],a=n[t+5],c=n[t+6],l=n[t+8],u=e-c,h=i-l,d=(a-l)*(s-c)+(c-o)*(r-l);if(Math.abs(d)<1e-12)return null;const f=1/d,p=((a-l)*u+(c-o)*h)*f;if(p<-1e-6)return null;const _=((l-r)*u+(s-c)*h)*f;if(_<-1e-6)return null;const g=1-p-_;return g<-1e-6?null:p*n[t+1]+_*n[t+4]+g*n[t+7]}function yD(n,t,e,i){const s=n[t],r=n[t+2],o=n[t+3],a=n[t+5],c=n[t+6],l=n[t+8],u=(a-l)*(s-c)+(c-o)*(r-l);if(Math.abs(u)<1e-12)return!1;const h=1/u,d=e-c,f=i-l,p=((a-l)*d+(c-o)*f)*h;if(p<-1e-6)return!1;const _=((l-r)*d+(s-c)*f)*h;return _<-1e-6?!1:1-p-_>=-1e-6}function SD(n,t,e){for(let i=0;i<9;i+=3)if(n[t+i+1]-e.meshHeightAt(n[t+i],n[t+i+2])>MD)return!1;return!0}function oo(n,t){return(n+32768)*65536+(t+32768)}const Is=16;function lm(n,t,e,i){const s=Math.floor(Math.min(e[i],e[i+3],e[i+6])/Ti),r=Math.floor(Math.max(e[i],e[i+3],e[i+6])/Ti),o=Math.floor(Math.min(e[i+2],e[i+5],e[i+8])/Ti),a=Math.floor(Math.max(e[i+2],e[i+5],e[i+8])/Ti);for(let c=o;c<=a;c++)for(let l=s;l<=r;l++){const u=oo(l,c),h=n.get(u);h?h.push(t,i):n.set(u,[t,i])}}function ED(n,t,e,i,s,r){const o=s-e,a=r-i,c=o*o+a*a;if(c<1e-8){const d=n-e,f=t-i;return d*d+f*f}const l=Math.max(0,Math.min(1,((n-e)*o+(t-i)*a)/c)),u=n-(e+o*l),h=t-(i+a*l);return u*u+h*h}function um(n,t,e,i,s=1/0){const r=t.get(oo(Math.floor(e/Ti),Math.floor(i/Ti)));if(!r)return null;let o=null;for(let a=0;a<r.length;a+=2){const c=vD(n[r[a]],r[a+1],e,i);c!==null&&c<=s&&(o===null||c>o)&&(o=c)}return o}function T_(n,t,e,i,s,r){const o=Math.floor(t/Is),a=Math.floor(e/Is),c=Math.floor(i/Is),l=Math.floor(s/Is);for(let u=c;u<=l;u++)for(let h=o;h<=a;h++){const d=oo(h,u),f=n.get(d);f?f.push(r):n.set(d,[r])}}function TD(n){if(n.length===0)return null;const t=new Map;for(const e of n){const i=e.w*.5+2,s=e.d*.5+2;T_(t,e.x-i,e.x+i,e.y-s,e.y+s,e)}return t}function AD(n){if(n.length===0)return null;const t=new Map;for(const e of n){const i=Math.min(e.x0,e.x1)-2,s=Math.max(e.x0,e.x1)+2,r=Math.min(e.y0,e.y1)-2,o=Math.max(e.y0,e.y1)+2;T_(t,i,s,r,o,e)}return t}function bD(n,t,e,i,s){if(!n)return!1;for(const r of n)if(i>=r.zBottom-.5&&i<r.zTop&&Math.abs(t-r.x)<r.w*.5+s&&Math.abs(e-r.y)<r.d*.5+s)return!0;return!1}function wD(n,t,e,i,s){if(!n)return!1;for(const r of n)if(i>=r.zBottom-.5&&i<r.zTop-.15&&ED(t,e,r.x0,r.y0,r.x1,r.y1)<s)return!0;return!1}function ll(n,t,e=[],i=[],s){const r=new Map,o=new Map;for(let u=0;u<n.length;u++){const h=n[u];for(let d=0;d+9<=h.length;d+=9)SD(h,d,t)?lm(r,u,h,d):lm(o,u,h,d)}const a=TD(i),c=AD(e),l=(u,h)=>{const d=um(n,r,u,h),f=s?s(u,h):null;return d===null?f:f===null?d:Math.max(d,f)};return{viaductBarriers:e,viaductPillars:i,heightAt(u,h){return l(u,h)},heightAtForZ(u,h,d){const f=l(u,h),p=um(n,o,u,h,d+1.5);return p!==null&&(f===null||p>f)?p:f},isViaductBlocked(u,h,d,f){if(!a&&!c)return!1;const p=oo(Math.floor(u/Is),Math.floor(h/Is));if(a&&bD(a.get(p),u,h,d,f))return!0;if(c){const _=f+.18;if(wD(c.get(p),u,h,d,_*_))return!0}return!1},contains(u,h){const d=r.get(oo(Math.floor(u/Ti),Math.floor(h/Ti)));if(!d)return!1;for(let f=0;f<d.length;f+=2)if(yD(n[d[f]],d[f+1],u,h))return!0;return!1}}}const hm=new WeakMap;function RD(n){return A_(n).index}function PO(n){return A_(n).surfaces}function A_(n){const t=hm.get(n);if(t&&t.terrainCells===n.terrainCells&&t.chunksX===n.spec.chunksX&&t.nodes===n.nodes&&t.edges===n.edges&&t.tileRoles===n.tileRoles)return t;const e=We(n),i=g0(n.nodes,n.edges,n.terrainCells,n.spec.chunksX,e),s=n.tileRoles,o=typeof n.spec.chunksY=="number"&&typeof n.spec.seed=="number"?DR(n):null,a=o||s?(f,p)=>{const _=Math.floor(f/re),g=Math.floor(p/re);if(o){const M=o[g]?.[_];return M!=="plaza"&&M!=="park"?null:e.meshHeightAt(f,p)+cm}const m=s?.[`${_},${g}`];return m!=="plaza"&&m!=="park"?null:e.meshHeightAt(f,p)+cm}:void 0,c=ll([i.layer1RoadVertices,i.layer1SidewalkVertices],e,i.viaductBarriers,i.viaductPillars,a),l=ll([i.layer1RoadVertices],e),u=ll([i.layer1SidewalkVertices],e),h={isRoad:(f,p)=>(l.contains?.(f,p)??!1)&&!(u.contains?.(f,p)??!1),isSidewalk:(f,p)=>u.contains?.(f,p)??!1},d={terrainCells:n.terrainCells,chunksX:n.spec.chunksX,nodes:n.nodes,edges:n.edges,tileRoles:n.tileRoles,index:c,surfaces:h};return hm.set(n,d),d}const CD=10,dm=6,ID=.25,PD=.85,LD=.25,fm=.06,DD=.1,ND=.35,UD=.5,sa=.3,OD=2;function FD(n){return n.kind==="office_building"||z0(n)>=CD}function kD(n){let t=Math.imul(Math.round(n.x*10),73856093)^Math.imul(Math.round(n.y*10),19349663)|0;t=Math.imul(t^t>>>15,2246822519),t^=t>>>13;const e=(t>>>0)/4294967296;return fm+(DD-fm)*e}function BD(n){const t=[];for(const e of n.layers){if(e.role!=="ground"&&e.role!=="lower"&&e.role!=="mid")continue;const i=Math.max(1,e.repeatY),s=e.height/i;for(let r=0;r<i&&t.length<dm;r++){const o=e.zBottom-n.baseZ+r*s;t.push([o+s*ID,o+s*PD])}}return t.sort((e,i)=>e[0]-i[0]).slice(0,dm)}function HD(n){let t=0,e=0;for(const i of n)t+=i[0],e+=i[1];return[t/n.length,e/n.length]}function zD(n,t,e){const i=t[0]-n[0],s=t[1]-n[1],r=Math.hypot(i,s);if(r<1e-6)return null;let o=s/r,a=-i/r;return o*((n[0]+t[0])/2-e[0])+a*((n[1]+t[1])/2-e[1])<0&&(o=-o,a=-a),[o,a]}function GD(n,t){return t<=1?1:1-(1-UD)*n/(t-1)}function VD(n,t,e,i,s,r){const o=Math.hypot(t[0]-n[0],t[1]-n[1]);if(o<OD)return;const a=(t[0]-n[0])/o,c=(t[1]-n[1])/o,l=[n[0]+a*sa,n[1]+c*sa],u=[t[0]-a*sa,t[1]-c*sa],h=Me.x*e[0]+Me.y*e[1],d=Me.x-2*h*e[0],f=Me.y-2*h*e[1];for(let p=0;p<i.length;p++){const[_,g]=i[p],m=_*kn,M=g*kn,v=s*GD(p,i.length);r.push({corners:[[l[0]+d*m,l[1]+f*m],[u[0]+d*m,u[1]+f*m],[u[0]+d*M,u[1]+f*M],[l[0]+d*M,l[1]+f*M]],opacity:v,farOpacity:v*ND})}}function WD(n){if(!FD(n))return[];const t=BD(n);if(t.length===0)return[];const e=kD(n),i=-Me.x,s=-Me.y,r=[];for(const o of Th(n)){const a=o.polygon,c=HD(a);for(let l=0;l<a.length;l++){const u=a[l],h=a[(l+1)%a.length],d=zD(u,h,c);!d||d[0]*i+d[1]*s<LD||VD(u,h,d,t,e,r)}}return r}const XD=16771266,YD=ho+.02,KD=3;let pm=null;function b_(){return pm??=new Be({color:XD,vertexColors:!0,transparent:!0,blending:Ea,depthWrite:!1,side:Qt,polygonOffset:!0,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),pm}function LO(n){b_().visible=n==="noon"}const qD=[0,1,2,0,2,3];function $D(n,t,e,i){for(const s of qD){const[r,o]=n.corners[s];e.push(r,t(r,o)+YD,o),i.push(1,1,1,s<2?n.opacity:n.farOpacity)}}function ZD(n,t){const e=[],i=[];for(const o of n)for(const a of WD(o))$D(a,t,e,i);if(e.length===0)return null;const s=new he;s.setAttribute("position",new $t(new Float32Array(e),3)),s.setAttribute("color",new $t(new Float32Array(i),4)),s.computeBoundingSphere();const r=new Lt(s,b_());return r.name="glassGlare",r.renderOrder=KD,r.userData.noOcclusion=!0,r}const Ps={u0:0,v0:0,u1:1,v1:1};class hr{pos=[];uv=[];col=[];pushTri(t,e,i,s,r,o,a){this.pos.push(t[0],t[1],t[2],e[0],e[1],e[2],i[0],i[1],i[2]),this.uv.push(s[0],s[1],r[0],r[1],o[0],o[1]),this.col.push(a[0],a[1],a[2],a[0],a[1],a[2],a[0],a[1],a[2])}pushQuad(t,e,i,s,r,o){this.pushTri(t,e,i,[r.u0,r.v0],[r.u1,r.v0],[r.u1,r.v1],o),this.pushTri(t,i,s,[r.u0,r.v0],[r.u1,r.v1],[r.u0,r.v1],o)}pushQuadNwSe(t,e,i,s,r,o){this.pushTri(s,t,e,[r.u0,r.v1],[r.u0,r.v0],[r.u1,r.v0],o),this.pushTri(s,e,i,[r.u0,r.v1],[r.u1,r.v0],[r.u1,r.v1],o)}build(){if(this.pos.length===0)return null;const t=new he;return t.setAttribute("position",new Zt(this.pos,3)),t.setAttribute("uv",new Zt(this.uv,2)),t.setAttribute("color",new Zt(this.col,3)),t.computeVertexNormals(),t}}function ln(n,t=1){const e=new xt(n);return[Math.min(1,e.r*t),Math.min(1,e.g*t),Math.min(1,e.b*t)]}function er(n,t,e,i,s){const r=e*.5,o=i*.5;return[[n-r,s,t+o],[n+r,s,t+o],[n+r,s,t-o],[n-r,s,t-o]]}function ao(n,t,e=0){const i=n?.modules[t]??{front:Ps,right:Ps,back:Ps,left:Ps},s=(Math.round(e/(Math.PI/2))%4+4)%4;if(s===0)return i;const r=[i.front,i.right,i.back,i.left];return{front:r[(4-s)%4],right:r[(5-s)%4],back:r[(6-s)%4],left:r[(7-s)%4]}}function Du(n,t,e,i,s){if(t.length<3)return;let r=0,o=0;for(const c of t)r+=c[0],o+=c[1];const a=[r/t.length,e,o/t.length];for(let c=0;c<t.length;c++){const l=t[c],u=t[(c+1)%t.length];n.pushTri(a,[l[0],e,l[1]],[u[0],e,u[1]],i,i,i,s)}}function jD(n,t,e,i,s,r,o,a,c){const l=[s.front,s.right,s.back,s.left];for(let u=0;u<t.length;u++){const h=t[u],d=t[(u+1)%t.length],f=l[u%4];n.pushQuad([h[0],e,h[1]],[d[0],e,d[1]],[d[0],i,d[1]],[h[0],i,h[1]],f,r)}if(c&&t.length>=3){const u=[(a.u0+a.u1)*.5,(a.v0+a.v1)*.5];Du(n,t,i,u,o)}}function JD(n,t,e,i,s=null){const r=ao(i,e.moduleId,t.facingRad),o=ln(t.colorHex),a=s===null?ln(t.roofColorHex,.9):ln(s),c=s===null?ao(i,"roof_tiles").front:R_,l=Math.max(1,e.repeatY),u=e.height/l;for(const h of F0(t,e)){const d=k0(t,e,h);for(let f=0;f<l;f++){const p=e.zBottom+f*u;jD(n,d,p,p+u,r,o,a,c,f===l-1)}}}const mm=new WeakMap,gm=new Map;function Nu(n,t={}){const e={vertexColors:!0,side:Qt,...t};return n&&(e.map=n),new Ye(e)}function QD(n){return[`vc:${n.vertexColors??!0}`,`side:${n.side??Qt}`,`at:${n.alphaTest??0}`,`tr:${n.transparent??!1}`,`po:${n.polygonOffset??!1}`,`pof:${n.polygonOffsetFactor??0}`,`pou:${n.polygonOffsetUnits??0}`].join("|")}function fc(n,t={}){const e=QD(t);if(!n){let r=gm.get(e);return r||(r=Nu(null,t),gm.set(e,r)),r}let i=mm.get(n);i||(i=new Map,mm.set(n,i));let s=i.get(e);return s||(s=Nu(n,t),i.set(e,s)),s}function t3(n,t,e){for(const i of t.projectingSigns??[])c3(n,i.x,i.y,i.width,i.depth,i.zBottom,i.height,i.angleRad??0,e,ln(i.colorHex))}function e3(n,t,e,i={}){const s=new hr,r=ao(t,"crown_parapet").front;for(const a of n){const c=i.roofFinish&&V0(a)?Ah(a).colorHex:null,l=a.layers[a.layers.length-1];for(const u of a.layers)JD(s,a,u,t,u===l?c:null);t3(s,a,r)}const o=s.build();return o?new Lt(o,fc(e)):null}function n3(n,t){let e=t.baseZ;for(const a of t.layers)e=Math.max(e,a.zBottom+a.height);if(e<=t.baseZ+.3)return;const i=Math.min(e-.15,t.baseZ+1.85),s=[.5,.5],r=ln(t.colorHex,.85);if(t.footprintPolygon&&t.footprintPolygon.length>=3){Du(n,O0(t.footprintPolygon,.05),i,s,r);return}const o=t.collisionParts.length>0?t.collisionParts:[{x:t.x,y:t.y,w:t.w,d:t.d}];for(const a of o){const c=U0(a.x,a.y,Math.max(.8,a.w-.1),Math.max(.8,a.d-.1),t.footprintShape);Du(n,c,i,s,r)}}function i3(n){const t=new hr;for(const s of n)n3(t,s);const e=t.build();if(!e)return null;const i=new Lt(e,new Ye({vertexColors:!0,side:Qt}));return i.userData.noSeeThrough=!0,i.userData.noOcclusion=!0,i}function s3(n,t){const{builder:e,b:i,zBase:s,uv:r,rgb:o}=n;if(i.roofShape==="stepped_crown"){const a=t?R_:r,c=t?ln(Ah(i).penthouseColorHex,.95):o;ul(e,i.x,i.y,i.w*.55,i.d*.55,s,i.roofHeight,a,c),ul(e,i.x,i.y,.25,.25,s+i.roofHeight,2.5,r,[.85,.88,.92]);return}t||ul(e,i.x-i.w*.15,i.y+i.d*.1,Math.min(2.2,i.w*.25),Math.min(2.2,i.d*.25),s,Math.max(.6,i.roofHeight*2),r,ln(9741240))}function r3(n){const{builder:t,b:e,zBase:i,uv:s,rgb:r}=n,[o,a,c,l]=er(e.x,e.y,e.w,e.d,i),u=[e.x-e.w*.5,i+e.roofHeight,e.y],h=[e.x+e.w*.5,i+e.roofHeight,e.y];t.pushQuad(o,a,h,u,s,r),t.pushQuad(c,l,u,h,s,r),t.pushTri(l,o,u,[s.u0,s.v0],[s.u1,s.v0],[(s.u0+s.u1)*.5,s.v1],r),t.pushTri(a,c,h,[s.u0,s.v0],[s.u1,s.v0],[(s.u0+s.u1)*.5,s.v1],r)}function o3(n){const{builder:t,b:e,zBase:i,uv:s,rgb:r}=n,[o,a,c,l]=er(e.x,e.y,e.w,e.d,i),[u,h,d,f]=er(e.x,e.y,e.w*.4,e.d*.4,i+e.roofHeight);t.pushQuad(o,a,h,u,s,r),t.pushQuad(a,c,d,h,s,r),t.pushQuad(c,l,f,d,s,r),t.pushQuad(l,o,u,f,s,r),t.pushQuad(u,h,d,f,s,r)}function a3(n){const{builder:t,b:e,zBase:i,uv:s,rgb:r}=n,[o,a,c,l]=er(e.x,e.y,e.w,e.d,i),u=[c[0],i+e.roofHeight,c[2]],h=[l[0],i+e.roofHeight,l[2]];t.pushQuad(o,a,u,h,s,r),t.pushQuad(c,l,h,u,s,r),t.pushTri(a,c,u,[s.u0,s.v0],[s.u1,s.v0],[s.u1,s.v1],r),t.pushTri(l,o,h,[s.u0,s.v0],[s.u1,s.v0],[s.u0,s.v1],r)}function w_(n,t,e,i,s,r=!1){const[o,a,c,l]=t,[u,h,d,f]=e;n.pushQuad(o,a,h,u,i,s),n.pushQuad(a,c,d,h,i,s),n.pushQuad(c,l,f,d,i,s),n.pushQuad(l,o,u,f,i,s),n.pushQuad(u,h,d,f,i,s),r&&n.pushQuad(l,c,a,o,i,s)}function ul(n,t,e,i,s,r,o,a,c){w_(n,er(t,e,i,s,r),er(t,e,i,s,r+o),a,c)}function c3(n,t,e,i,s,r,o,a,c,l){const u=i*.5,h=s*.5,d=Math.cos(a),f=Math.sin(a),p=[t+-u*d-h*f,r,e+-u*f+h*d],_=[t+u*d-h*f,r,e+u*f+h*d],g=[t+u*d- -h*f,r,e+u*f+-h*d],m=[t+-u*d- -h*f,r,e+-u*f+-h*d],M=[p[0],r+o,p[2]],v=[_[0],r+o,_[2]],x=[g[0],r+o,g[2]],w=[m[0],r+o,m[2]];w_(n,[p,_,g,m],[M,v,x,w],c,l,!0)}const Br=[.0195,.8425],R_={u0:Br[0],v0:Br[1],u1:Br[0],v1:Br[1]};function l3(n,t){const e=Br,i=t.positions;for(let s=0;s*9<i.length;s++){const r=s*9,o=t.colors;n.pushTri([i[r],i[r+1],i[r+2]],[i[r+3],i[r+4],i[r+5]],[i[r+6],i[r+7],i[r+8]],e,e,e,[o[s*3],o[s*3+1],o[s*3+2]])}}function u3(n,t,e,i){const s=new hr,r=ao(t,"roof_tiles").front;for(const c of n){const l=c.layers[c.layers.length-1],u=l?l.zBottom+l.height:c.baseZ,h=ln(c.roofColorHex),d={builder:s,b:c,zBase:u,uv:r,rgb:h};c.roofShape==="gable"?r3(d):c.roofShape==="hip"?o3(d):c.roofShape==="shed"?a3(d):s3(d,!!i)}if(i){const c=S2(i.plans,i.triangleBudget,{parapets:i.parapets});l3(s,c)}const o=s.build();if(!o)return null;const a=new Lt(o,fc(e));return a.name="proceduralRoofs",a}function hl(n,t,e){return e>0?[n/e,t/e]:[0,0]}function h3(n,t,e,i,s){const r=t.w*.5,o=t.d*.5,a=[t.x-r,t.y-o],c=[t.x-r,t.y+o],l=[t.x+r,t.y+o],u=[t.x+r,t.y-o],h=[];Dn(e,a,c,l,i,h),Dn(e,a,l,u,i,h);const d=ln(t.colorHex);for(let f=0;f+8<h.length;f+=9){const p=[h[f],h[f+1],h[f+2]],_=[h[f+3],h[f+4],h[f+5]],g=[h[f+6],h[f+7],h[f+8]];n.pushTri(p,_,g,hl(p[0],p[2],s),hl(_[0],_[2],s),hl(g[0],g[2],s),d)}}function C_(n,t=null,e=0,i={},s,r=.12){const o=new hr;for(const c of n){if(s){h3(o,c,s,r,e);continue}const l=c.w*.5,u=c.d*.5,h=[c.x-l,c.zSW??c.z,c.y+u],d=[c.x+l,c.zSE??c.z,c.y+u],f=[c.x+l,c.zNE??c.z,c.y-u],p=[c.x-l,c.zNW??c.z,c.y-u],_=e>0?{u0:(c.x-l)/e,v0:(c.y-u)/e,u1:(c.x+l)/e,v1:(c.y+u)/e}:Ps;o.pushQuadNwSe(h,d,f,p,_,ln(c.colorHex))}const a=o.build();return a?new Lt(a,fc(t,i)):null}const I_={polygonOffset:!0,polygonOffsetFactor:1,polygonOffsetUnits:1};function d3(n,t){return C_(n,null,0,I_,t)}function f3(n,t,e){return C_(n,t,4,I_,e)}function p3(n,t,e){const i=[.95,.96,.98],s=[.75,.8,.85],r=[t.x0+t.batterX,t.zBottom,t.y0+t.batterY],o=[t.x1+t.batterX,t.zBottom,t.y1+t.batterY],a=[t.x0,t.zTop,t.y0],c=[t.x1,t.zTop,t.y1];n.pushQuad(r,o,c,a,e,i);const l=[t.x0,t.zTop+.65,t.y0],u=[t.x1,t.zTop+.65,t.y1];n.pushQuad(a,c,u,l,e,s)}function P_(n,t,e){const i=new hr,s=ao(t,"retaining_wall").front;for(const o of n)p3(i,o,s);const r=i.build();return r?new Lt(r,fc(e,{polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})):null}function m3(n,t){const i=ln(5078031),s=ln(165063);for(let r=0;r<4;r++){const o=r/4,a=(r+1)/4,c=.5*(1-Math.cos(o*Math.PI)),l=.5*(1-Math.cos(a*Math.PI)),u=t.zLand+(t.zWater-t.zLand)*c,h=t.zLand+(t.zWater-t.zLand)*l,d=t.widthMeters*o,f=t.widthMeters*a,p=[t.x0+t.dirX*d,u,t.y0+t.dirY*d],_=[t.x1+t.dirX*d,u,t.y1+t.dirY*d],g=[t.x1+t.dirX*f,h,t.y1+t.dirY*f],m=[t.x0+t.dirX*f,h,t.y0+t.dirY*f],M=(c+l)*.5,v=[i[0]*(1-M)+s[0]*M,i[1]*(1-M)+s[1]*M,i[2]*(1-M)+s[2]*M];n.pushQuad(p,_,g,m,Ps,v)}}function g3(n){if(n.length===0)return null;const t=new hr;for(const i of n)m3(t,i);const e=t.build();return e?new Lt(e,new Ye({vertexColors:!0,side:Qt})):null}const _3=4,x3=1500,M3=16,v3=1.6;function kh(n,t){const e=n.length;if(e<=t||t<=0)return n;const i=e/t,s=Math.min(v3,Math.sqrt(i)),r=[];for(let o=0;o<t;o++){const a=n[Math.floor(o*i)];r.push({...a,scale:a.scale*s})}return r}function y3(n,t){const e=Math.max(1,n.sliceCount),i=n.textureSliceCount??M3,s=n.widthMeters*.5,r=[],o=[],a=[],c=[],l=[];for(let d=0;d<e;d++){const f=e<=1?0:d/(e-1),p=(.05+f*.95)*n.heightMeters,_=Math.round(f*(i-1)),g=_/i,m=(_+1)/i,M=.35+.65*f,v=t?[M,M,M]:[.25*M,.72*M,.25*M],x=d*4;r.push(-s,p,s,s,p,s,s,p,-s,-s,p,-s),o.push(g,0,m,0,m,1,g,1);for(let w=0;w<4;w++)a.push(v[0],v[1],v[2]),c.push(f);l.push(x,x+1,x+2,x,x+2,x+3)}const u=new he;u.setAttribute("position",new Zt(r,3));const h=new Float32Array(r.length);for(let d=1;d<h.length;d+=3)h[d]=1;return u.setAttribute("normal",new $t(h,3)),u.setAttribute("uv",new Zt(o,2)),u.setAttribute("color",new Zt(a,3)),u.setAttribute("aShellT",new Zt(c,1)),u.setIndex(l),u}const S3={phaseX:.15,phaseZ:.15,speed:2.2,amp:.14,zRatio:.85,cacheKey:"grass-shell"};function L_(n,t,e){n.userData.gpuWindUniform=t;const i=s=>s.toFixed(3);n.onBeforeCompile=s=>{s.uniforms.uWindTime=t,s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
uniform float uWindTime;
attribute float aShellT;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3][0] * ${i(e.phaseX)} + instanceMatrix[3][2] * ${i(e.phaseZ)} + uWindTime * ${i(e.speed)};
          float wAmp = aShellT * aShellT * ${i(e.amp)};
          transformed.x += cos(wPhase) * wAmp;
          transformed.z += sin(wPhase * ${i(e.zRatio)}) * wAmp;
        #endif`)},n.customProgramCacheKey=()=>e.cacheKey}const _m=new WeakMap;function E3(n,t){let e=_m.get(t);e||(e=new Map,_m.set(t,e));let i=e.get(n);return i||(i=Nu(n,{vertexColors:!0,alphaTest:.35,transparent:!1}),L_(i,t,S3),e.set(n,i)),i}function T3(n,t,e){const i=new xt(1,1,1),s=new xt(qr,qr,qr);t.forEach((r,o)=>{n.setColorAt(o,e.isShadowedAt(r.x,r.y)?s:i)}),n.instanceColor&&(n.instanceColor.needsUpdate=!0)}function A3(n,t,e,i){if(n.length===0||e.sliceCount<=0)return null;const s=kh(n,e.maxInstances??Number.POSITIVE_INFINITY),r=new In,o=i??{value:0};r.userData.gpuWindUniform=o;const a=y3(e,t!==null),c=new or(a,E3(t,o),s.length),l=new oe;for(let u=0;u<s.length;u++){const h=s[u];l.position.set(h.x,h.z,h.y),l.rotation.set(0,h.rotationRad,0),l.scale.set(h.scale,h.scaleY??h.scale,h.scale),l.updateMatrix(),c.setMatrixAt(u,l.matrix)}return c.instanceMatrix.needsUpdate=!0,e.shadowField&&T3(c,s,e.shadowField),c.computeBoundingSphere(),r.add(c),r}const Ls=8,vi=64,Za=Ls+1,b3=.07,w3=.035,As=[52,86,40],dl=[118,156,70],fl=[92,74,58];function ra(n,t,e){let i=Math.imul(n|0,668265261)^Math.imul(t|0,374761393)^Math.imul(e|0,2654435761);return i=Math.imul(i^i>>>16,2246822507),i=Math.imul(i^i>>>13,3266489909),((i^i>>>16)>>>0)/4294967296}function xm(n,t,e){const i=Math.floor(n),s=Math.floor(t),r=n-i,o=t-s,a=r*r*(3-2*r),c=o*o*(3-2*o),l=ra(i,s,e),u=ra(i+1,s,e),h=ra(i,s+1,e),d=ra(i+1,s+1,e);return(l+(u-l)*a)*(1-c)+(h+(d-h)*a)*c}function R3(n,t,e){return .6*xm(n/11,t/11,e)+.4*xm(n/4.5,t/4.5,e+50)}function C3(n,t,e){const i=vi/2,s=Math.hypot(n+.5-i,t+.5-i)/i,r=R3(n,t,e),o=Math.min(1,Math.max(0,(s-.6)/.4)),a=.12+.5*o*o*(3-2*o),c=Math.min(1,Math.max(0,(r-.2)/.7));return[Math.round(As[0]+(dl[0]-As[0])*c),Math.round(As[1]+(dl[1]-As[1])*c),Math.round(As[2]+(dl[2]-As[2])*c),s<=1&&r>a?255:0]}function I3(){const n=vi*Za,t=new Uint8Array(n*vi*4);for(let e=0;e<vi;e++)for(let i=0;i<n;i++){const s=Math.floor(i/vi),r=i%vi,o=(e*n+i)*4;s<Ls?t.set(C3(r,e,s),o):t.set([fl[0],fl[1],fl[2],255],o)}return t}let pl=null;function P3(){if(pl)return pl;const n=new Qi(I3(),vi*Za,vi,ke);return n.colorSpace=Te,n.magFilter=xe,n.minFilter=xe,n.generateMipmaps=!1,n.needsUpdate=!0,pl=n,n}function ml(n,t,e,i,s){const r=n.pos.length/3,o=e/Za,a=(e+1)/Za;for(const c of t)n.pos.push(c[0],c[1],c[2]);n.uv.push(o,0,a,0,a,1,o,1);for(let c=0;c<4;c++)n.col.push(i,i,i),n.shellT.push(s);n.index.push(r,r+1,r+2,r,r+2,r+3)}function L3(){const n={pos:[],uv:[],col:[],shellT:[],index:[]},t=Xr+.1,e=b3;ml(n,[[-e,0,0],[e,0,0],[e,t,0],[-e,t,0]],Ls,.75,0),ml(n,[[0,0,-e],[0,0,e],[0,t,e],[0,t,-e]],Ls,.75,0);for(let r=0;r<Ls;r++){const o=r/(Ls-1),a=Xr+(1-Xr)*o,c=RA(o);ml(n,[[-c,a,c],[c,a,c],[c,a,-c],[-c,a,-c]],r,.55+.45*o,o)}const i=new he;i.setAttribute("position",new Zt(n.pos,3));const s=new Float32Array(n.pos.length);for(let r=1;r<s.length;r+=3)s[r]=1;return i.setAttribute("normal",new $t(s,3)),i.setAttribute("uv",new Zt(n.uv,2)),i.setAttribute("color",new Zt(n.col,3)),i.setAttribute("aShellT",new Zt(n.shellT,1)),i.setIndex(n.index),i}const D3={phaseX:.07,phaseZ:.09,speed:.9,amp:w3,zRatio:.8,cacheKey:"park-tree-canopy"},Mm=new WeakMap;function N3(n){let t=Mm.get(n);return t||(t=new Ye({map:P3(),vertexColors:!0,alphaTest:.5,side:Qt}),L_(t,n,D3),Mm.set(n,t)),t}const U3=new xt(.88,1,.9),O3=new xt(1.06,1.03,.86);function F3(n,t,e){if(n.length===0)return null;const i=new or(L3(),N3(t),n.length);i.name="parkTreeCanopy";const s=new oe,r=new xt;return n.forEach((o,a)=>{s.position.set(o.x,o.z,o.y),s.rotation.set(0,o.rotationRad,0),s.scale.set(o.canopyRadius,o.height,o.canopyRadius),s.updateMatrix(),i.setMatrixAt(a,s.matrix),r.copy(U3).lerp(O3,o.tint),e?.isShadowedAt(o.x,o.y)&&r.multiplyScalar(qr),i.setColorAt(a,r)}),i.instanceMatrix.needsUpdate=!0,i.instanceColor&&(i.instanceColor.needsUpdate=!0),i.computeBoundingSphere(),i}const Uu=256,vm=.68,ym=.78,k3=4,B3=64;function bs(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967295}function H3(n,t,e,i,s){const r=i/e,o=n/e,a=t/e,c=Math.floor(o),l=Math.floor(a),u=o-c,h=a-l,d=u*u*(3-2*u),f=h*h*(3-2*h),p=c%r,_=(c+1)%r,g=l%r,m=(l+1)%r,M=bs(p,g,s)+(bs(_,g,s)-bs(p,g,s))*d,v=bs(p,m,s)+(bs(_,m,s)-bs(p,m,s))*d;return M+(v-M)*f}function gl(n,t,e,i,s,r){let o=0,a=0;for(let l=0;l<e.length;l++){const[u,h]=e[l];o+=H3(n,t,u,i,s+l*7919)*h,a+=h}const c=.5+(o/a-.5)*r;return Math.max(0,Math.min(255,Math.round(c*255)))}const z3=[[2,.35],[4,.3],[8,.2],[16,.15]],G3=[[32,.6],[64,.4]],V3=[[8,.55],[16,.45]];function W3(n=Uu){const t=new Uint8Array(n*n*4);for(let e=0;e<n;e++)for(let i=0;i<n;i++){const s=(e*n+i)*4;t[s]=gl(i,e,z3,n,11,2.4),t[s+1]=gl(i,e,G3,n,23,2),t[s+2]=gl(i,e,V3,n,37,2),t[s+3]=255}return t}let _l=null;function X3(){if(_l)return _l;const n=new Qi(W3(),Uu,Uu,ke);return n.wrapS=Ke,n.wrapT=Ke,n.generateMipmaps=!0,n.minFilter=Cn,n.magFilter=xe,n.needsUpdate=!0,_l=n,n}function Y3(n){const t=[];return(n.grain||n.sparkle)&&t.push(`float roadGrain = texture2D(uRoadDetail, vRoadUv * ${(1/k3).toFixed(6)}).r;`),n.grain&&t.push("diffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * 0.2;"),n.mottle&&t.push("// ROAD_MOTTLE: 補修跡（新しいアスファルトの暗く青い色）と汚れ",`vec3 roadMottle = texture2D(uRoadDetail, vRoadUv * ${(1/B3).toFixed(6)}).rgb;`,`float roadPatch = smoothstep(${vm.toFixed(3)}, ${(vm+.03).toFixed(3)}, roadMottle.g);`,"diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.89, 0.97), roadPatch);",`float roadStain = smoothstep(${ym.toFixed(3)}, ${(ym+.12).toFixed(3)}, roadMottle.b);`,"diffuseColor.rgb *= 1.0 - 0.1 * roadStain;"),t.join(`
`)}function K3(n){return n.sparkle?["// ROAD_SPARKLE: 粒の値から作る擬似乱数が上位 0.4% の画素を、カメラの位置に応じて弱く光らせる（骨材の反射）","float roadGlint = step(0.996, fract(roadGrain * 97.0 + dot(cameraPosition.xz, vec2(0.05, 0.03))));","totalEmissiveRadiance += vec3(0.08) * roadGlint;"].join(`
`):""}function q3(n,t){if(!t.grain&&!t.mottle&&!t.sparkle)return;const e={...t},i=X3(),s=n.onBeforeCompile.bind(n),r=n.customProgramCacheKey.bind(n),o=`road-detail:g${e.grain?1:0}m${e.mottle?1:0}s${e.sparkle?1:0}`;n.onBeforeCompile=(a,c)=>{s(a,c),a.uniforms.uRoadDetail={value:i},a.vertexShader=`varying vec2 vRoadUv;
${a.vertexShader}`.replace("#include <project_vertex>",`#include <project_vertex>
vRoadUv = (modelMatrix * vec4(transformed, 1.0)).xz;`),a.fragmentShader=`uniform sampler2D uRoadDetail;
varying vec2 vRoadUv;
${a.fragmentShader}`.replace("#include <color_fragment>",`#include <color_fragment>
${Y3(e)}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${K3(e)}`)},n.customProgramCacheKey=()=>`${r()}|${o}`}function xl(n){const t=new Float32Array(n.reduce((i,s)=>i+s.length,0));let e=0;for(const i of n)t.set(i,e),e+=i.length;return t}function $3(n,t){const e=[n.decalVertices],i=[],s=[];return t.markings&&(e.push(n.markingVertices),i.push(n.tintVertices),s.push(n.tintColors)),t.medianPlanting&&(i.push(n.planterVertices),s.push(n.planterColors)),{decalVertices:xl(e),tintVertices:xl(i),tintColors:xl(s)}}const Z3=200;function Sm(n){return Math.max(0,Math.floor(n/Z3))}function j3(n,t){const e=new Map;for(let i=0;i+8<n.length;i+=9){const s=Sm((n[i]+n[i+3]+n[i+6])/3),r=Sm((n[i+2]+n[i+5]+n[i+8])/3),o=`${s},${r}`;let a=e.get(o);a||(a={cx:s,cy:r,v:[],c:[]},e.set(o,a));for(let c=0;c<9;c++)a.v.push(n[i+c]),a.c.push(t[i+c])}return[...e.values()].map(i=>({cx:i.cx,cy:i.cy,verts:new Float32Array(i.v),colors:new Float32Array(i.c)}))}function J3(n){const t=new Ye({color:Hg,side:Qt}),e=new Ye({color:LT,side:Qt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),i=new Ye({vertexColors:!0,side:Qt});if(n)for(const s of[t,e,i])q3(s,n);return{road:t,sidewalk:e,tint:i}}const Q3=1.5,Em=.5,tN=16722458,eN=16,nN=`
uniform float uTime;
uniform float uRadius;
varying float vEdge;
varying float vOn;
void main() {
  vEdge = length(position.xz);
  float phase = mod(uTime, ${Q3.toFixed(2)});
  vOn = 1.0 - smoothstep(${(Em-.1).toFixed(2)}, ${Em.toFixed(2)}, phase);
  vec4 world = modelMatrix * instanceMatrix * vec4(position * uRadius, 1.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,iN=`
uniform float uIntensity;
uniform vec3 uColor;
varying float vEdge;
varying float vOn;
void main() {
  float core = 1.0 - smoothstep(0.0, 1.0, vEdge);
  gl_FragColor = vec4(uColor * core * core * uIntensity * vOn, 1.0);
}
`;function sN(n,t,e){if(n.length===0)return null;const i=new nh(1,eN);i.rotateX(-Math.PI/2);const s={uTime:{value:0},uRadius:{value:t},uIntensity:{value:e},uColor:{value:new xt(tN)}},r=new An({uniforms:s,vertexShader:nN,fragmentShader:iN,transparent:!0,blending:Ea,depthWrite:!1,fog:!1}),o=new or(i,r,n.length),a=new wt;return n.forEach(([c,l,u],h)=>{a.makeTranslation(c,l,u),o.setMatrixAt(h,a)}),o.instanceMatrix.needsUpdate=!0,o.frustumCulled=!1,o.renderOrder=10,o.name="aviationLights",o.userData.noOcclusion=!0,o.userData.noSeeThrough=!0,o.userData.aviationUniforms=s,o}function rN(n,t,e){const i=n.userData.aviationUniforms;i&&(i.uRadius.value=t,i.uIntensity.value=e)}function oN(n,t){const e=n.userData.aviationUniforms;e&&(e.uTime.value=t)}const aN=.35,cN=.55;function lN(n){return(t,e)=>x0(n.zoningAreas,t,e)?.biome??""}function uN(n,t,e,i=!0){return{plans:n.map(r=>zC(r,{biome:t(r.x,r.y)})).filter(r=>r!==null),triangleBudget:e,parapets:i}}function hN(n,t){const e=sN(t.flatMap(E2),aN,cN);return e?(n.add(e),n.userData.aviationLights=e,e):null}function DO(n,t,e){const i=n.userData.aviationLights;i&&rN(i,t,e)}function dN(n,t){const e=n.userData.aviationLights;e&&oN(e,t)}const fN=.04,D_=.07,pN=.35,Tm=.25,mN=`
float dualGridBit(float mask, float bit) { return mod(floor(mask / bit), 2.0); }
float dualGridSdf(vec2 p, float mask) {
  float m = floor(mask + 0.5);
  if (m < 0.5) return 1.0;
  if (m > 14.5) return -1.0;
  vec2 c0 = vec2(-1.0, -1.0);
  vec2 c1 = vec2(1.0, -1.0);
  vec2 c2 = vec2(-1.0, 1.0);
  vec2 c3 = vec2(1.0, 1.0);
  float b0 = dualGridBit(m, 1.0);
  float b1 = dualGridBit(m, 2.0);
  float b2 = dualGridBit(m, 4.0);
  float b3 = dualGridBit(m, 8.0);
  float n = b0 + b1 + b2 + b3;
  float d;
  if (n < 1.5) {
    vec2 c = b0 > 0.5 ? c0 : (b1 > 0.5 ? c1 : (b2 > 0.5 ? c2 : c3));
    d = length(p - c) - 1.0;
  } else if (n > 2.5) {
    vec2 c = b0 < 0.5 ? c0 : (b1 < 0.5 ? c1 : (b2 < 0.5 ? c2 : c3));
    d = 1.0 - length(p - c);
  } else if (b0 > 0.5 && b1 > 0.5) {
    d = p.y;
  } else if (b2 > 0.5 && b3 > 0.5) {
    d = -p.y;
  } else if (b0 > 0.5 && b2 > 0.5) {
    d = p.x;
  } else if (b1 > 0.5 && b3 > 0.5) {
    d = -p.x;
  } else if (b0 > 0.5) {
    d = min(length(p - c0), length(p - c3)) - 1.0;
  } else {
    d = min(length(p - c1), length(p - c2)) - 1.0;
  }
  return clamp(d, -1.0, 1.0);
}
// p が属する四分区画の隅が陸か（その区画は公園・広場パッドが覆う）
bool dualGridLandQuadrant(vec2 p, float mask) {
  float bit = p.x < 0.0 ? (p.y < 0.0 ? 1.0 : 4.0) : (p.y < 0.0 ? 2.0 : 8.0);
  return dualGridBit(floor(mask + 0.5), bit) < 0.5;
}
`,gN=`
attribute vec2 aCell;
attribute float aMask;
attribute vec3 aLandColor;
attribute float aShoreKind;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
`,_N=`#include <begin_vertex>
vCell = aCell;
vMask = aMask;
vLandColor = aLandColor;
vShoreKind = aShoreKind;
vWaterXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
`,xN=`
uniform float uWaterTime;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
${mN}
`,MN=`#include <color_fragment>
{
  float sdf = dualGridSdf(vCell, vMask);
  float band = 0.22;
  vec3 col;
  if (sdf < 0.0) {
    float depth = clamp(-sdf, 0.0, 1.0);
    col = mix(vec3(0.42, 0.38, 0.27), vec3(0.04, 0.12, 0.19), smoothstep(0.0, 0.75, depth));
  } else if (sdf < band) {
    float k = sdf / band;
    vec3 wet = vShoreKind > 0.5 ? vec3(0.5, 0.53, 0.57) : vec3(0.3, 0.24, 0.15);
    vec3 dry = vShoreKind > 0.5 ? vec3(0.8, 0.82, 0.85) : vec3(0.55, 0.47, 0.3);
    col = mix(wet, mix(dry, vLandColor, smoothstep(0.55, 1.0, k)), k);
  } else {
    if (dualGridLandQuadrant(vCell, vMask)) discard;
    col = vLandColor;
  }
  diffuseColor.rgb = col;
}
`,vN=`#include <color_fragment>
vec3 waterGlint = vec3(0.0);
{
  float sdf = dualGridSdf(vCell, vMask);
  float aa = max(fwidth(sdf), 1e-4);
  float edge = 1.0 - smoothstep(-aa, aa, sdf);
  if (edge < 0.01) discard;
  float depth = clamp(-sdf, 0.0, 1.0);
  vec2 wp = vWaterXZ;
  float t = uWaterTime;
  // うねり（3 方向の正弦波の合成）
  float w1 = sin(wp.x * 0.9 + t * 1.3) * cos(wp.y * 0.7 - t * 1.1);
  float w2 = sin((wp.x + wp.y) * 1.7 - t * 2.1);
  float w3 = sin(dot(wp, vec2(-2.3, 1.9)) + t * 2.7);
  float wave = w1 * 0.5 + w2 * 0.3 + w3 * 0.2;
  vec3 shallow = vec3(0.17, 0.66, 0.68);
  vec3 deep = vec3(0.03, 0.2, 0.42);
  vec3 col = mix(shallow, deep, smoothstep(0.0, 0.9, depth));
  col += wave * 0.04;
  // コースティクス（浅瀬だけ、ゆらぐ網目状の明るい筋）
  float cx = sin(wp.x * 2.1 + sin(wp.y * 1.7 + t) * 1.3);
  float cy = sin(wp.y * 2.3 + sin(wp.x * 1.9 - t * 1.2) * 1.3);
  float caustic = pow(1.0 - abs(cx * cy), 6.0);
  col += (1.0 - smoothstep(0.0, 0.6, depth)) * caustic * 0.2;
  // 岸へ打ち寄せる泡の縞
  float foamBand = 1.0 - smoothstep(0.0, 0.22, depth);
  float lap = 0.5 + 0.5 * sin(depth * 28.0 - t * 3.2 + wave * 2.0);
  float foam = clamp(foamBand * smoothstep(0.55, 0.9, lap + foamBand * 0.4), 0.0, 1.0);
  col = mix(col, vec3(0.93, 0.97, 1.0), foam * 0.85);
  // きらめき（うねりの山にだけ出る高周波のハイライト。自己発光へ加算）
  float g = sin(wp.x * 6.1 + t * 3.0) * sin(wp.y * 5.3 - t * 2.4) + wave * 0.6;
  waterGlint = vec3(smoothstep(1.2, 1.5, g)) * 0.35 * smoothstep(0.2, 0.7, depth);
  diffuseColor.rgb = col;
  diffuseColor.a = edge * mix(0.78, 0.92, depth);
}
`;function Am(n,t,e,i){n.onBeforeCompile=s=>{s.uniforms.uWaterTime=e??{value:0},s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
${gN}`).replace("#include <begin_vertex>",_N),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
${xN}`).replace("#include <color_fragment>",t).replace("#include <emissivemap_fragment>",i==="dual-grid-water"?`#include <emissivemap_fragment>
totalEmissiveRadiance += waterGlint;`:"#include <emissivemap_fragment>")},n.customProgramCacheKey=()=>i}function bm(n,t){const e=n.length,i=new Float32Array(e*12),s=new Float32Array(e*12),r=new Float32Array(e*8),o=new Float32Array(e*4),a=new Float32Array(e*12),c=new Float32Array(e*4),l=[],u=[[-1,-1],[1,-1],[-1,1],[1,1]],h=new xt;n.forEach((f,p)=>{const _=f.size*.5;h.setHex(f.landColorHex),u.forEach(([m,M],v)=>{const x=p*4+v;i.set([f.cx+m*_,f.zCorners[v]+t,f.cy+M*_],x*3),s.set([0,1,0],x*3),r.set([m,M],x*2),o[x]=f.mask,a.set([h.r,h.g,h.b],x*3),c[x]=f.mode==="plaza_wall"?1:0});const g=p*4;l.push(g,g+2,g+3,g,g+3,g+1)});const d=new he;return d.setAttribute("position",new $t(i,3)),d.setAttribute("normal",new $t(s,3)),d.setAttribute("aCell",new $t(r,2)),d.setAttribute("aMask",new $t(o,1)),d.setAttribute("aLandColor",new $t(a,3)),d.setAttribute("aShoreKind",new $t(c,1)),d.setIndex(l),d.computeBoundingSphere(),d}function yN(n){const t=[];for(const e of n){if(e.mode!=="plaza_wall"||e.mask===15)continue;const i=e.size*.5,s=(e.zCorners[0]+e.zCorners[1]+e.zCorners[2]+e.zCorners[3])/4+D_;for(const r of hw(e.mask))t.push({x0:e.cx+r.x0*i,y0:e.cy+r.y0*i,x1:e.cx+r.x1*i,y1:e.cy+r.y1*i,zBottom:s-.04,zTop:s+pN,batterX:r.nx*Tm,batterY:r.ny*Tm})}return t}function SN(n,t,e,i){if(n.length===0)return{bedMesh:null,waterMesh:null,wallMesh:null};const s=new Ye({side:Qt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1});Am(s,MN,i,"dual-grid-bed");const r=new Ye({side:Qt,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});Am(r,vN,i,"dual-grid-water");const o=new Lt(bm(n,fN),s),a=new Lt(bm(n,D_),r);a.renderOrder=1;const c=yN(n),l=c.length>0?P_(c,t,e):null;return{bedMesh:o,waterMesh:a,wallMesh:l}}const EN=2.4,wm=.5,TN=.3,AN=.2,bN=21;function wN(n){let t=0;for(let e=0;e<n.length;e++){const[i,s]=n[e],[r,o]=n[(e+1)%n.length];t+=i*o-r*s}return t}function RN(n){const t=[];for(const e of n){const i=t[t.length-1];(!i||i[0]!==e[0]||i[1]!==e[1])&&t.push([e[0],e[1]])}for(;t.length>1&&t[0][0]===t[t.length-1][0]&&t[0][1]===t[t.length-1][1];)t.pop();return t}function CN(n,t=EN,e=wm){const i=RN(n),s=i.length;if(s<3)return new Float32Array(0);const r=wN(i)>=0?1:-1,o=[];for(let h=0;h<s;h++){const[d,f]=i[h],[p,_]=i[(h+1)%s],g=Math.hypot(p-d,_-f);o.push([(_-f)/g*r,-(p-d)/g*r])}const a=[[0,e],[t*TN,e*(AN/wm)],[t,0]],c=new Float32Array(s*bN*3);let l=0;const u=(h,d,f)=>{c[l++]=h,c[l++]=d,c[l++]=f};for(let h=0;h<s;h++){const[d,f]=i[h],[p,_]=i[(h+1)%s],[g,m]=o[h],[M,v]=o[(h+1)%s];for(let x=0;x+1<a.length;x++){const[w,E]=a[x],[b,C]=a[x+1];u(d+g*w,f+m*w,E),u(p+g*w,_+m*w,E),u(p+g*b,_+m*b,C),u(d+g*w,f+m*w,E),u(p+g*b,_+m*b,C),u(d+g*b,f+m*b,C),w===0?u(p,_,E):(u(p+g*w,_+m*w,E),u(p+M*w,_+v*w,E),u(p+M*b,_+v*b,C),u(p+g*w,_+m*w,E)),u(p+g*b,_+m*b,C),u(p+M*b,_+v*b,C)}}return c}function IN(n,t){const e=new Uint8Array(n*n*4);for(let s=0;s<n;s++)for(let r=0;r<n;r++){const o=Math.hypot((r+.5)/n-.5,(s+.5)/n-.5)*2;e.set([255,255,255,Math.round(Math.max(0,Math.min(1,t(o)))*255)],(s*n+r)*4)}const i=new Qi(e,n,n);return i.needsUpdate=!0,i}const N_=.3,Bh=2,PN=1,LN=2;function U_(n){return{color:1976635,transparent:!0,opacity:N_,depthWrite:!1,side:Qt,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,stencilWrite:!0,stencilRef:n,stencilFuncMask:n,stencilWriteMask:n,stencilFunc:Dx,stencilZPass:Lx}}let Rm=null;const DN=N_*.5;let oa=null;function NN(){return Rm??=new Be(U_(PN)),Rm}function O_(){if(oa)return oa;const n=IN(32,t=>Math.min(1,Math.max(0,.5+(1-t)*4)));return n.magFilter=xe,n.minFilter=xe,n.needsUpdate=!0,oa=new Be({...U_(LN),map:n,alphaTest:DN}),oa}function F_(n){if(n.length===0)return null;const t=new he;t.setAttribute("position",new $t(n,3)),t.computeBoundingSphere();const e=new Lt(t,NN());return e.renderOrder=Bh,e}function Hh(n,t){const e=[];for(const i of n){const s=Ga(i.polygon,i.height,i.baseHeight);if(s.length<3)continue;const r=s.map(([o,a])=>t(o,a)+ho);for(let o=1;o+1<s.length;o++)e.push(s[0][0],r[0],s[0][1]),e.push(s[o][0],r[o],s[o][1]),e.push(s[o+1][0],r[o+1],s[o+1][1])}return F_(new Float32Array(e))}let Cm=null;function UN(){return Cm??=new Be({color:16777215,vertexColors:!0,transparent:!0,depthWrite:!1,side:Qt,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),Cm}function ON(n,t){const e=n.map(l=>CN(l.polygon)),i=e.reduce((l,u)=>l+u.length/3,0);if(i===0)return null;const s=new Float32Array(i*3),r=new Float32Array(i*4);let o=0;for(const l of e)for(let u=0;u<l.length;u+=3,o++)s[o*3]=l[u],s[o*3+1]=t(l[u],l[u+1])+ho,s[o*3+2]=l[u+1],r[o*4+3]=l[u+2];const a=new he;a.setAttribute("position",new $t(s,3)),a.setAttribute("color",new $t(r,4)),a.computeBoundingSphere();const c=new Lt(a,UN());return c.renderOrder=Bh,c}function k_(n){if(n.length===0)return null;const t=new sr(1,1);t.rotateX(-Math.PI/2);const e=new or(t,O_(),n.length),i=new oe;return n.forEach((s,r)=>{const o=s.casterHeight*kn;i.position.set(s.x+Me.x*o,s.z+ho,s.y+Me.y*o),i.scale.set(s.size,1,s.size),i.updateMatrix(),e.setMatrixAt(r,i.matrix)}),e.instanceMatrix.needsUpdate=!0,e.computeBoundingSphere(),e.renderOrder=Bh,e}function FN(n,t,e,i=Number.POSITIVE_INFINITY){const s=kh(n,i);return k_(s.map(r=>({x:r.x,y:r.y,z:r.z,casterHeight:e*(r.scaleY??r.scale),size:t*r.scale*.9})))}const kN=.35;function BN(n){const t=k_(n.map(e=>({x:e.x,y:e.y,z:e.z,casterHeight:e.height*(Xr+(1-Xr)*kN),size:e.canopyRadius*2*.95})));return t&&(t.name="parkTreeShadow",t.userData.noOcclusion=!0),t}let aa=null;const HN=new PL,zh=new Lg,Im=new Map;let Ml=null,vl=null,Pr=null;function Gh(n){return n.magFilter=Pe,n.minFilter=Pe,n.colorSpace=Te,n}function zN(){return Ml||(Ml=(async()=>{try{if(typeof fetch>"u")return{meta:null,tex:null};const n=await fetch("./assets/buildings/building_atlas_meta.json");if(!n.ok)return{meta:null,tex:null};const t=await n.json(),e=Gh(zh.load("./assets/buildings/building_atlas.png"));return{meta:t,tex:e}}catch{return{meta:null,tex:null}}})()),Ml}function GN(){return typeof Image>"u"?null:(vl||(vl=Gh(zh.load("./assets/terrain/grass_shells.png"))),vl)}function VN(){return typeof Image>"u"?null:(Pr||(Pr=Gh(zh.load("./assets/terrain/plaza_pavement.png")),Pr.wrapS=Ke,Pr.wrapT=Ke),Pr)}function NO(){return aa||(aa=fetch("./assets/v3/asset-manifest.json").then(n=>{if(!n.ok)throw aa=null,new Error(`asset-manifest.json の読込に失敗しました (HTTP ${n.status})`);return n.json()})),aa}function WN(n){let t=Im.get(n);return t||(t=HN.loadAsync(`./assets/v3/${n}`).then(e=>e.scene),Im.set(n,t)),t}function Pi(n,t,e,i){const s=`${e},${i}`;let r=n.get(s);if(!r){const o=new In;t.add(o),r={cx:e,cy:i,centerX:(e+.5)*Ou,centerY:(i+.5)*Ou,group:o,grassGroup:null},n.set(s,r)}return r}function B_(n){if(n.length===0)return[];const t=new Map;for(let i=0;i+8<n.length;i+=9){const s=Ee((n[i]+n[i+3]+n[i+6])/3),r=Ee((n[i+2]+n[i+5]+n[i+8])/3),o=`${s},${r}`;let a=t.get(o);a||(a={cx:s,cy:r,arr:[]},t.set(o,a)),a.arr.push(n[i],n[i+1],n[i+2],n[i+3],n[i+4],n[i+5],n[i+6],n[i+7],n[i+8])}const e=[];for(const i of t.values())e.push({cx:i.cx,cy:i.cy,verts:new Float32Array(i.arr)});return e}function XN(n,t,e,i){const s=new Ye({vertexColors:!0,side:Qt});for(let r=0;r<t.length;r++){const o=t[r];if(o.length===0)continue;const a=r%e,c=Math.floor(r/e),l=new he;l.setAttribute("position",new $t(o,3));const u=new Float32Array(o.length);for(let d=0;d<o.length;d+=3){const f=Math.max(0,Math.min(1,(o[d+1]+5)/25));u[d]=.14+f*.28,u[d+1]=.22+f*.32,u[d+2]=.25+f*.18}l.setAttribute("color",new $t(u,3)),l.computeVertexNormals();const h=new Lt(l,s);h.userData.noOcclusion=!0,Pi(i,n,a,c).group.add(h)}}function Gi(n,t,e,i,s,r){if(t.length!==0)for(const o of B_(t)){const a=new he;a.setAttribute("position",new $t(o.verts,3)),a.computeVertexNormals();const c=new Lt(a,e);r&&(c.name=r),s&&(c.userData[s]=!0),Pi(i,n,o.cx,o.cy).group.add(c)}}function Pm(n,t,e,i,s){for(const r of j3(t,e)){const o=new he;o.setAttribute("position",new $t(r.verts,3)),o.setAttribute("color",new $t(r.colors,3)),o.computeVertexNormals();const a=new Lt(o,i);a.name="roadTint",a.userData.noOcclusion=!0,Pi(s,n,r.cx,r.cy).group.add(a)}}function YN(n,t,e,i){const s=J3(i.detail),r=$3(t,i);Gi(n,t.roadVertices,s.road,e,void 0,"roadSurface"),Gi(n,t.sidewalkVertices,s.sidewalk,e,void 0,"sidewalkSurface"),Pm(n,r.tintVertices,r.tintColors,s.tint,e),Gi(n,t.lineVertices,new Be({color:16317180,side:Qt}),e,"noOcclusion"),Gi(n,r.decalVertices,new Be({color:15857145,side:Qt}),e,"noOcclusion"),Pm(n,t.viaductStructureVertices,xD(t.viaductStructureVertices,S_(t.viaductDecks??[])),new Ye({color:9741240,vertexColors:!0,side:Qt}),e),t.railSleeperVertices&&t.railSleeperVertices.length>0&&Gi(n,t.railSleeperVertices,new Ye({color:6045747,side:Qt}),e),t.viaductPillarCapVertices&&t.viaductPillarCapVertices.length>0&&Gi(n,t.viaductPillarCapVertices,new Ye({color:9741240,side:Qt}),e,"noSeeThrough"),t.railTrackVertices&&t.railTrackVertices.length>0&&Gi(n,t.railTrackVertices,new Ye({color:13751771,side:Qt}),e,"noOcclusion")}const H_=2;function KN(n,t,e,i){for(const s of[t.roadVertices,t.sidewalkVertices]){const r=L0(s,e,H_);for(const o of B_(r)){const a=F_(o.verts);a&&(a.userData.elevatedShadow=!0,a.userData.noOcclusion=!0,Pi(i,n,o.cx,o.cy).group.add(a))}}qN(n,t,e,i)}function qN(n,t,e,i){const s=new Map;for(const r of v_(t.viaductPillars??[])){const o=Ee(r.polygon[0][0]),a=Ee(r.polygon[0][1]),c=`${o},${a}`;let l=s.get(c);l||(l={cx:o,cy:a,casters:[]},s.set(c,l)),l.casters.push(r)}for(const r of s.values()){const o=Hh(r.casters,e);o&&(o.name="viaductPillarShadow",o.userData.elevatedShadow=!0,o.userData.noOcclusion=!0,Pi(i,n,r.cx,r.cy).group.add(o))}}function $N(n,t){const e=n.proceduralEnv.buildings.flatMap(Th).map(i=>Ga(i.polygon,i.height,i.baseHeight));for(const i of v_(n.viaductPillars??[]))e.push(Ga(i.polygon,i.height,i.baseHeight));for(const i of[n.roadVertices,n.sidewalkVertices]){const s=L0(i,t,H_);for(let r=0;r+8<s.length;r+=9)e.push([[s[r],s[r+2]],[s[r+3],s[r+5]],[s[r+6],s[r+8]]])}return zR(e)}function ZN(n){const t=n.terrainCells.length>0?We(n):void 0,e=n.terrainCells.length>0?RD(n):null;return(i,s)=>{const r=t?t.meshHeightAt(i,s):0,o=e?.heightAt(i,s)??null;return o!==null&&o>r?o:r}}const Ou=200,jN=380,JN=150,ca=100,QN=105,tU=75;function xi(n,t,e){const i=`${t},${e}`;let s=n.get(i);return s||(s={cx:t,cy:e,buildings:[],parkPads:[],plazaPads:[],waterShoreCurves:[],dualWaterCells:[],grassClumps:[],parkTrees:[],retainingWalls:[]},n.set(i,s)),s}function Ee(n){return Math.max(0,Math.floor(n/Ou))}function eU(n){const t=new Map;for(const e of n.buildings)xi(t,e.cx,e.cy).buildings.push(e);for(const e of n.parkPads)xi(t,Ee(e.x),Ee(e.y)).parkPads.push(e);for(const e of n.plazaPads)xi(t,Ee(e.x),Ee(e.y)).plazaPads.push(e);for(const e of n.waterShoreCurves)xi(t,Ee(e.x0),Ee(e.y0)).waterShoreCurves.push(e);for(const e of n.dualWaterCells)xi(t,Ee(e.cx),Ee(e.cy)).dualWaterCells.push(e);for(const e of n.grassClumps)xi(t,Ee(e.x),Ee(e.y)).grassClumps.push(e);for(const e of n.parkTrees??[])xi(t,Ee(e.x),Ee(e.y)).parkTrees.push(e);for(const e of n.retainingWalls)xi(t,Ee(e.x0),Ee(e.y0)).retainingWalls.push(e);return t}const Lm=1.4,Dm=.65;function wn(n){return n&&(n.userData.noOcclusion=!0),n}function nU(n,t){const e=kh(n,x3);if(e.length===0)return null;const i=new Map;for(const o of e){const a=Math.floor(o.x/ca),c=Math.floor(o.y/ca),l=`${a},${c}`;let u=i.get(l);u||(u=[],i.set(l,u)),u.push(o)}const s=new In;s.userData.noOcclusion=!0,s.userData.gpuWindUniform=t.windUniform;const r=[];for(const[o,a]of i.entries()){const[c,l]=o.split(","),u=(Number(c)+.5)*ca,h=(Number(l)+.5)*ca,d=wn(A3(a,t.grassTex,{sliceCount:_3,widthMeters:Lm,heightMeters:Dm,shadowField:t.shadowField},t.windUniform)),f=wn(FN(a,Lm,Dm));d&&s.add(d),f&&s.add(f),r.push({centerX:u,centerY:h,grass:d,shadow:f})}return{grassGroup:s,subCells:r}}function iU(n,t){return t.parkTrees?[BN(n),F3(n,t.windUniform,t.shadowField)]:[]}function sU(n,t,e){const{meta:i,tex:s,plazaTex:r,windUniform:o,groundAt:a}=t,c=e.group,l=[e3(n.buildings,i,s,{roofFinish:!!t.rooftop}),i3(n.buildings),u3(n.buildings,i,s,t.rooftop?uN(n.buildings,t.rooftop.biomeAt,t.rooftop.triangleBudget,t.rooftop.parapets):void 0),wn(d3(n.parkPads,t.surface)),wn(f3(n.plazaPads,r,t.surface)),wn(g3(n.waterShoreCurves))],u=SN(n.dualWaterCells,i,s,o);l.push(wn(u.bedMesh),wn(u.waterMesh),u.wallMesh,P_(n.retainingWalls,i,s));const h=n.buildings.flatMap(Th);if(t.footprintAo){const f=wn(ON(h,a));f&&(f.name="footprintAo"),l.push(f)}l.push(wn(Hh(h,a))),t.glassGlare&&l.push(ZD(n.buildings,a)),l.push(...iU(n.parkTrees,t));const d=nU(n.grassClumps,t);d?(l.push(d.grassGroup),e.grassGroup=d.grassGroup,e.grassSubCells=d.subCells):(e.grassGroup=null,e.grassSubCells=void 0);for(const f of l)f&&c.add(f);return e}const rU=12;async function Hr(n){performance.now()-n.sliceStart<rU||(await new Promise(t=>setTimeout(t,0)),n.sliceStart=performance.now())}async function oU(n,t,e,i,s,r,o={}){const{surface:a}=o,{meta:c,tex:l}=await zN(),u={value:0},h={meta:c,tex:l,plazaTex:VN(),grassTex:GN(),windUniform:u,groundAt:e,shadowField:i,surface:a,footprintAo:o.footprintAo??!1,rooftop:o.rooftop,glassGlare:o.glassGlare??!1,parkTrees:o.parkTrees??!1},d=eU(t);for(const f of d.values()){const p=Pi(s,n,f.cx,f.cy);sU(f,h,p),await Hr(r)}n.userData.gpuWindUniform=u}function aU(n,t,e){for(let i=0;i<n.length;i++){const s=n[i],r=Math.max(Math.abs(s.centerX-t),Math.abs(s.centerY-e));s.grass&&(s.grass.visible=r<=QN),s.shadow&&(s.shadow.visible=r<=tU)}}function UO(n,t,e,i){const s=n.userData.gpuWindUniform;s&&(s.value=i),dN(n,i);const r=n.userData.worldBorderTexture;r&&(r.offset.x=i*.15%1,r.offset.y=-(i*.1)%1);const o=n.userData.v3ChunkEntries;if(o)for(const a of o){const c=Math.max(Math.abs(a.centerX-t),Math.abs(a.centerY-e));if(a.group.visible=c<=jN,!a.grassGroup)continue;const l=c<=JN;a.grassGroup.visible=l,l&&a.grassSubCells&&aU(a.grassSubCells,t,e)}}function cU(n,t){const e=new Ji(1.5,1.5,1.5),i=new Be({color:2278750});for(const s of t){const r=new Lt(e,i);r.position.set(s.x,s.z+1,s.y),n.add(r)}}function lU(n){n.updateMatrixWorld(!0);const t=new wt().copy(n.matrixWorld).invert(),e=[],i=new un,s=new un;return n.traverse(r=>{const o=r;if(!o.isMesh||!o.geometry)return;const a=new wt().multiplyMatrices(t,o.matrixWorld);e.push({geometry:o.geometry,material:o.material,localMatrix:a,castShadow:o.castShadow,receiveShadow:o.receiveShadow}),o.geometry.boundingBox||o.geometry.computeBoundingBox(),o.geometry.boundingBox&&(s.copy(o.geometry.boundingBox).applyMatrix4(a),i.union(s))}),{subMeshes:e,localBox:i}}function uU(n,t,e,i){const s=n.length;if(s===0||t.subMeshes.length===0)return;const r=new Array(s),o=new oe,a=new un,c=!t.localBox.isEmpty();for(let u=0;u<s;u++){const h=n[u];o.position.set(h.x,h.z,h.y),o.rotation.set(0,h.rotationRad,0),o.scale.setScalar(h.scale),o.updateMatrix(),r[u]=o.matrix.clone(),c&&(a.copy(t.localBox).applyMatrix4(o.matrix),i.push({polygon:[[a.min.x,a.min.z],[a.max.x,a.min.z],[a.max.x,a.max.z],[a.min.x,a.max.z]],height:Math.max(0,a.max.y-h.z)}))}const l=new wt;for(const u of t.subMeshes){const h=new or(u.geometry,u.material,s);h.castShadow=u.castShadow,h.receiveShadow=u.receiveShadow;for(let d=0;d<s;d++)l.multiplyMatrices(r[d],u.localMatrix),h.setMatrixAt(d,l);h.instanceMatrix.needsUpdate=!0,h.computeBoundingSphere(),e.add(h)}}function hU(n){const t=new Map;for(const e of n){const i=Ee(e.x),s=Ee(e.y),r=`${i},${s}|${e.modelPath}`;let o=t.get(r);o||(o={cx:i,cy:s,modelPath:e.modelPath,items:[]},t.set(r,o)),o.items.push(e)}return Array.from(t.values())}async function dU(n,t,e,i,s=WN){if(t.length===0)return;const r=Array.from(new Set(t.map(c=>c.modelPath))),o=new Map;await Promise.all(r.map(async c=>{const l=await s(c);o.set(c,lU(l))}));const a=new Map;for(const c of hU(t)){const l=o.get(c.modelPath);if(!l)continue;const u=Pi(i,n,c.cx,c.cy),h=`${c.cx},${c.cy}`;let d=a.get(h);d||(d=[],a.set(h,d)),uU(c.items,l,u.group,d)}for(const[c,l]of a.entries()){const[u,h]=c.split(","),d=wn(Hh(l,e));d&&Pi(i,n,Number(u),Number(h)).group.add(d)}}async function OO(n,t,e,i={}){for(;n.children.length>0;)n.remove(n.children[0]);const s={sliceStart:performance.now()},r=new Map,o=zI(t,e);await Hr(s),XN(n,o.terrainVertices,t.spec.chunksX,r),await Hr(s),YN(n,o,r,i.roadSurface??{}),await Hr(s);const a=ZN(t);KN(n,o,a,r);const c=$N(o,a);n.userData.shadowField=c,n.userData.underDeckField=S_(o.viaductDecks),await Hr(s);const l=t.terrainCells.length>0?We(t):void 0;await oU(n,o.proceduralEnv,a,c,r,s,{surface:l,footprintAo:i.footprintAo,rooftop:i.rooftop?.equipment?{biomeAt:lN(t),triangleBudget:i.rooftop.triangleBudget,parapets:i.rooftop.parapets}:void 0,glassGlare:i.glassGlare,parkTrees:i.parkTrees}),i.rooftop?.aviationLights&&hN(n,o.proceduralEnv.buildings),i.includePickupMarkers&&cU(n,o.pickupMarkers),await dU(n,o.modelInstances,a,r,i.loadModelPrototype),pU(n,t),n.userData.v3ChunkEntries=Array.from(r.values())}function fU(){if(typeof document>"u")return null;const n=document.createElement("canvas");n.width=64,n.height=64;const t=n.getContext("2d");if(!t)return null;t.clearRect(0,0,64,64),t.fillStyle="rgba(56, 189, 248, 0.18)",t.fillRect(0,0,64,64),t.strokeStyle="rgba(125, 211, 252, 0.78)",t.lineWidth=10;for(let i=-64;i<=128;i+=32)t.beginPath(),t.moveTo(i,0),t.lineTo(i+64,64),t.stroke();const e=new TE(n);return e.wrapS=Ke,e.wrapT=Ke,e}function pU(n,t){const e=Ug(t.spec.chunksX,t.spec.chunksY,!!t.spec.hasBorderPadding);if(!e.hasBorder)return;const i=e.maxX-e.minX,s=e.maxY-e.minY,r=(e.minX+e.maxX)*.5,o=(e.minY+e.maxY)*.5,a=36,c=14,l=fU();l&&(l.repeat.set(Math.max(4,Math.round(Math.max(i,s)/8)),4),n.userData.worldBorderTexture=l);const u=new Be({color:3718648,map:l,transparent:!0,opacity:.48,side:Qt,depthWrite:!1}),h=[{w:i,x:r,y:e.minY,rotY:0},{w:i,x:r,y:e.maxY,rotY:0},{w:s,x:e.minX,y:o,rotY:Math.PI/2},{w:s,x:e.maxX,y:o,rotY:Math.PI/2}];for(const d of h){const f=new sr(d.w,a),p=new Lt(f,u);p.position.set(d.x,c,d.y),p.rotation.y=d.rotY,p.userData.noOcclusion=!0,n.add(p)}}function la(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967296}function Fu(n){return n*n*(3-2*n)}function Nm(n,t,e,i,s){const r=i/e,o=Math.floor(n/e),a=Math.floor(t/e),c=Fu(n/e-o),l=Fu(t/e-a),u=(o+1)%r,h=(a+1)%r,d=la(o%r,a%r,s),f=la(u,a%r,s),p=la(o%r,h,s),_=la(u,h,s);return(d+(f-d)*c)*(1-l)+(p+(_-p)*c)*l}const wi=256,ks=640,mU={x:2.4,y:-1.8},Vh=.25,z_=.52,G_=.62,Wh=.65,Xh=.35,gU=48,Um=.5,Om=.35,_U=.9,xU=.63,MU=.38,vU=.62,yU=16,SU=8;let yl=null;function V_(){if(yl)return yl;const n=wi,t=new Uint8Array(n*n*4);for(let e=0;e<n;e++)for(let i=0;i<n;i++){const s=(e*n+i)*4;t[s]=Math.round(Nm(i,e,yU,wi,11)*255),t[s+1]=Math.round(Nm(i,e,SU,wi,29)*255),t[s+3]=255}return yl=t,t}function ua(n,t,e){const i=wi,s=(t%i+i)%i,o=((e%i+i)%i*i+s)*4;return(n[o]*Wh+n[o+1]*Xh)/255}function EU(n,t){const e=V_(),i=n*wi-.5,s=t*wi-.5,r=Math.floor(i),o=Math.floor(s),a=i-r,c=s-o,l=ua(e,r,o),u=ua(e,r+1,o),h=ua(e,r,o+1),d=ua(e,r+1,o+1);return(l+(u-l)*a)*(1-c)+(h+(d-h)*a)*c}function TU(n,t,e){return Fu(Math.min(1,Math.max(0,(e-n)/(t-n))))}function ja(n,t){return(mU[t]*n%ks+ks)%ks}function AU(n,t,e){const i=EU((n-ja(e,"x"))/ks,(t-ja(e,"y"))/ks);return TU(z_,G_,i)}function FO(n,t,e,i){return i<=0?1:1-Vh*i*AU(n,t,e)}function bU(n){return n==="noon"?1:0}function Fm(n,t){return t==="x"?Om*Math.sin(n*_U):Om*Math.cos(n*xU)}let Sl=null,km=null;function wU(){if(Sl)return Sl;const n=new Qi(V_(),wi,wi,ke);return n.wrapS=Ke,n.wrapT=Ke,n.magFilter=xe,n.minFilter=xe,n.generateMipmaps=!1,n.colorSpace=Qn,n.needsUpdate=!0,Sl=n,n}function kO(){return km??={uWlNoise:{value:wU()},uCloudOffset:{value:new St},uCloudDepth:{value:Vh},uDappleSway:{value:new St}},km}function BO(n,t,e){n.uCloudOffset.value.set(ja(t,"x"),ja(t,"y")),n.uCloudDepth.value=Vh*bU(e),n.uDappleSway.value.set(Fm(t,"x"),Fm(t,"y"))}function rn(n){return Number.isInteger(n)?`${n}.0`:`${n}`}const Bs="#include <common>",Ja="#include <project_vertex>";function W_(n,t){const e=`varying vec2 ${t};
`,i=`${Ja}
vec4 ${t}World = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
${t}World = instanceMatrix * ${t}World;
#endif
${t} = (modelMatrix * ${t}World).xz;
`;return(n.includes(Bs)?n.replace(Bs,`${Bs}
${e}`):e+n).replace(Ja,i)}function X_(n,t){return n.includes(Bs)?n.replace(Bs,`${Bs}
${t}`):t+n}const RU=`uniform sampler2D uWlNoise;
uniform vec2 uCloudOffset;
uniform float uCloudDepth;
varying vec2 vCloudXZ;
`,CU=`#include <lights_fragment_end>
{
  vec4 cloudTex = texture2D(uWlNoise, (vCloudXZ - uCloudOffset) / ${rn(ks)});
  float cloudN = cloudTex.r * ${rn(Wh)} + cloudTex.g * ${rn(Xh)};
  reflectedLight.directDiffuse *= 1.0 - uCloudDepth * smoothstep(${rn(z_)}, ${rn(G_)}, cloudN);
}
`,IU=`uniform sampler2D uWlNoise;
uniform vec2 uDappleSway;
varying vec2 vDappleXZ;
`,PU=`{
  vec4 dappleTex = texture2D(uWlNoise, (vDappleXZ + uDappleSway) / ${rn(gU)});
  float dappleN = dappleTex.r * ${rn(Wh)} + dappleTex.g * ${rn(Xh)};
  diffuseColor.a *= ${rn(Um)} + ${rn(1-Um)} * smoothstep(${rn(MU)}, ${rn(vU)}, dappleN);
}
#include <opaque_fragment>
`;function Y_(n,t,e,i){if(n.userData[t])return;n.userData[t]=!0;const s=n.onBeforeCompile.bind(n),r=n.customProgramCacheKey.bind(n);n.onBeforeCompile=(o,a)=>{s(o,a),i(o)},n.customProgramCacheKey=()=>`${r()}|${e}`,n.needsUpdate=!0}function LU(n){const t=n;return!!(t.isMeshLambertMaterial||t.isMeshPhongMaterial||t.isMeshStandardMaterial)}function DU(n,t){LU(n)&&Y_(n,"cloudShadowAttached","cloud-shadow",e=>{!e.fragmentShader.includes("#include <lights_fragment_end>")||!e.vertexShader.includes(Ja)||(Object.assign(e.uniforms,{uWlNoise:t.uWlNoise,uCloudOffset:t.uCloudOffset,uCloudDepth:t.uCloudDepth}),e.vertexShader=W_(e.vertexShader,"vCloudXZ"),e.fragmentShader=X_(e.fragmentShader,RU).replace("#include <lights_fragment_end>",CU))})}function NU(n,t){Y_(n,"dappledLightAttached","dappled-light",e=>{!e.fragmentShader.includes("#include <opaque_fragment>")||!e.vertexShader.includes(Ja)||(Object.assign(e.uniforms,{uWlNoise:t.uWlNoise,uDappleSway:t.uDappleSway}),e.vertexShader=W_(e.vertexShader,"vDappleXZ"),e.fragmentShader=X_(e.fragmentShader,IU).replace("#include <opaque_fragment>",PU))})}function HO(n,t,e){e.cloudShadows&&n.traverse(i=>{const s=i;if(!s.isMesh)return;const r=Array.isArray(s.material)?s.material:[s.material];for(const o of r)DU(o,t)}),e.dappledLight&&NU(O_(),t)}const K_=[{value:"classic",label:"標準（ゲーム本体・真上）"},{value:"aerial",label:"航空写真（ゲーム本体・斜め15°）"},{value:"free-classic",label:"自由俯瞰・標準角度（真上・ズーム可）"},{value:"free-aerial",label:"自由俯瞰・航空写真角度（斜め15°・ズーム可）"},{value:"free",label:"自由俯瞰・従来（斜め約33°・ズーム可）"}],UU=[{value:"walk",label:"徒歩"},{value:"vehicle",label:"乗車"},{value:"vmax",label:"乗車・最高速"}],OU=Math.max(...Object.values(pL).map(n=>n.maxSpeed));function zO(n){return UU.some(t=>t.value===n)?n:"walk"}const Bm=.65,FU=75*Math.PI/180,Hm=45,kU=3e3,BU=160,HU=40,zU=800,GU=240,VU=30,WU=400,XU=10;function GO(n){return K_.some(t=>t.value===n)?n:"free"}function Vi(n){return n==="classic"||n==="aerial"}function zm(n){return n==="free-classic"?"classic":n==="free-aerial"?"aerial":null}class VO{mode;gameCtrl;freeCamera;centerX=0;centerY=0;freeHeight;freeYawRad=0;freeTiltRad=Math.atan(Bm);minFreeHeight;maxFreeHeight;pose;constructor(t,e="free",i={}){this.mode=e,this.freeHeight=i.freeHeight??BU,this.minFreeHeight=i.minFreeHeight??HU,this.maxFreeHeight=i.maxFreeHeight??zU,this.pose=i.pose??"walk",this.gameCtrl=new _L(t,Vi(e)?e:"aerial"),this.freeCamera=new Fe(Hm,t,1,kU),this.freeCamera.up.set(0,0,-1),this.applyFreeFov()}getPose(){return this.pose}getMode(){return this.mode}setMode(t){this.mode=t,Vi(t)?(this.gameCtrl.setMode(t),this.gameCtrl.snapTo(this.centerX,this.centerY)):this.applyFreeFov()}getCamera(){return Vi(this.mode)?this.gameCtrl.camera:this.freeCamera}getCenter(){return{x:this.centerX,y:this.centerY}}setCenter(t,e){this.centerX=t,this.centerY=e}focusOn(t,e){this.setCenter(t,e),this.gameCtrl.snapTo(t,e)}getHeight(){return Vi(this.mode)?this.gameCtrl.getHeight():this.freeHeight}orbitFree(t,e){this.mode==="free"&&(this.freeYawRad+=t,this.freeTiltRad=Math.max(0,Math.min(FU,this.freeTiltRad+e)))}resetFreeOrbit(){this.freeYawRad=0,this.freeTiltRad=Math.atan(Bm)}getFreeOrbit(){return{yawRad:this.freeYawRad,tiltRad:this.freeTiltRad}}getDragScale(){return this.getHeight()/WU}getDragDeltaWorld(t,e){const i=this.getDragScale(),s=this.mode==="free"?this.freeYawRad:0,r=Math.cos(s),o=Math.sin(s);return{dx:(-t*r-e*o)*i,dy:(t*o-e*r)*i}}zoom(t){if(Vi(this.mode)||t===0)return;const e=this.freeHeight*(t>0?1.12:.89);this.freeHeight=Math.max(this.minFreeHeight,Math.min(this.maxFreeHeight,e))}resize(t,e){this.gameCtrl.resize(t,e),this.freeCamera.aspect=this.gameCtrl.camera.aspect,this.freeCamera.updateProjectionMatrix()}update(t,e,i){const s=Vi(this.mode)?VU:GU,r=e*s,o=i*s;if(this.centerX+=r*t,this.centerY+=o*t,Vi(this.mode)){const d=r===0&&o===0&&this.pose==="vmax";this.gameCtrl.update(this.centerX,this.centerY,r,d?-OU:o,this.pose!=="walk",t);return}const a=zm(this.mode);if(a){const{position:d,lookAt:f}=g_(a,this.centerX,this.centerY,this.freeHeight);this.freeCamera.up.set(0,0,-1),this.freeCamera.position.set(d.x,d.y,d.z),this.freeCamera.lookAt(f.x,f.y,f.z);return}const c=this.freeHeight*Math.cos(this.freeTiltRad),l=this.freeHeight*Math.sin(this.freeTiltRad),u=Math.sin(this.freeYawRad),h=Math.cos(this.freeYawRad);this.freeCamera.up.set(-u,0,-h),this.freeCamera.position.set(this.centerX+u*l,c,this.centerY+h*l),this.freeCamera.lookAt(this.centerX,0,this.centerY)}settle(){this.update(XU,0,0)}applyFreeFov(){this.freeCamera.fov=zm(this.mode)?m_:Hm,this.freeCamera.updateProjectionMatrix()}}function WO(n,t,e,i={}){const s=document.createElement("label");s.style.cssText=`position:${i.position??"fixed"};top:12px;right:12px;z-index:21;background:rgba(15,23,42,0.88);color:#f8fafc;padding:8px 12px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;display:flex;gap:8px;align-items:center;`,s.textContent="カメラモード";const r=document.createElement("select");r.id=i.id??"preview-camera-mode";for(const o of K_){const a=document.createElement("option");a.value=o.value,a.textContent=o.label,r.appendChild(a)}return r.value=t.getMode(),r.addEventListener("change",()=>{const o=r.value;t.setMode(o),e?.(o),r.blur()}),s.appendChild(r),n.appendChild(s),r}const YU={pickup_weapon:{label:"武器アイテム",color:"#ef4444"},pickup_health:{label:"回復アイテム",color:"#22c55e"},pickup_armor:{label:"アーマー",color:"#38bdf8"},pickup_powerup:{label:"特殊パワーアップ",color:"#a855f7"},lamp:{label:"街灯",color:"#facc15"},vending:{label:"自販機",color:"#0ea5e9"},paint_shop:{label:"塗装修理ショップ",color:"#eab308"},crusher:{label:"カークラッシャー",color:"#dc2626"},other_asset:{label:"その他アセット",color:"#94a3b8"}},Ds="drafts",Gm="current_project";function ku(n,t){return new Promise((e,i)=>{n.onsuccess=()=>{e(n.result)},n.onerror=()=>{i(n.error??new Error(t))}})}function Vm(n){if(typeof indexedDB>"u")throw new Error("IndexedDB is not available in this environment");const t=indexedDB.open(n,1);return t.onupgradeneeded=()=>{const e=t.result;e.objectStoreNames.contains(Ds)||e.createObjectStore(Ds)},ku(t,"Failed to open IndexedDB")}function El(n,t,e){return t>=n.minX&&t<=n.maxX&&e>=n.minY&&e<=n.maxY}class XO{project;undoStack=[];redoStack=[];dragSnapshot=null;constructor(t){this.project=structuredClone(t)}getProject(){return this.project}beginDragTransaction(){this.dragSnapshot=structuredClone(this.project)}applyTransient(t){this.project=t(this.project)}commitDragTransaction(){if(!this.dragSnapshot)return!1;const t=this.dragSnapshot,e=structuredClone(this.project);return this.dragSnapshot=null,JSON.stringify(t)===JSON.stringify(e)?!1:(this.undoStack.push({execute:()=>structuredClone(e),undo:()=>structuredClone(t)}),this.redoStack.length=0,!0)}isInDragTransaction(){return this.dragSnapshot!==null}applyCommand(t){this.project=t.execute(this.project),this.undoStack.push(t),this.redoStack.length=0}undo(){const t=this.undoStack.pop();return t?(this.project=t.undo(this.project),this.redoStack.push(t),!0):!1}redo(){const t=this.redoStack.pop();return t?(this.project=t.execute(this.project),this.undoStack.push(t),!0):!1}buildSimple3DPreview(t,e,i){const s=this.buildPreviewChunks(t,e),r={minX:(t-1)*ge,maxX:(t+2)*ge,minY:(e-1)*ge,maxY:(e+2)*ge},o=[...this.buildObjectBoxes(r,i)];return{chunks:s,boxes:o,roadRibbons:this.buildRoadRibbons(r)}}groundZ(t,e){return this.project.terrainCells.length>0?We(this.project).evaluate(t,e).z:0}buildPreviewChunks(t,e){const i=[],{chunksX:s,chunksY:r}=this.project.spec;for(let o=Math.max(0,e-1);o<=Math.min(r-1,e+1);o++)for(let a=Math.max(0,t-1);a<=Math.min(s-1,t+1);a++)i.push({cx:a,cy:o,terrainVertices:a0(this.project,a,o,this.project.terrainCells.length>0?We(this.project):void 0)});return i}buildRoadRibbons(t){const e=new Map(this.project.nodes.map(s=>[s.id,s])),i=[];for(const s of this.project.edges){const r=e.get(s.from),o=e.get(s.to);if(!r||!o||!(El(t,r.x,r.y)||El(t,o.x,o.y)))continue;const a=sc(s,r,o),c=a.map(([l,u],h)=>{const d=a.length>1?h/(a.length-1):0;return[l,u,Math.max(r.z+(o.z-r.z)*d,this.groundZ(l,u))]});i.push({points:c,width:ri[s.roadProfile]})}return i}buildObjectBoxes(t,e){return s_(this.project).filter(i=>El(t,i.x,i.y)).map(i=>{const s=i.heightMode==="manual"?i.z:this.groundZ(i.x,i.y);if(i.kind==="other_asset"&&i.assetId){const o=e.items[i.assetId];if(!o)throw new Error(`Asset not found in manifest: ${i.assetId}`);return{x:i.x,y:i.y,z:s,w:o.boundsMeters[0],h:o.boundsMeters[1],d:o.boundsMeters[2],color:o.previewColor,kind:"building"}}const r=i.kind==="paint_shop"||i.kind==="crusher";return{x:i.x,y:i.y,z:s,w:r?8:1.6,h:r?5:2.4,d:r?8:1.6,color:YU[i.kind].color,kind:i.kind.startsWith("pickup")?"pickup":"prop"}})}exportJson(){return JSON.stringify(this.project,null,2)}exportPrecompiledJson(){return JSON.stringify(NR(this.project),null,2)}static importJson(t){const e=JSON.parse(t);if(typeof e.version!="string"||!e.spec||typeof e.spec.chunksX!="number"||typeof e.spec.chunksY!="number"||typeof e.spec.seed!="number"||!Array.isArray(e.nodes)||!Array.isArray(e.edges))throw new Error("Invalid MapProject JSON format");return e}async saveDraftToIndexedDb(t="map-editor-drafts"){const e=await Vm(t);try{const i=e.transaction(Ds,"readwrite").objectStore(Ds);await ku(i.put(structuredClone(this.project),Gm),"Failed to save draft")}finally{e.close()}}static async loadDraftFromIndexedDb(t="map-editor-drafts"){const e=await Vm(t);try{const i=e.transaction(Ds,"readonly").objectStore(Ds);return await ku(i.get(Gm),"Failed to load draft")??null}finally{e.close()}}broadcastPreview(t,e,i){if(typeof BroadcastChannel>"u")throw new Error("BroadcastChannel is not available in this environment");const s=new BroadcastChannel(t);try{s.postMessage({type:"MAP_PREVIEW_UPDATE",project:this.project,focusCx:e,focusCy:i})}finally{s.close()}}}export{d_ as $,sO as A,fO as B,ge as C,dO as D,mO as E,P as F,In as G,be as H,Te as I,Ke as J,oe as K,xO as L,XO as M,Pe as N,YU as O,Ce as P,gP as Q,ZU as R,vg as S,_e as T,yt as U,St as V,qU as W,Nh as X,Ye as Y,Lt as Z,sr as _,re as a,MO as a$,or as a0,he as a1,Zt as a2,Qt as a3,Ji as a4,Be as a5,Dh as a6,Ph as a7,Lh as a8,Ih as a9,Ea as aA,Ns as aB,vO as aC,An as aD,EE as aE,$t as aF,Dg as aG,iM as aH,Tg as aI,eh as aJ,nh as aK,Al as aL,ox as aM,Yi as aN,tx as aO,ih as aP,bg as aQ,no as aR,IN as aS,$U as aT,gE as aU,yi as aV,TE as aW,Jt as aX,Rg as aY,wt as aZ,Pl as a_,EO as aa,tb as ab,ac,Un as ad,AT as ae,ei as af,la as ag,pL as ah,bO as ai,AO as aj,SO as ak,TO as al,p_ as am,o_ as an,kr as ao,PO as ap,RD as aq,lO as ar,wO as as,Nm as at,UR as au,Qi as av,ke as aw,xe as ax,hu as ay,KU as az,g0 as b,NN as b0,gO as b1,tO as b2,_O as b3,IO as b4,wg as b5,qr as b6,Wi as b7,FO as b8,Mi as b9,cO as ba,DO as bb,Qu as bc,RO as bd,pO as be,yP as bf,oO as bg,NO as bh,_L as bi,UO as bj,bU as bk,LO as bl,_P as bm,kE as bn,Ng as bo,uO as bp,hO as bq,zO as br,GO as bs,UU as bt,K_ as bu,Pn as c,aO as d,s_ as e,JU as f,We as g,lb as h,gh as i,Ug as j,VO as k,xt as l,eO as m,Qs as n,yO as o,nO as p,CO as q,QU as r,jU as s,WO as t,iO as u,OO as v,rO as w,HO as x,kO as y,BO as z};
