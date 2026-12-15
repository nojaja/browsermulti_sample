(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))i(o);new MutationObserver(o=>{for(const s of o)if(s.type==="childList")for(const r of s.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&i(r)}).observe(document,{childList:!0,subtree:!0});function n(o){const s={};return o.integrity&&(s.integrity=o.integrity),o.referrerPolicy&&(s.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?s.credentials="include":o.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function i(o){if(o.ep)return;o.ep=!0;const s=n(o);fetch(o.href,s)}})();/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const af="170",mv=0,Id=1,gv=2,n_=1,_v=2,ti=3,Ui=0,We=1,Kt=2,Li=0,ns=1,cs=2,Ld=3,Dd=4,Mv=5,eo=100,xv=101,vv=102,Sv=103,yv=104,Ev=200,wv=201,Tv=202,Av=203,Cu=204,Pu=205,bv=206,Rv=207,Cv=208,Pv=209,Iv=210,Lv=211,Dv=212,Nv=213,Ov=214,Iu=0,Lu=1,Du=2,ls=3,Nu=4,Ou=5,Uu=6,Fu=7,cf=0,Uv=1,Fv=2,Di=0,Bv=1,kv=2,Hv=3,i_=4,zv=5,Gv=6,Wv=7,o_=300,us=301,hs=302,Bu=303,ku=304,kc=306,Cn=1e3,io=1001,Hu=1002,Ve=1003,Vv=1004,Wr=1005,xe=1006,hl=1007,Ti=1008,Wn=1009,s_=1010,r_=1011,vr=1012,lf=1013,lo=1014,On=1015,Es=1016,uf=1017,hf=1018,fs=1020,a_=35902,c_=1021,l_=1022,Fe=1023,u_=1024,h_=1025,is=1026,ds=1027,ff=1028,df=1029,f_=1030,pf=1031,mf=1033,Ha=33776,za=33777,Ga=33778,Wa=33779,zu=35840,Gu=35841,Wu=35842,Vu=35843,Xu=36196,Yu=37492,$u=37496,qu=37808,Ku=37809,Zu=37810,Ju=37811,Qu=37812,ju=37813,th=37814,eh=37815,nh=37816,ih=37817,oh=37818,sh=37819,rh=37820,ah=37821,Va=36492,ch=36494,lh=36495,d_=36283,uh=36284,hh=36285,fh=36286,Xv=3200,Yv=3201,gf=0,$v=1,ei="",ze="srgb",ws="srgb-linear",Hc="linear",re="srgb",yo=7680,qv=7681,Kv=517,Nd=519,Zv=512,Jv=513,Qv=514,p_=515,jv=516,tS=517,eS=518,nS=519,dh=35044,n4=35048,Od="300 es",ni=2e3,nc=2001;class Ts{addEventListener(t,n){this._listeners===void 0&&(this._listeners={});const i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(n)===-1&&i[t].push(n)}hasEventListener(t,n){if(this._listeners===void 0)return!1;const i=this._listeners;return i[t]!==void 0&&i[t].indexOf(n)!==-1}removeEventListener(t,n){if(this._listeners===void 0)return;const o=this._listeners[t];if(o!==void 0){const s=o.indexOf(n);s!==-1&&o.splice(s,1)}}dispatchEvent(t){if(this._listeners===void 0)return;const i=this._listeners[t.type];if(i!==void 0){t.target=this;const o=i.slice(0);for(let s=0,r=o.length;s<r;s++)o[s].call(this,t);t.target=null}}}const Ne=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let Ud=1234567;const lr=Math.PI/180,Sr=180/Math.PI;function si(){const e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Ne[e&255]+Ne[e>>8&255]+Ne[e>>16&255]+Ne[e>>24&255]+"-"+Ne[t&255]+Ne[t>>8&255]+"-"+Ne[t>>16&15|64]+Ne[t>>24&255]+"-"+Ne[n&63|128]+Ne[n>>8&255]+"-"+Ne[n>>16&255]+Ne[n>>24&255]+Ne[i&255]+Ne[i>>8&255]+Ne[i>>16&255]+Ne[i>>24&255]).toLowerCase()}function Ge(e,t,n){return Math.max(t,Math.min(n,e))}function _f(e,t){return(e%t+t)%t}function iS(e,t,n,i,o){return i+(e-t)*(o-i)/(n-t)}function oS(e,t,n){return e!==t?(n-e)/(t-e):0}function ur(e,t,n){return(1-n)*e+n*t}function sS(e,t,n,i){return ur(e,t,1-Math.exp(-n*i))}function rS(e,t=1){return t-Math.abs(_f(e,t*2)-t)}function aS(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*(3-2*e))}function cS(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*e*(e*(e*6-15)+10))}function lS(e,t){return e+Math.floor(Math.random()*(t-e+1))}function uS(e,t){return e+Math.random()*(t-e)}function hS(e){return e*(.5-Math.random())}function fS(e){e!==void 0&&(Ud=e);let t=Ud+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function dS(e){return e*lr}function pS(e){return e*Sr}function mS(e){return(e&e-1)===0&&e!==0}function gS(e){return Math.pow(2,Math.ceil(Math.log(e)/Math.LN2))}function _S(e){return Math.pow(2,Math.floor(Math.log(e)/Math.LN2))}function MS(e,t,n,i,o){const s=Math.cos,r=Math.sin,a=s(n/2),c=r(n/2),l=s((t+i)/2),u=r((t+i)/2),h=s((t-i)/2),f=r((t-i)/2),d=s((i-t)/2),p=r((i-t)/2);switch(o){case"XYX":e.set(a*u,c*h,c*f,a*l);break;case"YZY":e.set(c*f,a*u,c*h,a*l);break;case"ZXZ":e.set(c*h,c*f,a*u,a*l);break;case"XZX":e.set(a*u,c*p,c*d,a*l);break;case"YXY":e.set(c*d,a*u,c*p,a*l);break;case"ZYZ":e.set(c*p,c*d,a*u,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+o)}}function Tn(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return e/4294967295;case Uint16Array:return e/65535;case Uint8Array:return e/255;case Int32Array:return Math.max(e/2147483647,-1);case Int16Array:return Math.max(e/32767,-1);case Int8Array:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}function ie(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return Math.round(e*4294967295);case Uint16Array:return Math.round(e*65535);case Uint8Array:return Math.round(e*255);case Int32Array:return Math.round(e*2147483647);case Int16Array:return Math.round(e*32767);case Int8Array:return Math.round(e*127);default:throw new Error("Invalid component type.")}}const i4={DEG2RAD:lr,RAD2DEG:Sr,generateUUID:si,clamp:Ge,euclideanModulo:_f,mapLinear:iS,inverseLerp:oS,lerp:ur,damp:sS,pingpong:rS,smoothstep:aS,smootherstep:cS,randInt:lS,randFloat:uS,randFloatSpread:hS,seededRandom:fS,degToRad:dS,radToDeg:pS,isPowerOfTwo:mS,ceilPowerOfTwo:gS,floorPowerOfTwo:_S,setQuaternionFromProperEuler:MS,normalize:ie,denormalize:Tn};class Et{constructor(t=0,n=0){Et.prototype.isVector2=!0,this.x=t,this.y=n}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,n){return this.x=t,this.y=n,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const n=this.x,i=this.y,o=t.elements;return this.x=o[0]*n+o[3]*i+o[6],this.y=o[1]*n+o[4]*i+o[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(Ge(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y;return n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this}rotateAround(t,n){const i=Math.cos(n),o=Math.sin(n),s=this.x-t.x,r=this.y-t.y;return this.x=s*i-r*o+t.x,this.y=s*o+r*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class kt{constructor(t,n,i,o,s,r,a,c,l){kt.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,n,i,o,s,r,a,c,l)}set(t,n,i,o,s,r,a,c,l){const u=this.elements;return u[0]=t,u[1]=o,u[2]=a,u[3]=n,u[4]=s,u[5]=c,u[6]=i,u[7]=r,u[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],this}extractBasis(t,n,i){return t.setFromMatrix3Column(this,0),n.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const n=t.elements;return this.set(n[0],n[4],n[8],n[1],n[5],n[9],n[2],n[6],n[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,o=n.elements,s=this.elements,r=i[0],a=i[3],c=i[6],l=i[1],u=i[4],h=i[7],f=i[2],d=i[5],p=i[8],g=o[0],m=o[3],_=o[6],v=o[1],x=o[4],M=o[7],b=o[2],w=o[5],A=o[8];return s[0]=r*g+a*v+c*b,s[3]=r*m+a*x+c*w,s[6]=r*_+a*M+c*A,s[1]=l*g+u*v+h*b,s[4]=l*m+u*x+h*w,s[7]=l*_+u*M+h*A,s[2]=f*g+d*v+p*b,s[5]=f*m+d*x+p*w,s[8]=f*_+d*M+p*A,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[3]*=t,n[6]*=t,n[1]*=t,n[4]*=t,n[7]*=t,n[2]*=t,n[5]*=t,n[8]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8];return n*r*u-n*a*l-i*s*u+i*a*c+o*s*l-o*r*c}invert(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8],h=u*r-a*l,f=a*c-u*s,d=l*s-r*c,p=n*h+i*f+o*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);const g=1/p;return t[0]=h*g,t[1]=(o*l-u*i)*g,t[2]=(a*i-o*r)*g,t[3]=f*g,t[4]=(u*n-o*c)*g,t[5]=(o*s-a*n)*g,t[6]=d*g,t[7]=(i*c-l*n)*g,t[8]=(r*n-i*s)*g,this}transpose(){let t;const n=this.elements;return t=n[1],n[1]=n[3],n[3]=t,t=n[2],n[2]=n[6],n[6]=t,t=n[5],n[5]=n[7],n[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const n=this.elements;return t[0]=n[0],t[1]=n[3],t[2]=n[6],t[3]=n[1],t[4]=n[4],t[5]=n[7],t[6]=n[2],t[7]=n[5],t[8]=n[8],this}setUvTransform(t,n,i,o,s,r,a){const c=Math.cos(s),l=Math.sin(s);return this.set(i*c,i*l,-i*(c*r+l*a)+r+t,-o*l,o*c,-o*(-l*r+c*a)+a+n,0,0,1),this}scale(t,n){return this.premultiply(fl.makeScale(t,n)),this}rotate(t){return this.premultiply(fl.makeRotation(-t)),this}translate(t,n){return this.premultiply(fl.makeTranslation(t,n)),this}makeTranslation(t,n){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,n,0,0,1),this}makeRotation(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,i,n,0,0,0,1),this}makeScale(t,n){return this.set(t,0,0,0,n,0,0,0,1),this}equals(t){const n=this.elements,i=t.elements;for(let o=0;o<9;o++)if(n[o]!==i[o])return!1;return!0}fromArray(t,n=0){for(let i=0;i<9;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const fl=new kt;function m_(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function yr(e){return document.createElementNS("http://www.w3.org/1999/xhtml",e)}function xS(){const e=yr("canvas");return e.style.display="block",e}const Fd={};function tr(e){e in Fd||(Fd[e]=!0,console.warn(e))}function vS(e,t,n){return new Promise(function(i,o){function s(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:o();break;case e.TIMEOUT_EXPIRED:setTimeout(s,n);break;default:i()}}setTimeout(s,n)})}function SS(e){const t=e.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function yS(e){const t=e.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}const qt={enabled:!0,workingColorSpace:ws,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===re&&(e.r=ri(e.r),e.g=ri(e.g),e.b=ri(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===re&&(e.r=os(e.r),e.g=os(e.g),e.b=os(e.b))),e},fromWorkingColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},toWorkingColorSpace:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===ei?Hc:this.spaces[e].transfer},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[t].toXYZ).multiply(this.spaces[n].fromXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}};function ri(e){return e<.04045?e*.0773993808:Math.pow(e*.9478672986+.0521327014,2.4)}function os(e){return e<.0031308?e*12.92:1.055*Math.pow(e,.41666)-.055}const Bd=[.64,.33,.3,.6,.15,.06],kd=[.2126,.7152,.0722],Hd=[.3127,.329],zd=new kt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Gd=new kt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);qt.define({[ws]:{primaries:Bd,whitePoint:Hd,transfer:Hc,toXYZ:zd,fromXYZ:Gd,luminanceCoefficients:kd,workingColorSpaceConfig:{unpackColorSpace:ze},outputColorSpaceConfig:{drawingBufferColorSpace:ze}},[ze]:{primaries:Bd,whitePoint:Hd,transfer:re,toXYZ:zd,fromXYZ:Gd,luminanceCoefficients:kd,outputColorSpaceConfig:{drawingBufferColorSpace:ze}}});let Eo;class ES{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Eo===void 0&&(Eo=yr("canvas")),Eo.width=t.width,Eo.height=t.height;const i=Eo.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Eo}return n.width>2048||n.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),n.toDataURL("image/jpeg",.6)):n.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const n=yr("canvas");n.width=t.width,n.height=t.height;const i=n.getContext("2d");i.drawImage(t,0,0,t.width,t.height);const o=i.getImageData(0,0,t.width,t.height),s=o.data;for(let r=0;r<s.length;r++)s[r]=ri(s[r]/255)*255;return i.putImageData(o,0,0),n}else if(t.data){const n=t.data.slice(0);for(let i=0;i<n.length;i++)n instanceof Uint8Array||n instanceof Uint8ClampedArray?n[i]=Math.floor(ri(n[i]/255)*255):n[i]=ri(n[i]);return{data:n,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let wS=0;class g_{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:wS++}),this.uuid=si(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const i={uuid:this.uuid,url:""},o=this.data;if(o!==null){let s;if(Array.isArray(o)){s=[];for(let r=0,a=o.length;r<a;r++)o[r].isDataTexture?s.push(dl(o[r].image)):s.push(dl(o[r]))}else s=dl(o);i.url=s}return n||(t.images[this.uuid]=i),i}}function dl(e){return typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap?ES.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let TS=0;class Pe extends Ts{constructor(t=Pe.DEFAULT_IMAGE,n=Pe.DEFAULT_MAPPING,i=io,o=io,s=xe,r=Ti,a=Fe,c=Wn,l=Pe.DEFAULT_ANISOTROPY,u=ei){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:TS++}),this.uuid=si(),this.name="",this.source=new g_(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=i,this.wrapT=o,this.magFilter=s,this.minFilter=r,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new Et(0,0),this.repeat=new Et(1,1),this.center=new Et(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new kt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),n||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==o_)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Cn:t.x=t.x-Math.floor(t.x);break;case io:t.x=t.x<0?0:1;break;case Hu:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Cn:t.y=t.y-Math.floor(t.y);break;case io:t.y=t.y<0?0:1;break;case Hu:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}Pe.DEFAULT_IMAGE=null;Pe.DEFAULT_MAPPING=o_;Pe.DEFAULT_ANISOTROPY=1;class oe{constructor(t=0,n=0,i=0,o=1){oe.prototype.isVector4=!0,this.x=t,this.y=n,this.z=i,this.w=o}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,n,i,o){return this.x=t,this.y=n,this.z=i,this.w=o,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;case 3:this.w=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this.w=t.w+n.w,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this.w+=t.w*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this.w=t.w-n.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const n=this.x,i=this.y,o=this.z,s=this.w,r=t.elements;return this.x=r[0]*n+r[4]*i+r[8]*o+r[12]*s,this.y=r[1]*n+r[5]*i+r[9]*o+r[13]*s,this.z=r[2]*n+r[6]*i+r[10]*o+r[14]*s,this.w=r[3]*n+r[7]*i+r[11]*o+r[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const n=Math.sqrt(1-t.w*t.w);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let n,i,o,s;const c=t.elements,l=c[0],u=c[4],h=c[8],f=c[1],d=c[5],p=c[9],g=c[2],m=c[6],_=c[10];if(Math.abs(u-f)<.01&&Math.abs(h-g)<.01&&Math.abs(p-m)<.01){if(Math.abs(u+f)<.1&&Math.abs(h+g)<.1&&Math.abs(p+m)<.1&&Math.abs(l+d+_-3)<.1)return this.set(1,0,0,0),this;n=Math.PI;const x=(l+1)/2,M=(d+1)/2,b=(_+1)/2,w=(u+f)/4,A=(h+g)/4,C=(p+m)/4;return x>M&&x>b?x<.01?(i=0,o=.707106781,s=.707106781):(i=Math.sqrt(x),o=w/i,s=A/i):M>b?M<.01?(i=.707106781,o=0,s=.707106781):(o=Math.sqrt(M),i=w/o,s=C/o):b<.01?(i=.707106781,o=.707106781,s=0):(s=Math.sqrt(b),i=A/s,o=C/s),this.set(i,o,s,n),this}let v=Math.sqrt((m-p)*(m-p)+(h-g)*(h-g)+(f-u)*(f-u));return Math.abs(v)<.001&&(v=1),this.x=(m-p)/v,this.y=(h-g)/v,this.z=(f-u)/v,this.w=Math.acos((l+d+_-1)/2),this}setFromMatrixPosition(t){const n=t.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this.w=n[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this.w=Math.max(t.w,Math.min(n.w,this.w)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this.w=Math.max(t,Math.min(n,this.w)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this.w+=(t.w-this.w)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this.w=t.w+(n.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this.w=t[n+3],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t[n+3]=this.w,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this.w=t.getW(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class AS extends Ts{constructor(t=1,n=1,i={}){super(),this.isRenderTarget=!0,this.width=t,this.height=n,this.depth=1,this.scissor=new oe(0,0,t,n),this.scissorTest=!1,this.viewport=new oe(0,0,t,n);const o={width:t,height:n,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:xe,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);const s=new Pe(o,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);s.flipY=!1,s.generateMipmaps=i.generateMipmaps,s.internalFormat=i.internalFormat,this.textures=[];const r=i.count;for(let a=0;a<r;a++)this.textures[a]=s.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,n,i=1){if(this.width!==t||this.height!==n||this.depth!==i){this.width=t,this.height=n,this.depth=i;for(let o=0,s=this.textures.length;o<s;o++)this.textures[o].image.width=t,this.textures[o].image.height=n,this.textures[o].image.depth=i;this.dispose()}this.viewport.set(0,0,t,n),this.scissor.set(0,0,t,n)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let i=0,o=t.textures.length;i<o;i++)this.textures[i]=t.textures[i].clone(),this.textures[i].isRenderTargetTexture=!0;const n=Object.assign({},t.texture.image);return this.texture.source=new g_(n),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Fi extends AS{constructor(t=1,n=1,i={}){super(t,n,i),this.isWebGLRenderTarget=!0}}class __ extends Pe{constructor(t=null,n=1,i=1,o=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:n,height:i,depth:o},this.magFilter=Ve,this.minFilter=Ve,this.wrapR=io,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class bS extends Pe{constructor(t=null,n=1,i=1,o=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:n,height:i,depth:o},this.magFilter=Ve,this.minFilter=Ve,this.wrapR=io,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class po{constructor(t=0,n=0,i=0,o=1){this.isQuaternion=!0,this._x=t,this._y=n,this._z=i,this._w=o}static slerpFlat(t,n,i,o,s,r,a){let c=i[o+0],l=i[o+1],u=i[o+2],h=i[o+3];const f=s[r+0],d=s[r+1],p=s[r+2],g=s[r+3];if(a===0){t[n+0]=c,t[n+1]=l,t[n+2]=u,t[n+3]=h;return}if(a===1){t[n+0]=f,t[n+1]=d,t[n+2]=p,t[n+3]=g;return}if(h!==g||c!==f||l!==d||u!==p){let m=1-a;const _=c*f+l*d+u*p+h*g,v=_>=0?1:-1,x=1-_*_;if(x>Number.EPSILON){const b=Math.sqrt(x),w=Math.atan2(b,_*v);m=Math.sin(m*w)/b,a=Math.sin(a*w)/b}const M=a*v;if(c=c*m+f*M,l=l*m+d*M,u=u*m+p*M,h=h*m+g*M,m===1-a){const b=1/Math.sqrt(c*c+l*l+u*u+h*h);c*=b,l*=b,u*=b,h*=b}}t[n]=c,t[n+1]=l,t[n+2]=u,t[n+3]=h}static multiplyQuaternionsFlat(t,n,i,o,s,r){const a=i[o],c=i[o+1],l=i[o+2],u=i[o+3],h=s[r],f=s[r+1],d=s[r+2],p=s[r+3];return t[n]=a*p+u*h+c*d-l*f,t[n+1]=c*p+u*f+l*h-a*d,t[n+2]=l*p+u*d+a*f-c*h,t[n+3]=u*p-a*h-c*f-l*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,n,i,o){return this._x=t,this._y=n,this._z=i,this._w=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,n=!0){const i=t._x,o=t._y,s=t._z,r=t._order,a=Math.cos,c=Math.sin,l=a(i/2),u=a(o/2),h=a(s/2),f=c(i/2),d=c(o/2),p=c(s/2);switch(r){case"XYZ":this._x=f*u*h+l*d*p,this._y=l*d*h-f*u*p,this._z=l*u*p+f*d*h,this._w=l*u*h-f*d*p;break;case"YXZ":this._x=f*u*h+l*d*p,this._y=l*d*h-f*u*p,this._z=l*u*p-f*d*h,this._w=l*u*h+f*d*p;break;case"ZXY":this._x=f*u*h-l*d*p,this._y=l*d*h+f*u*p,this._z=l*u*p+f*d*h,this._w=l*u*h-f*d*p;break;case"ZYX":this._x=f*u*h-l*d*p,this._y=l*d*h+f*u*p,this._z=l*u*p-f*d*h,this._w=l*u*h+f*d*p;break;case"YZX":this._x=f*u*h+l*d*p,this._y=l*d*h+f*u*p,this._z=l*u*p-f*d*h,this._w=l*u*h-f*d*p;break;case"XZY":this._x=f*u*h-l*d*p,this._y=l*d*h-f*u*p,this._z=l*u*p+f*d*h,this._w=l*u*h+f*d*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+r)}return n===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,n){const i=n/2,o=Math.sin(i);return this._x=t.x*o,this._y=t.y*o,this._z=t.z*o,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){const n=t.elements,i=n[0],o=n[4],s=n[8],r=n[1],a=n[5],c=n[9],l=n[2],u=n[6],h=n[10],f=i+a+h;if(f>0){const d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(u-c)*d,this._y=(s-l)*d,this._z=(r-o)*d}else if(i>a&&i>h){const d=2*Math.sqrt(1+i-a-h);this._w=(u-c)/d,this._x=.25*d,this._y=(o+r)/d,this._z=(s+l)/d}else if(a>h){const d=2*Math.sqrt(1+a-i-h);this._w=(s-l)/d,this._x=(o+r)/d,this._y=.25*d,this._z=(c+u)/d}else{const d=2*Math.sqrt(1+h-i-a);this._w=(r-o)/d,this._x=(s+l)/d,this._y=(c+u)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,n){let i=t.dot(n)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*n.z-t.z*n.y,this._y=t.z*n.x-t.x*n.z,this._z=t.x*n.y-t.y*n.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Ge(this.dot(t),-1,1)))}rotateTowards(t,n){const i=this.angleTo(t);if(i===0)return this;const o=Math.min(1,n/i);return this.slerp(t,o),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,n){const i=t._x,o=t._y,s=t._z,r=t._w,a=n._x,c=n._y,l=n._z,u=n._w;return this._x=i*u+r*a+o*l-s*c,this._y=o*u+r*c+s*a-i*l,this._z=s*u+r*l+i*c-o*a,this._w=r*u-i*a-o*c-s*l,this._onChangeCallback(),this}slerp(t,n){if(n===0)return this;if(n===1)return this.copy(t);const i=this._x,o=this._y,s=this._z,r=this._w;let a=r*t._w+i*t._x+o*t._y+s*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=r,this._x=i,this._y=o,this._z=s,this;const c=1-a*a;if(c<=Number.EPSILON){const d=1-n;return this._w=d*r+n*this._w,this._x=d*i+n*this._x,this._y=d*o+n*this._y,this._z=d*s+n*this._z,this.normalize(),this}const l=Math.sqrt(c),u=Math.atan2(l,a),h=Math.sin((1-n)*u)/l,f=Math.sin(n*u)/l;return this._w=r*h+this._w*f,this._x=i*h+this._x*f,this._y=o*h+this._y*f,this._z=s*h+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,n,i){return this.copy(t).slerp(n,i)}random(){const t=2*Math.PI*Math.random(),n=2*Math.PI*Math.random(),i=Math.random(),o=Math.sqrt(1-i),s=Math.sqrt(i);return this.set(o*Math.sin(t),o*Math.cos(t),s*Math.sin(n),s*Math.cos(n))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,n=0){return this._x=t[n],this._y=t[n+1],this._z=t[n+2],this._w=t[n+3],this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._w,t}fromBufferAttribute(t,n){return this._x=t.getX(n),this._y=t.getY(n),this._z=t.getZ(n),this._w=t.getW(n),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class N{constructor(t=0,n=0,i=0){N.prototype.isVector3=!0,this.x=t,this.y=n,this.z=i}set(t,n,i){return i===void 0&&(i=this.z),this.x=t,this.y=n,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,n){return this.x=t.x*n.x,this.y=t.y*n.y,this.z=t.z*n.z,this}applyEuler(t){return this.applyQuaternion(Wd.setFromEuler(t))}applyAxisAngle(t,n){return this.applyQuaternion(Wd.setFromAxisAngle(t,n))}applyMatrix3(t){const n=this.x,i=this.y,o=this.z,s=t.elements;return this.x=s[0]*n+s[3]*i+s[6]*o,this.y=s[1]*n+s[4]*i+s[7]*o,this.z=s[2]*n+s[5]*i+s[8]*o,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const n=this.x,i=this.y,o=this.z,s=t.elements,r=1/(s[3]*n+s[7]*i+s[11]*o+s[15]);return this.x=(s[0]*n+s[4]*i+s[8]*o+s[12])*r,this.y=(s[1]*n+s[5]*i+s[9]*o+s[13])*r,this.z=(s[2]*n+s[6]*i+s[10]*o+s[14])*r,this}applyQuaternion(t){const n=this.x,i=this.y,o=this.z,s=t.x,r=t.y,a=t.z,c=t.w,l=2*(r*o-a*i),u=2*(a*n-s*o),h=2*(s*i-r*n);return this.x=n+c*l+r*h-a*u,this.y=i+c*u+a*l-s*h,this.z=o+c*h+s*u-r*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const n=this.x,i=this.y,o=this.z,s=t.elements;return this.x=s[0]*n+s[4]*i+s[8]*o,this.y=s[1]*n+s[5]*i+s[9]*o,this.z=s[2]*n+s[6]*i+s[10]*o,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,n){const i=t.x,o=t.y,s=t.z,r=n.x,a=n.y,c=n.z;return this.x=o*c-s*a,this.y=s*r-i*c,this.z=i*a-o*r,this}projectOnVector(t){const n=t.lengthSq();if(n===0)return this.set(0,0,0);const i=t.dot(this)/n;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return pl.copy(this).projectOnVector(t),this.sub(pl)}reflect(t){return this.sub(pl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(Ge(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y,o=this.z-t.z;return n*n+i*i+o*o}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,n,i){const o=Math.sin(n)*t;return this.x=o*Math.sin(i),this.y=Math.cos(n)*t,this.z=o*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,n,i){return this.x=t*Math.sin(n),this.y=i,this.z=t*Math.cos(n),this}setFromMatrixPosition(t){const n=t.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this}setFromMatrixScale(t){const n=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),o=this.setFromMatrixColumn(t,2).length();return this.x=n,this.y=i,this.z=o,this}setFromMatrixColumn(t,n){return this.fromArray(t.elements,n*4)}setFromMatrix3Column(t,n){return this.fromArray(t.elements,n*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,n=Math.random()*2-1,i=Math.sqrt(1-n*n);return this.x=i*Math.cos(t),this.y=n,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const pl=new N,Wd=new po;class mo{constructor(t=new N(1/0,1/0,1/0),n=new N(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=n}set(t,n){return this.min.copy(t),this.max.copy(n),this}setFromArray(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n+=3)this.expandByPoint(xn.fromArray(t,n));return this}setFromBufferAttribute(t){this.makeEmpty();for(let n=0,i=t.count;n<i;n++)this.expandByPoint(xn.fromBufferAttribute(t,n));return this}setFromPoints(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n++)this.expandByPoint(t[n]);return this}setFromCenterAndSize(t,n){const i=xn.copy(n).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,n=!1){return this.makeEmpty(),this.expandByObject(t,n)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,n=!1){t.updateWorldMatrix(!1,!1);const i=t.geometry;if(i!==void 0){const s=i.getAttribute("position");if(n===!0&&s!==void 0&&t.isInstancedMesh!==!0)for(let r=0,a=s.count;r<a;r++)t.isMesh===!0?t.getVertexPosition(r,xn):xn.fromBufferAttribute(s,r),xn.applyMatrix4(t.matrixWorld),this.expandByPoint(xn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Vr.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Vr.copy(i.boundingBox)),Vr.applyMatrix4(t.matrixWorld),this.union(Vr)}const o=t.children;for(let s=0,r=o.length;s<r;s++)this.expandByObject(o[s],n);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,n){return n.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,xn),xn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let n,i;return t.normal.x>0?(n=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(n=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(n+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(n+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(n+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(n+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),n<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Ls),Xr.subVectors(this.max,Ls),wo.subVectors(t.a,Ls),To.subVectors(t.b,Ls),Ao.subVectors(t.c,Ls),fi.subVectors(To,wo),di.subVectors(Ao,To),Vi.subVectors(wo,Ao);let n=[0,-fi.z,fi.y,0,-di.z,di.y,0,-Vi.z,Vi.y,fi.z,0,-fi.x,di.z,0,-di.x,Vi.z,0,-Vi.x,-fi.y,fi.x,0,-di.y,di.x,0,-Vi.y,Vi.x,0];return!ml(n,wo,To,Ao,Xr)||(n=[1,0,0,0,1,0,0,0,1],!ml(n,wo,To,Ao,Xr))?!1:(Yr.crossVectors(fi,di),n=[Yr.x,Yr.y,Yr.z],ml(n,wo,To,Ao,Xr))}clampPoint(t,n){return n.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,xn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(xn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(qn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),qn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),qn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),qn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),qn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),qn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),qn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),qn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(qn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const qn=[new N,new N,new N,new N,new N,new N,new N,new N],xn=new N,Vr=new mo,wo=new N,To=new N,Ao=new N,fi=new N,di=new N,Vi=new N,Ls=new N,Xr=new N,Yr=new N,Xi=new N;function ml(e,t,n,i,o){for(let s=0,r=e.length-3;s<=r;s+=3){Xi.fromArray(e,s);const a=o.x*Math.abs(Xi.x)+o.y*Math.abs(Xi.y)+o.z*Math.abs(Xi.z),c=t.dot(Xi),l=n.dot(Xi),u=i.dot(Xi);if(Math.max(-Math.max(c,l,u),Math.min(c,l,u))>a)return!1}return!0}const RS=new mo,Ds=new N,gl=new N;class go{constructor(t=new N,n=-1){this.isSphere=!0,this.center=t,this.radius=n}set(t,n){return this.center.copy(t),this.radius=n,this}setFromPoints(t,n){const i=this.center;n!==void 0?i.copy(n):RS.setFromPoints(t).getCenter(i);let o=0;for(let s=0,r=t.length;s<r;s++)o=Math.max(o,i.distanceToSquared(t[s]));return this.radius=Math.sqrt(o),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const n=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=n*n}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,n){const i=this.center.distanceToSquared(t);return n.copy(t),i>this.radius*this.radius&&(n.sub(this.center).normalize(),n.multiplyScalar(this.radius).add(this.center)),n}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ds.subVectors(t,this.center);const n=Ds.lengthSq();if(n>this.radius*this.radius){const i=Math.sqrt(n),o=(i-this.radius)*.5;this.center.addScaledVector(Ds,o/i),this.radius+=o}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(gl.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ds.copy(t.center).add(gl)),this.expandByPoint(Ds.copy(t.center).sub(gl))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const Kn=new N,_l=new N,$r=new N,pi=new N,Ml=new N,qr=new N,xl=new N;class zc{constructor(t=new N,n=new N(0,0,-1)){this.origin=t,this.direction=n}set(t,n){return this.origin.copy(t),this.direction.copy(n),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,n){return n.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Kn)),this}closestPointToPoint(t,n){n.subVectors(t,this.origin);const i=n.dot(this.direction);return i<0?n.copy(this.origin):n.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const n=Kn.subVectors(t,this.origin).dot(this.direction);return n<0?this.origin.distanceToSquared(t):(Kn.copy(this.origin).addScaledVector(this.direction,n),Kn.distanceToSquared(t))}distanceSqToSegment(t,n,i,o){_l.copy(t).add(n).multiplyScalar(.5),$r.copy(n).sub(t).normalize(),pi.copy(this.origin).sub(_l);const s=t.distanceTo(n)*.5,r=-this.direction.dot($r),a=pi.dot(this.direction),c=-pi.dot($r),l=pi.lengthSq(),u=Math.abs(1-r*r);let h,f,d,p;if(u>0)if(h=r*c-a,f=r*a-c,p=s*u,h>=0)if(f>=-p)if(f<=p){const g=1/u;h*=g,f*=g,d=h*(h+r*f+2*a)+f*(r*h+f+2*c)+l}else f=s,h=Math.max(0,-(r*f+a)),d=-h*h+f*(f+2*c)+l;else f=-s,h=Math.max(0,-(r*f+a)),d=-h*h+f*(f+2*c)+l;else f<=-p?(h=Math.max(0,-(-r*s+a)),f=h>0?-s:Math.min(Math.max(-s,-c),s),d=-h*h+f*(f+2*c)+l):f<=p?(h=0,f=Math.min(Math.max(-s,-c),s),d=f*(f+2*c)+l):(h=Math.max(0,-(r*s+a)),f=h>0?s:Math.min(Math.max(-s,-c),s),d=-h*h+f*(f+2*c)+l);else f=r>0?-s:s,h=Math.max(0,-(r*f+a)),d=-h*h+f*(f+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,h),o&&o.copy(_l).addScaledVector($r,f),d}intersectSphere(t,n){Kn.subVectors(t.center,this.origin);const i=Kn.dot(this.direction),o=Kn.dot(Kn)-i*i,s=t.radius*t.radius;if(o>s)return null;const r=Math.sqrt(s-o),a=i-r,c=i+r;return c<0?null:a<0?this.at(c,n):this.at(a,n)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const n=t.normal.dot(this.direction);if(n===0)return t.distanceToPoint(this.origin)===0?0:null;const i=-(this.origin.dot(t.normal)+t.constant)/n;return i>=0?i:null}intersectPlane(t,n){const i=this.distanceToPlane(t);return i===null?null:this.at(i,n)}intersectsPlane(t){const n=t.distanceToPoint(this.origin);return n===0||t.normal.dot(this.direction)*n<0}intersectBox(t,n){let i,o,s,r,a,c;const l=1/this.direction.x,u=1/this.direction.y,h=1/this.direction.z,f=this.origin;return l>=0?(i=(t.min.x-f.x)*l,o=(t.max.x-f.x)*l):(i=(t.max.x-f.x)*l,o=(t.min.x-f.x)*l),u>=0?(s=(t.min.y-f.y)*u,r=(t.max.y-f.y)*u):(s=(t.max.y-f.y)*u,r=(t.min.y-f.y)*u),i>r||s>o||((s>i||isNaN(i))&&(i=s),(r<o||isNaN(o))&&(o=r),h>=0?(a=(t.min.z-f.z)*h,c=(t.max.z-f.z)*h):(a=(t.max.z-f.z)*h,c=(t.min.z-f.z)*h),i>c||a>o)||((a>i||i!==i)&&(i=a),(c<o||o!==o)&&(o=c),o<0)?null:this.at(i>=0?i:o,n)}intersectsBox(t){return this.intersectBox(t,Kn)!==null}intersectTriangle(t,n,i,o,s){Ml.subVectors(n,t),qr.subVectors(i,t),xl.crossVectors(Ml,qr);let r=this.direction.dot(xl),a;if(r>0){if(o)return null;a=1}else if(r<0)a=-1,r=-r;else return null;pi.subVectors(this.origin,t);const c=a*this.direction.dot(qr.crossVectors(pi,qr));if(c<0)return null;const l=a*this.direction.dot(Ml.cross(pi));if(l<0||c+l>r)return null;const u=-a*pi.dot(xl);return u<0?null:this.at(u/r,s)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class Zt{constructor(t,n,i,o,s,r,a,c,l,u,h,f,d,p,g,m){Zt.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,n,i,o,s,r,a,c,l,u,h,f,d,p,g,m)}set(t,n,i,o,s,r,a,c,l,u,h,f,d,p,g,m){const _=this.elements;return _[0]=t,_[4]=n,_[8]=i,_[12]=o,_[1]=s,_[5]=r,_[9]=a,_[13]=c,_[2]=l,_[6]=u,_[10]=h,_[14]=f,_[3]=d,_[7]=p,_[11]=g,_[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Zt().fromArray(this.elements)}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],n[9]=i[9],n[10]=i[10],n[11]=i[11],n[12]=i[12],n[13]=i[13],n[14]=i[14],n[15]=i[15],this}copyPosition(t){const n=this.elements,i=t.elements;return n[12]=i[12],n[13]=i[13],n[14]=i[14],this}setFromMatrix3(t){const n=t.elements;return this.set(n[0],n[3],n[6],0,n[1],n[4],n[7],0,n[2],n[5],n[8],0,0,0,0,1),this}extractBasis(t,n,i){return t.setFromMatrixColumn(this,0),n.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,n,i){return this.set(t.x,n.x,i.x,0,t.y,n.y,i.y,0,t.z,n.z,i.z,0,0,0,0,1),this}extractRotation(t){const n=this.elements,i=t.elements,o=1/bo.setFromMatrixColumn(t,0).length(),s=1/bo.setFromMatrixColumn(t,1).length(),r=1/bo.setFromMatrixColumn(t,2).length();return n[0]=i[0]*o,n[1]=i[1]*o,n[2]=i[2]*o,n[3]=0,n[4]=i[4]*s,n[5]=i[5]*s,n[6]=i[6]*s,n[7]=0,n[8]=i[8]*r,n[9]=i[9]*r,n[10]=i[10]*r,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromEuler(t){const n=this.elements,i=t.x,o=t.y,s=t.z,r=Math.cos(i),a=Math.sin(i),c=Math.cos(o),l=Math.sin(o),u=Math.cos(s),h=Math.sin(s);if(t.order==="XYZ"){const f=r*u,d=r*h,p=a*u,g=a*h;n[0]=c*u,n[4]=-c*h,n[8]=l,n[1]=d+p*l,n[5]=f-g*l,n[9]=-a*c,n[2]=g-f*l,n[6]=p+d*l,n[10]=r*c}else if(t.order==="YXZ"){const f=c*u,d=c*h,p=l*u,g=l*h;n[0]=f+g*a,n[4]=p*a-d,n[8]=r*l,n[1]=r*h,n[5]=r*u,n[9]=-a,n[2]=d*a-p,n[6]=g+f*a,n[10]=r*c}else if(t.order==="ZXY"){const f=c*u,d=c*h,p=l*u,g=l*h;n[0]=f-g*a,n[4]=-r*h,n[8]=p+d*a,n[1]=d+p*a,n[5]=r*u,n[9]=g-f*a,n[2]=-r*l,n[6]=a,n[10]=r*c}else if(t.order==="ZYX"){const f=r*u,d=r*h,p=a*u,g=a*h;n[0]=c*u,n[4]=p*l-d,n[8]=f*l+g,n[1]=c*h,n[5]=g*l+f,n[9]=d*l-p,n[2]=-l,n[6]=a*c,n[10]=r*c}else if(t.order==="YZX"){const f=r*c,d=r*l,p=a*c,g=a*l;n[0]=c*u,n[4]=g-f*h,n[8]=p*h+d,n[1]=h,n[5]=r*u,n[9]=-a*u,n[2]=-l*u,n[6]=d*h+p,n[10]=f-g*h}else if(t.order==="XZY"){const f=r*c,d=r*l,p=a*c,g=a*l;n[0]=c*u,n[4]=-h,n[8]=l*u,n[1]=f*h+g,n[5]=r*u,n[9]=d*h-p,n[2]=p*h-d,n[6]=a*u,n[10]=g*h+f}return n[3]=0,n[7]=0,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromQuaternion(t){return this.compose(CS,t,PS)}lookAt(t,n,i){const o=this.elements;return Je.subVectors(t,n),Je.lengthSq()===0&&(Je.z=1),Je.normalize(),mi.crossVectors(i,Je),mi.lengthSq()===0&&(Math.abs(i.z)===1?Je.x+=1e-4:Je.z+=1e-4,Je.normalize(),mi.crossVectors(i,Je)),mi.normalize(),Kr.crossVectors(Je,mi),o[0]=mi.x,o[4]=Kr.x,o[8]=Je.x,o[1]=mi.y,o[5]=Kr.y,o[9]=Je.y,o[2]=mi.z,o[6]=Kr.z,o[10]=Je.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,o=n.elements,s=this.elements,r=i[0],a=i[4],c=i[8],l=i[12],u=i[1],h=i[5],f=i[9],d=i[13],p=i[2],g=i[6],m=i[10],_=i[14],v=i[3],x=i[7],M=i[11],b=i[15],w=o[0],A=o[4],C=o[8],y=o[12],S=o[1],P=o[5],L=o[9],D=o[13],B=o[2],V=o[6],H=o[10],Y=o[14],k=o[3],j=o[7],ot=o[11],at=o[15];return s[0]=r*w+a*S+c*B+l*k,s[4]=r*A+a*P+c*V+l*j,s[8]=r*C+a*L+c*H+l*ot,s[12]=r*y+a*D+c*Y+l*at,s[1]=u*w+h*S+f*B+d*k,s[5]=u*A+h*P+f*V+d*j,s[9]=u*C+h*L+f*H+d*ot,s[13]=u*y+h*D+f*Y+d*at,s[2]=p*w+g*S+m*B+_*k,s[6]=p*A+g*P+m*V+_*j,s[10]=p*C+g*L+m*H+_*ot,s[14]=p*y+g*D+m*Y+_*at,s[3]=v*w+x*S+M*B+b*k,s[7]=v*A+x*P+M*V+b*j,s[11]=v*C+x*L+M*H+b*ot,s[15]=v*y+x*D+M*Y+b*at,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[4]*=t,n[8]*=t,n[12]*=t,n[1]*=t,n[5]*=t,n[9]*=t,n[13]*=t,n[2]*=t,n[6]*=t,n[10]*=t,n[14]*=t,n[3]*=t,n[7]*=t,n[11]*=t,n[15]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[4],o=t[8],s=t[12],r=t[1],a=t[5],c=t[9],l=t[13],u=t[2],h=t[6],f=t[10],d=t[14],p=t[3],g=t[7],m=t[11],_=t[15];return p*(+s*c*h-o*l*h-s*a*f+i*l*f+o*a*d-i*c*d)+g*(+n*c*d-n*l*f+s*r*f-o*r*d+o*l*u-s*c*u)+m*(+n*l*h-n*a*d-s*r*h+i*r*d+s*a*u-i*l*u)+_*(-o*a*u-n*c*h+n*a*f+o*r*h-i*r*f+i*c*u)}transpose(){const t=this.elements;let n;return n=t[1],t[1]=t[4],t[4]=n,n=t[2],t[2]=t[8],t[8]=n,n=t[6],t[6]=t[9],t[9]=n,n=t[3],t[3]=t[12],t[12]=n,n=t[7],t[7]=t[13],t[13]=n,n=t[11],t[11]=t[14],t[14]=n,this}setPosition(t,n,i){const o=this.elements;return t.isVector3?(o[12]=t.x,o[13]=t.y,o[14]=t.z):(o[12]=t,o[13]=n,o[14]=i),this}invert(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8],h=t[9],f=t[10],d=t[11],p=t[12],g=t[13],m=t[14],_=t[15],v=h*m*l-g*f*l+g*c*d-a*m*d-h*c*_+a*f*_,x=p*f*l-u*m*l-p*c*d+r*m*d+u*c*_-r*f*_,M=u*g*l-p*h*l+p*a*d-r*g*d-u*a*_+r*h*_,b=p*h*c-u*g*c-p*a*f+r*g*f+u*a*m-r*h*m,w=n*v+i*x+o*M+s*b;if(w===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const A=1/w;return t[0]=v*A,t[1]=(g*f*s-h*m*s-g*o*d+i*m*d+h*o*_-i*f*_)*A,t[2]=(a*m*s-g*c*s+g*o*l-i*m*l-a*o*_+i*c*_)*A,t[3]=(h*c*s-a*f*s-h*o*l+i*f*l+a*o*d-i*c*d)*A,t[4]=x*A,t[5]=(u*m*s-p*f*s+p*o*d-n*m*d-u*o*_+n*f*_)*A,t[6]=(p*c*s-r*m*s-p*o*l+n*m*l+r*o*_-n*c*_)*A,t[7]=(r*f*s-u*c*s+u*o*l-n*f*l-r*o*d+n*c*d)*A,t[8]=M*A,t[9]=(p*h*s-u*g*s-p*i*d+n*g*d+u*i*_-n*h*_)*A,t[10]=(r*g*s-p*a*s+p*i*l-n*g*l-r*i*_+n*a*_)*A,t[11]=(u*a*s-r*h*s-u*i*l+n*h*l+r*i*d-n*a*d)*A,t[12]=b*A,t[13]=(u*g*o-p*h*o+p*i*f-n*g*f-u*i*m+n*h*m)*A,t[14]=(p*a*o-r*g*o-p*i*c+n*g*c+r*i*m-n*a*m)*A,t[15]=(r*h*o-u*a*o+u*i*c-n*h*c-r*i*f+n*a*f)*A,this}scale(t){const n=this.elements,i=t.x,o=t.y,s=t.z;return n[0]*=i,n[4]*=o,n[8]*=s,n[1]*=i,n[5]*=o,n[9]*=s,n[2]*=i,n[6]*=o,n[10]*=s,n[3]*=i,n[7]*=o,n[11]*=s,this}getMaxScaleOnAxis(){const t=this.elements,n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],o=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(n,i,o))}makeTranslation(t,n,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,n,0,0,1,i,0,0,0,1),this}makeRotationX(t){const n=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,n,-i,0,0,i,n,0,0,0,0,1),this}makeRotationY(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,0,i,0,0,1,0,0,-i,0,n,0,0,0,0,1),this}makeRotationZ(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,0,i,n,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,n){const i=Math.cos(n),o=Math.sin(n),s=1-i,r=t.x,a=t.y,c=t.z,l=s*r,u=s*a;return this.set(l*r+i,l*a-o*c,l*c+o*a,0,l*a+o*c,u*a+i,u*c-o*r,0,l*c-o*a,u*c+o*r,s*c*c+i,0,0,0,0,1),this}makeScale(t,n,i){return this.set(t,0,0,0,0,n,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,n,i,o,s,r){return this.set(1,i,s,0,t,1,r,0,n,o,1,0,0,0,0,1),this}compose(t,n,i){const o=this.elements,s=n._x,r=n._y,a=n._z,c=n._w,l=s+s,u=r+r,h=a+a,f=s*l,d=s*u,p=s*h,g=r*u,m=r*h,_=a*h,v=c*l,x=c*u,M=c*h,b=i.x,w=i.y,A=i.z;return o[0]=(1-(g+_))*b,o[1]=(d+M)*b,o[2]=(p-x)*b,o[3]=0,o[4]=(d-M)*w,o[5]=(1-(f+_))*w,o[6]=(m+v)*w,o[7]=0,o[8]=(p+x)*A,o[9]=(m-v)*A,o[10]=(1-(f+g))*A,o[11]=0,o[12]=t.x,o[13]=t.y,o[14]=t.z,o[15]=1,this}decompose(t,n,i){const o=this.elements;let s=bo.set(o[0],o[1],o[2]).length();const r=bo.set(o[4],o[5],o[6]).length(),a=bo.set(o[8],o[9],o[10]).length();this.determinant()<0&&(s=-s),t.x=o[12],t.y=o[13],t.z=o[14],vn.copy(this);const l=1/s,u=1/r,h=1/a;return vn.elements[0]*=l,vn.elements[1]*=l,vn.elements[2]*=l,vn.elements[4]*=u,vn.elements[5]*=u,vn.elements[6]*=u,vn.elements[8]*=h,vn.elements[9]*=h,vn.elements[10]*=h,n.setFromRotationMatrix(vn),i.x=s,i.y=r,i.z=a,this}makePerspective(t,n,i,o,s,r,a=ni){const c=this.elements,l=2*s/(n-t),u=2*s/(i-o),h=(n+t)/(n-t),f=(i+o)/(i-o);let d,p;if(a===ni)d=-(r+s)/(r-s),p=-2*r*s/(r-s);else if(a===nc)d=-r/(r-s),p=-r*s/(r-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=l,c[4]=0,c[8]=h,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=d,c[14]=p,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,n,i,o,s,r,a=ni){const c=this.elements,l=1/(n-t),u=1/(i-o),h=1/(r-s),f=(n+t)*l,d=(i+o)*u;let p,g;if(a===ni)p=(r+s)*h,g=-2*h;else if(a===nc)p=s*h,g=-1*h;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-f,c[1]=0,c[5]=2*u,c[9]=0,c[13]=-d,c[2]=0,c[6]=0,c[10]=g,c[14]=-p,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){const n=this.elements,i=t.elements;for(let o=0;o<16;o++)if(n[o]!==i[o])return!1;return!0}fromArray(t,n=0){for(let i=0;i<16;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t[n+9]=i[9],t[n+10]=i[10],t[n+11]=i[11],t[n+12]=i[12],t[n+13]=i[13],t[n+14]=i[14],t[n+15]=i[15],t}}const bo=new N,vn=new Zt,CS=new N(0,0,0),PS=new N(1,1,1),mi=new N,Kr=new N,Je=new N,Vd=new Zt,Xd=new po;class Pn{constructor(t=0,n=0,i=0,o=Pn.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=i,this._order=o}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,n,i,o=this._order){return this._x=t,this._y=n,this._z=i,this._order=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,n=this._order,i=!0){const o=t.elements,s=o[0],r=o[4],a=o[8],c=o[1],l=o[5],u=o[9],h=o[2],f=o[6],d=o[10];switch(n){case"XYZ":this._y=Math.asin(Ge(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,d),this._z=Math.atan2(-r,s)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Ge(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-h,s),this._z=0);break;case"ZXY":this._x=Math.asin(Ge(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-h,d),this._z=Math.atan2(-r,l)):(this._y=0,this._z=Math.atan2(c,s));break;case"ZYX":this._y=Math.asin(-Ge(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,s)):(this._x=0,this._z=Math.atan2(-r,l));break;case"YZX":this._z=Math.asin(Ge(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,l),this._y=Math.atan2(-h,s)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-Ge(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(a,s)):(this._x=Math.atan2(-u,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+n)}return this._order=n,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,n,i){return Vd.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Vd,n,i)}setFromVector3(t,n=this._order){return this.set(t.x,t.y,t.z,n)}reorder(t){return Xd.setFromEuler(this),this.setFromQuaternion(Xd,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Pn.DEFAULT_ORDER="XYZ";class Mf{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let IS=0;const Yd=new N,Ro=new po,Zn=new Zt,Zr=new N,Ns=new N,LS=new N,DS=new po,$d=new N(1,0,0),qd=new N(0,1,0),Kd=new N(0,0,1),Zd={type:"added"},NS={type:"removed"},Co={type:"childadded",child:null},vl={type:"childremoved",child:null};class Me extends Ts{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:IS++}),this.uuid=si(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Me.DEFAULT_UP.clone();const t=new N,n=new Pn,i=new po,o=new N(1,1,1);function s(){i.setFromEuler(n,!1)}function r(){n.setFromQuaternion(i,void 0,!1)}n._onChange(s),i._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:o},modelViewMatrix:{value:new Zt},normalMatrix:{value:new kt}}),this.matrix=new Zt,this.matrixWorld=new Zt,this.matrixAutoUpdate=Me.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Me.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Mf,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,n){this.quaternion.setFromAxisAngle(t,n)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,n){return Ro.setFromAxisAngle(t,n),this.quaternion.multiply(Ro),this}rotateOnWorldAxis(t,n){return Ro.setFromAxisAngle(t,n),this.quaternion.premultiply(Ro),this}rotateX(t){return this.rotateOnAxis($d,t)}rotateY(t){return this.rotateOnAxis(qd,t)}rotateZ(t){return this.rotateOnAxis(Kd,t)}translateOnAxis(t,n){return Yd.copy(t).applyQuaternion(this.quaternion),this.position.add(Yd.multiplyScalar(n)),this}translateX(t){return this.translateOnAxis($d,t)}translateY(t){return this.translateOnAxis(qd,t)}translateZ(t){return this.translateOnAxis(Kd,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Zn.copy(this.matrixWorld).invert())}lookAt(t,n,i){t.isVector3?Zr.copy(t):Zr.set(t,n,i);const o=this.parent;this.updateWorldMatrix(!0,!1),Ns.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Zn.lookAt(Ns,Zr,this.up):Zn.lookAt(Zr,Ns,this.up),this.quaternion.setFromRotationMatrix(Zn),o&&(Zn.extractRotation(o.matrixWorld),Ro.setFromRotationMatrix(Zn),this.quaternion.premultiply(Ro.invert()))}add(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.add(arguments[n]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Zd),Co.child=t,this.dispatchEvent(Co),Co.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}const n=this.children.indexOf(t);return n!==-1&&(t.parent=null,this.children.splice(n,1),t.dispatchEvent(NS),vl.child=t,this.dispatchEvent(vl),vl.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Zn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Zn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Zn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Zd),Co.child=t,this.dispatchEvent(Co),Co.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,n){if(this[t]===n)return this;for(let i=0,o=this.children.length;i<o;i++){const r=this.children[i].getObjectByProperty(t,n);if(r!==void 0)return r}}getObjectsByProperty(t,n,i=[]){this[t]===n&&i.push(this);const o=this.children;for(let s=0,r=o.length;s<r;s++)o[s].getObjectsByProperty(t,n,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ns,t,LS),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ns,DS,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const n=this.matrixWorld.elements;return t.set(n[8],n[9],n[10]).normalize()}raycast(){}traverse(t){t(this);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].traverseVisible(t)}traverseAncestors(t){const n=this.parent;n!==null&&(t(n),n.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].updateMatrixWorld(t)}updateWorldMatrix(t,n){const i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),n===!0){const o=this.children;for(let s=0,r=o.length;s<r;s++)o[s].updateWorldMatrix(!1,!0)}}toJSON(t){const n=t===void 0||typeof t=="string",i={};n&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const o={};o.uuid=this.uuid,o.type=this.type,this.name!==""&&(o.name=this.name),this.castShadow===!0&&(o.castShadow=!0),this.receiveShadow===!0&&(o.receiveShadow=!0),this.visible===!1&&(o.visible=!1),this.frustumCulled===!1&&(o.frustumCulled=!1),this.renderOrder!==0&&(o.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(o.userData=this.userData),o.layers=this.layers.mask,o.matrix=this.matrix.toArray(),o.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(o.matrixAutoUpdate=!1),this.isInstancedMesh&&(o.type="InstancedMesh",o.count=this.count,o.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(o.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(o.type="BatchedMesh",o.perObjectFrustumCulled=this.perObjectFrustumCulled,o.sortObjects=this.sortObjects,o.drawRanges=this._drawRanges,o.reservedRanges=this._reservedRanges,o.visibility=this._visibility,o.active=this._active,o.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),o.maxInstanceCount=this._maxInstanceCount,o.maxVertexCount=this._maxVertexCount,o.maxIndexCount=this._maxIndexCount,o.geometryInitialized=this._geometryInitialized,o.geometryCount=this._geometryCount,o.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(o.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(o.boundingSphere={center:o.boundingSphere.center.toArray(),radius:o.boundingSphere.radius}),this.boundingBox!==null&&(o.boundingBox={min:o.boundingBox.min.toArray(),max:o.boundingBox.max.toArray()}));function s(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?o.background=this.background.toJSON():this.background.isTexture&&(o.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(o.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){o.geometry=s(t.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const c=a.shapes;if(Array.isArray(c))for(let l=0,u=c.length;l<u;l++){const h=c[l];s(t.shapes,h)}else s(t.shapes,c)}}if(this.isSkinnedMesh&&(o.bindMode=this.bindMode,o.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),o.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(s(t.materials,this.material[c]));o.material=a}else o.material=s(t.materials,this.material);if(this.children.length>0){o.children=[];for(let a=0;a<this.children.length;a++)o.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){o.animations=[];for(let a=0;a<this.animations.length;a++){const c=this.animations[a];o.animations.push(s(t.animations,c))}}if(n){const a=r(t.geometries),c=r(t.materials),l=r(t.textures),u=r(t.images),h=r(t.shapes),f=r(t.skeletons),d=r(t.animations),p=r(t.nodes);a.length>0&&(i.geometries=a),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),u.length>0&&(i.images=u),h.length>0&&(i.shapes=h),f.length>0&&(i.skeletons=f),d.length>0&&(i.animations=d),p.length>0&&(i.nodes=p)}return i.object=o,i;function r(a){const c=[];for(const l in a){const u=a[l];delete u.metadata,c.push(u)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,n=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),n===!0)for(let i=0;i<t.children.length;i++){const o=t.children[i];this.add(o.clone())}return this}}Me.DEFAULT_UP=new N(0,1,0);Me.DEFAULT_MATRIX_AUTO_UPDATE=!0;Me.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const Sn=new N,Jn=new N,Sl=new N,Qn=new N,Po=new N,Io=new N,Jd=new N,yl=new N,El=new N,wl=new N,Tl=new oe,Al=new oe,bl=new oe;class fn{constructor(t=new N,n=new N,i=new N){this.a=t,this.b=n,this.c=i}static getNormal(t,n,i,o){o.subVectors(i,n),Sn.subVectors(t,n),o.cross(Sn);const s=o.lengthSq();return s>0?o.multiplyScalar(1/Math.sqrt(s)):o.set(0,0,0)}static getBarycoord(t,n,i,o,s){Sn.subVectors(o,n),Jn.subVectors(i,n),Sl.subVectors(t,n);const r=Sn.dot(Sn),a=Sn.dot(Jn),c=Sn.dot(Sl),l=Jn.dot(Jn),u=Jn.dot(Sl),h=r*l-a*a;if(h===0)return s.set(0,0,0),null;const f=1/h,d=(l*c-a*u)*f,p=(r*u-a*c)*f;return s.set(1-d-p,p,d)}static containsPoint(t,n,i,o){return this.getBarycoord(t,n,i,o,Qn)===null?!1:Qn.x>=0&&Qn.y>=0&&Qn.x+Qn.y<=1}static getInterpolation(t,n,i,o,s,r,a,c){return this.getBarycoord(t,n,i,o,Qn)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(s,Qn.x),c.addScaledVector(r,Qn.y),c.addScaledVector(a,Qn.z),c)}static getInterpolatedAttribute(t,n,i,o,s,r){return Tl.setScalar(0),Al.setScalar(0),bl.setScalar(0),Tl.fromBufferAttribute(t,n),Al.fromBufferAttribute(t,i),bl.fromBufferAttribute(t,o),r.setScalar(0),r.addScaledVector(Tl,s.x),r.addScaledVector(Al,s.y),r.addScaledVector(bl,s.z),r}static isFrontFacing(t,n,i,o){return Sn.subVectors(i,n),Jn.subVectors(t,n),Sn.cross(Jn).dot(o)<0}set(t,n,i){return this.a.copy(t),this.b.copy(n),this.c.copy(i),this}setFromPointsAndIndices(t,n,i,o){return this.a.copy(t[n]),this.b.copy(t[i]),this.c.copy(t[o]),this}setFromAttributeAndIndices(t,n,i,o){return this.a.fromBufferAttribute(t,n),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,o),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Sn.subVectors(this.c,this.b),Jn.subVectors(this.a,this.b),Sn.cross(Jn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return fn.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return fn.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,i,o,s){return fn.getInterpolation(t,this.a,this.b,this.c,n,i,o,s)}containsPoint(t){return fn.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return fn.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,n){const i=this.a,o=this.b,s=this.c;let r,a;Po.subVectors(o,i),Io.subVectors(s,i),yl.subVectors(t,i);const c=Po.dot(yl),l=Io.dot(yl);if(c<=0&&l<=0)return n.copy(i);El.subVectors(t,o);const u=Po.dot(El),h=Io.dot(El);if(u>=0&&h<=u)return n.copy(o);const f=c*h-u*l;if(f<=0&&c>=0&&u<=0)return r=c/(c-u),n.copy(i).addScaledVector(Po,r);wl.subVectors(t,s);const d=Po.dot(wl),p=Io.dot(wl);if(p>=0&&d<=p)return n.copy(s);const g=d*l-c*p;if(g<=0&&l>=0&&p<=0)return a=l/(l-p),n.copy(i).addScaledVector(Io,a);const m=u*p-d*h;if(m<=0&&h-u>=0&&d-p>=0)return Jd.subVectors(s,o),a=(h-u)/(h-u+(d-p)),n.copy(o).addScaledVector(Jd,a);const _=1/(m+g+f);return r=g*_,a=f*_,n.copy(i).addScaledVector(Po,r).addScaledVector(Io,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const M_={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},gi={h:0,s:0,l:0},Jr={h:0,s:0,l:0};function Rl(e,t,n){return n<0&&(n+=1),n>1&&(n-=1),n<1/6?e+(t-e)*6*n:n<1/2?t:n<2/3?e+(t-e)*6*(2/3-n):e}class ft{constructor(t,n,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,n,i)}set(t,n,i){if(n===void 0&&i===void 0){const o=t;o&&o.isColor?this.copy(o):typeof o=="number"?this.setHex(o):typeof o=="string"&&this.setStyle(o)}else this.setRGB(t,n,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,n=ze){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,qt.toWorkingColorSpace(this,n),this}setRGB(t,n,i,o=qt.workingColorSpace){return this.r=t,this.g=n,this.b=i,qt.toWorkingColorSpace(this,o),this}setHSL(t,n,i,o=qt.workingColorSpace){if(t=_f(t,1),n=Ge(n,0,1),i=Ge(i,0,1),n===0)this.r=this.g=this.b=i;else{const s=i<=.5?i*(1+n):i+n-i*n,r=2*i-s;this.r=Rl(r,s,t+1/3),this.g=Rl(r,s,t),this.b=Rl(r,s,t-1/3)}return qt.toWorkingColorSpace(this,o),this}setStyle(t,n=ze){function i(s){s!==void 0&&parseFloat(s)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let o;if(o=/^(\w+)\(([^\)]*)\)/.exec(t)){let s;const r=o[1],a=o[2];switch(r){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,n);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,n);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,n);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(o=/^\#([A-Fa-f\d]+)$/.exec(t)){const s=o[1],r=s.length;if(r===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,n);if(r===6)return this.setHex(parseInt(s,16),n);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,n);return this}setColorName(t,n=ze){const i=M_[t.toLowerCase()];return i!==void 0?this.setHex(i,n):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=ri(t.r),this.g=ri(t.g),this.b=ri(t.b),this}copyLinearToSRGB(t){return this.r=os(t.r),this.g=os(t.g),this.b=os(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=ze){return qt.fromWorkingColorSpace(Oe.copy(this),t),Math.round(Ge(Oe.r*255,0,255))*65536+Math.round(Ge(Oe.g*255,0,255))*256+Math.round(Ge(Oe.b*255,0,255))}getHexString(t=ze){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,n=qt.workingColorSpace){qt.fromWorkingColorSpace(Oe.copy(this),n);const i=Oe.r,o=Oe.g,s=Oe.b,r=Math.max(i,o,s),a=Math.min(i,o,s);let c,l;const u=(a+r)/2;if(a===r)c=0,l=0;else{const h=r-a;switch(l=u<=.5?h/(r+a):h/(2-r-a),r){case i:c=(o-s)/h+(o<s?6:0);break;case o:c=(s-i)/h+2;break;case s:c=(i-o)/h+4;break}c/=6}return t.h=c,t.s=l,t.l=u,t}getRGB(t,n=qt.workingColorSpace){return qt.fromWorkingColorSpace(Oe.copy(this),n),t.r=Oe.r,t.g=Oe.g,t.b=Oe.b,t}getStyle(t=ze){qt.fromWorkingColorSpace(Oe.copy(this),t);const n=Oe.r,i=Oe.g,o=Oe.b;return t!==ze?`color(${t} ${n.toFixed(3)} ${i.toFixed(3)} ${o.toFixed(3)})`:`rgb(${Math.round(n*255)},${Math.round(i*255)},${Math.round(o*255)})`}offsetHSL(t,n,i){return this.getHSL(gi),this.setHSL(gi.h+t,gi.s+n,gi.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,n){return this.r=t.r+n.r,this.g=t.g+n.g,this.b=t.b+n.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,n){return this.r+=(t.r-this.r)*n,this.g+=(t.g-this.g)*n,this.b+=(t.b-this.b)*n,this}lerpColors(t,n,i){return this.r=t.r+(n.r-t.r)*i,this.g=t.g+(n.g-t.g)*i,this.b=t.b+(n.b-t.b)*i,this}lerpHSL(t,n){this.getHSL(gi),t.getHSL(Jr);const i=ur(gi.h,Jr.h,n),o=ur(gi.s,Jr.s,n),s=ur(gi.l,Jr.l,n);return this.setHSL(i,o,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const n=this.r,i=this.g,o=this.b,s=t.elements;return this.r=s[0]*n+s[3]*i+s[6]*o,this.g=s[1]*n+s[4]*i+s[7]*o,this.b=s[2]*n+s[5]*i+s[8]*o,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,n=0){return this.r=t[n],this.g=t[n+1],this.b=t[n+2],this}toArray(t=[],n=0){return t[n]=this.r,t[n+1]=this.g,t[n+2]=this.b,t}fromBufferAttribute(t,n){return this.r=t.getX(n),this.g=t.getY(n),this.b=t.getZ(n),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Oe=new ft;ft.NAMES=M_;let OS=0;class ci extends Ts{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:OS++}),this.uuid=si(),this.name="",this.blending=ns,this.side=Ui,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Cu,this.blendDst=Pu,this.blendEquation=eo,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new ft(0,0,0),this.blendAlpha=0,this.depthFunc=ls,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Nd,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=yo,this.stencilZFail=yo,this.stencilZPass=yo,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const n in t){const i=t[n];if(i===void 0){console.warn(`THREE.Material: parameter '${n}' has value of undefined.`);continue}const o=this[n];if(o===void 0){console.warn(`THREE.Material: '${n}' is not a property of THREE.${this.type}.`);continue}o&&o.isColor?o.set(i):o&&o.isVector3&&i&&i.isVector3?o.copy(i):this[n]=i}}toJSON(t){const n=t===void 0||typeof t=="string";n&&(t={textures:{},images:{}});const i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==ns&&(i.blending=this.blending),this.side!==Ui&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==Cu&&(i.blendSrc=this.blendSrc),this.blendDst!==Pu&&(i.blendDst=this.blendDst),this.blendEquation!==eo&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==ls&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Nd&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==yo&&(i.stencilFail=this.stencilFail),this.stencilZFail!==yo&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==yo&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function o(s){const r=[];for(const a in s){const c=s[a];delete c.metadata,r.push(c)}return r}if(n){const s=o(t.textures),r=o(t.images);s.length>0&&(i.textures=s),r.length>0&&(i.images=r)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const n=t.clippingPlanes;let i=null;if(n!==null){const o=n.length;i=new Array(o);for(let s=0;s!==o;++s)i[s]=n[s].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Xe extends ci{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new ft(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Pn,this.combine=cf,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const ye=new N,Qr=new Et;class Ht{constructor(t,n,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=n,this.count=t!==void 0?t.length/n:0,this.normalized=i,this.usage=dh,this.updateRanges=[],this.gpuType=On,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,n){this.updateRanges.push({start:t,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,n,i){t*=this.itemSize,i*=n.itemSize;for(let o=0,s=this.itemSize;o<s;o++)this.array[t+o]=n.array[i+o];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let n=0,i=this.count;n<i;n++)Qr.fromBufferAttribute(this,n),Qr.applyMatrix3(t),this.setXY(n,Qr.x,Qr.y);else if(this.itemSize===3)for(let n=0,i=this.count;n<i;n++)ye.fromBufferAttribute(this,n),ye.applyMatrix3(t),this.setXYZ(n,ye.x,ye.y,ye.z);return this}applyMatrix4(t){for(let n=0,i=this.count;n<i;n++)ye.fromBufferAttribute(this,n),ye.applyMatrix4(t),this.setXYZ(n,ye.x,ye.y,ye.z);return this}applyNormalMatrix(t){for(let n=0,i=this.count;n<i;n++)ye.fromBufferAttribute(this,n),ye.applyNormalMatrix(t),this.setXYZ(n,ye.x,ye.y,ye.z);return this}transformDirection(t){for(let n=0,i=this.count;n<i;n++)ye.fromBufferAttribute(this,n),ye.transformDirection(t),this.setXYZ(n,ye.x,ye.y,ye.z);return this}set(t,n=0){return this.array.set(t,n),this}getComponent(t,n){let i=this.array[t*this.itemSize+n];return this.normalized&&(i=Tn(i,this.array)),i}setComponent(t,n,i){return this.normalized&&(i=ie(i,this.array)),this.array[t*this.itemSize+n]=i,this}getX(t){let n=this.array[t*this.itemSize];return this.normalized&&(n=Tn(n,this.array)),n}setX(t,n){return this.normalized&&(n=ie(n,this.array)),this.array[t*this.itemSize]=n,this}getY(t){let n=this.array[t*this.itemSize+1];return this.normalized&&(n=Tn(n,this.array)),n}setY(t,n){return this.normalized&&(n=ie(n,this.array)),this.array[t*this.itemSize+1]=n,this}getZ(t){let n=this.array[t*this.itemSize+2];return this.normalized&&(n=Tn(n,this.array)),n}setZ(t,n){return this.normalized&&(n=ie(n,this.array)),this.array[t*this.itemSize+2]=n,this}getW(t){let n=this.array[t*this.itemSize+3];return this.normalized&&(n=Tn(n,this.array)),n}setW(t,n){return this.normalized&&(n=ie(n,this.array)),this.array[t*this.itemSize+3]=n,this}setXY(t,n,i){return t*=this.itemSize,this.normalized&&(n=ie(n,this.array),i=ie(i,this.array)),this.array[t+0]=n,this.array[t+1]=i,this}setXYZ(t,n,i,o){return t*=this.itemSize,this.normalized&&(n=ie(n,this.array),i=ie(i,this.array),o=ie(o,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=o,this}setXYZW(t,n,i,o,s){return t*=this.itemSize,this.normalized&&(n=ie(n,this.array),i=ie(i,this.array),o=ie(o,this.array),s=ie(s,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=o,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==dh&&(t.usage=this.usage),t}}class x_ extends Ht{constructor(t,n,i){super(new Uint16Array(t),n,i)}}class v_ extends Ht{constructor(t,n,i){super(new Uint32Array(t),n,i)}}class Yt extends Ht{constructor(t,n,i){super(new Float32Array(t),n,i)}}let US=0;const cn=new Zt,Cl=new Me,Lo=new N,Qe=new mo,Os=new mo,Ce=new N;class ce extends Ts{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:US++}),this.uuid=si(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(m_(t)?v_:x_)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,n){return this.attributes[t]=n,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,n,i=0){this.groups.push({start:t,count:n,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,n){this.drawRange.start=t,this.drawRange.count=n}applyMatrix4(t){const n=this.attributes.position;n!==void 0&&(n.applyMatrix4(t),n.needsUpdate=!0);const i=this.attributes.normal;if(i!==void 0){const s=new kt().getNormalMatrix(t);i.applyNormalMatrix(s),i.needsUpdate=!0}const o=this.attributes.tangent;return o!==void 0&&(o.transformDirection(t),o.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return cn.makeRotationFromQuaternion(t),this.applyMatrix4(cn),this}rotateX(t){return cn.makeRotationX(t),this.applyMatrix4(cn),this}rotateY(t){return cn.makeRotationY(t),this.applyMatrix4(cn),this}rotateZ(t){return cn.makeRotationZ(t),this.applyMatrix4(cn),this}translate(t,n,i){return cn.makeTranslation(t,n,i),this.applyMatrix4(cn),this}scale(t,n,i){return cn.makeScale(t,n,i),this.applyMatrix4(cn),this}lookAt(t){return Cl.lookAt(t),Cl.updateMatrix(),this.applyMatrix4(Cl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Lo).negate(),this.translate(Lo.x,Lo.y,Lo.z),this}setFromPoints(t){const n=this.getAttribute("position");if(n===void 0){const i=[];for(let o=0,s=t.length;o<s;o++){const r=t[o];i.push(r.x,r.y,r.z||0)}this.setAttribute("position",new Yt(i,3))}else{for(let i=0,o=n.count;i<o;i++){const s=t[i];n.setXYZ(i,s.x,s.y,s.z||0)}t.length>n.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),n.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new mo);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new N(-1/0,-1/0,-1/0),new N(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),n)for(let i=0,o=n.length;i<o;i++){const s=n[i];Qe.setFromBufferAttribute(s),this.morphTargetsRelative?(Ce.addVectors(this.boundingBox.min,Qe.min),this.boundingBox.expandByPoint(Ce),Ce.addVectors(this.boundingBox.max,Qe.max),this.boundingBox.expandByPoint(Ce)):(this.boundingBox.expandByPoint(Qe.min),this.boundingBox.expandByPoint(Qe.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new go);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new N,1/0);return}if(t){const i=this.boundingSphere.center;if(Qe.setFromBufferAttribute(t),n)for(let s=0,r=n.length;s<r;s++){const a=n[s];Os.setFromBufferAttribute(a),this.morphTargetsRelative?(Ce.addVectors(Qe.min,Os.min),Qe.expandByPoint(Ce),Ce.addVectors(Qe.max,Os.max),Qe.expandByPoint(Ce)):(Qe.expandByPoint(Os.min),Qe.expandByPoint(Os.max))}Qe.getCenter(i);let o=0;for(let s=0,r=t.count;s<r;s++)Ce.fromBufferAttribute(t,s),o=Math.max(o,i.distanceToSquared(Ce));if(n)for(let s=0,r=n.length;s<r;s++){const a=n[s],c=this.morphTargetsRelative;for(let l=0,u=a.count;l<u;l++)Ce.fromBufferAttribute(a,l),c&&(Lo.fromBufferAttribute(t,l),Ce.add(Lo)),o=Math.max(o,i.distanceToSquared(Ce))}this.boundingSphere.radius=Math.sqrt(o),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,n=this.attributes;if(t===null||n.position===void 0||n.normal===void 0||n.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const i=n.position,o=n.normal,s=n.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Ht(new Float32Array(4*i.count),4));const r=this.getAttribute("tangent"),a=[],c=[];for(let C=0;C<i.count;C++)a[C]=new N,c[C]=new N;const l=new N,u=new N,h=new N,f=new Et,d=new Et,p=new Et,g=new N,m=new N;function _(C,y,S){l.fromBufferAttribute(i,C),u.fromBufferAttribute(i,y),h.fromBufferAttribute(i,S),f.fromBufferAttribute(s,C),d.fromBufferAttribute(s,y),p.fromBufferAttribute(s,S),u.sub(l),h.sub(l),d.sub(f),p.sub(f);const P=1/(d.x*p.y-p.x*d.y);isFinite(P)&&(g.copy(u).multiplyScalar(p.y).addScaledVector(h,-d.y).multiplyScalar(P),m.copy(h).multiplyScalar(d.x).addScaledVector(u,-p.x).multiplyScalar(P),a[C].add(g),a[y].add(g),a[S].add(g),c[C].add(m),c[y].add(m),c[S].add(m))}let v=this.groups;v.length===0&&(v=[{start:0,count:t.count}]);for(let C=0,y=v.length;C<y;++C){const S=v[C],P=S.start,L=S.count;for(let D=P,B=P+L;D<B;D+=3)_(t.getX(D+0),t.getX(D+1),t.getX(D+2))}const x=new N,M=new N,b=new N,w=new N;function A(C){b.fromBufferAttribute(o,C),w.copy(b);const y=a[C];x.copy(y),x.sub(b.multiplyScalar(b.dot(y))).normalize(),M.crossVectors(w,y);const P=M.dot(c[C])<0?-1:1;r.setXYZW(C,x.x,x.y,x.z,P)}for(let C=0,y=v.length;C<y;++C){const S=v[C],P=S.start,L=S.count;for(let D=P,B=P+L;D<B;D+=3)A(t.getX(D+0)),A(t.getX(D+1)),A(t.getX(D+2))}}computeVertexNormals(){const t=this.index,n=this.getAttribute("position");if(n!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new Ht(new Float32Array(n.count*3),3),this.setAttribute("normal",i);else for(let f=0,d=i.count;f<d;f++)i.setXYZ(f,0,0,0);const o=new N,s=new N,r=new N,a=new N,c=new N,l=new N,u=new N,h=new N;if(t)for(let f=0,d=t.count;f<d;f+=3){const p=t.getX(f+0),g=t.getX(f+1),m=t.getX(f+2);o.fromBufferAttribute(n,p),s.fromBufferAttribute(n,g),r.fromBufferAttribute(n,m),u.subVectors(r,s),h.subVectors(o,s),u.cross(h),a.fromBufferAttribute(i,p),c.fromBufferAttribute(i,g),l.fromBufferAttribute(i,m),a.add(u),c.add(u),l.add(u),i.setXYZ(p,a.x,a.y,a.z),i.setXYZ(g,c.x,c.y,c.z),i.setXYZ(m,l.x,l.y,l.z)}else for(let f=0,d=n.count;f<d;f+=3)o.fromBufferAttribute(n,f+0),s.fromBufferAttribute(n,f+1),r.fromBufferAttribute(n,f+2),u.subVectors(r,s),h.subVectors(o,s),u.cross(h),i.setXYZ(f+0,u.x,u.y,u.z),i.setXYZ(f+1,u.x,u.y,u.z),i.setXYZ(f+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let n=0,i=t.count;n<i;n++)Ce.fromBufferAttribute(t,n),Ce.normalize(),t.setXYZ(n,Ce.x,Ce.y,Ce.z)}toNonIndexed(){function t(a,c){const l=a.array,u=a.itemSize,h=a.normalized,f=new l.constructor(c.length*u);let d=0,p=0;for(let g=0,m=c.length;g<m;g++){a.isInterleavedBufferAttribute?d=c[g]*a.data.stride+a.offset:d=c[g]*u;for(let _=0;_<u;_++)f[p++]=l[d++]}return new Ht(f,u,h)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const n=new ce,i=this.index.array,o=this.attributes;for(const a in o){const c=o[a],l=t(c,i);n.setAttribute(a,l)}const s=this.morphAttributes;for(const a in s){const c=[],l=s[a];for(let u=0,h=l.length;u<h;u++){const f=l[u],d=t(f,i);c.push(d)}n.morphAttributes[a]=c}n.morphTargetsRelative=this.morphTargetsRelative;const r=this.groups;for(let a=0,c=r.length;a<c;a++){const l=r[a];n.addGroup(l.start,l.count,l.materialIndex)}return n}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const c=this.parameters;for(const l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};const n=this.index;n!==null&&(t.data.index={type:n.array.constructor.name,array:Array.prototype.slice.call(n.array)});const i=this.attributes;for(const c in i){const l=i[c];t.data.attributes[c]=l.toJSON(t.data)}const o={};let s=!1;for(const c in this.morphAttributes){const l=this.morphAttributes[c],u=[];for(let h=0,f=l.length;h<f;h++){const d=l[h];u.push(d.toJSON(t.data))}u.length>0&&(o[c]=u,s=!0)}s&&(t.data.morphAttributes=o,t.data.morphTargetsRelative=this.morphTargetsRelative);const r=this.groups;r.length>0&&(t.data.groups=JSON.parse(JSON.stringify(r)));const a=this.boundingSphere;return a!==null&&(t.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const n={};this.name=t.name;const i=t.index;i!==null&&this.setIndex(i.clone(n));const o=t.attributes;for(const l in o){const u=o[l];this.setAttribute(l,u.clone(n))}const s=t.morphAttributes;for(const l in s){const u=[],h=s[l];for(let f=0,d=h.length;f<d;f++)u.push(h[f].clone(n));this.morphAttributes[l]=u}this.morphTargetsRelative=t.morphTargetsRelative;const r=t.groups;for(let l=0,u=r.length;l<u;l++){const h=r[l];this.addGroup(h.start,h.count,h.materialIndex)}const a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());const c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const Qd=new Zt,Yi=new zc,jr=new go,jd=new N,ta=new N,ea=new N,na=new N,Pl=new N,ia=new N,tp=new N,oa=new N;class Nt extends Me{constructor(t=new ce,n=new Xe){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}getVertexPosition(t,n){const i=this.geometry,o=i.attributes.position,s=i.morphAttributes.position,r=i.morphTargetsRelative;n.fromBufferAttribute(o,t);const a=this.morphTargetInfluences;if(s&&a){ia.set(0,0,0);for(let c=0,l=s.length;c<l;c++){const u=a[c],h=s[c];u!==0&&(Pl.fromBufferAttribute(h,t),r?ia.addScaledVector(Pl,u):ia.addScaledVector(Pl.sub(n),u))}n.add(ia)}return n}raycast(t,n){const i=this.geometry,o=this.material,s=this.matrixWorld;o!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),jr.copy(i.boundingSphere),jr.applyMatrix4(s),Yi.copy(t.ray).recast(t.near),!(jr.containsPoint(Yi.origin)===!1&&(Yi.intersectSphere(jr,jd)===null||Yi.origin.distanceToSquared(jd)>(t.far-t.near)**2))&&(Qd.copy(s).invert(),Yi.copy(t.ray).applyMatrix4(Qd),!(i.boundingBox!==null&&Yi.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,n,Yi)))}_computeIntersections(t,n,i){let o;const s=this.geometry,r=this.material,a=s.index,c=s.attributes.position,l=s.attributes.uv,u=s.attributes.uv1,h=s.attributes.normal,f=s.groups,d=s.drawRange;if(a!==null)if(Array.isArray(r))for(let p=0,g=f.length;p<g;p++){const m=f[p],_=r[m.materialIndex],v=Math.max(m.start,d.start),x=Math.min(a.count,Math.min(m.start+m.count,d.start+d.count));for(let M=v,b=x;M<b;M+=3){const w=a.getX(M),A=a.getX(M+1),C=a.getX(M+2);o=sa(this,_,t,i,l,u,h,w,A,C),o&&(o.faceIndex=Math.floor(M/3),o.face.materialIndex=m.materialIndex,n.push(o))}}else{const p=Math.max(0,d.start),g=Math.min(a.count,d.start+d.count);for(let m=p,_=g;m<_;m+=3){const v=a.getX(m),x=a.getX(m+1),M=a.getX(m+2);o=sa(this,r,t,i,l,u,h,v,x,M),o&&(o.faceIndex=Math.floor(m/3),n.push(o))}}else if(c!==void 0)if(Array.isArray(r))for(let p=0,g=f.length;p<g;p++){const m=f[p],_=r[m.materialIndex],v=Math.max(m.start,d.start),x=Math.min(c.count,Math.min(m.start+m.count,d.start+d.count));for(let M=v,b=x;M<b;M+=3){const w=M,A=M+1,C=M+2;o=sa(this,_,t,i,l,u,h,w,A,C),o&&(o.faceIndex=Math.floor(M/3),o.face.materialIndex=m.materialIndex,n.push(o))}}else{const p=Math.max(0,d.start),g=Math.min(c.count,d.start+d.count);for(let m=p,_=g;m<_;m+=3){const v=m,x=m+1,M=m+2;o=sa(this,r,t,i,l,u,h,v,x,M),o&&(o.faceIndex=Math.floor(m/3),n.push(o))}}}}function FS(e,t,n,i,o,s,r,a){let c;if(t.side===We?c=i.intersectTriangle(r,s,o,!0,a):c=i.intersectTriangle(o,s,r,t.side===Ui,a),c===null)return null;oa.copy(a),oa.applyMatrix4(e.matrixWorld);const l=n.ray.origin.distanceTo(oa);return l<n.near||l>n.far?null:{distance:l,point:oa.clone(),object:e}}function sa(e,t,n,i,o,s,r,a,c,l){e.getVertexPosition(a,ta),e.getVertexPosition(c,ea),e.getVertexPosition(l,na);const u=FS(e,t,n,i,ta,ea,na,tp);if(u){const h=new N;fn.getBarycoord(tp,ta,ea,na,h),o&&(u.uv=fn.getInterpolatedAttribute(o,a,c,l,h,new Et)),s&&(u.uv1=fn.getInterpolatedAttribute(s,a,c,l,h,new Et)),r&&(u.normal=fn.getInterpolatedAttribute(r,a,c,l,h,new N),u.normal.dot(i.direction)>0&&u.normal.multiplyScalar(-1));const f={a,b:c,c:l,normal:new N,materialIndex:0};fn.getNormal(ta,ea,na,f.normal),u.face=f,u.barycoord=h}return u}class _o extends ce{constructor(t=1,n=1,i=1,o=1,s=1,r=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:n,depth:i,widthSegments:o,heightSegments:s,depthSegments:r};const a=this;o=Math.floor(o),s=Math.floor(s),r=Math.floor(r);const c=[],l=[],u=[],h=[];let f=0,d=0;p("z","y","x",-1,-1,i,n,t,r,s,0),p("z","y","x",1,-1,i,n,-t,r,s,1),p("x","z","y",1,1,t,i,n,o,r,2),p("x","z","y",1,-1,t,i,-n,o,r,3),p("x","y","z",1,-1,t,n,i,o,s,4),p("x","y","z",-1,-1,t,n,-i,o,s,5),this.setIndex(c),this.setAttribute("position",new Yt(l,3)),this.setAttribute("normal",new Yt(u,3)),this.setAttribute("uv",new Yt(h,2));function p(g,m,_,v,x,M,b,w,A,C,y){const S=M/A,P=b/C,L=M/2,D=b/2,B=w/2,V=A+1,H=C+1;let Y=0,k=0;const j=new N;for(let ot=0;ot<H;ot++){const at=ot*P-D;for(let wt=0;wt<V;wt++){const At=wt*S-L;j[g]=At*v,j[m]=at*x,j[_]=B,l.push(j.x,j.y,j.z),j[g]=0,j[m]=0,j[_]=w>0?1:-1,u.push(j.x,j.y,j.z),h.push(wt/A),h.push(1-ot/C),Y+=1}}for(let ot=0;ot<C;ot++)for(let at=0;at<A;at++){const wt=f+at+V*ot,At=f+at+V*(ot+1),X=f+(at+1)+V*(ot+1),K=f+(at+1)+V*ot;c.push(wt,At,K),c.push(At,X,K),k+=6}a.addGroup(d,k,y),d+=k,f+=Y}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new _o(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function ps(e){const t={};for(const n in e){t[n]={};for(const i in e[n]){const o=e[n][i];o&&(o.isColor||o.isMatrix3||o.isMatrix4||o.isVector2||o.isVector3||o.isVector4||o.isTexture||o.isQuaternion)?o.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[n][i]=null):t[n][i]=o.clone():Array.isArray(o)?t[n][i]=o.slice():t[n][i]=o}}return t}function He(e){const t={};for(let n=0;n<e.length;n++){const i=ps(e[n]);for(const o in i)t[o]=i[o]}return t}function BS(e){const t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function S_(e){const t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:qt.workingColorSpace}const kS={clone:ps,merge:He};var HS=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,zS=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class In extends ci{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=HS,this.fragmentShader=zS,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=ps(t.uniforms),this.uniformsGroups=BS(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const n=super.toJSON(t);n.glslVersion=this.glslVersion,n.uniforms={};for(const o in this.uniforms){const r=this.uniforms[o].value;r&&r.isTexture?n.uniforms[o]={type:"t",value:r.toJSON(t).uuid}:r&&r.isColor?n.uniforms[o]={type:"c",value:r.getHex()}:r&&r.isVector2?n.uniforms[o]={type:"v2",value:r.toArray()}:r&&r.isVector3?n.uniforms[o]={type:"v3",value:r.toArray()}:r&&r.isVector4?n.uniforms[o]={type:"v4",value:r.toArray()}:r&&r.isMatrix3?n.uniforms[o]={type:"m3",value:r.toArray()}:r&&r.isMatrix4?n.uniforms[o]={type:"m4",value:r.toArray()}:n.uniforms[o]={value:r}}Object.keys(this.defines).length>0&&(n.defines=this.defines),n.vertexShader=this.vertexShader,n.fragmentShader=this.fragmentShader,n.lights=this.lights,n.clipping=this.clipping;const i={};for(const o in this.extensions)this.extensions[o]===!0&&(i[o]=!0);return Object.keys(i).length>0&&(n.extensions=i),n}}class y_ extends Me{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Zt,this.projectionMatrix=new Zt,this.projectionMatrixInverse=new Zt,this.coordinateSystem=ni}copy(t,n){return super.copy(t,n),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,n){super.updateWorldMatrix(t,n),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const _i=new N,ep=new Et,np=new Et;class qe extends y_{constructor(t=50,n=1,i=.1,o=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=o,this.focus=10,this.aspect=n,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const n=.5*this.getFilmHeight()/t;this.fov=Sr*2*Math.atan(n),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(lr*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Sr*2*Math.atan(Math.tan(lr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,n,i){_i.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(_i.x,_i.y).multiplyScalar(-t/_i.z),_i.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(_i.x,_i.y).multiplyScalar(-t/_i.z)}getViewSize(t,n){return this.getViewBounds(t,ep,np),n.subVectors(np,ep)}setViewOffset(t,n,i,o,s,r){this.aspect=t/n,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=o,this.view.width=s,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let n=t*Math.tan(lr*.5*this.fov)/this.zoom,i=2*n,o=this.aspect*i,s=-.5*o;const r=this.view;if(this.view!==null&&this.view.enabled){const c=r.fullWidth,l=r.fullHeight;s+=r.offsetX*o/c,n-=r.offsetY*i/l,o*=r.width/c,i*=r.height/l}const a=this.filmOffset;a!==0&&(s+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+o,n,n-i,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.fov=this.fov,n.object.zoom=this.zoom,n.object.near=this.near,n.object.far=this.far,n.object.focus=this.focus,n.object.aspect=this.aspect,this.view!==null&&(n.object.view=Object.assign({},this.view)),n.object.filmGauge=this.filmGauge,n.object.filmOffset=this.filmOffset,n}}const Do=-90,No=1;class GS extends Me{constructor(t,n,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;const o=new qe(Do,No,t,n);o.layers=this.layers,this.add(o);const s=new qe(Do,No,t,n);s.layers=this.layers,this.add(s);const r=new qe(Do,No,t,n);r.layers=this.layers,this.add(r);const a=new qe(Do,No,t,n);a.layers=this.layers,this.add(a);const c=new qe(Do,No,t,n);c.layers=this.layers,this.add(c);const l=new qe(Do,No,t,n);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){const t=this.coordinateSystem,n=this.children.concat(),[i,o,s,r,a,c]=n;for(const l of n)this.remove(l);if(t===ni)i.up.set(0,1,0),i.lookAt(1,0,0),o.up.set(0,1,0),o.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),r.up.set(0,0,1),r.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===nc)i.up.set(0,-1,0),i.lookAt(-1,0,0),o.up.set(0,-1,0),o.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),r.up.set(0,0,-1),r.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const l of n)this.add(l),l.updateMatrixWorld()}update(t,n){this.parent===null&&this.updateMatrixWorld();const{renderTarget:i,activeMipmapLevel:o}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[s,r,a,c,l,u]=this.children,h=t.getRenderTarget(),f=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),p=t.xr.enabled;t.xr.enabled=!1;const g=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,o),t.render(n,s),t.setRenderTarget(i,1,o),t.render(n,r),t.setRenderTarget(i,2,o),t.render(n,a),t.setRenderTarget(i,3,o),t.render(n,c),t.setRenderTarget(i,4,o),t.render(n,l),i.texture.generateMipmaps=g,t.setRenderTarget(i,5,o),t.render(n,u),t.setRenderTarget(h,f,d),t.xr.enabled=p,i.texture.needsPMREMUpdate=!0}}class E_ extends Pe{constructor(t,n,i,o,s,r,a,c,l,u){t=t!==void 0?t:[],n=n!==void 0?n:us,super(t,n,i,o,s,r,a,c,l,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class WS extends Fi{constructor(t=1,n={}){super(t,t,n),this.isWebGLCubeRenderTarget=!0;const i={width:t,height:t,depth:1},o=[i,i,i,i,i,i];this.texture=new E_(o,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=n.generateMipmaps!==void 0?n.generateMipmaps:!1,this.texture.minFilter=n.minFilter!==void 0?n.minFilter:xe}fromEquirectangularTexture(t,n){this.texture.type=n.type,this.texture.colorSpace=n.colorSpace,this.texture.generateMipmaps=n.generateMipmaps,this.texture.minFilter=n.minFilter,this.texture.magFilter=n.magFilter;const i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},o=new _o(5,5,5),s=new In({name:"CubemapFromEquirect",uniforms:ps(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:We,blending:Li});s.uniforms.tEquirect.value=n;const r=new Nt(o,s),a=n.minFilter;return n.minFilter===Ti&&(n.minFilter=xe),new GS(1,10,this).update(t,r),n.minFilter=a,r.geometry.dispose(),r.material.dispose(),this}clear(t,n,i,o){const s=t.getRenderTarget();for(let r=0;r<6;r++)t.setRenderTarget(this,r),t.clear(n,i,o);t.setRenderTarget(s)}}const Il=new N,VS=new N,XS=new kt;class ji{constructor(t=new N(1,0,0),n=0){this.isPlane=!0,this.normal=t,this.constant=n}set(t,n){return this.normal.copy(t),this.constant=n,this}setComponents(t,n,i,o){return this.normal.set(t,n,i),this.constant=o,this}setFromNormalAndCoplanarPoint(t,n){return this.normal.copy(t),this.constant=-n.dot(this.normal),this}setFromCoplanarPoints(t,n,i){const o=Il.subVectors(i,n).cross(VS.subVectors(t,n)).normalize();return this.setFromNormalAndCoplanarPoint(o,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,n){return n.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,n){const i=t.delta(Il),o=this.normal.dot(i);if(o===0)return this.distanceToPoint(t.start)===0?n.copy(t.start):null;const s=-(t.start.dot(this.normal)+this.constant)/o;return s<0||s>1?null:n.copy(t.start).addScaledVector(i,s)}intersectsLine(t){const n=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return n<0&&i>0||i<0&&n>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,n){const i=n||XS.getNormalMatrix(t),o=this.coplanarPoint(Il).applyMatrix4(t),s=this.normal.applyMatrix3(i).normalize();return this.constant=-o.dot(s),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const $i=new go,ra=new N;class xf{constructor(t=new ji,n=new ji,i=new ji,o=new ji,s=new ji,r=new ji){this.planes=[t,n,i,o,s,r]}set(t,n,i,o,s,r){const a=this.planes;return a[0].copy(t),a[1].copy(n),a[2].copy(i),a[3].copy(o),a[4].copy(s),a[5].copy(r),this}copy(t){const n=this.planes;for(let i=0;i<6;i++)n[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,n=ni){const i=this.planes,o=t.elements,s=o[0],r=o[1],a=o[2],c=o[3],l=o[4],u=o[5],h=o[6],f=o[7],d=o[8],p=o[9],g=o[10],m=o[11],_=o[12],v=o[13],x=o[14],M=o[15];if(i[0].setComponents(c-s,f-l,m-d,M-_).normalize(),i[1].setComponents(c+s,f+l,m+d,M+_).normalize(),i[2].setComponents(c+r,f+u,m+p,M+v).normalize(),i[3].setComponents(c-r,f-u,m-p,M-v).normalize(),i[4].setComponents(c-a,f-h,m-g,M-x).normalize(),n===ni)i[5].setComponents(c+a,f+h,m+g,M+x).normalize();else if(n===nc)i[5].setComponents(a,h,g,x).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+n);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),$i.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const n=t.geometry;n.boundingSphere===null&&n.computeBoundingSphere(),$i.copy(n.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere($i)}intersectsSprite(t){return $i.center.set(0,0,0),$i.radius=.7071067811865476,$i.applyMatrix4(t.matrixWorld),this.intersectsSphere($i)}intersectsSphere(t){const n=this.planes,i=t.center,o=-t.radius;for(let s=0;s<6;s++)if(n[s].distanceToPoint(i)<o)return!1;return!0}intersectsBox(t){const n=this.planes;for(let i=0;i<6;i++){const o=n[i];if(ra.x=o.normal.x>0?t.max.x:t.min.x,ra.y=o.normal.y>0?t.max.y:t.min.y,ra.z=o.normal.z>0?t.max.z:t.min.z,o.distanceToPoint(ra)<0)return!1}return!0}containsPoint(t){const n=this.planes;for(let i=0;i<6;i++)if(n[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function w_(){let e=null,t=!1,n=null,i=null;function o(s,r){n(s,r),i=e.requestAnimationFrame(o)}return{start:function(){t!==!0&&n!==null&&(i=e.requestAnimationFrame(o),t=!0)},stop:function(){e.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(s){n=s},setContext:function(s){e=s}}}function YS(e){const t=new WeakMap;function n(a,c){const l=a.array,u=a.usage,h=l.byteLength,f=e.createBuffer();e.bindBuffer(c,f),e.bufferData(c,l,u),a.onUploadCallback();let d;if(l instanceof Float32Array)d=e.FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?d=e.HALF_FLOAT:d=e.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=e.SHORT;else if(l instanceof Uint32Array)d=e.UNSIGNED_INT;else if(l instanceof Int32Array)d=e.INT;else if(l instanceof Int8Array)d=e.BYTE;else if(l instanceof Uint8Array)d=e.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=e.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:h}}function i(a,c,l){const u=c.array,h=c.updateRanges;if(e.bindBuffer(l,a),h.length===0)e.bufferSubData(l,0,u);else{h.sort((d,p)=>d.start-p.start);let f=0;for(let d=1;d<h.length;d++){const p=h[f],g=h[d];g.start<=p.start+p.count+1?p.count=Math.max(p.count,g.start+g.count-p.start):(++f,h[f]=g)}h.length=f+1;for(let d=0,p=h.length;d<p;d++){const g=h[d];e.bufferSubData(l,g.start*u.BYTES_PER_ELEMENT,u,g.start,g.count)}c.clearUpdateRanges()}c.onUploadCallback()}function o(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function s(a){a.isInterleavedBufferAttribute&&(a=a.data);const c=t.get(a);c&&(e.deleteBuffer(c.buffer),t.delete(a))}function r(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const u=t.get(a);(!u||u.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const l=t.get(a);if(l===void 0)t.set(a,n(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(l.buffer,a,c),l.version=a.version}}return{get:o,remove:s,update:r}}class zi extends ce{constructor(t=1,n=1,i=1,o=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:n,widthSegments:i,heightSegments:o};const s=t/2,r=n/2,a=Math.floor(i),c=Math.floor(o),l=a+1,u=c+1,h=t/a,f=n/c,d=[],p=[],g=[],m=[];for(let _=0;_<u;_++){const v=_*f-r;for(let x=0;x<l;x++){const M=x*h-s;p.push(M,-v,0),g.push(0,0,1),m.push(x/a),m.push(1-_/c)}}for(let _=0;_<c;_++)for(let v=0;v<a;v++){const x=v+l*_,M=v+l*(_+1),b=v+1+l*(_+1),w=v+1+l*_;d.push(x,M,w),d.push(M,b,w)}this.setIndex(d),this.setAttribute("position",new Yt(p,3)),this.setAttribute("normal",new Yt(g,3)),this.setAttribute("uv",new Yt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new zi(t.width,t.height,t.widthSegments,t.heightSegments)}}var $S=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,qS=`#ifdef USE_ALPHAHASH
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
#endif`,KS=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,ZS=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,JS=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,QS=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,jS=`#ifdef USE_AOMAP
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
#endif`,ty=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,ey=`#ifdef USE_BATCHING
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
#endif`,ny=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,iy=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,oy=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,sy=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,ry=`#ifdef USE_IRIDESCENCE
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
#endif`,ay=`#ifdef USE_BUMPMAP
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
#endif`,cy=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,ly=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,uy=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,hy=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,fy=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,dy=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,py=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,my=`#if defined( USE_COLOR_ALPHA )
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
#endif`,gy=`#define PI 3.141592653589793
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
} // validated`,_y=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,My=`vec3 transformedNormal = objectNormal;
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
#endif`,xy=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,vy=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Sy=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,yy=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Ey="gl_FragColor = linearToOutputTexel( gl_FragColor );",wy=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Ty=`#ifdef USE_ENVMAP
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
#endif`,Ay=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,by=`#ifdef USE_ENVMAP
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
#endif`,Ry=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Cy=`#ifdef USE_ENVMAP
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
#endif`,Py=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Iy=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Ly=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Dy=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Ny=`#ifdef USE_GRADIENTMAP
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
}`,Oy=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Uy=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Fy=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,By=`uniform bool receiveShadow;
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
#endif`,ky=`#ifdef USE_ENVMAP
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
#endif`,Hy=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,zy=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Gy=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Wy=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Vy=`PhysicalMaterial material;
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
#endif`,Xy=`struct PhysicalMaterial {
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
}`,Yy=`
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
#endif`,$y=`#if defined( RE_IndirectDiffuse )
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
#endif`,qy=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Ky=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Zy=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Jy=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Qy=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,jy=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,tE=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,eE=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,nE=`#if defined( USE_POINTS_UV )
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
#endif`,iE=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,oE=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,sE=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,rE=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,aE=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,cE=`#ifdef USE_MORPHTARGETS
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
#endif`,lE=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,uE=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,hE=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,fE=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,dE=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,pE=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,mE=`#ifdef USE_NORMALMAP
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
#endif`,gE=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,_E=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,ME=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,xE=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,vE=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,SE=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,yE=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,EE=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,wE=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,TE=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,AE=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,bE=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,RE=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,CE=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,PE=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,IE=`float getShadowMask() {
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
}`,LE=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,DE=`#ifdef USE_SKINNING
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
#endif`,NE=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,OE=`#ifdef USE_SKINNING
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
#endif`,UE=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,FE=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,BE=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,kE=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,HE=`#ifdef USE_TRANSMISSION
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
#endif`,zE=`#ifdef USE_TRANSMISSION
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
#endif`,GE=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,WE=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,VE=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,XE=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const YE=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,$E=`uniform sampler2D t2D;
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
}`,qE=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,KE=`#ifdef ENVMAP_TYPE_CUBE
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
}`,ZE=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,JE=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,QE=`#include <common>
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
}`,jE=`#if DEPTH_PACKING == 3200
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
}`,tw=`#define DISTANCE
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
}`,ew=`#define DISTANCE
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
}`,nw=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,iw=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ow=`uniform float scale;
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
}`,sw=`uniform vec3 diffuse;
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
}`,rw=`#include <common>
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
}`,aw=`uniform vec3 diffuse;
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
}`,cw=`#define LAMBERT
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
}`,lw=`#define LAMBERT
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
}`,uw=`#define MATCAP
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
}`,hw=`#define MATCAP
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
}`,fw=`#define NORMAL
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
}`,dw=`#define NORMAL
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
}`,pw=`#define PHONG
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
}`,mw=`#define PHONG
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
}`,gw=`#define STANDARD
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
}`,_w=`#define STANDARD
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
}`,Mw=`#define TOON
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
}`,xw=`#define TOON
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
}`,vw=`uniform float size;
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
}`,Sw=`uniform vec3 diffuse;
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
}`,yw=`#include <common>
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
}`,Ew=`uniform vec3 color;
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
}`,ww=`uniform float rotation;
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
}`,Tw=`uniform vec3 diffuse;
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
}`,Gt={alphahash_fragment:$S,alphahash_pars_fragment:qS,alphamap_fragment:KS,alphamap_pars_fragment:ZS,alphatest_fragment:JS,alphatest_pars_fragment:QS,aomap_fragment:jS,aomap_pars_fragment:ty,batching_pars_vertex:ey,batching_vertex:ny,begin_vertex:iy,beginnormal_vertex:oy,bsdfs:sy,iridescence_fragment:ry,bumpmap_pars_fragment:ay,clipping_planes_fragment:cy,clipping_planes_pars_fragment:ly,clipping_planes_pars_vertex:uy,clipping_planes_vertex:hy,color_fragment:fy,color_pars_fragment:dy,color_pars_vertex:py,color_vertex:my,common:gy,cube_uv_reflection_fragment:_y,defaultnormal_vertex:My,displacementmap_pars_vertex:xy,displacementmap_vertex:vy,emissivemap_fragment:Sy,emissivemap_pars_fragment:yy,colorspace_fragment:Ey,colorspace_pars_fragment:wy,envmap_fragment:Ty,envmap_common_pars_fragment:Ay,envmap_pars_fragment:by,envmap_pars_vertex:Ry,envmap_physical_pars_fragment:ky,envmap_vertex:Cy,fog_vertex:Py,fog_pars_vertex:Iy,fog_fragment:Ly,fog_pars_fragment:Dy,gradientmap_pars_fragment:Ny,lightmap_pars_fragment:Oy,lights_lambert_fragment:Uy,lights_lambert_pars_fragment:Fy,lights_pars_begin:By,lights_toon_fragment:Hy,lights_toon_pars_fragment:zy,lights_phong_fragment:Gy,lights_phong_pars_fragment:Wy,lights_physical_fragment:Vy,lights_physical_pars_fragment:Xy,lights_fragment_begin:Yy,lights_fragment_maps:$y,lights_fragment_end:qy,logdepthbuf_fragment:Ky,logdepthbuf_pars_fragment:Zy,logdepthbuf_pars_vertex:Jy,logdepthbuf_vertex:Qy,map_fragment:jy,map_pars_fragment:tE,map_particle_fragment:eE,map_particle_pars_fragment:nE,metalnessmap_fragment:iE,metalnessmap_pars_fragment:oE,morphinstance_vertex:sE,morphcolor_vertex:rE,morphnormal_vertex:aE,morphtarget_pars_vertex:cE,morphtarget_vertex:lE,normal_fragment_begin:uE,normal_fragment_maps:hE,normal_pars_fragment:fE,normal_pars_vertex:dE,normal_vertex:pE,normalmap_pars_fragment:mE,clearcoat_normal_fragment_begin:gE,clearcoat_normal_fragment_maps:_E,clearcoat_pars_fragment:ME,iridescence_pars_fragment:xE,opaque_fragment:vE,packing:SE,premultiplied_alpha_fragment:yE,project_vertex:EE,dithering_fragment:wE,dithering_pars_fragment:TE,roughnessmap_fragment:AE,roughnessmap_pars_fragment:bE,shadowmap_pars_fragment:RE,shadowmap_pars_vertex:CE,shadowmap_vertex:PE,shadowmask_pars_fragment:IE,skinbase_vertex:LE,skinning_pars_vertex:DE,skinning_vertex:NE,skinnormal_vertex:OE,specularmap_fragment:UE,specularmap_pars_fragment:FE,tonemapping_fragment:BE,tonemapping_pars_fragment:kE,transmission_fragment:HE,transmission_pars_fragment:zE,uv_pars_fragment:GE,uv_pars_vertex:WE,uv_vertex:VE,worldpos_vertex:XE,background_vert:YE,background_frag:$E,backgroundCube_vert:qE,backgroundCube_frag:KE,cube_vert:ZE,cube_frag:JE,depth_vert:QE,depth_frag:jE,distanceRGBA_vert:tw,distanceRGBA_frag:ew,equirect_vert:nw,equirect_frag:iw,linedashed_vert:ow,linedashed_frag:sw,meshbasic_vert:rw,meshbasic_frag:aw,meshlambert_vert:cw,meshlambert_frag:lw,meshmatcap_vert:uw,meshmatcap_frag:hw,meshnormal_vert:fw,meshnormal_frag:dw,meshphong_vert:pw,meshphong_frag:mw,meshphysical_vert:gw,meshphysical_frag:_w,meshtoon_vert:Mw,meshtoon_frag:xw,points_vert:vw,points_frag:Sw,shadow_vert:yw,shadow_frag:Ew,sprite_vert:ww,sprite_frag:Tw},it={common:{diffuse:{value:new ft(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new kt},alphaMap:{value:null},alphaMapTransform:{value:new kt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new kt}},envmap:{envMap:{value:null},envMapRotation:{value:new kt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new kt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new kt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new kt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new kt},normalScale:{value:new Et(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new kt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new kt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new kt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new kt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new ft(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new ft(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new kt},alphaTest:{value:0},uvTransform:{value:new kt}},sprite:{diffuse:{value:new ft(16777215)},opacity:{value:1},center:{value:new Et(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new kt},alphaMap:{value:null},alphaMapTransform:{value:new kt},alphaTest:{value:0}}},Nn={basic:{uniforms:He([it.common,it.specularmap,it.envmap,it.aomap,it.lightmap,it.fog]),vertexShader:Gt.meshbasic_vert,fragmentShader:Gt.meshbasic_frag},lambert:{uniforms:He([it.common,it.specularmap,it.envmap,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.fog,it.lights,{emissive:{value:new ft(0)}}]),vertexShader:Gt.meshlambert_vert,fragmentShader:Gt.meshlambert_frag},phong:{uniforms:He([it.common,it.specularmap,it.envmap,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.fog,it.lights,{emissive:{value:new ft(0)},specular:{value:new ft(1118481)},shininess:{value:30}}]),vertexShader:Gt.meshphong_vert,fragmentShader:Gt.meshphong_frag},standard:{uniforms:He([it.common,it.envmap,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.roughnessmap,it.metalnessmap,it.fog,it.lights,{emissive:{value:new ft(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Gt.meshphysical_vert,fragmentShader:Gt.meshphysical_frag},toon:{uniforms:He([it.common,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.gradientmap,it.fog,it.lights,{emissive:{value:new ft(0)}}]),vertexShader:Gt.meshtoon_vert,fragmentShader:Gt.meshtoon_frag},matcap:{uniforms:He([it.common,it.bumpmap,it.normalmap,it.displacementmap,it.fog,{matcap:{value:null}}]),vertexShader:Gt.meshmatcap_vert,fragmentShader:Gt.meshmatcap_frag},points:{uniforms:He([it.points,it.fog]),vertexShader:Gt.points_vert,fragmentShader:Gt.points_frag},dashed:{uniforms:He([it.common,it.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Gt.linedashed_vert,fragmentShader:Gt.linedashed_frag},depth:{uniforms:He([it.common,it.displacementmap]),vertexShader:Gt.depth_vert,fragmentShader:Gt.depth_frag},normal:{uniforms:He([it.common,it.bumpmap,it.normalmap,it.displacementmap,{opacity:{value:1}}]),vertexShader:Gt.meshnormal_vert,fragmentShader:Gt.meshnormal_frag},sprite:{uniforms:He([it.sprite,it.fog]),vertexShader:Gt.sprite_vert,fragmentShader:Gt.sprite_frag},background:{uniforms:{uvTransform:{value:new kt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Gt.background_vert,fragmentShader:Gt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new kt}},vertexShader:Gt.backgroundCube_vert,fragmentShader:Gt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Gt.cube_vert,fragmentShader:Gt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Gt.equirect_vert,fragmentShader:Gt.equirect_frag},distanceRGBA:{uniforms:He([it.common,it.displacementmap,{referencePosition:{value:new N},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Gt.distanceRGBA_vert,fragmentShader:Gt.distanceRGBA_frag},shadow:{uniforms:He([it.lights,it.fog,{color:{value:new ft(0)},opacity:{value:1}}]),vertexShader:Gt.shadow_vert,fragmentShader:Gt.shadow_frag}};Nn.physical={uniforms:He([Nn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new kt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new kt},clearcoatNormalScale:{value:new Et(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new kt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new kt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new kt},sheen:{value:0},sheenColor:{value:new ft(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new kt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new kt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new kt},transmissionSamplerSize:{value:new Et},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new kt},attenuationDistance:{value:0},attenuationColor:{value:new ft(0)},specularColor:{value:new ft(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new kt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new kt},anisotropyVector:{value:new Et},anisotropyMap:{value:null},anisotropyMapTransform:{value:new kt}}]),vertexShader:Gt.meshphysical_vert,fragmentShader:Gt.meshphysical_frag};const aa={r:0,b:0,g:0},qi=new Pn,Aw=new Zt;function bw(e,t,n,i,o,s,r){const a=new ft(0);let c=s===!0?0:1,l,u,h=null,f=0,d=null;function p(v){let x=v.isScene===!0?v.background:null;return x&&x.isTexture&&(x=(v.backgroundBlurriness>0?n:t).get(x)),x}function g(v){let x=!1;const M=p(v);M===null?_(a,c):M&&M.isColor&&(_(M,1),x=!0);const b=e.xr.getEnvironmentBlendMode();b==="additive"?i.buffers.color.setClear(0,0,0,1,r):b==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,r),(e.autoClear||x)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function m(v,x){const M=p(x);M&&(M.isCubeTexture||M.mapping===kc)?(u===void 0&&(u=new Nt(new _o(1,1,1),new In({name:"BackgroundCubeMaterial",uniforms:ps(Nn.backgroundCube.uniforms),vertexShader:Nn.backgroundCube.vertexShader,fragmentShader:Nn.backgroundCube.fragmentShader,side:We,depthTest:!1,depthWrite:!1,fog:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(b,w,A){this.matrixWorld.copyPosition(A.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),o.update(u)),qi.copy(x.backgroundRotation),qi.x*=-1,qi.y*=-1,qi.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(qi.y*=-1,qi.z*=-1),u.material.uniforms.envMap.value=M,u.material.uniforms.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=x.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(Aw.makeRotationFromEuler(qi)),u.material.toneMapped=qt.getTransfer(M.colorSpace)!==re,(h!==M||f!==M.version||d!==e.toneMapping)&&(u.material.needsUpdate=!0,h=M,f=M.version,d=e.toneMapping),u.layers.enableAll(),v.unshift(u,u.geometry,u.material,0,0,null)):M&&M.isTexture&&(l===void 0&&(l=new Nt(new zi(2,2),new In({name:"BackgroundMaterial",uniforms:ps(Nn.background.uniforms),vertexShader:Nn.background.vertexShader,fragmentShader:Nn.background.fragmentShader,side:Ui,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),o.update(l)),l.material.uniforms.t2D.value=M,l.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,l.material.toneMapped=qt.getTransfer(M.colorSpace)!==re,M.matrixAutoUpdate===!0&&M.updateMatrix(),l.material.uniforms.uvTransform.value.copy(M.matrix),(h!==M||f!==M.version||d!==e.toneMapping)&&(l.material.needsUpdate=!0,h=M,f=M.version,d=e.toneMapping),l.layers.enableAll(),v.unshift(l,l.geometry,l.material,0,0,null))}function _(v,x){v.getRGB(aa,S_(e)),i.buffers.color.setClear(aa.r,aa.g,aa.b,x,r)}return{getClearColor:function(){return a},setClearColor:function(v,x=1){a.set(v),c=x,_(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(v){c=v,_(a,c)},render:g,addToRenderList:m}}function Rw(e,t){const n=e.getParameter(e.MAX_VERTEX_ATTRIBS),i={},o=f(null);let s=o,r=!1;function a(S,P,L,D,B){let V=!1;const H=h(D,L,P);s!==H&&(s=H,l(s.object)),V=d(S,D,L,B),V&&p(S,D,L,B),B!==null&&t.update(B,e.ELEMENT_ARRAY_BUFFER),(V||r)&&(r=!1,M(S,P,L,D),B!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(B).buffer))}function c(){return e.createVertexArray()}function l(S){return e.bindVertexArray(S)}function u(S){return e.deleteVertexArray(S)}function h(S,P,L){const D=L.wireframe===!0;let B=i[S.id];B===void 0&&(B={},i[S.id]=B);let V=B[P.id];V===void 0&&(V={},B[P.id]=V);let H=V[D];return H===void 0&&(H=f(c()),V[D]=H),H}function f(S){const P=[],L=[],D=[];for(let B=0;B<n;B++)P[B]=0,L[B]=0,D[B]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:P,enabledAttributes:L,attributeDivisors:D,object:S,attributes:{},index:null}}function d(S,P,L,D){const B=s.attributes,V=P.attributes;let H=0;const Y=L.getAttributes();for(const k in Y)if(Y[k].location>=0){const ot=B[k];let at=V[k];if(at===void 0&&(k==="instanceMatrix"&&S.instanceMatrix&&(at=S.instanceMatrix),k==="instanceColor"&&S.instanceColor&&(at=S.instanceColor)),ot===void 0||ot.attribute!==at||at&&ot.data!==at.data)return!0;H++}return s.attributesNum!==H||s.index!==D}function p(S,P,L,D){const B={},V=P.attributes;let H=0;const Y=L.getAttributes();for(const k in Y)if(Y[k].location>=0){let ot=V[k];ot===void 0&&(k==="instanceMatrix"&&S.instanceMatrix&&(ot=S.instanceMatrix),k==="instanceColor"&&S.instanceColor&&(ot=S.instanceColor));const at={};at.attribute=ot,ot&&ot.data&&(at.data=ot.data),B[k]=at,H++}s.attributes=B,s.attributesNum=H,s.index=D}function g(){const S=s.newAttributes;for(let P=0,L=S.length;P<L;P++)S[P]=0}function m(S){_(S,0)}function _(S,P){const L=s.newAttributes,D=s.enabledAttributes,B=s.attributeDivisors;L[S]=1,D[S]===0&&(e.enableVertexAttribArray(S),D[S]=1),B[S]!==P&&(e.vertexAttribDivisor(S,P),B[S]=P)}function v(){const S=s.newAttributes,P=s.enabledAttributes;for(let L=0,D=P.length;L<D;L++)P[L]!==S[L]&&(e.disableVertexAttribArray(L),P[L]=0)}function x(S,P,L,D,B,V,H){H===!0?e.vertexAttribIPointer(S,P,L,B,V):e.vertexAttribPointer(S,P,L,D,B,V)}function M(S,P,L,D){g();const B=D.attributes,V=L.getAttributes(),H=P.defaultAttributeValues;for(const Y in V){const k=V[Y];if(k.location>=0){let j=B[Y];if(j===void 0&&(Y==="instanceMatrix"&&S.instanceMatrix&&(j=S.instanceMatrix),Y==="instanceColor"&&S.instanceColor&&(j=S.instanceColor)),j!==void 0){const ot=j.normalized,at=j.itemSize,wt=t.get(j);if(wt===void 0)continue;const At=wt.buffer,X=wt.type,K=wt.bytesPerElement,ct=X===e.INT||X===e.UNSIGNED_INT||j.gpuType===lf;if(j.isInterleavedBufferAttribute){const nt=j.data,xt=nt.stride,bt=j.offset;if(nt.isInstancedInterleavedBuffer){for(let Lt=0;Lt<k.locationSize;Lt++)_(k.location+Lt,nt.meshPerAttribute);S.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=nt.meshPerAttribute*nt.count)}else for(let Lt=0;Lt<k.locationSize;Lt++)m(k.location+Lt);e.bindBuffer(e.ARRAY_BUFFER,At);for(let Lt=0;Lt<k.locationSize;Lt++)x(k.location+Lt,at/k.locationSize,X,ot,xt*K,(bt+at/k.locationSize*Lt)*K,ct)}else{if(j.isInstancedBufferAttribute){for(let nt=0;nt<k.locationSize;nt++)_(k.location+nt,j.meshPerAttribute);S.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=j.meshPerAttribute*j.count)}else for(let nt=0;nt<k.locationSize;nt++)m(k.location+nt);e.bindBuffer(e.ARRAY_BUFFER,At);for(let nt=0;nt<k.locationSize;nt++)x(k.location+nt,at/k.locationSize,X,ot,at*K,at/k.locationSize*nt*K,ct)}}else if(H!==void 0){const ot=H[Y];if(ot!==void 0)switch(ot.length){case 2:e.vertexAttrib2fv(k.location,ot);break;case 3:e.vertexAttrib3fv(k.location,ot);break;case 4:e.vertexAttrib4fv(k.location,ot);break;default:e.vertexAttrib1fv(k.location,ot)}}}}v()}function b(){C();for(const S in i){const P=i[S];for(const L in P){const D=P[L];for(const B in D)u(D[B].object),delete D[B];delete P[L]}delete i[S]}}function w(S){if(i[S.id]===void 0)return;const P=i[S.id];for(const L in P){const D=P[L];for(const B in D)u(D[B].object),delete D[B];delete P[L]}delete i[S.id]}function A(S){for(const P in i){const L=i[P];if(L[S.id]===void 0)continue;const D=L[S.id];for(const B in D)u(D[B].object),delete D[B];delete L[S.id]}}function C(){y(),r=!0,s!==o&&(s=o,l(s.object))}function y(){o.geometry=null,o.program=null,o.wireframe=!1}return{setup:a,reset:C,resetDefaultState:y,dispose:b,releaseStatesOfGeometry:w,releaseStatesOfProgram:A,initAttributes:g,enableAttribute:m,disableUnusedAttributes:v}}function Cw(e,t,n){let i;function o(l){i=l}function s(l,u){e.drawArrays(i,l,u),n.update(u,i,1)}function r(l,u,h){h!==0&&(e.drawArraysInstanced(i,l,u,h),n.update(u,i,h))}function a(l,u,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,u,0,h);let d=0;for(let p=0;p<h;p++)d+=u[p];n.update(d,i,1)}function c(l,u,h,f){if(h===0)return;const d=t.get("WEBGL_multi_draw");if(d===null)for(let p=0;p<l.length;p++)r(l[p],u[p],f[p]);else{d.multiDrawArraysInstancedWEBGL(i,l,0,u,0,f,0,h);let p=0;for(let g=0;g<h;g++)p+=u[g]*f[g];n.update(p,i,1)}}this.setMode=o,this.render=s,this.renderInstances=r,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function Pw(e,t,n,i){let o;function s(){if(o!==void 0)return o;if(t.has("EXT_texture_filter_anisotropic")===!0){const A=t.get("EXT_texture_filter_anisotropic");o=e.getParameter(A.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else o=0;return o}function r(A){return!(A!==Fe&&i.convert(A)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(A){const C=A===Es&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(A!==Wn&&i.convert(A)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)&&A!==On&&!C)}function c(A){if(A==="highp"){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return"highp";A="mediump"}return A==="mediump"&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=n.precision!==void 0?n.precision:"highp";const u=c(l);u!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",u,"instead."),l=u);const h=n.logarithmicDepthBuffer===!0,f=n.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),d=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),p=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),g=e.getParameter(e.MAX_TEXTURE_SIZE),m=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),x=e.getParameter(e.MAX_VARYING_VECTORS),M=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),b=p>0,w=e.getParameter(e.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:s,getMaxPrecision:c,textureFormatReadable:r,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:h,reverseDepthBuffer:f,maxTextures:d,maxVertexTextures:p,maxTextureSize:g,maxCubemapSize:m,maxAttributes:_,maxVertexUniforms:v,maxVaryings:x,maxFragmentUniforms:M,vertexTextures:b,maxSamples:w}}function Iw(e){const t=this;let n=null,i=0,o=!1,s=!1;const r=new ji,a=new kt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(h,f){const d=h.length!==0||f||i!==0||o;return o=f,i=h.length,d},this.beginShadows=function(){s=!0,u(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(h,f){n=u(h,f,0)},this.setState=function(h,f,d){const p=h.clippingPlanes,g=h.clipIntersection,m=h.clipShadows,_=e.get(h);if(!o||p===null||p.length===0||s&&!m)s?u(null):l();else{const v=s?0:i,x=v*4;let M=_.clippingState||null;c.value=M,M=u(p,f,x,d);for(let b=0;b!==x;++b)M[b]=n[b];_.clippingState=M,this.numIntersection=g?this.numPlanes:0,this.numPlanes+=v}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function u(h,f,d,p){const g=h!==null?h.length:0;let m=null;if(g!==0){if(m=c.value,p!==!0||m===null){const _=d+g*4,v=f.matrixWorldInverse;a.getNormalMatrix(v),(m===null||m.length<_)&&(m=new Float32Array(_));for(let x=0,M=d;x!==g;++x,M+=4)r.copy(h[x]).applyMatrix4(v,a),r.normal.toArray(m,M),m[M+3]=r.constant}c.value=m,c.needsUpdate=!0}return t.numPlanes=g,t.numIntersection=0,m}}function Lw(e){let t=new WeakMap;function n(r,a){return a===Bu?r.mapping=us:a===ku&&(r.mapping=hs),r}function i(r){if(r&&r.isTexture){const a=r.mapping;if(a===Bu||a===ku)if(t.has(r)){const c=t.get(r).texture;return n(c,r.mapping)}else{const c=r.image;if(c&&c.height>0){const l=new WS(c.height);return l.fromEquirectangularTexture(e,r),t.set(r,l),r.addEventListener("dispose",o),n(l.texture,r.mapping)}else return null}}return r}function o(r){const a=r.target;a.removeEventListener("dispose",o);const c=t.get(a);c!==void 0&&(t.delete(a),c.dispose())}function s(){t=new WeakMap}return{get:i,dispose:s}}class vf extends y_{constructor(t=-1,n=1,i=1,o=-1,s=.1,r=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=n,this.top=i,this.bottom=o,this.near=s,this.far=r,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,n,i,o,s,r){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=o,this.view.width=s,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),n=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,o=(this.top+this.bottom)/2;let s=i-t,r=i+t,a=o+n,c=o-n;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=l*this.view.offsetX,r=s+l*this.view.width,a-=u*this.view.offsetY,c=a-u*this.view.height}this.projectionMatrix.makeOrthographic(s,r,a,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.zoom=this.zoom,n.object.left=this.left,n.object.right=this.right,n.object.top=this.top,n.object.bottom=this.bottom,n.object.near=this.near,n.object.far=this.far,this.view!==null&&(n.object.view=Object.assign({},this.view)),n}}const Ko=4,ip=[.125,.215,.35,.446,.526,.582],no=20,Ll=new vf,op=new ft;let Dl=null,Nl=0,Ol=0,Ul=!1;const to=(1+Math.sqrt(5))/2,Oo=1/to,sp=[new N(-to,Oo,0),new N(to,Oo,0),new N(-Oo,0,to),new N(Oo,0,to),new N(0,to,-Oo),new N(0,to,Oo),new N(-1,1,-1),new N(1,1,-1),new N(-1,1,1),new N(1,1,1)];class ph{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,n=0,i=.1,o=100){Dl=this._renderer.getRenderTarget(),Nl=this._renderer.getActiveCubeFace(),Ol=this._renderer.getActiveMipmapLevel(),Ul=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(t,i,o,s),n>0&&this._blur(s,0,0,n),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(t,n=null){return this._fromTexture(t,n)}fromCubemap(t,n=null){return this._fromTexture(t,n)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=cp(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=ap(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Dl,Nl,Ol),this._renderer.xr.enabled=Ul,t.scissorTest=!1,ca(t,0,0,t.width,t.height)}_fromTexture(t,n){t.mapping===us||t.mapping===hs?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Dl=this._renderer.getRenderTarget(),Nl=this._renderer.getActiveCubeFace(),Ol=this._renderer.getActiveMipmapLevel(),Ul=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const i=n||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),n=4*this._cubeSize,i={magFilter:xe,minFilter:xe,generateMipmaps:!1,type:Es,format:Fe,colorSpace:ws,depthBuffer:!1},o=rp(t,n,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==n){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=rp(t,n,i);const{_lodMax:s}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Dw(s)),this._blurMaterial=Nw(s,t,n)}return o}_compileMaterial(t){const n=new Nt(this._lodPlanes[0],t);this._renderer.compile(n,Ll)}_sceneToCubeUV(t,n,i,o){const a=new qe(90,1,n,i),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],u=this._renderer,h=u.autoClear,f=u.toneMapping;u.getClearColor(op),u.toneMapping=Di,u.autoClear=!1;const d=new Xe({name:"PMREM.Background",side:We,depthWrite:!1,depthTest:!1}),p=new Nt(new _o,d);let g=!1;const m=t.background;m?m.isColor&&(d.color.copy(m),t.background=null,g=!0):(d.color.copy(op),g=!0);for(let _=0;_<6;_++){const v=_%3;v===0?(a.up.set(0,c[_],0),a.lookAt(l[_],0,0)):v===1?(a.up.set(0,0,c[_]),a.lookAt(0,l[_],0)):(a.up.set(0,c[_],0),a.lookAt(0,0,l[_]));const x=this._cubeSize;ca(o,v*x,_>2?x:0,x,x),u.setRenderTarget(o),g&&u.render(p,a),u.render(t,a)}p.geometry.dispose(),p.material.dispose(),u.toneMapping=f,u.autoClear=h,t.background=m}_textureToCubeUV(t,n){const i=this._renderer,o=t.mapping===us||t.mapping===hs;o?(this._cubemapMaterial===null&&(this._cubemapMaterial=cp()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=ap());const s=o?this._cubemapMaterial:this._equirectMaterial,r=new Nt(this._lodPlanes[0],s),a=s.uniforms;a.envMap.value=t;const c=this._cubeSize;ca(n,0,0,3*c,2*c),i.setRenderTarget(n),i.render(r,Ll)}_applyPMREM(t){const n=this._renderer,i=n.autoClear;n.autoClear=!1;const o=this._lodPlanes.length;for(let s=1;s<o;s++){const r=Math.sqrt(this._sigmas[s]*this._sigmas[s]-this._sigmas[s-1]*this._sigmas[s-1]),a=sp[(o-s-1)%sp.length];this._blur(t,s-1,s,r,a)}n.autoClear=i}_blur(t,n,i,o,s){const r=this._pingPongRenderTarget;this._halfBlur(t,r,n,i,o,"latitudinal",s),this._halfBlur(r,t,i,i,o,"longitudinal",s)}_halfBlur(t,n,i,o,s,r,a){const c=this._renderer,l=this._blurMaterial;r!=="latitudinal"&&r!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const u=3,h=new Nt(this._lodPlanes[o],l),f=l.uniforms,d=this._sizeLods[i]-1,p=isFinite(s)?Math.PI/(2*d):2*Math.PI/(2*no-1),g=s/p,m=isFinite(s)?1+Math.floor(u*g):no;m>no&&console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${no}`);const _=[];let v=0;for(let A=0;A<no;++A){const C=A/g,y=Math.exp(-C*C/2);_.push(y),A===0?v+=y:A<m&&(v+=2*y)}for(let A=0;A<_.length;A++)_[A]=_[A]/v;f.envMap.value=t.texture,f.samples.value=m,f.weights.value=_,f.latitudinal.value=r==="latitudinal",a&&(f.poleAxis.value=a);const{_lodMax:x}=this;f.dTheta.value=p,f.mipInt.value=x-i;const M=this._sizeLods[o],b=3*M*(o>x-Ko?o-x+Ko:0),w=4*(this._cubeSize-M);ca(n,b,w,3*M,2*M),c.setRenderTarget(n),c.render(h,Ll)}}function Dw(e){const t=[],n=[],i=[];let o=e;const s=e-Ko+1+ip.length;for(let r=0;r<s;r++){const a=Math.pow(2,o);n.push(a);let c=1/a;r>e-Ko?c=ip[r-e+Ko-1]:r===0&&(c=0),i.push(c);const l=1/(a-2),u=-l,h=1+l,f=[u,u,h,u,h,h,u,u,h,h,u,h],d=6,p=6,g=3,m=2,_=1,v=new Float32Array(g*p*d),x=new Float32Array(m*p*d),M=new Float32Array(_*p*d);for(let w=0;w<d;w++){const A=w%3*2/3-1,C=w>2?0:-1,y=[A,C,0,A+2/3,C,0,A+2/3,C+1,0,A,C,0,A+2/3,C+1,0,A,C+1,0];v.set(y,g*p*w),x.set(f,m*p*w);const S=[w,w,w,w,w,w];M.set(S,_*p*w)}const b=new ce;b.setAttribute("position",new Ht(v,g)),b.setAttribute("uv",new Ht(x,m)),b.setAttribute("faceIndex",new Ht(M,_)),t.push(b),o>Ko&&o--}return{lodPlanes:t,sizeLods:n,sigmas:i}}function rp(e,t,n){const i=new Fi(e,t,n);return i.texture.mapping=kc,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function ca(e,t,n,i,o){e.viewport.set(t,n,i,o),e.scissor.set(t,n,i,o)}function Nw(e,t,n){const i=new Float32Array(no),o=new N(0,1,0);return new In({name:"SphericalGaussianBlur",defines:{n:no,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:o}},vertexShader:Sf(),fragmentShader:`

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
		`,blending:Li,depthTest:!1,depthWrite:!1})}function ap(){return new In({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Sf(),fragmentShader:`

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
		`,blending:Li,depthTest:!1,depthWrite:!1})}function cp(){return new In({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Sf(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Li,depthTest:!1,depthWrite:!1})}function Sf(){return`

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
	`}function Ow(e){let t=new WeakMap,n=null;function i(a){if(a&&a.isTexture){const c=a.mapping,l=c===Bu||c===ku,u=c===us||c===hs;if(l||u){let h=t.get(a);const f=h!==void 0?h.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==f)return n===null&&(n=new ph(e)),h=l?n.fromEquirectangular(a,h):n.fromCubemap(a,h),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),h.texture;if(h!==void 0)return h.texture;{const d=a.image;return l&&d&&d.height>0||u&&d&&o(d)?(n===null&&(n=new ph(e)),h=l?n.fromEquirectangular(a):n.fromCubemap(a),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),a.addEventListener("dispose",s),h.texture):null}}}return a}function o(a){let c=0;const l=6;for(let u=0;u<l;u++)a[u]!==void 0&&c++;return c===l}function s(a){const c=a.target;c.removeEventListener("dispose",s);const l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function r(){t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:r}}function Uw(e){const t={};function n(i){if(t[i]!==void 0)return t[i];let o;switch(i){case"WEBGL_depth_texture":o=e.getExtension("WEBGL_depth_texture")||e.getExtension("MOZ_WEBGL_depth_texture")||e.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":o=e.getExtension("EXT_texture_filter_anisotropic")||e.getExtension("MOZ_EXT_texture_filter_anisotropic")||e.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":o=e.getExtension("WEBGL_compressed_texture_s3tc")||e.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":o=e.getExtension("WEBGL_compressed_texture_pvrtc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:o=e.getExtension(i)}return t[i]=o,o}return{has:function(i){return n(i)!==null},init:function(){n("EXT_color_buffer_float"),n("WEBGL_clip_cull_distance"),n("OES_texture_float_linear"),n("EXT_color_buffer_half_float"),n("WEBGL_multisampled_render_to_texture"),n("WEBGL_render_shared_exponent")},get:function(i){const o=n(i);return o===null&&tr("THREE.WebGLRenderer: "+i+" extension not supported."),o}}}function Fw(e,t,n,i){const o={},s=new WeakMap;function r(h){const f=h.target;f.index!==null&&t.remove(f.index);for(const p in f.attributes)t.remove(f.attributes[p]);for(const p in f.morphAttributes){const g=f.morphAttributes[p];for(let m=0,_=g.length;m<_;m++)t.remove(g[m])}f.removeEventListener("dispose",r),delete o[f.id];const d=s.get(f);d&&(t.remove(d),s.delete(f)),i.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,n.memory.geometries--}function a(h,f){return o[f.id]===!0||(f.addEventListener("dispose",r),o[f.id]=!0,n.memory.geometries++),f}function c(h){const f=h.attributes;for(const p in f)t.update(f[p],e.ARRAY_BUFFER);const d=h.morphAttributes;for(const p in d){const g=d[p];for(let m=0,_=g.length;m<_;m++)t.update(g[m],e.ARRAY_BUFFER)}}function l(h){const f=[],d=h.index,p=h.attributes.position;let g=0;if(d!==null){const v=d.array;g=d.version;for(let x=0,M=v.length;x<M;x+=3){const b=v[x+0],w=v[x+1],A=v[x+2];f.push(b,w,w,A,A,b)}}else if(p!==void 0){const v=p.array;g=p.version;for(let x=0,M=v.length/3-1;x<M;x+=3){const b=x+0,w=x+1,A=x+2;f.push(b,w,w,A,A,b)}}else return;const m=new(m_(f)?v_:x_)(f,1);m.version=g;const _=s.get(h);_&&t.remove(_),s.set(h,m)}function u(h){const f=s.get(h);if(f){const d=h.index;d!==null&&f.version<d.version&&l(h)}else l(h);return s.get(h)}return{get:a,update:c,getWireframeAttribute:u}}function Bw(e,t,n){let i;function o(f){i=f}let s,r;function a(f){s=f.type,r=f.bytesPerElement}function c(f,d){e.drawElements(i,d,s,f*r),n.update(d,i,1)}function l(f,d,p){p!==0&&(e.drawElementsInstanced(i,d,s,f*r,p),n.update(d,i,p))}function u(f,d,p){if(p===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,d,0,s,f,0,p);let m=0;for(let _=0;_<p;_++)m+=d[_];n.update(m,i,1)}function h(f,d,p,g){if(p===0)return;const m=t.get("WEBGL_multi_draw");if(m===null)for(let _=0;_<f.length;_++)l(f[_]/r,d[_],g[_]);else{m.multiDrawElementsInstancedWEBGL(i,d,0,s,f,0,g,0,p);let _=0;for(let v=0;v<p;v++)_+=d[v]*g[v];n.update(_,i,1)}}this.setMode=o,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=u,this.renderMultiDrawInstances=h}function kw(e){const t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function i(s,r,a){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=a*(s/3);break;case e.LINES:n.lines+=a*(s/2);break;case e.LINE_STRIP:n.lines+=a*(s-1);break;case e.LINE_LOOP:n.lines+=a*s;break;case e.POINTS:n.points+=a*s;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",r);break}}function o(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:o,update:i}}function Hw(e,t,n){const i=new WeakMap,o=new oe;function s(r,a,c){const l=r.morphTargetInfluences,u=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,h=u!==void 0?u.length:0;let f=i.get(a);if(f===void 0||f.count!==h){let y=function(){A.dispose(),i.delete(a),a.removeEventListener("dispose",y)};f!==void 0&&f.texture.dispose();const d=a.morphAttributes.position!==void 0,p=a.morphAttributes.normal!==void 0,g=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],_=a.morphAttributes.normal||[],v=a.morphAttributes.color||[];let x=0;d===!0&&(x=1),p===!0&&(x=2),g===!0&&(x=3);let M=a.attributes.position.count*x,b=1;M>t.maxTextureSize&&(b=Math.ceil(M/t.maxTextureSize),M=t.maxTextureSize);const w=new Float32Array(M*b*4*h),A=new __(w,M,b,h);A.type=On,A.needsUpdate=!0;const C=x*4;for(let S=0;S<h;S++){const P=m[S],L=_[S],D=v[S],B=M*b*4*S;for(let V=0;V<P.count;V++){const H=V*C;d===!0&&(o.fromBufferAttribute(P,V),w[B+H+0]=o.x,w[B+H+1]=o.y,w[B+H+2]=o.z,w[B+H+3]=0),p===!0&&(o.fromBufferAttribute(L,V),w[B+H+4]=o.x,w[B+H+5]=o.y,w[B+H+6]=o.z,w[B+H+7]=0),g===!0&&(o.fromBufferAttribute(D,V),w[B+H+8]=o.x,w[B+H+9]=o.y,w[B+H+10]=o.z,w[B+H+11]=D.itemSize===4?o.w:1)}}f={count:h,texture:A,size:new Et(M,b)},i.set(a,f),a.addEventListener("dispose",y)}if(r.isInstancedMesh===!0&&r.morphTexture!==null)c.getUniforms().setValue(e,"morphTexture",r.morphTexture,n);else{let d=0;for(let g=0;g<l.length;g++)d+=l[g];const p=a.morphTargetsRelative?1:1-d;c.getUniforms().setValue(e,"morphTargetBaseInfluence",p),c.getUniforms().setValue(e,"morphTargetInfluences",l)}c.getUniforms().setValue(e,"morphTargetsTexture",f.texture,n),c.getUniforms().setValue(e,"morphTargetsTextureSize",f.size)}return{update:s}}function zw(e,t,n,i){let o=new WeakMap;function s(c){const l=i.render.frame,u=c.geometry,h=t.get(c,u);if(o.get(h)!==l&&(t.update(h),o.set(h,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),o.get(c)!==l&&(n.update(c.instanceMatrix,e.ARRAY_BUFFER),c.instanceColor!==null&&n.update(c.instanceColor,e.ARRAY_BUFFER),o.set(c,l))),c.isSkinnedMesh){const f=c.skeleton;o.get(f)!==l&&(f.update(),o.set(f,l))}return h}function r(){o=new WeakMap}function a(c){const l=c.target;l.removeEventListener("dispose",a),n.remove(l.instanceMatrix),l.instanceColor!==null&&n.remove(l.instanceColor)}return{update:s,dispose:r}}class T_ extends Pe{constructor(t,n,i,o,s,r,a,c,l,u=is){if(u!==is&&u!==ds)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&u===is&&(i=lo),i===void 0&&u===ds&&(i=fs),super(null,o,s,r,a,c,u,i,l),this.isDepthTexture=!0,this.image={width:t,height:n},this.magFilter=a!==void 0?a:Ve,this.minFilter=c!==void 0?c:Ve,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){const n=super.toJSON(t);return this.compareFunction!==null&&(n.compareFunction=this.compareFunction),n}}const A_=new Pe,lp=new T_(1,1),b_=new __,R_=new bS,C_=new E_,up=[],hp=[],fp=new Float32Array(16),dp=new Float32Array(9),pp=new Float32Array(4);function As(e,t,n){const i=e[0];if(i<=0||i>0)return e;const o=t*n;let s=up[o];if(s===void 0&&(s=new Float32Array(o),up[o]=s),t!==0){i.toArray(s,0);for(let r=1,a=0;r!==t;++r)a+=n,e[r].toArray(s,a)}return s}function Ae(e,t){if(e.length!==t.length)return!1;for(let n=0,i=e.length;n<i;n++)if(e[n]!==t[n])return!1;return!0}function be(e,t){for(let n=0,i=t.length;n<i;n++)e[n]=t[n]}function Gc(e,t){let n=hp[t];n===void 0&&(n=new Int32Array(t),hp[t]=n);for(let i=0;i!==t;++i)n[i]=e.allocateTextureUnit();return n}function Gw(e,t){const n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function Ww(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ae(n,t))return;e.uniform2fv(this.addr,t),be(n,t)}}function Vw(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(Ae(n,t))return;e.uniform3fv(this.addr,t),be(n,t)}}function Xw(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ae(n,t))return;e.uniform4fv(this.addr,t),be(n,t)}}function Yw(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ae(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),be(n,t)}else{if(Ae(n,i))return;pp.set(i),e.uniformMatrix2fv(this.addr,!1,pp),be(n,i)}}function $w(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ae(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),be(n,t)}else{if(Ae(n,i))return;dp.set(i),e.uniformMatrix3fv(this.addr,!1,dp),be(n,i)}}function qw(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ae(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),be(n,t)}else{if(Ae(n,i))return;fp.set(i),e.uniformMatrix4fv(this.addr,!1,fp),be(n,i)}}function Kw(e,t){const n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function Zw(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ae(n,t))return;e.uniform2iv(this.addr,t),be(n,t)}}function Jw(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ae(n,t))return;e.uniform3iv(this.addr,t),be(n,t)}}function Qw(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ae(n,t))return;e.uniform4iv(this.addr,t),be(n,t)}}function jw(e,t){const n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function tT(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ae(n,t))return;e.uniform2uiv(this.addr,t),be(n,t)}}function eT(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ae(n,t))return;e.uniform3uiv(this.addr,t),be(n,t)}}function nT(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ae(n,t))return;e.uniform4uiv(this.addr,t),be(n,t)}}function iT(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o);let s;this.type===e.SAMPLER_2D_SHADOW?(lp.compareFunction=p_,s=lp):s=A_,n.setTexture2D(t||s,o)}function oT(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTexture3D(t||R_,o)}function sT(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTextureCube(t||C_,o)}function rT(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTexture2DArray(t||b_,o)}function aT(e){switch(e){case 5126:return Gw;case 35664:return Ww;case 35665:return Vw;case 35666:return Xw;case 35674:return Yw;case 35675:return $w;case 35676:return qw;case 5124:case 35670:return Kw;case 35667:case 35671:return Zw;case 35668:case 35672:return Jw;case 35669:case 35673:return Qw;case 5125:return jw;case 36294:return tT;case 36295:return eT;case 36296:return nT;case 35678:case 36198:case 36298:case 36306:case 35682:return iT;case 35679:case 36299:case 36307:return oT;case 35680:case 36300:case 36308:case 36293:return sT;case 36289:case 36303:case 36311:case 36292:return rT}}function cT(e,t){e.uniform1fv(this.addr,t)}function lT(e,t){const n=As(t,this.size,2);e.uniform2fv(this.addr,n)}function uT(e,t){const n=As(t,this.size,3);e.uniform3fv(this.addr,n)}function hT(e,t){const n=As(t,this.size,4);e.uniform4fv(this.addr,n)}function fT(e,t){const n=As(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function dT(e,t){const n=As(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function pT(e,t){const n=As(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function mT(e,t){e.uniform1iv(this.addr,t)}function gT(e,t){e.uniform2iv(this.addr,t)}function _T(e,t){e.uniform3iv(this.addr,t)}function MT(e,t){e.uniform4iv(this.addr,t)}function xT(e,t){e.uniform1uiv(this.addr,t)}function vT(e,t){e.uniform2uiv(this.addr,t)}function ST(e,t){e.uniform3uiv(this.addr,t)}function yT(e,t){e.uniform4uiv(this.addr,t)}function ET(e,t,n){const i=this.cache,o=t.length,s=Gc(n,o);Ae(i,s)||(e.uniform1iv(this.addr,s),be(i,s));for(let r=0;r!==o;++r)n.setTexture2D(t[r]||A_,s[r])}function wT(e,t,n){const i=this.cache,o=t.length,s=Gc(n,o);Ae(i,s)||(e.uniform1iv(this.addr,s),be(i,s));for(let r=0;r!==o;++r)n.setTexture3D(t[r]||R_,s[r])}function TT(e,t,n){const i=this.cache,o=t.length,s=Gc(n,o);Ae(i,s)||(e.uniform1iv(this.addr,s),be(i,s));for(let r=0;r!==o;++r)n.setTextureCube(t[r]||C_,s[r])}function AT(e,t,n){const i=this.cache,o=t.length,s=Gc(n,o);Ae(i,s)||(e.uniform1iv(this.addr,s),be(i,s));for(let r=0;r!==o;++r)n.setTexture2DArray(t[r]||b_,s[r])}function bT(e){switch(e){case 5126:return cT;case 35664:return lT;case 35665:return uT;case 35666:return hT;case 35674:return fT;case 35675:return dT;case 35676:return pT;case 5124:case 35670:return mT;case 35667:case 35671:return gT;case 35668:case 35672:return _T;case 35669:case 35673:return MT;case 5125:return xT;case 36294:return vT;case 36295:return ST;case 36296:return yT;case 35678:case 36198:case 36298:case 36306:case 35682:return ET;case 35679:case 36299:case 36307:return wT;case 35680:case 36300:case 36308:case 36293:return TT;case 36289:case 36303:case 36311:case 36292:return AT}}class RT{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.setValue=aT(n.type)}}class CT{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.size=n.size,this.setValue=bT(n.type)}}class PT{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,n,i){const o=this.seq;for(let s=0,r=o.length;s!==r;++s){const a=o[s];a.setValue(t,n[a.id],i)}}}const Fl=/(\w+)(\])?(\[|\.)?/g;function mp(e,t){e.seq.push(t),e.map[t.id]=t}function IT(e,t,n){const i=e.name,o=i.length;for(Fl.lastIndex=0;;){const s=Fl.exec(i),r=Fl.lastIndex;let a=s[1];const c=s[2]==="]",l=s[3];if(c&&(a=a|0),l===void 0||l==="["&&r+2===o){mp(n,l===void 0?new RT(a,e,t):new CT(a,e,t));break}else{let h=n.map[a];h===void 0&&(h=new PT(a),mp(n,h)),n=h}}}class Xa{constructor(t,n){this.seq=[],this.map={};const i=t.getProgramParameter(n,t.ACTIVE_UNIFORMS);for(let o=0;o<i;++o){const s=t.getActiveUniform(n,o),r=t.getUniformLocation(n,s.name);IT(s,r,this)}}setValue(t,n,i,o){const s=this.map[n];s!==void 0&&s.setValue(t,i,o)}setOptional(t,n,i){const o=n[i];o!==void 0&&this.setValue(t,i,o)}static upload(t,n,i,o){for(let s=0,r=n.length;s!==r;++s){const a=n[s],c=i[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,o)}}static seqWithValue(t,n){const i=[];for(let o=0,s=t.length;o!==s;++o){const r=t[o];r.id in n&&i.push(r)}return i}}function gp(e,t,n){const i=e.createShader(t);return e.shaderSource(i,n),e.compileShader(i),i}const LT=37297;let DT=0;function NT(e,t){const n=e.split(`
`),i=[],o=Math.max(t-6,0),s=Math.min(t+6,n.length);for(let r=o;r<s;r++){const a=r+1;i.push(`${a===t?">":" "} ${a}: ${n[r]}`)}return i.join(`
`)}const _p=new kt;function OT(e){qt._getMatrix(_p,qt.workingColorSpace,e);const t=`mat3( ${_p.elements.map(n=>n.toFixed(4))} )`;switch(qt.getTransfer(e)){case Hc:return[t,"LinearTransferOETF"];case re:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",e),[t,"LinearTransferOETF"]}}function Mp(e,t,n){const i=e.getShaderParameter(t,e.COMPILE_STATUS),o=e.getShaderInfoLog(t).trim();if(i&&o==="")return"";const s=/ERROR: 0:(\d+)/.exec(o);if(s){const r=parseInt(s[1]);return n.toUpperCase()+`

`+o+`

`+NT(e.getShaderSource(t),r)}else return o}function UT(e,t){const n=OT(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,"}"].join(`
`)}function FT(e,t){let n;switch(t){case Bv:n="Linear";break;case kv:n="Reinhard";break;case Hv:n="Cineon";break;case i_:n="ACESFilmic";break;case Gv:n="AgX";break;case Wv:n="Neutral";break;case zv:n="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),n="Linear"}return"vec3 "+e+"( vec3 color ) { return "+n+"ToneMapping( color ); }"}const la=new N;function BT(){qt.getLuminanceCoefficients(la);const e=la.x.toFixed(4),t=la.y.toFixed(4),n=la.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${e}, ${t}, ${n} );`,"	return dot( weights, rgb );","}"].join(`
`)}function kT(e){return[e.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",e.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(er).join(`
`)}function HT(e){const t=[];for(const n in e){const i=e[n];i!==!1&&t.push("#define "+n+" "+i)}return t.join(`
`)}function zT(e,t){const n={},i=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let o=0;o<i;o++){const s=e.getActiveAttrib(t,o),r=s.name;let a=1;s.type===e.FLOAT_MAT2&&(a=2),s.type===e.FLOAT_MAT3&&(a=3),s.type===e.FLOAT_MAT4&&(a=4),n[r]={type:s.type,location:e.getAttribLocation(t,r),locationSize:a}}return n}function er(e){return e!==""}function xp(e,t){const n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function vp(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const GT=/^[ \t]*#include +<([\w\d./]+)>/gm;function mh(e){return e.replace(GT,VT)}const WT=new Map;function VT(e,t){let n=Gt[t];if(n===void 0){const i=WT.get(t);if(i!==void 0)n=Gt[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return mh(n)}const XT=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Sp(e){return e.replace(XT,YT)}function YT(e,t,n,i){let o="";for(let s=parseInt(t);s<parseInt(n);s++)o+=i.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return o}function yp(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision==="highp"?t+=`
#define HIGH_PRECISION`:e.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:e.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function $T(e){let t="SHADOWMAP_TYPE_BASIC";return e.shadowMapType===n_?t="SHADOWMAP_TYPE_PCF":e.shadowMapType===_v?t="SHADOWMAP_TYPE_PCF_SOFT":e.shadowMapType===ti&&(t="SHADOWMAP_TYPE_VSM"),t}function qT(e){let t="ENVMAP_TYPE_CUBE";if(e.envMap)switch(e.envMapMode){case us:case hs:t="ENVMAP_TYPE_CUBE";break;case kc:t="ENVMAP_TYPE_CUBE_UV";break}return t}function KT(e){let t="ENVMAP_MODE_REFLECTION";if(e.envMap)switch(e.envMapMode){case hs:t="ENVMAP_MODE_REFRACTION";break}return t}function ZT(e){let t="ENVMAP_BLENDING_NONE";if(e.envMap)switch(e.combine){case cf:t="ENVMAP_BLENDING_MULTIPLY";break;case Uv:t="ENVMAP_BLENDING_MIX";break;case Fv:t="ENVMAP_BLENDING_ADD";break}return t}function JT(e){const t=e.envMapCubeUVHeight;if(t===null)return null;const n=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,n),112)),texelHeight:i,maxMip:n}}function QT(e,t,n,i){const o=e.getContext(),s=n.defines;let r=n.vertexShader,a=n.fragmentShader;const c=$T(n),l=qT(n),u=KT(n),h=ZT(n),f=JT(n),d=kT(n),p=HT(s),g=o.createProgram();let m,_,v=n.glslVersion?"#version "+n.glslVersion+`
`:"";n.isRawShaderMaterial?(m=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p].filter(er).join(`
`),m.length>0&&(m+=`
`),_=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p].filter(er).join(`
`),_.length>0&&(_+=`
`)):(m=[yp(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p,n.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",n.batching?"#define USE_BATCHING":"",n.batchingColor?"#define USE_BATCHING_COLOR":"",n.instancing?"#define USE_INSTANCING":"",n.instancingColor?"#define USE_INSTANCING_COLOR":"",n.instancingMorph?"#define USE_INSTANCING_MORPH":"",n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+u:"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.displacementMap?"#define USE_DISPLACEMENTMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.mapUv?"#define MAP_UV "+n.mapUv:"",n.alphaMapUv?"#define ALPHAMAP_UV "+n.alphaMapUv:"",n.lightMapUv?"#define LIGHTMAP_UV "+n.lightMapUv:"",n.aoMapUv?"#define AOMAP_UV "+n.aoMapUv:"",n.emissiveMapUv?"#define EMISSIVEMAP_UV "+n.emissiveMapUv:"",n.bumpMapUv?"#define BUMPMAP_UV "+n.bumpMapUv:"",n.normalMapUv?"#define NORMALMAP_UV "+n.normalMapUv:"",n.displacementMapUv?"#define DISPLACEMENTMAP_UV "+n.displacementMapUv:"",n.metalnessMapUv?"#define METALNESSMAP_UV "+n.metalnessMapUv:"",n.roughnessMapUv?"#define ROUGHNESSMAP_UV "+n.roughnessMapUv:"",n.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+n.anisotropyMapUv:"",n.clearcoatMapUv?"#define CLEARCOATMAP_UV "+n.clearcoatMapUv:"",n.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+n.clearcoatNormalMapUv:"",n.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+n.clearcoatRoughnessMapUv:"",n.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+n.iridescenceMapUv:"",n.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+n.iridescenceThicknessMapUv:"",n.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+n.sheenColorMapUv:"",n.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+n.sheenRoughnessMapUv:"",n.specularMapUv?"#define SPECULARMAP_UV "+n.specularMapUv:"",n.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+n.specularColorMapUv:"",n.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+n.specularIntensityMapUv:"",n.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+n.transmissionMapUv:"",n.thicknessMapUv?"#define THICKNESSMAP_UV "+n.thicknessMapUv:"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.flatShading?"#define FLAT_SHADED":"",n.skinning?"#define USE_SKINNING":"",n.morphTargets?"#define USE_MORPHTARGETS":"",n.morphNormals&&n.flatShading===!1?"#define USE_MORPHNORMALS":"",n.morphColors?"#define USE_MORPHCOLORS":"",n.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+n.morphTextureStride:"",n.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+n.morphTargetsCount:"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.sizeAttenuation?"#define USE_SIZEATTENUATION":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(er).join(`
`),_=[yp(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p,n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",n.map?"#define USE_MAP":"",n.matcap?"#define USE_MATCAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+l:"",n.envMap?"#define "+u:"",n.envMap?"#define "+h:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoat?"#define USE_CLEARCOAT":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.dispersion?"#define USE_DISPERSION":"",n.iridescence?"#define USE_IRIDESCENCE":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaTest?"#define USE_ALPHATEST":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.sheen?"#define USE_SHEEN":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors||n.instancingColor||n.batchingColor?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.gradientMap?"#define USE_GRADIENTMAP":"",n.flatShading?"#define FLAT_SHADED":"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",n.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",n.toneMapping!==Di?"#define TONE_MAPPING":"",n.toneMapping!==Di?Gt.tonemapping_pars_fragment:"",n.toneMapping!==Di?FT("toneMapping",n.toneMapping):"",n.dithering?"#define DITHERING":"",n.opaque?"#define OPAQUE":"",Gt.colorspace_pars_fragment,UT("linearToOutputTexel",n.outputColorSpace),BT(),n.useDepthPacking?"#define DEPTH_PACKING "+n.depthPacking:"",`
`].filter(er).join(`
`)),r=mh(r),r=xp(r,n),r=vp(r,n),a=mh(a),a=xp(a,n),a=vp(a,n),r=Sp(r),a=Sp(a),n.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,m=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,_=["#define varying in",n.glslVersion===Od?"":"layout(location = 0) out highp vec4 pc_fragColor;",n.glslVersion===Od?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+_);const x=v+m+r,M=v+_+a,b=gp(o,o.VERTEX_SHADER,x),w=gp(o,o.FRAGMENT_SHADER,M);o.attachShader(g,b),o.attachShader(g,w),n.index0AttributeName!==void 0?o.bindAttribLocation(g,0,n.index0AttributeName):n.morphTargets===!0&&o.bindAttribLocation(g,0,"position"),o.linkProgram(g);function A(P){if(e.debug.checkShaderErrors){const L=o.getProgramInfoLog(g).trim(),D=o.getShaderInfoLog(b).trim(),B=o.getShaderInfoLog(w).trim();let V=!0,H=!0;if(o.getProgramParameter(g,o.LINK_STATUS)===!1)if(V=!1,typeof e.debug.onShaderError=="function")e.debug.onShaderError(o,g,b,w);else{const Y=Mp(o,b,"vertex"),k=Mp(o,w,"fragment");console.error("THREE.WebGLProgram: Shader Error "+o.getError()+" - VALIDATE_STATUS "+o.getProgramParameter(g,o.VALIDATE_STATUS)+`

Material Name: `+P.name+`
Material Type: `+P.type+`

Program Info Log: `+L+`
`+Y+`
`+k)}else L!==""?console.warn("THREE.WebGLProgram: Program Info Log:",L):(D===""||B==="")&&(H=!1);H&&(P.diagnostics={runnable:V,programLog:L,vertexShader:{log:D,prefix:m},fragmentShader:{log:B,prefix:_}})}o.deleteShader(b),o.deleteShader(w),C=new Xa(o,g),y=zT(o,g)}let C;this.getUniforms=function(){return C===void 0&&A(this),C};let y;this.getAttributes=function(){return y===void 0&&A(this),y};let S=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return S===!1&&(S=o.getProgramParameter(g,LT)),S},this.destroy=function(){i.releaseStatesOfProgram(this),o.deleteProgram(g),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=DT++,this.cacheKey=t,this.usedTimes=1,this.program=g,this.vertexShader=b,this.fragmentShader=w,this}let jT=0;class tA{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const n=t.vertexShader,i=t.fragmentShader,o=this._getShaderStage(n),s=this._getShaderStage(i),r=this._getShaderCacheForMaterial(t);return r.has(o)===!1&&(r.add(o),o.usedTimes++),r.has(s)===!1&&(r.add(s),s.usedTimes++),this}remove(t){const n=this.materialCache.get(t);for(const i of n)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const n=this.materialCache;let i=n.get(t);return i===void 0&&(i=new Set,n.set(t,i)),i}_getShaderStage(t){const n=this.shaderCache;let i=n.get(t);return i===void 0&&(i=new eA(t),n.set(t,i)),i}}class eA{constructor(t){this.id=jT++,this.code=t,this.usedTimes=0}}function nA(e,t,n,i,o,s,r){const a=new Mf,c=new tA,l=new Set,u=[],h=o.logarithmicDepthBuffer,f=o.vertexTextures;let d=o.precision;const p={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function g(y){return l.add(y),y===0?"uv":`uv${y}`}function m(y,S,P,L,D){const B=L.fog,V=D.geometry,H=y.isMeshStandardMaterial?L.environment:null,Y=(y.isMeshStandardMaterial?n:t).get(y.envMap||H),k=Y&&Y.mapping===kc?Y.image.height:null,j=p[y.type];y.precision!==null&&(d=o.getMaxPrecision(y.precision),d!==y.precision&&console.warn("THREE.WebGLProgram.getParameters:",y.precision,"not supported, using",d,"instead."));const ot=V.morphAttributes.position||V.morphAttributes.normal||V.morphAttributes.color,at=ot!==void 0?ot.length:0;let wt=0;V.morphAttributes.position!==void 0&&(wt=1),V.morphAttributes.normal!==void 0&&(wt=2),V.morphAttributes.color!==void 0&&(wt=3);let At,X,K,ct;if(j){const ne=Nn[j];At=ne.vertexShader,X=ne.fragmentShader}else At=y.vertexShader,X=y.fragmentShader,c.update(y),K=c.getVertexShaderID(y),ct=c.getFragmentShaderID(y);const nt=e.getRenderTarget(),xt=e.state.buffers.depth.getReversed(),bt=D.isInstancedMesh===!0,Lt=D.isBatchedMesh===!0,Qt=!!y.map,Ut=!!y.matcap,Ot=!!Y,O=!!y.aoMap,rn=!!y.lightMap,Wt=!!y.bumpMap,Vt=!!y.normalMap,Rt=!!y.displacementMap,fe=!!y.emissiveMap,Tt=!!y.metalnessMap,R=!!y.roughnessMap,E=y.anisotropy>0,z=y.clearcoat>0,Z=y.dispersion>0,Q=y.iridescence>0,q=y.sheen>0,vt=y.transmission>0,rt=E&&!!y.anisotropyMap,dt=z&&!!y.clearcoatMap,$t=z&&!!y.clearcoatNormalMap,tt=z&&!!y.clearcoatRoughnessMap,pt=Q&&!!y.iridescenceMap,Ct=Q&&!!y.iridescenceThicknessMap,It=q&&!!y.sheenColorMap,mt=q&&!!y.sheenRoughnessMap,Xt=!!y.specularMap,zt=!!y.specularColorMap,ue=!!y.specularIntensityMap,I=vt&&!!y.transmissionMap,st=vt&&!!y.thicknessMap,$=!!y.gradientMap,J=!!y.alphaMap,ht=y.alphaTest>0,lt=!!y.alphaHash,Ft=!!y.extensions;let Se=Di;y.toneMapped&&(nt===null||nt.isXRRenderTarget===!0)&&(Se=e.toneMapping);const De={shaderID:j,shaderType:y.type,shaderName:y.name,vertexShader:At,fragmentShader:X,defines:y.defines,customVertexShaderID:K,customFragmentShaderID:ct,isRawShaderMaterial:y.isRawShaderMaterial===!0,glslVersion:y.glslVersion,precision:d,batching:Lt,batchingColor:Lt&&D._colorsTexture!==null,instancing:bt,instancingColor:bt&&D.instanceColor!==null,instancingMorph:bt&&D.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:nt===null?e.outputColorSpace:nt.isXRRenderTarget===!0?nt.texture.colorSpace:ws,alphaToCoverage:!!y.alphaToCoverage,map:Qt,matcap:Ut,envMap:Ot,envMapMode:Ot&&Y.mapping,envMapCubeUVHeight:k,aoMap:O,lightMap:rn,bumpMap:Wt,normalMap:Vt,displacementMap:f&&Rt,emissiveMap:fe,normalMapObjectSpace:Vt&&y.normalMapType===$v,normalMapTangentSpace:Vt&&y.normalMapType===gf,metalnessMap:Tt,roughnessMap:R,anisotropy:E,anisotropyMap:rt,clearcoat:z,clearcoatMap:dt,clearcoatNormalMap:$t,clearcoatRoughnessMap:tt,dispersion:Z,iridescence:Q,iridescenceMap:pt,iridescenceThicknessMap:Ct,sheen:q,sheenColorMap:It,sheenRoughnessMap:mt,specularMap:Xt,specularColorMap:zt,specularIntensityMap:ue,transmission:vt,transmissionMap:I,thicknessMap:st,gradientMap:$,opaque:y.transparent===!1&&y.blending===ns&&y.alphaToCoverage===!1,alphaMap:J,alphaTest:ht,alphaHash:lt,combine:y.combine,mapUv:Qt&&g(y.map.channel),aoMapUv:O&&g(y.aoMap.channel),lightMapUv:rn&&g(y.lightMap.channel),bumpMapUv:Wt&&g(y.bumpMap.channel),normalMapUv:Vt&&g(y.normalMap.channel),displacementMapUv:Rt&&g(y.displacementMap.channel),emissiveMapUv:fe&&g(y.emissiveMap.channel),metalnessMapUv:Tt&&g(y.metalnessMap.channel),roughnessMapUv:R&&g(y.roughnessMap.channel),anisotropyMapUv:rt&&g(y.anisotropyMap.channel),clearcoatMapUv:dt&&g(y.clearcoatMap.channel),clearcoatNormalMapUv:$t&&g(y.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:tt&&g(y.clearcoatRoughnessMap.channel),iridescenceMapUv:pt&&g(y.iridescenceMap.channel),iridescenceThicknessMapUv:Ct&&g(y.iridescenceThicknessMap.channel),sheenColorMapUv:It&&g(y.sheenColorMap.channel),sheenRoughnessMapUv:mt&&g(y.sheenRoughnessMap.channel),specularMapUv:Xt&&g(y.specularMap.channel),specularColorMapUv:zt&&g(y.specularColorMap.channel),specularIntensityMapUv:ue&&g(y.specularIntensityMap.channel),transmissionMapUv:I&&g(y.transmissionMap.channel),thicknessMapUv:st&&g(y.thicknessMap.channel),alphaMapUv:J&&g(y.alphaMap.channel),vertexTangents:!!V.attributes.tangent&&(Vt||E),vertexColors:y.vertexColors,vertexAlphas:y.vertexColors===!0&&!!V.attributes.color&&V.attributes.color.itemSize===4,pointsUvs:D.isPoints===!0&&!!V.attributes.uv&&(Qt||J),fog:!!B,useFog:y.fog===!0,fogExp2:!!B&&B.isFogExp2,flatShading:y.flatShading===!0,sizeAttenuation:y.sizeAttenuation===!0,logarithmicDepthBuffer:h,reverseDepthBuffer:xt,skinning:D.isSkinnedMesh===!0,morphTargets:V.morphAttributes.position!==void 0,morphNormals:V.morphAttributes.normal!==void 0,morphColors:V.morphAttributes.color!==void 0,morphTargetsCount:at,morphTextureStride:wt,numDirLights:S.directional.length,numPointLights:S.point.length,numSpotLights:S.spot.length,numSpotLightMaps:S.spotLightMap.length,numRectAreaLights:S.rectArea.length,numHemiLights:S.hemi.length,numDirLightShadows:S.directionalShadowMap.length,numPointLightShadows:S.pointShadowMap.length,numSpotLightShadows:S.spotShadowMap.length,numSpotLightShadowsWithMaps:S.numSpotLightShadowsWithMaps,numLightProbes:S.numLightProbes,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:y.dithering,shadowMapEnabled:e.shadowMap.enabled&&P.length>0,shadowMapType:e.shadowMap.type,toneMapping:Se,decodeVideoTexture:Qt&&y.map.isVideoTexture===!0&&qt.getTransfer(y.map.colorSpace)===re,decodeVideoTextureEmissive:fe&&y.emissiveMap.isVideoTexture===!0&&qt.getTransfer(y.emissiveMap.colorSpace)===re,premultipliedAlpha:y.premultipliedAlpha,doubleSided:y.side===Kt,flipSided:y.side===We,useDepthPacking:y.depthPacking>=0,depthPacking:y.depthPacking||0,index0AttributeName:y.index0AttributeName,extensionClipCullDistance:Ft&&y.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ft&&y.extensions.multiDraw===!0||Lt)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:y.customProgramCacheKey()};return De.vertexUv1s=l.has(1),De.vertexUv2s=l.has(2),De.vertexUv3s=l.has(3),l.clear(),De}function _(y){const S=[];if(y.shaderID?S.push(y.shaderID):(S.push(y.customVertexShaderID),S.push(y.customFragmentShaderID)),y.defines!==void 0)for(const P in y.defines)S.push(P),S.push(y.defines[P]);return y.isRawShaderMaterial===!1&&(v(S,y),x(S,y),S.push(e.outputColorSpace)),S.push(y.customProgramCacheKey),S.join()}function v(y,S){y.push(S.precision),y.push(S.outputColorSpace),y.push(S.envMapMode),y.push(S.envMapCubeUVHeight),y.push(S.mapUv),y.push(S.alphaMapUv),y.push(S.lightMapUv),y.push(S.aoMapUv),y.push(S.bumpMapUv),y.push(S.normalMapUv),y.push(S.displacementMapUv),y.push(S.emissiveMapUv),y.push(S.metalnessMapUv),y.push(S.roughnessMapUv),y.push(S.anisotropyMapUv),y.push(S.clearcoatMapUv),y.push(S.clearcoatNormalMapUv),y.push(S.clearcoatRoughnessMapUv),y.push(S.iridescenceMapUv),y.push(S.iridescenceThicknessMapUv),y.push(S.sheenColorMapUv),y.push(S.sheenRoughnessMapUv),y.push(S.specularMapUv),y.push(S.specularColorMapUv),y.push(S.specularIntensityMapUv),y.push(S.transmissionMapUv),y.push(S.thicknessMapUv),y.push(S.combine),y.push(S.fogExp2),y.push(S.sizeAttenuation),y.push(S.morphTargetsCount),y.push(S.morphAttributeCount),y.push(S.numDirLights),y.push(S.numPointLights),y.push(S.numSpotLights),y.push(S.numSpotLightMaps),y.push(S.numHemiLights),y.push(S.numRectAreaLights),y.push(S.numDirLightShadows),y.push(S.numPointLightShadows),y.push(S.numSpotLightShadows),y.push(S.numSpotLightShadowsWithMaps),y.push(S.numLightProbes),y.push(S.shadowMapType),y.push(S.toneMapping),y.push(S.numClippingPlanes),y.push(S.numClipIntersection),y.push(S.depthPacking)}function x(y,S){a.disableAll(),S.supportsVertexTextures&&a.enable(0),S.instancing&&a.enable(1),S.instancingColor&&a.enable(2),S.instancingMorph&&a.enable(3),S.matcap&&a.enable(4),S.envMap&&a.enable(5),S.normalMapObjectSpace&&a.enable(6),S.normalMapTangentSpace&&a.enable(7),S.clearcoat&&a.enable(8),S.iridescence&&a.enable(9),S.alphaTest&&a.enable(10),S.vertexColors&&a.enable(11),S.vertexAlphas&&a.enable(12),S.vertexUv1s&&a.enable(13),S.vertexUv2s&&a.enable(14),S.vertexUv3s&&a.enable(15),S.vertexTangents&&a.enable(16),S.anisotropy&&a.enable(17),S.alphaHash&&a.enable(18),S.batching&&a.enable(19),S.dispersion&&a.enable(20),S.batchingColor&&a.enable(21),y.push(a.mask),a.disableAll(),S.fog&&a.enable(0),S.useFog&&a.enable(1),S.flatShading&&a.enable(2),S.logarithmicDepthBuffer&&a.enable(3),S.reverseDepthBuffer&&a.enable(4),S.skinning&&a.enable(5),S.morphTargets&&a.enable(6),S.morphNormals&&a.enable(7),S.morphColors&&a.enable(8),S.premultipliedAlpha&&a.enable(9),S.shadowMapEnabled&&a.enable(10),S.doubleSided&&a.enable(11),S.flipSided&&a.enable(12),S.useDepthPacking&&a.enable(13),S.dithering&&a.enable(14),S.transmission&&a.enable(15),S.sheen&&a.enable(16),S.opaque&&a.enable(17),S.pointsUvs&&a.enable(18),S.decodeVideoTexture&&a.enable(19),S.decodeVideoTextureEmissive&&a.enable(20),S.alphaToCoverage&&a.enable(21),y.push(a.mask)}function M(y){const S=p[y.type];let P;if(S){const L=Nn[S];P=kS.clone(L.uniforms)}else P=y.uniforms;return P}function b(y,S){let P;for(let L=0,D=u.length;L<D;L++){const B=u[L];if(B.cacheKey===S){P=B,++P.usedTimes;break}}return P===void 0&&(P=new QT(e,S,y,s),u.push(P)),P}function w(y){if(--y.usedTimes===0){const S=u.indexOf(y);u[S]=u[u.length-1],u.pop(),y.destroy()}}function A(y){c.remove(y)}function C(){c.dispose()}return{getParameters:m,getProgramCacheKey:_,getUniforms:M,acquireProgram:b,releaseProgram:w,releaseShaderCache:A,programs:u,dispose:C}}function iA(){let e=new WeakMap;function t(r){return e.has(r)}function n(r){let a=e.get(r);return a===void 0&&(a={},e.set(r,a)),a}function i(r){e.delete(r)}function o(r,a,c){e.get(r)[a]=c}function s(){e=new WeakMap}return{has:t,get:n,remove:i,update:o,dispose:s}}function oA(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.material.id!==t.material.id?e.material.id-t.material.id:e.z!==t.z?e.z-t.z:e.id-t.id}function Ep(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.z!==t.z?t.z-e.z:e.id-t.id}function wp(){const e=[];let t=0;const n=[],i=[],o=[];function s(){t=0,n.length=0,i.length=0,o.length=0}function r(h,f,d,p,g,m){let _=e[t];return _===void 0?(_={id:h.id,object:h,geometry:f,material:d,groupOrder:p,renderOrder:h.renderOrder,z:g,group:m},e[t]=_):(_.id=h.id,_.object=h,_.geometry=f,_.material=d,_.groupOrder=p,_.renderOrder=h.renderOrder,_.z=g,_.group=m),t++,_}function a(h,f,d,p,g,m){const _=r(h,f,d,p,g,m);d.transmission>0?i.push(_):d.transparent===!0?o.push(_):n.push(_)}function c(h,f,d,p,g,m){const _=r(h,f,d,p,g,m);d.transmission>0?i.unshift(_):d.transparent===!0?o.unshift(_):n.unshift(_)}function l(h,f){n.length>1&&n.sort(h||oA),i.length>1&&i.sort(f||Ep),o.length>1&&o.sort(f||Ep)}function u(){for(let h=t,f=e.length;h<f;h++){const d=e[h];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:n,transmissive:i,transparent:o,init:s,push:a,unshift:c,finish:u,sort:l}}function sA(){let e=new WeakMap;function t(i,o){const s=e.get(i);let r;return s===void 0?(r=new wp,e.set(i,[r])):o>=s.length?(r=new wp,s.push(r)):r=s[o],r}function n(){e=new WeakMap}return{get:t,dispose:n}}function rA(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={direction:new N,color:new ft};break;case"SpotLight":n={position:new N,direction:new N,color:new ft,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":n={position:new N,color:new ft,distance:0,decay:0};break;case"HemisphereLight":n={direction:new N,skyColor:new ft,groundColor:new ft};break;case"RectAreaLight":n={color:new ft,position:new N,halfWidth:new N,halfHeight:new N};break}return e[t.id]=n,n}}}function aA(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Et};break;case"SpotLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Et};break;case"PointLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Et,shadowCameraNear:1,shadowCameraFar:1e3};break}return e[t.id]=n,n}}}let cA=0;function lA(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+(t.map?1:0)-(e.map?1:0)}function uA(e){const t=new rA,n=aA(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)i.probe.push(new N);const o=new N,s=new Zt,r=new Zt;function a(l){let u=0,h=0,f=0;for(let y=0;y<9;y++)i.probe[y].set(0,0,0);let d=0,p=0,g=0,m=0,_=0,v=0,x=0,M=0,b=0,w=0,A=0;l.sort(lA);for(let y=0,S=l.length;y<S;y++){const P=l[y],L=P.color,D=P.intensity,B=P.distance,V=P.shadow&&P.shadow.map?P.shadow.map.texture:null;if(P.isAmbientLight)u+=L.r*D,h+=L.g*D,f+=L.b*D;else if(P.isLightProbe){for(let H=0;H<9;H++)i.probe[H].addScaledVector(P.sh.coefficients[H],D);A++}else if(P.isDirectionalLight){const H=t.get(P);if(H.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){const Y=P.shadow,k=n.get(P);k.shadowIntensity=Y.intensity,k.shadowBias=Y.bias,k.shadowNormalBias=Y.normalBias,k.shadowRadius=Y.radius,k.shadowMapSize=Y.mapSize,i.directionalShadow[d]=k,i.directionalShadowMap[d]=V,i.directionalShadowMatrix[d]=P.shadow.matrix,v++}i.directional[d]=H,d++}else if(P.isSpotLight){const H=t.get(P);H.position.setFromMatrixPosition(P.matrixWorld),H.color.copy(L).multiplyScalar(D),H.distance=B,H.coneCos=Math.cos(P.angle),H.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),H.decay=P.decay,i.spot[g]=H;const Y=P.shadow;if(P.map&&(i.spotLightMap[b]=P.map,b++,Y.updateMatrices(P),P.castShadow&&w++),i.spotLightMatrix[g]=Y.matrix,P.castShadow){const k=n.get(P);k.shadowIntensity=Y.intensity,k.shadowBias=Y.bias,k.shadowNormalBias=Y.normalBias,k.shadowRadius=Y.radius,k.shadowMapSize=Y.mapSize,i.spotShadow[g]=k,i.spotShadowMap[g]=V,M++}g++}else if(P.isRectAreaLight){const H=t.get(P);H.color.copy(L).multiplyScalar(D),H.halfWidth.set(P.width*.5,0,0),H.halfHeight.set(0,P.height*.5,0),i.rectArea[m]=H,m++}else if(P.isPointLight){const H=t.get(P);if(H.color.copy(P.color).multiplyScalar(P.intensity),H.distance=P.distance,H.decay=P.decay,P.castShadow){const Y=P.shadow,k=n.get(P);k.shadowIntensity=Y.intensity,k.shadowBias=Y.bias,k.shadowNormalBias=Y.normalBias,k.shadowRadius=Y.radius,k.shadowMapSize=Y.mapSize,k.shadowCameraNear=Y.camera.near,k.shadowCameraFar=Y.camera.far,i.pointShadow[p]=k,i.pointShadowMap[p]=V,i.pointShadowMatrix[p]=P.shadow.matrix,x++}i.point[p]=H,p++}else if(P.isHemisphereLight){const H=t.get(P);H.skyColor.copy(P.color).multiplyScalar(D),H.groundColor.copy(P.groundColor).multiplyScalar(D),i.hemi[_]=H,_++}}m>0&&(e.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=it.LTC_FLOAT_1,i.rectAreaLTC2=it.LTC_FLOAT_2):(i.rectAreaLTC1=it.LTC_HALF_1,i.rectAreaLTC2=it.LTC_HALF_2)),i.ambient[0]=u,i.ambient[1]=h,i.ambient[2]=f;const C=i.hash;(C.directionalLength!==d||C.pointLength!==p||C.spotLength!==g||C.rectAreaLength!==m||C.hemiLength!==_||C.numDirectionalShadows!==v||C.numPointShadows!==x||C.numSpotShadows!==M||C.numSpotMaps!==b||C.numLightProbes!==A)&&(i.directional.length=d,i.spot.length=g,i.rectArea.length=m,i.point.length=p,i.hemi.length=_,i.directionalShadow.length=v,i.directionalShadowMap.length=v,i.pointShadow.length=x,i.pointShadowMap.length=x,i.spotShadow.length=M,i.spotShadowMap.length=M,i.directionalShadowMatrix.length=v,i.pointShadowMatrix.length=x,i.spotLightMatrix.length=M+b-w,i.spotLightMap.length=b,i.numSpotLightShadowsWithMaps=w,i.numLightProbes=A,C.directionalLength=d,C.pointLength=p,C.spotLength=g,C.rectAreaLength=m,C.hemiLength=_,C.numDirectionalShadows=v,C.numPointShadows=x,C.numSpotShadows=M,C.numSpotMaps=b,C.numLightProbes=A,i.version=cA++)}function c(l,u){let h=0,f=0,d=0,p=0,g=0;const m=u.matrixWorldInverse;for(let _=0,v=l.length;_<v;_++){const x=l[_];if(x.isDirectionalLight){const M=i.directional[h];M.direction.setFromMatrixPosition(x.matrixWorld),o.setFromMatrixPosition(x.target.matrixWorld),M.direction.sub(o),M.direction.transformDirection(m),h++}else if(x.isSpotLight){const M=i.spot[d];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(m),M.direction.setFromMatrixPosition(x.matrixWorld),o.setFromMatrixPosition(x.target.matrixWorld),M.direction.sub(o),M.direction.transformDirection(m),d++}else if(x.isRectAreaLight){const M=i.rectArea[p];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(m),r.identity(),s.copy(x.matrixWorld),s.premultiply(m),r.extractRotation(s),M.halfWidth.set(x.width*.5,0,0),M.halfHeight.set(0,x.height*.5,0),M.halfWidth.applyMatrix4(r),M.halfHeight.applyMatrix4(r),p++}else if(x.isPointLight){const M=i.point[f];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(m),f++}else if(x.isHemisphereLight){const M=i.hemi[g];M.direction.setFromMatrixPosition(x.matrixWorld),M.direction.transformDirection(m),g++}}}return{setup:a,setupView:c,state:i}}function Tp(e){const t=new uA(e),n=[],i=[];function o(u){l.camera=u,n.length=0,i.length=0}function s(u){n.push(u)}function r(u){i.push(u)}function a(){t.setup(n)}function c(u){t.setupView(n,u)}const l={lightsArray:n,shadowsArray:i,camera:null,lights:t,transmissionRenderTarget:{}};return{init:o,state:l,setupLights:a,setupLightsView:c,pushLight:s,pushShadow:r}}function hA(e){let t=new WeakMap;function n(o,s=0){const r=t.get(o);let a;return r===void 0?(a=new Tp(e),t.set(o,[a])):s>=r.length?(a=new Tp(e),r.push(a)):a=r[s],a}function i(){t=new WeakMap}return{get:n,dispose:i}}class fA extends ci{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=Xv,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class dA extends ci{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}const pA=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,mA=`uniform sampler2D shadow_pass;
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
}`;function gA(e,t,n){let i=new xf;const o=new Et,s=new Et,r=new oe,a=new fA({depthPacking:Yv}),c=new dA,l={},u=n.maxTextureSize,h={[Ui]:We,[We]:Ui,[Kt]:Kt},f=new In({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Et},radius:{value:4}},vertexShader:pA,fragmentShader:mA}),d=f.clone();d.defines.HORIZONTAL_PASS=1;const p=new ce;p.setAttribute("position",new Ht(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const g=new Nt(p,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=n_;let _=this.type;this.render=function(w,A,C){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||w.length===0)return;const y=e.getRenderTarget(),S=e.getActiveCubeFace(),P=e.getActiveMipmapLevel(),L=e.state;L.setBlending(Li),L.buffers.color.setClear(1,1,1,1),L.buffers.depth.setTest(!0),L.setScissorTest(!1);const D=_!==ti&&this.type===ti,B=_===ti&&this.type!==ti;for(let V=0,H=w.length;V<H;V++){const Y=w[V],k=Y.shadow;if(k===void 0){console.warn("THREE.WebGLShadowMap:",Y,"has no shadow.");continue}if(k.autoUpdate===!1&&k.needsUpdate===!1)continue;o.copy(k.mapSize);const j=k.getFrameExtents();if(o.multiply(j),s.copy(k.mapSize),(o.x>u||o.y>u)&&(o.x>u&&(s.x=Math.floor(u/j.x),o.x=s.x*j.x,k.mapSize.x=s.x),o.y>u&&(s.y=Math.floor(u/j.y),o.y=s.y*j.y,k.mapSize.y=s.y)),k.map===null||D===!0||B===!0){const at=this.type!==ti?{minFilter:Ve,magFilter:Ve}:{};k.map!==null&&k.map.dispose(),k.map=new Fi(o.x,o.y,at),k.map.texture.name=Y.name+".shadowMap",k.camera.updateProjectionMatrix()}e.setRenderTarget(k.map),e.clear();const ot=k.getViewportCount();for(let at=0;at<ot;at++){const wt=k.getViewport(at);r.set(s.x*wt.x,s.y*wt.y,s.x*wt.z,s.y*wt.w),L.viewport(r),k.updateMatrices(Y,at),i=k.getFrustum(),M(A,C,k.camera,Y,this.type)}k.isPointLightShadow!==!0&&this.type===ti&&v(k,C),k.needsUpdate=!1}_=this.type,m.needsUpdate=!1,e.setRenderTarget(y,S,P)};function v(w,A){const C=t.update(g);f.defines.VSM_SAMPLES!==w.blurSamples&&(f.defines.VSM_SAMPLES=w.blurSamples,d.defines.VSM_SAMPLES=w.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),w.mapPass===null&&(w.mapPass=new Fi(o.x,o.y)),f.uniforms.shadow_pass.value=w.map.texture,f.uniforms.resolution.value=w.mapSize,f.uniforms.radius.value=w.radius,e.setRenderTarget(w.mapPass),e.clear(),e.renderBufferDirect(A,null,C,f,g,null),d.uniforms.shadow_pass.value=w.mapPass.texture,d.uniforms.resolution.value=w.mapSize,d.uniforms.radius.value=w.radius,e.setRenderTarget(w.map),e.clear(),e.renderBufferDirect(A,null,C,d,g,null)}function x(w,A,C,y){let S=null;const P=C.isPointLight===!0?w.customDistanceMaterial:w.customDepthMaterial;if(P!==void 0)S=P;else if(S=C.isPointLight===!0?c:a,e.localClippingEnabled&&A.clipShadows===!0&&Array.isArray(A.clippingPlanes)&&A.clippingPlanes.length!==0||A.displacementMap&&A.displacementScale!==0||A.alphaMap&&A.alphaTest>0||A.map&&A.alphaTest>0){const L=S.uuid,D=A.uuid;let B=l[L];B===void 0&&(B={},l[L]=B);let V=B[D];V===void 0&&(V=S.clone(),B[D]=V,A.addEventListener("dispose",b)),S=V}if(S.visible=A.visible,S.wireframe=A.wireframe,y===ti?S.side=A.shadowSide!==null?A.shadowSide:A.side:S.side=A.shadowSide!==null?A.shadowSide:h[A.side],S.alphaMap=A.alphaMap,S.alphaTest=A.alphaTest,S.map=A.map,S.clipShadows=A.clipShadows,S.clippingPlanes=A.clippingPlanes,S.clipIntersection=A.clipIntersection,S.displacementMap=A.displacementMap,S.displacementScale=A.displacementScale,S.displacementBias=A.displacementBias,S.wireframeLinewidth=A.wireframeLinewidth,S.linewidth=A.linewidth,C.isPointLight===!0&&S.isMeshDistanceMaterial===!0){const L=e.properties.get(S);L.light=C}return S}function M(w,A,C,y,S){if(w.visible===!1)return;if(w.layers.test(A.layers)&&(w.isMesh||w.isLine||w.isPoints)&&(w.castShadow||w.receiveShadow&&S===ti)&&(!w.frustumCulled||i.intersectsObject(w))){w.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse,w.matrixWorld);const D=t.update(w),B=w.material;if(Array.isArray(B)){const V=D.groups;for(let H=0,Y=V.length;H<Y;H++){const k=V[H],j=B[k.materialIndex];if(j&&j.visible){const ot=x(w,j,y,S);w.onBeforeShadow(e,w,A,C,D,ot,k),e.renderBufferDirect(C,null,D,ot,w,k),w.onAfterShadow(e,w,A,C,D,ot,k)}}}else if(B.visible){const V=x(w,B,y,S);w.onBeforeShadow(e,w,A,C,D,V,null),e.renderBufferDirect(C,null,D,V,w,null),w.onAfterShadow(e,w,A,C,D,V,null)}}const L=w.children;for(let D=0,B=L.length;D<B;D++)M(L[D],A,C,y,S)}function b(w){w.target.removeEventListener("dispose",b);for(const C in l){const y=l[C],S=w.target.uuid;S in y&&(y[S].dispose(),delete y[S])}}}const _A={[Iu]:Lu,[Du]:Uu,[Nu]:Fu,[ls]:Ou,[Lu]:Iu,[Uu]:Du,[Fu]:Nu,[Ou]:ls};function MA(e,t){function n(){let I=!1;const st=new oe;let $=null;const J=new oe(0,0,0,0);return{setMask:function(ht){$!==ht&&!I&&(e.colorMask(ht,ht,ht,ht),$=ht)},setLocked:function(ht){I=ht},setClear:function(ht,lt,Ft,Se,De){De===!0&&(ht*=Se,lt*=Se,Ft*=Se),st.set(ht,lt,Ft,Se),J.equals(st)===!1&&(e.clearColor(ht,lt,Ft,Se),J.copy(st))},reset:function(){I=!1,$=null,J.set(-1,0,0,0)}}}function i(){let I=!1,st=!1,$=null,J=null,ht=null;return{setReversed:function(lt){if(st!==lt){const Ft=t.get("EXT_clip_control");st?Ft.clipControlEXT(Ft.LOWER_LEFT_EXT,Ft.ZERO_TO_ONE_EXT):Ft.clipControlEXT(Ft.LOWER_LEFT_EXT,Ft.NEGATIVE_ONE_TO_ONE_EXT);const Se=ht;ht=null,this.setClear(Se)}st=lt},getReversed:function(){return st},setTest:function(lt){lt?nt(e.DEPTH_TEST):xt(e.DEPTH_TEST)},setMask:function(lt){$!==lt&&!I&&(e.depthMask(lt),$=lt)},setFunc:function(lt){if(st&&(lt=_A[lt]),J!==lt){switch(lt){case Iu:e.depthFunc(e.NEVER);break;case Lu:e.depthFunc(e.ALWAYS);break;case Du:e.depthFunc(e.LESS);break;case ls:e.depthFunc(e.LEQUAL);break;case Nu:e.depthFunc(e.EQUAL);break;case Ou:e.depthFunc(e.GEQUAL);break;case Uu:e.depthFunc(e.GREATER);break;case Fu:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}J=lt}},setLocked:function(lt){I=lt},setClear:function(lt){ht!==lt&&(st&&(lt=1-lt),e.clearDepth(lt),ht=lt)},reset:function(){I=!1,$=null,J=null,ht=null,st=!1}}}function o(){let I=!1,st=null,$=null,J=null,ht=null,lt=null,Ft=null,Se=null,De=null;return{setTest:function(ne){I||(ne?nt(e.STENCIL_TEST):xt(e.STENCIL_TEST))},setMask:function(ne){st!==ne&&!I&&(e.stencilMask(ne),st=ne)},setFunc:function(ne,_n,Yn){($!==ne||J!==_n||ht!==Yn)&&(e.stencilFunc(ne,_n,Yn),$=ne,J=_n,ht=Yn)},setOp:function(ne,_n,Yn){(lt!==ne||Ft!==_n||Se!==Yn)&&(e.stencilOp(ne,_n,Yn),lt=ne,Ft=_n,Se=Yn)},setLocked:function(ne){I=ne},setClear:function(ne){De!==ne&&(e.clearStencil(ne),De=ne)},reset:function(){I=!1,st=null,$=null,J=null,ht=null,lt=null,Ft=null,Se=null,De=null}}}const s=new n,r=new i,a=new o,c=new WeakMap,l=new WeakMap;let u={},h={},f=new WeakMap,d=[],p=null,g=!1,m=null,_=null,v=null,x=null,M=null,b=null,w=null,A=new ft(0,0,0),C=0,y=!1,S=null,P=null,L=null,D=null,B=null;const V=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let H=!1,Y=0;const k=e.getParameter(e.VERSION);k.indexOf("WebGL")!==-1?(Y=parseFloat(/^WebGL (\d)/.exec(k)[1]),H=Y>=1):k.indexOf("OpenGL ES")!==-1&&(Y=parseFloat(/^OpenGL ES (\d)/.exec(k)[1]),H=Y>=2);let j=null,ot={};const at=e.getParameter(e.SCISSOR_BOX),wt=e.getParameter(e.VIEWPORT),At=new oe().fromArray(at),X=new oe().fromArray(wt);function K(I,st,$,J){const ht=new Uint8Array(4),lt=e.createTexture();e.bindTexture(I,lt),e.texParameteri(I,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(I,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let Ft=0;Ft<$;Ft++)I===e.TEXTURE_3D||I===e.TEXTURE_2D_ARRAY?e.texImage3D(st,0,e.RGBA,1,1,J,0,e.RGBA,e.UNSIGNED_BYTE,ht):e.texImage2D(st+Ft,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,ht);return lt}const ct={};ct[e.TEXTURE_2D]=K(e.TEXTURE_2D,e.TEXTURE_2D,1),ct[e.TEXTURE_CUBE_MAP]=K(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ct[e.TEXTURE_2D_ARRAY]=K(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ct[e.TEXTURE_3D]=K(e.TEXTURE_3D,e.TEXTURE_3D,1,1),s.setClear(0,0,0,1),r.setClear(1),a.setClear(0),nt(e.DEPTH_TEST),r.setFunc(ls),Wt(!1),Vt(Id),nt(e.CULL_FACE),O(Li);function nt(I){u[I]!==!0&&(e.enable(I),u[I]=!0)}function xt(I){u[I]!==!1&&(e.disable(I),u[I]=!1)}function bt(I,st){return h[I]!==st?(e.bindFramebuffer(I,st),h[I]=st,I===e.DRAW_FRAMEBUFFER&&(h[e.FRAMEBUFFER]=st),I===e.FRAMEBUFFER&&(h[e.DRAW_FRAMEBUFFER]=st),!0):!1}function Lt(I,st){let $=d,J=!1;if(I){$=f.get(st),$===void 0&&($=[],f.set(st,$));const ht=I.textures;if($.length!==ht.length||$[0]!==e.COLOR_ATTACHMENT0){for(let lt=0,Ft=ht.length;lt<Ft;lt++)$[lt]=e.COLOR_ATTACHMENT0+lt;$.length=ht.length,J=!0}}else $[0]!==e.BACK&&($[0]=e.BACK,J=!0);J&&e.drawBuffers($)}function Qt(I){return p!==I?(e.useProgram(I),p=I,!0):!1}const Ut={[eo]:e.FUNC_ADD,[xv]:e.FUNC_SUBTRACT,[vv]:e.FUNC_REVERSE_SUBTRACT};Ut[Sv]=e.MIN,Ut[yv]=e.MAX;const Ot={[Ev]:e.ZERO,[wv]:e.ONE,[Tv]:e.SRC_COLOR,[Cu]:e.SRC_ALPHA,[Iv]:e.SRC_ALPHA_SATURATE,[Cv]:e.DST_COLOR,[bv]:e.DST_ALPHA,[Av]:e.ONE_MINUS_SRC_COLOR,[Pu]:e.ONE_MINUS_SRC_ALPHA,[Pv]:e.ONE_MINUS_DST_COLOR,[Rv]:e.ONE_MINUS_DST_ALPHA,[Lv]:e.CONSTANT_COLOR,[Dv]:e.ONE_MINUS_CONSTANT_COLOR,[Nv]:e.CONSTANT_ALPHA,[Ov]:e.ONE_MINUS_CONSTANT_ALPHA};function O(I,st,$,J,ht,lt,Ft,Se,De,ne){if(I===Li){g===!0&&(xt(e.BLEND),g=!1);return}if(g===!1&&(nt(e.BLEND),g=!0),I!==Mv){if(I!==m||ne!==y){if((_!==eo||M!==eo)&&(e.blendEquation(e.FUNC_ADD),_=eo,M=eo),ne)switch(I){case ns:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case cs:e.blendFunc(e.ONE,e.ONE);break;case Ld:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case Dd:e.blendFuncSeparate(e.ZERO,e.SRC_COLOR,e.ZERO,e.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",I);break}else switch(I){case ns:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case cs:e.blendFunc(e.SRC_ALPHA,e.ONE);break;case Ld:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case Dd:e.blendFunc(e.ZERO,e.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",I);break}v=null,x=null,b=null,w=null,A.set(0,0,0),C=0,m=I,y=ne}return}ht=ht||st,lt=lt||$,Ft=Ft||J,(st!==_||ht!==M)&&(e.blendEquationSeparate(Ut[st],Ut[ht]),_=st,M=ht),($!==v||J!==x||lt!==b||Ft!==w)&&(e.blendFuncSeparate(Ot[$],Ot[J],Ot[lt],Ot[Ft]),v=$,x=J,b=lt,w=Ft),(Se.equals(A)===!1||De!==C)&&(e.blendColor(Se.r,Se.g,Se.b,De),A.copy(Se),C=De),m=I,y=!1}function rn(I,st){I.side===Kt?xt(e.CULL_FACE):nt(e.CULL_FACE);let $=I.side===We;st&&($=!$),Wt($),I.blending===ns&&I.transparent===!1?O(Li):O(I.blending,I.blendEquation,I.blendSrc,I.blendDst,I.blendEquationAlpha,I.blendSrcAlpha,I.blendDstAlpha,I.blendColor,I.blendAlpha,I.premultipliedAlpha),r.setFunc(I.depthFunc),r.setTest(I.depthTest),r.setMask(I.depthWrite),s.setMask(I.colorWrite);const J=I.stencilWrite;a.setTest(J),J&&(a.setMask(I.stencilWriteMask),a.setFunc(I.stencilFunc,I.stencilRef,I.stencilFuncMask),a.setOp(I.stencilFail,I.stencilZFail,I.stencilZPass)),fe(I.polygonOffset,I.polygonOffsetFactor,I.polygonOffsetUnits),I.alphaToCoverage===!0?nt(e.SAMPLE_ALPHA_TO_COVERAGE):xt(e.SAMPLE_ALPHA_TO_COVERAGE)}function Wt(I){S!==I&&(I?e.frontFace(e.CW):e.frontFace(e.CCW),S=I)}function Vt(I){I!==mv?(nt(e.CULL_FACE),I!==P&&(I===Id?e.cullFace(e.BACK):I===gv?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))):xt(e.CULL_FACE),P=I}function Rt(I){I!==L&&(H&&e.lineWidth(I),L=I)}function fe(I,st,$){I?(nt(e.POLYGON_OFFSET_FILL),(D!==st||B!==$)&&(e.polygonOffset(st,$),D=st,B=$)):xt(e.POLYGON_OFFSET_FILL)}function Tt(I){I?nt(e.SCISSOR_TEST):xt(e.SCISSOR_TEST)}function R(I){I===void 0&&(I=e.TEXTURE0+V-1),j!==I&&(e.activeTexture(I),j=I)}function E(I,st,$){$===void 0&&(j===null?$=e.TEXTURE0+V-1:$=j);let J=ot[$];J===void 0&&(J={type:void 0,texture:void 0},ot[$]=J),(J.type!==I||J.texture!==st)&&(j!==$&&(e.activeTexture($),j=$),e.bindTexture(I,st||ct[I]),J.type=I,J.texture=st)}function z(){const I=ot[j];I!==void 0&&I.type!==void 0&&(e.bindTexture(I.type,null),I.type=void 0,I.texture=void 0)}function Z(){try{e.compressedTexImage2D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function Q(){try{e.compressedTexImage3D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function q(){try{e.texSubImage2D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function vt(){try{e.texSubImage3D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function rt(){try{e.compressedTexSubImage2D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function dt(){try{e.compressedTexSubImage3D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function $t(){try{e.texStorage2D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function tt(){try{e.texStorage3D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function pt(){try{e.texImage2D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function Ct(){try{e.texImage3D.apply(e,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function It(I){At.equals(I)===!1&&(e.scissor(I.x,I.y,I.z,I.w),At.copy(I))}function mt(I){X.equals(I)===!1&&(e.viewport(I.x,I.y,I.z,I.w),X.copy(I))}function Xt(I,st){let $=l.get(st);$===void 0&&($=new WeakMap,l.set(st,$));let J=$.get(I);J===void 0&&(J=e.getUniformBlockIndex(st,I.name),$.set(I,J))}function zt(I,st){const J=l.get(st).get(I);c.get(st)!==J&&(e.uniformBlockBinding(st,J,I.__bindingPointIndex),c.set(st,J))}function ue(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),u={},j=null,ot={},h={},f=new WeakMap,d=[],p=null,g=!1,m=null,_=null,v=null,x=null,M=null,b=null,w=null,A=new ft(0,0,0),C=0,y=!1,S=null,P=null,L=null,D=null,B=null,At.set(0,0,e.canvas.width,e.canvas.height),X.set(0,0,e.canvas.width,e.canvas.height),s.reset(),r.reset(),a.reset()}return{buffers:{color:s,depth:r,stencil:a},enable:nt,disable:xt,bindFramebuffer:bt,drawBuffers:Lt,useProgram:Qt,setBlending:O,setMaterial:rn,setFlipSided:Wt,setCullFace:Vt,setLineWidth:Rt,setPolygonOffset:fe,setScissorTest:Tt,activeTexture:R,bindTexture:E,unbindTexture:z,compressedTexImage2D:Z,compressedTexImage3D:Q,texImage2D:pt,texImage3D:Ct,updateUBOMapping:Xt,uniformBlockBinding:zt,texStorage2D:$t,texStorage3D:tt,texSubImage2D:q,texSubImage3D:vt,compressedTexSubImage2D:rt,compressedTexSubImage3D:dt,scissor:It,viewport:mt,reset:ue}}function Ap(e,t,n,i){const o=xA(i);switch(n){case c_:return e*t;case u_:return e*t;case h_:return e*t*2;case ff:return e*t/o.components*o.byteLength;case df:return e*t/o.components*o.byteLength;case f_:return e*t*2/o.components*o.byteLength;case pf:return e*t*2/o.components*o.byteLength;case l_:return e*t*3/o.components*o.byteLength;case Fe:return e*t*4/o.components*o.byteLength;case mf:return e*t*4/o.components*o.byteLength;case Ha:case za:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Ga:case Wa:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case Gu:case Vu:return Math.max(e,16)*Math.max(t,8)/4;case zu:case Wu:return Math.max(e,8)*Math.max(t,8)/2;case Xu:case Yu:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case $u:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case qu:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case Ku:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case Zu:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case Ju:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case Qu:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case ju:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case th:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case eh:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case nh:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case ih:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case oh:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case sh:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case rh:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case ah:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case Va:case ch:case lh:return Math.ceil(e/4)*Math.ceil(t/4)*16;case d_:case uh:return Math.ceil(e/4)*Math.ceil(t/4)*8;case hh:case fh:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${n} format.`)}function xA(e){switch(e){case Wn:case s_:return{byteLength:1,components:1};case vr:case r_:case Es:return{byteLength:2,components:1};case uf:case hf:return{byteLength:2,components:4};case lo:case lf:case On:return{byteLength:4,components:1};case a_:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${e}.`)}function vA(e,t,n,i,o,s,r){const a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Et,u=new WeakMap;let h;const f=new WeakMap;let d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(R,E){return d?new OffscreenCanvas(R,E):yr("canvas")}function g(R,E,z){let Z=1;const Q=Tt(R);if((Q.width>z||Q.height>z)&&(Z=z/Math.max(Q.width,Q.height)),Z<1)if(typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&R instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&R instanceof ImageBitmap||typeof VideoFrame<"u"&&R instanceof VideoFrame){const q=Math.floor(Z*Q.width),vt=Math.floor(Z*Q.height);h===void 0&&(h=p(q,vt));const rt=E?p(q,vt):h;return rt.width=q,rt.height=vt,rt.getContext("2d").drawImage(R,0,0,q,vt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+Q.width+"x"+Q.height+") to ("+q+"x"+vt+")."),rt}else return"data"in R&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+Q.width+"x"+Q.height+")."),R;return R}function m(R){return R.generateMipmaps}function _(R){e.generateMipmap(R)}function v(R){return R.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:R.isWebGL3DRenderTarget?e.TEXTURE_3D:R.isWebGLArrayRenderTarget||R.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function x(R,E,z,Z,Q=!1){if(R!==null){if(e[R]!==void 0)return e[R];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+R+"'")}let q=E;if(E===e.RED&&(z===e.FLOAT&&(q=e.R32F),z===e.HALF_FLOAT&&(q=e.R16F),z===e.UNSIGNED_BYTE&&(q=e.R8)),E===e.RED_INTEGER&&(z===e.UNSIGNED_BYTE&&(q=e.R8UI),z===e.UNSIGNED_SHORT&&(q=e.R16UI),z===e.UNSIGNED_INT&&(q=e.R32UI),z===e.BYTE&&(q=e.R8I),z===e.SHORT&&(q=e.R16I),z===e.INT&&(q=e.R32I)),E===e.RG&&(z===e.FLOAT&&(q=e.RG32F),z===e.HALF_FLOAT&&(q=e.RG16F),z===e.UNSIGNED_BYTE&&(q=e.RG8)),E===e.RG_INTEGER&&(z===e.UNSIGNED_BYTE&&(q=e.RG8UI),z===e.UNSIGNED_SHORT&&(q=e.RG16UI),z===e.UNSIGNED_INT&&(q=e.RG32UI),z===e.BYTE&&(q=e.RG8I),z===e.SHORT&&(q=e.RG16I),z===e.INT&&(q=e.RG32I)),E===e.RGB_INTEGER&&(z===e.UNSIGNED_BYTE&&(q=e.RGB8UI),z===e.UNSIGNED_SHORT&&(q=e.RGB16UI),z===e.UNSIGNED_INT&&(q=e.RGB32UI),z===e.BYTE&&(q=e.RGB8I),z===e.SHORT&&(q=e.RGB16I),z===e.INT&&(q=e.RGB32I)),E===e.RGBA_INTEGER&&(z===e.UNSIGNED_BYTE&&(q=e.RGBA8UI),z===e.UNSIGNED_SHORT&&(q=e.RGBA16UI),z===e.UNSIGNED_INT&&(q=e.RGBA32UI),z===e.BYTE&&(q=e.RGBA8I),z===e.SHORT&&(q=e.RGBA16I),z===e.INT&&(q=e.RGBA32I)),E===e.RGB&&z===e.UNSIGNED_INT_5_9_9_9_REV&&(q=e.RGB9_E5),E===e.RGBA){const vt=Q?Hc:qt.getTransfer(Z);z===e.FLOAT&&(q=e.RGBA32F),z===e.HALF_FLOAT&&(q=e.RGBA16F),z===e.UNSIGNED_BYTE&&(q=vt===re?e.SRGB8_ALPHA8:e.RGBA8),z===e.UNSIGNED_SHORT_4_4_4_4&&(q=e.RGBA4),z===e.UNSIGNED_SHORT_5_5_5_1&&(q=e.RGB5_A1)}return(q===e.R16F||q===e.R32F||q===e.RG16F||q===e.RG32F||q===e.RGBA16F||q===e.RGBA32F)&&t.get("EXT_color_buffer_float"),q}function M(R,E){let z;return R?E===null||E===lo||E===fs?z=e.DEPTH24_STENCIL8:E===On?z=e.DEPTH32F_STENCIL8:E===vr&&(z=e.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===lo||E===fs?z=e.DEPTH_COMPONENT24:E===On?z=e.DEPTH_COMPONENT32F:E===vr&&(z=e.DEPTH_COMPONENT16),z}function b(R,E){return m(R)===!0||R.isFramebufferTexture&&R.minFilter!==Ve&&R.minFilter!==xe?Math.log2(Math.max(E.width,E.height))+1:R.mipmaps!==void 0&&R.mipmaps.length>0?R.mipmaps.length:R.isCompressedTexture&&Array.isArray(R.image)?E.mipmaps.length:1}function w(R){const E=R.target;E.removeEventListener("dispose",w),C(E),E.isVideoTexture&&u.delete(E)}function A(R){const E=R.target;E.removeEventListener("dispose",A),S(E)}function C(R){const E=i.get(R);if(E.__webglInit===void 0)return;const z=R.source,Z=f.get(z);if(Z){const Q=Z[E.__cacheKey];Q.usedTimes--,Q.usedTimes===0&&y(R),Object.keys(Z).length===0&&f.delete(z)}i.remove(R)}function y(R){const E=i.get(R);e.deleteTexture(E.__webglTexture);const z=R.source,Z=f.get(z);delete Z[E.__cacheKey],r.memory.textures--}function S(R){const E=i.get(R);if(R.depthTexture&&(R.depthTexture.dispose(),i.remove(R.depthTexture)),R.isWebGLCubeRenderTarget)for(let Z=0;Z<6;Z++){if(Array.isArray(E.__webglFramebuffer[Z]))for(let Q=0;Q<E.__webglFramebuffer[Z].length;Q++)e.deleteFramebuffer(E.__webglFramebuffer[Z][Q]);else e.deleteFramebuffer(E.__webglFramebuffer[Z]);E.__webglDepthbuffer&&e.deleteRenderbuffer(E.__webglDepthbuffer[Z])}else{if(Array.isArray(E.__webglFramebuffer))for(let Z=0;Z<E.__webglFramebuffer.length;Z++)e.deleteFramebuffer(E.__webglFramebuffer[Z]);else e.deleteFramebuffer(E.__webglFramebuffer);if(E.__webglDepthbuffer&&e.deleteRenderbuffer(E.__webglDepthbuffer),E.__webglMultisampledFramebuffer&&e.deleteFramebuffer(E.__webglMultisampledFramebuffer),E.__webglColorRenderbuffer)for(let Z=0;Z<E.__webglColorRenderbuffer.length;Z++)E.__webglColorRenderbuffer[Z]&&e.deleteRenderbuffer(E.__webglColorRenderbuffer[Z]);E.__webglDepthRenderbuffer&&e.deleteRenderbuffer(E.__webglDepthRenderbuffer)}const z=R.textures;for(let Z=0,Q=z.length;Z<Q;Z++){const q=i.get(z[Z]);q.__webglTexture&&(e.deleteTexture(q.__webglTexture),r.memory.textures--),i.remove(z[Z])}i.remove(R)}let P=0;function L(){P=0}function D(){const R=P;return R>=o.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+R+" texture units while this GPU supports only "+o.maxTextures),P+=1,R}function B(R){const E=[];return E.push(R.wrapS),E.push(R.wrapT),E.push(R.wrapR||0),E.push(R.magFilter),E.push(R.minFilter),E.push(R.anisotropy),E.push(R.internalFormat),E.push(R.format),E.push(R.type),E.push(R.generateMipmaps),E.push(R.premultiplyAlpha),E.push(R.flipY),E.push(R.unpackAlignment),E.push(R.colorSpace),E.join()}function V(R,E){const z=i.get(R);if(R.isVideoTexture&&Rt(R),R.isRenderTargetTexture===!1&&R.version>0&&z.__version!==R.version){const Z=R.image;if(Z===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Z.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{X(z,R,E);return}}n.bindTexture(e.TEXTURE_2D,z.__webglTexture,e.TEXTURE0+E)}function H(R,E){const z=i.get(R);if(R.version>0&&z.__version!==R.version){X(z,R,E);return}n.bindTexture(e.TEXTURE_2D_ARRAY,z.__webglTexture,e.TEXTURE0+E)}function Y(R,E){const z=i.get(R);if(R.version>0&&z.__version!==R.version){X(z,R,E);return}n.bindTexture(e.TEXTURE_3D,z.__webglTexture,e.TEXTURE0+E)}function k(R,E){const z=i.get(R);if(R.version>0&&z.__version!==R.version){K(z,R,E);return}n.bindTexture(e.TEXTURE_CUBE_MAP,z.__webglTexture,e.TEXTURE0+E)}const j={[Cn]:e.REPEAT,[io]:e.CLAMP_TO_EDGE,[Hu]:e.MIRRORED_REPEAT},ot={[Ve]:e.NEAREST,[Vv]:e.NEAREST_MIPMAP_NEAREST,[Wr]:e.NEAREST_MIPMAP_LINEAR,[xe]:e.LINEAR,[hl]:e.LINEAR_MIPMAP_NEAREST,[Ti]:e.LINEAR_MIPMAP_LINEAR},at={[Zv]:e.NEVER,[nS]:e.ALWAYS,[Jv]:e.LESS,[p_]:e.LEQUAL,[Qv]:e.EQUAL,[eS]:e.GEQUAL,[jv]:e.GREATER,[tS]:e.NOTEQUAL};function wt(R,E){if(E.type===On&&t.has("OES_texture_float_linear")===!1&&(E.magFilter===xe||E.magFilter===hl||E.magFilter===Wr||E.magFilter===Ti||E.minFilter===xe||E.minFilter===hl||E.minFilter===Wr||E.minFilter===Ti)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),e.texParameteri(R,e.TEXTURE_WRAP_S,j[E.wrapS]),e.texParameteri(R,e.TEXTURE_WRAP_T,j[E.wrapT]),(R===e.TEXTURE_3D||R===e.TEXTURE_2D_ARRAY)&&e.texParameteri(R,e.TEXTURE_WRAP_R,j[E.wrapR]),e.texParameteri(R,e.TEXTURE_MAG_FILTER,ot[E.magFilter]),e.texParameteri(R,e.TEXTURE_MIN_FILTER,ot[E.minFilter]),E.compareFunction&&(e.texParameteri(R,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(R,e.TEXTURE_COMPARE_FUNC,at[E.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===Ve||E.minFilter!==Wr&&E.minFilter!==Ti||E.type===On&&t.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||i.get(E).__currentAnisotropy){const z=t.get("EXT_texture_filter_anisotropic");e.texParameterf(R,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,o.getMaxAnisotropy())),i.get(E).__currentAnisotropy=E.anisotropy}}}function At(R,E){let z=!1;R.__webglInit===void 0&&(R.__webglInit=!0,E.addEventListener("dispose",w));const Z=E.source;let Q=f.get(Z);Q===void 0&&(Q={},f.set(Z,Q));const q=B(E);if(q!==R.__cacheKey){Q[q]===void 0&&(Q[q]={texture:e.createTexture(),usedTimes:0},r.memory.textures++,z=!0),Q[q].usedTimes++;const vt=Q[R.__cacheKey];vt!==void 0&&(Q[R.__cacheKey].usedTimes--,vt.usedTimes===0&&y(E)),R.__cacheKey=q,R.__webglTexture=Q[q].texture}return z}function X(R,E,z){let Z=e.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(Z=e.TEXTURE_2D_ARRAY),E.isData3DTexture&&(Z=e.TEXTURE_3D);const Q=At(R,E),q=E.source;n.bindTexture(Z,R.__webglTexture,e.TEXTURE0+z);const vt=i.get(q);if(q.version!==vt.__version||Q===!0){n.activeTexture(e.TEXTURE0+z);const rt=qt.getPrimaries(qt.workingColorSpace),dt=E.colorSpace===ei?null:qt.getPrimaries(E.colorSpace),$t=E.colorSpace===ei||rt===dt?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,E.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,$t);let tt=g(E.image,!1,o.maxTextureSize);tt=fe(E,tt);const pt=s.convert(E.format,E.colorSpace),Ct=s.convert(E.type);let It=x(E.internalFormat,pt,Ct,E.colorSpace,E.isVideoTexture);wt(Z,E);let mt;const Xt=E.mipmaps,zt=E.isVideoTexture!==!0,ue=vt.__version===void 0||Q===!0,I=q.dataReady,st=b(E,tt);if(E.isDepthTexture)It=M(E.format===ds,E.type),ue&&(zt?n.texStorage2D(e.TEXTURE_2D,1,It,tt.width,tt.height):n.texImage2D(e.TEXTURE_2D,0,It,tt.width,tt.height,0,pt,Ct,null));else if(E.isDataTexture)if(Xt.length>0){zt&&ue&&n.texStorage2D(e.TEXTURE_2D,st,It,Xt[0].width,Xt[0].height);for(let $=0,J=Xt.length;$<J;$++)mt=Xt[$],zt?I&&n.texSubImage2D(e.TEXTURE_2D,$,0,0,mt.width,mt.height,pt,Ct,mt.data):n.texImage2D(e.TEXTURE_2D,$,It,mt.width,mt.height,0,pt,Ct,mt.data);E.generateMipmaps=!1}else zt?(ue&&n.texStorage2D(e.TEXTURE_2D,st,It,tt.width,tt.height),I&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,tt.width,tt.height,pt,Ct,tt.data)):n.texImage2D(e.TEXTURE_2D,0,It,tt.width,tt.height,0,pt,Ct,tt.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){zt&&ue&&n.texStorage3D(e.TEXTURE_2D_ARRAY,st,It,Xt[0].width,Xt[0].height,tt.depth);for(let $=0,J=Xt.length;$<J;$++)if(mt=Xt[$],E.format!==Fe)if(pt!==null)if(zt){if(I)if(E.layerUpdates.size>0){const ht=Ap(mt.width,mt.height,E.format,E.type);for(const lt of E.layerUpdates){const Ft=mt.data.subarray(lt*ht/mt.data.BYTES_PER_ELEMENT,(lt+1)*ht/mt.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,$,0,0,lt,mt.width,mt.height,1,pt,Ft)}E.clearLayerUpdates()}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,$,0,0,0,mt.width,mt.height,tt.depth,pt,mt.data)}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,$,It,mt.width,mt.height,tt.depth,0,mt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else zt?I&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,$,0,0,0,mt.width,mt.height,tt.depth,pt,Ct,mt.data):n.texImage3D(e.TEXTURE_2D_ARRAY,$,It,mt.width,mt.height,tt.depth,0,pt,Ct,mt.data)}else{zt&&ue&&n.texStorage2D(e.TEXTURE_2D,st,It,Xt[0].width,Xt[0].height);for(let $=0,J=Xt.length;$<J;$++)mt=Xt[$],E.format!==Fe?pt!==null?zt?I&&n.compressedTexSubImage2D(e.TEXTURE_2D,$,0,0,mt.width,mt.height,pt,mt.data):n.compressedTexImage2D(e.TEXTURE_2D,$,It,mt.width,mt.height,0,mt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):zt?I&&n.texSubImage2D(e.TEXTURE_2D,$,0,0,mt.width,mt.height,pt,Ct,mt.data):n.texImage2D(e.TEXTURE_2D,$,It,mt.width,mt.height,0,pt,Ct,mt.data)}else if(E.isDataArrayTexture)if(zt){if(ue&&n.texStorage3D(e.TEXTURE_2D_ARRAY,st,It,tt.width,tt.height,tt.depth),I)if(E.layerUpdates.size>0){const $=Ap(tt.width,tt.height,E.format,E.type);for(const J of E.layerUpdates){const ht=tt.data.subarray(J*$/tt.data.BYTES_PER_ELEMENT,(J+1)*$/tt.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,J,tt.width,tt.height,1,pt,Ct,ht)}E.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,tt.width,tt.height,tt.depth,pt,Ct,tt.data)}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,It,tt.width,tt.height,tt.depth,0,pt,Ct,tt.data);else if(E.isData3DTexture)zt?(ue&&n.texStorage3D(e.TEXTURE_3D,st,It,tt.width,tt.height,tt.depth),I&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,tt.width,tt.height,tt.depth,pt,Ct,tt.data)):n.texImage3D(e.TEXTURE_3D,0,It,tt.width,tt.height,tt.depth,0,pt,Ct,tt.data);else if(E.isFramebufferTexture){if(ue)if(zt)n.texStorage2D(e.TEXTURE_2D,st,It,tt.width,tt.height);else{let $=tt.width,J=tt.height;for(let ht=0;ht<st;ht++)n.texImage2D(e.TEXTURE_2D,ht,It,$,J,0,pt,Ct,null),$>>=1,J>>=1}}else if(Xt.length>0){if(zt&&ue){const $=Tt(Xt[0]);n.texStorage2D(e.TEXTURE_2D,st,It,$.width,$.height)}for(let $=0,J=Xt.length;$<J;$++)mt=Xt[$],zt?I&&n.texSubImage2D(e.TEXTURE_2D,$,0,0,pt,Ct,mt):n.texImage2D(e.TEXTURE_2D,$,It,pt,Ct,mt);E.generateMipmaps=!1}else if(zt){if(ue){const $=Tt(tt);n.texStorage2D(e.TEXTURE_2D,st,It,$.width,$.height)}I&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,pt,Ct,tt)}else n.texImage2D(e.TEXTURE_2D,0,It,pt,Ct,tt);m(E)&&_(Z),vt.__version=q.version,E.onUpdate&&E.onUpdate(E)}R.__version=E.version}function K(R,E,z){if(E.image.length!==6)return;const Z=At(R,E),Q=E.source;n.bindTexture(e.TEXTURE_CUBE_MAP,R.__webglTexture,e.TEXTURE0+z);const q=i.get(Q);if(Q.version!==q.__version||Z===!0){n.activeTexture(e.TEXTURE0+z);const vt=qt.getPrimaries(qt.workingColorSpace),rt=E.colorSpace===ei?null:qt.getPrimaries(E.colorSpace),dt=E.colorSpace===ei||vt===rt?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,E.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,dt);const $t=E.isCompressedTexture||E.image[0].isCompressedTexture,tt=E.image[0]&&E.image[0].isDataTexture,pt=[];for(let J=0;J<6;J++)!$t&&!tt?pt[J]=g(E.image[J],!0,o.maxCubemapSize):pt[J]=tt?E.image[J].image:E.image[J],pt[J]=fe(E,pt[J]);const Ct=pt[0],It=s.convert(E.format,E.colorSpace),mt=s.convert(E.type),Xt=x(E.internalFormat,It,mt,E.colorSpace),zt=E.isVideoTexture!==!0,ue=q.__version===void 0||Z===!0,I=Q.dataReady;let st=b(E,Ct);wt(e.TEXTURE_CUBE_MAP,E);let $;if($t){zt&&ue&&n.texStorage2D(e.TEXTURE_CUBE_MAP,st,Xt,Ct.width,Ct.height);for(let J=0;J<6;J++){$=pt[J].mipmaps;for(let ht=0;ht<$.length;ht++){const lt=$[ht];E.format!==Fe?It!==null?zt?I&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,ht,0,0,lt.width,lt.height,It,lt.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,ht,Xt,lt.width,lt.height,0,lt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):zt?I&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,ht,0,0,lt.width,lt.height,It,mt,lt.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,ht,Xt,lt.width,lt.height,0,It,mt,lt.data)}}}else{if($=E.mipmaps,zt&&ue){$.length>0&&st++;const J=Tt(pt[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,st,Xt,J.width,J.height)}for(let J=0;J<6;J++)if(tt){zt?I&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,0,0,pt[J].width,pt[J].height,It,mt,pt[J].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,Xt,pt[J].width,pt[J].height,0,It,mt,pt[J].data);for(let ht=0;ht<$.length;ht++){const Ft=$[ht].image[J].image;zt?I&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,ht+1,0,0,Ft.width,Ft.height,It,mt,Ft.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,ht+1,Xt,Ft.width,Ft.height,0,It,mt,Ft.data)}}else{zt?I&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,0,0,It,mt,pt[J]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,Xt,It,mt,pt[J]);for(let ht=0;ht<$.length;ht++){const lt=$[ht];zt?I&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,ht+1,0,0,It,mt,lt.image[J]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,ht+1,Xt,It,mt,lt.image[J])}}}m(E)&&_(e.TEXTURE_CUBE_MAP),q.__version=Q.version,E.onUpdate&&E.onUpdate(E)}R.__version=E.version}function ct(R,E,z,Z,Q,q){const vt=s.convert(z.format,z.colorSpace),rt=s.convert(z.type),dt=x(z.internalFormat,vt,rt,z.colorSpace),$t=i.get(E),tt=i.get(z);if(tt.__renderTarget=E,!$t.__hasExternalTextures){const pt=Math.max(1,E.width>>q),Ct=Math.max(1,E.height>>q);Q===e.TEXTURE_3D||Q===e.TEXTURE_2D_ARRAY?n.texImage3D(Q,q,dt,pt,Ct,E.depth,0,vt,rt,null):n.texImage2D(Q,q,dt,pt,Ct,0,vt,rt,null)}n.bindFramebuffer(e.FRAMEBUFFER,R),Vt(E)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,Z,Q,tt.__webglTexture,0,Wt(E)):(Q===e.TEXTURE_2D||Q>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&Q<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,Z,Q,tt.__webglTexture,q),n.bindFramebuffer(e.FRAMEBUFFER,null)}function nt(R,E,z){if(e.bindRenderbuffer(e.RENDERBUFFER,R),E.depthBuffer){const Z=E.depthTexture,Q=Z&&Z.isDepthTexture?Z.type:null,q=M(E.stencilBuffer,Q),vt=E.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,rt=Wt(E);Vt(E)?a.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,rt,q,E.width,E.height):z?e.renderbufferStorageMultisample(e.RENDERBUFFER,rt,q,E.width,E.height):e.renderbufferStorage(e.RENDERBUFFER,q,E.width,E.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,vt,e.RENDERBUFFER,R)}else{const Z=E.textures;for(let Q=0;Q<Z.length;Q++){const q=Z[Q],vt=s.convert(q.format,q.colorSpace),rt=s.convert(q.type),dt=x(q.internalFormat,vt,rt,q.colorSpace),$t=Wt(E);z&&Vt(E)===!1?e.renderbufferStorageMultisample(e.RENDERBUFFER,$t,dt,E.width,E.height):Vt(E)?a.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,$t,dt,E.width,E.height):e.renderbufferStorage(e.RENDERBUFFER,dt,E.width,E.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function xt(R,E){if(E&&E.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(n.bindFramebuffer(e.FRAMEBUFFER,R),!(E.depthTexture&&E.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const Z=i.get(E.depthTexture);Z.__renderTarget=E,(!Z.__webglTexture||E.depthTexture.image.width!==E.width||E.depthTexture.image.height!==E.height)&&(E.depthTexture.image.width=E.width,E.depthTexture.image.height=E.height,E.depthTexture.needsUpdate=!0),V(E.depthTexture,0);const Q=Z.__webglTexture,q=Wt(E);if(E.depthTexture.format===is)Vt(E)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,Q,0,q):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,Q,0);else if(E.depthTexture.format===ds)Vt(E)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,Q,0,q):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,Q,0);else throw new Error("Unknown depthTexture format")}function bt(R){const E=i.get(R),z=R.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==R.depthTexture){const Z=R.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),Z){const Q=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,Z.removeEventListener("dispose",Q)};Z.addEventListener("dispose",Q),E.__depthDisposeCallback=Q}E.__boundDepthTexture=Z}if(R.depthTexture&&!E.__autoAllocateDepthBuffer){if(z)throw new Error("target.depthTexture not supported in Cube render targets");xt(E.__webglFramebuffer,R)}else if(z){E.__webglDepthbuffer=[];for(let Z=0;Z<6;Z++)if(n.bindFramebuffer(e.FRAMEBUFFER,E.__webglFramebuffer[Z]),E.__webglDepthbuffer[Z]===void 0)E.__webglDepthbuffer[Z]=e.createRenderbuffer(),nt(E.__webglDepthbuffer[Z],R,!1);else{const Q=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,q=E.__webglDepthbuffer[Z];e.bindRenderbuffer(e.RENDERBUFFER,q),e.framebufferRenderbuffer(e.FRAMEBUFFER,Q,e.RENDERBUFFER,q)}}else if(n.bindFramebuffer(e.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=e.createRenderbuffer(),nt(E.__webglDepthbuffer,R,!1);else{const Z=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,Q=E.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,Q),e.framebufferRenderbuffer(e.FRAMEBUFFER,Z,e.RENDERBUFFER,Q)}n.bindFramebuffer(e.FRAMEBUFFER,null)}function Lt(R,E,z){const Z=i.get(R);E!==void 0&&ct(Z.__webglFramebuffer,R,R.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),z!==void 0&&bt(R)}function Qt(R){const E=R.texture,z=i.get(R),Z=i.get(E);R.addEventListener("dispose",A);const Q=R.textures,q=R.isWebGLCubeRenderTarget===!0,vt=Q.length>1;if(vt||(Z.__webglTexture===void 0&&(Z.__webglTexture=e.createTexture()),Z.__version=E.version,r.memory.textures++),q){z.__webglFramebuffer=[];for(let rt=0;rt<6;rt++)if(E.mipmaps&&E.mipmaps.length>0){z.__webglFramebuffer[rt]=[];for(let dt=0;dt<E.mipmaps.length;dt++)z.__webglFramebuffer[rt][dt]=e.createFramebuffer()}else z.__webglFramebuffer[rt]=e.createFramebuffer()}else{if(E.mipmaps&&E.mipmaps.length>0){z.__webglFramebuffer=[];for(let rt=0;rt<E.mipmaps.length;rt++)z.__webglFramebuffer[rt]=e.createFramebuffer()}else z.__webglFramebuffer=e.createFramebuffer();if(vt)for(let rt=0,dt=Q.length;rt<dt;rt++){const $t=i.get(Q[rt]);$t.__webglTexture===void 0&&($t.__webglTexture=e.createTexture(),r.memory.textures++)}if(R.samples>0&&Vt(R)===!1){z.__webglMultisampledFramebuffer=e.createFramebuffer(),z.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let rt=0;rt<Q.length;rt++){const dt=Q[rt];z.__webglColorRenderbuffer[rt]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,z.__webglColorRenderbuffer[rt]);const $t=s.convert(dt.format,dt.colorSpace),tt=s.convert(dt.type),pt=x(dt.internalFormat,$t,tt,dt.colorSpace,R.isXRRenderTarget===!0),Ct=Wt(R);e.renderbufferStorageMultisample(e.RENDERBUFFER,Ct,pt,R.width,R.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+rt,e.RENDERBUFFER,z.__webglColorRenderbuffer[rt])}e.bindRenderbuffer(e.RENDERBUFFER,null),R.depthBuffer&&(z.__webglDepthRenderbuffer=e.createRenderbuffer(),nt(z.__webglDepthRenderbuffer,R,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(q){n.bindTexture(e.TEXTURE_CUBE_MAP,Z.__webglTexture),wt(e.TEXTURE_CUBE_MAP,E);for(let rt=0;rt<6;rt++)if(E.mipmaps&&E.mipmaps.length>0)for(let dt=0;dt<E.mipmaps.length;dt++)ct(z.__webglFramebuffer[rt][dt],R,E,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,dt);else ct(z.__webglFramebuffer[rt],R,E,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0);m(E)&&_(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(vt){for(let rt=0,dt=Q.length;rt<dt;rt++){const $t=Q[rt],tt=i.get($t);n.bindTexture(e.TEXTURE_2D,tt.__webglTexture),wt(e.TEXTURE_2D,$t),ct(z.__webglFramebuffer,R,$t,e.COLOR_ATTACHMENT0+rt,e.TEXTURE_2D,0),m($t)&&_(e.TEXTURE_2D)}n.unbindTexture()}else{let rt=e.TEXTURE_2D;if((R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(rt=R.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(rt,Z.__webglTexture),wt(rt,E),E.mipmaps&&E.mipmaps.length>0)for(let dt=0;dt<E.mipmaps.length;dt++)ct(z.__webglFramebuffer[dt],R,E,e.COLOR_ATTACHMENT0,rt,dt);else ct(z.__webglFramebuffer,R,E,e.COLOR_ATTACHMENT0,rt,0);m(E)&&_(rt),n.unbindTexture()}R.depthBuffer&&bt(R)}function Ut(R){const E=R.textures;for(let z=0,Z=E.length;z<Z;z++){const Q=E[z];if(m(Q)){const q=v(R),vt=i.get(Q).__webglTexture;n.bindTexture(q,vt),_(q),n.unbindTexture()}}}const Ot=[],O=[];function rn(R){if(R.samples>0){if(Vt(R)===!1){const E=R.textures,z=R.width,Z=R.height;let Q=e.COLOR_BUFFER_BIT;const q=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,vt=i.get(R),rt=E.length>1;if(rt)for(let dt=0;dt<E.length;dt++)n.bindFramebuffer(e.FRAMEBUFFER,vt.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+dt,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,vt.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+dt,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,vt.__webglMultisampledFramebuffer),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,vt.__webglFramebuffer);for(let dt=0;dt<E.length;dt++){if(R.resolveDepthBuffer&&(R.depthBuffer&&(Q|=e.DEPTH_BUFFER_BIT),R.stencilBuffer&&R.resolveStencilBuffer&&(Q|=e.STENCIL_BUFFER_BIT)),rt){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,vt.__webglColorRenderbuffer[dt]);const $t=i.get(E[dt]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,$t,0)}e.blitFramebuffer(0,0,z,Z,0,0,z,Z,Q,e.NEAREST),c===!0&&(Ot.length=0,O.length=0,Ot.push(e.COLOR_ATTACHMENT0+dt),R.depthBuffer&&R.resolveDepthBuffer===!1&&(Ot.push(q),O.push(q),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,O)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Ot))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),rt)for(let dt=0;dt<E.length;dt++){n.bindFramebuffer(e.FRAMEBUFFER,vt.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+dt,e.RENDERBUFFER,vt.__webglColorRenderbuffer[dt]);const $t=i.get(E[dt]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,vt.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+dt,e.TEXTURE_2D,$t,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,vt.__webglMultisampledFramebuffer)}else if(R.depthBuffer&&R.resolveDepthBuffer===!1&&c){const E=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[E])}}}function Wt(R){return Math.min(o.maxSamples,R.samples)}function Vt(R){const E=i.get(R);return R.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function Rt(R){const E=r.render.frame;u.get(R)!==E&&(u.set(R,E),R.update())}function fe(R,E){const z=R.colorSpace,Z=R.format,Q=R.type;return R.isCompressedTexture===!0||R.isVideoTexture===!0||z!==ws&&z!==ei&&(qt.getTransfer(z)===re?(Z!==Fe||Q!==Wn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",z)),E}function Tt(R){return typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement?(l.width=R.naturalWidth||R.width,l.height=R.naturalHeight||R.height):typeof VideoFrame<"u"&&R instanceof VideoFrame?(l.width=R.displayWidth,l.height=R.displayHeight):(l.width=R.width,l.height=R.height),l}this.allocateTextureUnit=D,this.resetTextureUnits=L,this.setTexture2D=V,this.setTexture2DArray=H,this.setTexture3D=Y,this.setTextureCube=k,this.rebindTextures=Lt,this.setupRenderTarget=Qt,this.updateRenderTargetMipmap=Ut,this.updateMultisampleRenderTarget=rn,this.setupDepthRenderbuffer=bt,this.setupFrameBufferTexture=ct,this.useMultisampledRTT=Vt}function SA(e,t){function n(i,o=ei){let s;const r=qt.getTransfer(o);if(i===Wn)return e.UNSIGNED_BYTE;if(i===uf)return e.UNSIGNED_SHORT_4_4_4_4;if(i===hf)return e.UNSIGNED_SHORT_5_5_5_1;if(i===a_)return e.UNSIGNED_INT_5_9_9_9_REV;if(i===s_)return e.BYTE;if(i===r_)return e.SHORT;if(i===vr)return e.UNSIGNED_SHORT;if(i===lf)return e.INT;if(i===lo)return e.UNSIGNED_INT;if(i===On)return e.FLOAT;if(i===Es)return e.HALF_FLOAT;if(i===c_)return e.ALPHA;if(i===l_)return e.RGB;if(i===Fe)return e.RGBA;if(i===u_)return e.LUMINANCE;if(i===h_)return e.LUMINANCE_ALPHA;if(i===is)return e.DEPTH_COMPONENT;if(i===ds)return e.DEPTH_STENCIL;if(i===ff)return e.RED;if(i===df)return e.RED_INTEGER;if(i===f_)return e.RG;if(i===pf)return e.RG_INTEGER;if(i===mf)return e.RGBA_INTEGER;if(i===Ha||i===za||i===Ga||i===Wa)if(r===re)if(s=t.get("WEBGL_compressed_texture_s3tc_srgb"),s!==null){if(i===Ha)return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===za)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Ga)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Wa)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(s=t.get("WEBGL_compressed_texture_s3tc"),s!==null){if(i===Ha)return s.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===za)return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Ga)return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Wa)return s.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===zu||i===Gu||i===Wu||i===Vu)if(s=t.get("WEBGL_compressed_texture_pvrtc"),s!==null){if(i===zu)return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===Gu)return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===Wu)return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===Vu)return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===Xu||i===Yu||i===$u)if(s=t.get("WEBGL_compressed_texture_etc"),s!==null){if(i===Xu||i===Yu)return r===re?s.COMPRESSED_SRGB8_ETC2:s.COMPRESSED_RGB8_ETC2;if(i===$u)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:s.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===qu||i===Ku||i===Zu||i===Ju||i===Qu||i===ju||i===th||i===eh||i===nh||i===ih||i===oh||i===sh||i===rh||i===ah)if(s=t.get("WEBGL_compressed_texture_astc"),s!==null){if(i===qu)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:s.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===Ku)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:s.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===Zu)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:s.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===Ju)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:s.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===Qu)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:s.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===ju)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:s.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===th)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:s.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===eh)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:s.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===nh)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:s.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===ih)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:s.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===oh)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:s.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===sh)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:s.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===rh)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:s.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===ah)return r===re?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:s.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===Va||i===ch||i===lh)if(s=t.get("EXT_texture_compression_bptc"),s!==null){if(i===Va)return r===re?s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:s.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===ch)return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===lh)return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===d_||i===uh||i===hh||i===fh)if(s=t.get("EXT_texture_compression_rgtc"),s!==null){if(i===Va)return s.COMPRESSED_RED_RGTC1_EXT;if(i===uh)return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===hh)return s.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===fh)return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===fs?e.UNSIGNED_INT_24_8:e[i]!==void 0?e[i]:null}return{convert:n}}class yA extends qe{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}}class Ai extends Me{constructor(){super(),this.isGroup=!0,this.type="Group"}}const EA={type:"move"};class Bl{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ai,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ai,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new N,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new N),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ai,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new N,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new N),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const n=this._hand;if(n)for(const i of t.hand.values())this._getHandJoint(n,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,n,i){let o=null,s=null,r=null;const a=this._targetRay,c=this._grip,l=this._hand;if(t&&n.session.visibilityState!=="visible-blurred"){if(l&&t.hand){r=!0;for(const g of t.hand.values()){const m=n.getJointPose(g,i),_=this._getHandJoint(l,g);m!==null&&(_.matrix.fromArray(m.transform.matrix),_.matrix.decompose(_.position,_.rotation,_.scale),_.matrixWorldNeedsUpdate=!0,_.jointRadius=m.radius),_.visible=m!==null}const u=l.joints["index-finger-tip"],h=l.joints["thumb-tip"],f=u.position.distanceTo(h.position),d=.02,p=.005;l.inputState.pinching&&f>d+p?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=d-p&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(s=n.getPose(t.gripSpace,i),s!==null&&(c.matrix.fromArray(s.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,s.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(s.linearVelocity)):c.hasLinearVelocity=!1,s.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(s.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(o=n.getPose(t.targetRaySpace,i),o===null&&s!==null&&(o=s),o!==null&&(a.matrix.fromArray(o.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,o.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(o.linearVelocity)):a.hasLinearVelocity=!1,o.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(o.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(EA)))}return a!==null&&(a.visible=o!==null),c!==null&&(c.visible=s!==null),l!==null&&(l.visible=r!==null),this}_getHandJoint(t,n){if(t.joints[n.jointName]===void 0){const i=new Ai;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[n.jointName]=i,t.add(i)}return t.joints[n.jointName]}}const wA=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,TA=`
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

}`;class AA{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,n,i){if(this.texture===null){const o=new Pe,s=t.properties.get(o);s.__webglTexture=n.texture,(n.depthNear!=i.depthNear||n.depthFar!=i.depthFar)&&(this.depthNear=n.depthNear,this.depthFar=n.depthFar),this.texture=o}}getMesh(t){if(this.texture!==null&&this.mesh===null){const n=t.cameras[0].viewport,i=new In({vertexShader:wA,fragmentShader:TA,uniforms:{depthColor:{value:this.texture},depthWidth:{value:n.z},depthHeight:{value:n.w}}});this.mesh=new Nt(new zi(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class bA extends Ts{constructor(t,n){super();const i=this;let o=null,s=1,r=null,a="local-floor",c=1,l=null,u=null,h=null,f=null,d=null,p=null;const g=new AA,m=n.getContextAttributes();let _=null,v=null;const x=[],M=[],b=new Et;let w=null;const A=new qe;A.viewport=new oe;const C=new qe;C.viewport=new oe;const y=[A,C],S=new yA;let P=null,L=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(X){let K=x[X];return K===void 0&&(K=new Bl,x[X]=K),K.getTargetRaySpace()},this.getControllerGrip=function(X){let K=x[X];return K===void 0&&(K=new Bl,x[X]=K),K.getGripSpace()},this.getHand=function(X){let K=x[X];return K===void 0&&(K=new Bl,x[X]=K),K.getHandSpace()};function D(X){const K=M.indexOf(X.inputSource);if(K===-1)return;const ct=x[K];ct!==void 0&&(ct.update(X.inputSource,X.frame,l||r),ct.dispatchEvent({type:X.type,data:X.inputSource}))}function B(){o.removeEventListener("select",D),o.removeEventListener("selectstart",D),o.removeEventListener("selectend",D),o.removeEventListener("squeeze",D),o.removeEventListener("squeezestart",D),o.removeEventListener("squeezeend",D),o.removeEventListener("end",B),o.removeEventListener("inputsourceschange",V);for(let X=0;X<x.length;X++){const K=M[X];K!==null&&(M[X]=null,x[X].disconnect(K))}P=null,L=null,g.reset(),t.setRenderTarget(_),d=null,f=null,h=null,o=null,v=null,At.stop(),i.isPresenting=!1,t.setPixelRatio(w),t.setSize(b.width,b.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(X){s=X,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(X){a=X,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||r},this.setReferenceSpace=function(X){l=X},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return h},this.getFrame=function(){return p},this.getSession=function(){return o},this.setSession=async function(X){if(o=X,o!==null){if(_=t.getRenderTarget(),o.addEventListener("select",D),o.addEventListener("selectstart",D),o.addEventListener("selectend",D),o.addEventListener("squeeze",D),o.addEventListener("squeezestart",D),o.addEventListener("squeezeend",D),o.addEventListener("end",B),o.addEventListener("inputsourceschange",V),m.xrCompatible!==!0&&await n.makeXRCompatible(),w=t.getPixelRatio(),t.getSize(b),o.renderState.layers===void 0){const K={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:s};d=new XRWebGLLayer(o,n,K),o.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),v=new Fi(d.framebufferWidth,d.framebufferHeight,{format:Fe,type:Wn,colorSpace:t.outputColorSpace,stencilBuffer:m.stencil})}else{let K=null,ct=null,nt=null;m.depth&&(nt=m.stencil?n.DEPTH24_STENCIL8:n.DEPTH_COMPONENT24,K=m.stencil?ds:is,ct=m.stencil?fs:lo);const xt={colorFormat:n.RGBA8,depthFormat:nt,scaleFactor:s};h=new XRWebGLBinding(o,n),f=h.createProjectionLayer(xt),o.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),v=new Fi(f.textureWidth,f.textureHeight,{format:Fe,type:Wn,depthTexture:new T_(f.textureWidth,f.textureHeight,ct,void 0,void 0,void 0,void 0,void 0,void 0,K),stencilBuffer:m.stencil,colorSpace:t.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}v.isXRRenderTarget=!0,this.setFoveation(c),l=null,r=await o.requestReferenceSpace(a),At.setContext(o),At.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(o!==null)return o.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function V(X){for(let K=0;K<X.removed.length;K++){const ct=X.removed[K],nt=M.indexOf(ct);nt>=0&&(M[nt]=null,x[nt].disconnect(ct))}for(let K=0;K<X.added.length;K++){const ct=X.added[K];let nt=M.indexOf(ct);if(nt===-1){for(let bt=0;bt<x.length;bt++)if(bt>=M.length){M.push(ct),nt=bt;break}else if(M[bt]===null){M[bt]=ct,nt=bt;break}if(nt===-1)break}const xt=x[nt];xt&&xt.connect(ct)}}const H=new N,Y=new N;function k(X,K,ct){H.setFromMatrixPosition(K.matrixWorld),Y.setFromMatrixPosition(ct.matrixWorld);const nt=H.distanceTo(Y),xt=K.projectionMatrix.elements,bt=ct.projectionMatrix.elements,Lt=xt[14]/(xt[10]-1),Qt=xt[14]/(xt[10]+1),Ut=(xt[9]+1)/xt[5],Ot=(xt[9]-1)/xt[5],O=(xt[8]-1)/xt[0],rn=(bt[8]+1)/bt[0],Wt=Lt*O,Vt=Lt*rn,Rt=nt/(-O+rn),fe=Rt*-O;if(K.matrixWorld.decompose(X.position,X.quaternion,X.scale),X.translateX(fe),X.translateZ(Rt),X.matrixWorld.compose(X.position,X.quaternion,X.scale),X.matrixWorldInverse.copy(X.matrixWorld).invert(),xt[10]===-1)X.projectionMatrix.copy(K.projectionMatrix),X.projectionMatrixInverse.copy(K.projectionMatrixInverse);else{const Tt=Lt+Rt,R=Qt+Rt,E=Wt-fe,z=Vt+(nt-fe),Z=Ut*Qt/R*Tt,Q=Ot*Qt/R*Tt;X.projectionMatrix.makePerspective(E,z,Z,Q,Tt,R),X.projectionMatrixInverse.copy(X.projectionMatrix).invert()}}function j(X,K){K===null?X.matrixWorld.copy(X.matrix):X.matrixWorld.multiplyMatrices(K.matrixWorld,X.matrix),X.matrixWorldInverse.copy(X.matrixWorld).invert()}this.updateCamera=function(X){if(o===null)return;let K=X.near,ct=X.far;g.texture!==null&&(g.depthNear>0&&(K=g.depthNear),g.depthFar>0&&(ct=g.depthFar)),S.near=C.near=A.near=K,S.far=C.far=A.far=ct,(P!==S.near||L!==S.far)&&(o.updateRenderState({depthNear:S.near,depthFar:S.far}),P=S.near,L=S.far),A.layers.mask=X.layers.mask|2,C.layers.mask=X.layers.mask|4,S.layers.mask=A.layers.mask|C.layers.mask;const nt=X.parent,xt=S.cameras;j(S,nt);for(let bt=0;bt<xt.length;bt++)j(xt[bt],nt);xt.length===2?k(S,A,C):S.projectionMatrix.copy(A.projectionMatrix),ot(X,S,nt)};function ot(X,K,ct){ct===null?X.matrix.copy(K.matrixWorld):(X.matrix.copy(ct.matrixWorld),X.matrix.invert(),X.matrix.multiply(K.matrixWorld)),X.matrix.decompose(X.position,X.quaternion,X.scale),X.updateMatrixWorld(!0),X.projectionMatrix.copy(K.projectionMatrix),X.projectionMatrixInverse.copy(K.projectionMatrixInverse),X.isPerspectiveCamera&&(X.fov=Sr*2*Math.atan(1/X.projectionMatrix.elements[5]),X.zoom=1)}this.getCamera=function(){return S},this.getFoveation=function(){if(!(f===null&&d===null))return c},this.setFoveation=function(X){c=X,f!==null&&(f.fixedFoveation=X),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=X)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(S)};let at=null;function wt(X,K){if(u=K.getViewerPose(l||r),p=K,u!==null){const ct=u.views;d!==null&&(t.setRenderTargetFramebuffer(v,d.framebuffer),t.setRenderTarget(v));let nt=!1;ct.length!==S.cameras.length&&(S.cameras.length=0,nt=!0);for(let bt=0;bt<ct.length;bt++){const Lt=ct[bt];let Qt=null;if(d!==null)Qt=d.getViewport(Lt);else{const Ot=h.getViewSubImage(f,Lt);Qt=Ot.viewport,bt===0&&(t.setRenderTargetTextures(v,Ot.colorTexture,f.ignoreDepthValues?void 0:Ot.depthStencilTexture),t.setRenderTarget(v))}let Ut=y[bt];Ut===void 0&&(Ut=new qe,Ut.layers.enable(bt),Ut.viewport=new oe,y[bt]=Ut),Ut.matrix.fromArray(Lt.transform.matrix),Ut.matrix.decompose(Ut.position,Ut.quaternion,Ut.scale),Ut.projectionMatrix.fromArray(Lt.projectionMatrix),Ut.projectionMatrixInverse.copy(Ut.projectionMatrix).invert(),Ut.viewport.set(Qt.x,Qt.y,Qt.width,Qt.height),bt===0&&(S.matrix.copy(Ut.matrix),S.matrix.decompose(S.position,S.quaternion,S.scale)),nt===!0&&S.cameras.push(Ut)}const xt=o.enabledFeatures;if(xt&&xt.includes("depth-sensing")){const bt=h.getDepthInformation(ct[0]);bt&&bt.isValid&&bt.texture&&g.init(t,bt,o.renderState)}}for(let ct=0;ct<x.length;ct++){const nt=M[ct],xt=x[ct];nt!==null&&xt!==void 0&&xt.update(nt,K,l||r)}at&&at(X,K),K.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:K}),p=null}const At=new w_;At.setAnimationLoop(wt),this.setAnimationLoop=function(X){at=X},this.dispose=function(){}}}const Ki=new Pn,RA=new Zt;function CA(e,t){function n(m,_){m.matrixAutoUpdate===!0&&m.updateMatrix(),_.value.copy(m.matrix)}function i(m,_){_.color.getRGB(m.fogColor.value,S_(e)),_.isFog?(m.fogNear.value=_.near,m.fogFar.value=_.far):_.isFogExp2&&(m.fogDensity.value=_.density)}function o(m,_,v,x,M){_.isMeshBasicMaterial||_.isMeshLambertMaterial?s(m,_):_.isMeshToonMaterial?(s(m,_),h(m,_)):_.isMeshPhongMaterial?(s(m,_),u(m,_)):_.isMeshStandardMaterial?(s(m,_),f(m,_),_.isMeshPhysicalMaterial&&d(m,_,M)):_.isMeshMatcapMaterial?(s(m,_),p(m,_)):_.isMeshDepthMaterial?s(m,_):_.isMeshDistanceMaterial?(s(m,_),g(m,_)):_.isMeshNormalMaterial?s(m,_):_.isLineBasicMaterial?(r(m,_),_.isLineDashedMaterial&&a(m,_)):_.isPointsMaterial?c(m,_,v,x):_.isSpriteMaterial?l(m,_):_.isShadowMaterial?(m.color.value.copy(_.color),m.opacity.value=_.opacity):_.isShaderMaterial&&(_.uniformsNeedUpdate=!1)}function s(m,_){m.opacity.value=_.opacity,_.color&&m.diffuse.value.copy(_.color),_.emissive&&m.emissive.value.copy(_.emissive).multiplyScalar(_.emissiveIntensity),_.map&&(m.map.value=_.map,n(_.map,m.mapTransform)),_.alphaMap&&(m.alphaMap.value=_.alphaMap,n(_.alphaMap,m.alphaMapTransform)),_.bumpMap&&(m.bumpMap.value=_.bumpMap,n(_.bumpMap,m.bumpMapTransform),m.bumpScale.value=_.bumpScale,_.side===We&&(m.bumpScale.value*=-1)),_.normalMap&&(m.normalMap.value=_.normalMap,n(_.normalMap,m.normalMapTransform),m.normalScale.value.copy(_.normalScale),_.side===We&&m.normalScale.value.negate()),_.displacementMap&&(m.displacementMap.value=_.displacementMap,n(_.displacementMap,m.displacementMapTransform),m.displacementScale.value=_.displacementScale,m.displacementBias.value=_.displacementBias),_.emissiveMap&&(m.emissiveMap.value=_.emissiveMap,n(_.emissiveMap,m.emissiveMapTransform)),_.specularMap&&(m.specularMap.value=_.specularMap,n(_.specularMap,m.specularMapTransform)),_.alphaTest>0&&(m.alphaTest.value=_.alphaTest);const v=t.get(_),x=v.envMap,M=v.envMapRotation;x&&(m.envMap.value=x,Ki.copy(M),Ki.x*=-1,Ki.y*=-1,Ki.z*=-1,x.isCubeTexture&&x.isRenderTargetTexture===!1&&(Ki.y*=-1,Ki.z*=-1),m.envMapRotation.value.setFromMatrix4(RA.makeRotationFromEuler(Ki)),m.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=_.reflectivity,m.ior.value=_.ior,m.refractionRatio.value=_.refractionRatio),_.lightMap&&(m.lightMap.value=_.lightMap,m.lightMapIntensity.value=_.lightMapIntensity,n(_.lightMap,m.lightMapTransform)),_.aoMap&&(m.aoMap.value=_.aoMap,m.aoMapIntensity.value=_.aoMapIntensity,n(_.aoMap,m.aoMapTransform))}function r(m,_){m.diffuse.value.copy(_.color),m.opacity.value=_.opacity,_.map&&(m.map.value=_.map,n(_.map,m.mapTransform))}function a(m,_){m.dashSize.value=_.dashSize,m.totalSize.value=_.dashSize+_.gapSize,m.scale.value=_.scale}function c(m,_,v,x){m.diffuse.value.copy(_.color),m.opacity.value=_.opacity,m.size.value=_.size*v,m.scale.value=x*.5,_.map&&(m.map.value=_.map,n(_.map,m.uvTransform)),_.alphaMap&&(m.alphaMap.value=_.alphaMap,n(_.alphaMap,m.alphaMapTransform)),_.alphaTest>0&&(m.alphaTest.value=_.alphaTest)}function l(m,_){m.diffuse.value.copy(_.color),m.opacity.value=_.opacity,m.rotation.value=_.rotation,_.map&&(m.map.value=_.map,n(_.map,m.mapTransform)),_.alphaMap&&(m.alphaMap.value=_.alphaMap,n(_.alphaMap,m.alphaMapTransform)),_.alphaTest>0&&(m.alphaTest.value=_.alphaTest)}function u(m,_){m.specular.value.copy(_.specular),m.shininess.value=Math.max(_.shininess,1e-4)}function h(m,_){_.gradientMap&&(m.gradientMap.value=_.gradientMap)}function f(m,_){m.metalness.value=_.metalness,_.metalnessMap&&(m.metalnessMap.value=_.metalnessMap,n(_.metalnessMap,m.metalnessMapTransform)),m.roughness.value=_.roughness,_.roughnessMap&&(m.roughnessMap.value=_.roughnessMap,n(_.roughnessMap,m.roughnessMapTransform)),_.envMap&&(m.envMapIntensity.value=_.envMapIntensity)}function d(m,_,v){m.ior.value=_.ior,_.sheen>0&&(m.sheenColor.value.copy(_.sheenColor).multiplyScalar(_.sheen),m.sheenRoughness.value=_.sheenRoughness,_.sheenColorMap&&(m.sheenColorMap.value=_.sheenColorMap,n(_.sheenColorMap,m.sheenColorMapTransform)),_.sheenRoughnessMap&&(m.sheenRoughnessMap.value=_.sheenRoughnessMap,n(_.sheenRoughnessMap,m.sheenRoughnessMapTransform))),_.clearcoat>0&&(m.clearcoat.value=_.clearcoat,m.clearcoatRoughness.value=_.clearcoatRoughness,_.clearcoatMap&&(m.clearcoatMap.value=_.clearcoatMap,n(_.clearcoatMap,m.clearcoatMapTransform)),_.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=_.clearcoatRoughnessMap,n(_.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),_.clearcoatNormalMap&&(m.clearcoatNormalMap.value=_.clearcoatNormalMap,n(_.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(_.clearcoatNormalScale),_.side===We&&m.clearcoatNormalScale.value.negate())),_.dispersion>0&&(m.dispersion.value=_.dispersion),_.iridescence>0&&(m.iridescence.value=_.iridescence,m.iridescenceIOR.value=_.iridescenceIOR,m.iridescenceThicknessMinimum.value=_.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=_.iridescenceThicknessRange[1],_.iridescenceMap&&(m.iridescenceMap.value=_.iridescenceMap,n(_.iridescenceMap,m.iridescenceMapTransform)),_.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=_.iridescenceThicknessMap,n(_.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),_.transmission>0&&(m.transmission.value=_.transmission,m.transmissionSamplerMap.value=v.texture,m.transmissionSamplerSize.value.set(v.width,v.height),_.transmissionMap&&(m.transmissionMap.value=_.transmissionMap,n(_.transmissionMap,m.transmissionMapTransform)),m.thickness.value=_.thickness,_.thicknessMap&&(m.thicknessMap.value=_.thicknessMap,n(_.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=_.attenuationDistance,m.attenuationColor.value.copy(_.attenuationColor)),_.anisotropy>0&&(m.anisotropyVector.value.set(_.anisotropy*Math.cos(_.anisotropyRotation),_.anisotropy*Math.sin(_.anisotropyRotation)),_.anisotropyMap&&(m.anisotropyMap.value=_.anisotropyMap,n(_.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=_.specularIntensity,m.specularColor.value.copy(_.specularColor),_.specularColorMap&&(m.specularColorMap.value=_.specularColorMap,n(_.specularColorMap,m.specularColorMapTransform)),_.specularIntensityMap&&(m.specularIntensityMap.value=_.specularIntensityMap,n(_.specularIntensityMap,m.specularIntensityMapTransform))}function p(m,_){_.matcap&&(m.matcap.value=_.matcap)}function g(m,_){const v=t.get(_).light;m.referencePosition.value.setFromMatrixPosition(v.matrixWorld),m.nearDistance.value=v.shadow.camera.near,m.farDistance.value=v.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:o}}function PA(e,t,n,i){let o={},s={},r=[];const a=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(v,x){const M=x.program;i.uniformBlockBinding(v,M)}function l(v,x){let M=o[v.id];M===void 0&&(p(v),M=u(v),o[v.id]=M,v.addEventListener("dispose",m));const b=x.program;i.updateUBOMapping(v,b);const w=t.render.frame;s[v.id]!==w&&(f(v),s[v.id]=w)}function u(v){const x=h();v.__bindingPointIndex=x;const M=e.createBuffer(),b=v.__size,w=v.usage;return e.bindBuffer(e.UNIFORM_BUFFER,M),e.bufferData(e.UNIFORM_BUFFER,b,w),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,x,M),M}function h(){for(let v=0;v<a;v++)if(r.indexOf(v)===-1)return r.push(v),v;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(v){const x=o[v.id],M=v.uniforms,b=v.__cache;e.bindBuffer(e.UNIFORM_BUFFER,x);for(let w=0,A=M.length;w<A;w++){const C=Array.isArray(M[w])?M[w]:[M[w]];for(let y=0,S=C.length;y<S;y++){const P=C[y];if(d(P,w,y,b)===!0){const L=P.__offset,D=Array.isArray(P.value)?P.value:[P.value];let B=0;for(let V=0;V<D.length;V++){const H=D[V],Y=g(H);typeof H=="number"||typeof H=="boolean"?(P.__data[0]=H,e.bufferSubData(e.UNIFORM_BUFFER,L+B,P.__data)):H.isMatrix3?(P.__data[0]=H.elements[0],P.__data[1]=H.elements[1],P.__data[2]=H.elements[2],P.__data[3]=0,P.__data[4]=H.elements[3],P.__data[5]=H.elements[4],P.__data[6]=H.elements[5],P.__data[7]=0,P.__data[8]=H.elements[6],P.__data[9]=H.elements[7],P.__data[10]=H.elements[8],P.__data[11]=0):(H.toArray(P.__data,B),B+=Y.storage/Float32Array.BYTES_PER_ELEMENT)}e.bufferSubData(e.UNIFORM_BUFFER,L,P.__data)}}}e.bindBuffer(e.UNIFORM_BUFFER,null)}function d(v,x,M,b){const w=v.value,A=x+"_"+M;if(b[A]===void 0)return typeof w=="number"||typeof w=="boolean"?b[A]=w:b[A]=w.clone(),!0;{const C=b[A];if(typeof w=="number"||typeof w=="boolean"){if(C!==w)return b[A]=w,!0}else if(C.equals(w)===!1)return C.copy(w),!0}return!1}function p(v){const x=v.uniforms;let M=0;const b=16;for(let A=0,C=x.length;A<C;A++){const y=Array.isArray(x[A])?x[A]:[x[A]];for(let S=0,P=y.length;S<P;S++){const L=y[S],D=Array.isArray(L.value)?L.value:[L.value];for(let B=0,V=D.length;B<V;B++){const H=D[B],Y=g(H),k=M%b,j=k%Y.boundary,ot=k+j;M+=j,ot!==0&&b-ot<Y.storage&&(M+=b-ot),L.__data=new Float32Array(Y.storage/Float32Array.BYTES_PER_ELEMENT),L.__offset=M,M+=Y.storage}}}const w=M%b;return w>0&&(M+=b-w),v.__size=M,v.__cache={},this}function g(v){const x={boundary:0,storage:0};return typeof v=="number"||typeof v=="boolean"?(x.boundary=4,x.storage=4):v.isVector2?(x.boundary=8,x.storage=8):v.isVector3||v.isColor?(x.boundary=16,x.storage=12):v.isVector4?(x.boundary=16,x.storage=16):v.isMatrix3?(x.boundary=48,x.storage=48):v.isMatrix4?(x.boundary=64,x.storage=64):v.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",v),x}function m(v){const x=v.target;x.removeEventListener("dispose",m);const M=r.indexOf(x.__bindingPointIndex);r.splice(M,1),e.deleteBuffer(o[x.id]),delete o[x.id],delete s[x.id]}function _(){for(const v in o)e.deleteBuffer(o[v]);r=[],o={},s={}}return{bind:c,update:l,dispose:_}}class o4{constructor(t={}){const{canvas:n=xS(),context:i=null,depth:o=!0,stencil:s=!1,alpha:r=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:h=!1,reverseDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let d;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=i.getContextAttributes().alpha}else d=r;const p=new Uint32Array(4),g=new Int32Array(4);let m=null,_=null;const v=[],x=[];this.domElement=n,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=ze,this.toneMapping=Di,this.toneMappingExposure=1;const M=this;let b=!1,w=0,A=0,C=null,y=-1,S=null;const P=new oe,L=new oe;let D=null;const B=new ft(0);let V=0,H=n.width,Y=n.height,k=1,j=null,ot=null;const at=new oe(0,0,H,Y),wt=new oe(0,0,H,Y);let At=!1;const X=new xf;let K=!1,ct=!1;const nt=new Zt,xt=new Zt,bt=new N,Lt=new oe,Qt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Ut=!1;function Ot(){return C===null?k:1}let O=i;function rn(T,U){return n.getContext(T,U)}try{const T={alpha:!0,depth:o,stencil:s,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:u,failIfMajorPerformanceCaveat:h};if("setAttribute"in n&&n.setAttribute("data-engine",`three.js r${af}`),n.addEventListener("webglcontextlost",J,!1),n.addEventListener("webglcontextrestored",ht,!1),n.addEventListener("webglcontextcreationerror",lt,!1),O===null){const U="webgl2";if(O=rn(U,T),O===null)throw rn(U)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(T){throw console.error("THREE.WebGLRenderer: "+T.message),T}let Wt,Vt,Rt,fe,Tt,R,E,z,Z,Q,q,vt,rt,dt,$t,tt,pt,Ct,It,mt,Xt,zt,ue,I;function st(){Wt=new Uw(O),Wt.init(),zt=new SA(O,Wt),Vt=new Pw(O,Wt,t,zt),Rt=new MA(O,Wt),Vt.reverseDepthBuffer&&f&&Rt.buffers.depth.setReversed(!0),fe=new kw(O),Tt=new iA,R=new vA(O,Wt,Rt,Tt,Vt,zt,fe),E=new Lw(M),z=new Ow(M),Z=new YS(O),ue=new Rw(O,Z),Q=new Fw(O,Z,fe,ue),q=new zw(O,Q,Z,fe),It=new Hw(O,Vt,R),tt=new Iw(Tt),vt=new nA(M,E,z,Wt,Vt,ue,tt),rt=new CA(M,Tt),dt=new sA,$t=new hA(Wt),Ct=new bw(M,E,z,Rt,q,d,c),pt=new gA(M,q,Vt),I=new PA(O,fe,Vt,Rt),mt=new Cw(O,Wt,fe),Xt=new Bw(O,Wt,fe),fe.programs=vt.programs,M.capabilities=Vt,M.extensions=Wt,M.properties=Tt,M.renderLists=dt,M.shadowMap=pt,M.state=Rt,M.info=fe}st();const $=new bA(M,O);this.xr=$,this.getContext=function(){return O},this.getContextAttributes=function(){return O.getContextAttributes()},this.forceContextLoss=function(){const T=Wt.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){const T=Wt.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return k},this.setPixelRatio=function(T){T!==void 0&&(k=T,this.setSize(H,Y,!1))},this.getSize=function(T){return T.set(H,Y)},this.setSize=function(T,U,G=!0){if($.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}H=T,Y=U,n.width=Math.floor(T*k),n.height=Math.floor(U*k),G===!0&&(n.style.width=T+"px",n.style.height=U+"px"),this.setViewport(0,0,T,U)},this.getDrawingBufferSize=function(T){return T.set(H*k,Y*k).floor()},this.setDrawingBufferSize=function(T,U,G){H=T,Y=U,k=G,n.width=Math.floor(T*G),n.height=Math.floor(U*G),this.setViewport(0,0,T,U)},this.getCurrentViewport=function(T){return T.copy(P)},this.getViewport=function(T){return T.copy(at)},this.setViewport=function(T,U,G,W){T.isVector4?at.set(T.x,T.y,T.z,T.w):at.set(T,U,G,W),Rt.viewport(P.copy(at).multiplyScalar(k).round())},this.getScissor=function(T){return T.copy(wt)},this.setScissor=function(T,U,G,W){T.isVector4?wt.set(T.x,T.y,T.z,T.w):wt.set(T,U,G,W),Rt.scissor(L.copy(wt).multiplyScalar(k).round())},this.getScissorTest=function(){return At},this.setScissorTest=function(T){Rt.setScissorTest(At=T)},this.setOpaqueSort=function(T){j=T},this.setTransparentSort=function(T){ot=T},this.getClearColor=function(T){return T.copy(Ct.getClearColor())},this.setClearColor=function(){Ct.setClearColor.apply(Ct,arguments)},this.getClearAlpha=function(){return Ct.getClearAlpha()},this.setClearAlpha=function(){Ct.setClearAlpha.apply(Ct,arguments)},this.clear=function(T=!0,U=!0,G=!0){let W=0;if(T){let F=!1;if(C!==null){const et=C.texture.format;F=et===mf||et===pf||et===df}if(F){const et=C.texture.type,ut=et===Wn||et===lo||et===vr||et===fs||et===uf||et===hf,gt=Ct.getClearColor(),_t=Ct.getClearAlpha(),Dt=gt.r,Bt=gt.g,Mt=gt.b;ut?(p[0]=Dt,p[1]=Bt,p[2]=Mt,p[3]=_t,O.clearBufferuiv(O.COLOR,0,p)):(g[0]=Dt,g[1]=Bt,g[2]=Mt,g[3]=_t,O.clearBufferiv(O.COLOR,0,g))}else W|=O.COLOR_BUFFER_BIT}U&&(W|=O.DEPTH_BUFFER_BIT),G&&(W|=O.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),O.clear(W)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){n.removeEventListener("webglcontextlost",J,!1),n.removeEventListener("webglcontextrestored",ht,!1),n.removeEventListener("webglcontextcreationerror",lt,!1),dt.dispose(),$t.dispose(),Tt.dispose(),E.dispose(),z.dispose(),q.dispose(),ue.dispose(),I.dispose(),vt.dispose(),$.dispose(),$.removeEventListener("sessionstart",Ed),$.removeEventListener("sessionend",wd),Wi.stop()};function J(T){T.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),b=!0}function ht(){console.log("THREE.WebGLRenderer: Context Restored."),b=!1;const T=fe.autoReset,U=pt.enabled,G=pt.autoUpdate,W=pt.needsUpdate,F=pt.type;st(),fe.autoReset=T,pt.enabled=U,pt.autoUpdate=G,pt.needsUpdate=W,pt.type=F}function lt(T){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function Ft(T){const U=T.target;U.removeEventListener("dispose",Ft),Se(U)}function Se(T){De(T),Tt.remove(T)}function De(T){const U=Tt.get(T).programs;U!==void 0&&(U.forEach(function(G){vt.releaseProgram(G)}),T.isShaderMaterial&&vt.releaseShaderCache(T))}this.renderBufferDirect=function(T,U,G,W,F,et){U===null&&(U=Qt);const ut=F.isMesh&&F.matrixWorld.determinant()<0,gt=fv(T,U,G,W,F);Rt.setMaterial(W,ut);let _t=G.index,Dt=1;if(W.wireframe===!0){if(_t=Q.getWireframeAttribute(G),_t===void 0)return;Dt=2}const Bt=G.drawRange,Mt=G.attributes.position;let Jt=Bt.start*Dt,he=(Bt.start+Bt.count)*Dt;et!==null&&(Jt=Math.max(Jt,et.start*Dt),he=Math.min(he,(et.start+et.count)*Dt)),_t!==null?(Jt=Math.max(Jt,0),he=Math.min(he,_t.count)):Mt!=null&&(Jt=Math.max(Jt,0),he=Math.min(he,Mt.count));const de=he-Jt;if(de<0||de===1/0)return;ue.setup(F,W,gt,G,_t);let Ye,jt=mt;if(_t!==null&&(Ye=Z.get(_t),jt=Xt,jt.setIndex(Ye)),F.isMesh)W.wireframe===!0?(Rt.setLineWidth(W.wireframeLinewidth*Ot()),jt.setMode(O.LINES)):jt.setMode(O.TRIANGLES);else if(F.isLine){let St=W.linewidth;St===void 0&&(St=1),Rt.setLineWidth(St*Ot()),F.isLineSegments?jt.setMode(O.LINES):F.isLineLoop?jt.setMode(O.LINE_LOOP):jt.setMode(O.LINE_STRIP)}else F.isPoints?jt.setMode(O.POINTS):F.isSprite&&jt.setMode(O.TRIANGLES);if(F.isBatchedMesh)if(F._multiDrawInstances!==null)jt.renderMultiDrawInstances(F._multiDrawStarts,F._multiDrawCounts,F._multiDrawCount,F._multiDrawInstances);else if(Wt.get("WEBGL_multi_draw"))jt.renderMultiDraw(F._multiDrawStarts,F._multiDrawCounts,F._multiDrawCount);else{const St=F._multiDrawStarts,$n=F._multiDrawCounts,te=F._multiDrawCount,Mn=_t?Z.get(_t).bytesPerElement:1,So=Tt.get(W).currentProgram.getUniforms();for(let Ze=0;Ze<te;Ze++)So.setValue(O,"_gl_DrawID",Ze),jt.render(St[Ze]/Mn,$n[Ze])}else if(F.isInstancedMesh)jt.renderInstances(Jt,de,F.count);else if(G.isInstancedBufferGeometry){const St=G._maxInstanceCount!==void 0?G._maxInstanceCount:1/0,$n=Math.min(G.instanceCount,St);jt.renderInstances(Jt,de,$n)}else jt.render(Jt,de)};function ne(T,U,G){T.transparent===!0&&T.side===Kt&&T.forceSinglePass===!1?(T.side=We,T.needsUpdate=!0,Gr(T,U,G),T.side=Ui,T.needsUpdate=!0,Gr(T,U,G),T.side=Kt):Gr(T,U,G)}this.compile=function(T,U,G=null){G===null&&(G=T),_=$t.get(G),_.init(U),x.push(_),G.traverseVisible(function(F){F.isLight&&F.layers.test(U.layers)&&(_.pushLight(F),F.castShadow&&_.pushShadow(F))}),T!==G&&T.traverseVisible(function(F){F.isLight&&F.layers.test(U.layers)&&(_.pushLight(F),F.castShadow&&_.pushShadow(F))}),_.setupLights();const W=new Set;return T.traverse(function(F){if(!(F.isMesh||F.isPoints||F.isLine||F.isSprite))return;const et=F.material;if(et)if(Array.isArray(et))for(let ut=0;ut<et.length;ut++){const gt=et[ut];ne(gt,G,F),W.add(gt)}else ne(et,G,F),W.add(et)}),x.pop(),_=null,W},this.compileAsync=function(T,U,G=null){const W=this.compile(T,U,G);return new Promise(F=>{function et(){if(W.forEach(function(ut){Tt.get(ut).currentProgram.isReady()&&W.delete(ut)}),W.size===0){F(T);return}setTimeout(et,10)}Wt.get("KHR_parallel_shader_compile")!==null?et():setTimeout(et,10)})};let _n=null;function Yn(T){_n&&_n(T)}function Ed(){Wi.stop()}function wd(){Wi.start()}const Wi=new w_;Wi.setAnimationLoop(Yn),typeof self<"u"&&Wi.setContext(self),this.setAnimationLoop=function(T){_n=T,$.setAnimationLoop(T),T===null?Wi.stop():Wi.start()},$.addEventListener("sessionstart",Ed),$.addEventListener("sessionend",wd),this.render=function(T,U){if(U!==void 0&&U.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(b===!0)return;if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),U.parent===null&&U.matrixWorldAutoUpdate===!0&&U.updateMatrixWorld(),$.enabled===!0&&$.isPresenting===!0&&($.cameraAutoUpdate===!0&&$.updateCamera(U),U=$.getCamera()),T.isScene===!0&&T.onBeforeRender(M,T,U,C),_=$t.get(T,x.length),_.init(U),x.push(_),xt.multiplyMatrices(U.projectionMatrix,U.matrixWorldInverse),X.setFromProjectionMatrix(xt),ct=this.localClippingEnabled,K=tt.init(this.clippingPlanes,ct),m=dt.get(T,v.length),m.init(),v.push(m),$.enabled===!0&&$.isPresenting===!0){const et=M.xr.getDepthSensingMesh();et!==null&&ul(et,U,-1/0,M.sortObjects)}ul(T,U,0,M.sortObjects),m.finish(),M.sortObjects===!0&&m.sort(j,ot),Ut=$.enabled===!1||$.isPresenting===!1||$.hasDepthSensing()===!1,Ut&&Ct.addToRenderList(m,T),this.info.render.frame++,K===!0&&tt.beginShadows();const G=_.state.shadowsArray;pt.render(G,T,U),K===!0&&tt.endShadows(),this.info.autoReset===!0&&this.info.reset();const W=m.opaque,F=m.transmissive;if(_.setupLights(),U.isArrayCamera){const et=U.cameras;if(F.length>0)for(let ut=0,gt=et.length;ut<gt;ut++){const _t=et[ut];Ad(W,F,T,_t)}Ut&&Ct.render(T);for(let ut=0,gt=et.length;ut<gt;ut++){const _t=et[ut];Td(m,T,_t,_t.viewport)}}else F.length>0&&Ad(W,F,T,U),Ut&&Ct.render(T),Td(m,T,U);C!==null&&(R.updateMultisampleRenderTarget(C),R.updateRenderTargetMipmap(C)),T.isScene===!0&&T.onAfterRender(M,T,U),ue.resetDefaultState(),y=-1,S=null,x.pop(),x.length>0?(_=x[x.length-1],K===!0&&tt.setGlobalState(M.clippingPlanes,_.state.camera)):_=null,v.pop(),v.length>0?m=v[v.length-1]:m=null};function ul(T,U,G,W){if(T.visible===!1)return;if(T.layers.test(U.layers)){if(T.isGroup)G=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(U);else if(T.isLight)_.pushLight(T),T.castShadow&&_.pushShadow(T);else if(T.isSprite){if(!T.frustumCulled||X.intersectsSprite(T)){W&&Lt.setFromMatrixPosition(T.matrixWorld).applyMatrix4(xt);const ut=q.update(T),gt=T.material;gt.visible&&m.push(T,ut,gt,G,Lt.z,null)}}else if((T.isMesh||T.isLine||T.isPoints)&&(!T.frustumCulled||X.intersectsObject(T))){const ut=q.update(T),gt=T.material;if(W&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),Lt.copy(T.boundingSphere.center)):(ut.boundingSphere===null&&ut.computeBoundingSphere(),Lt.copy(ut.boundingSphere.center)),Lt.applyMatrix4(T.matrixWorld).applyMatrix4(xt)),Array.isArray(gt)){const _t=ut.groups;for(let Dt=0,Bt=_t.length;Dt<Bt;Dt++){const Mt=_t[Dt],Jt=gt[Mt.materialIndex];Jt&&Jt.visible&&m.push(T,ut,Jt,G,Lt.z,Mt)}}else gt.visible&&m.push(T,ut,gt,G,Lt.z,null)}}const et=T.children;for(let ut=0,gt=et.length;ut<gt;ut++)ul(et[ut],U,G,W)}function Td(T,U,G,W){const F=T.opaque,et=T.transmissive,ut=T.transparent;_.setupLightsView(G),K===!0&&tt.setGlobalState(M.clippingPlanes,G),W&&Rt.viewport(P.copy(W)),F.length>0&&zr(F,U,G),et.length>0&&zr(et,U,G),ut.length>0&&zr(ut,U,G),Rt.buffers.depth.setTest(!0),Rt.buffers.depth.setMask(!0),Rt.buffers.color.setMask(!0),Rt.setPolygonOffset(!1)}function Ad(T,U,G,W){if((G.isScene===!0?G.overrideMaterial:null)!==null)return;_.state.transmissionRenderTarget[W.id]===void 0&&(_.state.transmissionRenderTarget[W.id]=new Fi(1,1,{generateMipmaps:!0,type:Wt.has("EXT_color_buffer_half_float")||Wt.has("EXT_color_buffer_float")?Es:Wn,minFilter:Ti,samples:4,stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:qt.workingColorSpace}));const et=_.state.transmissionRenderTarget[W.id],ut=W.viewport||P;et.setSize(ut.z,ut.w);const gt=M.getRenderTarget();M.setRenderTarget(et),M.getClearColor(B),V=M.getClearAlpha(),V<1&&M.setClearColor(16777215,.5),M.clear(),Ut&&Ct.render(G);const _t=M.toneMapping;M.toneMapping=Di;const Dt=W.viewport;if(W.viewport!==void 0&&(W.viewport=void 0),_.setupLightsView(W),K===!0&&tt.setGlobalState(M.clippingPlanes,W),zr(T,G,W),R.updateMultisampleRenderTarget(et),R.updateRenderTargetMipmap(et),Wt.has("WEBGL_multisampled_render_to_texture")===!1){let Bt=!1;for(let Mt=0,Jt=U.length;Mt<Jt;Mt++){const he=U[Mt],de=he.object,Ye=he.geometry,jt=he.material,St=he.group;if(jt.side===Kt&&de.layers.test(W.layers)){const $n=jt.side;jt.side=We,jt.needsUpdate=!0,bd(de,G,W,Ye,jt,St),jt.side=$n,jt.needsUpdate=!0,Bt=!0}}Bt===!0&&(R.updateMultisampleRenderTarget(et),R.updateRenderTargetMipmap(et))}M.setRenderTarget(gt),M.setClearColor(B,V),Dt!==void 0&&(W.viewport=Dt),M.toneMapping=_t}function zr(T,U,G){const W=U.isScene===!0?U.overrideMaterial:null;for(let F=0,et=T.length;F<et;F++){const ut=T[F],gt=ut.object,_t=ut.geometry,Dt=W===null?ut.material:W,Bt=ut.group;gt.layers.test(G.layers)&&bd(gt,U,G,_t,Dt,Bt)}}function bd(T,U,G,W,F,et){T.onBeforeRender(M,U,G,W,F,et),T.modelViewMatrix.multiplyMatrices(G.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),F.onBeforeRender(M,U,G,W,T,et),F.transparent===!0&&F.side===Kt&&F.forceSinglePass===!1?(F.side=We,F.needsUpdate=!0,M.renderBufferDirect(G,U,W,F,T,et),F.side=Ui,F.needsUpdate=!0,M.renderBufferDirect(G,U,W,F,T,et),F.side=Kt):M.renderBufferDirect(G,U,W,F,T,et),T.onAfterRender(M,U,G,W,F,et)}function Gr(T,U,G){U.isScene!==!0&&(U=Qt);const W=Tt.get(T),F=_.state.lights,et=_.state.shadowsArray,ut=F.state.version,gt=vt.getParameters(T,F.state,et,U,G),_t=vt.getProgramCacheKey(gt);let Dt=W.programs;W.environment=T.isMeshStandardMaterial?U.environment:null,W.fog=U.fog,W.envMap=(T.isMeshStandardMaterial?z:E).get(T.envMap||W.environment),W.envMapRotation=W.environment!==null&&T.envMap===null?U.environmentRotation:T.envMapRotation,Dt===void 0&&(T.addEventListener("dispose",Ft),Dt=new Map,W.programs=Dt);let Bt=Dt.get(_t);if(Bt!==void 0){if(W.currentProgram===Bt&&W.lightsStateVersion===ut)return Cd(T,gt),Bt}else gt.uniforms=vt.getUniforms(T),T.onBeforeCompile(gt,M),Bt=vt.acquireProgram(gt,_t),Dt.set(_t,Bt),W.uniforms=gt.uniforms;const Mt=W.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(Mt.clippingPlanes=tt.uniform),Cd(T,gt),W.needsLights=pv(T),W.lightsStateVersion=ut,W.needsLights&&(Mt.ambientLightColor.value=F.state.ambient,Mt.lightProbe.value=F.state.probe,Mt.directionalLights.value=F.state.directional,Mt.directionalLightShadows.value=F.state.directionalShadow,Mt.spotLights.value=F.state.spot,Mt.spotLightShadows.value=F.state.spotShadow,Mt.rectAreaLights.value=F.state.rectArea,Mt.ltc_1.value=F.state.rectAreaLTC1,Mt.ltc_2.value=F.state.rectAreaLTC2,Mt.pointLights.value=F.state.point,Mt.pointLightShadows.value=F.state.pointShadow,Mt.hemisphereLights.value=F.state.hemi,Mt.directionalShadowMap.value=F.state.directionalShadowMap,Mt.directionalShadowMatrix.value=F.state.directionalShadowMatrix,Mt.spotShadowMap.value=F.state.spotShadowMap,Mt.spotLightMatrix.value=F.state.spotLightMatrix,Mt.spotLightMap.value=F.state.spotLightMap,Mt.pointShadowMap.value=F.state.pointShadowMap,Mt.pointShadowMatrix.value=F.state.pointShadowMatrix),W.currentProgram=Bt,W.uniformsList=null,Bt}function Rd(T){if(T.uniformsList===null){const U=T.currentProgram.getUniforms();T.uniformsList=Xa.seqWithValue(U.seq,T.uniforms)}return T.uniformsList}function Cd(T,U){const G=Tt.get(T);G.outputColorSpace=U.outputColorSpace,G.batching=U.batching,G.batchingColor=U.batchingColor,G.instancing=U.instancing,G.instancingColor=U.instancingColor,G.instancingMorph=U.instancingMorph,G.skinning=U.skinning,G.morphTargets=U.morphTargets,G.morphNormals=U.morphNormals,G.morphColors=U.morphColors,G.morphTargetsCount=U.morphTargetsCount,G.numClippingPlanes=U.numClippingPlanes,G.numIntersection=U.numClipIntersection,G.vertexAlphas=U.vertexAlphas,G.vertexTangents=U.vertexTangents,G.toneMapping=U.toneMapping}function fv(T,U,G,W,F){U.isScene!==!0&&(U=Qt),R.resetTextureUnits();const et=U.fog,ut=W.isMeshStandardMaterial?U.environment:null,gt=C===null?M.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:ws,_t=(W.isMeshStandardMaterial?z:E).get(W.envMap||ut),Dt=W.vertexColors===!0&&!!G.attributes.color&&G.attributes.color.itemSize===4,Bt=!!G.attributes.tangent&&(!!W.normalMap||W.anisotropy>0),Mt=!!G.morphAttributes.position,Jt=!!G.morphAttributes.normal,he=!!G.morphAttributes.color;let de=Di;W.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(de=M.toneMapping);const Ye=G.morphAttributes.position||G.morphAttributes.normal||G.morphAttributes.color,jt=Ye!==void 0?Ye.length:0,St=Tt.get(W),$n=_.state.lights;if(K===!0&&(ct===!0||T!==S)){const an=T===S&&W.id===y;tt.setState(W,T,an)}let te=!1;W.version===St.__version?(St.needsLights&&St.lightsStateVersion!==$n.state.version||St.outputColorSpace!==gt||F.isBatchedMesh&&St.batching===!1||!F.isBatchedMesh&&St.batching===!0||F.isBatchedMesh&&St.batchingColor===!0&&F.colorTexture===null||F.isBatchedMesh&&St.batchingColor===!1&&F.colorTexture!==null||F.isInstancedMesh&&St.instancing===!1||!F.isInstancedMesh&&St.instancing===!0||F.isSkinnedMesh&&St.skinning===!1||!F.isSkinnedMesh&&St.skinning===!0||F.isInstancedMesh&&St.instancingColor===!0&&F.instanceColor===null||F.isInstancedMesh&&St.instancingColor===!1&&F.instanceColor!==null||F.isInstancedMesh&&St.instancingMorph===!0&&F.morphTexture===null||F.isInstancedMesh&&St.instancingMorph===!1&&F.morphTexture!==null||St.envMap!==_t||W.fog===!0&&St.fog!==et||St.numClippingPlanes!==void 0&&(St.numClippingPlanes!==tt.numPlanes||St.numIntersection!==tt.numIntersection)||St.vertexAlphas!==Dt||St.vertexTangents!==Bt||St.morphTargets!==Mt||St.morphNormals!==Jt||St.morphColors!==he||St.toneMapping!==de||St.morphTargetsCount!==jt)&&(te=!0):(te=!0,St.__version=W.version);let Mn=St.currentProgram;te===!0&&(Mn=Gr(W,U,F));let So=!1,Ze=!1,Ps=!1;const pe=Mn.getUniforms(),Dn=St.uniforms;if(Rt.useProgram(Mn.program)&&(So=!0,Ze=!0,Ps=!0),W.id!==y&&(y=W.id,Ze=!0),So||S!==T){Rt.buffers.depth.getReversed()?(nt.copy(T.projectionMatrix),SS(nt),yS(nt),pe.setValue(O,"projectionMatrix",nt)):pe.setValue(O,"projectionMatrix",T.projectionMatrix),pe.setValue(O,"viewMatrix",T.matrixWorldInverse);const ui=pe.map.cameraPosition;ui!==void 0&&ui.setValue(O,bt.setFromMatrixPosition(T.matrixWorld)),Vt.logarithmicDepthBuffer&&pe.setValue(O,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(W.isMeshPhongMaterial||W.isMeshToonMaterial||W.isMeshLambertMaterial||W.isMeshBasicMaterial||W.isMeshStandardMaterial||W.isShaderMaterial)&&pe.setValue(O,"isOrthographic",T.isOrthographicCamera===!0),S!==T&&(S=T,Ze=!0,Ps=!0)}if(F.isSkinnedMesh){pe.setOptional(O,F,"bindMatrix"),pe.setOptional(O,F,"bindMatrixInverse");const an=F.skeleton;an&&(an.boneTexture===null&&an.computeBoneTexture(),pe.setValue(O,"boneTexture",an.boneTexture,R))}F.isBatchedMesh&&(pe.setOptional(O,F,"batchingTexture"),pe.setValue(O,"batchingTexture",F._matricesTexture,R),pe.setOptional(O,F,"batchingIdTexture"),pe.setValue(O,"batchingIdTexture",F._indirectTexture,R),pe.setOptional(O,F,"batchingColorTexture"),F._colorsTexture!==null&&pe.setValue(O,"batchingColorTexture",F._colorsTexture,R));const Is=G.morphAttributes;if((Is.position!==void 0||Is.normal!==void 0||Is.color!==void 0)&&It.update(F,G,Mn),(Ze||St.receiveShadow!==F.receiveShadow)&&(St.receiveShadow=F.receiveShadow,pe.setValue(O,"receiveShadow",F.receiveShadow)),W.isMeshGouraudMaterial&&W.envMap!==null&&(Dn.envMap.value=_t,Dn.flipEnvMap.value=_t.isCubeTexture&&_t.isRenderTargetTexture===!1?-1:1),W.isMeshStandardMaterial&&W.envMap===null&&U.environment!==null&&(Dn.envMapIntensity.value=U.environmentIntensity),Ze&&(pe.setValue(O,"toneMappingExposure",M.toneMappingExposure),St.needsLights&&dv(Dn,Ps),et&&W.fog===!0&&rt.refreshFogUniforms(Dn,et),rt.refreshMaterialUniforms(Dn,W,k,Y,_.state.transmissionRenderTarget[T.id]),Xa.upload(O,Rd(St),Dn,R)),W.isShaderMaterial&&W.uniformsNeedUpdate===!0&&(Xa.upload(O,Rd(St),Dn,R),W.uniformsNeedUpdate=!1),W.isSpriteMaterial&&pe.setValue(O,"center",F.center),pe.setValue(O,"modelViewMatrix",F.modelViewMatrix),pe.setValue(O,"normalMatrix",F.normalMatrix),pe.setValue(O,"modelMatrix",F.matrixWorld),W.isShaderMaterial||W.isRawShaderMaterial){const an=W.uniformsGroups;for(let ui=0,hi=an.length;ui<hi;ui++){const Pd=an[ui];I.update(Pd,Mn),I.bind(Pd,Mn)}}return Mn}function dv(T,U){T.ambientLightColor.needsUpdate=U,T.lightProbe.needsUpdate=U,T.directionalLights.needsUpdate=U,T.directionalLightShadows.needsUpdate=U,T.pointLights.needsUpdate=U,T.pointLightShadows.needsUpdate=U,T.spotLights.needsUpdate=U,T.spotLightShadows.needsUpdate=U,T.rectAreaLights.needsUpdate=U,T.hemisphereLights.needsUpdate=U}function pv(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return w},this.getActiveMipmapLevel=function(){return A},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(T,U,G){Tt.get(T.texture).__webglTexture=U,Tt.get(T.depthTexture).__webglTexture=G;const W=Tt.get(T);W.__hasExternalTextures=!0,W.__autoAllocateDepthBuffer=G===void 0,W.__autoAllocateDepthBuffer||Wt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),W.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(T,U){const G=Tt.get(T);G.__webglFramebuffer=U,G.__useDefaultFramebuffer=U===void 0},this.setRenderTarget=function(T,U=0,G=0){C=T,w=U,A=G;let W=!0,F=null,et=!1,ut=!1;if(T){const _t=Tt.get(T);if(_t.__useDefaultFramebuffer!==void 0)Rt.bindFramebuffer(O.FRAMEBUFFER,null),W=!1;else if(_t.__webglFramebuffer===void 0)R.setupRenderTarget(T);else if(_t.__hasExternalTextures)R.rebindTextures(T,Tt.get(T.texture).__webglTexture,Tt.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){const Mt=T.depthTexture;if(_t.__boundDepthTexture!==Mt){if(Mt!==null&&Tt.has(Mt)&&(T.width!==Mt.image.width||T.height!==Mt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");R.setupDepthRenderbuffer(T)}}const Dt=T.texture;(Dt.isData3DTexture||Dt.isDataArrayTexture||Dt.isCompressedArrayTexture)&&(ut=!0);const Bt=Tt.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(Bt[U])?F=Bt[U][G]:F=Bt[U],et=!0):T.samples>0&&R.useMultisampledRTT(T)===!1?F=Tt.get(T).__webglMultisampledFramebuffer:Array.isArray(Bt)?F=Bt[G]:F=Bt,P.copy(T.viewport),L.copy(T.scissor),D=T.scissorTest}else P.copy(at).multiplyScalar(k).floor(),L.copy(wt).multiplyScalar(k).floor(),D=At;if(Rt.bindFramebuffer(O.FRAMEBUFFER,F)&&W&&Rt.drawBuffers(T,F),Rt.viewport(P),Rt.scissor(L),Rt.setScissorTest(D),et){const _t=Tt.get(T.texture);O.framebufferTexture2D(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_CUBE_MAP_POSITIVE_X+U,_t.__webglTexture,G)}else if(ut){const _t=Tt.get(T.texture),Dt=U||0;O.framebufferTextureLayer(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0,_t.__webglTexture,G||0,Dt)}y=-1},this.readRenderTargetPixels=function(T,U,G,W,F,et,ut){if(!(T&&T.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let gt=Tt.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ut!==void 0&&(gt=gt[ut]),gt){Rt.bindFramebuffer(O.FRAMEBUFFER,gt);try{const _t=T.texture,Dt=_t.format,Bt=_t.type;if(!Vt.textureFormatReadable(Dt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Vt.textureTypeReadable(Bt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}U>=0&&U<=T.width-W&&G>=0&&G<=T.height-F&&O.readPixels(U,G,W,F,zt.convert(Dt),zt.convert(Bt),et)}finally{const _t=C!==null?Tt.get(C).__webglFramebuffer:null;Rt.bindFramebuffer(O.FRAMEBUFFER,_t)}}},this.readRenderTargetPixelsAsync=async function(T,U,G,W,F,et,ut){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let gt=Tt.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ut!==void 0&&(gt=gt[ut]),gt){const _t=T.texture,Dt=_t.format,Bt=_t.type;if(!Vt.textureFormatReadable(Dt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Vt.textureTypeReadable(Bt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(U>=0&&U<=T.width-W&&G>=0&&G<=T.height-F){Rt.bindFramebuffer(O.FRAMEBUFFER,gt);const Mt=O.createBuffer();O.bindBuffer(O.PIXEL_PACK_BUFFER,Mt),O.bufferData(O.PIXEL_PACK_BUFFER,et.byteLength,O.STREAM_READ),O.readPixels(U,G,W,F,zt.convert(Dt),zt.convert(Bt),0);const Jt=C!==null?Tt.get(C).__webglFramebuffer:null;Rt.bindFramebuffer(O.FRAMEBUFFER,Jt);const he=O.fenceSync(O.SYNC_GPU_COMMANDS_COMPLETE,0);return O.flush(),await vS(O,he,4),O.bindBuffer(O.PIXEL_PACK_BUFFER,Mt),O.getBufferSubData(O.PIXEL_PACK_BUFFER,0,et),O.deleteBuffer(Mt),O.deleteSync(he),et}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(T,U=null,G=0){T.isTexture!==!0&&(tr("WebGLRenderer: copyFramebufferToTexture function signature has changed."),U=arguments[0]||null,T=arguments[1]);const W=Math.pow(2,-G),F=Math.floor(T.image.width*W),et=Math.floor(T.image.height*W),ut=U!==null?U.x:0,gt=U!==null?U.y:0;R.setTexture2D(T,0),O.copyTexSubImage2D(O.TEXTURE_2D,G,0,0,ut,gt,F,et),Rt.unbindTexture()},this.copyTextureToTexture=function(T,U,G=null,W=null,F=0){T.isTexture!==!0&&(tr("WebGLRenderer: copyTextureToTexture function signature has changed."),W=arguments[0]||null,T=arguments[1],U=arguments[2],F=arguments[3]||0,G=null);let et,ut,gt,_t,Dt,Bt,Mt,Jt,he;const de=T.isCompressedTexture?T.mipmaps[F]:T.image;G!==null?(et=G.max.x-G.min.x,ut=G.max.y-G.min.y,gt=G.isBox3?G.max.z-G.min.z:1,_t=G.min.x,Dt=G.min.y,Bt=G.isBox3?G.min.z:0):(et=de.width,ut=de.height,gt=de.depth||1,_t=0,Dt=0,Bt=0),W!==null?(Mt=W.x,Jt=W.y,he=W.z):(Mt=0,Jt=0,he=0);const Ye=zt.convert(U.format),jt=zt.convert(U.type);let St;U.isData3DTexture?(R.setTexture3D(U,0),St=O.TEXTURE_3D):U.isDataArrayTexture||U.isCompressedArrayTexture?(R.setTexture2DArray(U,0),St=O.TEXTURE_2D_ARRAY):(R.setTexture2D(U,0),St=O.TEXTURE_2D),O.pixelStorei(O.UNPACK_FLIP_Y_WEBGL,U.flipY),O.pixelStorei(O.UNPACK_PREMULTIPLY_ALPHA_WEBGL,U.premultiplyAlpha),O.pixelStorei(O.UNPACK_ALIGNMENT,U.unpackAlignment);const $n=O.getParameter(O.UNPACK_ROW_LENGTH),te=O.getParameter(O.UNPACK_IMAGE_HEIGHT),Mn=O.getParameter(O.UNPACK_SKIP_PIXELS),So=O.getParameter(O.UNPACK_SKIP_ROWS),Ze=O.getParameter(O.UNPACK_SKIP_IMAGES);O.pixelStorei(O.UNPACK_ROW_LENGTH,de.width),O.pixelStorei(O.UNPACK_IMAGE_HEIGHT,de.height),O.pixelStorei(O.UNPACK_SKIP_PIXELS,_t),O.pixelStorei(O.UNPACK_SKIP_ROWS,Dt),O.pixelStorei(O.UNPACK_SKIP_IMAGES,Bt);const Ps=T.isDataArrayTexture||T.isData3DTexture,pe=U.isDataArrayTexture||U.isData3DTexture;if(T.isRenderTargetTexture||T.isDepthTexture){const Dn=Tt.get(T),Is=Tt.get(U),an=Tt.get(Dn.__renderTarget),ui=Tt.get(Is.__renderTarget);Rt.bindFramebuffer(O.READ_FRAMEBUFFER,an.__webglFramebuffer),Rt.bindFramebuffer(O.DRAW_FRAMEBUFFER,ui.__webglFramebuffer);for(let hi=0;hi<gt;hi++)Ps&&O.framebufferTextureLayer(O.READ_FRAMEBUFFER,O.COLOR_ATTACHMENT0,Tt.get(T).__webglTexture,F,Bt+hi),T.isDepthTexture?(pe&&O.framebufferTextureLayer(O.DRAW_FRAMEBUFFER,O.COLOR_ATTACHMENT0,Tt.get(U).__webglTexture,F,he+hi),O.blitFramebuffer(_t,Dt,et,ut,Mt,Jt,et,ut,O.DEPTH_BUFFER_BIT,O.NEAREST)):pe?O.copyTexSubImage3D(St,F,Mt,Jt,he+hi,_t,Dt,et,ut):O.copyTexSubImage2D(St,F,Mt,Jt,he+hi,_t,Dt,et,ut);Rt.bindFramebuffer(O.READ_FRAMEBUFFER,null),Rt.bindFramebuffer(O.DRAW_FRAMEBUFFER,null)}else pe?T.isDataTexture||T.isData3DTexture?O.texSubImage3D(St,F,Mt,Jt,he,et,ut,gt,Ye,jt,de.data):U.isCompressedArrayTexture?O.compressedTexSubImage3D(St,F,Mt,Jt,he,et,ut,gt,Ye,de.data):O.texSubImage3D(St,F,Mt,Jt,he,et,ut,gt,Ye,jt,de):T.isDataTexture?O.texSubImage2D(O.TEXTURE_2D,F,Mt,Jt,et,ut,Ye,jt,de.data):T.isCompressedTexture?O.compressedTexSubImage2D(O.TEXTURE_2D,F,Mt,Jt,de.width,de.height,Ye,de.data):O.texSubImage2D(O.TEXTURE_2D,F,Mt,Jt,et,ut,Ye,jt,de);O.pixelStorei(O.UNPACK_ROW_LENGTH,$n),O.pixelStorei(O.UNPACK_IMAGE_HEIGHT,te),O.pixelStorei(O.UNPACK_SKIP_PIXELS,Mn),O.pixelStorei(O.UNPACK_SKIP_ROWS,So),O.pixelStorei(O.UNPACK_SKIP_IMAGES,Ze),F===0&&U.generateMipmaps&&O.generateMipmap(St),Rt.unbindTexture()},this.copyTextureToTexture3D=function(T,U,G=null,W=null,F=0){return T.isTexture!==!0&&(tr("WebGLRenderer: copyTextureToTexture3D function signature has changed."),G=arguments[0]||null,W=arguments[1]||null,T=arguments[2],U=arguments[3],F=arguments[4]||0),tr('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(T,U,G,W,F)},this.initRenderTarget=function(T){Tt.get(T).__webglFramebuffer===void 0&&R.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?R.setTextureCube(T,0):T.isData3DTexture?R.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?R.setTexture2DArray(T,0):R.setTexture2D(T,0),Rt.unbindTexture()},this.resetState=function(){w=0,A=0,C=null,Rt.reset(),ue.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return ni}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const n=this.getContext();n.drawingBufferColorspace=qt._getDrawingBufferColorSpace(t),n.unpackColorSpace=qt._getUnpackColorSpace()}}class Er{constructor(t,n=1,i=1e3){this.isFog=!0,this.name="",this.color=new ft(t),this.near=n,this.far=i}clone(){return new Er(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class P_ extends Me{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Pn,this.environmentIntensity=1,this.environmentRotation=new Pn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,n){return super.copy(t,n),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const n=super.toJSON(t);return this.fog!==null&&(n.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(n.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(n.object.backgroundIntensity=this.backgroundIntensity),n.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(n.object.environmentIntensity=this.environmentIntensity),n.object.environmentRotation=this.environmentRotation.toArray(),n}}class IA{constructor(t,n){this.isInterleavedBuffer=!0,this.array=t,this.stride=n,this.count=t!==void 0?t.length/n:0,this.usage=dh,this.updateRanges=[],this.version=0,this.uuid=si()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,n){this.updateRanges.push({start:t,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,n,i){t*=this.stride,i*=n.stride;for(let o=0,s=this.stride;o<s;o++)this.array[t+o]=n.array[i+o];return this}set(t,n=0){return this.array.set(t,n),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=si()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const n=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),i=new this.constructor(n,this.stride);return i.setUsage(this.usage),i}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=si()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const ke=new N;class ic{constructor(t,n,i,o=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=n,this.offset=i,this.normalized=o}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let n=0,i=this.data.count;n<i;n++)ke.fromBufferAttribute(this,n),ke.applyMatrix4(t),this.setXYZ(n,ke.x,ke.y,ke.z);return this}applyNormalMatrix(t){for(let n=0,i=this.count;n<i;n++)ke.fromBufferAttribute(this,n),ke.applyNormalMatrix(t),this.setXYZ(n,ke.x,ke.y,ke.z);return this}transformDirection(t){for(let n=0,i=this.count;n<i;n++)ke.fromBufferAttribute(this,n),ke.transformDirection(t),this.setXYZ(n,ke.x,ke.y,ke.z);return this}getComponent(t,n){let i=this.array[t*this.data.stride+this.offset+n];return this.normalized&&(i=Tn(i,this.array)),i}setComponent(t,n,i){return this.normalized&&(i=ie(i,this.array)),this.data.array[t*this.data.stride+this.offset+n]=i,this}setX(t,n){return this.normalized&&(n=ie(n,this.array)),this.data.array[t*this.data.stride+this.offset]=n,this}setY(t,n){return this.normalized&&(n=ie(n,this.array)),this.data.array[t*this.data.stride+this.offset+1]=n,this}setZ(t,n){return this.normalized&&(n=ie(n,this.array)),this.data.array[t*this.data.stride+this.offset+2]=n,this}setW(t,n){return this.normalized&&(n=ie(n,this.array)),this.data.array[t*this.data.stride+this.offset+3]=n,this}getX(t){let n=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(n=Tn(n,this.array)),n}getY(t){let n=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(n=Tn(n,this.array)),n}getZ(t){let n=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(n=Tn(n,this.array)),n}getW(t){let n=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(n=Tn(n,this.array)),n}setXY(t,n,i){return t=t*this.data.stride+this.offset,this.normalized&&(n=ie(n,this.array),i=ie(i,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this}setXYZ(t,n,i,o){return t=t*this.data.stride+this.offset,this.normalized&&(n=ie(n,this.array),i=ie(i,this.array),o=ie(o,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this.data.array[t+2]=o,this}setXYZW(t,n,i,o,s){return t=t*this.data.stride+this.offset,this.normalized&&(n=ie(n,this.array),i=ie(i,this.array),o=ie(o,this.array),s=ie(s,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this.data.array[t+2]=o,this.data.array[t+3]=s,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const n=[];for(let i=0;i<this.count;i++){const o=i*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)n.push(this.data.array[o+s])}return new Ht(new this.array.constructor(n),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new ic(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const n=[];for(let i=0;i<this.count;i++){const o=i*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)n.push(this.data.array[o+s])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:n,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class LA extends ci{static get type(){return"SpriteMaterial"}constructor(t){super(),this.isSpriteMaterial=!0,this.color=new ft(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.rotation=t.rotation,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}let Uo;const Us=new N,Fo=new N,Bo=new N,ko=new Et,Fs=new Et,I_=new Zt,ua=new N,Bs=new N,ha=new N,bp=new Et,kl=new Et,Rp=new Et;class s4 extends Me{constructor(t=new LA){if(super(),this.isSprite=!0,this.type="Sprite",Uo===void 0){Uo=new ce;const n=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),i=new IA(n,5);Uo.setIndex([0,1,2,0,2,3]),Uo.setAttribute("position",new ic(i,3,0,!1)),Uo.setAttribute("uv",new ic(i,2,3,!1))}this.geometry=Uo,this.material=t,this.center=new Et(.5,.5)}raycast(t,n){t.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Fo.setFromMatrixScale(this.matrixWorld),I_.copy(t.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(t.camera.matrixWorldInverse,this.matrixWorld),Bo.setFromMatrixPosition(this.modelViewMatrix),t.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Fo.multiplyScalar(-Bo.z);const i=this.material.rotation;let o,s;i!==0&&(s=Math.cos(i),o=Math.sin(i));const r=this.center;fa(ua.set(-.5,-.5,0),Bo,r,Fo,o,s),fa(Bs.set(.5,-.5,0),Bo,r,Fo,o,s),fa(ha.set(.5,.5,0),Bo,r,Fo,o,s),bp.set(0,0),kl.set(1,0),Rp.set(1,1);let a=t.ray.intersectTriangle(ua,Bs,ha,!1,Us);if(a===null&&(fa(Bs.set(-.5,.5,0),Bo,r,Fo,o,s),kl.set(0,1),a=t.ray.intersectTriangle(ua,ha,Bs,!1,Us),a===null))return;const c=t.ray.origin.distanceTo(Us);c<t.near||c>t.far||n.push({distance:c,point:Us.clone(),uv:fn.getInterpolation(Us,ua,Bs,ha,bp,kl,Rp,new Et),face:null,object:this})}copy(t,n){return super.copy(t,n),t.center!==void 0&&this.center.copy(t.center),this.material=t.material,this}}function fa(e,t,n,i,o,s){ko.subVectors(e,n).addScalar(.5).multiply(i),o!==void 0?(Fs.x=s*ko.x-o*ko.y,Fs.y=o*ko.x+s*ko.y):Fs.copy(ko),e.copy(t),e.x+=Fs.x,e.y+=Fs.y,e.applyMatrix4(I_)}class Mo extends Pe{constructor(t=null,n=1,i=1,o,s,r,a,c,l=Ve,u=Ve,h,f){super(null,r,a,c,l,u,o,s,h,f),this.isDataTexture=!0,this.image={data:t,width:n,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class oc extends Ht{constructor(t,n,i,o=1){super(t,n,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=o}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){const t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}}const Ho=new Zt,Cp=new Zt,da=[],Pp=new mo,DA=new Zt,ks=new Nt,Hs=new go;class xo extends Nt{constructor(t,n,i){super(t,n),this.isInstancedMesh=!0,this.instanceMatrix=new oc(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let o=0;o<i;o++)this.setMatrixAt(o,DA)}computeBoundingBox(){const t=this.geometry,n=this.count;this.boundingBox===null&&(this.boundingBox=new mo),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<n;i++)this.getMatrixAt(i,Ho),Pp.copy(t.boundingBox).applyMatrix4(Ho),this.boundingBox.union(Pp)}computeBoundingSphere(){const t=this.geometry,n=this.count;this.boundingSphere===null&&(this.boundingSphere=new go),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<n;i++)this.getMatrixAt(i,Ho),Hs.copy(t.boundingSphere).applyMatrix4(Ho),this.boundingSphere.union(Hs)}copy(t,n){return super.copy(t,n),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,n){n.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,n){n.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,n){const i=n.morphTargetInfluences,o=this.morphTexture.source.data.data,s=i.length+1,r=t*s+1;for(let a=0;a<i.length;a++)i[a]=o[r+a]}raycast(t,n){const i=this.matrixWorld,o=this.count;if(ks.geometry=this.geometry,ks.material=this.material,ks.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Hs.copy(this.boundingSphere),Hs.applyMatrix4(i),t.ray.intersectsSphere(Hs)!==!1))for(let s=0;s<o;s++){this.getMatrixAt(s,Ho),Cp.multiplyMatrices(i,Ho),ks.matrixWorld=Cp,ks.raycast(t,da);for(let r=0,a=da.length;r<a;r++){const c=da[r];c.instanceId=s,c.object=this,n.push(c)}da.length=0}}setColorAt(t,n){this.instanceColor===null&&(this.instanceColor=new oc(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),n.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,n){n.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,n){const i=n.morphTargetInfluences,o=i.length+1;this.morphTexture===null&&(this.morphTexture=new Mo(new Float32Array(o*this.count),o,this.count,ff,On));const s=this.morphTexture.source.data.data;let r=0;for(let l=0;l<i.length;l++)r+=i[l];const a=this.geometry.morphTargetsRelative?1:1-r,c=o*t;s[c]=a,s.set(i,c+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}class NA extends ci{static get type(){return"LineBasicMaterial"}constructor(t){super(),this.isLineBasicMaterial=!0,this.color=new ft(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}}const sc=new N,rc=new N,Ip=new Zt,zs=new zc,pa=new go,Hl=new N,Lp=new N;class r4 extends Me{constructor(t=new ce,n=new NA){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){const t=this.geometry;if(t.index===null){const n=t.attributes.position,i=[0];for(let o=1,s=n.count;o<s;o++)sc.fromBufferAttribute(n,o-1),rc.fromBufferAttribute(n,o),i[o]=i[o-1],i[o]+=sc.distanceTo(rc);t.setAttribute("lineDistance",new Yt(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,n){const i=this.geometry,o=this.matrixWorld,s=t.params.Line.threshold,r=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),pa.copy(i.boundingSphere),pa.applyMatrix4(o),pa.radius+=s,t.ray.intersectsSphere(pa)===!1)return;Ip.copy(o).invert(),zs.copy(t.ray).applyMatrix4(Ip);const a=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=this.isLineSegments?2:1,u=i.index,f=i.attributes.position;if(u!==null){const d=Math.max(0,r.start),p=Math.min(u.count,r.start+r.count);for(let g=d,m=p-1;g<m;g+=l){const _=u.getX(g),v=u.getX(g+1),x=ma(this,t,zs,c,_,v);x&&n.push(x)}if(this.isLineLoop){const g=u.getX(p-1),m=u.getX(d),_=ma(this,t,zs,c,g,m);_&&n.push(_)}}else{const d=Math.max(0,r.start),p=Math.min(f.count,r.start+r.count);for(let g=d,m=p-1;g<m;g+=l){const _=ma(this,t,zs,c,g,g+1);_&&n.push(_)}if(this.isLineLoop){const g=ma(this,t,zs,c,p-1,d);g&&n.push(g)}}}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}}function ma(e,t,n,i,o,s){const r=e.geometry.attributes.position;if(sc.fromBufferAttribute(r,o),rc.fromBufferAttribute(r,s),n.distanceSqToSegment(sc,rc,Hl,Lp)>i)return;Hl.applyMatrix4(e.matrixWorld);const c=t.ray.origin.distanceTo(Hl);if(!(c<t.near||c>t.far))return{distance:c,point:Lp.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}class OA extends ci{static get type(){return"PointsMaterial"}constructor(t){super(),this.isPointsMaterial=!0,this.color=new ft(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}const Dp=new Zt,gh=new zc,ga=new go,_a=new N;class a4 extends Me{constructor(t=new ce,n=new OA){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,n){const i=this.geometry,o=this.matrixWorld,s=t.params.Points.threshold,r=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),ga.copy(i.boundingSphere),ga.applyMatrix4(o),ga.radius+=s,t.ray.intersectsSphere(ga)===!1)return;Dp.copy(o).invert(),gh.copy(t.ray).applyMatrix4(Dp);const a=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=i.index,h=i.attributes.position;if(l!==null){const f=Math.max(0,r.start),d=Math.min(l.count,r.start+r.count);for(let p=f,g=d;p<g;p++){const m=l.getX(p);_a.fromBufferAttribute(h,m),Np(_a,m,c,o,t,n,this)}}else{const f=Math.max(0,r.start),d=Math.min(h.count,r.start+r.count);for(let p=f,g=d;p<g;p++)_a.fromBufferAttribute(h,p),Np(_a,p,c,o,t,n,this)}}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}}function Np(e,t,n,i,o,s,r){const a=gh.distanceSqToPoint(e);if(a<n){const c=new N;gh.closestPointToPoint(e,c),c.applyMatrix4(i);const l=o.ray.origin.distanceTo(c);if(l<o.near||l>o.far)return;s.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:t,face:null,faceIndex:null,barycoord:null,object:r})}}class UA extends Pe{constructor(t,n,i,o,s,r,a,c,l){super(t,n,i,o,s,r,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}}class yf extends ce{constructor(t=1,n=32,i=0,o=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:n,thetaStart:i,thetaLength:o},n=Math.max(3,n);const s=[],r=[],a=[],c=[],l=new N,u=new Et;r.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let h=0,f=3;h<=n;h++,f+=3){const d=i+h/n*o;l.x=t*Math.cos(d),l.y=t*Math.sin(d),r.push(l.x,l.y,l.z),a.push(0,0,1),u.x=(r[f]/t+1)/2,u.y=(r[f+1]/t+1)/2,c.push(u.x,u.y)}for(let h=1;h<=n;h++)s.push(h,h+1,0);this.setIndex(s),this.setAttribute("position",new Yt(r,3)),this.setAttribute("normal",new Yt(a,3)),this.setAttribute("uv",new Yt(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new yf(t.radius,t.segments,t.thetaStart,t.thetaLength)}}class Wc extends ce{constructor(t=1,n=1,i=1,o=32,s=1,r=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:n,height:i,radialSegments:o,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:c};const l=this;o=Math.floor(o),s=Math.floor(s);const u=[],h=[],f=[],d=[];let p=0;const g=[],m=i/2;let _=0;v(),r===!1&&(t>0&&x(!0),n>0&&x(!1)),this.setIndex(u),this.setAttribute("position",new Yt(h,3)),this.setAttribute("normal",new Yt(f,3)),this.setAttribute("uv",new Yt(d,2));function v(){const M=new N,b=new N;let w=0;const A=(n-t)/i;for(let C=0;C<=s;C++){const y=[],S=C/s,P=S*(n-t)+t;for(let L=0;L<=o;L++){const D=L/o,B=D*c+a,V=Math.sin(B),H=Math.cos(B);b.x=P*V,b.y=-S*i+m,b.z=P*H,h.push(b.x,b.y,b.z),M.set(V,A,H).normalize(),f.push(M.x,M.y,M.z),d.push(D,1-S),y.push(p++)}g.push(y)}for(let C=0;C<o;C++)for(let y=0;y<s;y++){const S=g[y][C],P=g[y+1][C],L=g[y+1][C+1],D=g[y][C+1];(t>0||y!==0)&&(u.push(S,P,D),w+=3),(n>0||y!==s-1)&&(u.push(P,L,D),w+=3)}l.addGroup(_,w,0),_+=w}function x(M){const b=p,w=new Et,A=new N;let C=0;const y=M===!0?t:n,S=M===!0?1:-1;for(let L=1;L<=o;L++)h.push(0,m*S,0),f.push(0,S,0),d.push(.5,.5),p++;const P=p;for(let L=0;L<=o;L++){const B=L/o*c+a,V=Math.cos(B),H=Math.sin(B);A.x=y*H,A.y=m*S,A.z=y*V,h.push(A.x,A.y,A.z),f.push(0,S,0),w.x=V*.5+.5,w.y=H*.5*S+.5,d.push(w.x,w.y),p++}for(let L=0;L<o;L++){const D=b+L,B=P+L;M===!0?u.push(B,B+1,D):u.push(B+1,B,D),C+=3}l.addGroup(_,C,M===!0?1:2),_+=C}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Wc(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class L_ extends Wc{constructor(t=1,n=1,i=32,o=1,s=!1,r=0,a=Math.PI*2){super(0,t,n,i,o,s,r,a),this.type="ConeGeometry",this.parameters={radius:t,height:n,radialSegments:i,heightSegments:o,openEnded:s,thetaStart:r,thetaLength:a}}static fromJSON(t){return new L_(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class D_ extends ce{constructor(t=.5,n=1,i=32,o=1,s=0,r=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:n,thetaSegments:i,phiSegments:o,thetaStart:s,thetaLength:r},i=Math.max(3,i),o=Math.max(1,o);const a=[],c=[],l=[],u=[];let h=t;const f=(n-t)/o,d=new N,p=new Et;for(let g=0;g<=o;g++){for(let m=0;m<=i;m++){const _=s+m/i*r;d.x=h*Math.cos(_),d.y=h*Math.sin(_),c.push(d.x,d.y,d.z),l.push(0,0,1),p.x=(d.x/n+1)/2,p.y=(d.y/n+1)/2,u.push(p.x,p.y)}h+=f}for(let g=0;g<o;g++){const m=g*(i+1);for(let _=0;_<i;_++){const v=_+m,x=v,M=v+i+1,b=v+i+2,w=v+1;a.push(x,M,w),a.push(M,b,w)}}this.setIndex(a),this.setAttribute("position",new Yt(c,3)),this.setAttribute("normal",new Yt(l,3)),this.setAttribute("uv",new Yt(u,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new D_(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}}class N_ extends ce{constructor(t=1,n=32,i=16,o=0,s=Math.PI*2,r=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:n,heightSegments:i,phiStart:o,phiLength:s,thetaStart:r,thetaLength:a},n=Math.max(3,Math.floor(n)),i=Math.max(2,Math.floor(i));const c=Math.min(r+a,Math.PI);let l=0;const u=[],h=new N,f=new N,d=[],p=[],g=[],m=[];for(let _=0;_<=i;_++){const v=[],x=_/i;let M=0;_===0&&r===0?M=.5/n:_===i&&c===Math.PI&&(M=-.5/n);for(let b=0;b<=n;b++){const w=b/n;h.x=-t*Math.cos(o+w*s)*Math.sin(r+x*a),h.y=t*Math.cos(r+x*a),h.z=t*Math.sin(o+w*s)*Math.sin(r+x*a),p.push(h.x,h.y,h.z),f.copy(h).normalize(),g.push(f.x,f.y,f.z),m.push(w+M,1-x),v.push(l++)}u.push(v)}for(let _=0;_<i;_++)for(let v=0;v<n;v++){const x=u[_][v+1],M=u[_][v],b=u[_+1][v],w=u[_+1][v+1];(_!==0||r>0)&&d.push(x,M,w),(_!==i-1||c<Math.PI)&&d.push(M,b,w)}this.setIndex(d),this.setAttribute("position",new Yt(p,3)),this.setAttribute("normal",new Yt(g,3)),this.setAttribute("uv",new Yt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new N_(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}}class Op extends ci{static get type(){return"MeshStandardMaterial"}constructor(t){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.color=new ft(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new ft(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=gf,this.normalScale=new Et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Pn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class Be extends ci{static get type(){return"MeshLambertMaterial"}constructor(t){super(),this.isMeshLambertMaterial=!0,this.color=new ft(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new ft(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=gf,this.normalScale=new Et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Pn,this.combine=cf,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}const Up={enabled:!1,files:{},add:function(e,t){this.enabled!==!1&&(this.files[e]=t)},get:function(e){if(this.enabled!==!1)return this.files[e]},remove:function(e){delete this.files[e]},clear:function(){this.files={}}};class FA{constructor(t,n,i){const o=this;let s=!1,r=0,a=0,c;const l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=n,this.onError=i,this.itemStart=function(u){a++,s===!1&&o.onStart!==void 0&&o.onStart(u,r,a),s=!0},this.itemEnd=function(u){r++,o.onProgress!==void 0&&o.onProgress(u,r,a),r===a&&(s=!1,o.onLoad!==void 0&&o.onLoad())},this.itemError=function(u){o.onError!==void 0&&o.onError(u)},this.resolveURL=function(u){return c?c(u):u},this.setURLModifier=function(u){return c=u,this},this.addHandler=function(u,h){return l.push(u,h),this},this.removeHandler=function(u){const h=l.indexOf(u);return h!==-1&&l.splice(h,2),this},this.getHandler=function(u){for(let h=0,f=l.length;h<f;h+=2){const d=l[h],p=l[h+1];if(d.global&&(d.lastIndex=0),d.test(u))return p}return null}}}const BA=new FA;class Ef{constructor(t){this.manager=t!==void 0?t:BA,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,n){const i=this;return new Promise(function(o,s){i.load(t,o,n,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}}Ef.DEFAULT_MATERIAL_NAME="__DEFAULT";class kA extends Ef{constructor(t){super(t)}load(t,n,i,o){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);const s=this,r=Up.get(t);if(r!==void 0)return s.manager.itemStart(t),setTimeout(function(){n&&n(r),s.manager.itemEnd(t)},0),r;const a=yr("img");function c(){u(),Up.add(t,this),n&&n(this),s.manager.itemEnd(t)}function l(h){u(),o&&o(h),s.manager.itemError(t),s.manager.itemEnd(t)}function u(){a.removeEventListener("load",c,!1),a.removeEventListener("error",l,!1)}return a.addEventListener("load",c,!1),a.addEventListener("error",l,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),s.manager.itemStart(t),a.src=t,a}}class HA extends Ef{constructor(t){super(t)}load(t,n,i,o){const s=new Pe,r=new kA(this.manager);return r.setCrossOrigin(this.crossOrigin),r.setPath(this.path),r.load(t,function(a){s.image=a,s.needsUpdate=!0,n!==void 0&&n(s)},i,o),s}}class wf extends Me{constructor(t,n=1){super(),this.isLight=!0,this.type="Light",this.color=new ft(t),this.intensity=n}dispose(){}copy(t,n){return super.copy(t,n),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const n=super.toJSON(t);return n.object.color=this.color.getHex(),n.object.intensity=this.intensity,this.groundColor!==void 0&&(n.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(n.object.distance=this.distance),this.angle!==void 0&&(n.object.angle=this.angle),this.decay!==void 0&&(n.object.decay=this.decay),this.penumbra!==void 0&&(n.object.penumbra=this.penumbra),this.shadow!==void 0&&(n.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(n.object.target=this.target.uuid),n}}class zA extends wf{constructor(t,n,i){super(t,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Me.DEFAULT_UP),this.updateMatrix(),this.groundColor=new ft(n)}copy(t,n){return super.copy(t,n),this.groundColor.copy(t.groundColor),this}}const zl=new Zt,Fp=new N,Bp=new N;class O_{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Et(512,512),this.map=null,this.mapPass=null,this.matrix=new Zt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new xf,this._frameExtents=new Et(1,1),this._viewportCount=1,this._viewports=[new oe(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){const n=this.camera,i=this.matrix;Fp.setFromMatrixPosition(t.matrixWorld),n.position.copy(Fp),Bp.setFromMatrixPosition(t.target.matrixWorld),n.lookAt(Bp),n.updateMatrixWorld(),zl.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(zl),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(zl)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}const kp=new Zt,Gs=new N,Gl=new N;class GA extends O_{constructor(){super(new qe(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new Et(4,2),this._viewportCount=6,this._viewports=[new oe(2,1,1,1),new oe(0,1,1,1),new oe(3,1,1,1),new oe(1,1,1,1),new oe(3,0,1,1),new oe(1,0,1,1)],this._cubeDirections=[new N(1,0,0),new N(-1,0,0),new N(0,0,1),new N(0,0,-1),new N(0,1,0),new N(0,-1,0)],this._cubeUps=[new N(0,1,0),new N(0,1,0),new N(0,1,0),new N(0,1,0),new N(0,0,1),new N(0,0,-1)]}updateMatrices(t,n=0){const i=this.camera,o=this.matrix,s=t.distance||i.far;s!==i.far&&(i.far=s,i.updateProjectionMatrix()),Gs.setFromMatrixPosition(t.matrixWorld),i.position.copy(Gs),Gl.copy(i.position),Gl.add(this._cubeDirections[n]),i.up.copy(this._cubeUps[n]),i.lookAt(Gl),i.updateMatrixWorld(),o.makeTranslation(-Gs.x,-Gs.y,-Gs.z),kp.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),this._frustum.setFromProjectionMatrix(kp)}}class WA extends wf{constructor(t,n,i=0,o=2){super(t,n),this.isPointLight=!0,this.type="PointLight",this.distance=i,this.decay=o,this.shadow=new GA}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,n){return super.copy(t,n),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}}class VA extends O_{constructor(){super(new vf(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class XA extends wf{constructor(t,n){super(t,n),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Me.DEFAULT_UP),this.updateMatrix(),this.target=new Me,this.shadow=new VA}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}const Hp=new Zt;class c4{constructor(t,n,i=0,o=1/0){this.ray=new zc(t,n),this.near=i,this.far=o,this.camera=null,this.layers=new Mf,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,n){this.ray.set(t,n)}setFromCamera(t,n){n.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(n.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(n).sub(this.ray.origin).normalize(),this.camera=n):n.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,(n.near+n.far)/(n.near-n.far)).unproject(n),this.ray.direction.set(0,0,-1).transformDirection(n.matrixWorld),this.camera=n):console.error("THREE.Raycaster: Unsupported camera type: "+n.type)}setFromXRController(t){return Hp.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Hp),this}intersectObject(t,n=!0,i=[]){return _h(t,this,i,n),i.sort(zp),i}intersectObjects(t,n=!0,i=[]){for(let o=0,s=t.length;o<s;o++)_h(t[o],this,i,n);return i.sort(zp),i}}function zp(e,t){return e.distance-t.distance}function _h(e,t,n,i){let o=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(o=!1),o===!0&&i===!0){const s=e.children;for(let r=0,a=s.length;r<a;r++)_h(s[r],t,n,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:af}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=af);const le=200,Gp=4,_e=25,Un=le/_e,se=10,Le=le/se,YA=1;function $A(e,t,n=!1){if(!(!!n&&e>=3&&t>=3))return{minX:0,maxX:e*le,minY:0,maxY:t*le,hasBorder:!1};const o=YA*le;return{minX:o,maxX:e*le-o,minY:o,maxY:t*le-o,hasBorder:!0}}function Tf(e){return $A(e.spec.chunksX,e.spec.chunksY,!!e.spec.hasBorderPadding)}const ii=8,Wp=20,Vp=new TextEncoder,Xp=new TextDecoder;function zo(e,t){return e<0?0:e>=t?Math.max(0,t-1):e}function ro(e,t){return`${e}_${t}`}function qA(e,t,n){const i=new Map;for(let o=0;o<t;o++)for(let s=0;s<e;s++)i.set(ro(s,o),{cx:s,cy:o,biome:n?.[`${s},${o}`],terrainCells:[],tileRoles:{},objects:[]});return i}function KA(e,t=Date.now()){const n=Math.max(1,e.spec.chunksX),i=Math.max(1,e.spec.chunksY),o=e.spec.id||e.id||"untitled",s=qA(n,i,e.chunkBiomes),r=n*ii;for(let c=0;c<e.terrainCells.length;c++){const l=zo(Math.floor(c%r/ii),n),u=zo(Math.floor(Math.floor(c/r)/ii),i);s.get(ro(l,u))?.terrainCells.push(e.terrainCells[c])}for(const[c,l]of Object.entries(e.tileRoles??{})){const[u,h]=c.split(","),f=zo(Math.floor(Number(u)/Wp),n),d=zo(Math.floor(Number(h)/Wp),i),p=s.get(ro(f,d));p&&(p.tileRoles[c]=l)}for(const c of e.objects??[]){const l=zo(Math.floor(c.x/le),n),u=zo(Math.floor(c.y/le),i);s.get(ro(l,u))?.objects.push(c)}return{meta:{version:"4.0",id:o,spec:{...e.spec,id:o},nodes:e.nodes,edges:e.edges,zoningAreas:e.zoningAreas,chunkBiomes:e.chunkBiomes,precomputed:e.precomputed,updatedAt:t},chunks:Array.from(s.values())}}function ZA(e,t,n){for(let i=0;i<e.terrainCells.length;i++){const o=i%ii,s=Math.floor(i/ii),r=e.cx*ii+o,c=(e.cy*ii+s)*n+r;c>=0&&c<t.length&&(t[c]=e.terrainCells[i])}}function JA(e,t){const n=Math.max(1,e.spec.chunksX),i=Math.max(1,e.spec.chunksY),o=n*ii,s=o*i*ii,r=t.some(h=>h.terrainCells.length>0),a=r?Array.from({length:s},()=>({z:0,slopeNorth:!0,slopeEast:!0,slopeSouth:!0,slopeWest:!0})):[],c={},l=[],u={...e.chunkBiomes??{}};for(const h of t)r&&ZA(h,a,o),Object.assign(c,h.tileRoles),l.push(...h.objects),h.biome&&(u[`${h.cx},${h.cy}`]=h.biome);return{version:"3.0",id:e.id,spec:e.spec,nodes:e.nodes,edges:e.edges,zoningAreas:e.zoningAreas,terrainCells:a,objects:l,chunkBiomes:Object.keys(u).length>0?u:void 0,tileRoles:Object.keys(c).length>0?c:void 0,precomputed:e.precomputed}}function QA(e,t){const n=[{name:"meta.json",data:Vp.encode(JSON.stringify(e))}];for(const i of t)n.push({name:`chunks/${ro(i.cx,i.cy)}.json`,data:Vp.encode(JSON.stringify(i))});return n}function jA(e){let t=null;const n=[];for(const i of e){const o=i.name.replace(/^\.\//,"");o==="meta.json"?t=JSON.parse(Xp.decode(i.data)):o.startsWith("chunks/")&&o.endsWith(".json")&&n.push(JSON.parse(Xp.decode(i.data)))}if(!t)throw new Error("Invalid v4 tar archive: meta.json is missing");return{meta:t,chunks:n}}function Ln(e,t,n){const i=Math.min(1,Math.max(0,(n-e)/(t-e)));return i*i*(3-2*i)}function Af(e,t,n){let i=0;for(const o of[16,8,0]){const s=e>>o&255,r=t>>o&255;i|=Math.round(s+(r-s)*n)<<o}return i}function ee(e,t,n,i){return[[e,t],[n,t],[n,i],[e,i]]}function U_(e,t,n,i){return ee(e-n/2,t-i/2,e+n/2,t+i/2)}function tb(e,t=16){let n=Math.imul(e^e>>>t,2246822507);return n=Math.imul(n^n>>>13,3266489909),((n^n>>>16)>>>0)/4294967296}function F_(e,t,n=0,i=668265261,o=374761393,s=16){const r=Math.imul(e|0,i)^Math.imul(t|0,o)^Math.imul(n|0,2654435761);return tb(r,s)}function Vc(e,t,n){let i=!1;for(let o=0,s=n.length-1;o<n.length;s=o++){const[r,a]=n[o],[c,l]=n[s];a>t!=l>t&&e<(c-r)*(t-a)/(l-a+1e-9)+r&&(i=!i)}return i}function B_(e,t,n,i,o,s,r=0){const a=o-n,c=s-i,l=a*a+c*c;return l<=r?0:Math.max(0,Math.min(1,((e-n)*a+(t-i)*c)/l))}const Pt=4,ge=_e/Pt,eb=ge*Math.SQRT2/2,nb=.05,Ws=1e-6;function ib(e,t,n,i){const o=i[0]-n[0],s=i[1]-n[1],r=o*o+s*s,a=r>0?Math.max(0,Math.min(1,((e-n[0])*o+(t-n[1])*s)/r)):0;return Math.hypot(n[0]+o*a-e,n[1]+s*a-t)}function ob(e,t,n){return Vc(e,t,n)}function sb(e,t,n){if(e.kind==="polygon"&&ob(t,n,e.polygon))return 0;const i=e.kind==="band"?e.pts:e.polygon;if(i.length===1)return Math.hypot(i[0][0]-t,i[0][1]-n);let o=1/0;const s=e.kind==="band"?i.length-1:i.length;for(let r=0;r<s;r++)o=Math.min(o,ib(t,n,i[r],i[(r+1)%i.length]));return o}class rb{constructor(t,n){this.subCols=t,this.subRows=n}sources=new Map;range(t,n){const i=t.map(s=>s[0]),o=t.map(s=>s[1]);return{sx0:Math.max(0,Math.floor((Math.min(...i)-n)/ge)),sx1:Math.min(this.subCols-1,Math.floor((Math.max(...i)+n)/ge)),sy0:Math.max(0,Math.floor((Math.min(...o)-n)/ge)),sy1:Math.min(this.subRows-1,Math.floor((Math.max(...o)+n)/ge))}}add(t){const n=t.kind==="band"?t.pts:t.polygon;if(n.length===0)return;const i=(t.kind==="band"?t.halfWidth:t.margin)+eb,o=this.range(n,i);for(let s=o.sy0;s<=o.sy1;s++)for(let r=o.sx0;r<=o.sx1;r++)sb(t,(r+.5)*ge,(s+.5)*ge)<=i&&this.mark(s*this.subCols+r,t.sourceId)}mark(t,n){const i=this.sources.get(t);i?i.includes(n)||i.push(n):this.sources.set(t,[n])}has(t,n){return t>=0&&n>=0&&t<this.subCols&&n<this.subRows&&this.sources.has(n*this.subCols+t)}}function ab(e,t){return e.side!==t.side?e.side<t.side?-1:1:e.line!==t.line?e.line-t.line:e.t0-t.t0}function cb(e){const t=(e.t0+e.t1)/2,n=Math.floor(t/_e),i=e.side==="east";return{side:e.side,cellX:i?e.cell:n,cellY:i?n:e.cell,x:i?e.line:t,y:i?t:e.line,dropMeters:e.drop,grade:e.drop/_e,sourceIds:[...e.sources].sort()}}function lb(e){const t=[];for(const n of[...e].sort(ab)){const i=t[t.length-1];i&&ub(i,n)?hb(i,n):t.push({...n,sources:[...n.sources]})}return t.map(cb)}function ub(e,t){return e.side===t.side&&e.line===t.line&&Math.abs(e.t1-t.t0)<1e-6}function hb(e,t){e.t1=t.t1,e.drop=Math.max(e.drop,t.drop);for(const n of t.sources)e.sources.includes(n)||e.sources.push(n)}function Go(e,t,n){return(e.z00*(1-t)+e.z10*t)*(1-n)+(e.z01*(1-t)+e.z11*t)*n}class fb{constructor(t,n,i){if(this.cells=t,this.cols=n*Un,this.cols<=0||t.length===0)throw new Error("buildTerrainSurface: invalid terrain grid");this.rows=Math.floor(t.length/this.cols),this.subCols=this.cols*Pt,this.subRows=this.rows*Pt,this.mask=new rb(this.subCols,this.subRows);for(const o of i)this.mask.add(o);this.cliffRamps=lb(this.collectRampPieces())}cols;rows;cliffRamps;subCols;subRows;mask;cellAt(t,n){return this.cells[Math.max(0,Math.min(this.rows-1,n))*this.cols+Math.max(0,Math.min(this.cols-1,t))]}isEastEdgeSlope(t,n){return this.cellAt(t,n).slopeEast&&(this.cellAt(t+1,n).slopeWest??!0)}isSouthEdgeSlope(t,n){return this.cellAt(t,n).slopeSouth&&(this.cellAt(t,n+1).slopeNorth??!0)}corners(t,n,i){const o=this.cellAt(t,n),s=i||this.isEastEdgeSlope(t,n),r=i||this.isSouthEdgeSlope(t,n),a=o.z;return{z00:a,z10:s?this.cellAt(t+1,n).z:a,z01:r?this.cellAt(t,n+1).z:a,z11:s&&r?this.cellAt(t+1,n+1).z:a,east:s,south:r}}locate(t,n){const i=Math.max(0,Math.min(this.cols-1e-6,t/_e)),o=Math.max(0,Math.min(this.rows-1e-6,n/_e)),s=Math.floor(i),r=Math.floor(o),a=Math.min(this.subCols-1,Math.floor(i*Pt)),c=Math.min(this.subRows-1,Math.floor(o*Pt));return{k:this.corners(s,r,this.mask.has(a,c)),u:i-s,v:o-r}}heightAt(t,n){const i=this.locate(t,n);return Go(i.k,i.u,i.v)}evaluate(t,n){const{k:i,u:o,v:s}=this.locate(t,n),r=(i.z10-i.z00)/_e,a=(i.z01-i.z00)/_e;return{z:Go(i,o,s),slopeRadians:Math.atan(Math.hypot(r,a)),isCliffEdge:!i.east||!i.south}}outOfBoundsSubCorners(t,n){const i=t*ge,o=n*ge,s=i+ge,r=o+ge;return[this.heightAt(i,o),this.heightAt(s,o),this.heightAt(i,r),this.heightAt(s,r)]}subQuadCorners(t,n){if(t<0||n<0||t>=this.subCols||n>=this.subRows)return this.outOfBoundsSubCorners(t,n);const i=Math.floor(t/Pt),o=Math.floor(n/Pt),s=this.corners(i,o,this.mask.has(t,n)),r=(t-i*Pt)/Pt,a=(n-o*Pt)/Pt,c=r+1/Pt,l=a+1/Pt;return[Go(s,r,a),Go(s,c,a),Go(s,r,l),Go(s,c,l)]}meshHeightAt(t,n){const i=t/ge,o=n/ge,s=Math.floor(i),r=Math.floor(o),a=i-s,c=o-r;if(s<0||r<0||s>=this.subCols||r>=this.subRows){const[L,D,B,V]=this.outOfBoundsSubCorners(s,r);return c<=a?L+(D-L)*a+(V-D)*c:L+(B-L)*c+(V-B)*a}const l=Math.floor(s/Pt),u=Math.floor(r/Pt),h=this.cellAt(l,u),f=this.mask.has(s,r),d=f||this.isEastEdgeSlope(l,u),p=f||this.isSouthEdgeSlope(l,u),g=h.z,m=d?this.cellAt(l+1,u).z:g,_=p?this.cellAt(l,u+1).z:g,v=d&&p?this.cellAt(l+1,u+1).z:g,x=1/Pt,M=(s-l*Pt)*x,b=(r-u*Pt)*x,w=M+x,A=b+x,C=g*(1-M)*(1-b)+m*M*(1-b)+_*(1-M)*b+v*M*b,y=g*(1-w)*(1-b)+m*w*(1-b)+_*(1-w)*b+v*w*b,S=g*(1-M)*(1-A)+m*M*(1-A)+_*(1-M)*A+v*M*A,P=g*(1-w)*(1-A)+m*w*(1-A)+_*(1-w)*A+v*w*A;return c<=a?C+(y-C)*a+(P-y)*c:C+(S-C)*c+(P-S)*a}isRamp(t,n){return this.mask.has(t,n)}isPlanarCell(t,n){for(let o=0;o<Pt*Pt;o++)if(this.mask.has(t*Pt+o%Pt,n*Pt+Math.floor(o/Pt)))return!1;const i=this.corners(t,n,!1);return Math.abs(i.z00+i.z11-i.z10-i.z01)<Ws}subQuadPlane(t,n){const[i,o,s,r]=this.subQuadCorners(t,n);if(Math.abs(i+r-o-s)>=Ws)return null;const a=(o-i)/ge,c=(s-i)/ge;return{c:i-a*t*ge-c*n*ge,gx:a,gy:c}}planeOver(t,n,i,o){const s=this.subQuadPlane(t,n);if(!s)return null;for(let r=n;r<=o;r++)for(let a=t;a<=i;a++){const c=this.subQuadPlane(a,r);if(!c||Math.abs(c.c-s.c)>=Ws||Math.abs(c.gx-s.gx)>=Ws||Math.abs(c.gy-s.gy)>=Ws)return null}return s}collectRampPieces(){const t=[];for(const[n,i]of this.mask.sources){const o=n%this.subCols,s=Math.floor(n/this.subCols),r=this.rampPiece("east",o,s,i),a=this.rampPiece("south",o,s,i);r&&t.push(r),a&&t.push(a)}return t}rampPiece(t,n,i,o){const s=Math.floor(n/Pt),r=Math.floor(i/Pt),a=this.cellAt(s,r),c=t==="east";if((c?n:i)%Pt!==Pt-1||(c?this.isEastEdgeSlope(s,r)||s+1>=this.cols:this.isSouthEdgeSlope(s,r)||r+1>=this.rows))return null;const u=Math.abs((c?this.cellAt(s+1,r):this.cellAt(s,r+1)).z-a.z);if(u<=nb)return null;const h=c?i:n;return{side:t,line:((c?s:r)+1)*_e,t0:h*ge,t1:(h+1)*ge,cell:c?s:r,drop:u,sources:o}}}function ac(e){return new fb(e.cells,e.chunksX,e.corridors??[])}const Ke={R1_1L:3.5,R1_2L:6.5,R2_4L:13,R3_4L_MED:16,R4_6L_MED:22.5},we={S1_STANDARD:2.5,S2_BOULEVARD:4.5,S3_COMMERCIAL:4.5,S4_ARCADE:3.5,S5_WATERFRONT:3},cc={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:4,R4_6L_MED:6};function li(e){return Ke[e]*.5}const db=2,pb=4*Math.PI/180,Yp=8,$p=257,mb=7,gb=5*Math.PI/180,qp=2;function Fn(e,t){return Math.hypot(t[0]-e[0],t[1]-e[1])}function ms(e,t,n){return[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n]}function uo(e,t,n,i){const o=1-i;return[o*o*e[0]+2*o*i*t[0]+i*i*n[0],o*o*e[1]+2*o*i*t[1]+i*i*n[1]]}function Kp(e,t,n,i){const o=2*(1-i)*(t[0]-e[0])+2*i*(n[0]-t[0]),s=2*(1-i)*(t[1]-e[1])+2*i*(n[1]-t[1]);return Math.atan2(s,o)}function k_(e,t){const n=Math.abs(e-t)%(Math.PI*2);return n>Math.PI?Math.PI*2-n:n}function Zp(e,t){const n=Fn(e,t);return n<1e-9?null:[-(t[1]-e[1])/n,(t[0]-e[0])/n]}function bf(e,t,n){let i=Array.from({length:Yp+1},(o,s)=>s/Yp);for(let o=0;o<8&&i.length<$p;o++){const s=[i[0]];let r=!1;for(let a=1;a<i.length;a++){const c=i[a-1],l=i[a],u=Fn(uo(e,t,n,c),uo(e,t,n,l))>db,h=k_(Kp(e,t,n,c),Kp(e,t,n,l))>pb;(u||h)&&s.length+(i.length-a)<$p&&(s.push((c+l)/2),r=!0),s.push(l)}if(i=s,!r)break}return i}function Jp(e,t){return[(e[0]+t[0])*.5,(e[1]+t[1])*.5]}function _b(e,t,n){const i=[e];for(let o=0;o<t.length;o++){const s=[t[o][0],t[o][1]],r=o===0?e:Jp([t[o-1][0],t[o-1][1]],s),a=o===t.length-1?n:Jp(s,[t[o+1][0],t[o+1][1]]),c=bf(r,s,a).map(l=>uo(r,s,a,l));for(let l=1;l<c.length;l++)i.push(c[l])}return i[0]=e,i[i.length-1]=n,i}function Rf(e,t,n){const i=[t.x,t.y],o=[n.x,n.y];if(e.geometryType==="spline"&&e.controlPoints.length===1){const r=[e.controlPoints[0][0],e.controlPoints[0][1]],a=bf(i,r,o).map(c=>uo(i,r,o,c));return a[0]=i,a[a.length-1]=o,a}if(e.geometryType==="spline"&&e.controlPoints.length>=2)return _b(i,e.controlPoints,o);const s=[i,...e.controlPoints.map(r=>[r[0],r[1]]),o];return s.length<=2?s:H_(s,Math.max(mb,li(e.roadProfile)+1))}function nn(e){let t=0;for(let n=1;n<e.length;n++)t+=Fn(e[n-1],e[n]);return t}function gn(e,t){if(e.length===0)return{point:[0,0],tangent:[1,0]};if(e.length===1)return{point:[e[0][0],e[0][1]],tangent:[1,0]};let n=Math.max(0,t),i=[1,0];for(let s=1;s<e.length;s++){const r=Fn(e[s-1],e[s]);if(!(r<1e-9)){if(i=[(e[s][0]-e[s-1][0])/r,(e[s][1]-e[s-1][1])/r],n<=r)return{point:ms(e[s-1],e[s],n/r),tangent:i};n-=r}}const o=e[e.length-1];return{point:[o[0],o[1]],tangent:i}}function gs(e,t,n){const i=nn(e);let o=Math.max(0,t),s=Math.max(0,n);if(o+s>i*.98){const c=i*.98/(o+s||1);o*=c,s*=c}const r=[gn(e,o).point];let a=0;for(let c=1;c<e.length-1;c++)a+=Fn(e[c-1],e[c]),a>o+1e-6&&a<i-s-1e-6&&r.push([e[c][0],e[c][1]]);return r.push(gn(e,i-s).point),r}function Bn(e,t){const n=e.length,i=[];for(let o=0;o<n;o++){const s=o>0?Zp(e[o-1],e[o]):null,r=o<n-1?Zp(e[o],e[o+1]):null,a=s??r??[0,0],c=r??s??[0,0];let l=a[0]+c[0],u=a[1]+c[1];const h=Math.hypot(l,u)||1;l/=h,u/=h;const f=Math.min(qp,1/Math.max(1/qp,l*a[0]+u*a[1]));i.push([e[o][0]+l*t*f,e[o][1]+u*t*f])}return i}function H_(e,t){const n=e.filter((s,r)=>r===0||Fn(e[r-1],s)>1e-6);if(n.length<=2)return n.map(s=>[s[0],s[1]]);const i=[[n[0][0],n[0][1]]];for(let s=1;s<n.length-1;s++){const r=n[s],a=n[s-1],c=n[s+1],l=Fn(r,a),u=Fn(r,c),h=k_(Math.atan2(r[1]-a[1],r[0]-a[0]),Math.atan2(c[1]-r[1],c[0]-r[0]));if(h<.001){i.push([r[0],r[1]]);continue}const f=Math.min(t,l/2,u/2),d=ms(r,a,f/l),p=ms(r,c,f/u),g=Math.max(2,Math.ceil(h/gb));for(let m=0;m<=g;m++)i.push(uo(d,r,p,m/g))}const o=n[n.length-1];return i.push([o[0],o[1]]),i.filter((s,r)=>r===0||Fn(i[r-1],s)>1e-6)}function Mb(e,t){if(e.length<2)return e.map(i=>[i[0],i[1]]);const n=[[e[0][0],e[0][1]]];for(let i=1;i<e.length;i++){const o=Math.max(1,Math.ceil(Fn(e[i-1],e[i])/t));for(let s=1;s<=o;s++)n.push(ms(e[i-1],e[i],s/o))}return n}function xb(e,t,n,i){const o=t[0]*i[1]-t[1]*i[0];if(Math.abs(o)<1e-6)return null;const s=n[0]-e[0],r=n[1]-e[1];return{s:(s*i[1]-r*i[0])/o,r:(s*t[1]-r*t[0])/o}}const Qp=5,jp=.5,vb=2,Sb=35,yb=.45,Xc=Math.PI/180,Mh=60*Xc,Eb=.5*Xc,wb=30*Xc,Yc=20*Xc,Tb=40,Ab=10,bb=2,Rb=.85,tm=10,Cb=8,Pb="_wp_",hr=Math.PI*2;function lc(e){return(e%hr+hr)%hr}function z_(e,t){const n=lc(e-t);return n>Math.PI?hr-n:n}function $c(e,t){return lc(t-e)||hr}function G_(e,t){return Math.hypot(t[0]-e[0],t[1]-e[1])}function W_(e){return e.includes(Pb)}function Cf(e,t){const n=e.lines.get(t.edge.id)??[];return t.end==="from"?n:[...n].reverse()}function V_(e){const t=gn(e,Math.min(.5,nn(e)/2));return Math.atan2(t.tangent[1],t.tangent[0])}function X_(e){const t=we[e.edge.sidewalkLeft],n=we[e.edge.sidewalkRight];return e.end==="from"?{plus:t,minus:n}:{plus:n,minus:t}}function em(e){const t=X_(e);return li(e.edge.roadProfile)+Math.max(t.plus,t.minus)}function Y_(e,t){return(e.incident.get(t)??[]).map(n=>({...n,angle:V_(Cf(e,n))})).sort((n,i)=>n.angle-i.angle)}function Ib(e,t){const n={nodeMap:new Map(e.map(i=>[i.id,i])),lines:new Map,incident:new Map,valid:[],bent:new Set,warnings:[]};for(const i of t){const o=n.nodeMap.get(i.from),s=n.nodeMap.get(i.to);if(!o||!s)continue;if(i.from===i.to){n.warnings.push({code:"SELF_LOOP_EDGE",edgeId:i.id,x:o.x,y:o.y});continue}const r=Rf(i,o,s);if(!(nn(r)<.5)){n.lines.set(i.id,r),n.valid.push(i);for(const a of[{id:i.from,end:"from"},{id:i.to,end:"to"}]){const c=n.incident.get(a.id)??[];c.push({edge:i,end:a.end}),n.incident.set(a.id,c)}}}return n}function Lb(e,t){const n=Y_(e,t.id);if(n.length<2)return;n.some((o,s)=>$c(o.angle,n[(s+1)%n.length].angle)<wb)&&e.warnings.push({code:"ACUTE_INTERSECTION",nodeId:t.id,x:t.x,y:t.y})}function nm(e,t){return t.some(n=>n!==e&&z_(n.angle,e.angle)>=Math.PI-Yc)}function Db(e,t,n){const i=cc[e.edge.roadProfile],o=cc[t.edge.roadProfile];if(i!==o)return i<o;const s=Ke[e.edge.roadProfile],r=Ke[t.edge.roadProfile];if(s!==r)return s<r;const a=nm(e,n),c=nm(t,n);return a!==c?!a:e.edge.id>t.edge.id}function Nb(e,t,n){const i=e.angle+n*(Math.PI/2);if(z_(i,t.angle)>=Mh)return i;const o=n>0?lc(t.angle-e.angle):lc(e.angle-t.angle);return o/2<Mh?null:e.angle+n*(o/2)}function Ob(e,t,n){const i=e.length,o=e[t],s=e[(t+1)%i],r=$c(o.angle,s.angle);if(r>=Mh-Eb)return null;const a=Db(o,s,e),c=a?o:s,l=`${c.edge.id}|${c.end}`;if(n.has(l))return null;n.add(l);const u=a?-1:1,h=e[(e.indexOf(c)+u+i)%i],f=a?s:o,d=Nb(f,h,u);return d===null?null:{bendee:c,partner:f,target:d,gap:r}}function Ub(e,t){for(let n=0;n<e.length;n++){const i=Ob(e,n,t);if(i)return i}return null}function Fb(e,t,n){const i=nn(t);if(i<Tb)return null;const o=em(n.partner),s=Math.min(o+Ab,.35*i),r=Math.max(Math.sin(n.gap),.001),a=(o+em(n.bendee)+bb)/r,c=Math.min(Math.max(s/r,a,1.5*s),Rb*i),l=[e[0]+Math.cos(n.target)*s,e[1]+Math.sin(n.target)*s],u=gs(t,c,0);return H_([e,l,...u],Math.max(7,li(n.bendee.edge.roadProfile)+1))}function Bb(e,t){const n=e.incident.get(t.id)?.length??0;if(n<3||W_(t.id))return;const i=new Set;for(let o=0;o<n;o++){const s=Ub(Y_(e,t.id),i);if(!s)return;const r=Fb([t.x,t.y],Cf(e,s.bendee),s);r&&(e.lines.set(s.bendee.edge.id,s.bendee.end==="from"?r:[...r].reverse()),e.bent.add(`${t.id}|${s.bendee.edge.id}|${s.bendee.end}`),e.warnings.push({code:"SHALLOW_ARM_BENT",nodeId:t.id,edgeId:s.bendee.edge.id,x:t.x,y:t.y}))}}function kb(e,t){return(e.incident.get(t.id)??[]).map(n=>{const i=Cf(e,n),o=X_(n),s=V_(i);return{edgeId:n.edge.id,end:n.end,angle:s,trim:0,mouth:[t.x,t.y],dir:[Math.cos(s),Math.sin(s)],halfWidth:li(n.edge.roadProfile),sidewalkPlus:o.plus,sidewalkMinus:o.minus,bent:e.bent.has(`${t.id}|${n.edge.id}|${n.end}`),outward:i}}).sort((n,i)=>n.angle-i.angle)}function Hb(e,t,n){return t===1?"dead_end":n==="none"?"none":t===2?W_(e)?"waypoint":"pedestrian_crossing":"junction"}function zb(e,t){const n=$c(e.angle,t.angle);if(n>=Math.PI-1e-6)return[0,0];const i=Math.sin(n),o=Math.cos(n),s=e.halfWidth,r=t.halfWidth,a=s+e.sidewalkPlus,c=r+t.sidewalkMinus;return[Math.max((r+s*o)/i+Qp,(c+a*o)/i+jp),Math.max((s+r*o)/i+Qp,(a+c*o)/i+jp)]}function Gb(e,t=!1){const n=e.length;if(n<2)return;const i=e.map(()=>t?0:vb);for(let o=0;o<n;o++){const s=(o+1)%n,[r,a]=zb(e[o],e[s]);i[o]=Math.max(i[o],r),i[s]=Math.max(i[s],a)}e.forEach((o,s)=>{o.trim=Math.min(i[s],Sb,yb*nn(o.outward));const r=gn(o.outward,o.trim);o.mouth=r.point,o.dir=r.tangent})}function Vs(e,t){return[e.mouth[0]-e.dir[1]*t,e.mouth[1]+e.dir[0]*t]}function im(e,t,n){const i=[];for(let o=0;o<=tm;o++){const s=o/tm;i.push(t?uo(e,t,n,s):[e[0]+(n[0]-e[0])*s,e[1]+(n[1]-e[1])*s])}return i}function om(e,t,n,i,o){const s=xb(t,n,i,o);if(!s||s.s>1e-6||s.r>1e-6)return null;const r=[t[0]+n[0]*s.s,t[1]+n[1]*s.s];return e.reflex&&G_(r,e.center)>e.reach?null:r}function Wb(e,t){const{arms:n}=e;if(n.length<2)return;const i=[];n.forEach((o,s)=>{const r=n[(s+1)%n.length],a={center:t,reflex:$c(o.angle,r.angle)>=Math.PI-1e-6,reach:Math.max(o.trim,r.trim)+2*Math.max(o.halfWidth,r.halfWidth)},c=Vs(o,o.halfWidth),l=Vs(r,-r.halfWidth),u=im(c,om(a,c,o.dir,l,r.dir),l),h=Vs(o,o.halfWidth+o.sidewalkPlus),f=Vs(r,-(r.halfWidth+r.sidewalkMinus)),d={...a,reach:a.reach+Cb},p=im(h,om(d,h,o.dir,f,r.dir),f);i.push(Vs(o,-o.halfWidth),...u.slice(0,-1)),e.sidewalkCorners.push({inner:u,outer:p})}),e.carriageway=i.filter((o,s)=>G_(o,i[(s+i.length-1)%i.length])>1e-6)}function qc(e,t){const n=Ib(e,t);for(const r of e)Lb(n,r),Bb(n,r);const i=new Map,o=new Map;for(const r of e){const a=kb(n,r);if(a.length===0)continue;Gb(a,r.override==="none");for(const l of a)o.set(`${l.edgeId}|${l.end}`,l.trim);const c={nodeId:r.id,kind:Hb(r.id,a.length,r.override),arms:a,carriageway:[],sidewalkCorners:[]};Wb(c,[r.x,r.y]),i.set(r.id,c)}const s=new Map;for(const r of n.valid){const a=n.lines.get(r.id)??[],c=o.get(`${r.id}|from`)??0,l=o.get(`${r.id}|to`)??0;s.set(r.id,{edgeId:r.id,centerline:a,trimStart:c,trimEnd:l,base:gs(a,c,l)})}return{nodes:i,edges:s,warnings:n.warnings}}const sm=new WeakMap;function bs(e,t){const n=sm.get(t);if(n&&n.nodes===e)return n.layout;const i=qc(e,t);return sm.set(t,{nodes:e,layout:i}),i}const rm=1;function $_(e,t,n=qc(e,t)){const i=new Map(t.map(s=>[s.id,s])),o=[];for(const[s,r]of n.edges){const a=i.get(s);if(!a||a.elevationMode!=="ground"||r.centerline.length<2)continue;const c=Math.max(we[a.sidewalkLeft],we[a.sidewalkRight]);o.push({kind:"band",sourceId:s,pts:r.centerline,halfWidth:Ke[a.roadProfile]/2+c+rm})}for(const[s,r]of n.nodes){if(r.carriageway.length<3||!r.arms.every(c=>i.get(c.edgeId)?.elevationMode==="ground"))continue;const a=Math.max(0,...r.arms.map(c=>Math.max(c.sidewalkPlus,c.sidewalkMinus)));o.push({kind:"polygon",sourceId:s,polygon:r.carriageway,margin:a+rm})}return o}function Vb(e){return ac({cells:e.terrainCells,chunksX:e.spec.chunksX,corridors:$_(e.nodes,e.edges)})}const am=new WeakMap;function sn(e){const t=am.get(e);if(t&&t.terrainCells===e.terrainCells&&t.chunksX===e.spec.chunksX&&t.nodes===e.nodes&&t.edges===e.edges)return t.surface;const n=Vb(e);return am.set(e,{terrainCells:e.terrainCells,chunksX:e.spec.chunksX,nodes:e.nodes,edges:e.edges,surface:n}),n}const Xb="none",Yb=300,$b=12/Yb,q_={morning:6.5,noon:12,night:21},Wl=[[0,"night"],[4.5,"night"],[5.5,"dusk"],[7,"noon"],[16.5,"noon"],[18,"dusk"],[19.5,"night"],[24,"night"]];function l4(e){return e==="morning"||e==="noon"||e==="night"||e==="none"?e:Xb}function u4(e){return e==="none"?null:q_[e]}function h4(e,t){const n=(e+t*$b)%24;return n<0?n+24:n}function qb(e,t){const n=Math.min(24,Math.max(0,e));for(let i=1;i<Wl.length;i++){const[o,s]=Wl[i];if(n>o)continue;const[r,a]=Wl[i-1];return t.a=a,t.b=s,t.t=a===s||o<=r?0:(n-r)/(o-r),t}return t.a="night",t.b="night",t.t=0,t}function Kb(e){return e.t<.5?e.a:e.b}function Kc(e,t){const n=t[e.a];return n+(t[e.b]-n)*e.t}function f4(e){const t=Math.round(e*60),n=Math.floor(t/60)%24,i=t%60;return`${n}:${i<10?"0":""}${i}`}function Zc(e){let t=e>>>0;return()=>{t=t+1831565813|0;let n=Math.imul(t^t>>>15,1|t);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296}}const Zb={R1_1L:7,R1_2L:8.5,R2_4L:12,R3_4L_MED:14,R4_6L_MED:17.5};function Jb(e,t,n,i){if(t.elevationMode!=="custom")return!1;const o=e.terrainCells.length>0?sn(e).evaluate(n,i).z:0;return(t.customHeightMeters??0)-o<=-2}function Qb(e,t,n){let i={dist:1/0,nx:0,ny:1};for(let o=0;o<e.length-1;o++){const s=tR(t,n,e[o][0],e[o][1],e[o+1][0],e[o+1][1]);s.dist<i.dist&&(i=s)}return i}function jb(e,t,n,i,o,s){return e.geometryType!=="line"?!1:i<Math.min(t.x,n.x)-s||i>Math.max(t.x,n.x)+s||o<Math.min(t.y,n.y)-s||o>Math.max(t.y,n.y)+s}function Pf(e,t,n,i){let o=!1,s=1/0,r=0,a={nx:0,ny:1};const c=bs(e.nodes,e.edges);for(const l of e.edges){const u=t.get(l.from),h=t.get(l.to);if(!u||!h||Jb(e,l,n,i))continue;const f=Zb[l.roadProfile];if(jb(l,u,h,n,i,Math.max(f,s)+25))continue;const d=c.edges.get(l.id)?.centerline??Rf(l,u,h),p=Qb(d,n,i);p.dist<f&&(o=!0),p.dist<s&&(s=p.dist,r=f,a={nx:p.nx,ny:p.ny})}return{blocked:o,minRoadDist:s,minClearance:r,bestNormal:a}}function tR(e,t,n,i,o,s){const r=o-n,a=s-i,c=r*r+a*a,l=c>1e-9?Math.max(0,Math.min(1,((e-n)*r+(t-i)*a)/c)):0,u=n+r*l,h=i+a*l,f=e-u,d=t-h,p=Math.hypot(f,d);return{dist:p,nx:p>1e-6?f/p:0,ny:p>1e-6?d/p:1}}function K_(e,t,n){let i;for(const o of e)Vc(t,n,o.polygon)&&(!i||o.priority>i.priority||o.priority===i.priority&&o.id<i.id)&&(i=o);return i}function eR(e,t){const n=Math.atan2(-t,-e);return Math.round(n/(Math.PI/2))*(Math.PI/2)}function Nr(e,t,n,i){return[e*le+(n+.5)*se,t*le+(i+.5)*se]}const xh=1e-8;function uc(e){let t=0;for(let n=0;n<e.length;n++){const i=e[n],o=e[(n+1)%e.length];t+=i[0]*o[1]-o[0]*i[1]}return t}function cm(e,t,n,i){return i*((t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0]))}function Z_(e,t,n,i=1){const o=[];for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length],c=cm(t,n,r,i),l=cm(t,n,a,i);if(c>=0&&o.push(r),c>=0!=l>=0){const u=c/(c-l);o.push([r[0]+(a[0]-r[0])*u,r[1]+(a[1]-r[1])*u])}}return o}function nR(e,t){const n=Math.sign(uc(t));let i=e;for(let o=0;o<t.length&&i.length>0;o++)i=Z_(i,t[o],t[(o+1)%t.length],n);return i}function iR(e,t,n){const i=ge,[o,s,r,a]=e.subQuadCorners(t,n),c=t*i,l=n*i,u=c+i,h=l+i;return[{poly:[[c,l],[u,l],[u,h]],z0:o,x0:c,y0:l,gx:(s-o)/i,gy:(a-s)/i},{poly:[[c,l],[u,h],[c,h]],z0:o,x0:c,y0:l,gx:(a-r)/i,gy:(r-o)/i}]}function Vl(e,t){return e.z0+e.gx*(t[0]-e.x0)+e.gy*(t[1]-e.y0)}function oR(e,t,n,i){const o=nR(e,t.poly);if(!(o.length<3||Math.abs(uc(o))<xh*2))for(let s=1;s+1<o.length;s++){const[r,a,c]=[o[0],o[s],o[s+1]];Math.abs(uc([r,a,c]))<xh*2||i.push(r[0],Vl(t,r)+n,r[1],a[0],Vl(t,a)+n,a[1],c[0],Vl(t,c)+n,c[1])}}function wr(e,t,n,i,o,s){const r=[t,n,i];if(Math.abs(uc(r))<xh*2)return;const a=ge,c=Math.floor(Math.min(t[0],n[0],i[0])/a),l=Math.floor(Math.max(t[0],n[0],i[0])/a),u=Math.floor(Math.min(t[1],n[1],i[1])/a),h=Math.floor(Math.max(t[1],n[1],i[1])/a),f=e.planeOver(c,u,l,h);if(f){for(const d of r)s.push(d[0],f.c+f.gx*d[0]+f.gy*d[1]+o,d[1]);return}for(let d=u;d<=h;d++)for(let p=c;p<=l;p++)for(const g of iR(e,p,d))oR(r,g,o,s)}const Si=.17,sR=2.4,lm=.48,um=1.05,rR=.45,hm=2.6,aR=.25;function cR(e){if(e.kind==="stop_line")return[fm(e,rR,e.width??4,0)];const t=e.kind==="scramble_crosswalk",n=t?hm:sR,i=t?hm/2+aR+lm/2:-1,o=Math.max(3,Math.floor((e.width??6)/um)),s=[];for(let r=0;r<o;r++){const a=(r-(o-1)/2)*um;Math.abs(a)>=i&&s.push(fm(e,n,lm,a))}return s}function fm(e,t,n,i){const o=Math.cos(e.angle),s=Math.sin(e.angle);return[[-t/2,i-n/2],[t/2,i-n/2],[t/2,i+n/2],[-t/2,i+n/2]].map(([a,c])=>[e.x+a*o-c*s,e.y+a*s+c*o])}function lR(e,t,n,i,o,s){const r=o(e)+Si,a=o(t)+Si,c=o(n)+Si,l=o(i)+Si,u=o([(e[0]+n[0])*.5,(e[1]+n[1])*.5])+Si,h=Math.min((r+c)*.5,(a+l)*.5);let f=Math.max(0,u-h);const d=[[e,t,r,a],[t,n,a,c],[n,i,c,l],[i,e,l,r]];for(const[v,x,M,b]of d){const w=o([(v[0]+x[0])*.5,(v[1]+x[1])*.5])+Si;f=Math.max(f,w-(M+b)*.5)}const p=r+f,g=a+f,m=c+f,_=l+f;s.push(e[0],p,e[1],t[0],g,t[1],n[0],m,n[1],e[0],p,e[1],n[0],m,n[1],i[0],_,i[1])}function uR(e,t,n,i){for(const o of e)for(const[s,r,a,c]of cR(o)){if(i){lR(s,r,a,c,i,t);continue}const l=o.z+Si;t.push(s[0],l,s[1],r[0],l,r[1],a[0],l,a[1],s[0],l,s[1],a[0],l,a[1],c[0],l,c[1])}}const hR={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3},fR=.65,J_=new Set(["R3_4L_MED","R4_6L_MED"]);function Q_(e){return Math.max(1.2,li(e)-.35)}function If(e){const t=Q_(e);if(e==="R1_1L")return[t,-t];const n=J_.has(e)?fR:0,i=hR[e];return i===2?[t,li(e)*.5,n]:Array.from({length:i+1},(o,s)=>t-(t-n)*s/i)}function dR(e){const t=If(e);return t.slice(0,-1).map((n,i)=>(n+t[i+1])/2)}function pR(e){return e==="R1_1L"?[]:If(e).slice(1,-1)}const j_=4869200,mR=10263188,gR=7027250,_R=5988456,MR=2829876,xR=11054515,vR=4156213,SR=.1,dm=.05,pm=1,Ya=3,t1=.4,yR=Ya*3+t1*2,ER=2,Tr=5,wR=[5,17],TR=[30,50],Ma=.75,nr=2.5,AR=.2,_s=12,bR=.82,RR=.75,mm=.25,gm=6,_m=30,CR=30,vh=.45,PR=.2,Xl=.14,Mm=.36,xm=12,Sh=.45,IR=.12,LR=.15,DR=.35,NR=.15,OR=2,e1=new Set(["R3_4L_MED","R4_6L_MED"]),UR={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3};function ho(e){const t=n=>{const i=n/255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4};return[t(e>>16&255),t(e>>8&255),t(e&255)]}const ir=80,hc=240;function n1(e,t){const n=[];for(let i=0;i+1<e.length;i++)n.push([e[i],e[i+1],t[i+1]],[e[i],t[i+1],t[i]]);return n}const Yl=ee(32.5,0,47.5,hc),FR=[{char:"れ",polys:[Yl,ee(0,50,32.5,80),[[0,180],[32.5,104],[32.5,141],[0,217]],[[47.5,65],[57.5,40],[57.5,80],[47.5,104]],ee(57.5,40,72.5,200),[[57.5,200],[80,200],[80,230],[57.5,240]]]},{char:"ま",polys:[Yl,ee(0,35,ir,65),ee(0,90,ir,120),...n1([[32.5,151.5],[18,155],[5.8,166],[0,181],[0,208],[5.8,222.6],[18,235],[27.8,238.6],[32.5,hc]],[[32.5,166],[25.3,166.3],[16.8,178],[14.4,192],[15.6,212.7],[20,220],[25.3,224],[30,225],[32.5,225]]),[[47.5,151.5],[54.6,154.8],[61.9,158.4],[80,200.4],[80,237.4],[47.5,166]]]},{char:"止",polys:[Yl,ee(47.5,60,ir,90),ee(9,80,24,210),ee(0,210,ir,hc)]}];function i1(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t<0?[...e].reverse():e}function BR(){const e=pm/ir,t=Ya/hc;return FR.map((n,i)=>{const o=i*(Ya+t1)+Ya;return{char:n.char,polys:n.polys.map(s=>i1(s.map(([r,a])=>[-pm/2+r*e,o-a*t])))}})}const Ar=.075,vm=.225;function o1(e){const t=Tr-e;return[ee(-Ar,0,Ar,t),[[-vm,t],[vm,t],[0,Tr]]]}function Sm(){const e=-Ar-.2;return[...o1(2.2),ee(e,.9,-Ar,1.65),[[e,.15],[e,2.35],[e-.35,1.25]]]}function kR(){const e=Ar,t=-.28;return[ee(-e,0,e,3.44),[[t,Tr-2.2],[t,Tr],[e-.75,3.85]],...n1([[t,4.18],[-.08,4.1],[.04,3.95],[e,3.75],[e,3.44]],[[t,3.6],[-.2,3.59],[-.13,3.53],[-.09,3.47],[-e,3.44]])]}function ym(e){return e.map(t=>t.map(([n,i])=>[-n,i]))}function HR(e){let t;return e==="straight"?t=o1(2.5):e==="straight_left"?t=Sm():e==="straight_right"?t=ym(Sm()):t=ym(kR()),t.map(i1)}function zR(){const e=[[0,-nr],[Ma,0],[0,nr],[-Ma,0]],t=Ma*nr/Math.hypot(Ma,nr),n=1-AR/t,i=e.map(([o,s])=>[o*n,s*n]);return e.map((o,s)=>{const r=(s+1)%4;return[o,e[r],i[r],i[s]]})}function GR(){const e=[],t=Sh,n=t*2;for(let i=.3;i+.3+n<=_s;i+=1.2)e.push([[-t,-i],[-t,-(i+.3)],[t,-(i+.3+n)],[t,-(i+n)]]);return e}function Lf(e){let t=2166136261;for(let n=0;n<e.length;n++)t=Math.imul(t^e.charCodeAt(n),16777619);return Zc(t>>>0)}function WR(e,t){const n=t===1?1:-1;return e.profile!=="R1_1L"||e.onewayDirection!=="backward"===(n===1)?n:null}function VR(e,t){return dR(e).map(n=>-t*n)}function XR(e){return e>=3?["straight_left",...Array(e-2).fill("straight"),"right"]:["straight_left","straight_right"]}function fc(e,t,n,i,o,s,r=!1){if(i>e.input.length/2)return;const a=(r?e.sCross:e.sStop)-e.dir*n;e.plan.shapes.push({kind:t,s:a,offset:o,dir:e.dir,polys:s})}function YR(e){if(!(e.input.profile==="R1_1L"||e.input.profile==="R1_2L")||!e.end.isJunction||e.end.signalized)return;const n=BR().flatMap(o=>o.polys),i=ER+yR;for(const o of e.lanes)fc(e,"stop_text",i,e.end.stopLineFromMouth+i,o,n)}function $R(e){const t=UR[e.input.profile];if(!e.end.signalized||t<2)return;const n=XR(t);e.lanes.forEach((i,o)=>{for(const s of wR){const r=s+Tr;fc(e,`arrow_${n[o]}`,r,e.end.stopLineFromMouth+r,i,HR(n[o]))}})}function qR(e){for(const t of e.lanes)for(const n of TR)fc(e,"diamond",n,e.end.crosswalkFromMouth+n+nr,t,zR(),!0);e1.has(e.input.profile)&&fc(e,"median_zebra",0,e.end.stopLineFromMouth+_s,0,GR())}function KR(e){if(e.end.stopLineFromMouth+_s>e.input.length/2)return;const t=ho(j_),n=$a(t,bR),i=e.sStop-e.dir*_s,[o,s]=e.dir===1?[t,n]:[n,t];for(const r of e.lanes)for(const a of[-1,1]){const c=r+a*RR;e.plan.strips.push({kind:"grime",s0:Math.min(i,e.sStop),s1:Math.max(i,e.sStop),o0:c-mm,o1:c+mm,color0:o,color1:s})}}function Em(e,t,n){const i=e.ends[t],o=WR(e,t);if(!i.hasStopLine||o===null)return;const s=t===0,r={input:e,end:i,dir:o,sStop:s?i.stopLineFromMouth:e.length-i.stopLineFromMouth,sCross:s?i.crosswalkFromMouth:e.length-i.crosswalkFromMouth,lanes:VR(e.profile,o),plan:n};YR(r),$R(r),qR(r),KR(r)}function wm(e,t){return e.hasStopLine?e.stopLineFromMouth+(t?_s:0):0}function ZR(e,t){if(e.profile!=="R4_6L_MED")return;const[n,i]=If(e.profile),o=ho(gR),[s,r]=e.ends;for(const a of[1,-1]){const c=wm(s,a===-1),l=e.length-wm(r,a===1);l-c<1||t.strips.push({kind:"bus_lane",s0:c,s1:l,o0:-a*n,o1:-a*i,color0:o,color1:o})}}function JR(e,t){const n=li(e.profile),i=PR+vh,o=[1,-1].map(c=>({side:c,width:e.sidewalkWidths[c===1?0:1]})).filter(c=>c.width>=i*2);if(o.length===0)return;const s=e.length-gm,r=Lf(`manhole:${e.edgeId}`);let a=gm+r()*_m;for(;a<=s;){const{side:c,width:l}=o[Math.floor(r()*o.length)%o.length],u=i+r()*(l-i*2);t.manholes.push({s:a,offset:c*(n+u)}),a+=_m+r()*CR}}function Tm(e){return e.hasStopLine?e.stopLineFromMouth+_s:OR}function QR(e,t){if(!e1.has(e.profile)||e.medianStyle!=="planted_trees")return;const n=Tm(e.ends[0]),i=e.length-Tm(e.ends[1]);i-n>=2&&(t.planter={s0:n,s1:i,seed:Math.floor(Lf(`planter:${e.edgeId}`)()*1e9)})}function jR(e){const t={shapes:[],strips:[],manholes:[],planter:null};return e.ground&&(Em(e,0,t),Em(e,1,t),ZR(e,t),JR(e,t),QR(e,t)),t}function Ms(e,t){const n=gn(e,t);return{p:n.point,t:n.tangent,n:[-n.tangent[1],n.tangent[0]]}}function oo(e,t){return[e.p[0]+e.n[0]*t,e.p[1]+e.n[1]*t]}function s1(e,t,n,i,o,s){if(e.drape){wr(e.drape,n,i,o,s,t);return}for(const r of[n,i,o])t.push(r[0],e.surfaceAt(r)+s,r[1])}function fr(e,t,n,i,o,s,r,a=SR){const c=e.out.tintVertices,l=c.length;s1(e,c,t,n,i,a);const u=(n[1]-i[1])*(t[0]-i[0])+(i[0]-n[0])*(t[1]-i[1]);for(let h=l;h<c.length;h+=3){let f=.3333333333333333,d=1/3;Math.abs(u)>1e-12&&(f=((n[1]-i[1])*(c[h]-i[0])+(i[0]-n[0])*(c[h+2]-i[1]))/u,d=((i[1]-t[1])*(c[h]-i[0])+(t[0]-i[0])*(c[h+2]-i[1]))/u);const p=1-f-d;for(let g=0;g<3;g++)e.out.tintColors.push(o[g]*f+s[g]*d+r[g]*p)}}function t2(e,t,n){const i=Ms(t,n.s),o=oo(i,n.offset),s=[i.t[0]*n.dir,i.t[1]*n.dir],r=[-s[1],s[0]];for(const a of n.polys){const c=a.map(([l,u])=>[o[0]+r[0]*l+s[0]*u,o[1]+r[1]*l+s[1]*u]);for(let l=1;l+1<c.length;l++)s1(e,e.out.white,c[0],c[l],c[l+1],Si)}}function r1(e,t,n){const i=Math.max(1,Math.ceil((t-e)/n));return Array.from({length:i+1},(o,s)=>e+(t-e)*s/i)}function e2(e,t,n){const i=r1(n.s0,n.s1,2),o=s=>{const r=n.s1>n.s0?(s-n.s0)/(n.s1-n.s0):0;return[0,1,2].map(a=>n.color0[a]+(n.color1[a]-n.color0[a])*r)};for(let s=0;s+1<i.length;s++){const r=Ms(t,i[s]),a=Ms(t,i[s+1]),c=o(i[s]),l=o(i[s+1]),u=oo(r,n.o0),h=oo(r,n.o1),f=oo(a,n.o0),d=oo(a,n.o1);fr(e,u,h,f,c,c,l),fr(e,h,d,f,c,l,l)}}function n2(e,t,n){const i=oo(Ms(t,n.s),n.offset),o=ho(_R),s=ho(MR),r=(a,c)=>{const l=a/xm*Math.PI*2;return[i[0]+Math.cos(l)*c,i[1]+Math.sin(l)*c]};for(let a=0;a<xm;a++){const c=r(a,vh),l=r(a+1,vh),u=r(a,Mm),h=r(a+1,Mm);fr(e,c,l,h,o,o,o,Xl),fr(e,c,h,u,o,o,o,Xl),fr(e,i,u,h,s,s,s,Xl)}}function Xs(e,t,n){for(const i of[0,1,2,0,2,3])e.planterVertices.push(t[i][0],t[i][1],t[i][2]),e.planterColors.push(n[0],n[1],n[2])}function $a(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function i2(e,t,n){const i=Lf(`shrub:${n.seed}`),o=ho(xR),s=ho(vR),r=r1(n.s0,n.s1,1),a=Sh-IR;for(let c=0;c+1<r.length;c++){const l=Ms(t,r[c]),u=Ms(t,r[c+1]),h=e.surfaceAt(l.p)+dm,f=e.surfaceAt(u.p)+dm,d=(x,M,b)=>{const w=oo(x,M);return[w[0],b,w[1]]},p=LR;for(const x of[-1,1]){const M=x*Sh,b=x*a;Xs(e.out,[d(l,M,h+p),d(u,M,f+p),d(u,b,f+p),d(l,b,h+p)],o),Xs(e.out,[d(l,M,h),d(u,M,f),d(u,M,f+p),d(l,M,h+p)],$a(o,.8))}const g=DR+i()*NR,m=.85+i()*.3,_=$a(s,m),v=$a(s,m*.7);Xs(e.out,[d(l,-a,h+g),d(u,-a,f+g),d(u,a,f+g),d(l,a,h+g)],_);for(const x of[-a,a])Xs(e.out,[d(l,x,h+p),d(u,x,f+p),d(u,x,f+g),d(l,x,h+g)],v);for(const[x,M]of[[l,h],[u,f]])Xs(e.out,[d(x,-a,M+p),d(x,a,M+p),d(x,a,M+g),d(x,-a,M+g)],v)}}function o2(e,t,n,i,o={white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]}){const s={surfaceAt:n,drape:i,out:o};for(const r of e.shapes)t2(s,t,r);for(const r of e.strips)e2(s,t,r);for(const r of e.manholes)n2(s,t,r);return e.planter&&i2(s,t,e.planter),o}const br=.05;function bi(e){return e>br?_e:0}function s2(e){const{chunksX:t,chunksY:n}=e.spec;if(e.terrainCells.length>0)return ac({cells:e.terrainCells,chunksX:t});const i=[],o=t*n*Un*Un;for(let s=0;s<o;s++)i.push({z:0,slopeEast:!0,slopeSouth:!0});return ac({cells:i,chunksX:t})}function r2(e,t,n,i,o,s){if(t+1>=e.cols*Pt)return;const[r,,a]=e.subQuadCorners(t+1,n);if(Math.abs(i-r)<=br&&Math.abs(o-a)<=br)return;const c=ge,l=(t+1)*c,u=n*c,h=u+c,f=l-bi(r-i),d=l+bi(i-r),p=l-bi(a-o),g=l+bi(o-a);s.push(f,i,u,d,r,u,g,a,h,f,i,u,g,a,h,p,o,h)}function a2(e,t,n,i,o,s){if(n+1>=e.rows*Pt)return;const[r,a]=e.subQuadCorners(t,n+1);if(Math.abs(i-r)<=br&&Math.abs(o-a)<=br)return;const c=ge,l=t*c,u=l+c,h=(n+1)*c,f=h-bi(r-i),d=h+bi(i-r),p=h-bi(a-o),g=h+bi(o-a);s.push(l,i,f,u,o,p,u,a,g,l,i,f,u,a,g,l,r,d)}function yh(e,t,n,i,o,s){const[,r,a,c]=i;s!=="south"&&r2(e,t,n,r,c,o),s!=="east"&&a2(e,t,n,a,c,o)}function c2(e,t,n,i){const o=Pt,s=t*o,r=n*o,a=e.subQuadCorners(s,r)[0],c=e.subQuadCorners(s+o-1,r)[1],l=e.subQuadCorners(s,r+o-1)[2],u=e.subQuadCorners(s+o-1,r+o-1)[3],h=t*_e,f=n*_e,d=_e;i.push(h,a,f,h+d,c,f,h+d,u,f+d,h,a,f,h+d,u,f+d,h,l,f+d);for(let p=0;p<o;p++)yh(e,s+o-1,r+p,e.subQuadCorners(s+o-1,r+p),i,"east"),yh(e,s+p,r+o-1,e.subQuadCorners(s+p,r+o-1),i,"south")}function l2(e,t,n,i){const o=ge;for(let s=n*Pt;s<(n+1)*Pt;s++)for(let r=t*Pt;r<(t+1)*Pt;r++){const a=e.subQuadCorners(r,s),[c,l,u,h]=a,f=r*o,d=s*o;i.push(f,c,d,f+o,l,d,f+o,h,d+o,f,c,d,f+o,h,d+o,f,u,d+o),yh(e,r,s,a,i,"both")}}function a1(e,t,n,i=s2(e)){const o=[],s=Math.min(i.rows,(n+1)*Un),r=Math.min(i.cols,(t+1)*Un);for(let a=n*Un;a<s;a++)for(let c=t*Un;c<r;c++)i.isPlanarCell(c,a)?c2(i,c,a,o):l2(i,c,a,o);return new Float32Array(o)}function u2(e,t,n,i){const o=t*Un;if(o<=0||e.length===0)throw new Error("evaluateTerrainElevation: invalid terrain grid");const s=Math.floor(e.length/o),r=Math.max(0,Math.min(o-1e-6,n/_e)),a=Math.max(0,Math.min(s-1e-6,i/_e)),c=Math.floor(r),l=Math.floor(a),u=r-c,h=a-l,f=(D,B)=>Math.min(s-1,Math.max(0,B))*o+Math.min(o-1,Math.max(0,D)),d=e[f(c,l)],p=e[f(c+1,l)],g=e[f(c,l+1)],m=e[f(c+1,l+1)],_=d.slopeEast&&(p.slopeWest??!0),v=d.slopeSouth&&(g.slopeNorth??!0),x=_?p.z:d.z,M=v?g.z:d.z,b=_&&v?m.z:d.z,w=d.z*(1-u)+x*u,A=M*(1-u)+b*u,C=w*(1-h)+A*h,y=(x-d.z)/_e,S=(M-d.z)/_e,P=Math.atan(Math.hypot(y,S));return{z:C,slopeRadians:P,isCliffEdge:!_||!v}}function c1(e,t,n){if(t.kind!=="junction"||e.override==="roundabout"||e.hasTrafficLight===!1)return!1;const i=t.arms.map(o=>n.get(o.edgeId)).filter(o=>!!o&&o.kind==="road");return i.length<3?!1:i.every(o=>o.elevationMode!=="viaduct"&&o.elevationMode!=="ramp")}function l1(e,t){const n=bs(e,t),i=new Map(t.map(s=>[s.id,s])),o=[];for(let s=0;s<e.length;s++){const r=e[s],a=n.nodes.get(r.id);if(!a||!c1(r,a,i))continue;const c=a.arms.reduce((u,h)=>Math.max(u,Math.hypot(h.mouth[0]-r.x,h.mouth[1]-r.y)),8),l=r.override==="scramble";o.push({nodeId:r.id,x:r.x,y:r.y,radius:Math.max(l?22:14,Math.ceil(c+6)),phaseOffsetSec:s%2*6,isScramble:l})}return o}const u1=1,h2=1,f2=1e3;function h1(e,t,n){const i=[t.x,t.y],o=[n.x,n.y];if(e.geometryType==="spline"&&e.controlPoints.length>0){const r=[e.controlPoints[0][0],e.controlPoints[0][1]];return bf(i,r,o).map(a=>({p:uo(i,r,o,a),param:a}))}return[i,...e.controlPoints.map(r=>[r[0],r[1]]),o].map((r,a)=>({p:r,param:a}))}function d2(e,t){return e.kind!==t.kind||e.elevationMode!==t.elevationMode?!1:e.elevationMode==="custom"?Math.abs((e.customHeightMeters??0)-(t.customHeightMeters??0))<.5:!0}function p2(e,t){const n=new Map(e.map(o=>[o.id,o])),i=[];for(const o of t){const s=n.get(o.from),r=n.get(o.to);if(!s||!r||o.from===o.to)continue;const a=h1(o,s,r),c=a.map(u=>u.p[0]),l=a.map(u=>u.p[1]);i.push({e:o,a:s,b:r,pts:a,box:[Math.min(...c),Math.min(...l),Math.max(...c),Math.max(...l)]})}return i}function m2(e,t,n,i){return n&&!n.has(e.e.id)&&!n.has(t.e.id)||(i?!i(e.e,t.e):!d2(e.e,t.e))?!1:!(e.box[0]>t.box[2]||t.box[0]>e.box[2]||e.box[1]>t.box[3]||t.box[1]>e.box[3])}function g2(e,t,n,i){const o=t[0]*i[1]-t[1]*i[0];if(Math.abs(o)<1e-9)return null;const s=((n[0]-e[0])*i[1]-(n[1]-e[1])*i[0])/o,r=((n[0]-e[0])*t[1]-(n[1]-e[1])*t[0])/o;return s<0||s>1||r<0||r>1?null:{t:s,u:r}}function _2(e,t){const n=[e.a,e.b,t.a,t.b],i=[];for(let o=0;o<e.pts.length-1;o++){const s=e.pts[o].p,r=[e.pts[o+1].p[0]-s[0],e.pts[o+1].p[1]-s[1]];for(let a=0;a<t.pts.length-1;a++){const c=t.pts[a].p,l=g2(s,r,c,[t.pts[a+1].p[0]-c[0],t.pts[a+1].p[1]-c[1]]);if(!l)continue;const u=[s[0]+r[0]*l.t,s[1]+r[1]*l.t],h=n.some(d=>Math.hypot(d.x-u[0],d.y-u[1])<u1),f=i.some(d=>Math.hypot(d.point[0]-u[0],d.point[1]-u[1])<h2);h||f||i.push({edgeA:e.e.id,edgeB:t.e.id,point:u,paramA:e.pts[o].param+(e.pts[o+1].param-e.pts[o].param)*l.t,paramB:t.pts[a].param+(t.pts[a+1].param-t.pts[a].param)*l.u})}}return i}function f1(e,t,n={}){const i=n.edgeIds?new Set(n.edgeIds):null,o=p2(e,t),s=[];for(let r=0;r<o.length;r++)for(let a=r+1;a<o.length;a++)m2(o[r],o[a],i,n.pairFilter)&&s.push(..._2(o[r],o[a]));return s}function dc(e,t,n){if(n&&!t.has(e))return e;for(let i=1;;i++){const o=n?`${e}_${i}`:`${e}${i}`;if(!t.has(o))return o}}function d1(e,t,n,i,o,s){if(e.geometryType==="spline"&&e.controlPoints.length===1){const[c,l]=e.controlPoints[0],u=Math.min(1,Math.max(0,i)),h=[t.x+(c-t.x)*u,t.y+(l-t.y)*u],f=[c+(n.x-c)*u,l+(n.y-l)*u];return[{...e,to:o.id,controlPoints:[h]},{...e,id:s,from:o.id,controlPoints:[f]}]}const r=Math.max(0,Math.min(e.controlPoints.length,Math.round(i*e.controlPoints.length))),a=e.geometryType==="spline"?r:Math.floor(i);return[{...e,to:o.id,controlPoints:e.controlPoints.slice(0,a).map(c=>[c[0],c[1]])},{...e,id:s,from:o.id,controlPoints:e.controlPoints.slice(a).map(c=>[c[0],c[1]])}]}function p1(e,t,n,i){const s=e.geometryType==="spline"&&e.controlPoints.length>0?i:i/(e.controlPoints.length+1);return t.z+(n.z-t.z)*Math.min(1,Math.max(0,s))}function M2(e,t){const n=new Map(e.nodes.map(r=>[r.id,r])),i=[{edge:e.edges.find(r=>r.id===t.edgeA),param:t.paramA},{edge:e.edges.find(r=>r.id===t.edgeB),param:t.paramB}].map(r=>({...r,a:r.edge&&n.get(r.edge.from),b:r.edge&&n.get(r.edge.to)})),[o]=i;if(i.some(r=>!r.edge||!r.a||!r.b)||!o.edge||!o.a||!o.b)return null;const s={id:dc(`${t.edgeA}_x_${t.edgeB}`,e.usedNodeIds,!0),x:t.point[0],y:t.point[1],z:p1(o.edge,o.a,o.b,t.paramA)};e.usedNodeIds.add(s.id),e.nodes.push(s);for(const r of i){if(!r.edge||!r.a||!r.b)continue;const a=dc(`${r.edge.id}_p`,e.usedEdgeIds,!1);e.usedEdgeIds.add(a),e.edges.splice(e.edges.indexOf(r.edge),1,...d1(r.edge,r.a,r.b,r.param,s,a)),e.only?.has(r.edge.id)&&e.only.add(a)}return s.id}function d4(e,t={}){const n={nodes:[...e.nodes],edges:[...e.edges],usedNodeIds:new Set(e.nodes.map(o=>o.id)),usedEdgeIds:new Set(e.edges.map(o=>o.id)),only:t.edgeIds?new Set(t.edgeIds):null},i=[];for(let o=0;o<f2;o++){const s=f1(n.nodes,n.edges,n.only?{edgeIds:[...n.only]}:{}),r=s.length>0?M2(n,s[0]):null;if(!r)break;i.push(r)}return{nodes:n.nodes,edges:n.edges,insertedNodeIds:i}}function x2(e,t,n,i){const o=h1(e,t,n);let s={point:o[0].p,param:o[0].param,distance:Math.hypot(i[0]-o[0].p[0],i[1]-o[0].p[1])};for(let r=1;r<o.length;r++){const a=o[r-1],c=o[r],l=c.p[0]-a.p[0],u=c.p[1]-a.p[1],h=l*l+u*u,f=h>1e-9?Math.max(0,Math.min(1,((i[0]-a.p[0])*l+(i[1]-a.p[1])*u)/h)):0,d=[a.p[0]+l*f,a.p[1]+u*f],p=Math.hypot(i[0]-d[0],i[1]-d[1]);p<s.distance&&(s={point:d,param:a.param+(c.param-a.param)*f,distance:p})}return s}function p4(e,t,n,i){const o=e.edges.find(f=>f.id===t),s=o&&e.nodes.find(f=>f.id===o.from),r=o&&e.nodes.find(f=>f.id===o.to);if(!o||!s||!r)return null;const a=x2(o,s,r,n);if([s,r].some(f=>Math.hypot(f.x-a.point[0],f.y-a.point[1])<=u1))return null;const l={id:dc(i,new Set(e.nodes.map(f=>f.id)),!0),x:a.point[0],y:a.point[1],z:p1(o,s,r,a.param)},u=dc(`${o.id}_p`,new Set(e.edges.map(f=>f.id)),!1),h=[...e.edges];return h.splice(h.indexOf(o),1,...d1(o,s,r,a.param,l,u)),{nodes:[...e.nodes,l],edges:h,nodeId:l.id}}const Am=10,v2=60,Eh=10,S2=10,y2=20,E2=80,bm={rail:0,river:1,road:2,sidewalk:3};function xs(e){if(typeof e!="number"||!Number.isFinite(e))return Am;const t=Math.round(e/Eh)*Eh;return Math.max(Am,Math.min(v2,t))}function w2(e,t){return e.elevationMode==="viaduct"&&t.elevationMode==="viaduct"&&e.kind!==t.kind&&Math.abs(xs(e.viaductHeightMeters)-xs(t.viaductHeightMeters))<Eh}function T2(e,t){const n=new Map(t.map(s=>[s.id,s])),i=f1(e,t,{pairFilter:w2}),o=new Map;for(const s of i){const r=n.get(s.edgeA),a=n.get(s.edgeB);if(!r||!a)continue;const c=bm[r.kind],l=bm[a.kind],u=c>l||c===l&&r.id>a.id?r.id:a.id,h=o.get(u);h?h.push({point:s.point}):o.set(u,[{point:s.point}])}return o}function A2(e,t){if(!e||e.length===0)return 0;let n=0;for(const i of e){const o=Math.hypot(t[0]-i.point[0],t[1]-i.point[1]),s=Math.max(0,Math.min(1,1-(o-y2)/E2)),r=S2*s;r>n&&(n=r)}return n}const Vn=.8,pc=.35,mc=1,Rm=28,Cm=.7;function Pm(e,t,n,i){e.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2])}function Ee(e,t,n,i,o){Pm(e,t,n,i),Pm(e,t,i,o)}function xa(e,t,n,i,o,s,r){const a=i*.5,c=o*.5,l=t-a,u=t+a,h=n-c,f=n+c;Ee(e,[l,s,h],[u,s,h],[u,r,h],[l,r,h]),Ee(e,[u,s,f],[l,s,f],[l,r,f],[u,r,f]),Ee(e,[l,s,f],[l,s,h],[l,r,h],[l,r,f]),Ee(e,[u,s,h],[u,s,f],[u,r,f],[u,r,h]),Ee(e,[l,r,h],[u,r,h],[u,r,f],[l,r,f])}function m1(e,t,n,i,o,s){const r=n[0]-t[0],a=n[1]-t[1],c=Math.hypot(r,a);if(c<1e-4)return;const l=-a/c*i,u=r/c*i,h=[t[0]+l,t[1]+u],f=[n[0]+l,n[1]+u],d=[t[0]-l,t[1]-u],p=[n[0]-l,n[1]-u];Ee(e,[h[0],o,h[1]],[f[0],o,f[1]],[f[0],s,f[1]],[h[0],s,h[1]]),Ee(e,[p[0],o,p[1]],[d[0],o,d[1]],[d[0],s,d[1]],[p[0],s,p[1]]),Ee(e,[h[0],s,h[1]],[f[0],s,f[1]],[p[0],s,p[1]],[d[0],s,d[1]]),Ee(e,[d[0],o,d[1]],[p[0],o,p[1]],[f[0],o,f[1]],[h[0],o,h[1]])}function g1(e,t,n){return[t(e[n],n),t(e[n+1],n+1)]}function b2(e,t,n,i,o,s){if(e.length<2)return;const r=Bn(e,t),a=Bn(e,t+pc),c=Bn(e,-t),l=Bn(e,-(t+pc));s?.push({left:a.map((u,h)=>[u[0],u[1],n(e[h],h)]),right:l.map((u,h)=>[u[0],u[1],n(e[h],h)])});for(let u=0;u<e.length-1;u++){const[h,f]=g1(e,n,u),d=h-Vn,p=f-Vn,g=h+mc,m=f+mc;Ee(i,[a[u][0],d,a[u][1]],[l[u][0],d,l[u][1]],[l[u+1][0],p,l[u+1][1]],[a[u+1][0],p,a[u+1][1]]),Ee(i,[a[u][0],d,a[u][1]],[a[u+1][0],p,a[u+1][1]],[a[u+1][0],m,a[u+1][1]],[a[u][0],g,a[u][1]]),Ee(i,[r[u+1][0],f,r[u+1][1]],[r[u][0],h,r[u][1]],[r[u][0],g,r[u][1]],[r[u+1][0],m,r[u+1][1]]),Ee(i,[r[u][0],g,r[u][1]],[a[u][0],g,a[u][1]],[a[u+1][0],m,a[u+1][1]],[r[u+1][0],m,r[u+1][1]]),Ee(i,[l[u+1][0],p,l[u+1][1]],[l[u][0],d,l[u][1]],[l[u][0],g,l[u][1]],[l[u+1][0],m,l[u+1][1]]),Ee(i,[c[u][0],h,c[u][1]],[c[u+1][0],f,c[u+1][1]],[c[u+1][0],m,c[u+1][1]],[c[u][0],g,c[u][1]]),Ee(i,[l[u][0],g,l[u][1]],[c[u][0],g,c[u][1]],[c[u+1][0],m,c[u+1][1]],[l[u+1][0],m,l[u+1][1]]);const _=(h+f)*.5,v=(g+m)*.5;o.push({x0:r[u][0],y0:r[u][1],x1:r[u+1][0],y1:r[u+1][1],zBottom:_,zTop:v},{x0:c[u][0],y0:c[u][1],x1:c[u+1][0],y1:c[u+1][1],zBottom:_,zTop:v})}}const Zo=5;function wh(e,t,n,i,o,s,r,a,c,l){const u=o-Vn,h=s-Vn;(u>r||h>a)&&(Ee(c,[e[0],Math.min(u,r-.5),e[1]],[t[0],Math.min(h,a-.5),t[1]],[t[0],h,t[1]],[e[0],u,e[1]]),Ee(c,[i[0],Math.min(h,a-.5),i[1]],[n[0],Math.min(u,r-.5),n[1]],[n[0],u,n[1]],[i[0],h,i[1]]));const f=(o+s)*.5,d=(r+a)*.5;if(f-d>=.45){const p=d-.5,g=f-.2;l.push({x0:e[0],y0:e[1],x1:t[0],y1:t[1],zBottom:p,zTop:g},{x0:n[0],y0:n[1],x1:i[0],y1:i[1],zBottom:p,zTop:g})}}function R2(e,t,n,i,o,s){const r=i-.5,a=n-Vn;a>i&&(Ee(o,[e[0],r,e[1]],[t[0],r,t[1]],[t[0],a,t[1]],[e[0],a,e[1]]),Ee(o,[t[0],r,t[1]],[e[0],r,e[1]],[e[0],a,e[1]],[t[0],a,t[1]])),s.push({x0:e[0],y0:e[1],x1:t[0],y1:t[1],zBottom:r,zTop:n-.2})}function C2(e,t,n){const{l0:i,l1:o,r0:s,r1:r,z0:a,z1:c,g0:l,g1:u}=e,h=a-l,f=c-u,d=Math.max(0,Math.min(1,(Zo-h)/(f-h))),p=ms(i,o,d),g=ms(s,r,d),m=a+(c-a)*d,_=l+(u-l)*d;h<Zo?wh(i,p,s,g,a,m,l,_,t,n):wh(p,o,g,r,m,c,_,u,t,n),R2(p,g,m,_,t,n)}function P2(e,t,n,i,o,s){if(e.length<2)return;const r=t+pc,a=Bn(e,r),c=Bn(e,-r);for(let l=0;l<e.length-1;l++){const[u,h]=g1(e,n,l),f=(i(a[l])+i(c[l]))*.5,d=(i(a[l+1])+i(c[l+1]))*.5,p=u-f,g=h-d;if(!(p>=Zo&&g>=Zo)){if(p<Zo&&g<Zo){wh(a[l],a[l+1],c[l],c[l+1],u,h,f,d,o,s);continue}C2({l0:a[l],l1:a[l+1],r0:c[l],r1:c[l+1],z0:u,z1:h,g0:f,g1:d},o,s)}}}function I2(e,t,n,i){for(let o=0;o<e.length-1;o++){const s=e[o],r=e[o+1],a=(t(s)+t(r))*.5;m1(n,s,r,pc*.5,a-Vn,a+mc),i.push({x0:s[0],y0:s[1],x1:r[0],y1:r[1],zBottom:a,zTop:a+mc})}}function L2(e,t){let n=1/0,i=t[0],o=[1,0];for(let s=0;s<t.length-1;s++){const r=t[s],a=t[s+1],c=a[0]-r[0],l=a[1]-r[1],u=c*c+l*l;if(u<1e-8)continue;const h=B_(e[0],e[1],r[0],r[1],a[0],a[1],1e-8),f=r[0]+c*h,d=r[1]+l*h,p=Math.hypot(e[0]-f,e[1]-d);if(p<n){n=p,i=[f,d];const g=Math.sqrt(u);o=[c/g,l/g]}}return{dist:n,closest:i,dir:o}}function Im(e,t,n,i,o,s,r=2){if(e.length<2)return;const a=[0];for(let f=1;f<e.length;f++)a.push(a[f-1]+Math.hypot(e[f][0]-e[f-1][0],e[f][1]-e[f-1][1]));const c=a[a.length-1];if(c<16)return;let l=Math.min(c*.5,Rm*.5);const u=c-6,h=Math.max(r,2+Vn);for(let f=0;f<e.length-1&&l<=u;f++){if(a[f+1]<l)continue;const d=Math.max(1e-4,a[f+1]-a[f]),p=(l-a[f])/d,g=[e[f][0]+(e[f+1][0]-e[f][0])*p,e[f][1]+(e[f+1][1]-e[f][1])*p],m=t(e[f],f),_=m+(t(e[f+1],f+1)-m)*p,v=n(g);_-v>=h&&D2(g,v,_-Vn,i,o,s),l+=Rm}}function D2(e,t,n,i,o,s){let r=null,a=null;for(const p of i){const g=L2(e,p.pts),m=p.halfWidth+p.sidewalkWidth;g.dist<=m+1&&(!a||g.dist<a.dist)&&(r=p,a=g)}if(!r||!a){xa(o,e[0],e[1],1.8,1.8,t,n),s.push({x:e[0],y:e[1],w:1.8,d:1.8,zBottom:t,zTop:n,kind:"column"});return}if(r.hasMedian){const p=a.closest[0],g=a.closest[1];xa(o,p,g,1.1,1.1,t,n),s.push({x:p,y:g,w:1.1,d:1.1,zBottom:t,zTop:n,kind:"column"});return}const c=-a.dir[1],l=a.dir[0],u=r.halfWidth+r.sidewalkWidth+1.5,h=[a.closest[0]+c*u,a.closest[1]+l*u],f=[a.closest[0]-c*u,a.closest[1]-l*u],d=Math.max(t+4.5,n-1.2);xa(o,h[0],h[1],1.2,1.2,t,n),xa(o,f[0],f[1],1.2,1.2,t,n),m1(o,h,f,Cm,d,n),s.push({x:h[0],y:h[1],w:1.2,d:1.2,zBottom:t,zTop:n,kind:"portal",beam:{toX:f[0],toY:f[1],zBottom:d,halfThick:Cm}},{x:f[0],y:f[1],w:1.2,d:1.2,zBottom:t,zTop:n,kind:"portal"})}const Df=10,kn=.05,Ri=.12,oi=.15,N2=6,O2=6.5,Nf=16,U2=.03,gc=2,Th=3.2,F2=8,B2=gc+Th,dr=3,Jc=new Set(["R3_4L_MED","R4_6L_MED"]);function k2(e,t){if(e.elevationMode==="viaduct")return"viaduct";if(e.elevationMode==="ramp")return"ramp";if(e.elevationMode==="custom"){const n=(e.customHeightMeters??0)-t;return n<=-2?"tunnel":n>=2?"cliff":"ground"}return"ground"}const H2=.15;function Ni(e,t,n,i){return e.surface?e.surface.heightAt(t,n):e.cells&&e.chunksX?u2(e.cells,e.chunksX,t,n).z:i}function Lm(e,t){let n=0;for(const i of e??[])i.id!==t&&i.elevationMode==="viaduct"&&(n=Math.max(n,xs(i.viaductHeightMeters)));return n}function _1(e,t){const n=Lm(t.get(e.from),e.id),i=Lm(t.get(e.to),e.id);return n===0&&i===0?[0,Df]:[n,i]}function M1(e,t,n,i,o=0,s=[0,Df],r){if(e.elevationMode==="viaduct")return Ni(t,n[0],n[1],i)+xs(e.viaductHeightMeters)+A2(r,n);if(e.elevationMode==="ramp"){const a=s[0]+(s[1]-s[0])*Math.max(0,Math.min(1,o));return Ni(t,n[0],n[1],i)+a}return e.elevationMode==="custom"?e.customHeightMeters??i:Ni(t,n[0],n[1],i)}function Qc(e){return e.length===0||!e.some(n=>n.elevationMode==="viaduct")?!1:e.every(n=>n.elevationMode==="viaduct"||n.elevationMode==="ramp")}function z2(e,t,n,i){if(Qc(e)){let o=Df;for(const s of e)s.elevationMode==="viaduct"&&(o=Math.max(o,xs(s.viaductHeightMeters)));return Ni(t,n[0],n[1],i)+o}return e.length>0&&e.every(o=>o.elevationMode==="custom")?e.reduce((o,s)=>o+(s.customHeightMeters??i),0)/e.length:Ni(t,n[0],n[1],i)}function Ah(e,t){const n=t.map(i=>[i[0],i[1]]);for(let i=1;i<n.length;i++){const o=n[i][0]-n[i-1][0],s=n[i][1]-n[i-1][1],r=e[i][0]-e[i-1][0],a=e[i][1]-e[i-1][1];o*r+s*a<0&&(n[i]=n[i-1])}return n}class Wo{data=[];tri(t,n,i,o){this.data.push(t[0],o[0],t[1],n[0],o[1],n[1],i[0],o[2],i[1])}ribbon(t,n,i,o,s,r){if(t.length<2)return;const a=Ah(t,Bn(t,n)),c=Ah(t,Bn(t,i));for(let l=0;l<t.length-1;l++){if(r){wr(r,a[l],c[l],a[l+1],o,this.data),wr(r,c[l],c[l+1],a[l+1],o,this.data);continue}const u=s(a[l],l)+o,h=s(a[l+1],l+1)+o,f=s(c[l],l)+o,d=s(c[l+1],l+1)+o;this.tri(a[l],c[l],a[l+1],[u,f,h]),this.tri(c[l],c[l+1],a[l+1],[f,d,h])}}}function x1(e){const t=[0];for(let n=1;n<e.length;n++)t.push(t[n-1]+Math.hypot(e[n][0]-e[n-1][0],e[n][1]-e[n-1][1]));return t}function G2(e,t,n,i){const o=[gn(e,n).point];for(let s=1;s<e.length-1;s++)t[s]>n+.05&&t[s]<i-.05&&o.push(e[s]);return o.push(gn(e,i).point),o}function W2(e,t,n,i,o,s){const c=Bn(t,n),l=x1(c),u=l[l.length-1];for(let h=0;h+.05<u;h+=6)e.ribbon(G2(c,l,h,Math.min(u,h+3)),-i,i,oi,f=>o(f),s)}function va(e,t,n){return(t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0])}function V2(e){let t=0;for(let n=0;n<e.length;n++){const i=e[n],o=e[(n+1)%e.length];t+=i[0]*o[1]-o[0]*i[1]}return t>=0?1:-1}function X2(e,t,n,i){const o=t[(n+t.length-1)%t.length],s=t[n],r=t[(n+1)%t.length],[a,c,l]=[e[o],e[s],e[r]];return va(a,c,l)*i<=1e-12?!1:!t.some(u=>u!==o&&u!==s&&u!==r&&va(a,c,e[u])*i>=-1e-9&&va(c,l,e[u])*i>=-1e-9&&va(l,a,e[u])*i>=-1e-9)}function Y2(e){const t=e.length;if(t<3)return[];const n=V2(e),i=e.map((s,r)=>r),o=[];for(;i.length>3;){const s=i.findIndex((r,a)=>X2(e,i,a,n));if(s<0)break;o.push([i[(s+i.length-1)%i.length],i[s],i[(s+1)%i.length]]),i.splice(s,1)}return i.length===3?[...o,[i[0],i[1],i[2]]]:Array.from({length:t-2},(s,r)=>[0,r+1,r+2])}const v1=3.2,Sa=.72,ya=.08,Mi=1.25,Ea=.14,Dm=1.2;function _c(e){const t=Math.max(1,cc[e]);return Math.max(2,t*v1*.5+.4)}function S1(e,t){let n=1/0,i=null;for(let o=0;o<e.length-1;o++){const s=e[o],r=e[o+1],a=B_(t[0],t[1],s[0],s[1],r[0],r[1],1e-8),c=s[0]+(r[0]-s[0])*a,l=s[1]+(r[1]-s[1])*a,u=(c-t[0])**2+(l-t[1])**2;u<n&&(n=u,i={idx:o,t:a,cx:c,cy:l})}return i}function Or(e,t,n){if(e.length===0)return 0;if(e.length===1)return t[0];const i=S1(e,n);return i?t[i.idx]+(t[i.idx+1]-t[i.idx])*i.t:t[0]}function Nm(e,t,n,i){if(i===void 0||n<=1e-4||t>=n)return e;const o=Math.max(0,Math.min(1,t/n)),s=o*o*(3-2*o);return Math.max(e,i*(1-s)+e*s)}function ss(e,t,n){const i=Ni(e,t[0],t[1],n);return e.surface?Math.max(i,e.surface.meshHeightAt(t[0],t[1])):i}function $2(e,t,n,i,o,s,r,a){const c=Math.hypot(e[n+1][0]-e[n][0],e[n+1][1]-e[n][1]),l=Math.max(2,Math.ceil(c/2));for(let u=1;u<l;u++){const h=u/l,f=e[n][0]+(e[n+1][0]-e[n][0])*h,d=e[n][1]+(e[n+1][1]-e[n][1])*h,p=y1(i,[f,d],e[n],e[n+1],o,s,t[n]),g=t[n]+(t[n+1]-t[n])*h;if(p<=g)continue;const m=p-g;r&&!a?t[n+1]+=Math.min(m*2,m/Math.max(.5,h)):a&&!r?t[n]+=Math.min(m*2,m/Math.max(.5,1-h)):!r&&!a&&(t[n]+=m,t[n+1]+=m)}}function q2(e,t,n,i,o,s,r){for(let a=0;a<e.length-1;a++)$2(e,t,a,n,i,o,s&&a===0,r&&a+1===e.length-1)}function y1(e,t,n,i,o,s,r){const a=i[0]-n[0],c=i[1]-n[1],l=Math.hypot(a,c);if(l<1e-6)return ss(e,t,r);const u=-c/l,h=a/l;let f=ss(e,t,r);for(const d of[-s,-s*.5,o*.5,o]){const p=ss(e,[t[0]+u*d,t[1]+h*d],r);p>f&&(f=p)}return f}function K2(e,t,n,i,o,s){return y1(e,t[n],t[Math.max(0,n-1)],t[Math.min(t.length-1,n+1)],i,o,s)}function Z2(e,t,n,i){const o=[],s=r=>{o.push({x:r[0],y:r[1],z:ss(i,r,t.z)})};s([t.x,t.y]);for(const r of e.arms){const a=n.get(r.edgeId);if(!a||a.elevationMode!=="ground")continue;const c=Ke[a.roadProfile]*.5,l=c+we[a.sidewalkLeft],u=c+we[a.sidewalkRight],h=-Math.sin(r.angle),f=Math.cos(r.angle);s(r.mouth),s([r.mouth[0]+h*l,r.mouth[1]+f*l]),s([r.mouth[0]-h*u,r.mouth[1]-f*u])}for(const r of e.carriageway)s(r),s([(r[0]+t.x)*.5,(r[1]+t.y)*.5]);for(const r of e.sidewalkCorners)for(const a of r.outer)s(a);return o}function J2(e,t){let n=t;for(let o=t+1;o<3;o++)Math.abs(e[o][t])>Math.abs(e[n][t])&&(n=o);if(Math.abs(e[n][t])<1e-8)return!1;[e[t],e[n]]=[e[n],e[t]];const i=1/e[t][t];for(let o=t;o<4;o++)e[t][o]*=i;for(let o=0;o<3;o++){if(o===t)continue;const s=e[o][t];for(let r=t;r<4;r++)e[o][r]-=s*e[t][r]}return!0}function Q2(e,t){const n=e.map((i,o)=>[...i,t[o]]);for(let i=0;i<3;i++)if(!J2(n,i))return null;return[n[0][3],n[1][3],n[2][3]]}function j2(e,t,n,i){const o=[[0,0,0],[0,0,0],[0,0,0]],s=[0,0,0];for(const f of e){const d=f.x-t,p=f.y-n;o[0][0]+=1,o[0][1]+=d,o[0][2]+=p,o[1][1]+=d*d,o[1][2]+=d*p,o[2][2]+=p*p,s[0]+=f.z,s[1]+=d*f.z,s[2]+=p*f.z}o[1][0]=o[0][1],o[2][0]=o[0][2],o[2][1]=o[1][2];const r=Q2(o,s);if(!r)return()=>i;const[a,c,l]=r;let u=a,h=0;for(const f of e){const d=u+c*(f.x-t)+l*(f.y-n);f.z-d>h&&(h=f.z-d)}return u+=h,f=>u+c*(f[0]-t)+l*(f[1]-n)}function tC(e){let t=1/0,n=-1/0;for(const i of e)i.z<t&&(t=i.z),i.z>n&&(n=i.z);return{minZ:t,maxZ:n}}function eC(e){return{zAt:()=>e}}function nC(e,t,n,i){if(e.carriageway.length<3||!t||e.kind==="pedestrian_crossing"&&e.arms.length===2&&Of(e.arms[0],e.arms[1])>=Math.PI-Yc)return null;const o=e.arms.map(c=>n.get(c.edgeId)).filter(c=>!!c);if(Qc(o)||o.length>0&&o.every(c=>c.elevationMode==="custom"))return null;const s=Z2(e,t,n,i),{minZ:r,maxZ:a}=tC(s);return a-r<=O2?eC(a):{zAt:j2(s,t.x,t.y,a)}}function iC(e,t,n,i){const o=new Map;for(const[s,r]of e.nodes){const a=nC(r,t.get(s),n,i);a!==null&&o.set(s,a)}return o}function Om(e,t,n,i,o){if(!(e.elevationMode!=="ground"||!i.surface||!n))return o.get(t)?.zAt(n)}function oC(e,t,n,i,o,s,r,a,c){const[l,u]=t,h=nn(n.centerline)||1,f=o[o.length-1]??0,d=Math.min(Nf,f*.5),p=e.elevationMode==="ramp"?_1(e,r):[0,0],g=Om(e,e.from,i[0],s,a),m=Om(e,e.to,i[i.length-1],s,a),_=e.elevationMode==="ground",v=e.kind==="rail"?_c(e.roadProfile):Ke[e.roadProfile]*.5+we[e.sidewalkLeft],x=e.kind==="rail"?_c(e.roadProfile):Ke[e.roadProfile]*.5+we[e.sidewalkRight],M=i.map((b,w)=>{const A=Math.min(1,(n.trimStart+o[w])/h),C=l.z+(u.z-l.z)*A;if(!_||!s.surface)return M1(e,s,b,C,A,p,c);let y=K2(s,i,w,v,x,C);return y=Nm(y,o[w],d,g),y=Nm(y,f-o[w],d,m),y});return _&&s.surface&&q2(i,M,s,v,x,g!==void 0,m!==void 0),M}function $l(e,t,n,i,o,s,r){Math.max(Math.abs(i-s),Math.abs(o-r))<U2||e.push({x0:t[0],y0:t[1],x1:n[0],y1:n[1],zBottom:Math.min(i,s),zTop:Math.max(i,s),zBottom1:Math.min(o,r),zTop1:Math.max(o,r),batterX:0,batterY:0,noRail:!0})}function E1(e,t,n,i,o,s){const r=t.meshHeightAt(n[0],n[1]),a=t.meshHeightAt(i[0],i[1]),c=o-r,l=s-a;if(c*l<0){const u=c/(c-l),h=[n[0]+(i[0]-n[0])*u,n[1]+(i[1]-n[1])*u],f=o+(s-o)*u,d=r+(a-r)*u;$l(e,n,h,o,f,r,d),$l(e,h,i,f,s,d,a);return}$l(e,n,i,o,s,r,a)}function Mc(e,t,n,i,o,s){if(n.length<2)return;const r=Ah(n,Bn(n,o));for(let a=0;a<r.length-1;a++)E1(e,t,r[a],r[a+1],i[a]+s,i[a+1]+s)}function w1(e,t,n,i,o,s,r){if(b2(n,t,i,r.viaductVerts,r.viaductBarriers,r.viaductDecks),e.elevationMode==="viaduct"){Im(n,i,o,s,r.viaductVerts,r.viaductPillars);return}P2(n,t,i,o,r.viaductVerts,r.viaductBarriers),Im(n,i,o,s,r.viaductVerts,r.viaductPillars,5)}function sC(e,t,n,i,o,s,r,a,c){const[l]=t,u=e.elevationMode==="ground"?(g,m)=>o[m]:s,h=Math.max(1,cc[e.roadProfile]),f=_c(e.roadProfile);c.road.ribbon(n,-f,f,kn,u),e.elevationMode==="ground"&&r.surface&&(Mc(c.retainingWalls,r.surface,n,o,f,kn),Mc(c.retainingWalls,r.surface,n,o,-f,kn)),(e.elevationMode==="viaduct"||e.elevationMode==="ramp")&&w1(e,f,n,u,g=>Ni(r,g[0],g[1],l.z),a,c);const d=Array.from({length:h},(g,m)=>(m-(h-1)*.5)*v1),p=i[i.length-1];for(let g=Dm*.5;g<p;g+=Dm){const m=gn(n,g),_=-m.tangent[1],v=m.tangent[0],x=[m.point[0]-m.tangent[0]*Ea,m.point[1]-m.tangent[1]*Ea],M=[m.point[0]+m.tangent[0]*Ea,m.point[1]+m.tangent[1]*Ea],b=Or(n,o,m.point)+Ri*.85;for(const w of d){const A=x[0]+_*w,C=x[1]+v*w,y=M[0]+_*w,S=M[1]+v*w,P=[A+_*Mi,C+v*Mi],L=[A-_*Mi,C-v*Mi],D=[y+_*Mi,S+v*Mi],B=[y-_*Mi,S-v*Mi];c.railSleepers.tri(P,L,D,[b,b,b]),c.railSleepers.tri(L,B,D,[b,b,b])}}for(const g of d)c.railTracks.ribbon(n,g-Sa-ya,g-Sa+ya,oi,u),c.railTracks.ribbon(n,g+Sa-ya,g+Sa+ya,oi,u)}function rC(e,t,n,i){if(Jc.has(e.roadProfile)&&e.medianStyle!=="none"&&Math.hypot(n.x-t.x,n.y-t.y)<20&&i.push({code:"SHORT_MEDIAN_FALLBACK",edgeId:e.id,x:(t.x+n.x)*.5,y:(t.y+n.y)*.5}),e.geometryType!=="spline"||e.controlPoints.length===0)return;const o=e.controlPoints[0],s=Ke[e.roadProfile]*.5+3;(Math.hypot(o[0]-t.x,o[1]-t.y)<s||Math.hypot(n.x-o[0],n.y-o[1])<s)&&i.push({code:"SHARP_CURVE",edgeId:e.id,x:o[0],y:o[1]})}function aC(e,t,n,i,o,s,r,a,c){if(e.elevationMode==="viaduct"||e.elevationMode==="ramp"){w1(e,t,n,o,s,a,c);return}const l=we[e.sidewalkLeft],u=we[e.sidewalkRight];if(c.sidewalk.ribbon(n,t,t+l,Ri,o),c.sidewalk.ribbon(n,-(t+u),-t,Ri,o),e.elevationMode==="ground"&&r.surface){const h=l>0?Ri:kn,f=u>0?Ri:kn;Mc(c.retainingWalls,r.surface,n,i,t+l,h),Mc(c.retainingWalls,r.surface,n,i,-(t+u),f)}}function cC(e,t,n,i){const o=S1(e,i);return o?{z:n[o.idx]+(n[o.idx+1]-n[o.idx])*o.t,dist:t[o.idx]+(t[o.idx+1]-t[o.idx])*o.t,centerPt:[o.cx,o.cy]}:{z:n[0]??0,dist:0,centerPt:e[0]??i}}function T1(e,t,n,i,o,s,r,a){if(i<=1e-4)return e;let c=e;if(r&&t<i){const u=Math.max(0,Math.min(1,t/i)),h=1-u*u*(3-2*u);c+=h*(r.zAt(o)-r.zAt(s))}const l=n-t;if(a&&l<i){const u=Math.max(0,Math.min(1,l/i)),h=1-u*u*(3-2*u);c+=h*(a.zAt(o)-a.zAt(s))}return c}function lC(e,t,n,i,o){if(!i&&!o||e.length===0)return a=>Or(e,n,a);const s=t[t.length-1]??0,r=Math.min(Nf,s*.5);return a=>{const c=cC(e,t,n,a);return T1(c.z,c.dist,s,r,a,c.centerPt,i,o)}}function uC(e,t,n,i,o){if(!i&&!o||e.length===0)return(a,c)=>n[c];const s=t[t.length-1]??0,r=Math.min(Nf,s*.5);return(a,c)=>T1(n[c],t[c],s,r,a,e[c],i,o)}function hC(e,t,n,i,o,s,r,a,c,l,u,h,f){if(nn(i)<.05)return;const[d,p]=t,g=nn(n.centerline)||1,m=e.elevationMode==="ramp"?_1(e,l):[0,0],_=(y,S)=>{const P=Math.min(1,(n.trimStart+o[S])/g);return M1(e,r,y,d.z+(p.z-d.z)*P,P,m,f)},v=e.elevationMode==="ground"&&r.surface?h.get(e.from):void 0,x=e.elevationMode==="ground"&&r.surface?h.get(e.to):void 0,M=e.elevationMode==="ground"?uC(i,o,s,v,x):_,b=y=>Or(i,s,y);if(e.kind==="rail"){sC(e,t,i,o,s,_,r,u,a);return}const w=Ke[e.roadProfile]*.5;a.road.ribbon(i,-w,w,kn,M),aC(e,w,i,s,M,y=>Ni(r,y[0],y[1],d.z),r,u,a);const A=Q_(e.roadProfile);a.lines.ribbon(i,A-.09,A+.09,oi,M),a.lines.ribbon(i,-A-.09,-A+.09,oi,M),Jc.has(e.roadProfile)&&(a.lines.ribbon(i,.45,.65,oi,M),a.lines.ribbon(i,-.65,-.45,oi,M));const C=o[o.length-1];fC(e,i,C,c,b,void 0,a)}function ql(e,t,n,i,o,s,r){for(const a of t)e.lines.ribbon(a,i-o,i+o,oi,s,r);n&&W2(e.lines,n,i,o,s,r)}function fC(e,t,n,i,o,s,r){if(e.roadProfile==="R1_1L"||n-i[0]-i[1]<1)return;const a=pR(e.roadProfile),c=dC(t,n,i),l=i[0]>0?i[0]+dr:0,u=i[1]>0?i[1]+dr:0,h=n-l-u>=1?gs(t,l,u):null;if(!Jc.has(e.roadProfile))if(a.length===1){const f=gs(t,i[0],i[1]);r.lines.ribbon(f,-.1,.1,oi,o,s)}else ql(r,c,h,0,.1,o,s);for(const f of a)ql(r,c,h,f,.08,o,s),ql(r,c,h,-f,.08,o,s)}function dC(e,t,n){const i=[];if(n[0]>0){const o=Math.min(t-n[1],n[0]+dr);o-n[0]>=.5&&i.push(gs(e,n[0],t-o))}if(n[1]>0){const o=Math.max(n[0]+dr,t-n[1]-dr);t-n[1]-o>=.5&&i.push(gs(e,o,n[1]))}return i}function Um(e,t,n,i){return{hasStopLine:n>0,stopLineFromMouth:n,crosswalkFromMouth:gc,signalized:e?c1(t,e,i):!1,isJunction:e?.kind==="junction"}}function pC(e,t,n,i,o){if(e.kind==="rail"||e.elevationMode!=="ground")return;const s=nn(t);if(s<1)return;const r=jR({edgeId:e.id,profile:e.roadProfile,length:s,onewayDirection:e.onewayDirection,medianStyle:e.medianStyle,ground:!0,sidewalkWidths:[we[e.sidewalkLeft],we[e.sidewalkRight]],ends:i});o2(r,t,a=>Or(t,n,a),void 0,o)}function Fm(e,t,n){return!e||t.override==="no_crosswalk"||Qc(n.get(t.id)??[])?0:e.kind==="junction"||e.kind==="pedestrian_crossing"?B2:0}function mC(e,t,n,i){if(i&&e.length>=3){const o=t(i)+kn;for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length];n.tri(i,r,a,[o,t(r)+kn,t(a)+kn])}return}for(const[o,s,r]of Y2(e)){const a=[e[o],e[s],e[r]].map(c=>t(c)+kn);n.tri(e[o],e[s],e[r],a)}}function gC(e,t,n,i=!1,o){if(mC(e.carriageway,t,n.road,o),i){for(const s of e.sidewalkCorners)I2(s.inner,t,n.viaductVerts,n.viaductBarriers);return}for(const s of e.sidewalkCorners)for(let r=0;r<s.inner.length-1;r++){const[a,c,l,u]=[s.inner[r],s.inner[r+1],s.outer[r],s.outer[r+1]],[h,f,d,p]=[a,c,l,u].map(g=>t(g)+Ri);n.sidewalk.tri(a,l,c,[h,d,f]),n.sidewalk.tri(l,u,c,[d,p,f])}}function Of(e,t){const n=Math.abs(e.angle-t.angle)%(Math.PI*2);return n>Math.PI?Math.PI*2-n:n}function A1(e,t){const n=gn(e.outward,t);return{p:n.point,angle:Math.atan2(n.tangent[1],n.tangent[0]),n:[-n.tangent[1],n.tangent[0]]}}function Bm(e,t,n,i,o){const s=A1(e,t);if(i?.roadProfile==="R1_1L")return(i.onewayDirection==="backward"?i.to:i.from)===n?null:{kind:"stop_line",x:s.p[0],y:s.p[1],z:o(s.p),angle:s.angle,width:e.halfWidth*1.5};const r=e.halfWidth*.48,a=[s.p[0]+s.n[0]*r,s.p[1]+s.n[1]*r];return{kind:"stop_line",x:a[0],y:a[1],z:o(a),angle:s.angle,width:e.halfWidth*.85}}function km(e,t,n){const i=t.get(e);return i?i.surfaceAt??(o=>Or(i.pts,i.centerZs,o)):n}function _C(e,t,n,i,o){const s=e.arms[0],r=Math.cos(s.angle),a=Math.sin(s.angle),c=(o[0]-t.x)*r+(o[1]-t.y)*a,l=t.x+r*c,u=t.y+a*c,h=-a,f=r,d=Math.max(s.halfWidth+Math.max(s.sidewalkPlus,s.sidewalkMinus),...n.map(g=>Ke[g.roadProfile]*.5+Math.max(we[g.sidewalkLeft],we[g.sidewalkRight])));let p=ss(i,[l,u],t.z);for(const g of[-d,-d*.5,d*.5,d])p=Math.max(p,ss(i,[l+h*g,u+f*g],t.z));return p}function MC(e,t,n,i,o,s){if(e.kind==="dead_end"||e.kind==="waypoint"||e.kind==="none"||t.override==="no_crosswalk"||t.override==="none")return[];const r=e.arms.filter(c=>nn(n.get(c.edgeId)?.base??[])>=F2);if(e.kind==="pedestrian_crossing"&&Of(e.arms[0],e.arms[1])>=Math.PI-Yc){if(r.length<e.arms.length)return[];const c=Math.max(...e.arms.map(d=>d.halfWidth)),l=[t.x,t.y],u=o(l),h=[];for(const d of e.arms){const p=km(d.edgeId,s,o),g=Bm(d,Th,t.id,i.get(d.edgeId),p);g&&h.push({decal:g,surfaceAt:p})}const f=d=>Math.max(o(d),u);return[{decal:{kind:"crosswalk",x:t.x,y:t.y,z:u,angle:e.arms[0].angle,width:c*1.9},surfaceAt:f},...h]}return r.flatMap(c=>{const l=km(c.edgeId,s,o),u=A1(c,c.trim+gc),h=[{decal:{kind:"crosswalk",x:u.p[0],y:u.p[1],z:l(u.p),angle:u.angle,width:c.halfWidth*1.9},surfaceAt:l}],f=Bm(c,c.trim+gc+Th,t.id,i.get(c.edgeId),l);return f&&h.push({decal:f,surfaceAt:l}),h})}function xC(e,t,n,i){for(const o of e.sidewalkCorners)for(let s=0;s<o.outer.length-1;s++){const r=o.outer[s],a=o.outer[s+1];E1(i.retainingWalls,t,r,a,n.zAt(r)+Ri,n.zAt(a)+Ri)}}function vC(e,t,n,i){const o=e.arms[0]?.angle??0,s=e.arms.reduce((a,c)=>Math.max(a,Math.hypot(c.mouth[0]-t.x,c.mouth[1]-t.y)),8),r=Math.max(6,s*1.35);i.unshift({kind:"scramble_crosswalk",x:t.x,y:t.y,z:n,angle:o+Math.PI/4,width:r},{kind:"scramble_crosswalk",x:t.x,y:t.y,z:n,angle:o-Math.PI/4,width:r})}function SC(e,t,n,i,o,s){return!s&&o!==void 0?o.zAt:!s&&e.kind==="pedestrian_crossing"&&e.arms.length===2&&Of(e.arms[0],e.arms[1])>=Math.PI-Yc&&!!i.surface?a=>_C(e,t,n,i,a):a=>z2(n,i,a,t.z)}function yC(e,t,n,i,o,s,r,a,c){const l=a?[]:MC(e,t,n,i,o,s),u=l.map(h=>h.decal);if(t.override==="scramble"&&!r){const h=u.length;vC(e,t,o([t.x,t.y]),u);for(let f=0;f<u.length-h;f++)l.unshift({decal:u[f],surfaceAt:o})}for(const h of l)uR([h.decal],c,void 0,h.surfaceAt);return u}function EC(e,t,n,i,o,s,r,a){const c=e.arms.map(g=>n.get(g.edgeId)).filter(g=>!!g);if(c.length>0&&c.every(g=>g.kind==="rail"))return{core:null,decals:[]};const l=s.get(t.id),u=Qc(c),h=u||c.length>0&&c.every(g=>g.elevationMode==="custom"),f=SC(e,t,c,o,l,h);let d=null;if(e.carriageway.length>=3){d={nodeId:t.id,polygon:e.carriageway};const g=!h&&l===void 0?[t.x,t.y]:void 0;gC(e,f,a,u,g),!h&&o.surface&&l!==void 0&&xC(e,o.surface,l,a)}const p=yC(e,t,i,n,f,r,h,u,a.decals.data);return{core:d,decals:p}}function wC(e,t,n,i,o){if(!(!i||i.length===0||!o))return ac({cells:i,chunksX:o,corridors:$_(e,t,n)})}function TC(e){const t=new Map;for(const n of e){const i=t.get(n.from)??[];i.push(n),t.set(n.from,i);const o=t.get(n.to)??[];o.push(n),t.set(n.to,o)}return t}function AC(e,t){const n=[];for(const[i,o]of e.edges){const s=t.get(i);!s||s.kind!=="road"||s.elevationMode!=="ground"||n.push({pts:o.centerline,halfWidth:Ke[s.roadProfile]*.5,hasMedian:Jc.has(s.roadProfile),sidewalkWidth:Math.max(we[s.sidewalkLeft],we[s.sidewalkRight])})}return n}function bC(e,t,n,i,o,s,r){const a=e.elevationMode==="ground"&&!!i.surface,c=Mb(n.base,N2),l=x1(c),u=oC(e,t,n,c,l,i,o,s,r),h=a?s.get(e.from):void 0,f=a?s.get(e.to):void 0,d=e.elevationMode==="ground"?lC(c,l,u,h,f):void 0;return{pts:c,cum:l,centerZs:u,surfaceAt:d}}function b1(e,t,n,i,o){const s=new Map(e.map(x=>[x.id,x])),r=new Map(t.map(x=>[x.id,x])),a=qc(e,t),c={cells:n,chunksX:i,surface:o??wC(e,t,a,n,i)},l=[...a.warnings,...CC(c.surface,e,t)],u={road:new Wo,sidewalk:new Wo,lines:new Wo,decals:new Wo,markings:{white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]},railSleepers:new Wo,railTracks:new Wo,viaductVerts:[],viaductBarriers:[],viaductPillars:[],viaductDecks:[],retainingWalls:[]},h=TC(t),f=AC(a,r),d=T2(e,t),p=iC(a,s,r,c),g=new Map,m=[],_=[];for(const[x,M]of a.edges){const b=r.get(x),w=b&&s.get(b.from),A=b&&s.get(b.to);if(!b||!w||!A)continue;rC(b,w,A,l);const C=[Fm(a.nodes.get(b.from),w,h),Fm(a.nodes.get(b.to),A,h)],y=bC(b,[w,A],M,c,h,p,d.get(x)),{pts:S,cum:P,centerZs:L,surfaceAt:D}=y;g.set(x,{pts:S,centerZs:L,surfaceAt:D}),hC(b,[w,A],M,S,P,L,c,u,C,h,f,p,d.get(x));const B=[Um(a.nodes.get(b.from),w,C[0],r),Um(a.nodes.get(b.to),A,C[1],r)];pC(b,S,L,B,u.markings)}for(const[x,M]of a.nodes){const b=s.get(x);if(!b)continue;const w=EC(M,b,r,a.edges,c,p,g,u);w.core&&_.push(w.core),m.push(...w.decals)}const v=RC(u.viaductPillars);return{layer1RoadVertices:new Float32Array(u.road.data),layer1SidewalkVertices:new Float32Array(u.sidewalk.data),layer2LineVertices:new Float32Array(u.lines.data),layer3DecalVertices:new Float32Array(u.decals.data),layer3MarkingVertices:new Float32Array(u.markings.white),layer3TintVertices:new Float32Array(u.markings.tintVertices),layer3TintColors:new Float32Array(u.markings.tintColors),medianPlanterVertices:new Float32Array(u.markings.planterVertices),medianPlanterColors:new Float32Array(u.markings.planterColors),railSleeperVertices:new Float32Array(u.railSleepers.data),railTrackVertices:new Float32Array(u.railTracks.data),viaductPillarCapVertices:new Float32Array(v),viaductStructureVertices:new Float32Array(u.viaductVerts),viaductBarriers:u.viaductBarriers,viaductPillars:u.viaductPillars,viaductDecks:u.viaductDecks,layer3DecalPlacements:m,intersectionCores:_,junctions:[...a.nodes.values()].map(x=>({nodeId:x.nodeId,kind:x.kind,arms:x.arms.map(M=>({edgeId:M.edgeId,trim:M.trim,angle:M.angle,bent:M.bent}))})),retainingWalls:u.retainingWalls,warnings:l}}function RC(e){const t=[];for(const n of e){const i=Math.min(n.zTop-.15,n.zBottom+1.85),o=n.x-n.w*.5,s=n.x+n.w*.5,r=n.y-n.d*.5,a=n.y+n.d*.5;t.push(o,i,r,s,i,r,s,i,a),t.push(o,i,r,s,i,a,o,i,a)}return t}function m4(e){return e==="CLIFF_RAMP"?"info":"warning"}function CC(e,t,n){if(!e)return[];const i=new Set([...t.map(s=>s.id),...n.map(s=>s.id)]),o=[];for(const s of e.cliffRamps)s.sourceIds.some(r=>i.has(r))&&(o.push({code:"CLIFF_RAMP",x:s.x,y:s.y}),s.grade>H2&&o.push({code:"STEEP_CLIFF_RAMP",x:s.x,y:s.y}));return o}const PC=1,IC=2,LC=4,DC=8;function NC(e,t,n,i){return(e?PC:0)|(t?IC:0)|(n?LC:0)|(i?DC:0)}const OC={3:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:-1},12:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:1},5:{x0:0,y0:-1,x1:0,y1:1,nx:-1,ny:0},10:{x0:0,y0:-1,x1:0,y1:1,nx:1,ny:0}},UC={1:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1}],14:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:1}],2:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1}],13:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:1}],4:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],11:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:1}],8:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}],7:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:1}],6:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1},{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],9:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1},{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}]},Kl=6;function FC(e){const t=e&15,n=OC[t];if(n)return[{...n}];const i=[];for(const o of UC[t]??[])for(let s=0;s<Kl;s++){const r=o.a0+(o.a1-o.a0)*s/Kl,a=o.a0+(o.a1-o.a0)*(s+1)/Kl,c=(r+a)*.5;i.push({x0:o.ox+Math.cos(r),y0:o.oy+Math.sin(r),x1:o.ox+Math.cos(a),y1:o.oy+Math.sin(a),nx:Math.cos(c)*o.sign,ny:Math.sin(c)*o.sign})}return i}const BC=.65,Hm=2.4,kC=3.4,zm=6.5,HC=9.5,zC=1.5,GC=[1,.35],pr=.38;function Zi(e,t,n){return F_(e,t,n)}function WC(e,t){const n=Math.round(e.cx),i=Math.round(e.cy);if(Zi(n,i,e.seed+101)>=BC)return;const o=Math.max(0,e.size/2-zC),s=Zi(n,i,e.seed+103)*2-1,r=Zi(n,i,e.seed+107)*2-1,a=GC.find(h=>e.isClear(e.cx+s*o*h,e.cy+r*o*h));if(a===void 0)return;const c=e.cx+s*o*a,l=e.cy+r*o*a,u=Zi(n,i,e.seed+109);t.push({x:c,y:l,z:e.groundAt(c,l),canopyRadius:Hm+(kC-Hm)*u,height:zm+(HC-zm)*(.5*u+.5*Zi(n,i,e.seed+113)),rotationRad:Zi(n,i,e.seed+127)*Math.PI*2,tint:Zi(n,i,e.seed+131)})}function VC(e){const t=(e-.35)/.7;return Math.sqrt(Math.max(.08,1-t*t))}const XC=1.5,xc=.12,R1=.02;function C1(e){return Array.from({length:e.spec.chunksY*Le},()=>Array(e.spec.chunksX*Le).fill("plaza"))}function P1(e,t,n,i,o){for(let s=0;s<e.spec.chunksY;s++)for(let r=0;r<e.spec.chunksX;r++)o&&!o.has(`${r},${s}`)||uI(e,t,n,r,s,i)}const YC={office:[{value:"office_building",weight:62},{value:"commercial_building",weight:23},{value:"plaza_pavement",weight:8},{value:"park_greenery",weight:7}],commercial:[{value:"commercial_building",weight:58},{value:"office_building",weight:18},{value:"mansion_building",weight:10},{value:"plaza_pavement",weight:7},{value:"park_greenery",weight:7}],residential:[{value:"detached_house",weight:50},{value:"apartment_building",weight:25},{value:"mansion_building",weight:15},{value:"park_greenery",weight:10}],industrial:[{value:"warehouse",weight:70},{value:"office_building",weight:20},{value:"park_greenery",weight:10}],park:[{value:"park_greenery",weight:100}],plaza:[{value:"plaza_pavement",weight:100}],station:[{value:"station_complex",weight:100}]},$C={office_building:[{value:"flat_parapet",weight:75},{value:"stepped_crown",weight:25}],commercial_building:[{value:"flat_parapet",weight:85},{value:"shed",weight:15}],apartment_building:[{value:"gable",weight:50},{value:"hip",weight:30},{value:"shed",weight:20}],mansion_building:[{value:"flat_parapet",weight:85},{value:"stepped_crown",weight:15}],warehouse:[{value:"gable",weight:55},{value:"shed",weight:45}],detached_house:[{value:"gable",weight:45},{value:"hip",weight:35},{value:"shed",weight:20}],station_complex:[{value:"flat_parapet",weight:65},{value:"stepped_crown",weight:35}]},qC={office_building:[15132907,13949150,12633806,11055290,14343392],commercial_building:[15790579,15001321,14475493,15198183,14212580],apartment_building:[15197404,14473165,13617856,13948120],mansion_building:[15131354,14077892,13024688,14473942,12497572,13814466],warehouse:[10265519,9741240,6583435,11051678],detached_house:[16710083,16639626,15197668,14415103,16698835],station_complex:[14870768,13358561,13949150,15131354]},KC={flat_parapet:[6583435,4674921],stepped_crown:[4674921,3359061],gable:[10105874,3621201,1981066,1332013],hip:[8138002,3359061,4153874],shed:[4674921,5722958,1982639]},ZC={gable:2.4,hip:2.4,shed:1.8,stepped_crown:2.2,flat_parapet:.4};function vc(e,t,n,i){let o=e*374761393+t*668265263+n*1442695041+i*2147483647|0;return o=(o^o>>13)*1274126177|0,(o^o>>16)>>>0}function I1(e,t){const n=e.reduce((o,s)=>o+s.weight,0);let i=t%n;for(const o of e){if(i<o.weight)return o.value;i-=o.weight}return e[0].value}function Gm(e){const t=(e??"").toLowerCase();return t.includes("station")?"station":t.includes("plaza")||t.includes("square")?"plaza":t.includes("park")||t.includes("green")?"park":t.includes("water")||t.includes("river")?"water":t.includes("res")||t.includes("house")||t.includes("suburb")?"residential":t.includes("ind")||t.includes("ware")||t.includes("factory")?"industrial":t.includes("com")||t.includes("shop")||t.includes("retail")?"commercial":t.includes("off")||t.includes("down")||t.includes("cbd")?"office":"commercial"}function JC(e,t,n,i,o,s,r){const a=Le,c=t*a+i,l=n*a+o,u=K_(e.zoningAreas,s,r),h=Math.max(.4,u?.heightMultiplier??1),f=u?.id??"",d=e.tileRoles?.[`${c},${l}`];return d!==void 0?{role:Gm(d),zoneId:f,heightMultiplier:h}:u?{role:Gm(u.archetype),zoneId:f,heightMultiplier:h}:e.tileRoles!==void 0?{role:"plaza",zoneId:f,heightMultiplier:h}:{role:"commercial",zoneId:f,heightMultiplier:h}}function L1(e,t,n,i,o){if(!e)return{minZ:0,maxZ:0,centerZ:0};const s=i*.5,r=o*.5,a=[[t,n],[t-s,n-r],[t+s,n-r],[t-s,n+r],[t+s,n+r]];let c=1/0,l=-1/0;for(const[u,h]of a){const f=e.meshHeightAt(u,h);f<c&&(c=f),f>l&&(l=f)}return{minZ:c,maxZ:l,centerZ:e.meshHeightAt(t,n)}}function QC(e){return e==="detached_house"||e==="apartment_building"?"ground_house":e==="office_building"?"ground_lobby":"ground_shop"}const jC=60,Wm=3.2,Vm=1.2,tP=5,eP=4;function nP(e,t){return e==="office_building"?(t>>3)%3===0?"mid_office_ribbon":"mid_office":e==="commercial_building"?(t>>3)%2===0?"mid_commercial_glass":"mid_office":e==="station_complex"?"mid_office":e==="mansion_building"||e==="apartment_building"?"mid_apartment":e==="warehouse"?"mid_warehouse":"mid_house"}function iP(e,t,n){const i=Math.max(.5,Math.min(2.5,t)),o=nP(e,n);if(e==="office_building"){const s=Math.floor(n/7)%tP===0?eP:0;return{floors:Math.max(2,Math.round((3+n%7)*i))+s,moduleId:o}}return e==="commercial_building"||e==="station_complex"||e==="mansion_building"?{floors:Math.max(2,Math.round((2+n%4)*i)),moduleId:o}:e==="apartment_building"||e==="warehouse"?{floors:1,moduleId:o}:{floors:n%2===0?1:0,moduleId:o}}function Uf(e,t,n,i,o,s){const r=[],c=e==="detached_house"||e==="apartment_building"||e==="mansion_building"?"base_stone":"base_concrete",l=Math.min(n-2,i-1.2);r.push({role:"base",moduleId:c,zBottom:l,height:i-l,repeatY:1,insetMeters:0});const u=e==="detached_house"||e==="apartment_building"?3.2:4;let h=i;if(r.push({role:"ground",moduleId:QC(e),zBottom:h,height:u,repeatY:1,insetMeters:0}),h+=u,e==="office_building"||e==="commercial_building"||e==="station_complex"){const _=s%3===0?2:1,v=_*3.4;r.push({role:"lower",moduleId:"lower_sign",zBottom:h,height:v,repeatY:_,insetMeters:.12}),h+=v}const f=iP(e,o,s),d=t==="flat_parapet"||t==="stepped_crown"?Vm:0,p=Math.floor((jC-(h-i)-d+1e-6)/Wm),g=Math.min(f.floors,Math.max(0,p)),m=g*Wm;return r.push({role:"mid",moduleId:f.moduleId,zBottom:h,height:m,repeatY:g,insetMeters:e==="office_building"?.2:.1}),h+=m,(t==="flat_parapet"||t==="stepped_crown")&&r.push({role:"crown",moduleId:"crown_parapet",zBottom:h,height:Vm,repeatY:1,insetMeters:t==="stepped_crown"?.65:.15}),r}function D1(e,t,n,i,o,s,r,a,c,l){const u=e.edges.length>0;for(let h=0;h<c;h++){const f=vc(h,Math.round(o),Math.round(s),l+11),d=vc(h,Math.round(s),Math.round(o),l+29),p=o+(f%1e3/1e3-.5)*(r-.8),g=s+(d%1e3/1e3-.5)*(a-.8);if(u){const m=Pf(e,t,p,g);if(m.blocked||m.minRoadDist<m.minClearance+.9)continue}n.push({x:p,y:g,z:i?i.meshHeightAt(p,g):0,rotationRad:f%360*Math.PI/180,scale:.8+d%81/100,scaleY:.4+(f>>8)%200/100})}}function oP(e,t,n,i,o,s,r){const a=Le;if(t+s>a||n+r>a)return!1;for(let c=0;c<r;c++){const l=(n+c)*a+t;for(let u=0;u<s;u++){const h=l+u;if(e.blocked[h]||e.occupied[h]||e.roles[h]!==i||e.zoneIds[h]!==o)return!1}}return!0}function sP(e,t){return e==="office"?t%4===0?[[3,3],[3,2],[2,3],[2,2],[3,1],[1,3],[2,1],[1,2]]:t%2===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:[[2,2],[2,1],[1,2]]:t%3===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:t%2===0?[[2,2],[2,1],[1,2]]:[[2,1],[1,2]]}function rP(e,t,n,i,o){if(i!=="office"&&i!=="commercial"&&i!=="industrial"&&i!=="station")return[1,1];const s=e.zoneIds[n*Le+t];for(const[r,a]of sP(i,o))if(oP(e,t,n,i,s,r,a))return[r,a];return[1,1]}const aP=["tetromino_l","tetromino_l","tetromino_t","tetromino_t","tetromino_z","rounded_barrel","rounded_barrel","box","box","box"],cP=["rounded_barrel","rounded_barrel","box","box","box","box","box","box","box","box"];function lP(e,t,n){if(e!=="office_building"&&e!=="commercial_building")return"box";const[i,o]=t,s=(n>>6)%10;return i>=2&&o>=2?aP[s]:cP[s]}function Ff(e,t,n,i){const o=n*.5,s=i*.5,r=Math.min(o,s)*.45;return[[e-o+r,t+s],[e+o-r,t+s],[e+o,t+s-r],[e+o,t-s+r],[e+o-r,t-s],[e-o+r,t-s],[e-o,t-s+r],[e-o,t+s-r]]}function uP(e,t,n,i,o){const s=n*.25,r=i*.25;return o==="tetromino_l"?[{x:e-s,y:t,w:n*.5,d:i},{x:e+s,y:t+r,w:n*.5,d:i*.5}]:o==="tetromino_t"?[{x:e,y:t-r,w:n,d:i*.5},{x:e,y:t+r,w:n*.5,d:i*.5}]:o==="tetromino_z"?[{x:e-s,y:t-r,w:n*.5,d:i*.5},{x:e+s,y:t+r,w:n*.5,d:i*.5},{x:e,y:t,w:n*.5,d:i*.5}]:[{x:e,y:t,w:n,d:i}]}function hP(e,t,n,i,o,s,r,a,c,l,u,h){if(l==="detached_house"){const f=i+((u>>8)%3-1)*.6,d=o+((u>>10)%3-1)*.6;return h&&D1(e,t,h,n,i,o,se*.94,se*.94,8+u%7,e.spec.seed+s*13+r*37),{x:f,y:d,w:5.4+u%15*.1,d:5.4+(u>>4)%15*.1}}return l==="apartment_building"?{x:i,y:o,w:8,d:5.8}:{x:i,y:o,w:Math.max(4,a*se-2),d:Math.max(4,c*se-2)}}function fP(e,t,n,i,o,s,r,a,c,l,u,h,f,d){const[p,g]=a,m=i*le+(s+p*.5)*se,_=o*le+(r+g*.5)*se,v=hP(e,t,n,m,_,s,r,p,g,c,h,d),{x,y:M,w:b,d:w}=pP(v.x,v.y,v.w,v.d,f),{minZ:A,centerZ:C}=L1(n,x,M,b,w),y=lP(c,a,h),S=y==="box"&&c!=="detached_house"?ZP(x,M,b,w,f):void 0,P=y==="box"&&!S?I1($C[c],h>>3):"flat_parapet",L=qC[c],D=KC[P],B=Uf(c,P,A,C,l,h).filter(Y=>Y.height>.05),V=uP(x,M,b,w,y),H=TP(x,M,b,w,u,c,B,h,f,S,y.startsWith("tetromino_")?V:void 0);return{kind:c,footprintShape:y,cx:i,cy:o,bx:s,by:r,x,y:M,w:b,d:w,baseZ:C,facingRad:u,colorHex:L[h%L.length],roofShape:P,roofHeight:ZC[P],roofColorHex:D[(h>>5)%D.length],layers:B,collisionParts:V,...S?{footprintPolygon:S}:{},...H?{projectingSigns:H}:{}}}const Xm=[15680580,3900150,16096779,1096065,14870768,15485081];function dP(e,t){const n=t.clearanceHalf;if(n===void 0)return;const i=tl(e.x,e.y,t);if(i.dist<=1e-4||i.dist>=n+Math.max(e.w,e.d)*.5)return;const o=(e.x-i.x)/i.dist,s=(e.y-i.y)/i.dist,r=Math.abs(o)>=Math.abs(s),a=r?e.w:e.d,c=Math.abs(r?e.x-i.x:e.y-i.y)-a*.5,l=Math.min(n-c,a-4);l<=.01||(r?(e.w-=l,e.x+=Math.sign(o)*l*.5):(e.d-=l,e.y+=Math.sign(s)*l*.5))}function pP(e,t,n,i,o){const s={x:e,y:t,w:n,d:i};for(const r of o)r.clearanceHalf!==void 0&&dP(s,r);return s}function mP(e,t,n,i){for(const o of i)if(tl(e,t,o).dist<=n)return!0;return!1}const jc=1,Bf=.18;function gP(e,t,n,i,o){const s=(o>>9)%5===0?1:2+(o>>10)%2,r=1.35,a=.25,c=[];for(let l=0;l<s;l++)c.push({x:e,y:t,zBottom:n+l*(r+a),height:r,width:jc,depth:.28,angleRad:i,colorHex:Xm[(o>>4+l*3)%Xm.length]});return c}function N1(e,t,n){let i=1/0;for(const o of n){const s=tl(e,t,o).dist;s<i&&(i=s)}return i}function _P(e,t){if(t<=.001)return e.map(([r,a])=>[r,a]);let n=0,i=0;for(const[r,a]of e)n+=r,i+=a;n/=e.length,i/=e.length;let o=.5;for(const[r,a]of e)o=Math.max(o,Math.hypot(r-n,a-i));const s=Math.max(.25,1-t/o);return e.map(([r,a])=>[n+(r-n)*s,i+(a-i)*s])}function MP(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t}function xP(e,t,n){const i=t[0]-e[0],o=t[1]-e[1],s=Math.hypot(i,o);return s<1e-6?[1,0]:n?[o/s,-i/s]:[-o/s,i/s]}function vP(e,t,n,i){if(e.length<3||i.length===0)return null;const o=_P(e,t),s=MP(o)>=0;let r=null;for(let f=0;f<o.length;f++){const d=o[f],p=o[(f+1)%o.length],g=Math.hypot(p[0]-d[0],p[1]-d[1]);if(g<1.5)continue;const m=(d[0]+p[0])*.5,_=(d[1]+p[1])*.5,v=N1(m,_,i);if(!r||v<r.dist){const[x,M]=xP(d,p,s);r={mx:m,my:_,nx:x,ny:M,len:g,dist:v}}}if(!r)return null;const a=-r.ny,c=r.nx,l=Math.max(0,r.len*.5-1.2),u=((n>>11)%3-1)*Math.min(1.5,l),h=jc*.5-Bf;return{sx:r.mx+a*u+r.nx*h,sy:r.my+c*u+r.ny*h,angleRad:Math.atan2(r.ny,r.nx)}}function SP(e,t,n,i){return e.some((o,s)=>s!==i&&Math.abs(t-o.x)<o.hw-.05&&Math.abs(n-o.y)<o.hd-.05)}function yP(e,t,n){const i=e[t],o=[[i.x+i.hw,i.y,1,0,i.hd*2],[i.x-i.hw,i.y,-1,0,i.hd*2],[i.x,i.y+i.hd,0,1,i.hw*2],[i.x,i.y-i.hd,0,-1,i.hw*2]];let s=null;for(const[r,a,c,l,u]of o){if(SP(e,r+c*.2,a+l*.2,t))continue;const h=N1(r,a,n);(!s||h<s.dist)&&(s={mx:r,my:a,nx:c,ny:l,span:u,dist:h})}return s}function EP(e,t,n,i){if(e.length===0||i.length===0)return null;const o=e.map(l=>({x:l.x,y:l.y,hw:Math.max(1.2,l.w-t*2)*.5,hd:Math.max(1.2,l.d-t*2)*.5}));let s=null;for(let l=0;l<o.length;l++){const u=yP(o,l,i);u&&(!s||u.dist<s.dist)&&(s=u)}if(!s)return null;const r=Math.max(0,s.span*.5-1.2),a=((n>>11)%3-1)*Math.min(1.5,r),c=jc*.5-Bf;return{sx:s.mx+-s.ny*a+s.nx*c,sy:s.my+s.nx*a+s.ny*c,angleRad:Math.atan2(s.ny,s.nx)}}function wP(e,t,n,i,o,s,r){const a=Math.round(Math.cos(o)),c=Math.round(Math.sin(o)),l=Math.abs(a)>=Math.abs(c),u=l?Math.sign(a)||1:0,h=l?0:Math.sign(c)||1,f=jc*.5-Bf,d=(l?n:i)*.5-s+f,p=Math.max(.5,(l?i:n)*.25),g=((r>>11)%3-1)*p*.6;return{sx:e+u*d+(l?0:g),sy:t+h*d+(l?g:0),angleRad:Math.atan2(h,u)}}function TP(e,t,n,i,o,s,r,a,c,l,u){if(s==="detached_house"||s==="warehouse")return;const h=r.find(_=>_.role==="lower"),f=h??r.find(_=>_.role==="ground");if(!f||(a>>7)%10>=8||!mP(e,t,Math.max(n,i)*.5+18,c))return;const d=h?h.zBottom+.25:f.zBottom+f.height+.25,p=l&&l.length>=3?vP(l,f.insetMeters,a,c):null,g=!p&&u&&u.length>0?EP(u,f.insetMeters,a,c):null,m=p??g??wP(e,t,n,i,o,f.insetMeters,a);return gP(m.sx,m.sy,d,m.angleRad,a)}function AP(e,t,n,i,o,s,r){if(Math.abs(n-i)<.5)return;const c=(o+1)*_e,l=s*_e,u=o*Pt+Pt-1,h=(o+1)*Pt,f=_e,d=n>i?1:-1;for(let p=0;p<Pt;p++){const g=s*Pt+p;t.isRamp(u,g)||t.isRamp(h,g)||e.push({x0:c,y0:l+p*r,x1:c,y1:l+(p+1)*r,zBottom:Math.min(n,i),zTop:Math.max(n,i),batterX:d*f,batterY:0})}}function bP(e,t,n,i,o,s,r){if(Math.abs(n-i)<.5)return;const c=o*_e,l=(s+1)*_e,u=s*Pt+Pt-1,h=(s+1)*Pt,f=_e,d=n>i?1:-1;for(let p=0;p<Pt;p++){const g=o*Pt+p;t.isRamp(g,u)||t.isRamp(g,h)||e.push({x0:c+p*r,y0:l,x1:c+(p+1)*r,y1:l,zBottom:Math.min(n,i),zTop:Math.max(n,i),batterX:0,batterY:d*f})}}function RP(e,t,n,i,o,s,r,a){const c=o*s+i,l=t.terrainCells[c];if(l){if(i+1<s&&!l.slopeEast){const u=t.terrainCells[c+1];u&&AP(e,n,l.z,u.z,i,o,a)}if(o+1<r&&!l.slopeSouth){const u=t.terrainCells[c+s];u&&bP(e,n,l.z,u.z,i,o,a)}}}function CP(e,t){if(!t||e.terrainCells.length===0)return[];const n=e.spec.chunksX*Un,i=e.spec.chunksY*Un,o=_e/Pt,s=[];for(let r=0;r<i;r++)for(let a=0;a<n;a++)RP(s,e,t,a,r,n,i,o);return s}function O1(e,t,n){const i=Math.max(0,Math.min(1,n)),o=Math.round((e>>16&255)*(1-i)+(t>>16&255)*i),s=Math.round((e>>8&255)*(1-i)+(t>>8&255)*i),r=Math.round((e&255)*(1-i)+(t&255)*i);return o<<16|s<<8|r}function kf(e,t,n){const i=.5+.5*Math.sin(e*.03+n%17)*Math.cos(t*.03-n%13);return O1(4153874,5078031,i)}function U1(e,t,n){const i=.5+.5*Math.sin(e*.04+n%11)*Math.cos(t*.04+n%7);return O1(13358561,14870768,i)}function Ym(e,t,n,i,o,s){if(!e)return{z:s,zNW:s,zNE:s,zSW:s,zSE:s};const r=i*.5,a=o*.5;return{z:e.meshHeightAt(t,n)+s,zNW:e.meshHeightAt(t-r,n-a)+s,zNE:e.meshHeightAt(t+r,n-a)+s,zSW:e.meshHeightAt(t-r,n+a)+s,zSE:e.meshHeightAt(t+r,n+a)+s}}function F1(e,t,n,i,o,s){const r=o-n,a=s-i,c=r*r+a*a,l=c>1e-6?Math.max(0,Math.min(1,((e-n)*r+(t-i)*a)/c)):0;return Math.hypot(e-(n+r*l),t-(i+a*l))}function B1(e,t){let n=1/0,i=-1/0,o=1/0,s=-1/0;for(const[r,a]of e)r<n&&(n=r),r>i&&(i=r),a<o&&(o=a),a>s&&(s=a);return{minX:n-t,maxX:i+t,minY:o-t,maxY:s+t}}function Ys(e,t,n){return Vc(e,t,n)}function PP(e,t,n,i,o,s){if(e+n<s.minX||e-n>s.maxX||t+i<s.minY||t-i>s.maxY)return!1;const r=s.polygon;if(Ys(e,t,r)||Ys(e-n,t-i,r)||Ys(e+n,t-i,r)||Ys(e-n,t+i,r)||Ys(e+n,t+i,r))return!0;for(let a=0,c=r.length-1;a<r.length;c=a++)if(F1(e,t,r[c][0],r[c][1],r[a][0],r[a][1])<=o)return!0;return!1}function IP(e,t,n,i,o,s){if(e+n<s.minX||e-n>s.maxX||t+i<s.minY||t-i>s.maxY)return!1;const r=s.halfWidth+o,a=s.points;for(let c=0;c+1<a.length;c++)if(F1(e,t,a[c][0],a[c][1],a[c+1][0],a[c+1][1])<=r)return!0;return!1}function $m(e,t,n,i,o){if(!e)return!1;const s=Math.hypot(i,o);for(const r of e.edges)if(IP(t,n,i,o,s,r))return!0;for(const r of e.junctions)if(PP(t,n,i,o,s,r))return!0;return!1}function LP(e,t,n){const i=[];for(const[o,s]of e.edges){const r=t.get(o);if(!r||r.kind!=="road"||s.centerline.length<2)continue;const a=s.centerline[Math.floor(s.centerline.length/2)],c=n?n.heightAt(a[0],a[1]):0;if(k2(r,c)!=="ground")continue;const l=li(r.roadProfile);i.push({points:s.centerline,halfWidth:l,...B1(s.centerline,l)})}return i}function DP(e,t){const n=[];for(const i of e.nodes.values()){if(i.carriageway.length<3)continue;i.arms.some(s=>t.get(s.edgeId)?.elevationMode!=="viaduct")&&n.push({polygon:i.carriageway,...B1(i.carriageway,0)})}return n}function NP(e,t){const n=qc(e.nodes,e.edges),i=new Map(e.edges.map(o=>[o.id,o]));return{edges:LP(n,i,t),junctions:DP(n,i)}}function Hf(e,t,n,i,o,s,r,a,c){const l=Ym(e,n,i,o,s,r),u=Math.max(l.zNW,l.zNE,l.zSW,l.zSE)-Math.min(l.zNW,l.zNE,l.zSW,l.zSE),h=$m(c,n,i,o*.5,s*.5);if(!h&&(!e||u<=.05)){t.push({x:n,y:i,...l,w:o,d:s,colorHex:a});return}const f=h?2:2.5,d=Math.max(1,Math.round(o/f)),p=Math.max(1,Math.round(s/f)),g=o/d,m=s/p,_=n-o*.5,v=i-s*.5;for(let x=0;x<p;x++)for(let M=0;M<d;M++){const b=_+(M+.5)*g,w=v+(x+.5)*m;if(h&&$m(c,b,w,g*.5,m*.5))continue;const A=Ym(e,b,w,g,m,r);t.push({x:b,y:w,...A,w:g,d:m,colorHex:a})}}function OP(e,t,n){if(!e)return!1;if(e.evaluate(t,n).slopeRadians>.25)return!0;const{minZ:i,maxZ:o}=L1(e,t,n,se*.9,se*.9);return o-i>=1.5}const UP=new Set(["paint_shop","crusher"]),FP=6;function BP(e,t,n,i,o){const s=Le,r=se,a=FP;for(const c of e.objects??[]){if(!UP.has(c.kind))continue;const l=Math.max(0,Math.floor((c.x-a)/r)-t*s),u=Math.min(s-1,Math.floor((c.x+a)/r)-t*s),h=Math.max(0,Math.floor((c.y-a)/r)-n*s),f=Math.min(s-1,Math.floor((c.y+a)/r)-n*s);for(let d=h;d<=f;d++){const p=d*s;for(let g=l;g<=u;g++)i[p+g]=1,o[p+g]=1}}}function kP(e,t,n,i,o,s,r,a){const c=r*Le+s,[l,u]=Nr(i,o,s,r),h=Pf(e,n,l,u),f=OP(t,l,u),d=JC(e,i,o,s,r,l,u);a.roles[c]=d.role,a.zoneIds[c]=d.zoneId,a.heightMults[c]=d.heightMultiplier,a.graphBlocked[c]=h.blocked?1:0,a.steepSlope[c]=f?1:0,a.blocked[c]=h.blocked||d.role!=="water"&&d.role!=="plaza"&&f?1:0,a.facings[c]=eR(h.bestNormal.nx,h.bestNormal.ny)}function HP(e,t,n,i,o){const s=Le,r=s*s,a={blocked:new Uint8Array(r),graphBlocked:new Uint8Array(r),steepSlope:new Uint8Array(r),occupied:new Uint8Array(r),roles:new Array(r).fill("plaza"),zoneIds:new Array(r).fill(""),heightMults:new Float32Array(r),facings:new Float32Array(r),surfaceKinds:new Array(r).fill("plaza")};for(let c=0;c<s;c++)for(let l=0;l<s;l++)kP(e,t,n,i,o,l,c,a);return BP(e,i,o,a.blocked,a.graphBlocked),a}function qm(e,t,n,i,o,s,r,a,c,l){const u=a*Le+r;if(i.occupied[u]=1,i.surfaceKinds[u]="park",!l.includeVisualDetails)return;const[h,f]=Nr(o,s,r,a);Hf(n,l.parkPads,h,f,se,se,xc,kf(h,f,e.spec.seed),l.carriagewayMask),D1(e,t,l.grassClumps,n,h,f,se*.96,se*.96,18+c%13,e.spec.seed+r*17+a*31),WC({cx:h,cy:f,size:se,seed:e.spec.seed,isClear:(d,p)=>zP(e,t,d,p),groundAt:(d,p)=>(n?n.meshHeightAt(d,p):0)+xc},l.parkTrees)}function zP(e,t,n,i){if(e.edges.length===0)return!0;const o=Pf(e,t,n,i);return!o.blocked&&o.minRoadDist>=o.minClearance+XC}function qa(e,t,n,i,o,s,r,a){if(!a.includeVisualDetails)return;const[c,l]=r,u=c*se,h=l*se,f=n*le+(o+c*.5)*se,d=i*le+(s+l*.5)*se;Hf(t,a.plazaPads,f,d,u,h,xc,U1(f,d,e.spec.seed),a.carriagewayMask)}function GP(e,t,n,i,o,s,r){const a=s*Le+o;t.occupied[a]=1,t.surfaceKinds[a]="water";const[c,l]=Nr(n,i,o,s);Hf(e,r.waterPads,c,l,se,se,R1,165063)}function Ka(e,t,n,i,o){const s=Le;for(let r=0;r<i[1];r++){const a=(n+r)*s+t;for(let c=0;c<i[0];c++)e.occupied[a+c]=1,e.surfaceKinds[a+c]=o}}function tl(e,t,n){const i=n.x1-n.x0,o=n.y1-n.y0,s=i*i+o*o,r=s>1e-6?Math.max(0,Math.min(1,((e-n.x0)*i+(t-n.y0)*o)/s)):0,a=n.x0+i*r,c=n.y0+o*r;return{x:a,y:c,dist:Math.hypot(e-a,t-c)}}function WP(e,t,n,i,o,s){const r=[];for(let a=0;a<e.length;a++){const c=e[a],l=e[(a+1)%e.length],u=(c[0]-t)*i+(c[1]-n)*o-s,h=(l[0]-t)*i+(l[1]-n)*o-s;if(u<=0&&r.push(c),u<=0&&h>0||u>0&&h<=0){const f=u/(u-h);r.push([c[0]+(l[0]-c[0])*f,c[1]+(l[1]-c[1])*f])}}return r}function VP(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return Math.abs(t)*.5}function XP(e,t,n,i){let o=n,s=0,r=0;for(const a of i){const c=Math.hypot(a.x1-a.x0,a.y1-a.y0);if(c<1)continue;const l=(a.x1-a.x0)/c,u=(a.y1-a.y0)/c;if(Math.abs(l)<=.12||Math.abs(u)<=.12)continue;const h=tl(e,t,a);h.dist>=o||h.dist<.5||(o=h.dist,s=(h.x-e)/h.dist,r=(h.y-t)/h.dist)}return s!==0||r!==0?{nx:s,ny:r}:null}const YP=Math.PI/6,$P=2,Km=4;function qP(e,t,n,i,o){const s=e[0]-t[0],r=e[1]-t[1],a=n[0]-t[0],c=n[1]-t[1],l=Math.hypot(s,r),u=Math.hypot(a,c);if(l<1e-4||u<1e-4){o.push([t[0],t[1]]);return}const h=Math.max(-1,Math.min(1,(s*a+r*c)/(l*u)));if(Math.acos(h)>i+1e-6){o.push([t[0],t[1]]);return}const f=Math.min($P,l*.35,u*.35),d=t[0]+s/l*f,p=t[1]+r/l*f,g=t[0]+a/u*f,m=t[1]+c/u*f;for(let _=0;_<=Km;_++){const v=_/Km,x=1-v;o.push([x*x*d+2*x*v*t[0]+v*v*g,x*x*p+2*x*v*t[1]+v*v*m])}}function KP(e,t=YP){const n=e.length;if(n<3)return e.map(([o,s])=>[o,s]);const i=[];for(let o=0;o<n;o++)qP(e[(o-1+n)%n],e[o],e[(o+1)%n],t,i);return i}function ZP(e,t,n,i,o){const s=XP(e,t,Math.max(n,i)*.5+18,o);if(!s)return;const r=n*.5,a=i*.5,c=[[e-r,t+a],[e+r,t+a],[e+r,t-a],[e-r,t-a]];let l=1/0,u=-1/0;for(const[d,p]of c){const g=(d-e)*s.nx+(p-t)*s.ny;l=Math.min(l,g),u=Math.max(u,g)}const h=u-Math.min(3.8,(u-l)*.35),f=WP(c,e,t,s.nx,s.ny,h);if(!(f.length<3||VP(f)<n*i*.45))return KP(f)}function JP(e,t,n,i){const o=i.x-n.x,s=i.y-n.y,r=o*o+s*s;if(r<1e-6)return 1/0;const a=Math.max(0,Math.min(1,((e-n.x)*o+(t-n.y)*s)/r));return Math.hypot(e-(n.x+o*a),t-(n.y+s*a))}function k1(e,t,n,i){for(const o of e.edges){if(o.kind!=="rail")continue;const s=t.get(o.from),r=t.get(o.to);if(!s||!r||JP(n,i,s,r)>9)continue;const a=Math.abs(r.x-s.x)>=Math.abs(r.y-s.y);let c=8;o.elevationMode==="viaduct"?c=xs(o.viaductHeightMeters):o.elevationMode==="custom"&&(c=o.customHeightMeters??8);const l=_c(o.roadProfile),u=r.x-s.x,h=r.y-s.y,f=Math.max(1e-6,u*u+h*h),d=Math.max(0,Math.min(1,((n-s.x)*u+(i-s.y)*h)/f));return{offset:c,alongX:a,railHalfWidth:l,railCenterX:s.x+u*d,railCenterY:s.y+h*d}}return null}function QP(e,t,n,i,o){for(const s of o){const[r,a]=Nr(n,i,s.bx,s.by),c=k1(e,t,r,a);if(c)return c}return null}function jP(e,t,n,i,o,s,r,a){const c=i.railHalfWidth+1.2,l=e+i.offset,u=5.2,h=c+r*.5,f=i.alongX?{x:o,y:s-h,w:t,d:r}:{x:o-h,y:s,w:r,d:n},d=i.alongX?{x:o,y:s+h,w:t,d:r}:{x:o+h,y:s,w:r,d:n},p=Uf("station_complex","flat_parapet",e,e,1,a),g=p.find(A=>A.role==="base"),m=p.find(A=>A.role==="ground"),_=m.zBottom+m.height,v=l-.8,x=2+a%4,M=x*3.2,b=l+u+1.4,w=[g,m];return v>_+.1&&w.push({role:"lower",moduleId:"lower_sign",zBottom:_,height:v-_,repeatY:1,insetMeters:.12}),w.push({role:"lower",moduleId:"base_stone",zBottom:v,height:.8,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:f},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:d},{role:"lower",moduleId:"lower_sign",zBottom:l+u,height:1.4,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:b,height:M,repeatY:x,insetMeters:.3},{role:"crown",moduleId:"crown_parapet",zBottom:b+M,height:1.2,repeatY:1,insetMeters:.35}),w}function tI(e,t,n,i,o,s,r,a,c){if(e+t-.8>e+3)return[{x:s,y:r,w:a,d:c}];const u=n+i*.5;return o?[{x:s,y:r-u,w:a,d:i},{x:s,y:r+u,w:a,d:i}]:[{x:s-u,y:r,w:i,d:c},{x:s+u,y:r,w:i,d:c}]}function eI(e,t,n,i,o,s){const r=se;let a=1/0,c=-1/0,l=1/0,u=-1/0;for(const S of i)a=Math.min(a,S.bx),c=Math.max(c,S.bx),l=Math.min(l,S.by),u=Math.max(u,S.by);const h=t*le+(a+c+1)*.5*r,f=n*le+(l+u+1)*.5*r,d=Math.max(8,(c-a+1)*r-1.2),p=Math.max(8,(u-l+1)*r-1.2),g=e?e.meshHeightAt(h,f):0,m=vc(t*31+a,n*31+l,i.length,s);if(!o){const S=Uf("station_complex","flat_parapet",g,g,1,m);return{kind:"station_complex",footprintShape:"box",cx:t,cy:n,bx:a,by:l,x:h,y:f,w:d,d:p,baseZ:g,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:S,collisionParts:[{x:h,y:f,w:d,d:p}]}}const _=o.railHalfWidth+1.2,v=Math.max(1.8,((o.alongX?p:d)-_*2)*.5),x=_*2+v*2,M=o.alongX?h:o.railCenterX,b=o.alongX?o.railCenterY:f,w=o.alongX?d:Math.max(d,x),A=o.alongX?Math.max(p,x):p,C=tI(g,o.offset,_,v,o.alongX,M,b,w,A),y=jP(g,w,A,o,M,b,v,m);return{kind:"station_complex",footprintShape:"box",cx:t,cy:n,bx:a,by:l,x:M,y:b,w,d:A,baseZ:g,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:y,collisionParts:C}}function H1(e,t,n,i,o,s,r){const a=Le;if(s<0||r<0||s>=a||r>=a)return!1;const c=r*a+s;if(n.occupied[c]||n.roles[c]!=="station"||n.steepSlope[c])return!1;if(!n.graphBlocked[c])return!0;const[l,u]=Nr(i,o,s,r);return k1(e,t,l,u)!==null}function nI(e,t,n,i,o,s,r,a){const c=Le,l=[],u=[{bx:s,by:r}];for(a[r*c+s]=1;u.length>0;){const h=u.pop();l.push(h);for(const[f,d]of[[1,0],[-1,0],[0,1],[0,-1]]){const p=h.bx+f,g=h.by+d;if(!H1(e,t,n,i,o,p,g))continue;const m=g*c+p;a[m]||(a[m]=1,u.push({bx:p,by:g}))}}return l}function iI(e,t,n,i,o,s,r){for(const a of s)Ka(n,a.bx,a.by,[1,1],"plaza"),qa(e,t,i,o,a.bx,a.by,[1,1],r)}function oI(e,t,n,i,o,s,r){const a=Le,c=new Uint8Array(a*a);for(let l=0;l<a;l++)for(let u=0;u<a;u++){if(c[l*a+u]||!H1(e,t,i,o,s,u,l))continue;const h=nI(e,t,i,o,s,u,l,c);if(iI(e,n,i,o,s,h,r),r.skipBuildings)continue;const f=QP(e,t,o,s,h);r.buildings.push(eI(n,o,s,h,f,e.spec.seed))}}function sI(e,t,n,i,o,s,r,a,c){const l=Le,u=a*l+r;if(i.occupied[u])return;const h=i.roles[u],f=vc(o*l+r,s*l+a,h.length,e.spec.seed);if(i.graphBlocked[u]){Ka(i,r,a,[1,1],"plaza"),qa(e,n,o,s,r,a,[1,1],c);return}if(h==="water"){GP(n,i,o,s,r,a,c);return}if(i.steepSlope[u]){qm(e,t,n,i,o,s,r,a,f,c);return}const d=I1(YC[h],f);if(d==="park_greenery"){qm(e,t,n,i,o,s,r,a,f,c);return}if(d==="plaza_pavement"){Ka(i,r,a,[1,1],"plaza"),qa(e,n,o,s,r,a,[1,1],c);return}const p=rP(i,r,a,h,f);Ka(i,r,a,p,"plaza"),qa(e,n,o,s,r,a,p,c),c.skipBuildings||c.buildings.push(fP(e,t,n,o,s,r,a,p,d,i.heightMults[u],i.facings[u],f,c.roadSegments,c.includeVisualDetails?c.grassClumps:void 0))}function wa(e,t,n){const i=Math.max(0,Math.min(e.length-1,n)),o=e[i];return o[Math.max(0,Math.min(o.length-1,t))]}function rI(e,t,n,i){return e==="plaza"?U1(t,n,i):kf(t,n,i)}function aI(e,t,n,i,o){const s=[wa(n,i,o),wa(n,i+1,o),wa(n,i,o+1),wa(n,i+1,o+1)],r=NC(s[0]==="water",s[1]==="water",s[2]==="water",s[3]==="water");if(r===0)return null;const a=se,c=(i+1)*a,l=(o+1)*a,u=a*.5,h=[[c-u,l-u],[c+u,l-u],[c-u,l+u],[c+u,l+u]],f=(_,v)=>t?t.meshHeightAt(_,v):0,d=h.map(([_,v])=>f(_,v)),p=s.findIndex(_=>_!=="water"),g=p>=0?rI(s[p],h[p][0],h[p][1],e.spec.seed):kf(c,l,e.spec.seed),m=f(c,l);return{cx:c,cy:l,size:a,mask:r,mode:s.includes("park")?"park_curve":"plaza_wall",zLand:m+xc,zWater:m+R1,zCorners:d,landColorHex:g}}function cI(e,t,n){const i=n.surfaceGrid;if(!i||i.length===0)return;const o=i[0].length,s=i.length;for(let r=-1;r<s;r++)for(let a=-1;a<o;a++){const c=aI(e,t,i,a,r);c&&n.dualWaterCells.push(c)}}function lI(e,t,n,i){const o=i.surfaceGrid;if(!o)return;const s=Le;for(let r=0;r<s;r++){const a=r*s,c=o[n*s+r];for(let l=0;l<s;l++)c[t*s+l]=e.surfaceKinds[a+l]}}function uI(e,t,n,i,o,s){const r=Le,a=HP(e,t,n,i,o);oI(e,n,t,a,i,o,s);for(let c=0;c<r;c++)for(let l=0;l<r;l++)sI(e,n,t,a,i,o,l,c,s);lI(a,i,o,s)}function zf(e,t){const n=[];for(const i of e.edges){if(i.kind!=="road")continue;const o=t.get(i.from),s=t.get(i.to);if(!o||!s)continue;const r=[{x:o.x,y:o.y},...(i.controlPoints??[]).map(([c,l])=>({x:c,y:l})),{x:s.x,y:s.y}],a=i.elevationMode==="viaduct"?void 0:li(i.roadProfile)+Math.max(we[i.sidewalkLeft],we[i.sidewalkRight])+2;for(let c=0;c+1<r.length;c++)n.push({x0:r[c].x,y0:r[c].y,x1:r[c+1].x,y1:r[c+1].y,clearanceHalf:a})}return n}function Ur(e,t){const n=t?.includeVisualDetails??!0,i=t?.cachedSurface??(e.terrainCells.length>0?sn(e):void 0),o=new Map(e.nodes.map(c=>[c.id,c])),s=e.precomputed,r=!!t?.skipGlobalWaterAndWalls,a={includeVisualDetails:n,roadSegments:s?.roadSegments??zf(e,o),carriagewayMask:t?.cachedCarriagewayMask??(n?NP(e,i):void 0),buildings:[],parkPads:[],plazaPads:[],waterPads:[],waterShoreCurves:[],dualWaterCells:s?.dualWaterCells?s.dualWaterCells.slice():[],grassClumps:[],parkTrees:[],retainingWalls:n&&!r?CP(e,i):[],surfaceGrid:n?C1(e):null};return P1(e,i,o,a,t?.chunkKeysFilter),!s?.dualWaterCells&&!r&&cI(e,i,a),a.surfaceGrid=null,a}function hI(e){const t=e.terrainCells.length>0?sn(e):void 0,n=new Map(e.nodes.map(o=>[o.id,o])),i={includeVisualDetails:!1,skipBuildings:!0,roadSegments:e.precomputed?.roadSegments??zf(e,n),buildings:[],parkPads:[],plazaPads:[],waterPads:[],grassClumps:[],parkTrees:[],surfaceGrid:C1(e)};return P1(e,t,n,i),i.surfaceGrid??[]}function g4(e){const t=e.terrainCells.length>0?sn(e):void 0,n=new Map(e.nodes.map(r=>[r.id,r])),i=zf(e,n),o=Ur({...e,precomputed:void 0}),s=e.objects?.map(r=>r.heightMode==="manual"||!t?r:{...r,z:t.meshHeightAt(r.x,r.y)});return{...e,...s?{objects:s}:{},precomputed:{objectZPrebaked:!0,roadSegments:i,dualWaterCells:o.dualWaterCells}}}function z1(e,t,n,i,o){if(o==="rounded_barrel")return Ff(e,t,n,i);const s=n*.5,r=i*.5;return[[e-s,t+r],[e+s,t+r],[e+s,t-r],[e-s,t-r]]}function G1(e,t){if(t<=.001)return e.map(([r,a])=>[r,a]);let n=0,i=0;for(const[r,a]of e)n+=r,i+=a;n/=e.length,i/=e.length;let o=.5;for(const[r,a]of e)o=Math.max(o,Math.hypot(r-n,a-i));const s=Math.max(.25,1-t/o);return e.map(([r,a])=>[n+(r-n)*s,i+(a-i)*s])}function W1(e,t){return t.customBox?[t.customBox]:e.footprintShape.startsWith("tetromino_")&&e.collisionParts.length>0?e.collisionParts:[{x:e.x,y:e.y,w:e.w,d:e.d}]}function V1(e,t,n){if(!t.customBox&&e.footprintPolygon&&e.footprintPolygon.length>=3)return G1(e.footprintPolygon,t.insetMeters);const i=Math.max(1.2,n.w-t.insetMeters*2),o=Math.max(1.2,n.d-t.insetMeters*2),s=t.customBox?"box":e.footprintShape;return z1(n.x,n.y,i,o,s)}function Gf(e){const t=e.layers[e.layers.length-1];return t?t.zBottom+t.height:e.baseZ}function X1(e){const t=e.layers[e.layers.length-1];return t?W1(e,t).map(n=>V1(e,t,n)):[]}function Y1(e){return e.layers.reduce((t,n)=>n.role==="ground"||n.role==="lower"||n.role==="mid"?t+n.repeatY:t,0)}const fI=.36,dI=.035,pI=16,mI=.4,gI=6,Zm=10,_I={R:[ee(0,0,1.3,10),ee(1.3,0,4.6,1.3),[[4.6,0],[5.9,1.3],[5.9,4],[4.6,5.3]],ee(1.3,4,4.6,5.3),[[2.4,5.3],[3.9,5.3],[6,10],[4.5,10]]],H:[ee(0,0,1.3,10),ee(4.7,0,6,10),ee(1.3,4.35,4.7,5.65)]};function MI(e,t,n){const i=fI*n,o=i-dI*n,s=pI,r=(a,c)=>[e+a*Math.cos(c/s*Math.PI*2),t+a*Math.sin(c/s*Math.PI*2)];return Array.from({length:s},(a,c)=>[r(i,c),r(i,c+1),r(o,c+1),r(o,c)])}function xI(e,t,n,i){const o=mI*i/Zm;return _I[e].map(s=>s.map(([r,a])=>[t+(r-gI/2)*o,n+(a-Zm/2)*o]))}const vI={concrete:12434356,urethane_gray:10988978,urethane_green:6262144,sheet:13225423},SI=[["concrete",.4],["urethane_gray",.3],["urethane_green",.08],["sheet",.22]],Jm=.92,yI=1.06,EI=13816009,wI=.7;function TI(e){let t=0;for(const[n,i]of SI)if(t+=i,e<t)return n;return"sheet"}function AI(e,t){const n=i=>Math.min(255,Math.round((e>>i&255)*t));return n(16)<<16|n(8)<<8|n(0)}function Wf(e){const t=Zc((Q1(e)^795548986)>>>0),n=TI(t()),i=Jm+t()*(yI-Jm),o=t()<wI?EI:e.colorHex;return{surface:n,colorHex:AI(vI[n],i),penthouseColorHex:o}}const Vf=.6,Ta=.6,bI=32,RI=3.5,Qm=3,bh=.6,CI=2,PI=2.4,II=2.8,Sc=1.24,jm=.76,LI=1.7,yc=.05,t0=1,DI=8,NI=200,OI=48,e0=3,n0=1.2,UI=2.2,i0=10,o0=20,FI=31,BI=45,kI=.5,HI=.1,zI=2,GI=400,WI=.3,VI=.15,Rh=1.65,Ec=1,wc=10*Math.PI/180,$1=.8,XI=12,YI=5,or=.3,$I=1.5,qI=1,KI=["shibuya","akihabara","shinjuku"],s0=[15680580,3900150,16096779,1096065,14870768,15485081];function Xf(e){return e.roofShape==="flat_parapet"||e.roofShape==="stepped_crown"}function Bi(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t/2}function ZI(e,t){const n=Bi(e)>=0?1:-1;let i=Number.POSITIVE_INFINITY;for(let o=0;o<e.length;o++){const[s,r]=e[o],[a,c]=e[(o+1)%e.length],l=Math.hypot(a-s,c-r);if(l<1e-9)continue;const u=((a-s)*(t[1]-r)-(c-r)*(t[0]-s))/l;i=Math.min(i,u*n)}return i}function q1(e,t,n){return[[n.x0,n.y0],[n.x1,n.y0],[n.x1,n.y1],[n.x0,n.y1]].every(o=>ZI(e.rings[t],o)>=Vf-1e-9)?e.taken.every(o=>o.ring!==t||n.x1+Ta<=o.x0||o.x1+Ta<=n.x0||n.y1+Ta<=o.y0||o.y1+Ta<=n.y0):!1}function Yf(e){const t=e.map(i=>i[0]),n=e.map(i=>i[1]);return[Math.min(...t),Math.min(...n),Math.max(...t),Math.max(...n)]}function vo(e,t,n){const[i,o,s,r]=Yf(e.rings[t]),a=n.w+(n.aisleX??0),c=n.d+(n.aisleY??0);for(let l=0;l<bI;l++){const u=i+e.rand()*Math.max(0,s-i-a),h=o+e.rand()*Math.max(0,r-o-c),f={x0:u,y0:h,x1:u+a,y1:h+c};if(q1(e,t,f))return e.taken.push({ring:t,...f}),[u+n.w/2,h+n.d/2]}return null}function Fr(e){return e==="office_building"||e==="commercial_building"}function JI(e){let t=0;return e.forEach((n,i)=>{Math.abs(Bi(n))>Math.abs(Bi(e[t]))&&(t=i)}),t}function QI(e,t,n){if(t.b.roofShape!=="flat_parapet"||t.floors<4)return null;const i=Math.abs(Bi(e.rings[t.main]))*(.08+e.rand()*.07),o=1+e.rand();let s=Math.max(Qm,Math.sqrt(i*o)),r=Math.max(Qm,i/s);e.rand()<.5&&([s,r]=[r,s]);const a=vo(e,t.main,{w:s,d:r});if(!a)return null;const c={kind:"penthouse",x:a[0],y:a[1],w:s,d:r,z:t.z,h:RI,ring:t.main,colorHex:t.finish.penthouseColorHex};return n.push(c),c}function jI(e,t,n,i){if(t.floors<4||t.floors>9||e.rand()>=.5)return;const o=e.rand()<.5?3:2,s=2,r=bh+CI;if(n&&n.w>=o+.4&&n.d>=s+.4){const c=n.z+n.h;i.push({kind:"water_tank",x:n.x,y:n.y,w:o,d:s,z:c,h:r,ring:n.ring});return}const a=vo(e,t.main,{w:o,d:s});a&&i.push({kind:"water_tank",x:a[0],y:a[1],w:o,d:s,z:t.z,h:r,ring:t.main})}function tL(e){return e.floors<10||!Fr(e.b.kind)?0:e.roofArea*e.floors>5e3?2:1}function eL(e){const t=e.roofArea*e.floors;return e.floors<5||!Fr(e.b.kind)||t<2e3?0:t>6e3?2:1}function nL(e,t){return e.b.kind==="mansion_building"?1+Math.floor(t()*2):Math.min(OI,Math.max(2,Math.round(e.roofArea*e.floors/NI)))}function $f(e,t,n){const i=vo(e.ctx,t,n);return i?{c:i,ring:e.itemRing??t}:null}function K1(e,t,n,i){const o=PI;let s=0;for(let r=0;r<i;r++){const a=$f(e,e.rings[0],{w:o,d:o});a?n.push({kind:"cooling_tower",x:a.c[0],y:a.c[1],w:o,d:o,z:t.z,h:II,ring:a.ring}):s++}return s}function Z1(e,t,n,i){let o=0;for(let s=0;s<i;s++){const r=e.ctx.rand()<.5,a=r?e0:n0,c=r?n0:e0,l=$f(e,e.rings[0],{w:a,d:c});l?n.push({kind:"cubicle",x:l.c[0],y:l.c[1],w:a,d:c,z:t.z,h:UI,ring:l.ring}):o++}return o}function Ch(e,t,n,i){let o=i,s=0;const r=Math.ceil(o/J1(e));for(let a=0;a<r&&o>0;a++){const c=Math.min(o,Math.ceil(o/(r-a)));o-=c;const l=e.ctx.rand()<.5?"x":"y",u=sL(c,l),h=$f(e,e.rings[a%e.rings.length],u);h?n.push({kind:"ac_row",x:h.c[0],y:h.c[1],w:u.w,d:u.d,z:t.z,h:LI,ring:h.ring,units:c,axis:l}):s+=c}return s}function J1(e){const[t,n,i,o]=Yf(e.ctx.rings[e.rings[0]]),s=Math.min(i-t,o-n)-2*Vf;return Math.max(1,Math.min(DI,Math.floor((s+yc)/(Sc+yc))))}function iL(e,t,n){const i=t.z-t.b.baseZ;if(!Fr(t.b.kind)||i<FI)return;let o=[];i>=BI?o=[o0,i0]:e.rand()<kI&&(o=[i0]);for(const s of o){const r=vo(e,t.main,{w:s,d:s});if(!r)continue;const a=s===o0?"H":"R";n.push({kind:"helipad",x:r[0],y:r[1],w:s,d:s,z:t.z,h:HI,ring:t.main,mark:a});return}}function oL(e,t,n,i){const o=Math.abs(Bi(e.rings[t.main]));if(!Fr(t.b.kind)||o<GI)return i;const s=o*(WI+e.rand()*VI),r=1+e.rand()*.6;let a=Math.sqrt(s*r),c=s/a;e.rand()<.5&&([a,c]=[c,a]);for(let l=1;l>=.5-1e-9;l-=.1){const u=vo(e,t.main,{w:a*l,d:c*l});if(!u)continue;const h=a*l,f=c*l;n.push({kind:"mech_yard",x:u[0],y:u[1],w:h,d:f,z:t.z,h:zI,ring:t.main});const p={ctx:{rings:[[[u[0]-h/2,u[1]-f/2],[u[0]+h/2,u[1]-f/2],[u[0]+h/2,u[1]+f/2],[u[0]-h/2,u[1]+f/2]]],rand:e.rand,taken:[]},rings:[0],itemRing:t.main},g=n.length,m=Math.min(i.acUnits,J1(p)),_=Ch(p,t,n,m),v=K1(p,t,n,i.towers),x=Z1(p,t,n,i.cubicles),M=_+Ch(p,t,n,i.acUnits-m);for(let b=g;b<n.length;b++)n[b].inYard=!0;return{towers:v,cubicles:x,acUnits:M}}return i}function sL(e,t){const n=e*Sc+(e-1)*yc;return t==="x"?{w:n,d:jm,aisleY:t0}:{w:jm,d:n,aisleX:t0}}function rL(e,t,n){if(!Fr(t.b.kind)||e.rand()>=.25)return;const i=1+Math.floor(e.rand()*3),o=Ec*Math.cos(wc);for(let s=0;s<i;s++){const r=2+Math.floor(e.rand()*3);for(let a=4+Math.floor(e.rand()*7);a>=2;a-=2){const c=a*Rh,l=r*o+(r-1)*$1,u=vo(e,t.main,{w:c,d:l});if(!u)continue;const h=Ec*Math.sin(wc)+.3;n.push({kind:"solar_array",x:u[0],y:u[1],w:c,d:l,z:t.z,h,ring:t.main,rows:r,modules:a});break}}}function aL(e,t,n){if(t.b.kind!=="commercial_building"||t.roofArea<200||e.rand()>=.2)return;const i=Math.abs(Bi(e.rings[t.main]))*(.2+e.rand()*.15),o=1+e.rand();for(let s=1;s>=.4;s-=.15){const r=Math.sqrt(i*o)*s,a=i/Math.sqrt(i*o)*s,c=vo(e,t.main,{w:r,d:a});if(c){n.push({kind:"green_roof",x:c[0],y:c[1],w:r,d:a,z:t.z,h:.15,ring:t.main});return}}}function cL(e){const t=Math.sin(e),n=Math.cos(e);return Math.abs(t)>=Math.abs(n)?[Math.sign(t),0]:[0,Math.sign(n)]}function lL(e,t,n){if(t.b.kind!=="commercial_building"||t.floors<4||!KI.some(r=>t.biome.includes(r))||e.rand()>=.35)return;const i=cL(t.b.facingRad),o=uL(e.rings[t.main],i),s=s0[Math.floor(e.rand()*s0.length)];for(let r=Math.min(o.span-2,XI);r>=4;r-=1){const a=o.alongX?r:o.depth,c=o.alongX?o.depth:r,l={x0:o.cx-a/2,y0:o.cy-c/2,x1:o.cx+a/2,y1:o.cy+c/2};if(!q1(e,t.main,l))continue;e.taken.push({ring:t.main,...l});const u=YI+1;n.push({kind:"billboard",x:o.cx,y:o.cy,w:a,d:c,z:t.z,h:u,ring:t.main,facing:i,colorHex:s});return}}function uL(e,t){const[n,i,o,s]=Yf(e),r=t[1]!==0,a=t[0]+t[1],c=or+$I,l=r?i:n,u=r?s:o,h=(a>0?u:l)-a*(qI+c/2),f=(r?o-n:s-i)-2*Vf;return{cx:r?(n+o)/2:h,cy:r?h:(i+s)/2,alongX:r,span:f,depth:c}}function Q1(e){return(Math.imul(Math.round(e.x*10),73856093)^Math.imul(Math.round(e.y*10),19349663)^1540483477)>>>0}function qf(e,t={}){if(!Xf(e))return null;const n=X1(e).filter(p=>p.length>=3);if(n.length===0)return null;const i=Gf(e),o={rings:n,rand:Zc(Q1(e)),taken:[]};if(e.roofShape==="stepped_crown"){const p=e.w*.55/2,g=e.d*.55/2;o.taken.push({ring:0,x0:e.x-p,y0:e.y-g,x1:e.x+p,y1:e.y+g})}const s=n.reduce((p,g)=>p+Math.abs(Bi(g)),0),r=Wf(e),a=Y1(e),c={b:e,floors:a,roofArea:s,main:JI(n),z:i,biome:t.biome??"",finish:r},l=[];lL(o,c,l),iL(o,c,l);const u={towers:tL(c),cubicles:eL(c),acUnits:nL(c,o.rand)},h=QI(o,c,l);aL(o,c,l);const f=oL(o,c,l,u),d={ctx:o,rings:[c.main]};return K1(d,c,l,f.towers),Z1(d,c,l,f.cubicles),jI(o,c,h,l),Ch({ctx:o,rings:n.map((p,g)=>g)},c,l,f.acUnits),rL(o,c,l),{rings:n,z:i,surface:r.surface,surfaceColorHex:r.colorHex,roofColorHex:e.roofColorHex,wallColorHex:e.colorHex,items:l}}const hL={low:2e3,medium:6e3,high:12e3},Aa=3,fL=.08,dL=.03,pL=.75,j1=.6,Rr=.3,mL=14473940,tM=.05,gL=.5,_L=.06,ML=.07,xL=.08,r0={deck:4173467,mark:14707260},vL=.1,SL=35,eM=.3,yL=2.5,Ie={acBody:14210508,fan:3816770,tank:15129792,tankSeam:11905936,steel:7041144,towerBody:11452362,towerStack:9413552,solarFrame:12633804,solarCell:2043740,green:6261308,greenRim:13222576,fence:12172995,cubicle:13159632,vent:5988456};function Kf(){return{positions:[],colors:[]}}function ve(e,t=1){const[n,i,o]=ho(e);return[Math.min(1,n*t),Math.min(1,i*t),Math.min(1,o*t)]}function ki(e,t,n,i,o){e.positions.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2]),e.colors.push(o[0],o[1],o[2])}function pn(e,t,n,i){for(let o=1;o+1<t.length;o++)ki(e,[t[0][0],n,t[0][1]],[t[o][0],n,t[o][1]],[t[o+1][0],n,t[o+1][1]],i)}function bn(e,t,n,i=n){const o=ee(t.x0,t.y0,t.x1,t.y1);for(let s=0;s<4;s++){const[r,a]=o[s],[c,l]=o[(s+1)%4];ki(e,[r,t.z0,a],[c,t.z0,l],[c,t.z1,l],n),ki(e,[r,t.z0,a],[c,t.z1,l],[r,t.z1,a],n)}pn(e,o,t.z1,i)}function nM(e,t,n,i){return Array.from({length:i},(o,s)=>[e+n*Math.cos(s/i*Math.PI*2),t+n*Math.sin(s/i*Math.PI*2)])}function EL(e,t,n,i,o,s){const r=nM(t[0],t[1],n,o);for(let a=0;a<o;a++){const c=r[a],l=r[(a+1)%o];ki(e,[t[0],i,t[1]],[c[0],i,c[1]],[l[0],i,l[1]],s)}}const wL=.25,ba=12,a0=.9,Zl=.4,c0=1,xi=.2;function iM(e,t=1){return ve(e.surfaceColorHex,t)}function TL(e,t){if(e.surface!=="concrete")return;const n=iM(e,pL),i=e.z+dL;for(const o of e.rings)for(const s of AL(o)){const r=BL(s,o);r.length>0&&pn(t,r,i,n)}}function AL(e){const t=e.map(l=>l[0]),n=e.map(l=>l[1]),[i,o,s,r]=[Math.min(...t),Math.max(...t),Math.min(...n),Math.max(...n)],a=fL/2,c=[];for(let l=i+Aa;l<o-1e-6;l+=Aa)c.push(ee(l-a,s-1,l+a,r+1));for(let l=s+Aa;l<r-1e-6;l+=Aa)c.push(ee(i-1,l-a,o+1,l+a));return c}function bL(e,t,n){const i=Xn(t,t.z,t.z+t.h);bn(e,i,ve(t.colorHex??n.wallColorHex),iM(n))}function RL(e,t){const n=Xn(t,t.z,t.z);pn(e,ee(n.x0,n.y0,n.x1,n.y1),t.z+_L,ve(r0.deck));const i=ve(r0.mark);for(const o of MI(t.x,t.y,t.w))pn(e,o,t.z+ML,i);for(const o of xI(t.mark??"R",t.x,t.y,t.w))pn(e,o,t.z+xL,i)}function oM(e){const t=Xn(e,e.z,e.z+e.h),n=vL;return[{...t,y1:t.y0+n},{...t,y0:t.y1-n},{...t,y0:t.y0+n,y1:t.y1-n,x1:t.x0+n},{...t,y0:t.y0+n,y1:t.y1-n,x0:t.x1-n}]}function CL(e,t){const n=ve(Ie.fence);for(const i of oM(t))bn(e,i,n,ve(Ie.fence,1.1))}function PL(e,t){const n=t.z+t.h;bn(e,Xn(t,t.z,n),ve(Ie.cubicle));const i=ve(Ie.vent),o=t.w>=t.d,s=(o?t.w:t.d)/2-.2;for(const r of[-.25,.25]){const a=o?ee(t.x-s,t.y+r-.075,t.x+s,t.y+r+.075):ee(t.x+r-.075,t.y-s,t.x+r+.075,t.y+s);pn(e,a,n+.01,i)}}function Xn(e,t,n,i=0){return{x0:e.x-e.w/2+i,y0:e.y-e.d/2+i,x1:e.x+e.w/2-i,y1:e.y+e.d/2-i,z0:t,z1:n}}function IL(e,t){const n=t.z+t.h;bn(e,Xn(t,t.z,t.z+bh,.1),ve(Ie.steel)),bn(e,Xn(t,t.z+bh,n),ve(Ie.tank));const i=t.x-t.w/2,o=t.y-t.d/2,s=ve(Ie.tankSeam);for(let r=1;r<Math.round(t.w);r++)pn(e,ee(i+r-.03,o,i+r+.03,o+t.d),n+.01,s);for(let r=1;r<Math.round(t.d);r++)pn(e,ee(i,o+r-.03,i+t.w,o+r+.03),n+.01,s)}function LL(e,t){const n=t.z+t.h-Zl;bn(e,Xn(t,t.z,n),ve(Ie.towerBody));const i=nM(t.x,t.y,a0,ba),o=ve(Ie.towerStack);for(let s=0;s<ba;s++){const r=i[s],a=i[(s+1)%ba],c=n+Zl;ki(e,[r[0],n,r[1]],[a[0],n,a[1]],[a[0],c,a[1]],o),ki(e,[r[0],n,r[1]],[a[0],c,a[1]],[r[0],c,r[1]],o)}EL(e,[t.x,t.y],a0-.05,n+Zl-.05,ba,ve(Ie.fan))}function DL(e,t){const n=t.z+t.h;bn(e,Xn(t,t.z,n),ve(Ie.acBody));const i=ve(Ie.fan),o=t.axis==="x",s=(o?t.x-t.w/2:t.y-t.d/2)+Sc/2;for(let r=0;r<(t.units??0);r++){const a=s+r*(Sc+yc);for(const c of[-.3,.3]){const l=o?[a+c,t.y]:[t.x,a+c],u=wL;pn(e,ee(l[0]-u,l[1]-u,l[0]+u,l[1]+u),n+.01,i)}}}function l0(e,t,n,i,o){const[s,r,a,c]=t;ki(e,[s,i,c],[a,i,c],[a,n,r],o),ki(e,[s,i,c],[a,n,r],[s,n,r],o)}function NL(e,t){const n=Ec*Math.cos(wc),i=Ec*Math.sin(wc),o=t.z+.3,s=t.x-t.w/2,r=ve(Ie.solarFrame),a=ve(Ie.solarCell);for(let c=0;c<(t.rows??0);c++){const l=t.y-t.d/2+c*(n+$1),u=l+n;l0(e,[s,l,s+t.w,u],o+i,o,r);for(let h=0;h<(t.modules??0);h++){const f=s+h*Rh;l0(e,[f+.03,l+.03,f+Rh-.03,u-.03],o+i+.01,o+.01,a)}}}function OL(e,t){const n=Xn(t,t.z,t.z);pn(e,ee(n.x0,n.y0,n.x1,n.y1),t.z+.1,ve(Ie.greenRim)),pn(e,ee(n.x0+.15,n.y0+.15,n.x1-.15,n.y1-.15),t.z+t.h,ve(Ie.green))}function Ra(e,t,n,i){const o=e.facing??[0,1],s=Math.abs(o[1]),r=Math.abs(o[0]),a=[e.x+s*t[0]+o[0]*n[0],e.x+s*t[1]+o[0]*n[1]],c=[e.y+r*t[0]+o[1]*n[0],e.y+r*t[1]+o[1]*n[1]];return{x0:Math.min(...a),x1:Math.max(...a),y0:Math.min(...c),y1:Math.max(...c),z0:e.z+i[0],z1:e.z+i[1]}}function sM(e){const t=e.facing??[0,1],n=t[1]!==0?e.w:e.d,i=t[1]!==0?e.d:e.w;return{facing:t,width:n,depth:i}}function UL(e,t){const{width:n,depth:i}=sM(t),o=n/2,s=i/2,r=-i/2,a=ve(Ie.steel);bn(e,Ra(t,[-o,o],[s-or,s],[c0,t.h]),ve(t.colorHex??14870768));for(const c of[-1,0,1]){const l=[c*(o-xi)-xi/2,c*(o-xi)+xi/2];bn(e,Ra(t,l,[r,r+xi],[0,t.h]),a),bn(e,Ra(t,l,[r+xi,s-or],[t.h-xi,t.h]),a),bn(e,Ra(t,l,[s-or,s-or+xi],[0,c0]),a)}}function FL(e,t,n){switch(e.kind){case"penthouse":bL(n,e,t);break;case"water_tank":IL(n,e);break;case"cooling_tower":LL(n,e);break;case"ac_row":DL(n,e);break;case"solar_array":NL(n,e);break;case"green_roof":OL(n,e);break;case"helipad":RL(n,e);break;case"mech_yard":CL(n,e);break;case"cubicle":PL(n,e);break;default:UL(n,e)}}function el(e){return Bi(e)<0?[...e].reverse():[...e]}function BL(e,t){const n=el(t);let i=[...e];for(let o=0;o<n.length&&i.length>0;o++)i=Z_(i,n[o],n[(o+1)%n.length],1);return i.length>=3?i:[]}function rM(e,t){let n=1,i=0,o=-1;for(let h=0;h<e.length;h++){const f=e[h],d=e[(h+1)%e.length],p=Math.hypot(d[0]-f[0],d[1]-f[1]);p<=o+1e-9||(o=p,n=(d[0]-f[0])/p,i=(d[1]-f[1])/p)}let s=Number.POSITIVE_INFINITY,r=Number.NEGATIVE_INFINITY,a=Number.POSITIVE_INFINITY,c=Number.NEGATIVE_INFINITY;for(const[h,f]of e){const d=h*n+f*i,p=-h*i+f*n;s=Math.min(s,d),r=Math.max(r,d),a=Math.min(a,p),c=Math.max(c,p)}const l=(s+r)/2,u=(a+c)/2;return{cx:l*n-u*i,cy:l*i+u*n,hx:Math.max(0,(r-s)/2-t),hy:Math.max(0,(c-a)/2-t),ux:n,uy:i}}function kL(e,t,n,i=Rr){if(e.z>t.z+1e-6||e.kind==="green_roof"||e.kind==="helipad")return;const o=rM(t.rings[e.ring],i),s=e.kind==="mech_yard"?oM(e):[Xn(e,0,0)];for(const r of s)n.push({poly:ee(r.x0,r.y0,r.x1,r.y1),z:t.z+tM,h:e.h,clip:o})}function aM(e,t){const n=el(e),i=n.length,o=n.map((s,r)=>{const a=n[(r+1)%i],c=Math.hypot(a[0]-s[0],a[1]-s[1])||1,l=-(a[1]-s[1])/c,u=(a[0]-s[0])/c;return{a:[s[0]+l*t,s[1]+u*t],d:[a[0]-s[0],a[1]-s[1]]}});return o.map((s,r)=>{const a=o[(r-1+i)%i],c=a.d[0]*s.d[1]-a.d[1]*s.d[0];if(Math.abs(c)<1e-12)return s.a;const l=((s.a[0]-a.a[0])*s.d[1]-(s.a[1]-a.a[1])*s.d[0])/c;return[a.a[0]+a.d[0]*l,a.a[1]+a.d[1]*l]})}function HL(e,t){const n=ve(mL),i=e.z+j1;for(const o of e.rings){const s=el(o),r=aM(s,Rr);for(let a=0;a<s.length;a++){const c=(a+1)%s.length;pn(t,[s[a],s[c],r[c],r[a]],i,n)}}}function zL(e,t){for(const n of e.rings){const i=el(n),o=aM(i,Rr),s=rM(n,Rr);for(let r=0;r<i.length;r++){const a=(r+1)%i.length;t.push({poly:[i[r],i[a],o[a],o[r]],z:e.z+tM,h:j1,clip:s})}}}function cM(e,t){for(const n of t.positions)e.positions.push(n);for(const n of t.colors)e.colors.push(n)}function GL(e,t){if(!e.inYard)return e.w*e.d;const n=t.items.find(i=>i.kind==="mech_yard");return n?n.w*n.d-1e-6*(1+t.items.indexOf(e)):e.w*e.d}function WL(e,t,n={}){const i=n.parapets??!0,o=Kf(),s=[];if(i)for(const l of e)HL(l,o),zL(l,s);const{used:r,dropped:a,keptKinds:c}=VL(e,t,o,s,i);return i&&a===0&&XL(e,t-r,o),{...o,droppedItems:a,keptKinds:c,shadows:s}}function VL(e,t,n,i,o){const s=e.flatMap(l=>l.items.map(u=>({plan:l,it:u,key:GL(u,l)})));s.sort((l,u)=>u.key-l.key);const r=new Set;let a=n.positions.length/9,c=0;for(const{plan:l,it:u}of s){const h=Kf();FL(u,l,h);const f=h.positions.length/9;if(c>0||a+f>t){c++;continue}cM(n,h),kL(u,l,i,o?Rr:0),a+=f,r.add(u.kind)}return{used:a,dropped:c,keptKinds:r}}function XL(e,t,n){let i=t;for(const o of e){const s=Kf();TL(o,s);const r=s.positions.length/9;if(r>i)break;cM(n,s),i-=r}}function YL(e){if(!e)return[];const t=[];for(const n of e.items){if(n.kind!=="helipad")continue;const i=n.z+eM;for(const o of[-1,1])for(const s of[-1,1])t.push([n.x+s*n.w/2,i,n.y+o*n.d/2])}return t}function $L(e,t=null){const n=Gf(e),i=YL(t);if(n-e.baseZ<SL&&i.length===0)return[];const o=X1(e).flat();if(o.length===0)return[];const s=c=>o.reduce((l,u)=>c(u)>c(l)?u:l),a=[s(c=>-c[0]-c[1]),s(c=>c[0]-c[1]),s(c=>-c[0]+c[1]),s(c=>c[0]+c[1])].map(c=>[c[0],n+eM,c[1]]);return e.roofShape==="stepped_crown"&&a.push([e.x,n+e.roofHeight+yL,e.y]),a.push(...i),a}const qL=2.4,u0=1,h0=.3,KL=.5,lM=4,ZL=16722458,JL=16,QL=`
uniform float uTime;
uniform float uRadius;
varying vec2 vLocal;
varying float vOn;
void main() {
  vLocal = position.xz;
  float phase = mod(uTime + ${h0.toFixed(2)}, ${qL.toFixed(2)});
  vOn = smoothstep(0.0, ${h0.toFixed(2)}, phase)
    * (1.0 - smoothstep(${u0.toFixed(2)}, ${(u0+KL).toFixed(2)}, phase));
  vec4 world = modelMatrix * instanceMatrix * vec4(position * uRadius * ${lM.toFixed(1)}, 1.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,jL=`
uniform float uIntensity;
uniform vec3 uColor;
varying vec2 vLocal;
varying float vOn;
void main() {
  float e = length(vLocal);
  float coreEdge = e * ${lM.toFixed(1)};
  float core = 1.0 - smoothstep(0.0, 1.0, coreEdge);
  float outer = max(0.0, 1.0 - e);
  float halo = 0.35 * outer * outer * outer;
  float streak = 0.5 * outer * outer * (exp(-abs(vLocal.x) * 40.0) + exp(-abs(vLocal.y) * 40.0));
  float glow = core * core + halo + streak;
  gl_FragColor = vec4(uColor * glow * uIntensity * vOn, 1.0);
}
`;function tD(e,t,n){if(e.length===0)return null;const i=new yf(1,JL);i.rotateX(-Math.PI/2);const o={uTime:{value:0},uRadius:{value:t},uIntensity:{value:n},uColor:{value:new ft(ZL)}},s=new In({uniforms:o,vertexShader:QL,fragmentShader:jL,transparent:!0,blending:cs,depthWrite:!1,fog:!1}),r=new xo(i,s,e.length),a=new Zt;return e.forEach(([c,l,u],h)=>{a.makeTranslation(c,l,u),r.setMatrixAt(h,a)}),r.instanceMatrix.needsUpdate=!0,r.frustumCulled=!1,r.renderOrder=10,r.name="aviationLights",r.userData.noOcclusion=!0,r.userData.noSeeThrough=!0,r.userData.aviationUniforms=o,r}function eD(e,t,n){const i=e.userData.aviationUniforms;i&&(i.uRadius.value=t,i.uIntensity.value=n)}function nD(e,t){const n=e.userData.aviationUniforms;n&&(n.uTime.value=t)}const iD=1,oD=1;function Ph(e){return(t,n)=>K_(e.zoningAreas,t,n)?.biome??""}function sD(e,t,n,i=!0){return{plans:e.map(s=>qf(s,{biome:t(s.x,s.y)})).filter(s=>s!==null),triangleBudget:n,parapets:i}}function rD(e,t,n){const i=tD(t.flatMap(o=>$L(o,n?qf(o,{biome:n(o.x,o.y)}):null)),iD,oD);return i?(e.add(i),e.userData.aviationLights=i,i):null}function _4(e,t,n){const i=e.userData.aviationLights;i&&eD(i,t,n)}function aD(e,t){const n=e.userData.aviationLights;n&&nD(n,t)}function Jl(e,t,n){return e.terrainCells.length>0?sn(e).evaluate(t,n).z:0}function cD(e,t,n){if(e.kind!=="road"||e.elevationMode==="viaduct")return null;const i=t.get(e.from),o=t.get(e.to);if(!i||!o||Math.hypot(o.x-i.x,o.y-i.y)<15)return null;const s=n.edges.get(e.id)?.centerline;if(!s)return null;const r=gn(s,nn(s)*.5);return{midX:r.point[0],midY:r.point[1],nx:-r.tangent[1],ny:r.tangent[0],offset:Ke[e.roadProfile]*.5+2}}function M4(e){const t=[],n=new Map(e.nodes.map(o=>[o.id,o])),i=bs(e.nodes,e.edges);for(const o of e.edges){const s=cD(o,n,i);if(!s)continue;const{midX:r,midY:a,nx:c,ny:l,offset:u}=s,h=Math.round(r+c*u),f=Math.round(a+l*u);t.push({id:`bulk_lamp_${o.id}`,kind:"lamp",x:h,y:f,z:Jl(e,h,f),rotationRad:Math.atan2(-l,-c),heightMode:"terrain"});const d=Math.round(r-c*u),p=Math.round(a-l*u);t.push({id:`bulk_vend_${o.id}`,kind:"vending",x:d,y:p,z:Jl(e,d,p),rotationRad:Math.atan2(l,c),heightMode:"terrain"});const g=Math.round(r+c*(u+2.5)),m=Math.round(a+l*(u+2.5));t.push({id:`bulk_pk_${o.id}`,kind:"pickup_weapon",x:g,y:m,z:Jl(e,g,m),rotationRad:0,heightMode:"terrain",weaponId:"pistol"})}return t}function lD(e){return[...e.objects??[]]}function uD(e){return e.kind==="road"&&e.elevationMode==="ground"}function f0(e,t,n,i,o,s){const r=n==="left"?e.sidewalkLeft:e.sidewalkRight,a=we[r]??0;if(a<=0)return;const c=nn(t),l=c-o*2;if(l<0)return;const u=Math.max(1,Math.floor(l/i)+1),h=u>1?l/(u-1):0,f=n==="left"?1:-1;for(let d=0;d<u;d++){const p=u>1?o+h*d:c/2,{point:g,tangent:m}=gn(t,p);s.push({edgeId:e.id,side:n,cx:g[0],cy:g[1],tx:m[0],ty:m[1],nx:-m[1]*f,ny:m[0]*f,curbOffset:Ke[e.roadProfile]*.5,sidewalkWidth:a,pattern:r})}}function uM(e,t,n){const i=bs(e.nodes,e.edges),o=[];for(const s of e.edges){if(!uD(s))continue;const r=i.edges.get(s.id)?.base;!r||r.length<2||(f0(s,r,"left",t,n,o),f0(s,r,"right",t,n,o))}return o}function Zf(e,t,n=0){const i=e.curbOffset+t;return{x:e.cx+e.nx*i+e.tx*n,y:e.cy+e.ny*i+e.ty*n}}const hD=2.8,fD=8,hM=.15,fM=.02,dD=.25;function pD(e){if(!Xf(e))return null;const t=e.collisionParts[0]??{x:e.x,y:e.y,w:e.w,d:e.d};return Math.min(t.w,t.d)<fD?null:{x:t.x+t.w/2-hD,y:t.y,z:Gf(e),groundZ:e.baseZ}}function mD(e,t,n,i){const o=[];for(const s of e){const r=pD(s);r&&o.push(r)}for(const s of t){const r=Zf(s,s.sidewalkWidth*dD),a=n(r.x,r.y);o.push({x:r.x,y:r.y,z:a+hM+fM,groundZ:a})}return i?o.filter(s=>s.x>=i.minX&&s.x<=i.maxX&&s.y>=i.minY&&s.y<=i.maxY):o}function gD(e,t){return(n,i)=>e(n,i)+(t.isSidewalk(n,i)?hM+fM:pM)}const Ca=6,_D=1.5,dM=9,pM=.02,Ci=20;function MD(e){const t=new Map;return e.forEach((n,i)=>{for(const o of n.collisionParts)xD(t,{building:i,x:o.x,y:o.y,hw:o.w/2,hd:o.d/2})}),t}function xD(e,t){const n=dM,i=Math.floor((t.x+t.hw+n)/Ci),o=Math.floor((t.y+t.hd+n)/Ci);for(let s=Math.floor((t.x-t.hw-n)/Ci);s<=i;s++)for(let r=Math.floor((t.y-t.hd-n)/Ci);r<=o;r++){const a=`${s},${r}`,c=e.get(a);c?c.push(t):e.set(a,[t])}}function vD(e,t,n){const i=new Set;for(const o of n){const s=Math.hypot(Math.max(0,Math.abs(e-o.x)-o.hw),Math.max(0,Math.abs(t-o.y)-o.hd));if(s<_D)return!1;s<=dM&&i.add(o.building)}return i.size>=2}function SD(e,t,n,i){const o=MD(e),s=[],r=(a,c,l)=>(!i||a>=i.minX&&a<=i.maxX&&c>=i.minY&&c<=i.maxY)&&!t.isRoad(a,c)&&!t.isSidewalk(a,c)&&vD(a,c,l);for(const[a,c]of o){const[l,u]=a.split(",").map(Number);for(let h=l*Ci+Ca/2;h<(l+1)*Ci;h+=Ca)for(let f=u*Ci+Ca/2;f<(u+1)*Ci;f+=Ca){if(!r(h,f,c))continue;const d=n(h,f);s.push({x:h,y:f,z:d+pM,groundZ:d})}}return s}const Re={x:-Math.SQRT1_2,y:-Math.SQRT1_2},on=.55,mM={dirX:Re.x,dirY:Re.y,lengthPerMeter:on};function d0(e,t,n){return(t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0])}function Jf(e){const t=[...e].sort((o,s)=>o[0]-s[0]||o[1]-s[1]);if(t.length<=2)return t;const n=[];for(const o of t){for(;n.length>=2&&d0(n[n.length-2],n[n.length-1],o)<=0;)n.pop();n.push(o)}const i=[];for(let o=t.length-1;o>=0;o--){const s=t[o];for(;i.length>=2&&d0(i[i.length-2],i[i.length-1],s)<=0;)i.pop();i.push(s)}return n.slice(0,-1).concat(i.slice(0,-1))}function p0(e,t,n=0){const i=o=>{const s=Math.max(0,o)*on;return e.map(([r,a])=>[r+Re.x*s,a+Re.y*s])};return Jf([...i(n),...i(t)])}function Br(e){const n=e.layers.reduce((i,o)=>Math.max(i,o.zBottom+o.height),0)+(e.roofHeight??0);return e.footprintPolygon&&e.footprintPolygon.length>=3?[{polygon:Jf(e.footprintPolygon),height:n}]:e.footprintShape==="rounded_barrel"?[{polygon:Ff(e.x,e.y,e.w,e.d),height:n}]:e.collisionParts.map(i=>({polygon:U_(i.x,i.y,i.w,i.d),height:n}))}function yD(e){const t=-Re.x*on,n=-Re.y*on,i=e/Math.hypot(t,1,n);return{x:t*i,y:i,z:n*i}}const fo=.06;function gM(e,t,n,i){let o=!0;const s=[0,0,0];for(let r=0;r<3;r++){const a=e[t+r*3],c=e[t+r*3+2],l=e[t+r*3+1]-n(a,c);l<i&&(o=!1),s[r]=l}return o?s:null}function _M(e,t,n,i){const o=[];for(let s=0;s+8<e.length;s+=9){const r=gM(e,s,t,n);if(r)for(let a=0;a<3;a++){const c=r[a]*on,l=e[s+a*3]+Re.x*c,u=e[s+a*3+2]+Re.y*c;o.push(l,t(l,u)+fo,u),i?.push(r[a])}}return new Float32Array(o)}const mr=.55,je=new Float64Array(8),tn=new Float64Array(8),qo=new Int32Array(8),gr=new Int32Array(16);function ED(e,t,n,i,o){return(e[i]-e[n])*(t[o]-t[n])-(t[i]-t[n])*(e[o]-e[n])}function wD(){for(let e=0;e<8;e++)qo[e]=e;for(let e=1;e<8;e++){const t=qo[e],n=je[t],i=tn[t];let o=e-1;for(;o>=0;){const s=qo[o],r=je[s];if(r<n||r===n&&tn[s]<=i)break;qo[o+1]=s,o--}qo[o+1]=t}}function m0(e,t,n,i){let o=0,s=e;for(;s!==t;){const r=qo[s];for(;o>=2&&ED(je,tn,gr[i+o-2],gr[i+o-1],r)<=0;)o--;gr[i+o++]=r,s+=n}return o}function x4(e,t,n,i,o,s,r,a,c,l=mM){const u=Math.cos(o),h=Math.sin(o),f=s*.5,d=r*.5,p=Math.max(0,a)*l.lengthPerMeter,g=Math.max(0,c)*l.lengthPerMeter,m=l.dirX*p,_=l.dirY*p,v=l.dirX*g,x=l.dirY*g,M=n+u*f-h*d,b=i+h*f+u*d,w=n+u*f+h*d,A=i+h*f-u*d,C=n-u*f+h*d,y=i-h*f-u*d,S=n-u*f-h*d,P=i-h*f+u*d;je[0]=M+m,tn[0]=b+_,je[1]=w+m,tn[1]=A+_,je[2]=C+m,tn[2]=y+_,je[3]=S+m,tn[3]=P+_,je[4]=M+v,tn[4]=b+x,je[5]=w+v,tn[5]=A+x,je[6]=C+v,tn[6]=y+x,je[7]=S+v,tn[7]=P+x,wD();const L=m0(0,8,1,0),D=m0(7,-1,-1,8);let B=0;for(let Y=0;Y<L-1;Y++){const k=gr[Y];e[B]=je[k],t[B]=tn[k],B++}for(let Y=0;Y<D-1;Y++){const k=gr[8+Y];e[B]=je[k],t[B]=tn[k],B++}const V=e[B-1],H=t[B-1];for(let Y=B;Y<8;Y++)e[Y]=V,t[Y]=H;return B}const MM=20;function xM(e,t){return(t+32768)*65536+(e+32768)}function Ih(e,t,n){let i=!1;for(let o=0,s=e.length-1;o<e.length;s=o++){const r=e[o][0],a=e[o][1],c=e[s][0],l=e[s][1];a>n!=l>n&&t<(c-r)*(n-a)/(l-a)+r&&(i=!i)}return i}function TD(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(let s=0;s<e.length;s++){const r=e[s][0],a=e[s][1];r<t&&(t=r),r>n&&(n=r),a<i&&(i=a),a>o&&(o=a)}return{poly:e,minX:t,maxX:n,minY:i,maxY:o}}function AD(e,t){const n=MM,i=TD(t),o=Math.floor(i.minX/n),s=Math.floor(i.maxX/n),r=Math.floor(i.minY/n),a=Math.floor(i.maxY/n);for(let c=r;c<=a;c++)for(let l=o;l<=s;l++){const u=xM(l,c),h=e.get(u);h?h.push(i):e.set(u,[i])}}function bD(e,t,n){return t<e.minX||t>e.maxX||n<e.minY||n>e.maxY?!1:Ih(e.poly,t,n)}function RD(e){const t=MM,n=new Map;let i=0;for(let o=0;o<e.length;o++){const s=e[o];s.length<3||(i++,AD(n,s))}return{polygonCount:i,isShadowedAt(o,s){const r=n.get(xM(Math.floor(o/t),Math.floor(s/t)));if(!r)return!1;for(let a=0;a<r.length;a++)if(bD(r[a],o,s))return!0;return!1}}}const Lh=[12597547,1997382,2051724,13849600,8072486,2899536],Dh=[15022389,16635957,2001125,4431943,16777215,16485376],CD=[2236962,12000284,1793568,870305,16361509],g0=1.8,Vo=2.2,PD=.8,ID=.8,LD=1,DD=.7,ND=4,OD=3,UD=7,_0=1.3,FD=3.1,BD=2.35,kD=.7,HD=.6,zD=3,GD=1.3,WD=.7,VD=12,M0=.5;function An(e,t,n){return F_(e,t,n,739982445,695872825,15)}function x0(e){const t=e.reduce((o,s)=>o+s[0],0)/e.length,n=e.reduce((o,s)=>o+s[1],0)/e.length,i=[];for(let o=0;o<e.length;o++){const s=e[o],r=e[(o+1)%e.length],a=Math.hypot(r[0]-s[0],r[1]-s[1]);if(a<1e-6)continue;let c=(r[1]-s[1])/a,l=-(r[0]-s[0])/a;c*((s[0]+r[0])/2-t)+l*((s[1]+r[1])/2-n)<0&&(c=-c,l=-l),i.push({a:s,b:r,nx:c,ny:l,length:a})}return i}function XD(e){return e.footprintPolygon&&e.footprintPolygon.length>=3?x0(e.footprintPolygon):e.collisionParts.flatMap(t=>x0(U_(t.x,t.y,t.w,t.d)))}function ao(e,t,n){return[e.a[0]+(e.b[0]-e.a[0])*t+e.nx*n,e.a[1]+(e.b[1]-e.a[1])*t+e.ny*n]}function Ql(e,t,n){for(let i=M0;i<=VD;i+=M0){const[o,s]=ao(e,t,i);if(n.isSidewalk(o,s))return i;if(n.isRoad(o,s))return null}return null}function YD(e,t){return Ql(e,.5,t)===null?!1:Ql(e,.25,t)!==null||Ql(e,.75,t)!==null}function $D(e,t,n,i,o){if(An(n[0],n[1],11)>=kD)return null;const s=Math.min(UD,Math.max(OD,e.length*(.4+An(n[0],n[1],13)*.3)));if(s>e.length-.4)return null;const r=s/2/e.length,a=r+(1-2*r)*(.3+An(n[0],n[1],17)*.4),[c,l]=ao(e,a,0),[u,h]=ao(e,a,_0);return o.push({x:c,y:l,angle:Math.atan2(e.ny,e.nx),width:s,depth:_0,zTop:t+FD,zBottom:t+BD,groundZ:i(u,h),color:Math.floor(An(n[0],n[1],19)*Lh.length),striped:An(n[0],n[1],23)<.5}),[a-r,a+r]}function qD(e,t,n,i,o,s){const r=(t[0]+t[1])/2,a=Math.atan2(e.ny,e.nx),[c,l]=ao(e,r,0),[u,h]=ao(e,r,PD);if(s.entrances.push({x:c,y:l,angle:a,width:g0,floorZ:n,spawnX:u,spawnY:h}),An(i[0],i[1],41)>=ID)return;const f=An(i[0],i[1],43)<.5?-1:1,d=r+f*(g0/2+DD)/e.length;if(d<=.02||d>=.98)return;const[p,g]=ao(e,d,LD);o.isRoad(p,g)||s.signs.push({x:p,y:g,angle:a,color:Math.floor(An(i[0],i[1],47)*CD.length)})}function KD(e,t,n,i,o,s){if(An(n[0],n[1],29)>=HD)return;const r=1+Math.floor(An(n[0],n[1],31)*zD),a=GD/e.length,c=t?t[1]+a*.6:.5-a*(r-1)/2,l=Math.floor(An(n[0],n[1],37)*Dh.length),u=Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0]);for(let h=0;h<r;h++){const f=c+a*h;if(f<=.05||f>=.95)break;const[d,p]=ao(e,f,WD);i.isRoad(d,p)||s.push({x:d,y:p,z:o(d,p),angle:u,color:l})}}function ZD(e,t,n){const i={awnings:[],flags:[],entrances:[],signs:[]};for(const o of e){if(o.kind!=="commercial_building")continue;const s=o.layers.find(r=>r.role==="ground");s&&XD(o).forEach((r,a)=>{if(r.length<ND||!YD(r,t))return;const c=[Math.round(o.x*4)+a*7919,Math.round(o.y*4)],l=$D(r,s.zBottom,c,n,i.awnings);l&&qD(r,l,s.zBottom,c,t,i),KD(r,l,c,t,n,i.flags)})}return i}function JD(e){const t=Math.cos(e.angle),n=Math.sin(e.angle),i=-n*(e.width/2),o=t*(e.width/2),s=e.x+t*e.depth,r=e.y+n*e.depth;return{polygon:[[e.x-i,e.y-o],[e.x+i,e.y+o],[s+i,r+o],[s-i,r-o]],height:e.zTop-e.groundZ,baseHeight:e.zBottom-e.groundZ}}const v0=.12,QD=5,Pi=4;function vM(e,t,n,i){const o=e[t],s=e[t+2],r=e[t+3],a=e[t+5],c=e[t+6],l=e[t+8],u=n-c,h=i-l,f=(a-l)*(o-c)+(c-r)*(s-l);if(Math.abs(f)<1e-12)return null;const d=1/f,p=((a-l)*u+(c-r)*h)*d;if(p<-1e-6)return null;const g=((l-s)*u+(o-c)*h)*d;if(g<-1e-6)return null;const m=1-p-g;return m<-1e-6?null:p*e[t+1]+g*e[t+4]+m*e[t+7]}function jD(e,t,n,i){return vM(e,t,n,i)!==null}function t3(e,t,n){for(let i=0;i<9;i+=3)if(e[t+i+1]-n.meshHeightAt(e[t+i],e[t+i+2])>QD)return!1;return!0}function co(e,t){return(e+32768)*65536+(t+32768)}const dn=16;function S0(e,t,n,i){const o=Math.floor(Math.min(n[i],n[i+3],n[i+6])/Pi),s=Math.floor(Math.max(n[i],n[i+3],n[i+6])/Pi),r=Math.floor(Math.min(n[i+2],n[i+5],n[i+8])/Pi),a=Math.floor(Math.max(n[i+2],n[i+5],n[i+8])/Pi);for(let c=r;c<=a;c++)for(let l=o;l<=s;l++){const u=co(l,c),h=e.get(u);h?h.push(t,i):e.set(u,[t,i])}}const e3=.65;function SM(e,t,n,i,o,s){const r=o-n,a=s-i,c=r*r+a*a;if(c<1e-8){const f=e-n,d=t-i;return{t:0,distSq:f*f+d*d}}const l=Math.max(0,Math.min(1,((e-n)*r+(t-i)*a)/c)),u=e-(n+r*l),h=t-(i+a*l);return{t:l,distSq:u*u+h*h}}function n3(e,t,n,i,o,s){return SM(e,t,n,i,o,s).distSq}function y0(e,t,n,i,o=1/0){const s=t.get(co(Math.floor(n/Pi),Math.floor(i/Pi)));if(!s)return null;let r=null;for(let a=0;a<s.length;a+=2){const c=vM(e[s[a]],s[a+1],n,i);c!==null&&c<=o&&(r===null||c>r)&&(r=c)}return r}function yM(e,t,n,i,o,s){const r=Math.floor(t/dn),a=Math.floor(n/dn),c=Math.floor(i/dn),l=Math.floor(o/dn);for(let u=c;u<=l;u++)for(let h=r;h<=a;h++){const f=co(h,u),d=e.get(f);d?d.push(s):e.set(f,[s])}}function i3(e){if(e.length===0)return null;const t=new Map;for(const n of e){const i=n.w*.5+2,o=n.d*.5+2;yM(t,n.x-i,n.x+i,n.y-o,n.y+o,n)}return t}function E0(e){if(e.length===0)return null;const t=new Map;for(const n of e){const i=Math.min(n.x0,n.x1)-2,o=Math.max(n.x0,n.x1)+2,s=Math.min(n.y0,n.y1)-2,r=Math.max(n.y0,n.y1)+2;yM(t,i,o,s,r,n)}return t}function o3(e,t,n,i,o){if(!e)return!1;for(const s of e)if(i>=s.zBottom-.5&&i<s.zTop&&Math.abs(t-s.x)<s.w*.5+o&&Math.abs(n-s.y)<s.d*.5+o)return!0;return!1}function s3(e,t,n,i,o){if(!e)return!1;for(const s of e)if(i>=s.zBottom-.5&&i<s.zTop-.15&&n3(t,n,s.x0,s.y0,s.x1,s.y1)<o)return!0;return!1}function r3(e,t,n,i,o){if(!e)return!1;for(const s of e){const{t:r,distSq:a}=SM(t,n,s.x0,s.y0,s.x1,s.y1);if(a>=o)continue;const c=s.zBottom+((s.zBottom1??s.zBottom)-s.zBottom)*r,l=s.zTop+((s.zTop1??s.zTop)-s.zTop)*r;if(i>=c-.5&&l>i+e3)return!0}return!1}function a3(e,t,n,i,o){if(!e)return[];const s=Math.floor(t/dn),r=Math.floor(n/dn),a=Math.floor(i/dn),c=Math.floor(o/dn),l=new Set;for(let u=a;u<=c;u++)for(let h=s;h<=r;h++){const f=e.get(co(h,u));if(f)for(const d of f)l.add(d)}return Array.from(l)}function jl(e,t,n=[],i=[],o,s=[]){const r=new Map,a=new Map;for(let f=0;f<e.length;f++){const d=e[f];for(let p=0;p+9<=d.length;p+=9)t3(d,p,t)?S0(r,f,d,p):S0(a,f,d,p)}const c=i3(i),l=E0(n),u=E0(s),h=(f,d)=>{const p=y0(e,r,f,d),g=o?o(f,d):null;return p===null?g:g===null?p:Math.max(p,g)};return{viaductBarriers:n,viaductPillars:i,retainingWalls:s,heightAt(f,d){return h(f,d)},heightAtForZ(f,d,p){const g=h(f,d),m=y0(e,a,f,d,p+1.5);return m!==null&&(g===null||m>g)?m:g},isViaductBlocked(f,d,p,g){if(!c&&!l)return!1;const m=co(Math.floor(f/dn),Math.floor(d/dn));if(c&&o3(c.get(m),f,d,p,g))return!0;if(l){const _=g+.18;if(s3(l.get(m),f,d,p,_*_))return!0}return!1},isRetainingWallBlocked(f,d,p,g){if(!u)return!1;const m=co(Math.floor(f/dn),Math.floor(d/dn)),_=g+.15;return r3(u.get(m),f,d,p,_*_)},getRetainingWallsNear(f,d,p,g){return a3(u,f,d,p,g)},contains(f,d){const p=r.get(co(Math.floor(f/Pi),Math.floor(d/Pi)));if(!p)return!1;for(let g=0;g<p.length;g+=2)if(jD(e[p[g]],p[g+1],f,d))return!0;return!1}}}const w0=new WeakMap;function c3(e){return EM(e).index}function nl(e){return EM(e).surfaces}function EM(e){const t=w0.get(e);if(t&&t.terrainCells===e.terrainCells&&t.chunksX===e.spec.chunksX&&t.nodes===e.nodes&&t.edges===e.edges&&t.tileRoles===e.tileRoles)return t;const n=sn(e),i=b1(e.nodes,e.edges,e.terrainCells,e.spec.chunksX,n),o=e.tileRoles,r=typeof e.spec.chunksY=="number"&&typeof e.spec.seed=="number"?hI(e):null,a=r||o?(d,p)=>{const g=Math.floor(d/se),m=Math.floor(p/se);if(r){const v=r[m]?.[g];return v!=="plaza"&&v!=="park"?null:n.meshHeightAt(d,p)+v0}const _=o?.[`${g},${m}`];return _!=="plaza"&&_!=="park"?null:n.meshHeightAt(d,p)+v0}:void 0,c=jl([i.layer1RoadVertices,i.layer1SidewalkVertices],n,i.viaductBarriers,i.viaductPillars,a,i.retainingWalls),l=jl([i.layer1RoadVertices],n),u=jl([i.layer1SidewalkVertices],n),h={isRoad:(d,p)=>(l.contains?.(d,p)??!1)&&!(u.contains?.(d,p)??!1),isSidewalk:(d,p)=>u.contains?.(d,p)??!1},f={terrainCells:e.terrainCells,chunksX:e.spec.chunksX,nodes:e.nodes,edges:e.edges,tileRoles:e.tileRoles,index:c,surfaces:h};return w0.set(e,f),f}function wM(e){const t=e.terrainCells.length>0?sn(e):void 0,n=e.terrainCells.length>0?c3(e):null;return(i,o)=>{const s=t?t.meshHeightAt(i,o):0,r=n?.heightAt(i,o)??null;return r!==null&&r>s?r:s}}const l3={awnings:[],flags:[],entrances:[],signs:[]},T0=new WeakMap;function TM(e){if(e.terrainCells.length===0)return l3;const t=T0.get(e);if(t)return t;const{buildings:n}=Ur(e,{includeVisualDetails:!1}),i=ZD(n,nl(e),wM(e));return T0.set(e,i),i}const u3={noon:0,dusk:.8,night:1};function h3(e){return Kc(e,u3)}const f3={noon:1,dusk:.55,night:.22};function d3(e){return Kc(e,f3)}const p3=3.4,A0=2.5,m3=.55,Za=[1,.82,.52],g3=1.6;function Pa(e){return Number.isInteger(e)?`${e}.0`:`${e}`}const _3=`
vec3 winCell = floor(vec3(wp.x / ${Pa(A0)}, wp.z / ${Pa(A0)}, wp.y / ${Pa(p3)}));
float winHash = fract(sin(winCell.x * 12.9898 + winCell.y * 78.233 + winCell.z * 37.719) * 43758.5453);
float windowLit = step(winHash, ${Pa(m3)});
`,M3=3,x3=1,v3=4,tu=.2,S3=[.5,.42,.28],AM=1.2,y3=2.2,E3=.8,b0=.05,bM=.05;function w3(e){const t=e.length;if(t<3)return[];let n=0;for(let o=0;o<t;o++){const s=e[o],r=e[(o+1)%t];n+=s[0]*r[1]-r[0]*s[1]}const i=n>0?1:-1;return e.map((o,s)=>{const r=e[(s+1)%t],a=Math.hypot(r[0]-o[0],r[1]-o[1]),c=a>0?(r[0]-o[0])/a:0,l=a>0?(r[1]-o[1])/a:0;return{ax:o[0],ay:o[1],dx:c,dy:l,nx:l*i,ny:-c*i,len:a}})}function T3(e,t,n,i){if(e.len<=0)return;const o=Math.max(1,Math.round(e.len/t.spacing));for(let s=0;s<o;s++){const r=(s+.5)/o*e.len,a=e.ax+e.dx*r+e.nx*t.offset,c=e.ay+e.dy*r+e.ny*t.offset;i.push({...Cr(a,c,n(a,c)+bM,t.radius,t.rgb),group:t.group})}}const A3=[Za[0]*tu,Za[1]*tu,Za[2]*tu];function b3(e,t){const n={radius:M3,offset:x3,spacing:v3,rgb:A3,group:"spill"},i=[];for(const o of w3(e))T3(o,n,t,i);return i}function RM(e,t,n,i,o,s){const r=Math.cos(n),a=Math.sin(n),c=-a,l=r,u=s+bM,h=b0,f=b0+o,d=i/2,p=Math.min(E3,i/4),g=[-d,-d+p,d-p,d],m=(v,x)=>[e+c*v+r*x,t+l*v+a*x,u];return[[0,1,0,0],[1,1,0,0],[1,0,0,0]].map((v,x)=>({corners:[m(g[x],h),m(g[x+1],h),m(g[x+1],f),m(g[x],f)],rgb:S3,pool:!1,cornerScale:v,group:"shop"}))}function R3(e){return RM(e.x,e.y,e.angle,e.width,e.depth+AM,e.groundZ)}function C3(e,t){return RM(e.x,e.y,e.angle,e.width+AM,y3,t)}const P3=5,R0=1.5,CM=.06,I3=[1,.78,.45],L3=5.5,D3=2.6,PM=.04;function N3(e){return[(e>>16&255)/255,(e>>8&255)/255,(e&255)/255]}function O3(e){const t=[e>>16&255,e>>8&255,e&255].map(i=>i/255),n=Math.max(.001,...t);return t.map(i=>Math.min(1,.25+i/n*.75))}function Cr(e,t,n,i,o){return{corners:[[e-i,t-i,n],[e+i,t-i,n],[e+i,t+i,n],[e-i,t+i,n]],rgb:o,pool:!0}}function U3(e,t){const n=e.x+Math.cos(e.rotationRad)*R0,i=e.y+Math.sin(e.rotationRad)*R0;return Cr(n,i,t(n,i)+CM,P3,I3)}function F3(e,t){const n=e.angleRad??0,i=Math.cos(n),o=Math.sin(n),s=e.width/2,r=e.depth/2+PM,a=N3(e.colorHex),c=e.zBottom,l=e.zBottom+e.height,u=[];for(const f of[1,-1]){const d=e.x-o*r*f,p=e.y+i*r*f,g=[d-i*s*f,p-o*s*f,c],m=[d+i*s*f,p+o*s*f,c];u.push({corners:[g,m,[m[0],m[1],l],[g[0],g[1],l]],rgb:a,pool:!1})}const h=t(e.x,e.y)+CM;return u.push(Cr(e.x,e.y,h,L3,a)),u.push(Cr(e.x,e.y,h,D3,a)),u}const B3=1;function k3(e){const{facing:t,width:n,depth:i}=sM(e),o=n/2,s=i/2+PM,r=-t[1],a=t[0],c=e.x+t[0]*s,l=e.y+t[1]*s,u=e.z+B3,h=e.z+e.h,f=[c-r*o,l-a*o,u],d=[c+r*o,l+a*o,u];return{corners:[f,d,[d[0],d[1],h],[f[0],f[1],h]],rgb:O3(e.colorHex??14870768),pool:!1}}const IM=1.4,LM=16,DM=12,Nh=5,NM=3.5,v4=[1,.96,.85],S4=[1,.12,.1],y4=1.35,E4=1.25,Oh=.25,w4=90;function H3(e,t){return Ln(.68,.94,t)/(1+.035*e*e)*Ln(1.2,2.2,e)}function z3(e,t){return Ln(.55,.9,-t)/(1+.25*e*e)*Ln(1,1.6,e)}function OM(e,t){return Ln(1,1-Oh,e)*Ln(1,1-Oh,Math.abs(t*2-1))}function T4(e,t){const n=e*LM,i=(t*2-1)*DM,o=Math.hypot(n,i);return o<1e-6?0:H3(o,n/o)*OM(e,t)}function A4(e,t){const n=e*Nh,i=(t*2-1)*NM,o=Math.hypot(n,i);return o<1e-6?0:z3(o,-n/o)*OM(e,t)}function b4(e,t,n=1,i=1,o=0){const s=Math.cos(e.angle),r=Math.sin(e.angle),a=LM*n,c=e.length/2-IM+a/2;return t.x=e.x+s*c-r*o,t.y=e.y+r*c+s*o,t.heading=e.angle,t.length=a,t.width=DM*2*i,t}function R4(e,t){const n=Math.cos(e.angle),i=Math.sin(e.angle),o=e.length/2-IM+Nh/2;return t.x=e.x-n*o,t.y=e.y-i*o,t.heading=e.angle+Math.PI,t.length=Nh,t.width=NM*2,t}const G3=10,W3=6,V3=8;function il(e,t,n,i){const o=(e*2-1)*n,s=(t*2-1)*n,r=Math.hypot(o,s),a=r/n,c=Ln(1,1-Oh,a);return r<1e-6?i(0,1)*c:i(r,o/r)*c}function C4(e,t){return il(e,t,G3,(n,i)=>Ln(.8,.97,Math.abs(i))/(1+.03*n*n)*Ln(.6,1.4,n))}function P4(e,t){return il(e,t,W3,n=>Ln(.3,.9,n)/(1+.08*n*n))}function I4(e,t){return il(e,t,V3,n=>1/(1+.05*n*n))}const UM=5,C0=1,X3=2.5,P0=.5,I0=.55;function Y3(e,t){return il(e,t,UM,n=>1/(1+.15*n*n))}const $3=4,L4=6,L0=4.5,D4=40;function N4(e,t){return e>=$3&&t>.001}function O4(e,t){return t.x=L0*Math.sin(e*.53)*Math.cos(e*.21),t.y=L0*Math.sin(e*.37+1.3),t}const q3=30,D0=12,K3=15,Z3=.5,J3=1.5,Q3=5.6,j3=5.6,tN=14,N0=.18,Tc=1.8,O0=.1,Ac=.7,Qf=.3,eN=.15,U0=10,nN=1.15,iN=[.55,.5,.4],oN=.07,sN=[1,.92,.78];function F0(e,t,n,i,o){const s=n==="left"?e.sidewalkLeft:e.sidewalkRight;if((we[s]??0)<J3)return;const r=nn(t),a=Ke[e.roadProfile],c=a*.5+Z3,l=a>=tN?j3:Q3,u=n==="left"?1:-1,h=D0+(n==="right"?K3:0);for(let f=h;f<=r-D0+1e-9;f+=q3){const{point:d,tangent:p}=gn(t,f),g=-p[1]*u,m=p[0]*u,_=d[0]+g*c,v=d[1]+m*c;o.push({edgeId:e.id,side:n,along:f,x:_,y:v,z:i(_,v),angle:Math.atan2(-m,-g),height:l,headX:_-g*Tc,headY:v-m*Tc})}}function rN(e,t){const n=bs(e.nodes,e.edges),i=(e.objects??[]).filter(r=>r.kind==="lamp"),o=U0*U0,s=[];for(const r of e.edges){if(r.kind!=="road"||r.elevationMode!=="ground")continue;const a=n.edges.get(r.id)?.base;!a||a.length<2||(F0(r,a,"left",t,s),F0(r,a,"right",t,s))}return s.filter(r=>i.every(a=>(a.x-r.x)**2+(a.y-r.y)**2>o))}function _r(e,t,n,i,o){const s=Math.cos(n)*(i/2),r=Math.sin(n)*(i/2),a=-Math.sin(n)*(o/2),c=Math.cos(n)*(o/2);return[[e-s-a,t-r-c],[e+s-a,t+r-c],[e+s+a,t+r+c],[e-s+a,t-r+c]]}function FM(e){const t=e.height,n=Tc+Ac/2,i=Math.cos(e.angle),o=Math.sin(e.angle);return[{polygon:_r(e.x,e.y,e.angle,N0,N0),z0:0,z1:t,kind:"pole"},{polygon:_r(e.x+i*n/2,e.y+o*n/2,e.angle,n,O0),z0:t-O0,z1:t,kind:"arm"},{polygon:_r(e.headX,e.headY,e.angle,Ac,Qf),z0:t-eN,z1:t+.02,kind:"luminaire"}]}function aN(e){const[t,n,i]=FM(e),o=Tc+Ac/2,s=Math.cos(e.angle),r=Math.sin(e.angle),a=_r(e.x+s*o/2,e.y+r*o/2,e.angle,o,Qf);return[{polygon:t.polygon,height:t.z1},{polygon:a,baseHeight:i.z0,height:n.z1}]}function cN(e,t){const n=Cr(e.headX,e.headY,t(e.headX,e.headY)+oN,e.height*nN,iN),i=e.z+e.height+.03,o=_r(e.headX,e.headY,e.angle,Ac*.9,Qf*.8),s={corners:[[o[0][0],o[0][1],i],[o[1][0],o[1][1],i],[o[2][0],o[2][1],i],[o[3][0],o[3][1],i]],rgb:sN,pool:!1};return[n,s]}const Hn=20;function BM(e,t){return(t+32768)*65536+(e+32768)}function lN(e,t,n,i,o){const s=i-t,r=o-n;let a=0,c=1;for(let l=0;l<e.length;l++){const u=e[l],h=e[(l+1)%e.length],f=h[0]-u[0],d=h[1]-u[1],p=f*(n-u[1])-d*(t-u[0]),g=f*r-d*s;if(g===0){if(p<0)return!1}else g>0?a=Math.max(a,-p/g):c=Math.min(c,-p/g);if(a>c)return!1}return!0}function uN(e,t){let n=Number.POSITIVE_INFINITY,i=Number.NEGATIVE_INFINITY,o=Number.POSITIVE_INFINITY,s=Number.NEGATIVE_INFINITY;for(const[r,a]of t.poly)n=Math.min(n,r),i=Math.max(i,r),o=Math.min(o,a),s=Math.max(s,a);for(let r=Math.floor(o/Hn);r<=Math.floor(s/Hn);r++)for(let a=Math.floor(n/Hn);a<=Math.floor(i/Hn);a++){const c=BM(a,r),l=e.get(c);l?l.push(t):e.set(c,[t])}}const $e=new Float64Array(6);function B0(e,t,n,i){if(t===0){$e[i]=Number.POSITIVE_INFINITY,$e[i+1]=Number.POSITIVE_INFINITY,$e[i+2]=0;return}const o=t>0?n+1:n;$e[i]=(o*Hn-e)/t,$e[i+1]=Hn/Math.abs(t),$e[i+2]=Math.sign(t)}function hN(e,t,n,i,o){let s=Math.floor(e/Hn),r=Math.floor(t/Hn);const a=Math.abs(Math.floor(n/Hn)-s)+Math.abs(Math.floor(i/Hn)-r);B0(e,n-e,s,0),B0(t,i-t,r,3);for(let c=0;c<=a;c++){if(o(s,r))return!0;$e[0]<$e[3]?($e[0]+=$e[1],s+=$e[2]):($e[3]+=$e[4],r+=$e[5])}return!1}function fN(e,t){const n=new Map;let i=0,o=0;for(const h of e){const f=Jf(h.polygon);if(f.length<3||h.height<=0)continue;const d={poly:f,base:Math.max(0,h.baseHeight??0),top:h.height,stamp:-1};uN(n,d),i=Math.max(i,d.top),o++}let s=0,r=0,a=0,c=0,l=0;const u=(h,f)=>{const d=n.get(BM(h,f));if(!d)return!1;for(const p of d)if(p.stamp!==s&&(p.stamp=s,lN(p.poly,r-c*p.base,a-l*p.base,r-c*p.top,a-l*p.top)))return!0;return!1};return{polygonCount:o,isShadowedAt(h,f){return t.strength<=0||o===0?!1:(s++,r=h,a=f,c=t.dirX*t.lengthPerMeter,l=t.dirY*t.lengthPerMeter,hN(h,f,h-c*i,f-l*i,u))}}}function dN(e,t,n){const i=[];for(let o=0;o+8<e.length;o+=9){const s=gM(e,o,t,n);if(!s)continue;const r=s[0]+s[1]+s[2],a=[[e[o],e[o+2]],[e[o+3],e[o+5]],[e[o+6],e[o+8]]];i.push({polygon:a,height:r/3,baseHeight:r/3})}return i}const pN=1,mN=.3,gN=.6,_N=.9,MN=2,xN=1,vN=.15,SN=.012,yN=1.8,k0=3;function EN(e,t){const n=[];let i=[],o="",s={x:Number.NaN,y:Number.NaN};for(const r of e){const a=`${r.edgeId}:${r.side}`,c=Zf(r,r.sidewalkWidth/2),l=r.sidewalkWidth>=MN&&t.isSidewalk(c.x,c.y),u=Math.hypot(c.x-s.x,c.y-s.y),h=Number.isNaN(u)||u>yN;(a!==o||!l||h)&&(i.length>=k0&&n.push(i),i=[],o=a),l&&i.push(r),s=c}return i.length>=k0&&n.push(i),n}function wN(e,t,n){const i=e.map(o=>Zf(o,o.sidewalkWidth/2));for(let o=0;o<e.length;o++){const s=e[o],r=i[o],a=i[o+1]??i[o-1],c=Math.hypot(a.x-r.x,a.y-r.y),l=o===0||o===e.length-1,u=Math.atan2(s.ty,s.tx),h=l?gN:c+.02,f=l?_N:mN,d=Math.cos(u)*(h/2),p=Math.sin(u)*(h/2),g=-Math.sin(u)*(f/2),m=Math.cos(u)*(f/2),_=vN+SN;n.push({kind:l?"dot":"line",x:r.x,y:r.y,z:t(r.x,r.y)+_,zCorners:[t(r.x-d-g,r.y-p-m)+_,t(r.x+d-g,r.y+p-m)+_,t(r.x+d+g,r.y+p+m)+_,t(r.x-d+g,r.y-p+m)+_],angle:u,length:h,width:f})}}function TN(e,t,n){const i=[],o=uM(e,pN,xN);for(const s of EN(o,t))wN(s,n,i);return i}const jf=62,Pr=80,H0=.35,kM=.7,HM=3,AN=5,bN=2,RN=30,CN=34,zM=2;function GM(e,t){const n=Math.max(2,e.cycleSec);return((t-e.phaseOffsetSec)%n+n)%n}function z0(e){return Math.abs(Math.cos(e))>=Math.abs(Math.sin(e))}function WM(e,t){const n=Math.max(2,e.cycleSec);if(e.isScramble){const o=zM*(n/Pr);return z0(t)?[0,n*H0-o]:[n*H0,n*kM-o]}const i=n/jf;return z0(t)?[bN*i,RN*i]:[CN*i,n]}function PN(e,t,n){const i=GM(e,t),[o,s]=WM(e,n);return i<o||i>=s?"red":i>=s-Math.min(HM,(s-o)/3)?"yellow":"green"}function IN(e,t){const n=Math.max(2,e.cycleSec);if(e.isScramble){const s=zM*(n/Pr);return[n*kM,n-s]}const[i,o]=WM(e,t+Math.PI/2);return[i,o-Math.min(HM,(o-i)/3)]}function Ja(e,t,n){const i=GM(e,t),[o,s]=IN(e,n);return i<o||i>=s?"stop":i>=s-Math.min(AN,(s-o)/2)?"blink":"walk"}function U4(e,t){return e.isScramble?Ja(e,t,0)==="walk"?"scramble":"none":Ja(e,t,Math.PI/2)==="walk"?"piyo":Ja(e,t,0)==="walk"?"kakko":"none"}const LN=5.6,G0=5.3,Uh=5,DN=2,NN=6,VM=2.45,XM=2.95;function W0(e,t,n,i,o){const[s,r]=n.dir,a=-r*i,c=s*i,l=i===1?n.sidewalkPlus:n.sidewalkMinus,u=n.halfWidth+l*.5,h=n.mouth[0]+a*u,f=n.mouth[1]+c*u,d=Math.min(NN,Math.max(DN,n.halfWidth*.6+l*.5)),p=Math.atan2(r,s);return{nodeId:e,timing:t,x:h,y:f,z:o(h,f),armAngle:Math.atan2(-c,-a),armLength:d,headX:h-a*d,headY:f-c*d,facing:p,vehicleHeading:p+Math.PI,roadHeading:p}}function ON(e,t,n,i,o,s){e.push(W0(t,n,i,1,s));const r=o.get(i.edgeId)?.roadProfile;r&&J_.has(r)&&i.sidewalkMinus>0&&e.push(W0(t,n,i,-1,s))}function UN(e,t,n){const i=bs(e,t),o=new Map(t.map(r=>[r.id,r])),s=[];for(const r of l1(e,t)){const a=i.nodes.get(r.nodeId);if(!a)continue;const c={cycleSec:r.isScramble?Pr:jf,phaseOffsetSec:r.phaseOffsetSec,isScramble:r.isScramble};for(const l of a.arms)ON(s,r.nodeId,c,l,o,n)}return s}const F4=.7,FN=1.5;function BN(e,t){const n=t.toX-e.x,i=t.toY-e.y,o=Math.hypot(n,i)||1,s=-i/o*t.halfThick,r=n/o*t.halfThick;return{polygon:[[e.x+s,e.y+r],[t.toX+s,t.toY+r],[t.toX-s,t.toY-r],[e.x-s,e.y-r]],height:e.zTop-e.zBottom,baseHeight:Math.max(0,t.zBottom-e.zBottom)}}function td(e){const t=[];for(const n of e){const i=n.zTop-n.zBottom;if(i<=0)continue;n.beam&&t.push(BN(n,n.beam));const o=n.w/2,s=n.d/2;t.push({polygon:[[n.x-o,n.y-s],[n.x+o,n.y-s],[n.x+o,n.y+s],[n.x-o,n.y+s]],height:i})}return t}const YM=20;function Fh(e,t){return(t+32768)*65536+(e+32768)}function kN(e,t){const n=t.poly.map(s=>s[0]),i=t.poly.map(s=>s[1]),o=YM;for(let s=Math.floor(Math.min(...i)/o);s<=Math.floor(Math.max(...i)/o);s++)for(let r=Math.floor(Math.min(...n)/o);r<=Math.floor(Math.max(...n)/o);r++){const a=Fh(r,s),c=e.get(a);c?c.push(t):e.set(a,[t])}}function $M(e){const t=new Map;let n=0;for(const o of e)for(let s=0;s+1<o.left.length;s++){const r=o.left[s],a=o.left[s+1],c=o.right[s],l=o.right[s+1];kN(t,{poly:[[r[0],r[1]],[a[0],a[1]],[l[0],l[1]],[c[0],c[1]]],zMin:Math.min(r[2],a[2],c[2],l[2])}),n++}const i=YM;return{segmentCount:n,isUnderDeckAt(o,s,r){const a=t.get(Fh(Math.floor(o/i),Math.floor(s/i)));if(!a)return!1;for(let c=0;c<a.length;c++){const l=a[c];if(r<l.zMin-FN&&Ih(l.poly,o,s))return!0}return!1},deckAbove(o,s,r){const a=t.get(Fh(Math.floor(o/i),Math.floor(s/i)));if(!a)return null;let c=null;for(let l=0;l<a.length;l++){const u=a[l];u.zMin-Vn<r-qM||c!==null&&u.zMin>=c||Ih(u.poly,o,s)&&(c=u.zMin)}return c}}}const qM=.05,HN=.3,zN=mr;function GN(e,t,n,i){const o=e.deckAbove(t,n,i);if(o===null)return!1;const s=Math.max(0,o-Vn-i),r=s*on+HN;return e.deckAbove(t-Re.x*r,n-Re.y*r,i+s-qM)!==null}function WN(e,t){const n=new Float32Array(e.length);for(let i=0;i+2<e.length;i+=3){const o=GN(t,e[i],e[i+2],e[i+1])?zN:1;n[i]=o,n[i+1]=o,n[i+2]=o}return n}const VN=10,V0=6,XN=.25,YN=.85,$N=.25,qN=.45,X0=.06,KN=.1,ZN=.35,JN=.5,Ia=.3,QN=2;function jN(e,t){const n=e.normal,i=t.dirX*n[0]+t.dirY*n[1],o=t.dirX-2*i*n[0],s=t.dirY-2*i*n[1],r=e.z0*t.lengthPerMeter,a=e.z1*t.lengthPerMeter,[c,l]=e.wall;return[[c[0]+o*r,c[1]+s*r],[l[0]+o*r,l[1]+s*r],[l[0]+o*a,l[1]+s*a],[c[0]+o*a,c[1]+s*a]]}function tO(e){return e.kind==="office_building"||Y1(e)>=VN}function eO(e){let t=Math.imul(Math.round(e.x*10),73856093)^Math.imul(Math.round(e.y*10),19349663)|0;t=Math.imul(t^t>>>15,2246822519),t^=t>>>13;const n=(t>>>0)/4294967296;return X0+(KN-X0)*n}function nO(e){const t=[];for(const n of e.layers){if(n.role!=="ground"&&n.role!=="lower"&&n.role!=="mid")continue;const i=Math.max(1,n.repeatY),o=n.height/i;for(let s=0;s<i&&t.length<V0;s++){const r=n.zBottom-e.baseZ+s*o;t.push([r+o*XN,r+o*YN])}}return t.sort((n,i)=>n[0]-i[0]).slice(0,V0)}function iO(e){let t=0,n=0;for(const i of e)t+=i[0],n+=i[1];return[t/e.length,n/e.length]}function oO(e,t,n){const i=t[0]-e[0],o=t[1]-e[1],s=Math.hypot(i,o);if(s<1e-6)return null;let r=o/s,a=-i/s;return r*((e[0]+t[0])/2-n[0])+a*((e[1]+t[1])/2-n[1])<0&&(r=-r,a=-a),[r,a]}function sO(e,t){return t<=1?1:1-(1-JN)*e/(t-1)}function rO(e,t,n,i,o,s){const r=Math.hypot(t[0]-e[0],t[1]-e[1]);if(r<QN)return;const a=(t[0]-e[0])/r,c=(t[1]-e[1])/r,l=[e[0]+a*Ia,e[1]+c*Ia],u=[t[0]-a*Ia,t[1]-c*Ia];for(let h=0;h<i.length;h++){const[f,d]=i[h],p=o*sO(h,i.length);s.push({wall:[l,u],z0:f,z1:d,normal:[n[0],n[1]],opacity:p,farOpacity:p*ZN})}}function aO(e){if(!tO(e))return[];const t=nO(e);if(t.length===0)return[];const n=eO(e),i=[];for(const o of Br(e)){const s=o.polygon,r=iO(s);for(let a=0;a<s.length;a++){const c=s[a],l=s[(a+1)%s.length],u=oO(c,l,r);u&&rO(c,l,u,t,n,i)}}return i}const cO=62,bc=2.5,lO=12,Y0=6,uO=18,so=Object.freeze({dirX:Re.x,dirY:Re.y,lengthPerMeter:on,strength:1});function hO(e,t){const n=(e-12)*Math.PI/12;t.dirX=Math.sin(n),t.dirY=-Math.cos(n);const i=(e-Y0)/(uO-Y0),o=i>0&&i<1?cO*Math.sin(Math.PI*i):0,s=Math.tan(o*Math.PI/180);return t.lengthPerMeter=s>1/bc?1/s:bc,t.strength=Ln(0,lO,o),t}function fO(e,t,n){const i=-e.dirX*e.lengthPerMeter,o=-e.dirY*e.lengthPerMeter,s=t/Math.hypot(i,1,o);return n.x=i*s,n.y=s,n.z=o*s,n}function Rs(e,t,n,i){if(e.userData[t])return;e.userData[t]=!0;const o=e.onBeforeCompile.bind(e),s=e.customProgramCacheKey.bind(e);e.onBeforeCompile=(r,a)=>{o(r,a),i(r)},e.customProgramCacheKey=()=>`${s()}|${n}`,e.needsUpdate=!0}const Jo={uShadowDelta:{value:new Et(0,0)},uSunDir:{value:new Et(so.dirX,so.dirY)},uSunLength:{value:so.lengthPerMeter},uSunStrength:{value:so.strength}},Qo={...so},KM=[];function ZM(){return Jo}function dO(){return Qo}function JM(e){const t=Qo.strength;e.material.opacity=e.opacity*t,e.alphaTest>0&&(e.material.alphaTest=e.alphaTest*t),e.material.visible=t>.001}function pO(e){Qo.dirX=e.dirX,Qo.dirY=e.dirY,Qo.lengthPerMeter=e.lengthPerMeter,Qo.strength=e.strength,Jo.uShadowDelta.value.set(e.dirX*e.lengthPerMeter-Re.x*on,e.dirY*e.lengthPerMeter-Re.y*on),Jo.uSunDir.value.set(e.dirX,e.dirY),Jo.uSunLength.value=e.lengthPerMeter,Jo.uSunStrength.value=e.strength;for(const t of KM)JM(t)}const eu="#include <common>",Rc="#include <project_vertex>",mO=`attribute float shadowH;
uniform vec2 uShadowDelta;
`,gO=`attribute float shadowH;
attribute vec2 shadowSlope;
uniform vec2 uShadowDelta;
`,_O=`${Rc}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, 0.0, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`,MO=`${Rc}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, dot(shadowSlope, uShadowDelta) * shadowH, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`;function QM(e,t=!1){if(e.userData.sunShadowAttached)return;const n=t?gO:mO,i=t?MO:_O;Rs(e,"sunShadowAttached",t?"sunShadowSlope":"sunShadow",o=>{o.vertexShader.includes(Rc)&&(o.uniforms.uShadowDelta=Jo.uShadowDelta,o.vertexShader=o.vertexShader.includes(eu)?o.vertexShader.replace(eu,`${eu}
${n}`):n+o.vertexShader,o.vertexShader=o.vertexShader.replace(Rc,i))}),jM(e)}function jM(e){const t={material:e,opacity:e.opacity,alphaTest:e.alphaTest};KM.push(t),JM(t)}const xO=16771266,vO=fo+.02,SO=3;let $s=null;const yO=`attribute vec3 glare;
uniform vec2 uSunDir;
uniform float uSunLength;
uniform float uSunStrength;
varying float vGlareFacing;
`,EO=`#include <begin_vertex>
vec2 glareR = reflect(uSunDir, glare.yz);
transformed.xz += glareR * glare.x * uSunLength;
vGlareFacing = smoothstep(${$N.toFixed(2)}, ${qN.toFixed(2)}, -dot(uSunDir, glare.yz)) * uSunStrength;
`;function wO(e){Rs(e,"glareSunAttached","glareSun",t=>{const n=ZM();t.uniforms.uSunDir=n.uSunDir,t.uniforms.uSunLength=n.uSunLength,t.uniforms.uSunStrength=n.uSunStrength,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
${yO}`).replace("#include <begin_vertex>",EO),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying float vGlareFacing;`).replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.a *= vGlareFacing;`)})}function tx(){return $s||($s=new Xe({color:xO,vertexColors:!0,transparent:!0,blending:cs,depthWrite:!1,side:Kt,polygonOffset:!0,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),wO($s),$s)}function TO(e){const t=tx();t.opacity=e,t.visible=e>.001}const AO=[0,1,2,0,2,3];function bO(e,t,n){const i=jN(e,mM);for(const o of AO){const s=e.wall[o===0||o===3?0:1],[r,a]=i[o];n.pos.push(s[0],t(r,a)+vO,s[1]),n.col.push(1,1,1,o<2?e.opacity:e.farOpacity),n.glare.push(o<2?e.z0:e.z1,e.normal[0],e.normal[1])}}function RO(e,t){const n={pos:[],col:[],glare:[]};let i=0;for(const r of e)for(const a of aO(r))bO(a,t,n),i=Math.max(i,a.z1);if(n.pos.length===0)return null;const o=new ce;o.setAttribute("position",new Ht(new Float32Array(n.pos),3)),o.setAttribute("color",new Ht(new Float32Array(n.col),4)),o.setAttribute("glare",new Ht(new Float32Array(n.glare),3)),o.computeBoundingSphere(),o.boundingSphere&&(o.boundingSphere.radius+=i*bc);const s=new Nt(o,tx());return s.name="glassGlare",s.renderOrder=SO,s.userData.noOcclusion=!0,s}const CO=64;function ex(e){const t=CO,n=new Uint8Array(t*t*4);for(let o=0;o<t;o++)for(let s=0;s<t;s++){const r=(o*t+s)*4;n[r]=255,n[r+1]=255,n[r+2]=255,n[r+3]=Math.round(Math.min(1,Math.max(0,e((s+.5)/t,(o+.5)/t)))*255)}const i=new Mo(n,t,t,Fe);return i.magFilter=xe,i.minFilter=xe,i.needsUpdate=!0,i}let $0=null;function PO(){return $0??=ex((e,t)=>{const n=Math.max(0,1-Math.hypot(e*2-1,t*2-1));return n*n*(3-2*n)}),$0}let qs=null;const nx={uGlowGains:{value:new Et(1,1)}};function IO(e,t){nx.uGlowGains.value.set(e,t)}const LO="vColor.rgb *= glowGroup < 0.5 ? 1.0 : (glowGroup < 1.5 ? uGlowGains.x : uGlowGains.y);";function DO(e){e.uniforms.uGlowGains=nx.uGlowGains,e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
attribute float glowGroup;
uniform vec2 uGlowGains;`).replace("#include <color_vertex>",`#include <color_vertex>
${LO}`)}function ix(){return qs||(qs=new Xe({map:PO(),vertexColors:!0,transparent:!0,opacity:0,blending:cs,depthWrite:!1,fog:!1,side:Kt,visible:!1}),Rs(qs,"nightGlowGains","nightGlowGains",DO),qs)}function NO(e){const t=ix();t.opacity=e,t.visible=e>.001}function OO(e,t,n,i,o={}){const s=[];for(const r of e.objects??[])r.kind==="lamp"&&s.push(U3({x:r.x,y:r.y,z:r.z??0,rotationRad:r.rotationRad??0},n));for(const r of o.streetLights??[])s.push(...cN(r,n));for(const r of t)FO(r,n,i,o,s);return o.shopFront&&UO(o.shopFront,n,s),s}const q0=1;function UO(e,t,n){if(e.underAwnings){for(const i of e.awnings)n.push(...R3(i));return}for(const i of e.entrances){const o=i.x+Math.cos(i.angle)*q0,s=i.y+Math.sin(i.angle)*q0;n.push(...C3(i,t(o,s)))}}function FO(e,t,n,i,o){for(const s of e.projectingSigns??[])o.push(...F3(s,t));n&&HO(e,n,o),i.windowSpill&&BO(e,t,o)}function BO(e,t,n){for(const i of Br(e))(i.baseHeight??0)>0||n.push(...b3(i.polygon,t))}const kO={spill:1,shop:2};function HO(e,t,n){if(e.kind!=="commercial_building")return;const i=qf(e,{biome:t(e.x,e.y)});for(const o of i?.items??[])o.kind==="billboard"&&n.push(k3(o))}const K0=.5,zO=[[0,0],[1,0],[1,1],[0,1]],GO=[0,1,2,0,2,3],WO=8;function VO(e,t){const[n,i,o,s]=e.corners,r=(n[0]+o[0])*.5,a=(n[1]+o[1])*.5,c=Math.max(.12,n[2]-t(r,a)),l=WO,u=(f,d)=>{const p=n[0]+(i[0]-n[0])*f+(s[0]-n[0])*d,g=n[1]+(i[1]-n[1])*f+(s[1]-n[1])*d;return[p,g,t(p,g)+c]},h=[];for(let f=0;f<l;f++)for(let d=0;d<l;d++){const p=d/l,g=(d+1)/l,m=f/l,_=(f+1)/l,v=u(p,m),x=u(g,m),M=u(g,_),b=u(p,_),w=XO(v,x,M,b,u,p,g,m,_);w>0&&(v[2]+=w,x[2]+=w,M[2]+=w,b[2]+=w),h.push({...e,corners:[v,x,M,b],uvs:[[p,m],[g,m],[g,_],[p,_]]})}return h}function XO(e,t,n,i,o,s,r,a,c){const l=(s+r)*.5,u=(a+c)*.5,h=o(l,u)[2],f=Math.min((e[2]+n[2])*.5,(t[2]+i[2])*.5);let d=Math.max(0,h-f);const p=[[l,a,(e[2]+t[2])*.5],[r,u,(t[2]+n[2])*.5],[l,c,(i[2]+n[2])*.5],[s,u,(e[2]+i[2])*.5]];for(const[g,m,_]of p){const v=o(g,m)[2]-_;v>d&&(d=v)}return d}function YO(e,t,n,i,o,s,r){r[n]=e.group?kO[e.group]:0;const a=e.corners[t],c=e.cornerScale?e.cornerScale[t]:1,l=n*3;i[l]=a[0],i[l+1]=a[2],i[l+2]=a[1],o[l]=e.rgb[0]*c,o[l+1]=e.rgb[1]*c,o[l+2]=e.rgb[2]*c;const u=n*2,h=e.uvs?e.uvs[t]:zO[t];s[u]=e.pool?h[0]:K0,s[u+1]=e.pool?h[1]:K0}function $O(e,t){if(e.length===0)return null;const n=t?e.flatMap(u=>u.pool?VO(u,t):[u]):e,i=new Float32Array(n.length*18),o=new Float32Array(n.length*18),s=new Float32Array(n.length*12),r=new Float32Array(n.length*6);let a=0;for(const u of n)for(const h of GO)YO(u,h,a++,i,o,s,r);const c=new ce;c.setAttribute("position",new Ht(i,3)),c.setAttribute("color",new Ht(o,3)),c.setAttribute("uv",new Ht(s,2)),c.setAttribute("glowGroup",new Ht(r,1)),c.computeBoundingSphere();const l=new Nt(c,ix());return l.name="nightGlow",l.renderOrder=6,l.userData.noOcclusion=!0,l}function qO(e,...t){const n=t[2],i=$O(OO(...t),n);return i&&e.add(i),i}const Cc={uWindowGlow:{value:0},tWindowMask:{value:null}};function KO(e){Cc.uWindowGlow.value=e}function ZO(e){Cc.tWindowMask.value=e}const JO=Za.map(e=>(e*g3).toFixed(3)).join(", "),QO=`#include <emissivemap_fragment>
#ifdef USE_MAP
if (uWindowGlow > 0.001) {
  vec3 wp = vWinPos;
${_3}
  float winMask = texture2D(tWindowMask, vMapUv).r;
  totalEmissiveRadiance += vec3(${JO}) * (uWindowGlow * winMask * windowLit);
}
#endif`;function jO(e){if(e.userData.windowGlow)return;e.userData.windowGlow=!0;const t=e.onBeforeCompile.bind(e),n=e.customProgramCacheKey.bind(e);e.onBeforeCompile=(i,o)=>{t(i,o),i.uniforms.uWindowGlow=Cc.uWindowGlow,i.uniforms.tWindowMask=Cc.tWindowMask,i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vWinPos;`).replace("#include <project_vertex>",`#include <project_vertex>
vWinPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vWinPos;
uniform float uWindowGlow;
uniform sampler2D tWindowMask;`).replace("#include <emissivemap_fragment>",QO)},e.customProgramCacheKey=()=>`${n()}|windowGlow`}const jo={u0:0,v0:0,u1:1,v1:1};class Cs{pos=[];uv=[];col=[];pushTri(t,n,i,o,s,r,a){this.pos.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2]),this.uv.push(o[0],o[1],s[0],s[1],r[0],r[1]),this.col.push(a[0],a[1],a[2],a[0],a[1],a[2],a[0],a[1],a[2])}pushQuad(t,n,i,o,s,r){this.pushTri(t,n,i,[s.u0,s.v0],[s.u1,s.v0],[s.u1,s.v1],r),this.pushTri(t,i,o,[s.u0,s.v0],[s.u1,s.v1],[s.u0,s.v1],r)}pushQuadNwSe(t,n,i,o,s,r){this.pushTri(o,t,n,[s.u0,s.v1],[s.u0,s.v0],[s.u1,s.v0],r),this.pushTri(o,n,i,[s.u0,s.v1],[s.u1,s.v0],[s.u1,s.v1],r)}build(){if(this.pos.length===0)return null;const t=new ce;return t.setAttribute("position",new Yt(this.pos,3)),t.setAttribute("uv",new Yt(this.uv,2)),t.setAttribute("color",new Yt(this.col,3)),t.computeVertexNormals(),t}}function mn(e,t=1){const n=new ft(e);return[Math.min(1,n.r*t),Math.min(1,n.g*t),Math.min(1,n.b*t)]}function vs(e,t,n,i,o){const s=n*.5,r=i*.5;return[[e-s,o,t+r],[e+s,o,t+r],[e+s,o,t-r],[e-s,o,t-r]]}function Ir(e,t,n=0){const i=e?.modules[t]??{front:jo,right:jo,back:jo,left:jo},o=(Math.round(n/(Math.PI/2))%4+4)%4;if(o===0)return i;const s=[i.front,i.right,i.back,i.left];return{front:s[(4-o)%4],right:s[(5-o)%4],back:s[(6-o)%4],left:s[(7-o)%4]}}function Bh(e,t,n,i,o){if(t.length<3)return;let s=0,r=0;for(const c of t)s+=c[0],r+=c[1];const a=[s/t.length,n,r/t.length];for(let c=0;c<t.length;c++){const l=t[c],u=t[(c+1)%t.length];e.pushTri(a,[l[0],n,l[1]],[u[0],n,u[1]],i,i,i,o)}}function tU(e,t,n,i,o,s,r,a,c){const l=[o.front,o.right,o.back,o.left];for(let u=0;u<t.length;u++){const h=t[u],f=t[(u+1)%t.length],d=l[u%4];e.pushQuad([h[0],n,h[1]],[f[0],n,f[1]],[f[0],i,f[1]],[h[0],i,h[1]],d,s)}if(c&&t.length>=3){const u=[(a.u0+a.u1)*.5,(a.v0+a.v1)*.5];Bh(e,t,i,u,r)}}function eU(e,t,n,i,o=null){const s=Ir(i,n.moduleId,t.facingRad),r=mn(t.colorHex),a=o===null?mn(t.roofColorHex,.9):mn(o),c=o===null?Ir(i,"roof_tiles").front:sx,l=Math.max(1,n.repeatY),u=n.height/l;for(const h of W1(t,n)){const f=V1(t,n,h);for(let d=0;d<l;d++){const p=n.zBottom+d*u;tU(e,f,p,p+u,s,r,a,c,d===l-1)}}}const Z0=new WeakMap,J0=new Map;function kh(e,t={}){const n={vertexColors:!0,side:Kt,...t};return e&&(n.map=e),new Be(n)}function nU(e){return[`vc:${e.vertexColors??!0}`,`side:${e.side??Kt}`,`at:${e.alphaTest??0}`,`tr:${e.transparent??!1}`,`po:${e.polygonOffset??!1}`,`pof:${e.polygonOffsetFactor??0}`,`pou:${e.polygonOffsetUnits??0}`].join("|")}function ol(e,t={}){const n=nU(t);if(!e){let s=J0.get(n);return s||(s=kh(null,t),J0.set(n,s)),s}let i=Z0.get(e);i||(i=new Map,Z0.set(e,i));let o=i.get(n);return o||(o=kh(e,t),i.set(n,o)),o}function iU(e,t,n){for(const i of t.projectingSigns??[])fU(e,i.x,i.y,i.width,i.depth,i.zBottom,i.height,i.angleRad??0,n,mn(i.colorHex))}function oU(e,t,n,i={}){const o=new Cs,s=Ir(t,"crown_parapet").front;for(const a of e){const c=i.roofFinish&&Xf(a)?Wf(a).colorHex:null,l=a.layers[a.layers.length-1];for(const u of a.layers)eU(o,a,u,t,u===l?c:null);iU(o,a,s)}const r=o.build();return r?new Nt(r,sU(n)):null}function sU(e){const t=ol(e);return e&&jO(t),t}function rU(e,t){let n=t.baseZ;for(const a of t.layers)n=Math.max(n,a.zBottom+a.height);if(n<=t.baseZ+.3)return;const i=Math.min(n-.15,t.baseZ+1.85),o=[.5,.5],s=mn(t.colorHex,.85);if(t.footprintPolygon&&t.footprintPolygon.length>=3){Bh(e,G1(t.footprintPolygon,.05),i,o,s);return}const r=t.collisionParts.length>0?t.collisionParts:[{x:t.x,y:t.y,w:t.w,d:t.d}];for(const a of r){const c=z1(a.x,a.y,Math.max(.8,a.w-.1),Math.max(.8,a.d-.1),t.footprintShape);Bh(e,c,i,o,s)}}function aU(e){const t=new Cs;for(const o of e)rU(t,o);const n=t.build();if(!n)return null;const i=new Nt(n,new Be({vertexColors:!0,side:Kt}));return i.userData.noSeeThrough=!0,i.userData.noOcclusion=!0,i}function cU(e,t){const{builder:n,b:i,zBase:o,uv:s,rgb:r}=e;if(i.roofShape==="stepped_crown"){const a=t?sx:s,c=t?mn(Wf(i).penthouseColorHex,.95):r;nu(n,i.x,i.y,i.w*.55,i.d*.55,o,i.roofHeight,a,c),nu(n,i.x,i.y,.25,.25,o+i.roofHeight,2.5,s,[.85,.88,.92]);return}t||nu(n,i.x-i.w*.15,i.y+i.d*.1,Math.min(2.2,i.w*.25),Math.min(2.2,i.d*.25),o,Math.max(.6,i.roofHeight*2),s,mn(9741240))}function lU(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=vs(n.x,n.y,n.w,n.d,i),u=[n.x-n.w*.5,i+n.roofHeight,n.y],h=[n.x+n.w*.5,i+n.roofHeight,n.y];t.pushQuad(r,a,h,u,o,s),t.pushQuad(c,l,u,h,o,s),t.pushTri(l,r,u,[o.u0,o.v0],[o.u1,o.v0],[(o.u0+o.u1)*.5,o.v1],s),t.pushTri(a,c,h,[o.u0,o.v0],[o.u1,o.v0],[(o.u0+o.u1)*.5,o.v1],s)}function uU(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=vs(n.x,n.y,n.w,n.d,i),[u,h,f,d]=vs(n.x,n.y,n.w*.4,n.d*.4,i+n.roofHeight);t.pushQuad(r,a,h,u,o,s),t.pushQuad(a,c,f,h,o,s),t.pushQuad(c,l,d,f,o,s),t.pushQuad(l,r,u,d,o,s),t.pushQuad(u,h,f,d,o,s)}function hU(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=vs(n.x,n.y,n.w,n.d,i),u=[c[0],i+n.roofHeight,c[2]],h=[l[0],i+n.roofHeight,l[2]];t.pushQuad(r,a,u,h,o,s),t.pushQuad(c,l,h,u,o,s),t.pushTri(a,c,u,[o.u0,o.v0],[o.u1,o.v0],[o.u1,o.v1],s),t.pushTri(l,r,h,[o.u0,o.v0],[o.u1,o.v0],[o.u0,o.v1],s)}function ox(e,t,n,i,o,s=!1){const[r,a,c,l]=t,[u,h,f,d]=n;e.pushQuad(r,a,h,u,i,o),e.pushQuad(a,c,f,h,i,o),e.pushQuad(c,l,d,f,i,o),e.pushQuad(l,r,u,d,i,o),e.pushQuad(u,h,f,d,i,o),s&&e.pushQuad(l,c,a,r,i,o)}function nu(e,t,n,i,o,s,r,a,c){ox(e,vs(t,n,i,o,s),vs(t,n,i,o,s+r),a,c)}function fU(e,t,n,i,o,s,r,a,c,l){const u=i*.5,h=o*.5,f=Math.cos(a),d=Math.sin(a),p=[t+-u*f-h*d,s,n+-u*d+h*f],g=[t+u*f-h*d,s,n+u*d+h*f],m=[t+u*f- -h*d,s,n+u*d+-h*f],_=[t+-u*f- -h*d,s,n+-u*d+-h*f],v=[p[0],s+r,p[2]],x=[g[0],s+r,g[2]],M=[m[0],s+r,m[2]],b=[_[0],s+r,_[2]];ox(e,[p,g,m,_],[v,x,M,b],c,l,!0)}const sr=[.0195,.8635],sx={u0:sr[0],v0:sr[1],u1:sr[0],v1:sr[1]};function dU(e,t){const n=sr,i=t.positions;for(let o=0;o*9<i.length;o++){const s=o*9,r=t.colors;e.pushTri([i[s],i[s+1],i[s+2]],[i[s+3],i[s+4],i[s+5]],[i[s+6],i[s+7],i[s+8]],n,n,n,[r[o*3],r[o*3+1],r[o*3+2]])}}function pU(e,t){const n=e.b.roofShape;n==="gable"?lU(e):n==="hip"?uU(e):n==="shed"?hU(e):cU(e,t)}function mU(e,t,n,i){const o=new Cs,s=Ir(t,"roof_tiles").front;for(const l of e){const u=l.layers[l.layers.length-1],h=u?u.zBottom+u.height:l.baseZ,f=mn(l.roofColorHex);pU({builder:o,b:l,zBase:h,uv:s,rgb:f},!!i)}let r;if(i){const l=WL(i.plans,i.triangleBudget,{parapets:i.parapets});dU(o,l),r=l.shadows}const a=o.build();if(!a)return null;const c=new Nt(a,ol(n));return c.name="proceduralRoofs",r&&(c.userData.rooftopShadows=r),c}function iu(e,t,n){return n>0?[e/n,t/n]:[0,0]}function gU(e,t,n,i,o){const s=t.w*.5,r=t.d*.5,a=[t.x-s,t.y-r],c=[t.x-s,t.y+r],l=[t.x+s,t.y+r],u=[t.x+s,t.y-r],h=[];wr(n,a,c,l,i,h),wr(n,a,l,u,i,h);const f=mn(t.colorHex);for(let d=0;d+8<h.length;d+=9){const p=[h[d],h[d+1],h[d+2]],g=[h[d+3],h[d+4],h[d+5]],m=[h[d+6],h[d+7],h[d+8]];e.pushTri(p,g,m,iu(p[0],p[2],o),iu(g[0],g[2],o),iu(m[0],m[2],o),f)}}function rx(e,t=null,n=0,i={},o,s=.12){const r=new Cs;for(const c of e){if(o){gU(r,c,o,s,n);continue}const l=c.w*.5,u=c.d*.5,h=[c.x-l,c.zSW??c.z,c.y+u],f=[c.x+l,c.zSE??c.z,c.y+u],d=[c.x+l,c.zNE??c.z,c.y-u],p=[c.x-l,c.zNW??c.z,c.y-u],g=n>0?{u0:(c.x-l)/n,v0:(c.y-u)/n,u1:(c.x+l)/n,v1:(c.y+u)/n}:jo;r.pushQuadNwSe(h,f,d,p,g,mn(c.colorHex))}const a=r.build();return a?new Nt(a,ol(t,i)):null}const ax={polygonOffset:!0,polygonOffsetFactor:1,polygonOffsetUnits:1};function _U(e,t){return rx(e,null,0,ax,t)}function MU(e,t,n){return rx(e,t,4,ax,n)}function xU(e,t,n){const i=[.95,.96,.98],o=[.75,.8,.85],s=t.zBottom,r=t.zBottom1??t.zBottom,a=t.zTop,c=t.zTop1??t.zTop,l=[t.x0+t.batterX,s,t.y0+t.batterY],u=[t.x1+t.batterX,r,t.y1+t.batterY],h=[t.x0,a,t.y0],f=[t.x1,c,t.y1];if(e.pushQuad(l,u,f,h,n,i),t.noRail)return;const d=[t.x0,a+.65,t.y0],p=[t.x1,c+.65,t.y1];e.pushQuad(h,f,p,d,n,o)}function cx(e,t,n){const i=new Cs,o=Ir(t,"retaining_wall").front;for(const r of e)xU(i,r,o);const s=i.build();return s?new Nt(s,ol(n,{polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})):null}function vU(e,t){const i=mn(5078031),o=mn(165063);for(let s=0;s<4;s++){const r=s/4,a=(s+1)/4,c=.5*(1-Math.cos(r*Math.PI)),l=.5*(1-Math.cos(a*Math.PI)),u=t.zLand+(t.zWater-t.zLand)*c,h=t.zLand+(t.zWater-t.zLand)*l,f=t.widthMeters*r,d=t.widthMeters*a,p=[t.x0+t.dirX*f,u,t.y0+t.dirY*f],g=[t.x1+t.dirX*f,u,t.y1+t.dirY*f],m=[t.x1+t.dirX*d,h,t.y1+t.dirY*d],_=[t.x0+t.dirX*d,h,t.y0+t.dirY*d],v=(c+l)*.5,x=[i[0]*(1-v)+o[0]*v,i[1]*(1-v)+o[1]*v,i[2]*(1-v)+o[2]*v];e.pushQuad(p,g,m,_,jo,x)}}function SU(e){if(e.length===0)return null;const t=new Cs;for(const i of e)vU(t,i);const n=t.build();return n?new Nt(n,new Be({vertexColors:!0,side:Kt})):null}const yU=4,EU=1500,wU=16,TU=1.6;function ed(e,t){const n=e.length;if(n<=t||t<=0)return e;const i=n/t,o=Math.min(TU,Math.sqrt(i)),s=[];for(let r=0;r<t;r++){const a=e[Math.floor(r*i)];s.push({...a,scale:a.scale*o})}return s}function AU(e,t){const n=Math.max(1,e.sliceCount),i=e.textureSliceCount??wU,o=e.widthMeters*.5,s=[],r=[],a=[],c=[],l=[];for(let f=0;f<n;f++){const d=n<=1?0:f/(n-1),p=(.05+d*.95)*e.heightMeters,g=Math.round(d*(i-1)),m=g/i,_=(g+1)/i,v=.35+.65*d,x=t?[v,v,v]:[.25*v,.72*v,.25*v],M=f*4;s.push(-o,p,o,o,p,o,o,p,-o,-o,p,-o),r.push(m,0,_,0,_,1,m,1);for(let b=0;b<4;b++)a.push(x[0],x[1],x[2]),c.push(d);l.push(M,M+1,M+2,M,M+2,M+3)}const u=new ce;u.setAttribute("position",new Yt(s,3));const h=new Float32Array(s.length);for(let f=1;f<h.length;f+=3)h[f]=1;return u.setAttribute("normal",new Ht(h,3)),u.setAttribute("uv",new Yt(r,2)),u.setAttribute("color",new Yt(a,3)),u.setAttribute("aShellT",new Yt(c,1)),u.setIndex(l),u}const bU={phaseX:.15,phaseZ:.15,speed:2.2,amp:.14,zRatio:.85,cacheKey:"grass-shell"};function nd(e,t,n){e.userData.gpuWindUniform=t;const i=o=>o.toFixed(3);e.onBeforeCompile=o=>{o.uniforms.uWindTime=t,o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
uniform float uWindTime;
attribute float aShellT;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3][0] * ${i(n.phaseX)} + instanceMatrix[3][2] * ${i(n.phaseZ)} + uWindTime * ${i(n.speed)};
          float wAmp = aShellT * aShellT * ${i(n.amp)};
          transformed.x += cos(wPhase) * wAmp;
          transformed.z += sin(wPhase * ${i(n.zRatio)}) * wAmp;
        #endif`)},e.customProgramCacheKey=()=>n.cacheKey}const Q0=new WeakMap;function RU(e,t){let n=Q0.get(t);n||(n=new Map,Q0.set(t,n));let i=n.get(e);return i||(i=kh(e,{vertexColors:!0,alphaTest:.35,transparent:!1}),nd(i,t,bU),n.set(e,i)),i}function CU(e,t,n){const i=new ft(1,1,1),o=new ft(mr,mr,mr);t.forEach((s,r)=>{e.setColorAt(r,n.isShadowedAt(s.x,s.y)?o:i)}),e.instanceColor&&(e.instanceColor.needsUpdate=!0)}function PU(e,t,n,i){if(e.length===0||n.sliceCount<=0)return null;const o=ed(e,n.maxInstances??Number.POSITIVE_INFINITY),s=new Ai,r=i??{value:0};s.userData.gpuWindUniform=r;const a=AU(n,t!==null),c=new xo(a,RU(t,r),o.length),l=new Me;for(let u=0;u<o.length;u++){const h=o[u];l.position.set(h.x,h.z,h.y),l.rotation.set(0,h.rotationRad,0),l.scale.set(h.scale,h.scaleY??h.scale,h.scale),l.updateMatrix(),c.setMatrixAt(u,l.matrix)}return c.instanceMatrix.needsUpdate=!0,n.shadowField&&CU(c,o,n.shadowField),c.computeBoundingSphere(),s.add(c),s}const ts=8,wi=64,Pc=ts+1,IU=.07,LU=.035,Xo=[52,86,40],ou=[118,156,70],su=[92,74,58];function La(e,t,n){let i=Math.imul(e|0,668265261)^Math.imul(t|0,374761393)^Math.imul(n|0,2654435761);return i=Math.imul(i^i>>>16,2246822507),i=Math.imul(i^i>>>13,3266489909),((i^i>>>16)>>>0)/4294967296}function j0(e,t,n){const i=Math.floor(e),o=Math.floor(t),s=e-i,r=t-o,a=s*s*(3-2*s),c=r*r*(3-2*r),l=La(i,o,n),u=La(i+1,o,n),h=La(i,o+1,n),f=La(i+1,o+1,n);return(l+(u-l)*a)*(1-c)+(h+(f-h)*a)*c}function DU(e,t,n){return .6*j0(e/11,t/11,n)+.4*j0(e/4.5,t/4.5,n+50)}function NU(e,t,n){const i=wi/2,o=Math.hypot(e+.5-i,t+.5-i)/i,s=DU(e,t,n),r=Math.min(1,Math.max(0,(o-.6)/.4)),a=.12+.5*r*r*(3-2*r),c=Math.min(1,Math.max(0,(s-.2)/.7));return[Math.round(Xo[0]+(ou[0]-Xo[0])*c),Math.round(Xo[1]+(ou[1]-Xo[1])*c),Math.round(Xo[2]+(ou[2]-Xo[2])*c),o<=1&&s>a?255:0]}function OU(){const e=wi*Pc,t=new Uint8Array(e*wi*4);for(let n=0;n<wi;n++)for(let i=0;i<e;i++){const o=Math.floor(i/wi),s=i%wi,r=(n*e+i)*4;o<ts?t.set(NU(s,n,o),r):t.set([su[0],su[1],su[2],255],r)}return t}let ru=null;function UU(){if(ru)return ru;const e=new Mo(OU(),wi*Pc,wi,Fe);return e.colorSpace=ze,e.magFilter=xe,e.minFilter=xe,e.generateMipmaps=!1,e.needsUpdate=!0,ru=e,e}function au(e,t,n,i,o){const s=e.pos.length/3,r=n/Pc,a=(n+1)/Pc;for(const c of t)e.pos.push(c[0],c[1],c[2]);e.uv.push(r,0,a,0,a,1,r,1);for(let c=0;c<4;c++)e.col.push(i,i,i),e.shellT.push(o);e.index.push(s,s+1,s+2,s,s+2,s+3)}function FU(){const e={pos:[],uv:[],col:[],shellT:[],index:[]},t=pr+.1,n=IU;au(e,[[-n,0,0],[n,0,0],[n,t,0],[-n,t,0]],ts,.75,0),au(e,[[0,0,-n],[0,0,n],[0,t,n],[0,t,-n]],ts,.75,0);for(let s=0;s<ts;s++){const r=s/(ts-1),a=pr+(1-pr)*r,c=VC(r);au(e,[[-c,a,c],[c,a,c],[c,a,-c],[-c,a,-c]],s,.55+.45*r,r)}const i=new ce;i.setAttribute("position",new Yt(e.pos,3));const o=new Float32Array(e.pos.length);for(let s=1;s<o.length;s+=3)o[s]=1;return i.setAttribute("normal",new Ht(o,3)),i.setAttribute("uv",new Yt(e.uv,2)),i.setAttribute("color",new Yt(e.col,3)),i.setAttribute("aShellT",new Yt(e.shellT,1)),i.setIndex(e.index),i}const BU={phaseX:.07,phaseZ:.09,speed:.9,amp:LU,zRatio:.8,cacheKey:"park-tree-canopy"},tg=new WeakMap;function kU(e){let t=tg.get(e);return t||(t=new Be({map:UU(),vertexColors:!0,alphaTest:.5,side:Kt}),nd(t,e,BU),tg.set(e,t)),t}const HU=new ft(.88,1,.9),zU=new ft(1.06,1.03,.86);function GU(e,t,n){if(e.length===0)return null;const i=new xo(FU(),kU(t),e.length);i.name="parkTreeCanopy";const o=new Me,s=new ft;return e.forEach((r,a)=>{o.position.set(r.x,r.z,r.y),o.rotation.set(0,r.rotationRad,0),o.scale.set(r.canopyRadius,r.height,r.canopyRadius),o.updateMatrix(),i.setMatrixAt(a,o.matrix),s.copy(HU).lerp(zU,r.tint),n?.isShadowedAt(r.x,r.y)&&s.multiplyScalar(mr),i.setColorAt(a,s)}),i.instanceMatrix.needsUpdate=!0,i.instanceColor&&(i.instanceColor.needsUpdate=!0),i.computeBoundingSphere(),i}const lx=16317180,ux=15857145;let eg=null,ng=null;const WU=new ft(lx),VU=new ft(ux);function hx(){return eg??=new Xe({color:lx,side:Kt}),eg}function fx(){return ng??=new Xe({color:ux,side:Kt}),ng}function XU(e){hx().color.copy(WU).multiplyScalar(e),fx().color.copy(VU).multiplyScalar(e)}const Hh=256,ig=.68,og=.78,YU=4,$U=64;function Yo(e,t,n){let i=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967295}function qU(e,t,n,i,o){const s=i/n,r=e/n,a=t/n,c=Math.floor(r),l=Math.floor(a),u=r-c,h=a-l,f=u*u*(3-2*u),d=h*h*(3-2*h),p=c%s,g=(c+1)%s,m=l%s,_=(l+1)%s,v=Yo(p,m,o)+(Yo(g,m,o)-Yo(p,m,o))*f,x=Yo(p,_,o)+(Yo(g,_,o)-Yo(p,_,o))*f;return v+(x-v)*d}function cu(e,t,n,i,o,s){let r=0,a=0;for(let l=0;l<n.length;l++){const[u,h]=n[l];r+=qU(e,t,u,i,o+l*7919)*h,a+=h}const c=.5+(r/a-.5)*s;return Math.max(0,Math.min(255,Math.round(c*255)))}const KU=[[2,.35],[4,.3],[8,.2],[16,.15]],ZU=[[32,.6],[64,.4]],JU=[[8,.55],[16,.45]];function QU(e=Hh){const t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let i=0;i<e;i++){const o=(n*e+i)*4;t[o]=cu(i,n,KU,e,11,2.4),t[o+1]=cu(i,n,ZU,e,23,2),t[o+2]=cu(i,n,JU,e,37,2),t[o+3]=255}return t}let lu=null;function jU(){if(lu)return lu;const e=new Mo(QU(),Hh,Hh,Fe);return e.wrapS=Cn,e.wrapT=Cn,e.generateMipmaps=!0,e.minFilter=Ti,e.magFilter=xe,e.needsUpdate=!0,lu=e,e}function tF(e){const t=[];return(e.grain||e.sparkle)&&t.push(`float roadGrain = texture2D(uRoadDetail, vRoadUv * ${(1/YU).toFixed(6)}).r;`),e.grain&&t.push("diffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * 0.2;"),e.mottle&&t.push("// ROAD_MOTTLE: 補修跡（新しいアスファルトの暗く青い色）と汚れ",`vec3 roadMottle = texture2D(uRoadDetail, vRoadUv * ${(1/$U).toFixed(6)}).rgb;`,`float roadPatch = smoothstep(${ig.toFixed(3)}, ${(ig+.03).toFixed(3)}, roadMottle.g);`,"diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.89, 0.97), roadPatch);",`float roadStain = smoothstep(${og.toFixed(3)}, ${(og+.12).toFixed(3)}, roadMottle.b);`,"diffuseColor.rgb *= 1.0 - 0.1 * roadStain;"),t.join(`
`)}function eF(e){return e.sparkle?["// ROAD_SPARKLE: 粒の値から作る擬似乱数が上位 0.4% の画素を、カメラの位置に応じて弱く光らせる（骨材の反射）","float roadGlint = step(0.996, fract(roadGrain * 97.0 + dot(cameraPosition.xz, vec2(0.05, 0.03))));","totalEmissiveRadiance += vec3(0.08) * roadGlint;"].join(`
`):""}function nF(e,t){if(!t.grain&&!t.mottle&&!t.sparkle)return;const n={...t},i=jU(),o=e.onBeforeCompile.bind(e),s=e.customProgramCacheKey.bind(e),r=`road-detail:g${n.grain?1:0}m${n.mottle?1:0}s${n.sparkle?1:0}`;e.onBeforeCompile=(a,c)=>{o(a,c),a.uniforms.uRoadDetail={value:i},a.vertexShader=`varying vec2 vRoadUv;
${a.vertexShader}`.replace("#include <project_vertex>",`#include <project_vertex>
vRoadUv = (modelMatrix * vec4(transformed, 1.0)).xz;`),a.fragmentShader=`uniform sampler2D uRoadDetail;
varying vec2 vRoadUv;
${a.fragmentShader}`.replace("#include <color_fragment>",`#include <color_fragment>
${tF(n)}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${eF(n)}`)},e.customProgramCacheKey=()=>`${s()}|${r}`}function uu(e){const t=new Float32Array(e.reduce((i,o)=>i+o.length,0));let n=0;for(const i of e)t.set(i,n),n+=i.length;return t}function iF(e,t){const n=[e.decalVertices],i=[],o=[];return t.markings&&(n.push(e.markingVertices),i.push(e.tintVertices),o.push(e.tintColors)),t.medianPlanting&&(i.push(e.planterVertices),o.push(e.planterColors)),{decalVertices:uu(n),tintVertices:uu(i),tintColors:uu(o)}}const oF=200;function sg(e){return Math.max(0,Math.floor(e/oF))}function sF(e,t){const n=new Map;for(let i=0;i+8<e.length;i+=9){const o=sg((e[i]+e[i+3]+e[i+6])/3),s=sg((e[i+2]+e[i+5]+e[i+8])/3),r=`${o},${s}`;let a=n.get(r);a||(a={cx:o,cy:s,v:[],c:[]},n.set(r,a));for(let c=0;c<9;c++)a.v.push(e[i+c]),a.c.push(t[i+c])}return[...n.values()].map(i=>({cx:i.cx,cy:i.cy,verts:new Float32Array(i.v),colors:new Float32Array(i.c)}))}function rF(e){const t=new Be({color:j_,side:Kt}),n=new Be({color:mR,side:Kt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),i=new Be({vertexColors:!0,side:Kt});if(e)for(const o of[t,n,i])nF(o,e);return{road:t,sidewalk:n,tint:i}}const aF=.5,cF=.28,dx=3,zh=.05,Mr=.6,rr=2.9,Qa=1,lF=new ft(9080726),rg=new ft(1911347),uF=new ft(12106944),hF=.04,fF=.08,dF=new ft(16052714),pF={phaseX:.31,phaseZ:.27,speed:3.2,amp:.16,zRatio:1.3,cacheKey:"nobori-flag-cloth"};function ag(e,t,n){for(const[i,o,s]of t)e.pos.push(i,s,o),e.col.push(n.r,n.g,n.b)}function Rn(e,t,n,i,o,s){ag(e,[t,n,i],s),ag(e,[t,i,o],s)}function px(e){const t=Math.cos(e.angle)*(e.length/2),n=Math.sin(e.angle)*(e.length/2),i=-Math.sin(e.angle)*(e.width/2),o=Math.cos(e.angle)*(e.width/2);return[[e.x-t-i,e.y-n-o],[e.x+t-i,e.y+n-o],[e.x+t+i,e.y+n+o],[e.x-t+i,e.y-n+o]]}function Da(e,t,n){const i=px(t);for(let o=0;o<4;o++){const[s,r]=i[o],[a,c]=i[(o+1)%4];Rn(e,[s,r,t.z0],[a,c,t.z0],[a,c,t.z1],[s,r,t.z1],n)}Rn(e,[...i[0],t.z1],[...i[1],t.z1],[...i[2],t.z1],[...i[3],t.z1],n)}const mF=[.93,.74,.08],gF=[.98,.83,.2],_F=new ft().setRGB(...mF),MF=new ft().setRGB(...gF);function xF(e,t){const n=Math.cos(t.angle)*(t.length/2),i=Math.sin(t.angle)*(t.length/2),o=-Math.sin(t.angle)*(t.width/2),s=Math.cos(t.angle)*(t.width/2),r=t.zCorners?.[0]??t.z,a=t.zCorners?.[1]??t.z,c=t.zCorners?.[2]??t.z,l=t.zCorners?.[3]??t.z;Rn(e,[t.x-n-o,t.y-i-s,r],[t.x+n-o,t.y+i-s,a],[t.x+n+o,t.y+i+s,c],[t.x-n+o,t.y-i+s,l],t.kind==="dot"?MF:_F)}function vF(e,t){const n=Math.cos(t.angle),i=Math.sin(t.angle),o=-i,s=n,r=new ft(Lh[t.color]??Lh[0]),a=Math.max(1,Math.round(t.width/aF)),c=t.zBottom+cF;for(let l=0;l<a;l++){const u=-t.width/2+t.width*l/a,h=-t.width/2+t.width*(l+1)/a,f=t.striped&&l%2===1?dF:r,d=[t.x+o*u,t.y+s*u,t.zTop],p=[t.x+o*h,t.y+s*h,t.zTop],g=[d[0]+n*t.depth,d[1]+i*t.depth,c],m=[p[0]+n*t.depth,p[1]+i*t.depth,c];Rn(e,d,p,m,g,f),Rn(e,g,m,[m[0],m[1],t.zBottom],[g[0],g[1],t.zBottom],f)}}function SF(e,t){const n=Math.cos(t.angle),i=Math.sin(t.angle),o=-i,s=n,r=(h,f,d)=>[t.x+o*h+n*d,t.y+s*h+i*d,t.floorZ+f],a=t.width/2,c=fF,l=hF;Rn(e,r(-a,0,l),r(a,0,l),r(a,Vo,l),r(-a,Vo,l),uF);const u=l+.01;Rn(e,r(-a+c,.02,u),r(-c/2,.02,u),r(-c/2,Vo-c,u),r(-a+c,Vo-c,u),rg),Rn(e,r(c/2,.02,u),r(a-c,.02,u),r(a-c,Vo-c,u),r(c/2,Vo-c,u),rg)}function mx(e){const t=zh/2;return[[e.x-t,e.y-t],[e.x+t,e.y-t],[e.x+t,e.y+t],[e.x-t,e.y+t]]}function yF(e,t){const n=mx(t),i=t.z+dx;for(let o=0;o<4;o++){const[s,r]=n[o],[a,c]=n[(o+1)%4];Rn(e,[s,r,t.z],[a,c,t.z],[a,c,i],[s,r,i],lF)}}const EF=new ft(9080726),wF=new ft(14278114);function TF(e,t){for(const n of FM(t)){const i=n.polygon,o=t.z+n.z0,s=t.z+n.z1,r=n.kind==="luminaire"?wF:EF;for(let a=0;a<4;a++){const[c,l]=i[a],[u,h]=i[(a+1)%4];Rn(e,[c,l,o],[u,h,o],[u,h,s],[c,l,s],r)}Rn(e,[...i[0],s],[...i[1],s],[...i[2],s],[...i[3],s],r)}}function AF(e,t,n=[],i=[],o=[]){const s={pos:[],col:[]};for(const a of e)vF(s,a);for(const a of i)SF(s,a);for(const a of t)yF(s,a);for(const a of n)xF(s,a);for(const a of o)TF(s,a);if(s.pos.length===0)return null;const r=e.length+t.length+i.length+o.length>0;return gx(s,r?"streetAwnings":"sidewalkTactile")}function gx(e,t){const n=new ce;n.setAttribute("position",new Yt(e.pos,3)),n.setAttribute("color",new Yt(e.col,3)),n.computeVertexNormals();const i=new Nt(n,bF());return i.name=t,i}let hu=null;function bF(){return hu||(hu=new Be({vertexColors:!0,side:Kt})),hu}function RF(){const e=new zi(Mr,rr-Qa,2,3);e.translate(Mr/2+zh/2,(rr+Qa)/2,0);const t=e.getAttribute("position"),n=new Float32Array(t.count);for(let i=0;i<t.count;i++){const o=(t.getX(i)-zh/2)/Mr,s=(rr-t.getY(i))/(rr-Qa);n[i]=Math.min(1,Math.max(0,o*.8+s*.4))}return e.setAttribute("aShellT",new Ht(n,1)),e}const cg=new WeakMap;function CF(e){let t=cg.get(e);return t||(t=new Be({side:Kt}),nd(t,e,pF),cg.set(e,t)),t}function PF(e,t){if(e.length===0)return null;const n=new xo(RF(),CF(t),e.length);n.name="noboriFlags";const i=new Me,o=new ft;return e.forEach((s,r)=>{i.position.set(s.x,s.z,s.y),i.rotation.set(0,-s.angle,0),i.updateMatrix(),n.setMatrixAt(r,i.matrix),n.setColorAt(r,o.set(Dh[s.color]??Dh[0]))}),n.instanceMatrix.needsUpdate=!0,n.instanceColor&&(n.instanceColor.needsUpdate=!0),n.computeBoundingSphere(),n}function IF(e){const t=Math.cos(e.angle),n=Math.sin(e.angle),i=-n*.03,o=t*.03,s=e.x+t*Mr,r=e.y+n*Mr;return[{polygon:mx(e),height:dx},{polygon:[[e.x-i,e.y-o],[s-i,r-o],[s+i,r+o],[e.x+i,e.y+o]],height:rr,baseHeight:Qa}]}const lg=.2,fu=.12,xr={length:1.3,height:.42,depth:.3},LF=.42,es={width:.42,depth:.28,offset:.25},ug=.3,ja=.08,Ji=8,DF=2,hg=new ft(9211795),fg=new ft(3816769),id=new ft(.05,.95,.75),NF=new ft(1,.72,.05),od=new ft(1,.12,.08),ar=new ft(.1,.11,.12);function _x(e){const t=Math.cos(e.armAngle),n=Math.sin(e.armAngle),i=xr.height/2;return[{x:e.x,y:e.y,z0:e.z,z1:e.z+LN,angle:0,length:lg,width:lg},{x:e.x+t*e.armLength/2,y:e.y+n*e.armLength/2,z0:e.z+G0-fu/2,z1:e.z+G0+fu/2,angle:e.armAngle,length:e.armLength,width:fu},{x:e.headX,y:e.headY,z0:e.z+Uh-i,z1:e.z+Uh+i,angle:e.armAngle,length:xr.length,width:xr.depth},{x:e.x+t*es.offset,y:e.y+n*es.offset,z0:e.z+VM-.25,z1:e.z+XM+.25,angle:e.armAngle+Math.PI/2,length:es.width,width:es.depth}]}function OF(e){if(e.length===0)return null;const t={pos:[],col:[]};for(const n of e){const[i,o,s,r]=_x(n);Da(t,i,hg),Da(t,o,hg),Da(t,s,fg),Da(t,r,fg)}return gx(t,"trafficSignalPoles")}function UF(e){return _x(e).map(t=>({polygon:px(t),height:t.z1-e.z,...t.z0>e.z+.01?{baseHeight:t.z0-e.z}:{}}))}function FF(e,t){if(t<3||t>=5){const s=t>=5,r=s?t-5:t,a=-Math.sin(e.vehicleHeading),c=Math.cos(e.vehicleHeading),l=(r-1)*LF*(s?-1:1),u=s?e.facing+Math.PI:e.facing,h=Math.cos(u)*(xr.depth/2+ja/2),f=Math.sin(u)*(xr.depth/2+ja/2);return{x:e.headX+a*l+h,y:e.headY+c*l+f,z:e.z+Uh,facing:u}}const n=Math.cos(e.armAngle),i=Math.sin(e.armAngle),o=es.offset+es.depth/2+ja/2;return{x:e.x+n*o,y:e.y+i*o,z:e.z+(t===3?XM:VM),facing:e.armAngle}}const BF={green:0,yellow:1,red:2};function kF(e,t){const n=PN(e.timing,t,e.vehicleHeading),i=Ja(e.timing,t,e.roadHeading),o=BF[n];let s=i==="stop"?2:0;return i==="blink"&&Math.floor(t*DF)%2===1&&(s=3),o*4+s}const du=[id,NF,od];function dg(e,t){const n=Math.floor(e/4),i=e%4;if(t<du.length)return n===t?du[t]:ar;if(t>=5){const o=t-5;return n===o?du[o]:ar}return t===3?i===2?od:ar:i===0?id:ar}const HF=.07,yi=2,Gh=new ft(0,0,0);let pg=null;function zF(e){pg??=ex(Y3);const t=new zi(1,1);t.rotateX(-Math.PI/2);const n=new Xe({map:pg,transparent:!0,opacity:0,blending:cs,depthWrite:!1,fog:!1,visible:!1}),i=new xo(t,n,Math.max(1,e.length*yi));i.name="trafficSignalGlow",i.count=e.length*yi,i.renderOrder=6,i.frustumCulled=!1;const o=new Zt,s=new po,r=new N,a=new N;return e.forEach((c,l)=>{const u=c.z+HF,h=UM*2;r.set(c.headX+Math.cos(c.facing)*C0,u,c.headY+Math.sin(c.facing)*C0),i.setMatrixAt(l*yi,o.compose(r,s,a.set(h,1,h)));const f=X3*2;r.set(c.x+Math.cos(c.armAngle)*P0,u,c.y+Math.sin(c.armAngle)*P0),i.setMatrixAt(l*yi+1,o.compose(r,s,a.set(f,1,f))),i.setColorAt(l*yi,Gh),i.setColorAt(l*yi+1,Gh)}),i}class GF{constructor(t){this.poles=t;const n=new Wc(ug/2,ug/2,ja,16);n.rotateX(Math.PI/2);const i=new Xe({color:16777215});this.mesh=new xo(n,i,Math.max(1,t.length*Ji)),this.mesh.name="trafficSignalLamps",this.mesh.count=t.length*Ji,this.codes=new Int8Array(t.length).fill(-1);const o=new Zt,s=new po,r=new N,a=new N(1,1,1),c=new N(0,1,0);t.forEach((l,u)=>{for(let h=0;h<Ji;h++){const f=FF(l,h);s.setFromAxisAngle(c,Math.PI/2-f.facing),o.compose(r.set(f.x,f.z,f.y),s,a),this.mesh.setMatrixAt(u*Ji+h,o),this.mesh.setColorAt(u*Ji+h,ar)}}),this.mesh.frustumCulled=!1,this.glowMesh=zF(t)}mesh;glowMesh;codes;glowColor=new ft;setGlowStrength(t){const n=this.glowMesh.material;n.opacity=t,n.visible=t>.001,this.glowMesh.visible=n.visible}writeGlow(t,n){const i=dg(n,Math.floor(n/4));this.glowMesh.setColorAt(t*yi,this.glowColor.copy(i).multiplyScalar(I0));const o=n%4;let s=Gh;o===2?s=od:o===0&&(s=id),this.glowMesh.setColorAt(t*yi+1,this.glowColor.copy(s).multiplyScalar(I0))}update(t){let n=!1;for(let i=0;i<this.poles.length;i++){const o=kF(this.poles[i],t);if(o!==this.codes[i]){this.codes[i]=o;for(let s=0;s<Ji;s++)this.mesh.setColorAt(i*Ji+s,dg(o,s));this.writeGlow(i,o),n=!0}}n&&(this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0),this.glowMesh.instanceColor&&(this.glowMesh.instanceColor.needsUpdate=!0))}dispose(){for(const t of[this.mesh,this.glowMesh])t.geometry.dispose(),t.material.dispose(),t.dispose()}}const WF=60,VF=80,XF=26,mg={along:20,across:12},YF={along:8,across:12},$F={along:24,across:16};function qF(e){if(!e)return[];const t=new Set;for(const[o,s]of Object.entries(e))s==="station"&&t.add(o);const n=[],i=new Set;for(const o of t)i.has(o)||n.push(KF(o,t,i));return n}function KF(e,t,n){n.add(e);const i=[e];let o=0,s=0,r=0;for(;i.length>0;){const[a,c]=i.pop().split(",").map(Number);o+=a+.5,s+=c+.5,r++;for(const l of[`${a+1},${c}`,`${a-1},${c}`,`${a},${c+1}`,`${a},${c-1}`])t.has(l)&&!n.has(l)&&(n.add(l),i.push(l))}return{x:o/r*se,y:s/r*se}}function ZF(e,t){let n=null;for(const i of e){const o=i.points,s=i.closed?o.length:o.length-1;for(let r=0;r<s;r++){const a=JF(o[r],o[(r+1)%o.length],t);a&&(!n||a.dist<n.dist)&&(n=a)}}return n}function JF(e,t,n){const i=t.x-e.x,o=t.y-e.y,s=Math.hypot(i,o);if(s<1e-6)return null;const r=Math.max(0,Math.min(1,((n.x-e.x)*i+(n.y-e.y)*o)/(s*s))),a=e.x+i*r,c=e.y+o*r;return{x:a,y:c,dx:i/s,dy:o/s,dist:Math.hypot(n.x-a,n.y-c)}}function Na(e,t,n,i,o){const s=(Math.abs(n)*o.along+Math.abs(i)*o.across)/2,r=(Math.abs(i)*o.along+Math.abs(n)*o.across)/2;return{x:e-s,y:t-r,w:s*2,h:r*2}}function QF(e,t){const{x:n,y:i,dx:o,dy:s}=e,r=XF;return{id:`station_${t+1}`,name:`駅${t+1}`,entry:Na(n-o*r,i-s*r,o,s,mg),stop:Na(n,i,o,s,YF),platform:Na(n,i,o,s,$F),exit:Na(n+o*r,i+s*r,o,s,mg)}}function jF(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(const r of e.points)t=Math.min(t,r.x),n=Math.max(n,r.x),i=Math.min(i,r.y),o=Math.max(o,r.y);const s=(t+n)/2;return[{x:s,y:i},{x:s,y:o}]}function t5(e,t){const n=e.filter(r=>r.points.length>=2);if(n.length===0)return[];const i=t.length>0?t.map(r=>({site:r,paths:n,maxDist:WF})):n.filter(r=>r.closed&&r.points.length>=3).flatMap(r=>jF(r).map(a=>({site:a,paths:[r],maxDist:1/0}))),o=[],s=[];for(const{site:r,paths:a,maxDist:c}of i){const l=ZF(a,r);!l||l.dist>c||s.some(u=>Math.hypot(u.x-l.x,u.y-l.y)<VF)||(s.push({x:l.x,y:l.y}),o.push(QF(l,o.length)))}return o}const e5=4;var yt=(e=>(e[e.SIDEWALK=0]="SIDEWALK",e[e.ROAD=1]="ROAD",e[e.BUILDING=2]="BUILDING",e[e.PARK=3]="PARK",e[e.WATER=4]="WATER",e[e.RAIL=5]="RAIL",e[e.PAINT_SHOP=6]="PAINT_SHOP",e[e.CRUSHER=7]="CRUSHER",e))(yt||{});const sd=1,rd=2,ad=4,cd=8,Mx={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:5,R4_6L_MED:7},gg={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:2,S4_ARCADE:1,S5_WATERFRONT:1},Wh={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:3,S4_ARCADE:4,S5_WATERFRONT:5},n5={none:0,planted_trees:1,guardrail_lights:2,expressway_pillars:3},xx=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],vx={imperial_moat:0,marunouchi_cbd:1,shibuya_neon:2,shinjuku_west:3,akiba_rail:4,bunkyo_hill:5,ueno_shitamachi:6,bay_warehouse:7},B4={imperial_moat:"皇居・日比谷エリア",marunouchi_cbd:"丸の内・大手町ビジネス街",shibuya_neon:"渋谷・原宿繁華街",shinjuku_west:"西新宿高層ビル街",akiba_rail:"秋葉原・神田電気街",bunkyo_hill:"本郷・文京山の手台地",ueno_shitamachi:"上野・御徒町下町",bay_warehouse:"芝浦・東京湾岸埠頭"},ld=.5,i5={imperial_moat:["park_moat","courtyard"],marunouchi_cbd:["courtyard","tower_deck","station_plaza"],shibuya_neon:["dense_alley","station_plaza","parking_lot"],shinjuku_west:["tower_deck","parking_lot","courtyard"],akiba_rail:["dense_alley","rooftop_cluster","parking_lot"],bunkyo_hill:["courtyard","park_moat","rooftop_cluster"],ueno_shitamachi:["dense_alley","park_moat","rooftop_cluster"],bay_warehouse:["pier_warehouse","parking_lot","courtyard"]},o5={imperial_moat:[0,2],marunouchi_cbd:[6,8],shibuya_neon:[4,7],shinjuku_west:[7,8],akiba_rail:[3,6],bunkyo_hill:[2,5],ueno_shitamachi:[2,4],bay_warehouse:[2,5]},s5=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],_g=["pistol","smg","shotgun","dual_pistol","flamethrower","rocket","grenade","molotov"];function Sx(e){return Zc(e)}function cr(e,t,n){return Vc(e,t,n)}function yn(e,t,n){e.tiles[e.i]=t?yt.BUILDING:yt.SIDEWALK,e.heights[e.i]=t?n:0}const r5={park_moat:e=>{const t=e.lx===0||e.ly===0||e.lx===e.w-1||e.ly===e.h-1;e.tiles[e.i]=e.biome==="imperial_moat"&&t?yt.WATER:yt.PARK,e.heights[e.i]=0},courtyard:e=>{const t=e.lx>=2&&e.lx<=e.w-3&&e.ly>=2&&e.ly<=e.h-3,n=Math.floor(e.w/2);t?(e.tiles[e.i]=e.lx===n&&e.ly===Math.floor(e.h/2)?yt.PARK:yt.SIDEWALK,e.heights[e.i]=0):e.lx===n&&e.ly===0?yn(e,!1,0):yn(e,!0,e.pickH())},parking_lot:e=>{yn(e,e.lx===0&&e.ly===0,2)},dense_alley:e=>{const t=Math.floor(e.w/2);e.lx===t||e.ly===Math.floor(e.h/2)?(yn(e,!1,0),e.lx===t&&(e.elevatedTiles[e.i]=3,e.elevatedHeights[e.i]=2)):yn(e,!0,e.pickH(-1))},tower_deck:e=>{e.lx>=Math.floor(e.w*.25)&&e.lx<=Math.floor(e.w*.75)&&e.ly>=Math.floor(e.h*.25)&&e.ly<=Math.floor(e.h*.75)?yn(e,!0,Math.max(7,e.pickH(2))):(yn(e,!1,0),e.elevatedTiles[e.i]=3,e.elevatedHeights[e.i]=2)},station_plaza:e=>{yn(e,e.lx>=1&&e.lx<=e.w-2&&e.ly===0,3)},pier_warehouse:e=>{if(e.ly>=e.h-2&&e.biome==="bay_warehouse"){e.tiles[e.i]=yt.WATER,e.heights[e.i]=0;return}const t=e.lx>=1&&e.lx<=e.w-2&&e.ly>=1&&e.ly<=e.h-3&&e.lx%3!==0;yn(e,t,2)},rooftop_cluster:e=>{e.lx===Math.floor(e.w/2)?(yn(e,!1,0),e.ly===Math.floor(e.h/2)&&(e.elevatedTiles[e.i]=3,e.elevatedHeights[e.i]=3)):yn(e,!0,3+Math.max(0,e.heightBias))}};function a5(e,t,n,i,o,s,r,a){const{tileRect:c,archetype:l,biome:u,seed:h,heightBias:f}=e,d=Sx(h),[p,g]=o5[u],m=r5[l],_=(w=0)=>{const A=p+Math.floor(d()*(g-p+1))+f+w;return Math.max(1,Math.min(10,A))},v=Math.max(0,c.x),x=Math.max(0,c.y),M=Math.min(t,c.x+c.w),b=Math.min(n,c.y+c.h);for(let w=x;w<b;w++)for(let A=v;A<M;A++){const C=w*t+A;i[C]===yt.ROAD||s[C]>0||i[C]===yt.RAIL||m({i:C,lx:A-c.x,ly:w-c.y,w:c.w,h:c.h,biome:u,heightBias:f,tiles:i,heights:o,elevatedTiles:r,elevatedHeights:a,pickH:_})}}function Mg(e,t,n){let i=e,o=t;for(;i<o&&n(i);)i++;for(;o>i&&n(o);)o--;return[i,o]}function c5(e,t,n,i,o){const s=Math.floor((n+i)/2),r=Math.floor((e+t)/2),[a,c]=Mg(e,t,d=>o(d,s)),[l,u]=Mg(n,i,d=>o(r,d)),h=c-a+1,f=u-l+1;return h<3||f<3?null:{x:a,y:l,w:h,h:f}}function l5(e,t,n,i){if(e===t&&n>=1)return!0;const o=i.length>0?i[i.length-1].archetype:null,s=i.length>1?i[i.length-2].archetype:null;return e===o&&e===s}function u5(e,t,n,i,o,s,r,a){if(t)return t;const c=e[(n+i)%e.length];if(!l5(c,o,s,a))return c;const l=a.length>0?a[a.length-1].archetype:null,u=h=>h!==o&&h!==r&&h!==l;return e.find(u)??e.find(h=>h!==l)??e[0]}function h5(e,t,n,i,o,s,r,a,c,l,u){const{width:h,height:f,tiles:d,heights:p,sidewalkStyles:g,biomes:m,elevatedTiles:_,elevatedHeights:v}=e,x=Math.floor(t.y+t.h/2)*h+Math.floor(t.x+t.w/2),M=s5[m[x]]??"shibuya_neon",b=`blk_${r}_${n}_${i}`,w=o.blocks[b],A=i5[w?.biome??M],C=u5(A,w?.archetype,n,i,a,c,l,u),y={id:b,biome:w?.biome??M,archetype:C,seed:w?.seed??s+n*31+i*97,heightBias:w?.heightBias??0,tileRect:t};return a5(y,h,f,d,p,g,_,v),y}function f5(e,t,n,i,o){const{width:s,tiles:r,sidewalkStyles:a}=e,c=(d,p)=>{const g=p*s+d;return r[g]===yt.ROAD||a[g]>0},l=Array.from(new Set(t.map(d=>d.gridPos.x))).sort((d,p)=>d-p),u=Array.from(new Set(t.map(d=>d.gridPos.y))).sort((d,p)=>d-p),h=[],f=[];for(let d=0;d<u.length-1;d++){let p=null,g=0;for(let m=0;m<l.length-1;m++){const _=c5(l[m]+1,l[m+1]-1,u[d]+1,u[d+1]-1,c);if(!_)continue;const v=h5(e,_,m,d,n,i,o,p,g,f[m],h);h.push(v),g=v.archetype===p?g+1:1,p=v.archetype,f[m]=v.archetype}}return h}function d5(e,t,n,i){const{width:o,height:s,tiles:r,heights:a,sidewalkStyles:c,elevatedTiles:l,elevatedHeights:u}=e;if(t<0||n<0||t>=o||n>=s)return;const h=n*o+t;r[h]!==yt.ROAD&&(r[h]=yt.SIDEWALK,a[h]=0,c[h]=i,i===Wh.S4_ARCADE&&(l[h]=3,u[h]=2))}function p5(e,t,n,i,o,s,r,a){const{width:c,height:l,tiles:u,heights:h,medianTiles:f,roadArrows:d}=e;if(t<0||n<0||t>=c||n>=l)return;const p=n*c+t;if(u[p]=yt.ROAD,h[p]=0,s>0&&i===0){o&&(f[p]=s);return}d[p]|=i<0?r:a}function xg(e,t,n,i,o,s,r){for(let a=1;a<=s;a++){const c=i+o*a;d5(e,n?t:c,n?c:t,r)}}function m5(e){const{targets:t,c:n,isHorizontal:i,fixedCoord:o,halfNeg:s,halfPos:r}=e;xg(t,n,i,o-s,-1,e.negSwW,e.negSwCode),xg(t,n,i,o+r,1,e.posSwW,e.posSwCode);for(let a=-s;a<=r;a++){const c=i?n:o+a,l=i?o+a:n;p5(t,c,l,a,e.allowMedian,e.effMedianCode,e.negArrow,e.posArrow)}}function g5(e,t,n,i,o,s){return(e?t>0:t<0)?{negSwW:n,negSwCode:i,posSwW:o,posSwCode:s}:{negSwW:o,negSwCode:s,posSwW:n,posSwCode:i}}function _5(e,t,n,i,o,s,r,a,c,l,u,h,f,d,p,g,m,_,v,x,M){const b={width:e,height:t,tiles:p,heights:g,sidewalkStyles:m,medianTiles:_,elevatedTiles:v,elevatedHeights:x,roadArrows:M},w=Math.abs(o-n)>=Math.abs(s-i),A=Math.floor(r/2),C=r-1-A,y=r===5||r===7?a:0,S=2,P=w?n:i,L=w?o:s,D=w?i:n,B=Math.min(P,L),V=Math.max(P,L),H=L>=P?1:-1,{negSwW:Y,negSwCode:k,posSwW:j,posSwCode:ot}=g5(w,H,c,l,u,h),at=w?rd:sd,wt=w?cd:ad;for(let At=B;At<=V;At++){const X=y>0&&Math.abs(At-P)>f+S&&Math.abs(At-L)>d+S;m5({targets:b,c:At,isHorizontal:w,fixedCoord:D,halfNeg:A,halfPos:C,negSwW:Y,negSwCode:k,posSwW:j,posSwCode:ot,allowMedian:X,effMedianCode:y,negArrow:at,posArrow:wt})}}function M5(e,t,n,i,o,s,r,a,c,l,u,h){const f=Math.max(Math.abs(o-n),Math.abs(s-i),1);for(let d=0;d<=f;d++){const p=Math.round(n+(o-n)*d/f),g=Math.round(i+(s-i)*d/f);if(p<0||g<0||p>=e||g>=t)continue;const m=g*e+p;c[m]=r,l[m]=a,u&&(h[m]=yt.RAIL)}}function x5(e,t){const n=t.get(e.from),i=t.get(e.to);if(!n||!i)return e;const o=Math.abs(n.gridPos.x-i.gridPos.x)+Math.abs(n.gridPos.y-i.gridPos.y),s=e.roadProfile==="R3_4L_MED"||e.roadProfile==="R4_6L_MED";return o<6&&s?{...e,roadProfile:"R2_4L",medianStyle:"none"}:e}function v5(e,t){const n=e.roads.map(o=>x5(o,t)),i=new Map;for(const o of e.anchors)i.set(o.id,{wBox:2,hBox:2});for(const o of n){const s=t.get(o.from),r=t.get(o.to);if(!s||!r)continue;const a=Mx[o.roadProfile],c=Math.abs(s.gridPos.x-r.gridPos.x)>=Math.abs(s.gridPos.y-r.gridPos.y),l=i.get(s.id),u=i.get(r.id);!l||!u||(c?(l.hBox=Math.max(l.hBox,a),u.hBox=Math.max(u.hBox,a)):(l.wBox=Math.max(l.wBox,a),u.wBox=Math.max(u.wBox,a)))}return{resolvedRoads:n,nodeBox:i}}function S5(e,t,n,i){const o=n.get(t.from),s=n.get(t.to);if(!o||!s)return;const{width:r,height:a,tiles:c,heights:l,sidewalkStyles:u,medianTiles:h,elevatedTiles:f,elevatedHeights:d,roadArrows:p}=e,g=Mx[t.roadProfile],m=n5[t.medianStyle],_=gg[t.sidewalkLeft],v=Wh[t.sidewalkLeft],x=gg[t.sidewalkRight],M=Wh[t.sidewalkRight],b=i.get(o.id),w=i.get(s.id);if(!b||!w)return;const A=Math.abs(o.gridPos.x-s.gridPos.x)>=Math.abs(o.gridPos.y-s.gridPos.y),C=Math.ceil(A?b.wBox/2:b.hBox/2),y=Math.ceil(A?w.wBox/2:w.hBox/2),P=o.gridPos.x===s.gridPos.x||o.gridPos.y===s.gridPos.y?[[o.gridPos.x,o.gridPos.y,s.gridPos.x,s.gridPos.y,C,y]]:[[o.gridPos.x,o.gridPos.y,s.gridPos.x,o.gridPos.y,C,1],[s.gridPos.x,o.gridPos.y,s.gridPos.x,s.gridPos.y,1,y]];for(const[L,D,B,V,H,Y]of P)_5(r,a,L,D,B,V,g,m,_,v,x,M,H,Y,c,l,u,h,f,d,p)}function y5(e,t,n,i){for(const o of t)S5(e,o,n,i)}function E5(e,t,n){const{width:i,height:o,tileSize:s,tiles:r,elevatedTiles:a,elevatedHeights:c}=e,l=t.type==="expressway_2l"?1:2,u=t.type==="railway_loop"&&t.isOuterBoundary,h=t.waypoints;for(let f=0;f<h.length;f++){const[d,p]=h[f];u&&n.push({x:(d+.5)*s,y:(p+.5)*s});const g=f+1;if(g>=h.length&&!u)continue;const[m,_]=h[g%h.length];M5(i,o,d,p,m,_,l,2+t.elevationOffset,a,c,!!u,r)}}function w5(e,t){const n=[];for(const i of t)E5(e,i,n);return n}function T5(e,t){const{width:n,height:i,tiles:o,heights:s,baseElevations:r,elevatedTiles:a,medianTiles:c}=e;if(t.x<0||t.y<0||t.x>=n||t.y>=i)return;const l=t.y*n+t.x;t.tile!==void 0&&(o[l]=t.tile),t.height!==void 0&&(s[l]=t.height),t.baseElevation!==void 0&&(r[l]=t.baseElevation),t.elevatedTile!==void 0&&(a[l]=t.elevatedTile),t.medianTile!==void 0&&(c[l]=t.medianTile)}function A5(e,t){for(const n of t.patches)T5(e,n)}function b5(e){const t=e%6;return t===1?"armor":t===3?"health":"powerup"}function R5(e,t,n,i){const o=(t+.5)*i,s=(n+.5)*i;if(e%2===0)return{id:`pk_${e}`,x:o,y:s,kind:"weapon",weaponId:_g[e/2%_g.length]};const r=b5(e);return{id:`pk_${e}`,x:o,y:s,kind:r,powerupType:r==="powerup"?"invuln":void 0}}function C5(e,t,n,i,o){const{width:s,height:r,tileSize:a,tiles:c}=e;if(t<1||n<1||t>=s-1||n>=r-1)return!1;const l=n*s+t;if(i.has(l))return!1;const u=c[l];return u!==yt.SIDEWALK&&u!==yt.PARK?!1:(i.add(l),o.push(R5(o.length,t,n,a)),!0)}function P5(e,t,n,i,o,s){const{width:r,height:a}=e,c=Math.min(r-2,t.tileRect.x+t.tileRect.w),l=Math.min(a-2,t.tileRect.y+t.tileRect.h),u=Math.min(r-2,t.tileRect.x+Math.floor(t.tileRect.w*.5)),h=Math.min(a-2,t.tileRect.y+Math.floor(t.tileRect.h*.5)),f=[[c,l],[c,i],[n,l],[u,i],[u,l],[n,h],[c,h]];let d=0;for(const[p,g]of f)if(C5(e,p,g,o,s)&&(d+=1,d>=4))break}function Ic(e,t,n){const i=Math.max(0,Math.ceil((t-e)/n));return Array.from({length:i},(o,s)=>e+s*n)}function I5(e,t){const{width:n,height:i,tileSize:o,tiles:s,medianTiles:r}=e,a=[],c=Ic(4,n-4,7);for(const l of Ic(4,i-4,7))for(const u of c){const h=l*n+u;s[h]!==yt.ROAD||r[h]!==0||a.push({x:(u+.5)*o,y:(l+.5)*o,angle:t()<.5?0:Math.PI/2})}return a}function L5(e,t){if(t.length>=6)return;const{width:n,height:i,tileSize:o,tiles:s}=e,r=Ic(2,n-2,4);for(const a of Ic(2,i-2,4))for(const c of r){if(t.length>=6)return;const l=s[a*n+c];(l===yt.SIDEWALK||l===yt.PARK||l===yt.ROAD)&&t.push({x:(c+.5)*o,y:(a+.5)*o})}}function D5(e,t,n){const{width:i,height:o,tileSize:s,tiles:r,heights:a}=e,c=(m,_)=>_*i+m,l=(m,_,v)=>{const x=Math.max(2,Math.min(i-4,m)),M=Math.max(2,Math.min(o-4,_));for(let b=0;b<2;b++)for(let w=0;w<2;w++){const A=c(x+w,M+b);r[A]!==yt.ROAD&&(r[A]=v,a[A]=0)}return{x:(x+1)*s,y:(M+1)*s}},u=[l(Math.min(i-6,18),Math.min(o-6,18),yt.PAINT_SHOP)],h=[l(Math.min(i-6,38),Math.min(o-6,18),yt.CRUSHER)],f=[],d=[],p=new Set;for(const m of t){const _=Math.max(1,m.tileRect.x-1),v=Math.max(1,m.tileRect.y-1),x=r[c(_,v)];(x===yt.SIDEWALK||x===yt.PARK)&&(f.push({x:(_+.5)*s,y:(v+.5)*s}),p.add(c(_,v))),P5(e,m,_,v,p,d)}const g=I5(e,n);return L5(e,f),{paintShops:u,crushers:h,spawnPoints:f,vehicleSpawns:g,pickupSpawns:d}}function N5(e,t,n){const{width:i,height:o,tunnelBlockers:s}=e;for(let r=-1;r<=1;r++)for(let a=-1;a<=1;a++){const c=t+a,l=n+r;c>=0&&l>=0&&c<i&&l<o&&(s[l*i+c]=1)}}function O5(e,t,n){const i=[];n.length>=4&&i.push({points:n,closed:!0});for(const o of e.elevatedNetworks)(o.type==="railway_line"||o.type==="railway_loop"&&!o.isOuterBoundary)&&i.push({points:o.waypoints.map(([r,a])=>({x:(r+.5)*t,y:(a+.5)*t})),closed:o.type==="railway_loop"});for(const o of e.railPaths??[])i.push(o);return i}function U5(e){const{width:t,height:n}=e,i=3,o=[[i,i],[t-1-i,i],[t-1-i,n-1-i],[i,n-1-i]];for(const[s,r]of o)N5(e,s,r)}function F5(e,t,n){return n.length>=4&&U5(e),t5(O5(t,e.tileSize,n),t.stationSites??[])}function B5(e,t,n){let i=e[0],o=1/0;for(const s of e){const r=(s.gridPos.x-t)**2+(s.gridPos.y-n)**2;r<o&&(o=r,i=s)}return i}function k5(e,t,n,i,o,s,r,a,c){for(let l=0;l<o&&i+l<t;l++)for(let u=0;u<o&&n+u<e;u++){const h=(i+l)*e+(n+u);a[h]=s,c[h]=r}}function H5(e,t){if(t.length===0)return;const{width:n,height:i,baseElevations:o,biomes:s}=e,r=4;for(let a=0;a<i;a+=r)for(let c=0;c<n;c+=r){const l=c+r*.5,u=a+r*.5,h=B5(t,l,u),f=vx[h.biome];k5(n,i,c,a,r,h.elevation,f,o,s)}}function z5(e,t,n){let i=t,o=0,s=n,r=0;for(const[a,c]of e)i=Math.min(i,a),o=Math.max(o,a),s=Math.min(s,c),r=Math.max(r,c);return{minX:Math.max(0,i),maxX:Math.min(t-1,o),minY:Math.max(0,s),maxY:Math.min(n-1,r)}}function G5(e,t){const{width:n,height:i,baseElevations:o,biomes:s}=e,{minX:r,maxX:a,minY:c,maxY:l}=z5(t.polygon,n,i),u=vx[t.biome];for(let h=c;h<=l;h++)for(let f=r;f<=a;f++){if(!cr(f+.5,h+.5,t.polygon))continue;const d=h*n+f;o[d]=t.baseElevation,s[d]=u}}function W5(e,t){for(const n of t)G5(e,n)}function V5(e,t,n,i,o){const{width:s,height:r,tiles:a,heights:c,medianTiles:l,crosswalks:u,stopLines:h,roadArrows:f}=e,d=(g,m)=>m*s+g;for(let g=i;g<=o;g++)for(let m=t;m<=n;m++){const _=d(m,g);a[_]=yt.ROAD,c[_]=0,l[_]=0}const p=(g,m,_,v)=>{if(g<0||m<0||g>=s||m>=r)return;const x=d(g,m);if(a[x]!==yt.ROAD)return;u[x]=1,((f[x]&_)!==0||v)&&(h[x]=1)};for(let g=t;g<=n;g++)p(g,i-1,ad,t===n),p(g,o+1,sd,t===n);for(let g=i;g<=o;g++)p(t-1,g,rd,i===o),p(n+1,g,cd,i===o)}function X5(e,t,n){const{width:i,height:o,tileSize:s}=e,r=[];for(const a of t){const c=n.get(a.id);if(!c)continue;const l=Math.max(1,a.gridPos.x-Math.floor(c.wBox/2)),u=Math.min(i-2,l+c.wBox-1),h=Math.max(1,a.gridPos.y-Math.floor(c.hBox/2)),f=Math.min(o-2,h+c.hBox-1);V5(e,l,u,h,f),a.hasTrafficLight&&r.push({id:`tl_${a.id}`,x:(l+u+1)*.5*s,y:(h+f+1)*.5*s,radius:Math.max(c.wBox,c.hBox)*s*.75+s,cycleSec:12,phaseOffsetSec:(a.gridPos.x+a.gridPos.y)%3*2})}return r}function Y5(e,t,n){const{width:i,tiles:o,baseElevations:s,slopeTiles:r,roadMask:a,roadArrows:c}=e,l=(g,m)=>m*i+g,u=l(t,n);if(o[u]!==yt.ROAD)return;const h=[[l(t,n-1),1,sd,1],[l(t+1,n),2,rd,2],[l(t,n+1),4,ad,3],[l(t-1,n),8,cd,4]];let f=0,d=0;const p=s[u];for(const[g,m,_,v]of h)o[g]===yt.ROAD&&(f|=m,d|=_,r[u]===0&&s[g]>p&&(r[u]=v));a[u]=f,c[u]===0&&(c[u]=d)}function $5(e){const{width:t,height:n}=e;for(let i=1;i<n-1;i++)for(let o=1;o<t-1;o++)Y5(e,o,i)}const Ei=[{id:"shibuya",name:"渋谷スクランブル・アリーナ",description:"密集商業ビルと交差点での乱戦向き（1〜6人）",width:96,height:96,seed:101,hasCircularTrain:!1},{id:"shinjuku",name:"新宿西口・歌舞伎町エリア",description:"高層ビル街とネオン路地裏の二面性（2〜6人）",width:112,height:112,seed:202,hasCircularTrain:!1},{id:"tokyo",name:"東京・皇居外苑エリア",description:"広い大通りとお濠を巡る高速チェイス（2〜6人）",width:128,height:96,seed:303,hasCircularTrain:!1},{id:"yamanote_full",name:"山手線 全域マップ",description:"環状列車が走るフルスケール都市（4〜6人/探索）",width:320,height:560,seed:404,hasCircularTrain:!0},{id:"test_layers",name:"テスト区画（坂・段差・3レイヤー検証）",description:"坂・段差・高架・幹線/生活道路・抜け道を凝縮した検証専用マップ",width:96,height:96,seed:505,hasCircularTrain:!0}];let pu=null;function k4(){return typeof fetch!="function"?Promise.resolve(Ei):(pu||(pu=fetch("./maps/v4/index.json").then(async e=>{if(!e.ok)return Ei;const t=await e.json();return Array.isArray(t)&&t.length>0&&Ei.splice(0,Ei.length,...t),Ei}).catch(()=>Ei)),pu)}const q5={imperial_moat:{car_density:500,ped_density:450,car_multiplier:1,ped_multiplier:1,police_car_ratio:150,police_ped_ratio:130},marunouchi_cbd:{car_density:850,ped_density:800,car_multiplier:1,ped_multiplier:1,good_car_ratio:500,police_car_ratio:120},shibuya_neon:{car_density:850,ped_density:950,car_multiplier:1,ped_multiplier:1,hansya_car_ratio:120,hansya_char_ratio:140},shinjuku_west:{car_density:800,ped_density:850,car_multiplier:1,ped_multiplier:1},akiba_rail:{car_density:650,ped_density:850,car_multiplier:1,ped_multiplier:1},bunkyo_hill:{car_density:450,ped_density:500,car_multiplier:1,ped_multiplier:1},ueno_shitamachi:{car_density:600,ped_density:750,car_multiplier:1,ped_multiplier:1,mugger_ratio:90,hansya_char_ratio:150},bay_warehouse:{car_density:550,ped_density:350,car_multiplier:1,ped_multiplier:1,bad_car_ratio:550,hansya_car_ratio:150}};function K5(e,t={blocks:{}},n={patches:[]},i,o){const s=Ei.find(Ot=>Ot.id===i)??Ei[0],r=o?{...s,...o}:s,a=i??r.id,c=e.gridSize.width,l=e.gridSize.height,u=e.chunkSize||16,h=e.tileMeters||4,f=Sx(r.seed),d=c*l,p={width:c,height:l,tileSize:h,tiles:new Uint8Array(d),heights:new Uint8Array(d),baseElevations:new Uint8Array(d),slopeTiles:new Uint8Array(d),elevatedTiles:new Uint8Array(d),elevatedHeights:new Uint8Array(d),medianTiles:new Uint8Array(d),sidewalkStyles:new Uint8Array(d),biomes:new Uint8Array(d),crosswalks:new Uint8Array(d),roadMask:new Uint8Array(d),roadArrows:new Uint8Array(d),stopLines:new Uint8Array(d),tunnelBlockers:new Uint8Array(d)};H5(p,e.anchors),W5(p,e.zones);const g=new Map;for(const Ot of e.anchors)g.set(Ot.id,Ot);const{resolvedRoads:m,nodeBox:_}=v5(e,g);y5(p,m,g,_);const v=X5(p,e.anchors,_);$5(p);const x=f5(p,e.anchors,t,r.seed,a),M=w5(p,e.elevatedNetworks);A5(p,n);const{paintShops:b,crushers:w,spawnPoints:A,vehicleSpawns:C,pickupSpawns:y}=D5(p,x,f),S=c*h,P=l*h,L=S/2,D=P/2,B=[{id:"zone_nw",name:"商業・繁華街北西",rect:{x:0,y:0,w:L,h:D},car_density:650,good_car_ratio:350,bad_car_ratio:400,police_car_ratio:100,hansya_car_ratio:100,carthief_ratio:50,ped_density:600,mugger_ratio:50,side_by_side_walker_ratio:20,hansya_char_ratio:100,police_ped_ratio:80,hansyaId:"hansya_alpha"},{id:"zone_ne",name:"オフィス・高級街北東",rect:{x:L,y:0,w:L,h:D},car_density:700,good_car_ratio:500,bad_car_ratio:300,police_car_ratio:120,hansya_car_ratio:30,carthief_ratio:50,ped_density:500,mugger_ratio:30,side_by_side_walker_ratio:30,hansya_char_ratio:50,police_ped_ratio:120},{id:"zone_sw",name:"下町・工業南西",rect:{x:0,y:D,w:L,h:D},car_density:550,good_car_ratio:150,bad_car_ratio:550,police_car_ratio:60,hansya_car_ratio:160,carthief_ratio:80,ped_density:550,mugger_ratio:100,side_by_side_walker_ratio:20,hansya_char_ratio:180,police_ped_ratio:50,hansyaId:"hansya_beta"},{id:"zone_se",name:"歓楽・湾岸南東",rect:{x:L,y:D,w:L,h:D},car_density:600,good_car_ratio:300,bad_car_ratio:400,police_car_ratio:80,hansya_car_ratio:140,carthief_ratio:80,ped_density:650,mugger_ratio:80,side_by_side_walker_ratio:40,hansya_char_ratio:140,police_ped_ratio:60,hansyaId:"hansya_gamma"}],V=[{id:"fac_police_1",kind:"police_station",x:S*.25,y:P*.25,radius:40},{id:"fac_fire_1",kind:"fire_station",x:S*.75,y:P*.25,radius:40},{id:"fac_hospital_1",kind:"hospital",x:S*.25,y:P*.75,radius:40},{id:"fac_church_1",kind:"church",x:S*.5,y:P*.5,radius:24}];for(let Ot=0;Ot<Math.min(4,v.length);Ot++){const O=v[Ot];V.push({id:`fac_bus_${Ot}`,kind:"bus_stop",x:O.x+h*2,y:O.y,radius:24})}const H=[{id:"hansya_alpha",name:"ザイバツ・コーポレーション",rect:{x:0,y:0,w:L,h:D},colorHex:9647082,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"smg",hate:"rocket"}},{id:"hansya_beta",name:"ヤクザ・シンジケート",rect:{x:0,y:D,w:L,h:D},colorHex:2450411,hostileHansyaIds:["hansya_alpha","hansya_gamma"],weapons:{basic:"pistol",angry:"shotgun",hate:"flamethrower"}},{id:"hansya_gamma",name:"ルーニー・反社勢",rect:{x:L,y:D,w:L,h:D},colorHex:1483594,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"dual_pistol",hate:"molotov"}}],Y=F5(p,e,M),k={};for(const Ot of xx)k[Ot]={...q5[Ot],...e.biomeSpawns?.[Ot]??{}};const{tiles:j,heights:ot,baseElevations:at,slopeTiles:wt,elevatedTiles:At,elevatedHeights:X,medianTiles:K,sidewalkStyles:ct,biomes:nt,crosswalks:xt,roadMask:bt,roadArrows:Lt,stopLines:Qt,tunnelBlockers:Ut}=p;return{id:a,width:c,height:l,chunkSize:u,tileSize:h,tiles:j,heights:ot,baseElevations:at,slopeTiles:wt,elevatedTiles:At,elevatedHeights:X,medianTiles:K,sidewalkStyles:ct,biomes:nt,crosswalks:xt,roadMask:bt,roadArrows:Lt,stopLines:Qt,tunnelBlockers:Ut,blocks:x,topology:e,blockOverrides:t,manualPatches:n,spawnPoints:A,vehicleSpawns:C,pickupSpawns:y,paintShops:b,crushers:w,trainLoopWaypoints:M,mapZones:B,biomeSpawns:k,facilityZones:V,trafficLightZones:v,hansyaZones:H,trainStations:Y}}var Te=Uint8Array,en=Uint16Array,ud=Int32Array,sl=new Te([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),rl=new Te([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Vh=new Te([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),yx=function(e,t){for(var n=new en(31),i=0;i<31;++i)n[i]=t+=1<<e[i-1];for(var o=new ud(n[30]),i=1;i<30;++i)for(var s=n[i];s<n[i+1];++s)o[s]=s-n[i]<<5|i;return{b:n,r:o}},Ex=yx(sl,2),wx=Ex.b,Xh=Ex.r;wx[28]=258,Xh[258]=28;var Tx=yx(rl,0),Z5=Tx.b,vg=Tx.r,Yh=new en(32768);for(var me=0;me<32768;++me){var vi=(me&43690)>>1|(me&21845)<<1;vi=(vi&52428)>>2|(vi&13107)<<2,vi=(vi&61680)>>4|(vi&3855)<<4,Yh[me]=((vi&65280)>>8|(vi&255)<<8)>>1}var zn=(function(e,t,n){for(var i=e.length,o=0,s=new en(t);o<i;++o)e[o]&&++s[e[o]-1];var r=new en(t);for(o=1;o<t;++o)r[o]=r[o-1]+s[o-1]<<1;var a;if(n){a=new en(1<<t);var c=15-t;for(o=0;o<i;++o)if(e[o])for(var l=o<<4|e[o],u=t-e[o],h=r[e[o]-1]++<<u,f=h|(1<<u)-1;h<=f;++h)a[Yh[h]>>c]=l}else for(a=new en(i),o=0;o<i;++o)e[o]&&(a[o]=Yh[r[e[o]-1]++]>>15-e[o]);return a}),Hi=new Te(288);for(var me=0;me<144;++me)Hi[me]=8;for(var me=144;me<256;++me)Hi[me]=9;for(var me=256;me<280;++me)Hi[me]=7;for(var me=280;me<288;++me)Hi[me]=8;var Lr=new Te(32);for(var me=0;me<32;++me)Lr[me]=5;var J5=zn(Hi,9,0),Q5=zn(Hi,9,1),j5=zn(Lr,5,0),tB=zn(Lr,5,1),mu=function(e){for(var t=e[0],n=1;n<e.length;++n)e[n]>t&&(t=e[n]);return t},En=function(e,t,n){var i=t/8|0;return(e[i]|e[i+1]<<8)>>(t&7)&n},gu=function(e,t){var n=t/8|0;return(e[n]|e[n+1]<<8|e[n+2]<<16)>>(t&7)},hd=function(e){return(e+7)/8|0},al=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new Te(e.subarray(t,n))},eB=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],ln=function(e,t,n){var i=new Error(t||eB[e]);if(i.code=e,Error.captureStackTrace&&Error.captureStackTrace(i,ln),!n)throw i;return i},nB=function(e,t,n,i){var o=e.length,s=0;if(!o||t.f&&!t.l)return n||new Te(0);var r=!n,a=r||t.i!=2,c=t.i;r&&(n=new Te(o*3));var l=function(Qt){var Ut=n.length;if(Qt>Ut){var Ot=new Te(Math.max(Ut*2,Qt));Ot.set(n),n=Ot}},u=t.f||0,h=t.p||0,f=t.b||0,d=t.l,p=t.d,g=t.m,m=t.n,_=o*8;do{if(!d){u=En(e,h,1);var v=En(e,h+1,3);if(h+=3,v)if(v==1)d=Q5,p=tB,g=9,m=5;else if(v==2){var w=En(e,h,31)+257,A=En(e,h+10,15)+4,C=w+En(e,h+5,31)+1;h+=14;for(var y=new Te(C),S=new Te(19),P=0;P<A;++P)S[Vh[P]]=En(e,h+P*3,7);h+=A*3;for(var L=mu(S),D=(1<<L)-1,B=zn(S,L,1),P=0;P<C;){var V=B[En(e,h,D)];h+=V&15;var x=V>>4;if(x<16)y[P++]=x;else{var H=0,Y=0;for(x==16?(Y=3+En(e,h,3),h+=2,H=y[P-1]):x==17?(Y=3+En(e,h,7),h+=3):x==18&&(Y=11+En(e,h,127),h+=7);Y--;)y[P++]=H}}var k=y.subarray(0,w),j=y.subarray(w);g=mu(k),m=mu(j),d=zn(k,g,1),p=zn(j,m,1)}else ln(1);else{var x=hd(h)+4,M=e[x-4]|e[x-3]<<8,b=x+M;if(b>o){c&&ln(0);break}a&&l(f+M),n.set(e.subarray(x,b),f),t.b=f+=M,t.p=h=b*8,t.f=u;continue}if(h>_){c&&ln(0);break}}a&&l(f+131072);for(var ot=(1<<g)-1,at=(1<<m)-1,wt=h;;wt=h){var H=d[gu(e,h)&ot],At=H>>4;if(h+=H&15,h>_){c&&ln(0);break}if(H||ln(2),At<256)n[f++]=At;else if(At==256){wt=h,d=null;break}else{var X=At-254;if(At>264){var P=At-257,K=sl[P];X=En(e,h,(1<<K)-1)+wx[P],h+=K}var ct=p[gu(e,h)&at],nt=ct>>4;ct||ln(3),h+=ct&15;var j=Z5[nt];if(nt>3){var K=rl[nt];j+=gu(e,h)&(1<<K)-1,h+=K}if(h>_){c&&ln(0);break}a&&l(f+131072);var xt=f+X;if(f<j){var bt=s-j,Lt=Math.min(j,xt);for(bt+f<0&&ln(3);f<Lt;++f)n[f]=i[bt+f]}for(;f<xt;++f)n[f]=n[f-j]}}t.l=d,t.p=wt,t.b=f,t.f=u,d&&(u=1,t.m=g,t.d=p,t.n=m)}while(!u);return f!=n.length&&r?al(n,0,f):n.subarray(0,f)},jn=function(e,t,n){n<<=t&7;var i=t/8|0;e[i]|=n,e[i+1]|=n>>8},Ks=function(e,t,n){n<<=t&7;var i=t/8|0;e[i]|=n,e[i+1]|=n>>8,e[i+2]|=n>>16},_u=function(e,t){for(var n=[],i=0;i<e.length;++i)e[i]&&n.push({s:i,f:e[i]});var o=n.length,s=n.slice();if(!o)return{t:bx,l:0};if(o==1){var r=new Te(n[0].s+1);return r[n[0].s]=1,{t:r,l:1}}n.sort(function(b,w){return b.f-w.f}),n.push({s:-1,f:25001});var a=n[0],c=n[1],l=0,u=1,h=2;for(n[0]={s:-1,f:a.f+c.f,l:a,r:c};u!=o-1;)a=n[n[l].f<n[h].f?l++:h++],c=n[l!=u&&n[l].f<n[h].f?l++:h++],n[u++]={s:-1,f:a.f+c.f,l:a,r:c};for(var f=s[0].s,i=1;i<o;++i)s[i].s>f&&(f=s[i].s);var d=new en(f+1),p=$h(n[u-1],d,0);if(p>t){var i=0,g=0,m=p-t,_=1<<m;for(s.sort(function(w,A){return d[A.s]-d[w.s]||w.f-A.f});i<o;++i){var v=s[i].s;if(d[v]>t)g+=_-(1<<p-d[v]),d[v]=t;else break}for(g>>=m;g>0;){var x=s[i].s;d[x]<t?g-=1<<t-d[x]++-1:++i}for(;i>=0&&g;--i){var M=s[i].s;d[M]==t&&(--d[M],++g)}p=t}return{t:new Te(d),l:p}},$h=function(e,t,n){return e.s==-1?Math.max($h(e.l,t,n+1),$h(e.r,t,n+1)):t[e.s]=n},Sg=function(e){for(var t=e.length;t&&!e[--t];);for(var n=new en(++t),i=0,o=e[0],s=1,r=function(c){n[i++]=c},a=1;a<=t;++a)if(e[a]==o&&a!=t)++s;else{if(!o&&s>2){for(;s>138;s-=138)r(32754);s>2&&(r(s>10?s-11<<5|28690:s-3<<5|12305),s=0)}else if(s>3){for(r(o),--s;s>6;s-=6)r(8304);s>2&&(r(s-3<<5|8208),s=0)}for(;s--;)r(o);s=1,o=e[a]}return{c:n.subarray(0,i),n:t}},Zs=function(e,t){for(var n=0,i=0;i<t.length;++i)n+=e[i]*t[i];return n},Ax=function(e,t,n){var i=n.length,o=hd(t+2);e[o]=i&255,e[o+1]=i>>8,e[o+2]=e[o]^255,e[o+3]=e[o+1]^255;for(var s=0;s<i;++s)e[o+s+4]=n[s];return(o+4+i)*8},yg=function(e,t,n,i,o,s,r,a,c,l,u){jn(t,u++,n),++o[256];for(var h=_u(o,15),f=h.t,d=h.l,p=_u(s,15),g=p.t,m=p.l,_=Sg(f),v=_.c,x=_.n,M=Sg(g),b=M.c,w=M.n,A=new en(19),C=0;C<v.length;++C)++A[v[C]&31];for(var C=0;C<b.length;++C)++A[b[C]&31];for(var y=_u(A,7),S=y.t,P=y.l,L=19;L>4&&!S[Vh[L-1]];--L);var D=l+5<<3,B=Zs(o,Hi)+Zs(s,Lr)+r,V=Zs(o,f)+Zs(s,g)+r+14+3*L+Zs(A,S)+2*A[16]+3*A[17]+7*A[18];if(c>=0&&D<=B&&D<=V)return Ax(t,u,e.subarray(c,c+l));var H,Y,k,j;if(jn(t,u,1+(V<B)),u+=2,V<B){H=zn(f,d,0),Y=f,k=zn(g,m,0),j=g;var ot=zn(S,P,0);jn(t,u,x-257),jn(t,u+5,w-1),jn(t,u+10,L-4),u+=14;for(var C=0;C<L;++C)jn(t,u+3*C,S[Vh[C]]);u+=3*L;for(var at=[v,b],wt=0;wt<2;++wt)for(var At=at[wt],C=0;C<At.length;++C){var X=At[C]&31;jn(t,u,ot[X]),u+=S[X],X>15&&(jn(t,u,At[C]>>5&127),u+=At[C]>>12)}}else H=J5,Y=Hi,k=j5,j=Lr;for(var C=0;C<a;++C){var K=i[C];if(K>255){var X=K>>18&31;Ks(t,u,H[X+257]),u+=Y[X+257],X>7&&(jn(t,u,K>>23&31),u+=sl[X]);var ct=K&31;Ks(t,u,k[ct]),u+=j[ct],ct>3&&(Ks(t,u,K>>5&8191),u+=rl[ct])}else Ks(t,u,H[K]),u+=Y[K]}return Ks(t,u,H[256]),u+Y[256]},iB=new ud([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),bx=new Te(0),oB=function(e,t,n,i,o,s){var r=s.z||e.length,a=new Te(i+r+5*(1+Math.ceil(r/7e3))+o),c=a.subarray(i,a.length-o),l=s.l,u=(s.r||0)&7;if(t){u&&(c[0]=s.r>>3);for(var h=iB[t-1],f=h>>13,d=h&8191,p=(1<<n)-1,g=s.p||new en(32768),m=s.h||new en(p+1),_=Math.ceil(n/3),v=2*_,x=function(O){return(e[O]^e[O+1]<<_^e[O+2]<<v)&p},M=new ud(25e3),b=new en(288),w=new en(32),A=0,C=0,y=s.i||0,S=0,P=s.w||0,L=0;y+2<r;++y){var D=x(y),B=y&32767,V=m[D];if(g[B]=V,m[D]=B,P<=y){var H=r-y;if((A>7e3||S>24576)&&(H>423||!l)){u=yg(e,c,0,M,b,w,C,S,L,y-L,u),S=A=C=0,L=y;for(var Y=0;Y<286;++Y)b[Y]=0;for(var Y=0;Y<30;++Y)w[Y]=0}var k=2,j=0,ot=d,at=B-V&32767;if(H>2&&D==x(y-at))for(var wt=Math.min(f,H)-1,At=Math.min(32767,y),X=Math.min(258,H);at<=At&&--ot&&B!=V;){if(e[y+k]==e[y+k-at]){for(var K=0;K<X&&e[y+K]==e[y+K-at];++K);if(K>k){if(k=K,j=at,K>wt)break;for(var ct=Math.min(at,K-2),nt=0,Y=0;Y<ct;++Y){var xt=y-at+Y&32767,bt=g[xt],Lt=xt-bt&32767;Lt>nt&&(nt=Lt,V=xt)}}}B=V,V=g[B],at+=B-V&32767}if(j){M[S++]=268435456|Xh[k]<<18|vg[j];var Qt=Xh[k]&31,Ut=vg[j]&31;C+=sl[Qt]+rl[Ut],++b[257+Qt],++w[Ut],P=y+k,++A}else M[S++]=e[y],++b[e[y]]}}for(y=Math.max(y,P);y<r;++y)M[S++]=e[y],++b[e[y]];u=yg(e,c,l,M,b,w,C,S,L,y-L,u),l||(s.r=u&7|c[u/8|0]<<3,u-=7,s.h=m,s.p=g,s.i=y,s.w=P)}else{for(var y=s.w||0;y<r+l;y+=65535){var Ot=y+65535;Ot>=r&&(c[u/8|0]=l,Ot=r),u=Ax(c,u+1,e.subarray(y,Ot))}s.i=r}return al(a,0,i+hd(u)+o)},sB=(function(){for(var e=new Int32Array(256),t=0;t<256;++t){for(var n=t,i=9;--i;)n=(n&1&&-306674912)^n>>>1;e[t]=n}return e})(),rB=function(){var e=-1;return{p:function(t){for(var n=e,i=0;i<t.length;++i)n=sB[n&255^t[i]]^n>>>8;e=n},d:function(){return~e}}},aB=function(e,t,n,i,o){if(!o&&(o={l:1},t.dictionary)){var s=t.dictionary.subarray(-32768),r=new Te(s.length+e.length);r.set(s),r.set(e,s.length),e=r,o.w=s.length}return oB(e,t.level==null?6:t.level,t.mem==null?o.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+t.mem,n,i,o)},qh=function(e,t,n){for(;n;++t)e[t]=n,n>>>=8},cB=function(e,t){var n=t.filename;if(e[0]=31,e[1]=139,e[2]=8,e[8]=t.level<2?4:t.level==9?2:0,e[9]=3,t.mtime!=0&&qh(e,4,Math.floor(new Date(t.mtime||Date.now())/1e3)),n){e[3]=8;for(var i=0;i<=n.length;++i)e[i+10]=n.charCodeAt(i)}},lB=function(e){(e[0]!=31||e[1]!=139||e[2]!=8)&&ln(6,"invalid gzip data");var t=e[3],n=10;t&4&&(n+=(e[10]|e[11]<<8)+2);for(var i=(t>>3&1)+(t>>4&1);i>0;i-=!e[n++]);return n+(t&2)},uB=function(e){var t=e.length;return(e[t-4]|e[t-3]<<8|e[t-2]<<16|e[t-1]<<24)>>>0},hB=function(e){return 10+(e.filename?e.filename.length+1:0)};function fB(e,t){t||(t={});var n=rB(),i=e.length;n.p(e);var o=aB(e,t,hB(t),8),s=o.length;return cB(o,t),qh(o,s-8,n.d()),qh(o,s-4,i),o}function dB(e,t){var n=lB(e);return n+8>e.length&&ln(6,"invalid gzip data"),nB(e.subarray(n,-8),{i:2},new Te(uB(e)),t)}var Eg=typeof TextEncoder<"u"&&new TextEncoder,Kh=typeof TextDecoder<"u"&&new TextDecoder,pB=0;try{Kh.decode(bx,{stream:!0}),pB=1}catch{}var mB=function(e){for(var t="",n=0;;){var i=e[n++],o=(i>127)+(i>223)+(i>239);if(n+o>e.length)return{s:t,r:al(e,n-1)};o?o==3?(i=((i&15)<<18|(e[n++]&63)<<12|(e[n++]&63)<<6|e[n++]&63)-65536,t+=String.fromCharCode(55296|i>>10,56320|i&1023)):o&1?t+=String.fromCharCode((i&31)<<6|e[n++]&63):t+=String.fromCharCode((i&15)<<12|(e[n++]&63)<<6|e[n++]&63):t+=String.fromCharCode(i)}};function H4(e,t){var n;if(Eg)return Eg.encode(e);for(var i=e.length,o=new Te(e.length+(e.length>>1)),s=0,r=function(l){o[s++]=l},n=0;n<i;++n){if(s+5>o.length){var a=new Te(s+8+(i-n<<1));a.set(o),o=a}var c=e.charCodeAt(n);c<128||t?r(c):c<2048?(r(192|c>>6),r(128|c&63)):c>55295&&c<57344?(c=65536+(c&1047552)|e.charCodeAt(++n)&1023,r(240|c>>18),r(128|c>>12&63),r(128|c>>6&63),r(128|c&63)):(r(224|c>>12),r(128|c>>6&63),r(128|c&63))}return al(o,0,s)}function z4(e,t){var n;if(Kh)return Kh.decode(e);var i=mB(e),o=i.s,n=i.r;return n.length&&ln(8),o}const Gn=512,Rx=new TextEncoder,gB=new TextDecoder;function tc(e,t,n,i){const o=Rx.encode(i),s=Math.min(o.length,n);e.set(o.subarray(0,s),t)}function Js(e,t,n,i){const o=i.toString(8).padStart(n-1,"0");tc(e,t,n-1,o),e[t+n-1]=0}function Mu(e,t,n){let i=t;const o=t+n;for(;i<o&&e[i]!==0;)i++;return gB.decode(e.subarray(t,i))}function _B(e,t){const n=new Uint8Array(Gn),i=Rx.encode(e);if(i.length>100)throw new Error(`tar entry name exceeds 100 bytes: ${e}`);n.set(i,0),Js(n,100,8,420),Js(n,108,8,0),Js(n,116,8,0),Js(n,124,12,t),Js(n,136,12,0),n.fill(32,148,156),n[156]=48,tc(n,257,6,"ustar\0"),tc(n,263,2,"00");let o=0;for(let r=0;r<Gn;r++)o+=n[r];const s=o.toString(8).padStart(6,"0");return tc(n,148,6,s),n[154]=0,n[155]=32,n}function Zh(e){return Math.ceil(e/Gn)*Gn}function MB(e){let t=Gn*2;for(const o of e)t+=Gn+Zh(o.data.byteLength);const n=new Uint8Array(t);let i=0;for(const o of e){const s=_B(o.name,o.data.byteLength);n.set(s,i),i+=Gn,n.set(o.data,i),i+=Zh(o.data.byteLength)}return n}function xB(e,t){for(let n=0;n<Gn;n++)if(e[t+n]!==0)return!1;return!0}function vB(e){const t=[];let n=0;for(;n+Gn<=e.byteLength&&!xB(e,n);){const i=Mu(e,n,100),o=Mu(e,n+345,155),s=o?`${o}/${i}`:i,r=Mu(e,n+124,12).trim(),a=Number.parseInt(r||"0",8),c=e[n+156];n+=Gn;const l=n+a;if(l>e.byteLength)throw new Error(`Unexpected EOF while reading tar entry "${s}"`);(c===48||c===0)&&t.push({name:s,data:e.slice(n,l)}),n+=Zh(a)}return t}function SB(e,t){const n=QA(e,t),i=MB(n);return fB(i,{level:6})}function yB(e){return e.byteLength>=2&&e[0]===31&&e[1]===139}function EB(e){return e.byteLength<512?!1:e[257]===117&&e[258]===115&&e[259]===116&&e[260]===97&&e[261]===114}function wB(e){let t;if(yB(e))t=dB(e);else if(EB(e))t=e;else throw new Error(`Invalid v4 map archive format (expected gzip or tar, got ${e.byteLength} bytes)`);const n=vB(t);return jA(n)}const wg=new TextEncoder,Cx=new TextDecoder;class TB{files=new Map;async readFile(t){const n=this.files.get(t);return n?new Uint8Array(n):null}async writeFile(t,n){this.files.set(t,new Uint8Array(n))}async listSubDirs(t){const n=t.endsWith("/")?t:`${t}/`,i=new Set;for(const o of this.files.keys()){if(!o.startsWith(n))continue;const s=o.slice(n.length),r=s.indexOf("/");r>0&&i.add(s.slice(0,r))}return Array.from(i).sort()}async deleteDir(t){const n=t.endsWith("/")?t:`${t}/`;for(const i of Array.from(this.files.keys()))i.startsWith(n)&&this.files.delete(i)}}class AB{rootPromise=null;getRoot(){if(!this.rootPromise){const t=globalThis.navigator?.storage;if(!t?.getDirectory)return Promise.reject(new Error("OPFS is not supported in this environment"));this.rootPromise=t.getDirectory()}return this.rootPromise}async resolveDir(t,n){let i=await this.getRoot();for(const o of t)try{i=await i.getDirectoryHandle(o,{create:n})}catch{return null}return i}async readFile(t){const n=t.split("/").filter(Boolean),i=n.pop();if(!i)return null;const o=await this.resolveDir(n,!1);if(!o)return null;try{const r=await(await o.getFileHandle(i,{create:!1})).getFile();return new Uint8Array(await r.arrayBuffer())}catch{return null}}async writeFile(t,n){const i=t.split("/").filter(Boolean),o=i.pop();if(!o)throw new Error(`Invalid OPFS file path: ${t}`);const s=await this.resolveDir(i,!0);if(!s)throw new Error(`Failed to resolve OPFS directory for ${t}`);const a=await(await s.getFileHandle(o,{create:!0})).createWritable();await a.write(n),await a.close()}async listSubDirs(t){const n=t.split("/").filter(Boolean),i=await this.resolveDir(n,!1);if(!i)return[];const o=[];for await(const s of i.values())s.kind==="directory"&&o.push(s.name);return o.sort()}async deleteDir(t){const n=t.split("/").filter(Boolean),i=n.pop();if(!i)return;const o=await this.resolveDir(n,!1);if(o)try{await o.removeEntry(i,{recursive:!0})}catch{}}}const bB=new TB,RB=new AB;function CB(){return typeof globalThis.navigator?.storage?.getDirectory=="function"}function kr(){return CB()?RB:bB}function Px(e){return e==="custom"?"maps_custom":"maps_cache"}function cl(e,t){return`${Px(t)}/${e}`}async function Ix(e,t,n,i,o){const s=kr(),r=cl(e,i);await s.writeFile(`${r}/meta.json`,wg.encode(JSON.stringify(t)));const a=16;for(let c=0;c<n.length;c+=a){const l=n.slice(c,c+a);await Promise.all(l.map(u=>s.writeFile(`${r}/chunks/${ro(u.cx,u.cy)}.json`,wg.encode(JSON.stringify(u))))),o?.(Math.min(n.length,c+l.length),n.length)}return t}async function PB(e,t,n="cache",i){const{meta:o,chunks:s}=wB(t),r={...o,id:e,spec:{...o.spec,id:e}};return Ix(e,r,s,n,i)}async function G4(e,t="custom"){const n=e.spec.id||e.id||"untitled",{meta:i,chunks:o}=KA(e);return Ix(n,i,o,t)}async function Hr(e,t="cache"){const n=await kr().readFile(`${cl(e,t)}/meta.json`);return n?JSON.parse(Cx.decode(n)):null}async function Lx(e,t,n,i="cache"){const o=await kr().readFile(`${cl(e,i)}/chunks/${ro(t,n)}.json`);return o?JSON.parse(Cx.decode(o)):null}async function W4(e,t,n,i,o="cache"){const s=await Hr(e,o);if(!s)return null;const r=Math.max(0,Math.floor((t-i)/le)),a=Math.min(s.spec.chunksX-1,Math.floor((t+i)/le)),c=Math.max(0,Math.floor((n-i)/le)),l=Math.min(s.spec.chunksY-1,Math.floor((n+i)/le)),u=[];for(let f=c;f<=l;f++)for(let d=r;d<=a;d++)u.push(Lx(e,d,f,o));const h=await Promise.all(u);return{meta:s,chunks:h.filter(f=>f!==null)}}async function Dx(e,t,n){const i=[];for(let s=0;s<t.spec.chunksY;s++)for(let r=0;r<t.spec.chunksX;r++)i.push(Lx(e,r,s,n));return(await Promise.all(i)).filter(s=>s!==null)}async function Jh(e,t="custom"){const n=await Hr(e,t);if(!n)return null;const i=await Dx(e,n,t);return JA(n,i)}async function V4(e,t){const n=["custom","cache"];for(const i of n){const o=await Hr(e,i);if(!o)continue;const s=await Dx(e,o,i);return SB(o,s)}return null}async function X4(e="custom"){const n=await kr().listSubDirs(Px(e)),i=await Promise.all(n.map(s=>Hr(s,e))),o=[];for(const s of i)s&&o.push({id:s.id,name:s.spec.name,description:s.spec.description,chunksX:s.spec.chunksX,chunksY:s.spec.chunksY,seed:s.spec.seed,hasCircularTrain:!!s.spec.hasCircularTrain,updatedAt:s.updatedAt??0,scope:e});return o.sort((s,r)=>r.updatedAt-s.updatedAt)}async function Y4(e,t="custom"){await kr().deleteDir(cl(e,t))}async function Tg(e,t="custom"){return await Hr(e,t)!==null}class $4{maxCachedRegions;regionLru=new Set;summaries=new Map;playerCx=0;playerCy=0;constructor(t){if(t.maxCachedRegions<1)throw new Error("RegionStreamManager: maxCachedRegions must be >= 1");this.maxCachedRegions=t.maxCachedRegions}updatePlayerPosition(t,n){this.playerCx=Math.floor(t/le),this.playerCy=Math.floor(n/le);for(let i=-2;i<=2;i++)for(let o=-2;o<=2;o++){const s=this.playerCx+o,r=this.playerCy+i;if(s<0||r<0)continue;const a=Math.floor(s/Gp),c=Math.floor(r/Gp);this.touchRegion(`${a}_${c}`)}}touchRegion(t){if(this.regionLru.delete(t),this.regionLru.add(t),this.regionLru.size<=this.maxCachedRegions)return;const[n]=this.regionLru;this.regionLru.delete(n)}getChunkRingState(t,n){const i=Math.abs(t-this.playerCx),o=Math.abs(n-this.playerCy);return i<=1&&o<=1?"active":i<=2&&o<=2?"visual":"summary_only"}getLoadedRegionKeys(){return Array.from(this.regionLru)}setChunkSummary(t){this.summaries.set(`${t.cx}_${t.cy}`,t)}getChunkSummary(t,n){return this.summaries.get(`${t}_${n}`)}evaluateDelayedEvents(t,n,i){const o=this.summaries.get(`${t}_${n}`);if(!o)throw new Error(`ChunkSummary not found for (${t}, ${n})`);const s=Math.max(0,i-o.lastUpdatedTick);return o.lastUpdatedTick=i,{elapsedTicks:s,congestionFactor:o.congestionFactor}}}function q4(e,t){if(typeof BroadcastChannel>"u")throw new Error("BroadcastChannel is not available in this environment");const n=new BroadcastChannel(e);return n.onmessage=i=>{const o=i.data;o?.type==="MAP_PREVIEW_UPDATE"&&o.project&&t({project:o.project,focusCx:o.focusCx??0,focusCy:o.focusCy??0,focusX:o.focusX,focusY:o.focusY})},()=>{n.close()}}const Ss="drafts",Nx="current_project";function fd(e,t){return new Promise((n,i)=>{e.onsuccess=()=>{n(e.result)},e.onerror=()=>{i(e.error??new Error(t))}})}function Ox(e){if(typeof indexedDB>"u")throw new Error("IndexedDB is not available in this environment");const t=indexedDB.open(e,1);return t.onupgradeneeded=()=>{const n=t.result;n.objectStoreNames.contains(Ss)||n.createObjectStore(Ss)},fd(t,"Failed to open IndexedDB")}async function K4(e,t="map-editor-drafts"){const n=await Ox(t);try{const i=n.transaction(Ss,"readwrite").objectStore(Ss);await fd(i.put(structuredClone(e),Nx),"Failed to save draft")}finally{n.close()}}async function Z4(e="map-editor-drafts"){const t=await Ox(e);try{const n=t.transaction(Ss,"readonly").objectStore(Ss);return await fd(n.get(Nx),"Failed to load draft")??null}finally{t.close()}}function IB(e,t,n,i){return t.heightMode==="manual"||!n||e.precomputed?.objectZPrebaked?t.z:(i??sn(e)).meshHeightAt(t.x,t.y)}function LB(e,t){const n=[],i=e.terrainCells.length>0;for(const o of lD(e)){if(!o.kind.startsWith("pickup"))continue;const s=IB(e,o,i,t);n.push({id:o.id,kind:o.kind,x:o.x,y:o.y,z:s})}return n}function DB(e,t,n){const i=[],{chunksX:o,chunksY:s}=e.spec;for(let r=0;r<s;r++)for(let a=0;a<o;a++)n&&!n.has(`${a},${r}`)?i.push(new Float32Array(0)):i.push(a1(e,a,r,t));return i}function NB(e,t){const n=e.terrainCells.length>0?sn(e):void 0,i=DB(e,n,t),o=b1(e.nodes,e.edges,e.terrainCells,e.spec.chunksX,n),s=Ur(e,{chunkKeysFilter:t});o.retainingWalls.length>0&&s.retainingWalls.push(...o.retainingWalls);const r=LB(e,n);return{terrainVertices:i,roadVertices:o.layer1RoadVertices,sidewalkVertices:o.layer1SidewalkVertices,lineVertices:o.layer2LineVertices,decalVertices:o.layer3DecalVertices,markingVertices:o.layer3MarkingVertices,tintVertices:o.layer3TintVertices,tintColors:o.layer3TintColors,planterVertices:o.medianPlanterVertices,planterColors:o.medianPlanterColors,railSleeperVertices:o.railSleeperVertices,railTrackVertices:o.railTrackVertices,viaductPillarCapVertices:o.viaductPillarCapVertices,viaductStructureVertices:o.viaductStructureVertices,viaductDecks:o.viaductDecks,viaductPillars:o.viaductPillars,crosswalkDecals:o.layer3DecalPlacements,pickupMarkers:r,proceduralEnv:s}}const ai=new Map,ys=new Map;class OB extends Error{status=404;mapId;constructor(t){super(`Map "${t}" was not found (404)`),this.name="MapNotFoundError",this.mapId=t}}function J4(e){return ys.get(e)??"cache"}function Q4(e){e?(ai.delete(e),ys.delete(e)):(ai.clear(),ys.clear())}function j4(e,t){ai.set(e,t)}function tG(e){const t=ai.get(e);if(t)return t;const n=globalThis.__v3TestMapLoader;if(n){const i=n(e);if(i)return ai.set(e,i),i}}async function UB(e,t){if(await Tg(e,"custom")){const n=await Jh(e,"custom");if(n)return ys.set(e,"custom"),ai.set(e,n),n}if(!t&&await Tg(e,"cache")){const n=await Jh(e,"cache");if(n)return ys.set(e,"cache"),ai.set(e,n),n}return null}async function FB(e,t){if(typeof fetch>"u")throw new Error(`loadV4MapProject: fetch is unavailable for ${e}`);const n=await fetch(`./maps/v4/${e}.tar.gz`),i=n.headers?.get("content-type")??"";if(n.status===404||i.includes("text/html")){const o=t?await t(e):null;if(!o)throw new OB(e);return o}if(!n.ok)throw new Error(`Failed to load v4 map ${e}: HTTP ${n.status}`);return new Uint8Array(await n.arrayBuffer())}async function BB(e,t={}){if(!t.forceReload){const s=ai.get(e);if(s)return t.onProgress?.("マップデータをキャッシュから準備しました",100),s}t.onProgress?.("OPFS のマップデータを確認しています...",10);const n=await UB(e,!!t.forceReload);if(n)return t.onProgress?.("OPFS からマップデータを読み込みました",100),n;t.onProgress?.("マップデータをダウンロードしています...",20);const i=await FB(e,t.onNotFound);t.onProgress?.("マップデータを OPFS へ展開しています...",40),await PB(e,i,"cache",(s,r)=>{const a=40+Math.round(s/Math.max(1,r)*45);t.onProgress?.(`マップデータを OPFS へ展開しています... (${s}/${r} チャンク)`,a)}),ys.set(e,"cache"),t.onProgress?.("OPFS からマップデータを読み込んでいます...",90);const o=await Jh(e,"cache");if(!o)throw new Error(`Failed to load extracted v4 map ${e} from OPFS`);return ai.set(e,o),t.onProgress?.("マップデータの読み込みが完了しました",100),o}async function eG(e,t){return BB(e,t)}const Lc="_wp_";function kB(e){const t=new Map;for(const i of e){const o=i.id.lastIndexOf(Lc);if(o<=0)continue;const s=i.id.slice(0,o),r=t.get(s)??[];r.push({index:Number(i.id.slice(o+Lc.length)),node:i}),t.set(s,r)}const n=new Map;for(const[i,o]of t)n.set(i,o.sort((s,r)=>s.index-r.index).map(s=>s.node));return n}function HB(e,t){const n=new Set(e.edges.filter(o=>o.kind==="rail").flatMap(o=>[o.from,o.to])),i=[];for(const[o,s]of kB(e.nodes)){if(s.length<2)continue;const r=s.some(l=>n.has(l.id)),a=r&&o.endsWith("_loop");let c="expressway_2l";r&&(c=a?"railway_loop":"railway_line"),i.push({id:o,type:c,elevationOffset:Math.max(1,Math.round(s[0].z/ld)),isOuterBoundary:a,waypoints:s.map(l=>[Math.round(l.x/t),Math.round(l.y/t)])})}return i}function zB(e){const t=new Map(e.nodes.map(i=>[i.id,i])),n=[];for(const i of e.edges){if(i.kind!=="rail"||i.from.includes(Lc)&&i.to.includes(Lc))continue;const o=t.get(i.from),s=t.get(i.to);!o||!s||n.push({points:[{x:o.x,y:o.y},...(i.controlPoints??[]).map(([r,a])=>({x:r,y:a})),{x:s.x,y:s.y}],closed:!1})}return n}function Ux(e,t,n){return{x:Math.max(1,Math.min(e.width-2,Math.round(t/e.ts))),y:Math.max(1,Math.min(e.height-2,Math.round(n/e.ts)))}}function GB(e,t){return e.nodes.filter(n=>!n.id.includes("_wp_")).map(n=>{const i=sn(e).evaluate(n.x,n.y),o=Math.max(0,Math.min(2,Math.round((n.z||i.z)/ld)));return{id:n.id,name:n.id,gridPos:Ux(t,n.x,n.y),elevation:o,biome:"shibuya_neon",hasTrafficLight:!!n.hasTrafficLight}})}function Qh(e,t,n,i,o){return{id:t,from:n,to:i,roadProfile:e.roadProfile,medianStyle:e.medianStyle,sidewalkLeft:e.sidewalkLeft,sidewalkRight:e.sidewalkRight,elevation:1,trafficDensity:.7,routingStyle:o}}function WB(e,t,n,i,o){return{id:t,name:t,gridPos:Ux(e,n,i),elevation:o.elevation,biome:o.biome,hasTrafficLight:!1}}function VB(e,t,n,i,o){const s=Rf(t,n,i),r=Math.min(8,Math.max(2,s.length-1));let a=t.from;for(let c=1;c<r;c++){const l=Math.floor(c*(s.length-1)/r),[u,h]=s[l],f=`${t.id}_cp_${c}`;e.anchors.push(WB(e.g,f,u,h,o)),e.roads.push(Qh(t,`${t.id}_seg_${c-1}`,a,f,"diagonal_allowed")),a=f}e.roads.push(Qh(t,`${t.id}_seg_last`,a,t.to,"diagonal_allowed"))}function XB(e,t,n,i){if(t.elevationMode!=="custom"||e.terrainCells.length===0)return!1;const o=sn(e).evaluate((n.x+i.x)*.5,(n.y+i.y)*.5).z;return(t.customHeightMeters??0)-o<=-2}function YB(e,t){const n=new Map(t.anchors.map(o=>[o.id,o])),i=new Map(e.nodes.map(o=>[o.id,o]));for(const o of e.edges){const s=$B(e,o,n,i);s&&qB(t,o,s)}}function $B(e,t,n,i){if(t.elevationMode==="viaduct")return null;const o=n.get(t.from),s=i.get(t.from),r=i.get(t.to);return!o||!n.get(t.to)||!s||!r||XB(e,t,s,r)?null:{fromAnchor:o,a:s,b:r}}function qB(e,t,n){t.controlPoints.length>0?VB(e,t,n.a,n.b,n.fromAnchor):e.roads.push(Qh(t,t.id,t.from,t.to,"diagonal_allowed"))}function KB(e,t,n){if(t.terrainCells.length!==0)for(let i=0;i<e.height;i++)for(let o=0;o<e.width;o++){const s=sn(t).evaluate((o+.5)*n,(i+.5)*n).z;e.baseElevations[i*e.width+o]=Math.max(0,Math.min(255,Math.round(s/ld)))}}function dd(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(const[s,r]of e)s<t&&(t=s),s>n&&(n=s),r<i&&(i=r),r>o&&(o=r);return{minX:t,maxX:n,minY:i,maxY:o}}function ZB(e){let t=0,n=0;for(const[i,o]of e)t+=i,n+=o;return{cx:t/e.length,cy:n/e.length}}function Fx(e,t,n,i){const o=Math.max(0,Math.floor(t.minX/n)),s=Math.max(0,Math.floor(t.minY/n)),r=Math.min(e.width-1,Math.floor(t.maxX/n)),a=Math.min(e.height-1,Math.floor(t.maxY/n));for(let c=s;c<=a;c++)for(let l=o;l<=r;l++)i(l,c)}function JB(e,t,n){const i=dd(t);Fx(e,i,n,(o,s)=>{const r=o*n,a=r+n,c=s*n,l=c+n;cr(r,c,t)&&cr(a,c,t)&&cr(a,l,t)&&cr(r,l,t)&&pd(e,s*e.width+o)})}function Bx(e){if(e.footprintPolygon&&e.footprintPolygon.length>=3)return e.footprintPolygon;if(e.footprintShape==="rounded_barrel")return Ff(e.x,e.y,e.w,e.d)}function QB(e){const t=e.layers.reduce((i,o)=>Math.max(i,o.zBottom+o.height),e.baseZ)+e.roofHeight,n=Bx(e);return n?[{...dd(n),topZ:t,polygon:n}]:e.collisionParts.map(i=>({minX:i.x-i.w*.5,maxX:i.x+i.w*.5,minY:i.y-i.d*.5,maxY:i.y+i.d*.5,topZ:t}))}function xu(e,t,n,i,o=!1){const s=Math.max(0,Math.min(e.width-1,Math.floor(t/i))),a=Math.max(0,Math.min(e.height-1,Math.floor(n/i)))*e.width+s;if(o&&e.tiles[a]===yt.RAIL){e.tiles[a]=yt.BUILDING;return}pd(e,a)}function jB(e,t,n){for(let s=0;s<e.tiles.length;s++)e.tiles[s]===yt.BUILDING&&(e.tiles[s]=yt.PARK);const{buildings:i,waterPads:o}=Ur(t,{includeVisualDetails:!1});for(const s of o)bg(e,s.x,s.y,s.w,s.d,n,yt.WATER);e.buildingBoxes=i.flatMap(s=>QB(s));for(const s of i){const r=Bx(s);if(r){JB(e,r,n);const{cx:c,cy:l}=ZB(r);xu(e,c,l,n);const u=dd(r);xu(e,(u.minX+u.maxX)*.5,(u.minY+u.maxY)*.5,n);continue}const a=s.kind==="station_complex";for(const c of s.collisionParts)bg(e,c.x,c.y,c.w,c.d,n,yt.BUILDING),xu(e,c.x,c.y,n,a)}}function tk(e,t,n){if(n===yt.BUILDING){pd(e,t);return}(e.tiles[t]===yt.SIDEWALK||e.tiles[t]===yt.PARK)&&(e.tiles[t]=n)}function Ag(e,t,n,i,o){const s=e*t;if(o)return s>=n&&s+t<=i;const r=s+t*.5;return r>=n&&r<=i}function bg(e,t,n,i,o,s,r){const a=t-i*.5,c=t+i*.5,l=n-o*.5,u=n+o*.5,h=r===yt.BUILDING;Fx(e,{minX:a,maxX:c,minY:l,maxY:u},s,(f,d)=>{Ag(d,s,l,u,h)&&Ag(f,s,a,c,h)&&tk(e,d*e.width+f,r)})}const ek=new Set([yt.SIDEWALK,yt.PARK,yt.ROAD]);function pd(e,t){ek.has(e.tiles[t])&&(e.tiles[t]===yt.ROAD&&(e.roadArrows[t]=0,e.stopLines[t]=0,e.crosswalks[t]=0,e.roadMask[t]=0),e.tiles[t]=yt.BUILDING,e.heights[t]=Math.max(2,e.heights[t]))}function nk(e,t,n){e.pickupSpawns=[],e.trafficLightZones=[],e.paintShops=[],e.crushers=[];for(let i=0;i<e.tiles.length;i++)(e.tiles[i]===yt.PAINT_SHOP||e.tiles[i]===yt.CRUSHER)&&(e.tiles[i]=yt.PARK);for(const i of t.objects??[]){const o=Math.max(0,Math.min(e.width-1,Math.floor(i.x/n))),r=Math.max(0,Math.min(e.height-1,Math.floor(i.y/n)))*e.width+o;switch(i.kind){case"pickup_weapon":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"weapon",weaponId:i.weaponId??"pistol"});break;case"pickup_health":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"health"});break;case"pickup_armor":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"armor"});break;case"pickup_powerup":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"powerup",powerupType:"invuln"});break;case"paint_shop":e.paintShops.push({x:i.x,y:i.y}),e.tiles[r]=yt.PAINT_SHOP;break;case"crusher":e.crushers.push({x:i.x,y:i.y}),e.tiles[r]=yt.CRUSHER;break}}ik(e,t)}function ik(e,t){const n=l1(t.nodes,t.edges);for(const i of n)e.trafficLightZones.push({id:`tl_${i.nodeId}`,x:i.x,y:i.y,radius:i.radius,cycleSec:i.isScramble?Pr:jf,phaseOffsetSec:i.phaseOffsetSec,...i.isScramble?{isScramble:!0}:{}});for(const i of t.nodes)i.override==="scramble"&&(e.trafficLightZones.some(o=>Math.hypot(o.x-i.x,o.y-i.y)<=24)||e.trafficLightZones.push({id:`tl_scramble_${i.id}`,x:i.x,y:i.y,radius:24,cycleSec:Pr,phaseOffsetSec:0,isScramble:!0}))}function ok(e,t,n,i){if(!e)return!1;for(const o of e)if(t+i>o.minX&&t-i<o.maxX&&n+i>o.minY&&n-i<o.maxY)return!0;return!1}function md(e,t,n){if(t<1||n<1||t>=e.width-1||n>=e.height-1)return!1;const i=(t+.5)*e.tileSize,o=(n+.5)*e.tileSize,s=e.playableBounds;if(s?.hasBorder&&(i<s.minX+10||i>s.maxX-10||o<s.minY+10||o>s.maxY-10))return!1;for(let r=-1;r<=1;r++)for(let a=-1;a<=1;a++){const c=e.tiles[(n+r)*e.width+(t+a)];if(c===yt.BUILDING||c===yt.WATER)return!1}return!ok(e.buildingBoxes,i,o,.8)}function sk(e,t,n){e.spawnPoints=e.spawnPoints.filter(i=>md(e,Math.floor(i.x/n),Math.floor(i.y/n))),e.spawnPoints.length<6&&rk(e,t,n),lk(e,n)}function rk(e,t,n){for(const i of t.nodes){const o=Math.floor(i.x/n),s=Math.floor(i.y/n);md(e,o,s)&&e.spawnPoints.push({x:(o+.5)*n,y:(s+.5)*n})}}function ak(e,t){let n=1/0;for(const i of t)n=Math.min(n,Math.hypot(e.x-i.x,e.y-i.y));return n}function ck(e,t){const n=[];for(let i=2;i<e.height-2;i+=4)for(let o=2;o<e.width-2;o+=4)md(e,o,i)&&n.push({x:(o+.5)*t,y:(i+.5)*t});return n}function lk(e,t){const n=ck(e,t),i=Math.min(8-e.spawnPoints.length,n.length);for(let o=0;o<i;o++){let s=0,r=-1;for(let c=0;c<n.length;c++){const l=ak(n[c],e.spawnPoints);l>r&&(r=l,s=c)}const[a]=n.splice(s,1);e.spawnPoints.push(a)}}function Rg(e){const t={};for(const n of e.spec.biomes){const i={civilian:Math.max(0,Math.round(n.civilianCount??0)),cop:Math.max(0,Math.round(n.policePedCount??0)),car_thief:Math.max(0,Math.round(n.carthiefCount??0)),mugger:Math.max(0,Math.round(n.muggerCount??0)),side_by_side_walker:Math.max(0,Math.round(n.sideBySideWalkerCount??0)),hansya_member:Math.max(0,Math.round(n.hansyaCharCount??0))},o=i.civilian+i.cop+i.car_thief+i.mugger+i.side_by_side_walker+i.hansya_member,s={good_car:Math.max(0,Math.round(n.goodCarCount??0)),bad_car:Math.max(0,Math.round(n.badCarCount??0)),police:Math.max(0,Math.round(n.policeCarCount??0)),hansya_car:Math.max(0,Math.round(n.hansyaCarCount??0))},r=s.good_car+s.bad_car+s.police+s.hansya_car;t[n.id]={car_density:r>0?600:0,ped_density:o>0?600:0,car_multiplier:n.carMultiplier??1,car_counts:s,ped_counts:i,good_car_ratio:n.goodCarRatio,bad_car_ratio:n.badCarRatio,police_car_ratio:n.policeCarRatio,hansya_car_ratio:n.hansyaCarRatio}}return t}function uk(e){const t=[...xx],n=new Map(t.map((i,o)=>[i,o]));for(const i of e.spec.biomes)n.has(i.id)||(n.set(i.id,t.length),t.push(i.id));return{biomeIds:t,idxOf:n}}function hk(e,t,n){const{biomeIds:i,idxOf:o}=uk(t);e.biomeIds=i;const s=t.chunkBiomes;if(s)for(let r=0;r<e.height;r++){const a=Math.floor(r*n/le);for(let c=0;c<e.width;c++){const l=Math.floor(c*n/le),u=s[`${l},${a}`],h=u!==void 0?o.get(u):void 0;h!==void 0&&(e.biomes[r*e.width+c]=h)}}}const jh=new WeakMap;function kx(e){return{...e,tiles:e.tiles.slice(),buildingBoxes:e.buildingBoxes?.slice(),heights:e.heights.slice(),baseElevations:e.baseElevations.slice(),slopeTiles:e.slopeTiles.slice(),elevatedTiles:e.elevatedTiles.slice(),elevatedHeights:e.elevatedHeights.slice(),medianTiles:e.medianTiles.slice(),sidewalkStyles:e.sidewalkStyles.slice(),biomes:e.biomes.slice(),biomeIds:e.biomeIds?.slice(),crosswalks:e.crosswalks.slice(),roadMask:e.roadMask.slice(),roadArrows:e.roadArrows.slice(),stopLines:e.stopLines.slice(),tunnelBlockers:e.tunnelBlockers.slice(),spawnPoints:e.spawnPoints.slice(),vehicleSpawns:e.vehicleSpawns.slice(),pickupSpawns:e.pickupSpawns.map(t=>({...t})),paintShops:e.paintShops.slice(),crushers:e.crushers.slice(),mapZones:e.mapZones.map(t=>({...t})),facilityZones:e.facilityZones.map(t=>({...t}))}}function fk(e,t){const n=jh.get(e)?.get(t);if(n&&!(n.nodesRef!==e.nodes||n.edgesRef!==e.edges||n.cellsRef!==e.terrainCells))return kx(n.map)}function dk(e,t,n){let i=jh.get(e);i||(i=new Map,jh.set(e,i)),i.set(t,{nodesRef:e.nodes,edgesRef:e.edges,cellsRef:e.terrainCells,map:n})}function nG(e,t){const n=fk(e,t);if(n)return n;const i=e5,o={ts:i,width:Math.max(32,Math.round(e.spec.chunksX*le/i)),height:Math.max(32,Math.round(e.spec.chunksY*le/i))},s={g:o,anchors:GB(e,o),roads:[]};YB(e,s);const r=e.zoningAreas.map(u=>({id:u.id,biome:u.biome||"shibuya_neon",baseElevation:1,polygon:u.polygon.map(([h,f])=>[Math.round(h/i),Math.round(f/i)])})),a={version:"2.0",gridSize:{width:o.width,height:o.height},chunkSize:16,tileMeters:i,anchors:s.anchors,roads:s.roads,elevatedNetworks:HB(e,i),zones:r,biomeSpawns:Rg(e),railPaths:zB(e),stationSites:qF(e.tileRoles)},c=K5(a,{blocks:{}},{patches:[]},t,{seed:e.spec.seed}),l=Tf(e);if(c.playableBounds=l,l.hasBorder){const u=l.maxX-l.minX,h=l.maxY-l.minY;for(const f of c.facilityZones)f.kind==="police_station"?(f.x=l.minX+u*.25,f.y=l.minY+h*.25):f.kind==="fire_station"?(f.x=l.minX+u*.75,f.y=l.minY+h*.25):f.kind==="hospital"&&(f.x=l.minX+u*.25,f.y=l.minY+h*.75)}return KB(c,e,i),c.biomeSpawns=Rg(e),hk(c,e,i),jB(c,e,i),nk(c,e,i),sk(c,e,i),dk(e,t,c),kx(c)}const pk=.04,Hx=.07,mk=.35,Cg=.25,gk=`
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
`,_k=`
attribute vec2 aCell;
attribute float aMask;
attribute vec3 aLandColor;
attribute float aShoreKind;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
`,Mk=`#include <begin_vertex>
vCell = aCell;
vMask = aMask;
vLandColor = aLandColor;
vShoreKind = aShoreKind;
vWaterXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
`,xk=`
uniform float uWaterTime;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
${gk}
`,vk=`#include <color_fragment>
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
`,Sk=`#include <color_fragment>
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
`;function Pg(e,t,n,i){e.onBeforeCompile=o=>{o.uniforms.uWaterTime=n??{value:0},o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
${_k}`).replace("#include <begin_vertex>",Mk),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
${xk}`).replace("#include <color_fragment>",t).replace("#include <emissivemap_fragment>",i==="dual-grid-water"?`#include <emissivemap_fragment>
totalEmissiveRadiance += waterGlint;`:"#include <emissivemap_fragment>")},e.customProgramCacheKey=()=>i}function Ig(e,t){const n=e.length,i=new Float32Array(n*12),o=new Float32Array(n*12),s=new Float32Array(n*8),r=new Float32Array(n*4),a=new Float32Array(n*12),c=new Float32Array(n*4),l=[],u=[[-1,-1],[1,-1],[-1,1],[1,1]],h=new ft;e.forEach((d,p)=>{const g=d.size*.5;h.setHex(d.landColorHex),u.forEach(([_,v],x)=>{const M=p*4+x;i.set([d.cx+_*g,d.zCorners[x]+t,d.cy+v*g],M*3),o.set([0,1,0],M*3),s.set([_,v],M*2),r[M]=d.mask,a.set([h.r,h.g,h.b],M*3),c[M]=d.mode==="plaza_wall"?1:0});const m=p*4;l.push(m,m+2,m+3,m,m+3,m+1)});const f=new ce;return f.setAttribute("position",new Ht(i,3)),f.setAttribute("normal",new Ht(o,3)),f.setAttribute("aCell",new Ht(s,2)),f.setAttribute("aMask",new Ht(r,1)),f.setAttribute("aLandColor",new Ht(a,3)),f.setAttribute("aShoreKind",new Ht(c,1)),f.setIndex(l),f.computeBoundingSphere(),f}function yk(e){const t=[];for(const n of e){if(n.mode!=="plaza_wall"||n.mask===15)continue;const i=n.size*.5,o=(n.zCorners[0]+n.zCorners[1]+n.zCorners[2]+n.zCorners[3])/4+Hx;for(const s of FC(n.mask))t.push({x0:n.cx+s.x0*i,y0:n.cy+s.y0*i,x1:n.cx+s.x1*i,y1:n.cy+s.y1*i,zBottom:o-.04,zTop:o+mk,batterX:s.nx*Cg,batterY:s.ny*Cg})}return t}function Ek(e,t,n,i){if(e.length===0)return{bedMesh:null,waterMesh:null,wallMesh:null};const o=new Be({side:Kt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1});Pg(o,vk,i,"dual-grid-bed");const s=new Be({side:Kt,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});Pg(s,Sk,i,"dual-grid-water");const r=new Nt(Ig(e,pk),o),a=new Nt(Ig(e,Hx),s);a.renderOrder=1;const c=yk(e),l=c.length>0?cx(c,t,n):null;return{bedMesh:r,waterMesh:a,wallMesh:l}}const wk=2.4,Lg=.5,Tk=.3,Ak=.2,bk=21;function Rk(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t}function Ck(e){const t=[];for(const n of e){const i=t[t.length-1];(!i||i[0]!==n[0]||i[1]!==n[1])&&t.push([n[0],n[1]])}for(;t.length>1&&t[0][0]===t[t.length-1][0]&&t[0][1]===t[t.length-1][1];)t.pop();return t}function Pk(e,t=wk,n=Lg){const i=Ck(e),o=i.length;if(o<3)return new Float32Array(0);const s=Rk(i)>=0?1:-1,r=[];for(let h=0;h<o;h++){const[f,d]=i[h],[p,g]=i[(h+1)%o],m=Math.hypot(p-f,g-d);r.push([(g-d)/m*s,-(p-f)/m*s])}const a=[[0,n],[t*Tk,n*(Ak/Lg)],[t,0]],c=new Float32Array(o*bk*3);let l=0;const u=(h,f,d)=>{c[l++]=h,c[l++]=f,c[l++]=d};for(let h=0;h<o;h++){const[f,d]=i[h],[p,g]=i[(h+1)%o],[m,_]=r[h],[v,x]=r[(h+1)%o];for(let M=0;M+1<a.length;M++){const[b,w]=a[M],[A,C]=a[M+1];u(f+m*b,d+_*b,w),u(p+m*b,g+_*b,w),u(p+m*A,g+_*A,C),u(f+m*b,d+_*b,w),u(p+m*A,g+_*A,C),u(f+m*A,d+_*A,C),b===0?u(p,g,w):(u(p+m*b,g+_*b,w),u(p+v*b,g+x*b,w),u(p+v*A,g+x*A,C),u(p+m*b,g+_*b,w)),u(p+m*A,g+_*A,C),u(p+v*A,g+x*A,C)}}return c}function Ik(e,t){const n=new Uint8Array(e*e*4);for(let o=0;o<e;o++)for(let s=0;s<e;s++){const r=Math.hypot((s+.5)/e-.5,(o+.5)/e-.5)*2;n.set([255,255,255,Math.round(Math.max(0,Math.min(1,t(r)))*255)],(o*e+s)*4)}const i=new Mo(n,e,e);return i.needsUpdate=!0,i}const Lk=bc+on,zx=.3,ll=2,Gx=1,Dk=2;function gd(e){return{color:1976635,transparent:!0,opacity:zx,depthWrite:!1,side:Kt,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,stencilWrite:!0,stencilRef:e,stencilFuncMask:e,stencilWriteMask:e,stencilFunc:Kv,stencilZPass:qv}}let Oa=null;const Nk=zx*.5;let Qs=null;function Ok(){return Oa||(Oa=new Xe(gd(Gx)),QM(Oa)),Oa}function Wx(){if(Qs)return Qs;const e=Ik(32,t=>Math.min(1,Math.max(0,.5+(1-t)*4)));return e.magFilter=xe,e.minFilter=xe,e.needsUpdate=!0,Qs=new Xe({...gd(Dk),map:e,alphaTest:Nk}),QM(Qs,!0),Qs}function _d(e,t){e&&(e.radius+=t*Lk)}function Vx(e,t){if(e.length===0)return null;const n=new ce;n.setAttribute("position",new Ht(e,3));const i=t??new Float32Array(e.length/3);n.setAttribute("shadowH",new Ht(i,1)),n.computeBoundingSphere();let o=0;for(const r of i)o=Math.max(o,r);_d(n.boundingSphere,o);const s=new Nt(n,Ok());return s.renderOrder=ll,s}function Dg(e,t,n,i,o){const s=i*on,r=t+Re.x*s,a=n+Re.y*s;e.pos.push(r,o(r,a)+fo,a),e.h.push(i)}function Xx(e,t,n,i,o){for(const s of[n,i])for(let r=1;r+1<t.length;r++)for(const a of[0,r,r+1])Dg(e,t[a][0],t[a][1],s,o);for(let s=0;s<t.length;s++){const r=t[s],a=t[(s+1)%t.length];for(const[c,l]of[[r,n],[a,n],[a,i],[r,n],[a,i],[r,i]])Dg(e,c[0],c[1],l,o)}}function Md(e,t){const n={pos:[],h:[]};for(const i of e)i.polygon.length<3||Xx(n,i.polygon,Math.max(0,i.baseHeight??0),Math.max(0,i.height),t);return Vx(new Float32Array(n.pos),new Float32Array(n.h))}const Uk=`attribute float shadowH;
attribute vec4 roofClip;
attribute vec2 roofAxis;
uniform vec2 uShadowDelta;
`,Fk=`#include <begin_vertex>
transformed.xz += uShadowDelta * shadowH;
vec2 roofSide = vec2(-roofAxis.y, roofAxis.x);
vec2 roofD = transformed.xz - roofClip.xy;
vec2 roofUv = clamp(vec2(dot(roofD, roofAxis), dot(roofD, roofSide)), -roofClip.zw, roofClip.zw);
transformed.xz = roofClip.xy + roofUv.x * roofAxis + roofUv.y * roofSide;
`;let vu=null;function Bk(){if(vu)return vu;const e=new Xe({...gd(Gx),color:0,opacity:gL});return Rs(e,"rooftopShadowAttached","rooftopShadow",t=>{t.uniforms.uShadowDelta=ZM().uShadowDelta,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
${Uk}`).replace("#include <begin_vertex>",Fk)}),jM(e),vu=e,e}function kk(e){const t={pos:[],h:[]},n=[],i=[];let o=0;for(const a of e){if(a.poly.length<3)continue;const c=t.h.length,l=a.z-fo;Xx(t,a.poly,0,a.h,()=>l);for(let u=c;u<t.h.length;u++)n.push(a.clip.cx,a.clip.cy,a.clip.hx,a.clip.hy),i.push(a.clip.ux,a.clip.uy);o=Math.max(o,a.h)}if(t.pos.length===0)return null;const s=new ce;s.setAttribute("position",new Ht(new Float32Array(t.pos),3)),s.setAttribute("shadowH",new Ht(new Float32Array(t.h),1)),s.setAttribute("roofClip",new Ht(new Float32Array(n),4)),s.setAttribute("roofAxis",new Ht(new Float32Array(i),2)),s.computeBoundingSphere(),_d(s.boundingSphere,o);const r=new Nt(s,Bk());return r.name="rooftopShadows",r.renderOrder=ll,r}let Ng=null;function Hk(){return Ng??=new Xe({color:16777215,vertexColors:!0,transparent:!0,depthWrite:!1,side:Kt,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),Ng}function zk(e,t){const n=e.map(l=>Pk(l.polygon)),i=n.reduce((l,u)=>l+u.length/3,0);if(i===0)return null;const o=new Float32Array(i*3),s=new Float32Array(i*4);let r=0;for(const l of n)for(let u=0;u<l.length;u+=3,r++)o[r*3]=l[u],o[r*3+1]=t(l[u],l[u+1])+fo,o[r*3+2]=l[u+1],s[r*4+3]=l[u+2];const a=new ce;a.setAttribute("position",new Ht(o,3)),a.setAttribute("color",new Ht(s,4)),a.computeBoundingSphere();const c=new Nt(a,Hk());return c.renderOrder=ll,c}function Gk(e,t,n,i,o,s){if(e.rotation.order="YZX",!s)return e.position.set(t,i+fo,n),e.rotation.set(0,0,0),{slopeX:0,slopeY:0};const r=Math.max(.25,o*.5),a=s(t-r,n),c=s(t+r,n),l=s(t,n-r),u=s(t,n+r),h=(a+c+l+u)*.25,f=(c-a)/(r*2),d=(u-l)/(r*2),p=Math.atan2(c-a,r*2),g=-Math.atan2(u-l,r*2),m=Math.sin(p),_=Math.cos(p),v=Math.sin(g),x=Math.cos(g);let M=0;for(const b of[-1,-.5,0,.5,1])for(const w of[-1,-.5,0,.5,1]){const A=b*r*_+w*r*v*m,C=w*r*x,y=s(t+A,n+C),S=h+b*r*m-w*r*v*_;y-S>M&&(M=y-S)}return e.position.set(t,h+M+fo,n),e.rotation.set(g,0,p),{slopeX:f,slopeY:d}}function Yx(e,t){if(e.length===0)return null;const n=new zi(1,1,4,4);n.rotateX(-Math.PI/2);const i=new xo(n,Wx(),e.length),o=new Me,s=new Float32Array(e.length),r=new Float32Array(e.length*2);let a=0;return e.forEach((c,l)=>{s[l]=c.casterHeight,a=Math.max(a,c.casterHeight);const u=c.casterHeight*on,h=Gk(o,c.x+Re.x*u,c.y+Re.y*u,c.z,c.size,t);r[l*2]=h.slopeX,r[l*2+1]=h.slopeY,o.scale.set(c.size,1,c.size),o.updateMatrix(),i.setMatrixAt(l,o.matrix)}),i.instanceMatrix.needsUpdate=!0,n.setAttribute("shadowH",new oc(s,1)),n.setAttribute("shadowSlope",new oc(r,2)),i.computeBoundingSphere(),_d(i.boundingSphere,a),i.renderOrder=ll,i}function Wk(e,t,n,i=Number.POSITIVE_INFINITY,o){const s=ed(e,i);return Yx(s.map(r=>({x:r.x,y:r.y,z:r.z,casterHeight:n*(r.scaleY??r.scale),size:t*r.scale*.9})),o)}const Vk=.35;function Xk(e,t){const n=Yx(e.map(i=>({x:i.x,y:i.y,z:i.z,casterHeight:i.height*(pr+(1-pr)*Vk),size:i.canopyRadius*2*.95})),t);return n&&(n.name="parkTreeShadow",n.userData.noOcclusion=!0),n}const Dc=new HA;let Su=null,yu=null,js=null;function Nc(e){return e.magFilter=Ve,e.minFilter=Ve,e.colorSpace=ze,e}function Yk(){return Su||(Su=(async()=>{try{const e=await fetch("./assets/buildings/building_atlas_meta.json");if(!e.ok)return{meta:null,tex:null};const t=await e.json(),n=Nc(Dc.load("./assets/buildings/building_atlas.png"));return t.windowMask&&ZO(Nc(Dc.load(`./assets/buildings/${t.windowMask}`))),{meta:t,tex:n}}catch{return{meta:null,tex:null}}})()),Su}function $k(){return typeof Image>"u"?null:(yu||(yu=Nc(Dc.load("./assets/terrain/grass_shells.png"))),yu)}function qk(){return typeof Image>"u"?null:(js||(js=Nc(Dc.load("./assets/terrain/plaza_pavement.png")),js.wrapS=Cn,js.wrapT=Cn),js)}function Gi(e,t,n,i){const o=`${n},${i}`;let s=e.get(o);if(!s){const r=new Ai;t.add(r),s={cx:n,cy:i,centerX:(n+.5)*tf,centerY:(i+.5)*tf,group:r,grassGroup:null},e.set(o,s)}return s}const Kk=9;function xd(e){return $x(e,Kk)}function $x(e,t){return Array.from({length:Math.floor(e.length/t)},(n,i)=>i*t)}function qx(e,t){const n=new Map;for(const o of xd(e)){const s=ae((e[o]+e[o+3]+e[o+6])/3),r=ae((e[o+2]+e[o+5]+e[o+8])/3),a=`${s},${r}`;let c=n.get(a);c||(c={cx:s,cy:r,arr:[],h:[]},n.set(a,c));const l=o/3;c.h.push(t?.[l]??0,t?.[l+1]??0,t?.[l+2]??0),c.arr.push(e[o],e[o+1],e[o+2],e[o+3],e[o+4],e[o+5],e[o+6],e[o+7],e[o+8])}const i=[];for(const o of n.values())i.push({cx:o.cx,cy:o.cy,verts:new Float32Array(o.arr),heights:new Float32Array(o.h)});return i}function Zk(e,t,n,i){const o=Kx();t.forEach((s,r)=>{Zx(e,s,o,r%n,Math.floor(r/n),i)})}function Kx(){return new Be({vertexColors:!0,side:Kt,polygonOffset:!0,polygonOffsetFactor:2,polygonOffsetUnits:2})}function Jk(e){const t=new Float32Array(e.length);for(const n of $x(e,3)){const i=Math.max(0,Math.min(1,(e[n+1]+5)/25));t[n]=.14+i*.28,t[n+1]=.22+i*.32,t[n+2]=.25+i*.18}return t}function Zx(e,t,n,i,o,s){if(t.length===0)return;const r=new ce;r.setAttribute("position",new Ht(t,3)),r.setAttribute("color",new Ht(Jk(t),3)),r.computeVertexNormals();const a=new Nt(r,n);a.name="terrainMesh",a.userData.noOcclusion=!0,a.userData.v3TerrainOrEnv=!0,Gi(s,e,i,o).group.add(a)}function wn(e,t,n,i,o,s,r){for(const a of qx(t)){const c=new ce;c.setAttribute("position",new Ht(a.verts,3)),c.computeVertexNormals();const l=new Nt(c,n);s&&(l.name=s),o&&(l.userData[o]=!0),r&&(l.userData[r]=!0),Gi(i,e,a.cx,a.cy).group.add(l)}}function Og(e,t,n){const i=[],o=[];for(const s of xd(e)){const r=(e[s]+e[s+3]+e[s+6])/3,a=(e[s+1]+e[s+4]+e[s+7])/3,c=(e[s+2]+e[s+5]+e[s+8])/3,l=a-t(r,c)>=n?o:i;for(let u=0;u<9;u++)l.push(e[s+u])}return{ground:new Float32Array(i),elevated:new Float32Array(o)}}function Ug(e,t,n,i,o){for(const s of sF(t,n)){const r=new ce;r.setAttribute("position",new Ht(s.verts,3)),r.setAttribute("color",new Ht(s.colors,3)),r.computeVertexNormals();const a=new Nt(r,i);a.name="roadTint",a.userData.noOcclusion=!0,Gi(o,e,s.cx,s.cy).group.add(a)}}function Qk(e,t,n,i,o){const s=rF(i.detail),r=iF(t,i);if(o){const a=Og(t.roadVertices,o,Dr),c=Og(t.sidewalkVertices,o,Dr);wn(e,a.ground,s.road,n,"noOcclusion","roadSurface","noSeeThrough"),wn(e,a.elevated,s.road,n,void 0,"roadSurface"),wn(e,c.ground,s.sidewalk,n,"noOcclusion","sidewalkSurface","noSeeThrough"),wn(e,c.elevated,s.sidewalk,n,void 0,"sidewalkSurface")}else wn(e,t.roadVertices,s.road,n,void 0,"roadSurface"),wn(e,t.sidewalkVertices,s.sidewalk,n,void 0,"sidewalkSurface");Ug(e,r.tintVertices,r.tintColors,s.tint,n),wn(e,t.lineVertices,hx(),n,"noOcclusion"),wn(e,r.decalVertices,fx(),n,"noOcclusion"),Ug(e,t.viaductStructureVertices,WN(t.viaductStructureVertices,$M(t.viaductDecks)),new Be({color:9741240,vertexColors:!0,side:Kt}),n),wn(e,t.railSleeperVertices??Eu,new Be({color:6045747,side:Kt}),n),wn(e,t.viaductPillarCapVertices??Eu,new Be({color:9741240,side:Kt}),n,"noSeeThrough"),wn(e,t.railTrackVertices??Eu,new Be({color:13751771,side:Kt}),n,"noOcclusion")}const Eu=new Float32Array(0),Dr=2;function jk(e,t,n,i){for(const o of[t.roadVertices,t.sidewalkVertices]){const s=[],r=_M(o,n,Dr,s);for(const a of qx(r,s)){const c=Vx(a.verts,a.heights);c&&(c.userData.elevatedShadow=!0,c.userData.noOcclusion=!0,Gi(i,e,a.cx,a.cy).group.add(c))}}tH(e,t,n,i)}function tH(e,t,n,i){const o=new Map;for(const s of td(t.viaductPillars)){const r=ae(s.polygon[0][0]),a=ae(s.polygon[0][1]),c=`${r},${a}`;let l=o.get(c);l||(l={cx:r,cy:a,casters:[]},o.set(c,l)),l.casters.push(s)}for(const s of o.values()){const r=Md(s.casters,n);r&&(r.name="viaductPillarShadow",r.userData.elevatedShadow=!0,r.userData.noOcclusion=!0,Gi(i,e,s.cx,s.cy).group.add(r))}}function eH(e,t){const n=e.proceduralEnv.buildings.flatMap(Br).map(i=>p0(i.polygon,i.height,i.baseHeight));for(const i of td(e.viaductPillars))n.push(p0(i.polygon,i.height,i.baseHeight));for(const i of[e.roadVertices,e.sidewalkVertices]){const o=_M(i,t,Dr);for(const s of xd(o))n.push([[o[s],o[s+2]],[o[s+3],o[s+5]],[o[s+6],o[s+8]]])}return RD(n)}function nH(e,t){const n=e.proceduralEnv.buildings.flatMap(Br);n.push(...td(e.viaductPillars));for(const i of[e.roadVertices,e.sidewalkVertices])n.push(...dN(i,t,Dr));return fN(n,dO())}function iH(e){return wM(e)}const tf=200,oH=40,sH=10,rH=380,aH=150,Ua=100,cH=105,lH=75;function un(e,t,n){const i=`${t},${n}`;let o=e.get(i);return o||(o={cx:t,cy:n,buildings:[],parkPads:[],plazaPads:[],waterShoreCurves:[],dualWaterCells:[],grassClumps:[],parkTrees:[],retainingWalls:[],awnings:[],entrances:[],flags:[],tactile:[],streetLights:[]},e.set(i,o)),o}function ae(e){return Math.max(0,Math.floor(e/tf))}function Jx(e,t,n=[],i=[]){const o=new Map;for(const s of e.buildings)un(o,s.cx,s.cy).buildings.push(s);for(const s of e.parkPads)un(o,ae(s.x),ae(s.y)).parkPads.push(s);for(const s of e.plazaPads)un(o,ae(s.x),ae(s.y)).plazaPads.push(s);for(const s of e.waterShoreCurves)un(o,ae(s.x0),ae(s.y0)).waterShoreCurves.push(s);for(const s of e.dualWaterCells)un(o,ae(s.cx),ae(s.cy)).dualWaterCells.push(s);for(const s of e.grassClumps)un(o,ae(s.x),ae(s.y)).grassClumps.push(s);for(const s of e.parkTrees??[])un(o,ae(s.x),ae(s.y)).parkTrees.push(s);for(const s of e.retainingWalls)un(o,ae(s.x0),ae(s.y0)).retainingWalls.push(s);return uH(o,t,n,i),o}function uH(e,t,n,i){t?.awnings.forEach((o,s)=>{const r=un(e,ae(o.x),ae(o.y));r.awnings.push(o);const a=t.entrances[s];a&&r.entrances.push(a)});for(const o of t?.flags??[])un(e,ae(o.x),ae(o.y)).flags.push(o);for(const o of n)un(e,ae(o.x),ae(o.y)).tactile.push(o);for(const o of i)un(e,ae(o.x),ae(o.y)).streetLights.push(o)}const Fg=1.4,Bg=.65;function Ue(e){return e&&(e.userData.noOcclusion=!0),e}function hH(e,t){const n=ed(e,EU);if(n.length===0)return null;const i=new Map;for(const r of n){const a=Math.floor(r.x/Ua),c=Math.floor(r.y/Ua),l=`${a},${c}`;let u=i.get(l);u||(u=[],i.set(l,u)),u.push(r)}const o=new Ai;o.userData.noOcclusion=!0,o.userData.gpuWindUniform=t.windUniform;const s=[];for(const[r,a]of i.entries()){const[c,l]=r.split(","),u=(Number(c)+.5)*Ua,h=(Number(l)+.5)*Ua,f=Ue(PU(a,t.grassTex,{sliceCount:yU,widthMeters:Fg,heightMeters:Bg,shadowField:t.shadowField},t.windUniform)),d=Ue(Wk(a,Fg,Bg,Number.POSITIVE_INFINITY,t.groundAt));f&&o.add(f),d&&o.add(d),s.push({centerX:u,centerY:h,grass:f,shadow:d})}return{grassGroup:o,subCells:s}}function fH(e,t){return t.parkTrees?[Xk(e,t.groundAt),GU(e,t.windUniform,t.shadowField)]:[]}function dH(e,t){const n=[...e];for(const i of t.awnings)n.push(JD(i));for(const i of t.flags)n.push(...IF(i));for(const i of t.streetLights)n.push(...aN(i));return n}function Qx(e,t,n){const{meta:i,tex:o,plazaTex:s,windUniform:r,groundAt:a}=t,c=n.group,l=mU(e.buildings,i,o,t.rooftop?sD(e.buildings,t.rooftop.biomeAt,t.rooftop.triangleBudget,t.rooftop.parapets):void 0),u=[oU(e.buildings,i,o,{roofFinish:!!t.rooftop}),aU(e.buildings),l,Ue(_U(e.parkPads,t.surface)),Ue(MU(e.plazaPads,s,t.surface)),Ue(SU(e.waterShoreCurves))],h=Ek(e.dualWaterCells,i,o,r);u.push(Ue(h.bedMesh),Ue(h.waterMesh),h.wallMesh,cx(e.retainingWalls,i,o)),u.push(...pH(e,t,l)),t.glassGlare&&u.push(RO(e.buildings,a)),u.push(...fH(e.parkTrees,t)),u.push(Ue(AF(e.awnings,e.flags,e.tactile,e.entrances,e.streetLights))),u.push(Ue(PF(e.flags,r)));const f=hH(e.grassClumps,t);f&&(u.push(f.grassGroup),n.grassGroup=f.grassGroup,n.grassSubCells=f.subCells);for(const d of u)d&&c.add(d);return n}function pH(e,t,n){const{groundAt:i}=t,o=[],s=e.buildings.flatMap(Br);if(t.footprintAo){const a=Ue(zk(s,i));a&&(a.name="footprintAo"),o.push(a)}o.push(Ue(Md(dH(s,e),i)));const r=n?.userData.rooftopShadows;return r&&o.push(Ue(kk(r))),o}const mH=12;async function Ii(e,t=mH){performance.now()-e.sliceStart<t||(await new Promise(n=>setTimeout(n,0)),e.sliceStart=performance.now())}async function gH(e,t,n,i,o,s,r={}){const{surface:a}=r,{meta:c,tex:l}=await Yk(),u={value:0},h={meta:c,tex:l,plazaTex:qk(),grassTex:$k(),windUniform:u,groundAt:n,shadowField:i,surface:a,footprintAo:r.footprintAo??!1,rooftop:r.rooftop,glassGlare:r.glassGlare??!1,parkTrees:r.parkTrees??!1},f=Jx(t,r.streetDressing,r.tactile,r.streetLights);for(const d of f.values()){const p=Gi(o,e,d.cx,d.cy),g=p.group.children.length;Qx(d,h,p);for(let m=g;m<p.group.children.length;m++)p.group.children[m].userData.v3TerrainOrEnv=!0;await Ii(s)}return e.userData.gpuWindUniform=u,h}function _H(e,t,n){for(let i=0;i<e.length;i++){const o=e[i],s=Math.max(Math.abs(o.centerX-t),Math.abs(o.centerY-n));o.grass&&(o.grass.visible=s<=cH),o.shadow&&(o.shadow.visible=s<=lH)}}function iG(e,t,n,i){const o=e.userData.gpuWindUniform;o&&(o.value=i),aD(e,i);const s=e.userData.worldBorderTexture;s&&(s.offset.x=i*.15%1,s.offset.y=-(i*.1)%1);const r=e.userData.v3ChunkEntries;if(r)for(const a of r){const c=Math.max(Math.abs(a.centerX-t),Math.abs(a.centerY-n));if(a.group.visible=c<=rH,!a.grassGroup)continue;const l=c<=aH;a.grassGroup.visible=l,l&&a.grassSubCells&&_H(a.grassSubCells,t,n)}}function MH(e,t){const n=new _o(1.5,1.5,1.5),i=new Xe({color:2278750});for(const o of t){const s=new Nt(n,i);s.name="pickupMarker",s.position.set(o.x,o.z+1,o.y),e.add(s)}}function xH(e,t){const n=`${ae(t.x)},${ae(t.y)}`,i=e.get(n);i?i.push(t):e.set(n,[t])}function vH(e,t,n,i){const o=UN(t.nodes,t.edges,n);if(o.length===0)return;const s=new Map;for(const a of o)xH(s,a);for(const[a,c]of s){const[l,u]=a.split(",").map(Number),h=Gi(i,e,l,u).group,f=Ue(Md(c.flatMap(UF),n));f&&h.add(f);const d=Ue(OF(c));d&&h.add(d)}const r=new GF(o);r.update(0),e.add(Ue(r.mesh)),e.add(Ue(r.glowMesh)),e.userData.trafficSignalLights=r}function SH(e,t,n,i,o,s){if(o.rooftop?.aviationLights&&rD(e,n,o.rooftop.equipment?Ph(t):null),!o.nightLights)return;const r=o.rooftop?.equipment?Ph(t):null,a=TM(t);qO(e,t,n,i,r,{streetLights:s,windowSpill:!0,shopFront:{awnings:a.awnings,entrances:a.entrances,underAwnings:o.streetDressing===!0}})}function yH(e,t,n,i){const o=e.terrainCells.length>0;return{surface:o?sn(e):void 0,footprintAo:t.footprintAo,rooftop:t.rooftop?.equipment?{biomeAt:Ph(e),triangleBudget:t.rooftop.triangleBudget,parapets:t.rooftop.parapets}:void 0,glassGlare:t.glassGlare,parkTrees:t.parkTrees,streetDressing:t.streetDressing&&o?TM(e):void 0,tactile:o?TN(e,nl(e),n):void 0,streetLights:i}}function EH(e,t,n){const i=uM(e,oH,sH),o=Tf(e),s=mD(t,i,n,o);return e.terrainCells.length>0&&s.push(...SD(t,nl(e),n,o)),s}async function wH(e,t,n={}){e.clear();const i={sliceStart:performance.now()},o=new Map,s=NB(t,n.chunkKeysFilter);await Ii(i),Zk(e,s.terrainVertices,t.spec.chunksX,o),await Ii(i);const r=iH(t);Qk(e,s,o,n.roadSurface??{},r),await Ii(i);const a=n.streetLights&&t.terrainCells.length>0?rN(t,r):[];jk(e,s,r,o);const c=eH(s,r);e.userData.shadowField=nH(s,r),e.userData.underDeckField=$M(s.viaductDecks),await Ii(i);const l=yH(t,n,r,a),u=await gH(e,s.proceduralEnv,r,c,o,i,l);SH(e,t,s.proceduralEnv.buildings,r,n,a),n.crowRoosts&&(e.userData.crowRoostCandidates=EH(t,s.proceduralEnv.buildings,r),t.terrainCells.length>0&&(e.userData.crowPerchAt=gD(r,nl(t)))),n.includePickupMarkers&&MH(e,s.pickupMarkers),vH(e,t,r,o),n.skipWorldBorder||PH(e,t);const h=new Map;AH(e,o,n.chunkKeysFilter,n.enableStreamCache?h:void 0),n.enableStreamCache&&(e.userData.v3StreamCache={surface:l?.surface,groundAt:r,shadowField:c,assets:u,streetDressing:l?.streetDressing,tactile:l?.tactile,streetLights:a,standbyRoadObjects:h}),e.userData.v3ChunkEntries=Array.from(o.values())}function TH(e,t){if(!t)return;const n=`${e.cx},${e.cy}`,i=[];for(const o of[...e.group.children])o.userData.v3TerrainOrEnv!==!0&&(e.group.remove(o),i.push(o));i.length>0&&t.set(n,i)}function AH(e,t,n,i){if(n)for(const[o,s]of t)n.has(o)||(e.remove(s.group),jx(s,i),t.delete(o))}function jx(e,t){TH(e,t),e.group.traverse(n=>{const i=n;i.geometry&&typeof i.geometry.dispose=="function"&&i.geometry.dispose()})}const ef=3;async function bH(e,t,n,i,o,s){const[r,a]=i.split(","),c=Number(r),l=Number(a),u=Gi(o,e,c,l);if(n.terrainCells.length>0){const d=a1(n,c,l,t.surface);Zx(e,d,Kx(),c,l,o)}await Ii(s,ef);const h=Ur(n,{chunkKeysFilter:new Set([i]),cachedSurface:t.surface,skipGlobalWaterAndWalls:!0});await Ii(s,ef);const f=Jx(h,t.streetDressing,t.tactile,t.streetLights).get(i);f&&Qx(f,t.assets,u);for(const d of u.group.children)d.userData.v3TerrainOrEnv=!0;for(const d of t.standbyRoadObjects.get(i)??[])u.group.add(d);return t.standbyRoadObjects.delete(i),u}async function RH(e,t,n,i){const o=e.userData.v3ChunkEntries??[],s=new Set(o.map(l=>`${l.cx},${l.cy}`)),r=new Map,a={sliceStart:performance.now()},c=[];for(const l of i){if(s.has(l))continue;const u=await bH(e,t,n,l,r,a);o.push(u),c.push(u),await Ii(a,ef)}return e.userData.v3ChunkEntries=o,c}async function oG(e,t,n,i={}){if(n.size===0)return[];const o=e.userData.v3StreamCache;if(o)return RH(e,o,t,n);const s=new Ai;await wH(s,t,{...i,chunkKeysFilter:n,skipWorldBorder:!0});const r=s.userData.v3ChunkEntries??[],a=e.userData.v3ChunkEntries??[],c=new Set(a.map(u=>`${u.cx},${u.cy}`)),l=[];for(const u of r){const h=`${u.cx},${u.cy}`;if(c.has(h)){jx(u);continue}e.add(u.group),a.push(u),l.push(u)}return e.userData.v3ChunkEntries=a,l}function CH(){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=64,e.height=64;const t=e.getContext("2d");if(!t)return null;t.clearRect(0,0,64,64),t.fillStyle="rgba(56, 189, 248, 0.18)",t.fillRect(0,0,64,64),t.strokeStyle="rgba(125, 211, 252, 0.78)",t.lineWidth=10;for(let i=-64;i<=128;i+=32)t.beginPath(),t.moveTo(i,0),t.lineTo(i+64,64),t.stroke();const n=new UA(e);return n.wrapS=Cn,n.wrapT=Cn,n}function PH(e,t){const n=Tf(t);if(!n.hasBorder)return;const i=n.maxX-n.minX,o=n.maxY-n.minY,s=(n.minX+n.maxX)*.5,r=(n.minY+n.maxY)*.5,a=36,c=14,l=CH();l&&(l.repeat.set(Math.max(4,Math.round(Math.max(i,o)/8)),4),e.userData.worldBorderTexture=l);const u=new Xe({color:3718648,map:l,transparent:!0,opacity:.48,side:Kt,depthWrite:!1}),h=[{w:i,x:s,y:n.minY,rotY:0},{w:i,x:s,y:n.maxY,rotY:0},{w:o,x:n.minX,y:r,rotY:Math.PI/2},{w:o,x:n.maxX,y:r,rotY:Math.PI/2}];for(const f of h){const d=new zi(f.w,a),p=new Nt(d,u);p.position.set(f.x,c,f.y),p.name="worldBorderWall",p.rotation.y=f.rotY,p.userData.noOcclusion=!0,e.add(p)}}function Fa(e,t,n){let i=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967296}function nf(e){return e*e*(3-2*e)}function kg(e,t,n,i,o){const s=i/n,r=Math.floor(e/n),a=Math.floor(t/n),c=nf(e/n-r),l=nf(t/n-a),u=(r+1)%s,h=(a+1)%s,f=Fa(r%s,a%s,o),d=Fa(u,a%s,o),p=Fa(r%s,h,o),g=Fa(u,h,o);return(f+(d-f)*c)*(1-l)+(p+(g-p)*c)*l}const Oi=256,rs=640,IH={x:2.4,y:-1.8},vd=.25,tv=.52,ev=.62,Sd=.65,yd=.35,LH=48,Hg=.5,zg=.35,DH=.9,NH=.63,OH=.38,UH=.62,FH=16,BH=8;let wu=null;function nv(){if(wu)return wu;const e=Oi,t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let i=0;i<e;i++){const o=(n*e+i)*4;t[o]=Math.round(kg(i,n,FH,Oi,11)*255),t[o+1]=Math.round(kg(i,n,BH,Oi,29)*255),t[o+3]=255}return wu=t,t}function Ba(e,t,n){const i=Oi,o=(t%i+i)%i,r=((n%i+i)%i*i+o)*4;return(e[r]*Sd+e[r+1]*yd)/255}function kH(e,t){const n=nv(),i=e*Oi-.5,o=t*Oi-.5,s=Math.floor(i),r=Math.floor(o),a=i-s,c=o-r,l=Ba(n,s,r),u=Ba(n,s+1,r),h=Ba(n,s,r+1),f=Ba(n,s+1,r+1);return(l+(u-l)*a)*(1-c)+(h+(f-h)*a)*c}function HH(e,t,n){return nf(Math.min(1,Math.max(0,(n-e)/(t-e))))}function Oc(e,t){return(IH[t]*e%rs+rs)%rs}function zH(e,t,n){const i=kH((e-Oc(n,"x"))/rs,(t-Oc(n,"y"))/rs);return HH(tv,ev,i)}function sG(e,t,n,i){return i<=0?1:1-vd*i*zH(e,t,n)}function Gg(e,t){return t==="x"?zg*Math.sin(e*DH):zg*Math.cos(e*NH)}let Tu=null,Wg=null;function GH(){if(Tu)return Tu;const e=new Mo(nv(),Oi,Oi,Fe);return e.wrapS=Cn,e.wrapT=Cn,e.magFilter=xe,e.minFilter=xe,e.generateMipmaps=!1,e.colorSpace=ei,e.needsUpdate=!0,Tu=e,e}function rG(){return Wg??={uWlNoise:{value:GH()},uCloudOffset:{value:new Et},uCloudDepth:{value:vd},uDappleSway:{value:new Et}},Wg}function aG(e,t,n){e.uCloudOffset.value.set(Oc(t,"x"),Oc(t,"y")),e.uCloudDepth.value=vd*n,e.uDappleSway.value.set(Gg(t,"x"),Gg(t,"y"))}function hn(e){return Number.isInteger(e)?`${e}.0`:`${e}`}const as="#include <common>",Uc="#include <project_vertex>";function iv(e,t){const n=`varying vec2 ${t};
`,i=`${Uc}
vec4 ${t}World = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
${t}World = instanceMatrix * ${t}World;
#endif
${t} = (modelMatrix * ${t}World).xz;
`;return(e.includes(as)?e.replace(as,`${as}
${n}`):n+e).replace(Uc,i)}function ov(e,t){return e.includes(as)?e.replace(as,`${as}
${t}`):t+e}const WH=`uniform sampler2D uWlNoise;
uniform vec2 uCloudOffset;
uniform float uCloudDepth;
varying vec2 vCloudXZ;
`,VH=`#include <lights_fragment_end>
{
  vec4 cloudTex = texture2D(uWlNoise, (vCloudXZ - uCloudOffset) / ${hn(rs)});
  float cloudN = cloudTex.r * ${hn(Sd)} + cloudTex.g * ${hn(yd)};
  reflectedLight.directDiffuse *= 1.0 - uCloudDepth * smoothstep(${hn(tv)}, ${hn(ev)}, cloudN);
}
`,XH=`uniform sampler2D uWlNoise;
uniform vec2 uDappleSway;
varying vec2 vDappleXZ;
`,YH=`{
  vec4 dappleTex = texture2D(uWlNoise, (vDappleXZ + uDappleSway) / ${hn(LH)});
  float dappleN = dappleTex.r * ${hn(Sd)} + dappleTex.g * ${hn(yd)};
  diffuseColor.a *= ${hn(Hg)} + ${hn(1-Hg)} * smoothstep(${hn(OH)}, ${hn(UH)}, dappleN);
}
#include <opaque_fragment>
`;function $H(e){const t=e;return!!(t.isMeshLambertMaterial||t.isMeshPhongMaterial||t.isMeshStandardMaterial)}function qH(e,t){$H(e)&&Rs(e,"cloudShadowAttached","cloud-shadow",n=>{!n.fragmentShader.includes("#include <lights_fragment_end>")||!n.vertexShader.includes(Uc)||(Object.assign(n.uniforms,{uWlNoise:t.uWlNoise,uCloudOffset:t.uCloudOffset,uCloudDepth:t.uCloudDepth}),n.vertexShader=iv(n.vertexShader,"vCloudXZ"),n.fragmentShader=ov(n.fragmentShader,WH).replace("#include <lights_fragment_end>",VH))})}function KH(e,t){Rs(e,"dappledLightAttached","dappled-light",n=>{!n.fragmentShader.includes("#include <opaque_fragment>")||!n.vertexShader.includes(Uc)||(Object.assign(n.uniforms,{uWlNoise:t.uWlNoise,uDappleSway:t.uDappleSway}),n.vertexShader=iv(n.vertexShader,"vDappleXZ"),n.fragmentShader=ov(n.fragmentShader,XH).replace("#include <opaque_fragment>",YH))})}function cG(e,t,n){n.cloudShadows&&e.traverse(i=>{const o=i;if(!o.isMesh)return;const s=Array.isArray(o.material)?o.material:[o.material];for(const r of s)qH(r,t)}),n.dappledLight&&KH(Wx(),t)}const ZH=["windowSpill","shopFront","ambient","exposure","fog"],JH=2,sv=Object.freeze({windowSpill:1,shopFront:1,ambient:1,exposure:1,fog:1});function lG(e){const t=typeof e=="object"&&e!==null?e:{},n={...sv};for(const i of ZH){const o=t[i];typeof o=="number"&&Number.isFinite(o)&&(n[i]=Math.min(JH,Math.max(0,o)))}return n}const QH={noon:0,dusk:.4,night:1};function jH(e){return Kc(e,QH)}const tz=10467046,ez=.35,nz=.5;function iz(e,t,n,i,o){const s=n*i;return o.intensity=t+ez*s,o.hex=s>0?Af(e,tz,Math.min(1,nz*s)):e,o}const oz=.35,sz=.25;function rz(e,t,n){const i=e*t;return n.exposure=1+oz*i,n.gamma=1/(1+sz*i),n}const az=2899824,cz=.6;function lz(e,t,n){const i=t*n;return i>0?Af(e,az,Math.min(1,cz*i)):e}const rv={TERRAIN:{yOffset:0,renderOrder:1},DECAL:{yOffset:.04,renderOrder:2},SHADOW:{yOffset:.08,renderOrder:3},VEHICLE:{yOffset:.12,renderOrder:4},PED:{yOffset:.16,renderOrder:5},VFX:{yOffset:.25,renderOrder:8}},uz={noon:{mode:"noon",skyHex:8900331,fogHex:14477554,fogNear:110,fogFar:460,ambientHex:15331060,groundHex:7893356,ambientIntensity:1.45,sunHex:16776693,sunIntensity:2.6,environmentIntensity:1,shadowTintRgb:[.76,.82,.94],enableHeadlights:!1,hazeNearRatio:.3,hazeFarRatio:4,aviationLightRadius:1,aviationLightIntensity:1},dusk:{mode:"dusk",skyHex:1973038,fogHex:3878218,fogNear:120,fogFar:480,ambientHex:12891645,groundHex:3353402,ambientIntensity:.45,sunHex:16486972,sunIntensity:.65,environmentIntensity:.45,shadowTintRgb:[.46,.48,.68],enableHeadlights:!0,hazeNearRatio:.4,hazeFarRatio:6,aviationLightRadius:1,aviationLightIntensity:1},night:{mode:"night",skyHex:329745,fogHex:593436,fogNear:130,fogFar:520,ambientHex:6583435,groundHex:1120295,ambientIntensity:.25,sunHex:3718648,sunIntensity:.3,environmentIntensity:.2,shadowTintRgb:[.35,.4,.6],enableHeadlights:!0,hazeNearRatio:.5,hazeFarRatio:8,aviationLightRadius:1,aviationLightIntensity:1}};function Fc(e){return uz[e]}const hz=["fogNear","fogFar","ambientIntensity","sunIntensity","environmentIntensity","hazeNearRatio","hazeFarRatio","aviationLightRadius","aviationLightIntensity"],fz=["skyHex","fogHex","ambientHex","groundHex","sunHex"];function dz(e,t,n,i){for(const s of hz)i[s]=e[s]+(t[s]-e[s])*n;for(const s of fz)i[s]=Af(e[s],t[s],n);for(let s=0;s<3;s++)i.shadowTintRgb[s]=e.shadowTintRgb[s]+(t.shadowTintRgb[s]-e.shadowTintRgb[s])*n;const o=n<.5?e:t;return i.mode=o.mode,i.enableHeadlights=o.enableHeadlights,i}function pz(e,t,n,i){if(!e||!e.isFog)return;const o=e;if(!i){o.near=t.fogNear,o.far=t.fogFar;return}const s=Math.max(1,n);o.near=s*t.hazeNearRatio,o.far=s*t.hazeFarRatio}const Vg=1.1,uG=.35;function hG(e,t,n,i,o,s){return{x:e,y:s+rv.SHADOW.yOffset,z:t,rotationY:-n,scaleX:i*Vg,scaleZ:o*Vg}}function mz(e,t,n,i,o){let s=0;for(let r=1;r<=4;r++){const a=Math.round(t+i*r),c=Math.round(n+o*r);if(a<0||c<0||a>=e.width||c>=e.height)break;const l=c*e.width+a;if(e.tiles[l]!==yt.BUILDING)continue;const u=e.baseElevations?e.baseElevations[l]:0;if(e.heights[l]+u*.5>=r*1.5){const f=Math.max(1,4-r);s=Math.max(s,f)}}return s}function fG(e,t={x:1,y:1}){const n=new Uint8Array(e.width*e.height),i=Math.hypot(t.x,t.y)||1,o=-t.x/i,s=-t.y/i;for(let r=0;r<e.height;r++)for(let a=0;a<e.width;a++){const c=r*e.width+a;n[c]=e.tiles[c]===yt.BUILDING?0:mz(e,a,r,o,s)}return n}function dG(e,t,n,i=0,o=Re,s=on){const r=Math.max(0,n-i),c=.28+s*r;return{x:e+o.x*c,y:t+o.y*c,groundY:i+rv.SHADOW.yOffset}}function pG(e,t,n,i,o){const s=Math.hypot(i-t,o-n);if(s<.1)return!1;const r=e.tileSize*.4,a=Math.ceil(s/r);for(let c=1;c<a;c++){const l=c/a,u=t+(i-t)*l,h=n+(o-n)*l,f=Math.floor(u/e.tileSize),d=Math.floor(h/e.tileSize);if(f<0||d<0||f>=e.width||d>=e.height||e.tiles[d*e.width+f]===yt.BUILDING)return!0}return!1}const gz=256,_z={noon:1,dusk:0,night:0},Mz=100;function mG(){const e=Fc("noon");return{blend:{a:"noon",b:"noon",t:0},palette:{...e,shadowTintRgb:[...e.shadowTintRgb]},sun:{...so},key:"",cloudStrength:1,nightStrength:0,markingBrightness:1,hours:null,dominant:"noon",tuning:{...sv},nightTuneWeight:0,tone:{exposure:1,gamma:1}}}function gG(e,t){t.hours=e,e===null?Object.assign(t.sun,so):hO(e,t.sun);const n=qb(e??q_.noon,t.blend),i=`${n.a}>${n.b}:${Math.round(n.t*gz)}`;return i===t.key?!1:(t.key=i,dz(Fc(n.a),Fc(n.b),n.t,t.palette),t.cloudStrength=Kc(n,_z),t.nightStrength=h3(n),t.markingBrightness=d3(n),t.dominant=Kb(n),t.nightTuneWeight=jH(n),!0)}function _G(e){return rz(e.tuning.exposure,e.nightTuneWeight,e.tone)}const ka={x:0,y:0,z:0},Au={hex:0,intensity:0};function xz(e,t){t&&(fO(e.sun,Mz,ka),t.position.set(ka.x,ka.y,ka.z))}function MG(e,t){const n=e.palette,i=e.nightTuneWeight;if(t.scene){t.scene.background instanceof ft?t.scene.background.setHex(n.skyHex):t.scene.background=new ft(n.skyHex),t.scene.environmentIntensity=n.environmentIntensity;const o=lz(n.fogHex,e.tuning.fog,i);t.scene.fog instanceof Er?t.scene.fog.color.setHex(o):t.scene.fog=new Er(o,n.fogNear,n.fogFar)}t.hemi&&(iz(n.ambientHex,n.ambientIntensity,e.tuning.ambient,i,Au),t.hemi.color.setHex(Au.hex),t.hemi.groundColor.setHex(n.groundHex),t.hemi.intensity=Au.intensity),t.sun&&(t.sun.color.setHex(n.sunHex),t.sun.intensity=n.sunIntensity,xz(e,t.sun))}function xG(e,t){TO(e.cloudStrength),KO(t.windowGlow?e.nightStrength:0),NO(e.nightStrength),IO(e.tuning.windowSpill,e.tuning.shopFront),XU(e.markingBrightness),pO(e.sun)}class vz extends P_{constructor(){super();const t=new _o;t.deleteAttribute("uv");const n=new Op({side:We}),i=new Op,o=new WA(16777215,900,28,2);o.position.set(.418,16.199,.3),this.add(o);const s=new Nt(t,n);s.position.set(-.757,13.219,.717),s.scale.set(31.713,28.305,28.591),this.add(s);const r=new Nt(t,i);r.position.set(-10.906,2.009,1.846),r.rotation.set(0,-.195,0),r.scale.set(2.328,7.905,4.651),this.add(r);const a=new Nt(t,i);a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),this.add(a);const c=new Nt(t,i);c.position.set(6.167,.857,7.803),c.rotation.set(0,.561,0),c.scale.set(3.927,6.285,3.687),this.add(c);const l=new Nt(t,i);l.position.set(-2.017,.018,6.124),l.rotation.set(0,.333,0),l.scale.set(2.002,4.566,2.064),this.add(l);const u=new Nt(t,i);u.position.set(2.291,-.756,-2.621),u.rotation.set(0,-.286,0),u.scale.set(1.546,1.552,1.496),this.add(u);const h=new Nt(t,i);h.position.set(-2.193,-.369,-5.547),h.rotation.set(0,.516,0),h.scale.set(3.875,3.487,2.986),this.add(h);const f=new Nt(t,$o(50));f.position.set(-16.116,14.37,8.208),f.scale.set(.1,2.428,2.739),this.add(f);const d=new Nt(t,$o(50));d.position.set(-16.109,18.021,-8.207),d.scale.set(.1,2.425,2.751),this.add(d);const p=new Nt(t,$o(17));p.position.set(14.904,12.198,-1.832),p.scale.set(.15,4.265,6.331),this.add(p);const g=new Nt(t,$o(43));g.position.set(-.462,8.89,14.52),g.scale.set(4.38,5.441,.088),this.add(g);const m=new Nt(t,$o(20));m.position.set(3.235,11.486,-12.541),m.scale.set(2.5,2,.1),this.add(m);const _=new Nt(t,$o(100));_.position.set(0,20,0),_.scale.set(1,.1,1),this.add(_)}dispose(){const t=new Set;this.traverse(n=>{n.isMesh&&(t.add(n.geometry),t.add(n.material))});for(const n of t)n.dispose()}}function $o(e){const t=new Xe;return t.color.setScalar(e),t}const Sz=1.15,yz=100;function Ez(e){e.toneMapping=i_,e.toneMappingExposure=Sz}function wz(e){try{const t=new ph(e),n=new vz,i=t.fromScene(n,.04);return n.dispose(),t.dispose(),i}catch{return null}}function vG(e,t,n,i){const o=Fc(n);Ez(e),t.background=new ft(o.skyHex),t.fog=new Er(o.fogHex,o.fogNear,o.fogFar),t.environmentIntensity=o.environmentIntensity;const s=wz(e);s&&(t.environment=s.texture);const r=new zA(o.ambientHex,o.groundHex,o.ambientIntensity),a=new XA(o.sunHex,o.sunIntensity),c=yD(yz);a.position.set(c.x,c.y,c.z),t.add(r,a);const l={hemi:r,sun:a,envRenderTarget:s,palette:o,updateHaze(u){pz(t.fog,l.palette,u,i)}};return l}const Xg={heightHaze:!0,footprintAo:!0,contactAo:!0,roadDetail:!0,roadMottle:!0,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!0,bloom:!1,cloudShadows:!0,dappledLight:!0,glassGlare:!0,parkTrees:!0,smokeShading:!0,vehicleSoot:!0,collisionDebris:!0,crows:!0,streetDressing:!0,crowdWave:!0,japaneseSignals:!0,windowGlow:!0,neonLights:!0,vehicleLightPools:!0,searchlight:!0,pigeons:!0,streetLights:!0},av={low:{heightHaze:!0,footprintAo:!0,contactAo:!1,roadDetail:!0,roadMottle:!1,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!1,bloom:!1,cloudShadows:!0,dappledLight:!1,glassGlare:!0,parkTrees:!0,smokeShading:!1,vehicleSoot:!0,collisionDebris:!0,crows:!1,streetDressing:!1,crowdWave:!1,japaneseSignals:!0,windowGlow:!0,neonLights:!0,vehicleLightPools:!0,searchlight:!0,pigeons:!1,streetLights:!0},medium:Xg,high:{...Xg,roadSparkle:!0,bloom:!0}},Tz=new Set(Object.keys(av.medium));function cv(e){return e==="low"||e==="medium"||e==="high"}function SG(e,t={}){return{...av[cv(e)?e:"medium"],...t}}function Az(e){const t=e.trim().toLowerCase();return t==="on"?!0:t==="off"?!1:null}function yG(e){const t=new URLSearchParams(e).get("gfx"),n={};if(!t)return n;for(const i of t.split(",")){const o=i.indexOf(":");if(o<0)continue;const s=i.slice(0,o).trim(),r=Az(i.slice(o+1));!Tz.has(s)||r===null||(n[s]=r)}return n}function bz(e){return{detail:e.roadDetail||e.roadMottle||e.roadSparkle?{grain:e.roadDetail,mottle:e.roadMottle,sparkle:e.roadSparkle}:void 0,markings:e.roadMarkings,medianPlanting:e.medianPlanting}}function Rz(e,t){return{equipment:e.rooftopEquipment,triangleBudget:hL[cv(t)?t:"medium"],parapets:t!=="low",aviationLights:e.aviationLights}}function EG(e){return{enabled:e.postFx,bloom:e.postFx&&e.bloom}}function wG(e){return{cloudShadows:e.cloudShadows,dappledLight:e.dappledLight}}function TG(e,t){return{footprintAo:e.footprintAo,roadSurface:bz(e),rooftop:Rz(e,t),glassGlare:e.glassGlare,parkTrees:e.parkTrees,streetDressing:e.streetDressing,crowRoosts:e.crows||e.pigeons,japaneseSignals:e.japaneseSignals,nightLights:e.neonLights,streetLights:e.streetLights}}function AG(e){return{contactAo:e.contactAo,smokeShading:e.smokeShading,vehicleSoot:e.vehicleSoot,collisionDebris:e.collisionDebris}}const Bc=32,Cz={noon:{saturation:1.04,greenBoost:.14,shadowTint:[.97,.99,1.04],highlightTint:[1,1,1],contrast:.08},dusk:{saturation:1.06,greenBoost:.04,shadowTint:[.95,.95,1.06],highlightTint:[1.04,1,.9],contrast:.06},night:{saturation:.95,greenBoost:0,shadowTint:[.9,.97,1.12],highlightTint:[1,1,1.02],contrast:.05}};function ec(e){return Math.min(1,Math.max(0,e))}function bu(e,t,n){const i=ec((n-e)/(t-e));return i*i*(3-2*i)}function Pz(e,t,n,i){const o=Cz[e],s=.2126*t+.7152*n+.0722*i,r=ec((n-Math.max(t,i))*4),a=o.saturation+o.greenBoost*r,c=1-bu(.05,.55,s),l=bu(.4,1,s),u=[0,0,0],h=[t,n,i];for(let f=0;f<3;f++){let d=s+(h[f]-s)*a;d*=1+(o.shadowTint[f]-1)*c,d*=1+(o.highlightTint[f]-1)*l,d=ec(d),u[f]=ec(d+(bu(0,1,d)-d)*o.contrast)}return u}function of(e,t=new Uint8Array(Bc**3*4)){const n=Bc,i=1/(n-1);for(let o=0;o<n;o++)for(let s=0;s<n;s++)for(let r=0;r<n;r++){const a=Pz(e,r*i,o*i,s*i),c=(o*n*n+s*n+r)*4;t[c]=Math.round(a[0]*255),t[c+1]=Math.round(a[1]*255),t[c+2]=Math.round(a[2]*255),t[c+3]=255}return t}const Yg=new Map;function $g(e){let t=Yg.get(e);return t||(t=of(e),Yg.set(e,t)),t}function Iz(e,t,n,i){const o=$g(e),s=$g(t);if(n<=0||e===t)return i.set(o),i;if(n>=1)return i.set(s),i;for(let r=0;r<i.length;r++)i[r]=Math.round(o[r]+(s[r]-o[r])*n);return i}const Lz=.45;function qg(e){const t=1-e/Lz;return t<=0?0:t*t}const Dz=.2,Nz=.92,Oz=.08,Uz=.35,Kg=4,lv=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,Fz=`
uniform sampler2D tScene;
uniform sampler2D tLut;
uniform sampler2D tBloom;
uniform vec2 uTexel;
uniform float uAspect;
uniform vec4 uShock;
uniform float uVignette;
uniform float uLutSize;
uniform float uBloomStrength;
uniform vec2 uNightTone;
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
  // 夜の色調と露出（x = 露出、y = ガンマ。既定 1, 1。visual_update_daytime_tokyo_spec §10.11）
  color = pow(max(color * uNightTone.x, vec3(0.0)), vec3(uNightTone.y));
  gl_FragColor = vec4(applyLut(color), 1.0);
  vec2 vc = (vUv - 0.5) * 2.0;
  gl_FragColor.rgb *= 1.0 - uVignette * smoothstep(0.4, 2.0, dot(vc, vc));
}
`,Bz=`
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
`,kz=`
uniform sampler2D tSrc;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
  c += (texture2D(tSrc, vUv + uStep * 1.3846).rgb + texture2D(tSrc, vUv - uStep * 1.3846).rgb) * 0.3162;
  c += (texture2D(tSrc, vUv + uStep * 3.2308).rgb + texture2D(tSrc, vUv - uStep * 3.2308).rgb) * 0.0702;
  gl_FragColor = vec4(c, 1.0);
}
`;function Hz(e){return e.extensions.has("EXT_color_buffer_float")||e.extensions.has("EXT_color_buffer_half_float")}function bG(e,t,n){return!t.enabled||!Hz(e)?null:new Gz(e,{bloom:t.bloom},n)}function Zg(e,t){return new In({vertexShader:lv,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,toneMapped:!1})}const Ru=64;function sf(e){return new Fi(1,1,{type:Es,depthBuffer:e,stencilBuffer:e,minFilter:xe,magFilter:xe,generateMipmaps:!1})}function zz(){const e=sf(!0);return e.texture.colorSpace=ze,e.isXRRenderTarget=!0,e}class Gz{constructor(t,n,i){this.renderer=t;const o=Bc;of(i,this.lutData),this.lutTexture=new Mo(this.lutData,o*o,o,Fe,Wn),this.lutTexture.minFilter=xe,this.lutTexture.magFilter=xe,this.lutTexture.generateMipmaps=!1,this.lutTexture.needsUpdate=!0,this.bloomA=n.bloom?sf(!1):null,this.bloomB=n.bloom?sf(!1):null;const s={FXAA:""};n.bloom&&(s.BLOOM=""),this.uber=new In({vertexShader:lv,fragmentShader:Fz,defines:s,uniforms:{tScene:{value:this.sceneTarget.texture},tLut:{value:this.lutTexture},tBloom:{value:this.bloomA?.texture??null},uTexel:{value:new Et(1,1)},uAspect:{value:1},uShock:{value:new oe(.5,.5,0,0)},uVignette:{value:Dz},uLutSize:{value:o},uBloomStrength:{value:Uz},uNightTone:{value:new Et(1,1)}},depthTest:!1,depthWrite:!1,toneMapped:!1}),this.brightMat=n.bloom?Zg(Bz,{tSrc:{value:this.sceneTarget.texture},uSrcTexel:{value:new Et(1,1)},uThreshold:{value:Nz},uKnee:{value:Oz}}):null,this.blurMat=n.bloom?Zg(kz,{tSrc:{value:null},uStep:{value:new Et(1,0)}}):null;const r=new ce;r.setAttribute("position",new Yt([-1,-1,0,3,-1,0,-1,3,0],3)),this.quad=new Nt(r,this.uber),this.quad.frustumCulled=!1,this.quadScene.add(this.quad),this.setSize()}sceneTarget=zz();bloomA;bloomB;quadScene=new P_;quadCamera=new vf(-1,1,1,-1,0,1);quad;uber;brightMat;blurMat;lutData=new Uint8Array(Bc**3*4);lutTexture;bufSize=new Et;shockWorld=new N;shockProj=new N;shockStrength=0;lutKey="";shockElapsed=0;getSceneTarget(){return this.sceneTarget}getUberMaterial(){return this.uber}getBloomTargetSize(){return{width:this.bloomA?.width??0,height:this.bloomA?.height??0}}setSize(){const{x:t,y:n}=this.renderer.getDrawingBufferSize(this.bufSize),i=Math.max(1,Math.floor(t)),o=Math.max(1,Math.floor(n));if(this.sceneTarget.setSize(i,o),this.uber.uniforms.uTexel.value.set(1/i,1/o),this.uber.uniforms.uAspect.value=i/o,this.bloomA&&this.bloomB&&this.brightMat){const s=Math.max(1,Math.floor(i/Kg)),r=Math.max(1,Math.floor(o/Kg));this.bloomA.setSize(s,r),this.bloomB.setSize(s,r),this.brightMat.uniforms.uSrcTexel.value.set(1/i,1/o)}}setTimeOfDay(t){of(t,this.lutData),this.lutTexture.needsUpdate=!0,this.lutKey=""}setDayBlend(t){const n=Math.round(Math.min(1,Math.max(0,t.t))*Ru);let i=`${t.a}>${t.b}:${n}`;n===0?i=t.a:n===Ru&&(i=t.b),i!==this.lutKey&&(this.lutKey=i,Iz(t.a,t.b,n/Ru,this.lutData),this.lutTexture.needsUpdate=!0)}setNightTone(t,n){this.uber.uniforms.uNightTone.value.set(t,n)}triggerShock(t,n,i,o){o<=0||o<this.shockStrength*qg(this.shockElapsed)||(this.shockStrength=o,this.shockElapsed=0,this.shockWorld.set(t,i,n))}update(t,n){const i=this.uber.uniforms.uShock.value;if(this.shockStrength<=0){i.z=0;return}this.shockElapsed+=t;const o=this.shockStrength*qg(this.shockElapsed);if(o<=0){this.shockStrength=0,i.z=0;return}this.shockProj.copy(this.shockWorld).project(n),i.set(this.shockProj.x*.5+.5,this.shockProj.y*.5+.5,o,this.shockElapsed)}render(t,n){const i=this.renderer;i.setRenderTarget(this.sceneTarget),i.render(t,n),this.renderBloom(),i.setRenderTarget(null),this.quad.material=this.uber,i.render(this.quadScene,this.quadCamera)}renderBloom(){if(!this.bloomA||!this.bloomB||!this.brightMat||!this.blurMat)return;const t=this.renderer,n=this.blurMat.uniforms.uStep.value;this.quad.material=this.brightMat,t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera),this.quad.material=this.blurMat,this.blurMat.uniforms.tSrc.value=this.bloomA.texture,n.set(1/this.bloomA.width,0),t.setRenderTarget(this.bloomB),t.render(this.quadScene,this.quadCamera),this.blurMat.uniforms.tSrc.value=this.bloomB.texture,n.set(0,1/this.bloomA.height),t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera)}warmUp(t){const n=this.renderer;if(n.setRenderTarget(this.sceneTarget),t(),this.bloomA&&this.brightMat&&this.blurMat){n.setRenderTarget(this.bloomA);for(const i of[this.brightMat,this.blurMat])this.quad.material=i,n.compile(this.quadScene,this.quadCamera)}n.setRenderTarget(null),this.quad.material=this.uber,n.compile(this.quadScene,this.quadCamera)}dispose(){this.sceneTarget.dispose(),this.bloomA?.dispose(),this.bloomB?.dispose(),this.uber.dispose(),this.brightMat?.dispose(),this.blurMat?.dispose(),this.lutTexture.dispose(),this.quad.geometry.dispose()}}const Jg=15*Math.PI/180,rf=48,Qg=400,Wz=1.5;function uv(e,t,n,i,o=0){const s={x:t,y:o,z:n};return e==="classic"?{position:{x:t,y:o+i,z:n+Wz},lookAt:s}:{position:{x:t,y:o+i*Math.cos(Jg),z:n+i*Math.sin(Jg)},lookAt:s}}class Vz{camera;mode;currentX=0;currentY=0;currentHeight=32;currentZ=null;shakeAmplitude=0;shakeTimer=0;shakeDuration=.35;shakePhase=0;constructor(t,n="aerial"){this.mode=n,this.camera=new qe(rf,t,1,Qg),this.camera.up.set(0,0,-1)}setMode(t){this.mode=t}getMode(){return this.mode}getHudZoomScale(){return Math.max(.4,this.currentHeight/32)}resize(t,n){this.camera.aspect=Math.max(.5,t/Math.max(1,n)),this.camera.updateProjectionMatrix()}restoreProjection(){this.camera.fov=rf,this.camera.near=1,this.camera.far=Qg,this.camera.up.set(0,0,-1),this.camera.updateProjectionMatrix()}snapTo(t,n){this.currentX=t,this.currentY=n}triggerShake(t,n){t<=.001||t>=this.shakeAmplitude*(this.shakeTimer/Math.max(.001,this.shakeDuration))&&(this.shakeAmplitude=t,this.shakeDuration=n,this.shakeTimer=n)}update(t,n,i,o,s,r,a=0,c=0,l=!1,u=0,h=0){const f=Math.hypot(i,o),d=h>.1||f>.5,{desiredX:p,desiredY:g,desiredHeight:m}=this.computeDesiredTarget(t,n,i,o,s,a,c,l,h),_=l&&d?5.5:8,v=l&&d?3.2:4,x=1-Math.exp(-_*r);this.currentX+=(p-this.currentX)*x,this.currentY+=(g-this.currentY)*x,this.currentHeight+=(m-this.currentHeight)*(1-Math.exp(-v*r)),this.currentZ=this.currentZ===null?u:this.currentZ+(u-this.currentZ)*x;const{shakeOffsetX:M,shakeOffsetY:b}=this.advanceShake(r),{position:w,lookAt:A}=uv(this.mode,this.currentX,this.currentY,this.currentHeight,this.currentZ);this.camera.position.set(w.x+M,w.y,w.z+b),this.camera.lookAt(A.x+M*.5,A.y,A.z+b*.5)}getHeight(){return this.currentHeight}getCenterX(){return this.currentX}getCenterY(){return this.currentY}computeDesiredTarget(t,n,i,o,s,r,a,c,l=0){const u=Math.hypot(i,o),h=l>.1||u>.5;if(c&&!h)return{desiredX:t,desiredY:n,desiredHeight:14};let f=s?.45:.15;c&&(f=.05);const d=s?36:20.8,p=64,g=s?.9:.72,m=Math.max(0,l)*.45;return{desiredX:t+i*f+r,desiredY:n+o*f+a,desiredHeight:Math.min(p,d+u*g+m)}}advanceShake(t){if(this.shakeTimer<=0)return{shakeOffsetX:0,shakeOffsetY:0};this.shakeTimer=Math.max(0,this.shakeTimer-t),this.shakePhase+=t*55;const n=this.shakeTimer/Math.max(.001,this.shakeDuration),i=this.shakeAmplitude*n;return{shakeOffsetX:Math.sin(this.shakePhase*1.7)*i,shakeOffsetY:Math.cos(this.shakePhase*2.3)*i}}}const hv=[{value:"classic",label:"標準（ゲーム本体・真上）"},{value:"aerial",label:"航空写真（ゲーム本体・斜め15°）"},{value:"free-classic",label:"自由俯瞰・標準角度（真上・ズーム可）"},{value:"free-aerial",label:"自由俯瞰・航空写真角度（斜め15°・ズーム可）"},{value:"free",label:"自由俯瞰・従来（斜め約33°・ズーム可）"}],Xz=[{value:"walk",label:"徒歩"},{value:"vehicle",label:"乗車"},{value:"vmax",label:"乗車・最高速"}],Yz=48;function RG(e){return Xz.some(t=>t.value===e)?e:"walk"}const jg=.65,$z=75*Math.PI/180,t_=45,qz=3e3,Kz=160,Zz=40,Jz=800,Qz=240,jz=30,t4=400,e4=10;function CG(e){return hv.some(t=>t.value===e)?e:"free"}function Qi(e){return e==="classic"||e==="aerial"}function e_(e){return e==="free-classic"?"classic":e==="free-aerial"?"aerial":null}class PG{mode;gameCtrl;freeCamera;centerX=0;centerY=0;freeHeight;freeYawRad=0;freeTiltRad=Math.atan(jg);minFreeHeight;maxFreeHeight;pose;vehicleTopSpeed;constructor(t,n="free",i={}){this.mode=n,this.freeHeight=i.freeHeight??Kz,this.minFreeHeight=i.minFreeHeight??Zz,this.maxFreeHeight=i.maxFreeHeight??Jz,this.pose=i.pose??"walk",this.vehicleTopSpeed=i.vehicleTopSpeed??Yz,this.gameCtrl=new Vz(t,Qi(n)?n:"aerial"),this.freeCamera=new qe(t_,t,1,qz),this.freeCamera.up.set(0,0,-1),this.applyFreeFov()}getPose(){return this.pose}getMode(){return this.mode}setMode(t){this.mode=t,Qi(t)?(this.gameCtrl.setMode(t),this.gameCtrl.snapTo(this.centerX,this.centerY)):this.applyFreeFov()}getCamera(){return Qi(this.mode)?this.gameCtrl.camera:this.freeCamera}getCenter(){return{x:this.centerX,y:this.centerY}}setCenter(t,n){this.centerX=t,this.centerY=n}focusOn(t,n){this.setCenter(t,n),this.gameCtrl.snapTo(t,n)}getHeight(){return Qi(this.mode)?this.gameCtrl.getHeight():this.freeHeight}orbitFree(t,n){this.mode==="free"&&(this.freeYawRad+=t,this.freeTiltRad=Math.max(0,Math.min($z,this.freeTiltRad+n)))}resetFreeOrbit(){this.freeYawRad=0,this.freeTiltRad=Math.atan(jg)}getFreeOrbit(){return{yawRad:this.freeYawRad,tiltRad:this.freeTiltRad}}getDragScale(){return this.getHeight()/t4}getDragDeltaWorld(t,n){const i=this.getDragScale(),o=this.mode==="free"?this.freeYawRad:0,s=Math.cos(o),r=Math.sin(o);return{dx:(-t*s-n*r)*i,dy:(t*r-n*s)*i}}zoom(t){if(Qi(this.mode)||t===0)return;const n=this.freeHeight*(t>0?1.12:.89);this.freeHeight=Math.max(this.minFreeHeight,Math.min(this.maxFreeHeight,n))}resize(t,n){this.gameCtrl.resize(t,n),this.freeCamera.aspect=this.gameCtrl.camera.aspect,this.freeCamera.updateProjectionMatrix()}update(t,n,i){const o=Qi(this.mode)?jz:Qz,s=n*o,r=i*o;if(this.centerX+=s*t,this.centerY+=r*t,Qi(this.mode)){const f=s===0&&r===0&&this.pose==="vmax";this.gameCtrl.update(this.centerX,this.centerY,s,f?-this.vehicleTopSpeed:r,this.pose!=="walk",t);return}const a=e_(this.mode);if(a){const{position:f,lookAt:d}=uv(a,this.centerX,this.centerY,this.freeHeight);this.freeCamera.up.set(0,0,-1),this.freeCamera.position.set(f.x,f.y,f.z),this.freeCamera.lookAt(d.x,d.y,d.z);return}const c=this.freeHeight*Math.cos(this.freeTiltRad),l=this.freeHeight*Math.sin(this.freeTiltRad),u=Math.sin(this.freeYawRad),h=Math.cos(this.freeYawRad);this.freeCamera.up.set(-u,0,-h),this.freeCamera.position.set(this.centerX+u*l,c,this.centerY+h*l),this.freeCamera.lookAt(this.centerX,0,this.centerY)}settle(){this.update(e4,0,0)}applyFreeFov(){this.freeCamera.fov=e_(this.mode)?rf:t_,this.freeCamera.updateProjectionMatrix()}}function IG(e,t,n,i={}){const o=document.createElement("label");o.style.cssText=`position:${i.position??"fixed"};top:12px;right:12px;z-index:21;background:rgba(15,23,42,0.88);color:#f8fafc;padding:8px 12px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;display:flex;gap:8px;align-items:center;`,o.textContent="カメラモード";const s=document.createElement("select");s.id=i.id??"preview-camera-mode";for(const r of hv){const a=document.createElement("option");a.value=r.value,a.textContent=r.label,s.appendChild(a)}return s.value=t.getMode(),s.addEventListener("change",()=>{const r=s.value;t.setMode(r),n?.(r),s.blur()}),o.appendChild(s),e.appendChild(o),s}export{wG as $,ft as A,SG as B,le as C,yG as D,vG as E,bG as F,Ai as G,mG as H,IG as I,wB as J,JA as K,EG as L,wH as M,TG as N,cG as O,Le as P,rG as Q,c4 as R,P_ as S,_e as T,gG as U,Et as V,o4 as W,MG as X,xG as Y,aG as Z,_4 as _,se as a,F4 as a$,tG as a0,j4 as a1,nG as a2,N as a3,W4 as a4,iG as a5,jx as a6,Hr as a7,Lx as a8,oG as a9,Fa as aA,kg as aB,yD as aC,Mo as aD,Fe as aE,Cn as aF,xe as aG,ns as aH,rv as aI,In as aJ,a4 as aK,ce as aL,Ht as aM,WA as aN,i4 as aO,NA as aP,r4 as aQ,yf as aR,Pu as aS,wv as aT,eo as aU,Mv as aV,L_ as aW,Op as aX,yt as aY,Ve as aZ,io as a_,Vz as aa,zi as ab,Nt as ac,Xe as ad,cs as ae,ex as af,L4 as ag,Wc as ah,D4 as ai,Kt as aj,N4 as ak,O4 as al,Me as am,T4 as an,A4 as ao,b4 as ap,R4 as aq,v4 as ar,S4 as as,w4 as at,y4 as au,E4 as av,oc as aw,n4 as ax,xo as ay,pG as az,b1 as b,U4 as b$,mr as b0,Be as b1,dG as b2,N_ as b3,_o as b4,D_ as b5,dO as b6,Zt as b7,Pe as b8,ze as b9,s4 as bA,LA as bB,G3 as bC,W3 as bD,V3 as bE,oe as bF,Fc as bG,Ok as bH,uG as bI,Ik as bJ,x4 as bK,hG as bL,fG as bM,Yt as bN,on as bO,Re as bP,Zc as bQ,bF as bR,Rn as bS,po as bT,CD as bU,wM as bV,ji as bW,fB as bX,H4 as bY,z4 as bZ,dB as b_,UA as ba,l1 as bb,qc as bc,nn as bd,dR as be,Bn as bf,B_ as bg,tb as bh,PN as bi,rd as bj,ad as bk,cd as bl,sd as bm,Ja as bn,F_ as bo,xx as bp,ld as bq,cr as br,TM as bs,nl as bt,c3 as bu,B4 as bv,Tf as bw,I4 as bx,C4 as by,P4 as bz,Un as c,V4 as c0,BB as c1,lG as c2,Xb as c3,ZH as c4,JH as c5,sv as c6,Ei as c7,k4 as c8,l4 as c9,sG as ca,h4 as cb,pO as cc,xz as cd,_G as ce,eG as cf,u4 as cg,Ez as ch,AG as ci,J4 as cj,Tg as ck,pz as cl,zA as cm,XA as cn,$4 as co,q4 as cp,RG as cq,CG as cr,Xz as cs,hv as ct,M4 as d,lD as e,f4 as f,sn as g,p4 as h,x2 as i,Pf as j,$A as k,G4 as l,Q4 as m,xs as n,Jh as o,X4 as p,Y4 as q,m4 as r,d4 as s,PG as t,a1 as u,Rf as v,Ke as w,g4 as x,K4 as y,Z4 as z};
