(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))n(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const o of r.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&n(o)}).observe(document,{childList:!0,subtree:!0});function t(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(s){if(s.ep)return;s.ep=!0;const r=t(s);fetch(s.href,r)}})();/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const Qc="170",rm=0,tu=1,om=2,Vd=1,am=2,Nn=3,Gn=0,kt=1,rt=2,hi=0,cs=1,nu=2,iu=3,su=4,cm=5,Ci=100,lm=101,um=102,hm=103,dm=104,fm=200,pm=201,mm=202,gm=203,$a=204,Za=205,_m=206,xm=207,Mm=208,vm=209,ym=210,Sm=211,Em=212,Tm=213,bm=214,ja=0,Ja=1,Qa=2,ds=3,ec=4,tc=5,nc=6,ic=7,el=0,Am=1,wm=2,di=0,Rm=1,Cm=2,Pm=3,Im=4,Lm=5,Dm=6,Nm=7,ru="attached",Um="detached",Gd=300,fs=301,ps=302,sc=303,rc=304,Bo=306,vn=1e3,ai=1001,Eo=1002,wt=1003,Wd=1004,tr=1005,Xt=1006,po=1007,Fn=1008,Wn=1009,Xd=1010,Yd=1011,dr=1012,tl=1013,Ii=1014,un=1015,yr=1016,nl=1017,il=1018,ms=1020,qd=35902,Kd=1021,$d=1022,Qt=1023,Zd=1024,jd=1025,ls=1026,gs=1027,sl=1028,rl=1029,Jd=1030,ol=1031,al=1033,mo=33776,go=33777,_o=33778,xo=33779,oc=35840,ac=35841,cc=35842,lc=35843,uc=36196,hc=37492,dc=37496,fc=37808,pc=37809,mc=37810,gc=37811,_c=37812,xc=37813,Mc=37814,vc=37815,yc=37816,Sc=37817,Ec=37818,Tc=37819,bc=37820,Ac=37821,Mo=36492,wc=36494,Rc=36495,Qd=36283,Cc=36284,Pc=36285,Ic=36286,fr=2300,pr=2301,Jo=2302,ou=2400,au=2401,cu=2402,Om=2500,Fm=0,ef=1,Lc=2,Bm=3200,km=3201,cl=0,Hm=1,oi="",At="srgb",Ot="srgb-linear",ko="linear",tt="srgb",Ui=7680,zm=7681,Vm=517,lu=519,Gm=512,Wm=513,Xm=514,tf=515,Ym=516,qm=517,Km=518,$m=519,Dc=35044,NR=35048,uu="300 es",Bn=2e3,To=2001;class ws{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){if(this._listeners===void 0)return!1;const n=this._listeners;return n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){if(this._listeners===void 0)return;const s=this._listeners[e];if(s!==void 0){const r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){if(this._listeners===void 0)return;const n=this._listeners[e.type];if(n!==void 0){e.target=this;const s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}}const Ct=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let hu=1234567;const or=Math.PI/180,_s=180/Math.PI;function hn(){const i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Ct[i&255]+Ct[i>>8&255]+Ct[i>>16&255]+Ct[i>>24&255]+"-"+Ct[e&255]+Ct[e>>8&255]+"-"+Ct[e>>16&15|64]+Ct[e>>24&255]+"-"+Ct[t&63|128]+Ct[t>>8&255]+"-"+Ct[t>>16&255]+Ct[t>>24&255]+Ct[n&255]+Ct[n>>8&255]+Ct[n>>16&255]+Ct[n>>24&255]).toLowerCase()}function Lt(i,e,t){return Math.max(e,Math.min(t,i))}function ll(i,e){return(i%e+e)%e}function Zm(i,e,t,n,s){return n+(i-e)*(s-n)/(t-e)}function jm(i,e,t){return i!==e?(t-i)/(e-i):0}function ar(i,e,t){return(1-t)*i+t*e}function Jm(i,e,t,n){return ar(i,e,1-Math.exp(-t*n))}function Qm(i,e=1){return e-Math.abs(ll(i,e*2)-e)}function eg(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*(3-2*i))}function tg(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*i*(i*(i*6-15)+10))}function ng(i,e){return i+Math.floor(Math.random()*(e-i+1))}function ig(i,e){return i+Math.random()*(e-i)}function sg(i){return i*(.5-Math.random())}function rg(i){i!==void 0&&(hu=i);let e=hu+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function og(i){return i*or}function ag(i){return i*_s}function cg(i){return(i&i-1)===0&&i!==0}function lg(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function ug(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function hg(i,e,t,n,s){const r=Math.cos,o=Math.sin,a=r(t/2),c=o(t/2),l=r((e+n)/2),u=o((e+n)/2),h=r((e-n)/2),d=o((e-n)/2),f=r((n-e)/2),p=o((n-e)/2);switch(s){case"XYX":i.set(a*u,c*h,c*d,a*l);break;case"YZY":i.set(c*d,a*u,c*h,a*l);break;case"ZXZ":i.set(c*h,c*d,a*u,a*l);break;case"XZX":i.set(a*u,c*p,c*f,a*l);break;case"YXY":i.set(c*f,a*u,c*p,a*l);break;case"ZYZ":i.set(c*p,c*f,a*u,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function ln(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function Qe(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}const dg={DEG2RAD:or,RAD2DEG:_s,generateUUID:hn,clamp:Lt,euclideanModulo:ll,mapLinear:Zm,inverseLerp:jm,lerp:ar,damp:Jm,pingpong:Qm,smoothstep:eg,smootherstep:tg,randInt:ng,randFloat:ig,randFloatSpread:sg,seededRandom:rg,degToRad:og,radToDeg:ag,isPowerOfTwo:cg,ceilPowerOfTwo:lg,floorPowerOfTwo:ug,setQuaternionFromProperEuler:hg,normalize:Qe,denormalize:ln};class Ce{constructor(e=0,t=0){Ce.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Lt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*s+e.x,this.y=r*s+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Ue{constructor(e,t,n,s,r,o,a,c,l){Ue.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,c,l)}set(e,t,n,s,r,o,a,c,l){const u=this.elements;return u[0]=e,u[1]=s,u[2]=a,u[3]=t,u[4]=r,u[5]=c,u[6]=n,u[7]=o,u[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[3],c=n[6],l=n[1],u=n[4],h=n[7],d=n[2],f=n[5],p=n[8],_=s[0],g=s[3],m=s[6],M=s[1],y=s[4],x=s[7],R=s[2],b=s[5],A=s[8];return r[0]=o*_+a*M+c*R,r[3]=o*g+a*y+c*b,r[6]=o*m+a*x+c*A,r[1]=l*_+u*M+h*R,r[4]=l*g+u*y+h*b,r[7]=l*m+u*x+h*A,r[2]=d*_+f*M+p*R,r[5]=d*g+f*y+p*b,r[8]=d*m+f*x+p*A,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],c=e[6],l=e[7],u=e[8];return t*o*u-t*a*l-n*r*u+n*a*c+s*r*l-s*o*c}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],c=e[6],l=e[7],u=e[8],h=u*o-a*l,d=a*c-u*r,f=l*r-o*c,p=t*h+n*d+s*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/p;return e[0]=h*_,e[1]=(s*l-u*n)*_,e[2]=(a*n-s*o)*_,e[3]=d*_,e[4]=(u*t-s*c)*_,e[5]=(s*r-a*t)*_,e[6]=f*_,e[7]=(n*c-l*t)*_,e[8]=(o*t-n*r)*_,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,o,a){const c=Math.cos(r),l=Math.sin(r);return this.set(n*c,n*l,-n*(c*o+l*a)+o+e,-s*l,s*c,-s*(-l*o+c*a)+a+t,0,0,1),this}scale(e,t){return this.premultiply(Qo.makeScale(e,t)),this}rotate(e){return this.premultiply(Qo.makeRotation(-e)),this}translate(e,t){return this.premultiply(Qo.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}}const Qo=new Ue;function nf(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function mr(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function fg(){const i=mr("canvas");return i.style.display="block",i}const du={};function nr(i){i in du||(du[i]=!0,console.warn(i))}function pg(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}function mg(i){const e=i.elements;e[2]=.5*e[2]+.5*e[3],e[6]=.5*e[6]+.5*e[7],e[10]=.5*e[10]+.5*e[11],e[14]=.5*e[14]+.5*e[15]}function gg(i){const e=i.elements;e[11]===-1?(e[10]=-e[10]-1,e[14]=-e[14]):(e[10]=-e[10],e[14]=-e[14]+1)}const Ge={enabled:!0,workingColorSpace:Ot,spaces:{},convert:function(i,e,t){return this.enabled===!1||e===t||!e||!t||(this.spaces[e].transfer===tt&&(i.r=zn(i.r),i.g=zn(i.g),i.b=zn(i.b)),this.spaces[e].primaries!==this.spaces[t].primaries&&(i.applyMatrix3(this.spaces[e].toXYZ),i.applyMatrix3(this.spaces[t].fromXYZ)),this.spaces[t].transfer===tt&&(i.r=us(i.r),i.g=us(i.g),i.b=us(i.b))),i},fromWorkingColorSpace:function(i,e){return this.convert(i,this.workingColorSpace,e)},toWorkingColorSpace:function(i,e){return this.convert(i,e,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===oi?ko:this.spaces[i].transfer},getLuminanceCoefficients:function(i,e=this.workingColorSpace){return i.fromArray(this.spaces[e].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,e,t){return i.copy(this.spaces[e].toXYZ).multiply(this.spaces[t].fromXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}};function zn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function us(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}const fu=[.64,.33,.3,.6,.15,.06],pu=[.2126,.7152,.0722],mu=[.3127,.329],gu=new Ue().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),_u=new Ue().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Ge.define({[Ot]:{primaries:fu,whitePoint:mu,transfer:ko,toXYZ:gu,fromXYZ:_u,luminanceCoefficients:pu,workingColorSpaceConfig:{unpackColorSpace:At},outputColorSpaceConfig:{drawingBufferColorSpace:At}},[At]:{primaries:fu,whitePoint:mu,transfer:tt,toXYZ:gu,fromXYZ:_u,luminanceCoefficients:pu,outputColorSpaceConfig:{drawingBufferColorSpace:At}}});let Oi;class _g{static getDataURL(e){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let t;if(e instanceof HTMLCanvasElement)t=e;else{Oi===void 0&&(Oi=mr("canvas")),Oi.width=e.width,Oi.height=e.height;const n=Oi.getContext("2d");e instanceof ImageData?n.putImageData(e,0,0):n.drawImage(e,0,0,e.width,e.height),t=Oi}return t.width>2048||t.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",e),t.toDataURL("image/jpeg",.6)):t.toDataURL("image/png")}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=mr("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=zn(r[o]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(zn(t[n]/255)*255):t[n]=zn(t[n]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let xg=0;class sf{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:xg++}),this.uuid=hn(),this.data=e,this.dataReady=!0,this.version=0}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(ea(s[o].image)):r.push(ea(s[o]))}else r=ea(s);n.url=r}return t||(e.images[this.uuid]=n),n}}function ea(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?_g.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let Mg=0;class yt extends ws{constructor(e=yt.DEFAULT_IMAGE,t=yt.DEFAULT_MAPPING,n=ai,s=ai,r=Xt,o=Fn,a=Qt,c=Wn,l=yt.DEFAULT_ANISOTROPY,u=oi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Mg++}),this.uuid=hn(),this.name="",this.source=new sf(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new Ce(0,0),this.repeat=new Ce(1,1),this.center=new Ce(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ue,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Gd)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case vn:e.x=e.x-Math.floor(e.x);break;case ai:e.x=e.x<0?0:1;break;case Eo:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case vn:e.y=e.y-Math.floor(e.y);break;case ai:e.y=e.y<0?0:1;break;case Eo:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}yt.DEFAULT_IMAGE=null;yt.DEFAULT_MAPPING=Gd;yt.DEFAULT_ANISOTROPY=1;class $e{constructor(e=0,t=0,n=0,s=1){$e.prototype.isVector4=!0,this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r;const c=e.elements,l=c[0],u=c[4],h=c[8],d=c[1],f=c[5],p=c[9],_=c[2],g=c[6],m=c[10];if(Math.abs(u-d)<.01&&Math.abs(h-_)<.01&&Math.abs(p-g)<.01){if(Math.abs(u+d)<.1&&Math.abs(h+_)<.1&&Math.abs(p+g)<.1&&Math.abs(l+f+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const y=(l+1)/2,x=(f+1)/2,R=(m+1)/2,b=(u+d)/4,A=(h+_)/4,P=(p+g)/4;return y>x&&y>R?y<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(y),s=b/n,r=A/n):x>R?x<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(x),n=b/s,r=P/s):R<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(R),n=A/r,s=P/r),this.set(n,s,r,t),this}let M=Math.sqrt((g-p)*(g-p)+(h-_)*(h-_)+(d-u)*(d-u));return Math.abs(M)<.001&&(M=1),this.x=(g-p)/M,this.y=(h-_)/M,this.z=(d-u)/M,this.w=Math.acos((l+f+m-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this.w=Math.max(e.w,Math.min(t.w,this.w)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this.w=Math.max(e,Math.min(t,this.w)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class vg extends ws{constructor(e=1,t=1,n={}){super(),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=1,this.scissor=new $e(0,0,e,t),this.scissorTest=!1,this.viewport=new $e(0,0,e,t);const s={width:e,height:t,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Xt,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);const r=new yt(s,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);r.flipY=!1,r.generateMipmaps=n.generateMipmaps,r.internalFormat=n.internalFormat,this.textures=[];const o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let n=0,s=e.textures.length;n<s;n++)this.textures[n]=e.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0;const t=Object.assign({},e.texture.image);return this.texture.source=new sf(t),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Li extends vg{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class rf extends yt{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=wt,this.minFilter=wt,this.wrapR=ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class yg extends yt{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=wt,this.minFilter=wt,this.wrapR=ai,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class mi{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,o,a){let c=n[s+0],l=n[s+1],u=n[s+2],h=n[s+3];const d=r[o+0],f=r[o+1],p=r[o+2],_=r[o+3];if(a===0){e[t+0]=c,e[t+1]=l,e[t+2]=u,e[t+3]=h;return}if(a===1){e[t+0]=d,e[t+1]=f,e[t+2]=p,e[t+3]=_;return}if(h!==_||c!==d||l!==f||u!==p){let g=1-a;const m=c*d+l*f+u*p+h*_,M=m>=0?1:-1,y=1-m*m;if(y>Number.EPSILON){const R=Math.sqrt(y),b=Math.atan2(R,m*M);g=Math.sin(g*b)/R,a=Math.sin(a*b)/R}const x=a*M;if(c=c*g+d*x,l=l*g+f*x,u=u*g+p*x,h=h*g+_*x,g===1-a){const R=1/Math.sqrt(c*c+l*l+u*u+h*h);c*=R,l*=R,u*=R,h*=R}}e[t]=c,e[t+1]=l,e[t+2]=u,e[t+3]=h}static multiplyQuaternionsFlat(e,t,n,s,r,o){const a=n[s],c=n[s+1],l=n[s+2],u=n[s+3],h=r[o],d=r[o+1],f=r[o+2],p=r[o+3];return e[t]=a*p+u*h+c*f-l*d,e[t+1]=c*p+u*d+l*h-a*f,e[t+2]=l*p+u*f+a*d-c*h,e[t+3]=u*p-a*h-c*d-l*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,s=e._y,r=e._z,o=e._order,a=Math.cos,c=Math.sin,l=a(n/2),u=a(s/2),h=a(r/2),d=c(n/2),f=c(s/2),p=c(r/2);switch(o){case"XYZ":this._x=d*u*h+l*f*p,this._y=l*f*h-d*u*p,this._z=l*u*p+d*f*h,this._w=l*u*h-d*f*p;break;case"YXZ":this._x=d*u*h+l*f*p,this._y=l*f*h-d*u*p,this._z=l*u*p-d*f*h,this._w=l*u*h+d*f*p;break;case"ZXY":this._x=d*u*h-l*f*p,this._y=l*f*h+d*u*p,this._z=l*u*p+d*f*h,this._w=l*u*h-d*f*p;break;case"ZYX":this._x=d*u*h-l*f*p,this._y=l*f*h+d*u*p,this._z=l*u*p-d*f*h,this._w=l*u*h+d*f*p;break;case"YZX":this._x=d*u*h+l*f*p,this._y=l*f*h+d*u*p,this._z=l*u*p-d*f*h,this._w=l*u*h-d*f*p;break;case"XZY":this._x=d*u*h-l*f*p,this._y=l*f*h-d*u*p,this._z=l*u*p+d*f*h,this._w=l*u*h+d*f*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],s=t[4],r=t[8],o=t[1],a=t[5],c=t[9],l=t[2],u=t[6],h=t[10],d=n+a+h;if(d>0){const f=.5/Math.sqrt(d+1);this._w=.25/f,this._x=(u-c)*f,this._y=(r-l)*f,this._z=(o-s)*f}else if(n>a&&n>h){const f=2*Math.sqrt(1+n-a-h);this._w=(u-c)/f,this._x=.25*f,this._y=(s+o)/f,this._z=(r+l)/f}else if(a>h){const f=2*Math.sqrt(1+a-n-h);this._w=(r-l)/f,this._x=(s+o)/f,this._y=.25*f,this._z=(c+u)/f}else{const f=2*Math.sqrt(1+h-n-a);this._w=(o-s)/f,this._x=(r+l)/f,this._y=(c+u)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<Number.EPSILON?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Lt(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,s=e._y,r=e._z,o=e._w,a=t._x,c=t._y,l=t._z,u=t._w;return this._x=n*u+o*a+s*l-r*c,this._y=s*u+o*c+r*a-n*l,this._z=r*u+o*l+n*c-s*a,this._w=o*u-n*a-s*c-r*l,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);const n=this._x,s=this._y,r=this._z,o=this._w;let a=o*e._w+n*e._x+s*e._y+r*e._z;if(a<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,a=-a):this.copy(e),a>=1)return this._w=o,this._x=n,this._y=s,this._z=r,this;const c=1-a*a;if(c<=Number.EPSILON){const f=1-t;return this._w=f*o+t*this._w,this._x=f*n+t*this._x,this._y=f*s+t*this._y,this._z=f*r+t*this._z,this.normalize(),this}const l=Math.sqrt(c),u=Math.atan2(l,a),h=Math.sin((1-t)*u)/l,d=Math.sin(t*u)/l;return this._w=o*h+this._w*d,this._x=n*h+this._x*d,this._y=s*h+this._y*d,this._z=r*h+this._z*d,this._onChangeCallback(),this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class I{constructor(e=0,t=0,n=0){I.prototype.isVector3=!0,this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(xu.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(xu.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(e){const t=this.x,n=this.y,s=this.z,r=e.x,o=e.y,a=e.z,c=e.w,l=2*(o*s-a*n),u=2*(a*t-r*s),h=2*(r*n-o*t);return this.x=t+c*l+o*h-a*u,this.y=n+c*u+a*l-r*h,this.z=s+c*h+r*u-o*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,s=e.y,r=e.z,o=t.x,a=t.y,c=t.z;return this.x=s*c-r*a,this.y=r*o-n*c,this.z=n*a-s*o,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ta.copy(this).projectOnVector(e),this.sub(ta)}reflect(e){return this.sub(ta.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Lt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const ta=new I,xu=new mi;class tn{constructor(e=new I(1/0,1/0,1/0),t=new I(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(rn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(rn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=rn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,rn):rn.fromBufferAttribute(r,o),rn.applyMatrix4(e.matrixWorld),this.expandByPoint(rn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Rr.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Rr.copy(n.boundingBox)),Rr.applyMatrix4(e.matrixWorld),this.union(Rr)}const s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,rn),rn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Bs),Cr.subVectors(this.max,Bs),Fi.subVectors(e.a,Bs),Bi.subVectors(e.b,Bs),ki.subVectors(e.c,Bs),Zn.subVectors(Bi,Fi),jn.subVectors(ki,Bi),xi.subVectors(Fi,ki);let t=[0,-Zn.z,Zn.y,0,-jn.z,jn.y,0,-xi.z,xi.y,Zn.z,0,-Zn.x,jn.z,0,-jn.x,xi.z,0,-xi.x,-Zn.y,Zn.x,0,-jn.y,jn.x,0,-xi.y,xi.x,0];return!na(t,Fi,Bi,ki,Cr)||(t=[1,0,0,0,1,0,0,0,1],!na(t,Fi,Bi,ki,Cr))?!1:(Pr.crossVectors(Zn,jn),t=[Pr.x,Pr.y,Pr.z],na(t,Fi,Bi,ki,Cr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,rn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(rn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Rn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Rn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Rn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Rn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Rn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Rn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Rn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Rn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Rn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}}const Rn=[new I,new I,new I,new I,new I,new I,new I,new I],rn=new I,Rr=new tn,Fi=new I,Bi=new I,ki=new I,Zn=new I,jn=new I,xi=new I,Bs=new I,Cr=new I,Pr=new I,Mi=new I;function na(i,e,t,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){Mi.fromArray(i,r);const a=s.x*Math.abs(Mi.x)+s.y*Math.abs(Mi.y)+s.z*Math.abs(Mi.z),c=e.dot(Mi),l=t.dot(Mi),u=n.dot(Mi);if(Math.max(-Math.max(c,l,u),Math.min(c,l,u))>a)return!1}return!0}const Sg=new tn,ks=new I,ia=new I;class En{constructor(e=new I,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):Sg.setFromPoints(e).getCenter(n);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;ks.subVectors(e,this.center);const t=ks.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(ks,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(ia.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(ks.copy(e.center).add(ia)),this.expandByPoint(ks.copy(e.center).sub(ia))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}}const Cn=new I,sa=new I,Ir=new I,Jn=new I,ra=new I,Lr=new I,oa=new I;class Sr{constructor(e=new I,t=new I(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Cn)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=Cn.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Cn.copy(this.origin).addScaledVector(this.direction,t),Cn.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){sa.copy(e).add(t).multiplyScalar(.5),Ir.copy(t).sub(e).normalize(),Jn.copy(this.origin).sub(sa);const r=e.distanceTo(t)*.5,o=-this.direction.dot(Ir),a=Jn.dot(this.direction),c=-Jn.dot(Ir),l=Jn.lengthSq(),u=Math.abs(1-o*o);let h,d,f,p;if(u>0)if(h=o*c-a,d=o*a-c,p=r*u,h>=0)if(d>=-p)if(d<=p){const _=1/u;h*=_,d*=_,f=h*(h+o*d+2*a)+d*(o*h+d+2*c)+l}else d=r,h=Math.max(0,-(o*d+a)),f=-h*h+d*(d+2*c)+l;else d=-r,h=Math.max(0,-(o*d+a)),f=-h*h+d*(d+2*c)+l;else d<=-p?(h=Math.max(0,-(-o*r+a)),d=h>0?-r:Math.min(Math.max(-r,-c),r),f=-h*h+d*(d+2*c)+l):d<=p?(h=0,d=Math.min(Math.max(-r,-c),r),f=d*(d+2*c)+l):(h=Math.max(0,-(o*r+a)),d=h>0?r:Math.min(Math.max(-r,-c),r),f=-h*h+d*(d+2*c)+l);else d=o>0?-r:r,h=Math.max(0,-(o*d+a)),f=-h*h+d*(d+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,h),s&&s.copy(sa).addScaledVector(Ir,d),f}intersectSphere(e,t){Cn.subVectors(e.center,this.origin);const n=Cn.dot(this.direction),s=Cn.dot(Cn)-n*n,r=e.radius*e.radius;if(s>r)return null;const o=Math.sqrt(r-s),a=n-o,c=n+o;return c<0?null:a<0?this.at(c,t):this.at(a,t)}intersectsSphere(e){return this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,o,a,c;const l=1/this.direction.x,u=1/this.direction.y,h=1/this.direction.z,d=this.origin;return l>=0?(n=(e.min.x-d.x)*l,s=(e.max.x-d.x)*l):(n=(e.max.x-d.x)*l,s=(e.min.x-d.x)*l),u>=0?(r=(e.min.y-d.y)*u,o=(e.max.y-d.y)*u):(r=(e.max.y-d.y)*u,o=(e.min.y-d.y)*u),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),h>=0?(a=(e.min.z-d.z)*h,c=(e.max.z-d.z)*h):(a=(e.max.z-d.z)*h,c=(e.min.z-d.z)*h),n>c||a>s)||((a>n||n!==n)&&(n=a),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,Cn)!==null}intersectTriangle(e,t,n,s,r){ra.subVectors(t,e),Lr.subVectors(n,e),oa.crossVectors(ra,Lr);let o=this.direction.dot(oa),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;Jn.subVectors(this.origin,e);const c=a*this.direction.dot(Lr.crossVectors(Jn,Lr));if(c<0)return null;const l=a*this.direction.dot(ra.cross(Jn));if(l<0||c+l>o)return null;const u=-a*Jn.dot(oa);return u<0?null:this.at(u/o,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class we{constructor(e,t,n,s,r,o,a,c,l,u,h,d,f,p,_,g){we.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,c,l,u,h,d,f,p,_,g)}set(e,t,n,s,r,o,a,c,l,u,h,d,f,p,_,g){const m=this.elements;return m[0]=e,m[4]=t,m[8]=n,m[12]=s,m[1]=r,m[5]=o,m[9]=a,m[13]=c,m[2]=l,m[6]=u,m[10]=h,m[14]=d,m[3]=f,m[7]=p,m[11]=_,m[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new we().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){const t=this.elements,n=e.elements,s=1/Hi.setFromMatrixColumn(e,0).length(),r=1/Hi.setFromMatrixColumn(e,1).length(),o=1/Hi.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,s=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),c=Math.cos(s),l=Math.sin(s),u=Math.cos(r),h=Math.sin(r);if(e.order==="XYZ"){const d=o*u,f=o*h,p=a*u,_=a*h;t[0]=c*u,t[4]=-c*h,t[8]=l,t[1]=f+p*l,t[5]=d-_*l,t[9]=-a*c,t[2]=_-d*l,t[6]=p+f*l,t[10]=o*c}else if(e.order==="YXZ"){const d=c*u,f=c*h,p=l*u,_=l*h;t[0]=d+_*a,t[4]=p*a-f,t[8]=o*l,t[1]=o*h,t[5]=o*u,t[9]=-a,t[2]=f*a-p,t[6]=_+d*a,t[10]=o*c}else if(e.order==="ZXY"){const d=c*u,f=c*h,p=l*u,_=l*h;t[0]=d-_*a,t[4]=-o*h,t[8]=p+f*a,t[1]=f+p*a,t[5]=o*u,t[9]=_-d*a,t[2]=-o*l,t[6]=a,t[10]=o*c}else if(e.order==="ZYX"){const d=o*u,f=o*h,p=a*u,_=a*h;t[0]=c*u,t[4]=p*l-f,t[8]=d*l+_,t[1]=c*h,t[5]=_*l+d,t[9]=f*l-p,t[2]=-l,t[6]=a*c,t[10]=o*c}else if(e.order==="YZX"){const d=o*c,f=o*l,p=a*c,_=a*l;t[0]=c*u,t[4]=_-d*h,t[8]=p*h+f,t[1]=h,t[5]=o*u,t[9]=-a*u,t[2]=-l*u,t[6]=f*h+p,t[10]=d-_*h}else if(e.order==="XZY"){const d=o*c,f=o*l,p=a*c,_=a*l;t[0]=c*u,t[4]=-h,t[8]=l*u,t[1]=d*h+_,t[5]=o*u,t[9]=f*h-p,t[2]=p*h-f,t[6]=a*u,t[10]=_*h+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Eg,e,Tg)}lookAt(e,t,n){const s=this.elements;return zt.subVectors(e,t),zt.lengthSq()===0&&(zt.z=1),zt.normalize(),Qn.crossVectors(n,zt),Qn.lengthSq()===0&&(Math.abs(n.z)===1?zt.x+=1e-4:zt.z+=1e-4,zt.normalize(),Qn.crossVectors(n,zt)),Qn.normalize(),Dr.crossVectors(zt,Qn),s[0]=Qn.x,s[4]=Dr.x,s[8]=zt.x,s[1]=Qn.y,s[5]=Dr.y,s[9]=zt.y,s[2]=Qn.z,s[6]=Dr.z,s[10]=zt.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[4],c=n[8],l=n[12],u=n[1],h=n[5],d=n[9],f=n[13],p=n[2],_=n[6],g=n[10],m=n[14],M=n[3],y=n[7],x=n[11],R=n[15],b=s[0],A=s[4],P=s[8],E=s[12],v=s[1],C=s[5],F=s[9],O=s[13],z=s[2],X=s[6],k=s[10],Z=s[14],G=s[3],te=s[7],le=s[11],_e=s[15];return r[0]=o*b+a*v+c*z+l*G,r[4]=o*A+a*C+c*X+l*te,r[8]=o*P+a*F+c*k+l*le,r[12]=o*E+a*O+c*Z+l*_e,r[1]=u*b+h*v+d*z+f*G,r[5]=u*A+h*C+d*X+f*te,r[9]=u*P+h*F+d*k+f*le,r[13]=u*E+h*O+d*Z+f*_e,r[2]=p*b+_*v+g*z+m*G,r[6]=p*A+_*C+g*X+m*te,r[10]=p*P+_*F+g*k+m*le,r[14]=p*E+_*O+g*Z+m*_e,r[3]=M*b+y*v+x*z+R*G,r[7]=M*A+y*C+x*X+R*te,r[11]=M*P+y*F+x*k+R*le,r[15]=M*E+y*O+x*Z+R*_e,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],o=e[1],a=e[5],c=e[9],l=e[13],u=e[2],h=e[6],d=e[10],f=e[14],p=e[3],_=e[7],g=e[11],m=e[15];return p*(+r*c*h-s*l*h-r*a*d+n*l*d+s*a*f-n*c*f)+_*(+t*c*f-t*l*d+r*o*d-s*o*f+s*l*u-r*c*u)+g*(+t*l*h-t*a*f-r*o*h+n*o*f+r*a*u-n*l*u)+m*(-s*a*u-t*c*h+t*a*d+s*o*h-n*o*d+n*c*u)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],c=e[6],l=e[7],u=e[8],h=e[9],d=e[10],f=e[11],p=e[12],_=e[13],g=e[14],m=e[15],M=h*g*l-_*d*l+_*c*f-a*g*f-h*c*m+a*d*m,y=p*d*l-u*g*l-p*c*f+o*g*f+u*c*m-o*d*m,x=u*_*l-p*h*l+p*a*f-o*_*f-u*a*m+o*h*m,R=p*h*c-u*_*c-p*a*d+o*_*d+u*a*g-o*h*g,b=t*M+n*y+s*x+r*R;if(b===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const A=1/b;return e[0]=M*A,e[1]=(_*d*r-h*g*r-_*s*f+n*g*f+h*s*m-n*d*m)*A,e[2]=(a*g*r-_*c*r+_*s*l-n*g*l-a*s*m+n*c*m)*A,e[3]=(h*c*r-a*d*r-h*s*l+n*d*l+a*s*f-n*c*f)*A,e[4]=y*A,e[5]=(u*g*r-p*d*r+p*s*f-t*g*f-u*s*m+t*d*m)*A,e[6]=(p*c*r-o*g*r-p*s*l+t*g*l+o*s*m-t*c*m)*A,e[7]=(o*d*r-u*c*r+u*s*l-t*d*l-o*s*f+t*c*f)*A,e[8]=x*A,e[9]=(p*h*r-u*_*r-p*n*f+t*_*f+u*n*m-t*h*m)*A,e[10]=(o*_*r-p*a*r+p*n*l-t*_*l-o*n*m+t*a*m)*A,e[11]=(u*a*r-o*h*r-u*n*l+t*h*l+o*n*f-t*a*f)*A,e[12]=R*A,e[13]=(u*_*s-p*h*s+p*n*d-t*_*d-u*n*g+t*h*g)*A,e[14]=(p*a*s-o*_*s-p*n*c+t*_*c+o*n*g-t*a*g)*A,e[15]=(o*h*s-u*a*s+u*n*c-t*h*c-o*n*d+t*a*d)*A,this}scale(e){const t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),s=Math.sin(t),r=1-n,o=e.x,a=e.y,c=e.z,l=r*o,u=r*a;return this.set(l*o+n,l*a-s*c,l*c+s*a,0,l*a+s*c,u*a+n,u*c-s*o,0,l*c-s*a,u*c+s*o,r*c*c+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,o){return this.set(1,n,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){const s=this.elements,r=t._x,o=t._y,a=t._z,c=t._w,l=r+r,u=o+o,h=a+a,d=r*l,f=r*u,p=r*h,_=o*u,g=o*h,m=a*h,M=c*l,y=c*u,x=c*h,R=n.x,b=n.y,A=n.z;return s[0]=(1-(_+m))*R,s[1]=(f+x)*R,s[2]=(p-y)*R,s[3]=0,s[4]=(f-x)*b,s[5]=(1-(d+m))*b,s[6]=(g+M)*b,s[7]=0,s[8]=(p+y)*A,s[9]=(g-M)*A,s[10]=(1-(d+_))*A,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){const s=this.elements;let r=Hi.set(s[0],s[1],s[2]).length();const o=Hi.set(s[4],s[5],s[6]).length(),a=Hi.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),e.x=s[12],e.y=s[13],e.z=s[14],on.copy(this);const l=1/r,u=1/o,h=1/a;return on.elements[0]*=l,on.elements[1]*=l,on.elements[2]*=l,on.elements[4]*=u,on.elements[5]*=u,on.elements[6]*=u,on.elements[8]*=h,on.elements[9]*=h,on.elements[10]*=h,t.setFromRotationMatrix(on),n.x=r,n.y=o,n.z=a,this}makePerspective(e,t,n,s,r,o,a=Bn){const c=this.elements,l=2*r/(t-e),u=2*r/(n-s),h=(t+e)/(t-e),d=(n+s)/(n-s);let f,p;if(a===Bn)f=-(o+r)/(o-r),p=-2*o*r/(o-r);else if(a===To)f=-o/(o-r),p=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=l,c[4]=0,c[8]=h,c[12]=0,c[1]=0,c[5]=u,c[9]=d,c[13]=0,c[2]=0,c[6]=0,c[10]=f,c[14]=p,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,o,a=Bn){const c=this.elements,l=1/(t-e),u=1/(n-s),h=1/(o-r),d=(t+e)*l,f=(n+s)*u;let p,_;if(a===Bn)p=(o+r)*h,_=-2*h;else if(a===To)p=r*h,_=-1*h;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-d,c[1]=0,c[5]=2*u,c[9]=0,c[13]=-f,c[2]=0,c[6]=0,c[10]=_,c[14]=-p,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}}const Hi=new I,on=new we,Eg=new I(0,0,0),Tg=new I(1,1,1),Qn=new I,Dr=new I,zt=new I,Mu=new we,vu=new mi;class fn{constructor(e=0,t=0,n=0,s=fn.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const s=e.elements,r=s[0],o=s[4],a=s[8],c=s[1],l=s[5],u=s[9],h=s[2],d=s[6],f=s[10];switch(t){case"XYZ":this._y=Math.asin(Lt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Lt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-h,r),this._z=0);break;case"ZXY":this._x=Math.asin(Lt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-h,f),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-Lt(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(Lt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,l),this._y=Math.atan2(-h,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-Lt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,l),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-u,f),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Mu.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Mu,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return vu.setFromEuler(this),this.setFromQuaternion(vu,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}fn.DEFAULT_ORDER="XYZ";class ul{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let bg=0;const yu=new I,zi=new mi,Pn=new we,Nr=new I,Hs=new I,Ag=new I,wg=new mi,Su=new I(1,0,0),Eu=new I(0,1,0),Tu=new I(0,0,1),bu={type:"added"},Rg={type:"removed"},Vi={type:"childadded",child:null},aa={type:"childremoved",child:null};class st extends ws{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:bg++}),this.uuid=hn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=st.DEFAULT_UP.clone();const e=new I,t=new fn,n=new mi,s=new I(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new we},normalMatrix:{value:new Ue}}),this.matrix=new we,this.matrixWorld=new we,this.matrixAutoUpdate=st.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=st.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new ul,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return zi.setFromAxisAngle(e,t),this.quaternion.multiply(zi),this}rotateOnWorldAxis(e,t){return zi.setFromAxisAngle(e,t),this.quaternion.premultiply(zi),this}rotateX(e){return this.rotateOnAxis(Su,e)}rotateY(e){return this.rotateOnAxis(Eu,e)}rotateZ(e){return this.rotateOnAxis(Tu,e)}translateOnAxis(e,t){return yu.copy(e).applyQuaternion(this.quaternion),this.position.add(yu.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Su,e)}translateY(e){return this.translateOnAxis(Eu,e)}translateZ(e){return this.translateOnAxis(Tu,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Pn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Nr.copy(e):Nr.set(e,t,n);const s=this.parent;this.updateWorldMatrix(!0,!1),Hs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Pn.lookAt(Hs,Nr,this.up):Pn.lookAt(Nr,Hs,this.up),this.quaternion.setFromRotationMatrix(Pn),s&&(Pn.extractRotation(s.matrixWorld),zi.setFromRotationMatrix(Pn),this.quaternion.premultiply(zi.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(bu),Vi.child=e,this.dispatchEvent(Vi),Vi.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Rg),aa.child=e,this.dispatchEvent(aa),aa.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Pn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Pn.multiply(e.parent.matrixWorld)),e.applyMatrix4(Pn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(bu),Vi.child=e,this.dispatchEvent(Vi),Vi.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){const o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Hs,e,Ag),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Hs,wg,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t){const n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){const s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(e)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const c=a.shapes;if(Array.isArray(c))for(let l=0,u=c.length;l<u;l++){const h=c[l];r(e.shapes,h)}else r(e.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(r(e.materials,this.material[c]));s.material=a}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){const c=this.animations[a];s.animations.push(r(e.animations,c))}}if(t){const a=o(e.geometries),c=o(e.materials),l=o(e.textures),u=o(e.images),h=o(e.shapes),d=o(e.skeletons),f=o(e.animations),p=o(e.nodes);a.length>0&&(n.geometries=a),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),u.length>0&&(n.images=u),h.length>0&&(n.shapes=h),d.length>0&&(n.skeletons=d),f.length>0&&(n.animations=f),p.length>0&&(n.nodes=p)}return n.object=s,n;function o(a){const c=[];for(const l in a){const u=a[l];delete u.metadata,c.push(u)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const s=e.children[n];this.add(s.clone())}return this}}st.DEFAULT_UP=new I(0,1,0);st.DEFAULT_MATRIX_AUTO_UPDATE=!0;st.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const an=new I,In=new I,ca=new I,Ln=new I,Gi=new I,Wi=new I,Au=new I,la=new I,ua=new I,ha=new I,da=new $e,fa=new $e,pa=new $e;class Jt{constructor(e=new I,t=new I,n=new I){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),an.subVectors(e,t),s.cross(an);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){an.subVectors(s,t),In.subVectors(n,t),ca.subVectors(e,t);const o=an.dot(an),a=an.dot(In),c=an.dot(ca),l=In.dot(In),u=In.dot(ca),h=o*l-a*a;if(h===0)return r.set(0,0,0),null;const d=1/h,f=(l*c-a*u)*d,p=(o*u-a*c)*d;return r.set(1-f-p,p,f)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,Ln)===null?!1:Ln.x>=0&&Ln.y>=0&&Ln.x+Ln.y<=1}static getInterpolation(e,t,n,s,r,o,a,c){return this.getBarycoord(e,t,n,s,Ln)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,Ln.x),c.addScaledVector(o,Ln.y),c.addScaledVector(a,Ln.z),c)}static getInterpolatedAttribute(e,t,n,s,r,o){return da.setScalar(0),fa.setScalar(0),pa.setScalar(0),da.fromBufferAttribute(e,t),fa.fromBufferAttribute(e,n),pa.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(da,r.x),o.addScaledVector(fa,r.y),o.addScaledVector(pa,r.z),o}static isFrontFacing(e,t,n,s){return an.subVectors(n,t),In.subVectors(e,t),an.cross(In).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return an.subVectors(this.c,this.b),In.subVectors(this.a,this.b),an.cross(In).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return Jt.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return Jt.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return Jt.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return Jt.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return Jt.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,s=this.b,r=this.c;let o,a;Gi.subVectors(s,n),Wi.subVectors(r,n),la.subVectors(e,n);const c=Gi.dot(la),l=Wi.dot(la);if(c<=0&&l<=0)return t.copy(n);ua.subVectors(e,s);const u=Gi.dot(ua),h=Wi.dot(ua);if(u>=0&&h<=u)return t.copy(s);const d=c*h-u*l;if(d<=0&&c>=0&&u<=0)return o=c/(c-u),t.copy(n).addScaledVector(Gi,o);ha.subVectors(e,r);const f=Gi.dot(ha),p=Wi.dot(ha);if(p>=0&&f<=p)return t.copy(r);const _=f*l-c*p;if(_<=0&&l>=0&&p<=0)return a=l/(l-p),t.copy(n).addScaledVector(Wi,a);const g=u*p-f*h;if(g<=0&&h-u>=0&&f-p>=0)return Au.subVectors(r,s),a=(h-u)/(h-u+(f-p)),t.copy(s).addScaledVector(Au,a);const m=1/(g+_+d);return o=_*m,a=d*m,t.copy(n).addScaledVector(Gi,o).addScaledVector(Wi,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}const of={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ei={h:0,s:0,l:0},Ur={h:0,s:0,l:0};function ma(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}class ve{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=At){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Ge.toWorkingColorSpace(this,t),this}setRGB(e,t,n,s=Ge.workingColorSpace){return this.r=e,this.g=t,this.b=n,Ge.toWorkingColorSpace(this,s),this}setHSL(e,t,n,s=Ge.workingColorSpace){if(e=ll(e,1),t=Lt(t,0,1),n=Lt(n,0,1),t===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=ma(o,r,e+1/3),this.g=ma(o,r,e),this.b=ma(o,r,e-1/3)}return Ge.toWorkingColorSpace(this,s),this}setStyle(e,t=At){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r;const o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,t);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){const r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=At){const n=of[e.toLowerCase()];return n!==void 0?this.setHex(n,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=zn(e.r),this.g=zn(e.g),this.b=zn(e.b),this}copyLinearToSRGB(e){return this.r=us(e.r),this.g=us(e.g),this.b=us(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=At){return Ge.fromWorkingColorSpace(Pt.copy(this),e),Math.round(Lt(Pt.r*255,0,255))*65536+Math.round(Lt(Pt.g*255,0,255))*256+Math.round(Lt(Pt.b*255,0,255))}getHexString(e=At){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Ge.workingColorSpace){Ge.fromWorkingColorSpace(Pt.copy(this),t);const n=Pt.r,s=Pt.g,r=Pt.b,o=Math.max(n,s,r),a=Math.min(n,s,r);let c,l;const u=(a+o)/2;if(a===o)c=0,l=0;else{const h=o-a;switch(l=u<=.5?h/(o+a):h/(2-o-a),o){case n:c=(s-r)/h+(s<r?6:0);break;case s:c=(r-n)/h+2;break;case r:c=(n-s)/h+4;break}c/=6}return e.h=c,e.s=l,e.l=u,e}getRGB(e,t=Ge.workingColorSpace){return Ge.fromWorkingColorSpace(Pt.copy(this),t),e.r=Pt.r,e.g=Pt.g,e.b=Pt.b,e}getStyle(e=At){Ge.fromWorkingColorSpace(Pt.copy(this),e);const t=Pt.r,n=Pt.g,s=Pt.b;return e!==At?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(ei),this.setHSL(ei.h+e,ei.s+t,ei.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(ei),e.getHSL(Ur);const n=ar(ei.h,Ur.h,t),s=ar(ei.s,Ur.s,t),r=ar(ei.l,Ur.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Pt=new ve;ve.NAMES=of;let Cg=0;class en extends ws{static get type(){return"Material"}get type(){return this.constructor.type}set type(e){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Cg++}),this.uuid=hn(),this.name="",this.blending=cs,this.side=Gn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=$a,this.blendDst=Za,this.blendEquation=Ci,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new ve(0,0,0),this.blendAlpha=0,this.depthFunc=ds,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=lu,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ui,this.stencilZFail=Ui,this.stencilZPass=Ui,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);continue}const s=this[t];if(s===void 0){console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==cs&&(n.blending=this.blending),this.side!==Gn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==$a&&(n.blendSrc=this.blendSrc),this.blendDst!==Za&&(n.blendDst=this.blendDst),this.blendEquation!==Ci&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==ds&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==lu&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Ui&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Ui&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Ui&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){const o=[];for(const a in r){const c=r[a];delete c.metadata,o.push(c)}return o}if(t){const r=s(e.textures),o=s(e.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Yt extends en{static get type(){return"MeshBasicMaterial"}constructor(e){super(),this.isMeshBasicMaterial=!0,this.color=new ve(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new fn,this.combine=el,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const Mt=new I,Or=new Ce;class ct{constructor(e,t,n=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=Dc,this.updateRanges=[],this.gpuType=un,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Or.fromBufferAttribute(this,t),Or.applyMatrix3(e),this.setXY(t,Or.x,Or.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Mt.fromBufferAttribute(this,t),Mt.applyMatrix3(e),this.setXYZ(t,Mt.x,Mt.y,Mt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Mt.fromBufferAttribute(this,t),Mt.applyMatrix4(e),this.setXYZ(t,Mt.x,Mt.y,Mt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Mt.fromBufferAttribute(this,t),Mt.applyNormalMatrix(e),this.setXYZ(t,Mt.x,Mt.y,Mt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Mt.fromBufferAttribute(this,t),Mt.transformDirection(e),this.setXYZ(t,Mt.x,Mt.y,Mt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=ln(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=Qe(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=ln(t,this.array)),t}setX(e,t){return this.normalized&&(t=Qe(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=ln(t,this.array)),t}setY(e,t){return this.normalized&&(t=Qe(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=ln(t,this.array)),t}setZ(e,t){return this.normalized&&(t=Qe(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=ln(t,this.array)),t}setW(e,t){return this.normalized&&(t=Qe(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=Qe(t,this.array),n=Qe(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=Qe(t,this.array),n=Qe(n,this.array),s=Qe(s,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=Qe(t,this.array),n=Qe(n,this.array),s=Qe(s,this.array),r=Qe(r,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==Dc&&(e.usage=this.usage),e}}class af extends ct{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class cf extends ct{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class it extends ct{constructor(e,t,n){super(new Float32Array(e),t,n)}}let Pg=0;const $t=new we,ga=new st,Xi=new I,Vt=new tn,zs=new tn,bt=new I;class xt extends ws{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Pg++}),this.uuid=hn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(nf(e)?cf:af)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new Ue().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return $t.makeRotationFromQuaternion(e),this.applyMatrix4($t),this}rotateX(e){return $t.makeRotationX(e),this.applyMatrix4($t),this}rotateY(e){return $t.makeRotationY(e),this.applyMatrix4($t),this}rotateZ(e){return $t.makeRotationZ(e),this.applyMatrix4($t),this}translate(e,t,n){return $t.makeTranslation(e,t,n),this.applyMatrix4($t),this}scale(e,t,n){return $t.makeScale(e,t,n),this.applyMatrix4($t),this}lookAt(e){return ga.lookAt(e),ga.updateMatrix(),this.applyMatrix4(ga.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Xi).negate(),this.translate(Xi.x,Xi.y,Xi.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let s=0,r=e.length;s<r;s++){const o=e[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new it(n,3))}else{for(let n=0,s=t.count;n<s;n++){const r=e[n];t.setXYZ(n,r.x,r.y,r.z||0)}e.length>t.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new tn);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new I(-1/0,-1/0,-1/0),new I(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){const r=t[n];Vt.setFromBufferAttribute(r),this.morphTargetsRelative?(bt.addVectors(this.boundingBox.min,Vt.min),this.boundingBox.expandByPoint(bt),bt.addVectors(this.boundingBox.max,Vt.max),this.boundingBox.expandByPoint(bt)):(this.boundingBox.expandByPoint(Vt.min),this.boundingBox.expandByPoint(Vt.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new En);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new I,1/0);return}if(e){const n=this.boundingSphere.center;if(Vt.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){const a=t[r];zs.setFromBufferAttribute(a),this.morphTargetsRelative?(bt.addVectors(Vt.min,zs.min),Vt.expandByPoint(bt),bt.addVectors(Vt.max,zs.max),Vt.expandByPoint(bt)):(Vt.expandByPoint(zs.min),Vt.expandByPoint(zs.max))}Vt.getCenter(n);let s=0;for(let r=0,o=e.count;r<o;r++)bt.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(bt));if(t)for(let r=0,o=t.length;r<o;r++){const a=t[r],c=this.morphTargetsRelative;for(let l=0,u=a.count;l<u;l++)bt.fromBufferAttribute(a,l),c&&(Xi.fromBufferAttribute(e,l),bt.add(Xi)),s=Math.max(s,n.distanceToSquared(bt))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,s=t.normal,r=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new ct(new Float32Array(4*n.count),4));const o=this.getAttribute("tangent"),a=[],c=[];for(let P=0;P<n.count;P++)a[P]=new I,c[P]=new I;const l=new I,u=new I,h=new I,d=new Ce,f=new Ce,p=new Ce,_=new I,g=new I;function m(P,E,v){l.fromBufferAttribute(n,P),u.fromBufferAttribute(n,E),h.fromBufferAttribute(n,v),d.fromBufferAttribute(r,P),f.fromBufferAttribute(r,E),p.fromBufferAttribute(r,v),u.sub(l),h.sub(l),f.sub(d),p.sub(d);const C=1/(f.x*p.y-p.x*f.y);isFinite(C)&&(_.copy(u).multiplyScalar(p.y).addScaledVector(h,-f.y).multiplyScalar(C),g.copy(h).multiplyScalar(f.x).addScaledVector(u,-p.x).multiplyScalar(C),a[P].add(_),a[E].add(_),a[v].add(_),c[P].add(g),c[E].add(g),c[v].add(g))}let M=this.groups;M.length===0&&(M=[{start:0,count:e.count}]);for(let P=0,E=M.length;P<E;++P){const v=M[P],C=v.start,F=v.count;for(let O=C,z=C+F;O<z;O+=3)m(e.getX(O+0),e.getX(O+1),e.getX(O+2))}const y=new I,x=new I,R=new I,b=new I;function A(P){R.fromBufferAttribute(s,P),b.copy(R);const E=a[P];y.copy(E),y.sub(R.multiplyScalar(R.dot(E))).normalize(),x.crossVectors(b,E);const C=x.dot(c[P])<0?-1:1;o.setXYZW(P,y.x,y.y,y.z,C)}for(let P=0,E=M.length;P<E;++P){const v=M[P],C=v.start,F=v.count;for(let O=C,z=C+F;O<z;O+=3)A(e.getX(O+0)),A(e.getX(O+1)),A(e.getX(O+2))}}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new ct(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,f=n.count;d<f;d++)n.setXYZ(d,0,0,0);const s=new I,r=new I,o=new I,a=new I,c=new I,l=new I,u=new I,h=new I;if(e)for(let d=0,f=e.count;d<f;d+=3){const p=e.getX(d+0),_=e.getX(d+1),g=e.getX(d+2);s.fromBufferAttribute(t,p),r.fromBufferAttribute(t,_),o.fromBufferAttribute(t,g),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),a.fromBufferAttribute(n,p),c.fromBufferAttribute(n,_),l.fromBufferAttribute(n,g),a.add(u),c.add(u),l.add(u),n.setXYZ(p,a.x,a.y,a.z),n.setXYZ(_,c.x,c.y,c.z),n.setXYZ(g,l.x,l.y,l.z)}else for(let d=0,f=t.count;d<f;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),n.setXYZ(d+0,u.x,u.y,u.z),n.setXYZ(d+1,u.x,u.y,u.z),n.setXYZ(d+2,u.x,u.y,u.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)bt.fromBufferAttribute(e,t),bt.normalize(),e.setXYZ(t,bt.x,bt.y,bt.z)}toNonIndexed(){function e(a,c){const l=a.array,u=a.itemSize,h=a.normalized,d=new l.constructor(c.length*u);let f=0,p=0;for(let _=0,g=c.length;_<g;_++){a.isInterleavedBufferAttribute?f=c[_]*a.data.stride+a.offset:f=c[_]*u;for(let m=0;m<u;m++)d[p++]=l[f++]}return new ct(d,u,h)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new xt,n=this.index.array,s=this.attributes;for(const a in s){const c=s[a],l=e(c,n);t.setAttribute(a,l)}const r=this.morphAttributes;for(const a in r){const c=[],l=r[a];for(let u=0,h=l.length;u<h;u++){const d=l[u],f=e(d,n);c.push(f)}t.morphAttributes[a]=c}t.morphTargetsRelative=this.morphTargetsRelative;const o=this.groups;for(let a=0,c=o.length;a<c;a++){const l=o[a];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){const e={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){const c=this.parameters;for(const l in c)c[l]!==void 0&&(e[l]=c[l]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const c in n){const l=n[c];e.data.attributes[c]=l.toJSON(e.data)}const s={};let r=!1;for(const c in this.morphAttributes){const l=this.morphAttributes[c],u=[];for(let h=0,d=l.length;h<d;h++){const f=l[h];u.push(f.toJSON(e.data))}u.length>0&&(s[c]=u,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);const o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));const a=this.boundingSphere;return a!==null&&(e.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone(t));const s=e.attributes;for(const l in s){const u=s[l];this.setAttribute(l,u.clone(t))}const r=e.morphAttributes;for(const l in r){const u=[],h=r[l];for(let d=0,f=h.length;d<f;d++)u.push(h[d].clone(t));this.morphAttributes[l]=u}this.morphTargetsRelative=e.morphTargetsRelative;const o=e.groups;for(let l=0,u=o.length;l<u;l++){const h=o[l];this.addGroup(h.start,h.count,h.materialIndex)}const a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());const c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const wu=new we,vi=new Sr,Fr=new En,Ru=new I,Br=new I,kr=new I,Hr=new I,_a=new I,zr=new I,Cu=new I,Vr=new I;class lt extends st{constructor(e=new xt,t=new Yt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){const a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){const n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;t.fromBufferAttribute(s,e);const a=this.morphTargetInfluences;if(r&&a){zr.set(0,0,0);for(let c=0,l=r.length;c<l;c++){const u=a[c],h=r[c];u!==0&&(_a.fromBufferAttribute(h,e),o?zr.addScaledVector(_a,u):zr.addScaledVector(_a.sub(t),u))}t.add(zr)}return t}raycast(e,t){const n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Fr.copy(n.boundingSphere),Fr.applyMatrix4(r),vi.copy(e.ray).recast(e.near),!(Fr.containsPoint(vi.origin)===!1&&(vi.intersectSphere(Fr,Ru)===null||vi.origin.distanceToSquared(Ru)>(e.far-e.near)**2))&&(wu.copy(r).invert(),vi.copy(e.ray).applyMatrix4(wu),!(n.boundingBox!==null&&vi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,vi)))}_computeIntersections(e,t,n){let s;const r=this.geometry,o=this.material,a=r.index,c=r.attributes.position,l=r.attributes.uv,u=r.attributes.uv1,h=r.attributes.normal,d=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let p=0,_=d.length;p<_;p++){const g=d[p],m=o[g.materialIndex],M=Math.max(g.start,f.start),y=Math.min(a.count,Math.min(g.start+g.count,f.start+f.count));for(let x=M,R=y;x<R;x+=3){const b=a.getX(x),A=a.getX(x+1),P=a.getX(x+2);s=Gr(this,m,e,n,l,u,h,b,A,P),s&&(s.faceIndex=Math.floor(x/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{const p=Math.max(0,f.start),_=Math.min(a.count,f.start+f.count);for(let g=p,m=_;g<m;g+=3){const M=a.getX(g),y=a.getX(g+1),x=a.getX(g+2);s=Gr(this,o,e,n,l,u,h,M,y,x),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}else if(c!==void 0)if(Array.isArray(o))for(let p=0,_=d.length;p<_;p++){const g=d[p],m=o[g.materialIndex],M=Math.max(g.start,f.start),y=Math.min(c.count,Math.min(g.start+g.count,f.start+f.count));for(let x=M,R=y;x<R;x+=3){const b=x,A=x+1,P=x+2;s=Gr(this,m,e,n,l,u,h,b,A,P),s&&(s.faceIndex=Math.floor(x/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{const p=Math.max(0,f.start),_=Math.min(c.count,f.start+f.count);for(let g=p,m=_;g<m;g+=3){const M=g,y=g+1,x=g+2;s=Gr(this,o,e,n,l,u,h,M,y,x),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}}}function Ig(i,e,t,n,s,r,o,a){let c;if(e.side===kt?c=n.intersectTriangle(o,r,s,!0,a):c=n.intersectTriangle(s,r,o,e.side===Gn,a),c===null)return null;Vr.copy(a),Vr.applyMatrix4(i.matrixWorld);const l=t.ray.origin.distanceTo(Vr);return l<t.near||l>t.far?null:{distance:l,point:Vr.clone(),object:i}}function Gr(i,e,t,n,s,r,o,a,c,l){i.getVertexPosition(a,Br),i.getVertexPosition(c,kr),i.getVertexPosition(l,Hr);const u=Ig(i,e,t,n,Br,kr,Hr,Cu);if(u){const h=new I;Jt.getBarycoord(Cu,Br,kr,Hr,h),s&&(u.uv=Jt.getInterpolatedAttribute(s,a,c,l,h,new Ce)),r&&(u.uv1=Jt.getInterpolatedAttribute(r,a,c,l,h,new Ce)),o&&(u.normal=Jt.getInterpolatedAttribute(o,a,c,l,h,new I),u.normal.dot(n.direction)>0&&u.normal.multiplyScalar(-1));const d={a,b:c,c:l,normal:new I,materialIndex:0};Jt.getNormal(Br,kr,Hr,d.normal),u.face=d,u.barycoord=h}return u}class Rs extends xt{constructor(e=1,t=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};const a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);const c=[],l=[],u=[],h=[];let d=0,f=0;p("z","y","x",-1,-1,n,t,e,o,r,0),p("z","y","x",1,-1,n,t,-e,o,r,1),p("x","z","y",1,1,e,n,t,s,o,2),p("x","z","y",1,-1,e,n,-t,s,o,3),p("x","y","z",1,-1,e,t,n,s,r,4),p("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(c),this.setAttribute("position",new it(l,3)),this.setAttribute("normal",new it(u,3)),this.setAttribute("uv",new it(h,2));function p(_,g,m,M,y,x,R,b,A,P,E){const v=x/A,C=R/P,F=x/2,O=R/2,z=b/2,X=A+1,k=P+1;let Z=0,G=0;const te=new I;for(let le=0;le<k;le++){const _e=le*C-O;for(let Le=0;Le<X;Le++){const Ve=Le*v-F;te[_]=Ve*M,te[g]=_e*y,te[m]=z,l.push(te.x,te.y,te.z),te[_]=0,te[g]=0,te[m]=b>0?1:-1,u.push(te.x,te.y,te.z),h.push(Le/A),h.push(1-le/P),Z+=1}}for(let le=0;le<P;le++)for(let _e=0;_e<A;_e++){const Le=d+_e+X*le,Ve=d+_e+X*(le+1),Y=d+(_e+1)+X*(le+1),Q=d+(_e+1)+X*le;c.push(Le,Ve,Q),c.push(Ve,Y,Q),G+=6}a.addGroup(f,G,E),f+=G,d+=Z}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Rs(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}function xs(i){const e={};for(const t in i){e[t]={};for(const n in i[t]){const s=i[t][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone():Array.isArray(s)?e[t][n]=s.slice():e[t][n]=s}}return e}function Ut(i){const e={};for(let t=0;t<i.length;t++){const n=xs(i[t]);for(const s in n)e[s]=n[s]}return e}function Lg(i){const e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function lf(i){const e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:Ge.workingColorSpace}const Dg={clone:xs,merge:Ut};var Ng=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Ug=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class fi extends en{static get type(){return"ShaderMaterial"}constructor(e){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Ng,this.fragmentShader=Ug,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=xs(e.uniforms),this.uniformsGroups=Lg(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const s in this.uniforms){const o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}}class uf extends st{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new we,this.projectionMatrix=new we,this.projectionMatrixInverse=new we,this.coordinateSystem=Bn}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const ti=new I,Pu=new Ce,Iu=new Ce;class Dt extends uf{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=_s*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(or*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return _s*2*Math.atan(Math.tan(or*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){ti.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(ti.x,ti.y).multiplyScalar(-e/ti.z),ti.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ti.x,ti.y).multiplyScalar(-e/ti.z)}getViewSize(e,t){return this.getViewBounds(e,Pu,Iu),t.subVectors(Iu,Pu)}setViewOffset(e,t,n,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(or*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s;const o=this.view;if(this.view!==null&&this.view.enabled){const c=o.fullWidth,l=o.fullHeight;r+=o.offsetX*s/c,t-=o.offsetY*n/l,s*=o.width/c,n*=o.height/l}const a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}const Yi=-90,qi=1;class Og extends st{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new Dt(Yi,qi,e,t);s.layers=this.layers,this.add(s);const r=new Dt(Yi,qi,e,t);r.layers=this.layers,this.add(r);const o=new Dt(Yi,qi,e,t);o.layers=this.layers,this.add(o);const a=new Dt(Yi,qi,e,t);a.layers=this.layers,this.add(a);const c=new Dt(Yi,qi,e,t);c.layers=this.layers,this.add(c);const l=new Dt(Yi,qi,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,s,r,o,a,c]=t;for(const l of t)this.remove(l);if(e===Bn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(e===To)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[r,o,a,c,l,u]=this.children,h=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;const _=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,e.setRenderTarget(n,0,s),e.render(t,r),e.setRenderTarget(n,1,s),e.render(t,o),e.setRenderTarget(n,2,s),e.render(t,a),e.setRenderTarget(n,3,s),e.render(t,c),e.setRenderTarget(n,4,s),e.render(t,l),n.texture.generateMipmaps=_,e.setRenderTarget(n,5,s),e.render(t,u),e.setRenderTarget(h,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}}class hf extends yt{constructor(e,t,n,s,r,o,a,c,l,u){e=e!==void 0?e:[],t=t!==void 0?t:fs,super(e,t,n,s,r,o,a,c,l,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class Fg extends Li{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new hf(s,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.format,t.type,t.anisotropy,t.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=t.generateMipmaps!==void 0?t.generateMipmaps:!1,this.texture.minFilter=t.minFilter!==void 0?t.minFilter:Xt}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new Rs(5,5,5),r=new fi({name:"CubemapFromEquirect",uniforms:xs(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:kt,blending:hi});r.uniforms.tEquirect.value=t;const o=new lt(s,r),a=t.minFilter;return t.minFilter===Fn&&(t.minFilter=Xt),new Og(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t,n,s){const r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,n,s);e.setRenderTarget(r)}}const xa=new I,Bg=new I,kg=new Ue;class wi{constructor(e=new I(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const s=xa.subVectors(n,t).cross(Bg.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){const n=e.delta(xa),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const r=-(e.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:t.copy(e.start).addScaledVector(n,r)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||kg.getNormalMatrix(e),s=this.coplanarPoint(xa).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}}const yi=new En,Wr=new I;class hl{constructor(e=new wi,t=new wi,n=new wi,s=new wi,r=new wi,o=new wi){this.planes=[e,t,n,s,r,o]}set(e,t,n,s,r,o){const a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Bn){const n=this.planes,s=e.elements,r=s[0],o=s[1],a=s[2],c=s[3],l=s[4],u=s[5],h=s[6],d=s[7],f=s[8],p=s[9],_=s[10],g=s[11],m=s[12],M=s[13],y=s[14],x=s[15];if(n[0].setComponents(c-r,d-l,g-f,x-m).normalize(),n[1].setComponents(c+r,d+l,g+f,x+m).normalize(),n[2].setComponents(c+o,d+u,g+p,x+M).normalize(),n[3].setComponents(c-o,d-u,g-p,x-M).normalize(),n[4].setComponents(c-a,d-h,g-_,x-y).normalize(),t===Bn)n[5].setComponents(c+a,d+h,g+_,x+y).normalize();else if(t===To)n[5].setComponents(a,h,_,y).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),yi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),yi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(yi)}intersectsSprite(e){return yi.center.set(0,0,0),yi.radius=.7071067811865476,yi.applyMatrix4(e.matrixWorld),this.intersectsSphere(yi)}intersectsSphere(e){const t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const s=t[n];if(Wr.x=s.normal.x>0?e.max.x:e.min.x,Wr.y=s.normal.y>0?e.max.y:e.min.y,Wr.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(Wr)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function df(){let i=null,e=!1,t=null,n=null;function s(r,o){t(r,o),n=i.requestAnimationFrame(s)}return{start:function(){e!==!0&&t!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function Hg(i){const e=new WeakMap;function t(a,c){const l=a.array,u=a.usage,h=l.byteLength,d=i.createBuffer();i.bindBuffer(c,d),i.bufferData(c,l,u),a.onUploadCallback();let f;if(l instanceof Float32Array)f=i.FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)f=i.SHORT;else if(l instanceof Uint32Array)f=i.UNSIGNED_INT;else if(l instanceof Int32Array)f=i.INT;else if(l instanceof Int8Array)f=i.BYTE;else if(l instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:d,type:f,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:h}}function n(a,c,l){const u=c.array,h=c.updateRanges;if(i.bindBuffer(l,a),h.length===0)i.bufferSubData(l,0,u);else{h.sort((f,p)=>f.start-p.start);let d=0;for(let f=1;f<h.length;f++){const p=h[d],_=h[f];_.start<=p.start+p.count+1?p.count=Math.max(p.count,_.start+_.count-p.start):(++d,h[d]=_)}h.length=d+1;for(let f=0,p=h.length;f<p;f++){const _=h[f];i.bufferSubData(l,_.start*u.BYTES_PER_ELEMENT,u,_.start,_.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);const c=e.get(a);c&&(i.deleteBuffer(c.buffer),e.delete(a))}function o(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const u=e.get(a);(!u||u.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const l=e.get(a);if(l===void 0)e.set(a,t(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,a,c),l.version=a.version}}return{get:s,remove:r,update:o}}class Cs extends xt{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};const r=e/2,o=t/2,a=Math.floor(n),c=Math.floor(s),l=a+1,u=c+1,h=e/a,d=t/c,f=[],p=[],_=[],g=[];for(let m=0;m<u;m++){const M=m*d-o;for(let y=0;y<l;y++){const x=y*h-r;p.push(x,-M,0),_.push(0,0,1),g.push(y/a),g.push(1-m/c)}}for(let m=0;m<c;m++)for(let M=0;M<a;M++){const y=M+l*m,x=M+l*(m+1),R=M+1+l*(m+1),b=M+1+l*m;f.push(y,x,b),f.push(x,R,b)}this.setIndex(f),this.setAttribute("position",new it(p,3)),this.setAttribute("normal",new it(_,3)),this.setAttribute("uv",new it(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Cs(e.width,e.height,e.widthSegments,e.heightSegments)}}var zg=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Vg=`#ifdef USE_ALPHAHASH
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
#endif`,Gg=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Wg=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Xg=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Yg=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,qg=`#ifdef USE_AOMAP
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
#endif`,Kg=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,$g=`#ifdef USE_BATCHING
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
#endif`,Zg=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,jg=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Jg=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Qg=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,e0=`#ifdef USE_IRIDESCENCE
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
#endif`,t0=`#ifdef USE_BUMPMAP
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
#endif`,n0=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,i0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,s0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,r0=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,o0=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,a0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,c0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,l0=`#if defined( USE_COLOR_ALPHA )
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
#endif`,u0=`#define PI 3.141592653589793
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
} // validated`,h0=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,d0=`vec3 transformedNormal = objectNormal;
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
#endif`,f0=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,p0=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,m0=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,g0=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,_0="gl_FragColor = linearToOutputTexel( gl_FragColor );",x0=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,M0=`#ifdef USE_ENVMAP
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
#endif`,v0=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,y0=`#ifdef USE_ENVMAP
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
#endif`,S0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,E0=`#ifdef USE_ENVMAP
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
#endif`,T0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,b0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,A0=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,w0=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,R0=`#ifdef USE_GRADIENTMAP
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
}`,C0=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,P0=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,I0=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,L0=`uniform bool receiveShadow;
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
#endif`,D0=`#ifdef USE_ENVMAP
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
#endif`,N0=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,U0=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,O0=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,F0=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,B0=`PhysicalMaterial material;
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
#endif`,k0=`struct PhysicalMaterial {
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
}`,H0=`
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
#endif`,z0=`#if defined( RE_IndirectDiffuse )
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
#endif`,V0=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,G0=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,W0=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,X0=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Y0=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,q0=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,K0=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,$0=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Z0=`#if defined( USE_POINTS_UV )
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
#endif`,j0=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,J0=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Q0=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,e_=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,t_=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,n_=`#ifdef USE_MORPHTARGETS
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
#endif`,i_=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,s_=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,r_=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,o_=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,a_=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,c_=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,l_=`#ifdef USE_NORMALMAP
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
#endif`,u_=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,h_=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,d_=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,f_=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,p_=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,m_=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,g_=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,__=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,x_=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,M_=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,v_=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,y_=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,S_=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,E_=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,T_=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,b_=`float getShadowMask() {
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
}`,A_=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,w_=`#ifdef USE_SKINNING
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
#endif`,R_=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,C_=`#ifdef USE_SKINNING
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
#endif`,P_=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,I_=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,L_=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,D_=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,N_=`#ifdef USE_TRANSMISSION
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
#endif`,U_=`#ifdef USE_TRANSMISSION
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
#endif`,O_=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,F_=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,B_=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,k_=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const H_=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,z_=`uniform sampler2D t2D;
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
}`,V_=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,G_=`#ifdef ENVMAP_TYPE_CUBE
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
}`,W_=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,X_=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Y_=`#include <common>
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
}`,q_=`#if DEPTH_PACKING == 3200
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
}`,K_=`#define DISTANCE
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
}`,$_=`#define DISTANCE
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
}`,Z_=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,j_=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,J_=`uniform float scale;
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
}`,Q_=`uniform vec3 diffuse;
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
}`,ex=`#include <common>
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
}`,tx=`uniform vec3 diffuse;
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
}`,nx=`#define LAMBERT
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
}`,ix=`#define LAMBERT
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
}`,sx=`#define MATCAP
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
}`,rx=`#define MATCAP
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
}`,ox=`#define NORMAL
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
}`,ax=`#define NORMAL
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
}`,cx=`#define PHONG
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
}`,lx=`#define PHONG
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
}`,ux=`#define STANDARD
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
}`,hx=`#define STANDARD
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
}`,dx=`#define TOON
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
}`,fx=`#define TOON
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
}`,px=`uniform float size;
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
}`,mx=`uniform vec3 diffuse;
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
}`,gx=`#include <common>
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
}`,_x=`uniform vec3 color;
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
}`,xx=`uniform float rotation;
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
}`,Mx=`uniform vec3 diffuse;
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
}`,Fe={alphahash_fragment:zg,alphahash_pars_fragment:Vg,alphamap_fragment:Gg,alphamap_pars_fragment:Wg,alphatest_fragment:Xg,alphatest_pars_fragment:Yg,aomap_fragment:qg,aomap_pars_fragment:Kg,batching_pars_vertex:$g,batching_vertex:Zg,begin_vertex:jg,beginnormal_vertex:Jg,bsdfs:Qg,iridescence_fragment:e0,bumpmap_pars_fragment:t0,clipping_planes_fragment:n0,clipping_planes_pars_fragment:i0,clipping_planes_pars_vertex:s0,clipping_planes_vertex:r0,color_fragment:o0,color_pars_fragment:a0,color_pars_vertex:c0,color_vertex:l0,common:u0,cube_uv_reflection_fragment:h0,defaultnormal_vertex:d0,displacementmap_pars_vertex:f0,displacementmap_vertex:p0,emissivemap_fragment:m0,emissivemap_pars_fragment:g0,colorspace_fragment:_0,colorspace_pars_fragment:x0,envmap_fragment:M0,envmap_common_pars_fragment:v0,envmap_pars_fragment:y0,envmap_pars_vertex:S0,envmap_physical_pars_fragment:D0,envmap_vertex:E0,fog_vertex:T0,fog_pars_vertex:b0,fog_fragment:A0,fog_pars_fragment:w0,gradientmap_pars_fragment:R0,lightmap_pars_fragment:C0,lights_lambert_fragment:P0,lights_lambert_pars_fragment:I0,lights_pars_begin:L0,lights_toon_fragment:N0,lights_toon_pars_fragment:U0,lights_phong_fragment:O0,lights_phong_pars_fragment:F0,lights_physical_fragment:B0,lights_physical_pars_fragment:k0,lights_fragment_begin:H0,lights_fragment_maps:z0,lights_fragment_end:V0,logdepthbuf_fragment:G0,logdepthbuf_pars_fragment:W0,logdepthbuf_pars_vertex:X0,logdepthbuf_vertex:Y0,map_fragment:q0,map_pars_fragment:K0,map_particle_fragment:$0,map_particle_pars_fragment:Z0,metalnessmap_fragment:j0,metalnessmap_pars_fragment:J0,morphinstance_vertex:Q0,morphcolor_vertex:e_,morphnormal_vertex:t_,morphtarget_pars_vertex:n_,morphtarget_vertex:i_,normal_fragment_begin:s_,normal_fragment_maps:r_,normal_pars_fragment:o_,normal_pars_vertex:a_,normal_vertex:c_,normalmap_pars_fragment:l_,clearcoat_normal_fragment_begin:u_,clearcoat_normal_fragment_maps:h_,clearcoat_pars_fragment:d_,iridescence_pars_fragment:f_,opaque_fragment:p_,packing:m_,premultiplied_alpha_fragment:g_,project_vertex:__,dithering_fragment:x_,dithering_pars_fragment:M_,roughnessmap_fragment:v_,roughnessmap_pars_fragment:y_,shadowmap_pars_fragment:S_,shadowmap_pars_vertex:E_,shadowmap_vertex:T_,shadowmask_pars_fragment:b_,skinbase_vertex:A_,skinning_pars_vertex:w_,skinning_vertex:R_,skinnormal_vertex:C_,specularmap_fragment:P_,specularmap_pars_fragment:I_,tonemapping_fragment:L_,tonemapping_pars_fragment:D_,transmission_fragment:N_,transmission_pars_fragment:U_,uv_pars_fragment:O_,uv_pars_vertex:F_,uv_vertex:B_,worldpos_vertex:k_,background_vert:H_,background_frag:z_,backgroundCube_vert:V_,backgroundCube_frag:G_,cube_vert:W_,cube_frag:X_,depth_vert:Y_,depth_frag:q_,distanceRGBA_vert:K_,distanceRGBA_frag:$_,equirect_vert:Z_,equirect_frag:j_,linedashed_vert:J_,linedashed_frag:Q_,meshbasic_vert:ex,meshbasic_frag:tx,meshlambert_vert:nx,meshlambert_frag:ix,meshmatcap_vert:sx,meshmatcap_frag:rx,meshnormal_vert:ox,meshnormal_frag:ax,meshphong_vert:cx,meshphong_frag:lx,meshphysical_vert:ux,meshphysical_frag:hx,meshtoon_vert:dx,meshtoon_frag:fx,points_vert:px,points_frag:mx,shadow_vert:gx,shadow_frag:_x,sprite_vert:xx,sprite_frag:Mx},ne={common:{diffuse:{value:new ve(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ue},alphaMap:{value:null},alphaMapTransform:{value:new Ue},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ue}},envmap:{envMap:{value:null},envMapRotation:{value:new Ue},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ue}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ue}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ue},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ue},normalScale:{value:new Ce(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ue},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ue}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ue}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ue}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new ve(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new ve(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ue},alphaTest:{value:0},uvTransform:{value:new Ue}},sprite:{diffuse:{value:new ve(16777215)},opacity:{value:1},center:{value:new Ce(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ue},alphaMap:{value:null},alphaMapTransform:{value:new Ue},alphaTest:{value:0}}},mn={basic:{uniforms:Ut([ne.common,ne.specularmap,ne.envmap,ne.aomap,ne.lightmap,ne.fog]),vertexShader:Fe.meshbasic_vert,fragmentShader:Fe.meshbasic_frag},lambert:{uniforms:Ut([ne.common,ne.specularmap,ne.envmap,ne.aomap,ne.lightmap,ne.emissivemap,ne.bumpmap,ne.normalmap,ne.displacementmap,ne.fog,ne.lights,{emissive:{value:new ve(0)}}]),vertexShader:Fe.meshlambert_vert,fragmentShader:Fe.meshlambert_frag},phong:{uniforms:Ut([ne.common,ne.specularmap,ne.envmap,ne.aomap,ne.lightmap,ne.emissivemap,ne.bumpmap,ne.normalmap,ne.displacementmap,ne.fog,ne.lights,{emissive:{value:new ve(0)},specular:{value:new ve(1118481)},shininess:{value:30}}]),vertexShader:Fe.meshphong_vert,fragmentShader:Fe.meshphong_frag},standard:{uniforms:Ut([ne.common,ne.envmap,ne.aomap,ne.lightmap,ne.emissivemap,ne.bumpmap,ne.normalmap,ne.displacementmap,ne.roughnessmap,ne.metalnessmap,ne.fog,ne.lights,{emissive:{value:new ve(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Fe.meshphysical_vert,fragmentShader:Fe.meshphysical_frag},toon:{uniforms:Ut([ne.common,ne.aomap,ne.lightmap,ne.emissivemap,ne.bumpmap,ne.normalmap,ne.displacementmap,ne.gradientmap,ne.fog,ne.lights,{emissive:{value:new ve(0)}}]),vertexShader:Fe.meshtoon_vert,fragmentShader:Fe.meshtoon_frag},matcap:{uniforms:Ut([ne.common,ne.bumpmap,ne.normalmap,ne.displacementmap,ne.fog,{matcap:{value:null}}]),vertexShader:Fe.meshmatcap_vert,fragmentShader:Fe.meshmatcap_frag},points:{uniforms:Ut([ne.points,ne.fog]),vertexShader:Fe.points_vert,fragmentShader:Fe.points_frag},dashed:{uniforms:Ut([ne.common,ne.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Fe.linedashed_vert,fragmentShader:Fe.linedashed_frag},depth:{uniforms:Ut([ne.common,ne.displacementmap]),vertexShader:Fe.depth_vert,fragmentShader:Fe.depth_frag},normal:{uniforms:Ut([ne.common,ne.bumpmap,ne.normalmap,ne.displacementmap,{opacity:{value:1}}]),vertexShader:Fe.meshnormal_vert,fragmentShader:Fe.meshnormal_frag},sprite:{uniforms:Ut([ne.sprite,ne.fog]),vertexShader:Fe.sprite_vert,fragmentShader:Fe.sprite_frag},background:{uniforms:{uvTransform:{value:new Ue},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Fe.background_vert,fragmentShader:Fe.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ue}},vertexShader:Fe.backgroundCube_vert,fragmentShader:Fe.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Fe.cube_vert,fragmentShader:Fe.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Fe.equirect_vert,fragmentShader:Fe.equirect_frag},distanceRGBA:{uniforms:Ut([ne.common,ne.displacementmap,{referencePosition:{value:new I},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Fe.distanceRGBA_vert,fragmentShader:Fe.distanceRGBA_frag},shadow:{uniforms:Ut([ne.lights,ne.fog,{color:{value:new ve(0)},opacity:{value:1}}]),vertexShader:Fe.shadow_vert,fragmentShader:Fe.shadow_frag}};mn.physical={uniforms:Ut([mn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ue},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ue},clearcoatNormalScale:{value:new Ce(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ue},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ue},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ue},sheen:{value:0},sheenColor:{value:new ve(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ue},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ue},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ue},transmissionSamplerSize:{value:new Ce},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ue},attenuationDistance:{value:0},attenuationColor:{value:new ve(0)},specularColor:{value:new ve(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ue},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ue},anisotropyVector:{value:new Ce},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ue}}]),vertexShader:Fe.meshphysical_vert,fragmentShader:Fe.meshphysical_frag};const Xr={r:0,b:0,g:0},Si=new fn,vx=new we;function yx(i,e,t,n,s,r,o){const a=new ve(0);let c=r===!0?0:1,l,u,h=null,d=0,f=null;function p(M){let y=M.isScene===!0?M.background:null;return y&&y.isTexture&&(y=(M.backgroundBlurriness>0?t:e).get(y)),y}function _(M){let y=!1;const x=p(M);x===null?m(a,c):x&&x.isColor&&(m(x,1),y=!0);const R=i.xr.getEnvironmentBlendMode();R==="additive"?n.buffers.color.setClear(0,0,0,1,o):R==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(i.autoClear||y)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function g(M,y){const x=p(y);x&&(x.isCubeTexture||x.mapping===Bo)?(u===void 0&&(u=new lt(new Rs(1,1,1),new fi({name:"BackgroundCubeMaterial",uniforms:xs(mn.backgroundCube.uniforms),vertexShader:mn.backgroundCube.vertexShader,fragmentShader:mn.backgroundCube.fragmentShader,side:kt,depthTest:!1,depthWrite:!1,fog:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(R,b,A){this.matrixWorld.copyPosition(A.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(u)),Si.copy(y.backgroundRotation),Si.x*=-1,Si.y*=-1,Si.z*=-1,x.isCubeTexture&&x.isRenderTargetTexture===!1&&(Si.y*=-1,Si.z*=-1),u.material.uniforms.envMap.value=x,u.material.uniforms.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=y.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(vx.makeRotationFromEuler(Si)),u.material.toneMapped=Ge.getTransfer(x.colorSpace)!==tt,(h!==x||d!==x.version||f!==i.toneMapping)&&(u.material.needsUpdate=!0,h=x,d=x.version,f=i.toneMapping),u.layers.enableAll(),M.unshift(u,u.geometry,u.material,0,0,null)):x&&x.isTexture&&(l===void 0&&(l=new lt(new Cs(2,2),new fi({name:"BackgroundMaterial",uniforms:xs(mn.background.uniforms),vertexShader:mn.background.vertexShader,fragmentShader:mn.background.fragmentShader,side:Gn,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=x,l.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,l.material.toneMapped=Ge.getTransfer(x.colorSpace)!==tt,x.matrixAutoUpdate===!0&&x.updateMatrix(),l.material.uniforms.uvTransform.value.copy(x.matrix),(h!==x||d!==x.version||f!==i.toneMapping)&&(l.material.needsUpdate=!0,h=x,d=x.version,f=i.toneMapping),l.layers.enableAll(),M.unshift(l,l.geometry,l.material,0,0,null))}function m(M,y){M.getRGB(Xr,lf(i)),n.buffers.color.setClear(Xr.r,Xr.g,Xr.b,y,o)}return{getClearColor:function(){return a},setClearColor:function(M,y=1){a.set(M),c=y,m(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(M){c=M,m(a,c)},render:_,addToRenderList:g}}function Sx(i,e){const t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null);let r=s,o=!1;function a(v,C,F,O,z){let X=!1;const k=h(O,F,C);r!==k&&(r=k,l(r.object)),X=f(v,O,F,z),X&&p(v,O,F,z),z!==null&&e.update(z,i.ELEMENT_ARRAY_BUFFER),(X||o)&&(o=!1,x(v,C,F,O),z!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(z).buffer))}function c(){return i.createVertexArray()}function l(v){return i.bindVertexArray(v)}function u(v){return i.deleteVertexArray(v)}function h(v,C,F){const O=F.wireframe===!0;let z=n[v.id];z===void 0&&(z={},n[v.id]=z);let X=z[C.id];X===void 0&&(X={},z[C.id]=X);let k=X[O];return k===void 0&&(k=d(c()),X[O]=k),k}function d(v){const C=[],F=[],O=[];for(let z=0;z<t;z++)C[z]=0,F[z]=0,O[z]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:C,enabledAttributes:F,attributeDivisors:O,object:v,attributes:{},index:null}}function f(v,C,F,O){const z=r.attributes,X=C.attributes;let k=0;const Z=F.getAttributes();for(const G in Z)if(Z[G].location>=0){const le=z[G];let _e=X[G];if(_e===void 0&&(G==="instanceMatrix"&&v.instanceMatrix&&(_e=v.instanceMatrix),G==="instanceColor"&&v.instanceColor&&(_e=v.instanceColor)),le===void 0||le.attribute!==_e||_e&&le.data!==_e.data)return!0;k++}return r.attributesNum!==k||r.index!==O}function p(v,C,F,O){const z={},X=C.attributes;let k=0;const Z=F.getAttributes();for(const G in Z)if(Z[G].location>=0){let le=X[G];le===void 0&&(G==="instanceMatrix"&&v.instanceMatrix&&(le=v.instanceMatrix),G==="instanceColor"&&v.instanceColor&&(le=v.instanceColor));const _e={};_e.attribute=le,le&&le.data&&(_e.data=le.data),z[G]=_e,k++}r.attributes=z,r.attributesNum=k,r.index=O}function _(){const v=r.newAttributes;for(let C=0,F=v.length;C<F;C++)v[C]=0}function g(v){m(v,0)}function m(v,C){const F=r.newAttributes,O=r.enabledAttributes,z=r.attributeDivisors;F[v]=1,O[v]===0&&(i.enableVertexAttribArray(v),O[v]=1),z[v]!==C&&(i.vertexAttribDivisor(v,C),z[v]=C)}function M(){const v=r.newAttributes,C=r.enabledAttributes;for(let F=0,O=C.length;F<O;F++)C[F]!==v[F]&&(i.disableVertexAttribArray(F),C[F]=0)}function y(v,C,F,O,z,X,k){k===!0?i.vertexAttribIPointer(v,C,F,z,X):i.vertexAttribPointer(v,C,F,O,z,X)}function x(v,C,F,O){_();const z=O.attributes,X=F.getAttributes(),k=C.defaultAttributeValues;for(const Z in X){const G=X[Z];if(G.location>=0){let te=z[Z];if(te===void 0&&(Z==="instanceMatrix"&&v.instanceMatrix&&(te=v.instanceMatrix),Z==="instanceColor"&&v.instanceColor&&(te=v.instanceColor)),te!==void 0){const le=te.normalized,_e=te.itemSize,Le=e.get(te);if(Le===void 0)continue;const Ve=Le.buffer,Y=Le.type,Q=Le.bytesPerElement,fe=Y===i.INT||Y===i.UNSIGNED_INT||te.gpuType===tl;if(te.isInterleavedBufferAttribute){const ie=te.data,Ee=ie.stride,Pe=te.offset;if(ie.isInstancedInterleavedBuffer){for(let Be=0;Be<G.locationSize;Be++)m(G.location+Be,ie.meshPerAttribute);v.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=ie.meshPerAttribute*ie.count)}else for(let Be=0;Be<G.locationSize;Be++)g(G.location+Be);i.bindBuffer(i.ARRAY_BUFFER,Ve);for(let Be=0;Be<G.locationSize;Be++)y(G.location+Be,_e/G.locationSize,Y,le,Ee*Q,(Pe+_e/G.locationSize*Be)*Q,fe)}else{if(te.isInstancedBufferAttribute){for(let ie=0;ie<G.locationSize;ie++)m(G.location+ie,te.meshPerAttribute);v.isInstancedMesh!==!0&&O._maxInstanceCount===void 0&&(O._maxInstanceCount=te.meshPerAttribute*te.count)}else for(let ie=0;ie<G.locationSize;ie++)g(G.location+ie);i.bindBuffer(i.ARRAY_BUFFER,Ve);for(let ie=0;ie<G.locationSize;ie++)y(G.location+ie,_e/G.locationSize,Y,le,_e*Q,_e/G.locationSize*ie*Q,fe)}}else if(k!==void 0){const le=k[Z];if(le!==void 0)switch(le.length){case 2:i.vertexAttrib2fv(G.location,le);break;case 3:i.vertexAttrib3fv(G.location,le);break;case 4:i.vertexAttrib4fv(G.location,le);break;default:i.vertexAttrib1fv(G.location,le)}}}}M()}function R(){P();for(const v in n){const C=n[v];for(const F in C){const O=C[F];for(const z in O)u(O[z].object),delete O[z];delete C[F]}delete n[v]}}function b(v){if(n[v.id]===void 0)return;const C=n[v.id];for(const F in C){const O=C[F];for(const z in O)u(O[z].object),delete O[z];delete C[F]}delete n[v.id]}function A(v){for(const C in n){const F=n[C];if(F[v.id]===void 0)continue;const O=F[v.id];for(const z in O)u(O[z].object),delete O[z];delete F[v.id]}}function P(){E(),o=!0,r!==s&&(r=s,l(r.object))}function E(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:P,resetDefaultState:E,dispose:R,releaseStatesOfGeometry:b,releaseStatesOfProgram:A,initAttributes:_,enableAttribute:g,disableUnusedAttributes:M}}function Ex(i,e,t){let n;function s(l){n=l}function r(l,u){i.drawArrays(n,l,u),t.update(u,n,1)}function o(l,u,h){h!==0&&(i.drawArraysInstanced(n,l,u,h),t.update(u,n,h))}function a(l,u,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,u,0,h);let f=0;for(let p=0;p<h;p++)f+=u[p];t.update(f,n,1)}function c(l,u,h,d){if(h===0)return;const f=e.get("WEBGL_multi_draw");if(f===null)for(let p=0;p<l.length;p++)o(l[p],u[p],d[p]);else{f.multiDrawArraysInstancedWEBGL(n,l,0,u,0,d,0,h);let p=0;for(let _=0;_<h;_++)p+=u[_]*d[_];t.update(p,n,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function Tx(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){const A=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(A.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(A){return!(A!==Qt&&n.convert(A)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(A){const P=A===yr&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(A!==Wn&&n.convert(A)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&A!==un&&!P)}function c(A){if(A==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";A="mediump"}return A==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=t.precision!==void 0?t.precision:"highp";const u=c(l);u!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",u,"instead."),l=u);const h=t.logarithmicDepthBuffer===!0,d=t.reverseDepthBuffer===!0&&e.has("EXT_clip_control"),f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),p=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),m=i.getParameter(i.MAX_VERTEX_ATTRIBS),M=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),y=i.getParameter(i.MAX_VARYING_VECTORS),x=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),R=p>0,b=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:h,reverseDepthBuffer:d,maxTextures:f,maxVertexTextures:p,maxTextureSize:_,maxCubemapSize:g,maxAttributes:m,maxVertexUniforms:M,maxVaryings:y,maxFragmentUniforms:x,vertexTextures:R,maxSamples:b}}function bx(i){const e=this;let t=null,n=0,s=!1,r=!1;const o=new wi,a=new Ue,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(h,d){const f=h.length!==0||d||n!==0||s;return s=d,n=h.length,f},this.beginShadows=function(){r=!0,u(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(h,d){t=u(h,d,0)},this.setState=function(h,d,f){const p=h.clippingPlanes,_=h.clipIntersection,g=h.clipShadows,m=i.get(h);if(!s||p===null||p.length===0||r&&!g)r?u(null):l();else{const M=r?0:n,y=M*4;let x=m.clippingState||null;c.value=x,x=u(p,d,y,f);for(let R=0;R!==y;++R)x[R]=t[R];m.clippingState=x,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=M}};function l(){c.value!==t&&(c.value=t,c.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function u(h,d,f,p){const _=h!==null?h.length:0;let g=null;if(_!==0){if(g=c.value,p!==!0||g===null){const m=f+_*4,M=d.matrixWorldInverse;a.getNormalMatrix(M),(g===null||g.length<m)&&(g=new Float32Array(m));for(let y=0,x=f;y!==_;++y,x+=4)o.copy(h[y]).applyMatrix4(M,a),o.normal.toArray(g,x),g[x+3]=o.constant}c.value=g,c.needsUpdate=!0}return e.numPlanes=_,e.numIntersection=0,g}}function Ax(i){let e=new WeakMap;function t(o,a){return a===sc?o.mapping=fs:a===rc&&(o.mapping=ps),o}function n(o){if(o&&o.isTexture){const a=o.mapping;if(a===sc||a===rc)if(e.has(o)){const c=e.get(o).texture;return t(c,o.mapping)}else{const c=o.image;if(c&&c.height>0){const l=new Fg(c.height);return l.fromEquirectangularTexture(i,o),e.set(o,l),o.addEventListener("dispose",s),t(l.texture,o.mapping)}else return null}}return o}function s(o){const a=o.target;a.removeEventListener("dispose",s);const c=e.get(a);c!==void 0&&(e.delete(a),c.dispose())}function r(){e=new WeakMap}return{get:n,dispose:r}}class dl extends uf{constructor(e=-1,t=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=n-e,o=n+e,a=s+t,c=s-t;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,o=r+l*this.view.width,a-=u*this.view.offsetY,c=a-u*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}const is=4,Lu=[.125,.215,.35,.446,.526,.582],Pi=20,Ma=new dl,Du=new ve;let va=null,ya=0,Sa=0,Ea=!1;const Ri=(1+Math.sqrt(5))/2,Ki=1/Ri,Nu=[new I(-Ri,Ki,0),new I(Ri,Ki,0),new I(-Ki,0,Ri),new I(Ki,0,Ri),new I(0,Ri,-Ki),new I(0,Ri,Ki),new I(-1,1,-1),new I(1,1,-1),new I(-1,1,1),new I(1,1,1)];class Uu{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,n=.1,s=100){va=this._renderer.getRenderTarget(),ya=this._renderer.getActiveCubeFace(),Sa=this._renderer.getActiveMipmapLevel(),Ea=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(e,n,s,r),t>0&&this._blur(r,0,0,t),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Bu(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Fu(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(va,ya,Sa),this._renderer.xr.enabled=Ea,e.scissorTest=!1,Yr(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===fs||e.mapping===ps?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),va=this._renderer.getRenderTarget(),ya=this._renderer.getActiveCubeFace(),Sa=this._renderer.getActiveMipmapLevel(),Ea=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:Xt,minFilter:Xt,generateMipmaps:!1,type:yr,format:Qt,colorSpace:Ot,depthBuffer:!1},s=Ou(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Ou(e,t,n);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=wx(r)),this._blurMaterial=Rx(r,e,t)}return s}_compileMaterial(e){const t=new lt(this._lodPlanes[0],e);this._renderer.compile(t,Ma)}_sceneToCubeUV(e,t,n,s){const a=new Dt(90,1,t,n),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],u=this._renderer,h=u.autoClear,d=u.toneMapping;u.getClearColor(Du),u.toneMapping=di,u.autoClear=!1;const f=new Yt({name:"PMREM.Background",side:kt,depthWrite:!1,depthTest:!1}),p=new lt(new Rs,f);let _=!1;const g=e.background;g?g.isColor&&(f.color.copy(g),e.background=null,_=!0):(f.color.copy(Du),_=!0);for(let m=0;m<6;m++){const M=m%3;M===0?(a.up.set(0,c[m],0),a.lookAt(l[m],0,0)):M===1?(a.up.set(0,0,c[m]),a.lookAt(0,l[m],0)):(a.up.set(0,c[m],0),a.lookAt(0,0,l[m]));const y=this._cubeSize;Yr(s,M*y,m>2?y:0,y,y),u.setRenderTarget(s),_&&u.render(p,a),u.render(e,a)}p.geometry.dispose(),p.material.dispose(),u.toneMapping=d,u.autoClear=h,e.background=g}_textureToCubeUV(e,t){const n=this._renderer,s=e.mapping===fs||e.mapping===ps;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Bu()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Fu());const r=s?this._cubemapMaterial:this._equirectMaterial,o=new lt(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=e;const c=this._cubeSize;Yr(t,0,0,3*c,2*c),n.setRenderTarget(t),n.render(o,Ma)}_applyPMREM(e){const t=this._renderer,n=t.autoClear;t.autoClear=!1;const s=this._lodPlanes.length;for(let r=1;r<s;r++){const o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Nu[(s-r-1)%Nu.length];this._blur(e,r-1,r,o,a)}t.autoClear=n}_blur(e,t,n,s,r){const o=this._pingPongRenderTarget;this._halfBlur(e,o,t,n,s,"latitudinal",r),this._halfBlur(o,e,n,n,s,"longitudinal",r)}_halfBlur(e,t,n,s,r,o,a){const c=this._renderer,l=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const u=3,h=new lt(this._lodPlanes[s],l),d=l.uniforms,f=this._sizeLods[n]-1,p=isFinite(r)?Math.PI/(2*f):2*Math.PI/(2*Pi-1),_=r/p,g=isFinite(r)?1+Math.floor(u*_):Pi;g>Pi&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${Pi}`);const m=[];let M=0;for(let A=0;A<Pi;++A){const P=A/_,E=Math.exp(-P*P/2);m.push(E),A===0?M+=E:A<g&&(M+=2*E)}for(let A=0;A<m.length;A++)m[A]=m[A]/M;d.envMap.value=e.texture,d.samples.value=g,d.weights.value=m,d.latitudinal.value=o==="latitudinal",a&&(d.poleAxis.value=a);const{_lodMax:y}=this;d.dTheta.value=p,d.mipInt.value=y-n;const x=this._sizeLods[s],R=3*x*(s>y-is?s-y+is:0),b=4*(this._cubeSize-x);Yr(t,R,b,3*x,2*x),c.setRenderTarget(t),c.render(h,Ma)}}function wx(i){const e=[],t=[],n=[];let s=i;const r=i-is+1+Lu.length;for(let o=0;o<r;o++){const a=Math.pow(2,s);t.push(a);let c=1/a;o>i-is?c=Lu[o-i+is-1]:o===0&&(c=0),n.push(c);const l=1/(a-2),u=-l,h=1+l,d=[u,u,h,u,h,h,u,u,h,h,u,h],f=6,p=6,_=3,g=2,m=1,M=new Float32Array(_*p*f),y=new Float32Array(g*p*f),x=new Float32Array(m*p*f);for(let b=0;b<f;b++){const A=b%3*2/3-1,P=b>2?0:-1,E=[A,P,0,A+2/3,P,0,A+2/3,P+1,0,A,P,0,A+2/3,P+1,0,A,P+1,0];M.set(E,_*p*b),y.set(d,g*p*b);const v=[b,b,b,b,b,b];x.set(v,m*p*b)}const R=new xt;R.setAttribute("position",new ct(M,_)),R.setAttribute("uv",new ct(y,g)),R.setAttribute("faceIndex",new ct(x,m)),e.push(R),s>is&&s--}return{lodPlanes:e,sizeLods:t,sigmas:n}}function Ou(i,e,t){const n=new Li(i,e,t);return n.texture.mapping=Bo,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Yr(i,e,t,n,s){i.viewport.set(e,t,n,s),i.scissor.set(e,t,n,s)}function Rx(i,e,t){const n=new Float32Array(Pi),s=new I(0,1,0);return new fi({name:"SphericalGaussianBlur",defines:{n:Pi,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:fl(),fragmentShader:`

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
		`,blending:hi,depthTest:!1,depthWrite:!1})}function Fu(){return new fi({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:fl(),fragmentShader:`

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
		`,blending:hi,depthTest:!1,depthWrite:!1})}function Bu(){return new fi({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:fl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:hi,depthTest:!1,depthWrite:!1})}function fl(){return`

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
	`}function Cx(i){let e=new WeakMap,t=null;function n(a){if(a&&a.isTexture){const c=a.mapping,l=c===sc||c===rc,u=c===fs||c===ps;if(l||u){let h=e.get(a);const d=h!==void 0?h.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==d)return t===null&&(t=new Uu(i)),h=l?t.fromEquirectangular(a,h):t.fromCubemap(a,h),h.texture.pmremVersion=a.pmremVersion,e.set(a,h),h.texture;if(h!==void 0)return h.texture;{const f=a.image;return l&&f&&f.height>0||u&&f&&s(f)?(t===null&&(t=new Uu(i)),h=l?t.fromEquirectangular(a):t.fromCubemap(a),h.texture.pmremVersion=a.pmremVersion,e.set(a,h),a.addEventListener("dispose",r),h.texture):null}}}return a}function s(a){let c=0;const l=6;for(let u=0;u<l;u++)a[u]!==void 0&&c++;return c===l}function r(a){const c=a.target;c.removeEventListener("dispose",r);const l=e.get(c);l!==void 0&&(e.delete(c),l.dispose())}function o(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:n,dispose:o}}function Px(i){const e={};function t(n){if(e[n]!==void 0)return e[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const s=t(n);return s===null&&nr("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function Ix(i,e,t,n){const s={},r=new WeakMap;function o(h){const d=h.target;d.index!==null&&e.remove(d.index);for(const p in d.attributes)e.remove(d.attributes[p]);for(const p in d.morphAttributes){const _=d.morphAttributes[p];for(let g=0,m=_.length;g<m;g++)e.remove(_[g])}d.removeEventListener("dispose",o),delete s[d.id];const f=r.get(d);f&&(e.remove(f),r.delete(d)),n.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,t.memory.geometries--}function a(h,d){return s[d.id]===!0||(d.addEventListener("dispose",o),s[d.id]=!0,t.memory.geometries++),d}function c(h){const d=h.attributes;for(const p in d)e.update(d[p],i.ARRAY_BUFFER);const f=h.morphAttributes;for(const p in f){const _=f[p];for(let g=0,m=_.length;g<m;g++)e.update(_[g],i.ARRAY_BUFFER)}}function l(h){const d=[],f=h.index,p=h.attributes.position;let _=0;if(f!==null){const M=f.array;_=f.version;for(let y=0,x=M.length;y<x;y+=3){const R=M[y+0],b=M[y+1],A=M[y+2];d.push(R,b,b,A,A,R)}}else if(p!==void 0){const M=p.array;_=p.version;for(let y=0,x=M.length/3-1;y<x;y+=3){const R=y+0,b=y+1,A=y+2;d.push(R,b,b,A,A,R)}}else return;const g=new(nf(d)?cf:af)(d,1);g.version=_;const m=r.get(h);m&&e.remove(m),r.set(h,g)}function u(h){const d=r.get(h);if(d){const f=h.index;f!==null&&d.version<f.version&&l(h)}else l(h);return r.get(h)}return{get:a,update:c,getWireframeAttribute:u}}function Lx(i,e,t){let n;function s(d){n=d}let r,o;function a(d){r=d.type,o=d.bytesPerElement}function c(d,f){i.drawElements(n,f,r,d*o),t.update(f,n,1)}function l(d,f,p){p!==0&&(i.drawElementsInstanced(n,f,r,d*o,p),t.update(f,n,p))}function u(d,f,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,f,0,r,d,0,p);let g=0;for(let m=0;m<p;m++)g+=f[m];t.update(g,n,1)}function h(d,f,p,_){if(p===0)return;const g=e.get("WEBGL_multi_draw");if(g===null)for(let m=0;m<d.length;m++)l(d[m]/o,f[m],_[m]);else{g.multiDrawElementsInstancedWEBGL(n,f,0,r,d,0,_,0,p);let m=0;for(let M=0;M<p;M++)m+=f[M]*_[M];t.update(m,n,1)}}this.setMode=s,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=u,this.renderMultiDrawInstances=h}function Dx(i){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(t.calls++,o){case i.TRIANGLES:t.triangles+=a*(r/3);break;case i.LINES:t.lines+=a*(r/2);break;case i.LINE_STRIP:t.lines+=a*(r-1);break;case i.LINE_LOOP:t.lines+=a*r;break;case i.POINTS:t.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function Nx(i,e,t){const n=new WeakMap,s=new $e;function r(o,a,c){const l=o.morphTargetInfluences,u=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,h=u!==void 0?u.length:0;let d=n.get(a);if(d===void 0||d.count!==h){let E=function(){A.dispose(),n.delete(a),a.removeEventListener("dispose",E)};d!==void 0&&d.texture.dispose();const f=a.morphAttributes.position!==void 0,p=a.morphAttributes.normal!==void 0,_=a.morphAttributes.color!==void 0,g=a.morphAttributes.position||[],m=a.morphAttributes.normal||[],M=a.morphAttributes.color||[];let y=0;f===!0&&(y=1),p===!0&&(y=2),_===!0&&(y=3);let x=a.attributes.position.count*y,R=1;x>e.maxTextureSize&&(R=Math.ceil(x/e.maxTextureSize),x=e.maxTextureSize);const b=new Float32Array(x*R*4*h),A=new rf(b,x,R,h);A.type=un,A.needsUpdate=!0;const P=y*4;for(let v=0;v<h;v++){const C=g[v],F=m[v],O=M[v],z=x*R*4*v;for(let X=0;X<C.count;X++){const k=X*P;f===!0&&(s.fromBufferAttribute(C,X),b[z+k+0]=s.x,b[z+k+1]=s.y,b[z+k+2]=s.z,b[z+k+3]=0),p===!0&&(s.fromBufferAttribute(F,X),b[z+k+4]=s.x,b[z+k+5]=s.y,b[z+k+6]=s.z,b[z+k+7]=0),_===!0&&(s.fromBufferAttribute(O,X),b[z+k+8]=s.x,b[z+k+9]=s.y,b[z+k+10]=s.z,b[z+k+11]=O.itemSize===4?s.w:1)}}d={count:h,texture:A,size:new Ce(x,R)},n.set(a,d),a.addEventListener("dispose",E)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",o.morphTexture,t);else{let f=0;for(let _=0;_<l.length;_++)f+=l[_];const p=a.morphTargetsRelative?1:1-f;c.getUniforms().setValue(i,"morphTargetBaseInfluence",p),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",d.texture,t),c.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function Ux(i,e,t,n){let s=new WeakMap;function r(c){const l=n.render.frame,u=c.geometry,h=e.get(c,u);if(s.get(h)!==l&&(e.update(h),s.set(h,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),s.get(c)!==l&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){const d=c.skeleton;s.get(d)!==l&&(d.update(),s.set(d,l))}return h}function o(){s=new WeakMap}function a(c){const l=c.target;l.removeEventListener("dispose",a),t.remove(l.instanceMatrix),l.instanceColor!==null&&t.remove(l.instanceColor)}return{update:r,dispose:o}}class ff extends yt{constructor(e,t,n,s,r,o,a,c,l,u=ls){if(u!==ls&&u!==gs)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&u===ls&&(n=Ii),n===void 0&&u===gs&&(n=ms),super(null,s,r,o,a,c,u,n,l),this.isDepthTexture=!0,this.image={width:e,height:t},this.magFilter=a!==void 0?a:wt,this.minFilter=c!==void 0?c:wt,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}}const pf=new yt,ku=new ff(1,1),mf=new rf,gf=new yg,_f=new hf,Hu=[],zu=[],Vu=new Float32Array(16),Gu=new Float32Array(9),Wu=new Float32Array(4);function Ps(i,e,t){const n=i[0];if(n<=0||n>0)return i;const s=e*t;let r=Hu[s];if(r===void 0&&(r=new Float32Array(s),Hu[s]=r),e!==0){n.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,i[o].toArray(r,a)}return r}function St(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Et(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function Ho(i,e){let t=zu[e];t===void 0&&(t=new Int32Array(e),zu[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function Ox(i,e){const t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function Fx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(St(t,e))return;i.uniform2fv(this.addr,e),Et(t,e)}}function Bx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(St(t,e))return;i.uniform3fv(this.addr,e),Et(t,e)}}function kx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(St(t,e))return;i.uniform4fv(this.addr,e),Et(t,e)}}function Hx(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(St(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Et(t,e)}else{if(St(t,n))return;Wu.set(n),i.uniformMatrix2fv(this.addr,!1,Wu),Et(t,n)}}function zx(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(St(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Et(t,e)}else{if(St(t,n))return;Gu.set(n),i.uniformMatrix3fv(this.addr,!1,Gu),Et(t,n)}}function Vx(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(St(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Et(t,e)}else{if(St(t,n))return;Vu.set(n),i.uniformMatrix4fv(this.addr,!1,Vu),Et(t,n)}}function Gx(i,e){const t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function Wx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(St(t,e))return;i.uniform2iv(this.addr,e),Et(t,e)}}function Xx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(St(t,e))return;i.uniform3iv(this.addr,e),Et(t,e)}}function Yx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(St(t,e))return;i.uniform4iv(this.addr,e),Et(t,e)}}function qx(i,e){const t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function Kx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(St(t,e))return;i.uniform2uiv(this.addr,e),Et(t,e)}}function $x(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(St(t,e))return;i.uniform3uiv(this.addr,e),Et(t,e)}}function Zx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(St(t,e))return;i.uniform4uiv(this.addr,e),Et(t,e)}}function jx(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?(ku.compareFunction=tf,r=ku):r=pf,t.setTexture2D(e||r,s)}function Jx(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||gf,s)}function Qx(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTextureCube(e||_f,s)}function eM(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||mf,s)}function tM(i){switch(i){case 5126:return Ox;case 35664:return Fx;case 35665:return Bx;case 35666:return kx;case 35674:return Hx;case 35675:return zx;case 35676:return Vx;case 5124:case 35670:return Gx;case 35667:case 35671:return Wx;case 35668:case 35672:return Xx;case 35669:case 35673:return Yx;case 5125:return qx;case 36294:return Kx;case 36295:return $x;case 36296:return Zx;case 35678:case 36198:case 36298:case 36306:case 35682:return jx;case 35679:case 36299:case 36307:return Jx;case 35680:case 36300:case 36308:case 36293:return Qx;case 36289:case 36303:case 36311:case 36292:return eM}}function nM(i,e){i.uniform1fv(this.addr,e)}function iM(i,e){const t=Ps(e,this.size,2);i.uniform2fv(this.addr,t)}function sM(i,e){const t=Ps(e,this.size,3);i.uniform3fv(this.addr,t)}function rM(i,e){const t=Ps(e,this.size,4);i.uniform4fv(this.addr,t)}function oM(i,e){const t=Ps(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function aM(i,e){const t=Ps(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function cM(i,e){const t=Ps(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function lM(i,e){i.uniform1iv(this.addr,e)}function uM(i,e){i.uniform2iv(this.addr,e)}function hM(i,e){i.uniform3iv(this.addr,e)}function dM(i,e){i.uniform4iv(this.addr,e)}function fM(i,e){i.uniform1uiv(this.addr,e)}function pM(i,e){i.uniform2uiv(this.addr,e)}function mM(i,e){i.uniform3uiv(this.addr,e)}function gM(i,e){i.uniform4uiv(this.addr,e)}function _M(i,e,t){const n=this.cache,s=e.length,r=Ho(t,s);St(n,r)||(i.uniform1iv(this.addr,r),Et(n,r));for(let o=0;o!==s;++o)t.setTexture2D(e[o]||pf,r[o])}function xM(i,e,t){const n=this.cache,s=e.length,r=Ho(t,s);St(n,r)||(i.uniform1iv(this.addr,r),Et(n,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||gf,r[o])}function MM(i,e,t){const n=this.cache,s=e.length,r=Ho(t,s);St(n,r)||(i.uniform1iv(this.addr,r),Et(n,r));for(let o=0;o!==s;++o)t.setTextureCube(e[o]||_f,r[o])}function vM(i,e,t){const n=this.cache,s=e.length,r=Ho(t,s);St(n,r)||(i.uniform1iv(this.addr,r),Et(n,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||mf,r[o])}function yM(i){switch(i){case 5126:return nM;case 35664:return iM;case 35665:return sM;case 35666:return rM;case 35674:return oM;case 35675:return aM;case 35676:return cM;case 5124:case 35670:return lM;case 35667:case 35671:return uM;case 35668:case 35672:return hM;case 35669:case 35673:return dM;case 5125:return fM;case 36294:return pM;case 36295:return mM;case 36296:return gM;case 35678:case 36198:case 36298:case 36306:case 35682:return _M;case 35679:case 36299:case 36307:return xM;case 35680:case 36300:case 36308:case 36293:return MM;case 36289:case 36303:case 36311:case 36292:return vM}}class SM{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=tM(t.type)}}class EM{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=yM(t.type)}}class TM{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const s=this.seq;for(let r=0,o=s.length;r!==o;++r){const a=s[r];a.setValue(e,t[a.id],n)}}}const Ta=/(\w+)(\])?(\[|\.)?/g;function Xu(i,e){i.seq.push(e),i.map[e.id]=e}function bM(i,e,t){const n=i.name,s=n.length;for(Ta.lastIndex=0;;){const r=Ta.exec(n),o=Ta.lastIndex;let a=r[1];const c=r[2]==="]",l=r[3];if(c&&(a=a|0),l===void 0||l==="["&&o+2===s){Xu(t,l===void 0?new SM(a,i,e):new EM(a,i,e));break}else{let h=t.map[a];h===void 0&&(h=new TM(a),Xu(t,h)),t=h}}}class vo{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){const r=e.getActiveUniform(t,s),o=e.getUniformLocation(t,r.name);bM(r,o,this)}}setValue(e,t,n,s){const r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){const s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,o=t.length;r!==o;++r){const a=t[r],c=n[a.id];c.needsUpdate!==!1&&a.setValue(e,c.value,s)}}static seqWithValue(e,t){const n=[];for(let s=0,r=e.length;s!==r;++s){const o=e[s];o.id in t&&n.push(o)}return n}}function Yu(i,e,t){const n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}const AM=37297;let wM=0;function RM(i,e){const t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){const a=o+1;n.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return n.join(`
`)}const qu=new Ue;function CM(i){Ge._getMatrix(qu,Ge.workingColorSpace,i);const e=`mat3( ${qu.elements.map(t=>t.toFixed(4))} )`;switch(Ge.getTransfer(i)){case ko:return[e,"LinearTransferOETF"];case tt:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function Ku(i,e,t){const n=i.getShaderParameter(e,i.COMPILE_STATUS),s=i.getShaderInfoLog(e).trim();if(n&&s==="")return"";const r=/ERROR: 0:(\d+)/.exec(s);if(r){const o=parseInt(r[1]);return t.toUpperCase()+`

`+s+`

`+RM(i.getShaderSource(e),o)}else return s}function PM(i,e){const t=CM(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}function IM(i,e){let t;switch(e){case Rm:t="Linear";break;case Cm:t="Reinhard";break;case Pm:t="Cineon";break;case Im:t="ACESFilmic";break;case Dm:t="AgX";break;case Nm:t="Neutral";break;case Lm:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const qr=new I;function LM(){Ge.getLuminanceCoefficients(qr);const i=qr.x.toFixed(4),e=qr.y.toFixed(4),t=qr.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function DM(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ir).join(`
`)}function NM(i){const e=[];for(const t in i){const n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function UM(i,e){const t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){const r=i.getActiveAttrib(e,s),o=r.name;let a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:i.getAttribLocation(e,o),locationSize:a}}return t}function ir(i){return i!==""}function $u(i,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function Zu(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const OM=/^[ \t]*#include +<([\w\d./]+)>/gm;function Nc(i){return i.replace(OM,BM)}const FM=new Map;function BM(i,e){let t=Fe[e];if(t===void 0){const n=FM.get(e);if(n!==void 0)t=Fe[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,n);else throw new Error("Can not resolve #include <"+e+">")}return Nc(t)}const kM=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function ju(i){return i.replace(kM,HM)}function HM(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Ju(i){let e=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?e+=`
#define HIGH_PRECISION`:i.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function zM(i){let e="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===Vd?e="SHADOWMAP_TYPE_PCF":i.shadowMapType===am?e="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===Nn&&(e="SHADOWMAP_TYPE_VSM"),e}function VM(i){let e="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case fs:case ps:e="ENVMAP_TYPE_CUBE";break;case Bo:e="ENVMAP_TYPE_CUBE_UV";break}return e}function GM(i){let e="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case ps:e="ENVMAP_MODE_REFRACTION";break}return e}function WM(i){let e="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case el:e="ENVMAP_BLENDING_MULTIPLY";break;case Am:e="ENVMAP_BLENDING_MIX";break;case wm:e="ENVMAP_BLENDING_ADD";break}return e}function XM(i){const e=i.envMapCubeUVHeight;if(e===null)return null;const t=Math.log2(e)-2,n=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:n,maxMip:t}}function YM(i,e,t,n){const s=i.getContext(),r=t.defines;let o=t.vertexShader,a=t.fragmentShader;const c=zM(t),l=VM(t),u=GM(t),h=WM(t),d=XM(t),f=DM(t),p=NM(r),_=s.createProgram();let g,m,M=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(ir).join(`
`),g.length>0&&(g+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(ir).join(`
`),m.length>0&&(m+=`
`)):(g=[Ju(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+u:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ir).join(`
`),m=[Ju(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+u:"",t.envMap?"#define "+h:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==di?"#define TONE_MAPPING":"",t.toneMapping!==di?Fe.tonemapping_pars_fragment:"",t.toneMapping!==di?IM("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Fe.colorspace_pars_fragment,PM("linearToOutputTexel",t.outputColorSpace),LM(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(ir).join(`
`)),o=Nc(o),o=$u(o,t),o=Zu(o,t),a=Nc(a),a=$u(a,t),a=Zu(a,t),o=ju(o),a=ju(a),t.isRawShaderMaterial!==!0&&(M=`#version 300 es
`,g=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,m=["#define varying in",t.glslVersion===uu?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===uu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);const y=M+g+o,x=M+m+a,R=Yu(s,s.VERTEX_SHADER,y),b=Yu(s,s.FRAGMENT_SHADER,x);s.attachShader(_,R),s.attachShader(_,b),t.index0AttributeName!==void 0?s.bindAttribLocation(_,0,t.index0AttributeName):t.morphTargets===!0&&s.bindAttribLocation(_,0,"position"),s.linkProgram(_);function A(C){if(i.debug.checkShaderErrors){const F=s.getProgramInfoLog(_).trim(),O=s.getShaderInfoLog(R).trim(),z=s.getShaderInfoLog(b).trim();let X=!0,k=!0;if(s.getProgramParameter(_,s.LINK_STATUS)===!1)if(X=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,_,R,b);else{const Z=Ku(s,R,"vertex"),G=Ku(s,b,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(_,s.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+F+`
`+Z+`
`+G)}else F!==""?console.warn("THREE.WebGLProgram: Program Info Log:",F):(O===""||z==="")&&(k=!1);k&&(C.diagnostics={runnable:X,programLog:F,vertexShader:{log:O,prefix:g},fragmentShader:{log:z,prefix:m}})}s.deleteShader(R),s.deleteShader(b),P=new vo(s,_),E=UM(s,_)}let P;this.getUniforms=function(){return P===void 0&&A(this),P};let E;this.getAttributes=function(){return E===void 0&&A(this),E};let v=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return v===!1&&(v=s.getProgramParameter(_,AM)),v},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(_),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=wM++,this.cacheKey=e,this.usedTimes=1,this.program=_,this.vertexShader=R,this.fragmentShader=b,this}let qM=0;class KM{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const t=e.vertexShader,n=e.fragmentShader,s=this._getShaderStage(t),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(e);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new $M(e),t.set(e,n)),n}}class $M{constructor(e){this.id=qM++,this.code=e,this.usedTimes=0}}function ZM(i,e,t,n,s,r,o){const a=new ul,c=new KM,l=new Set,u=[],h=s.logarithmicDepthBuffer,d=s.vertexTextures;let f=s.precision;const p={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(E){return l.add(E),E===0?"uv":`uv${E}`}function g(E,v,C,F,O){const z=F.fog,X=O.geometry,k=E.isMeshStandardMaterial?F.environment:null,Z=(E.isMeshStandardMaterial?t:e).get(E.envMap||k),G=Z&&Z.mapping===Bo?Z.image.height:null,te=p[E.type];E.precision!==null&&(f=s.getMaxPrecision(E.precision),f!==E.precision&&console.warn("THREE.WebGLProgram.getParameters:",E.precision,"not supported, using",f,"instead."));const le=X.morphAttributes.position||X.morphAttributes.normal||X.morphAttributes.color,_e=le!==void 0?le.length:0;let Le=0;X.morphAttributes.position!==void 0&&(Le=1),X.morphAttributes.normal!==void 0&&(Le=2),X.morphAttributes.color!==void 0&&(Le=3);let Ve,Y,Q,fe;if(te){const Je=mn[te];Ve=Je.vertexShader,Y=Je.fragmentShader}else Ve=E.vertexShader,Y=E.fragmentShader,c.update(E),Q=c.getVertexShaderID(E),fe=c.getFragmentShaderID(E);const ie=i.getRenderTarget(),Ee=i.state.buffers.depth.getReversed(),Pe=O.isInstancedMesh===!0,Be=O.isBatchedMesh===!0,ke=!!E.map,ze=!!E.matcap,_t=!!Z,U=!!E.aoMap,qt=!!E.lightMap,We=!!E.bumpMap,Xe=!!E.normalMap,Te=!!E.displacementMap,ht=!!E.emissiveMap,Se=!!E.metalnessMap,w=!!E.roughnessMap,S=E.anisotropy>0,B=E.clearcoat>0,K=E.dispersion>0,j=E.iridescence>0,q=E.sheen>0,xe=E.transmission>0,re=S&&!!E.anisotropyMap,ue=B&&!!E.clearcoatMap,qe=B&&!!E.clearcoatNormalMap,J=B&&!!E.clearcoatRoughnessMap,he=j&&!!E.iridescenceMap,be=j&&!!E.iridescenceThicknessMap,Re=q&&!!E.sheenColorMap,de=q&&!!E.sheenRoughnessMap,Ye=!!E.specularMap,Oe=!!E.specularColorMap,ot=!!E.specularIntensityMap,L=xe&&!!E.transmissionMap,se=xe&&!!E.thicknessMap,W=!!E.gradientMap,$=!!E.alphaMap,ce=E.alphaTest>0,oe=!!E.alphaHash,De=!!E.extensions;let gt=di;E.toneMapped&&(ie===null||ie.isXRRenderTarget===!0)&&(gt=i.toneMapping);const Rt={shaderID:te,shaderType:E.type,shaderName:E.name,vertexShader:Ve,fragmentShader:Y,defines:E.defines,customVertexShaderID:Q,customFragmentShaderID:fe,isRawShaderMaterial:E.isRawShaderMaterial===!0,glslVersion:E.glslVersion,precision:f,batching:Be,batchingColor:Be&&O._colorsTexture!==null,instancing:Pe,instancingColor:Pe&&O.instanceColor!==null,instancingMorph:Pe&&O.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:ie===null?i.outputColorSpace:ie.isXRRenderTarget===!0?ie.texture.colorSpace:Ot,alphaToCoverage:!!E.alphaToCoverage,map:ke,matcap:ze,envMap:_t,envMapMode:_t&&Z.mapping,envMapCubeUVHeight:G,aoMap:U,lightMap:qt,bumpMap:We,normalMap:Xe,displacementMap:d&&Te,emissiveMap:ht,normalMapObjectSpace:Xe&&E.normalMapType===Hm,normalMapTangentSpace:Xe&&E.normalMapType===cl,metalnessMap:Se,roughnessMap:w,anisotropy:S,anisotropyMap:re,clearcoat:B,clearcoatMap:ue,clearcoatNormalMap:qe,clearcoatRoughnessMap:J,dispersion:K,iridescence:j,iridescenceMap:he,iridescenceThicknessMap:be,sheen:q,sheenColorMap:Re,sheenRoughnessMap:de,specularMap:Ye,specularColorMap:Oe,specularIntensityMap:ot,transmission:xe,transmissionMap:L,thicknessMap:se,gradientMap:W,opaque:E.transparent===!1&&E.blending===cs&&E.alphaToCoverage===!1,alphaMap:$,alphaTest:ce,alphaHash:oe,combine:E.combine,mapUv:ke&&_(E.map.channel),aoMapUv:U&&_(E.aoMap.channel),lightMapUv:qt&&_(E.lightMap.channel),bumpMapUv:We&&_(E.bumpMap.channel),normalMapUv:Xe&&_(E.normalMap.channel),displacementMapUv:Te&&_(E.displacementMap.channel),emissiveMapUv:ht&&_(E.emissiveMap.channel),metalnessMapUv:Se&&_(E.metalnessMap.channel),roughnessMapUv:w&&_(E.roughnessMap.channel),anisotropyMapUv:re&&_(E.anisotropyMap.channel),clearcoatMapUv:ue&&_(E.clearcoatMap.channel),clearcoatNormalMapUv:qe&&_(E.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:J&&_(E.clearcoatRoughnessMap.channel),iridescenceMapUv:he&&_(E.iridescenceMap.channel),iridescenceThicknessMapUv:be&&_(E.iridescenceThicknessMap.channel),sheenColorMapUv:Re&&_(E.sheenColorMap.channel),sheenRoughnessMapUv:de&&_(E.sheenRoughnessMap.channel),specularMapUv:Ye&&_(E.specularMap.channel),specularColorMapUv:Oe&&_(E.specularColorMap.channel),specularIntensityMapUv:ot&&_(E.specularIntensityMap.channel),transmissionMapUv:L&&_(E.transmissionMap.channel),thicknessMapUv:se&&_(E.thicknessMap.channel),alphaMapUv:$&&_(E.alphaMap.channel),vertexTangents:!!X.attributes.tangent&&(Xe||S),vertexColors:E.vertexColors,vertexAlphas:E.vertexColors===!0&&!!X.attributes.color&&X.attributes.color.itemSize===4,pointsUvs:O.isPoints===!0&&!!X.attributes.uv&&(ke||$),fog:!!z,useFog:E.fog===!0,fogExp2:!!z&&z.isFogExp2,flatShading:E.flatShading===!0,sizeAttenuation:E.sizeAttenuation===!0,logarithmicDepthBuffer:h,reverseDepthBuffer:Ee,skinning:O.isSkinnedMesh===!0,morphTargets:X.morphAttributes.position!==void 0,morphNormals:X.morphAttributes.normal!==void 0,morphColors:X.morphAttributes.color!==void 0,morphTargetsCount:_e,morphTextureStride:Le,numDirLights:v.directional.length,numPointLights:v.point.length,numSpotLights:v.spot.length,numSpotLightMaps:v.spotLightMap.length,numRectAreaLights:v.rectArea.length,numHemiLights:v.hemi.length,numDirLightShadows:v.directionalShadowMap.length,numPointLightShadows:v.pointShadowMap.length,numSpotLightShadows:v.spotShadowMap.length,numSpotLightShadowsWithMaps:v.numSpotLightShadowsWithMaps,numLightProbes:v.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:E.dithering,shadowMapEnabled:i.shadowMap.enabled&&C.length>0,shadowMapType:i.shadowMap.type,toneMapping:gt,decodeVideoTexture:ke&&E.map.isVideoTexture===!0&&Ge.getTransfer(E.map.colorSpace)===tt,decodeVideoTextureEmissive:ht&&E.emissiveMap.isVideoTexture===!0&&Ge.getTransfer(E.emissiveMap.colorSpace)===tt,premultipliedAlpha:E.premultipliedAlpha,doubleSided:E.side===rt,flipSided:E.side===kt,useDepthPacking:E.depthPacking>=0,depthPacking:E.depthPacking||0,index0AttributeName:E.index0AttributeName,extensionClipCullDistance:De&&E.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(De&&E.extensions.multiDraw===!0||Be)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:E.customProgramCacheKey()};return Rt.vertexUv1s=l.has(1),Rt.vertexUv2s=l.has(2),Rt.vertexUv3s=l.has(3),l.clear(),Rt}function m(E){const v=[];if(E.shaderID?v.push(E.shaderID):(v.push(E.customVertexShaderID),v.push(E.customFragmentShaderID)),E.defines!==void 0)for(const C in E.defines)v.push(C),v.push(E.defines[C]);return E.isRawShaderMaterial===!1&&(M(v,E),y(v,E),v.push(i.outputColorSpace)),v.push(E.customProgramCacheKey),v.join()}function M(E,v){E.push(v.precision),E.push(v.outputColorSpace),E.push(v.envMapMode),E.push(v.envMapCubeUVHeight),E.push(v.mapUv),E.push(v.alphaMapUv),E.push(v.lightMapUv),E.push(v.aoMapUv),E.push(v.bumpMapUv),E.push(v.normalMapUv),E.push(v.displacementMapUv),E.push(v.emissiveMapUv),E.push(v.metalnessMapUv),E.push(v.roughnessMapUv),E.push(v.anisotropyMapUv),E.push(v.clearcoatMapUv),E.push(v.clearcoatNormalMapUv),E.push(v.clearcoatRoughnessMapUv),E.push(v.iridescenceMapUv),E.push(v.iridescenceThicknessMapUv),E.push(v.sheenColorMapUv),E.push(v.sheenRoughnessMapUv),E.push(v.specularMapUv),E.push(v.specularColorMapUv),E.push(v.specularIntensityMapUv),E.push(v.transmissionMapUv),E.push(v.thicknessMapUv),E.push(v.combine),E.push(v.fogExp2),E.push(v.sizeAttenuation),E.push(v.morphTargetsCount),E.push(v.morphAttributeCount),E.push(v.numDirLights),E.push(v.numPointLights),E.push(v.numSpotLights),E.push(v.numSpotLightMaps),E.push(v.numHemiLights),E.push(v.numRectAreaLights),E.push(v.numDirLightShadows),E.push(v.numPointLightShadows),E.push(v.numSpotLightShadows),E.push(v.numSpotLightShadowsWithMaps),E.push(v.numLightProbes),E.push(v.shadowMapType),E.push(v.toneMapping),E.push(v.numClippingPlanes),E.push(v.numClipIntersection),E.push(v.depthPacking)}function y(E,v){a.disableAll(),v.supportsVertexTextures&&a.enable(0),v.instancing&&a.enable(1),v.instancingColor&&a.enable(2),v.instancingMorph&&a.enable(3),v.matcap&&a.enable(4),v.envMap&&a.enable(5),v.normalMapObjectSpace&&a.enable(6),v.normalMapTangentSpace&&a.enable(7),v.clearcoat&&a.enable(8),v.iridescence&&a.enable(9),v.alphaTest&&a.enable(10),v.vertexColors&&a.enable(11),v.vertexAlphas&&a.enable(12),v.vertexUv1s&&a.enable(13),v.vertexUv2s&&a.enable(14),v.vertexUv3s&&a.enable(15),v.vertexTangents&&a.enable(16),v.anisotropy&&a.enable(17),v.alphaHash&&a.enable(18),v.batching&&a.enable(19),v.dispersion&&a.enable(20),v.batchingColor&&a.enable(21),E.push(a.mask),a.disableAll(),v.fog&&a.enable(0),v.useFog&&a.enable(1),v.flatShading&&a.enable(2),v.logarithmicDepthBuffer&&a.enable(3),v.reverseDepthBuffer&&a.enable(4),v.skinning&&a.enable(5),v.morphTargets&&a.enable(6),v.morphNormals&&a.enable(7),v.morphColors&&a.enable(8),v.premultipliedAlpha&&a.enable(9),v.shadowMapEnabled&&a.enable(10),v.doubleSided&&a.enable(11),v.flipSided&&a.enable(12),v.useDepthPacking&&a.enable(13),v.dithering&&a.enable(14),v.transmission&&a.enable(15),v.sheen&&a.enable(16),v.opaque&&a.enable(17),v.pointsUvs&&a.enable(18),v.decodeVideoTexture&&a.enable(19),v.decodeVideoTextureEmissive&&a.enable(20),v.alphaToCoverage&&a.enable(21),E.push(a.mask)}function x(E){const v=p[E.type];let C;if(v){const F=mn[v];C=Dg.clone(F.uniforms)}else C=E.uniforms;return C}function R(E,v){let C;for(let F=0,O=u.length;F<O;F++){const z=u[F];if(z.cacheKey===v){C=z,++C.usedTimes;break}}return C===void 0&&(C=new YM(i,v,E,r),u.push(C)),C}function b(E){if(--E.usedTimes===0){const v=u.indexOf(E);u[v]=u[u.length-1],u.pop(),E.destroy()}}function A(E){c.remove(E)}function P(){c.dispose()}return{getParameters:g,getProgramCacheKey:m,getUniforms:x,acquireProgram:R,releaseProgram:b,releaseShaderCache:A,programs:u,dispose:P}}function jM(){let i=new WeakMap;function e(o){return i.has(o)}function t(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,c){i.get(o)[a]=c}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function JM(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.z!==e.z?i.z-e.z:i.id-e.id}function Qu(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function eh(){const i=[];let e=0;const t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function o(h,d,f,p,_,g){let m=i[e];return m===void 0?(m={id:h.id,object:h,geometry:d,material:f,groupOrder:p,renderOrder:h.renderOrder,z:_,group:g},i[e]=m):(m.id=h.id,m.object=h,m.geometry=d,m.material=f,m.groupOrder=p,m.renderOrder=h.renderOrder,m.z=_,m.group=g),e++,m}function a(h,d,f,p,_,g){const m=o(h,d,f,p,_,g);f.transmission>0?n.push(m):f.transparent===!0?s.push(m):t.push(m)}function c(h,d,f,p,_,g){const m=o(h,d,f,p,_,g);f.transmission>0?n.unshift(m):f.transparent===!0?s.unshift(m):t.unshift(m)}function l(h,d){t.length>1&&t.sort(h||JM),n.length>1&&n.sort(d||Qu),s.length>1&&s.sort(d||Qu)}function u(){for(let h=e,d=i.length;h<d;h++){const f=i[h];if(f.id===null)break;f.id=null,f.object=null,f.geometry=null,f.material=null,f.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:a,unshift:c,finish:u,sort:l}}function QM(){let i=new WeakMap;function e(n,s){const r=i.get(n);let o;return r===void 0?(o=new eh,i.set(n,[o])):s>=r.length?(o=new eh,r.push(o)):o=r[s],o}function t(){i=new WeakMap}return{get:e,dispose:t}}function ev(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new I,color:new ve};break;case"SpotLight":t={position:new I,direction:new I,color:new ve,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new I,color:new ve,distance:0,decay:0};break;case"HemisphereLight":t={direction:new I,skyColor:new ve,groundColor:new ve};break;case"RectAreaLight":t={color:new ve,position:new I,halfWidth:new I,halfHeight:new I};break}return i[e.id]=t,t}}}function tv(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ce};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ce};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ce,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}let nv=0;function iv(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function sv(i){const e=new ev,t=tv(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new I);const s=new I,r=new we,o=new we;function a(l){let u=0,h=0,d=0;for(let E=0;E<9;E++)n.probe[E].set(0,0,0);let f=0,p=0,_=0,g=0,m=0,M=0,y=0,x=0,R=0,b=0,A=0;l.sort(iv);for(let E=0,v=l.length;E<v;E++){const C=l[E],F=C.color,O=C.intensity,z=C.distance,X=C.shadow&&C.shadow.map?C.shadow.map.texture:null;if(C.isAmbientLight)u+=F.r*O,h+=F.g*O,d+=F.b*O;else if(C.isLightProbe){for(let k=0;k<9;k++)n.probe[k].addScaledVector(C.sh.coefficients[k],O);A++}else if(C.isDirectionalLight){const k=e.get(C);if(k.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){const Z=C.shadow,G=t.get(C);G.shadowIntensity=Z.intensity,G.shadowBias=Z.bias,G.shadowNormalBias=Z.normalBias,G.shadowRadius=Z.radius,G.shadowMapSize=Z.mapSize,n.directionalShadow[f]=G,n.directionalShadowMap[f]=X,n.directionalShadowMatrix[f]=C.shadow.matrix,M++}n.directional[f]=k,f++}else if(C.isSpotLight){const k=e.get(C);k.position.setFromMatrixPosition(C.matrixWorld),k.color.copy(F).multiplyScalar(O),k.distance=z,k.coneCos=Math.cos(C.angle),k.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),k.decay=C.decay,n.spot[_]=k;const Z=C.shadow;if(C.map&&(n.spotLightMap[R]=C.map,R++,Z.updateMatrices(C),C.castShadow&&b++),n.spotLightMatrix[_]=Z.matrix,C.castShadow){const G=t.get(C);G.shadowIntensity=Z.intensity,G.shadowBias=Z.bias,G.shadowNormalBias=Z.normalBias,G.shadowRadius=Z.radius,G.shadowMapSize=Z.mapSize,n.spotShadow[_]=G,n.spotShadowMap[_]=X,x++}_++}else if(C.isRectAreaLight){const k=e.get(C);k.color.copy(F).multiplyScalar(O),k.halfWidth.set(C.width*.5,0,0),k.halfHeight.set(0,C.height*.5,0),n.rectArea[g]=k,g++}else if(C.isPointLight){const k=e.get(C);if(k.color.copy(C.color).multiplyScalar(C.intensity),k.distance=C.distance,k.decay=C.decay,C.castShadow){const Z=C.shadow,G=t.get(C);G.shadowIntensity=Z.intensity,G.shadowBias=Z.bias,G.shadowNormalBias=Z.normalBias,G.shadowRadius=Z.radius,G.shadowMapSize=Z.mapSize,G.shadowCameraNear=Z.camera.near,G.shadowCameraFar=Z.camera.far,n.pointShadow[p]=G,n.pointShadowMap[p]=X,n.pointShadowMatrix[p]=C.shadow.matrix,y++}n.point[p]=k,p++}else if(C.isHemisphereLight){const k=e.get(C);k.skyColor.copy(C.color).multiplyScalar(O),k.groundColor.copy(C.groundColor).multiplyScalar(O),n.hemi[m]=k,m++}}g>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ne.LTC_FLOAT_1,n.rectAreaLTC2=ne.LTC_FLOAT_2):(n.rectAreaLTC1=ne.LTC_HALF_1,n.rectAreaLTC2=ne.LTC_HALF_2)),n.ambient[0]=u,n.ambient[1]=h,n.ambient[2]=d;const P=n.hash;(P.directionalLength!==f||P.pointLength!==p||P.spotLength!==_||P.rectAreaLength!==g||P.hemiLength!==m||P.numDirectionalShadows!==M||P.numPointShadows!==y||P.numSpotShadows!==x||P.numSpotMaps!==R||P.numLightProbes!==A)&&(n.directional.length=f,n.spot.length=_,n.rectArea.length=g,n.point.length=p,n.hemi.length=m,n.directionalShadow.length=M,n.directionalShadowMap.length=M,n.pointShadow.length=y,n.pointShadowMap.length=y,n.spotShadow.length=x,n.spotShadowMap.length=x,n.directionalShadowMatrix.length=M,n.pointShadowMatrix.length=y,n.spotLightMatrix.length=x+R-b,n.spotLightMap.length=R,n.numSpotLightShadowsWithMaps=b,n.numLightProbes=A,P.directionalLength=f,P.pointLength=p,P.spotLength=_,P.rectAreaLength=g,P.hemiLength=m,P.numDirectionalShadows=M,P.numPointShadows=y,P.numSpotShadows=x,P.numSpotMaps=R,P.numLightProbes=A,n.version=nv++)}function c(l,u){let h=0,d=0,f=0,p=0,_=0;const g=u.matrixWorldInverse;for(let m=0,M=l.length;m<M;m++){const y=l[m];if(y.isDirectionalLight){const x=n.directional[h];x.direction.setFromMatrixPosition(y.matrixWorld),s.setFromMatrixPosition(y.target.matrixWorld),x.direction.sub(s),x.direction.transformDirection(g),h++}else if(y.isSpotLight){const x=n.spot[f];x.position.setFromMatrixPosition(y.matrixWorld),x.position.applyMatrix4(g),x.direction.setFromMatrixPosition(y.matrixWorld),s.setFromMatrixPosition(y.target.matrixWorld),x.direction.sub(s),x.direction.transformDirection(g),f++}else if(y.isRectAreaLight){const x=n.rectArea[p];x.position.setFromMatrixPosition(y.matrixWorld),x.position.applyMatrix4(g),o.identity(),r.copy(y.matrixWorld),r.premultiply(g),o.extractRotation(r),x.halfWidth.set(y.width*.5,0,0),x.halfHeight.set(0,y.height*.5,0),x.halfWidth.applyMatrix4(o),x.halfHeight.applyMatrix4(o),p++}else if(y.isPointLight){const x=n.point[d];x.position.setFromMatrixPosition(y.matrixWorld),x.position.applyMatrix4(g),d++}else if(y.isHemisphereLight){const x=n.hemi[_];x.direction.setFromMatrixPosition(y.matrixWorld),x.direction.transformDirection(g),_++}}}return{setup:a,setupView:c,state:n}}function th(i){const e=new sv(i),t=[],n=[];function s(u){l.camera=u,t.length=0,n.length=0}function r(u){t.push(u)}function o(u){n.push(u)}function a(){e.setup(t)}function c(u){e.setupView(t,u)}const l={lightsArray:t,shadowsArray:n,camera:null,lights:e,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:a,setupLightsView:c,pushLight:r,pushShadow:o}}function rv(i){let e=new WeakMap;function t(s,r=0){const o=e.get(s);let a;return o===void 0?(a=new th(i),e.set(s,[a])):r>=o.length?(a=new th(i),o.push(a)):a=o[r],a}function n(){e=new WeakMap}return{get:t,dispose:n}}class ov extends en{static get type(){return"MeshDepthMaterial"}constructor(e){super(),this.isMeshDepthMaterial=!0,this.depthPacking=Bm,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class av extends en{static get type(){return"MeshDistanceMaterial"}constructor(e){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}const cv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,lv=`uniform sampler2D shadow_pass;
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
}`;function uv(i,e,t){let n=new hl;const s=new Ce,r=new Ce,o=new $e,a=new ov({depthPacking:km}),c=new av,l={},u=t.maxTextureSize,h={[Gn]:kt,[kt]:Gn,[rt]:rt},d=new fi({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ce},radius:{value:4}},vertexShader:cv,fragmentShader:lv}),f=d.clone();f.defines.HORIZONTAL_PASS=1;const p=new xt;p.setAttribute("position",new ct(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new lt(p,d),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Vd;let m=this.type;this.render=function(b,A,P){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||b.length===0)return;const E=i.getRenderTarget(),v=i.getActiveCubeFace(),C=i.getActiveMipmapLevel(),F=i.state;F.setBlending(hi),F.buffers.color.setClear(1,1,1,1),F.buffers.depth.setTest(!0),F.setScissorTest(!1);const O=m!==Nn&&this.type===Nn,z=m===Nn&&this.type!==Nn;for(let X=0,k=b.length;X<k;X++){const Z=b[X],G=Z.shadow;if(G===void 0){console.warn("THREE.WebGLShadowMap:",Z,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;s.copy(G.mapSize);const te=G.getFrameExtents();if(s.multiply(te),r.copy(G.mapSize),(s.x>u||s.y>u)&&(s.x>u&&(r.x=Math.floor(u/te.x),s.x=r.x*te.x,G.mapSize.x=r.x),s.y>u&&(r.y=Math.floor(u/te.y),s.y=r.y*te.y,G.mapSize.y=r.y)),G.map===null||O===!0||z===!0){const _e=this.type!==Nn?{minFilter:wt,magFilter:wt}:{};G.map!==null&&G.map.dispose(),G.map=new Li(s.x,s.y,_e),G.map.texture.name=Z.name+".shadowMap",G.camera.updateProjectionMatrix()}i.setRenderTarget(G.map),i.clear();const le=G.getViewportCount();for(let _e=0;_e<le;_e++){const Le=G.getViewport(_e);o.set(r.x*Le.x,r.y*Le.y,r.x*Le.z,r.y*Le.w),F.viewport(o),G.updateMatrices(Z,_e),n=G.getFrustum(),x(A,P,G.camera,Z,this.type)}G.isPointLightShadow!==!0&&this.type===Nn&&M(G,P),G.needsUpdate=!1}m=this.type,g.needsUpdate=!1,i.setRenderTarget(E,v,C)};function M(b,A){const P=e.update(_);d.defines.VSM_SAMPLES!==b.blurSamples&&(d.defines.VSM_SAMPLES=b.blurSamples,f.defines.VSM_SAMPLES=b.blurSamples,d.needsUpdate=!0,f.needsUpdate=!0),b.mapPass===null&&(b.mapPass=new Li(s.x,s.y)),d.uniforms.shadow_pass.value=b.map.texture,d.uniforms.resolution.value=b.mapSize,d.uniforms.radius.value=b.radius,i.setRenderTarget(b.mapPass),i.clear(),i.renderBufferDirect(A,null,P,d,_,null),f.uniforms.shadow_pass.value=b.mapPass.texture,f.uniforms.resolution.value=b.mapSize,f.uniforms.radius.value=b.radius,i.setRenderTarget(b.map),i.clear(),i.renderBufferDirect(A,null,P,f,_,null)}function y(b,A,P,E){let v=null;const C=P.isPointLight===!0?b.customDistanceMaterial:b.customDepthMaterial;if(C!==void 0)v=C;else if(v=P.isPointLight===!0?c:a,i.localClippingEnabled&&A.clipShadows===!0&&Array.isArray(A.clippingPlanes)&&A.clippingPlanes.length!==0||A.displacementMap&&A.displacementScale!==0||A.alphaMap&&A.alphaTest>0||A.map&&A.alphaTest>0){const F=v.uuid,O=A.uuid;let z=l[F];z===void 0&&(z={},l[F]=z);let X=z[O];X===void 0&&(X=v.clone(),z[O]=X,A.addEventListener("dispose",R)),v=X}if(v.visible=A.visible,v.wireframe=A.wireframe,E===Nn?v.side=A.shadowSide!==null?A.shadowSide:A.side:v.side=A.shadowSide!==null?A.shadowSide:h[A.side],v.alphaMap=A.alphaMap,v.alphaTest=A.alphaTest,v.map=A.map,v.clipShadows=A.clipShadows,v.clippingPlanes=A.clippingPlanes,v.clipIntersection=A.clipIntersection,v.displacementMap=A.displacementMap,v.displacementScale=A.displacementScale,v.displacementBias=A.displacementBias,v.wireframeLinewidth=A.wireframeLinewidth,v.linewidth=A.linewidth,P.isPointLight===!0&&v.isMeshDistanceMaterial===!0){const F=i.properties.get(v);F.light=P}return v}function x(b,A,P,E,v){if(b.visible===!1)return;if(b.layers.test(A.layers)&&(b.isMesh||b.isLine||b.isPoints)&&(b.castShadow||b.receiveShadow&&v===Nn)&&(!b.frustumCulled||n.intersectsObject(b))){b.modelViewMatrix.multiplyMatrices(P.matrixWorldInverse,b.matrixWorld);const O=e.update(b),z=b.material;if(Array.isArray(z)){const X=O.groups;for(let k=0,Z=X.length;k<Z;k++){const G=X[k],te=z[G.materialIndex];if(te&&te.visible){const le=y(b,te,E,v);b.onBeforeShadow(i,b,A,P,O,le,G),i.renderBufferDirect(P,null,O,le,b,G),b.onAfterShadow(i,b,A,P,O,le,G)}}}else if(z.visible){const X=y(b,z,E,v);b.onBeforeShadow(i,b,A,P,O,X,null),i.renderBufferDirect(P,null,O,X,b,null),b.onAfterShadow(i,b,A,P,O,X,null)}}const F=b.children;for(let O=0,z=F.length;O<z;O++)x(F[O],A,P,E,v)}function R(b){b.target.removeEventListener("dispose",R);for(const P in l){const E=l[P],v=b.target.uuid;v in E&&(E[v].dispose(),delete E[v])}}}const hv={[ja]:Ja,[Qa]:nc,[ec]:ic,[ds]:tc,[Ja]:ja,[nc]:Qa,[ic]:ec,[tc]:ds};function dv(i,e){function t(){let L=!1;const se=new $e;let W=null;const $=new $e(0,0,0,0);return{setMask:function(ce){W!==ce&&!L&&(i.colorMask(ce,ce,ce,ce),W=ce)},setLocked:function(ce){L=ce},setClear:function(ce,oe,De,gt,Rt){Rt===!0&&(ce*=gt,oe*=gt,De*=gt),se.set(ce,oe,De,gt),$.equals(se)===!1&&(i.clearColor(ce,oe,De,gt),$.copy(se))},reset:function(){L=!1,W=null,$.set(-1,0,0,0)}}}function n(){let L=!1,se=!1,W=null,$=null,ce=null;return{setReversed:function(oe){if(se!==oe){const De=e.get("EXT_clip_control");se?De.clipControlEXT(De.LOWER_LEFT_EXT,De.ZERO_TO_ONE_EXT):De.clipControlEXT(De.LOWER_LEFT_EXT,De.NEGATIVE_ONE_TO_ONE_EXT);const gt=ce;ce=null,this.setClear(gt)}se=oe},getReversed:function(){return se},setTest:function(oe){oe?ie(i.DEPTH_TEST):Ee(i.DEPTH_TEST)},setMask:function(oe){W!==oe&&!L&&(i.depthMask(oe),W=oe)},setFunc:function(oe){if(se&&(oe=hv[oe]),$!==oe){switch(oe){case ja:i.depthFunc(i.NEVER);break;case Ja:i.depthFunc(i.ALWAYS);break;case Qa:i.depthFunc(i.LESS);break;case ds:i.depthFunc(i.LEQUAL);break;case ec:i.depthFunc(i.EQUAL);break;case tc:i.depthFunc(i.GEQUAL);break;case nc:i.depthFunc(i.GREATER);break;case ic:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}$=oe}},setLocked:function(oe){L=oe},setClear:function(oe){ce!==oe&&(se&&(oe=1-oe),i.clearDepth(oe),ce=oe)},reset:function(){L=!1,W=null,$=null,ce=null,se=!1}}}function s(){let L=!1,se=null,W=null,$=null,ce=null,oe=null,De=null,gt=null,Rt=null;return{setTest:function(Je){L||(Je?ie(i.STENCIL_TEST):Ee(i.STENCIL_TEST))},setMask:function(Je){se!==Je&&!L&&(i.stencilMask(Je),se=Je)},setFunc:function(Je,nn,An){(W!==Je||$!==nn||ce!==An)&&(i.stencilFunc(Je,nn,An),W=Je,$=nn,ce=An)},setOp:function(Je,nn,An){(oe!==Je||De!==nn||gt!==An)&&(i.stencilOp(Je,nn,An),oe=Je,De=nn,gt=An)},setLocked:function(Je){L=Je},setClear:function(Je){Rt!==Je&&(i.clearStencil(Je),Rt=Je)},reset:function(){L=!1,se=null,W=null,$=null,ce=null,oe=null,De=null,gt=null,Rt=null}}}const r=new t,o=new n,a=new s,c=new WeakMap,l=new WeakMap;let u={},h={},d=new WeakMap,f=[],p=null,_=!1,g=null,m=null,M=null,y=null,x=null,R=null,b=null,A=new ve(0,0,0),P=0,E=!1,v=null,C=null,F=null,O=null,z=null;const X=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let k=!1,Z=0;const G=i.getParameter(i.VERSION);G.indexOf("WebGL")!==-1?(Z=parseFloat(/^WebGL (\d)/.exec(G)[1]),k=Z>=1):G.indexOf("OpenGL ES")!==-1&&(Z=parseFloat(/^OpenGL ES (\d)/.exec(G)[1]),k=Z>=2);let te=null,le={};const _e=i.getParameter(i.SCISSOR_BOX),Le=i.getParameter(i.VIEWPORT),Ve=new $e().fromArray(_e),Y=new $e().fromArray(Le);function Q(L,se,W,$){const ce=new Uint8Array(4),oe=i.createTexture();i.bindTexture(L,oe),i.texParameteri(L,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(L,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let De=0;De<W;De++)L===i.TEXTURE_3D||L===i.TEXTURE_2D_ARRAY?i.texImage3D(se,0,i.RGBA,1,1,$,0,i.RGBA,i.UNSIGNED_BYTE,ce):i.texImage2D(se+De,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ce);return oe}const fe={};fe[i.TEXTURE_2D]=Q(i.TEXTURE_2D,i.TEXTURE_2D,1),fe[i.TEXTURE_CUBE_MAP]=Q(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),fe[i.TEXTURE_2D_ARRAY]=Q(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),fe[i.TEXTURE_3D]=Q(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),ie(i.DEPTH_TEST),o.setFunc(ds),We(!1),Xe(tu),ie(i.CULL_FACE),U(hi);function ie(L){u[L]!==!0&&(i.enable(L),u[L]=!0)}function Ee(L){u[L]!==!1&&(i.disable(L),u[L]=!1)}function Pe(L,se){return h[L]!==se?(i.bindFramebuffer(L,se),h[L]=se,L===i.DRAW_FRAMEBUFFER&&(h[i.FRAMEBUFFER]=se),L===i.FRAMEBUFFER&&(h[i.DRAW_FRAMEBUFFER]=se),!0):!1}function Be(L,se){let W=f,$=!1;if(L){W=d.get(se),W===void 0&&(W=[],d.set(se,W));const ce=L.textures;if(W.length!==ce.length||W[0]!==i.COLOR_ATTACHMENT0){for(let oe=0,De=ce.length;oe<De;oe++)W[oe]=i.COLOR_ATTACHMENT0+oe;W.length=ce.length,$=!0}}else W[0]!==i.BACK&&(W[0]=i.BACK,$=!0);$&&i.drawBuffers(W)}function ke(L){return p!==L?(i.useProgram(L),p=L,!0):!1}const ze={[Ci]:i.FUNC_ADD,[lm]:i.FUNC_SUBTRACT,[um]:i.FUNC_REVERSE_SUBTRACT};ze[hm]=i.MIN,ze[dm]=i.MAX;const _t={[fm]:i.ZERO,[pm]:i.ONE,[mm]:i.SRC_COLOR,[$a]:i.SRC_ALPHA,[ym]:i.SRC_ALPHA_SATURATE,[Mm]:i.DST_COLOR,[_m]:i.DST_ALPHA,[gm]:i.ONE_MINUS_SRC_COLOR,[Za]:i.ONE_MINUS_SRC_ALPHA,[vm]:i.ONE_MINUS_DST_COLOR,[xm]:i.ONE_MINUS_DST_ALPHA,[Sm]:i.CONSTANT_COLOR,[Em]:i.ONE_MINUS_CONSTANT_COLOR,[Tm]:i.CONSTANT_ALPHA,[bm]:i.ONE_MINUS_CONSTANT_ALPHA};function U(L,se,W,$,ce,oe,De,gt,Rt,Je){if(L===hi){_===!0&&(Ee(i.BLEND),_=!1);return}if(_===!1&&(ie(i.BLEND),_=!0),L!==cm){if(L!==g||Je!==E){if((m!==Ci||x!==Ci)&&(i.blendEquation(i.FUNC_ADD),m=Ci,x=Ci),Je)switch(L){case cs:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case nu:i.blendFunc(i.ONE,i.ONE);break;case iu:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case su:i.blendFuncSeparate(i.ZERO,i.SRC_COLOR,i.ZERO,i.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}else switch(L){case cs:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case nu:i.blendFunc(i.SRC_ALPHA,i.ONE);break;case iu:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case su:i.blendFunc(i.ZERO,i.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}M=null,y=null,R=null,b=null,A.set(0,0,0),P=0,g=L,E=Je}return}ce=ce||se,oe=oe||W,De=De||$,(se!==m||ce!==x)&&(i.blendEquationSeparate(ze[se],ze[ce]),m=se,x=ce),(W!==M||$!==y||oe!==R||De!==b)&&(i.blendFuncSeparate(_t[W],_t[$],_t[oe],_t[De]),M=W,y=$,R=oe,b=De),(gt.equals(A)===!1||Rt!==P)&&(i.blendColor(gt.r,gt.g,gt.b,Rt),A.copy(gt),P=Rt),g=L,E=!1}function qt(L,se){L.side===rt?Ee(i.CULL_FACE):ie(i.CULL_FACE);let W=L.side===kt;se&&(W=!W),We(W),L.blending===cs&&L.transparent===!1?U(hi):U(L.blending,L.blendEquation,L.blendSrc,L.blendDst,L.blendEquationAlpha,L.blendSrcAlpha,L.blendDstAlpha,L.blendColor,L.blendAlpha,L.premultipliedAlpha),o.setFunc(L.depthFunc),o.setTest(L.depthTest),o.setMask(L.depthWrite),r.setMask(L.colorWrite);const $=L.stencilWrite;a.setTest($),$&&(a.setMask(L.stencilWriteMask),a.setFunc(L.stencilFunc,L.stencilRef,L.stencilFuncMask),a.setOp(L.stencilFail,L.stencilZFail,L.stencilZPass)),ht(L.polygonOffset,L.polygonOffsetFactor,L.polygonOffsetUnits),L.alphaToCoverage===!0?ie(i.SAMPLE_ALPHA_TO_COVERAGE):Ee(i.SAMPLE_ALPHA_TO_COVERAGE)}function We(L){v!==L&&(L?i.frontFace(i.CW):i.frontFace(i.CCW),v=L)}function Xe(L){L!==rm?(ie(i.CULL_FACE),L!==C&&(L===tu?i.cullFace(i.BACK):L===om?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Ee(i.CULL_FACE),C=L}function Te(L){L!==F&&(k&&i.lineWidth(L),F=L)}function ht(L,se,W){L?(ie(i.POLYGON_OFFSET_FILL),(O!==se||z!==W)&&(i.polygonOffset(se,W),O=se,z=W)):Ee(i.POLYGON_OFFSET_FILL)}function Se(L){L?ie(i.SCISSOR_TEST):Ee(i.SCISSOR_TEST)}function w(L){L===void 0&&(L=i.TEXTURE0+X-1),te!==L&&(i.activeTexture(L),te=L)}function S(L,se,W){W===void 0&&(te===null?W=i.TEXTURE0+X-1:W=te);let $=le[W];$===void 0&&($={type:void 0,texture:void 0},le[W]=$),($.type!==L||$.texture!==se)&&(te!==W&&(i.activeTexture(W),te=W),i.bindTexture(L,se||fe[L]),$.type=L,$.texture=se)}function B(){const L=le[te];L!==void 0&&L.type!==void 0&&(i.bindTexture(L.type,null),L.type=void 0,L.texture=void 0)}function K(){try{i.compressedTexImage2D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function j(){try{i.compressedTexImage3D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function q(){try{i.texSubImage2D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function xe(){try{i.texSubImage3D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function re(){try{i.compressedTexSubImage2D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function ue(){try{i.compressedTexSubImage3D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function qe(){try{i.texStorage2D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function J(){try{i.texStorage3D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function he(){try{i.texImage2D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function be(){try{i.texImage3D.apply(i,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Re(L){Ve.equals(L)===!1&&(i.scissor(L.x,L.y,L.z,L.w),Ve.copy(L))}function de(L){Y.equals(L)===!1&&(i.viewport(L.x,L.y,L.z,L.w),Y.copy(L))}function Ye(L,se){let W=l.get(se);W===void 0&&(W=new WeakMap,l.set(se,W));let $=W.get(L);$===void 0&&($=i.getUniformBlockIndex(se,L.name),W.set(L,$))}function Oe(L,se){const $=l.get(se).get(L);c.get(se)!==$&&(i.uniformBlockBinding(se,$,L.__bindingPointIndex),c.set(se,$))}function ot(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),u={},te=null,le={},h={},d=new WeakMap,f=[],p=null,_=!1,g=null,m=null,M=null,y=null,x=null,R=null,b=null,A=new ve(0,0,0),P=0,E=!1,v=null,C=null,F=null,O=null,z=null,Ve.set(0,0,i.canvas.width,i.canvas.height),Y.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:ie,disable:Ee,bindFramebuffer:Pe,drawBuffers:Be,useProgram:ke,setBlending:U,setMaterial:qt,setFlipSided:We,setCullFace:Xe,setLineWidth:Te,setPolygonOffset:ht,setScissorTest:Se,activeTexture:w,bindTexture:S,unbindTexture:B,compressedTexImage2D:K,compressedTexImage3D:j,texImage2D:he,texImage3D:be,updateUBOMapping:Ye,uniformBlockBinding:Oe,texStorage2D:qe,texStorage3D:J,texSubImage2D:q,texSubImage3D:xe,compressedTexSubImage2D:re,compressedTexSubImage3D:ue,scissor:Re,viewport:de,reset:ot}}function nh(i,e,t,n){const s=fv(n);switch(t){case Kd:return i*e;case Zd:return i*e;case jd:return i*e*2;case sl:return i*e/s.components*s.byteLength;case rl:return i*e/s.components*s.byteLength;case Jd:return i*e*2/s.components*s.byteLength;case ol:return i*e*2/s.components*s.byteLength;case $d:return i*e*3/s.components*s.byteLength;case Qt:return i*e*4/s.components*s.byteLength;case al:return i*e*4/s.components*s.byteLength;case mo:case go:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case _o:case xo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case ac:case lc:return Math.max(i,16)*Math.max(e,8)/4;case oc:case cc:return Math.max(i,8)*Math.max(e,8)/2;case uc:case hc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case dc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case fc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case pc:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case mc:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case gc:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case _c:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case xc:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case Mc:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case vc:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case yc:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case Sc:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case Ec:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case Tc:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case bc:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case Ac:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case Mo:case wc:case Rc:return Math.ceil(i/4)*Math.ceil(e/4)*16;case Qd:case Cc:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Pc:case Ic:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function fv(i){switch(i){case Wn:case Xd:return{byteLength:1,components:1};case dr:case Yd:case yr:return{byteLength:2,components:1};case nl:case il:return{byteLength:2,components:4};case Ii:case tl:case un:return{byteLength:4,components:1};case qd:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}function pv(i,e,t,n,s,r,o){const a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Ce,u=new WeakMap;let h;const d=new WeakMap;let f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(w,S){return f?new OffscreenCanvas(w,S):mr("canvas")}function _(w,S,B){let K=1;const j=Se(w);if((j.width>B||j.height>B)&&(K=B/Math.max(j.width,j.height)),K<1)if(typeof HTMLImageElement<"u"&&w instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&w instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&w instanceof ImageBitmap||typeof VideoFrame<"u"&&w instanceof VideoFrame){const q=Math.floor(K*j.width),xe=Math.floor(K*j.height);h===void 0&&(h=p(q,xe));const re=S?p(q,xe):h;return re.width=q,re.height=xe,re.getContext("2d").drawImage(w,0,0,q,xe),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+j.width+"x"+j.height+") to ("+q+"x"+xe+")."),re}else return"data"in w&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+j.width+"x"+j.height+")."),w;return w}function g(w){return w.generateMipmaps}function m(w){i.generateMipmap(w)}function M(w){return w.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:w.isWebGL3DRenderTarget?i.TEXTURE_3D:w.isWebGLArrayRenderTarget||w.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function y(w,S,B,K,j=!1){if(w!==null){if(i[w]!==void 0)return i[w];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+w+"'")}let q=S;if(S===i.RED&&(B===i.FLOAT&&(q=i.R32F),B===i.HALF_FLOAT&&(q=i.R16F),B===i.UNSIGNED_BYTE&&(q=i.R8)),S===i.RED_INTEGER&&(B===i.UNSIGNED_BYTE&&(q=i.R8UI),B===i.UNSIGNED_SHORT&&(q=i.R16UI),B===i.UNSIGNED_INT&&(q=i.R32UI),B===i.BYTE&&(q=i.R8I),B===i.SHORT&&(q=i.R16I),B===i.INT&&(q=i.R32I)),S===i.RG&&(B===i.FLOAT&&(q=i.RG32F),B===i.HALF_FLOAT&&(q=i.RG16F),B===i.UNSIGNED_BYTE&&(q=i.RG8)),S===i.RG_INTEGER&&(B===i.UNSIGNED_BYTE&&(q=i.RG8UI),B===i.UNSIGNED_SHORT&&(q=i.RG16UI),B===i.UNSIGNED_INT&&(q=i.RG32UI),B===i.BYTE&&(q=i.RG8I),B===i.SHORT&&(q=i.RG16I),B===i.INT&&(q=i.RG32I)),S===i.RGB_INTEGER&&(B===i.UNSIGNED_BYTE&&(q=i.RGB8UI),B===i.UNSIGNED_SHORT&&(q=i.RGB16UI),B===i.UNSIGNED_INT&&(q=i.RGB32UI),B===i.BYTE&&(q=i.RGB8I),B===i.SHORT&&(q=i.RGB16I),B===i.INT&&(q=i.RGB32I)),S===i.RGBA_INTEGER&&(B===i.UNSIGNED_BYTE&&(q=i.RGBA8UI),B===i.UNSIGNED_SHORT&&(q=i.RGBA16UI),B===i.UNSIGNED_INT&&(q=i.RGBA32UI),B===i.BYTE&&(q=i.RGBA8I),B===i.SHORT&&(q=i.RGBA16I),B===i.INT&&(q=i.RGBA32I)),S===i.RGB&&B===i.UNSIGNED_INT_5_9_9_9_REV&&(q=i.RGB9_E5),S===i.RGBA){const xe=j?ko:Ge.getTransfer(K);B===i.FLOAT&&(q=i.RGBA32F),B===i.HALF_FLOAT&&(q=i.RGBA16F),B===i.UNSIGNED_BYTE&&(q=xe===tt?i.SRGB8_ALPHA8:i.RGBA8),B===i.UNSIGNED_SHORT_4_4_4_4&&(q=i.RGBA4),B===i.UNSIGNED_SHORT_5_5_5_1&&(q=i.RGB5_A1)}return(q===i.R16F||q===i.R32F||q===i.RG16F||q===i.RG32F||q===i.RGBA16F||q===i.RGBA32F)&&e.get("EXT_color_buffer_float"),q}function x(w,S){let B;return w?S===null||S===Ii||S===ms?B=i.DEPTH24_STENCIL8:S===un?B=i.DEPTH32F_STENCIL8:S===dr&&(B=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):S===null||S===Ii||S===ms?B=i.DEPTH_COMPONENT24:S===un?B=i.DEPTH_COMPONENT32F:S===dr&&(B=i.DEPTH_COMPONENT16),B}function R(w,S){return g(w)===!0||w.isFramebufferTexture&&w.minFilter!==wt&&w.minFilter!==Xt?Math.log2(Math.max(S.width,S.height))+1:w.mipmaps!==void 0&&w.mipmaps.length>0?w.mipmaps.length:w.isCompressedTexture&&Array.isArray(w.image)?S.mipmaps.length:1}function b(w){const S=w.target;S.removeEventListener("dispose",b),P(S),S.isVideoTexture&&u.delete(S)}function A(w){const S=w.target;S.removeEventListener("dispose",A),v(S)}function P(w){const S=n.get(w);if(S.__webglInit===void 0)return;const B=w.source,K=d.get(B);if(K){const j=K[S.__cacheKey];j.usedTimes--,j.usedTimes===0&&E(w),Object.keys(K).length===0&&d.delete(B)}n.remove(w)}function E(w){const S=n.get(w);i.deleteTexture(S.__webglTexture);const B=w.source,K=d.get(B);delete K[S.__cacheKey],o.memory.textures--}function v(w){const S=n.get(w);if(w.depthTexture&&(w.depthTexture.dispose(),n.remove(w.depthTexture)),w.isWebGLCubeRenderTarget)for(let K=0;K<6;K++){if(Array.isArray(S.__webglFramebuffer[K]))for(let j=0;j<S.__webglFramebuffer[K].length;j++)i.deleteFramebuffer(S.__webglFramebuffer[K][j]);else i.deleteFramebuffer(S.__webglFramebuffer[K]);S.__webglDepthbuffer&&i.deleteRenderbuffer(S.__webglDepthbuffer[K])}else{if(Array.isArray(S.__webglFramebuffer))for(let K=0;K<S.__webglFramebuffer.length;K++)i.deleteFramebuffer(S.__webglFramebuffer[K]);else i.deleteFramebuffer(S.__webglFramebuffer);if(S.__webglDepthbuffer&&i.deleteRenderbuffer(S.__webglDepthbuffer),S.__webglMultisampledFramebuffer&&i.deleteFramebuffer(S.__webglMultisampledFramebuffer),S.__webglColorRenderbuffer)for(let K=0;K<S.__webglColorRenderbuffer.length;K++)S.__webglColorRenderbuffer[K]&&i.deleteRenderbuffer(S.__webglColorRenderbuffer[K]);S.__webglDepthRenderbuffer&&i.deleteRenderbuffer(S.__webglDepthRenderbuffer)}const B=w.textures;for(let K=0,j=B.length;K<j;K++){const q=n.get(B[K]);q.__webglTexture&&(i.deleteTexture(q.__webglTexture),o.memory.textures--),n.remove(B[K])}n.remove(w)}let C=0;function F(){C=0}function O(){const w=C;return w>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+w+" texture units while this GPU supports only "+s.maxTextures),C+=1,w}function z(w){const S=[];return S.push(w.wrapS),S.push(w.wrapT),S.push(w.wrapR||0),S.push(w.magFilter),S.push(w.minFilter),S.push(w.anisotropy),S.push(w.internalFormat),S.push(w.format),S.push(w.type),S.push(w.generateMipmaps),S.push(w.premultiplyAlpha),S.push(w.flipY),S.push(w.unpackAlignment),S.push(w.colorSpace),S.join()}function X(w,S){const B=n.get(w);if(w.isVideoTexture&&Te(w),w.isRenderTargetTexture===!1&&w.version>0&&B.__version!==w.version){const K=w.image;if(K===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(K.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Y(B,w,S);return}}t.bindTexture(i.TEXTURE_2D,B.__webglTexture,i.TEXTURE0+S)}function k(w,S){const B=n.get(w);if(w.version>0&&B.__version!==w.version){Y(B,w,S);return}t.bindTexture(i.TEXTURE_2D_ARRAY,B.__webglTexture,i.TEXTURE0+S)}function Z(w,S){const B=n.get(w);if(w.version>0&&B.__version!==w.version){Y(B,w,S);return}t.bindTexture(i.TEXTURE_3D,B.__webglTexture,i.TEXTURE0+S)}function G(w,S){const B=n.get(w);if(w.version>0&&B.__version!==w.version){Q(B,w,S);return}t.bindTexture(i.TEXTURE_CUBE_MAP,B.__webglTexture,i.TEXTURE0+S)}const te={[vn]:i.REPEAT,[ai]:i.CLAMP_TO_EDGE,[Eo]:i.MIRRORED_REPEAT},le={[wt]:i.NEAREST,[Wd]:i.NEAREST_MIPMAP_NEAREST,[tr]:i.NEAREST_MIPMAP_LINEAR,[Xt]:i.LINEAR,[po]:i.LINEAR_MIPMAP_NEAREST,[Fn]:i.LINEAR_MIPMAP_LINEAR},_e={[Gm]:i.NEVER,[$m]:i.ALWAYS,[Wm]:i.LESS,[tf]:i.LEQUAL,[Xm]:i.EQUAL,[Km]:i.GEQUAL,[Ym]:i.GREATER,[qm]:i.NOTEQUAL};function Le(w,S){if(S.type===un&&e.has("OES_texture_float_linear")===!1&&(S.magFilter===Xt||S.magFilter===po||S.magFilter===tr||S.magFilter===Fn||S.minFilter===Xt||S.minFilter===po||S.minFilter===tr||S.minFilter===Fn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(w,i.TEXTURE_WRAP_S,te[S.wrapS]),i.texParameteri(w,i.TEXTURE_WRAP_T,te[S.wrapT]),(w===i.TEXTURE_3D||w===i.TEXTURE_2D_ARRAY)&&i.texParameteri(w,i.TEXTURE_WRAP_R,te[S.wrapR]),i.texParameteri(w,i.TEXTURE_MAG_FILTER,le[S.magFilter]),i.texParameteri(w,i.TEXTURE_MIN_FILTER,le[S.minFilter]),S.compareFunction&&(i.texParameteri(w,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(w,i.TEXTURE_COMPARE_FUNC,_e[S.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(S.magFilter===wt||S.minFilter!==tr&&S.minFilter!==Fn||S.type===un&&e.has("OES_texture_float_linear")===!1)return;if(S.anisotropy>1||n.get(S).__currentAnisotropy){const B=e.get("EXT_texture_filter_anisotropic");i.texParameterf(w,B.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(S.anisotropy,s.getMaxAnisotropy())),n.get(S).__currentAnisotropy=S.anisotropy}}}function Ve(w,S){let B=!1;w.__webglInit===void 0&&(w.__webglInit=!0,S.addEventListener("dispose",b));const K=S.source;let j=d.get(K);j===void 0&&(j={},d.set(K,j));const q=z(S);if(q!==w.__cacheKey){j[q]===void 0&&(j[q]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,B=!0),j[q].usedTimes++;const xe=j[w.__cacheKey];xe!==void 0&&(j[w.__cacheKey].usedTimes--,xe.usedTimes===0&&E(S)),w.__cacheKey=q,w.__webglTexture=j[q].texture}return B}function Y(w,S,B){let K=i.TEXTURE_2D;(S.isDataArrayTexture||S.isCompressedArrayTexture)&&(K=i.TEXTURE_2D_ARRAY),S.isData3DTexture&&(K=i.TEXTURE_3D);const j=Ve(w,S),q=S.source;t.bindTexture(K,w.__webglTexture,i.TEXTURE0+B);const xe=n.get(q);if(q.version!==xe.__version||j===!0){t.activeTexture(i.TEXTURE0+B);const re=Ge.getPrimaries(Ge.workingColorSpace),ue=S.colorSpace===oi?null:Ge.getPrimaries(S.colorSpace),qe=S.colorSpace===oi||re===ue?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,S.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,S.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,S.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,qe);let J=_(S.image,!1,s.maxTextureSize);J=ht(S,J);const he=r.convert(S.format,S.colorSpace),be=r.convert(S.type);let Re=y(S.internalFormat,he,be,S.colorSpace,S.isVideoTexture);Le(K,S);let de;const Ye=S.mipmaps,Oe=S.isVideoTexture!==!0,ot=xe.__version===void 0||j===!0,L=q.dataReady,se=R(S,J);if(S.isDepthTexture)Re=x(S.format===gs,S.type),ot&&(Oe?t.texStorage2D(i.TEXTURE_2D,1,Re,J.width,J.height):t.texImage2D(i.TEXTURE_2D,0,Re,J.width,J.height,0,he,be,null));else if(S.isDataTexture)if(Ye.length>0){Oe&&ot&&t.texStorage2D(i.TEXTURE_2D,se,Re,Ye[0].width,Ye[0].height);for(let W=0,$=Ye.length;W<$;W++)de=Ye[W],Oe?L&&t.texSubImage2D(i.TEXTURE_2D,W,0,0,de.width,de.height,he,be,de.data):t.texImage2D(i.TEXTURE_2D,W,Re,de.width,de.height,0,he,be,de.data);S.generateMipmaps=!1}else Oe?(ot&&t.texStorage2D(i.TEXTURE_2D,se,Re,J.width,J.height),L&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,J.width,J.height,he,be,J.data)):t.texImage2D(i.TEXTURE_2D,0,Re,J.width,J.height,0,he,be,J.data);else if(S.isCompressedTexture)if(S.isCompressedArrayTexture){Oe&&ot&&t.texStorage3D(i.TEXTURE_2D_ARRAY,se,Re,Ye[0].width,Ye[0].height,J.depth);for(let W=0,$=Ye.length;W<$;W++)if(de=Ye[W],S.format!==Qt)if(he!==null)if(Oe){if(L)if(S.layerUpdates.size>0){const ce=nh(de.width,de.height,S.format,S.type);for(const oe of S.layerUpdates){const De=de.data.subarray(oe*ce/de.data.BYTES_PER_ELEMENT,(oe+1)*ce/de.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,W,0,0,oe,de.width,de.height,1,he,De)}S.clearLayerUpdates()}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,W,0,0,0,de.width,de.height,J.depth,he,de.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,W,Re,de.width,de.height,J.depth,0,de.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Oe?L&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,W,0,0,0,de.width,de.height,J.depth,he,be,de.data):t.texImage3D(i.TEXTURE_2D_ARRAY,W,Re,de.width,de.height,J.depth,0,he,be,de.data)}else{Oe&&ot&&t.texStorage2D(i.TEXTURE_2D,se,Re,Ye[0].width,Ye[0].height);for(let W=0,$=Ye.length;W<$;W++)de=Ye[W],S.format!==Qt?he!==null?Oe?L&&t.compressedTexSubImage2D(i.TEXTURE_2D,W,0,0,de.width,de.height,he,de.data):t.compressedTexImage2D(i.TEXTURE_2D,W,Re,de.width,de.height,0,de.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Oe?L&&t.texSubImage2D(i.TEXTURE_2D,W,0,0,de.width,de.height,he,be,de.data):t.texImage2D(i.TEXTURE_2D,W,Re,de.width,de.height,0,he,be,de.data)}else if(S.isDataArrayTexture)if(Oe){if(ot&&t.texStorage3D(i.TEXTURE_2D_ARRAY,se,Re,J.width,J.height,J.depth),L)if(S.layerUpdates.size>0){const W=nh(J.width,J.height,S.format,S.type);for(const $ of S.layerUpdates){const ce=J.data.subarray($*W/J.data.BYTES_PER_ELEMENT,($+1)*W/J.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,$,J.width,J.height,1,he,be,ce)}S.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,J.width,J.height,J.depth,he,be,J.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,Re,J.width,J.height,J.depth,0,he,be,J.data);else if(S.isData3DTexture)Oe?(ot&&t.texStorage3D(i.TEXTURE_3D,se,Re,J.width,J.height,J.depth),L&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,J.width,J.height,J.depth,he,be,J.data)):t.texImage3D(i.TEXTURE_3D,0,Re,J.width,J.height,J.depth,0,he,be,J.data);else if(S.isFramebufferTexture){if(ot)if(Oe)t.texStorage2D(i.TEXTURE_2D,se,Re,J.width,J.height);else{let W=J.width,$=J.height;for(let ce=0;ce<se;ce++)t.texImage2D(i.TEXTURE_2D,ce,Re,W,$,0,he,be,null),W>>=1,$>>=1}}else if(Ye.length>0){if(Oe&&ot){const W=Se(Ye[0]);t.texStorage2D(i.TEXTURE_2D,se,Re,W.width,W.height)}for(let W=0,$=Ye.length;W<$;W++)de=Ye[W],Oe?L&&t.texSubImage2D(i.TEXTURE_2D,W,0,0,he,be,de):t.texImage2D(i.TEXTURE_2D,W,Re,he,be,de);S.generateMipmaps=!1}else if(Oe){if(ot){const W=Se(J);t.texStorage2D(i.TEXTURE_2D,se,Re,W.width,W.height)}L&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,he,be,J)}else t.texImage2D(i.TEXTURE_2D,0,Re,he,be,J);g(S)&&m(K),xe.__version=q.version,S.onUpdate&&S.onUpdate(S)}w.__version=S.version}function Q(w,S,B){if(S.image.length!==6)return;const K=Ve(w,S),j=S.source;t.bindTexture(i.TEXTURE_CUBE_MAP,w.__webglTexture,i.TEXTURE0+B);const q=n.get(j);if(j.version!==q.__version||K===!0){t.activeTexture(i.TEXTURE0+B);const xe=Ge.getPrimaries(Ge.workingColorSpace),re=S.colorSpace===oi?null:Ge.getPrimaries(S.colorSpace),ue=S.colorSpace===oi||xe===re?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,S.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,S.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,S.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,ue);const qe=S.isCompressedTexture||S.image[0].isCompressedTexture,J=S.image[0]&&S.image[0].isDataTexture,he=[];for(let $=0;$<6;$++)!qe&&!J?he[$]=_(S.image[$],!0,s.maxCubemapSize):he[$]=J?S.image[$].image:S.image[$],he[$]=ht(S,he[$]);const be=he[0],Re=r.convert(S.format,S.colorSpace),de=r.convert(S.type),Ye=y(S.internalFormat,Re,de,S.colorSpace),Oe=S.isVideoTexture!==!0,ot=q.__version===void 0||K===!0,L=j.dataReady;let se=R(S,be);Le(i.TEXTURE_CUBE_MAP,S);let W;if(qe){Oe&&ot&&t.texStorage2D(i.TEXTURE_CUBE_MAP,se,Ye,be.width,be.height);for(let $=0;$<6;$++){W=he[$].mipmaps;for(let ce=0;ce<W.length;ce++){const oe=W[ce];S.format!==Qt?Re!==null?Oe?L&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,ce,0,0,oe.width,oe.height,Re,oe.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,ce,Ye,oe.width,oe.height,0,oe.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Oe?L&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,ce,0,0,oe.width,oe.height,Re,de,oe.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,ce,Ye,oe.width,oe.height,0,Re,de,oe.data)}}}else{if(W=S.mipmaps,Oe&&ot){W.length>0&&se++;const $=Se(he[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,se,Ye,$.width,$.height)}for(let $=0;$<6;$++)if(J){Oe?L&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,0,0,he[$].width,he[$].height,Re,de,he[$].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,Ye,he[$].width,he[$].height,0,Re,de,he[$].data);for(let ce=0;ce<W.length;ce++){const De=W[ce].image[$].image;Oe?L&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,ce+1,0,0,De.width,De.height,Re,de,De.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,ce+1,Ye,De.width,De.height,0,Re,de,De.data)}}else{Oe?L&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,0,0,Re,de,he[$]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,Ye,Re,de,he[$]);for(let ce=0;ce<W.length;ce++){const oe=W[ce];Oe?L&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,ce+1,0,0,Re,de,oe.image[$]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,ce+1,Ye,Re,de,oe.image[$])}}}g(S)&&m(i.TEXTURE_CUBE_MAP),q.__version=j.version,S.onUpdate&&S.onUpdate(S)}w.__version=S.version}function fe(w,S,B,K,j,q){const xe=r.convert(B.format,B.colorSpace),re=r.convert(B.type),ue=y(B.internalFormat,xe,re,B.colorSpace),qe=n.get(S),J=n.get(B);if(J.__renderTarget=S,!qe.__hasExternalTextures){const he=Math.max(1,S.width>>q),be=Math.max(1,S.height>>q);j===i.TEXTURE_3D||j===i.TEXTURE_2D_ARRAY?t.texImage3D(j,q,ue,he,be,S.depth,0,xe,re,null):t.texImage2D(j,q,ue,he,be,0,xe,re,null)}t.bindFramebuffer(i.FRAMEBUFFER,w),Xe(S)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,K,j,J.__webglTexture,0,We(S)):(j===i.TEXTURE_2D||j>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&j<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,K,j,J.__webglTexture,q),t.bindFramebuffer(i.FRAMEBUFFER,null)}function ie(w,S,B){if(i.bindRenderbuffer(i.RENDERBUFFER,w),S.depthBuffer){const K=S.depthTexture,j=K&&K.isDepthTexture?K.type:null,q=x(S.stencilBuffer,j),xe=S.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,re=We(S);Xe(S)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,re,q,S.width,S.height):B?i.renderbufferStorageMultisample(i.RENDERBUFFER,re,q,S.width,S.height):i.renderbufferStorage(i.RENDERBUFFER,q,S.width,S.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,xe,i.RENDERBUFFER,w)}else{const K=S.textures;for(let j=0;j<K.length;j++){const q=K[j],xe=r.convert(q.format,q.colorSpace),re=r.convert(q.type),ue=y(q.internalFormat,xe,re,q.colorSpace),qe=We(S);B&&Xe(S)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,qe,ue,S.width,S.height):Xe(S)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,qe,ue,S.width,S.height):i.renderbufferStorage(i.RENDERBUFFER,ue,S.width,S.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Ee(w,S){if(S&&S.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(i.FRAMEBUFFER,w),!(S.depthTexture&&S.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const K=n.get(S.depthTexture);K.__renderTarget=S,(!K.__webglTexture||S.depthTexture.image.width!==S.width||S.depthTexture.image.height!==S.height)&&(S.depthTexture.image.width=S.width,S.depthTexture.image.height=S.height,S.depthTexture.needsUpdate=!0),X(S.depthTexture,0);const j=K.__webglTexture,q=We(S);if(S.depthTexture.format===ls)Xe(S)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,j,0,q):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,j,0);else if(S.depthTexture.format===gs)Xe(S)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,j,0,q):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,j,0);else throw new Error("Unknown depthTexture format")}function Pe(w){const S=n.get(w),B=w.isWebGLCubeRenderTarget===!0;if(S.__boundDepthTexture!==w.depthTexture){const K=w.depthTexture;if(S.__depthDisposeCallback&&S.__depthDisposeCallback(),K){const j=()=>{delete S.__boundDepthTexture,delete S.__depthDisposeCallback,K.removeEventListener("dispose",j)};K.addEventListener("dispose",j),S.__depthDisposeCallback=j}S.__boundDepthTexture=K}if(w.depthTexture&&!S.__autoAllocateDepthBuffer){if(B)throw new Error("target.depthTexture not supported in Cube render targets");Ee(S.__webglFramebuffer,w)}else if(B){S.__webglDepthbuffer=[];for(let K=0;K<6;K++)if(t.bindFramebuffer(i.FRAMEBUFFER,S.__webglFramebuffer[K]),S.__webglDepthbuffer[K]===void 0)S.__webglDepthbuffer[K]=i.createRenderbuffer(),ie(S.__webglDepthbuffer[K],w,!1);else{const j=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,q=S.__webglDepthbuffer[K];i.bindRenderbuffer(i.RENDERBUFFER,q),i.framebufferRenderbuffer(i.FRAMEBUFFER,j,i.RENDERBUFFER,q)}}else if(t.bindFramebuffer(i.FRAMEBUFFER,S.__webglFramebuffer),S.__webglDepthbuffer===void 0)S.__webglDepthbuffer=i.createRenderbuffer(),ie(S.__webglDepthbuffer,w,!1);else{const K=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,j=S.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,j),i.framebufferRenderbuffer(i.FRAMEBUFFER,K,i.RENDERBUFFER,j)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function Be(w,S,B){const K=n.get(w);S!==void 0&&fe(K.__webglFramebuffer,w,w.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),B!==void 0&&Pe(w)}function ke(w){const S=w.texture,B=n.get(w),K=n.get(S);w.addEventListener("dispose",A);const j=w.textures,q=w.isWebGLCubeRenderTarget===!0,xe=j.length>1;if(xe||(K.__webglTexture===void 0&&(K.__webglTexture=i.createTexture()),K.__version=S.version,o.memory.textures++),q){B.__webglFramebuffer=[];for(let re=0;re<6;re++)if(S.mipmaps&&S.mipmaps.length>0){B.__webglFramebuffer[re]=[];for(let ue=0;ue<S.mipmaps.length;ue++)B.__webglFramebuffer[re][ue]=i.createFramebuffer()}else B.__webglFramebuffer[re]=i.createFramebuffer()}else{if(S.mipmaps&&S.mipmaps.length>0){B.__webglFramebuffer=[];for(let re=0;re<S.mipmaps.length;re++)B.__webglFramebuffer[re]=i.createFramebuffer()}else B.__webglFramebuffer=i.createFramebuffer();if(xe)for(let re=0,ue=j.length;re<ue;re++){const qe=n.get(j[re]);qe.__webglTexture===void 0&&(qe.__webglTexture=i.createTexture(),o.memory.textures++)}if(w.samples>0&&Xe(w)===!1){B.__webglMultisampledFramebuffer=i.createFramebuffer(),B.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,B.__webglMultisampledFramebuffer);for(let re=0;re<j.length;re++){const ue=j[re];B.__webglColorRenderbuffer[re]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,B.__webglColorRenderbuffer[re]);const qe=r.convert(ue.format,ue.colorSpace),J=r.convert(ue.type),he=y(ue.internalFormat,qe,J,ue.colorSpace,w.isXRRenderTarget===!0),be=We(w);i.renderbufferStorageMultisample(i.RENDERBUFFER,be,he,w.width,w.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+re,i.RENDERBUFFER,B.__webglColorRenderbuffer[re])}i.bindRenderbuffer(i.RENDERBUFFER,null),w.depthBuffer&&(B.__webglDepthRenderbuffer=i.createRenderbuffer(),ie(B.__webglDepthRenderbuffer,w,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(q){t.bindTexture(i.TEXTURE_CUBE_MAP,K.__webglTexture),Le(i.TEXTURE_CUBE_MAP,S);for(let re=0;re<6;re++)if(S.mipmaps&&S.mipmaps.length>0)for(let ue=0;ue<S.mipmaps.length;ue++)fe(B.__webglFramebuffer[re][ue],w,S,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ue);else fe(B.__webglFramebuffer[re],w,S,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+re,0);g(S)&&m(i.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(xe){for(let re=0,ue=j.length;re<ue;re++){const qe=j[re],J=n.get(qe);t.bindTexture(i.TEXTURE_2D,J.__webglTexture),Le(i.TEXTURE_2D,qe),fe(B.__webglFramebuffer,w,qe,i.COLOR_ATTACHMENT0+re,i.TEXTURE_2D,0),g(qe)&&m(i.TEXTURE_2D)}t.unbindTexture()}else{let re=i.TEXTURE_2D;if((w.isWebGL3DRenderTarget||w.isWebGLArrayRenderTarget)&&(re=w.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(re,K.__webglTexture),Le(re,S),S.mipmaps&&S.mipmaps.length>0)for(let ue=0;ue<S.mipmaps.length;ue++)fe(B.__webglFramebuffer[ue],w,S,i.COLOR_ATTACHMENT0,re,ue);else fe(B.__webglFramebuffer,w,S,i.COLOR_ATTACHMENT0,re,0);g(S)&&m(re),t.unbindTexture()}w.depthBuffer&&Pe(w)}function ze(w){const S=w.textures;for(let B=0,K=S.length;B<K;B++){const j=S[B];if(g(j)){const q=M(w),xe=n.get(j).__webglTexture;t.bindTexture(q,xe),m(q),t.unbindTexture()}}}const _t=[],U=[];function qt(w){if(w.samples>0){if(Xe(w)===!1){const S=w.textures,B=w.width,K=w.height;let j=i.COLOR_BUFFER_BIT;const q=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,xe=n.get(w),re=S.length>1;if(re)for(let ue=0;ue<S.length;ue++)t.bindFramebuffer(i.FRAMEBUFFER,xe.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ue,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,xe.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ue,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,xe.__webglMultisampledFramebuffer),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,xe.__webglFramebuffer);for(let ue=0;ue<S.length;ue++){if(w.resolveDepthBuffer&&(w.depthBuffer&&(j|=i.DEPTH_BUFFER_BIT),w.stencilBuffer&&w.resolveStencilBuffer&&(j|=i.STENCIL_BUFFER_BIT)),re){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,xe.__webglColorRenderbuffer[ue]);const qe=n.get(S[ue]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,qe,0)}i.blitFramebuffer(0,0,B,K,0,0,B,K,j,i.NEAREST),c===!0&&(_t.length=0,U.length=0,_t.push(i.COLOR_ATTACHMENT0+ue),w.depthBuffer&&w.resolveDepthBuffer===!1&&(_t.push(q),U.push(q),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,U)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,_t))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),re)for(let ue=0;ue<S.length;ue++){t.bindFramebuffer(i.FRAMEBUFFER,xe.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ue,i.RENDERBUFFER,xe.__webglColorRenderbuffer[ue]);const qe=n.get(S[ue]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,xe.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ue,i.TEXTURE_2D,qe,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,xe.__webglMultisampledFramebuffer)}else if(w.depthBuffer&&w.resolveDepthBuffer===!1&&c){const S=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[S])}}}function We(w){return Math.min(s.maxSamples,w.samples)}function Xe(w){const S=n.get(w);return w.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&S.__useRenderToTexture!==!1}function Te(w){const S=o.render.frame;u.get(w)!==S&&(u.set(w,S),w.update())}function ht(w,S){const B=w.colorSpace,K=w.format,j=w.type;return w.isCompressedTexture===!0||w.isVideoTexture===!0||B!==Ot&&B!==oi&&(Ge.getTransfer(B)===tt?(K!==Qt||j!==Wn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",B)),S}function Se(w){return typeof HTMLImageElement<"u"&&w instanceof HTMLImageElement?(l.width=w.naturalWidth||w.width,l.height=w.naturalHeight||w.height):typeof VideoFrame<"u"&&w instanceof VideoFrame?(l.width=w.displayWidth,l.height=w.displayHeight):(l.width=w.width,l.height=w.height),l}this.allocateTextureUnit=O,this.resetTextureUnits=F,this.setTexture2D=X,this.setTexture2DArray=k,this.setTexture3D=Z,this.setTextureCube=G,this.rebindTextures=Be,this.setupRenderTarget=ke,this.updateRenderTargetMipmap=ze,this.updateMultisampleRenderTarget=qt,this.setupDepthRenderbuffer=Pe,this.setupFrameBufferTexture=fe,this.useMultisampledRTT=Xe}function mv(i,e){function t(n,s=oi){let r;const o=Ge.getTransfer(s);if(n===Wn)return i.UNSIGNED_BYTE;if(n===nl)return i.UNSIGNED_SHORT_4_4_4_4;if(n===il)return i.UNSIGNED_SHORT_5_5_5_1;if(n===qd)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Xd)return i.BYTE;if(n===Yd)return i.SHORT;if(n===dr)return i.UNSIGNED_SHORT;if(n===tl)return i.INT;if(n===Ii)return i.UNSIGNED_INT;if(n===un)return i.FLOAT;if(n===yr)return i.HALF_FLOAT;if(n===Kd)return i.ALPHA;if(n===$d)return i.RGB;if(n===Qt)return i.RGBA;if(n===Zd)return i.LUMINANCE;if(n===jd)return i.LUMINANCE_ALPHA;if(n===ls)return i.DEPTH_COMPONENT;if(n===gs)return i.DEPTH_STENCIL;if(n===sl)return i.RED;if(n===rl)return i.RED_INTEGER;if(n===Jd)return i.RG;if(n===ol)return i.RG_INTEGER;if(n===al)return i.RGBA_INTEGER;if(n===mo||n===go||n===_o||n===xo)if(o===tt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===mo)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===go)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===_o)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===xo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===mo)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===go)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===_o)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===xo)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===oc||n===ac||n===cc||n===lc)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===oc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===ac)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===cc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===lc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===uc||n===hc||n===dc)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===uc||n===hc)return o===tt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===dc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===fc||n===pc||n===mc||n===gc||n===_c||n===xc||n===Mc||n===vc||n===yc||n===Sc||n===Ec||n===Tc||n===bc||n===Ac)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===fc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===pc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===mc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===gc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===_c)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===xc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Mc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===vc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===yc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Sc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Ec)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Tc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===bc)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Ac)return o===tt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Mo||n===wc||n===Rc)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===Mo)return o===tt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===wc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Rc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Qd||n===Cc||n===Pc||n===Ic)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===Mo)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Cc)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Pc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Ic)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===ms?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}class gv extends Dt{constructor(e=[]){super(),this.isArrayCamera=!0,this.cameras=e}}class gn extends st{constructor(){super(),this.isGroup=!0,this.type="Group"}}const _v={type:"move"};class ba{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new gn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new gn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new I,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new I),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new gn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new I,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new I),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,o=null;const a=this._targetRay,c=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){o=!0;for(const _ of e.hand.values()){const g=t.getJointPose(_,n),m=this._getHandJoint(l,_);g!==null&&(m.matrix.fromArray(g.transform.matrix),m.matrix.decompose(m.position,m.rotation,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=g.radius),m.visible=g!==null}const u=l.joints["index-finger-tip"],h=l.joints["thumb-tip"],d=u.position.distanceTo(h.position),f=.02,p=.005;l.inputState.pinching&&d>f+p?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&d<=f-p&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(_v)))}return a!==null&&(a.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new gn;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const xv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Mv=`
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

}`;class vv{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,n){if(this.texture===null){const s=new yt,r=e.properties.get(s);r.__webglTexture=t.texture,(t.depthNear!=n.depthNear||t.depthFar!=n.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=s}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new fi({vertexShader:xv,fragmentShader:Mv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new lt(new Cs(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class yv extends ws{constructor(e,t){super();const n=this;let s=null,r=1,o=null,a="local-floor",c=1,l=null,u=null,h=null,d=null,f=null,p=null;const _=new vv,g=t.getContextAttributes();let m=null,M=null;const y=[],x=[],R=new Ce;let b=null;const A=new Dt;A.viewport=new $e;const P=new Dt;P.viewport=new $e;const E=[A,P],v=new gv;let C=null,F=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Y){let Q=y[Y];return Q===void 0&&(Q=new ba,y[Y]=Q),Q.getTargetRaySpace()},this.getControllerGrip=function(Y){let Q=y[Y];return Q===void 0&&(Q=new ba,y[Y]=Q),Q.getGripSpace()},this.getHand=function(Y){let Q=y[Y];return Q===void 0&&(Q=new ba,y[Y]=Q),Q.getHandSpace()};function O(Y){const Q=x.indexOf(Y.inputSource);if(Q===-1)return;const fe=y[Q];fe!==void 0&&(fe.update(Y.inputSource,Y.frame,l||o),fe.dispatchEvent({type:Y.type,data:Y.inputSource}))}function z(){s.removeEventListener("select",O),s.removeEventListener("selectstart",O),s.removeEventListener("selectend",O),s.removeEventListener("squeeze",O),s.removeEventListener("squeezestart",O),s.removeEventListener("squeezeend",O),s.removeEventListener("end",z),s.removeEventListener("inputsourceschange",X);for(let Y=0;Y<y.length;Y++){const Q=x[Y];Q!==null&&(x[Y]=null,y[Y].disconnect(Q))}C=null,F=null,_.reset(),e.setRenderTarget(m),f=null,d=null,h=null,s=null,M=null,Ve.stop(),n.isPresenting=!1,e.setPixelRatio(b),e.setSize(R.width,R.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Y){r=Y,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Y){a=Y,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(Y){l=Y},this.getBaseLayer=function(){return d!==null?d:f},this.getBinding=function(){return h},this.getFrame=function(){return p},this.getSession=function(){return s},this.setSession=async function(Y){if(s=Y,s!==null){if(m=e.getRenderTarget(),s.addEventListener("select",O),s.addEventListener("selectstart",O),s.addEventListener("selectend",O),s.addEventListener("squeeze",O),s.addEventListener("squeezestart",O),s.addEventListener("squeezeend",O),s.addEventListener("end",z),s.addEventListener("inputsourceschange",X),g.xrCompatible!==!0&&await t.makeXRCompatible(),b=e.getPixelRatio(),e.getSize(R),s.renderState.layers===void 0){const Q={antialias:g.antialias,alpha:!0,depth:g.depth,stencil:g.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,t,Q),s.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),M=new Li(f.framebufferWidth,f.framebufferHeight,{format:Qt,type:Wn,colorSpace:e.outputColorSpace,stencilBuffer:g.stencil})}else{let Q=null,fe=null,ie=null;g.depth&&(ie=g.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Q=g.stencil?gs:ls,fe=g.stencil?ms:Ii);const Ee={colorFormat:t.RGBA8,depthFormat:ie,scaleFactor:r};h=new XRWebGLBinding(s,t),d=h.createProjectionLayer(Ee),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),M=new Li(d.textureWidth,d.textureHeight,{format:Qt,type:Wn,depthTexture:new ff(d.textureWidth,d.textureHeight,fe,void 0,void 0,void 0,void 0,void 0,void 0,Q),stencilBuffer:g.stencil,colorSpace:e.outputColorSpace,samples:g.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await s.requestReferenceSpace(a),Ve.setContext(s),Ve.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function X(Y){for(let Q=0;Q<Y.removed.length;Q++){const fe=Y.removed[Q],ie=x.indexOf(fe);ie>=0&&(x[ie]=null,y[ie].disconnect(fe))}for(let Q=0;Q<Y.added.length;Q++){const fe=Y.added[Q];let ie=x.indexOf(fe);if(ie===-1){for(let Pe=0;Pe<y.length;Pe++)if(Pe>=x.length){x.push(fe),ie=Pe;break}else if(x[Pe]===null){x[Pe]=fe,ie=Pe;break}if(ie===-1)break}const Ee=y[ie];Ee&&Ee.connect(fe)}}const k=new I,Z=new I;function G(Y,Q,fe){k.setFromMatrixPosition(Q.matrixWorld),Z.setFromMatrixPosition(fe.matrixWorld);const ie=k.distanceTo(Z),Ee=Q.projectionMatrix.elements,Pe=fe.projectionMatrix.elements,Be=Ee[14]/(Ee[10]-1),ke=Ee[14]/(Ee[10]+1),ze=(Ee[9]+1)/Ee[5],_t=(Ee[9]-1)/Ee[5],U=(Ee[8]-1)/Ee[0],qt=(Pe[8]+1)/Pe[0],We=Be*U,Xe=Be*qt,Te=ie/(-U+qt),ht=Te*-U;if(Q.matrixWorld.decompose(Y.position,Y.quaternion,Y.scale),Y.translateX(ht),Y.translateZ(Te),Y.matrixWorld.compose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldInverse.copy(Y.matrixWorld).invert(),Ee[10]===-1)Y.projectionMatrix.copy(Q.projectionMatrix),Y.projectionMatrixInverse.copy(Q.projectionMatrixInverse);else{const Se=Be+Te,w=ke+Te,S=We-ht,B=Xe+(ie-ht),K=ze*ke/w*Se,j=_t*ke/w*Se;Y.projectionMatrix.makePerspective(S,B,K,j,Se,w),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert()}}function te(Y,Q){Q===null?Y.matrixWorld.copy(Y.matrix):Y.matrixWorld.multiplyMatrices(Q.matrixWorld,Y.matrix),Y.matrixWorldInverse.copy(Y.matrixWorld).invert()}this.updateCamera=function(Y){if(s===null)return;let Q=Y.near,fe=Y.far;_.texture!==null&&(_.depthNear>0&&(Q=_.depthNear),_.depthFar>0&&(fe=_.depthFar)),v.near=P.near=A.near=Q,v.far=P.far=A.far=fe,(C!==v.near||F!==v.far)&&(s.updateRenderState({depthNear:v.near,depthFar:v.far}),C=v.near,F=v.far),A.layers.mask=Y.layers.mask|2,P.layers.mask=Y.layers.mask|4,v.layers.mask=A.layers.mask|P.layers.mask;const ie=Y.parent,Ee=v.cameras;te(v,ie);for(let Pe=0;Pe<Ee.length;Pe++)te(Ee[Pe],ie);Ee.length===2?G(v,A,P):v.projectionMatrix.copy(A.projectionMatrix),le(Y,v,ie)};function le(Y,Q,fe){fe===null?Y.matrix.copy(Q.matrixWorld):(Y.matrix.copy(fe.matrixWorld),Y.matrix.invert(),Y.matrix.multiply(Q.matrixWorld)),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.updateMatrixWorld(!0),Y.projectionMatrix.copy(Q.projectionMatrix),Y.projectionMatrixInverse.copy(Q.projectionMatrixInverse),Y.isPerspectiveCamera&&(Y.fov=_s*2*Math.atan(1/Y.projectionMatrix.elements[5]),Y.zoom=1)}this.getCamera=function(){return v},this.getFoveation=function(){if(!(d===null&&f===null))return c},this.setFoveation=function(Y){c=Y,d!==null&&(d.fixedFoveation=Y),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=Y)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(v)};let _e=null;function Le(Y,Q){if(u=Q.getViewerPose(l||o),p=Q,u!==null){const fe=u.views;f!==null&&(e.setRenderTargetFramebuffer(M,f.framebuffer),e.setRenderTarget(M));let ie=!1;fe.length!==v.cameras.length&&(v.cameras.length=0,ie=!0);for(let Pe=0;Pe<fe.length;Pe++){const Be=fe[Pe];let ke=null;if(f!==null)ke=f.getViewport(Be);else{const _t=h.getViewSubImage(d,Be);ke=_t.viewport,Pe===0&&(e.setRenderTargetTextures(M,_t.colorTexture,d.ignoreDepthValues?void 0:_t.depthStencilTexture),e.setRenderTarget(M))}let ze=E[Pe];ze===void 0&&(ze=new Dt,ze.layers.enable(Pe),ze.viewport=new $e,E[Pe]=ze),ze.matrix.fromArray(Be.transform.matrix),ze.matrix.decompose(ze.position,ze.quaternion,ze.scale),ze.projectionMatrix.fromArray(Be.projectionMatrix),ze.projectionMatrixInverse.copy(ze.projectionMatrix).invert(),ze.viewport.set(ke.x,ke.y,ke.width,ke.height),Pe===0&&(v.matrix.copy(ze.matrix),v.matrix.decompose(v.position,v.quaternion,v.scale)),ie===!0&&v.cameras.push(ze)}const Ee=s.enabledFeatures;if(Ee&&Ee.includes("depth-sensing")){const Pe=h.getDepthInformation(fe[0]);Pe&&Pe.isValid&&Pe.texture&&_.init(e,Pe,s.renderState)}}for(let fe=0;fe<y.length;fe++){const ie=x[fe],Ee=y[fe];ie!==null&&Ee!==void 0&&Ee.update(ie,Q,l||o)}_e&&_e(Y,Q),Q.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:Q}),p=null}const Ve=new df;Ve.setAnimationLoop(Le),this.setAnimationLoop=function(Y){_e=Y},this.dispose=function(){}}}const Ei=new fn,Sv=new we;function Ev(i,e){function t(g,m){g.matrixAutoUpdate===!0&&g.updateMatrix(),m.value.copy(g.matrix)}function n(g,m){m.color.getRGB(g.fogColor.value,lf(i)),m.isFog?(g.fogNear.value=m.near,g.fogFar.value=m.far):m.isFogExp2&&(g.fogDensity.value=m.density)}function s(g,m,M,y,x){m.isMeshBasicMaterial||m.isMeshLambertMaterial?r(g,m):m.isMeshToonMaterial?(r(g,m),h(g,m)):m.isMeshPhongMaterial?(r(g,m),u(g,m)):m.isMeshStandardMaterial?(r(g,m),d(g,m),m.isMeshPhysicalMaterial&&f(g,m,x)):m.isMeshMatcapMaterial?(r(g,m),p(g,m)):m.isMeshDepthMaterial?r(g,m):m.isMeshDistanceMaterial?(r(g,m),_(g,m)):m.isMeshNormalMaterial?r(g,m):m.isLineBasicMaterial?(o(g,m),m.isLineDashedMaterial&&a(g,m)):m.isPointsMaterial?c(g,m,M,y):m.isSpriteMaterial?l(g,m):m.isShadowMaterial?(g.color.value.copy(m.color),g.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function r(g,m){g.opacity.value=m.opacity,m.color&&g.diffuse.value.copy(m.color),m.emissive&&g.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(g.map.value=m.map,t(m.map,g.mapTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,t(m.alphaMap,g.alphaMapTransform)),m.bumpMap&&(g.bumpMap.value=m.bumpMap,t(m.bumpMap,g.bumpMapTransform),g.bumpScale.value=m.bumpScale,m.side===kt&&(g.bumpScale.value*=-1)),m.normalMap&&(g.normalMap.value=m.normalMap,t(m.normalMap,g.normalMapTransform),g.normalScale.value.copy(m.normalScale),m.side===kt&&g.normalScale.value.negate()),m.displacementMap&&(g.displacementMap.value=m.displacementMap,t(m.displacementMap,g.displacementMapTransform),g.displacementScale.value=m.displacementScale,g.displacementBias.value=m.displacementBias),m.emissiveMap&&(g.emissiveMap.value=m.emissiveMap,t(m.emissiveMap,g.emissiveMapTransform)),m.specularMap&&(g.specularMap.value=m.specularMap,t(m.specularMap,g.specularMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest);const M=e.get(m),y=M.envMap,x=M.envMapRotation;y&&(g.envMap.value=y,Ei.copy(x),Ei.x*=-1,Ei.y*=-1,Ei.z*=-1,y.isCubeTexture&&y.isRenderTargetTexture===!1&&(Ei.y*=-1,Ei.z*=-1),g.envMapRotation.value.setFromMatrix4(Sv.makeRotationFromEuler(Ei)),g.flipEnvMap.value=y.isCubeTexture&&y.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=m.reflectivity,g.ior.value=m.ior,g.refractionRatio.value=m.refractionRatio),m.lightMap&&(g.lightMap.value=m.lightMap,g.lightMapIntensity.value=m.lightMapIntensity,t(m.lightMap,g.lightMapTransform)),m.aoMap&&(g.aoMap.value=m.aoMap,g.aoMapIntensity.value=m.aoMapIntensity,t(m.aoMap,g.aoMapTransform))}function o(g,m){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,m.map&&(g.map.value=m.map,t(m.map,g.mapTransform))}function a(g,m){g.dashSize.value=m.dashSize,g.totalSize.value=m.dashSize+m.gapSize,g.scale.value=m.scale}function c(g,m,M,y){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,g.size.value=m.size*M,g.scale.value=y*.5,m.map&&(g.map.value=m.map,t(m.map,g.uvTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,t(m.alphaMap,g.alphaMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest)}function l(g,m){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,g.rotation.value=m.rotation,m.map&&(g.map.value=m.map,t(m.map,g.mapTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,t(m.alphaMap,g.alphaMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest)}function u(g,m){g.specular.value.copy(m.specular),g.shininess.value=Math.max(m.shininess,1e-4)}function h(g,m){m.gradientMap&&(g.gradientMap.value=m.gradientMap)}function d(g,m){g.metalness.value=m.metalness,m.metalnessMap&&(g.metalnessMap.value=m.metalnessMap,t(m.metalnessMap,g.metalnessMapTransform)),g.roughness.value=m.roughness,m.roughnessMap&&(g.roughnessMap.value=m.roughnessMap,t(m.roughnessMap,g.roughnessMapTransform)),m.envMap&&(g.envMapIntensity.value=m.envMapIntensity)}function f(g,m,M){g.ior.value=m.ior,m.sheen>0&&(g.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),g.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(g.sheenColorMap.value=m.sheenColorMap,t(m.sheenColorMap,g.sheenColorMapTransform)),m.sheenRoughnessMap&&(g.sheenRoughnessMap.value=m.sheenRoughnessMap,t(m.sheenRoughnessMap,g.sheenRoughnessMapTransform))),m.clearcoat>0&&(g.clearcoat.value=m.clearcoat,g.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(g.clearcoatMap.value=m.clearcoatMap,t(m.clearcoatMap,g.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,t(m.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(g.clearcoatNormalMap.value=m.clearcoatNormalMap,t(m.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===kt&&g.clearcoatNormalScale.value.negate())),m.dispersion>0&&(g.dispersion.value=m.dispersion),m.iridescence>0&&(g.iridescence.value=m.iridescence,g.iridescenceIOR.value=m.iridescenceIOR,g.iridescenceThicknessMinimum.value=m.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=m.iridescenceThicknessRange[1],m.iridescenceMap&&(g.iridescenceMap.value=m.iridescenceMap,t(m.iridescenceMap,g.iridescenceMapTransform)),m.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=m.iridescenceThicknessMap,t(m.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),m.transmission>0&&(g.transmission.value=m.transmission,g.transmissionSamplerMap.value=M.texture,g.transmissionSamplerSize.value.set(M.width,M.height),m.transmissionMap&&(g.transmissionMap.value=m.transmissionMap,t(m.transmissionMap,g.transmissionMapTransform)),g.thickness.value=m.thickness,m.thicknessMap&&(g.thicknessMap.value=m.thicknessMap,t(m.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=m.attenuationDistance,g.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(g.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(g.anisotropyMap.value=m.anisotropyMap,t(m.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=m.specularIntensity,g.specularColor.value.copy(m.specularColor),m.specularColorMap&&(g.specularColorMap.value=m.specularColorMap,t(m.specularColorMap,g.specularColorMapTransform)),m.specularIntensityMap&&(g.specularIntensityMap.value=m.specularIntensityMap,t(m.specularIntensityMap,g.specularIntensityMapTransform))}function p(g,m){m.matcap&&(g.matcap.value=m.matcap)}function _(g,m){const M=e.get(m).light;g.referencePosition.value.setFromMatrixPosition(M.matrixWorld),g.nearDistance.value=M.shadow.camera.near,g.farDistance.value=M.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function Tv(i,e,t,n){let s={},r={},o=[];const a=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function c(M,y){const x=y.program;n.uniformBlockBinding(M,x)}function l(M,y){let x=s[M.id];x===void 0&&(p(M),x=u(M),s[M.id]=x,M.addEventListener("dispose",g));const R=y.program;n.updateUBOMapping(M,R);const b=e.render.frame;r[M.id]!==b&&(d(M),r[M.id]=b)}function u(M){const y=h();M.__bindingPointIndex=y;const x=i.createBuffer(),R=M.__size,b=M.usage;return i.bindBuffer(i.UNIFORM_BUFFER,x),i.bufferData(i.UNIFORM_BUFFER,R,b),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,y,x),x}function h(){for(let M=0;M<a;M++)if(o.indexOf(M)===-1)return o.push(M),M;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(M){const y=s[M.id],x=M.uniforms,R=M.__cache;i.bindBuffer(i.UNIFORM_BUFFER,y);for(let b=0,A=x.length;b<A;b++){const P=Array.isArray(x[b])?x[b]:[x[b]];for(let E=0,v=P.length;E<v;E++){const C=P[E];if(f(C,b,E,R)===!0){const F=C.__offset,O=Array.isArray(C.value)?C.value:[C.value];let z=0;for(let X=0;X<O.length;X++){const k=O[X],Z=_(k);typeof k=="number"||typeof k=="boolean"?(C.__data[0]=k,i.bufferSubData(i.UNIFORM_BUFFER,F+z,C.__data)):k.isMatrix3?(C.__data[0]=k.elements[0],C.__data[1]=k.elements[1],C.__data[2]=k.elements[2],C.__data[3]=0,C.__data[4]=k.elements[3],C.__data[5]=k.elements[4],C.__data[6]=k.elements[5],C.__data[7]=0,C.__data[8]=k.elements[6],C.__data[9]=k.elements[7],C.__data[10]=k.elements[8],C.__data[11]=0):(k.toArray(C.__data,z),z+=Z.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,F,C.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function f(M,y,x,R){const b=M.value,A=y+"_"+x;if(R[A]===void 0)return typeof b=="number"||typeof b=="boolean"?R[A]=b:R[A]=b.clone(),!0;{const P=R[A];if(typeof b=="number"||typeof b=="boolean"){if(P!==b)return R[A]=b,!0}else if(P.equals(b)===!1)return P.copy(b),!0}return!1}function p(M){const y=M.uniforms;let x=0;const R=16;for(let A=0,P=y.length;A<P;A++){const E=Array.isArray(y[A])?y[A]:[y[A]];for(let v=0,C=E.length;v<C;v++){const F=E[v],O=Array.isArray(F.value)?F.value:[F.value];for(let z=0,X=O.length;z<X;z++){const k=O[z],Z=_(k),G=x%R,te=G%Z.boundary,le=G+te;x+=te,le!==0&&R-le<Z.storage&&(x+=R-le),F.__data=new Float32Array(Z.storage/Float32Array.BYTES_PER_ELEMENT),F.__offset=x,x+=Z.storage}}}const b=x%R;return b>0&&(x+=R-b),M.__size=x,M.__cache={},this}function _(M){const y={boundary:0,storage:0};return typeof M=="number"||typeof M=="boolean"?(y.boundary=4,y.storage=4):M.isVector2?(y.boundary=8,y.storage=8):M.isVector3||M.isColor?(y.boundary=16,y.storage=12):M.isVector4?(y.boundary=16,y.storage=16):M.isMatrix3?(y.boundary=48,y.storage=48):M.isMatrix4?(y.boundary=64,y.storage=64):M.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",M),y}function g(M){const y=M.target;y.removeEventListener("dispose",g);const x=o.indexOf(y.__bindingPointIndex);o.splice(x,1),i.deleteBuffer(s[y.id]),delete s[y.id],delete r[y.id]}function m(){for(const M in s)i.deleteBuffer(s[M]);o=[],s={},r={}}return{bind:c,update:l,dispose:m}}class UR{constructor(e={}){const{canvas:t=fg(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:h=!1,reverseDepthBuffer:d=!1}=e;this.isWebGLRenderer=!0;let f;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");f=n.getContextAttributes().alpha}else f=o;const p=new Uint32Array(4),_=new Int32Array(4);let g=null,m=null;const M=[],y=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=At,this.toneMapping=di,this.toneMappingExposure=1;const x=this;let R=!1,b=0,A=0,P=null,E=-1,v=null;const C=new $e,F=new $e;let O=null;const z=new ve(0);let X=0,k=t.width,Z=t.height,G=1,te=null,le=null;const _e=new $e(0,0,k,Z),Le=new $e(0,0,k,Z);let Ve=!1;const Y=new hl;let Q=!1,fe=!1;const ie=new we,Ee=new we,Pe=new I,Be=new $e,ke={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let ze=!1;function _t(){return P===null?G:1}let U=n;function qt(T,D){return t.getContext(T,D)}try{const T={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:u,failIfMajorPerformanceCaveat:h};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Qc}`),t.addEventListener("webglcontextlost",$,!1),t.addEventListener("webglcontextrestored",ce,!1),t.addEventListener("webglcontextcreationerror",oe,!1),U===null){const D="webgl2";if(U=qt(D,T),U===null)throw qt(D)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(T){throw console.error("THREE.WebGLRenderer: "+T.message),T}let We,Xe,Te,ht,Se,w,S,B,K,j,q,xe,re,ue,qe,J,he,be,Re,de,Ye,Oe,ot,L;function se(){We=new Px(U),We.init(),Oe=new mv(U,We),Xe=new Tx(U,We,e,Oe),Te=new dv(U,We),Xe.reverseDepthBuffer&&d&&Te.buffers.depth.setReversed(!0),ht=new Dx(U),Se=new jM,w=new pv(U,We,Te,Se,Xe,Oe,ht),S=new Ax(x),B=new Cx(x),K=new Hg(U),ot=new Sx(U,K),j=new Ix(U,K,ht,ot),q=new Ux(U,j,K,ht),Re=new Nx(U,Xe,w),J=new bx(Se),xe=new ZM(x,S,B,We,Xe,ot,J),re=new Ev(x,Se),ue=new QM,qe=new rv(We),be=new yx(x,S,B,Te,q,f,c),he=new uv(x,q,Xe),L=new Tv(U,ht,Xe,Te),de=new Ex(U,We,ht),Ye=new Lx(U,We,ht),ht.programs=xe.programs,x.capabilities=Xe,x.extensions=We,x.properties=Se,x.renderLists=ue,x.shadowMap=he,x.state=Te,x.info=ht}se();const W=new yv(x,U);this.xr=W,this.getContext=function(){return U},this.getContextAttributes=function(){return U.getContextAttributes()},this.forceContextLoss=function(){const T=We.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){const T=We.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return G},this.setPixelRatio=function(T){T!==void 0&&(G=T,this.setSize(k,Z,!1))},this.getSize=function(T){return T.set(k,Z)},this.setSize=function(T,D,H=!0){if(W.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}k=T,Z=D,t.width=Math.floor(T*G),t.height=Math.floor(D*G),H===!0&&(t.style.width=T+"px",t.style.height=D+"px"),this.setViewport(0,0,T,D)},this.getDrawingBufferSize=function(T){return T.set(k*G,Z*G).floor()},this.setDrawingBufferSize=function(T,D,H){k=T,Z=D,G=H,t.width=Math.floor(T*H),t.height=Math.floor(D*H),this.setViewport(0,0,T,D)},this.getCurrentViewport=function(T){return T.copy(C)},this.getViewport=function(T){return T.copy(_e)},this.setViewport=function(T,D,H,V){T.isVector4?_e.set(T.x,T.y,T.z,T.w):_e.set(T,D,H,V),Te.viewport(C.copy(_e).multiplyScalar(G).round())},this.getScissor=function(T){return T.copy(Le)},this.setScissor=function(T,D,H,V){T.isVector4?Le.set(T.x,T.y,T.z,T.w):Le.set(T,D,H,V),Te.scissor(F.copy(Le).multiplyScalar(G).round())},this.getScissorTest=function(){return Ve},this.setScissorTest=function(T){Te.setScissorTest(Ve=T)},this.setOpaqueSort=function(T){te=T},this.setTransparentSort=function(T){le=T},this.getClearColor=function(T){return T.copy(be.getClearColor())},this.setClearColor=function(){be.setClearColor.apply(be,arguments)},this.getClearAlpha=function(){return be.getClearAlpha()},this.setClearAlpha=function(){be.setClearAlpha.apply(be,arguments)},this.clear=function(T=!0,D=!0,H=!0){let V=0;if(T){let N=!1;if(P!==null){const ee=P.texture.format;N=ee===al||ee===ol||ee===rl}if(N){const ee=P.texture.type,ae=ee===Wn||ee===Ii||ee===dr||ee===ms||ee===nl||ee===il,pe=be.getClearColor(),me=be.getClearAlpha(),Ie=pe.r,Ne=pe.g,ge=pe.b;ae?(p[0]=Ie,p[1]=Ne,p[2]=ge,p[3]=me,U.clearBufferuiv(U.COLOR,0,p)):(_[0]=Ie,_[1]=Ne,_[2]=ge,_[3]=me,U.clearBufferiv(U.COLOR,0,_))}else V|=U.COLOR_BUFFER_BIT}D&&(V|=U.DEPTH_BUFFER_BIT),H&&(V|=U.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),U.clear(V)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",$,!1),t.removeEventListener("webglcontextrestored",ce,!1),t.removeEventListener("webglcontextcreationerror",oe,!1),ue.dispose(),qe.dispose(),Se.dispose(),S.dispose(),B.dispose(),q.dispose(),ot.dispose(),L.dispose(),xe.dispose(),W.dispose(),W.removeEventListener("sessionstart",ql),W.removeEventListener("sessionend",Kl),_i.stop()};function $(T){T.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),R=!0}function ce(){console.log("THREE.WebGLRenderer: Context Restored."),R=!1;const T=ht.autoReset,D=he.enabled,H=he.autoUpdate,V=he.needsUpdate,N=he.type;se(),ht.autoReset=T,he.enabled=D,he.autoUpdate=H,he.needsUpdate=V,he.type=N}function oe(T){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function De(T){const D=T.target;D.removeEventListener("dispose",De),gt(D)}function gt(T){Rt(T),Se.remove(T)}function Rt(T){const D=Se.get(T).programs;D!==void 0&&(D.forEach(function(H){xe.releaseProgram(H)}),T.isShaderMaterial&&xe.releaseShaderCache(T))}this.renderBufferDirect=function(T,D,H,V,N,ee){D===null&&(D=ke);const ae=N.isMesh&&N.matrixWorld.determinant()<0,pe=nm(T,D,H,V,N);Te.setMaterial(V,ae);let me=H.index,Ie=1;if(V.wireframe===!0){if(me=j.getWireframeAttribute(H),me===void 0)return;Ie=2}const Ne=H.drawRange,ge=H.attributes.position;let Ke=Ne.start*Ie,at=(Ne.start+Ne.count)*Ie;ee!==null&&(Ke=Math.max(Ke,ee.start*Ie),at=Math.min(at,(ee.start+ee.count)*Ie)),me!==null?(Ke=Math.max(Ke,0),at=Math.min(at,me.count)):ge!=null&&(Ke=Math.max(Ke,0),at=Math.min(at,ge.count));const dt=at-Ke;if(dt<0||dt===1/0)return;ot.setup(N,V,pe,H,me);let Bt,Ze=de;if(me!==null&&(Bt=K.get(me),Ze=Ye,Ze.setIndex(Bt)),N.isMesh)V.wireframe===!0?(Te.setLineWidth(V.wireframeLinewidth*_t()),Ze.setMode(U.LINES)):Ze.setMode(U.TRIANGLES);else if(N.isLine){let Me=V.linewidth;Me===void 0&&(Me=1),Te.setLineWidth(Me*_t()),N.isLineSegments?Ze.setMode(U.LINES):N.isLineLoop?Ze.setMode(U.LINE_LOOP):Ze.setMode(U.LINE_STRIP)}else N.isPoints?Ze.setMode(U.POINTS):N.isSprite&&Ze.setMode(U.TRIANGLES);if(N.isBatchedMesh)if(N._multiDrawInstances!==null)Ze.renderMultiDrawInstances(N._multiDrawStarts,N._multiDrawCounts,N._multiDrawCount,N._multiDrawInstances);else if(We.get("WEBGL_multi_draw"))Ze.renderMultiDraw(N._multiDrawStarts,N._multiDrawCounts,N._multiDrawCount);else{const Me=N._multiDrawStarts,wn=N._multiDrawCounts,je=N._multiDrawCount,sn=me?K.get(me).bytesPerElement:1,Ni=Se.get(V).currentProgram.getUniforms();for(let Ht=0;Ht<je;Ht++)Ni.setValue(U,"_gl_DrawID",Ht),Ze.render(Me[Ht]/sn,wn[Ht])}else if(N.isInstancedMesh)Ze.renderInstances(Ke,dt,N.count);else if(H.isInstancedBufferGeometry){const Me=H._maxInstanceCount!==void 0?H._maxInstanceCount:1/0,wn=Math.min(H.instanceCount,Me);Ze.renderInstances(Ke,dt,wn)}else Ze.render(Ke,dt)};function Je(T,D,H){T.transparent===!0&&T.side===rt&&T.forceSinglePass===!1?(T.side=kt,T.needsUpdate=!0,wr(T,D,H),T.side=Gn,T.needsUpdate=!0,wr(T,D,H),T.side=rt):wr(T,D,H)}this.compile=function(T,D,H=null){H===null&&(H=T),m=qe.get(H),m.init(D),y.push(m),H.traverseVisible(function(N){N.isLight&&N.layers.test(D.layers)&&(m.pushLight(N),N.castShadow&&m.pushShadow(N))}),T!==H&&T.traverseVisible(function(N){N.isLight&&N.layers.test(D.layers)&&(m.pushLight(N),N.castShadow&&m.pushShadow(N))}),m.setupLights();const V=new Set;return T.traverse(function(N){if(!(N.isMesh||N.isPoints||N.isLine||N.isSprite))return;const ee=N.material;if(ee)if(Array.isArray(ee))for(let ae=0;ae<ee.length;ae++){const pe=ee[ae];Je(pe,H,N),V.add(pe)}else Je(ee,H,N),V.add(ee)}),y.pop(),m=null,V},this.compileAsync=function(T,D,H=null){const V=this.compile(T,D,H);return new Promise(N=>{function ee(){if(V.forEach(function(ae){Se.get(ae).currentProgram.isReady()&&V.delete(ae)}),V.size===0){N(T);return}setTimeout(ee,10)}We.get("KHR_parallel_shader_compile")!==null?ee():setTimeout(ee,10)})};let nn=null;function An(T){nn&&nn(T)}function ql(){_i.stop()}function Kl(){_i.start()}const _i=new df;_i.setAnimationLoop(An),typeof self<"u"&&_i.setContext(self),this.setAnimationLoop=function(T){nn=T,W.setAnimationLoop(T),T===null?_i.stop():_i.start()},W.addEventListener("sessionstart",ql),W.addEventListener("sessionend",Kl),this.render=function(T,D){if(D!==void 0&&D.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(R===!0)return;if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),D.parent===null&&D.matrixWorldAutoUpdate===!0&&D.updateMatrixWorld(),W.enabled===!0&&W.isPresenting===!0&&(W.cameraAutoUpdate===!0&&W.updateCamera(D),D=W.getCamera()),T.isScene===!0&&T.onBeforeRender(x,T,D,P),m=qe.get(T,y.length),m.init(D),y.push(m),Ee.multiplyMatrices(D.projectionMatrix,D.matrixWorldInverse),Y.setFromProjectionMatrix(Ee),fe=this.localClippingEnabled,Q=J.init(this.clippingPlanes,fe),g=ue.get(T,M.length),g.init(),M.push(g),W.enabled===!0&&W.isPresenting===!0){const ee=x.xr.getDepthSensingMesh();ee!==null&&jo(ee,D,-1/0,x.sortObjects)}jo(T,D,0,x.sortObjects),g.finish(),x.sortObjects===!0&&g.sort(te,le),ze=W.enabled===!1||W.isPresenting===!1||W.hasDepthSensing()===!1,ze&&be.addToRenderList(g,T),this.info.render.frame++,Q===!0&&J.beginShadows();const H=m.state.shadowsArray;he.render(H,T,D),Q===!0&&J.endShadows(),this.info.autoReset===!0&&this.info.reset();const V=g.opaque,N=g.transmissive;if(m.setupLights(),D.isArrayCamera){const ee=D.cameras;if(N.length>0)for(let ae=0,pe=ee.length;ae<pe;ae++){const me=ee[ae];Zl(V,N,T,me)}ze&&be.render(T);for(let ae=0,pe=ee.length;ae<pe;ae++){const me=ee[ae];$l(g,T,me,me.viewport)}}else N.length>0&&Zl(V,N,T,D),ze&&be.render(T),$l(g,T,D);P!==null&&(w.updateMultisampleRenderTarget(P),w.updateRenderTargetMipmap(P)),T.isScene===!0&&T.onAfterRender(x,T,D),ot.resetDefaultState(),E=-1,v=null,y.pop(),y.length>0?(m=y[y.length-1],Q===!0&&J.setGlobalState(x.clippingPlanes,m.state.camera)):m=null,M.pop(),M.length>0?g=M[M.length-1]:g=null};function jo(T,D,H,V){if(T.visible===!1)return;if(T.layers.test(D.layers)){if(T.isGroup)H=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(D);else if(T.isLight)m.pushLight(T),T.castShadow&&m.pushShadow(T);else if(T.isSprite){if(!T.frustumCulled||Y.intersectsSprite(T)){V&&Be.setFromMatrixPosition(T.matrixWorld).applyMatrix4(Ee);const ae=q.update(T),pe=T.material;pe.visible&&g.push(T,ae,pe,H,Be.z,null)}}else if((T.isMesh||T.isLine||T.isPoints)&&(!T.frustumCulled||Y.intersectsObject(T))){const ae=q.update(T),pe=T.material;if(V&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),Be.copy(T.boundingSphere.center)):(ae.boundingSphere===null&&ae.computeBoundingSphere(),Be.copy(ae.boundingSphere.center)),Be.applyMatrix4(T.matrixWorld).applyMatrix4(Ee)),Array.isArray(pe)){const me=ae.groups;for(let Ie=0,Ne=me.length;Ie<Ne;Ie++){const ge=me[Ie],Ke=pe[ge.materialIndex];Ke&&Ke.visible&&g.push(T,ae,Ke,H,Be.z,ge)}}else pe.visible&&g.push(T,ae,pe,H,Be.z,null)}}const ee=T.children;for(let ae=0,pe=ee.length;ae<pe;ae++)jo(ee[ae],D,H,V)}function $l(T,D,H,V){const N=T.opaque,ee=T.transmissive,ae=T.transparent;m.setupLightsView(H),Q===!0&&J.setGlobalState(x.clippingPlanes,H),V&&Te.viewport(C.copy(V)),N.length>0&&Ar(N,D,H),ee.length>0&&Ar(ee,D,H),ae.length>0&&Ar(ae,D,H),Te.buffers.depth.setTest(!0),Te.buffers.depth.setMask(!0),Te.buffers.color.setMask(!0),Te.setPolygonOffset(!1)}function Zl(T,D,H,V){if((H.isScene===!0?H.overrideMaterial:null)!==null)return;m.state.transmissionRenderTarget[V.id]===void 0&&(m.state.transmissionRenderTarget[V.id]=new Li(1,1,{generateMipmaps:!0,type:We.has("EXT_color_buffer_half_float")||We.has("EXT_color_buffer_float")?yr:Wn,minFilter:Fn,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Ge.workingColorSpace}));const ee=m.state.transmissionRenderTarget[V.id],ae=V.viewport||C;ee.setSize(ae.z,ae.w);const pe=x.getRenderTarget();x.setRenderTarget(ee),x.getClearColor(z),X=x.getClearAlpha(),X<1&&x.setClearColor(16777215,.5),x.clear(),ze&&be.render(H);const me=x.toneMapping;x.toneMapping=di;const Ie=V.viewport;if(V.viewport!==void 0&&(V.viewport=void 0),m.setupLightsView(V),Q===!0&&J.setGlobalState(x.clippingPlanes,V),Ar(T,H,V),w.updateMultisampleRenderTarget(ee),w.updateRenderTargetMipmap(ee),We.has("WEBGL_multisampled_render_to_texture")===!1){let Ne=!1;for(let ge=0,Ke=D.length;ge<Ke;ge++){const at=D[ge],dt=at.object,Bt=at.geometry,Ze=at.material,Me=at.group;if(Ze.side===rt&&dt.layers.test(V.layers)){const wn=Ze.side;Ze.side=kt,Ze.needsUpdate=!0,jl(dt,H,V,Bt,Ze,Me),Ze.side=wn,Ze.needsUpdate=!0,Ne=!0}}Ne===!0&&(w.updateMultisampleRenderTarget(ee),w.updateRenderTargetMipmap(ee))}x.setRenderTarget(pe),x.setClearColor(z,X),Ie!==void 0&&(V.viewport=Ie),x.toneMapping=me}function Ar(T,D,H){const V=D.isScene===!0?D.overrideMaterial:null;for(let N=0,ee=T.length;N<ee;N++){const ae=T[N],pe=ae.object,me=ae.geometry,Ie=V===null?ae.material:V,Ne=ae.group;pe.layers.test(H.layers)&&jl(pe,D,H,me,Ie,Ne)}}function jl(T,D,H,V,N,ee){T.onBeforeRender(x,D,H,V,N,ee),T.modelViewMatrix.multiplyMatrices(H.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),N.onBeforeRender(x,D,H,V,T,ee),N.transparent===!0&&N.side===rt&&N.forceSinglePass===!1?(N.side=kt,N.needsUpdate=!0,x.renderBufferDirect(H,D,V,N,T,ee),N.side=Gn,N.needsUpdate=!0,x.renderBufferDirect(H,D,V,N,T,ee),N.side=rt):x.renderBufferDirect(H,D,V,N,T,ee),T.onAfterRender(x,D,H,V,N,ee)}function wr(T,D,H){D.isScene!==!0&&(D=ke);const V=Se.get(T),N=m.state.lights,ee=m.state.shadowsArray,ae=N.state.version,pe=xe.getParameters(T,N.state,ee,D,H),me=xe.getProgramCacheKey(pe);let Ie=V.programs;V.environment=T.isMeshStandardMaterial?D.environment:null,V.fog=D.fog,V.envMap=(T.isMeshStandardMaterial?B:S).get(T.envMap||V.environment),V.envMapRotation=V.environment!==null&&T.envMap===null?D.environmentRotation:T.envMapRotation,Ie===void 0&&(T.addEventListener("dispose",De),Ie=new Map,V.programs=Ie);let Ne=Ie.get(me);if(Ne!==void 0){if(V.currentProgram===Ne&&V.lightsStateVersion===ae)return Ql(T,pe),Ne}else pe.uniforms=xe.getUniforms(T),T.onBeforeCompile(pe,x),Ne=xe.acquireProgram(pe,me),Ie.set(me,Ne),V.uniforms=pe.uniforms;const ge=V.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(ge.clippingPlanes=J.uniform),Ql(T,pe),V.needsLights=sm(T),V.lightsStateVersion=ae,V.needsLights&&(ge.ambientLightColor.value=N.state.ambient,ge.lightProbe.value=N.state.probe,ge.directionalLights.value=N.state.directional,ge.directionalLightShadows.value=N.state.directionalShadow,ge.spotLights.value=N.state.spot,ge.spotLightShadows.value=N.state.spotShadow,ge.rectAreaLights.value=N.state.rectArea,ge.ltc_1.value=N.state.rectAreaLTC1,ge.ltc_2.value=N.state.rectAreaLTC2,ge.pointLights.value=N.state.point,ge.pointLightShadows.value=N.state.pointShadow,ge.hemisphereLights.value=N.state.hemi,ge.directionalShadowMap.value=N.state.directionalShadowMap,ge.directionalShadowMatrix.value=N.state.directionalShadowMatrix,ge.spotShadowMap.value=N.state.spotShadowMap,ge.spotLightMatrix.value=N.state.spotLightMatrix,ge.spotLightMap.value=N.state.spotLightMap,ge.pointShadowMap.value=N.state.pointShadowMap,ge.pointShadowMatrix.value=N.state.pointShadowMatrix),V.currentProgram=Ne,V.uniformsList=null,Ne}function Jl(T){if(T.uniformsList===null){const D=T.currentProgram.getUniforms();T.uniformsList=vo.seqWithValue(D.seq,T.uniforms)}return T.uniformsList}function Ql(T,D){const H=Se.get(T);H.outputColorSpace=D.outputColorSpace,H.batching=D.batching,H.batchingColor=D.batchingColor,H.instancing=D.instancing,H.instancingColor=D.instancingColor,H.instancingMorph=D.instancingMorph,H.skinning=D.skinning,H.morphTargets=D.morphTargets,H.morphNormals=D.morphNormals,H.morphColors=D.morphColors,H.morphTargetsCount=D.morphTargetsCount,H.numClippingPlanes=D.numClippingPlanes,H.numIntersection=D.numClipIntersection,H.vertexAlphas=D.vertexAlphas,H.vertexTangents=D.vertexTangents,H.toneMapping=D.toneMapping}function nm(T,D,H,V,N){D.isScene!==!0&&(D=ke),w.resetTextureUnits();const ee=D.fog,ae=V.isMeshStandardMaterial?D.environment:null,pe=P===null?x.outputColorSpace:P.isXRRenderTarget===!0?P.texture.colorSpace:Ot,me=(V.isMeshStandardMaterial?B:S).get(V.envMap||ae),Ie=V.vertexColors===!0&&!!H.attributes.color&&H.attributes.color.itemSize===4,Ne=!!H.attributes.tangent&&(!!V.normalMap||V.anisotropy>0),ge=!!H.morphAttributes.position,Ke=!!H.morphAttributes.normal,at=!!H.morphAttributes.color;let dt=di;V.toneMapped&&(P===null||P.isXRRenderTarget===!0)&&(dt=x.toneMapping);const Bt=H.morphAttributes.position||H.morphAttributes.normal||H.morphAttributes.color,Ze=Bt!==void 0?Bt.length:0,Me=Se.get(V),wn=m.state.lights;if(Q===!0&&(fe===!0||T!==v)){const Kt=T===v&&V.id===E;J.setState(V,T,Kt)}let je=!1;V.version===Me.__version?(Me.needsLights&&Me.lightsStateVersion!==wn.state.version||Me.outputColorSpace!==pe||N.isBatchedMesh&&Me.batching===!1||!N.isBatchedMesh&&Me.batching===!0||N.isBatchedMesh&&Me.batchingColor===!0&&N.colorTexture===null||N.isBatchedMesh&&Me.batchingColor===!1&&N.colorTexture!==null||N.isInstancedMesh&&Me.instancing===!1||!N.isInstancedMesh&&Me.instancing===!0||N.isSkinnedMesh&&Me.skinning===!1||!N.isSkinnedMesh&&Me.skinning===!0||N.isInstancedMesh&&Me.instancingColor===!0&&N.instanceColor===null||N.isInstancedMesh&&Me.instancingColor===!1&&N.instanceColor!==null||N.isInstancedMesh&&Me.instancingMorph===!0&&N.morphTexture===null||N.isInstancedMesh&&Me.instancingMorph===!1&&N.morphTexture!==null||Me.envMap!==me||V.fog===!0&&Me.fog!==ee||Me.numClippingPlanes!==void 0&&(Me.numClippingPlanes!==J.numPlanes||Me.numIntersection!==J.numIntersection)||Me.vertexAlphas!==Ie||Me.vertexTangents!==Ne||Me.morphTargets!==ge||Me.morphNormals!==Ke||Me.morphColors!==at||Me.toneMapping!==dt||Me.morphTargetsCount!==Ze)&&(je=!0):(je=!0,Me.__version=V.version);let sn=Me.currentProgram;je===!0&&(sn=wr(V,D,N));let Ni=!1,Ht=!1,Os=!1;const ft=sn.getUniforms(),pn=Me.uniforms;if(Te.useProgram(sn.program)&&(Ni=!0,Ht=!0,Os=!0),V.id!==E&&(E=V.id,Ht=!0),Ni||v!==T){Te.buffers.depth.getReversed()?(ie.copy(T.projectionMatrix),mg(ie),gg(ie),ft.setValue(U,"projectionMatrix",ie)):ft.setValue(U,"projectionMatrix",T.projectionMatrix),ft.setValue(U,"viewMatrix",T.matrixWorldInverse);const Kn=ft.map.cameraPosition;Kn!==void 0&&Kn.setValue(U,Pe.setFromMatrixPosition(T.matrixWorld)),Xe.logarithmicDepthBuffer&&ft.setValue(U,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(V.isMeshPhongMaterial||V.isMeshToonMaterial||V.isMeshLambertMaterial||V.isMeshBasicMaterial||V.isMeshStandardMaterial||V.isShaderMaterial)&&ft.setValue(U,"isOrthographic",T.isOrthographicCamera===!0),v!==T&&(v=T,Ht=!0,Os=!0)}if(N.isSkinnedMesh){ft.setOptional(U,N,"bindMatrix"),ft.setOptional(U,N,"bindMatrixInverse");const Kt=N.skeleton;Kt&&(Kt.boneTexture===null&&Kt.computeBoneTexture(),ft.setValue(U,"boneTexture",Kt.boneTexture,w))}N.isBatchedMesh&&(ft.setOptional(U,N,"batchingTexture"),ft.setValue(U,"batchingTexture",N._matricesTexture,w),ft.setOptional(U,N,"batchingIdTexture"),ft.setValue(U,"batchingIdTexture",N._indirectTexture,w),ft.setOptional(U,N,"batchingColorTexture"),N._colorsTexture!==null&&ft.setValue(U,"batchingColorTexture",N._colorsTexture,w));const Fs=H.morphAttributes;if((Fs.position!==void 0||Fs.normal!==void 0||Fs.color!==void 0)&&Re.update(N,H,sn),(Ht||Me.receiveShadow!==N.receiveShadow)&&(Me.receiveShadow=N.receiveShadow,ft.setValue(U,"receiveShadow",N.receiveShadow)),V.isMeshGouraudMaterial&&V.envMap!==null&&(pn.envMap.value=me,pn.flipEnvMap.value=me.isCubeTexture&&me.isRenderTargetTexture===!1?-1:1),V.isMeshStandardMaterial&&V.envMap===null&&D.environment!==null&&(pn.envMapIntensity.value=D.environmentIntensity),Ht&&(ft.setValue(U,"toneMappingExposure",x.toneMappingExposure),Me.needsLights&&im(pn,Os),ee&&V.fog===!0&&re.refreshFogUniforms(pn,ee),re.refreshMaterialUniforms(pn,V,G,Z,m.state.transmissionRenderTarget[T.id]),vo.upload(U,Jl(Me),pn,w)),V.isShaderMaterial&&V.uniformsNeedUpdate===!0&&(vo.upload(U,Jl(Me),pn,w),V.uniformsNeedUpdate=!1),V.isSpriteMaterial&&ft.setValue(U,"center",N.center),ft.setValue(U,"modelViewMatrix",N.modelViewMatrix),ft.setValue(U,"normalMatrix",N.normalMatrix),ft.setValue(U,"modelMatrix",N.matrixWorld),V.isShaderMaterial||V.isRawShaderMaterial){const Kt=V.uniformsGroups;for(let Kn=0,$n=Kt.length;Kn<$n;Kn++){const eu=Kt[Kn];L.update(eu,sn),L.bind(eu,sn)}}return sn}function im(T,D){T.ambientLightColor.needsUpdate=D,T.lightProbe.needsUpdate=D,T.directionalLights.needsUpdate=D,T.directionalLightShadows.needsUpdate=D,T.pointLights.needsUpdate=D,T.pointLightShadows.needsUpdate=D,T.spotLights.needsUpdate=D,T.spotLightShadows.needsUpdate=D,T.rectAreaLights.needsUpdate=D,T.hemisphereLights.needsUpdate=D}function sm(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return b},this.getActiveMipmapLevel=function(){return A},this.getRenderTarget=function(){return P},this.setRenderTargetTextures=function(T,D,H){Se.get(T.texture).__webglTexture=D,Se.get(T.depthTexture).__webglTexture=H;const V=Se.get(T);V.__hasExternalTextures=!0,V.__autoAllocateDepthBuffer=H===void 0,V.__autoAllocateDepthBuffer||We.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),V.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(T,D){const H=Se.get(T);H.__webglFramebuffer=D,H.__useDefaultFramebuffer=D===void 0},this.setRenderTarget=function(T,D=0,H=0){P=T,b=D,A=H;let V=!0,N=null,ee=!1,ae=!1;if(T){const me=Se.get(T);if(me.__useDefaultFramebuffer!==void 0)Te.bindFramebuffer(U.FRAMEBUFFER,null),V=!1;else if(me.__webglFramebuffer===void 0)w.setupRenderTarget(T);else if(me.__hasExternalTextures)w.rebindTextures(T,Se.get(T.texture).__webglTexture,Se.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){const ge=T.depthTexture;if(me.__boundDepthTexture!==ge){if(ge!==null&&Se.has(ge)&&(T.width!==ge.image.width||T.height!==ge.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");w.setupDepthRenderbuffer(T)}}const Ie=T.texture;(Ie.isData3DTexture||Ie.isDataArrayTexture||Ie.isCompressedArrayTexture)&&(ae=!0);const Ne=Se.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(Ne[D])?N=Ne[D][H]:N=Ne[D],ee=!0):T.samples>0&&w.useMultisampledRTT(T)===!1?N=Se.get(T).__webglMultisampledFramebuffer:Array.isArray(Ne)?N=Ne[H]:N=Ne,C.copy(T.viewport),F.copy(T.scissor),O=T.scissorTest}else C.copy(_e).multiplyScalar(G).floor(),F.copy(Le).multiplyScalar(G).floor(),O=Ve;if(Te.bindFramebuffer(U.FRAMEBUFFER,N)&&V&&Te.drawBuffers(T,N),Te.viewport(C),Te.scissor(F),Te.setScissorTest(O),ee){const me=Se.get(T.texture);U.framebufferTexture2D(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_CUBE_MAP_POSITIVE_X+D,me.__webglTexture,H)}else if(ae){const me=Se.get(T.texture),Ie=D||0;U.framebufferTextureLayer(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,me.__webglTexture,H||0,Ie)}E=-1},this.readRenderTargetPixels=function(T,D,H,V,N,ee,ae){if(!(T&&T.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let pe=Se.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ae!==void 0&&(pe=pe[ae]),pe){Te.bindFramebuffer(U.FRAMEBUFFER,pe);try{const me=T.texture,Ie=me.format,Ne=me.type;if(!Xe.textureFormatReadable(Ie)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Xe.textureTypeReadable(Ne)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}D>=0&&D<=T.width-V&&H>=0&&H<=T.height-N&&U.readPixels(D,H,V,N,Oe.convert(Ie),Oe.convert(Ne),ee)}finally{const me=P!==null?Se.get(P).__webglFramebuffer:null;Te.bindFramebuffer(U.FRAMEBUFFER,me)}}},this.readRenderTargetPixelsAsync=async function(T,D,H,V,N,ee,ae){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let pe=Se.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ae!==void 0&&(pe=pe[ae]),pe){const me=T.texture,Ie=me.format,Ne=me.type;if(!Xe.textureFormatReadable(Ie))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Xe.textureTypeReadable(Ne))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(D>=0&&D<=T.width-V&&H>=0&&H<=T.height-N){Te.bindFramebuffer(U.FRAMEBUFFER,pe);const ge=U.createBuffer();U.bindBuffer(U.PIXEL_PACK_BUFFER,ge),U.bufferData(U.PIXEL_PACK_BUFFER,ee.byteLength,U.STREAM_READ),U.readPixels(D,H,V,N,Oe.convert(Ie),Oe.convert(Ne),0);const Ke=P!==null?Se.get(P).__webglFramebuffer:null;Te.bindFramebuffer(U.FRAMEBUFFER,Ke);const at=U.fenceSync(U.SYNC_GPU_COMMANDS_COMPLETE,0);return U.flush(),await pg(U,at,4),U.bindBuffer(U.PIXEL_PACK_BUFFER,ge),U.getBufferSubData(U.PIXEL_PACK_BUFFER,0,ee),U.deleteBuffer(ge),U.deleteSync(at),ee}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(T,D=null,H=0){T.isTexture!==!0&&(nr("WebGLRenderer: copyFramebufferToTexture function signature has changed."),D=arguments[0]||null,T=arguments[1]);const V=Math.pow(2,-H),N=Math.floor(T.image.width*V),ee=Math.floor(T.image.height*V),ae=D!==null?D.x:0,pe=D!==null?D.y:0;w.setTexture2D(T,0),U.copyTexSubImage2D(U.TEXTURE_2D,H,0,0,ae,pe,N,ee),Te.unbindTexture()},this.copyTextureToTexture=function(T,D,H=null,V=null,N=0){T.isTexture!==!0&&(nr("WebGLRenderer: copyTextureToTexture function signature has changed."),V=arguments[0]||null,T=arguments[1],D=arguments[2],N=arguments[3]||0,H=null);let ee,ae,pe,me,Ie,Ne,ge,Ke,at;const dt=T.isCompressedTexture?T.mipmaps[N]:T.image;H!==null?(ee=H.max.x-H.min.x,ae=H.max.y-H.min.y,pe=H.isBox3?H.max.z-H.min.z:1,me=H.min.x,Ie=H.min.y,Ne=H.isBox3?H.min.z:0):(ee=dt.width,ae=dt.height,pe=dt.depth||1,me=0,Ie=0,Ne=0),V!==null?(ge=V.x,Ke=V.y,at=V.z):(ge=0,Ke=0,at=0);const Bt=Oe.convert(D.format),Ze=Oe.convert(D.type);let Me;D.isData3DTexture?(w.setTexture3D(D,0),Me=U.TEXTURE_3D):D.isDataArrayTexture||D.isCompressedArrayTexture?(w.setTexture2DArray(D,0),Me=U.TEXTURE_2D_ARRAY):(w.setTexture2D(D,0),Me=U.TEXTURE_2D),U.pixelStorei(U.UNPACK_FLIP_Y_WEBGL,D.flipY),U.pixelStorei(U.UNPACK_PREMULTIPLY_ALPHA_WEBGL,D.premultiplyAlpha),U.pixelStorei(U.UNPACK_ALIGNMENT,D.unpackAlignment);const wn=U.getParameter(U.UNPACK_ROW_LENGTH),je=U.getParameter(U.UNPACK_IMAGE_HEIGHT),sn=U.getParameter(U.UNPACK_SKIP_PIXELS),Ni=U.getParameter(U.UNPACK_SKIP_ROWS),Ht=U.getParameter(U.UNPACK_SKIP_IMAGES);U.pixelStorei(U.UNPACK_ROW_LENGTH,dt.width),U.pixelStorei(U.UNPACK_IMAGE_HEIGHT,dt.height),U.pixelStorei(U.UNPACK_SKIP_PIXELS,me),U.pixelStorei(U.UNPACK_SKIP_ROWS,Ie),U.pixelStorei(U.UNPACK_SKIP_IMAGES,Ne);const Os=T.isDataArrayTexture||T.isData3DTexture,ft=D.isDataArrayTexture||D.isData3DTexture;if(T.isRenderTargetTexture||T.isDepthTexture){const pn=Se.get(T),Fs=Se.get(D),Kt=Se.get(pn.__renderTarget),Kn=Se.get(Fs.__renderTarget);Te.bindFramebuffer(U.READ_FRAMEBUFFER,Kt.__webglFramebuffer),Te.bindFramebuffer(U.DRAW_FRAMEBUFFER,Kn.__webglFramebuffer);for(let $n=0;$n<pe;$n++)Os&&U.framebufferTextureLayer(U.READ_FRAMEBUFFER,U.COLOR_ATTACHMENT0,Se.get(T).__webglTexture,N,Ne+$n),T.isDepthTexture?(ft&&U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER,U.COLOR_ATTACHMENT0,Se.get(D).__webglTexture,N,at+$n),U.blitFramebuffer(me,Ie,ee,ae,ge,Ke,ee,ae,U.DEPTH_BUFFER_BIT,U.NEAREST)):ft?U.copyTexSubImage3D(Me,N,ge,Ke,at+$n,me,Ie,ee,ae):U.copyTexSubImage2D(Me,N,ge,Ke,at+$n,me,Ie,ee,ae);Te.bindFramebuffer(U.READ_FRAMEBUFFER,null),Te.bindFramebuffer(U.DRAW_FRAMEBUFFER,null)}else ft?T.isDataTexture||T.isData3DTexture?U.texSubImage3D(Me,N,ge,Ke,at,ee,ae,pe,Bt,Ze,dt.data):D.isCompressedArrayTexture?U.compressedTexSubImage3D(Me,N,ge,Ke,at,ee,ae,pe,Bt,dt.data):U.texSubImage3D(Me,N,ge,Ke,at,ee,ae,pe,Bt,Ze,dt):T.isDataTexture?U.texSubImage2D(U.TEXTURE_2D,N,ge,Ke,ee,ae,Bt,Ze,dt.data):T.isCompressedTexture?U.compressedTexSubImage2D(U.TEXTURE_2D,N,ge,Ke,dt.width,dt.height,Bt,dt.data):U.texSubImage2D(U.TEXTURE_2D,N,ge,Ke,ee,ae,Bt,Ze,dt);U.pixelStorei(U.UNPACK_ROW_LENGTH,wn),U.pixelStorei(U.UNPACK_IMAGE_HEIGHT,je),U.pixelStorei(U.UNPACK_SKIP_PIXELS,sn),U.pixelStorei(U.UNPACK_SKIP_ROWS,Ni),U.pixelStorei(U.UNPACK_SKIP_IMAGES,Ht),N===0&&D.generateMipmaps&&U.generateMipmap(Me),Te.unbindTexture()},this.copyTextureToTexture3D=function(T,D,H=null,V=null,N=0){return T.isTexture!==!0&&(nr("WebGLRenderer: copyTextureToTexture3D function signature has changed."),H=arguments[0]||null,V=arguments[1]||null,T=arguments[2],D=arguments[3],N=arguments[4]||0),nr('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(T,D,H,V,N)},this.initRenderTarget=function(T){Se.get(T).__webglFramebuffer===void 0&&w.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?w.setTextureCube(T,0):T.isData3DTexture?w.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?w.setTexture2DArray(T,0):w.setTexture2D(T,0),Te.unbindTexture()},this.resetState=function(){b=0,A=0,P=null,Te.reset(),ot.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Bn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorspace=Ge._getDrawingBufferColorSpace(e),t.unpackColorSpace=Ge._getUnpackColorSpace()}}class xf{constructor(e,t=1,n=1e3){this.isFog=!0,this.name="",this.color=new ve(e),this.near=t,this.far=n}clone(){return new xf(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class OR extends st{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new fn,this.environmentIntensity=1,this.environmentRotation=new fn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}}class Mf{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=Dc,this.updateRanges=[],this.version=0,this.uuid=hn()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=hn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const t=new this.array.constructor(e.arrayBuffers[this.array.buffer._uuid]),n=new this.constructor(t,this.stride);return n.setUsage(this.usage),n}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){return e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=hn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const Nt=new I;class gr{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)Nt.fromBufferAttribute(this,t),Nt.applyMatrix4(e),this.setXYZ(t,Nt.x,Nt.y,Nt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Nt.fromBufferAttribute(this,t),Nt.applyNormalMatrix(e),this.setXYZ(t,Nt.x,Nt.y,Nt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Nt.fromBufferAttribute(this,t),Nt.transformDirection(e),this.setXYZ(t,Nt.x,Nt.y,Nt.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=ln(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=Qe(n,this.array)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=Qe(t,this.array)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=Qe(t,this.array)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=Qe(t,this.array)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=Qe(t,this.array)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=ln(t,this.array)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=ln(t,this.array)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=ln(t,this.array)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=ln(t,this.array)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=Qe(t,this.array),n=Qe(n,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=Qe(t,this.array),n=Qe(n,this.array),s=Qe(s,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=Qe(t,this.array),n=Qe(n,this.array),s=Qe(s,this.array),r=Qe(r,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new ct(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new gr(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class bv extends en{static get type(){return"SpriteMaterial"}constructor(e){super(),this.isSpriteMaterial=!0,this.color=new ve(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}let $i;const Vs=new I,Zi=new I,ji=new I,Ji=new Ce,Gs=new Ce,vf=new we,Kr=new I,Ws=new I,$r=new I,ih=new Ce,Aa=new Ce,sh=new Ce;class FR extends st{constructor(e=new bv){if(super(),this.isSprite=!0,this.type="Sprite",$i===void 0){$i=new xt;const t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new Mf(t,5);$i.setIndex([0,1,2,0,2,3]),$i.setAttribute("position",new gr(n,3,0,!1)),$i.setAttribute("uv",new gr(n,2,3,!1))}this.geometry=$i,this.material=e,this.center=new Ce(.5,.5)}raycast(e,t){e.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Zi.setFromMatrixScale(this.matrixWorld),vf.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),ji.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Zi.multiplyScalar(-ji.z);const n=this.material.rotation;let s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));const o=this.center;Zr(Kr.set(-.5,-.5,0),ji,o,Zi,s,r),Zr(Ws.set(.5,-.5,0),ji,o,Zi,s,r),Zr($r.set(.5,.5,0),ji,o,Zi,s,r),ih.set(0,0),Aa.set(1,0),sh.set(1,1);let a=e.ray.intersectTriangle(Kr,Ws,$r,!1,Vs);if(a===null&&(Zr(Ws.set(-.5,.5,0),ji,o,Zi,s,r),Aa.set(0,1),a=e.ray.intersectTriangle(Kr,$r,Ws,!1,Vs),a===null))return;const c=e.ray.origin.distanceTo(Vs);c<e.near||c>e.far||t.push({distance:c,point:Vs.clone(),uv:Jt.getInterpolation(Vs,Kr,Ws,$r,ih,Aa,sh,new Ce),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}}function Zr(i,e,t,n,s,r){Ji.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?(Gs.x=r*Ji.x-s*Ji.y,Gs.y=s*Ji.x+r*Ji.y):Gs.copy(Ji),i.copy(e),i.x+=Gs.x,i.y+=Gs.y,i.applyMatrix4(vf)}const rh=new I,oh=new $e,ah=new $e,Av=new I,ch=new we,jr=new I,wa=new En,lh=new we,Ra=new Sr;class wv extends lt{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=ru,this.bindMatrix=new we,this.bindMatrixInverse=new we,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){const e=this.geometry;this.boundingBox===null&&(this.boundingBox=new tn),this.boundingBox.makeEmpty();const t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,jr),this.boundingBox.expandByPoint(jr)}computeBoundingSphere(){const e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new En),this.boundingSphere.makeEmpty();const t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,jr),this.boundingSphere.expandByPoint(jr)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}raycast(e,t){const n=this.material,s=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),wa.copy(this.boundingSphere),wa.applyMatrix4(s),e.ray.intersectsSphere(wa)!==!1&&(lh.copy(s).invert(),Ra.copy(e.ray).applyMatrix4(lh),!(this.boundingBox!==null&&Ra.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(e,t,Ra)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){const e=new $e,t=this.geometry.attributes.skinWeight;for(let n=0,s=t.count;n<s;n++){e.fromBufferAttribute(t,n);const r=1/e.manhattanLength();r!==1/0?e.multiplyScalar(r):e.set(1,0,0,0),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===ru?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===Um?this.bindMatrixInverse.copy(this.bindMatrix).invert():console.warn("THREE.SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(e,t){const n=this.skeleton,s=this.geometry;oh.fromBufferAttribute(s.attributes.skinIndex,e),ah.fromBufferAttribute(s.attributes.skinWeight,e),rh.copy(t).applyMatrix4(this.bindMatrix),t.set(0,0,0);for(let r=0;r<4;r++){const o=ah.getComponent(r);if(o!==0){const a=oh.getComponent(r);ch.multiplyMatrices(n.bones[a].matrixWorld,n.boneInverses[a]),t.addScaledVector(Av.copy(rh).applyMatrix4(ch),o)}}return t.applyMatrix4(this.bindMatrixInverse)}}class yf extends st{constructor(){super(),this.isBone=!0,this.type="Bone"}}class pl extends yt{constructor(e=null,t=1,n=1,s,r,o,a,c,l=wt,u=wt,h,d){super(null,o,a,c,l,u,s,r,h,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}const uh=new we,Rv=new we;class ml{constructor(e=[],t=[]){this.uuid=hn(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.boneTexture=null,this.init()}init(){const e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){console.warn("THREE.Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,s=this.bones.length;n<s;n++)this.boneInverses.push(new we)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){const n=new we;this.bones[e]&&n.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){const n=this.bones[e];n&&n.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){const n=this.bones[e];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){const e=this.bones,t=this.boneInverses,n=this.boneMatrices,s=this.boneTexture;for(let r=0,o=e.length;r<o;r++){const a=e[r]?e[r].matrixWorld:Rv;uh.multiplyMatrices(a,t[r]),uh.toArray(n,r*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new ml(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);const t=new Float32Array(e*e*4);t.set(this.boneMatrices);const n=new pl(t,e,e,Qt,un);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){const s=this.bones[t];if(s.name===e)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,s=e.bones.length;n<s;n++){const r=e.bones[n];let o=t[r];o===void 0&&(console.warn("THREE.Skeleton: No bone found with UUID:",r),o=new yf),this.bones.push(o),this.boneInverses.push(new we().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){const e={metadata:{version:4.6,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};e.uuid=this.uuid;const t=this.bones,n=this.boneInverses;for(let s=0,r=t.length;s<r;s++){const o=t[s];e.bones.push(o.uuid);const a=n[s];e.boneInverses.push(a.toArray())}return e}}class Uc extends ct{constructor(e,t,n,s=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const Qi=new we,hh=new we,Jr=[],dh=new tn,Cv=new we,Xs=new lt,Ys=new En;class zo extends lt{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Uc(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,Cv)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new tn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Qi),dh.copy(e.boundingBox).applyMatrix4(Qi),this.boundingBox.union(dh)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new En),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Qi),Ys.copy(e.boundingSphere).applyMatrix4(Qi),this.boundingSphere.union(Ys)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){const n=t.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=e*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(e,t){const n=this.matrixWorld,s=this.count;if(Xs.geometry=this.geometry,Xs.material=this.material,Xs.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ys.copy(this.boundingSphere),Ys.applyMatrix4(n),e.ray.intersectsSphere(Ys)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Qi),hh.multiplyMatrices(n,Qi),Xs.matrixWorld=hh,Xs.raycast(e,Jr);for(let o=0,a=Jr.length;o<a;o++){const c=Jr[o];c.instanceId=r,c.object=this,t.push(c)}Jr.length=0}}setColorAt(e,t){this.instanceColor===null&&(this.instanceColor=new Uc(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3)}setMatrixAt(e,t){t.toArray(this.instanceMatrix.array,e*16)}setMorphAt(e,t){const n=t.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new pl(new Float32Array(s*this.count),s,this.count,sl,un));const r=this.morphTexture.source.data.data;let o=0;for(let l=0;l<n.length;l++)o+=n[l];const a=this.geometry.morphTargetsRelative?1:1-o,c=s*e;r[c]=a,r.set(n,c+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}class Sf extends en{static get type(){return"LineBasicMaterial"}constructor(e){super(),this.isLineBasicMaterial=!0,this.color=new ve(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}}const bo=new I,Ao=new I,fh=new we,qs=new Sr,Qr=new En,Ca=new I,ph=new I;class gl extends st{constructor(e=new xt,t=new Sf){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){const e=this.geometry;if(e.index===null){const t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)bo.fromBufferAttribute(t,s-1),Ao.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=bo.distanceTo(Ao);e.setAttribute("lineDistance",new it(n,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(e,t){const n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Qr.copy(n.boundingSphere),Qr.applyMatrix4(s),Qr.radius+=r,e.ray.intersectsSphere(Qr)===!1)return;fh.copy(s).invert(),qs.copy(e.ray).applyMatrix4(fh);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=this.isLineSegments?2:1,u=n.index,d=n.attributes.position;if(u!==null){const f=Math.max(0,o.start),p=Math.min(u.count,o.start+o.count);for(let _=f,g=p-1;_<g;_+=l){const m=u.getX(_),M=u.getX(_+1),y=eo(this,e,qs,c,m,M);y&&t.push(y)}if(this.isLineLoop){const _=u.getX(p-1),g=u.getX(f),m=eo(this,e,qs,c,_,g);m&&t.push(m)}}else{const f=Math.max(0,o.start),p=Math.min(d.count,o.start+o.count);for(let _=f,g=p-1;_<g;_+=l){const m=eo(this,e,qs,c,_,_+1);m&&t.push(m)}if(this.isLineLoop){const _=eo(this,e,qs,c,p-1,f);_&&t.push(_)}}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){const a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function eo(i,e,t,n,s,r){const o=i.geometry.attributes.position;if(bo.fromBufferAttribute(o,s),Ao.fromBufferAttribute(o,r),t.distanceSqToSegment(bo,Ao,Ca,ph)>n)return;Ca.applyMatrix4(i.matrixWorld);const c=e.ray.origin.distanceTo(Ca);if(!(c<e.near||c>e.far))return{distance:c,point:ph.clone().applyMatrix4(i.matrixWorld),index:s,face:null,faceIndex:null,barycoord:null,object:i}}const mh=new I,gh=new I;class Pv extends gl{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){const e=this.geometry;if(e.index===null){const t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)mh.fromBufferAttribute(t,s),gh.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+mh.distanceTo(gh);e.setAttribute("lineDistance",new it(n,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}}class Iv extends gl{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type="LineLoop"}}class Ef extends en{static get type(){return"PointsMaterial"}constructor(e){super(),this.isPointsMaterial=!0,this.color=new ve(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}const _h=new we,Oc=new Sr,to=new En,no=new I;class Lv extends st{constructor(e=new xt,t=new Ef){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}raycast(e,t){const n=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),to.copy(n.boundingSphere),to.applyMatrix4(s),to.radius+=r,e.ray.intersectsSphere(to)===!1)return;_h.copy(s).invert(),Oc.copy(e.ray).applyMatrix4(_h);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=n.index,h=n.attributes.position;if(l!==null){const d=Math.max(0,o.start),f=Math.min(l.count,o.start+o.count);for(let p=d,_=f;p<_;p++){const g=l.getX(p);no.fromBufferAttribute(h,g),xh(no,g,c,s,e,t,this)}}else{const d=Math.max(0,o.start),f=Math.min(h.count,o.start+o.count);for(let p=d,_=f;p<_;p++)no.fromBufferAttribute(h,p),xh(no,p,c,s,e,t,this)}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){const a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function xh(i,e,t,n,s,r,o){const a=Oc.distanceSqToPoint(i);if(a<t){const c=new I;Oc.closestPointToPoint(i,c),c.applyMatrix4(n);const l=s.ray.origin.distanceTo(c);if(l<s.near||l>s.far)return;r.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:e,face:null,faceIndex:null,barycoord:null,object:o})}}class Dv extends yt{constructor(e,t,n,s,r,o,a,c,l){super(e,t,n,s,r,o,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}}class Tf extends xt{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);const r=[],o=[],a=[],c=[],l=new I,u=new Ce;o.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let h=0,d=3;h<=t;h++,d+=3){const f=n+h/t*s;l.x=e*Math.cos(f),l.y=e*Math.sin(f),o.push(l.x,l.y,l.z),a.push(0,0,1),u.x=(o[d]/e+1)/2,u.y=(o[d+1]/e+1)/2,c.push(u.x,u.y)}for(let h=1;h<=t;h++)r.push(h,h+1,0);this.setIndex(r),this.setAttribute("position",new it(o,3)),this.setAttribute("normal",new it(a,3)),this.setAttribute("uv",new it(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Tf(e.radius,e.segments,e.thetaStart,e.thetaLength)}}class _l extends xt{constructor(e=1,t=1,n=1,s=32,r=1,o=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:c};const l=this;s=Math.floor(s),r=Math.floor(r);const u=[],h=[],d=[],f=[];let p=0;const _=[],g=n/2;let m=0;M(),o===!1&&(e>0&&y(!0),t>0&&y(!1)),this.setIndex(u),this.setAttribute("position",new it(h,3)),this.setAttribute("normal",new it(d,3)),this.setAttribute("uv",new it(f,2));function M(){const x=new I,R=new I;let b=0;const A=(t-e)/n;for(let P=0;P<=r;P++){const E=[],v=P/r,C=v*(t-e)+e;for(let F=0;F<=s;F++){const O=F/s,z=O*c+a,X=Math.sin(z),k=Math.cos(z);R.x=C*X,R.y=-v*n+g,R.z=C*k,h.push(R.x,R.y,R.z),x.set(X,A,k).normalize(),d.push(x.x,x.y,x.z),f.push(O,1-v),E.push(p++)}_.push(E)}for(let P=0;P<s;P++)for(let E=0;E<r;E++){const v=_[E][P],C=_[E+1][P],F=_[E+1][P+1],O=_[E][P+1];(e>0||E!==0)&&(u.push(v,C,O),b+=3),(t>0||E!==r-1)&&(u.push(C,F,O),b+=3)}l.addGroup(m,b,0),m+=b}function y(x){const R=p,b=new Ce,A=new I;let P=0;const E=x===!0?e:t,v=x===!0?1:-1;for(let F=1;F<=s;F++)h.push(0,g*v,0),d.push(0,v,0),f.push(.5,.5),p++;const C=p;for(let F=0;F<=s;F++){const z=F/s*c+a,X=Math.cos(z),k=Math.sin(z);A.x=E*k,A.y=g*v,A.z=E*X,h.push(A.x,A.y,A.z),d.push(0,v,0),b.x=X*.5+.5,b.y=k*.5*v+.5,f.push(b.x,b.y),p++}for(let F=0;F<s;F++){const O=R+F,z=C+F;x===!0?u.push(z,z+1,O):u.push(z+1,z,O),P+=3}l.addGroup(m,P,x===!0?1:2),m+=P}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new _l(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class bf extends _l{constructor(e=1,t=1,n=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,n,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new bf(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class Af extends xt{constructor(e=.5,t=1,n=32,s=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:s,thetaStart:r,thetaLength:o},n=Math.max(3,n),s=Math.max(1,s);const a=[],c=[],l=[],u=[];let h=e;const d=(t-e)/s,f=new I,p=new Ce;for(let _=0;_<=s;_++){for(let g=0;g<=n;g++){const m=r+g/n*o;f.x=h*Math.cos(m),f.y=h*Math.sin(m),c.push(f.x,f.y,f.z),l.push(0,0,1),p.x=(f.x/t+1)/2,p.y=(f.y/t+1)/2,u.push(p.x,p.y)}h+=d}for(let _=0;_<s;_++){const g=_*(n+1);for(let m=0;m<n;m++){const M=m+g,y=M,x=M+n+1,R=M+n+2,b=M+1;a.push(y,x,b),a.push(x,R,b)}}this.setIndex(a),this.setAttribute("position",new it(c,3)),this.setAttribute("normal",new it(l,3)),this.setAttribute("uv",new it(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Af(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}}class wf extends xt{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const c=Math.min(o+a,Math.PI);let l=0;const u=[],h=new I,d=new I,f=[],p=[],_=[],g=[];for(let m=0;m<=n;m++){const M=[],y=m/n;let x=0;m===0&&o===0?x=.5/t:m===n&&c===Math.PI&&(x=-.5/t);for(let R=0;R<=t;R++){const b=R/t;h.x=-e*Math.cos(s+b*r)*Math.sin(o+y*a),h.y=e*Math.cos(o+y*a),h.z=e*Math.sin(s+b*r)*Math.sin(o+y*a),p.push(h.x,h.y,h.z),d.copy(h).normalize(),_.push(d.x,d.y,d.z),g.push(b+x,1-y),M.push(l++)}u.push(M)}for(let m=0;m<n;m++)for(let M=0;M<t;M++){const y=u[m][M+1],x=u[m][M],R=u[m+1][M],b=u[m+1][M+1];(m!==0||o>0)&&f.push(y,x,b),(m!==n-1||c<Math.PI)&&f.push(x,R,b)}this.setIndex(f),this.setAttribute("position",new it(p,3)),this.setAttribute("normal",new it(_,3)),this.setAttribute("uv",new it(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new wf(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class xl extends en{static get type(){return"MeshStandardMaterial"}constructor(e){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.color=new ve(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new ve(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=cl,this.normalScale=new Ce(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new fn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class Tn extends xl{static get type(){return"MeshPhysicalMaterial"}constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Ce(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Lt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new ve(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new ve(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new ve(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessRange=[...e.iridescenceThicknessRange],this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}}class jt extends en{static get type(){return"MeshLambertMaterial"}constructor(e){super(),this.isMeshLambertMaterial=!0,this.color=new ve(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new ve(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=cl,this.normalScale=new Ce(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new fn,this.combine=el,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}function io(i,e,t){return!i||!t&&i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function Nv(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function Uv(i){function e(s,r){return i[s]-i[r]}const t=i.length,n=new Array(t);for(let s=0;s!==t;++s)n[s]=s;return n.sort(e),n}function Mh(i,e,t){const n=i.length,s=new i.constructor(n);for(let r=0,o=0;o!==n;++r){const a=t[r]*e;for(let c=0;c!==e;++c)s[o++]=i[a+c]}return s}function Rf(i,e,t,n){let s=1,r=i[0];for(;r!==void 0&&r[n]===void 0;)r=i[s++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(e.push(r.time),t.push.apply(t,o)),r=i[s++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(e.push(r.time),o.toArray(t,t.length)),r=i[s++];while(r!==void 0);else do o=r[n],o!==void 0&&(e.push(r.time),t.push(o)),r=i[s++];while(r!==void 0)}class Er{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){const t=this.parameterPositions;let n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<s)){for(let a=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=t[++n],e<s)break e}o=t.length;break t}if(!(e>=r)){const a=t[1];e<a&&(n=2,r=a);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(s=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){const a=n+o>>>1;e<t[a]?o=a:n=a+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){const t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}}class Ov extends Er{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ou,endingEnd:ou}}intervalChanged_(e,t,n){const s=this.parameterPositions;let r=e-2,o=e+1,a=s[r],c=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case au:r=e,a=2*t-n;break;case cu:r=s.length-2,a=t+s[r]-s[r+1];break;default:r=e,a=n}if(c===void 0)switch(this.getSettings_().endingEnd){case au:o=e,c=2*n-t;break;case cu:o=1,c=n+s[1]-s[0];break;default:o=e-1,c=t}const l=(n-t)*.5,u=this.valueSize;this._weightPrev=l/(t-a),this._weightNext=l/(c-n),this._offsetPrev=r*u,this._offsetNext=o*u}interpolate_(e,t,n,s){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=e*a,l=c-a,u=this._offsetPrev,h=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(s-t),_=p*p,g=_*p,m=-d*g+2*d*_-d*p,M=(1+d)*g+(-1.5-2*d)*_+(-.5+d)*p+1,y=(-1-f)*g+(1.5+f)*_+.5*p,x=f*g-f*_;for(let R=0;R!==a;++R)r[R]=m*o[u+R]+M*o[l+R]+y*o[c+R]+x*o[h+R];return r}}class Fv extends Er{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=e*a,l=c-a,u=(n-t)/(s-t),h=1-u;for(let d=0;d!==a;++d)r[d]=o[l+d]*h+o[c+d]*u;return r}}class Bv extends Er{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}}class bn{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=io(t,this.TimeBufferType),this.values=io(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){const t=e.constructor;let n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:io(e.times,Array),values:io(e.values,Array)};const s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s)}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Bv(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Fv(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Ov(this.times,this.values,this.getValueSize(),e)}setInterpolation(e){let t;switch(e){case fr:t=this.InterpolantFactoryMethodDiscrete;break;case pr:t=this.InterpolantFactoryMethodLinear;break;case Jo:t=this.InterpolantFactoryMethodSmooth;break}if(t===void 0){const n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return fr;case this.InterpolantFactoryMethodLinear:return pr;case this.InterpolantFactoryMethodSmooth:return Jo}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){const t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e}return this}scale(e){if(e!==1){const t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e}return this}trim(e,t){const n=this.times,s=n.length;let r=0,o=s-1;for(;r!==s&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);const a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0;const t=this.getValueSize();t-Math.floor(t)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),e=!1);const n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){const c=n[a];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,c),e=!1;break}if(o!==null&&o>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,c,o),e=!1;break}o=c}if(s!==void 0&&Nv(s))for(let a=0,c=s.length;a!==c;++a){const l=s[a];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,l),e=!1;break}}return e}optimize(){const e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Jo,r=e.length-1;let o=1;for(let a=1;a<r;++a){let c=!1;const l=e[a],u=e[a+1];if(l!==u&&(a!==1||l!==e[0]))if(s)c=!0;else{const h=a*n,d=h-n,f=h+n;for(let p=0;p!==n;++p){const _=t[h+p];if(_!==t[d+p]||_!==t[f+p]){c=!0;break}}}if(c){if(a!==o){e[o]=e[a];const h=a*n,d=o*n;for(let f=0;f!==n;++f)t[d+f]=t[h+f]}++o}}if(r>0){e[o]=e[r];for(let a=r*n,c=o*n,l=0;l!==n;++l)t[c+l]=t[a+l];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){const e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,s}}bn.prototype.TimeBufferType=Float32Array;bn.prototype.ValueBufferType=Float32Array;bn.prototype.DefaultInterpolation=pr;class Is extends bn{constructor(e,t,n){super(e,t,n)}}Is.prototype.ValueTypeName="bool";Is.prototype.ValueBufferType=Array;Is.prototype.DefaultInterpolation=fr;Is.prototype.InterpolantFactoryMethodLinear=void 0;Is.prototype.InterpolantFactoryMethodSmooth=void 0;class Cf extends bn{}Cf.prototype.ValueTypeName="color";class Ms extends bn{}Ms.prototype.ValueTypeName="number";class kv extends Er{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=(n-t)/(s-t);let l=e*a;for(let u=l+a;l!==u;l+=4)mi.slerpFlat(r,0,o,l-a,o,l,c);return r}}class vs extends bn{InterpolantFactoryMethodLinear(e){return new kv(this.times,this.values,this.getValueSize(),e)}}vs.prototype.ValueTypeName="quaternion";vs.prototype.InterpolantFactoryMethodSmooth=void 0;class Ls extends bn{constructor(e,t,n){super(e,t,n)}}Ls.prototype.ValueTypeName="string";Ls.prototype.ValueBufferType=Array;Ls.prototype.DefaultInterpolation=fr;Ls.prototype.InterpolantFactoryMethodLinear=void 0;Ls.prototype.InterpolantFactoryMethodSmooth=void 0;class ys extends bn{}ys.prototype.ValueTypeName="vector";class Hv{constructor(e="",t=-1,n=[],s=Om){this.name=e,this.tracks=n,this.duration=t,this.blendMode=s,this.uuid=hn(),this.duration<0&&this.resetDuration()}static parse(e){const t=[],n=e.tracks,s=1/(e.fps||1);for(let o=0,a=n.length;o!==a;++o)t.push(Vv(n[o]).scale(s));const r=new this(e.name,e.duration,t,e.blendMode);return r.uuid=e.uuid,r}static toJSON(e){const t=[],n=e.tracks,s={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode};for(let r=0,o=n.length;r!==o;++r)t.push(bn.toJSON(n[r]));return s}static CreateFromMorphTargetSequence(e,t,n,s){const r=t.length,o=[];for(let a=0;a<r;a++){let c=[],l=[];c.push((a+r-1)%r,a,(a+1)%r),l.push(0,1,0);const u=Uv(c);c=Mh(c,1,u),l=Mh(l,1,u),!s&&c[0]===0&&(c.push(r),l.push(l[0])),o.push(new Ms(".morphTargetInfluences["+t[a].name+"]",c,l).scale(1/n))}return new this(e,-1,o)}static findByName(e,t){let n=e;if(!Array.isArray(e)){const s=e;n=s.geometry&&s.geometry.animations||s.animations}for(let s=0;s<n.length;s++)if(n[s].name===t)return n[s];return null}static CreateClipsFromMorphTargetSequences(e,t,n){const s={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,c=e.length;a<c;a++){const l=e[a],u=l.name.match(r);if(u&&u.length>1){const h=u[1];let d=s[h];d||(s[h]=d=[]),d.push(l)}}const o=[];for(const a in s)o.push(this.CreateFromMorphTargetSequence(a,s[a],t,n));return o}static parseAnimation(e,t){if(!e)return console.error("THREE.AnimationClip: No animation in JSONLoader data."),null;const n=function(h,d,f,p,_){if(f.length!==0){const g=[],m=[];Rf(f,g,m,p),g.length!==0&&_.push(new h(d,g,m))}},s=[],r=e.name||"default",o=e.fps||30,a=e.blendMode;let c=e.length||-1;const l=e.hierarchy||[];for(let h=0;h<l.length;h++){const d=l[h].keys;if(!(!d||d.length===0))if(d[0].morphTargets){const f={};let p;for(p=0;p<d.length;p++)if(d[p].morphTargets)for(let _=0;_<d[p].morphTargets.length;_++)f[d[p].morphTargets[_]]=-1;for(const _ in f){const g=[],m=[];for(let M=0;M!==d[p].morphTargets.length;++M){const y=d[p];g.push(y.time),m.push(y.morphTarget===_?1:0)}s.push(new Ms(".morphTargetInfluence["+_+"]",g,m))}c=f.length*o}else{const f=".bones["+t[h].name+"]";n(ys,f+".position",d,"pos",s),n(vs,f+".quaternion",d,"rot",s),n(ys,f+".scale",d,"scl",s)}}return s.length===0?null:new this(r,c,s,a)}resetDuration(){const e=this.tracks;let t=0;for(let n=0,s=e.length;n!==s;++n){const r=this.tracks[n];t=Math.max(t,r.times[r.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e=e&&this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){const e=[];for(let t=0;t<this.tracks.length;t++)e.push(this.tracks[t].clone());return new this.constructor(this.name,this.duration,e,this.blendMode)}toJSON(){return this.constructor.toJSON(this)}}function zv(i){switch(i.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return Ms;case"vector":case"vector2":case"vector3":case"vector4":return ys;case"color":return Cf;case"quaternion":return vs;case"bool":case"boolean":return Is;case"string":return Ls}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+i)}function Vv(i){if(i.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");const e=zv(i.type);if(i.times===void 0){const t=[],n=[];Rf(i.keys,t,n,"value"),i.times=t,i.values=n}return e.parse!==void 0?e.parse(i):new e(i.name,i.times,i.values,i.interpolation)}const ci={enabled:!1,files:{},add:function(i,e){this.enabled!==!1&&(this.files[i]=e)},get:function(i){if(this.enabled!==!1)return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}};class Gv{constructor(e,t,n){const s=this;let r=!1,o=0,a=0,c;const l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this.itemStart=function(u){a++,r===!1&&s.onStart!==void 0&&s.onStart(u,o,a),r=!0},this.itemEnd=function(u){o++,s.onProgress!==void 0&&s.onProgress(u,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(u){s.onError!==void 0&&s.onError(u)},this.resolveURL=function(u){return c?c(u):u},this.setURLModifier=function(u){return c=u,this},this.addHandler=function(u,h){return l.push(u,h),this},this.removeHandler=function(u){const h=l.indexOf(u);return h!==-1&&l.splice(h,2),this},this.getHandler=function(u){for(let h=0,d=l.length;h<d;h+=2){const f=l[h],p=l[h+1];if(f.global&&(f.lastIndex=0),f.test(u))return p}return null}}}const Wv=new Gv;class Ds{constructor(e){this.manager=e!==void 0?e:Wv,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(e,t){const n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}}Ds.DEFAULT_MATERIAL_NAME="__DEFAULT";const Dn={};class Xv extends Error{constructor(e,t){super(e),this.response=t}}class Pf extends Ds{constructor(e){super(e)}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const r=ci.get(e);if(r!==void 0)return this.manager.itemStart(e),setTimeout(()=>{t&&t(r),this.manager.itemEnd(e)},0),r;if(Dn[e]!==void 0){Dn[e].push({onLoad:t,onProgress:n,onError:s});return}Dn[e]=[],Dn[e].push({onLoad:t,onProgress:n,onError:s});const o=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin"}),a=this.mimeType,c=this.responseType;fetch(o).then(l=>{if(l.status===200||l.status===0){if(l.status===0&&console.warn("THREE.FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||l.body===void 0||l.body.getReader===void 0)return l;const u=Dn[e],h=l.body.getReader(),d=l.headers.get("X-File-Size")||l.headers.get("Content-Length"),f=d?parseInt(d):0,p=f!==0;let _=0;const g=new ReadableStream({start(m){M();function M(){h.read().then(({done:y,value:x})=>{if(y)m.close();else{_+=x.byteLength;const R=new ProgressEvent("progress",{lengthComputable:p,loaded:_,total:f});for(let b=0,A=u.length;b<A;b++){const P=u[b];P.onProgress&&P.onProgress(R)}m.enqueue(x),M()}},y=>{m.error(y)})}}});return new Response(g)}else throw new Xv(`fetch for "${l.url}" responded with ${l.status}: ${l.statusText}`,l)}).then(l=>{switch(c){case"arraybuffer":return l.arrayBuffer();case"blob":return l.blob();case"document":return l.text().then(u=>new DOMParser().parseFromString(u,a));case"json":return l.json();default:if(a===void 0)return l.text();{const h=/charset="?([^;"\s]*)"?/i.exec(a),d=h&&h[1]?h[1].toLowerCase():void 0,f=new TextDecoder(d);return l.arrayBuffer().then(p=>f.decode(p))}}}).then(l=>{ci.add(e,l);const u=Dn[e];delete Dn[e];for(let h=0,d=u.length;h<d;h++){const f=u[h];f.onLoad&&f.onLoad(l)}}).catch(l=>{const u=Dn[e];if(u===void 0)throw this.manager.itemError(e),l;delete Dn[e];for(let h=0,d=u.length;h<d;h++){const f=u[h];f.onError&&f.onError(l)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}}class Yv extends Ds{constructor(e){super(e)}load(e,t,n,s){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const r=this,o=ci.get(e);if(o!==void 0)return r.manager.itemStart(e),setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0),o;const a=mr("img");function c(){u(),ci.add(e,this),t&&t(this),r.manager.itemEnd(e)}function l(h){u(),s&&s(h),r.manager.itemError(e),r.manager.itemEnd(e)}function u(){a.removeEventListener("load",c,!1),a.removeEventListener("error",l,!1)}return a.addEventListener("load",c,!1),a.addEventListener("error",l,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),r.manager.itemStart(e),a.src=e,a}}class If extends Ds{constructor(e){super(e)}load(e,t,n,s){const r=new yt,o=new Yv(this.manager);return o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(e,function(a){r.image=a,r.needsUpdate=!0,t!==void 0&&t(r)},n,s),r}}class Tr extends st{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new ve(e),this.intensity=t}dispose(){}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,this.groundColor!==void 0&&(t.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(t.object.distance=this.distance),this.angle!==void 0&&(t.object.angle=this.angle),this.decay!==void 0&&(t.object.decay=this.decay),this.penumbra!==void 0&&(t.object.penumbra=this.penumbra),this.shadow!==void 0&&(t.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(t.object.target=this.target.uuid),t}}class BR extends Tr{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(st.DEFAULT_UP),this.updateMatrix(),this.groundColor=new ve(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}}const Pa=new we,vh=new I,yh=new I;class Ml{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ce(512,512),this.map=null,this.mapPass=null,this.matrix=new we,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new hl,this._frameExtents=new Ce(1,1),this._viewportCount=1,this._viewports=[new $e(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera,n=this.matrix;vh.setFromMatrixPosition(e.matrixWorld),t.position.copy(vh),yh.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(yh),t.updateMatrixWorld(),Pa.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Pa),n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Pa)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}class qv extends Ml{constructor(){super(new Dt(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1}updateMatrices(e){const t=this.camera,n=_s*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this}}class Kv extends Tr{constructor(e,t,n=0,s=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(st.DEFAULT_UP),this.updateMatrix(),this.target=new st,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new qv}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}}const Sh=new we,Ks=new I,Ia=new I;class $v extends Ml{constructor(){super(new Dt(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new Ce(4,2),this._viewportCount=6,this._viewports=[new $e(2,1,1,1),new $e(0,1,1,1),new $e(3,1,1,1),new $e(1,1,1,1),new $e(3,0,1,1),new $e(1,0,1,1)],this._cubeDirections=[new I(1,0,0),new I(-1,0,0),new I(0,0,1),new I(0,0,-1),new I(0,1,0),new I(0,-1,0)],this._cubeUps=[new I(0,1,0),new I(0,1,0),new I(0,1,0),new I(0,1,0),new I(0,0,1),new I(0,0,-1)]}updateMatrices(e,t=0){const n=this.camera,s=this.matrix,r=e.distance||n.far;r!==n.far&&(n.far=r,n.updateProjectionMatrix()),Ks.setFromMatrixPosition(e.matrixWorld),n.position.copy(Ks),Ia.copy(n.position),Ia.add(this._cubeDirections[t]),n.up.copy(this._cubeUps[t]),n.lookAt(Ia),n.updateMatrixWorld(),s.makeTranslation(-Ks.x,-Ks.y,-Ks.z),Sh.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Sh)}}class Zv extends Tr{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new $v}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}}class jv extends Ml{constructor(){super(new dl(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Jv extends Tr{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(st.DEFAULT_UP),this.updateMatrix(),this.target=new st,this.shadow=new jv}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}}class kR extends Tr{constructor(e,t){super(e,t),this.isAmbientLight=!0,this.type="AmbientLight"}}class cr{static decodeText(e){if(console.warn("THREE.LoaderUtils: decodeText() has been deprecated with r165 and will be removed with r175. Use TextDecoder instead."),typeof TextDecoder<"u")return new TextDecoder().decode(e);let t="";for(let n=0,s=e.length;n<s;n++)t+=String.fromCharCode(e[n]);try{return decodeURIComponent(escape(t))}catch{return t}}static extractUrlBase(e){const t=e.lastIndexOf("/");return t===-1?"./":e.slice(0,t+1)}static resolveURL(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}}class Qv extends Ds{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&console.warn("THREE.ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&console.warn("THREE.ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"}}setOptions(e){return this.options=e,this}load(e,t,n,s){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const r=this,o=ci.get(e);if(o!==void 0){if(r.manager.itemStart(e),o.then){o.then(l=>{t&&t(l),r.manager.itemEnd(e)}).catch(l=>{s&&s(l)});return}return setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0),o}const a={};a.credentials=this.crossOrigin==="anonymous"?"same-origin":"include",a.headers=this.requestHeader;const c=fetch(e,a).then(function(l){return l.blob()}).then(function(l){return createImageBitmap(l,Object.assign(r.options,{colorSpaceConversion:"none"}))}).then(function(l){return ci.add(e,l),t&&t(l),r.manager.itemEnd(e),l}).catch(function(l){s&&s(l),ci.remove(e),r.manager.itemError(e),r.manager.itemEnd(e)});ci.add(e,c),r.manager.itemStart(e)}}const vl="\\[\\]\\.:\\/",ey=new RegExp("["+vl+"]","g"),yl="[^"+vl+"]",ty="[^"+vl.replace("\\.","")+"]",ny=/((?:WC+[\/:])*)/.source.replace("WC",yl),iy=/(WCOD+)?/.source.replace("WCOD",ty),sy=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",yl),ry=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",yl),oy=new RegExp("^"+ny+iy+sy+ry+"$"),ay=["material","materials","bones","map"];class cy{constructor(e,t,n){const s=n||et.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();const n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){const n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){const e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){const e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}}class et{constructor(e,t,n){this.path=t,this.parsedPath=n||et.parseTrackName(t),this.node=et.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new et.Composite(e,t,n):new et(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(ey,"")}static parseTrackName(e){const t=oy.exec(e);if(t===null)throw new Error("PropertyBinding: Cannot parse trackName: "+e);const n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){const r=n.nodeName.substring(s+1);ay.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){const n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){const n=function(r){for(let o=0;o<r.length;o++){const a=r[o];if(a.name===t||a.uuid===t)return a;const c=n(a.children);if(c)return c}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){const n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){const n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){const n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){const n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node;const t=this.parsedPath,n=t.objectName,s=t.propertyName;let r=t.propertyIndex;if(e||(e=et.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=t.objectIndex;switch(n){case"materials":if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let u=0;u<e.length;u++)if(e[u].name===l){l=u;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(l!==void 0){if(e[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[l]}}const o=e[s];if(o===void 0){const l=t.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.needsUpdate!==void 0?a=this.Versioning.NeedsUpdate:e.matrixWorldNeedsUpdate!==void 0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}}et.Composite=cy;et.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};et.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};et.prototype.GetterByBindingType=[et.prototype._getValue_direct,et.prototype._getValue_array,et.prototype._getValue_arrayElement,et.prototype._getValue_toArray];et.prototype.SetterByBindingTypeAndVersioning=[[et.prototype._setValue_direct,et.prototype._setValue_direct_setNeedsUpdate,et.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[et.prototype._setValue_array,et.prototype._setValue_array_setNeedsUpdate,et.prototype._setValue_array_setMatrixWorldNeedsUpdate],[et.prototype._setValue_arrayElement,et.prototype._setValue_arrayElement_setNeedsUpdate,et.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[et.prototype._setValue_fromArray,et.prototype._setValue_fromArray_setNeedsUpdate,et.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];const Eh=new we;class HR{constructor(e,t,n=0,s=1/0){this.ray=new Sr(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new ul,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,(t.near+t.far)/(t.near-t.far)).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):console.error("THREE.Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Eh.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Eh),this}intersectObject(e,t=!0,n=[]){return Fc(e,this,n,t),n.sort(Th),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)Fc(e[s],this,n,t);return n.sort(Th),n}}function Th(i,e){return i.distance-e.distance}function Fc(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){const r=i.children;for(let o=0,a=r.length;o<a;o++)Fc(r[o],e,t,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Qc}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Qc);function bh(i,e){if(e===Fm)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),i;if(e===Lc||e===ef){let t=i.getIndex();if(t===null){const o=[],a=i.getAttribute("position");if(a!==void 0){for(let c=0;c<a.count;c++)o.push(c);i.setIndex(o),t=i.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),i}const n=t.count-2,s=[];if(e===Lc)for(let o=1;o<=n;o++)s.push(t.getX(0)),s.push(t.getX(o)),s.push(t.getX(o+1));else for(let o=0;o<n;o++)o%2===0?(s.push(t.getX(o)),s.push(t.getX(o+1)),s.push(t.getX(o+2))):(s.push(t.getX(o+2)),s.push(t.getX(o+1)),s.push(t.getX(o)));s.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");const r=i.clone();return r.setIndex(s),r.clearGroups(),r}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),i}class ly extends Ds{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new py(t)}),this.register(function(t){return new my(t)}),this.register(function(t){return new Ty(t)}),this.register(function(t){return new by(t)}),this.register(function(t){return new Ay(t)}),this.register(function(t){return new _y(t)}),this.register(function(t){return new xy(t)}),this.register(function(t){return new My(t)}),this.register(function(t){return new vy(t)}),this.register(function(t){return new fy(t)}),this.register(function(t){return new yy(t)}),this.register(function(t){return new gy(t)}),this.register(function(t){return new Ey(t)}),this.register(function(t){return new Sy(t)}),this.register(function(t){return new hy(t)}),this.register(function(t){return new wy(t)}),this.register(function(t){return new Ry(t)})}load(e,t,n,s){const r=this;let o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){const l=cr.extractUrlBase(e);o=cr.resolveURL(l,this.path)}else o=cr.extractUrlBase(e);this.manager.itemStart(e);const a=function(l){s?s(l):console.error(l),r.manager.itemError(e),r.manager.itemEnd(e)},c=new Pf(this.manager);c.setPath(this.path),c.setResponseType("arraybuffer"),c.setRequestHeader(this.requestHeader),c.setWithCredentials(this.withCredentials),c.load(e,function(l){try{r.parse(l,o,function(u){t(u),r.manager.itemEnd(e)},a)}catch(u){a(u)}},n,a)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,s){let r;const o={},a={},c=new TextDecoder;if(typeof e=="string")r=JSON.parse(e);else if(e instanceof ArrayBuffer)if(c.decode(new Uint8Array(e,0,4))===Lf){try{o[He.KHR_BINARY_GLTF]=new Cy(e)}catch(h){s&&s(h);return}r=JSON.parse(o[He.KHR_BINARY_GLTF].content)}else r=JSON.parse(c.decode(e));else r=e;if(r.asset===void 0||r.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}const l=new Vy(r,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});l.fileLoader.setRequestHeader(this.requestHeader);for(let u=0;u<this.pluginCallbacks.length;u++){const h=this.pluginCallbacks[u](l);h.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[h.name]=h,o[h.name]=!0}if(r.extensionsUsed)for(let u=0;u<r.extensionsUsed.length;++u){const h=r.extensionsUsed[u],d=r.extensionsRequired||[];switch(h){case He.KHR_MATERIALS_UNLIT:o[h]=new dy;break;case He.KHR_DRACO_MESH_COMPRESSION:o[h]=new Py(r,this.dracoLoader);break;case He.KHR_TEXTURE_TRANSFORM:o[h]=new Iy;break;case He.KHR_MESH_QUANTIZATION:o[h]=new Ly;break;default:d.indexOf(h)>=0&&a[h]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+h+'".')}}l.setExtensions(o),l.setPlugins(a),l.parse(n,s)}parseAsync(e,t){const n=this;return new Promise(function(s,r){n.parse(e,t,s,r)})}}function uy(){let i={};return{get:function(e){return i[e]},add:function(e,t){i[e]=t},remove:function(e){delete i[e]},removeAll:function(){i={}}}}const He={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"};class hy{constructor(e){this.parser=e,this.name=He.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){const e=this.parser,t=this.parser.json.nodes||[];for(let n=0,s=t.length;n<s;n++){const r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){const t=this.parser,n="light:"+e;let s=t.cache.get(n);if(s)return s;const r=t.json,c=((r.extensions&&r.extensions[this.name]||{}).lights||[])[e];let l;const u=new ve(16777215);c.color!==void 0&&u.setRGB(c.color[0],c.color[1],c.color[2],Ot);const h=c.range!==void 0?c.range:0;switch(c.type){case"directional":l=new Jv(u),l.target.position.set(0,0,-1),l.add(l.target);break;case"point":l=new Zv(u),l.distance=h;break;case"spot":l=new Kv(u),l.distance=h,c.spot=c.spot||{},c.spot.innerConeAngle=c.spot.innerConeAngle!==void 0?c.spot.innerConeAngle:0,c.spot.outerConeAngle=c.spot.outerConeAngle!==void 0?c.spot.outerConeAngle:Math.PI/4,l.angle=c.spot.outerConeAngle,l.penumbra=1-c.spot.innerConeAngle/c.spot.outerConeAngle,l.target.position.set(0,0,-1),l.add(l.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+c.type)}return l.position.set(0,0,0),l.decay=2,Un(l,c),c.intensity!==void 0&&(l.intensity=c.intensity),l.name=t.createUniqueName(c.name||"light_"+e),s=Promise.resolve(l),t.cache.add(n,s),s}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){const t=this,n=this.parser,r=n.json.nodes[e],a=(r.extensions&&r.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(c){return n._getNodeRef(t.cache,a,c)})}}class dy{constructor(){this.name=He.KHR_MATERIALS_UNLIT}getMaterialType(){return Yt}extendParams(e,t,n){const s=[];e.color=new ve(1,1,1),e.opacity=1;const r=t.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){const o=r.baseColorFactor;e.color.setRGB(o[0],o[1],o[2],Ot),e.opacity=o[3]}r.baseColorTexture!==void 0&&s.push(n.assignTexture(e,"map",r.baseColorTexture,At))}return Promise.all(s)}}class fy{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){const s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=s.extensions[this.name].emissiveStrength;return r!==void 0&&(t.emissiveIntensity=r),Promise.resolve()}}class py{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const n=this.parser,s=n.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];if(o.clearcoatFactor!==void 0&&(t.clearcoat=o.clearcoatFactor),o.clearcoatTexture!==void 0&&r.push(n.assignTexture(t,"clearcoatMap",o.clearcoatTexture)),o.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=o.clearcoatRoughnessFactor),o.clearcoatRoughnessTexture!==void 0&&r.push(n.assignTexture(t,"clearcoatRoughnessMap",o.clearcoatRoughnessTexture)),o.clearcoatNormalTexture!==void 0&&(r.push(n.assignTexture(t,"clearcoatNormalMap",o.clearcoatNormalTexture)),o.clearcoatNormalTexture.scale!==void 0)){const a=o.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Ce(a,a)}return Promise.all(r)}}class my{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_DISPERSION}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=s.extensions[this.name];return t.dispersion=r.dispersion!==void 0?r.dispersion:0,Promise.resolve()}}class gy{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const n=this.parser,s=n.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];return o.iridescenceFactor!==void 0&&(t.iridescence=o.iridescenceFactor),o.iridescenceTexture!==void 0&&r.push(n.assignTexture(t,"iridescenceMap",o.iridescenceTexture)),o.iridescenceIor!==void 0&&(t.iridescenceIOR=o.iridescenceIor),t.iridescenceThicknessRange===void 0&&(t.iridescenceThicknessRange=[100,400]),o.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessRange[0]=o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessRange[1]=o.iridescenceThicknessMaximum),o.iridescenceThicknessTexture!==void 0&&r.push(n.assignTexture(t,"iridescenceThicknessMap",o.iridescenceThicknessTexture)),Promise.all(r)}}class _y{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_SHEEN}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const n=this.parser,s=n.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[];t.sheenColor=new ve(0,0,0),t.sheenRoughness=0,t.sheen=1;const o=s.extensions[this.name];if(o.sheenColorFactor!==void 0){const a=o.sheenColorFactor;t.sheenColor.setRGB(a[0],a[1],a[2],Ot)}return o.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=o.sheenRoughnessFactor),o.sheenColorTexture!==void 0&&r.push(n.assignTexture(t,"sheenColorMap",o.sheenColorTexture,At)),o.sheenRoughnessTexture!==void 0&&r.push(n.assignTexture(t,"sheenRoughnessMap",o.sheenRoughnessTexture)),Promise.all(r)}}class xy{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const n=this.parser,s=n.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];return o.transmissionFactor!==void 0&&(t.transmission=o.transmissionFactor),o.transmissionTexture!==void 0&&r.push(n.assignTexture(t,"transmissionMap",o.transmissionTexture)),Promise.all(r)}}class My{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_VOLUME}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const n=this.parser,s=n.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];t.thickness=o.thicknessFactor!==void 0?o.thicknessFactor:0,o.thicknessTexture!==void 0&&r.push(n.assignTexture(t,"thicknessMap",o.thicknessTexture)),t.attenuationDistance=o.attenuationDistance||1/0;const a=o.attenuationColor||[1,1,1];return t.attenuationColor=new ve().setRGB(a[0],a[1],a[2],Ot),Promise.all(r)}}class vy{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_IOR}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const s=this.parser.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=s.extensions[this.name];return t.ior=r.ior!==void 0?r.ior:1.5,Promise.resolve()}}class yy{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_SPECULAR}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const n=this.parser,s=n.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];t.specularIntensity=o.specularFactor!==void 0?o.specularFactor:1,o.specularTexture!==void 0&&r.push(n.assignTexture(t,"specularIntensityMap",o.specularTexture));const a=o.specularColorFactor||[1,1,1];return t.specularColor=new ve().setRGB(a[0],a[1],a[2],Ot),o.specularColorTexture!==void 0&&r.push(n.assignTexture(t,"specularColorMap",o.specularColorTexture,At)),Promise.all(r)}}class Sy{constructor(e){this.parser=e,this.name=He.EXT_MATERIALS_BUMP}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const n=this.parser,s=n.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];return t.bumpScale=o.bumpFactor!==void 0?o.bumpFactor:1,o.bumpTexture!==void 0&&r.push(n.assignTexture(t,"bumpMap",o.bumpTexture)),Promise.all(r)}}class Ey{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:Tn}extendMaterialParams(e,t){const n=this.parser,s=n.json.materials[e];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();const r=[],o=s.extensions[this.name];return o.anisotropyStrength!==void 0&&(t.anisotropy=o.anisotropyStrength),o.anisotropyRotation!==void 0&&(t.anisotropyRotation=o.anisotropyRotation),o.anisotropyTexture!==void 0&&r.push(n.assignTexture(t,"anisotropyMap",o.anisotropyTexture)),Promise.all(r)}}class Ty{constructor(e){this.parser=e,this.name=He.KHR_TEXTURE_BASISU}loadTexture(e){const t=this.parser,n=t.json,s=n.textures[e];if(!s.extensions||!s.extensions[this.name])return null;const r=s.extensions[this.name],o=t.options.ktx2Loader;if(!o){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,r.source,o)}}class by{constructor(e){this.parser=e,this.name=He.EXT_TEXTURE_WEBP,this.isSupported=null}loadTexture(e){const t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;const o=r.extensions[t],a=s.images[o.source];let c=n.textureLoader;if(a.uri){const l=n.options.manager.getHandler(a.uri);l!==null&&(c=l)}return this.detectSupport().then(function(l){if(l)return n.loadTextureImage(e,o.source,c);if(s.extensionsRequired&&s.extensionsRequired.indexOf(t)>=0)throw new Error("THREE.GLTFLoader: WebP required by asset but unsupported.");return n.loadTexture(e)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(e){const t=new Image;t.src="data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA",t.onload=t.onerror=function(){e(t.height===1)}})),this.isSupported}}class Ay{constructor(e){this.parser=e,this.name=He.EXT_TEXTURE_AVIF,this.isSupported=null}loadTexture(e){const t=this.name,n=this.parser,s=n.json,r=s.textures[e];if(!r.extensions||!r.extensions[t])return null;const o=r.extensions[t],a=s.images[o.source];let c=n.textureLoader;if(a.uri){const l=n.options.manager.getHandler(a.uri);l!==null&&(c=l)}return this.detectSupport().then(function(l){if(l)return n.loadTextureImage(e,o.source,c);if(s.extensionsRequired&&s.extensionsRequired.indexOf(t)>=0)throw new Error("THREE.GLTFLoader: AVIF required by asset but unsupported.");return n.loadTexture(e)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(e){const t=new Image;t.src="data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABcAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAB9tZGF0EgAKCBgABogQEDQgMgkQAAAAB8dSLfI=",t.onload=t.onerror=function(){e(t.height===1)}})),this.isSupported}}class wy{constructor(e){this.name=He.EXT_MESHOPT_COMPRESSION,this.parser=e}loadBufferView(e){const t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){const s=n.extensions[this.name],r=this.parser.getDependency("buffer",s.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(a){const c=s.byteOffset||0,l=s.byteLength||0,u=s.count,h=s.byteStride,d=new Uint8Array(a,c,l);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(u,h,d,s.mode,s.filter).then(function(f){return f.buffer}):o.ready.then(function(){const f=new ArrayBuffer(u*h);return o.decodeGltfBuffer(new Uint8Array(f),u,h,d,s.mode,s.filter),f})})}else return null}}class Ry{constructor(e){this.name=He.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){const t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;const s=t.meshes[n.mesh];for(const l of s.primitives)if(l.mode!==Zt.TRIANGLES&&l.mode!==Zt.TRIANGLE_STRIP&&l.mode!==Zt.TRIANGLE_FAN&&l.mode!==void 0)return null;const o=n.extensions[this.name].attributes,a=[],c={};for(const l in o)a.push(this.parser.getDependency("accessor",o[l]).then(u=>(c[l]=u,c[l])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(l=>{const u=l.pop(),h=u.isGroup?u.children:[u],d=l[0].count,f=[];for(const p of h){const _=new we,g=new I,m=new mi,M=new I(1,1,1),y=new zo(p.geometry,p.material,d);for(let x=0;x<d;x++)c.TRANSLATION&&g.fromBufferAttribute(c.TRANSLATION,x),c.ROTATION&&m.fromBufferAttribute(c.ROTATION,x),c.SCALE&&M.fromBufferAttribute(c.SCALE,x),y.setMatrixAt(x,_.compose(g,m,M));for(const x in c)if(x==="_COLOR_0"){const R=c[x];y.instanceColor=new Uc(R.array,R.itemSize,R.normalized)}else x!=="TRANSLATION"&&x!=="ROTATION"&&x!=="SCALE"&&p.geometry.setAttribute(x,c[x]);st.prototype.copy.call(y,p),this.parser.assignFinalMaterial(y),f.push(y)}return u.isGroup?(u.clear(),u.add(...f),u):f[0]}))}}const Lf="glTF",$s=12,Ah={JSON:1313821514,BIN:5130562};class Cy{constructor(e){this.name=He.KHR_BINARY_GLTF,this.content=null,this.body=null;const t=new DataView(e,0,$s),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==Lf)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");const s=this.header.length-$s,r=new DataView(e,$s);let o=0;for(;o<s;){const a=r.getUint32(o,!0);o+=4;const c=r.getUint32(o,!0);if(o+=4,c===Ah.JSON){const l=new Uint8Array(e,$s+o,a);this.content=n.decode(l)}else if(c===Ah.BIN){const l=$s+o;this.body=e.slice(l,l+a)}o+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}}class Py{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=He.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){const n=this.json,s=this.dracoLoader,r=e.extensions[this.name].bufferView,o=e.extensions[this.name].attributes,a={},c={},l={};for(const u in o){const h=Bc[u]||u.toLowerCase();a[h]=o[u]}for(const u in e.attributes){const h=Bc[u]||u.toLowerCase();if(o[u]!==void 0){const d=n.accessors[e.attributes[u]],f=hs[d.componentType];l[h]=f.name,c[h]=d.normalized===!0}}return t.getDependency("bufferView",r).then(function(u){return new Promise(function(h,d){s.decodeDracoFile(u,function(f){for(const p in f.attributes){const _=f.attributes[p],g=c[p];g!==void 0&&(_.normalized=g)}h(f)},a,l,Ot,d)})})}}class Iy{constructor(){this.name=He.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){return(t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0||(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),e.needsUpdate=!0),e}}class Ly{constructor(){this.name=He.KHR_MESH_QUANTIZATION}}class Df extends Er{constructor(e,t,n,s){super(e,t,n,s)}copySampleValue_(e){const t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s*3+s;for(let o=0;o!==s;o++)t[o]=n[r+o];return t}interpolate_(e,t,n,s){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=a*2,l=a*3,u=s-t,h=(n-t)/u,d=h*h,f=d*h,p=e*l,_=p-l,g=-2*f+3*d,m=f-d,M=1-g,y=m-d+h;for(let x=0;x!==a;x++){const R=o[_+x+a],b=o[_+x+c]*u,A=o[p+x+a],P=o[p+x]*u;r[x]=M*R+y*b+g*A+m*P}return r}}const Dy=new mi;class Ny extends Df{interpolate_(e,t,n,s){const r=super.interpolate_(e,t,n,s);return Dy.fromArray(r).normalize().toArray(r),r}}const Zt={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6},hs={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},wh={9728:wt,9729:Xt,9984:Wd,9985:po,9986:tr,9987:Fn},Rh={33071:ai,33648:Eo,10497:vn},La={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Bc={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},ni={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},Uy={CUBICSPLINE:void 0,LINEAR:pr,STEP:fr},Da={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function Oy(i){return i.DefaultMaterial===void 0&&(i.DefaultMaterial=new xl({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:Gn})),i.DefaultMaterial}function Ti(i,e,t){for(const n in t.extensions)i[n]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[n]=t.extensions[n])}function Un(i,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(i.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function Fy(i,e,t){let n=!1,s=!1,r=!1;for(let l=0,u=e.length;l<u;l++){const h=e[l];if(h.POSITION!==void 0&&(n=!0),h.NORMAL!==void 0&&(s=!0),h.COLOR_0!==void 0&&(r=!0),n&&s&&r)break}if(!n&&!s&&!r)return Promise.resolve(i);const o=[],a=[],c=[];for(let l=0,u=e.length;l<u;l++){const h=e[l];if(n){const d=h.POSITION!==void 0?t.getDependency("accessor",h.POSITION):i.attributes.position;o.push(d)}if(s){const d=h.NORMAL!==void 0?t.getDependency("accessor",h.NORMAL):i.attributes.normal;a.push(d)}if(r){const d=h.COLOR_0!==void 0?t.getDependency("accessor",h.COLOR_0):i.attributes.color;c.push(d)}}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(c)]).then(function(l){const u=l[0],h=l[1],d=l[2];return n&&(i.morphAttributes.position=u),s&&(i.morphAttributes.normal=h),r&&(i.morphAttributes.color=d),i.morphTargetsRelative=!0,i})}function By(i,e){if(i.updateMorphTargets(),e.weights!==void 0)for(let t=0,n=e.weights.length;t<n;t++)i.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){const t=e.extras.targetNames;if(i.morphTargetInfluences.length===t.length){i.morphTargetDictionary={};for(let n=0,s=t.length;n<s;n++)i.morphTargetDictionary[t[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function ky(i){let e;const t=i.extensions&&i.extensions[He.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Na(t.attributes):e=i.indices+":"+Na(i.attributes)+":"+i.mode,i.targets!==void 0)for(let n=0,s=i.targets.length;n<s;n++)e+=":"+Na(i.targets[n]);return e}function Na(i){let e="";const t=Object.keys(i).sort();for(let n=0,s=t.length;n<s;n++)e+=t[n]+":"+i[t[n]]+";";return e}function kc(i){switch(i){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function Hy(i){return i.search(/\.jpe?g($|\?)/i)>0||i.search(/^data\:image\/jpeg/)===0?"image/jpeg":i.search(/\.webp($|\?)/i)>0||i.search(/^data\:image\/webp/)===0?"image/webp":i.search(/\.ktx2($|\?)/i)>0||i.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}const zy=new we;class Vy{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new uy,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,s=-1,r=!1,o=-1;if(typeof navigator<"u"){const a=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(a)===!0;const c=a.match(/Version\/(\d+)/);s=n&&c?parseInt(c[1],10):-1,r=a.indexOf("Firefox")>-1,o=r?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&s<17||r&&o<98?this.textureLoader=new If(this.options.manager):this.textureLoader=new Qv(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new Pf(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){const n=this,s=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(o){const a={scene:o[0][s.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:s.asset,parser:n,userData:{}};return Ti(r,a,s),Un(a,s),Promise.all(n._invokeAll(function(c){return c.afterRoot&&c.afterRoot(a)})).then(function(){for(const c of a.scenes)c.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){const e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let s=0,r=t.length;s<r;s++){const o=t[s].joints;for(let a=0,c=o.length;a<c;a++)e[o[a]].isBone=!0}for(let s=0,r=e.length;s<r;s++){const o=e[s];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(n[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;const s=n.clone(),r=(o,a)=>{const c=this.associations.get(o);c!=null&&this.associations.set(a,c);for(const[l,u]of o.children.entries())r(u,a.children[l])};return r(n,s),s.name+="_instance_"+e.uses[t]++,s}_invokeOne(e){const t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){const s=e(t[n]);if(s)return s}return null}_invokeAll(e){const t=Object.values(this.plugins);t.unshift(this);const n=[];for(let s=0;s<t.length;s++){const r=e(t[s]);r&&n.push(r)}return n}getDependency(e,t){const n=e+":"+t;let s=this.cache.get(n);if(!s){switch(e){case"scene":s=this.loadScene(t);break;case"node":s=this._invokeOne(function(r){return r.loadNode&&r.loadNode(t)});break;case"mesh":s=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(t)});break;case"accessor":s=this.loadAccessor(t);break;case"bufferView":s=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(t)});break;case"buffer":s=this.loadBuffer(t);break;case"material":s=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(t)});break;case"texture":s=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(t)});break;case"skin":s=this.loadSkin(t);break;case"animation":s=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(t)});break;case"camera":s=this.loadCamera(t);break;default:if(s=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(e,t)}),!s)throw new Error("Unknown type: "+e);break}this.cache.add(n,s)}return s}getDependencies(e){let t=this.cache.get(e);if(!t){const n=this,s=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(s.map(function(r,o){return n.getDependency(e,o)})),this.cache.add(e,t)}return t}loadBuffer(e){const t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[He.KHR_BINARY_GLTF].body);const s=this.options;return new Promise(function(r,o){n.load(cr.resolveURL(t.uri,s.path),r,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){const t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(n){const s=t.byteLength||0,r=t.byteOffset||0;return n.slice(r,r+s)})}loadAccessor(e){const t=this,n=this.json,s=this.json.accessors[e];if(s.bufferView===void 0&&s.sparse===void 0){const o=La[s.type],a=hs[s.componentType],c=s.normalized===!0,l=new a(s.count*o);return Promise.resolve(new ct(l,o,c))}const r=[];return s.bufferView!==void 0?r.push(this.getDependency("bufferView",s.bufferView)):r.push(null),s.sparse!==void 0&&(r.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(r).then(function(o){const a=o[0],c=La[s.type],l=hs[s.componentType],u=l.BYTES_PER_ELEMENT,h=u*c,d=s.byteOffset||0,f=s.bufferView!==void 0?n.bufferViews[s.bufferView].byteStride:void 0,p=s.normalized===!0;let _,g;if(f&&f!==h){const m=Math.floor(d/f),M="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+m+":"+s.count;let y=t.cache.get(M);y||(_=new l(a,m*f,s.count*f/u),y=new Mf(_,f/u),t.cache.add(M,y)),g=new gr(y,c,d%f/u,p)}else a===null?_=new l(s.count*c):_=new l(a,d,s.count*c),g=new ct(_,c,p);if(s.sparse!==void 0){const m=La.SCALAR,M=hs[s.sparse.indices.componentType],y=s.sparse.indices.byteOffset||0,x=s.sparse.values.byteOffset||0,R=new M(o[1],y,s.sparse.count*m),b=new l(o[2],x,s.sparse.count*c);a!==null&&(g=new ct(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let A=0,P=R.length;A<P;A++){const E=R[A];if(g.setX(E,b[A*c]),c>=2&&g.setY(E,b[A*c+1]),c>=3&&g.setZ(E,b[A*c+2]),c>=4&&g.setW(E,b[A*c+3]),c>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=p}return g})}loadTexture(e){const t=this.json,n=this.options,r=t.textures[e].source,o=t.images[r];let a=this.textureLoader;if(o.uri){const c=n.manager.getHandler(o.uri);c!==null&&(a=c)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){const s=this,r=this.json,o=r.textures[e],a=r.images[t],c=(a.uri||a.bufferView)+":"+o.sampler;if(this.textureCache[c])return this.textureCache[c];const l=this.loadImageSource(t,n).then(function(u){u.flipY=!1,u.name=o.name||a.name||"",u.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(u.name=a.uri);const d=(r.samplers||{})[o.sampler]||{};return u.magFilter=wh[d.magFilter]||Xt,u.minFilter=wh[d.minFilter]||Fn,u.wrapS=Rh[d.wrapS]||vn,u.wrapT=Rh[d.wrapT]||vn,u.generateMipmaps=!u.isCompressedTexture&&u.minFilter!==wt&&u.minFilter!==Xt,s.associations.set(u,{textures:e}),u}).catch(function(){return null});return this.textureCache[c]=l,l}loadImageSource(e,t){const n=this,s=this.json,r=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(h=>h.clone());const o=s.images[e],a=self.URL||self.webkitURL;let c=o.uri||"",l=!1;if(o.bufferView!==void 0)c=n.getDependency("bufferView",o.bufferView).then(function(h){l=!0;const d=new Blob([h],{type:o.mimeType});return c=a.createObjectURL(d),c});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");const u=Promise.resolve(c).then(function(h){return new Promise(function(d,f){let p=d;t.isImageBitmapLoader===!0&&(p=function(_){const g=new yt(_);g.needsUpdate=!0,d(g)}),t.load(cr.resolveURL(h,r.path),p,void 0,f)})}).then(function(h){return l===!0&&a.revokeObjectURL(c),Un(h,o),h.userData.mimeType=o.mimeType||Hy(o.uri),h}).catch(function(h){throw console.error("THREE.GLTFLoader: Couldn't load texture",c),h});return this.sourceCache[e]=u,u}assignTexture(e,t,n,s){const r=this;return this.getDependency("texture",n.index).then(function(o){if(!o)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(o=o.clone(),o.channel=n.texCoord),r.extensions[He.KHR_TEXTURE_TRANSFORM]){const a=n.extensions!==void 0?n.extensions[He.KHR_TEXTURE_TRANSFORM]:void 0;if(a){const c=r.associations.get(o);o=r.extensions[He.KHR_TEXTURE_TRANSFORM].extendTexture(o,a),r.associations.set(o,c)}}return s!==void 0&&(o.colorSpace=s),e[t]=o,o})}assignFinalMaterial(e){const t=e.geometry;let n=e.material;const s=t.attributes.tangent===void 0,r=t.attributes.color!==void 0,o=t.attributes.normal===void 0;if(e.isPoints){const a="PointsMaterial:"+n.uuid;let c=this.cache.get(a);c||(c=new Ef,en.prototype.copy.call(c,n),c.color.copy(n.color),c.map=n.map,c.sizeAttenuation=!1,this.cache.add(a,c)),n=c}else if(e.isLine){const a="LineBasicMaterial:"+n.uuid;let c=this.cache.get(a);c||(c=new Sf,en.prototype.copy.call(c,n),c.color.copy(n.color),c.map=n.map,this.cache.add(a,c)),n=c}if(s||r||o){let a="ClonedMaterial:"+n.uuid+":";s&&(a+="derivative-tangents:"),r&&(a+="vertex-colors:"),o&&(a+="flat-shading:");let c=this.cache.get(a);c||(c=n.clone(),r&&(c.vertexColors=!0),o&&(c.flatShading=!0),s&&(c.normalScale&&(c.normalScale.y*=-1),c.clearcoatNormalScale&&(c.clearcoatNormalScale.y*=-1)),this.cache.add(a,c),this.associations.set(c,this.associations.get(n))),n=c}e.material=n}getMaterialType(){return xl}loadMaterial(e){const t=this,n=this.json,s=this.extensions,r=n.materials[e];let o;const a={},c=r.extensions||{},l=[];if(c[He.KHR_MATERIALS_UNLIT]){const h=s[He.KHR_MATERIALS_UNLIT];o=h.getMaterialType(),l.push(h.extendParams(a,r,t))}else{const h=r.pbrMetallicRoughness||{};if(a.color=new ve(1,1,1),a.opacity=1,Array.isArray(h.baseColorFactor)){const d=h.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],Ot),a.opacity=d[3]}h.baseColorTexture!==void 0&&l.push(t.assignTexture(a,"map",h.baseColorTexture,At)),a.metalness=h.metallicFactor!==void 0?h.metallicFactor:1,a.roughness=h.roughnessFactor!==void 0?h.roughnessFactor:1,h.metallicRoughnessTexture!==void 0&&(l.push(t.assignTexture(a,"metalnessMap",h.metallicRoughnessTexture)),l.push(t.assignTexture(a,"roughnessMap",h.metallicRoughnessTexture))),o=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(e)}),l.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(e,a)})))}r.doubleSided===!0&&(a.side=rt);const u=r.alphaMode||Da.OPAQUE;if(u===Da.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,u===Da.MASK&&(a.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&o!==Yt&&(l.push(t.assignTexture(a,"normalMap",r.normalTexture)),a.normalScale=new Ce(1,1),r.normalTexture.scale!==void 0)){const h=r.normalTexture.scale;a.normalScale.set(h,h)}if(r.occlusionTexture!==void 0&&o!==Yt&&(l.push(t.assignTexture(a,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&o!==Yt){const h=r.emissiveFactor;a.emissive=new ve().setRGB(h[0],h[1],h[2],Ot)}return r.emissiveTexture!==void 0&&o!==Yt&&l.push(t.assignTexture(a,"emissiveMap",r.emissiveTexture,At)),Promise.all(l).then(function(){const h=new o(a);return r.name&&(h.name=r.name),Un(h,r),t.associations.set(h,{materials:e}),r.extensions&&Ti(s,h,r),h})}createUniqueName(e){const t=et.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){const t=this,n=this.extensions,s=this.primitiveCache;function r(a){return n[He.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,t).then(function(c){return Ch(c,a,t)})}const o=[];for(let a=0,c=e.length;a<c;a++){const l=e[a],u=ky(l),h=s[u];if(h)o.push(h.promise);else{let d;l.extensions&&l.extensions[He.KHR_DRACO_MESH_COMPRESSION]?d=r(l):d=Ch(new xt,l,t),s[u]={primitive:l,promise:d},o.push(d)}}return Promise.all(o)}loadMesh(e){const t=this,n=this.json,s=this.extensions,r=n.meshes[e],o=r.primitives,a=[];for(let c=0,l=o.length;c<l;c++){const u=o[c].material===void 0?Oy(this.cache):this.getDependency("material",o[c].material);a.push(u)}return a.push(t.loadGeometries(o)),Promise.all(a).then(function(c){const l=c.slice(0,c.length-1),u=c[c.length-1],h=[];for(let f=0,p=u.length;f<p;f++){const _=u[f],g=o[f];let m;const M=l[f];if(g.mode===Zt.TRIANGLES||g.mode===Zt.TRIANGLE_STRIP||g.mode===Zt.TRIANGLE_FAN||g.mode===void 0)m=r.isSkinnedMesh===!0?new wv(_,M):new lt(_,M),m.isSkinnedMesh===!0&&m.normalizeSkinWeights(),g.mode===Zt.TRIANGLE_STRIP?m.geometry=bh(m.geometry,ef):g.mode===Zt.TRIANGLE_FAN&&(m.geometry=bh(m.geometry,Lc));else if(g.mode===Zt.LINES)m=new Pv(_,M);else if(g.mode===Zt.LINE_STRIP)m=new gl(_,M);else if(g.mode===Zt.LINE_LOOP)m=new Iv(_,M);else if(g.mode===Zt.POINTS)m=new Lv(_,M);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(m.geometry.morphAttributes).length>0&&By(m,r),m.name=t.createUniqueName(r.name||"mesh_"+e),Un(m,r),g.extensions&&Ti(s,m,g),t.assignFinalMaterial(m),h.push(m)}for(let f=0,p=h.length;f<p;f++)t.associations.set(h[f],{meshes:e,primitives:f});if(h.length===1)return r.extensions&&Ti(s,h[0],r),h[0];const d=new gn;r.extensions&&Ti(s,d,r),t.associations.set(d,{meshes:e});for(let f=0,p=h.length;f<p;f++)d.add(h[f]);return d})}loadCamera(e){let t;const n=this.json.cameras[e],s=n[n.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?t=new Dt(dg.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):n.type==="orthographic"&&(t=new dl(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),Un(t,n),Promise.resolve(t)}loadSkin(e){const t=this.json.skins[e],n=[];for(let s=0,r=t.joints.length;s<r;s++)n.push(this._loadNodeShallow(t.joints[s]));return t.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",t.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(s){const r=s.pop(),o=s,a=[],c=[];for(let l=0,u=o.length;l<u;l++){const h=o[l];if(h){a.push(h);const d=new we;r!==null&&d.fromArray(r.array,l*16),c.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[l])}return new ml(a,c)})}loadAnimation(e){const t=this.json,n=this,s=t.animations[e],r=s.name?s.name:"animation_"+e,o=[],a=[],c=[],l=[],u=[];for(let h=0,d=s.channels.length;h<d;h++){const f=s.channels[h],p=s.samplers[f.sampler],_=f.target,g=_.node,m=s.parameters!==void 0?s.parameters[p.input]:p.input,M=s.parameters!==void 0?s.parameters[p.output]:p.output;_.node!==void 0&&(o.push(this.getDependency("node",g)),a.push(this.getDependency("accessor",m)),c.push(this.getDependency("accessor",M)),l.push(p),u.push(_))}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(c),Promise.all(l),Promise.all(u)]).then(function(h){const d=h[0],f=h[1],p=h[2],_=h[3],g=h[4],m=[];for(let M=0,y=d.length;M<y;M++){const x=d[M],R=f[M],b=p[M],A=_[M],P=g[M];if(x===void 0)continue;x.updateMatrix&&x.updateMatrix();const E=n._createAnimationTracks(x,R,b,A,P);if(E)for(let v=0;v<E.length;v++)m.push(E[v])}return new Hv(r,void 0,m)})}createNodeMesh(e){const t=this.json,n=this,s=t.nodes[e];return s.mesh===void 0?null:n.getDependency("mesh",s.mesh).then(function(r){const o=n._getNodeRef(n.meshCache,s.mesh,r);return s.weights!==void 0&&o.traverse(function(a){if(a.isMesh)for(let c=0,l=s.weights.length;c<l;c++)a.morphTargetInfluences[c]=s.weights[c]}),o})}loadNode(e){const t=this.json,n=this,s=t.nodes[e],r=n._loadNodeShallow(e),o=[],a=s.children||[];for(let l=0,u=a.length;l<u;l++)o.push(n.getDependency("node",a[l]));const c=s.skin===void 0?Promise.resolve(null):n.getDependency("skin",s.skin);return Promise.all([r,Promise.all(o),c]).then(function(l){const u=l[0],h=l[1],d=l[2];d!==null&&u.traverse(function(f){f.isSkinnedMesh&&f.bind(d,zy)});for(let f=0,p=h.length;f<p;f++)u.add(h[f]);return u})}_loadNodeShallow(e){const t=this.json,n=this.extensions,s=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];const r=t.nodes[e],o=r.name?s.createUniqueName(r.name):"",a=[],c=s._invokeOne(function(l){return l.createNodeMesh&&l.createNodeMesh(e)});return c&&a.push(c),r.camera!==void 0&&a.push(s.getDependency("camera",r.camera).then(function(l){return s._getNodeRef(s.cameraCache,r.camera,l)})),s._invokeAll(function(l){return l.createNodeAttachment&&l.createNodeAttachment(e)}).forEach(function(l){a.push(l)}),this.nodeCache[e]=Promise.all(a).then(function(l){let u;if(r.isBone===!0?u=new yf:l.length>1?u=new gn:l.length===1?u=l[0]:u=new st,u!==l[0])for(let h=0,d=l.length;h<d;h++)u.add(l[h]);if(r.name&&(u.userData.name=r.name,u.name=o),Un(u,r),r.extensions&&Ti(n,u,r),r.matrix!==void 0){const h=new we;h.fromArray(r.matrix),u.applyMatrix4(h)}else r.translation!==void 0&&u.position.fromArray(r.translation),r.rotation!==void 0&&u.quaternion.fromArray(r.rotation),r.scale!==void 0&&u.scale.fromArray(r.scale);return s.associations.has(u)||s.associations.set(u,{}),s.associations.get(u).nodes=e,u}),this.nodeCache[e]}loadScene(e){const t=this.extensions,n=this.json.scenes[e],s=this,r=new gn;n.name&&(r.name=s.createUniqueName(n.name)),Un(r,n),n.extensions&&Ti(t,r,n);const o=n.nodes||[],a=[];for(let c=0,l=o.length;c<l;c++)a.push(s.getDependency("node",o[c]));return Promise.all(a).then(function(c){for(let u=0,h=c.length;u<h;u++)r.add(c[u]);const l=u=>{const h=new Map;for(const[d,f]of s.associations)(d instanceof en||d instanceof yt)&&h.set(d,f);return u.traverse(d=>{const f=s.associations.get(d);f!=null&&h.set(d,f)}),h};return s.associations=l(r),r})}_createAnimationTracks(e,t,n,s,r){const o=[],a=e.name?e.name:e.uuid,c=[];ni[r.path]===ni.weights?e.traverse(function(d){d.morphTargetInfluences&&c.push(d.name?d.name:d.uuid)}):c.push(a);let l;switch(ni[r.path]){case ni.weights:l=Ms;break;case ni.rotation:l=vs;break;case ni.position:case ni.scale:l=ys;break;default:switch(n.itemSize){case 1:l=Ms;break;case 2:case 3:default:l=ys;break}break}const u=s.interpolation!==void 0?Uy[s.interpolation]:pr,h=this._getArrayFromAccessor(n);for(let d=0,f=c.length;d<f;d++){const p=new l(c[d]+"."+ni[r.path],t.array,h,u);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(p),o.push(p)}return o}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){const n=kc(t.constructor),s=new Float32Array(t.length);for(let r=0,o=t.length;r<o;r++)s[r]=t[r]*n;t=s}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(n){const s=this instanceof vs?Ny:Df;return new s(this.times,this.values,this.getValueSize()/3,n)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}}function Gy(i,e,t){const n=e.attributes,s=new tn;if(n.POSITION!==void 0){const a=t.json.accessors[n.POSITION],c=a.min,l=a.max;if(c!==void 0&&l!==void 0){if(s.set(new I(c[0],c[1],c[2]),new I(l[0],l[1],l[2])),a.normalized){const u=kc(hs[a.componentType]);s.min.multiplyScalar(u),s.max.multiplyScalar(u)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;const r=e.targets;if(r!==void 0){const a=new I,c=new I;for(let l=0,u=r.length;l<u;l++){const h=r[l];if(h.POSITION!==void 0){const d=t.json.accessors[h.POSITION],f=d.min,p=d.max;if(f!==void 0&&p!==void 0){if(c.setX(Math.max(Math.abs(f[0]),Math.abs(p[0]))),c.setY(Math.max(Math.abs(f[1]),Math.abs(p[1]))),c.setZ(Math.max(Math.abs(f[2]),Math.abs(p[2]))),d.normalized){const _=kc(hs[d.componentType]);c.multiplyScalar(_)}a.max(c)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(a)}i.boundingBox=s;const o=new En;s.getCenter(o.center),o.radius=s.min.distanceTo(s.max)/2,i.boundingSphere=o}function Ch(i,e,t){const n=e.attributes,s=[];function r(o,a){return t.getDependency("accessor",o).then(function(c){i.setAttribute(a,c)})}for(const o in n){const a=Bc[o]||o.toLowerCase();a in i.attributes||s.push(r(n[o],a))}if(e.indices!==void 0&&!i.index){const o=t.getDependency("accessor",e.indices).then(function(a){i.setIndex(a)});s.push(o)}return Ge.workingColorSpace!==Ot&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${Ge.workingColorSpace}" not supported.`),Un(i,e),Gy(i,e,t),Promise.all(s).then(function(){return e.targets!==void 0?Fy(i,e.targets,t):i})}const _n={x:Math.SQRT1_2,y:Math.SQRT1_2},_r=.55;function Ph(i,e,t){return(e[0]-i[0])*(t[1]-i[1])-(e[1]-i[1])*(t[0]-i[0])}function Nf(i){const e=[...i].sort((s,r)=>s[0]-r[0]||s[1]-r[1]);if(e.length<=2)return e;const t=[];for(const s of e){for(;t.length>=2&&Ph(t[t.length-2],t[t.length-1],s)<=0;)t.pop();t.push(s)}const n=[];for(let s=e.length-1;s>=0;s--){const r=e[s];for(;n.length>=2&&Ph(n[n.length-2],n[n.length-1],r)<=0;)n.pop();n.push(r)}return t.slice(0,-1).concat(n.slice(0,-1))}function Uf(i,e){const t=Math.max(0,e)*_r,n=_n.x*t,s=_n.y*t,r=i.map(([o,a])=>[o+n,a+s]);return Nf([...i,...r])}function Of(i){const t=i.layers.reduce((n,s)=>Math.max(n,s.zBottom+s.height),0)+(i.roofHeight??0);return i.footprintPolygon&&i.footprintPolygon.length>=3?[{polygon:Nf(i.footprintPolygon),height:t}]:i.collisionParts.map(n=>({polygon:[[n.x-n.w/2,n.y-n.d/2],[n.x+n.w/2,n.y-n.d/2],[n.x+n.w/2,n.y+n.d/2],[n.x-n.w/2,n.y+n.d/2]],height:t}))}const Sl=.06;function Ff(i,e,t){const n=[];for(let s=0;s+8<i.length;s+=9){let r=!0;const o=[];for(let a=0;a<3;a++){const c=i[s+a*3],l=i[s+a*3+2],u=i[s+a*3+1]-e(c,l);u<t&&(r=!1),o.push(u)}if(r)for(let a=0;a<3;a++){const c=o[a]*_r,l=i[s+a*3]+_n.x*c,u=i[s+a*3+2]+_n.y*c;n.push(l,e(l,u)+Sl,u)}}return new Float32Array(n)}const Ua=.55,Gt=new Float64Array(8),Wt=new Float64Array(8),ns=new Int32Array(8),lr=new Int32Array(16);function Wy(i,e,t,n,s){return(i[n]-i[t])*(e[s]-e[t])-(e[n]-e[t])*(i[s]-i[t])}function Xy(){for(let i=0;i<8;i++)ns[i]=i;for(let i=1;i<8;i++){const e=ns[i],t=Gt[e],n=Wt[e];let s=i-1;for(;s>=0;){const r=ns[s],o=Gt[r];if(o<t||o===t&&Wt[r]<=n)break;ns[s+1]=r,s--}ns[s+1]=e}}function Ih(i,e,t,n){let s=0,r=i;for(;r!==e;){const o=ns[r];for(;s>=2&&Wy(Gt,Wt,lr[n+s-2],lr[n+s-1],o)<=0;)s--;lr[n+s++]=o,r+=t}return s}function zR(i,e,t,n,s,r,o,a,c){const l=Math.cos(s),u=Math.sin(s),h=r*.5,d=o*.5,f=Math.max(0,a)*_r,p=Math.max(0,c)*_r,_=_n.x*f,g=_n.y*f,m=_n.x*p,M=_n.y*p,y=t+l*h-u*d,x=n+u*h+l*d,R=t+l*h+u*d,b=n+u*h-l*d,A=t-l*h+u*d,P=n-u*h-l*d,E=t-l*h-u*d,v=n-u*h+l*d;Gt[0]=y+_,Wt[0]=x+g,Gt[1]=R+_,Wt[1]=b+g,Gt[2]=A+_,Wt[2]=P+g,Gt[3]=E+_,Wt[3]=v+g,Gt[4]=y+m,Wt[4]=x+M,Gt[5]=R+m,Wt[5]=b+M,Gt[6]=A+m,Wt[6]=P+M,Gt[7]=E+m,Wt[7]=v+M,Xy();const C=Ih(0,8,1,0),F=Ih(7,-1,-1,8);let O=0;for(let k=0;k<C-1;k++){const Z=lr[k];i[O]=Gt[Z],e[O]=Wt[Z],O++}for(let k=0;k<F-1;k++){const Z=lr[8+k];i[O]=Gt[Z],e[O]=Wt[Z],O++}const z=i[O-1],X=e[O-1];for(let k=O;k<8;k++)i[k]=z,e[k]=X;return O}const Bf=20;function kf(i,e){return(e+32768)*65536+(i+32768)}function Yy(i,e,t){let n=!1;for(let s=0,r=i.length-1;s<i.length;r=s++){const o=i[s][0],a=i[s][1],c=i[r][0],l=i[r][1];a>t!=l>t&&e<(c-o)*(t-a)/(l-a)+o&&(n=!n)}return n}function qy(i){let e=1/0,t=-1/0,n=1/0,s=-1/0;for(let r=0;r<i.length;r++){const o=i[r][0],a=i[r][1];o<e&&(e=o),o>t&&(t=o),a<n&&(n=a),a>s&&(s=a)}return{poly:i,minX:e,maxX:t,minY:n,maxY:s}}function Ky(i,e){const t=Bf,n=qy(e),s=Math.floor(n.minX/t),r=Math.floor(n.maxX/t),o=Math.floor(n.minY/t),a=Math.floor(n.maxY/t);for(let c=o;c<=a;c++)for(let l=s;l<=r;l++){const u=kf(l,c),h=i.get(u);h?h.push(n):i.set(u,[n])}}function $y(i,e,t){return e<i.minX||e>i.maxX||t<i.minY||t>i.maxY?!1:Yy(i.poly,e,t)}function Zy(i){const e=Bf,t=new Map;let n=0;for(let s=0;s<i.length;s++){const r=i[s];r.length<3||(n++,Ky(t,r))}return{polygonCount:n,isShadowedAt(s,r){const o=t.get(kf(Math.floor(s/e),Math.floor(r/e)));if(!o)return!1;for(let a=0;a<o.length;a++)if($y(o[a],s,r))return!0;return!1}}}const pt=200,Lh=4,mt=25,xn=pt/mt,ut=10,Tt=pt/ut,jy=1;function Hf(i,e,t=!1){if(!(!!t&&i>=3&&e>=3))return{minX:0,maxX:i*pt,minY:0,maxY:e*pt,hasBorder:!1};const s=jy*pt;return{minX:s,maxX:i*pt-s,minY:s,maxY:e*pt-s,hasBorder:!0}}const Ae=4,nt=mt/Ae,Jy=nt*Math.SQRT2/2,Qy=.05,Zs=1e-6;function eS(i,e,t,n){const s=n[0]-t[0],r=n[1]-t[1],o=s*s+r*r,a=o>0?Math.max(0,Math.min(1,((i-t[0])*s+(e-t[1])*r)/o)):0;return Math.hypot(t[0]+s*a-i,t[1]+r*a-e)}function tS(i,e,t){let n=!1;for(let s=0,r=t.length-1;s<t.length;r=s++){const[o,a]=t[s],[c,l]=t[r];a>e!=l>e&&i<(c-o)*(e-a)/(l-a)+o&&(n=!n)}return n}function nS(i,e,t){if(i.kind==="polygon"&&tS(e,t,i.polygon))return 0;const n=i.kind==="band"?i.pts:i.polygon;if(n.length===1)return Math.hypot(n[0][0]-e,n[0][1]-t);let s=1/0;const r=i.kind==="band"?n.length-1:n.length;for(let o=0;o<r;o++)s=Math.min(s,eS(e,t,n[o],n[(o+1)%n.length]));return s}class iS{constructor(e,t){this.subCols=e,this.subRows=t}sources=new Map;range(e,t){const n=e.map(r=>r[0]),s=e.map(r=>r[1]);return{sx0:Math.max(0,Math.floor((Math.min(...n)-t)/nt)),sx1:Math.min(this.subCols-1,Math.floor((Math.max(...n)+t)/nt)),sy0:Math.max(0,Math.floor((Math.min(...s)-t)/nt)),sy1:Math.min(this.subRows-1,Math.floor((Math.max(...s)+t)/nt))}}add(e){const t=e.kind==="band"?e.pts:e.polygon;if(t.length===0)return;const n=(e.kind==="band"?e.halfWidth:e.margin)+Jy,s=this.range(t,n);for(let r=s.sy0;r<=s.sy1;r++)for(let o=s.sx0;o<=s.sx1;o++)nS(e,(o+.5)*nt,(r+.5)*nt)<=n&&this.mark(r*this.subCols+o,e.sourceId)}mark(e,t){const n=this.sources.get(e);n?n.includes(t)||n.push(t):this.sources.set(e,[t])}has(e,t){return e>=0&&t>=0&&e<this.subCols&&t<this.subRows&&this.sources.has(t*this.subCols+e)}}function sS(i,e){return i.side!==e.side?i.side<e.side?-1:1:i.line!==e.line?i.line-e.line:i.t0-e.t0}function rS(i){const e=(i.t0+i.t1)/2,t=Math.floor(e/mt),n=i.side==="east";return{side:i.side,cellX:n?i.cell:t,cellY:n?t:i.cell,x:n?i.line:e,y:n?e:i.line,dropMeters:i.drop,grade:i.drop/mt,sourceIds:[...i.sources].sort()}}function oS(i){const e=[];for(const t of[...i].sort(sS)){const n=e[e.length-1];n&&aS(n,t)?cS(n,t):e.push({...t,sources:[...t.sources]})}return e.map(rS)}function aS(i,e){return i.side===e.side&&i.line===e.line&&Math.abs(i.t1-e.t0)<1e-6}function cS(i,e){i.t1=e.t1,i.drop=Math.max(i.drop,e.drop);for(const t of e.sources)i.sources.includes(t)||i.sources.push(t)}function es(i,e,t){return(i.z00*(1-e)+i.z10*e)*(1-t)+(i.z01*(1-e)+i.z11*e)*t}class lS{constructor(e,t,n){if(this.cells=e,this.cols=t*xn,this.cols<=0||e.length===0)throw new Error("buildTerrainSurface: invalid terrain grid");this.rows=Math.floor(e.length/this.cols),this.subCols=this.cols*Ae,this.subRows=this.rows*Ae,this.mask=new iS(this.subCols,this.subRows);for(const s of n)this.mask.add(s);this.cliffRamps=oS(this.collectRampPieces())}cols;rows;cliffRamps;subCols;subRows;mask;cellAt(e,t){return this.cells[Math.max(0,Math.min(this.rows-1,t))*this.cols+Math.max(0,Math.min(this.cols-1,e))]}isEastEdgeSlope(e,t){return this.cellAt(e,t).slopeEast&&(this.cellAt(e+1,t).slopeWest??!0)}isSouthEdgeSlope(e,t){return this.cellAt(e,t).slopeSouth&&(this.cellAt(e,t+1).slopeNorth??!0)}corners(e,t,n){const s=this.cellAt(e,t),r=n||this.isEastEdgeSlope(e,t),o=n||this.isSouthEdgeSlope(e,t),a=s.z;return{z00:a,z10:r?this.cellAt(e+1,t).z:a,z01:o?this.cellAt(e,t+1).z:a,z11:r&&o?this.cellAt(e+1,t+1).z:a,east:r,south:o}}locate(e,t){const n=Math.max(0,Math.min(this.cols-1e-6,e/mt)),s=Math.max(0,Math.min(this.rows-1e-6,t/mt)),r=Math.floor(n),o=Math.floor(s),a=Math.min(this.subCols-1,Math.floor(n*Ae)),c=Math.min(this.subRows-1,Math.floor(s*Ae));return{k:this.corners(r,o,this.mask.has(a,c)),u:n-r,v:s-o}}heightAt(e,t){const n=this.locate(e,t);return es(n.k,n.u,n.v)}evaluate(e,t){const{k:n,u:s,v:r}=this.locate(e,t),o=(n.z10-n.z00)/mt,a=(n.z01-n.z00)/mt;return{z:es(n,s,r),slopeRadians:Math.atan(Math.hypot(o,a)),isCliffEdge:!n.east||!n.south}}subQuadCorners(e,t){if(e<0||t<0||e>=this.subCols||t>=this.subRows){const u=e*nt,h=t*nt,d=u+nt,f=h+nt;return[this.heightAt(u,h),this.heightAt(d,h),this.heightAt(u,f),this.heightAt(d,f)]}const n=Math.floor(e/Ae),s=Math.floor(t/Ae),r=this.corners(n,s,this.mask.has(e,t)),o=(e-n*Ae)/Ae,a=(t-s*Ae)/Ae,c=o+1/Ae,l=a+1/Ae;return[es(r,o,a),es(r,c,a),es(r,o,l),es(r,c,l)]}meshHeightAt(e,t){const n=e/nt,s=t/nt,r=Math.floor(n),o=Math.floor(s),a=n-r,c=s-o;if(r<0||o<0||r>=this.subCols||o>=this.subRows){const F=r*nt,O=o*nt,z=F+nt,X=O+nt,k=this.heightAt(F,O),Z=this.heightAt(z,O),G=this.heightAt(F,X),te=this.heightAt(z,X);return c<=a?k+(Z-k)*a+(te-Z)*c:k+(G-k)*c+(te-G)*a}const l=Math.floor(r/Ae),u=Math.floor(o/Ae),h=this.cellAt(l,u),d=this.mask.has(r,o),f=d||this.isEastEdgeSlope(l,u),p=d||this.isSouthEdgeSlope(l,u),_=h.z,g=f?this.cellAt(l+1,u).z:_,m=p?this.cellAt(l,u+1).z:_,M=f&&p?this.cellAt(l+1,u+1).z:_,y=1/Ae,x=(r-l*Ae)*y,R=(o-u*Ae)*y,b=x+y,A=R+y,P=_*(1-x)*(1-R)+g*x*(1-R)+m*(1-x)*R+M*x*R,E=_*(1-b)*(1-R)+g*b*(1-R)+m*(1-b)*R+M*b*R,v=_*(1-x)*(1-A)+g*x*(1-A)+m*(1-x)*A+M*x*A,C=_*(1-b)*(1-A)+g*b*(1-A)+m*(1-b)*A+M*b*A;return c<=a?P+(E-P)*a+(C-E)*c:P+(v-P)*c+(C-v)*a}isRamp(e,t){return this.mask.has(e,t)}isPlanarCell(e,t){for(let s=0;s<Ae*Ae;s++)if(this.mask.has(e*Ae+s%Ae,t*Ae+Math.floor(s/Ae)))return!1;const n=this.corners(e,t,!1);return Math.abs(n.z00+n.z11-n.z10-n.z01)<Zs}subQuadPlane(e,t){const[n,s,r,o]=this.subQuadCorners(e,t);if(Math.abs(n+o-s-r)>=Zs)return null;const a=(s-n)/nt,c=(r-n)/nt;return{c:n-a*e*nt-c*t*nt,gx:a,gy:c}}planeOver(e,t,n,s){const r=this.subQuadPlane(e,t);if(!r)return null;for(let o=t;o<=s;o++)for(let a=e;a<=n;a++){const c=this.subQuadPlane(a,o);if(!c||Math.abs(c.c-r.c)>=Zs||Math.abs(c.gx-r.gx)>=Zs||Math.abs(c.gy-r.gy)>=Zs)return null}return r}collectRampPieces(){const e=[];for(const[t,n]of this.mask.sources){const s=t%this.subCols,r=Math.floor(t/this.subCols),o=this.rampPiece("east",s,r,n),a=this.rampPiece("south",s,r,n);o&&e.push(o),a&&e.push(a)}return e}rampPiece(e,t,n,s){const r=Math.floor(t/Ae),o=Math.floor(n/Ae),a=this.cellAt(r,o),c=e==="east";if((c?t:n)%Ae!==Ae-1||(c?this.isEastEdgeSlope(r,o)||r+1>=this.cols:this.isSouthEdgeSlope(r,o)||o+1>=this.rows))return null;const u=Math.abs((c?this.cellAt(r+1,o):this.cellAt(r,o+1)).z-a.z);if(u<=Qy)return null;const h=c?n:t;return{side:e,line:((c?r:o)+1)*mt,t0:h*nt,t1:(h+1)*nt,cell:c?r:o,drop:u,sources:s}}}function wo(i){return new lS(i.cells,i.chunksX,i.corridors??[])}const Xn={R1_1L:3.5,R1_2L:6.5,R2_4L:13,R3_4L_MED:16,R4_6L_MED:22.5},yn={S1_STANDARD:2.5,S2_BOULEVARD:4.5,S3_COMMERCIAL:4.5,S4_ARCADE:3.5,S5_WATERFRONT:3},Ro={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:4,R4_6L_MED:6};function gi(i){return Xn[i]*.5}const uS=2,hS=4*Math.PI/180,Dh=8,Nh=257,dS=7,fS=5*Math.PI/180,Uh=2;function Mn(i,e){return Math.hypot(e[0]-i[0],e[1]-i[1])}function Co(i,e,t){return[i[0]+(e[0]-i[0])*t,i[1]+(e[1]-i[1])*t]}function Di(i,e,t,n){const s=1-n;return[s*s*i[0]+2*s*n*e[0]+n*n*t[0],s*s*i[1]+2*s*n*e[1]+n*n*t[1]]}function Oh(i,e,t,n){const s=2*(1-n)*(e[0]-i[0])+2*n*(t[0]-e[0]),r=2*(1-n)*(e[1]-i[1])+2*n*(t[1]-e[1]);return Math.atan2(r,s)}function zf(i,e){const t=Math.abs(i-e)%(Math.PI*2);return t>Math.PI?Math.PI*2-t:t}function Fh(i,e){const t=Mn(i,e);return t<1e-9?null:[-(e[1]-i[1])/t,(e[0]-i[0])/t]}function El(i,e,t){let n=Array.from({length:Dh+1},(s,r)=>r/Dh);for(let s=0;s<8&&n.length<Nh;s++){const r=[n[0]];let o=!1;for(let a=1;a<n.length;a++){const c=n[a-1],l=n[a],u=Mn(Di(i,e,t,c),Di(i,e,t,l))>uS,h=zf(Oh(i,e,t,c),Oh(i,e,t,l))>hS;(u||h)&&r.length+(n.length-a)<Nh&&(r.push((c+l)/2),o=!0),r.push(l)}if(n=r,!o)break}return n}function Bh(i,e){return[(i[0]+e[0])*.5,(i[1]+e[1])*.5]}function pS(i,e,t){const n=[i];for(let s=0;s<e.length;s++){const r=[e[s][0],e[s][1]],o=s===0?i:Bh([e[s-1][0],e[s-1][1]],r),a=s===e.length-1?t:Bh(r,[e[s+1][0],e[s+1][1]]),c=El(o,r,a).map(l=>Di(o,r,a,l));for(let l=1;l<c.length;l++)n.push(c[l])}return n[0]=i,n[n.length-1]=t,n}function Vo(i,e,t){const n=[e.x,e.y],s=[t.x,t.y];if(i.geometryType==="spline"&&i.controlPoints.length===1){const o=[i.controlPoints[0][0],i.controlPoints[0][1]],a=El(n,o,s).map(c=>Di(n,o,s,c));return a[0]=n,a[a.length-1]=s,a}if(i.geometryType==="spline"&&i.controlPoints.length>=2)return pS(n,i.controlPoints,s);const r=[n,...i.controlPoints.map(o=>[o[0],o[1]]),s];return r.length<=2?r:Vf(r,Math.max(dS,gi(i.roadProfile)+1))}function Yn(i){let e=0;for(let t=1;t<i.length;t++)e+=Mn(i[t-1],i[t]);return e}function qn(i,e){if(i.length===0)return{point:[0,0],tangent:[1,0]};if(i.length===1)return{point:[i[0][0],i[0][1]],tangent:[1,0]};let t=Math.max(0,e),n=[1,0];for(let r=1;r<i.length;r++){const o=Mn(i[r-1],i[r]);if(!(o<1e-9)){if(n=[(i[r][0]-i[r-1][0])/o,(i[r][1]-i[r-1][1])/o],t<=o)return{point:Co(i[r-1],i[r],t/o),tangent:n};t-=o}}const s=i[i.length-1];return{point:[s[0],s[1]],tangent:n}}function Ss(i,e,t){const n=Yn(i);let s=Math.max(0,e),r=Math.max(0,t);if(s+r>n*.98){const c=n*.98/(s+r||1);s*=c,r*=c}const o=[qn(i,s).point];let a=0;for(let c=1;c<i.length-1;c++)a+=Mn(i[c-1],i[c]),a>s+1e-6&&a<n-r-1e-6&&o.push([i[c][0],i[c][1]]);return o.push(qn(i,n-r).point),o}function kn(i,e){const t=i.length,n=[];for(let s=0;s<t;s++){const r=s>0?Fh(i[s-1],i[s]):null,o=s<t-1?Fh(i[s],i[s+1]):null,a=r??o??[0,0],c=o??r??[0,0];let l=a[0]+c[0],u=a[1]+c[1];const h=Math.hypot(l,u)||1;l/=h,u/=h;const d=Math.min(Uh,1/Math.max(1/Uh,l*a[0]+u*a[1]));n.push([i[s][0]+l*e*d,i[s][1]+u*e*d])}return n}function Vf(i,e){const t=i.filter((r,o)=>o===0||Mn(i[o-1],r)>1e-6);if(t.length<=2)return t.map(r=>[r[0],r[1]]);const n=[[t[0][0],t[0][1]]];for(let r=1;r<t.length-1;r++){const o=t[r],a=t[r-1],c=t[r+1],l=Mn(o,a),u=Mn(o,c),h=zf(Math.atan2(o[1]-a[1],o[0]-a[0]),Math.atan2(c[1]-o[1],c[0]-o[0]));if(h<.001){n.push([o[0],o[1]]);continue}const d=Math.min(e,l/2,u/2),f=Co(o,a,d/l),p=Co(o,c,d/u),_=Math.max(2,Math.ceil(h/fS));for(let g=0;g<=_;g++)n.push(Di(f,o,p,g/_))}const s=t[t.length-1];return n.push([s[0],s[1]]),n.filter((r,o)=>o===0||Mn(n[o-1],r)>1e-6)}function mS(i,e){if(i.length<2)return i.map(n=>[n[0],n[1]]);const t=[[i[0][0],i[0][1]]];for(let n=1;n<i.length;n++){const s=Math.max(1,Math.ceil(Mn(i[n-1],i[n])/e));for(let r=1;r<=s;r++)t.push(Co(i[n-1],i[n],r/s))}return t}function gS(i,e,t,n){const s=e[0]*n[1]-e[1]*n[0];if(Math.abs(s)<1e-6)return null;const r=t[0]-i[0],o=t[1]-i[1];return{s:(r*n[1]-o*n[0])/s,r:(r*e[1]-o*e[0])/s}}const kh=5,Hh=.5,_S=2,xS=35,MS=.45,Go=Math.PI/180,Hc=60*Go,vS=.5*Go,yS=30*Go,Gf=20*Go,SS=40,ES=10,TS=2,bS=.85,zh=10,AS=8,wS="_wp_",ur=Math.PI*2;function Po(i){return(i%ur+ur)%ur}function Wf(i,e){const t=Po(i-e);return t>Math.PI?ur-t:t}function Wo(i,e){return Po(e-i)||ur}function Xf(i,e){return Math.hypot(e[0]-i[0],e[1]-i[1])}function Yf(i){return i.includes(wS)}function Tl(i,e){const t=i.lines.get(e.edge.id)??[];return e.end==="from"?t:[...t].reverse()}function qf(i){const e=qn(i,Math.min(.5,Yn(i)/2));return Math.atan2(e.tangent[1],e.tangent[0])}function Kf(i){const e=yn[i.edge.sidewalkLeft],t=yn[i.edge.sidewalkRight];return i.end==="from"?{plus:e,minus:t}:{plus:t,minus:e}}function Vh(i){const e=Kf(i);return gi(i.edge.roadProfile)+Math.max(e.plus,e.minus)}function $f(i,e){return(i.incident.get(e)??[]).map(t=>({...t,angle:qf(Tl(i,t))})).sort((t,n)=>t.angle-n.angle)}function RS(i,e){const t={nodeMap:new Map(i.map(n=>[n.id,n])),lines:new Map,incident:new Map,valid:[],bent:new Set,warnings:[]};for(const n of e){const s=t.nodeMap.get(n.from),r=t.nodeMap.get(n.to);if(!s||!r)continue;if(n.from===n.to){t.warnings.push({code:"SELF_LOOP_EDGE",edgeId:n.id,x:s.x,y:s.y});continue}const o=Vo(n,s,r);if(!(Yn(o)<.5)){t.lines.set(n.id,o),t.valid.push(n);for(const a of[{id:n.from,end:"from"},{id:n.to,end:"to"}]){const c=t.incident.get(a.id)??[];c.push({edge:n,end:a.end}),t.incident.set(a.id,c)}}}return t}function CS(i,e){const t=$f(i,e.id);if(t.length<2)return;t.some((s,r)=>Wo(s.angle,t[(r+1)%t.length].angle)<yS)&&i.warnings.push({code:"ACUTE_INTERSECTION",nodeId:e.id,x:e.x,y:e.y})}function Gh(i,e){return e.some(t=>t!==i&&Wf(t.angle,i.angle)>=Math.PI-Gf)}function PS(i,e,t){const n=Ro[i.edge.roadProfile],s=Ro[e.edge.roadProfile];if(n!==s)return n<s;const r=Xn[i.edge.roadProfile],o=Xn[e.edge.roadProfile];if(r!==o)return r<o;const a=Gh(i,t),c=Gh(e,t);return a!==c?!a:i.edge.id>e.edge.id}function IS(i,e,t){const n=i.angle+t*(Math.PI/2);if(Wf(n,e.angle)>=Hc)return n;const s=t>0?Po(e.angle-i.angle):Po(i.angle-e.angle);return s/2<Hc?null:i.angle+t*(s/2)}function LS(i,e,t){const n=i.length,s=i[e],r=i[(e+1)%n],o=Wo(s.angle,r.angle);if(o>=Hc-vS)return null;const a=PS(s,r,i),c=a?s:r,l=`${c.edge.id}|${c.end}`;if(t.has(l))return null;t.add(l);const u=a?-1:1,h=i[(i.indexOf(c)+u+n)%n],d=a?r:s,f=IS(d,h,u);return f===null?null:{bendee:c,partner:d,target:f,gap:o}}function DS(i,e){for(let t=0;t<i.length;t++){const n=LS(i,t,e);if(n)return n}return null}function NS(i,e,t){const n=Yn(e);if(n<SS)return null;const s=Vh(t.partner),r=Math.min(s+ES,.35*n),o=Math.max(Math.sin(t.gap),.001),a=(s+Vh(t.bendee)+TS)/o,c=Math.min(Math.max(r/o,a,1.5*r),bS*n),l=[i[0]+Math.cos(t.target)*r,i[1]+Math.sin(t.target)*r],u=Ss(e,c,0);return Vf([i,l,...u],Math.max(7,gi(t.bendee.edge.roadProfile)+1))}function US(i,e){const t=i.incident.get(e.id)?.length??0;if(t<3||Yf(e.id))return;const n=new Set;for(let s=0;s<t;s++){const r=DS($f(i,e.id),n);if(!r)return;const o=NS([e.x,e.y],Tl(i,r.bendee),r);o&&(i.lines.set(r.bendee.edge.id,r.bendee.end==="from"?o:[...o].reverse()),i.bent.add(`${e.id}|${r.bendee.edge.id}|${r.bendee.end}`),i.warnings.push({code:"SHALLOW_ARM_BENT",nodeId:e.id,edgeId:r.bendee.edge.id,x:e.x,y:e.y}))}}function OS(i,e){return(i.incident.get(e.id)??[]).map(t=>{const n=Tl(i,t),s=Kf(t),r=qf(n);return{edgeId:t.edge.id,end:t.end,angle:r,trim:0,mouth:[e.x,e.y],dir:[Math.cos(r),Math.sin(r)],halfWidth:gi(t.edge.roadProfile),sidewalkPlus:s.plus,sidewalkMinus:s.minus,bent:i.bent.has(`${e.id}|${t.edge.id}|${t.end}`),outward:n}}).sort((t,n)=>t.angle-n.angle)}function FS(i,e,t){return e===1?"dead_end":t==="none"?"none":e===2?Yf(i)?"waypoint":"pedestrian_crossing":"junction"}function BS(i,e){const t=Wo(i.angle,e.angle);if(t>=Math.PI-1e-6)return[0,0];const n=Math.sin(t),s=Math.cos(t),r=i.halfWidth,o=e.halfWidth,a=r+i.sidewalkPlus,c=o+e.sidewalkMinus;return[Math.max((o+r*s)/n+kh,(c+a*s)/n+Hh),Math.max((r+o*s)/n+kh,(a+c*s)/n+Hh)]}function kS(i,e=!1){const t=i.length;if(t<2)return;const n=i.map(()=>e?0:_S);for(let s=0;s<t;s++){const r=(s+1)%t,[o,a]=BS(i[s],i[r]);n[s]=Math.max(n[s],o),n[r]=Math.max(n[r],a)}i.forEach((s,r)=>{s.trim=Math.min(n[r],xS,MS*Yn(s.outward));const o=qn(s.outward,s.trim);s.mouth=o.point,s.dir=o.tangent})}function js(i,e){return[i.mouth[0]-i.dir[1]*e,i.mouth[1]+i.dir[0]*e]}function Wh(i,e,t){const n=[];for(let s=0;s<=zh;s++){const r=s/zh;n.push(e?Di(i,e,t,r):[i[0]+(t[0]-i[0])*r,i[1]+(t[1]-i[1])*r])}return n}function Xh(i,e,t,n,s){const r=gS(e,t,n,s);if(!r||r.s>1e-6||r.r>1e-6)return null;const o=[e[0]+t[0]*r.s,e[1]+t[1]*r.s];return i.reflex&&Xf(o,i.center)>i.reach?null:o}function HS(i,e){const{arms:t}=i;if(t.length<2)return;const n=[];t.forEach((s,r)=>{const o=t[(r+1)%t.length],a={center:e,reflex:Wo(s.angle,o.angle)>=Math.PI-1e-6,reach:Math.max(s.trim,o.trim)+2*Math.max(s.halfWidth,o.halfWidth)},c=js(s,s.halfWidth),l=js(o,-o.halfWidth),u=Wh(c,Xh(a,c,s.dir,l,o.dir),l),h=js(s,s.halfWidth+s.sidewalkPlus),d=js(o,-(o.halfWidth+o.sidewalkMinus)),f={...a,reach:a.reach+AS},p=Wh(h,Xh(f,h,s.dir,d,o.dir),d);n.push(js(s,-s.halfWidth),...u.slice(0,-1)),i.sidewalkCorners.push({inner:u,outer:p})}),i.carriageway=n.filter((s,r)=>Xf(s,n[(r+n.length-1)%n.length])>1e-6)}function Xo(i,e){const t=RS(i,e);for(const o of i)CS(t,o),US(t,o);const n=new Map,s=new Map;for(const o of i){const a=OS(t,o);if(a.length===0)continue;kS(a,o.override==="none");for(const l of a)s.set(`${l.edgeId}|${l.end}`,l.trim);const c={nodeId:o.id,kind:FS(o.id,a.length,o.override),arms:a,carriageway:[],sidewalkCorners:[]};HS(c,[o.x,o.y]),n.set(o.id,c)}const r=new Map;for(const o of t.valid){const a=t.lines.get(o.id)??[],c=s.get(`${o.id}|from`)??0,l=s.get(`${o.id}|to`)??0;r.set(o.id,{edgeId:o.id,centerline:a,trimStart:c,trimEnd:l,base:Ss(a,c,l)})}return{nodes:n,edges:r,warnings:t.warnings}}const Yh=new WeakMap;function bl(i,e){const t=Yh.get(e);if(t&&t.nodes===i)return t.layout;const n=Xo(i,e);return Yh.set(e,{nodes:i,layout:n}),n}const qh=1;function Zf(i,e,t=Xo(i,e)){const n=new Map(e.map(r=>[r.id,r])),s=[];for(const[r,o]of t.edges){const a=n.get(r);if(!a||a.elevationMode!=="ground"||o.centerline.length<2)continue;const c=Math.max(yn[a.sidewalkLeft],yn[a.sidewalkRight]);s.push({kind:"band",sourceId:r,pts:o.centerline,halfWidth:Xn[a.roadProfile]/2+c+qh})}for(const[r,o]of t.nodes){if(o.carriageway.length<3||!o.arms.every(c=>n.get(c.edgeId)?.elevationMode==="ground"))continue;const a=Math.max(0,...o.arms.map(c=>Math.max(c.sidewalkPlus,c.sidewalkMinus)));s.push({kind:"polygon",sourceId:r,polygon:o.carriageway,margin:a+qh})}return s}function zS(i){return wo({cells:i.terrainCells,chunksX:i.spec.chunksX,corridors:Zf(i.nodes,i.edges)})}const Kh=new WeakMap;function Ft(i){const e=Kh.get(i);if(e&&e.terrainCells===i.terrainCells&&e.chunksX===i.spec.chunksX&&e.nodes===i.nodes&&e.edges===i.edges)return e.surface;const t=zS(i);return Kh.set(i,{terrainCells:i.terrainCells,chunksX:i.spec.chunksX,nodes:i.nodes,edges:i.edges,surface:t}),t}const VS={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3},GS=.65,WS=new Set(["R3_4L_MED","R4_6L_MED"]);function jf(i){return Math.max(1.2,gi(i)-.35)}function Jf(i){const e=jf(i);if(i==="R1_1L")return[e,-e];const t=WS.has(i)?GS:0,n=VS[i];return n===2?[e,gi(i)*.5,t]:Array.from({length:n+1},(s,r)=>e-(e-t)*r/n)}function VR(i){const e=Jf(i);return e.slice(0,-1).map((t,n)=>(t+e[n+1])/2)}function XS(i){return i==="R1_1L"?[]:Jf(i).slice(1,-1)}function Qf(i,e,t){if(e.kind!=="junction"||i.override==="roundabout"||i.hasTrafficLight===!1)return!1;const n=e.arms.map(s=>t.get(s.edgeId)).filter(s=>!!s&&s.kind==="road");return n.length<3?!1:n.every(s=>s.elevationMode!=="viaduct"&&s.elevationMode!=="ramp")}function YS(i,e){const t=bl(i,e),n=new Map(e.map(r=>[r.id,r])),s=[];for(let r=0;r<i.length;r++){const o=i[r],a=t.nodes.get(o.id);if(!a||!Qf(o,a,n))continue;const c=a.arms.reduce((u,h)=>Math.max(u,Math.hypot(h.mouth[0]-o.x,h.mouth[1]-o.y)),8),l=o.override==="scramble";s.push({nodeId:o.id,x:o.x,y:o.y,radius:Math.max(l?22:14,Math.ceil(c+6)),phaseOffsetSec:r%2*6,isScramble:l})}return s}const ep=1,qS=1,KS=1e3;function tp(i,e,t){const n=[e.x,e.y],s=[t.x,t.y];if(i.geometryType==="spline"&&i.controlPoints.length>0){const o=[i.controlPoints[0][0],i.controlPoints[0][1]];return El(n,o,s).map(a=>({p:Di(n,o,s,a),param:a}))}return[n,...i.controlPoints.map(o=>[o[0],o[1]]),s].map((o,a)=>({p:o,param:a}))}function $S(i,e){return i.kind!==e.kind||i.elevationMode!==e.elevationMode?!1:i.elevationMode==="custom"?Math.abs((i.customHeightMeters??0)-(e.customHeightMeters??0))<.5:!0}function ZS(i,e){const t=new Map(i.map(s=>[s.id,s])),n=[];for(const s of e){const r=t.get(s.from),o=t.get(s.to);if(!r||!o||s.from===s.to)continue;const a=tp(s,r,o),c=a.map(u=>u.p[0]),l=a.map(u=>u.p[1]);n.push({e:s,a:r,b:o,pts:a,box:[Math.min(...c),Math.min(...l),Math.max(...c),Math.max(...l)]})}return n}function jS(i,e,t,n){return t&&!t.has(i.e.id)&&!t.has(e.e.id)||(n?!n(i.e,e.e):!$S(i.e,e.e))?!1:!(i.box[0]>e.box[2]||e.box[0]>i.box[2]||i.box[1]>e.box[3]||e.box[1]>i.box[3])}function JS(i,e,t,n){const s=e[0]*n[1]-e[1]*n[0];if(Math.abs(s)<1e-9)return null;const r=((t[0]-i[0])*n[1]-(t[1]-i[1])*n[0])/s,o=((t[0]-i[0])*e[1]-(t[1]-i[1])*e[0])/s;return r<0||r>1||o<0||o>1?null:{t:r,u:o}}function QS(i,e){const t=[i.a,i.b,e.a,e.b],n=[];for(let s=0;s<i.pts.length-1;s++){const r=i.pts[s].p,o=[i.pts[s+1].p[0]-r[0],i.pts[s+1].p[1]-r[1]];for(let a=0;a<e.pts.length-1;a++){const c=e.pts[a].p,l=JS(r,o,c,[e.pts[a+1].p[0]-c[0],e.pts[a+1].p[1]-c[1]]);if(!l)continue;const u=[r[0]+o[0]*l.t,r[1]+o[1]*l.t],h=t.some(f=>Math.hypot(f.x-u[0],f.y-u[1])<ep),d=n.some(f=>Math.hypot(f.point[0]-u[0],f.point[1]-u[1])<qS);h||d||n.push({edgeA:i.e.id,edgeB:e.e.id,point:u,paramA:i.pts[s].param+(i.pts[s+1].param-i.pts[s].param)*l.t,paramB:e.pts[a].param+(e.pts[a+1].param-e.pts[a].param)*l.u})}}return n}function np(i,e,t={}){const n=t.edgeIds?new Set(t.edgeIds):null,s=ZS(i,e),r=[];for(let o=0;o<s.length;o++)for(let a=o+1;a<s.length;a++)jS(s[o],s[a],n,t.pairFilter)&&r.push(...QS(s[o],s[a]));return r}function Io(i,e,t){if(t&&!e.has(i))return i;for(let n=1;;n++){const s=t?`${i}_${n}`:`${i}${n}`;if(!e.has(s))return s}}function ip(i,e,t,n,s,r){if(i.geometryType==="spline"&&i.controlPoints.length===1){const[c,l]=i.controlPoints[0],u=Math.min(1,Math.max(0,n)),h=[e.x+(c-e.x)*u,e.y+(l-e.y)*u],d=[c+(t.x-c)*u,l+(t.y-l)*u];return[{...i,to:s.id,controlPoints:[h]},{...i,id:r,from:s.id,controlPoints:[d]}]}const o=Math.max(0,Math.min(i.controlPoints.length,Math.round(n*i.controlPoints.length))),a=i.geometryType==="spline"?o:Math.floor(n);return[{...i,to:s.id,controlPoints:i.controlPoints.slice(0,a).map(c=>[c[0],c[1]])},{...i,id:r,from:s.id,controlPoints:i.controlPoints.slice(a).map(c=>[c[0],c[1]])}]}function sp(i,e,t,n){const r=i.geometryType==="spline"&&i.controlPoints.length>0?n:n/(i.controlPoints.length+1);return e.z+(t.z-e.z)*Math.min(1,Math.max(0,r))}function e1(i,e){const t=new Map(i.nodes.map(o=>[o.id,o])),n=[{edge:i.edges.find(o=>o.id===e.edgeA),param:e.paramA},{edge:i.edges.find(o=>o.id===e.edgeB),param:e.paramB}].map(o=>({...o,a:o.edge&&t.get(o.edge.from),b:o.edge&&t.get(o.edge.to)})),[s]=n;if(n.some(o=>!o.edge||!o.a||!o.b)||!s.edge||!s.a||!s.b)return null;const r={id:Io(`${e.edgeA}_x_${e.edgeB}`,i.usedNodeIds,!0),x:e.point[0],y:e.point[1],z:sp(s.edge,s.a,s.b,e.paramA)};i.usedNodeIds.add(r.id),i.nodes.push(r);for(const o of n){if(!o.edge||!o.a||!o.b)continue;const a=Io(`${o.edge.id}_p`,i.usedEdgeIds,!1);i.usedEdgeIds.add(a),i.edges.splice(i.edges.indexOf(o.edge),1,...ip(o.edge,o.a,o.b,o.param,r,a)),i.only?.has(o.edge.id)&&i.only.add(a)}return r.id}function GR(i,e={}){const t={nodes:[...i.nodes],edges:[...i.edges],usedNodeIds:new Set(i.nodes.map(s=>s.id)),usedEdgeIds:new Set(i.edges.map(s=>s.id)),only:e.edgeIds?new Set(e.edgeIds):null},n=[];for(let s=0;s<KS;s++){const r=np(t.nodes,t.edges,t.only?{edgeIds:[...t.only]}:{}),o=r.length>0?e1(t,r[0]):null;if(!o)break;n.push(o)}return{nodes:t.nodes,edges:t.edges,insertedNodeIds:n}}function t1(i,e,t,n){const s=tp(i,e,t);let r={point:s[0].p,param:s[0].param,distance:Math.hypot(n[0]-s[0].p[0],n[1]-s[0].p[1])};for(let o=1;o<s.length;o++){const a=s[o-1],c=s[o],l=c.p[0]-a.p[0],u=c.p[1]-a.p[1],h=l*l+u*u,d=h>1e-9?Math.max(0,Math.min(1,((n[0]-a.p[0])*l+(n[1]-a.p[1])*u)/h)):0,f=[a.p[0]+l*d,a.p[1]+u*d],p=Math.hypot(n[0]-f[0],n[1]-f[1]);p<r.distance&&(r={point:f,param:a.param+(c.param-a.param)*d,distance:p})}return r}function WR(i,e,t,n){const s=i.edges.find(d=>d.id===e),r=s&&i.nodes.find(d=>d.id===s.from),o=s&&i.nodes.find(d=>d.id===s.to);if(!s||!r||!o)return null;const a=t1(s,r,o,t);if([r,o].some(d=>Math.hypot(d.x-a.point[0],d.y-a.point[1])<=ep))return null;const l={id:Io(n,new Set(i.nodes.map(d=>d.id)),!0),x:a.point[0],y:a.point[1],z:sp(s,r,o,a.param)},u=Io(`${s.id}_p`,new Set(i.edges.map(d=>d.id)),!1),h=[...i.edges];return h.splice(h.indexOf(s),1,...ip(s,r,o,a.param,l,u)),{nodes:[...i.nodes,l],edges:h,nodeId:l.id}}const $h=10,n1=60,zc=10,i1=10,s1=20,r1=80,Zh={rail:0,river:1,road:2,sidewalk:3};function Es(i){if(typeof i!="number"||!Number.isFinite(i))return $h;const e=Math.round(i/zc)*zc;return Math.max($h,Math.min(n1,e))}function o1(i,e){return i.elevationMode==="viaduct"&&e.elevationMode==="viaduct"&&i.kind!==e.kind&&Math.abs(Es(i.viaductHeightMeters)-Es(e.viaductHeightMeters))<zc}function a1(i,e){const t=new Map(e.map(r=>[r.id,r])),n=np(i,e,{pairFilter:o1}),s=new Map;for(const r of n){const o=t.get(r.edgeA),a=t.get(r.edgeB);if(!o||!a)continue;const c=Zh[o.kind],l=Zh[a.kind],u=c>l||c===l&&o.id>a.id?o.id:a.id,h=s.get(u);h?h.push({point:r.point}):s.set(u,[{point:r.point}])}return s}function c1(i,e){if(!i||i.length===0)return 0;let t=0;for(const n of i){const s=Math.hypot(e[0]-n.point[0],e[1]-n.point[1]),r=Math.max(0,Math.min(1,1-(s-s1)/r1)),o=i1*r;o>t&&(t=o)}return t}const xr=.05;function li(i){return i>xr?mt:0}function l1(i){const{chunksX:e,chunksY:t}=i.spec;if(i.terrainCells.length>0)return wo({cells:i.terrainCells,chunksX:e});const n=[],s=e*t*xn*xn;for(let r=0;r<s;r++)n.push({z:0,slopeEast:!0,slopeSouth:!0});return wo({cells:n,chunksX:e})}function u1(i,e,t,n,s,r){if(e+1>=i.cols*Ae)return;const[o,,a]=i.subQuadCorners(e+1,t);if(Math.abs(n-o)<=xr&&Math.abs(s-a)<=xr)return;const c=nt,l=(e+1)*c,u=t*c,h=u+c,d=l-li(o-n),f=l+li(n-o),p=l-li(a-s),_=l+li(s-a);r.push(d,n,u,f,o,u,_,a,h,d,n,u,_,a,h,p,s,h)}function h1(i,e,t,n,s,r){if(t+1>=i.rows*Ae)return;const[o,a]=i.subQuadCorners(e,t+1);if(Math.abs(n-o)<=xr&&Math.abs(s-a)<=xr)return;const c=nt,l=e*c,u=l+c,h=(t+1)*c,d=h-li(o-n),f=h+li(n-o),p=h-li(a-s),_=h+li(s-a);r.push(l,n,d,u,s,p,u,a,_,l,n,d,u,a,_,l,o,f)}function Vc(i,e,t,n,s,r){const[,o,a,c]=n;r!=="south"&&u1(i,e,t,o,c,s),r!=="east"&&h1(i,e,t,a,c,s)}function d1(i,e,t,n){const s=Ae,r=e*s,o=t*s,a=i.subQuadCorners(r,o)[0],c=i.subQuadCorners(r+s-1,o)[1],l=i.subQuadCorners(r,o+s-1)[2],u=i.subQuadCorners(r+s-1,o+s-1)[3],h=e*mt,d=t*mt,f=mt;n.push(h,a,d,h+f,c,d,h+f,u,d+f,h,a,d,h+f,u,d+f,h,l,d+f);for(let p=0;p<s;p++)Vc(i,r+s-1,o+p,i.subQuadCorners(r+s-1,o+p),n,"east"),Vc(i,r+p,o+s-1,i.subQuadCorners(r+p,o+s-1),n,"south")}function f1(i,e,t,n){const s=nt;for(let r=t*Ae;r<(t+1)*Ae;r++)for(let o=e*Ae;o<(e+1)*Ae;o++){const a=i.subQuadCorners(o,r),[c,l,u,h]=a,d=o*s,f=r*s;n.push(d,c,f,d+s,l,f,d+s,h,f+s,d,c,f,d+s,h,f+s,d,u,f+s),Vc(i,o,r,a,n,"both")}}function rp(i,e,t,n=l1(i)){const s=[],r=Math.min(n.rows,(t+1)*xn),o=Math.min(n.cols,(e+1)*xn);for(let a=t*xn;a<r;a++)for(let c=e*xn;c<o;c++)n.isPlanarCell(c,a)?d1(n,c,a,s):f1(n,c,a,s);return new Float32Array(s)}function p1(i,e,t,n){const s=e*xn;if(s<=0||i.length===0)throw new Error("evaluateTerrainElevation: invalid terrain grid");const r=Math.floor(i.length/s),o=Math.max(0,Math.min(s-1e-6,t/mt)),a=Math.max(0,Math.min(r-1e-6,n/mt)),c=Math.floor(o),l=Math.floor(a),u=o-c,h=a-l,d=(O,z)=>Math.min(r-1,Math.max(0,z))*s+Math.min(s-1,Math.max(0,O)),f=i[d(c,l)],p=i[d(c+1,l)],_=i[d(c,l+1)],g=i[d(c+1,l+1)],m=f.slopeEast&&(p.slopeWest??!0),M=f.slopeSouth&&(_.slopeNorth??!0),y=m?p.z:f.z,x=M?_.z:f.z,R=m&&M?g.z:f.z,b=f.z*(1-u)+y*u,A=x*(1-u)+R*u,P=b*(1-h)+A*h,E=(y-f.z)/mt,v=(x-f.z)/mt,C=Math.atan(Math.hypot(E,v));return{z:P,slopeRadians:C,isCliffEdge:!m||!M}}const Gc=1e-8;function Lo(i){let e=0;for(let t=0;t<i.length;t++){const n=i[t],s=i[(t+1)%i.length];e+=n[0]*s[1]-s[0]*n[1]}return e}function jh(i,e,t,n){return n*((e[0]-i[0])*(t[1]-i[1])-(e[1]-i[1])*(t[0]-i[0]))}function m1(i,e,t,n){const s=[];for(let r=0;r<i.length;r++){const o=i[r],a=i[(r+1)%i.length],c=jh(e,t,o,n),l=jh(e,t,a,n);if(c>=0&&s.push(o),c>=0!=l>=0){const u=c/(c-l);s.push([o[0]+(a[0]-o[0])*u,o[1]+(a[1]-o[1])*u])}}return s}function g1(i,e){const t=Math.sign(Lo(e));let n=i;for(let s=0;s<e.length&&n.length>0;s++)n=m1(n,e[s],e[(s+1)%e.length],t);return n}function _1(i,e,t){const n=nt,[s,r,o,a]=i.subQuadCorners(e,t),c=e*n,l=t*n,u=c+n,h=l+n;return[{poly:[[c,l],[u,l],[u,h]],z0:s,x0:c,y0:l,gx:(r-s)/n,gy:(a-r)/n},{poly:[[c,l],[u,h],[c,h]],z0:s,x0:c,y0:l,gx:(a-o)/n,gy:(o-s)/n}]}function Oa(i,e){return i.z0+i.gx*(e[0]-i.x0)+i.gy*(e[1]-i.y0)}function x1(i,e,t,n){const s=g1(i,e.poly);if(!(s.length<3||Math.abs(Lo(s))<Gc*2))for(let r=1;r+1<s.length;r++){const[o,a,c]=[s[0],s[r],s[r+1]];Math.abs(Lo([o,a,c]))<Gc*2||n.push(o[0],Oa(e,o)+t,o[1],a[0],Oa(e,a)+t,a[1],c[0],Oa(e,c)+t,c[1])}}function Vn(i,e,t,n,s,r){const o=[e,t,n];if(Math.abs(Lo(o))<Gc*2)return;const a=nt,c=Math.floor(Math.min(e[0],t[0],n[0])/a),l=Math.floor(Math.max(e[0],t[0],n[0])/a),u=Math.floor(Math.min(e[1],t[1],n[1])/a),h=Math.floor(Math.max(e[1],t[1],n[1])/a),d=i.planeOver(c,u,l,h);if(d){for(const f of o)r.push(f[0],d.c+d.gx*f[0]+d.gy*f[1]+s,f[1]);return}for(let f=u;f<=h;f++)for(let p=c;p<=l;p++)for(const _ of _1(i,p,f))x1(o,_,s,r)}const Fa=.17,M1=2.4,v1=.48,Jh=1.05,y1=.45;function S1(i){if(i.kind==="stop_line")return[Qh(i,y1,i.width??4,0)];const e=i.kind==="scramble_crosswalk"?2.6:M1,t=Math.max(3,Math.floor((i.width??6)/Jh)),n=[];for(let s=0;s<t;s++)n.push(Qh(i,e,v1,(s-(t-1)/2)*Jh));return n}function Qh(i,e,t,n){const s=Math.cos(i.angle),r=Math.sin(i.angle);return[[-e/2,n-t/2],[e/2,n-t/2],[e/2,n+t/2],[-e/2,n+t/2]].map(([a,c])=>[i.x+a*s-c*r,i.y+a*r+c*s])}function E1(i,e,t){for(const n of i)for(const[s,r,o,a]of S1(n)){if(t){Vn(t,s,r,o,Fa,e),Vn(t,s,o,a,Fa,e);continue}const c=n.z+Fa;e.push(s[0],c,s[1],r[0],c,r[1],o[0],c,o[1],s[0],c,s[1],o[0],c,o[1],a[0],c,a[1])}}const pi=.8,Do=.35,No=1,ed=28;function td(i,e,t,n){i.push(e[0],e[1],e[2],t[0],t[1],t[2],n[0],n[1],n[2])}function vt(i,e,t,n,s){td(i,e,t,n),td(i,e,n,s)}function so(i,e,t,n,s,r,o){const a=n*.5,c=s*.5,l=e-a,u=e+a,h=t-c,d=t+c;vt(i,[l,r,h],[u,r,h],[u,o,h],[l,o,h]),vt(i,[u,r,d],[l,r,d],[l,o,d],[u,o,d]),vt(i,[l,r,d],[l,r,h],[l,o,h],[l,o,d]),vt(i,[u,r,h],[u,r,d],[u,o,d],[u,o,h]),vt(i,[l,o,h],[u,o,h],[u,o,d],[l,o,d])}function op(i,e,t,n,s,r){const o=t[0]-e[0],a=t[1]-e[1],c=Math.hypot(o,a);if(c<1e-4)return;const l=-a/c*n,u=o/c*n,h=[e[0]+l,e[1]+u],d=[t[0]+l,t[1]+u],f=[e[0]-l,e[1]-u],p=[t[0]-l,t[1]-u];vt(i,[h[0],s,h[1]],[d[0],s,d[1]],[d[0],r,d[1]],[h[0],r,h[1]]),vt(i,[p[0],s,p[1]],[f[0],s,f[1]],[f[0],r,f[1]],[p[0],r,p[1]]),vt(i,[h[0],r,h[1]],[d[0],r,d[1]],[p[0],r,p[1]],[f[0],r,f[1]]),vt(i,[f[0],s,f[1]],[p[0],s,p[1]],[d[0],s,d[1]],[h[0],s,h[1]])}function ap(i,e,t,n,s){if(i.length<2)return;const r=kn(i,e),o=kn(i,e+Do),a=kn(i,-e),c=kn(i,-(e+Do));for(let l=0;l<i.length-1;l++){const u=t(i[l],l),h=t(i[l+1],l+1),d=u-pi,f=h-pi,p=u+No,_=h+No;vt(n,[o[l][0],d,o[l][1]],[c[l][0],d,c[l][1]],[c[l+1][0],f,c[l+1][1]],[o[l+1][0],f,o[l+1][1]]),vt(n,[o[l][0],d,o[l][1]],[o[l+1][0],f,o[l+1][1]],[o[l+1][0],_,o[l+1][1]],[o[l][0],p,o[l][1]]),vt(n,[r[l+1][0],h,r[l+1][1]],[r[l][0],u,r[l][1]],[r[l][0],p,r[l][1]],[r[l+1][0],_,r[l+1][1]]),vt(n,[r[l][0],p,r[l][1]],[o[l][0],p,o[l][1]],[o[l+1][0],_,o[l+1][1]],[r[l+1][0],_,r[l+1][1]]),vt(n,[c[l+1][0],f,c[l+1][1]],[c[l][0],d,c[l][1]],[c[l][0],p,c[l][1]],[c[l+1][0],_,c[l+1][1]]),vt(n,[a[l][0],u,a[l][1]],[a[l+1][0],h,a[l+1][1]],[a[l+1][0],_,a[l+1][1]],[a[l][0],p,a[l][1]]),vt(n,[c[l][0],p,c[l][1]],[a[l][0],p,a[l][1]],[a[l+1][0],_,a[l+1][1]],[c[l+1][0],_,c[l+1][1]]);const g=(u+h)*.5,m=(p+_)*.5;s.push({x0:r[l][0],y0:r[l][1],x1:r[l+1][0],y1:r[l+1][1],zBottom:g,zTop:m},{x0:a[l][0],y0:a[l][1],x1:a[l+1][0],y1:a[l+1][1],zBottom:g,zTop:m})}}const ss=5;function nd(i,e,t){return[i[0]+(e[0]-i[0])*t,i[1]+(e[1]-i[1])*t]}function Wc(i,e,t,n,s,r,o,a,c,l){const u=s-pi,h=r-pi;(u>o||h>a)&&(vt(c,[i[0],Math.min(u,o-.5),i[1]],[e[0],Math.min(h,a-.5),e[1]],[e[0],h,e[1]],[i[0],u,i[1]]),vt(c,[n[0],Math.min(h,a-.5),n[1]],[t[0],Math.min(u,o-.5),t[1]],[t[0],u,t[1]],[n[0],h,n[1]]));const d=(s+r)*.5,f=(o+a)*.5;if(d-f>=.45){const p=f-.5,_=d-.2;l.push({x0:i[0],y0:i[1],x1:e[0],y1:e[1],zBottom:p,zTop:_},{x0:t[0],y0:t[1],x1:n[0],y1:n[1],zBottom:p,zTop:_})}}function T1(i,e,t,n,s,r){const o=n-.5,a=t-pi;a>n&&(vt(s,[i[0],o,i[1]],[e[0],o,e[1]],[e[0],a,e[1]],[i[0],a,i[1]]),vt(s,[e[0],o,e[1]],[i[0],o,i[1]],[i[0],a,i[1]],[e[0],a,e[1]])),r.push({x0:i[0],y0:i[1],x1:e[0],y1:e[1],zBottom:o,zTop:t-.2})}function b1(i,e,t,n,s,r,o,a,c,l){const u=s-o,h=r-a,d=Math.max(0,Math.min(1,(ss-u)/(h-u))),f=nd(i,e,d),p=nd(t,n,d),_=s+(r-s)*d,g=o+(a-o)*d;u<ss?Wc(i,f,t,p,s,_,o,g,c,l):Wc(f,e,p,n,_,r,g,a,c,l),T1(f,p,_,g,c,l)}function cp(i,e,t,n,s,r){if(i.length<2)return;const o=e+Do,a=kn(i,o),c=kn(i,-o);for(let l=0;l<i.length-1;l++){const u=t(i[l],l),h=t(i[l+1],l+1),d=(n(a[l])+n(c[l]))*.5,f=(n(a[l+1])+n(c[l+1]))*.5,p=u-d,_=h-f;if(!(p>=ss&&_>=ss)){if(p<ss&&_<ss){Wc(a[l],a[l+1],c[l],c[l+1],u,h,d,f,s,r);continue}b1(a[l],a[l+1],c[l],c[l+1],u,h,d,f,s,r)}}}function A1(i,e,t,n){for(let s=0;s<i.length-1;s++){const r=i[s],o=i[s+1],a=(e(r)+e(o))*.5;op(t,r,o,Do*.5,a-pi,a+No),n.push({x0:r[0],y0:r[1],x1:o[0],y1:o[1],zBottom:a,zTop:a+No})}}function w1(i,e){let t=1/0,n=e[0],s=[1,0];for(let r=0;r<e.length-1;r++){const o=e[r],a=e[r+1],c=a[0]-o[0],l=a[1]-o[1],u=c*c+l*l;if(u<1e-8)continue;const h=Math.max(0,Math.min(1,((i[0]-o[0])*c+(i[1]-o[1])*l)/u)),d=o[0]+c*h,f=o[1]+l*h,p=Math.hypot(i[0]-d,i[1]-f);if(p<t){t=p,n=[d,f];const _=Math.sqrt(u);s=[c/_,l/_]}}return{dist:t,closest:n,dir:s}}function Uo(i,e,t,n,s,r,o=2){if(i.length<2)return;const a=[0];for(let d=1;d<i.length;d++)a.push(a[d-1]+Math.hypot(i[d][0]-i[d-1][0],i[d][1]-i[d-1][1]));const c=a[a.length-1];if(c<16)return;let l=Math.min(c*.5,ed*.5);const u=c-6,h=Math.max(o,2+pi);for(let d=0;d<i.length-1&&l<=u;d++){if(a[d+1]<l)continue;const f=Math.max(1e-4,a[d+1]-a[d]),p=(l-a[d])/f,_=[i[d][0]+(i[d+1][0]-i[d][0])*p,i[d][1]+(i[d+1][1]-i[d][1])*p],g=e(i[d],d),m=g+(e(i[d+1],d+1)-g)*p,M=t(_);m-M>=h&&R1(_,M,m-pi,n,s,r),l+=ed}}function R1(i,e,t,n,s,r){let o=null,a=null;for(const p of n){const _=w1(i,p.pts),g=p.halfWidth+p.sidewalkWidth;_.dist<=g+1&&(!a||_.dist<a.dist)&&(o=p,a=_)}if(!o||!a){so(s,i[0],i[1],1.8,1.8,e,t),r.push({x:i[0],y:i[1],w:1.8,d:1.8,zBottom:e,zTop:t,kind:"column"});return}if(o.hasMedian){const p=a.closest[0],_=a.closest[1];so(s,p,_,1.1,1.1,e,t),r.push({x:p,y:_,w:1.1,d:1.1,zBottom:e,zTop:t,kind:"column"});return}const c=-a.dir[1],l=a.dir[0],u=o.halfWidth+o.sidewalkWidth+1.5,h=[a.closest[0]+c*u,a.closest[1]+l*u],d=[a.closest[0]-c*u,a.closest[1]-l*u],f=Math.max(e+4.5,t-1.2);so(s,h[0],h[1],1.2,1.2,e,t),so(s,d[0],d[1],1.2,1.2,e,t),op(s,h,d,.7,f,t),r.push({x:h[0],y:h[1],w:1.2,d:1.2,zBottom:e,zTop:t,kind:"portal"},{x:d[0],y:d[1],w:1.2,d:1.2,zBottom:e,zTop:t,kind:"portal"})}const Al=10,Yo=.05,Ts=.12,Hn=.15,C1=6,Xc=2,Yc=3.2,P1=8,I1=Xc+Yc,hr=3,L1="traffic_light_standard",D1="traffic-light-object-vertical",qo=new Set(["R3_4L_MED","R4_6L_MED"]);function N1(i,e){if(i.elevationMode==="viaduct")return"viaduct";if(i.elevationMode==="ramp")return"ramp";if(i.elevationMode==="custom"){const t=(i.customHeightMeters??0)-e;return t<=-2?"tunnel":t>=2?"cliff":"ground"}return"ground"}const U1=.15;function dn(i,e,t,n){return i.surface?i.surface.heightAt(e,t):i.cells&&i.chunksX?p1(i.cells,i.chunksX,e,t).z:n}function id(i,e){let t=0;for(const n of i??[])n.id!==e&&n.elevationMode==="viaduct"&&(t=Math.max(t,Es(n.viaductHeightMeters)));return t}function O1(i,e){const t=id(e.get(i.from),i.id),n=id(e.get(i.to),i.id);return t===0&&n===0?[0,Al]:[t,n]}function F1(i,e,t,n,s=0,r=[0,Al],o){if(i.elevationMode==="viaduct")return dn(e,t[0],t[1],n)+Es(i.viaductHeightMeters)+c1(o,t);if(i.elevationMode==="ramp"){const a=r[0]+(r[1]-r[0])*Math.max(0,Math.min(1,s));return dn(e,t[0],t[1],n)+a}return i.elevationMode==="custom"?i.customHeightMeters??n:dn(e,t[0],t[1],n)}function wl(i){return i.length===0||!i.some(t=>t.elevationMode==="viaduct")?!1:i.every(t=>t.elevationMode==="viaduct"||t.elevationMode==="ramp")}function B1(i,e,t,n){if(wl(i)){let s=Al;for(const r of i)r.elevationMode==="viaduct"&&(s=Math.max(s,Es(r.viaductHeightMeters)));return dn(e,t[0],t[1],n)+s}return i.length>0&&i.every(s=>s.elevationMode==="custom")?i.reduce((s,r)=>s+(r.customHeightMeters??n),0)/i.length:dn(e,t[0],t[1],n)}function sd(i,e){const t=e.map(n=>[n[0],n[1]]);for(let n=1;n<t.length;n++){const s=t[n][0]-t[n-1][0],r=t[n][1]-t[n-1][1],o=i[n][0]-i[n-1][0],a=i[n][1]-i[n-1][1];s*o+r*a<0&&(t[n]=t[n-1])}return t}class ts{data=[];tri(e,t,n,s){this.data.push(e[0],s[0],e[1],t[0],s[1],t[1],n[0],s[2],n[1])}ribbon(e,t,n,s,r,o){if(e.length<2)return;const a=sd(e,kn(e,t)),c=sd(e,kn(e,n));for(let l=0;l<e.length-1;l++){if(o){Vn(o,a[l],c[l],a[l+1],s,this.data),Vn(o,c[l],c[l+1],a[l+1],s,this.data);continue}const u=r(a[l],l)+s,h=r(a[l+1],l+1)+s,d=r(c[l],l)+s,f=r(c[l+1],l+1)+s;this.tri(a[l],c[l],a[l+1],[u,d,h]),this.tri(c[l],c[l+1],a[l+1],[d,f,h])}}}function Rl(i){const e=[0];for(let t=1;t<i.length;t++)e.push(e[t-1]+Math.hypot(i[t][0]-i[t-1][0],i[t][1]-i[t-1][1]));return e}function k1(i,e,t,n){const s=[qn(i,t).point];for(let r=1;r<i.length-1;r++)e[r]>t+.05&&e[r]<n-.05&&s.push(i[r]);return s.push(qn(i,n).point),s}function H1(i,e,t,n,s,r){const c=kn(e,t),l=Rl(c),u=l[l.length-1];for(let h=0;h+.05<u;h+=6)i.ribbon(k1(c,l,h,Math.min(u,h+3)),-n,n,Hn,d=>s(d),r)}function ro(i,e,t){return(e[0]-i[0])*(t[1]-i[1])-(e[1]-i[1])*(t[0]-i[0])}function z1(i){let e=0;for(let t=0;t<i.length;t++){const n=i[t],s=i[(t+1)%i.length];e+=n[0]*s[1]-s[0]*n[1]}return e>=0?1:-1}function V1(i,e,t,n){const s=e[(t+e.length-1)%e.length],r=e[t],o=e[(t+1)%e.length],[a,c,l]=[i[s],i[r],i[o]];return ro(a,c,l)*n<=1e-12?!1:!e.some(u=>u!==s&&u!==r&&u!==o&&ro(a,c,i[u])*n>=-1e-9&&ro(c,l,i[u])*n>=-1e-9&&ro(l,a,i[u])*n>=-1e-9)}function lp(i){const e=i.length;if(e<3)return[];const t=z1(i),n=i.map((r,o)=>o),s=[];for(;n.length>3;){const r=n.findIndex((o,a)=>V1(i,n,a,t));if(r<0)break;s.push([n[(r+n.length-1)%n.length],n[r],n[(r+1)%n.length]]),n.splice(r,1)}return n.length===3?[...s,[n[0],n[1],n[2]]]:Array.from({length:e-2},(r,o)=>[0,o+1,o+2])}const up=3.2,oo=.72,ao=.08,ii=1.25,co=.14,rd=1.2;function hp(i){const e=Math.max(1,Ro[i]);return Math.max(2,e*up*.5+.4)}function G1(i,e,t,n,s,r,o){const[a]=e,c=i.elevationMode==="ground"?s.surface:void 0,l=Math.max(1,Ro[i.roadProfile]),u=hp(i.roadProfile);o.road.ribbon(t,-u,u,Yo,n,c),(i.elevationMode==="viaduct"||i.elevationMode==="ramp")&&(ap(t,u,n,o.viaductVerts,o.viaductBarriers),i.elevationMode==="viaduct"?Uo(t,n,_=>dn(s,_[0],_[1],a.z),r,o.viaductVerts,o.viaductPillars):(cp(t,u,n,_=>dn(s,_[0],_[1],a.z),o.viaductVerts,o.viaductBarriers),Uo(t,n,_=>dn(s,_[0],_[1],a.z),r,o.viaductVerts,o.viaductPillars,5)));const d=Array.from({length:l},(_,g)=>(g-(l-1)*.5)*up),f=Rl(t),p=f[f.length-1];for(let _=rd*.5;_<p;_+=rd){const g=qn(t,_),m=-g.tangent[1],M=g.tangent[0],y=[g.point[0]-g.tangent[0]*co,g.point[1]-g.tangent[1]*co],x=[g.point[0]+g.tangent[0]*co,g.point[1]+g.tangent[1]*co],R=Math.min(t.length-1,Math.max(0,Math.round(_/Math.max(1e-4,p)*(t.length-1)))),b=n(g.point,R)+Ts*.85;for(const A of d){const P=y[0]+m*A,E=y[1]+M*A,v=x[0]+m*A,C=x[1]+M*A,F=[P+m*ii,E+M*ii],O=[P-m*ii,E-M*ii],z=[v+m*ii,C+M*ii],X=[v-m*ii,C-M*ii];o.railSleepers.tri(F,O,z,[b,b,b]),o.railSleepers.tri(O,X,z,[b,b,b])}}for(const _ of d)o.railTracks.ribbon(t,_-oo-ao,_-oo+ao,Hn,n,c),o.railTracks.ribbon(t,_+oo-ao,_+oo+ao,Hn,n,c)}function W1(i,e,t,n){if(qo.has(i.roadProfile)&&i.medianStyle!=="none"&&Math.hypot(t.x-e.x,t.y-e.y)<20&&n.push({code:"SHORT_MEDIAN_FALLBACK",edgeId:i.id,x:(e.x+t.x)*.5,y:(e.y+t.y)*.5}),i.geometryType!=="spline"||i.controlPoints.length===0)return;const s=i.controlPoints[0],r=Xn[i.roadProfile]*.5+3;(Math.hypot(s[0]-e.x,s[1]-e.y)<r||Math.hypot(t.x-s[0],t.y-s[1])<r)&&n.push({code:"SHARP_CURVE",edgeId:i.id,x:s[0],y:s[1]})}function X1(i,e,t,n,s,r,o,a,c){const[l,u]=e,h=mS(t.base,C1);if(Yn(h)<.05)return;const d=Rl(h),f=Yn(t.centerline)||1,p=i.elevationMode==="ramp"?O1(i,o):[0,0],_=(b,A)=>{const P=Math.min(1,(t.trimStart+d[A])/f);return F1(i,n,b,l.z+(u.z-l.z)*P,P,p,c)},g=b=>{let A=0;return h.forEach((P,E)=>{Math.hypot(P[0]-b[0],P[1]-b[1])<Math.hypot(h[A][0]-b[0],h[A][1]-b[1])&&(A=E)}),_(b,A)};if(i.kind==="rail"){G1(i,e,h,_,n,a,s);return}const m=i.elevationMode==="ground"?n.surface:void 0,M=Xn[i.roadProfile]*.5;s.road.ribbon(h,-M,M,Yo,_,m),i.elevationMode==="viaduct"||i.elevationMode==="ramp"?(ap(h,M,_,s.viaductVerts,s.viaductBarriers),i.elevationMode==="viaduct"?Uo(h,_,b=>dn(n,b[0],b[1],l.z),a,s.viaductVerts,s.viaductPillars):(cp(h,M,_,b=>dn(n,b[0],b[1],l.z),s.viaductVerts,s.viaductBarriers),Uo(h,_,b=>dn(n,b[0],b[1],l.z),a,s.viaductVerts,s.viaductPillars,5))):(s.sidewalk.ribbon(h,M,M+yn[i.sidewalkLeft],Ts,_,m),s.sidewalk.ribbon(h,-(M+yn[i.sidewalkRight]),-M,Ts,_,m));const x=jf(i.roadProfile);s.lines.ribbon(h,x-.09,x+.09,Hn,_,m),s.lines.ribbon(h,-x-.09,-x+.09,Hn,_,m),qo.has(i.roadProfile)&&(s.lines.ribbon(h,.45,.65,Hn,_,m),s.lines.ribbon(h,-.65,-.45,Hn,_,m));const R=d[d.length-1];Y1(i,h,R,r,g,m,s)}function Ba(i,e,t,n,s,r,o){for(const a of e)i.lines.ribbon(a,n-s,n+s,Hn,r,o);t&&H1(i.lines,t,n,s,r,o)}function Y1(i,e,t,n,s,r,o){if(i.roadProfile==="R1_1L"||t-n[0]-n[1]<1)return;const a=XS(i.roadProfile),c=q1(e,t,n),l=n[0]>0?n[0]+hr:0,u=n[1]>0?n[1]+hr:0,h=t-l-u>=1?Ss(e,l,u):null;if(!qo.has(i.roadProfile))if(a.length===1){const d=Ss(e,n[0],n[1]);o.lines.ribbon(d,-.1,.1,Hn,s,r)}else Ba(o,c,h,0,.1,s,r);for(const d of a)Ba(o,c,h,d,.08,s,r),Ba(o,c,h,-d,.08,s,r)}function q1(i,e,t){const n=[];if(t[0]>0){const s=Math.min(e-t[1],t[0]+hr);s-t[0]>=.5&&n.push(Ss(i,t[0],e-s))}if(t[1]>0){const s=Math.max(t[0]+hr,e-t[1]-hr);e-t[1]-s>=.5&&n.push(Ss(i,s,t[1]))}return n}function od(i,e,t){return!i||e.override==="no_crosswalk"||wl(t.get(e.id)??[])?0:i.kind==="junction"||i.kind==="pedestrian_crossing"?I1:0}function K1(i,e,t,n,s=!1){if(n&&!s){$1(i,n,t);return}const r=i.carriageway;for(const[o,a,c]of lp(r)){const l=[r[o],r[a],r[c]].map(u=>e(u)+Yo);t.road.tri(r[o],r[a],r[c],l)}if(s){for(const o of i.sidewalkCorners)A1(o.inner,e,t.viaductVerts,t.viaductBarriers);return}for(const o of i.sidewalkCorners)for(let a=0;a<o.inner.length-1;a++){const[c,l,u,h]=[o.inner[a],o.inner[a+1],o.outer[a],o.outer[a+1]],[d,f,p,_]=[c,l,u,h].map(g=>e(g)+Ts);t.sidewalk.tri(c,u,l,[d,p,f]),t.sidewalk.tri(u,h,l,[p,_,f])}}function $1(i,e,t){const n=i.carriageway;for(const[s,r,o]of lp(n))Vn(e,n[s],n[r],n[o],Yo,t.road.data);for(const s of i.sidewalkCorners)for(let r=0;r<s.inner.length-1;r++){const[o,a,c,l]=[s.inner[r],s.inner[r+1],s.outer[r],s.outer[r+1]];Vn(e,o,c,a,Ts,t.sidewalk.data),Vn(e,c,l,a,Ts,t.sidewalk.data)}}function Z1(i,e){const t=Math.abs(i.angle-e.angle)%(Math.PI*2);return t>Math.PI?Math.PI*2-t:t}function dp(i,e){const t=qn(i.outward,e);return{p:t.point,angle:Math.atan2(t.tangent[1],t.tangent[0]),n:[-t.tangent[1],t.tangent[0]]}}function ad(i,e,t,n,s){const r=dp(i,e);if(n?.roadProfile==="R1_1L")return(n.onewayDirection==="backward"?n.to:n.from)===t?null:{kind:"stop_line",x:r.p[0],y:r.p[1],z:s(r.p),angle:r.angle,width:i.halfWidth*1.5};const o=i.halfWidth*.48,a=[r.p[0]+r.n[0]*o,r.p[1]+r.n[1]*o];return{kind:"stop_line",x:a[0],y:a[1],z:s(a),angle:r.angle,width:i.halfWidth*.85}}function j1(i,e,t,n,s){if(i.kind==="dead_end"||i.kind==="waypoint"||i.kind==="none"||e.override==="no_crosswalk"||e.override==="none")return[];const r=i.arms.filter(a=>Yn(t.get(a.edgeId)?.base??[])>=P1);if(i.kind==="pedestrian_crossing"&&Z1(i.arms[0],i.arms[1])>=Math.PI-Gf){if(r.length<i.arms.length)return[];const a=Math.max(...i.arms.map(u=>u.halfWidth)),c=[e.x,e.y],l=i.arms.map(u=>ad(u,Yc,e.id,n.get(u.edgeId),s)).filter(u=>u!==null);return[{kind:"crosswalk",x:e.x,y:e.y,z:s(c),angle:i.arms[0].angle,width:a*1.9},...l]}return r.flatMap(a=>{const c=dp(a,a.trim+Xc),l=[{kind:"crosswalk",x:c.p[0],y:c.p[1],z:s(c.p),angle:c.angle,width:a.halfWidth*1.9}],u=ad(a,a.trim+Xc+Yc,e.id,n.get(a.edgeId),s);return u&&l.push(u),l})}function J1(i,e,t,n){let s=null;if(i.kind==="pedestrian_crossing"&&e.override!=="no_crosswalk"&&(s=D1),Qf(e,i,t)&&(s=L1),!s)return[];const r=s;return i.arms.map(o=>{const a=o.halfWidth+o.sidewalkPlus*.5,c=[o.mouth[0]-o.dir[1]*a,o.mouth[1]+o.dir[0]*a];return{assetId:r,x:c[0],y:c[1],z:n(c),angle:Math.atan2(o.dir[1],o.dir[0])}})}function Q1(i,e,t,n,s,r){const o=i.arms.map(f=>t.get(f.edgeId)).filter(f=>!!f);if(o.length>0&&o.every(f=>f.kind==="rail"))return{core:null,decals:[],props:[]};const a=f=>B1(o,s,f,e.z),c=wl(o),l=c||o.length>0&&o.every(f=>f.elevationMode==="custom"),u=l?void 0:s.surface;let h=null;i.carriageway.length>=3&&(h={nodeId:e.id,polygon:i.carriageway},K1(i,a,r,u,c));const d=c?[]:j1(i,e,n,t,a);if(e.override==="scramble"&&!l){const f=i.arms[0]?.angle??0,p=i.arms.reduce((m,M)=>Math.max(m,Math.hypot(M.mouth[0]-e.x,M.mouth[1]-e.y)),8),_=Math.max(6,p*1.35),g=a([e.x,e.y]);d.unshift({kind:"scramble_crosswalk",x:e.x,y:e.y,z:g,angle:f+Math.PI/4,width:_},{kind:"scramble_crosswalk",x:e.x,y:e.y,z:g,angle:f-Math.PI/4,width:_})}return E1(d,r.decals.data,u),{core:h,decals:d,props:c?[]:J1(i,e,t,a)}}function eE(i,e,t,n,s){if(!(!n||n.length===0||!s))return wo({cells:n,chunksX:s,corridors:Zf(i,e,t)})}function tE(i){const e=new Map;for(const t of i){const n=e.get(t.from)??[];n.push(t),e.set(t.from,n);const s=e.get(t.to)??[];s.push(t),e.set(t.to,s)}return e}function nE(i,e){const t=[];for(const[n,s]of i.edges){const r=e.get(n);!r||r.kind!=="road"||r.elevationMode!=="ground"||t.push({pts:s.centerline,halfWidth:Xn[r.roadProfile]*.5,hasMedian:qo.has(r.roadProfile),sidewalkWidth:Math.max(yn[r.sidewalkLeft],yn[r.sidewalkRight])})}return t}function fp(i,e,t,n,s){const r=new Map(i.map(M=>[M.id,M])),o=new Map(e.map(M=>[M.id,M])),a=Xo(i,e),c={cells:t,chunksX:n,surface:s??eE(i,e,a,t,n)},l=[...a.warnings,...sE(c.surface,i,e)],u={road:new ts,sidewalk:new ts,lines:new ts,decals:new ts,railSleepers:new ts,railTracks:new ts,viaductVerts:[],viaductBarriers:[],viaductPillars:[]},h=tE(e),d=nE(a,o),f=a1(i,e),p=[],_=[],g=[];for(const[M,y]of a.edges){const x=o.get(M),R=x&&r.get(x.from),b=x&&r.get(x.to);if(!x||!R||!b)continue;W1(x,R,b,l);const A=[od(a.nodes.get(x.from),R,h),od(a.nodes.get(x.to),b,h)];X1(x,[R,b],y,c,u,A,h,d,f.get(M))}for(const[M,y]of a.nodes){const x=r.get(M);if(!x)continue;const R=Q1(y,x,o,a.edges,c,u);R.core&&g.push(R.core),p.push(...R.decals),_.push(...R.props)}const m=iE(u.viaductPillars);return{layer1RoadVertices:new Float32Array(u.road.data),layer1SidewalkVertices:new Float32Array(u.sidewalk.data),layer2LineVertices:new Float32Array(u.lines.data),layer3DecalVertices:new Float32Array(u.decals.data),railSleeperVertices:new Float32Array(u.railSleepers.data),railTrackVertices:new Float32Array(u.railTracks.data),viaductPillarCapVertices:new Float32Array(m),viaductStructureVertices:new Float32Array(u.viaductVerts),viaductBarriers:u.viaductBarriers,viaductPillars:u.viaductPillars,layer3DecalPlacements:p,layer4PropPlacements:_,intersectionCores:g,junctions:[...a.nodes.values()].map(M=>({nodeId:M.nodeId,kind:M.kind,arms:M.arms.map(y=>({edgeId:y.edgeId,trim:y.trim,angle:y.angle,bent:y.bent}))})),warnings:l}}function iE(i){const e=[];for(const t of i){const n=Math.min(t.zTop-.15,t.zBottom+1.85),s=t.x-t.w*.5,r=t.x+t.w*.5,o=t.y-t.d*.5,a=t.y+t.d*.5;e.push(s,n,o,r,n,o,r,n,a),e.push(s,n,o,r,n,a,s,n,a)}return e}function XR(i){return i==="CLIFF_RAMP"?"info":"warning"}function sE(i,e,t){if(!i)return[];const n=new Set([...e.map(r=>r.id),...t.map(r=>r.id)]),s=[];for(const r of i.cliffRamps)r.sourceIds.some(o=>n.has(o))&&(s.push({code:"CLIFF_RAMP",x:r.x,y:r.y}),r.grade>U1&&s.push({code:"STEEP_CLIFF_RAMP",x:r.x,y:r.y}));return s}const rE=1,oE=2,aE=4,cE=8;function lE(i,e,t,n){return(i?rE:0)|(e?oE:0)|(t?aE:0)|(n?cE:0)}const uE={3:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:-1},12:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:1},5:{x0:0,y0:-1,x1:0,y1:1,nx:-1,ny:0},10:{x0:0,y0:-1,x1:0,y1:1,nx:1,ny:0}},hE={1:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1}],14:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:1}],2:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1}],13:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:1}],4:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],11:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:1}],8:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}],7:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:1}],6:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1},{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],9:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1},{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}]},ka=6;function dE(i){const e=i&15,t=uE[e];if(t)return[{...t}];const n=[];for(const s of hE[e]??[])for(let r=0;r<ka;r++){const o=s.a0+(s.a1-s.a0)*r/ka,a=s.a0+(s.a1-s.a0)*(r+1)/ka,c=(o+a)*.5;n.push({x0:s.ox+Math.cos(o),y0:s.oy+Math.sin(o),x1:s.ox+Math.cos(a),y1:s.oy+Math.sin(a),nx:Math.cos(c)*s.sign,ny:Math.sin(c)*s.sign})}return n}const fE={R1_1L:7,R1_2L:8.5,R2_4L:12,R3_4L_MED:14,R4_6L_MED:17.5};function pE(i,e,t,n){if(e.elevationMode!=="custom")return!1;const s=i.terrainCells.length>0?Ft(i).evaluate(t,n).z:0;return(e.customHeightMeters??0)-s<=-2}function mE(i,e,t){let n={dist:1/0,nx:0,ny:1};for(let s=0;s<i.length-1;s++){const r=xE(e,t,i[s][0],i[s][1],i[s+1][0],i[s+1][1]);r.dist<n.dist&&(n=r)}return n}function gE(i,e,t,n,s,r){return i.geometryType!=="line"?!1:n<Math.min(e.x,t.x)-r||n>Math.max(e.x,t.x)+r||s<Math.min(e.y,t.y)-r||s>Math.max(e.y,t.y)+r}function pp(i,e,t,n){let s=!1,r=1/0,o=0,a={nx:0,ny:1};const c=bl(i.nodes,i.edges);for(const l of i.edges){const u=e.get(l.from),h=e.get(l.to);if(!u||!h||pE(i,l,t,n))continue;const d=fE[l.roadProfile];if(gE(l,u,h,t,n,Math.max(d,r)+25))continue;const f=c.edges.get(l.id)?.centerline??Vo(l,u,h),p=mE(f,t,n);p.dist<d&&(s=!0),p.dist<r&&(r=p.dist,o=d,a={nx:p.nx,ny:p.ny})}return{blocked:s,minRoadDist:r,minClearance:o,bestNormal:a}}function _E(i,e,t){let n=!1;for(let s=0,r=t.length-1;s<t.length;r=s++){const[o,a]=t[s],[c,l]=t[r];a>e!=l>e&&i<(c-o)*(e-a)/(l-a+1e-9)+o&&(n=!n)}return n}function xE(i,e,t,n,s,r){const o=s-t,a=r-n,c=o*o+a*a,l=c>1e-9?Math.max(0,Math.min(1,((i-t)*o+(e-n)*a)/c)):0,u=t+o*l,h=n+a*l,d=i-u,f=e-h,p=Math.hypot(d,f);return{dist:p,nx:p>1e-6?d/p:0,ny:p>1e-6?f/p:1}}function ME(i,e,t){let n;for(const s of i)_E(e,t,s.polygon)&&(!n||s.priority>n.priority||s.priority===n.priority&&s.id<n.id)&&(n=s);return n}function vE(i,e){const t=Math.atan2(-e,-i);return Math.round(t/(Math.PI/2))*(Math.PI/2)}function br(i,e,t,n){return[i*pt+(t+.5)*ut,e*pt+(n+.5)*ut]}const Cl=.12,mp=.02,yE={office:[{value:"office_building",weight:62},{value:"commercial_building",weight:23},{value:"plaza_pavement",weight:8},{value:"park_greenery",weight:7}],commercial:[{value:"commercial_building",weight:58},{value:"office_building",weight:18},{value:"mansion_building",weight:10},{value:"plaza_pavement",weight:7},{value:"park_greenery",weight:7}],residential:[{value:"detached_house",weight:50},{value:"apartment_building",weight:25},{value:"mansion_building",weight:15},{value:"park_greenery",weight:10}],industrial:[{value:"warehouse",weight:70},{value:"office_building",weight:20},{value:"park_greenery",weight:10}],park:[{value:"park_greenery",weight:100}],plaza:[{value:"plaza_pavement",weight:100}],station:[{value:"station_complex",weight:100}]},SE={office_building:[{value:"flat_parapet",weight:75},{value:"stepped_crown",weight:25}],commercial_building:[{value:"flat_parapet",weight:85},{value:"shed",weight:15}],apartment_building:[{value:"gable",weight:50},{value:"hip",weight:30},{value:"shed",weight:20}],mansion_building:[{value:"flat_parapet",weight:85},{value:"stepped_crown",weight:15}],warehouse:[{value:"gable",weight:55},{value:"shed",weight:45}],detached_house:[{value:"gable",weight:45},{value:"hip",weight:35},{value:"shed",weight:20}],station_complex:[{value:"flat_parapet",weight:65},{value:"stepped_crown",weight:35}]},EE={office_building:[9741240,9684477,10859772,13358561,8246268],commercial_building:[14870768,16639626,16557477,12248829,14202110],apartment_building:[15197668,16708551,14412542,14078929],mansion_building:[14078929,13358561,16639626,14870768],warehouse:[10265519,9741240,6583435,11051678],detached_house:[16710083,16639626,15197668,14415103,16698835],station_complex:[14870768,13358561,9684477,16639626]},TE={flat_parapet:[6583435,4674921],stepped_crown:[4674921,3359061],gable:[10105874,3621201,1981066,1332013],hip:[8138002,3359061,4153874],shed:[4674921,5722958,1982639]},bE={gable:2.4,hip:2.4,shed:1.8,stepped_crown:2.2,flat_parapet:.4};function Oo(i,e,t,n){let s=i*374761393+e*668265263+t*1442695041+n*2147483647|0;return s=(s^s>>13)*1274126177|0,(s^s>>16)>>>0}function gp(i,e){const t=i.reduce((s,r)=>s+r.weight,0);let n=e%t;for(const s of i){if(n<s.weight)return s.value;n-=s.weight}return i[0].value}function cd(i){const e=(i??"").toLowerCase();return e.includes("station")?"station":e.includes("plaza")||e.includes("square")?"plaza":e.includes("park")||e.includes("green")?"park":e.includes("water")||e.includes("river")?"water":e.includes("res")||e.includes("house")||e.includes("suburb")?"residential":e.includes("ind")||e.includes("ware")||e.includes("factory")?"industrial":e.includes("com")||e.includes("shop")||e.includes("retail")?"commercial":e.includes("off")||e.includes("down")||e.includes("cbd")?"office":"commercial"}function AE(i,e,t,n,s,r,o){const a=Tt,c=e*a+n,l=t*a+s,u=ME(i.zoningAreas,r,o),h=Math.max(.4,u?.heightMultiplier??1),d=u?.id??"",f=i.tileRoles?.[`${c},${l}`];return f!==void 0?{role:cd(f),zoneId:d,heightMultiplier:h}:u?{role:cd(u.archetype),zoneId:d,heightMultiplier:h}:i.tileRoles!==void 0?{role:"plaza",zoneId:d,heightMultiplier:h}:{role:"commercial",zoneId:d,heightMultiplier:h}}function _p(i,e,t,n,s){if(!i)return{minZ:0,maxZ:0,centerZ:0};const r=n*.5,o=s*.5,a=[[e,t],[e-r,t-o],[e+r,t-o],[e-r,t+o],[e+r,t+o]];let c=1/0,l=-1/0;for(const[u,h]of a){const d=i.meshHeightAt(u,h);d<c&&(c=d),d>l&&(l=d)}return{minZ:c,maxZ:l,centerZ:i.meshHeightAt(e,t)}}function wE(i){return i==="detached_house"||i==="apartment_building"?"ground_house":i==="office_building"?"ground_lobby":"ground_shop"}function RE(i,e,t){const n=Math.max(.5,Math.min(2.5,e));return i==="office_building"?{floors:Math.max(2,Math.round((3+t%7)*n)),moduleId:"mid_office"}:i==="commercial_building"||i==="station_complex"?{floors:Math.max(2,Math.round((2+t%4)*n)),moduleId:"mid_office"}:i==="mansion_building"?{floors:Math.max(2,Math.round((2+t%4)*n)),moduleId:"mid_apartment"}:i==="apartment_building"?{floors:1,moduleId:"mid_apartment"}:i==="warehouse"?{floors:1,moduleId:"mid_warehouse"}:{floors:t%2===0?1:0,moduleId:"mid_house"}}function Pl(i,e,t,n,s,r){const o=[],c=i==="detached_house"||i==="apartment_building"||i==="mansion_building"?"base_stone":"base_concrete",l=Math.min(t-2,n-1.2);o.push({role:"base",moduleId:c,zBottom:l,height:n-l,repeatY:1,insetMeters:0});const u=i==="detached_house"||i==="apartment_building"?3.2:4;let h=n;if(o.push({role:"ground",moduleId:wE(i),zBottom:h,height:u,repeatY:1,insetMeters:0}),h+=u,i==="office_building"||i==="commercial_building"||i==="station_complex"){const p=r%3===0?2:1,_=p*3.4;o.push({role:"lower",moduleId:"lower_sign",zBottom:h,height:_,repeatY:p,insetMeters:.12}),h+=_}const d=RE(i,s,r),f=d.floors*3.2;return o.push({role:"mid",moduleId:d.moduleId,zBottom:h,height:f,repeatY:d.floors,insetMeters:i==="office_building"?.2:.1}),h+=f,(e==="flat_parapet"||e==="stepped_crown")&&o.push({role:"crown",moduleId:"crown_parapet",zBottom:h,height:1.2,repeatY:1,insetMeters:e==="stepped_crown"?.65:.15}),o}function xp(i,e,t,n,s,r,o,a,c,l){const u=i.edges.length>0;for(let h=0;h<c;h++){const d=Oo(h,Math.round(s),Math.round(r),l+11),f=Oo(h,Math.round(r),Math.round(s),l+29),p=s+(d%1e3/1e3-.5)*(o-.8),_=r+(f%1e3/1e3-.5)*(a-.8);if(u){const g=pp(i,e,p,_);if(g.blocked||g.minRoadDist<g.minClearance+.9)continue}t.push({x:p,y:_,z:n?n.meshHeightAt(p,_):0,rotationRad:d%360*Math.PI/180,scale:.8+f%81/100,scaleY:.4+(d>>8)%200/100})}}function CE(i,e,t,n,s,r,o){const a=Tt;if(e+r>a||t+o>a)return!1;for(let c=0;c<o;c++){const l=(t+c)*a+e;for(let u=0;u<r;u++){const h=l+u;if(i.blocked[h]||i.occupied[h]||i.roles[h]!==n||i.zoneIds[h]!==s)return!1}}return!0}function PE(i,e){return i==="office"?e%4===0?[[3,3],[3,2],[2,3],[2,2],[3,1],[1,3],[2,1],[1,2]]:e%2===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:[[2,2],[2,1],[1,2]]:e%3===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:e%2===0?[[2,2],[2,1],[1,2]]:[[2,1],[1,2]]}function IE(i,e,t,n,s){if(n!=="office"&&n!=="commercial"&&n!=="industrial"&&n!=="station")return[1,1];const r=i.zoneIds[t*Tt+e];for(const[o,a]of PE(n,s))if(CE(i,e,t,n,r,o,a))return[o,a];return[1,1]}const LE=["tetromino_l","tetromino_l","tetromino_t","tetromino_t","tetromino_z","rounded_barrel","rounded_barrel","box","box","box"],DE=["rounded_barrel","rounded_barrel","box","box","box","box","box","box","box","box"];function NE(i,e,t){if(i!=="office_building"&&i!=="commercial_building")return"box";const[n,s]=e,r=(t>>6)%10;return n>=2&&s>=2?LE[r]:DE[r]}function Mp(i,e,t,n){const s=t*.5,r=n*.5,o=Math.min(s,r)*.45;return[[i-s+o,e+r],[i+s-o,e+r],[i+s,e+r-o],[i+s,e-r+o],[i+s-o,e-r],[i-s+o,e-r],[i-s,e-r+o],[i-s,e+r-o]]}function UE(i,e,t,n,s){const r=t*.25,o=n*.25;return s==="tetromino_l"?[{x:i-r,y:e,w:t*.5,d:n},{x:i+r,y:e+o,w:t*.5,d:n*.5}]:s==="tetromino_t"?[{x:i,y:e-o,w:t,d:n*.5},{x:i,y:e+o,w:t*.5,d:n*.5}]:s==="tetromino_z"?[{x:i-r,y:e-o,w:t*.5,d:n*.5},{x:i+r,y:e+o,w:t*.5,d:n*.5},{x:i,y:e,w:t*.5,d:n*.5}]:[{x:i,y:e,w:t,d:n}]}function OE(i,e,t,n,s,r,o,a,c,l,u,h){if(l==="detached_house"){const d=n+((u>>8)%3-1)*.6,f=s+((u>>10)%3-1)*.6;return h&&xp(i,e,h,t,n,s,ut*.94,ut*.94,8+u%7,i.spec.seed+r*13+o*37),{x:d,y:f,w:5.4+u%15*.1,d:5.4+(u>>4)%15*.1}}return l==="apartment_building"?{x:n,y:s,w:8,d:5.8}:{x:n,y:s,w:Math.max(4,a*ut-2),d:Math.max(4,c*ut-2)}}function FE(i,e,t,n,s,r,o,a,c,l,u,h,d,f){const[p,_]=a,g=n*pt+(r+p*.5)*ut,m=s*pt+(o+_*.5)*ut,M=OE(i,e,t,g,m,r,o,p,_,c,h,f),{x:y,y:x,w:R,d:b}=kE(M.x,M.y,M.w,M.d,d),{minZ:A,centerZ:P}=_p(t,y,x,R,b),E=NE(c,a,h),v=E==="box"&&c!=="detached_house"?gT(y,x,R,b,d):void 0,C=E==="box"&&!v?gp(SE[c],h>>3):"flat_parapet",F=EE[c],O=TE[C],z=Pl(c,C,A,P,l,h).filter(Z=>Z.height>.05),X=UE(y,x,R,b,E),k=ZE(y,x,R,b,u,c,z,h,d,v,E.startsWith("tetromino_")?X:void 0);return{kind:c,footprintShape:E,cx:n,cy:s,bx:r,by:o,x:y,y:x,w:R,d:b,baseZ:P,facingRad:u,colorHex:F[h%F.length],roofShape:C,roofHeight:bE[C],roofColorHex:O[(h>>5)%O.length],layers:z,collisionParts:X,...v?{footprintPolygon:v}:{},...k?{projectingSigns:k}:{}}}const ld=[15680580,3900150,16096779,1096065,14870768,15485081];function BE(i,e){const t=e.clearanceHalf;if(t===void 0)return;const n=$o(i.x,i.y,e);if(n.dist<=1e-4||n.dist>=t+Math.max(i.w,i.d)*.5)return;const s=(i.x-n.x)/n.dist,r=(i.y-n.y)/n.dist,o=Math.abs(s)>=Math.abs(r),a=o?i.w:i.d,c=Math.abs(o?i.x-n.x:i.y-n.y)-a*.5,l=Math.min(t-c,a-4);l<=.01||(o?(i.w-=l,i.x+=Math.sign(s)*l*.5):(i.d-=l,i.y+=Math.sign(r)*l*.5))}function kE(i,e,t,n,s){const r={x:i,y:e,w:t,d:n};for(const o of s)o.clearanceHalf!==void 0&&BE(r,o);return r}function HE(i,e,t,n){for(const s of n)if($o(i,e,s).dist<=t)return!0;return!1}const Ko=1,Il=.18;function zE(i,e,t,n,s){const r=(s>>9)%5===0?1:2+(s>>10)%2,o=1.35,a=.25,c=[];for(let l=0;l<r;l++)c.push({x:i,y:e,zBottom:t+l*(o+a),height:o,width:Ko,depth:.28,angleRad:n,colorHex:ld[(s>>4+l*3)%ld.length]});return c}function vp(i,e,t){let n=1/0;for(const s of t){const r=$o(i,e,s).dist;r<n&&(n=r)}return n}function VE(i,e){if(e<=.001)return i.map(([o,a])=>[o,a]);let t=0,n=0;for(const[o,a]of i)t+=o,n+=a;t/=i.length,n/=i.length;let s=.5;for(const[o,a]of i)s=Math.max(s,Math.hypot(o-t,a-n));const r=Math.max(.25,1-e/s);return i.map(([o,a])=>[t+(o-t)*r,n+(a-n)*r])}function GE(i){let e=0;for(let t=0;t<i.length;t++){const[n,s]=i[t],[r,o]=i[(t+1)%i.length];e+=n*o-r*s}return e}function WE(i,e,t){const n=e[0]-i[0],s=e[1]-i[1],r=Math.hypot(n,s);return r<1e-6?[1,0]:t?[s/r,-n/r]:[-s/r,n/r]}function XE(i,e,t,n){if(i.length<3||n.length===0)return null;const s=VE(i,e),r=GE(s)>=0;let o=null;for(let d=0;d<s.length;d++){const f=s[d],p=s[(d+1)%s.length],_=Math.hypot(p[0]-f[0],p[1]-f[1]);if(_<1.5)continue;const g=(f[0]+p[0])*.5,m=(f[1]+p[1])*.5,M=vp(g,m,n);if(!o||M<o.dist){const[y,x]=WE(f,p,r);o={mx:g,my:m,nx:y,ny:x,len:_,dist:M}}}if(!o)return null;const a=-o.ny,c=o.nx,l=Math.max(0,o.len*.5-1.2),u=((t>>11)%3-1)*Math.min(1.5,l),h=Ko*.5-Il;return{sx:o.mx+a*u+o.nx*h,sy:o.my+c*u+o.ny*h,angleRad:Math.atan2(o.ny,o.nx)}}function YE(i,e,t,n){return i.some((s,r)=>r!==n&&Math.abs(e-s.x)<s.hw-.05&&Math.abs(t-s.y)<s.hd-.05)}function qE(i,e,t){const n=i[e],s=[[n.x+n.hw,n.y,1,0,n.hd*2],[n.x-n.hw,n.y,-1,0,n.hd*2],[n.x,n.y+n.hd,0,1,n.hw*2],[n.x,n.y-n.hd,0,-1,n.hw*2]];let r=null;for(const[o,a,c,l,u]of s){if(YE(i,o+c*.2,a+l*.2,e))continue;const h=vp(o,a,t);(!r||h<r.dist)&&(r={mx:o,my:a,nx:c,ny:l,span:u,dist:h})}return r}function KE(i,e,t,n){if(i.length===0||n.length===0)return null;const s=i.map(l=>({x:l.x,y:l.y,hw:Math.max(1.2,l.w-e*2)*.5,hd:Math.max(1.2,l.d-e*2)*.5}));let r=null;for(let l=0;l<s.length;l++){const u=qE(s,l,n);u&&(!r||u.dist<r.dist)&&(r=u)}if(!r)return null;const o=Math.max(0,r.span*.5-1.2),a=((t>>11)%3-1)*Math.min(1.5,o),c=Ko*.5-Il;return{sx:r.mx+-r.ny*a+r.nx*c,sy:r.my+r.nx*a+r.ny*c,angleRad:Math.atan2(r.ny,r.nx)}}function $E(i,e,t,n,s,r,o){const a=Math.round(Math.cos(s)),c=Math.round(Math.sin(s)),l=Math.abs(a)>=Math.abs(c),u=l?Math.sign(a)||1:0,h=l?0:Math.sign(c)||1,d=Ko*.5-Il,f=(l?t:n)*.5-r+d,p=Math.max(.5,(l?n:t)*.25),_=((o>>11)%3-1)*p*.6;return{sx:i+u*f+(l?0:_),sy:e+h*f+(l?_:0),angleRad:Math.atan2(h,u)}}function ZE(i,e,t,n,s,r,o,a,c,l,u){if(r==="detached_house"||r==="warehouse")return;const h=o.find(m=>m.role==="lower"),d=h??o.find(m=>m.role==="ground");if(!d||(a>>7)%10>=8||!HE(i,e,Math.max(t,n)*.5+18,c))return;const f=h?h.zBottom+.25:d.zBottom+d.height+.25,p=l&&l.length>=3?XE(l,d.insetMeters,a,c):null,_=!p&&u&&u.length>0?KE(u,d.insetMeters,a,c):null,g=p??_??$E(i,e,t,n,s,d.insetMeters,a);return zE(g.sx,g.sy,f,g.angleRad,a)}function jE(i,e,t,n,s,r,o){if(Math.abs(t-n)<.5)return;const c=(s+1)*mt,l=r*mt,u=s*Ae+Ae-1,h=(s+1)*Ae,d=mt,f=t>n?1:-1;for(let p=0;p<Ae;p++){const _=r*Ae+p;e.isRamp(u,_)||e.isRamp(h,_)||i.push({x0:c,y0:l+p*o,x1:c,y1:l+(p+1)*o,zBottom:Math.min(t,n),zTop:Math.max(t,n),batterX:f*d,batterY:0})}}function JE(i,e,t,n,s,r,o){if(Math.abs(t-n)<.5)return;const c=s*mt,l=(r+1)*mt,u=r*Ae+Ae-1,h=(r+1)*Ae,d=mt,f=t>n?1:-1;for(let p=0;p<Ae;p++){const _=s*Ae+p;e.isRamp(_,u)||e.isRamp(_,h)||i.push({x0:c+p*o,y0:l,x1:c+(p+1)*o,y1:l,zBottom:Math.min(t,n),zTop:Math.max(t,n),batterX:0,batterY:f*d})}}function QE(i,e,t,n,s,r,o,a){const c=s*r+n,l=e.terrainCells[c];if(l){if(n+1<r&&!l.slopeEast){const u=e.terrainCells[c+1];u&&jE(i,t,l.z,u.z,n,s,a)}if(s+1<o&&!l.slopeSouth){const u=e.terrainCells[c+r];u&&JE(i,t,l.z,u.z,n,s,a)}}}function eT(i,e){if(!e||i.terrainCells.length===0)return[];const t=i.spec.chunksX*xn,n=i.spec.chunksY*xn,s=mt/Ae,r=[];for(let o=0;o<n;o++)for(let a=0;a<t;a++)QE(r,i,e,a,o,t,n,s);return r}function yp(i,e,t){const n=Math.max(0,Math.min(1,t)),s=Math.round((i>>16&255)*(1-n)+(e>>16&255)*n),r=Math.round((i>>8&255)*(1-n)+(e>>8&255)*n),o=Math.round((i&255)*(1-n)+(e&255)*n);return s<<16|r<<8|o}function Ll(i,e,t){const n=.5+.5*Math.sin(i*.03+t%17)*Math.cos(e*.03-t%13);return yp(4153874,5078031,n)}function Sp(i,e,t){const n=.5+.5*Math.sin(i*.04+t%11)*Math.cos(e*.04+t%7);return yp(13358561,14870768,n)}function ud(i,e,t,n,s,r){if(!i)return{z:r,zNW:r,zNE:r,zSW:r,zSE:r};const o=n*.5,a=s*.5;return{z:i.meshHeightAt(e,t)+r,zNW:i.meshHeightAt(e-o,t-a)+r,zNE:i.meshHeightAt(e+o,t-a)+r,zSW:i.meshHeightAt(e-o,t+a)+r,zSE:i.meshHeightAt(e+o,t+a)+r}}function Ep(i,e,t,n,s,r){const o=s-t,a=r-n,c=o*o+a*a,l=c>1e-6?Math.max(0,Math.min(1,((i-t)*o+(e-n)*a)/c)):0;return Math.hypot(i-(t+o*l),e-(n+a*l))}function Tp(i,e){let t=1/0,n=-1/0,s=1/0,r=-1/0;for(const[o,a]of i)o<t&&(t=o),o>n&&(n=o),a<s&&(s=a),a>r&&(r=a);return{minX:t-e,maxX:n+e,minY:s-e,maxY:r+e}}function Js(i,e,t){let n=!1;for(let s=0,r=t.length-1;s<t.length;r=s++){const[o,a]=t[s],[c,l]=t[r];a>e!=l>e&&i<(c-o)*(e-a)/(l-a+1e-12)+o&&(n=!n)}return n}function tT(i,e,t,n,s,r){if(i+t<r.minX||i-t>r.maxX||e+n<r.minY||e-n>r.maxY)return!1;const o=r.polygon;if(Js(i,e,o)||Js(i-t,e-n,o)||Js(i+t,e-n,o)||Js(i-t,e+n,o)||Js(i+t,e+n,o))return!0;for(let a=0,c=o.length-1;a<o.length;c=a++)if(Ep(i,e,o[c][0],o[c][1],o[a][0],o[a][1])<=s)return!0;return!1}function nT(i,e,t,n,s,r){if(i+t<r.minX||i-t>r.maxX||e+n<r.minY||e-n>r.maxY)return!1;const o=r.halfWidth+s,a=r.points;for(let c=0;c+1<a.length;c++)if(Ep(i,e,a[c][0],a[c][1],a[c+1][0],a[c+1][1])<=o)return!0;return!1}function hd(i,e,t,n,s){if(!i)return!1;const r=Math.hypot(n,s);for(const o of i.edges)if(nT(e,t,n,s,r,o))return!0;for(const o of i.junctions)if(tT(e,t,n,s,r,o))return!0;return!1}function iT(i,e,t){const n=[];for(const[s,r]of i.edges){const o=e.get(s);if(!o||o.kind!=="road"||r.centerline.length<2)continue;const a=r.centerline[Math.floor(r.centerline.length/2)],c=t?t.heightAt(a[0],a[1]):0;if(N1(o,c)!=="ground")continue;const l=gi(o.roadProfile);n.push({points:r.centerline,halfWidth:l,...Tp(r.centerline,l)})}return n}function sT(i,e){const t=[];for(const n of i.nodes.values()){if(n.carriageway.length<3)continue;n.arms.some(r=>e.get(r.edgeId)?.elevationMode!=="viaduct")&&t.push({polygon:n.carriageway,...Tp(n.carriageway,0)})}return t}function rT(i,e){const t=Xo(i.nodes,i.edges),n=new Map(i.edges.map(s=>[s.id,s]));return{edges:iT(t,n,e),junctions:sT(t,n)}}function Dl(i,e,t,n,s,r,o,a,c){const l=ud(i,t,n,s,r,o),u=Math.max(l.zNW,l.zNE,l.zSW,l.zSE)-Math.min(l.zNW,l.zNE,l.zSW,l.zSE),h=hd(c,t,n,s*.5,r*.5);if(!h&&(!i||u<=.05)){e.push({x:t,y:n,...l,w:s,d:r,colorHex:a});return}const d=h?2:2.5,f=Math.max(1,Math.round(s/d)),p=Math.max(1,Math.round(r/d)),_=s/f,g=r/p,m=t-s*.5,M=n-r*.5;for(let y=0;y<p;y++)for(let x=0;x<f;x++){const R=m+(x+.5)*_,b=M+(y+.5)*g;if(h&&hd(c,R,b,_*.5,g*.5))continue;const A=ud(i,R,b,_,g,o);e.push({x:R,y:b,...A,w:_,d:g,colorHex:a})}}function oT(i,e,t){if(!i)return!1;if(i.evaluate(e,t).slopeRadians>.25)return!0;const{minZ:n,maxZ:s}=_p(i,e,t,ut*.9,ut*.9);return s-n>=1.5}const aT=new Set(["paint_shop","crusher"]),cT=6;function lT(i,e,t,n,s){const r=Tt,o=ut,a=cT;for(const c of i.objects??[]){if(!aT.has(c.kind))continue;const l=Math.max(0,Math.floor((c.x-a)/o)-e*r),u=Math.min(r-1,Math.floor((c.x+a)/o)-e*r),h=Math.max(0,Math.floor((c.y-a)/o)-t*r),d=Math.min(r-1,Math.floor((c.y+a)/o)-t*r);for(let f=h;f<=d;f++){const p=f*r;for(let _=l;_<=u;_++)n[p+_]=1,s[p+_]=1}}}function uT(i,e,t,n,s,r,o,a){const c=o*Tt+r,[l,u]=br(n,s,r,o),h=pp(i,t,l,u),d=oT(e,l,u),f=AE(i,n,s,r,o,l,u);a.roles[c]=f.role,a.zoneIds[c]=f.zoneId,a.heightMults[c]=f.heightMultiplier,a.graphBlocked[c]=h.blocked?1:0,a.steepSlope[c]=d?1:0,a.blocked[c]=h.blocked||f.role!=="water"&&f.role!=="plaza"&&d?1:0,a.facings[c]=vE(h.bestNormal.nx,h.bestNormal.ny)}function hT(i,e,t,n,s){const r=Tt,o=r*r,a={blocked:new Uint8Array(o),graphBlocked:new Uint8Array(o),steepSlope:new Uint8Array(o),occupied:new Uint8Array(o),roles:new Array(o).fill("plaza"),zoneIds:new Array(o).fill(""),heightMults:new Float32Array(o),facings:new Float32Array(o),surfaceKinds:new Array(o).fill("plaza")};for(let c=0;c<r;c++)for(let l=0;l<r;l++)uT(i,e,t,n,s,l,c,a);return lT(i,n,s,a.blocked,a.graphBlocked),a}function dd(i,e,t,n,s,r,o,a,c,l){const u=a*Tt+o;if(n.occupied[u]=1,n.surfaceKinds[u]="park",!l.includeVisualDetails)return;const[h,d]=br(s,r,o,a);Dl(t,l.parkPads,h,d,ut,ut,Cl,Ll(h,d,i.spec.seed),l.carriagewayMask),xp(i,e,l.grassClumps,t,h,d,ut*.96,ut*.96,18+c%13,i.spec.seed+o*17+a*31)}function yo(i,e,t,n,s,r,o,a){if(!a.includeVisualDetails)return;const[c,l]=o,u=c*ut,h=l*ut,d=t*pt+(s+c*.5)*ut,f=n*pt+(r+l*.5)*ut;Dl(e,a.plazaPads,d,f,u,h,Cl,Sp(d,f,i.spec.seed),a.carriagewayMask)}function dT(i,e,t,n,s,r,o){const a=r*Tt+s;e.occupied[a]=1,e.surfaceKinds[a]="water";const[c,l]=br(t,n,s,r);Dl(i,o.waterPads,c,l,ut,ut,mp,165063)}function So(i,e,t,n,s){const r=Tt;for(let o=0;o<n[1];o++){const a=(t+o)*r+e;for(let c=0;c<n[0];c++)i.occupied[a+c]=1,i.surfaceKinds[a+c]=s}}function $o(i,e,t){const n=t.x1-t.x0,s=t.y1-t.y0,r=n*n+s*s,o=r>1e-6?Math.max(0,Math.min(1,((i-t.x0)*n+(e-t.y0)*s)/r)):0,a=t.x0+n*o,c=t.y0+s*o;return{x:a,y:c,dist:Math.hypot(i-a,e-c)}}function fT(i,e,t,n,s,r){const o=[];for(let a=0;a<i.length;a++){const c=i[a],l=i[(a+1)%i.length],u=(c[0]-e)*n+(c[1]-t)*s-r,h=(l[0]-e)*n+(l[1]-t)*s-r;if(u<=0&&o.push(c),u<=0&&h>0||u>0&&h<=0){const d=u/(u-h);o.push([c[0]+(l[0]-c[0])*d,c[1]+(l[1]-c[1])*d])}}return o}function pT(i){let e=0;for(let t=0;t<i.length;t++){const[n,s]=i[t],[r,o]=i[(t+1)%i.length];e+=n*o-r*s}return Math.abs(e)*.5}function mT(i,e,t,n){let s=t,r=0,o=0;for(const a of n){const c=Math.hypot(a.x1-a.x0,a.y1-a.y0);if(c<1)continue;const l=(a.x1-a.x0)/c,u=(a.y1-a.y0)/c;if(Math.abs(l)<=.12||Math.abs(u)<=.12)continue;const h=$o(i,e,a);h.dist>=s||h.dist<.5||(s=h.dist,r=(h.x-i)/h.dist,o=(h.y-e)/h.dist)}return r!==0||o!==0?{nx:r,ny:o}:null}function gT(i,e,t,n,s){const r=mT(i,e,Math.max(t,n)*.5+18,s);if(!r)return;const o=t*.5,a=n*.5,c=[[i-o,e+a],[i+o,e+a],[i+o,e-a],[i-o,e-a]];let l=1/0,u=-1/0;for(const[f,p]of c){const _=(f-i)*r.nx+(p-e)*r.ny;l=Math.min(l,_),u=Math.max(u,_)}const h=u-Math.min(3.8,(u-l)*.35),d=fT(c,i,e,r.nx,r.ny,h);if(!(d.length<3||pT(d)<t*n*.45))return d}function _T(i,e,t,n){const s=n.x-t.x,r=n.y-t.y,o=s*s+r*r;if(o<1e-6)return 1/0;const a=Math.max(0,Math.min(1,((i-t.x)*s+(e-t.y)*r)/o));return Math.hypot(i-(t.x+s*a),e-(t.y+r*a))}function bp(i,e,t,n){for(const s of i.edges){if(s.kind!=="rail")continue;const r=e.get(s.from),o=e.get(s.to);if(!r||!o||_T(t,n,r,o)>9)continue;const a=Math.abs(o.x-r.x)>=Math.abs(o.y-r.y);let c=8;s.elevationMode==="viaduct"?c=Es(s.viaductHeightMeters):s.elevationMode==="custom"&&(c=s.customHeightMeters??8);const l=hp(s.roadProfile),u=o.x-r.x,h=o.y-r.y,d=Math.max(1e-6,u*u+h*h),f=Math.max(0,Math.min(1,((t-r.x)*u+(n-r.y)*h)/d));return{offset:c,alongX:a,railHalfWidth:l,railCenterX:r.x+u*f,railCenterY:r.y+h*f}}return null}function xT(i,e,t,n,s){for(const r of s){const[o,a]=br(t,n,r.bx,r.by),c=bp(i,e,o,a);if(c)return c}return null}function MT(i,e,t,n,s,r,o,a){const c=n.railHalfWidth+1.2,l=i+n.offset,u=5.2,h=c+o*.5,d=n.alongX?{x:s,y:r-h,w:e,d:o}:{x:s-h,y:r,w:o,d:t},f=n.alongX?{x:s,y:r+h,w:e,d:o}:{x:s+h,y:r,w:o,d:t},p=Pl("station_complex","flat_parapet",i,i,1,a),_=p.find(A=>A.role==="base"),g=p.find(A=>A.role==="ground"),m=g.zBottom+g.height,M=l-.8,y=2+a%4,x=y*3.2,R=l+u+1.4,b=[_,g];return M>m+.1&&b.push({role:"lower",moduleId:"lower_sign",zBottom:m,height:M-m,repeatY:1,insetMeters:.12}),b.push({role:"lower",moduleId:"base_stone",zBottom:M,height:.8,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:d},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:f},{role:"lower",moduleId:"lower_sign",zBottom:l+u,height:1.4,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:R,height:x,repeatY:y,insetMeters:.3},{role:"crown",moduleId:"crown_parapet",zBottom:R+x,height:1.2,repeatY:1,insetMeters:.35}),b}function vT(i,e,t,n,s,r,o,a,c){if(i+e-.8>i+3)return[{x:r,y:o,w:a,d:c}];const u=t+n*.5;return s?[{x:r,y:o-u,w:a,d:n},{x:r,y:o+u,w:a,d:n}]:[{x:r-u,y:o,w:n,d:c},{x:r+u,y:o,w:n,d:c}]}function yT(i,e,t,n,s,r){const o=ut;let a=1/0,c=-1/0,l=1/0,u=-1/0;for(const v of n)a=Math.min(a,v.bx),c=Math.max(c,v.bx),l=Math.min(l,v.by),u=Math.max(u,v.by);const h=e*pt+(a+c+1)*.5*o,d=t*pt+(l+u+1)*.5*o,f=Math.max(8,(c-a+1)*o-1.2),p=Math.max(8,(u-l+1)*o-1.2),_=i?i.meshHeightAt(h,d):0,g=Oo(e*31+a,t*31+l,n.length,r);if(!s){const v=Pl("station_complex","flat_parapet",_,_,1,g);return{kind:"station_complex",footprintShape:"box",cx:e,cy:t,bx:a,by:l,x:h,y:d,w:f,d:p,baseZ:_,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:v,collisionParts:[{x:h,y:d,w:f,d:p}]}}const m=s.railHalfWidth+1.2,M=Math.max(1.8,((s.alongX?p:f)-m*2)*.5),y=m*2+M*2,x=s.alongX?h:s.railCenterX,R=s.alongX?s.railCenterY:d,b=s.alongX?f:Math.max(f,y),A=s.alongX?Math.max(p,y):p,P=vT(_,s.offset,m,M,s.alongX,x,R,b,A),E=MT(_,b,A,s,x,R,M,g);return{kind:"station_complex",footprintShape:"box",cx:e,cy:t,bx:a,by:l,x,y:R,w:b,d:A,baseZ:_,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:E,collisionParts:P}}function Ap(i,e,t,n,s,r,o){const a=Tt;if(r<0||o<0||r>=a||o>=a)return!1;const c=o*a+r;if(t.occupied[c]||t.roles[c]!=="station"||t.steepSlope[c])return!1;if(!t.graphBlocked[c])return!0;const[l,u]=br(n,s,r,o);return bp(i,e,l,u)!==null}function ST(i,e,t,n,s,r,o,a){const c=Tt,l=[],u=[{bx:r,by:o}];for(a[o*c+r]=1;u.length>0;){const h=u.pop();l.push(h);for(const[d,f]of[[1,0],[-1,0],[0,1],[0,-1]]){const p=h.bx+d,_=h.by+f;if(!Ap(i,e,t,n,s,p,_))continue;const g=_*c+p;a[g]||(a[g]=1,u.push({bx:p,by:_}))}}return l}function ET(i,e,t,n,s,r,o){for(const a of r)So(t,a.bx,a.by,[1,1],"plaza"),yo(i,e,n,s,a.bx,a.by,[1,1],o)}function TT(i,e,t,n,s,r,o){const a=Tt,c=new Uint8Array(a*a);for(let l=0;l<a;l++)for(let u=0;u<a;u++){if(c[l*a+u]||!Ap(i,e,n,s,r,u,l))continue;const h=ST(i,e,n,s,r,u,l,c);if(ET(i,t,n,s,r,h,o),o.skipBuildings)continue;const d=xT(i,e,s,r,h);o.buildings.push(yT(t,s,r,h,d,i.spec.seed))}}function bT(i,e,t,n,s,r,o,a,c){const l=Tt,u=a*l+o;if(n.occupied[u])return;const h=n.roles[u],d=Oo(s*l+o,r*l+a,h.length,i.spec.seed);if(n.graphBlocked[u]){So(n,o,a,[1,1],"plaza"),yo(i,t,s,r,o,a,[1,1],c);return}if(h==="water"){dT(t,n,s,r,o,a,c);return}if(n.steepSlope[u]){dd(i,e,t,n,s,r,o,a,d,c);return}const f=gp(yE[h],d);if(f==="park_greenery"){dd(i,e,t,n,s,r,o,a,d,c);return}if(f==="plaza_pavement"){So(n,o,a,[1,1],"plaza"),yo(i,t,s,r,o,a,[1,1],c);return}const p=IE(n,o,a,h,d);So(n,o,a,p,"plaza"),yo(i,t,s,r,o,a,p,c),c.skipBuildings||c.buildings.push(FE(i,e,t,s,r,o,a,p,f,n.heightMults[u],n.facings[u],d,c.roadSegments,c.includeVisualDetails?c.grassClumps:void 0))}function lo(i,e,t){const n=Math.max(0,Math.min(i.length-1,t)),s=i[n];return s[Math.max(0,Math.min(s.length-1,e))]}function AT(i,e,t,n){return i==="plaza"?Sp(e,t,n):Ll(e,t,n)}function wT(i,e,t,n,s){const r=[lo(t,n,s),lo(t,n+1,s),lo(t,n,s+1),lo(t,n+1,s+1)],o=lE(r[0]==="water",r[1]==="water",r[2]==="water",r[3]==="water");if(o===0)return null;const a=ut,c=(n+1)*a,l=(s+1)*a,u=a*.5,h=[[c-u,l-u],[c+u,l-u],[c-u,l+u],[c+u,l+u]],d=(m,M)=>e?e.meshHeightAt(m,M):0,f=h.map(([m,M])=>d(m,M)),p=r.findIndex(m=>m!=="water"),_=p>=0?AT(r[p],h[p][0],h[p][1],i.spec.seed):Ll(c,l,i.spec.seed),g=d(c,l);return{cx:c,cy:l,size:a,mask:o,mode:r.includes("park")?"park_curve":"plaza_wall",zLand:g+Cl,zWater:g+mp,zCorners:f,landColorHex:_}}function RT(i,e,t){const n=t.surfaceGrid;if(!n||n.length===0)return;const s=n[0].length,r=n.length;for(let o=-1;o<r;o++)for(let a=-1;a<s;a++){const c=wT(i,e,n,a,o);c&&t.dualWaterCells.push(c)}}function CT(i,e,t,n){const s=n.surfaceGrid;if(!s)return;const r=Tt;for(let o=0;o<r;o++){const a=o*r,c=s[t*r+o];for(let l=0;l<r;l++)c[e*r+l]=i.surfaceKinds[a+l]}}function wp(i,e,t,n,s,r){const o=Tt,a=hT(i,e,t,n,s);TT(i,t,e,a,n,s,r);for(let c=0;c<o;c++)for(let l=0;l<o;l++)bT(i,t,e,a,n,s,l,c,r);CT(a,n,s,r)}function Nl(i,e){const t=[];for(const n of i.edges){if(n.kind!=="road")continue;const s=e.get(n.from),r=e.get(n.to);if(!s||!r)continue;const o=[{x:s.x,y:s.y},...(n.controlPoints??[]).map(([c,l])=>({x:c,y:l})),{x:r.x,y:r.y}],a=n.elevationMode==="viaduct"?void 0:gi(n.roadProfile)+Math.max(yn[n.sidewalkLeft],yn[n.sidewalkRight])+2;for(let c=0;c+1<o.length;c++)t.push({x0:o[c].x,y0:o[c].y,x1:o[c+1].x,y1:o[c+1].y,clearanceHalf:a})}return t}function Ul(i,e){const t=e?.includeVisualDetails??!0,n=i.terrainCells.length>0?Ft(i):void 0,s=new Map(i.nodes.map(a=>[a.id,a])),r=i.precomputed,o={includeVisualDetails:t,roadSegments:r?.roadSegments??Nl(i,s),carriagewayMask:t?rT(i,n):void 0,buildings:[],parkPads:[],plazaPads:[],waterPads:[],waterShoreCurves:[],dualWaterCells:r?.dualWaterCells?r.dualWaterCells.slice():[],grassClumps:[],retainingWalls:t?eT(i,n):[],surfaceGrid:t?Array.from({length:i.spec.chunksY*Tt},()=>Array(i.spec.chunksX*Tt).fill("plaza")):null};for(let a=0;a<i.spec.chunksY;a++)for(let c=0;c<i.spec.chunksX;c++)wp(i,n,s,c,a,o);return r?.dualWaterCells||RT(i,n,o),o.surfaceGrid=null,o}function PT(i){const e=i.terrainCells.length>0?Ft(i):void 0,t=new Map(i.nodes.map(s=>[s.id,s])),n={includeVisualDetails:!1,skipBuildings:!0,roadSegments:i.precomputed?.roadSegments??Nl(i,t),buildings:[],parkPads:[],plazaPads:[],waterPads:[],grassClumps:[],surfaceGrid:Array.from({length:i.spec.chunksY*Tt},()=>Array(i.spec.chunksX*Tt).fill("plaza"))};for(let s=0;s<i.spec.chunksY;s++)for(let r=0;r<i.spec.chunksX;r++)wp(i,e,t,r,s,n);return n.surfaceGrid??[]}function IT(i){const e=i.terrainCells.length>0?Ft(i):void 0,t=new Map(i.nodes.map(o=>[o.id,o])),n=Nl(i,t),s=Ul({...i,precomputed:void 0}),r=i.objects?.map(o=>o.heightMode==="manual"||!e?o:{...o,z:e.meshHeightAt(o.x,o.y)});return{...i,...r?{objects:r}:{},precomputed:{objectZPrebaked:!0,roadSegments:n,dualWaterCells:s.dualWaterCells}}}const fd=.12,LT=1,ui=4;function DT(i,e,t,n){const s=i[e],r=i[e+2],o=i[e+3],a=i[e+5],c=i[e+6],l=i[e+8],u=t-c,h=n-l,d=(a-l)*(s-c)+(c-o)*(r-l);if(Math.abs(d)<1e-12)return null;const f=1/d,p=((a-l)*u+(c-o)*h)*f;if(p<-1e-6)return null;const _=((l-r)*u+(s-c)*h)*f;if(_<-1e-6)return null;const g=1-p-_;return g<-1e-6?null:p*i[e+1]+_*i[e+4]+g*i[e+7]}function NT(i,e,t,n){const s=i[e],r=i[e+2],o=i[e+3],a=i[e+5],c=i[e+6],l=i[e+8],u=(a-l)*(s-c)+(c-o)*(r-l);if(Math.abs(u)<1e-12)return!1;const h=1/u,d=t-c,f=n-l,p=((a-l)*d+(c-o)*f)*h;if(p<-1e-6)return!1;const _=((l-r)*d+(s-c)*f)*h;return _<-1e-6?!1:1-p-_>=-1e-6}function UT(i,e,t){for(let n=0;n<9;n+=3)if(i[e+n+1]-t.meshHeightAt(i[e+n],i[e+n+2])>LT)return!1;return!0}function Mr(i,e){return(i+32768)*65536+(e+32768)}const rs=16;function pd(i,e,t,n){const s=Math.floor(Math.min(t[n],t[n+3],t[n+6])/ui),r=Math.floor(Math.max(t[n],t[n+3],t[n+6])/ui),o=Math.floor(Math.min(t[n+2],t[n+5],t[n+8])/ui),a=Math.floor(Math.max(t[n+2],t[n+5],t[n+8])/ui);for(let c=o;c<=a;c++)for(let l=s;l<=r;l++){const u=Mr(l,c),h=i.get(u);h?h.push(e,n):i.set(u,[e,n])}}function OT(i,e,t,n,s,r){const o=s-t,a=r-n,c=o*o+a*a;if(c<1e-8){const d=i-t,f=e-n;return d*d+f*f}const l=Math.max(0,Math.min(1,((i-t)*o+(e-n)*a)/c)),u=i-(t+o*l),h=e-(n+a*l);return u*u+h*h}function md(i,e,t,n,s=1/0){const r=e.get(Mr(Math.floor(t/ui),Math.floor(n/ui)));if(!r)return null;let o=null;for(let a=0;a<r.length;a+=2){const c=DT(i[r[a]],r[a+1],t,n);c!==null&&c<=s&&(o===null||c>o)&&(o=c)}return o}function Rp(i,e,t,n,s,r){const o=Math.floor(e/rs),a=Math.floor(t/rs),c=Math.floor(n/rs),l=Math.floor(s/rs);for(let u=c;u<=l;u++)for(let h=o;h<=a;h++){const d=Mr(h,u),f=i.get(d);f?f.push(r):i.set(d,[r])}}function FT(i){if(i.length===0)return null;const e=new Map;for(const t of i){const n=t.w*.5+2,s=t.d*.5+2;Rp(e,t.x-n,t.x+n,t.y-s,t.y+s,t)}return e}function BT(i){if(i.length===0)return null;const e=new Map;for(const t of i){const n=Math.min(t.x0,t.x1)-2,s=Math.max(t.x0,t.x1)+2,r=Math.min(t.y0,t.y1)-2,o=Math.max(t.y0,t.y1)+2;Rp(e,n,s,r,o,t)}return e}function kT(i,e,t,n,s){if(!i)return!1;for(const r of i)if(n>=r.zBottom-.5&&n<r.zTop&&Math.abs(e-r.x)<r.w*.5+s&&Math.abs(t-r.y)<r.d*.5+s)return!0;return!1}function HT(i,e,t,n,s){if(!i)return!1;for(const r of i)if(n>=r.zBottom-.5&&n<r.zTop-.15&&OT(e,t,r.x0,r.y0,r.x1,r.y1)<s)return!0;return!1}function Ha(i,e,t=[],n=[],s){const r=new Map,o=new Map;for(let u=0;u<i.length;u++){const h=i[u];for(let d=0;d+9<=h.length;d+=9)UT(h,d,e)?pd(r,u,h,d):pd(o,u,h,d)}const a=FT(n),c=BT(t),l=(u,h)=>{const d=md(i,r,u,h),f=s?s(u,h):null;return d===null?f:f===null?d:Math.max(d,f)};return{viaductBarriers:t,viaductPillars:n,heightAt(u,h){return l(u,h)},heightAtForZ(u,h,d){const f=l(u,h),p=md(i,o,u,h,d+1.5);return p!==null&&(f===null||p>f)?p:f},isViaductBlocked(u,h,d,f){if(!a&&!c)return!1;const p=Mr(Math.floor(u/rs),Math.floor(h/rs));if(a&&kT(a.get(p),u,h,d,f))return!0;if(c){const _=f+.18;if(HT(c.get(p),u,h,d,_*_))return!0}return!1},contains(u,h){const d=r.get(Mr(Math.floor(u/ui),Math.floor(h/ui)));if(!d)return!1;for(let f=0;f<d.length;f+=2)if(NT(i[d[f]],d[f+1],u,h))return!0;return!1}}}const gd=new WeakMap;function zT(i){return Cp(i).index}function YR(i){return Cp(i).surfaces}function Cp(i){const e=gd.get(i);if(e&&e.terrainCells===i.terrainCells&&e.chunksX===i.spec.chunksX&&e.nodes===i.nodes&&e.edges===i.edges&&e.tileRoles===i.tileRoles)return e;const t=Ft(i),n=fp(i.nodes,i.edges,i.terrainCells,i.spec.chunksX,t),s=i.tileRoles,o=typeof i.spec.chunksY=="number"&&typeof i.spec.seed=="number"?PT(i):null,a=o||s?(f,p)=>{const _=Math.floor(f/ut),g=Math.floor(p/ut);if(o){const M=o[g]?.[_];return M!=="plaza"&&M!=="park"?null:t.meshHeightAt(f,p)+fd}const m=s?.[`${_},${g}`];return m!=="plaza"&&m!=="park"?null:t.meshHeightAt(f,p)+fd}:void 0,c=Ha([n.layer1RoadVertices,n.layer1SidewalkVertices],t,n.viaductBarriers,n.viaductPillars,a),l=Ha([n.layer1RoadVertices],t),u=Ha([n.layer1SidewalkVertices],t),h={isRoad:(f,p)=>(l.contains?.(f,p)??!1)&&!(u.contains?.(f,p)??!1),isSidewalk:(f,p)=>u.contains?.(f,p)??!1},d={terrainCells:i.terrainCells,chunksX:i.spec.chunksX,nodes:i.nodes,edges:i.edges,tileRoles:i.tileRoles,index:c,surfaces:h};return gd.set(i,d),d}function za(i,e,t){return i.terrainCells.length>0?Ft(i).evaluate(e,t).z:0}function VT(i,e,t){if(i.kind!=="road"||i.elevationMode==="viaduct")return null;const n=e.get(i.from),s=e.get(i.to);if(!n||!s||Math.hypot(s.x-n.x,s.y-n.y)<15)return null;const r=t.edges.get(i.id)?.centerline;if(!r)return null;const o=qn(r,Yn(r)*.5);return{midX:o.point[0],midY:o.point[1],nx:-o.tangent[1],ny:o.tangent[0],offset:Xn[i.roadProfile]*.5+2}}function qR(i){const e=[],t=new Map(i.nodes.map(s=>[s.id,s])),n=bl(i.nodes,i.edges);for(const s of i.edges){const r=VT(s,t,n);if(!r)continue;const{midX:o,midY:a,nx:c,ny:l,offset:u}=r,h=Math.round(o+c*u),d=Math.round(a+l*u);e.push({id:`bulk_lamp_${s.id}`,kind:"lamp",x:h,y:d,z:za(i,h,d),rotationRad:Math.atan2(-l,-c),heightMode:"terrain"});const f=Math.round(o-c*u),p=Math.round(a-l*u);e.push({id:`bulk_vend_${s.id}`,kind:"vending",x:f,y:p,z:za(i,f,p),rotationRad:Math.atan2(l,c),heightMode:"terrain"});const _=Math.round(o+c*(u+2.5)),g=Math.round(a+l*(u+2.5));e.push({id:`bulk_pk_${s.id}`,kind:"pickup_weapon",x:_,y:g,z:za(i,_,g),rotationRad:0,heightMode:"terrain",weaponId:"pistol"})}return e}function Pp(i){return[...i.objects??[]]}const os={u0:0,v0:0,u1:1,v1:1};class Ns{pos=[];uv=[];col=[];pushTri(e,t,n,s,r,o,a){this.pos.push(e[0],e[1],e[2],t[0],t[1],t[2],n[0],n[1],n[2]),this.uv.push(s[0],s[1],r[0],r[1],o[0],o[1]),this.col.push(a[0],a[1],a[2],a[0],a[1],a[2],a[0],a[1],a[2])}pushQuad(e,t,n,s,r,o){this.pushTri(e,t,n,[r.u0,r.v0],[r.u1,r.v0],[r.u1,r.v1],o),this.pushTri(e,n,s,[r.u0,r.v0],[r.u1,r.v1],[r.u0,r.v1],o)}pushQuadNwSe(e,t,n,s,r,o){this.pushTri(s,e,t,[r.u0,r.v1],[r.u0,r.v0],[r.u1,r.v0],o),this.pushTri(s,t,n,[r.u0,r.v1],[r.u1,r.v0],[r.u1,r.v1],o)}build(){if(this.pos.length===0)return null;const e=new xt;return e.setAttribute("position",new it(this.pos,3)),e.setAttribute("uv",new it(this.uv,2)),e.setAttribute("color",new it(this.col,3)),e.computeVertexNormals(),e}}function Sn(i,e=1){const t=new ve(i);return[Math.min(1,t.r*e),Math.min(1,t.g*e),Math.min(1,t.b*e)]}function bs(i,e,t,n,s){const r=t*.5,o=n*.5;return[[i-r,s,e+o],[i+r,s,e+o],[i+r,s,e-o],[i-r,s,e-o]]}function vr(i,e,t=0){const n=i?.modules[e]??{front:os,right:os,back:os,left:os},s=(Math.round(t/(Math.PI/2))%4+4)%4;if(s===0)return n;const r=[n.front,n.right,n.back,n.left];return{front:r[(4-s)%4],right:r[(5-s)%4],back:r[(6-s)%4],left:r[(7-s)%4]}}function qc(i,e,t,n,s){if(e.length<3)return;let r=0,o=0;for(const c of e)r+=c[0],o+=c[1];const a=[r/e.length,t,o/e.length];for(let c=0;c<e.length;c++){const l=e[c],u=e[(c+1)%e.length];i.pushTri(a,[l[0],t,l[1]],[u[0],t,u[1]],n,n,n,s)}}function GT(i,e,t,n,s,r,o,a,c){const l=[s.front,s.right,s.back,s.left];for(let u=0;u<e.length;u++){const h=e[u],d=e[(u+1)%e.length],f=l[u%4];i.pushQuad([h[0],t,h[1]],[d[0],t,d[1]],[d[0],n,d[1]],[h[0],n,h[1]],f,r)}if(c&&e.length>=3){const u=[(a.u0+a.u1)*.5,(a.v0+a.v1)*.5];qc(i,e,n,u,o)}}function Ip(i,e,t,n,s){if(s==="rounded_barrel")return Mp(i,e,t,n);const r=t*.5,o=n*.5;return[[i-r,e+o],[i+r,e+o],[i+r,e-o],[i-r,e-o]]}function Lp(i,e){if(e<=.001)return i.map(([o,a])=>[o,a]);let t=0,n=0;for(const[o,a]of i)t+=o,n+=a;t/=i.length,n/=i.length;let s=.5;for(const[o,a]of i)s=Math.max(s,Math.hypot(o-t,a-n));const r=Math.max(.25,1-e/s);return i.map(([o,a])=>[t+(o-t)*r,n+(a-n)*r])}function WT(i,e){return e.customBox?[e.customBox]:i.footprintShape.startsWith("tetromino_")&&i.collisionParts.length>0?i.collisionParts:[{x:i.x,y:i.y,w:i.w,d:i.d}]}function XT(i,e,t){if(!e.customBox&&i.footprintPolygon&&i.footprintPolygon.length>=3)return Lp(i.footprintPolygon,e.insetMeters);const n=Math.max(1.2,t.w-e.insetMeters*2),s=Math.max(1.2,t.d-e.insetMeters*2),r=e.customBox?"box":i.footprintShape;return Ip(t.x,t.y,n,s,r)}function YT(i,e,t,n){const s=vr(n,t.moduleId,e.facingRad),r=Sn(e.colorHex),o=Sn(e.roofColorHex,.9),a=vr(n,"roof_tiles").front,c=Math.max(1,t.repeatY),l=t.height/c;for(const u of WT(e,t)){const h=XT(e,t,u);for(let d=0;d<c;d++){const f=t.zBottom+d*l;GT(i,h,f,f+l,s,r,o,a,d===c-1)}}}const _d=new WeakMap,xd=new Map;function Kc(i,e={}){const t={vertexColors:!0,side:rt,...e};return i&&(t.map=i),new jt(t)}function qT(i){return[`vc:${i.vertexColors??!0}`,`side:${i.side??rt}`,`at:${i.alphaTest??0}`,`tr:${i.transparent??!1}`,`po:${i.polygonOffset??!1}`,`pof:${i.polygonOffsetFactor??0}`,`pou:${i.polygonOffsetUnits??0}`].join("|")}function Zo(i,e={}){const t=qT(e);if(!i){let r=xd.get(t);return r||(r=Kc(null,e),xd.set(t,r)),r}let n=_d.get(i);n||(n=new Map,_d.set(i,n));let s=n.get(t);return s||(s=Kc(i,e),n.set(t,s)),s}function KT(i,e,t){const n=new Ns,s=vr(e,"crown_parapet").front;for(const o of i){for(const a of o.layers)YT(n,o,a,e);if(o.projectingSigns)for(const a of o.projectingSigns)eb(n,a.x,a.y,a.width,a.depth,a.zBottom,a.height,a.angleRad??0,s,Sn(a.colorHex))}const r=n.build();return r?new lt(r,Zo(t)):null}function $T(i,e){let t=e.baseZ;for(const a of e.layers)t=Math.max(t,a.zBottom+a.height);if(t<=e.baseZ+.3)return;const n=Math.min(t-.15,e.baseZ+1.85),s=[.5,.5],r=Sn(e.colorHex,.85);if(e.footprintPolygon&&e.footprintPolygon.length>=3){qc(i,Lp(e.footprintPolygon,.05),n,s,r);return}const o=e.collisionParts.length>0?e.collisionParts:[{x:e.x,y:e.y,w:e.w,d:e.d}];for(const a of o){const c=Ip(a.x,a.y,Math.max(.8,a.w-.1),Math.max(.8,a.d-.1),e.footprintShape);qc(i,c,n,s,r)}}function ZT(i){const e=new Ns;for(const s of i)$T(e,s);const t=e.build();if(!t)return null;const n=new lt(t,new jt({vertexColors:!0,side:rt}));return n.userData.noSeeThrough=!0,n.userData.noOcclusion=!0,n}function jT(i){const{builder:e,b:t,zBase:n,uv:s,rgb:r}=i,[o,a,c,l]=bs(t.x,t.y,t.w,t.d,n),u=[t.x-t.w*.5,n+t.roofHeight,t.y],h=[t.x+t.w*.5,n+t.roofHeight,t.y];e.pushQuad(o,a,h,u,s,r),e.pushQuad(c,l,u,h,s,r),e.pushTri(l,o,u,[s.u0,s.v0],[s.u1,s.v0],[(s.u0+s.u1)*.5,s.v1],r),e.pushTri(a,c,h,[s.u0,s.v0],[s.u1,s.v0],[(s.u0+s.u1)*.5,s.v1],r)}function JT(i){const{builder:e,b:t,zBase:n,uv:s,rgb:r}=i,[o,a,c,l]=bs(t.x,t.y,t.w,t.d,n),[u,h,d,f]=bs(t.x,t.y,t.w*.4,t.d*.4,n+t.roofHeight);e.pushQuad(o,a,h,u,s,r),e.pushQuad(a,c,d,h,s,r),e.pushQuad(c,l,f,d,s,r),e.pushQuad(l,o,u,f,s,r),e.pushQuad(u,h,d,f,s,r)}function QT(i){const{builder:e,b:t,zBase:n,uv:s,rgb:r}=i,[o,a,c,l]=bs(t.x,t.y,t.w,t.d,n),u=[c[0],n+t.roofHeight,c[2]],h=[l[0],n+t.roofHeight,l[2]];e.pushQuad(o,a,u,h,s,r),e.pushQuad(c,l,h,u,s,r),e.pushTri(a,c,u,[s.u0,s.v0],[s.u1,s.v0],[s.u1,s.v1],r),e.pushTri(l,o,h,[s.u0,s.v0],[s.u1,s.v0],[s.u0,s.v1],r)}function Dp(i,e,t,n,s,r=!1){const[o,a,c,l]=e,[u,h,d,f]=t;i.pushQuad(o,a,h,u,n,s),i.pushQuad(a,c,d,h,n,s),i.pushQuad(c,l,f,d,n,s),i.pushQuad(l,o,u,f,n,s),i.pushQuad(u,h,d,f,n,s),r&&i.pushQuad(l,c,a,o,n,s)}function Va(i,e,t,n,s,r,o,a,c){Dp(i,bs(e,t,n,s,r),bs(e,t,n,s,r+o),a,c)}function eb(i,e,t,n,s,r,o,a,c,l){const u=n*.5,h=s*.5,d=Math.cos(a),f=Math.sin(a),p=[e+-u*d-h*f,r,t+-u*f+h*d],_=[e+u*d-h*f,r,t+u*f+h*d],g=[e+u*d- -h*f,r,t+u*f+-h*d],m=[e+-u*d- -h*f,r,t+-u*f+-h*d],M=[p[0],r+o,p[2]],y=[_[0],r+o,_[2]],x=[g[0],r+o,g[2]],R=[m[0],r+o,m[2]];Dp(i,[p,_,g,m],[M,y,x,R],c,l,!0)}function tb(i,e,t){const n=new Ns,s=vr(e,"roof_tiles").front;for(const o of i){const a=o.layers[o.layers.length-1],c=a?a.zBottom+a.height:o.baseZ,l=Sn(o.roofColorHex),u={builder:n,b:o,zBase:c,uv:s,rgb:l};o.roofShape==="gable"?jT(u):o.roofShape==="hip"?JT(u):o.roofShape==="shed"?QT(u):o.roofShape==="stepped_crown"?(Va(n,o.x,o.y,o.w*.55,o.d*.55,c,o.roofHeight,s,l),Va(n,o.x,o.y,.25,.25,c+o.roofHeight,2.5,s,[.85,.88,.92])):Va(n,o.x-o.w*.15,o.y+o.d*.1,Math.min(2.2,o.w*.25),Math.min(2.2,o.d*.25),c,Math.max(.6,o.roofHeight*2),s,Sn(9741240))}const r=n.build();return r?new lt(r,Zo(t)):null}function Ga(i,e,t){return t>0?[i/t,e/t]:[0,0]}function nb(i,e,t,n,s){const r=e.w*.5,o=e.d*.5,a=[e.x-r,e.y-o],c=[e.x-r,e.y+o],l=[e.x+r,e.y+o],u=[e.x+r,e.y-o],h=[];Vn(t,a,c,l,n,h),Vn(t,a,l,u,n,h);const d=Sn(e.colorHex);for(let f=0;f+8<h.length;f+=9){const p=[h[f],h[f+1],h[f+2]],_=[h[f+3],h[f+4],h[f+5]],g=[h[f+6],h[f+7],h[f+8]];i.pushTri(p,_,g,Ga(p[0],p[2],s),Ga(_[0],_[2],s),Ga(g[0],g[2],s),d)}}function Np(i,e=null,t=0,n={},s,r=.12){const o=new Ns;for(const c of i){if(s){nb(o,c,s,r,t);continue}const l=c.w*.5,u=c.d*.5,h=[c.x-l,c.zSW??c.z,c.y+u],d=[c.x+l,c.zSE??c.z,c.y+u],f=[c.x+l,c.zNE??c.z,c.y-u],p=[c.x-l,c.zNW??c.z,c.y-u],_=t>0?{u0:(c.x-l)/t,v0:(c.y-u)/t,u1:(c.x+l)/t,v1:(c.y+u)/t}:os;o.pushQuadNwSe(h,d,f,p,_,Sn(c.colorHex))}const a=o.build();return a?new lt(a,Zo(e,n)):null}const Up={polygonOffset:!0,polygonOffsetFactor:1,polygonOffsetUnits:1};function ib(i,e){return Np(i,null,0,Up,e)}function sb(i,e,t){return Np(i,e,4,Up,t)}function rb(i,e,t){const n=[.95,.96,.98],s=[.75,.8,.85],r=[e.x0+e.batterX,e.zBottom,e.y0+e.batterY],o=[e.x1+e.batterX,e.zBottom,e.y1+e.batterY],a=[e.x0,e.zTop,e.y0],c=[e.x1,e.zTop,e.y1];i.pushQuad(r,o,c,a,t,n);const l=[e.x0,e.zTop+.65,e.y0],u=[e.x1,e.zTop+.65,e.y1];i.pushQuad(a,c,u,l,t,s)}function Op(i,e,t){const n=new Ns,s=vr(e,"retaining_wall").front;for(const o of i)rb(n,o,s);const r=n.build();return r?new lt(r,Zo(t,{polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})):null}function ob(i,e){const n=Sn(5078031),s=Sn(165063);for(let r=0;r<4;r++){const o=r/4,a=(r+1)/4,c=.5*(1-Math.cos(o*Math.PI)),l=.5*(1-Math.cos(a*Math.PI)),u=e.zLand+(e.zWater-e.zLand)*c,h=e.zLand+(e.zWater-e.zLand)*l,d=e.widthMeters*o,f=e.widthMeters*a,p=[e.x0+e.dirX*d,u,e.y0+e.dirY*d],_=[e.x1+e.dirX*d,u,e.y1+e.dirY*d],g=[e.x1+e.dirX*f,h,e.y1+e.dirY*f],m=[e.x0+e.dirX*f,h,e.y0+e.dirY*f],M=(c+l)*.5,y=[n[0]*(1-M)+s[0]*M,n[1]*(1-M)+s[1]*M,n[2]*(1-M)+s[2]*M];i.pushQuad(p,_,g,m,os,y)}}function ab(i){if(i.length===0)return null;const e=new Ns;for(const n of i)ob(e,n);const t=e.build();return t?new lt(t,new jt({vertexColors:!0,side:rt})):null}const cb=4,lb=1500,ub=16,hb=1.6;function Ol(i,e){const t=i.length;if(t<=e||e<=0)return i;const n=t/e,s=Math.min(hb,Math.sqrt(n)),r=[];for(let o=0;o<e;o++){const a=i[Math.floor(o*n)];r.push({...a,scale:a.scale*s})}return r}function db(i,e){const t=Math.max(1,i.sliceCount),n=i.textureSliceCount??ub,s=i.widthMeters*.5,r=[],o=[],a=[],c=[],l=[];for(let d=0;d<t;d++){const f=t<=1?0:d/(t-1),p=(.05+f*.95)*i.heightMeters,_=Math.round(f*(n-1)),g=_/n,m=(_+1)/n,M=.35+.65*f,y=e?[M,M,M]:[.25*M,.72*M,.25*M],x=d*4;r.push(-s,p,s,s,p,s,s,p,-s,-s,p,-s),o.push(g,0,m,0,m,1,g,1);for(let R=0;R<4;R++)a.push(y[0],y[1],y[2]),c.push(f);l.push(x,x+1,x+2,x,x+2,x+3)}const u=new xt;u.setAttribute("position",new it(r,3));const h=new Float32Array(r.length);for(let d=1;d<h.length;d+=3)h[d]=1;return u.setAttribute("normal",new ct(h,3)),u.setAttribute("uv",new it(o,2)),u.setAttribute("color",new it(a,3)),u.setAttribute("aShellT",new it(c,1)),u.setIndex(l),u}function fb(i,e){i.userData.gpuWindUniform=e,i.onBeforeCompile=t=>{t.uniforms.uWindTime=e,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
uniform float uWindTime;
attribute float aShellT;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3][0] * 0.15 + instanceMatrix[3][2] * 0.15 + uWindTime * 2.2;
          float wAmp = aShellT * aShellT * 0.14;
          transformed.x += cos(wPhase) * wAmp;
          transformed.z += sin(wPhase * 0.85) * wAmp;
        #endif`)},i.customProgramCacheKey=()=>"grass-shell"}const Md=new WeakMap;function pb(i,e){let t=Md.get(e);t||(t=new Map,Md.set(e,t));let n=t.get(i);return n||(n=Kc(i,{vertexColors:!0,alphaTest:.35,transparent:!1}),fb(n,e),t.set(i,n)),n}function mb(i,e,t){const n=new ve(1,1,1),s=new ve(Ua,Ua,Ua);e.forEach((r,o)=>{i.setColorAt(o,t.isShadowedAt(r.x,r.y)?s:n)}),i.instanceColor&&(i.instanceColor.needsUpdate=!0)}function gb(i,e,t,n){if(i.length===0||t.sliceCount<=0)return null;const s=Ol(i,t.maxInstances??Number.POSITIVE_INFINITY),r=new gn,o=n??{value:0};r.userData.gpuWindUniform=o;const a=db(t,e!==null),c=new zo(a,pb(e,o),s.length),l=new st;for(let u=0;u<s.length;u++){const h=s[u];l.position.set(h.x,h.z,h.y),l.rotation.set(0,h.rotationRad,0),l.scale.set(h.scale,h.scaleY??h.scale,h.scale),l.updateMatrix(),c.setMatrixAt(u,l.matrix)}return c.instanceMatrix.needsUpdate=!0,t.shadowField&&mb(c,s,t.shadowField),c.computeBoundingSphere(),r.add(c),r}const ri=[{id:"shibuya",name:"渋谷スクランブル・アリーナ",description:"密集商業ビルと交差点での乱戦向き（1〜6人）",width:96,height:96,seed:101,hasCircularTrain:!1},{id:"shinjuku",name:"新宿西口・歌舞伎町エリア",description:"高層ビル街とネオン路地裏の二面性（2〜6人）",width:112,height:112,seed:202,hasCircularTrain:!1},{id:"tokyo",name:"東京・皇居外苑エリア",description:"広い大通りとお濠を巡る高速チェイス（2〜6人）",width:128,height:96,seed:303,hasCircularTrain:!1},{id:"yamanote_full",name:"山手線 全域マップ",description:"環状列車が走るフルスケール都市（4〜6人/探索）",width:320,height:560,seed:404,hasCircularTrain:!0},{id:"test_layers",name:"テスト区画（坂・段差・3レイヤー検証）",description:"坂・段差・高架・幹線/生活道路・抜け道を凝縮した検証専用マップ",width:96,height:96,seed:505,hasCircularTrain:!0}];let Wa=null;function KR(){return typeof fetch!="function"?Promise.resolve(ri):(Wa||(Wa=fetch("./maps/v3/index.json").then(async i=>{if(!i.ok)return ri;const e=await i.json();return Array.isArray(e)&&e.length>0&&ri.splice(0,ri.length,...e),ri}).catch(()=>ri)),Wa)}const _b=4;var ye=(i=>(i[i.SIDEWALK=0]="SIDEWALK",i[i.ROAD=1]="ROAD",i[i.BUILDING=2]="BUILDING",i[i.PARK=3]="PARK",i[i.WATER=4]="WATER",i[i.RAIL=5]="RAIL",i[i.PAINT_SHOP=6]="PAINT_SHOP",i[i.CRUSHER=7]="CRUSHER",i))(ye||{});const Fl=1,Bl=2,kl=4,Hl=8,Fp={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:5,R4_6L_MED:7},vd={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:2,S4_ARCADE:1,S5_WATERFRONT:1},$c={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:3,S4_ARCADE:4,S5_WATERFRONT:5},xb={none:0,planted_trees:1,guardrail_lights:2,expressway_pillars:3},Bp=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],kp={imperial_moat:0,marunouchi_cbd:1,shibuya_neon:2,shinjuku_west:3,akiba_rail:4,bunkyo_hill:5,ueno_shitamachi:6,bay_warehouse:7},$R={imperial_moat:"皇居・日比谷エリア",marunouchi_cbd:"丸の内・大手町ビジネス街",shibuya_neon:"渋谷・原宿繁華街",shinjuku_west:"西新宿高層ビル街",akiba_rail:"秋葉原・神田電気街",bunkyo_hill:"本郷・文京山の手台地",ueno_shitamachi:"上野・御徒町下町",bay_warehouse:"芝浦・東京湾岸埠頭"},zl=.5,Mb={imperial_moat:{car_density:500,ped_density:450,car_multiplier:1,ped_multiplier:1,police_car_ratio:150,police_ped_ratio:130},marunouchi_cbd:{car_density:850,ped_density:800,car_multiplier:1,ped_multiplier:1,good_car_ratio:500,police_car_ratio:120},shibuya_neon:{car_density:850,ped_density:950,car_multiplier:1,ped_multiplier:1,hansya_car_ratio:120,hansya_char_ratio:140},shinjuku_west:{car_density:800,ped_density:850,car_multiplier:1,ped_multiplier:1},akiba_rail:{car_density:650,ped_density:850,car_multiplier:1,ped_multiplier:1},bunkyo_hill:{car_density:450,ped_density:500,car_multiplier:1,ped_multiplier:1},ueno_shitamachi:{car_density:600,ped_density:750,car_multiplier:1,ped_multiplier:1,mugger_ratio:90,hansya_char_ratio:150},bay_warehouse:{car_density:550,ped_density:350,car_multiplier:1,ped_multiplier:1,bad_car_ratio:550,hansya_car_ratio:150}};function Hp(i){let e=i>>>0;return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}const vb={imperial_moat:["park_moat","courtyard"],marunouchi_cbd:["courtyard","tower_deck","station_plaza"],shibuya_neon:["dense_alley","station_plaza","parking_lot"],shinjuku_west:["tower_deck","parking_lot","courtyard"],akiba_rail:["dense_alley","rooftop_cluster","parking_lot"],bunkyo_hill:["courtyard","park_moat","rooftop_cluster"],ueno_shitamachi:["dense_alley","park_moat","rooftop_cluster"],bay_warehouse:["pier_warehouse","parking_lot","courtyard"]},yb={imperial_moat:[0,2],marunouchi_cbd:[6,8],shibuya_neon:[4,7],shinjuku_west:[7,8],akiba_rail:[3,6],bunkyo_hill:[2,5],ueno_shitamachi:[2,4],bay_warehouse:[2,5]};function sr(i,e,t){let n=!1;for(let s=0,r=t.length-1;s<t.length;r=s++){const[o,a]=t[s],[c,l]=t[r];a>e!=l>e&&i<(c-o)*(e-a)/(l-a+1e-9)+o&&(n=!n)}return n}function Sb(i,e,t,n){const{width:s,height:r,tiles:o,heights:a,sidewalkStyles:c,elevatedTiles:l,elevatedHeights:u}=i;if(e<0||t<0||e>=s||t>=r)return;const h=t*s+e;o[h]!==ye.ROAD&&(o[h]=ye.SIDEWALK,a[h]=0,c[h]=n,n===$c.S4_ARCADE&&(l[h]=3,u[h]=2))}function Eb(i,e,t,n,s,r,o,a){const{width:c,height:l,tiles:u,heights:h,medianTiles:d,roadArrows:f}=i;if(e<0||t<0||e>=c||t>=l)return;const p=t*c+e;if(u[p]=ye.ROAD,h[p]=0,r>0&&n===0){s&&(d[p]=r);return}f[p]|=n<0?o:a}function yd(i,e,t,n,s,r,o){for(let a=1;a<=r;a++){const c=n+s*a;Sb(i,t?e:c,t?c:e,o)}}function Tb(i){const{targets:e,c:t,isHorizontal:n,fixedCoord:s,halfNeg:r,halfPos:o}=i;yd(e,t,n,s-r,-1,i.negSwW,i.negSwCode),yd(e,t,n,s+o,1,i.posSwW,i.posSwCode);for(let a=-r;a<=o;a++){const c=n?t:s+a,l=n?s+a:t;Eb(e,c,l,a,i.allowMedian,i.effMedianCode,i.negArrow,i.posArrow)}}function bb(i,e,t,n,s,r){return(i?e>0:e<0)?{negSwW:t,negSwCode:n,posSwW:s,posSwCode:r}:{negSwW:s,negSwCode:r,posSwW:t,posSwCode:n}}function Ab(i,e,t,n,s,r,o,a,c,l,u,h,d,f,p,_,g,m,M,y,x){const R={width:i,height:e,tiles:p,heights:_,sidewalkStyles:g,medianTiles:m,elevatedTiles:M,elevatedHeights:y,roadArrows:x},b=Math.abs(s-t)>=Math.abs(r-n),A=Math.floor(o/2),P=o-1-A,E=o===5||o===7?a:0,v=2,C=b?t:n,F=b?s:r,O=b?n:t,z=Math.min(C,F),X=Math.max(C,F),k=F>=C?1:-1,{negSwW:Z,negSwCode:G,posSwW:te,posSwCode:le}=bb(b,k,c,l,u,h),_e=b?Bl:Fl,Le=b?Hl:kl;for(let Ve=z;Ve<=X;Ve++){const Y=E>0&&Math.abs(Ve-C)>d+v&&Math.abs(Ve-F)>f+v;Tb({targets:R,c:Ve,isHorizontal:b,fixedCoord:O,halfNeg:A,halfPos:P,negSwW:Z,negSwCode:G,posSwW:te,posSwCode:le,allowMedian:Y,effMedianCode:E,negArrow:_e,posArrow:Le})}}function wb(i,e,t,n,s,r,o,a,c,l,u,h){const d=Math.max(Math.abs(s-t),Math.abs(r-n),1);for(let f=0;f<=d;f++){const p=Math.round(t+(s-t)*f/d),_=Math.round(n+(r-n)*f/d);if(p<0||_<0||p>=i||_>=e)continue;const g=_*i+p;c[g]=o,l[g]=a,u&&(h[g]=ye.RAIL)}}function cn(i,e,t){i.tiles[i.i]=e?ye.BUILDING:ye.SIDEWALK,i.heights[i.i]=e?t:0}const Rb={park_moat:i=>{const e=i.lx===0||i.ly===0||i.lx===i.w-1||i.ly===i.h-1;i.tiles[i.i]=i.biome==="imperial_moat"&&e?ye.WATER:ye.PARK,i.heights[i.i]=0},courtyard:i=>{const e=i.lx>=2&&i.lx<=i.w-3&&i.ly>=2&&i.ly<=i.h-3,t=Math.floor(i.w/2);e?(i.tiles[i.i]=i.lx===t&&i.ly===Math.floor(i.h/2)?ye.PARK:ye.SIDEWALK,i.heights[i.i]=0):i.lx===t&&i.ly===0?cn(i,!1,0):cn(i,!0,i.pickH())},parking_lot:i=>{cn(i,i.lx===0&&i.ly===0,2)},dense_alley:i=>{const e=Math.floor(i.w/2);i.lx===e||i.ly===Math.floor(i.h/2)?(cn(i,!1,0),i.lx===e&&(i.elevatedTiles[i.i]=3,i.elevatedHeights[i.i]=2)):cn(i,!0,i.pickH(-1))},tower_deck:i=>{i.lx>=Math.floor(i.w*.25)&&i.lx<=Math.floor(i.w*.75)&&i.ly>=Math.floor(i.h*.25)&&i.ly<=Math.floor(i.h*.75)?cn(i,!0,Math.max(7,i.pickH(2))):(cn(i,!1,0),i.elevatedTiles[i.i]=3,i.elevatedHeights[i.i]=2)},station_plaza:i=>{cn(i,i.lx>=1&&i.lx<=i.w-2&&i.ly===0,3)},pier_warehouse:i=>{if(i.ly>=i.h-2&&i.biome==="bay_warehouse"){i.tiles[i.i]=ye.WATER,i.heights[i.i]=0;return}const e=i.lx>=1&&i.lx<=i.w-2&&i.ly>=1&&i.ly<=i.h-3&&i.lx%3!==0;cn(i,e,2)},rooftop_cluster:i=>{i.lx===Math.floor(i.w/2)?(cn(i,!1,0),i.ly===Math.floor(i.h/2)&&(i.elevatedTiles[i.i]=3,i.elevatedHeights[i.i]=3)):cn(i,!0,3+Math.max(0,i.heightBias))}};function Cb(i,e,t,n,s,r,o,a){const{tileRect:c,archetype:l,biome:u,seed:h,heightBias:d}=i,f=Hp(h),[p,_]=yb[u],g=Rb[l],m=(b=0)=>{const A=p+Math.floor(f()*(_-p+1))+d+b;return Math.max(1,Math.min(10,A))},M=Math.max(0,c.x),y=Math.max(0,c.y),x=Math.min(e,c.x+c.w),R=Math.min(t,c.y+c.h);for(let b=y;b<R;b++)for(let A=M;A<x;A++){const P=b*e+A;n[P]===ye.ROAD||r[P]>0||n[P]===ye.RAIL||g({i:P,lx:A-c.x,ly:b-c.y,w:c.w,h:c.h,biome:u,heightBias:d,tiles:n,heights:s,elevatedTiles:o,elevatedHeights:a,pickH:m})}}const Pb=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],Sd=["pistol","smg","shotgun","dual_pistol","flamethrower","rocket","grenade","molotov"];function Ib(i,e){if(e.length===0)return;const{width:t,height:n,baseElevations:s,biomes:r}=i,o=4;for(let a=0;a<n;a+=o)for(let c=0;c<t;c+=o){const l=c+o*.5,u=a+o*.5,h=Lb(e,l,u),d=kp[h.biome];Db(t,n,c,a,o,h.elevation,d,s,r)}}function Lb(i,e,t){let n=i[0],s=1/0;for(const r of i){const o=(r.gridPos.x-e)**2+(r.gridPos.y-t)**2;o<s&&(s=o,n=r)}return n}function Db(i,e,t,n,s,r,o,a,c){for(let l=0;l<s&&n+l<e;l++)for(let u=0;u<s&&t+u<i;u++){const h=(n+l)*i+(t+u);a[h]=r,c[h]=o}}function Nb(i,e,t){let n=e,s=0,r=t,o=0;for(const[a,c]of i)n=Math.min(n,a),s=Math.max(s,a),r=Math.min(r,c),o=Math.max(o,c);return{minX:Math.max(0,n),maxX:Math.min(e-1,s),minY:Math.max(0,r),maxY:Math.min(t-1,o)}}function Ub(i,e){const{width:t,height:n,baseElevations:s,biomes:r}=i,{minX:o,maxX:a,minY:c,maxY:l}=Nb(e.polygon,t,n),u=kp[e.biome];for(let h=c;h<=l;h++)for(let d=o;d<=a;d++){if(!sr(d+.5,h+.5,e.polygon))continue;const f=h*t+d;s[f]=e.baseElevation,r[f]=u}}function Ob(i,e){for(const t of e)Ub(i,t)}function Fb(i,e){const t=e.get(i.from),n=e.get(i.to);if(!t||!n)return i;const s=Math.abs(t.gridPos.x-n.gridPos.x)+Math.abs(t.gridPos.y-n.gridPos.y),r=i.roadProfile==="R3_4L_MED"||i.roadProfile==="R4_6L_MED";return s<6&&r?{...i,roadProfile:"R2_4L",medianStyle:"none"}:i}function Bb(i,e){const t=i.roads.map(s=>Fb(s,e)),n=new Map;for(const s of i.anchors)n.set(s.id,{wBox:2,hBox:2});for(const s of t){const r=e.get(s.from),o=e.get(s.to);if(!r||!o)continue;const a=Fp[s.roadProfile],c=Math.abs(r.gridPos.x-o.gridPos.x)>=Math.abs(r.gridPos.y-o.gridPos.y),l=n.get(r.id),u=n.get(o.id);!l||!u||(c?(l.hBox=Math.max(l.hBox,a),u.hBox=Math.max(u.hBox,a)):(l.wBox=Math.max(l.wBox,a),u.wBox=Math.max(u.wBox,a)))}return{resolvedRoads:t,nodeBox:n}}function kb(i,e,t,n){const s=t.get(e.from),r=t.get(e.to);if(!s||!r)return;const{width:o,height:a,tiles:c,heights:l,sidewalkStyles:u,medianTiles:h,elevatedTiles:d,elevatedHeights:f,roadArrows:p}=i,_=Fp[e.roadProfile],g=xb[e.medianStyle],m=vd[e.sidewalkLeft],M=$c[e.sidewalkLeft],y=vd[e.sidewalkRight],x=$c[e.sidewalkRight],R=n.get(s.id),b=n.get(r.id);if(!R||!b)return;const A=Math.abs(s.gridPos.x-r.gridPos.x)>=Math.abs(s.gridPos.y-r.gridPos.y),P=Math.ceil(A?R.wBox/2:R.hBox/2),E=Math.ceil(A?b.wBox/2:b.hBox/2),C=s.gridPos.x===r.gridPos.x||s.gridPos.y===r.gridPos.y?[[s.gridPos.x,s.gridPos.y,r.gridPos.x,r.gridPos.y,P,E]]:[[s.gridPos.x,s.gridPos.y,r.gridPos.x,s.gridPos.y,P,1],[r.gridPos.x,s.gridPos.y,r.gridPos.x,r.gridPos.y,1,E]];for(const[F,O,z,X,k,Z]of C)Ab(o,a,F,O,z,X,_,g,m,M,y,x,k,Z,c,l,u,h,d,f,p)}function Hb(i,e,t,n){for(const s of e)kb(i,s,t,n)}function zb(i,e,t,n,s){const{width:r,height:o,tiles:a,heights:c,medianTiles:l,crosswalks:u,stopLines:h,roadArrows:d}=i,f=(_,g)=>g*r+_;for(let _=n;_<=s;_++)for(let g=e;g<=t;g++){const m=f(g,_);a[m]=ye.ROAD,c[m]=0,l[m]=0}const p=(_,g,m,M)=>{if(_<0||g<0||_>=r||g>=o)return;const y=f(_,g);a[y]===ye.ROAD&&(u[y]=1,((d[y]&m)!==0||M)&&(h[y]=1))};for(let _=e;_<=t;_++)p(_,n-1,kl,e===t),p(_,s+1,Fl,e===t);for(let _=n;_<=s;_++)p(e-1,_,Bl,n===s),p(t+1,_,Hl,n===s)}function Vb(i,e,t){const{width:n,height:s,tileSize:r}=i,o=[];for(const a of e){const c=t.get(a.id);if(!c)continue;const l=Math.max(1,a.gridPos.x-Math.floor(c.wBox/2)),u=Math.min(n-2,l+c.wBox-1),h=Math.max(1,a.gridPos.y-Math.floor(c.hBox/2)),d=Math.min(s-2,h+c.hBox-1);zb(i,l,u,h,d),a.hasTrafficLight&&o.push({id:`tl_${a.id}`,x:(l+u+1)*.5*r,y:(h+d+1)*.5*r,radius:Math.max(c.wBox,c.hBox)*r*.75+r,cycleSec:12,phaseOffsetSec:(a.gridPos.x+a.gridPos.y)%3*2})}return o}function Gb(i,e,t){const{width:n,tiles:s,baseElevations:r,slopeTiles:o,roadMask:a,roadArrows:c}=i,l=(_,g)=>g*n+_,u=l(e,t);if(s[u]!==ye.ROAD)return;const h=[[l(e,t-1),1,Fl,1],[l(e+1,t),2,Bl,2],[l(e,t+1),4,kl,3],[l(e-1,t),8,Hl,4]];let d=0,f=0;const p=r[u];for(const[_,g,m,M]of h)s[_]===ye.ROAD&&(d|=g,f|=m,o[u]===0&&r[_]>p&&(o[u]=M));a[u]=d,c[u]===0&&(c[u]=f)}function Wb(i){const{width:e,height:t}=i;for(let n=1;n<t-1;n++)for(let s=1;s<e-1;s++)Gb(i,s,n)}function Ed(i,e,t){let n=i,s=e;for(;n<s&&t(n);)n++;for(;s>n&&t(s);)s--;return[n,s]}function Xb(i,e,t,n,s){const r=Math.floor((t+n)/2),o=Math.floor((i+e)/2),[a,c]=Ed(i,e,f=>s(f,r)),[l,u]=Ed(t,n,f=>s(o,f)),h=c-a+1,d=u-l+1;return h<3||d<3?null:{x:a,y:l,w:h,h:d}}function Yb(i,e,t,n){if(i===e&&t>=1)return!0;const s=n.length>0?n[n.length-1].archetype:null,r=n.length>1?n[n.length-2].archetype:null;return i===s&&i===r}function qb(i,e,t,n,s,r,o,a){if(e)return e;const c=i[(t+n)%i.length];if(!Yb(c,s,r,a))return c;const l=a.length>0?a[a.length-1].archetype:null,u=h=>h!==s&&h!==o&&h!==l;return i.find(u)??i.find(h=>h!==l)??i[0]}function Kb(i,e,t,n,s,r,o,a,c,l,u){const{width:h,height:d,tiles:f,heights:p,sidewalkStyles:_,biomes:g,elevatedTiles:m,elevatedHeights:M}=i,y=Math.floor(e.y+e.h/2)*h+Math.floor(e.x+e.w/2),x=Pb[g[y]]??"shibuya_neon",R=`blk_${o}_${t}_${n}`,b=s.blocks[R],A=vb[b?.biome??x],P=qb(A,b?.archetype,t,n,a,c,l,u),E={id:R,biome:b?.biome??x,archetype:P,seed:b?.seed??r+t*31+n*97,heightBias:b?.heightBias??0,tileRect:e};return Cb(E,h,d,f,p,_,m,M),E}function $b(i,e,t,n,s){const{width:r,tiles:o,sidewalkStyles:a}=i,c=(f,p)=>{const _=p*r+f;return o[_]===ye.ROAD||a[_]>0},l=Array.from(new Set(e.map(f=>f.gridPos.x))).sort((f,p)=>f-p),u=Array.from(new Set(e.map(f=>f.gridPos.y))).sort((f,p)=>f-p),h=[],d=[];for(let f=0;f<u.length-1;f++){let p=null,_=0;for(let g=0;g<l.length-1;g++){const m=Xb(l[g]+1,l[g+1]-1,u[f]+1,u[f+1]-1,c);if(!m)continue;const M=Kb(i,m,g,f,t,n,s,p,_,d[g],h);h.push(M),_=M.archetype===p?_+1:1,p=M.archetype,d[g]=M.archetype}}return h}function Zb(i,e,t){const{width:n,height:s,tileSize:r,tiles:o,elevatedTiles:a,elevatedHeights:c}=i,l=e.type==="expressway_2l"?1:2,u=e.type==="railway_loop"&&e.isOuterBoundary,h=e.waypoints;for(let d=0;d<h.length;d++){const[f,p]=h[d];u&&t.push({x:(f+.5)*r,y:(p+.5)*r});const _=d+1;if(_>=h.length&&!u)continue;const[g,m]=h[_%h.length];wb(n,s,f,p,g,m,l,2+e.elevationOffset,a,c,!!u,o)}}function jb(i,e){const t=[];for(const n of e)Zb(i,n,t);return t}function Jb(i,e){const{width:t,height:n,tiles:s,heights:r,baseElevations:o,elevatedTiles:a,medianTiles:c}=i;if(e.x<0||e.y<0||e.x>=t||e.y>=n)return;const l=e.y*t+e.x;e.tile!==void 0&&(s[l]=e.tile),e.height!==void 0&&(r[l]=e.height),e.baseElevation!==void 0&&(o[l]=e.baseElevation),e.elevatedTile!==void 0&&(a[l]=e.elevatedTile),e.medianTile!==void 0&&(c[l]=e.medianTile)}function Qb(i,e){for(const t of e.patches)Jb(i,t)}function eA(i){const e=i%6;return e===1?"armor":e===3?"health":"powerup"}function tA(i,e,t,n){const s=(e+.5)*n,r=(t+.5)*n;if(i%2===0)return{id:`pk_${i}`,x:s,y:r,kind:"weapon",weaponId:Sd[i/2%Sd.length]};const o=eA(i);return{id:`pk_${i}`,x:s,y:r,kind:o,powerupType:o==="powerup"?"invuln":void 0}}function nA(i,e,t,n,s){const{width:r,height:o,tileSize:a,tiles:c}=i;if(e<1||t<1||e>=r-1||t>=o-1)return!1;const l=t*r+e;if(n.has(l))return!1;const u=c[l];return u!==ye.SIDEWALK&&u!==ye.PARK?!1:(n.add(l),s.push(tA(s.length,e,t,a)),!0)}function iA(i,e,t,n,s,r){const{width:o,height:a}=i,c=Math.min(o-2,e.tileRect.x+e.tileRect.w),l=Math.min(a-2,e.tileRect.y+e.tileRect.h),u=Math.min(o-2,e.tileRect.x+Math.floor(e.tileRect.w*.5)),h=Math.min(a-2,e.tileRect.y+Math.floor(e.tileRect.h*.5)),d=[[c,l],[c,n],[t,l],[u,n],[u,l],[t,h],[c,h]];let f=0;for(const[p,_]of d)if(nA(i,p,_,s,r)&&(f+=1,f>=4))break}function sA(i,e,t){const{width:n,height:s,tileSize:r,tiles:o,heights:a}=i,c=(g,m)=>m*n+g,l=(g,m,M)=>{const y=Math.max(2,Math.min(n-4,g)),x=Math.max(2,Math.min(s-4,m));for(let R=0;R<2;R++)for(let b=0;b<2;b++){const A=c(y+b,x+R);o[A]!==ye.ROAD&&(o[A]=M,a[A]=0)}return{x:(y+1)*r,y:(x+1)*r}},u=[l(Math.min(n-6,18),Math.min(s-6,18),ye.PAINT_SHOP)],h=[l(Math.min(n-6,38),Math.min(s-6,18),ye.CRUSHER)],d=[],f=[],p=new Set;for(const g of e){const m=Math.max(1,g.tileRect.x-1),M=Math.max(1,g.tileRect.y-1),y=o[c(m,M)];(y===ye.SIDEWALK||y===ye.PARK)&&(d.push({x:(m+.5)*r,y:(M+.5)*r}),p.add(c(m,M))),iA(i,g,m,M,p,f)}const _=rA(i,t);return oA(i,d),{paintShops:u,crushers:h,spawnPoints:d,vehicleSpawns:_,pickupSpawns:f}}function rA(i,e){const{width:t,height:n,tileSize:s,tiles:r,medianTiles:o}=i,a=[];for(let c=4;c<n-4;c+=7)for(let l=4;l<t-4;l+=7){const u=c*t+l;r[u]!==ye.ROAD||o[u]!==0||a.push({x:(l+.5)*s,y:(c+.5)*s,angle:e()<.5?0:Math.PI/2})}return a}function oA(i,e){if(e.length>=6)return;const{width:t,height:n,tileSize:s,tiles:r}=i;for(let o=2;o<n-2&&e.length<6;o+=4)for(let a=2;a<t-2&&e.length<6;a+=4){const c=r[o*t+a];(c===ye.SIDEWALK||c===ye.PARK||c===ye.ROAD)&&e.push({x:(a+.5)*s,y:(o+.5)*s})}}function aA(i,e,t){const{width:n,height:s,tunnelBlockers:r}=i;for(let o=-1;o<=1;o++)for(let a=-1;a<=1;a++){const c=e+a,l=t+o;c>=0&&l>=0&&c<n&&l<s&&(r[l*n+c]=1)}}function cA(i,e,t){if(!e||t.length<4)return[];const{width:n,height:s,tileSize:r}=i,o=n*r,a=3,c=[[a,a],[n-1-a,a],[n-1-a,s-1-a],[a,s-1-a]];for(const[d,f]of c)aA(i,d,f);const l=(a+.5)*r,u=(s-a-.5)*r,h=o*.5;return[{id:"station_north",name:"池袋駅",entry:{x:h-36,y:l-6,w:20,h:12},stop:{x:h-4,y:l-6,w:8,h:12},platform:{x:h-12,y:l-8,w:24,h:16},exit:{x:h+16,y:l-6,w:20,h:12}},{id:"station_south",name:"品川駅",entry:{x:h+16,y:u-6,w:20,h:12},stop:{x:h-4,y:u-6,w:8,h:12},platform:{x:h-12,y:u-8,w:24,h:16},exit:{x:h-36,y:u-6,w:20,h:12}}]}function lA(i,e={blocks:{}},t={patches:[]},n){const s=ri.find(ke=>ke.id===n)??ri[0],r=n??s.id,o=i.gridSize.width,a=i.gridSize.height,c=i.chunkSize||16,l=i.tileMeters||4,u=Hp(s.seed),h=o*a,d={width:o,height:a,tileSize:l,tiles:new Uint8Array(h),heights:new Uint8Array(h),baseElevations:new Uint8Array(h),slopeTiles:new Uint8Array(h),elevatedTiles:new Uint8Array(h),elevatedHeights:new Uint8Array(h),medianTiles:new Uint8Array(h),sidewalkStyles:new Uint8Array(h),biomes:new Uint8Array(h),crosswalks:new Uint8Array(h),roadMask:new Uint8Array(h),roadArrows:new Uint8Array(h),stopLines:new Uint8Array(h),tunnelBlockers:new Uint8Array(h)};Ib(d,i.anchors),Ob(d,i.zones);const f=new Map;for(const ke of i.anchors)f.set(ke.id,ke);const{resolvedRoads:p,nodeBox:_}=Bb(i,f);Hb(d,p,f,_);const g=Vb(d,i.anchors,_);Wb(d);const m=$b(d,i.anchors,e,s.seed,r),M=jb(d,i.elevatedNetworks);Qb(d,t);const{paintShops:y,crushers:x,spawnPoints:R,vehicleSpawns:b,pickupSpawns:A}=sA(d,m,u),P=o*l,E=a*l,v=P/2,C=E/2,F=[{id:"zone_nw",name:"商業・繁華街北西",rect:{x:0,y:0,w:v,h:C},car_density:650,good_car_ratio:350,bad_car_ratio:400,police_car_ratio:100,hansya_car_ratio:100,carthief_ratio:50,ped_density:600,mugger_ratio:50,side_by_side_walker_ratio:20,hansya_char_ratio:100,police_ped_ratio:80,hansyaId:"hansya_alpha"},{id:"zone_ne",name:"オフィス・高級街北東",rect:{x:v,y:0,w:v,h:C},car_density:700,good_car_ratio:500,bad_car_ratio:300,police_car_ratio:120,hansya_car_ratio:30,carthief_ratio:50,ped_density:500,mugger_ratio:30,side_by_side_walker_ratio:30,hansya_char_ratio:50,police_ped_ratio:120},{id:"zone_sw",name:"下町・工業南西",rect:{x:0,y:C,w:v,h:C},car_density:550,good_car_ratio:150,bad_car_ratio:550,police_car_ratio:60,hansya_car_ratio:160,carthief_ratio:80,ped_density:550,mugger_ratio:100,side_by_side_walker_ratio:20,hansya_char_ratio:180,police_ped_ratio:50,hansyaId:"hansya_beta"},{id:"zone_se",name:"歓楽・湾岸南東",rect:{x:v,y:C,w:v,h:C},car_density:600,good_car_ratio:300,bad_car_ratio:400,police_car_ratio:80,hansya_car_ratio:140,carthief_ratio:80,ped_density:650,mugger_ratio:80,side_by_side_walker_ratio:40,hansya_char_ratio:140,police_ped_ratio:60,hansyaId:"hansya_gamma"}],O=[{id:"fac_police_1",kind:"police_station",x:P*.25,y:E*.25,radius:40},{id:"fac_fire_1",kind:"fire_station",x:P*.75,y:E*.25,radius:40},{id:"fac_hospital_1",kind:"hospital",x:P*.25,y:E*.75,radius:40},{id:"fac_church_1",kind:"church",x:P*.5,y:E*.5,radius:24}];for(let ke=0;ke<Math.min(4,g.length);ke++){const ze=g[ke];O.push({id:`fac_bus_${ke}`,kind:"bus_stop",x:ze.x+l*2,y:ze.y,radius:24})}const z=[{id:"hansya_alpha",name:"ザイバツ・コーポレーション",rect:{x:0,y:0,w:v,h:C},colorHex:9647082,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"smg",hate:"rocket"}},{id:"hansya_beta",name:"ヤクザ・シンジケート",rect:{x:0,y:C,w:v,h:C},colorHex:2450411,hostileHansyaIds:["hansya_alpha","hansya_gamma"],weapons:{basic:"pistol",angry:"shotgun",hate:"flamethrower"}},{id:"hansya_gamma",name:"ルーニー・反社勢",rect:{x:v,y:C,w:v,h:C},colorHex:1483594,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"dual_pistol",hate:"molotov"}}],X=cA(d,s.hasCircularTrain,M),k={};for(const ke of Bp)k[ke]={...Mb[ke],...i.biomeSpawns?.[ke]??{}};const{tiles:Z,heights:G,baseElevations:te,slopeTiles:le,elevatedTiles:_e,elevatedHeights:Le,medianTiles:Ve,sidewalkStyles:Y,biomes:Q,crosswalks:fe,roadMask:ie,roadArrows:Ee,stopLines:Pe,tunnelBlockers:Be}=d;return{id:r,width:o,height:a,chunkSize:c,tileSize:l,tiles:Z,heights:G,baseElevations:te,slopeTiles:le,elevatedTiles:_e,elevatedHeights:Le,medianTiles:Ve,sidewalkStyles:Y,biomes:Q,crosswalks:fe,roadMask:ie,roadArrows:Ee,stopLines:Pe,tunnelBlockers:Be,blocks:m,topology:i,blockOverrides:e,manualPatches:t,spawnPoints:R,vehicleSpawns:b,pickupSpawns:A,paintShops:y,crushers:x,trainLoopWaypoints:M,mapZones:F,biomeSpawns:k,facilityZones:O,trafficLightZones:g,hansyaZones:z,trainStations:X}}class ZR{maxCachedRegions;regionLru=new Map;summaries=new Map;playerCx=0;playerCy=0;tickCounter=0;constructor(e){if(e.maxCachedRegions<1)throw new Error("RegionStreamManager: maxCachedRegions must be >= 1");this.maxCachedRegions=e.maxCachedRegions}updatePlayerPosition(e,t){this.playerCx=Math.floor(e/pt),this.playerCy=Math.floor(t/pt),this.tickCounter++;for(let n=-2;n<=2;n++)for(let s=-2;s<=2;s++){const r=this.playerCx+s,o=this.playerCy+n;if(r<0||o<0)continue;const a=Math.floor(r/Lh),c=Math.floor(o/Lh);this.touchRegion(`${a}_${c}`)}}touchRegion(e){for(this.regionLru.has(e)&&this.regionLru.delete(e),this.regionLru.set(e,this.tickCounter);this.regionLru.size>this.maxCachedRegions;){const t=this.regionLru.keys().next().value;t!==void 0&&this.regionLru.delete(t)}}getChunkRingState(e,t){const n=Math.abs(e-this.playerCx),s=Math.abs(t-this.playerCy);return n<=1&&s<=1?"active":n<=2&&s<=2?"visual":"summary_only"}getLoadedRegionKeys(){return Array.from(this.regionLru.keys())}setChunkSummary(e){this.summaries.set(`${e.cx}_${e.cy}`,e)}getChunkSummary(e,t){return this.summaries.get(`${e}_${t}`)}evaluateDelayedEvents(e,t,n){const s=this.summaries.get(`${e}_${t}`);if(!s)throw new Error(`ChunkSummary not found for (${e}, ${t})`);const r=Math.max(0,n-s.lastUpdatedTick);return s.lastUpdatedTick=n,{elapsedTicks:r,congestionFactor:s.congestionFactor}}}function jR(i,e){if(typeof BroadcastChannel>"u")throw new Error("BroadcastChannel is not available in this environment");const t=new BroadcastChannel(i);return t.onmessage=n=>{const s=n.data;s?.type==="MAP_PREVIEW_UPDATE"&&s.project&&e({project:s.project,focusCx:s.focusCx??0,focusCy:s.focusCy??0})},()=>{t.close()}}const uA={lamp:"light-square",vending:"vending_machine",paint_shop:"paint_shop_gate",crusher:"car_crusher_unit"};function hA(i,e,t,n){return e.heightMode==="manual"||!t||i.precomputed?.objectZPrebaked?e.z:(n??Ft(i)).meshHeightAt(e.x,e.y)}function dA(i,e,t,n){const s=[],r=i.terrainCells.length>0;for(const o of Pp(i)){const a=hA(i,o,r,n);if(o.kind.startsWith("pickup")){s.push({id:o.id,kind:o.kind,x:o.x,y:o.y,z:a});continue}const c=o.kind==="other_asset"?o.assetId:uA[o.kind],l=c?e.items[c]:void 0;l?.modelPath&&t.push({assetId:l.assetId,modelPath:l.modelPath,x:o.x,y:o.y,z:a,rotationRad:o.rotationRad??0,scale:l.scaleFactor??1})}return s}function fA(i,e){const t=[],{chunksX:n,chunksY:s}=i.spec;for(let r=0;r<s;r++)for(let o=0;o<n;o++)t.push(rp(i,o,r,e));return t}function pA(i,e){const t=i.terrainCells.length>0?Ft(i):void 0,n=fA(i,t),s=fp(i.nodes,i.edges,i.terrainCells,i.spec.chunksX,t),r=[];for(const c of s.layer4PropPlacements){const l=e.items[c.assetId];l?.modelPath&&r.push({assetId:l.assetId,modelPath:l.modelPath,x:c.x,y:c.y,z:c.z,rotationRad:c.angle,scale:l.scaleFactor??1})}const o=Ul(i),a=dA(i,e,r,t);return{terrainVertices:n,roadVertices:s.layer1RoadVertices,sidewalkVertices:s.layer1SidewalkVertices,lineVertices:s.layer2LineVertices,decalVertices:s.layer3DecalVertices,railSleeperVertices:s.railSleeperVertices,railTrackVertices:s.railTrackVertices,viaductPillarCapVertices:s.viaductPillarCapVertices,viaductStructureVertices:s.viaductStructureVertices,crosswalkDecals:s.layer3DecalPlacements,pickupMarkers:a,modelInstances:r,proceduralEnv:o}}const Fo=new Map;function JR(i,e){Fo.set(i,e)}function QR(i){return Fo.get(i)}async function eC(i){const e=Fo.get(i);if(e)return e;if(typeof fetch>"u")throw new Error(`loadV3MapProject: fetch is unavailable for ${i}`);const t=await fetch(`./maps/v3/${i}.json`);if(!t.ok)throw new Error(`Failed to load v3 map ${i}: HTTP ${t.status}`);const n=await t.json();return Fo.set(i,n),n}const Td="_wp_";function mA(i){const e=new Map;for(const n of i){const s=n.id.lastIndexOf(Td);if(s<=0)continue;const r=n.id.slice(0,s),o=e.get(r)??[];o.push({index:Number(n.id.slice(s+Td.length)),node:n}),e.set(r,o)}const t=new Map;for(const[n,s]of e)t.set(n,s.sort((r,o)=>r.index-o.index).map(r=>r.node));return t}function gA(i,e){const t=new Set(i.edges.filter(s=>s.kind==="rail").flatMap(s=>[s.from,s.to])),n=[];for(const[s,r]of mA(i.nodes)){if(r.length<2)continue;const o=r.some(l=>t.has(l.id)),a=o&&s.endsWith("_loop");let c="expressway_2l";o&&(c=a?"railway_loop":"railway_line"),n.push({id:s,type:c,elevationOffset:Math.max(1,Math.round(r[0].z/zl)),isOuterBoundary:a,waypoints:r.map(l=>[Math.round(l.x/e),Math.round(l.y/e)])})}return n}function zp(i,e,t){return{x:Math.max(1,Math.min(i.width-2,Math.round(e/i.ts))),y:Math.max(1,Math.min(i.height-2,Math.round(t/i.ts)))}}function _A(i,e){return i.nodes.filter(t=>!t.id.includes("_wp_")).map(t=>{const n=Ft(i).evaluate(t.x,t.y),s=Math.max(0,Math.min(2,Math.round((t.z||n.z)/zl)));return{id:t.id,name:t.id,gridPos:zp(e,t.x,t.y),elevation:s,biome:"shibuya_neon",hasTrafficLight:!!t.hasTrafficLight}})}function Zc(i,e,t,n,s){return{id:e,from:t,to:n,roadProfile:i.roadProfile,medianStyle:i.medianStyle,sidewalkLeft:i.sidewalkLeft,sidewalkRight:i.sidewalkRight,elevation:1,trafficDensity:.7,routingStyle:s}}function xA(i,e,t,n,s){return{id:e,name:e,gridPos:zp(i,t,n),elevation:s.elevation,biome:s.biome,hasTrafficLight:!1}}function MA(i,e,t,n,s){const r=Vo(e,t,n),o=Math.min(8,Math.max(2,r.length-1));let a=e.from;for(let c=1;c<o;c++){const l=Math.floor(c*(r.length-1)/o),[u,h]=r[l],d=`${e.id}_cp_${c}`;i.anchors.push(xA(i.g,d,u,h,s)),i.roads.push(Zc(e,`${e.id}_seg_${c-1}`,a,d,"diagonal_allowed")),a=d}i.roads.push(Zc(e,`${e.id}_seg_last`,a,e.to,"diagonal_allowed"))}function vA(i,e,t,n){if(e.elevationMode!=="custom"||i.terrainCells.length===0)return!1;const s=Ft(i).evaluate((t.x+n.x)*.5,(t.y+n.y)*.5).z;return(e.customHeightMeters??0)-s<=-2}function yA(i,e){const t=new Map(e.anchors.map(s=>[s.id,s])),n=new Map(i.nodes.map(s=>[s.id,s]));for(const s of i.edges){const r=SA(i,s,t,n);r&&EA(e,s,r)}}function SA(i,e,t,n){if(e.elevationMode==="viaduct")return null;const s=t.get(e.from),r=n.get(e.from),o=n.get(e.to);return!s||!t.get(e.to)||!r||!o||vA(i,e,r,o)?null:{fromAnchor:s,a:r,b:o}}function EA(i,e,t){e.controlPoints.length>0?MA(i,e,t.a,t.b,t.fromAnchor):i.roads.push(Zc(e,e.id,e.from,e.to,"diagonal_allowed"))}function TA(i,e,t){if(e.terrainCells.length!==0)for(let n=0;n<i.height;n++)for(let s=0;s<i.width;s++){const r=Ft(e).evaluate((s+.5)*t,(n+.5)*t).z;i.baseElevations[n*i.width+s]=Math.max(0,Math.min(255,Math.round(r/zl)))}}function Vl(i){let e=1/0,t=-1/0,n=1/0,s=-1/0;for(const[r,o]of i)r<e&&(e=r),r>t&&(t=r),o<n&&(n=o),o>s&&(s=o);return{minX:e,maxX:t,minY:n,maxY:s}}function bA(i){let e=0,t=0;for(const[n,s]of i)e+=n,t+=s;return{cx:e/i.length,cy:t/i.length}}function Vp(i,e,t,n){const s=Math.max(0,Math.floor(e.minX/t)),r=Math.max(0,Math.floor(e.minY/t)),o=Math.min(i.width-1,Math.floor(e.maxX/t)),a=Math.min(i.height-1,Math.floor(e.maxY/t));for(let c=r;c<=a;c++)for(let l=s;l<=o;l++)n(l,c)}function AA(i,e,t){const n=Vl(e);Vp(i,n,t,(s,r)=>{const o=s*t,a=o+t,c=r*t,l=c+t;sr(o,c,e)&&sr(a,c,e)&&sr(a,l,e)&&sr(o,l,e)&&Gl(i,r*i.width+s)})}function Gp(i){if(i.footprintPolygon&&i.footprintPolygon.length>=3)return i.footprintPolygon;if(i.footprintShape==="rounded_barrel")return Mp(i.x,i.y,i.w,i.d)}function wA(i){const e=i.layers.reduce((n,s)=>Math.max(n,s.zBottom+s.height),i.baseZ)+i.roofHeight,t=Gp(i);return t?[{...Vl(t),topZ:e,polygon:t}]:i.collisionParts.map(n=>({minX:n.x-n.w*.5,maxX:n.x+n.w*.5,minY:n.y-n.d*.5,maxY:n.y+n.d*.5,topZ:e}))}function Xa(i,e,t,n,s=!1){const r=Math.max(0,Math.min(i.width-1,Math.floor(e/n))),a=Math.max(0,Math.min(i.height-1,Math.floor(t/n)))*i.width+r;if(s&&i.tiles[a]===ye.RAIL){i.tiles[a]=ye.BUILDING;return}Gl(i,a)}function RA(i,e,t){for(let r=0;r<i.tiles.length;r++)i.tiles[r]===ye.BUILDING&&(i.tiles[r]=ye.PARK);const{buildings:n,waterPads:s}=Ul(e,{includeVisualDetails:!1});for(const r of s)Ad(i,r.x,r.y,r.w,r.d,t,ye.WATER);i.buildingBoxes=n.flatMap(r=>wA(r));for(const r of n){const o=Gp(r);if(o){AA(i,o,t);const{cx:c,cy:l}=bA(o);Xa(i,c,l,t);const u=Vl(o);Xa(i,(u.minX+u.maxX)*.5,(u.minY+u.maxY)*.5,t);continue}const a=r.kind==="station_complex";for(const c of r.collisionParts)Ad(i,c.x,c.y,c.w,c.d,t,ye.BUILDING),Xa(i,c.x,c.y,t,a)}}function CA(i,e,t){if(t===ye.BUILDING){Gl(i,e);return}(i.tiles[e]===ye.SIDEWALK||i.tiles[e]===ye.PARK)&&(i.tiles[e]=t)}function bd(i,e,t,n,s){const r=i*e;if(s)return r>=t&&r+e<=n;const o=r+e*.5;return o>=t&&o<=n}function Ad(i,e,t,n,s,r,o){const a=e-n*.5,c=e+n*.5,l=t-s*.5,u=t+s*.5,h=o===ye.BUILDING;Vp(i,{minX:a,maxX:c,minY:l,maxY:u},r,(d,f)=>{bd(f,r,l,u,h)&&bd(d,r,a,c,h)&&CA(i,f*i.width+d,o)})}const PA=new Set([ye.SIDEWALK,ye.PARK,ye.ROAD]);function Gl(i,e){PA.has(i.tiles[e])&&(i.tiles[e]===ye.ROAD&&(i.roadArrows[e]=0,i.stopLines[e]=0,i.crosswalks[e]=0,i.roadMask[e]=0),i.tiles[e]=ye.BUILDING,i.heights[e]=Math.max(2,i.heights[e]))}function IA(i,e,t){i.pickupSpawns=[],i.trafficLightZones=[],i.paintShops=[],i.crushers=[];for(let n=0;n<i.tiles.length;n++)(i.tiles[n]===ye.PAINT_SHOP||i.tiles[n]===ye.CRUSHER)&&(i.tiles[n]=ye.PARK);for(const n of e.objects??[]){const s=Math.max(0,Math.min(i.width-1,Math.floor(n.x/t))),o=Math.max(0,Math.min(i.height-1,Math.floor(n.y/t)))*i.width+s;switch(n.kind){case"pickup_weapon":i.pickupSpawns.push({id:n.id,x:n.x,y:n.y,kind:"weapon",weaponId:n.weaponId??"pistol"});break;case"pickup_health":i.pickupSpawns.push({id:n.id,x:n.x,y:n.y,kind:"health"});break;case"pickup_armor":i.pickupSpawns.push({id:n.id,x:n.x,y:n.y,kind:"armor"});break;case"pickup_powerup":i.pickupSpawns.push({id:n.id,x:n.x,y:n.y,kind:"powerup",powerupType:"invuln"});break;case"paint_shop":i.paintShops.push({x:n.x,y:n.y}),i.tiles[o]=ye.PAINT_SHOP;break;case"crusher":i.crushers.push({x:n.x,y:n.y}),i.tiles[o]=ye.CRUSHER;break}}LA(i,e)}function LA(i,e){const t=YS(e.nodes,e.edges);for(const n of t)i.trafficLightZones.push({id:`tl_${n.nodeId}`,x:n.x,y:n.y,radius:n.radius,cycleSec:n.isScramble?15:12,phaseOffsetSec:n.phaseOffsetSec,...n.isScramble?{isScramble:!0}:{}});for(const n of e.nodes)n.override==="scramble"&&(i.trafficLightZones.some(s=>Math.hypot(s.x-n.x,s.y-n.y)<=24)||i.trafficLightZones.push({id:`tl_scramble_${n.id}`,x:n.x,y:n.y,radius:24,cycleSec:15,phaseOffsetSec:0,isScramble:!0}))}function DA(i,e,t,n){if(!i)return!1;for(const s of i)if(e+n>s.minX&&e-n<s.maxX&&t+n>s.minY&&t-n<s.maxY)return!0;return!1}function Wl(i,e,t){if(e<1||t<1||e>=i.width-1||t>=i.height-1)return!1;const n=(e+.5)*i.tileSize,s=(t+.5)*i.tileSize,r=i.playableBounds;if(r?.hasBorder&&(n<r.minX+10||n>r.maxX-10||s<r.minY+10||s>r.maxY-10))return!1;for(let o=-1;o<=1;o++)for(let a=-1;a<=1;a++){const c=i.tiles[(t+o)*i.width+(e+a)];if(c===ye.BUILDING||c===ye.WATER)return!1}return!DA(i.buildingBoxes,n,s,.8)}function NA(i,e,t){i.spawnPoints=i.spawnPoints.filter(n=>Wl(i,Math.floor(n.x/t),Math.floor(n.y/t))),i.spawnPoints.length<6&&UA(i,e,t),i.spawnPoints.length<8&&BA(i,t)}function UA(i,e,t){for(const n of e.nodes){const s=Math.floor(n.x/t),r=Math.floor(n.y/t);Wl(i,s,r)&&i.spawnPoints.push({x:(s+.5)*t,y:(r+.5)*t})}}function OA(i,e){let t=1/0;for(const n of e)t=Math.min(t,Math.hypot(i.x-n.x,i.y-n.y));return t}function FA(i,e){const t=[];for(let n=2;n<i.height-2;n+=4)for(let s=2;s<i.width-2;s+=4)Wl(i,s,n)&&t.push({x:(s+.5)*e,y:(n+.5)*e});return t}function BA(i,e){const t=FA(i,e);for(;i.spawnPoints.length<8&&t.length>0;){let n=0,s=-1;for(let o=0;o<t.length;o++){const a=OA(t[o],i.spawnPoints);a>s&&(s=a,n=o)}const[r]=t.splice(n,1);i.spawnPoints.push(r)}}function wd(i){const e={};for(const t of i.spec.biomes){const n={civilian:Math.max(0,Math.round(t.civilianCount??0)),cop:Math.max(0,Math.round(t.policePedCount??0)),car_thief:Math.max(0,Math.round(t.carthiefCount??0)),mugger:Math.max(0,Math.round(t.muggerCount??0)),side_by_side_walker:Math.max(0,Math.round(t.sideBySideWalkerCount??0)),hansya_member:Math.max(0,Math.round(t.hansyaCharCount??0))},s=n.civilian+n.cop+n.car_thief+n.mugger+n.side_by_side_walker+n.hansya_member,r={good_car:Math.max(0,Math.round(t.goodCarCount??0)),bad_car:Math.max(0,Math.round(t.badCarCount??0)),police:Math.max(0,Math.round(t.policeCarCount??0)),hansya_car:Math.max(0,Math.round(t.hansyaCarCount??0))},o=r.good_car+r.bad_car+r.police+r.hansya_car;e[t.id]={car_density:o>0?600:0,ped_density:s>0?600:0,car_multiplier:t.carMultiplier??1,car_counts:r,ped_counts:n,good_car_ratio:t.goodCarRatio,bad_car_ratio:t.badCarRatio,police_car_ratio:t.policeCarRatio,hansya_car_ratio:t.hansyaCarRatio}}return e}function kA(i){const e=[...Bp],t=new Map(e.map((n,s)=>[n,s]));for(const n of i.spec.biomes)t.has(n.id)||(t.set(n.id,e.length),e.push(n.id));return{biomeIds:e,idxOf:t}}function HA(i,e,t){const{biomeIds:n,idxOf:s}=kA(e);i.biomeIds=n;const r=e.chunkBiomes;if(r)for(let o=0;o<i.height;o++){const a=Math.floor(o*t/pt);for(let c=0;c<i.width;c++){const l=Math.floor(c*t/pt),u=r[`${l},${a}`],h=u!==void 0?s.get(u):void 0;h!==void 0&&(i.biomes[o*i.width+c]=h)}}}function tC(i,e){const t=_b,n={ts:t,width:Math.max(32,Math.round(i.spec.chunksX*pt/t)),height:Math.max(32,Math.round(i.spec.chunksY*pt/t))},s={g:n,anchors:_A(i,n),roads:[]};yA(i,s);const r=i.zoningAreas.map(l=>({id:l.id,biome:l.biome||"shibuya_neon",baseElevation:1,polygon:l.polygon.map(([u,h])=>[Math.round(u/t),Math.round(h/t)])})),o={version:"2.0",gridSize:{width:n.width,height:n.height},chunkSize:16,tileMeters:t,anchors:s.anchors,roads:s.roads,elevatedNetworks:gA(i,t),zones:r,biomeSpawns:wd(i)},a=lA(o,{blocks:{}},{patches:[]},e),c=Hf(i.spec.chunksX,i.spec.chunksY,!!i.spec.hasBorderPadding);if(a.playableBounds=c,c.hasBorder){const l=c.maxX-c.minX,u=c.maxY-c.minY;for(const h of a.facilityZones)h.kind==="police_station"?(h.x=c.minX+l*.25,h.y=c.minY+u*.25):h.kind==="fire_station"?(h.x=c.minX+l*.75,h.y=c.minY+u*.25):h.kind==="hospital"&&(h.x=c.minX+l*.25,h.y=c.minY+u*.75)}return TA(a,i,t),a.biomeSpawns=wd(i),HA(a,i,t),RA(a,i,t),IA(a,i,t),NA(a,i,t),a}const zA=.04,Wp=.07,VA=.35,Rd=.25,GA=`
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
`,WA=`
attribute vec2 aCell;
attribute float aMask;
attribute vec3 aLandColor;
attribute float aShoreKind;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
`,XA=`#include <begin_vertex>
vCell = aCell;
vMask = aMask;
vLandColor = aLandColor;
vShoreKind = aShoreKind;
vWaterXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
`,YA=`
uniform float uWaterTime;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
${GA}
`,qA=`#include <color_fragment>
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
`,KA=`#include <color_fragment>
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
`;function Cd(i,e,t,n){i.onBeforeCompile=s=>{s.uniforms.uWaterTime=t??{value:0},s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
${WA}`).replace("#include <begin_vertex>",XA),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
${YA}`).replace("#include <color_fragment>",e).replace("#include <emissivemap_fragment>",n==="dual-grid-water"?`#include <emissivemap_fragment>
totalEmissiveRadiance += waterGlint;`:"#include <emissivemap_fragment>")},i.customProgramCacheKey=()=>n}function Pd(i,e){const t=i.length,n=new Float32Array(t*12),s=new Float32Array(t*12),r=new Float32Array(t*8),o=new Float32Array(t*4),a=new Float32Array(t*12),c=new Float32Array(t*4),l=[],u=[[-1,-1],[1,-1],[-1,1],[1,1]],h=new ve;i.forEach((f,p)=>{const _=f.size*.5;h.setHex(f.landColorHex),u.forEach(([m,M],y)=>{const x=p*4+y;n.set([f.cx+m*_,f.zCorners[y]+e,f.cy+M*_],x*3),s.set([0,1,0],x*3),r.set([m,M],x*2),o[x]=f.mask,a.set([h.r,h.g,h.b],x*3),c[x]=f.mode==="plaza_wall"?1:0});const g=p*4;l.push(g,g+2,g+3,g,g+3,g+1)});const d=new xt;return d.setAttribute("position",new ct(n,3)),d.setAttribute("normal",new ct(s,3)),d.setAttribute("aCell",new ct(r,2)),d.setAttribute("aMask",new ct(o,1)),d.setAttribute("aLandColor",new ct(a,3)),d.setAttribute("aShoreKind",new ct(c,1)),d.setIndex(l),d.computeBoundingSphere(),d}function $A(i){const e=[];for(const t of i){if(t.mode!=="plaza_wall"||t.mask===15)continue;const n=t.size*.5,s=(t.zCorners[0]+t.zCorners[1]+t.zCorners[2]+t.zCorners[3])/4+Wp;for(const r of dE(t.mask))e.push({x0:t.cx+r.x0*n,y0:t.cy+r.y0*n,x1:t.cx+r.x1*n,y1:t.cy+r.y1*n,zBottom:s-.04,zTop:s+VA,batterX:r.nx*Rd,batterY:r.ny*Rd})}return e}function ZA(i,e,t,n){if(i.length===0)return{bedMesh:null,waterMesh:null,wallMesh:null};const s=new jt({side:rt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1});Cd(s,qA,n,"dual-grid-bed");const r=new jt({side:rt,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});Cd(r,KA,n,"dual-grid-water");const o=new lt(Pd(i,zA),s),a=new lt(Pd(i,Wp),r);a.renderOrder=1;const c=$A(i),l=c.length>0?Op(c,e,t):null;return{bedMesh:o,waterMesh:a,wallMesh:l}}function jA(i,e){const t=new Uint8Array(i*i*4);for(let s=0;s<i;s++)for(let r=0;r<i;r++){const o=Math.hypot((r+.5)/i-.5,(s+.5)/i-.5)*2;t.set([255,255,255,Math.round(Math.max(0,Math.min(1,e(o)))*255)],(s*i+r)*4)}const n=new pl(t,i,i);return n.needsUpdate=!0,n}const JA=.3,Xp=2;function Yp(){return{color:1976635,transparent:!0,opacity:JA,depthWrite:!1,side:rt,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,stencilWrite:!0,stencilRef:1,stencilFunc:Vm,stencilZPass:zm}}let Id=null,uo=null;function QA(){return Id??=new Yt(Yp()),Id}function ew(){if(uo)return uo;const i=jA(16,e=>e<1?1:0);return uo=new Yt({...Yp(),map:i,alphaTest:.5}),uo}function qp(i){if(i.length===0)return null;const e=new xt;e.setAttribute("position",new ct(i,3)),e.computeBoundingSphere();const t=new lt(e,QA());return t.renderOrder=Xp,t}function Kp(i,e){const t=[];for(const n of i){const s=Uf(n.polygon,n.height);if(s.length<3)continue;const r=s.map(([o,a])=>e(o,a)+Sl);for(let o=1;o+1<s.length;o++)t.push(s[0][0],r[0],s[0][1]),t.push(s[o][0],r[o],s[o][1]),t.push(s[o+1][0],r[o+1],s[o+1][1])}return qp(new Float32Array(t))}function tw(i,e,t,n=Number.POSITIVE_INFINITY){const s=Ol(i,n);if(s.length===0)return null;const r=new Cs(1,1);r.rotateX(-Math.PI/2);const o=new zo(r,ew(),s.length),a=new st;return s.forEach((c,l)=>{const u=t*(c.scaleY??c.scale)*_r,h=e*c.scale*.9;a.position.set(c.x+_n.x*u,c.z+Sl,c.y+_n.y*u),a.scale.set(h,1,h),a.updateMatrix(),o.setMatrixAt(l,a.matrix)}),o.instanceMatrix.needsUpdate=!0,o.computeBoundingSphere(),o.renderOrder=Xp,o}let ho=null;const nw=new ly,Xl=new If,Ld=new Map;let Ya=null,qa=null,Qs=null;function Yl(i){return i.magFilter=wt,i.minFilter=wt,i.colorSpace=At,i}function iw(){return Ya||(Ya=(async()=>{try{if(typeof fetch>"u")return{meta:null,tex:null};const i=await fetch("./assets/buildings/building_atlas_meta.json");if(!i.ok)return{meta:null,tex:null};const e=await i.json(),t=Yl(Xl.load("./assets/buildings/building_atlas.png"));return{meta:e,tex:t}}catch{return{meta:null,tex:null}}})()),Ya}function sw(){return typeof Image>"u"?null:(qa||(qa=Yl(Xl.load("./assets/terrain/grass_shells.png"))),qa)}function rw(){return typeof Image>"u"?null:(Qs||(Qs=Yl(Xl.load("./assets/terrain/plaza_pavement.png")),Qs.wrapS=vn,Qs.wrapT=vn),Qs)}function nC(){return ho||(ho=fetch("./assets/v3/asset-manifest.json").then(i=>{if(!i.ok)throw ho=null,new Error(`asset-manifest.json の読込に失敗しました (HTTP ${i.status})`);return i.json()})),ho}function ow(i){let e=Ld.get(i);return e||(e=nw.loadAsync(`./assets/v3/${i}`).then(t=>t.scene),Ld.set(i,e)),e}function As(i,e,t,n){const s=`${t},${n}`;let r=i.get(s);if(!r){const o=new gn;e.add(o),r={cx:t,cy:n,centerX:(t+.5)*jc,centerY:(n+.5)*jc,group:o,grassGroup:null},i.set(s,r)}return r}function $p(i){if(i.length===0)return[];const e=new Map;for(let n=0;n+8<i.length;n+=9){const s=It((i[n]+i[n+3]+i[n+6])/3),r=It((i[n+2]+i[n+5]+i[n+8])/3),o=`${s},${r}`;let a=e.get(o);a||(a={cx:s,cy:r,arr:[]},e.set(o,a)),a.arr.push(i[n],i[n+1],i[n+2],i[n+3],i[n+4],i[n+5],i[n+6],i[n+7],i[n+8])}const t=[];for(const n of e.values())t.push({cx:n.cx,cy:n.cy,verts:new Float32Array(n.arr)});return t}function aw(i,e,t,n){const s=new jt({vertexColors:!0,side:rt});for(let r=0;r<e.length;r++){const o=e[r];if(o.length===0)continue;const a=r%t,c=Math.floor(r/t),l=new xt;l.setAttribute("position",new ct(o,3));const u=new Float32Array(o.length);for(let d=0;d<o.length;d+=3){const f=Math.max(0,Math.min(1,(o[d+1]+5)/25));u[d]=.14+f*.28,u[d+1]=.22+f*.32,u[d+2]=.25+f*.18}l.setAttribute("color",new ct(u,3)),l.computeVertexNormals();const h=new lt(l,s);h.userData.noOcclusion=!0,As(n,i,a,c).group.add(h)}}function si(i,e,t,n,s){if(e.length!==0)for(const r of $p(e)){const o=new xt;o.setAttribute("position",new ct(r.verts,3)),o.computeVertexNormals();const a=new lt(o,t);s&&(a.userData[s]=!0),As(n,i,r.cx,r.cy).group.add(a)}}function cw(i,e,t){si(i,e.roadVertices,new jt({color:3357253,side:rt}),t),si(i,e.sidewalkVertices,new jt({color:7898779,side:rt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),t),si(i,e.lineVertices,new Yt({color:16317180,side:rt}),t,"noOcclusion"),si(i,e.decalVertices,new Yt({color:15857145,side:rt}),t,"noOcclusion"),si(i,e.viaductStructureVertices,new jt({color:9741240,side:rt}),t),e.railSleeperVertices&&e.railSleeperVertices.length>0&&si(i,e.railSleeperVertices,new jt({color:6045747,side:rt}),t),e.viaductPillarCapVertices&&e.viaductPillarCapVertices.length>0&&si(i,e.viaductPillarCapVertices,new jt({color:9741240,side:rt}),t,"noSeeThrough"),e.railTrackVertices&&e.railTrackVertices.length>0&&si(i,e.railTrackVertices,new jt({color:13751771,side:rt}),t,"noOcclusion")}const Zp=2;function lw(i,e,t,n){for(const s of[e.roadVertices,e.sidewalkVertices]){const r=Ff(s,t,Zp);for(const o of $p(r)){const a=qp(o.verts);a&&(a.userData.elevatedShadow=!0,a.userData.noOcclusion=!0,As(n,i,o.cx,o.cy).group.add(a))}}}function uw(i,e){const t=i.proceduralEnv.buildings.flatMap(Of).map(n=>Uf(n.polygon,n.height));for(const n of[i.roadVertices,i.sidewalkVertices]){const s=Ff(n,e,Zp);for(let r=0;r+8<s.length;r+=9)t.push([[s[r],s[r+2]],[s[r+3],s[r+5]],[s[r+6],s[r+8]]])}return Zy(t)}function hw(i){const e=i.terrainCells.length>0?Ft(i):void 0,t=i.terrainCells.length>0?zT(i):null;return(n,s)=>{const r=e?e.meshHeightAt(n,s):0,o=t?.heightAt(n,s)??null;return o!==null&&o>r?o:r}}const jc=200,dw=380,fw=150,fo=100,pw=105,mw=75;function bi(i,e,t){const n=`${e},${t}`;let s=i.get(n);return s||(s={cx:e,cy:t,buildings:[],parkPads:[],plazaPads:[],waterShoreCurves:[],dualWaterCells:[],grassClumps:[],retainingWalls:[]},i.set(n,s)),s}function It(i){return Math.max(0,Math.floor(i/jc))}function gw(i){const e=new Map;for(const t of i.buildings)bi(e,t.cx,t.cy).buildings.push(t);for(const t of i.parkPads)bi(e,It(t.x),It(t.y)).parkPads.push(t);for(const t of i.plazaPads)bi(e,It(t.x),It(t.y)).plazaPads.push(t);for(const t of i.waterShoreCurves)bi(e,It(t.x0),It(t.y0)).waterShoreCurves.push(t);for(const t of i.dualWaterCells)bi(e,It(t.cx),It(t.cy)).dualWaterCells.push(t);for(const t of i.grassClumps)bi(e,It(t.x),It(t.y)).grassClumps.push(t);for(const t of i.retainingWalls)bi(e,It(t.x0),It(t.y0)).retainingWalls.push(t);return e}const Dd=1.4,Nd=.65;function On(i){return i&&(i.userData.noOcclusion=!0),i}function _w(i,e){const t=Ol(i,lb);if(t.length===0)return null;const n=new Map;for(const o of t){const a=Math.floor(o.x/fo),c=Math.floor(o.y/fo),l=`${a},${c}`;let u=n.get(l);u||(u=[],n.set(l,u)),u.push(o)}const s=new gn;s.userData.noOcclusion=!0,s.userData.gpuWindUniform=e.windUniform;const r=[];for(const[o,a]of n.entries()){const[c,l]=o.split(","),u=(Number(c)+.5)*fo,h=(Number(l)+.5)*fo,d=On(gb(a,e.grassTex,{sliceCount:cb,widthMeters:Dd,heightMeters:Nd,shadowField:e.shadowField},e.windUniform)),f=On(tw(a,Dd,Nd));d&&s.add(d),f&&s.add(f),r.push({centerX:u,centerY:h,grass:d,shadow:f})}return{grassGroup:s,subCells:r}}function xw(i,e,t){const{meta:n,tex:s,plazaTex:r,windUniform:o,groundAt:a}=e,c=t.group,l=[KT(i.buildings,n,s),ZT(i.buildings),tb(i.buildings,n,s),On(ib(i.parkPads,e.surface)),On(sb(i.plazaPads,r,e.surface)),On(ab(i.waterShoreCurves))],u=ZA(i.dualWaterCells,n,s,o);l.push(On(u.bedMesh),On(u.waterMesh),u.wallMesh,Op(i.retainingWalls,n,s),On(Kp(i.buildings.flatMap(Of),a)));const h=_w(i.grassClumps,e);h?(l.push(h.grassGroup),t.grassGroup=h.grassGroup,t.grassSubCells=h.subCells):(t.grassGroup=null,t.grassSubCells=void 0);for(const d of l)d&&c.add(d);return t}const Mw=12;async function rr(i){performance.now()-i.sliceStart<Mw||(await new Promise(e=>setTimeout(e,0)),i.sliceStart=performance.now())}async function vw(i,e,t,n,s,r,o){const{meta:a,tex:c}=await iw(),l={value:0},u={meta:a,tex:c,plazaTex:rw(),grassTex:sw(),windUniform:l,groundAt:t,shadowField:n,surface:o},h=gw(e);for(const d of h.values()){const f=As(s,i,d.cx,d.cy);xw(d,u,f),await rr(r)}i.userData.gpuWindUniform=l}function yw(i,e,t){for(let n=0;n<i.length;n++){const s=i[n],r=Math.max(Math.abs(s.centerX-e),Math.abs(s.centerY-t));s.grass&&(s.grass.visible=r<=pw),s.shadow&&(s.shadow.visible=r<=mw)}}function iC(i,e,t,n){const s=i.userData.gpuWindUniform;s&&(s.value=n);const r=i.userData.worldBorderTexture;r&&(r.offset.x=n*.15%1,r.offset.y=-(n*.1)%1);const o=i.userData.v3ChunkEntries;if(o)for(const a of o){const c=Math.max(Math.abs(a.centerX-e),Math.abs(a.centerY-t));if(a.group.visible=c<=dw,!a.grassGroup)continue;const l=c<=fw;a.grassGroup.visible=l,l&&a.grassSubCells&&yw(a.grassSubCells,e,t)}}function Sw(i,e){const t=new Rs(1.5,1.5,1.5),n=new Yt({color:2278750});for(const s of e){const r=new lt(t,n);r.position.set(s.x,s.z+1,s.y),i.add(r)}}function Ew(i){i.updateMatrixWorld(!0);const e=new we().copy(i.matrixWorld).invert(),t=[],n=new tn,s=new tn;return i.traverse(r=>{const o=r;if(!o.isMesh||!o.geometry)return;const a=new we().multiplyMatrices(e,o.matrixWorld);t.push({geometry:o.geometry,material:o.material,localMatrix:a,castShadow:o.castShadow,receiveShadow:o.receiveShadow}),o.geometry.boundingBox||o.geometry.computeBoundingBox(),o.geometry.boundingBox&&(s.copy(o.geometry.boundingBox).applyMatrix4(a),n.union(s))}),{subMeshes:t,localBox:n}}function Tw(i,e,t,n){const s=i.length;if(s===0||e.subMeshes.length===0)return;const r=new Array(s),o=new st,a=new tn,c=!e.localBox.isEmpty();for(let u=0;u<s;u++){const h=i[u];o.position.set(h.x,h.z,h.y),o.rotation.set(0,h.rotationRad,0),o.scale.setScalar(h.scale),o.updateMatrix(),r[u]=o.matrix.clone(),c&&(a.copy(e.localBox).applyMatrix4(o.matrix),n.push({polygon:[[a.min.x,a.min.z],[a.max.x,a.min.z],[a.max.x,a.max.z],[a.min.x,a.max.z]],height:Math.max(0,a.max.y-h.z)}))}const l=new we;for(const u of e.subMeshes){const h=new zo(u.geometry,u.material,s);h.castShadow=u.castShadow,h.receiveShadow=u.receiveShadow;for(let d=0;d<s;d++)l.multiplyMatrices(r[d],u.localMatrix),h.setMatrixAt(d,l);h.instanceMatrix.needsUpdate=!0,h.computeBoundingSphere(),t.add(h)}}function bw(i){const e=new Map;for(const t of i){const n=It(t.x),s=It(t.y),r=`${n},${s}|${t.modelPath}`;let o=e.get(r);o||(o={cx:n,cy:s,modelPath:t.modelPath,items:[]},e.set(r,o)),o.items.push(t)}return Array.from(e.values())}async function Aw(i,e,t,n,s=ow){if(e.length===0)return;const r=Array.from(new Set(e.map(c=>c.modelPath))),o=new Map;await Promise.all(r.map(async c=>{const l=await s(c);o.set(c,Ew(l))}));const a=new Map;for(const c of bw(e)){const l=o.get(c.modelPath);if(!l)continue;const u=As(n,i,c.cx,c.cy),h=`${c.cx},${c.cy}`;let d=a.get(h);d||(d=[],a.set(h,d)),Tw(c.items,l,u.group,d)}for(const[c,l]of a.entries()){const[u,h]=c.split(","),d=On(Kp(l,t));d&&As(n,i,Number(u),Number(h)).group.add(d)}}async function sC(i,e,t,n={}){for(;i.children.length>0;)i.remove(i.children[0]);const s={sliceStart:performance.now()},r=new Map,o=pA(e,t);await rr(s),aw(i,o.terrainVertices,e.spec.chunksX,r),await rr(s),cw(i,o,r),await rr(s);const a=hw(e);lw(i,o,a,r);const c=uw(o,a);i.userData.shadowField=c,await rr(s);const l=e.terrainCells.length>0?Ft(e):void 0;await vw(i,o.proceduralEnv,a,c,r,s,l),n.includePickupMarkers&&Sw(i,o.pickupMarkers),await Aw(i,o.modelInstances,a,r,n.loadModelPrototype),Rw(i,e),i.userData.v3ChunkEntries=Array.from(r.values())}function ww(){if(typeof document>"u")return null;const i=document.createElement("canvas");i.width=64,i.height=64;const e=i.getContext("2d");if(!e)return null;e.clearRect(0,0,64,64),e.fillStyle="rgba(56, 189, 248, 0.18)",e.fillRect(0,0,64,64),e.strokeStyle="rgba(125, 211, 252, 0.78)",e.lineWidth=10;for(let n=-64;n<=128;n+=32)e.beginPath(),e.moveTo(n,0),e.lineTo(n+64,64),e.stroke();const t=new Dv(i);return t.wrapS=vn,t.wrapT=vn,t}function Rw(i,e){const t=Hf(e.spec.chunksX,e.spec.chunksY,!!e.spec.hasBorderPadding);if(!t.hasBorder)return;const n=t.maxX-t.minX,s=t.maxY-t.minY,r=(t.minX+t.maxX)*.5,o=(t.minY+t.maxY)*.5,a=36,c=14,l=ww();l&&(l.repeat.set(Math.max(4,Math.round(Math.max(n,s)/8)),4),i.userData.worldBorderTexture=l);const u=new Yt({color:3718648,map:l,transparent:!0,opacity:.48,side:rt,depthWrite:!1}),h=[{w:n,x:r,y:t.minY,rotY:0},{w:n,x:r,y:t.maxY,rotY:0},{w:s,x:t.minX,y:o,rotY:Math.PI/2},{w:s,x:t.maxX,y:o,rotY:Math.PI/2}];for(const d of h){const f=new Cs(d.w,a),p=new lt(f,u);p.position.set(d.x,c,d.y),p.rotation.y=d.rotY,p.userData.noOcclusion=!0,i.add(p)}}const Cw={EXPLODE_SMALL:{radiusMeters:6.5,hasRing:!0,shakeAmplitude:.45,shakeDurationSec:.28},EXPLODE_NORMAL:{radiusMeters:11,hasRing:!0,shakeAmplitude:.8,shakeDurationSec:.36},EXPLODE_LARGE:{radiusMeters:18,hasRing:!0,shakeAmplitude:1.2,shakeDurationSec:.45},EXPLODE_NO_RING:{radiusMeters:7,hasRing:!1,shakeAmplitude:.3,shakeDurationSec:.25}},Pw=28,Iw={maxHp:100,maxArmor:100,walkSpeed:4.5,sprintSpeed:7,respawnWaitSec:3,respawnInvulnSec:2,tileSizeMeters:4},Lw={civilianKill:25,civilianVehicleExplode:100,copKill:180,policeCarExplode:250,swatKill:220,swatVehicleExplode:350,agentKill:300,agentVehicleExplode:450,militaryKill:350,militaryVehicleExplode:500},Dw=[{level:1,crimeScoreThreshold:100,maxPoliceCars:1,cooldownSec:15,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:2,crimeScoreThreshold:300,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:3,crimeScoreThreshold:600,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:4,crimeScoreThreshold:1e3,maxPoliceCars:3,cooldownSec:0,deployVehicles:["police","swat"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:5,crimeScoreThreshold:1600,maxPoliceCars:5,cooldownSec:0,deployVehicles:["agent_car"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0},{level:6,crimeScoreThreshold:2400,maxPoliceCars:6,cooldownSec:0,deployVehicles:["land_roamer","apc","tank","armed_land_roamer"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0}],Nw=["#38bdf8","#f43f5e","#22c55e","#facc15","#c084fc","#fb923c"],Us={EXPLOSION_SPECS:Cw,PLAYER_VISIBILITY_RADIUS:Pw,PLAYER_CONFIG:Iw,CRIME_SCORE_WEIGHTS:Lw,WANTED_LEVELS:Dw,PLAYER_COLORS:Nw},Uw={name:"宣伝トラック",maxSpeed:28,accel:21,turnRate:2,maxHp:400,massRatio:2.4,rearEndStability:2.8,brakeFriction:1.2,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.65,colorHex:"#f1f5f9",widthMeters:3,lengthMeters:7.9,heightMeters:3.5,specialAction:"none",music:{track:"bgm/甘露で決まり！夢の高収入ライフ",when:"always",volume:.3,refDistance:16,rolloff:1,maxDistance:60,randomStart:!0}},Ow={name:"特殊エージェント車",maxSpeed:46,aiMaxSpeed:48,accel:35,turnRate:3.2,maxHp:400,massRatio:1.3,rearEndStability:2.8,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.38,antiStrength:.7,colorHex:"#0f172a",widthMeters:1.95,lengthMeters:4.5,heightMeters:1.65,specialAction:"siren",isLawEnforcement:!0},Fw={name:"救急車",maxSpeed:36,accel:27,turnRate:2.5,maxHp:340,massRatio:1.4,rearEndStability:2.5,brakeFriction:1.8,handbrakeSlide:.45,skidThreshold:.55,antiStrength:.8,colorHex:"#f8fafc",widthMeters:2.1,lengthMeters:4.8,heightMeters:2,specialAction:"siren_heal"},Bw={name:"装甲輸送車",maxSpeed:31,accel:24,turnRate:2,maxHp:960,massRatio:3.8,rearEndStability:3.5,brakeFriction:2,handbrakeSlide:.25,skidThreshold:.75,antiStrength:.25,colorHex:"#4d7c0f",widthMeters:2.5,lengthMeters:5.8,heightMeters:2.3,specialAction:"armored",isLawEnforcement:!0},kw={name:"武装ランドローマー",maxSpeed:38,accel:29,turnRate:2.7,maxHp:560,massRatio:1.9,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.6,colorHex:"#365314",widthMeters:2.1,lengthMeters:4.7,heightMeters:2.1,specialAction:"turret",isLawEnforcement:!0},Hw={name:"都営バス",maxSpeed:27,accel:21,turnRate:1.9,maxHp:520,massRatio:2.6,rearEndStability:3,brakeFriction:1.3,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.6,colorHex:"#22c55e",widthMeters:2.4,lengthMeters:7.2,heightMeters:2.9,specialAction:"none"},zw={name:"コンパクトカー",maxSpeed:31,accel:24,turnRate:3.4,maxHp:200,massRatio:.8,rearEndStability:1.8,brakeFriction:2.2,handbrakeSlide:.65,skidThreshold:.45,antiStrength:1.4,colorHex:"#38bdf8",widthMeters:1.8,lengthMeters:3.6,heightMeters:1.5,specialAction:"none"},Vw={name:"ポンプ消防車",maxSpeed:32,accel:24,turnRate:2.1,maxHp:480,massRatio:2.2,rearEndStability:3,brakeFriction:1.4,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.55,colorHex:"#dc2626",widthMeters:2.3,lengthMeters:5.8,heightMeters:2.2,specialAction:"water_cannon"},Gw={name:"反社勢専用車",maxSpeed:42,accel:32,turnRate:3.1,maxHp:300,massRatio:1.1,rearEndStability:2.2,brakeFriction:2.5,handbrakeSlide:.65,skidThreshold:.4,antiStrength:.9,colorHex:"#9333ea",widthMeters:1.95,lengthMeters:4.4,heightMeters:1.65,specialAction:"none"},Ww={name:"軽トラック",maxSpeed:31,accel:24,turnRate:3.4,maxHp:200,massRatio:.8,rearEndStability:1.8,brakeFriction:2.2,handbrakeSlide:.65,skidThreshold:.45,antiStrength:1.4,colorHex:"#374151",widthMeters:2.6,lengthMeters:4.4,heightMeters:1.7,specialAction:"none"},Xw={name:"ランドローマー",maxSpeed:38,accel:29,turnRate:2.7,maxHp:480,massRatio:1.7,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.65,colorHex:"#65a30d",widthMeters:2.1,lengthMeters:4.6,heightMeters:2,specialAction:"armored",isLawEnforcement:!0},Yw={name:"警視庁パトカー",maxSpeed:42,accel:32,turnRate:3.1,maxHp:300,massRatio:1.15,rearEndStability:2.6,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.4,antiStrength:.85,colorHex:"#1e293b",widthMeters:1.9,lengthMeters:4.4,heightMeters:1.85,specialAction:"siren",isLawEnforcement:!0},qw={name:"郵便配達バン",maxSpeed:31,accel:24,turnRate:2.2,maxHp:360,massRatio:1.8,rearEndStability:2.6,brakeFriction:1.6,handbrakeSlide:.4,skidThreshold:.6,antiStrength:.8,colorHex:"#dc2626",widthMeters:2.6,lengthMeters:4.3,heightMeters:1.7,specialAction:"none"},Kw={name:"東京タクシー / セダン",maxSpeed:36,accel:27,turnRate:2.8,maxHp:260,massRatio:1,rearEndStability:2.2,brakeFriction:2,handbrakeSlide:.55,skidThreshold:.5,antiStrength:1,colorHex:"#facc15",widthMeters:1.9,lengthMeters:4.3,heightMeters:1.7,specialAction:"none"},$w={name:"スポーツクーペ",maxSpeed:48,accel:36,turnRate:3.3,maxHp:200,massRatio:.9,rearEndStability:1.4,brakeFriction:3,handbrakeSlide:.8,skidThreshold:.3,antiStrength:1.2,colorHex:"#ef4444",widthMeters:1.9,lengthMeters:4.2,heightMeters:1.45,specialAction:"none"},Zw={name:"SWAT 装甲車",maxSpeed:34,aiMaxSpeed:42,accel:26,turnRate:2,maxHp:700,massRatio:2.8,rearEndStability:3.4,brakeFriction:1.8,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.35,colorHex:"#334155",widthMeters:2.4,lengthMeters:5.6,heightMeters:2.55,specialAction:"armored",isLawEnforcement:!0},jw={name:"戦車",maxSpeed:22,accel:17,turnRate:1.5,maxHp:2e3,massRatio:8,rearEndStability:4,brakeFriction:3,handbrakeSlide:.1,skidThreshold:.9,antiStrength:.1,colorHex:"#3f6212",widthMeters:2.8,lengthMeters:6.2,heightMeters:2.45,specialAction:"cannon",isLawEnforcement:!0},Jw={name:"タクシー",maxSpeed:38,accel:29,turnRate:2.9,maxHp:260,massRatio:1,rearEndStability:2.2,brakeFriction:2.1,handbrakeSlide:.55,skidThreshold:.48,antiStrength:1,colorHex:"#facc15",widthMeters:1.9,lengthMeters:4.3,heightMeters:1.75,specialAction:"none"},Qw={name:"山手線 E235系",maxSpeed:28,accel:10,turnRate:0,maxHp:null,massRatio:null,rearEndStability:4,brakeFriction:4,handbrakeSlide:0,skidThreshold:1,antiStrength:0,colorHex:"#84cc16",widthMeters:2.9,lengthMeters:12,heightMeters:2.6,specialAction:"rail"},eR={name:"配送トラック",maxSpeed:28,accel:21,turnRate:2,maxHp:400,massRatio:2.4,rearEndStability:2.8,brakeFriction:1.2,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.65,colorHex:"#e2e8f0",widthMeters:2.3,lengthMeters:5.4,heightMeters:2.35,specialAction:"none"},tR={name:"TV中継車",maxSpeed:31,accel:24,turnRate:2.2,maxHp:360,massRatio:1.8,rearEndStability:2.6,brakeFriction:1.6,handbrakeSlide:.4,skidThreshold:.6,antiStrength:.8,colorHex:"#94a3b8",widthMeters:2.2,lengthMeters:5,heightMeters:2,specialAction:"none"},nR={adtruck:Uw,agent_car:Ow,ambulance:Fw,apc:Bw,armed_land_roamer:kw,bus:Hw,compact:zw,firetruck:Vw,hansya_car:Gw,kei_truck:Ww,land_roamer:Xw,police:Yw,postvan:qw,sedan:Kw,sports:$w,swat:Zw,tank:jw,taxi:Jw,train:Qw,truck:eR,tv_van:tR},iR={name:"二丁拳銃",damage:25,pellets:2,fireIntervalSec:.25,rangeMeters:24,pickupAmmo:40,maxAmmo:120,explosionRadius:0,isThrowable:!1,appliesBurn:!1},sR={name:"エレクトロガン",damage:40,pellets:1,fireIntervalSec:.05,rangeMeters:14,pickupAmmo:100,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isElectro:!0},rR={name:"素手",damage:15,pellets:1,fireIntervalSec:.4,rangeMeters:1.8,pickupAmmo:null,maxAmmo:null,explosionRadius:0,isThrowable:!1,appliesBurn:!1},oR={name:"火炎放射器",damage:8,pellets:1,fireIntervalSec:.08,rangeMeters:9,pickupAmmo:40,maxAmmo:100,explosionRadius:0,isThrowable:!1,appliesBurn:!0},aR={name:"手榴弾",damage:110,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:4.5,isThrowable:!0,appliesBurn:!1},cR={name:"火炎瓶",damage:50,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:3.5,isThrowable:!0,appliesBurn:!0},lR={name:"ピストル",damage:25,pellets:1,fireIntervalSec:.3,rangeMeters:24,pickupAmmo:24,maxAmmo:99,explosionRadius:0,isThrowable:!1,appliesBurn:!1},uR={name:"ロケットランチャー",damage:120,pellets:1,fireIntervalSec:1.2,rangeMeters:36,pickupAmmo:5,maxAmmo:20,explosionRadius:5,isThrowable:!1,appliesBurn:!1},hR={name:"ショットガン",damage:18,pellets:6,fireIntervalSec:.85,rangeMeters:14,pickupAmmo:12,maxAmmo:50,explosionRadius:0,isThrowable:!1,appliesBurn:!1},dR={name:"サイレンサーSMG",damage:14,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isSilenced:!0},fR={name:"サブマシンガン",damage:15,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1},pR={dual_pistol:iR,electro_gun:sR,fist:rR,flamethrower:oR,grenade:aR,molotov:cR,pistol:lR,rocket:uR,shotgun:hR,silenced_smg:dR,smg:fR},mR=/^#[0-9a-f]{6}$/i;function jp(i){return Object.fromEntries(Object.entries(i).map(([e,t])=>[e,t===null?1/0:t]))}const Ud=["always","siren","driven"];function er(i,e){return typeof i=="number"&&Number.isFinite(i)&&i>=e}function gR(i){const e=[];return(typeof i.track!="string"||!i.track.startsWith("bgm/"))&&e.push('track は "bgm/<曲名>"'),Ud.includes(i.when)||e.push(`when は ${Ud.join(" / ")}`),(!er(i.volume,0)||i.volume>1)&&e.push("volume は 0〜1"),(!er(i.refDistance,0)||i.refDistance<=0)&&e.push("refDistance は正の数"),er(i.rolloff,0)||e.push("rolloff は 0 以上"),er(i.maxDistance,0)&&er(i.refDistance,0)&&i.maxDistance>i.refDistance||e.push("maxDistance は refDistance より大きい数"),i.randomStart!==void 0&&typeof i.randomStart!="boolean"&&e.push("randomStart は boolean"),e}function _R(i,e){const t=e,n=gR(t);if(n.length>0)throw new Error(`vehicles/${i}: music の設定が不正です（${n.join("、")}）`);return t}function xR(i){const e={};for(const[t,n]of Object.entries(i)){const s=n.colorHex;if(typeof s!="string"||!mR.test(s))throw new Error(`vehicles/${t}: colorHex は "#rrggbb" 形式で指定してください: ${String(s)}`);e[t]={...jp(n),category:t,colorHex:Number.parseInt(s.slice(1),16),...n.music===void 0?{}:{music:_R(t,n.music)}}}return e}function MR(i){const e={};for(const[t,n]of Object.entries(i))e[t]={...jp(n),id:t};return e}const Jp=Us.EXPLOSION_SPECS,rC=Us.PLAYER_VISIBILITY_RADIUS,oC=Us.PLAYER_CONFIG,aC=MR(pR),cC=xR(nR),lC=Us.CRIME_SCORE_WEIGHTS,uC=Us.WANTED_LEVELS,hC=Us.PLAYER_COLORS;function vR(i,e,t=72){const n=Jp[i].shakeAmplitude,s=Math.max(0,1-e/Math.max(.001,t));return n*s*s}const Od=15*Math.PI/180,Qp=48,yR=400,SR=1.5;function em(i,e,t,n,s=0){const r={x:e,y:s,z:t};return i==="classic"?{position:{x:e,y:s+n,z:t+SR},lookAt:r}:{position:{x:e,y:s+n*Math.cos(Od),z:t+n*Math.sin(Od)},lookAt:r}}class ER{camera;mode;currentX=0;currentY=0;currentHeight=32;currentZ=null;shakeAmplitude=0;shakeTimer=0;shakeDuration=.35;shakePhase=0;constructor(e,t="aerial"){this.mode=t,this.camera=new Dt(Qp,e,1,yR),this.camera.up.set(0,0,-1)}setMode(e){this.mode=e}getMode(){return this.mode}getHudZoomScale(){return Math.max(.4,this.currentHeight/32)}resize(e,t){this.camera.aspect=Math.max(.5,e/Math.max(1,t)),this.camera.updateProjectionMatrix()}snapTo(e,t){this.currentX=e,this.currentY=t}triggerExplosionShake(e,t,n,s=72){const r=Math.hypot(e-this.currentX,t-this.currentY),o=vR(n,r,s);if(o<=.001)return;const a=Jp[n].shakeDurationSec;o>=this.shakeAmplitude*(this.shakeTimer/Math.max(.001,this.shakeDuration))&&(this.shakeAmplitude=o,this.shakeDuration=a,this.shakeTimer=a)}update(e,t,n,s,r,o,a=0,c=0,l=!1,u=0,h=0){const d=Math.hypot(n,s),f=h>.1||d>.5,{desiredX:p,desiredY:_,desiredHeight:g}=this.computeDesiredTarget(e,t,n,s,r,a,c,l,h),m=l&&f?5.5:8,M=l&&f?3.2:4,y=1-Math.exp(-m*o);this.currentX+=(p-this.currentX)*y,this.currentY+=(_-this.currentY)*y,this.currentHeight+=(g-this.currentHeight)*(1-Math.exp(-M*o)),this.currentZ=this.currentZ===null?u:this.currentZ+(u-this.currentZ)*y;const{shakeOffsetX:x,shakeOffsetY:R}=this.advanceShake(o),{position:b,lookAt:A}=em(this.mode,this.currentX,this.currentY,this.currentHeight,this.currentZ);this.camera.position.set(b.x+x,b.y,b.z+R),this.camera.lookAt(A.x+x*.5,A.y,A.z+R*.5)}getHeight(){return this.currentHeight}computeDesiredTarget(e,t,n,s,r,o,a,c,l=0){const u=Math.hypot(n,s),h=l>.1||u>.5;if(c&&!h)return{desiredX:e,desiredY:t,desiredHeight:14};let d=r?.45:.15;c&&(d=.05);const f=r?36:20.8,p=64,_=r?.9:.72,g=Math.max(0,l)*.45;return{desiredX:e+n*d+o,desiredY:t+s*d+a,desiredHeight:Math.min(p,f+u*_+g)}}advanceShake(e){if(this.shakeTimer<=0)return{shakeOffsetX:0,shakeOffsetY:0};this.shakeTimer=Math.max(0,this.shakeTimer-e),this.shakePhase+=e*55;const t=this.shakeTimer/Math.max(.001,this.shakeDuration),n=this.shakeAmplitude*t;return{shakeOffsetX:Math.sin(this.shakePhase*1.7)*n,shakeOffsetY:Math.cos(this.shakePhase*2.3)*n}}}const tm=[{value:"classic",label:"標準（ゲーム本体・真上）"},{value:"aerial",label:"航空写真（ゲーム本体・斜め15°）"},{value:"free-classic",label:"自由俯瞰・標準角度（真上・ズーム可）"},{value:"free-aerial",label:"自由俯瞰・航空写真角度（斜め15°・ズーム可）"},{value:"free",label:"自由俯瞰・従来（斜め約33°・ズーム可）"}],Fd=.65,TR=75*Math.PI/180,Bd=45,bR=3e3,AR=160,wR=40,RR=800,CR=240,PR=30,IR=400,LR=10;function dC(i){return tm.some(e=>e.value===i)?i:"free"}function Ai(i){return i==="classic"||i==="aerial"}function kd(i){return i==="free-classic"?"classic":i==="free-aerial"?"aerial":null}class fC{mode;gameCtrl;freeCamera;centerX=0;centerY=0;freeHeight;freeYawRad=0;freeTiltRad=Math.atan(Fd);minFreeHeight;maxFreeHeight;constructor(e,t="free",n={}){this.mode=t,this.freeHeight=n.freeHeight??AR,this.minFreeHeight=n.minFreeHeight??wR,this.maxFreeHeight=n.maxFreeHeight??RR,this.gameCtrl=new ER(e,Ai(t)?t:"aerial"),this.freeCamera=new Dt(Bd,e,1,bR),this.freeCamera.up.set(0,0,-1),this.applyFreeFov()}getMode(){return this.mode}setMode(e){this.mode=e,Ai(e)?(this.gameCtrl.setMode(e),this.gameCtrl.snapTo(this.centerX,this.centerY)):this.applyFreeFov()}getCamera(){return Ai(this.mode)?this.gameCtrl.camera:this.freeCamera}getCenter(){return{x:this.centerX,y:this.centerY}}setCenter(e,t){this.centerX=e,this.centerY=t}focusOn(e,t){this.setCenter(e,t),this.gameCtrl.snapTo(e,t)}getHeight(){return Ai(this.mode)?this.gameCtrl.getHeight():this.freeHeight}orbitFree(e,t){this.mode==="free"&&(this.freeYawRad+=e,this.freeTiltRad=Math.max(0,Math.min(TR,this.freeTiltRad+t)))}resetFreeOrbit(){this.freeYawRad=0,this.freeTiltRad=Math.atan(Fd)}getFreeOrbit(){return{yawRad:this.freeYawRad,tiltRad:this.freeTiltRad}}getDragScale(){return this.getHeight()/IR}getDragDeltaWorld(e,t){const n=this.getDragScale(),s=this.mode==="free"?this.freeYawRad:0,r=Math.cos(s),o=Math.sin(s);return{dx:(-e*r-t*o)*n,dy:(e*o-t*r)*n}}zoom(e){if(Ai(this.mode)||e===0)return;const t=this.freeHeight*(e>0?1.12:.89);this.freeHeight=Math.max(this.minFreeHeight,Math.min(this.maxFreeHeight,t))}resize(e,t){this.gameCtrl.resize(e,t),this.freeCamera.aspect=this.gameCtrl.camera.aspect,this.freeCamera.updateProjectionMatrix()}update(e,t,n){const s=Ai(this.mode)?PR:CR,r=t*s,o=n*s;if(this.centerX+=r*e,this.centerY+=o*e,Ai(this.mode)){this.gameCtrl.update(this.centerX,this.centerY,r,o,!1,e);return}const a=kd(this.mode);if(a){const{position:d,lookAt:f}=em(a,this.centerX,this.centerY,this.freeHeight);this.freeCamera.up.set(0,0,-1),this.freeCamera.position.set(d.x,d.y,d.z),this.freeCamera.lookAt(f.x,f.y,f.z);return}const c=this.freeHeight*Math.cos(this.freeTiltRad),l=this.freeHeight*Math.sin(this.freeTiltRad),u=Math.sin(this.freeYawRad),h=Math.cos(this.freeYawRad);this.freeCamera.up.set(-u,0,-h),this.freeCamera.position.set(this.centerX+u*l,c,this.centerY+h*l),this.freeCamera.lookAt(this.centerX,0,this.centerY)}settle(){this.update(LR,0,0)}applyFreeFov(){this.freeCamera.fov=kd(this.mode)?Qp:Bd,this.freeCamera.updateProjectionMatrix()}}function pC(i,e,t,n={}){const s=document.createElement("label");s.style.cssText=`position:${n.position??"fixed"};top:12px;right:12px;z-index:21;background:rgba(15,23,42,0.88);color:#f8fafc;padding:8px 12px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;display:flex;gap:8px;align-items:center;`,s.textContent="カメラモード";const r=document.createElement("select");r.id=n.id??"preview-camera-mode";for(const o of tm){const a=document.createElement("option");a.value=o.value,a.textContent=o.label,r.appendChild(a)}return r.value=e.getMode(),r.addEventListener("change",()=>{const o=r.value;e.setMode(o),t?.(o),r.blur()}),s.appendChild(r),i.appendChild(s),r}const DR={pickup_weapon:{label:"武器アイテム",color:"#ef4444"},pickup_health:{label:"回復アイテム",color:"#22c55e"},pickup_armor:{label:"アーマー",color:"#38bdf8"},pickup_powerup:{label:"特殊パワーアップ",color:"#a855f7"},lamp:{label:"街灯",color:"#facc15"},vending:{label:"自販機",color:"#0ea5e9"},paint_shop:{label:"塗装修理ショップ",color:"#eab308"},crusher:{label:"カークラッシャー",color:"#dc2626"},other_asset:{label:"その他アセット",color:"#94a3b8"}},as="drafts",Hd="current_project";function Jc(i,e){return new Promise((t,n)=>{i.onsuccess=()=>{t(i.result)},i.onerror=()=>{n(i.error??new Error(e))}})}function zd(i){if(typeof indexedDB>"u")throw new Error("IndexedDB is not available in this environment");const e=indexedDB.open(i,1);return e.onupgradeneeded=()=>{const t=e.result;t.objectStoreNames.contains(as)||t.createObjectStore(as)},Jc(e,"Failed to open IndexedDB")}function Ka(i,e,t){return e>=i.minX&&e<=i.maxX&&t>=i.minY&&t<=i.maxY}class mC{project;undoStack=[];redoStack=[];dragSnapshot=null;constructor(e){this.project=structuredClone(e)}getProject(){return this.project}beginDragTransaction(){this.dragSnapshot=structuredClone(this.project)}applyTransient(e){this.project=e(this.project)}commitDragTransaction(){if(!this.dragSnapshot)return!1;const e=this.dragSnapshot,t=structuredClone(this.project);return this.dragSnapshot=null,JSON.stringify(e)===JSON.stringify(t)?!1:(this.undoStack.push({execute:()=>structuredClone(t),undo:()=>structuredClone(e)}),this.redoStack.length=0,!0)}isInDragTransaction(){return this.dragSnapshot!==null}applyCommand(e){this.project=e.execute(this.project),this.undoStack.push(e),this.redoStack.length=0}undo(){const e=this.undoStack.pop();return e?(this.project=e.undo(this.project),this.redoStack.push(e),!0):!1}redo(){const e=this.redoStack.pop();return e?(this.project=e.execute(this.project),this.undoStack.push(e),!0):!1}buildSimple3DPreview(e,t,n){const s=this.buildPreviewChunks(e,t),r={minX:(e-1)*pt,maxX:(e+2)*pt,minY:(t-1)*pt,maxY:(t+2)*pt},o=[...this.buildObjectBoxes(r,n)];return{chunks:s,boxes:o,roadRibbons:this.buildRoadRibbons(r)}}groundZ(e,t){return this.project.terrainCells.length>0?Ft(this.project).evaluate(e,t).z:0}buildPreviewChunks(e,t){const n=[],{chunksX:s,chunksY:r}=this.project.spec;for(let o=Math.max(0,t-1);o<=Math.min(r-1,t+1);o++)for(let a=Math.max(0,e-1);a<=Math.min(s-1,e+1);a++)n.push({cx:a,cy:o,terrainVertices:rp(this.project,a,o,this.project.terrainCells.length>0?Ft(this.project):void 0)});return n}buildRoadRibbons(e){const t=new Map(this.project.nodes.map(s=>[s.id,s])),n=[];for(const s of this.project.edges){const r=t.get(s.from),o=t.get(s.to);if(!r||!o||!(Ka(e,r.x,r.y)||Ka(e,o.x,o.y)))continue;const a=Vo(s,r,o),c=a.map(([l,u],h)=>{const d=a.length>1?h/(a.length-1):0;return[l,u,Math.max(r.z+(o.z-r.z)*d,this.groundZ(l,u))]});n.push({points:c,width:Xn[s.roadProfile]})}return n}buildObjectBoxes(e,t){return Pp(this.project).filter(n=>Ka(e,n.x,n.y)).map(n=>{const s=n.heightMode==="manual"?n.z:this.groundZ(n.x,n.y);if(n.kind==="other_asset"&&n.assetId){const o=t.items[n.assetId];if(!o)throw new Error(`Asset not found in manifest: ${n.assetId}`);return{x:n.x,y:n.y,z:s,w:o.boundsMeters[0],h:o.boundsMeters[1],d:o.boundsMeters[2],color:o.previewColor,kind:"building"}}const r=n.kind==="paint_shop"||n.kind==="crusher";return{x:n.x,y:n.y,z:s,w:r?8:1.6,h:r?5:2.4,d:r?8:1.6,color:DR[n.kind].color,kind:n.kind.startsWith("pickup")?"pickup":"prop"}})}exportJson(){return JSON.stringify(this.project,null,2)}exportPrecompiledJson(){return JSON.stringify(IT(this.project),null,2)}static importJson(e){const t=JSON.parse(e);if(typeof t.version!="string"||!t.spec||typeof t.spec.chunksX!="number"||typeof t.spec.chunksY!="number"||typeof t.spec.seed!="number"||!Array.isArray(t.nodes)||!Array.isArray(t.edges))throw new Error("Invalid MapProject JSON format");return t}async saveDraftToIndexedDb(e="map-editor-drafts"){const t=await zd(e);try{const n=t.transaction(as,"readwrite").objectStore(as);await Jc(n.put(structuredClone(this.project),Hd),"Failed to save draft")}finally{t.close()}}static async loadDraftFromIndexedDb(e="map-editor-drafts"){const t=await zd(e);try{const n=t.transaction(as,"readonly").objectStore(as);return await Jc(n.get(Hd),"Failed to load draft")??null}finally{t.close()}}broadcastPreview(e,t,n){if(typeof BroadcastChannel>"u")throw new Error("BroadcastChannel is not available in this environment");const s=new BroadcastChannel(e);try{s.postMessage({type:"MAP_PREVIEW_UPDATE",project:this.project,focusCx:t,focusCy:n})}finally{s.close()}}}export{Bl as $,kR as A,Rs as B,pt as C,Jv as D,ye as E,yt as F,gn as G,At as H,vn as I,st as J,zl as K,jt as L,mC as M,wt as N,DR as O,Tt as P,Cs as Q,HR as R,OR as S,mt as T,zo as U,Ce as V,UR as W,xt as X,it as Y,rt as Z,Hl as _,ut as a,iC as a$,kl as a0,Fl as a1,oC as a2,YS as a3,Xo as a4,Yn as a5,VR as a6,kn as a7,cC as a8,uC as a9,bf as aA,jA as aB,FR as aC,bv as aD,pl as aE,Qt as aF,ai as aG,Dv as aH,$e as aI,wf as aJ,we as aK,nc as aL,QA as aM,zR as aN,Af as aO,Ua as aP,wi as aQ,Xt as aR,ri as aS,KR as aT,xf as aU,eC as aV,Im as aW,Uu as aX,BR as aY,nC as aZ,ER as a_,lC as aa,rC as ab,aC as ac,Jp as ad,Bp as ae,sr as af,YR as ag,zT as ah,$R as ai,hC as aj,Uc as ak,NR as al,nu as am,cs as an,fi as ao,Lv as ap,ct as aq,dg as ar,Sf as as,gl as at,Tf as au,Za as av,pm as aw,Ci as ax,cm as ay,_l as az,fp as b,ZR as b0,jR as b1,dC as b2,tm as b3,xn as c,qR as d,Pp as e,WR as f,Ft as g,t1 as h,pp as i,Hf as j,fC as k,ve as l,pC as m,Es as n,xl as o,sC as p,kt as q,XR as r,GR as s,Zv as t,lt as u,Yt as v,QR as w,JR as x,tC as y,I as z};
