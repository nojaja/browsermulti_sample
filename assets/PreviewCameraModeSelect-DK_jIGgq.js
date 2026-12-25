(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))i(o);new MutationObserver(o=>{for(const s of o)if(s.type==="childList")for(const r of s.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&i(r)}).observe(document,{childList:!0,subtree:!0});function n(o){const s={};return o.integrity&&(s.integrity=o.integrity),o.referrerPolicy&&(s.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?s.credentials="include":o.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function i(o){if(o.ep)return;o.ep=!0;const s=n(o);fetch(o.href,s)}})();/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const pp="170",Gw=0,mg=1,Ww=2,LS=1,Vw=2,Pi=3,Mo=0,dn=1,Kt=2,po=0,sr=1,ss=2,gg=3,_g=4,Xw=5,Vo=100,Yw=101,$w=102,Zw=103,Kw=104,qw=200,Jw=201,Qw=202,jw=203,ad=204,cd=205,tb=206,eb=207,nb=208,ib=209,ob=210,sb=211,rb=212,ab=213,cb=214,ld=0,ud=1,fd=2,mr=3,hd=4,dd=5,pd=6,md=7,mp=0,lb=1,ub=2,mo=0,fb=1,hb=2,db=3,PS=4,pb=5,mb=6,gb=7,DS=300,gr=301,_r=302,gd=303,_d=304,zu=306,si=1e3,Yo=1001,Md=1002,pn=1003,_b=1004,Ic=1005,we=1006,Lf=1007,so=1008,xi=1009,NS=1010,OS=1011,$a=1012,gp=1013,rs=1014,mi=1015,Nr=1016,_p=1017,Mp=1018,Mr=1020,US=35902,FS=1021,BS=1022,an=1023,kS=1024,HS=1025,rr=1026,vr=1027,vp=1028,xp=1029,zS=1030,Sp=1031,yp=1033,Ll=33776,Pl=33777,Dl=33778,Nl=33779,vd=35840,xd=35841,Sd=35842,yd=35843,Ed=36196,Td=37492,Ad=37496,wd=37808,bd=37809,Rd=37810,Cd=37811,Id=37812,Ld=37813,Pd=37814,Dd=37815,Nd=37816,Od=37817,Ud=37818,Fd=37819,Bd=37820,kd=37821,Ol=36492,Hd=36494,zd=36495,GS=36283,Gd=36284,Wd=36285,Vd=36286,Mb=3200,vb=3201,Ep=0,xb=1,Di="",on="srgb",Or="srgb-linear",Gu="linear",me="srgb",Es=7680,Sb=7681,yb=517,Mg=519,Eb=512,Tb=513,Ab=514,WS=515,wb=516,bb=517,Rb=518,Cb=519,Xd=35044,$J=35048,vg="300 es",Ni=2e3,Zl=2001;class Ur{addEventListener(t,n){this._listeners===void 0&&(this._listeners={});const i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(n)===-1&&i[t].push(n)}hasEventListener(t,n){if(this._listeners===void 0)return!1;const i=this._listeners;return i[t]!==void 0&&i[t].indexOf(n)!==-1}removeEventListener(t,n){if(this._listeners===void 0)return;const o=this._listeners[t];if(o!==void 0){const s=o.indexOf(n);s!==-1&&o.splice(s,1)}}dispatchEvent(t){if(this._listeners===void 0)return;const i=this._listeners[t.type];if(i!==void 0){t.target=this;const o=i.slice(0);for(let s=0,r=o.length;s<r;s++)o[s].call(this,t);t.target=null}}}const en=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let xg=1234567;const Ca=Math.PI/180,Za=180/Math.PI;function Fi(){const e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(en[e&255]+en[e>>8&255]+en[e>>16&255]+en[e>>24&255]+"-"+en[t&255]+en[t>>8&255]+"-"+en[t>>16&15|64]+en[t>>24&255]+"-"+en[n&63|128]+en[n>>8&255]+"-"+en[n>>16&255]+en[n>>24&255]+en[i&255]+en[i>>8&255]+en[i>>16&255]+en[i>>24&255]).toLowerCase()}function fn(e,t,n){return Math.max(t,Math.min(n,e))}function Tp(e,t){return(e%t+t)%t}function Ib(e,t,n,i,o){return i+(e-t)*(o-i)/(n-t)}function Lb(e,t,n){return e!==t?(n-e)/(t-e):0}function Ia(e,t,n){return(1-n)*e+n*t}function Pb(e,t,n,i){return Ia(e,t,1-Math.exp(-n*i))}function Db(e,t=1){return t-Math.abs(Tp(e,t*2)-t)}function Nb(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*(3-2*e))}function Ob(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*e*(e*(e*6-15)+10))}function Ub(e,t){return e+Math.floor(Math.random()*(t-e+1))}function Fb(e,t){return e+Math.random()*(t-e)}function Bb(e){return e*(.5-Math.random())}function kb(e){e!==void 0&&(xg=e);let t=xg+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Hb(e){return e*Ca}function zb(e){return e*Za}function Gb(e){return(e&e-1)===0&&e!==0}function Wb(e){return Math.pow(2,Math.ceil(Math.log(e)/Math.LN2))}function Vb(e){return Math.pow(2,Math.floor(Math.log(e)/Math.LN2))}function Xb(e,t,n,i,o){const s=Math.cos,r=Math.sin,a=s(n/2),c=r(n/2),l=s((t+i)/2),u=r((t+i)/2),f=s((t-i)/2),h=r((t-i)/2),d=s((i-t)/2),p=r((i-t)/2);switch(o){case"XYX":e.set(a*u,c*f,c*h,a*l);break;case"YZY":e.set(c*h,a*u,c*f,a*l);break;case"ZXZ":e.set(c*f,c*h,a*u,a*l);break;case"XZX":e.set(a*u,c*p,c*d,a*l);break;case"YXY":e.set(c*d,a*u,c*p,a*l);break;case"ZYZ":e.set(c*p,c*d,a*u,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+o)}}function ni(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return e/4294967295;case Uint16Array:return e/65535;case Uint8Array:return e/255;case Int32Array:return Math.max(e/2147483647,-1);case Int16Array:return Math.max(e/32767,-1);case Int8Array:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}function he(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return Math.round(e*4294967295);case Uint16Array:return Math.round(e*65535);case Uint8Array:return Math.round(e*255);case Int32Array:return Math.round(e*2147483647);case Int16Array:return Math.round(e*32767);case Int8Array:return Math.round(e*127);default:throw new Error("Invalid component type.")}}const Ul={DEG2RAD:Ca,RAD2DEG:Za,generateUUID:Fi,clamp:fn,euclideanModulo:Tp,mapLinear:Ib,inverseLerp:Lb,lerp:Ia,damp:Pb,pingpong:Db,smoothstep:Nb,smootherstep:Ob,randInt:Ub,randFloat:Fb,randFloatSpread:Bb,seededRandom:kb,degToRad:Hb,radToDeg:zb,isPowerOfTwo:Gb,ceilPowerOfTwo:Wb,floorPowerOfTwo:Vb,setQuaternionFromProperEuler:Xb,normalize:he,denormalize:ni};class Et{constructor(t=0,n=0){Et.prototype.isVector2=!0,this.x=t,this.y=n}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,n){return this.x=t,this.y=n,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const n=this.x,i=this.y,o=t.elements;return this.x=o[0]*n+o[3]*i+o[6],this.y=o[1]*n+o[4]*i+o[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(fn(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y;return n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this}rotateAround(t,n){const i=Math.cos(n),o=Math.sin(n),s=this.x-t.x,r=this.y-t.y;return this.x=s*i-r*o+t.x,this.y=s*o+r*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Wt{constructor(t,n,i,o,s,r,a,c,l){Wt.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,n,i,o,s,r,a,c,l)}set(t,n,i,o,s,r,a,c,l){const u=this.elements;return u[0]=t,u[1]=o,u[2]=a,u[3]=n,u[4]=s,u[5]=c,u[6]=i,u[7]=r,u[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],this}extractBasis(t,n,i){return t.setFromMatrix3Column(this,0),n.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const n=t.elements;return this.set(n[0],n[4],n[8],n[1],n[5],n[9],n[2],n[6],n[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,o=n.elements,s=this.elements,r=i[0],a=i[3],c=i[6],l=i[1],u=i[4],f=i[7],h=i[2],d=i[5],p=i[8],m=o[0],g=o[3],_=o[6],M=o[1],x=o[4],v=o[7],b=o[2],A=o[5],w=o[8];return s[0]=r*m+a*M+c*b,s[3]=r*g+a*x+c*A,s[6]=r*_+a*v+c*w,s[1]=l*m+u*M+f*b,s[4]=l*g+u*x+f*A,s[7]=l*_+u*v+f*w,s[2]=h*m+d*M+p*b,s[5]=h*g+d*x+p*A,s[8]=h*_+d*v+p*w,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[3]*=t,n[6]*=t,n[1]*=t,n[4]*=t,n[7]*=t,n[2]*=t,n[5]*=t,n[8]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8];return n*r*u-n*a*l-i*s*u+i*a*c+o*s*l-o*r*c}invert(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8],f=u*r-a*l,h=a*c-u*s,d=l*s-r*c,p=n*f+i*h+o*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);const m=1/p;return t[0]=f*m,t[1]=(o*l-u*i)*m,t[2]=(a*i-o*r)*m,t[3]=h*m,t[4]=(u*n-o*c)*m,t[5]=(o*s-a*n)*m,t[6]=d*m,t[7]=(i*c-l*n)*m,t[8]=(r*n-i*s)*m,this}transpose(){let t;const n=this.elements;return t=n[1],n[1]=n[3],n[3]=t,t=n[2],n[2]=n[6],n[6]=t,t=n[5],n[5]=n[7],n[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const n=this.elements;return t[0]=n[0],t[1]=n[3],t[2]=n[6],t[3]=n[1],t[4]=n[4],t[5]=n[7],t[6]=n[2],t[7]=n[5],t[8]=n[8],this}setUvTransform(t,n,i,o,s,r,a){const c=Math.cos(s),l=Math.sin(s);return this.set(i*c,i*l,-i*(c*r+l*a)+r+t,-o*l,o*c,-o*(-l*r+c*a)+a+n,0,0,1),this}scale(t,n){return this.premultiply(Pf.makeScale(t,n)),this}rotate(t){return this.premultiply(Pf.makeRotation(-t)),this}translate(t,n){return this.premultiply(Pf.makeTranslation(t,n)),this}makeTranslation(t,n){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,n,0,0,1),this}makeRotation(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,i,n,0,0,0,1),this}makeScale(t,n){return this.set(t,0,0,0,n,0,0,0,1),this}equals(t){const n=this.elements,i=t.elements;for(let o=0;o<9;o++)if(n[o]!==i[o])return!1;return!0}fromArray(t,n=0){for(let i=0;i<9;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const Pf=new Wt;function VS(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function Ka(e){return document.createElementNS("http://www.w3.org/1999/xhtml",e)}function Yb(){const e=Ka("canvas");return e.style.display="block",e}const Sg={};function Ma(e){e in Sg||(Sg[e]=!0,console.warn(e))}function $b(e,t,n){return new Promise(function(i,o){function s(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:o();break;case e.TIMEOUT_EXPIRED:setTimeout(s,n);break;default:i()}}setTimeout(s,n)})}function Zb(e){const t=e.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function Kb(e){const t=e.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}const ne={enabled:!0,workingColorSpace:Or,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===me&&(e.r=Bi(e.r),e.g=Bi(e.g),e.b=Bi(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===me&&(e.r=ar(e.r),e.g=ar(e.g),e.b=ar(e.b))),e},fromWorkingColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},toWorkingColorSpace:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===Di?Gu:this.spaces[e].transfer},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[t].toXYZ).multiply(this.spaces[n].fromXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}};function Bi(e){return e<.04045?e*.0773993808:Math.pow(e*.9478672986+.0521327014,2.4)}function ar(e){return e<.0031308?e*12.92:1.055*Math.pow(e,.41666)-.055}const yg=[.64,.33,.3,.6,.15,.06],Eg=[.2126,.7152,.0722],Tg=[.3127,.329],Ag=new Wt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),wg=new Wt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);ne.define({[Or]:{primaries:yg,whitePoint:Tg,transfer:Gu,toXYZ:Ag,fromXYZ:wg,luminanceCoefficients:Eg,workingColorSpaceConfig:{unpackColorSpace:on},outputColorSpaceConfig:{drawingBufferColorSpace:on}},[on]:{primaries:yg,whitePoint:Tg,transfer:me,toXYZ:Ag,fromXYZ:wg,luminanceCoefficients:Eg,outputColorSpaceConfig:{drawingBufferColorSpace:on}}});let Ts;class qb{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Ts===void 0&&(Ts=Ka("canvas")),Ts.width=t.width,Ts.height=t.height;const i=Ts.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Ts}return n.width>2048||n.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),n.toDataURL("image/jpeg",.6)):n.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const n=Ka("canvas");n.width=t.width,n.height=t.height;const i=n.getContext("2d");i.drawImage(t,0,0,t.width,t.height);const o=i.getImageData(0,0,t.width,t.height),s=o.data;for(let r=0;r<s.length;r++)s[r]=Bi(s[r]/255)*255;return i.putImageData(o,0,0),n}else if(t.data){const n=t.data.slice(0);for(let i=0;i<n.length;i++)n instanceof Uint8Array||n instanceof Uint8ClampedArray?n[i]=Math.floor(Bi(n[i]/255)*255):n[i]=Bi(n[i]);return{data:n,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let Jb=0;class XS{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Jb++}),this.uuid=Fi(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const i={uuid:this.uuid,url:""},o=this.data;if(o!==null){let s;if(Array.isArray(o)){s=[];for(let r=0,a=o.length;r<a;r++)o[r].isDataTexture?s.push(Df(o[r].image)):s.push(Df(o[r]))}else s=Df(o);i.url=s}return n||(t.images[this.uuid]=i),i}}function Df(e){return typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap?qb.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let Qb=0;class je extends Ur{constructor(t=je.DEFAULT_IMAGE,n=je.DEFAULT_MAPPING,i=Yo,o=Yo,s=we,r=so,a=an,c=xi,l=je.DEFAULT_ANISOTROPY,u=Di){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Qb++}),this.uuid=Fi(),this.name="",this.source=new XS(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=i,this.wrapT=o,this.magFilter=s,this.minFilter=r,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new Et(0,0),this.repeat=new Et(1,1),this.center=new Et(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Wt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),n||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==DS)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case si:t.x=t.x-Math.floor(t.x);break;case Yo:t.x=t.x<0?0:1;break;case Md:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case si:t.y=t.y-Math.floor(t.y);break;case Yo:t.y=t.y<0?0:1;break;case Md:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}je.DEFAULT_IMAGE=null;je.DEFAULT_MAPPING=DS;je.DEFAULT_ANISOTROPY=1;class de{constructor(t=0,n=0,i=0,o=1){de.prototype.isVector4=!0,this.x=t,this.y=n,this.z=i,this.w=o}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,n,i,o){return this.x=t,this.y=n,this.z=i,this.w=o,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;case 3:this.w=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this.w=t.w+n.w,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this.w+=t.w*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this.w=t.w-n.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const n=this.x,i=this.y,o=this.z,s=this.w,r=t.elements;return this.x=r[0]*n+r[4]*i+r[8]*o+r[12]*s,this.y=r[1]*n+r[5]*i+r[9]*o+r[13]*s,this.z=r[2]*n+r[6]*i+r[10]*o+r[14]*s,this.w=r[3]*n+r[7]*i+r[11]*o+r[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const n=Math.sqrt(1-t.w*t.w);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let n,i,o,s;const c=t.elements,l=c[0],u=c[4],f=c[8],h=c[1],d=c[5],p=c[9],m=c[2],g=c[6],_=c[10];if(Math.abs(u-h)<.01&&Math.abs(f-m)<.01&&Math.abs(p-g)<.01){if(Math.abs(u+h)<.1&&Math.abs(f+m)<.1&&Math.abs(p+g)<.1&&Math.abs(l+d+_-3)<.1)return this.set(1,0,0,0),this;n=Math.PI;const x=(l+1)/2,v=(d+1)/2,b=(_+1)/2,A=(u+h)/4,w=(f+m)/4,C=(p+g)/4;return x>v&&x>b?x<.01?(i=0,o=.707106781,s=.707106781):(i=Math.sqrt(x),o=A/i,s=w/i):v>b?v<.01?(i=.707106781,o=0,s=.707106781):(o=Math.sqrt(v),i=A/o,s=C/o):b<.01?(i=.707106781,o=.707106781,s=0):(s=Math.sqrt(b),i=w/s,o=C/s),this.set(i,o,s,n),this}let M=Math.sqrt((g-p)*(g-p)+(f-m)*(f-m)+(h-u)*(h-u));return Math.abs(M)<.001&&(M=1),this.x=(g-p)/M,this.y=(f-m)/M,this.z=(h-u)/M,this.w=Math.acos((l+d+_-1)/2),this}setFromMatrixPosition(t){const n=t.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this.w=n[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this.w=Math.max(t.w,Math.min(n.w,this.w)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this.w=Math.max(t,Math.min(n,this.w)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this.w+=(t.w-this.w)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this.w=t.w+(n.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this.w=t[n+3],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t[n+3]=this.w,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this.w=t.getW(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class jb extends Ur{constructor(t=1,n=1,i={}){super(),this.isRenderTarget=!0,this.width=t,this.height=n,this.depth=1,this.scissor=new de(0,0,t,n),this.scissorTest=!1,this.viewport=new de(0,0,t,n);const o={width:t,height:n,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:we,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);const s=new je(o,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);s.flipY=!1,s.generateMipmaps=i.generateMipmaps,s.internalFormat=i.internalFormat,this.textures=[];const r=i.count;for(let a=0;a<r;a++)this.textures[a]=s.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,n,i=1){if(this.width!==t||this.height!==n||this.depth!==i){this.width=t,this.height=n,this.depth=i;for(let o=0,s=this.textures.length;o<s;o++)this.textures[o].image.width=t,this.textures[o].image.height=n,this.textures[o].image.depth=i;this.dispose()}this.viewport.set(0,0,t,n),this.scissor.set(0,0,t,n)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let i=0,o=t.textures.length;i<o;i++)this.textures[i]=t.textures[i].clone(),this.textures[i].isRenderTargetTexture=!0;const n=Object.assign({},t.texture.image);return this.texture.source=new XS(n),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class vo extends jb{constructor(t=1,n=1,i={}){super(t,n,i),this.isWebGLRenderTarget=!0}}class YS extends je{constructor(t=null,n=1,i=1,o=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:n,height:i,depth:o},this.magFilter=pn,this.minFilter=pn,this.wrapR=Yo,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class tR extends je{constructor(t=null,n=1,i=1,o=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:n,height:i,depth:o},this.magFilter=pn,this.minFilter=pn,this.wrapR=Yo,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class gs{constructor(t=0,n=0,i=0,o=1){this.isQuaternion=!0,this._x=t,this._y=n,this._z=i,this._w=o}static slerpFlat(t,n,i,o,s,r,a){let c=i[o+0],l=i[o+1],u=i[o+2],f=i[o+3];const h=s[r+0],d=s[r+1],p=s[r+2],m=s[r+3];if(a===0){t[n+0]=c,t[n+1]=l,t[n+2]=u,t[n+3]=f;return}if(a===1){t[n+0]=h,t[n+1]=d,t[n+2]=p,t[n+3]=m;return}if(f!==m||c!==h||l!==d||u!==p){let g=1-a;const _=c*h+l*d+u*p+f*m,M=_>=0?1:-1,x=1-_*_;if(x>Number.EPSILON){const b=Math.sqrt(x),A=Math.atan2(b,_*M);g=Math.sin(g*A)/b,a=Math.sin(a*A)/b}const v=a*M;if(c=c*g+h*v,l=l*g+d*v,u=u*g+p*v,f=f*g+m*v,g===1-a){const b=1/Math.sqrt(c*c+l*l+u*u+f*f);c*=b,l*=b,u*=b,f*=b}}t[n]=c,t[n+1]=l,t[n+2]=u,t[n+3]=f}static multiplyQuaternionsFlat(t,n,i,o,s,r){const a=i[o],c=i[o+1],l=i[o+2],u=i[o+3],f=s[r],h=s[r+1],d=s[r+2],p=s[r+3];return t[n]=a*p+u*f+c*d-l*h,t[n+1]=c*p+u*h+l*f-a*d,t[n+2]=l*p+u*d+a*h-c*f,t[n+3]=u*p-a*f-c*h-l*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,n,i,o){return this._x=t,this._y=n,this._z=i,this._w=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,n=!0){const i=t._x,o=t._y,s=t._z,r=t._order,a=Math.cos,c=Math.sin,l=a(i/2),u=a(o/2),f=a(s/2),h=c(i/2),d=c(o/2),p=c(s/2);switch(r){case"XYZ":this._x=h*u*f+l*d*p,this._y=l*d*f-h*u*p,this._z=l*u*p+h*d*f,this._w=l*u*f-h*d*p;break;case"YXZ":this._x=h*u*f+l*d*p,this._y=l*d*f-h*u*p,this._z=l*u*p-h*d*f,this._w=l*u*f+h*d*p;break;case"ZXY":this._x=h*u*f-l*d*p,this._y=l*d*f+h*u*p,this._z=l*u*p+h*d*f,this._w=l*u*f-h*d*p;break;case"ZYX":this._x=h*u*f-l*d*p,this._y=l*d*f+h*u*p,this._z=l*u*p-h*d*f,this._w=l*u*f+h*d*p;break;case"YZX":this._x=h*u*f+l*d*p,this._y=l*d*f+h*u*p,this._z=l*u*p-h*d*f,this._w=l*u*f-h*d*p;break;case"XZY":this._x=h*u*f-l*d*p,this._y=l*d*f-h*u*p,this._z=l*u*p+h*d*f,this._w=l*u*f+h*d*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+r)}return n===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,n){const i=n/2,o=Math.sin(i);return this._x=t.x*o,this._y=t.y*o,this._z=t.z*o,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){const n=t.elements,i=n[0],o=n[4],s=n[8],r=n[1],a=n[5],c=n[9],l=n[2],u=n[6],f=n[10],h=i+a+f;if(h>0){const d=.5/Math.sqrt(h+1);this._w=.25/d,this._x=(u-c)*d,this._y=(s-l)*d,this._z=(r-o)*d}else if(i>a&&i>f){const d=2*Math.sqrt(1+i-a-f);this._w=(u-c)/d,this._x=.25*d,this._y=(o+r)/d,this._z=(s+l)/d}else if(a>f){const d=2*Math.sqrt(1+a-i-f);this._w=(s-l)/d,this._x=(o+r)/d,this._y=.25*d,this._z=(c+u)/d}else{const d=2*Math.sqrt(1+f-i-a);this._w=(r-o)/d,this._x=(s+l)/d,this._y=(c+u)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,n){let i=t.dot(n)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*n.z-t.z*n.y,this._y=t.z*n.x-t.x*n.z,this._z=t.x*n.y-t.y*n.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(fn(this.dot(t),-1,1)))}rotateTowards(t,n){const i=this.angleTo(t);if(i===0)return this;const o=Math.min(1,n/i);return this.slerp(t,o),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,n){const i=t._x,o=t._y,s=t._z,r=t._w,a=n._x,c=n._y,l=n._z,u=n._w;return this._x=i*u+r*a+o*l-s*c,this._y=o*u+r*c+s*a-i*l,this._z=s*u+r*l+i*c-o*a,this._w=r*u-i*a-o*c-s*l,this._onChangeCallback(),this}slerp(t,n){if(n===0)return this;if(n===1)return this.copy(t);const i=this._x,o=this._y,s=this._z,r=this._w;let a=r*t._w+i*t._x+o*t._y+s*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=r,this._x=i,this._y=o,this._z=s,this;const c=1-a*a;if(c<=Number.EPSILON){const d=1-n;return this._w=d*r+n*this._w,this._x=d*i+n*this._x,this._y=d*o+n*this._y,this._z=d*s+n*this._z,this.normalize(),this}const l=Math.sqrt(c),u=Math.atan2(l,a),f=Math.sin((1-n)*u)/l,h=Math.sin(n*u)/l;return this._w=r*f+this._w*h,this._x=i*f+this._x*h,this._y=o*f+this._y*h,this._z=s*f+this._z*h,this._onChangeCallback(),this}slerpQuaternions(t,n,i){return this.copy(t).slerp(n,i)}random(){const t=2*Math.PI*Math.random(),n=2*Math.PI*Math.random(),i=Math.random(),o=Math.sqrt(1-i),s=Math.sqrt(i);return this.set(o*Math.sin(t),o*Math.cos(t),s*Math.sin(n),s*Math.cos(n))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,n=0){return this._x=t[n],this._y=t[n+1],this._z=t[n+2],this._w=t[n+3],this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._w,t}fromBufferAttribute(t,n){return this._x=t.getX(n),this._y=t.getY(n),this._z=t.getZ(n),this._w=t.getW(n),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class P{constructor(t=0,n=0,i=0){P.prototype.isVector3=!0,this.x=t,this.y=n,this.z=i}set(t,n,i){return i===void 0&&(i=this.z),this.x=t,this.y=n,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,n){return this.x=t.x*n.x,this.y=t.y*n.y,this.z=t.z*n.z,this}applyEuler(t){return this.applyQuaternion(bg.setFromEuler(t))}applyAxisAngle(t,n){return this.applyQuaternion(bg.setFromAxisAngle(t,n))}applyMatrix3(t){const n=this.x,i=this.y,o=this.z,s=t.elements;return this.x=s[0]*n+s[3]*i+s[6]*o,this.y=s[1]*n+s[4]*i+s[7]*o,this.z=s[2]*n+s[5]*i+s[8]*o,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const n=this.x,i=this.y,o=this.z,s=t.elements,r=1/(s[3]*n+s[7]*i+s[11]*o+s[15]);return this.x=(s[0]*n+s[4]*i+s[8]*o+s[12])*r,this.y=(s[1]*n+s[5]*i+s[9]*o+s[13])*r,this.z=(s[2]*n+s[6]*i+s[10]*o+s[14])*r,this}applyQuaternion(t){const n=this.x,i=this.y,o=this.z,s=t.x,r=t.y,a=t.z,c=t.w,l=2*(r*o-a*i),u=2*(a*n-s*o),f=2*(s*i-r*n);return this.x=n+c*l+r*f-a*u,this.y=i+c*u+a*l-s*f,this.z=o+c*f+s*u-r*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const n=this.x,i=this.y,o=this.z,s=t.elements;return this.x=s[0]*n+s[4]*i+s[8]*o,this.y=s[1]*n+s[5]*i+s[9]*o,this.z=s[2]*n+s[6]*i+s[10]*o,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,n){const i=t.x,o=t.y,s=t.z,r=n.x,a=n.y,c=n.z;return this.x=o*c-s*a,this.y=s*r-i*c,this.z=i*a-o*r,this}projectOnVector(t){const n=t.lengthSq();if(n===0)return this.set(0,0,0);const i=t.dot(this)/n;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Nf.copy(this).projectOnVector(t),this.sub(Nf)}reflect(t){return this.sub(Nf.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(fn(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y,o=this.z-t.z;return n*n+i*i+o*o}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,n,i){const o=Math.sin(n)*t;return this.x=o*Math.sin(i),this.y=Math.cos(n)*t,this.z=o*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,n,i){return this.x=t*Math.sin(n),this.y=i,this.z=t*Math.cos(n),this}setFromMatrixPosition(t){const n=t.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this}setFromMatrixScale(t){const n=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),o=this.setFromMatrixColumn(t,2).length();return this.x=n,this.y=i,this.z=o,this}setFromMatrixColumn(t,n){return this.fromArray(t.elements,n*4)}setFromMatrix3Column(t,n){return this.fromArray(t.elements,n*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,n=Math.random()*2-1,i=Math.sqrt(1-n*n);return this.x=i*Math.cos(t),this.y=n,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Nf=new P,bg=new gs;class bo{constructor(t=new P(1/0,1/0,1/0),n=new P(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=n}set(t,n){return this.min.copy(t),this.max.copy(n),this}setFromArray(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n+=3)this.expandByPoint(Jn.fromArray(t,n));return this}setFromBufferAttribute(t){this.makeEmpty();for(let n=0,i=t.count;n<i;n++)this.expandByPoint(Jn.fromBufferAttribute(t,n));return this}setFromPoints(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n++)this.expandByPoint(t[n]);return this}setFromCenterAndSize(t,n){const i=Jn.copy(n).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,n=!1){return this.makeEmpty(),this.expandByObject(t,n)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,n=!1){t.updateWorldMatrix(!1,!1);const i=t.geometry;if(i!==void 0){const s=i.getAttribute("position");if(n===!0&&s!==void 0&&t.isInstancedMesh!==!0)for(let r=0,a=s.count;r<a;r++)t.isMesh===!0?t.getVertexPosition(r,Jn):Jn.fromBufferAttribute(s,r),Jn.applyMatrix4(t.matrixWorld),this.expandByPoint(Jn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Lc.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Lc.copy(i.boundingBox)),Lc.applyMatrix4(t.matrixWorld),this.union(Lc)}const o=t.children;for(let s=0,r=o.length;s<r;s++)this.expandByObject(o[s],n);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,n){return n.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Jn),Jn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let n,i;return t.normal.x>0?(n=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(n=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(n+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(n+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(n+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(n+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),n<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Xr),Pc.subVectors(this.max,Xr),As.subVectors(t.a,Xr),ws.subVectors(t.b,Xr),bs.subVectors(t.c,Xr),Zi.subVectors(ws,As),Ki.subVectors(bs,ws),Po.subVectors(As,bs);let n=[0,-Zi.z,Zi.y,0,-Ki.z,Ki.y,0,-Po.z,Po.y,Zi.z,0,-Zi.x,Ki.z,0,-Ki.x,Po.z,0,-Po.x,-Zi.y,Zi.x,0,-Ki.y,Ki.x,0,-Po.y,Po.x,0];return!Of(n,As,ws,bs,Pc)||(n=[1,0,0,0,1,0,0,0,1],!Of(n,As,ws,bs,Pc))?!1:(Dc.crossVectors(Zi,Ki),n=[Dc.x,Dc.y,Dc.z],Of(n,As,ws,bs,Pc))}clampPoint(t,n){return n.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Jn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Jn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(wi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),wi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),wi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),wi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),wi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),wi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),wi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),wi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(wi),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const wi=[new P,new P,new P,new P,new P,new P,new P,new P],Jn=new P,Lc=new bo,As=new P,ws=new P,bs=new P,Zi=new P,Ki=new P,Po=new P,Xr=new P,Pc=new P,Dc=new P,Do=new P;function Of(e,t,n,i,o){for(let s=0,r=e.length-3;s<=r;s+=3){Do.fromArray(e,s);const a=o.x*Math.abs(Do.x)+o.y*Math.abs(Do.y)+o.z*Math.abs(Do.z),c=t.dot(Do),l=n.dot(Do),u=i.dot(Do);if(Math.max(-Math.max(c,l,u),Math.min(c,l,u))>a)return!1}return!0}const eR=new bo,Yr=new P,Uf=new P;class _s{constructor(t=new P,n=-1){this.isSphere=!0,this.center=t,this.radius=n}set(t,n){return this.center.copy(t),this.radius=n,this}setFromPoints(t,n){const i=this.center;n!==void 0?i.copy(n):eR.setFromPoints(t).getCenter(i);let o=0;for(let s=0,r=t.length;s<r;s++)o=Math.max(o,i.distanceToSquared(t[s]));return this.radius=Math.sqrt(o),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const n=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=n*n}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,n){const i=this.center.distanceToSquared(t);return n.copy(t),i>this.radius*this.radius&&(n.sub(this.center).normalize(),n.multiplyScalar(this.radius).add(this.center)),n}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Yr.subVectors(t,this.center);const n=Yr.lengthSq();if(n>this.radius*this.radius){const i=Math.sqrt(n),o=(i-this.radius)*.5;this.center.addScaledVector(Yr,o/i),this.radius+=o}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Uf.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Yr.copy(t.center).add(Uf)),this.expandByPoint(Yr.copy(t.center).sub(Uf))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const bi=new P,Ff=new P,Nc=new P,qi=new P,Bf=new P,Oc=new P,kf=new P;class Wu{constructor(t=new P,n=new P(0,0,-1)){this.origin=t,this.direction=n}set(t,n){return this.origin.copy(t),this.direction.copy(n),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,n){return n.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,bi)),this}closestPointToPoint(t,n){n.subVectors(t,this.origin);const i=n.dot(this.direction);return i<0?n.copy(this.origin):n.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const n=bi.subVectors(t,this.origin).dot(this.direction);return n<0?this.origin.distanceToSquared(t):(bi.copy(this.origin).addScaledVector(this.direction,n),bi.distanceToSquared(t))}distanceSqToSegment(t,n,i,o){Ff.copy(t).add(n).multiplyScalar(.5),Nc.copy(n).sub(t).normalize(),qi.copy(this.origin).sub(Ff);const s=t.distanceTo(n)*.5,r=-this.direction.dot(Nc),a=qi.dot(this.direction),c=-qi.dot(Nc),l=qi.lengthSq(),u=Math.abs(1-r*r);let f,h,d,p;if(u>0)if(f=r*c-a,h=r*a-c,p=s*u,f>=0)if(h>=-p)if(h<=p){const m=1/u;f*=m,h*=m,d=f*(f+r*h+2*a)+h*(r*f+h+2*c)+l}else h=s,f=Math.max(0,-(r*h+a)),d=-f*f+h*(h+2*c)+l;else h=-s,f=Math.max(0,-(r*h+a)),d=-f*f+h*(h+2*c)+l;else h<=-p?(f=Math.max(0,-(-r*s+a)),h=f>0?-s:Math.min(Math.max(-s,-c),s),d=-f*f+h*(h+2*c)+l):h<=p?(f=0,h=Math.min(Math.max(-s,-c),s),d=h*(h+2*c)+l):(f=Math.max(0,-(r*s+a)),h=f>0?s:Math.min(Math.max(-s,-c),s),d=-f*f+h*(h+2*c)+l);else h=r>0?-s:s,f=Math.max(0,-(r*h+a)),d=-f*f+h*(h+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,f),o&&o.copy(Ff).addScaledVector(Nc,h),d}intersectSphere(t,n){bi.subVectors(t.center,this.origin);const i=bi.dot(this.direction),o=bi.dot(bi)-i*i,s=t.radius*t.radius;if(o>s)return null;const r=Math.sqrt(s-o),a=i-r,c=i+r;return c<0?null:a<0?this.at(c,n):this.at(a,n)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const n=t.normal.dot(this.direction);if(n===0)return t.distanceToPoint(this.origin)===0?0:null;const i=-(this.origin.dot(t.normal)+t.constant)/n;return i>=0?i:null}intersectPlane(t,n){const i=this.distanceToPlane(t);return i===null?null:this.at(i,n)}intersectsPlane(t){const n=t.distanceToPoint(this.origin);return n===0||t.normal.dot(this.direction)*n<0}intersectBox(t,n){let i,o,s,r,a,c;const l=1/this.direction.x,u=1/this.direction.y,f=1/this.direction.z,h=this.origin;return l>=0?(i=(t.min.x-h.x)*l,o=(t.max.x-h.x)*l):(i=(t.max.x-h.x)*l,o=(t.min.x-h.x)*l),u>=0?(s=(t.min.y-h.y)*u,r=(t.max.y-h.y)*u):(s=(t.max.y-h.y)*u,r=(t.min.y-h.y)*u),i>r||s>o||((s>i||isNaN(i))&&(i=s),(r<o||isNaN(o))&&(o=r),f>=0?(a=(t.min.z-h.z)*f,c=(t.max.z-h.z)*f):(a=(t.max.z-h.z)*f,c=(t.min.z-h.z)*f),i>c||a>o)||((a>i||i!==i)&&(i=a),(c<o||o!==o)&&(o=c),o<0)?null:this.at(i>=0?i:o,n)}intersectsBox(t){return this.intersectBox(t,bi)!==null}intersectTriangle(t,n,i,o,s){Bf.subVectors(n,t),Oc.subVectors(i,t),kf.crossVectors(Bf,Oc);let r=this.direction.dot(kf),a;if(r>0){if(o)return null;a=1}else if(r<0)a=-1,r=-r;else return null;qi.subVectors(this.origin,t);const c=a*this.direction.dot(Oc.crossVectors(qi,Oc));if(c<0)return null;const l=a*this.direction.dot(Bf.cross(qi));if(l<0||c+l>r)return null;const u=-a*qi.dot(kf);return u<0?null:this.at(u/r,s)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class ie{constructor(t,n,i,o,s,r,a,c,l,u,f,h,d,p,m,g){ie.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,n,i,o,s,r,a,c,l,u,f,h,d,p,m,g)}set(t,n,i,o,s,r,a,c,l,u,f,h,d,p,m,g){const _=this.elements;return _[0]=t,_[4]=n,_[8]=i,_[12]=o,_[1]=s,_[5]=r,_[9]=a,_[13]=c,_[2]=l,_[6]=u,_[10]=f,_[14]=h,_[3]=d,_[7]=p,_[11]=m,_[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new ie().fromArray(this.elements)}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],n[9]=i[9],n[10]=i[10],n[11]=i[11],n[12]=i[12],n[13]=i[13],n[14]=i[14],n[15]=i[15],this}copyPosition(t){const n=this.elements,i=t.elements;return n[12]=i[12],n[13]=i[13],n[14]=i[14],this}setFromMatrix3(t){const n=t.elements;return this.set(n[0],n[3],n[6],0,n[1],n[4],n[7],0,n[2],n[5],n[8],0,0,0,0,1),this}extractBasis(t,n,i){return t.setFromMatrixColumn(this,0),n.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,n,i){return this.set(t.x,n.x,i.x,0,t.y,n.y,i.y,0,t.z,n.z,i.z,0,0,0,0,1),this}extractRotation(t){const n=this.elements,i=t.elements,o=1/Rs.setFromMatrixColumn(t,0).length(),s=1/Rs.setFromMatrixColumn(t,1).length(),r=1/Rs.setFromMatrixColumn(t,2).length();return n[0]=i[0]*o,n[1]=i[1]*o,n[2]=i[2]*o,n[3]=0,n[4]=i[4]*s,n[5]=i[5]*s,n[6]=i[6]*s,n[7]=0,n[8]=i[8]*r,n[9]=i[9]*r,n[10]=i[10]*r,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromEuler(t){const n=this.elements,i=t.x,o=t.y,s=t.z,r=Math.cos(i),a=Math.sin(i),c=Math.cos(o),l=Math.sin(o),u=Math.cos(s),f=Math.sin(s);if(t.order==="XYZ"){const h=r*u,d=r*f,p=a*u,m=a*f;n[0]=c*u,n[4]=-c*f,n[8]=l,n[1]=d+p*l,n[5]=h-m*l,n[9]=-a*c,n[2]=m-h*l,n[6]=p+d*l,n[10]=r*c}else if(t.order==="YXZ"){const h=c*u,d=c*f,p=l*u,m=l*f;n[0]=h+m*a,n[4]=p*a-d,n[8]=r*l,n[1]=r*f,n[5]=r*u,n[9]=-a,n[2]=d*a-p,n[6]=m+h*a,n[10]=r*c}else if(t.order==="ZXY"){const h=c*u,d=c*f,p=l*u,m=l*f;n[0]=h-m*a,n[4]=-r*f,n[8]=p+d*a,n[1]=d+p*a,n[5]=r*u,n[9]=m-h*a,n[2]=-r*l,n[6]=a,n[10]=r*c}else if(t.order==="ZYX"){const h=r*u,d=r*f,p=a*u,m=a*f;n[0]=c*u,n[4]=p*l-d,n[8]=h*l+m,n[1]=c*f,n[5]=m*l+h,n[9]=d*l-p,n[2]=-l,n[6]=a*c,n[10]=r*c}else if(t.order==="YZX"){const h=r*c,d=r*l,p=a*c,m=a*l;n[0]=c*u,n[4]=m-h*f,n[8]=p*f+d,n[1]=f,n[5]=r*u,n[9]=-a*u,n[2]=-l*u,n[6]=d*f+p,n[10]=h-m*f}else if(t.order==="XZY"){const h=r*c,d=r*l,p=a*c,m=a*l;n[0]=c*u,n[4]=-f,n[8]=l*u,n[1]=h*f+m,n[5]=r*u,n[9]=d*f-p,n[2]=p*f-d,n[6]=a*u,n[10]=m*f+h}return n[3]=0,n[7]=0,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromQuaternion(t){return this.compose(nR,t,iR)}lookAt(t,n,i){const o=this.elements;return bn.subVectors(t,n),bn.lengthSq()===0&&(bn.z=1),bn.normalize(),Ji.crossVectors(i,bn),Ji.lengthSq()===0&&(Math.abs(i.z)===1?bn.x+=1e-4:bn.z+=1e-4,bn.normalize(),Ji.crossVectors(i,bn)),Ji.normalize(),Uc.crossVectors(bn,Ji),o[0]=Ji.x,o[4]=Uc.x,o[8]=bn.x,o[1]=Ji.y,o[5]=Uc.y,o[9]=bn.y,o[2]=Ji.z,o[6]=Uc.z,o[10]=bn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,o=n.elements,s=this.elements,r=i[0],a=i[4],c=i[8],l=i[12],u=i[1],f=i[5],h=i[9],d=i[13],p=i[2],m=i[6],g=i[10],_=i[14],M=i[3],x=i[7],v=i[11],b=i[15],A=o[0],w=o[4],C=o[8],y=o[12],S=o[1],I=o[5],F=o[9],U=o[13],B=o[2],$=o[6],H=o[10],K=o[14],G=o[3],et=o[7],ct=o[11],dt=o[15];return s[0]=r*A+a*S+c*B+l*G,s[4]=r*w+a*I+c*$+l*et,s[8]=r*C+a*F+c*H+l*ct,s[12]=r*y+a*U+c*K+l*dt,s[1]=u*A+f*S+h*B+d*G,s[5]=u*w+f*I+h*$+d*et,s[9]=u*C+f*F+h*H+d*ct,s[13]=u*y+f*U+h*K+d*dt,s[2]=p*A+m*S+g*B+_*G,s[6]=p*w+m*I+g*$+_*et,s[10]=p*C+m*F+g*H+_*ct,s[14]=p*y+m*U+g*K+_*dt,s[3]=M*A+x*S+v*B+b*G,s[7]=M*w+x*I+v*$+b*et,s[11]=M*C+x*F+v*H+b*ct,s[15]=M*y+x*U+v*K+b*dt,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[4]*=t,n[8]*=t,n[12]*=t,n[1]*=t,n[5]*=t,n[9]*=t,n[13]*=t,n[2]*=t,n[6]*=t,n[10]*=t,n[14]*=t,n[3]*=t,n[7]*=t,n[11]*=t,n[15]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[4],o=t[8],s=t[12],r=t[1],a=t[5],c=t[9],l=t[13],u=t[2],f=t[6],h=t[10],d=t[14],p=t[3],m=t[7],g=t[11],_=t[15];return p*(+s*c*f-o*l*f-s*a*h+i*l*h+o*a*d-i*c*d)+m*(+n*c*d-n*l*h+s*r*h-o*r*d+o*l*u-s*c*u)+g*(+n*l*f-n*a*d-s*r*f+i*r*d+s*a*u-i*l*u)+_*(-o*a*u-n*c*f+n*a*h+o*r*f-i*r*h+i*c*u)}transpose(){const t=this.elements;let n;return n=t[1],t[1]=t[4],t[4]=n,n=t[2],t[2]=t[8],t[8]=n,n=t[6],t[6]=t[9],t[9]=n,n=t[3],t[3]=t[12],t[12]=n,n=t[7],t[7]=t[13],t[13]=n,n=t[11],t[11]=t[14],t[14]=n,this}setPosition(t,n,i){const o=this.elements;return t.isVector3?(o[12]=t.x,o[13]=t.y,o[14]=t.z):(o[12]=t,o[13]=n,o[14]=i),this}invert(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8],f=t[9],h=t[10],d=t[11],p=t[12],m=t[13],g=t[14],_=t[15],M=f*g*l-m*h*l+m*c*d-a*g*d-f*c*_+a*h*_,x=p*h*l-u*g*l-p*c*d+r*g*d+u*c*_-r*h*_,v=u*m*l-p*f*l+p*a*d-r*m*d-u*a*_+r*f*_,b=p*f*c-u*m*c-p*a*h+r*m*h+u*a*g-r*f*g,A=n*M+i*x+o*v+s*b;if(A===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const w=1/A;return t[0]=M*w,t[1]=(m*h*s-f*g*s-m*o*d+i*g*d+f*o*_-i*h*_)*w,t[2]=(a*g*s-m*c*s+m*o*l-i*g*l-a*o*_+i*c*_)*w,t[3]=(f*c*s-a*h*s-f*o*l+i*h*l+a*o*d-i*c*d)*w,t[4]=x*w,t[5]=(u*g*s-p*h*s+p*o*d-n*g*d-u*o*_+n*h*_)*w,t[6]=(p*c*s-r*g*s-p*o*l+n*g*l+r*o*_-n*c*_)*w,t[7]=(r*h*s-u*c*s+u*o*l-n*h*l-r*o*d+n*c*d)*w,t[8]=v*w,t[9]=(p*f*s-u*m*s-p*i*d+n*m*d+u*i*_-n*f*_)*w,t[10]=(r*m*s-p*a*s+p*i*l-n*m*l-r*i*_+n*a*_)*w,t[11]=(u*a*s-r*f*s-u*i*l+n*f*l+r*i*d-n*a*d)*w,t[12]=b*w,t[13]=(u*m*o-p*f*o+p*i*h-n*m*h-u*i*g+n*f*g)*w,t[14]=(p*a*o-r*m*o-p*i*c+n*m*c+r*i*g-n*a*g)*w,t[15]=(r*f*o-u*a*o+u*i*c-n*f*c-r*i*h+n*a*h)*w,this}scale(t){const n=this.elements,i=t.x,o=t.y,s=t.z;return n[0]*=i,n[4]*=o,n[8]*=s,n[1]*=i,n[5]*=o,n[9]*=s,n[2]*=i,n[6]*=o,n[10]*=s,n[3]*=i,n[7]*=o,n[11]*=s,this}getMaxScaleOnAxis(){const t=this.elements,n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],o=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(n,i,o))}makeTranslation(t,n,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,n,0,0,1,i,0,0,0,1),this}makeRotationX(t){const n=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,n,-i,0,0,i,n,0,0,0,0,1),this}makeRotationY(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,0,i,0,0,1,0,0,-i,0,n,0,0,0,0,1),this}makeRotationZ(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,0,i,n,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,n){const i=Math.cos(n),o=Math.sin(n),s=1-i,r=t.x,a=t.y,c=t.z,l=s*r,u=s*a;return this.set(l*r+i,l*a-o*c,l*c+o*a,0,l*a+o*c,u*a+i,u*c-o*r,0,l*c-o*a,u*c+o*r,s*c*c+i,0,0,0,0,1),this}makeScale(t,n,i){return this.set(t,0,0,0,0,n,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,n,i,o,s,r){return this.set(1,i,s,0,t,1,r,0,n,o,1,0,0,0,0,1),this}compose(t,n,i){const o=this.elements,s=n._x,r=n._y,a=n._z,c=n._w,l=s+s,u=r+r,f=a+a,h=s*l,d=s*u,p=s*f,m=r*u,g=r*f,_=a*f,M=c*l,x=c*u,v=c*f,b=i.x,A=i.y,w=i.z;return o[0]=(1-(m+_))*b,o[1]=(d+v)*b,o[2]=(p-x)*b,o[3]=0,o[4]=(d-v)*A,o[5]=(1-(h+_))*A,o[6]=(g+M)*A,o[7]=0,o[8]=(p+x)*w,o[9]=(g-M)*w,o[10]=(1-(h+m))*w,o[11]=0,o[12]=t.x,o[13]=t.y,o[14]=t.z,o[15]=1,this}decompose(t,n,i){const o=this.elements;let s=Rs.set(o[0],o[1],o[2]).length();const r=Rs.set(o[4],o[5],o[6]).length(),a=Rs.set(o[8],o[9],o[10]).length();this.determinant()<0&&(s=-s),t.x=o[12],t.y=o[13],t.z=o[14],Qn.copy(this);const l=1/s,u=1/r,f=1/a;return Qn.elements[0]*=l,Qn.elements[1]*=l,Qn.elements[2]*=l,Qn.elements[4]*=u,Qn.elements[5]*=u,Qn.elements[6]*=u,Qn.elements[8]*=f,Qn.elements[9]*=f,Qn.elements[10]*=f,n.setFromRotationMatrix(Qn),i.x=s,i.y=r,i.z=a,this}makePerspective(t,n,i,o,s,r,a=Ni){const c=this.elements,l=2*s/(n-t),u=2*s/(i-o),f=(n+t)/(n-t),h=(i+o)/(i-o);let d,p;if(a===Ni)d=-(r+s)/(r-s),p=-2*r*s/(r-s);else if(a===Zl)d=-r/(r-s),p=-r*s/(r-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=l,c[4]=0,c[8]=f,c[12]=0,c[1]=0,c[5]=u,c[9]=h,c[13]=0,c[2]=0,c[6]=0,c[10]=d,c[14]=p,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,n,i,o,s,r,a=Ni){const c=this.elements,l=1/(n-t),u=1/(i-o),f=1/(r-s),h=(n+t)*l,d=(i+o)*u;let p,m;if(a===Ni)p=(r+s)*f,m=-2*f;else if(a===Zl)p=s*f,m=-1*f;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-h,c[1]=0,c[5]=2*u,c[9]=0,c[13]=-d,c[2]=0,c[6]=0,c[10]=m,c[14]=-p,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){const n=this.elements,i=t.elements;for(let o=0;o<16;o++)if(n[o]!==i[o])return!1;return!0}fromArray(t,n=0){for(let i=0;i<16;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t[n+9]=i[9],t[n+10]=i[10],t[n+11]=i[11],t[n+12]=i[12],t[n+13]=i[13],t[n+14]=i[14],t[n+15]=i[15],t}}const Rs=new P,Qn=new ie,nR=new P(0,0,0),iR=new P(1,1,1),Ji=new P,Uc=new P,bn=new P,Rg=new ie,Cg=new gs;class ri{constructor(t=0,n=0,i=0,o=ri.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=i,this._order=o}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,n,i,o=this._order){return this._x=t,this._y=n,this._z=i,this._order=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,n=this._order,i=!0){const o=t.elements,s=o[0],r=o[4],a=o[8],c=o[1],l=o[5],u=o[9],f=o[2],h=o[6],d=o[10];switch(n){case"XYZ":this._y=Math.asin(fn(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,d),this._z=Math.atan2(-r,s)):(this._x=Math.atan2(h,l),this._z=0);break;case"YXZ":this._x=Math.asin(-fn(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-f,s),this._z=0);break;case"ZXY":this._x=Math.asin(fn(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(-f,d),this._z=Math.atan2(-r,l)):(this._y=0,this._z=Math.atan2(c,s));break;case"ZYX":this._y=Math.asin(-fn(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(h,d),this._z=Math.atan2(c,s)):(this._x=0,this._z=Math.atan2(-r,l));break;case"YZX":this._z=Math.asin(fn(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,l),this._y=Math.atan2(-f,s)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-fn(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(h,l),this._y=Math.atan2(a,s)):(this._x=Math.atan2(-u,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+n)}return this._order=n,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,n,i){return Rg.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Rg,n,i)}setFromVector3(t,n=this._order){return this.set(t.x,t.y,t.z,n)}reorder(t){return Cg.setFromEuler(this),this.setFromQuaternion(Cg,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}ri.DEFAULT_ORDER="XYZ";class Ap{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let oR=0;const Ig=new P,Cs=new gs,Ri=new ie,Fc=new P,$r=new P,sR=new P,rR=new gs,Lg=new P(1,0,0),Pg=new P(0,1,0),Dg=new P(0,0,1),Ng={type:"added"},aR={type:"removed"},Is={type:"childadded",child:null},Hf={type:"childremoved",child:null};class Te extends Ur{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:oR++}),this.uuid=Fi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Te.DEFAULT_UP.clone();const t=new P,n=new ri,i=new gs,o=new P(1,1,1);function s(){i.setFromEuler(n,!1)}function r(){n.setFromQuaternion(i,void 0,!1)}n._onChange(s),i._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:o},modelViewMatrix:{value:new ie},normalMatrix:{value:new Wt}}),this.matrix=new ie,this.matrixWorld=new ie,this.matrixAutoUpdate=Te.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Te.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ap,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,n){this.quaternion.setFromAxisAngle(t,n)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,n){return Cs.setFromAxisAngle(t,n),this.quaternion.multiply(Cs),this}rotateOnWorldAxis(t,n){return Cs.setFromAxisAngle(t,n),this.quaternion.premultiply(Cs),this}rotateX(t){return this.rotateOnAxis(Lg,t)}rotateY(t){return this.rotateOnAxis(Pg,t)}rotateZ(t){return this.rotateOnAxis(Dg,t)}translateOnAxis(t,n){return Ig.copy(t).applyQuaternion(this.quaternion),this.position.add(Ig.multiplyScalar(n)),this}translateX(t){return this.translateOnAxis(Lg,t)}translateY(t){return this.translateOnAxis(Pg,t)}translateZ(t){return this.translateOnAxis(Dg,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Ri.copy(this.matrixWorld).invert())}lookAt(t,n,i){t.isVector3?Fc.copy(t):Fc.set(t,n,i);const o=this.parent;this.updateWorldMatrix(!0,!1),$r.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Ri.lookAt($r,Fc,this.up):Ri.lookAt(Fc,$r,this.up),this.quaternion.setFromRotationMatrix(Ri),o&&(Ri.extractRotation(o.matrixWorld),Cs.setFromRotationMatrix(Ri),this.quaternion.premultiply(Cs.invert()))}add(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.add(arguments[n]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Ng),Is.child=t,this.dispatchEvent(Is),Is.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}const n=this.children.indexOf(t);return n!==-1&&(t.parent=null,this.children.splice(n,1),t.dispatchEvent(aR),Hf.child=t,this.dispatchEvent(Hf),Hf.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Ri.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Ri.multiply(t.parent.matrixWorld)),t.applyMatrix4(Ri),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Ng),Is.child=t,this.dispatchEvent(Is),Is.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,n){if(this[t]===n)return this;for(let i=0,o=this.children.length;i<o;i++){const r=this.children[i].getObjectByProperty(t,n);if(r!==void 0)return r}}getObjectsByProperty(t,n,i=[]){this[t]===n&&i.push(this);const o=this.children;for(let s=0,r=o.length;s<r;s++)o[s].getObjectsByProperty(t,n,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose($r,t,sR),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose($r,rR,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const n=this.matrixWorld.elements;return t.set(n[8],n[9],n[10]).normalize()}raycast(){}traverse(t){t(this);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].traverseVisible(t)}traverseAncestors(t){const n=this.parent;n!==null&&(t(n),n.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].updateMatrixWorld(t)}updateWorldMatrix(t,n){const i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),n===!0){const o=this.children;for(let s=0,r=o.length;s<r;s++)o[s].updateWorldMatrix(!1,!0)}}toJSON(t){const n=t===void 0||typeof t=="string",i={};n&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const o={};o.uuid=this.uuid,o.type=this.type,this.name!==""&&(o.name=this.name),this.castShadow===!0&&(o.castShadow=!0),this.receiveShadow===!0&&(o.receiveShadow=!0),this.visible===!1&&(o.visible=!1),this.frustumCulled===!1&&(o.frustumCulled=!1),this.renderOrder!==0&&(o.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(o.userData=this.userData),o.layers=this.layers.mask,o.matrix=this.matrix.toArray(),o.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(o.matrixAutoUpdate=!1),this.isInstancedMesh&&(o.type="InstancedMesh",o.count=this.count,o.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(o.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(o.type="BatchedMesh",o.perObjectFrustumCulled=this.perObjectFrustumCulled,o.sortObjects=this.sortObjects,o.drawRanges=this._drawRanges,o.reservedRanges=this._reservedRanges,o.visibility=this._visibility,o.active=this._active,o.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),o.maxInstanceCount=this._maxInstanceCount,o.maxVertexCount=this._maxVertexCount,o.maxIndexCount=this._maxIndexCount,o.geometryInitialized=this._geometryInitialized,o.geometryCount=this._geometryCount,o.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(o.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(o.boundingSphere={center:o.boundingSphere.center.toArray(),radius:o.boundingSphere.radius}),this.boundingBox!==null&&(o.boundingBox={min:o.boundingBox.min.toArray(),max:o.boundingBox.max.toArray()}));function s(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?o.background=this.background.toJSON():this.background.isTexture&&(o.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(o.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){o.geometry=s(t.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const c=a.shapes;if(Array.isArray(c))for(let l=0,u=c.length;l<u;l++){const f=c[l];s(t.shapes,f)}else s(t.shapes,c)}}if(this.isSkinnedMesh&&(o.bindMode=this.bindMode,o.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),o.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(s(t.materials,this.material[c]));o.material=a}else o.material=s(t.materials,this.material);if(this.children.length>0){o.children=[];for(let a=0;a<this.children.length;a++)o.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){o.animations=[];for(let a=0;a<this.animations.length;a++){const c=this.animations[a];o.animations.push(s(t.animations,c))}}if(n){const a=r(t.geometries),c=r(t.materials),l=r(t.textures),u=r(t.images),f=r(t.shapes),h=r(t.skeletons),d=r(t.animations),p=r(t.nodes);a.length>0&&(i.geometries=a),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),u.length>0&&(i.images=u),f.length>0&&(i.shapes=f),h.length>0&&(i.skeletons=h),d.length>0&&(i.animations=d),p.length>0&&(i.nodes=p)}return i.object=o,i;function r(a){const c=[];for(const l in a){const u=a[l];delete u.metadata,c.push(u)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,n=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),n===!0)for(let i=0;i<t.children.length;i++){const o=t.children[i];this.add(o.clone())}return this}}Te.DEFAULT_UP=new P(0,1,0);Te.DEFAULT_MATRIX_AUTO_UPDATE=!0;Te.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const jn=new P,Ci=new P,zf=new P,Ii=new P,Ls=new P,Ps=new P,Og=new P,Gf=new P,Wf=new P,Vf=new P,Xf=new de,Yf=new de,$f=new de;class Hn{constructor(t=new P,n=new P,i=new P){this.a=t,this.b=n,this.c=i}static getNormal(t,n,i,o){o.subVectors(i,n),jn.subVectors(t,n),o.cross(jn);const s=o.lengthSq();return s>0?o.multiplyScalar(1/Math.sqrt(s)):o.set(0,0,0)}static getBarycoord(t,n,i,o,s){jn.subVectors(o,n),Ci.subVectors(i,n),zf.subVectors(t,n);const r=jn.dot(jn),a=jn.dot(Ci),c=jn.dot(zf),l=Ci.dot(Ci),u=Ci.dot(zf),f=r*l-a*a;if(f===0)return s.set(0,0,0),null;const h=1/f,d=(l*c-a*u)*h,p=(r*u-a*c)*h;return s.set(1-d-p,p,d)}static containsPoint(t,n,i,o){return this.getBarycoord(t,n,i,o,Ii)===null?!1:Ii.x>=0&&Ii.y>=0&&Ii.x+Ii.y<=1}static getInterpolation(t,n,i,o,s,r,a,c){return this.getBarycoord(t,n,i,o,Ii)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(s,Ii.x),c.addScaledVector(r,Ii.y),c.addScaledVector(a,Ii.z),c)}static getInterpolatedAttribute(t,n,i,o,s,r){return Xf.setScalar(0),Yf.setScalar(0),$f.setScalar(0),Xf.fromBufferAttribute(t,n),Yf.fromBufferAttribute(t,i),$f.fromBufferAttribute(t,o),r.setScalar(0),r.addScaledVector(Xf,s.x),r.addScaledVector(Yf,s.y),r.addScaledVector($f,s.z),r}static isFrontFacing(t,n,i,o){return jn.subVectors(i,n),Ci.subVectors(t,n),jn.cross(Ci).dot(o)<0}set(t,n,i){return this.a.copy(t),this.b.copy(n),this.c.copy(i),this}setFromPointsAndIndices(t,n,i,o){return this.a.copy(t[n]),this.b.copy(t[i]),this.c.copy(t[o]),this}setFromAttributeAndIndices(t,n,i,o){return this.a.fromBufferAttribute(t,n),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,o),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return jn.subVectors(this.c,this.b),Ci.subVectors(this.a,this.b),jn.cross(Ci).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return Hn.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return Hn.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,i,o,s){return Hn.getInterpolation(t,this.a,this.b,this.c,n,i,o,s)}containsPoint(t){return Hn.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return Hn.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,n){const i=this.a,o=this.b,s=this.c;let r,a;Ls.subVectors(o,i),Ps.subVectors(s,i),Gf.subVectors(t,i);const c=Ls.dot(Gf),l=Ps.dot(Gf);if(c<=0&&l<=0)return n.copy(i);Wf.subVectors(t,o);const u=Ls.dot(Wf),f=Ps.dot(Wf);if(u>=0&&f<=u)return n.copy(o);const h=c*f-u*l;if(h<=0&&c>=0&&u<=0)return r=c/(c-u),n.copy(i).addScaledVector(Ls,r);Vf.subVectors(t,s);const d=Ls.dot(Vf),p=Ps.dot(Vf);if(p>=0&&d<=p)return n.copy(s);const m=d*l-c*p;if(m<=0&&l>=0&&p<=0)return a=l/(l-p),n.copy(i).addScaledVector(Ps,a);const g=u*p-d*f;if(g<=0&&f-u>=0&&d-p>=0)return Og.subVectors(s,o),a=(f-u)/(f-u+(d-p)),n.copy(o).addScaledVector(Og,a);const _=1/(g+m+h);return r=m*_,a=h*_,n.copy(i).addScaledVector(Ls,r).addScaledVector(Ps,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const $S={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Qi={h:0,s:0,l:0},Bc={h:0,s:0,l:0};function Zf(e,t,n){return n<0&&(n+=1),n>1&&(n-=1),n<1/6?e+(t-e)*6*n:n<1/2?t:n<2/3?e+(t-e)*6*(2/3-n):e}class Y{constructor(t,n,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,n,i)}set(t,n,i){if(n===void 0&&i===void 0){const o=t;o&&o.isColor?this.copy(o):typeof o=="number"?this.setHex(o):typeof o=="string"&&this.setStyle(o)}else this.setRGB(t,n,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,n=on){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,ne.toWorkingColorSpace(this,n),this}setRGB(t,n,i,o=ne.workingColorSpace){return this.r=t,this.g=n,this.b=i,ne.toWorkingColorSpace(this,o),this}setHSL(t,n,i,o=ne.workingColorSpace){if(t=Tp(t,1),n=fn(n,0,1),i=fn(i,0,1),n===0)this.r=this.g=this.b=i;else{const s=i<=.5?i*(1+n):i+n-i*n,r=2*i-s;this.r=Zf(r,s,t+1/3),this.g=Zf(r,s,t),this.b=Zf(r,s,t-1/3)}return ne.toWorkingColorSpace(this,o),this}setStyle(t,n=on){function i(s){s!==void 0&&parseFloat(s)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let o;if(o=/^(\w+)\(([^\)]*)\)/.exec(t)){let s;const r=o[1],a=o[2];switch(r){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,n);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,n);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,n);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(o=/^\#([A-Fa-f\d]+)$/.exec(t)){const s=o[1],r=s.length;if(r===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,n);if(r===6)return this.setHex(parseInt(s,16),n);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,n);return this}setColorName(t,n=on){const i=$S[t.toLowerCase()];return i!==void 0?this.setHex(i,n):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Bi(t.r),this.g=Bi(t.g),this.b=Bi(t.b),this}copyLinearToSRGB(t){return this.r=ar(t.r),this.g=ar(t.g),this.b=ar(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=on){return ne.fromWorkingColorSpace(nn.copy(this),t),Math.round(fn(nn.r*255,0,255))*65536+Math.round(fn(nn.g*255,0,255))*256+Math.round(fn(nn.b*255,0,255))}getHexString(t=on){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,n=ne.workingColorSpace){ne.fromWorkingColorSpace(nn.copy(this),n);const i=nn.r,o=nn.g,s=nn.b,r=Math.max(i,o,s),a=Math.min(i,o,s);let c,l;const u=(a+r)/2;if(a===r)c=0,l=0;else{const f=r-a;switch(l=u<=.5?f/(r+a):f/(2-r-a),r){case i:c=(o-s)/f+(o<s?6:0);break;case o:c=(s-i)/f+2;break;case s:c=(i-o)/f+4;break}c/=6}return t.h=c,t.s=l,t.l=u,t}getRGB(t,n=ne.workingColorSpace){return ne.fromWorkingColorSpace(nn.copy(this),n),t.r=nn.r,t.g=nn.g,t.b=nn.b,t}getStyle(t=on){ne.fromWorkingColorSpace(nn.copy(this),t);const n=nn.r,i=nn.g,o=nn.b;return t!==on?`color(${t} ${n.toFixed(3)} ${i.toFixed(3)} ${o.toFixed(3)})`:`rgb(${Math.round(n*255)},${Math.round(i*255)},${Math.round(o*255)})`}offsetHSL(t,n,i){return this.getHSL(Qi),this.setHSL(Qi.h+t,Qi.s+n,Qi.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,n){return this.r=t.r+n.r,this.g=t.g+n.g,this.b=t.b+n.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,n){return this.r+=(t.r-this.r)*n,this.g+=(t.g-this.g)*n,this.b+=(t.b-this.b)*n,this}lerpColors(t,n,i){return this.r=t.r+(n.r-t.r)*i,this.g=t.g+(n.g-t.g)*i,this.b=t.b+(n.b-t.b)*i,this}lerpHSL(t,n){this.getHSL(Qi),t.getHSL(Bc);const i=Ia(Qi.h,Bc.h,n),o=Ia(Qi.s,Bc.s,n),s=Ia(Qi.l,Bc.l,n);return this.setHSL(i,o,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const n=this.r,i=this.g,o=this.b,s=t.elements;return this.r=s[0]*n+s[3]*i+s[6]*o,this.g=s[1]*n+s[4]*i+s[7]*o,this.b=s[2]*n+s[5]*i+s[8]*o,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,n=0){return this.r=t[n],this.g=t[n+1],this.b=t[n+2],this}toArray(t=[],n=0){return t[n]=this.r,t[n+1]=this.g,t[n+2]=this.b,t}fromBufferAttribute(t,n){return this.r=t.getX(n),this.g=t.getY(n),this.b=t.getZ(n),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const nn=new Y;Y.NAMES=$S;let cR=0;class Vi extends Ur{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:cR++}),this.uuid=Fi(),this.name="",this.blending=sr,this.side=Mo,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=ad,this.blendDst=cd,this.blendEquation=Vo,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Y(0,0,0),this.blendAlpha=0,this.depthFunc=mr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Mg,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Es,this.stencilZFail=Es,this.stencilZPass=Es,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const n in t){const i=t[n];if(i===void 0){console.warn(`THREE.Material: parameter '${n}' has value of undefined.`);continue}const o=this[n];if(o===void 0){console.warn(`THREE.Material: '${n}' is not a property of THREE.${this.type}.`);continue}o&&o.isColor?o.set(i):o&&o.isVector3&&i&&i.isVector3?o.copy(i):this[n]=i}}toJSON(t){const n=t===void 0||typeof t=="string";n&&(t={textures:{},images:{}});const i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==sr&&(i.blending=this.blending),this.side!==Mo&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==ad&&(i.blendSrc=this.blendSrc),this.blendDst!==cd&&(i.blendDst=this.blendDst),this.blendEquation!==Vo&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==mr&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Mg&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Es&&(i.stencilFail=this.stencilFail),this.stencilZFail!==Es&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==Es&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function o(s){const r=[];for(const a in s){const c=s[a];delete c.metadata,r.push(c)}return r}if(n){const s=o(t.textures),r=o(t.images);s.length>0&&(i.textures=s),r.length>0&&(i.images=r)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const n=t.clippingPlanes;let i=null;if(n!==null){const o=n.length;i=new Array(o);for(let s=0;s!==o;++s)i[s]=n[s].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Je extends Vi{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new Y(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ri,this.combine=mp,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const Ne=new P,kc=new Et;class wt{constructor(t,n,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=n,this.count=t!==void 0?t.length/n:0,this.normalized=i,this.usage=Xd,this.updateRanges=[],this.gpuType=mi,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,n){this.updateRanges.push({start:t,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,n,i){t*=this.itemSize,i*=n.itemSize;for(let o=0,s=this.itemSize;o<s;o++)this.array[t+o]=n.array[i+o];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let n=0,i=this.count;n<i;n++)kc.fromBufferAttribute(this,n),kc.applyMatrix3(t),this.setXY(n,kc.x,kc.y);else if(this.itemSize===3)for(let n=0,i=this.count;n<i;n++)Ne.fromBufferAttribute(this,n),Ne.applyMatrix3(t),this.setXYZ(n,Ne.x,Ne.y,Ne.z);return this}applyMatrix4(t){for(let n=0,i=this.count;n<i;n++)Ne.fromBufferAttribute(this,n),Ne.applyMatrix4(t),this.setXYZ(n,Ne.x,Ne.y,Ne.z);return this}applyNormalMatrix(t){for(let n=0,i=this.count;n<i;n++)Ne.fromBufferAttribute(this,n),Ne.applyNormalMatrix(t),this.setXYZ(n,Ne.x,Ne.y,Ne.z);return this}transformDirection(t){for(let n=0,i=this.count;n<i;n++)Ne.fromBufferAttribute(this,n),Ne.transformDirection(t),this.setXYZ(n,Ne.x,Ne.y,Ne.z);return this}set(t,n=0){return this.array.set(t,n),this}getComponent(t,n){let i=this.array[t*this.itemSize+n];return this.normalized&&(i=ni(i,this.array)),i}setComponent(t,n,i){return this.normalized&&(i=he(i,this.array)),this.array[t*this.itemSize+n]=i,this}getX(t){let n=this.array[t*this.itemSize];return this.normalized&&(n=ni(n,this.array)),n}setX(t,n){return this.normalized&&(n=he(n,this.array)),this.array[t*this.itemSize]=n,this}getY(t){let n=this.array[t*this.itemSize+1];return this.normalized&&(n=ni(n,this.array)),n}setY(t,n){return this.normalized&&(n=he(n,this.array)),this.array[t*this.itemSize+1]=n,this}getZ(t){let n=this.array[t*this.itemSize+2];return this.normalized&&(n=ni(n,this.array)),n}setZ(t,n){return this.normalized&&(n=he(n,this.array)),this.array[t*this.itemSize+2]=n,this}getW(t){let n=this.array[t*this.itemSize+3];return this.normalized&&(n=ni(n,this.array)),n}setW(t,n){return this.normalized&&(n=he(n,this.array)),this.array[t*this.itemSize+3]=n,this}setXY(t,n,i){return t*=this.itemSize,this.normalized&&(n=he(n,this.array),i=he(i,this.array)),this.array[t+0]=n,this.array[t+1]=i,this}setXYZ(t,n,i,o){return t*=this.itemSize,this.normalized&&(n=he(n,this.array),i=he(i,this.array),o=he(o,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=o,this}setXYZW(t,n,i,o,s){return t*=this.itemSize,this.normalized&&(n=he(n,this.array),i=he(i,this.array),o=he(o,this.array),s=he(s,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=o,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Xd&&(t.usage=this.usage),t}}class ZS extends wt{constructor(t,n,i){super(new Uint16Array(t),n,i)}}class KS extends wt{constructor(t,n,i){super(new Uint32Array(t),n,i)}}class Ut extends wt{constructor(t,n,i){super(new Float32Array(t),n,i)}}let lR=0;const Un=new ie,Kf=new Te,Ds=new P,Rn=new bo,Zr=new bo,Xe=new P;class re extends Ur{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:lR++}),this.uuid=Fi(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(VS(t)?KS:ZS)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,n){return this.attributes[t]=n,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,n,i=0){this.groups.push({start:t,count:n,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,n){this.drawRange.start=t,this.drawRange.count=n}applyMatrix4(t){const n=this.attributes.position;n!==void 0&&(n.applyMatrix4(t),n.needsUpdate=!0);const i=this.attributes.normal;if(i!==void 0){const s=new Wt().getNormalMatrix(t);i.applyNormalMatrix(s),i.needsUpdate=!0}const o=this.attributes.tangent;return o!==void 0&&(o.transformDirection(t),o.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return Un.makeRotationFromQuaternion(t),this.applyMatrix4(Un),this}rotateX(t){return Un.makeRotationX(t),this.applyMatrix4(Un),this}rotateY(t){return Un.makeRotationY(t),this.applyMatrix4(Un),this}rotateZ(t){return Un.makeRotationZ(t),this.applyMatrix4(Un),this}translate(t,n,i){return Un.makeTranslation(t,n,i),this.applyMatrix4(Un),this}scale(t,n,i){return Un.makeScale(t,n,i),this.applyMatrix4(Un),this}lookAt(t){return Kf.lookAt(t),Kf.updateMatrix(),this.applyMatrix4(Kf.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ds).negate(),this.translate(Ds.x,Ds.y,Ds.z),this}setFromPoints(t){const n=this.getAttribute("position");if(n===void 0){const i=[];for(let o=0,s=t.length;o<s;o++){const r=t[o];i.push(r.x,r.y,r.z||0)}this.setAttribute("position",new Ut(i,3))}else{for(let i=0,o=n.count;i<o;i++){const s=t[i];n.setXYZ(i,s.x,s.y,s.z||0)}t.length>n.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),n.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new bo);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new P(-1/0,-1/0,-1/0),new P(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),n)for(let i=0,o=n.length;i<o;i++){const s=n[i];Rn.setFromBufferAttribute(s),this.morphTargetsRelative?(Xe.addVectors(this.boundingBox.min,Rn.min),this.boundingBox.expandByPoint(Xe),Xe.addVectors(this.boundingBox.max,Rn.max),this.boundingBox.expandByPoint(Xe)):(this.boundingBox.expandByPoint(Rn.min),this.boundingBox.expandByPoint(Rn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new _s);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new P,1/0);return}if(t){const i=this.boundingSphere.center;if(Rn.setFromBufferAttribute(t),n)for(let s=0,r=n.length;s<r;s++){const a=n[s];Zr.setFromBufferAttribute(a),this.morphTargetsRelative?(Xe.addVectors(Rn.min,Zr.min),Rn.expandByPoint(Xe),Xe.addVectors(Rn.max,Zr.max),Rn.expandByPoint(Xe)):(Rn.expandByPoint(Zr.min),Rn.expandByPoint(Zr.max))}Rn.getCenter(i);let o=0;for(let s=0,r=t.count;s<r;s++)Xe.fromBufferAttribute(t,s),o=Math.max(o,i.distanceToSquared(Xe));if(n)for(let s=0,r=n.length;s<r;s++){const a=n[s],c=this.morphTargetsRelative;for(let l=0,u=a.count;l<u;l++)Xe.fromBufferAttribute(a,l),c&&(Ds.fromBufferAttribute(t,l),Xe.add(Ds)),o=Math.max(o,i.distanceToSquared(Xe))}this.boundingSphere.radius=Math.sqrt(o),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,n=this.attributes;if(t===null||n.position===void 0||n.normal===void 0||n.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const i=n.position,o=n.normal,s=n.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new wt(new Float32Array(4*i.count),4));const r=this.getAttribute("tangent"),a=[],c=[];for(let C=0;C<i.count;C++)a[C]=new P,c[C]=new P;const l=new P,u=new P,f=new P,h=new Et,d=new Et,p=new Et,m=new P,g=new P;function _(C,y,S){l.fromBufferAttribute(i,C),u.fromBufferAttribute(i,y),f.fromBufferAttribute(i,S),h.fromBufferAttribute(s,C),d.fromBufferAttribute(s,y),p.fromBufferAttribute(s,S),u.sub(l),f.sub(l),d.sub(h),p.sub(h);const I=1/(d.x*p.y-p.x*d.y);isFinite(I)&&(m.copy(u).multiplyScalar(p.y).addScaledVector(f,-d.y).multiplyScalar(I),g.copy(f).multiplyScalar(d.x).addScaledVector(u,-p.x).multiplyScalar(I),a[C].add(m),a[y].add(m),a[S].add(m),c[C].add(g),c[y].add(g),c[S].add(g))}let M=this.groups;M.length===0&&(M=[{start:0,count:t.count}]);for(let C=0,y=M.length;C<y;++C){const S=M[C],I=S.start,F=S.count;for(let U=I,B=I+F;U<B;U+=3)_(t.getX(U+0),t.getX(U+1),t.getX(U+2))}const x=new P,v=new P,b=new P,A=new P;function w(C){b.fromBufferAttribute(o,C),A.copy(b);const y=a[C];x.copy(y),x.sub(b.multiplyScalar(b.dot(y))).normalize(),v.crossVectors(A,y);const I=v.dot(c[C])<0?-1:1;r.setXYZW(C,x.x,x.y,x.z,I)}for(let C=0,y=M.length;C<y;++C){const S=M[C],I=S.start,F=S.count;for(let U=I,B=I+F;U<B;U+=3)w(t.getX(U+0)),w(t.getX(U+1)),w(t.getX(U+2))}}computeVertexNormals(){const t=this.index,n=this.getAttribute("position");if(n!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new wt(new Float32Array(n.count*3),3),this.setAttribute("normal",i);else for(let h=0,d=i.count;h<d;h++)i.setXYZ(h,0,0,0);const o=new P,s=new P,r=new P,a=new P,c=new P,l=new P,u=new P,f=new P;if(t)for(let h=0,d=t.count;h<d;h+=3){const p=t.getX(h+0),m=t.getX(h+1),g=t.getX(h+2);o.fromBufferAttribute(n,p),s.fromBufferAttribute(n,m),r.fromBufferAttribute(n,g),u.subVectors(r,s),f.subVectors(o,s),u.cross(f),a.fromBufferAttribute(i,p),c.fromBufferAttribute(i,m),l.fromBufferAttribute(i,g),a.add(u),c.add(u),l.add(u),i.setXYZ(p,a.x,a.y,a.z),i.setXYZ(m,c.x,c.y,c.z),i.setXYZ(g,l.x,l.y,l.z)}else for(let h=0,d=n.count;h<d;h+=3)o.fromBufferAttribute(n,h+0),s.fromBufferAttribute(n,h+1),r.fromBufferAttribute(n,h+2),u.subVectors(r,s),f.subVectors(o,s),u.cross(f),i.setXYZ(h+0,u.x,u.y,u.z),i.setXYZ(h+1,u.x,u.y,u.z),i.setXYZ(h+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let n=0,i=t.count;n<i;n++)Xe.fromBufferAttribute(t,n),Xe.normalize(),t.setXYZ(n,Xe.x,Xe.y,Xe.z)}toNonIndexed(){function t(a,c){const l=a.array,u=a.itemSize,f=a.normalized,h=new l.constructor(c.length*u);let d=0,p=0;for(let m=0,g=c.length;m<g;m++){a.isInterleavedBufferAttribute?d=c[m]*a.data.stride+a.offset:d=c[m]*u;for(let _=0;_<u;_++)h[p++]=l[d++]}return new wt(h,u,f)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const n=new re,i=this.index.array,o=this.attributes;for(const a in o){const c=o[a],l=t(c,i);n.setAttribute(a,l)}const s=this.morphAttributes;for(const a in s){const c=[],l=s[a];for(let u=0,f=l.length;u<f;u++){const h=l[u],d=t(h,i);c.push(d)}n.morphAttributes[a]=c}n.morphTargetsRelative=this.morphTargetsRelative;const r=this.groups;for(let a=0,c=r.length;a<c;a++){const l=r[a];n.addGroup(l.start,l.count,l.materialIndex)}return n}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const c=this.parameters;for(const l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};const n=this.index;n!==null&&(t.data.index={type:n.array.constructor.name,array:Array.prototype.slice.call(n.array)});const i=this.attributes;for(const c in i){const l=i[c];t.data.attributes[c]=l.toJSON(t.data)}const o={};let s=!1;for(const c in this.morphAttributes){const l=this.morphAttributes[c],u=[];for(let f=0,h=l.length;f<h;f++){const d=l[f];u.push(d.toJSON(t.data))}u.length>0&&(o[c]=u,s=!0)}s&&(t.data.morphAttributes=o,t.data.morphTargetsRelative=this.morphTargetsRelative);const r=this.groups;r.length>0&&(t.data.groups=JSON.parse(JSON.stringify(r)));const a=this.boundingSphere;return a!==null&&(t.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const n={};this.name=t.name;const i=t.index;i!==null&&this.setIndex(i.clone(n));const o=t.attributes;for(const l in o){const u=o[l];this.setAttribute(l,u.clone(n))}const s=t.morphAttributes;for(const l in s){const u=[],f=s[l];for(let h=0,d=f.length;h<d;h++)u.push(f[h].clone(n));this.morphAttributes[l]=u}this.morphTargetsRelative=t.morphTargetsRelative;const r=t.groups;for(let l=0,u=r.length;l<u;l++){const f=r[l];this.addGroup(f.start,f.count,f.materialIndex)}const a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());const c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const Ug=new ie,No=new Wu,Hc=new _s,Fg=new P,zc=new P,Gc=new P,Wc=new P,qf=new P,Vc=new P,Bg=new P,Xc=new P;class Ct extends Te{constructor(t=new re,n=new Je){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}getVertexPosition(t,n){const i=this.geometry,o=i.attributes.position,s=i.morphAttributes.position,r=i.morphTargetsRelative;n.fromBufferAttribute(o,t);const a=this.morphTargetInfluences;if(s&&a){Vc.set(0,0,0);for(let c=0,l=s.length;c<l;c++){const u=a[c],f=s[c];u!==0&&(qf.fromBufferAttribute(f,t),r?Vc.addScaledVector(qf,u):Vc.addScaledVector(qf.sub(n),u))}n.add(Vc)}return n}raycast(t,n){const i=this.geometry,o=this.material,s=this.matrixWorld;o!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Hc.copy(i.boundingSphere),Hc.applyMatrix4(s),No.copy(t.ray).recast(t.near),!(Hc.containsPoint(No.origin)===!1&&(No.intersectSphere(Hc,Fg)===null||No.origin.distanceToSquared(Fg)>(t.far-t.near)**2))&&(Ug.copy(s).invert(),No.copy(t.ray).applyMatrix4(Ug),!(i.boundingBox!==null&&No.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,n,No)))}_computeIntersections(t,n,i){let o;const s=this.geometry,r=this.material,a=s.index,c=s.attributes.position,l=s.attributes.uv,u=s.attributes.uv1,f=s.attributes.normal,h=s.groups,d=s.drawRange;if(a!==null)if(Array.isArray(r))for(let p=0,m=h.length;p<m;p++){const g=h[p],_=r[g.materialIndex],M=Math.max(g.start,d.start),x=Math.min(a.count,Math.min(g.start+g.count,d.start+d.count));for(let v=M,b=x;v<b;v+=3){const A=a.getX(v),w=a.getX(v+1),C=a.getX(v+2);o=Yc(this,_,t,i,l,u,f,A,w,C),o&&(o.faceIndex=Math.floor(v/3),o.face.materialIndex=g.materialIndex,n.push(o))}}else{const p=Math.max(0,d.start),m=Math.min(a.count,d.start+d.count);for(let g=p,_=m;g<_;g+=3){const M=a.getX(g),x=a.getX(g+1),v=a.getX(g+2);o=Yc(this,r,t,i,l,u,f,M,x,v),o&&(o.faceIndex=Math.floor(g/3),n.push(o))}}else if(c!==void 0)if(Array.isArray(r))for(let p=0,m=h.length;p<m;p++){const g=h[p],_=r[g.materialIndex],M=Math.max(g.start,d.start),x=Math.min(c.count,Math.min(g.start+g.count,d.start+d.count));for(let v=M,b=x;v<b;v+=3){const A=v,w=v+1,C=v+2;o=Yc(this,_,t,i,l,u,f,A,w,C),o&&(o.faceIndex=Math.floor(v/3),o.face.materialIndex=g.materialIndex,n.push(o))}}else{const p=Math.max(0,d.start),m=Math.min(c.count,d.start+d.count);for(let g=p,_=m;g<_;g+=3){const M=g,x=g+1,v=g+2;o=Yc(this,r,t,i,l,u,f,M,x,v),o&&(o.faceIndex=Math.floor(g/3),n.push(o))}}}}function uR(e,t,n,i,o,s,r,a){let c;if(t.side===dn?c=i.intersectTriangle(r,s,o,!0,a):c=i.intersectTriangle(o,s,r,t.side===Mo,a),c===null)return null;Xc.copy(a),Xc.applyMatrix4(e.matrixWorld);const l=n.ray.origin.distanceTo(Xc);return l<n.near||l>n.far?null:{distance:l,point:Xc.clone(),object:e}}function Yc(e,t,n,i,o,s,r,a,c,l){e.getVertexPosition(a,zc),e.getVertexPosition(c,Gc),e.getVertexPosition(l,Wc);const u=uR(e,t,n,i,zc,Gc,Wc,Bg);if(u){const f=new P;Hn.getBarycoord(Bg,zc,Gc,Wc,f),o&&(u.uv=Hn.getInterpolatedAttribute(o,a,c,l,f,new Et)),s&&(u.uv1=Hn.getInterpolatedAttribute(s,a,c,l,f,new Et)),r&&(u.normal=Hn.getInterpolatedAttribute(r,a,c,l,f,new P),u.normal.dot(i.direction)>0&&u.normal.multiplyScalar(-1));const h={a,b:c,c:l,normal:new P,materialIndex:0};Hn.getNormal(zc,Gc,Wc,h.normal),u.face=h,u.barycoord=f}return u}class Ms extends re{constructor(t=1,n=1,i=1,o=1,s=1,r=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:n,depth:i,widthSegments:o,heightSegments:s,depthSegments:r};const a=this;o=Math.floor(o),s=Math.floor(s),r=Math.floor(r);const c=[],l=[],u=[],f=[];let h=0,d=0;p("z","y","x",-1,-1,i,n,t,r,s,0),p("z","y","x",1,-1,i,n,-t,r,s,1),p("x","z","y",1,1,t,i,n,o,r,2),p("x","z","y",1,-1,t,i,-n,o,r,3),p("x","y","z",1,-1,t,n,i,o,s,4),p("x","y","z",-1,-1,t,n,-i,o,s,5),this.setIndex(c),this.setAttribute("position",new Ut(l,3)),this.setAttribute("normal",new Ut(u,3)),this.setAttribute("uv",new Ut(f,2));function p(m,g,_,M,x,v,b,A,w,C,y){const S=v/w,I=b/C,F=v/2,U=b/2,B=A/2,$=w+1,H=C+1;let K=0,G=0;const et=new P;for(let ct=0;ct<H;ct++){const dt=ct*I-U;for(let It=0;It<$;It++){const kt=It*S-F;et[m]=kt*M,et[g]=dt*x,et[_]=B,l.push(et.x,et.y,et.z),et[m]=0,et[g]=0,et[_]=A>0?1:-1,u.push(et.x,et.y,et.z),f.push(It/w),f.push(1-ct/C),K+=1}}for(let ct=0;ct<C;ct++)for(let dt=0;dt<w;dt++){const It=h+dt+$*ct,kt=h+dt+$*(ct+1),X=h+(dt+1)+$*(ct+1),q=h+(dt+1)+$*ct;c.push(It,kt,q),c.push(kt,X,q),G+=6}a.addGroup(d,G,y),d+=G,h+=K}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ms(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function xr(e){const t={};for(const n in e){t[n]={};for(const i in e[n]){const o=e[n][i];o&&(o.isColor||o.isMatrix3||o.isMatrix4||o.isVector2||o.isVector3||o.isVector4||o.isTexture||o.isQuaternion)?o.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[n][i]=null):t[n][i]=o.clone():Array.isArray(o)?t[n][i]=o.slice():t[n][i]=o}}return t}function un(e){const t={};for(let n=0;n<e.length;n++){const i=xr(e[n]);for(const o in i)t[o]=i[o]}return t}function fR(e){const t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function qS(e){const t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:ne.workingColorSpace}const hR={clone:xr,merge:un};var dR=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,pR=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class ai extends Vi{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=dR,this.fragmentShader=pR,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=xr(t.uniforms),this.uniformsGroups=fR(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const n=super.toJSON(t);n.glslVersion=this.glslVersion,n.uniforms={};for(const o in this.uniforms){const r=this.uniforms[o].value;r&&r.isTexture?n.uniforms[o]={type:"t",value:r.toJSON(t).uuid}:r&&r.isColor?n.uniforms[o]={type:"c",value:r.getHex()}:r&&r.isVector2?n.uniforms[o]={type:"v2",value:r.toArray()}:r&&r.isVector3?n.uniforms[o]={type:"v3",value:r.toArray()}:r&&r.isVector4?n.uniforms[o]={type:"v4",value:r.toArray()}:r&&r.isMatrix3?n.uniforms[o]={type:"m3",value:r.toArray()}:r&&r.isMatrix4?n.uniforms[o]={type:"m4",value:r.toArray()}:n.uniforms[o]={value:r}}Object.keys(this.defines).length>0&&(n.defines=this.defines),n.vertexShader=this.vertexShader,n.fragmentShader=this.fragmentShader,n.lights=this.lights,n.clipping=this.clipping;const i={};for(const o in this.extensions)this.extensions[o]===!0&&(i[o]=!0);return Object.keys(i).length>0&&(n.extensions=i),n}}class JS extends Te{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ie,this.projectionMatrix=new ie,this.projectionMatrixInverse=new ie,this.coordinateSystem=Ni}copy(t,n){return super.copy(t,n),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,n){super.updateWorldMatrix(t,n),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const ji=new P,kg=new Et,Hg=new Et;class Mn extends JS{constructor(t=50,n=1,i=.1,o=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=o,this.focus=10,this.aspect=n,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const n=.5*this.getFilmHeight()/t;this.fov=Za*2*Math.atan(n),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(Ca*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Za*2*Math.atan(Math.tan(Ca*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,n,i){ji.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ji.x,ji.y).multiplyScalar(-t/ji.z),ji.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(ji.x,ji.y).multiplyScalar(-t/ji.z)}getViewSize(t,n){return this.getViewBounds(t,kg,Hg),n.subVectors(Hg,kg)}setViewOffset(t,n,i,o,s,r){this.aspect=t/n,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=o,this.view.width=s,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let n=t*Math.tan(Ca*.5*this.fov)/this.zoom,i=2*n,o=this.aspect*i,s=-.5*o;const r=this.view;if(this.view!==null&&this.view.enabled){const c=r.fullWidth,l=r.fullHeight;s+=r.offsetX*o/c,n-=r.offsetY*i/l,o*=r.width/c,i*=r.height/l}const a=this.filmOffset;a!==0&&(s+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+o,n,n-i,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.fov=this.fov,n.object.zoom=this.zoom,n.object.near=this.near,n.object.far=this.far,n.object.focus=this.focus,n.object.aspect=this.aspect,this.view!==null&&(n.object.view=Object.assign({},this.view)),n.object.filmGauge=this.filmGauge,n.object.filmOffset=this.filmOffset,n}}const Ns=-90,Os=1;class mR extends Te{constructor(t,n,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;const o=new Mn(Ns,Os,t,n);o.layers=this.layers,this.add(o);const s=new Mn(Ns,Os,t,n);s.layers=this.layers,this.add(s);const r=new Mn(Ns,Os,t,n);r.layers=this.layers,this.add(r);const a=new Mn(Ns,Os,t,n);a.layers=this.layers,this.add(a);const c=new Mn(Ns,Os,t,n);c.layers=this.layers,this.add(c);const l=new Mn(Ns,Os,t,n);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){const t=this.coordinateSystem,n=this.children.concat(),[i,o,s,r,a,c]=n;for(const l of n)this.remove(l);if(t===Ni)i.up.set(0,1,0),i.lookAt(1,0,0),o.up.set(0,1,0),o.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),r.up.set(0,0,1),r.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===Zl)i.up.set(0,-1,0),i.lookAt(-1,0,0),o.up.set(0,-1,0),o.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),r.up.set(0,0,-1),r.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const l of n)this.add(l),l.updateMatrixWorld()}update(t,n){this.parent===null&&this.updateMatrixWorld();const{renderTarget:i,activeMipmapLevel:o}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[s,r,a,c,l,u]=this.children,f=t.getRenderTarget(),h=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),p=t.xr.enabled;t.xr.enabled=!1;const m=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,o),t.render(n,s),t.setRenderTarget(i,1,o),t.render(n,r),t.setRenderTarget(i,2,o),t.render(n,a),t.setRenderTarget(i,3,o),t.render(n,c),t.setRenderTarget(i,4,o),t.render(n,l),i.texture.generateMipmaps=m,t.setRenderTarget(i,5,o),t.render(n,u),t.setRenderTarget(f,h,d),t.xr.enabled=p,i.texture.needsPMREMUpdate=!0}}class QS extends je{constructor(t,n,i,o,s,r,a,c,l,u){t=t!==void 0?t:[],n=n!==void 0?n:gr,super(t,n,i,o,s,r,a,c,l,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class gR extends vo{constructor(t=1,n={}){super(t,t,n),this.isWebGLCubeRenderTarget=!0;const i={width:t,height:t,depth:1},o=[i,i,i,i,i,i];this.texture=new QS(o,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=n.generateMipmaps!==void 0?n.generateMipmaps:!1,this.texture.minFilter=n.minFilter!==void 0?n.minFilter:we}fromEquirectangularTexture(t,n){this.texture.type=n.type,this.texture.colorSpace=n.colorSpace,this.texture.generateMipmaps=n.generateMipmaps,this.texture.minFilter=n.minFilter,this.texture.magFilter=n.magFilter;const i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},o=new Ms(5,5,5),s=new ai({name:"CubemapFromEquirect",uniforms:xr(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:dn,blending:po});s.uniforms.tEquirect.value=n;const r=new Ct(o,s),a=n.minFilter;return n.minFilter===so&&(n.minFilter=we),new mR(1,10,this).update(t,r),n.minFilter=a,r.geometry.dispose(),r.material.dispose(),this}clear(t,n,i,o){const s=t.getRenderTarget();for(let r=0;r<6;r++)t.setRenderTarget(this,r),t.clear(n,i,o);t.setRenderTarget(s)}}const Jf=new P,_R=new P,MR=new Wt;class Go{constructor(t=new P(1,0,0),n=0){this.isPlane=!0,this.normal=t,this.constant=n}set(t,n){return this.normal.copy(t),this.constant=n,this}setComponents(t,n,i,o){return this.normal.set(t,n,i),this.constant=o,this}setFromNormalAndCoplanarPoint(t,n){return this.normal.copy(t),this.constant=-n.dot(this.normal),this}setFromCoplanarPoints(t,n,i){const o=Jf.subVectors(i,n).cross(_R.subVectors(t,n)).normalize();return this.setFromNormalAndCoplanarPoint(o,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,n){return n.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,n){const i=t.delta(Jf),o=this.normal.dot(i);if(o===0)return this.distanceToPoint(t.start)===0?n.copy(t.start):null;const s=-(t.start.dot(this.normal)+this.constant)/o;return s<0||s>1?null:n.copy(t.start).addScaledVector(i,s)}intersectsLine(t){const n=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return n<0&&i>0||i<0&&n>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,n){const i=n||MR.getNormalMatrix(t),o=this.coplanarPoint(Jf).applyMatrix4(t),s=this.normal.applyMatrix3(i).normalize();return this.constant=-o.dot(s),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Oo=new _s,$c=new P;class wp{constructor(t=new Go,n=new Go,i=new Go,o=new Go,s=new Go,r=new Go){this.planes=[t,n,i,o,s,r]}set(t,n,i,o,s,r){const a=this.planes;return a[0].copy(t),a[1].copy(n),a[2].copy(i),a[3].copy(o),a[4].copy(s),a[5].copy(r),this}copy(t){const n=this.planes;for(let i=0;i<6;i++)n[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,n=Ni){const i=this.planes,o=t.elements,s=o[0],r=o[1],a=o[2],c=o[3],l=o[4],u=o[5],f=o[6],h=o[7],d=o[8],p=o[9],m=o[10],g=o[11],_=o[12],M=o[13],x=o[14],v=o[15];if(i[0].setComponents(c-s,h-l,g-d,v-_).normalize(),i[1].setComponents(c+s,h+l,g+d,v+_).normalize(),i[2].setComponents(c+r,h+u,g+p,v+M).normalize(),i[3].setComponents(c-r,h-u,g-p,v-M).normalize(),i[4].setComponents(c-a,h-f,g-m,v-x).normalize(),n===Ni)i[5].setComponents(c+a,h+f,g+m,v+x).normalize();else if(n===Zl)i[5].setComponents(a,f,m,x).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+n);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Oo.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const n=t.geometry;n.boundingSphere===null&&n.computeBoundingSphere(),Oo.copy(n.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Oo)}intersectsSprite(t){return Oo.center.set(0,0,0),Oo.radius=.7071067811865476,Oo.applyMatrix4(t.matrixWorld),this.intersectsSphere(Oo)}intersectsSphere(t){const n=this.planes,i=t.center,o=-t.radius;for(let s=0;s<6;s++)if(n[s].distanceToPoint(i)<o)return!1;return!0}intersectsBox(t){const n=this.planes;for(let i=0;i<6;i++){const o=n[i];if($c.x=o.normal.x>0?t.max.x:t.min.x,$c.y=o.normal.y>0?t.max.y:t.min.y,$c.z=o.normal.z>0?t.max.z:t.min.z,o.distanceToPoint($c)<0)return!1}return!0}containsPoint(t){const n=this.planes;for(let i=0;i<6;i++)if(n[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function jS(){let e=null,t=!1,n=null,i=null;function o(s,r){n(s,r),i=e.requestAnimationFrame(o)}return{start:function(){t!==!0&&n!==null&&(i=e.requestAnimationFrame(o),t=!0)},stop:function(){e.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(s){n=s},setContext:function(s){e=s}}}function vR(e){const t=new WeakMap;function n(a,c){const l=a.array,u=a.usage,f=l.byteLength,h=e.createBuffer();e.bindBuffer(c,h),e.bufferData(c,l,u),a.onUploadCallback();let d;if(l instanceof Float32Array)d=e.FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?d=e.HALF_FLOAT:d=e.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=e.SHORT;else if(l instanceof Uint32Array)d=e.UNSIGNED_INT;else if(l instanceof Int32Array)d=e.INT;else if(l instanceof Int8Array)d=e.BYTE;else if(l instanceof Uint8Array)d=e.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=e.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:h,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:f}}function i(a,c,l){const u=c.array,f=c.updateRanges;if(e.bindBuffer(l,a),f.length===0)e.bufferSubData(l,0,u);else{f.sort((d,p)=>d.start-p.start);let h=0;for(let d=1;d<f.length;d++){const p=f[h],m=f[d];m.start<=p.start+p.count+1?p.count=Math.max(p.count,m.start+m.count-p.start):(++h,f[h]=m)}f.length=h+1;for(let d=0,p=f.length;d<p;d++){const m=f[d];e.bufferSubData(l,m.start*u.BYTES_PER_ELEMENT,u,m.start,m.count)}c.clearUpdateRanges()}c.onUploadCallback()}function o(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function s(a){a.isInterleavedBufferAttribute&&(a=a.data);const c=t.get(a);c&&(e.deleteBuffer(c.buffer),t.delete(a))}function r(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const u=t.get(a);(!u||u.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const l=t.get(a);if(l===void 0)t.set(a,n(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(l.buffer,a,c),l.version=a.version}}return{get:o,remove:s,update:r}}class yi extends re{constructor(t=1,n=1,i=1,o=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:n,widthSegments:i,heightSegments:o};const s=t/2,r=n/2,a=Math.floor(i),c=Math.floor(o),l=a+1,u=c+1,f=t/a,h=n/c,d=[],p=[],m=[],g=[];for(let _=0;_<u;_++){const M=_*h-r;for(let x=0;x<l;x++){const v=x*f-s;p.push(v,-M,0),m.push(0,0,1),g.push(x/a),g.push(1-_/c)}}for(let _=0;_<c;_++)for(let M=0;M<a;M++){const x=M+l*_,v=M+l*(_+1),b=M+1+l*(_+1),A=M+1+l*_;d.push(x,v,A),d.push(v,b,A)}this.setIndex(d),this.setAttribute("position",new Ut(p,3)),this.setAttribute("normal",new Ut(m,3)),this.setAttribute("uv",new Ut(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new yi(t.width,t.height,t.widthSegments,t.heightSegments)}}var xR=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,SR=`#ifdef USE_ALPHAHASH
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
#endif`,yR=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,ER=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,TR=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,AR=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,wR=`#ifdef USE_AOMAP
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
#endif`,bR=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,RR=`#ifdef USE_BATCHING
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
#endif`,CR=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,IR=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,LR=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,PR=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,DR=`#ifdef USE_IRIDESCENCE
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
#endif`,NR=`#ifdef USE_BUMPMAP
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
#endif`,OR=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,UR=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,FR=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,BR=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,kR=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,HR=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,zR=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,GR=`#if defined( USE_COLOR_ALPHA )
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
#endif`,WR=`#define PI 3.141592653589793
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
} // validated`,VR=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,XR=`vec3 transformedNormal = objectNormal;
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
#endif`,YR=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,$R=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,ZR=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,KR=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,qR="gl_FragColor = linearToOutputTexel( gl_FragColor );",JR=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,QR=`#ifdef USE_ENVMAP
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
#endif`,jR=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,tC=`#ifdef USE_ENVMAP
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
#endif`,eC=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,nC=`#ifdef USE_ENVMAP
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
#endif`,iC=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,oC=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,sC=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,rC=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,aC=`#ifdef USE_GRADIENTMAP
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
}`,cC=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lC=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,uC=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,fC=`uniform bool receiveShadow;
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
#endif`,hC=`#ifdef USE_ENVMAP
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
#endif`,dC=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,pC=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,mC=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,gC=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,_C=`PhysicalMaterial material;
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
#endif`,MC=`struct PhysicalMaterial {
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
}`,vC=`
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
#endif`,xC=`#if defined( RE_IndirectDiffuse )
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
#endif`,SC=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,yC=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,EC=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,TC=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,AC=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,wC=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,bC=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,RC=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,CC=`#if defined( USE_POINTS_UV )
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
#endif`,IC=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,LC=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,PC=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,DC=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,NC=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,OC=`#ifdef USE_MORPHTARGETS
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
#endif`,UC=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,FC=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,BC=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,kC=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,HC=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,zC=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,GC=`#ifdef USE_NORMALMAP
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
#endif`,WC=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,VC=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,XC=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,YC=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,$C=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,ZC=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,KC=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,qC=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,JC=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,QC=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,jC=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,tI=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,eI=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,nI=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,iI=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,oI=`float getShadowMask() {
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
}`,sI=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,rI=`#ifdef USE_SKINNING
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
#endif`,aI=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,cI=`#ifdef USE_SKINNING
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
#endif`,lI=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,uI=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,fI=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,hI=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,dI=`#ifdef USE_TRANSMISSION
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
#endif`,pI=`#ifdef USE_TRANSMISSION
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
#endif`,mI=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,gI=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,_I=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,MI=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const vI=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,xI=`uniform sampler2D t2D;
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
}`,SI=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,yI=`#ifdef ENVMAP_TYPE_CUBE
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
}`,EI=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,TI=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,AI=`#include <common>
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
}`,wI=`#if DEPTH_PACKING == 3200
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
}`,bI=`#define DISTANCE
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
}`,RI=`#define DISTANCE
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
}`,CI=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,II=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,LI=`uniform float scale;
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
}`,PI=`uniform vec3 diffuse;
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
}`,DI=`#include <common>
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
}`,NI=`uniform vec3 diffuse;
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
}`,OI=`#define LAMBERT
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
}`,UI=`#define LAMBERT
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
}`,FI=`#define MATCAP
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
}`,BI=`#define MATCAP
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
}`,kI=`#define NORMAL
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
}`,HI=`#define NORMAL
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
}`,zI=`#define PHONG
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
}`,GI=`#define PHONG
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
}`,WI=`#define STANDARD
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
}`,VI=`#define STANDARD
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
}`,XI=`#define TOON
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
}`,YI=`#define TOON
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
}`,$I=`uniform float size;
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
}`,ZI=`uniform vec3 diffuse;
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
}`,KI=`#include <common>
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
}`,qI=`uniform vec3 color;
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
}`,JI=`uniform float rotation;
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
}`,QI=`uniform vec3 diffuse;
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
}`,Xt={alphahash_fragment:xR,alphahash_pars_fragment:SR,alphamap_fragment:yR,alphamap_pars_fragment:ER,alphatest_fragment:TR,alphatest_pars_fragment:AR,aomap_fragment:wR,aomap_pars_fragment:bR,batching_pars_vertex:RR,batching_vertex:CR,begin_vertex:IR,beginnormal_vertex:LR,bsdfs:PR,iridescence_fragment:DR,bumpmap_pars_fragment:NR,clipping_planes_fragment:OR,clipping_planes_pars_fragment:UR,clipping_planes_pars_vertex:FR,clipping_planes_vertex:BR,color_fragment:kR,color_pars_fragment:HR,color_pars_vertex:zR,color_vertex:GR,common:WR,cube_uv_reflection_fragment:VR,defaultnormal_vertex:XR,displacementmap_pars_vertex:YR,displacementmap_vertex:$R,emissivemap_fragment:ZR,emissivemap_pars_fragment:KR,colorspace_fragment:qR,colorspace_pars_fragment:JR,envmap_fragment:QR,envmap_common_pars_fragment:jR,envmap_pars_fragment:tC,envmap_pars_vertex:eC,envmap_physical_pars_fragment:hC,envmap_vertex:nC,fog_vertex:iC,fog_pars_vertex:oC,fog_fragment:sC,fog_pars_fragment:rC,gradientmap_pars_fragment:aC,lightmap_pars_fragment:cC,lights_lambert_fragment:lC,lights_lambert_pars_fragment:uC,lights_pars_begin:fC,lights_toon_fragment:dC,lights_toon_pars_fragment:pC,lights_phong_fragment:mC,lights_phong_pars_fragment:gC,lights_physical_fragment:_C,lights_physical_pars_fragment:MC,lights_fragment_begin:vC,lights_fragment_maps:xC,lights_fragment_end:SC,logdepthbuf_fragment:yC,logdepthbuf_pars_fragment:EC,logdepthbuf_pars_vertex:TC,logdepthbuf_vertex:AC,map_fragment:wC,map_pars_fragment:bC,map_particle_fragment:RC,map_particle_pars_fragment:CC,metalnessmap_fragment:IC,metalnessmap_pars_fragment:LC,morphinstance_vertex:PC,morphcolor_vertex:DC,morphnormal_vertex:NC,morphtarget_pars_vertex:OC,morphtarget_vertex:UC,normal_fragment_begin:FC,normal_fragment_maps:BC,normal_pars_fragment:kC,normal_pars_vertex:HC,normal_vertex:zC,normalmap_pars_fragment:GC,clearcoat_normal_fragment_begin:WC,clearcoat_normal_fragment_maps:VC,clearcoat_pars_fragment:XC,iridescence_pars_fragment:YC,opaque_fragment:$C,packing:ZC,premultiplied_alpha_fragment:KC,project_vertex:qC,dithering_fragment:JC,dithering_pars_fragment:QC,roughnessmap_fragment:jC,roughnessmap_pars_fragment:tI,shadowmap_pars_fragment:eI,shadowmap_pars_vertex:nI,shadowmap_vertex:iI,shadowmask_pars_fragment:oI,skinbase_vertex:sI,skinning_pars_vertex:rI,skinning_vertex:aI,skinnormal_vertex:cI,specularmap_fragment:lI,specularmap_pars_fragment:uI,tonemapping_fragment:fI,tonemapping_pars_fragment:hI,transmission_fragment:dI,transmission_pars_fragment:pI,uv_pars_fragment:mI,uv_pars_vertex:gI,uv_vertex:_I,worldpos_vertex:MI,background_vert:vI,background_frag:xI,backgroundCube_vert:SI,backgroundCube_frag:yI,cube_vert:EI,cube_frag:TI,depth_vert:AI,depth_frag:wI,distanceRGBA_vert:bI,distanceRGBA_frag:RI,equirect_vert:CI,equirect_frag:II,linedashed_vert:LI,linedashed_frag:PI,meshbasic_vert:DI,meshbasic_frag:NI,meshlambert_vert:OI,meshlambert_frag:UI,meshmatcap_vert:FI,meshmatcap_frag:BI,meshnormal_vert:kI,meshnormal_frag:HI,meshphong_vert:zI,meshphong_frag:GI,meshphysical_vert:WI,meshphysical_frag:VI,meshtoon_vert:XI,meshtoon_frag:YI,points_vert:$I,points_frag:ZI,shadow_vert:KI,shadow_frag:qI,sprite_vert:JI,sprite_frag:QI},st={common:{diffuse:{value:new Y(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Wt},alphaMap:{value:null},alphaMapTransform:{value:new Wt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Wt}},envmap:{envMap:{value:null},envMapRotation:{value:new Wt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Wt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Wt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Wt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Wt},normalScale:{value:new Et(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Wt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Wt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Wt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Wt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Y(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Y(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Wt},alphaTest:{value:0},uvTransform:{value:new Wt}},sprite:{diffuse:{value:new Y(16777215)},opacity:{value:1},center:{value:new Et(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Wt},alphaMap:{value:null},alphaMapTransform:{value:new Wt},alphaTest:{value:0}}},di={basic:{uniforms:un([st.common,st.specularmap,st.envmap,st.aomap,st.lightmap,st.fog]),vertexShader:Xt.meshbasic_vert,fragmentShader:Xt.meshbasic_frag},lambert:{uniforms:un([st.common,st.specularmap,st.envmap,st.aomap,st.lightmap,st.emissivemap,st.bumpmap,st.normalmap,st.displacementmap,st.fog,st.lights,{emissive:{value:new Y(0)}}]),vertexShader:Xt.meshlambert_vert,fragmentShader:Xt.meshlambert_frag},phong:{uniforms:un([st.common,st.specularmap,st.envmap,st.aomap,st.lightmap,st.emissivemap,st.bumpmap,st.normalmap,st.displacementmap,st.fog,st.lights,{emissive:{value:new Y(0)},specular:{value:new Y(1118481)},shininess:{value:30}}]),vertexShader:Xt.meshphong_vert,fragmentShader:Xt.meshphong_frag},standard:{uniforms:un([st.common,st.envmap,st.aomap,st.lightmap,st.emissivemap,st.bumpmap,st.normalmap,st.displacementmap,st.roughnessmap,st.metalnessmap,st.fog,st.lights,{emissive:{value:new Y(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Xt.meshphysical_vert,fragmentShader:Xt.meshphysical_frag},toon:{uniforms:un([st.common,st.aomap,st.lightmap,st.emissivemap,st.bumpmap,st.normalmap,st.displacementmap,st.gradientmap,st.fog,st.lights,{emissive:{value:new Y(0)}}]),vertexShader:Xt.meshtoon_vert,fragmentShader:Xt.meshtoon_frag},matcap:{uniforms:un([st.common,st.bumpmap,st.normalmap,st.displacementmap,st.fog,{matcap:{value:null}}]),vertexShader:Xt.meshmatcap_vert,fragmentShader:Xt.meshmatcap_frag},points:{uniforms:un([st.points,st.fog]),vertexShader:Xt.points_vert,fragmentShader:Xt.points_frag},dashed:{uniforms:un([st.common,st.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Xt.linedashed_vert,fragmentShader:Xt.linedashed_frag},depth:{uniforms:un([st.common,st.displacementmap]),vertexShader:Xt.depth_vert,fragmentShader:Xt.depth_frag},normal:{uniforms:un([st.common,st.bumpmap,st.normalmap,st.displacementmap,{opacity:{value:1}}]),vertexShader:Xt.meshnormal_vert,fragmentShader:Xt.meshnormal_frag},sprite:{uniforms:un([st.sprite,st.fog]),vertexShader:Xt.sprite_vert,fragmentShader:Xt.sprite_frag},background:{uniforms:{uvTransform:{value:new Wt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Xt.background_vert,fragmentShader:Xt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Wt}},vertexShader:Xt.backgroundCube_vert,fragmentShader:Xt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Xt.cube_vert,fragmentShader:Xt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Xt.equirect_vert,fragmentShader:Xt.equirect_frag},distanceRGBA:{uniforms:un([st.common,st.displacementmap,{referencePosition:{value:new P},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Xt.distanceRGBA_vert,fragmentShader:Xt.distanceRGBA_frag},shadow:{uniforms:un([st.lights,st.fog,{color:{value:new Y(0)},opacity:{value:1}}]),vertexShader:Xt.shadow_vert,fragmentShader:Xt.shadow_frag}};di.physical={uniforms:un([di.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Wt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Wt},clearcoatNormalScale:{value:new Et(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Wt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Wt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Wt},sheen:{value:0},sheenColor:{value:new Y(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Wt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Wt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Wt},transmissionSamplerSize:{value:new Et},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Wt},attenuationDistance:{value:0},attenuationColor:{value:new Y(0)},specularColor:{value:new Y(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Wt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Wt},anisotropyVector:{value:new Et},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Wt}}]),vertexShader:Xt.meshphysical_vert,fragmentShader:Xt.meshphysical_frag};const Zc={r:0,b:0,g:0},Uo=new ri,jI=new ie;function t3(e,t,n,i,o,s,r){const a=new Y(0);let c=s===!0?0:1,l,u,f=null,h=0,d=null;function p(M){let x=M.isScene===!0?M.background:null;return x&&x.isTexture&&(x=(M.backgroundBlurriness>0?n:t).get(x)),x}function m(M){let x=!1;const v=p(M);v===null?_(a,c):v&&v.isColor&&(_(v,1),x=!0);const b=e.xr.getEnvironmentBlendMode();b==="additive"?i.buffers.color.setClear(0,0,0,1,r):b==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,r),(e.autoClear||x)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function g(M,x){const v=p(x);v&&(v.isCubeTexture||v.mapping===zu)?(u===void 0&&(u=new Ct(new Ms(1,1,1),new ai({name:"BackgroundCubeMaterial",uniforms:xr(di.backgroundCube.uniforms),vertexShader:di.backgroundCube.vertexShader,fragmentShader:di.backgroundCube.fragmentShader,side:dn,depthTest:!1,depthWrite:!1,fog:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(b,A,w){this.matrixWorld.copyPosition(w.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),o.update(u)),Uo.copy(x.backgroundRotation),Uo.x*=-1,Uo.y*=-1,Uo.z*=-1,v.isCubeTexture&&v.isRenderTargetTexture===!1&&(Uo.y*=-1,Uo.z*=-1),u.material.uniforms.envMap.value=v,u.material.uniforms.flipEnvMap.value=v.isCubeTexture&&v.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=x.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(jI.makeRotationFromEuler(Uo)),u.material.toneMapped=ne.getTransfer(v.colorSpace)!==me,(f!==v||h!==v.version||d!==e.toneMapping)&&(u.material.needsUpdate=!0,f=v,h=v.version,d=e.toneMapping),u.layers.enableAll(),M.unshift(u,u.geometry,u.material,0,0,null)):v&&v.isTexture&&(l===void 0&&(l=new Ct(new yi(2,2),new ai({name:"BackgroundMaterial",uniforms:xr(di.background.uniforms),vertexShader:di.background.vertexShader,fragmentShader:di.background.fragmentShader,side:Mo,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),o.update(l)),l.material.uniforms.t2D.value=v,l.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,l.material.toneMapped=ne.getTransfer(v.colorSpace)!==me,v.matrixAutoUpdate===!0&&v.updateMatrix(),l.material.uniforms.uvTransform.value.copy(v.matrix),(f!==v||h!==v.version||d!==e.toneMapping)&&(l.material.needsUpdate=!0,f=v,h=v.version,d=e.toneMapping),l.layers.enableAll(),M.unshift(l,l.geometry,l.material,0,0,null))}function _(M,x){M.getRGB(Zc,qS(e)),i.buffers.color.setClear(Zc.r,Zc.g,Zc.b,x,r)}return{getClearColor:function(){return a},setClearColor:function(M,x=1){a.set(M),c=x,_(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(M){c=M,_(a,c)},render:m,addToRenderList:g}}function e3(e,t){const n=e.getParameter(e.MAX_VERTEX_ATTRIBS),i={},o=h(null);let s=o,r=!1;function a(S,I,F,U,B){let $=!1;const H=f(U,F,I);s!==H&&(s=H,l(s.object)),$=d(S,U,F,B),$&&p(S,U,F,B),B!==null&&t.update(B,e.ELEMENT_ARRAY_BUFFER),($||r)&&(r=!1,v(S,I,F,U),B!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(B).buffer))}function c(){return e.createVertexArray()}function l(S){return e.bindVertexArray(S)}function u(S){return e.deleteVertexArray(S)}function f(S,I,F){const U=F.wireframe===!0;let B=i[S.id];B===void 0&&(B={},i[S.id]=B);let $=B[I.id];$===void 0&&($={},B[I.id]=$);let H=$[U];return H===void 0&&(H=h(c()),$[U]=H),H}function h(S){const I=[],F=[],U=[];for(let B=0;B<n;B++)I[B]=0,F[B]=0,U[B]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:I,enabledAttributes:F,attributeDivisors:U,object:S,attributes:{},index:null}}function d(S,I,F,U){const B=s.attributes,$=I.attributes;let H=0;const K=F.getAttributes();for(const G in K)if(K[G].location>=0){const ct=B[G];let dt=$[G];if(dt===void 0&&(G==="instanceMatrix"&&S.instanceMatrix&&(dt=S.instanceMatrix),G==="instanceColor"&&S.instanceColor&&(dt=S.instanceColor)),ct===void 0||ct.attribute!==dt||dt&&ct.data!==dt.data)return!0;H++}return s.attributesNum!==H||s.index!==U}function p(S,I,F,U){const B={},$=I.attributes;let H=0;const K=F.getAttributes();for(const G in K)if(K[G].location>=0){let ct=$[G];ct===void 0&&(G==="instanceMatrix"&&S.instanceMatrix&&(ct=S.instanceMatrix),G==="instanceColor"&&S.instanceColor&&(ct=S.instanceColor));const dt={};dt.attribute=ct,ct&&ct.data&&(dt.data=ct.data),B[G]=dt,H++}s.attributes=B,s.attributesNum=H,s.index=U}function m(){const S=s.newAttributes;for(let I=0,F=S.length;I<F;I++)S[I]=0}function g(S){_(S,0)}function _(S,I){const F=s.newAttributes,U=s.enabledAttributes,B=s.attributeDivisors;F[S]=1,U[S]===0&&(e.enableVertexAttribArray(S),U[S]=1),B[S]!==I&&(e.vertexAttribDivisor(S,I),B[S]=I)}function M(){const S=s.newAttributes,I=s.enabledAttributes;for(let F=0,U=I.length;F<U;F++)I[F]!==S[F]&&(e.disableVertexAttribArray(F),I[F]=0)}function x(S,I,F,U,B,$,H){H===!0?e.vertexAttribIPointer(S,I,F,B,$):e.vertexAttribPointer(S,I,F,U,B,$)}function v(S,I,F,U){m();const B=U.attributes,$=F.getAttributes(),H=I.defaultAttributeValues;for(const K in $){const G=$[K];if(G.location>=0){let et=B[K];if(et===void 0&&(K==="instanceMatrix"&&S.instanceMatrix&&(et=S.instanceMatrix),K==="instanceColor"&&S.instanceColor&&(et=S.instanceColor)),et!==void 0){const ct=et.normalized,dt=et.itemSize,It=t.get(et);if(It===void 0)continue;const kt=It.buffer,X=It.type,q=It.bytesPerElement,ht=X===e.INT||X===e.UNSIGNED_INT||et.gpuType===gp;if(et.isInterleavedBufferAttribute){const ot=et.data,yt=ot.stride,Lt=et.offset;if(ot.isInstancedInterleavedBuffer){for(let Ft=0;Ft<G.locationSize;Ft++)_(G.location+Ft,ot.meshPerAttribute);S.isInstancedMesh!==!0&&U._maxInstanceCount===void 0&&(U._maxInstanceCount=ot.meshPerAttribute*ot.count)}else for(let Ft=0;Ft<G.locationSize;Ft++)g(G.location+Ft);e.bindBuffer(e.ARRAY_BUFFER,kt);for(let Ft=0;Ft<G.locationSize;Ft++)x(G.location+Ft,dt/G.locationSize,X,ct,yt*q,(Lt+dt/G.locationSize*Ft)*q,ht)}else{if(et.isInstancedBufferAttribute){for(let ot=0;ot<G.locationSize;ot++)_(G.location+ot,et.meshPerAttribute);S.isInstancedMesh!==!0&&U._maxInstanceCount===void 0&&(U._maxInstanceCount=et.meshPerAttribute*et.count)}else for(let ot=0;ot<G.locationSize;ot++)g(G.location+ot);e.bindBuffer(e.ARRAY_BUFFER,kt);for(let ot=0;ot<G.locationSize;ot++)x(G.location+ot,dt/G.locationSize,X,ct,dt*q,dt/G.locationSize*ot*q,ht)}}else if(H!==void 0){const ct=H[K];if(ct!==void 0)switch(ct.length){case 2:e.vertexAttrib2fv(G.location,ct);break;case 3:e.vertexAttrib3fv(G.location,ct);break;case 4:e.vertexAttrib4fv(G.location,ct);break;default:e.vertexAttrib1fv(G.location,ct)}}}}M()}function b(){C();for(const S in i){const I=i[S];for(const F in I){const U=I[F];for(const B in U)u(U[B].object),delete U[B];delete I[F]}delete i[S]}}function A(S){if(i[S.id]===void 0)return;const I=i[S.id];for(const F in I){const U=I[F];for(const B in U)u(U[B].object),delete U[B];delete I[F]}delete i[S.id]}function w(S){for(const I in i){const F=i[I];if(F[S.id]===void 0)continue;const U=F[S.id];for(const B in U)u(U[B].object),delete U[B];delete F[S.id]}}function C(){y(),r=!0,s!==o&&(s=o,l(s.object))}function y(){o.geometry=null,o.program=null,o.wireframe=!1}return{setup:a,reset:C,resetDefaultState:y,dispose:b,releaseStatesOfGeometry:A,releaseStatesOfProgram:w,initAttributes:m,enableAttribute:g,disableUnusedAttributes:M}}function n3(e,t,n){let i;function o(l){i=l}function s(l,u){e.drawArrays(i,l,u),n.update(u,i,1)}function r(l,u,f){f!==0&&(e.drawArraysInstanced(i,l,u,f),n.update(u,i,f))}function a(l,u,f){if(f===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,u,0,f);let d=0;for(let p=0;p<f;p++)d+=u[p];n.update(d,i,1)}function c(l,u,f,h){if(f===0)return;const d=t.get("WEBGL_multi_draw");if(d===null)for(let p=0;p<l.length;p++)r(l[p],u[p],h[p]);else{d.multiDrawArraysInstancedWEBGL(i,l,0,u,0,h,0,f);let p=0;for(let m=0;m<f;m++)p+=u[m]*h[m];n.update(p,i,1)}}this.setMode=o,this.render=s,this.renderInstances=r,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function i3(e,t,n,i){let o;function s(){if(o!==void 0)return o;if(t.has("EXT_texture_filter_anisotropic")===!0){const w=t.get("EXT_texture_filter_anisotropic");o=e.getParameter(w.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else o=0;return o}function r(w){return!(w!==an&&i.convert(w)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(w){const C=w===Nr&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(w!==xi&&i.convert(w)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)&&w!==mi&&!C)}function c(w){if(w==="highp"){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return"highp";w="mediump"}return w==="mediump"&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=n.precision!==void 0?n.precision:"highp";const u=c(l);u!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",u,"instead."),l=u);const f=n.logarithmicDepthBuffer===!0,h=n.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),d=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),p=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),M=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),x=e.getParameter(e.MAX_VARYING_VECTORS),v=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),b=p>0,A=e.getParameter(e.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:s,getMaxPrecision:c,textureFormatReadable:r,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:f,reverseDepthBuffer:h,maxTextures:d,maxVertexTextures:p,maxTextureSize:m,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:M,maxVaryings:x,maxFragmentUniforms:v,vertexTextures:b,maxSamples:A}}function o3(e){const t=this;let n=null,i=0,o=!1,s=!1;const r=new Go,a=new Wt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(f,h){const d=f.length!==0||h||i!==0||o;return o=h,i=f.length,d},this.beginShadows=function(){s=!0,u(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(f,h){n=u(f,h,0)},this.setState=function(f,h,d){const p=f.clippingPlanes,m=f.clipIntersection,g=f.clipShadows,_=e.get(f);if(!o||p===null||p.length===0||s&&!g)s?u(null):l();else{const M=s?0:i,x=M*4;let v=_.clippingState||null;c.value=v,v=u(p,h,x,d);for(let b=0;b!==x;++b)v[b]=n[b];_.clippingState=v,this.numIntersection=m?this.numPlanes:0,this.numPlanes+=M}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function u(f,h,d,p){const m=f!==null?f.length:0;let g=null;if(m!==0){if(g=c.value,p!==!0||g===null){const _=d+m*4,M=h.matrixWorldInverse;a.getNormalMatrix(M),(g===null||g.length<_)&&(g=new Float32Array(_));for(let x=0,v=d;x!==m;++x,v+=4)r.copy(f[x]).applyMatrix4(M,a),r.normal.toArray(g,v),g[v+3]=r.constant}c.value=g,c.needsUpdate=!0}return t.numPlanes=m,t.numIntersection=0,g}}function s3(e){let t=new WeakMap;function n(r,a){return a===gd?r.mapping=gr:a===_d&&(r.mapping=_r),r}function i(r){if(r&&r.isTexture){const a=r.mapping;if(a===gd||a===_d)if(t.has(r)){const c=t.get(r).texture;return n(c,r.mapping)}else{const c=r.image;if(c&&c.height>0){const l=new gR(c.height);return l.fromEquirectangularTexture(e,r),t.set(r,l),r.addEventListener("dispose",o),n(l.texture,r.mapping)}else return null}}return r}function o(r){const a=r.target;a.removeEventListener("dispose",o);const c=t.get(a);c!==void 0&&(t.delete(a),c.dispose())}function s(){t=new WeakMap}return{get:i,dispose:s}}class bp extends JS{constructor(t=-1,n=1,i=1,o=-1,s=.1,r=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=n,this.top=i,this.bottom=o,this.near=s,this.far=r,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,n,i,o,s,r){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=o,this.view.width=s,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),n=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,o=(this.top+this.bottom)/2;let s=i-t,r=i+t,a=o+n,c=o-n;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=l*this.view.offsetX,r=s+l*this.view.width,a-=u*this.view.offsetY,c=a-u*this.view.height}this.projectionMatrix.makeOrthographic(s,r,a,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.zoom=this.zoom,n.object.left=this.left,n.object.right=this.right,n.object.top=this.top,n.object.bottom=this.bottom,n.object.near=this.near,n.object.far=this.far,this.view!==null&&(n.object.view=Object.assign({},this.view)),n}}const Qs=4,zg=[.125,.215,.35,.446,.526,.582],Xo=20,Qf=new bp,Gg=new Y;let jf=null,th=0,eh=0,nh=!1;const Wo=(1+Math.sqrt(5))/2,Us=1/Wo,Wg=[new P(-Wo,Us,0),new P(Wo,Us,0),new P(-Us,0,Wo),new P(Us,0,Wo),new P(0,Wo,-Us),new P(0,Wo,Us),new P(-1,1,-1),new P(1,1,-1),new P(-1,1,1),new P(1,1,1)];class Yd{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,n=0,i=.1,o=100){jf=this._renderer.getRenderTarget(),th=this._renderer.getActiveCubeFace(),eh=this._renderer.getActiveMipmapLevel(),nh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(t,i,o,s),n>0&&this._blur(s,0,0,n),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(t,n=null){return this._fromTexture(t,n)}fromCubemap(t,n=null){return this._fromTexture(t,n)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Yg(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Xg(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(jf,th,eh),this._renderer.xr.enabled=nh,t.scissorTest=!1,Kc(t,0,0,t.width,t.height)}_fromTexture(t,n){t.mapping===gr||t.mapping===_r?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),jf=this._renderer.getRenderTarget(),th=this._renderer.getActiveCubeFace(),eh=this._renderer.getActiveMipmapLevel(),nh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const i=n||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),n=4*this._cubeSize,i={magFilter:we,minFilter:we,generateMipmaps:!1,type:Nr,format:an,colorSpace:Or,depthBuffer:!1},o=Vg(t,n,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==n){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Vg(t,n,i);const{_lodMax:s}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=r3(s)),this._blurMaterial=a3(s,t,n)}return o}_compileMaterial(t){const n=new Ct(this._lodPlanes[0],t);this._renderer.compile(n,Qf)}_sceneToCubeUV(t,n,i,o){const a=new Mn(90,1,n,i),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],u=this._renderer,f=u.autoClear,h=u.toneMapping;u.getClearColor(Gg),u.toneMapping=mo,u.autoClear=!1;const d=new Je({name:"PMREM.Background",side:dn,depthWrite:!1,depthTest:!1}),p=new Ct(new Ms,d);let m=!1;const g=t.background;g?g.isColor&&(d.color.copy(g),t.background=null,m=!0):(d.color.copy(Gg),m=!0);for(let _=0;_<6;_++){const M=_%3;M===0?(a.up.set(0,c[_],0),a.lookAt(l[_],0,0)):M===1?(a.up.set(0,0,c[_]),a.lookAt(0,l[_],0)):(a.up.set(0,c[_],0),a.lookAt(0,0,l[_]));const x=this._cubeSize;Kc(o,M*x,_>2?x:0,x,x),u.setRenderTarget(o),m&&u.render(p,a),u.render(t,a)}p.geometry.dispose(),p.material.dispose(),u.toneMapping=h,u.autoClear=f,t.background=g}_textureToCubeUV(t,n){const i=this._renderer,o=t.mapping===gr||t.mapping===_r;o?(this._cubemapMaterial===null&&(this._cubemapMaterial=Yg()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Xg());const s=o?this._cubemapMaterial:this._equirectMaterial,r=new Ct(this._lodPlanes[0],s),a=s.uniforms;a.envMap.value=t;const c=this._cubeSize;Kc(n,0,0,3*c,2*c),i.setRenderTarget(n),i.render(r,Qf)}_applyPMREM(t){const n=this._renderer,i=n.autoClear;n.autoClear=!1;const o=this._lodPlanes.length;for(let s=1;s<o;s++){const r=Math.sqrt(this._sigmas[s]*this._sigmas[s]-this._sigmas[s-1]*this._sigmas[s-1]),a=Wg[(o-s-1)%Wg.length];this._blur(t,s-1,s,r,a)}n.autoClear=i}_blur(t,n,i,o,s){const r=this._pingPongRenderTarget;this._halfBlur(t,r,n,i,o,"latitudinal",s),this._halfBlur(r,t,i,i,o,"longitudinal",s)}_halfBlur(t,n,i,o,s,r,a){const c=this._renderer,l=this._blurMaterial;r!=="latitudinal"&&r!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const u=3,f=new Ct(this._lodPlanes[o],l),h=l.uniforms,d=this._sizeLods[i]-1,p=isFinite(s)?Math.PI/(2*d):2*Math.PI/(2*Xo-1),m=s/p,g=isFinite(s)?1+Math.floor(u*m):Xo;g>Xo&&console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${Xo}`);const _=[];let M=0;for(let w=0;w<Xo;++w){const C=w/m,y=Math.exp(-C*C/2);_.push(y),w===0?M+=y:w<g&&(M+=2*y)}for(let w=0;w<_.length;w++)_[w]=_[w]/M;h.envMap.value=t.texture,h.samples.value=g,h.weights.value=_,h.latitudinal.value=r==="latitudinal",a&&(h.poleAxis.value=a);const{_lodMax:x}=this;h.dTheta.value=p,h.mipInt.value=x-i;const v=this._sizeLods[o],b=3*v*(o>x-Qs?o-x+Qs:0),A=4*(this._cubeSize-v);Kc(n,b,A,3*v,2*v),c.setRenderTarget(n),c.render(f,Qf)}}function r3(e){const t=[],n=[],i=[];let o=e;const s=e-Qs+1+zg.length;for(let r=0;r<s;r++){const a=Math.pow(2,o);n.push(a);let c=1/a;r>e-Qs?c=zg[r-e+Qs-1]:r===0&&(c=0),i.push(c);const l=1/(a-2),u=-l,f=1+l,h=[u,u,f,u,f,f,u,u,f,f,u,f],d=6,p=6,m=3,g=2,_=1,M=new Float32Array(m*p*d),x=new Float32Array(g*p*d),v=new Float32Array(_*p*d);for(let A=0;A<d;A++){const w=A%3*2/3-1,C=A>2?0:-1,y=[w,C,0,w+2/3,C,0,w+2/3,C+1,0,w,C,0,w+2/3,C+1,0,w,C+1,0];M.set(y,m*p*A),x.set(h,g*p*A);const S=[A,A,A,A,A,A];v.set(S,_*p*A)}const b=new re;b.setAttribute("position",new wt(M,m)),b.setAttribute("uv",new wt(x,g)),b.setAttribute("faceIndex",new wt(v,_)),t.push(b),o>Qs&&o--}return{lodPlanes:t,sizeLods:n,sigmas:i}}function Vg(e,t,n){const i=new vo(e,t,n);return i.texture.mapping=zu,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Kc(e,t,n,i,o){e.viewport.set(t,n,i,o),e.scissor.set(t,n,i,o)}function a3(e,t,n){const i=new Float32Array(Xo),o=new P(0,1,0);return new ai({name:"SphericalGaussianBlur",defines:{n:Xo,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:o}},vertexShader:Rp(),fragmentShader:`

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
		`,blending:po,depthTest:!1,depthWrite:!1})}function Xg(){return new ai({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Rp(),fragmentShader:`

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
		`,blending:po,depthTest:!1,depthWrite:!1})}function Yg(){return new ai({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Rp(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:po,depthTest:!1,depthWrite:!1})}function Rp(){return`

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
	`}function c3(e){let t=new WeakMap,n=null;function i(a){if(a&&a.isTexture){const c=a.mapping,l=c===gd||c===_d,u=c===gr||c===_r;if(l||u){let f=t.get(a);const h=f!==void 0?f.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==h)return n===null&&(n=new Yd(e)),f=l?n.fromEquirectangular(a,f):n.fromCubemap(a,f),f.texture.pmremVersion=a.pmremVersion,t.set(a,f),f.texture;if(f!==void 0)return f.texture;{const d=a.image;return l&&d&&d.height>0||u&&d&&o(d)?(n===null&&(n=new Yd(e)),f=l?n.fromEquirectangular(a):n.fromCubemap(a),f.texture.pmremVersion=a.pmremVersion,t.set(a,f),a.addEventListener("dispose",s),f.texture):null}}}return a}function o(a){let c=0;const l=6;for(let u=0;u<l;u++)a[u]!==void 0&&c++;return c===l}function s(a){const c=a.target;c.removeEventListener("dispose",s);const l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function r(){t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:r}}function l3(e){const t={};function n(i){if(t[i]!==void 0)return t[i];let o;switch(i){case"WEBGL_depth_texture":o=e.getExtension("WEBGL_depth_texture")||e.getExtension("MOZ_WEBGL_depth_texture")||e.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":o=e.getExtension("EXT_texture_filter_anisotropic")||e.getExtension("MOZ_EXT_texture_filter_anisotropic")||e.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":o=e.getExtension("WEBGL_compressed_texture_s3tc")||e.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":o=e.getExtension("WEBGL_compressed_texture_pvrtc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:o=e.getExtension(i)}return t[i]=o,o}return{has:function(i){return n(i)!==null},init:function(){n("EXT_color_buffer_float"),n("WEBGL_clip_cull_distance"),n("OES_texture_float_linear"),n("EXT_color_buffer_half_float"),n("WEBGL_multisampled_render_to_texture"),n("WEBGL_render_shared_exponent")},get:function(i){const o=n(i);return o===null&&Ma("THREE.WebGLRenderer: "+i+" extension not supported."),o}}}function u3(e,t,n,i){const o={},s=new WeakMap;function r(f){const h=f.target;h.index!==null&&t.remove(h.index);for(const p in h.attributes)t.remove(h.attributes[p]);for(const p in h.morphAttributes){const m=h.morphAttributes[p];for(let g=0,_=m.length;g<_;g++)t.remove(m[g])}h.removeEventListener("dispose",r),delete o[h.id];const d=s.get(h);d&&(t.remove(d),s.delete(h)),i.releaseStatesOfGeometry(h),h.isInstancedBufferGeometry===!0&&delete h._maxInstanceCount,n.memory.geometries--}function a(f,h){return o[h.id]===!0||(h.addEventListener("dispose",r),o[h.id]=!0,n.memory.geometries++),h}function c(f){const h=f.attributes;for(const p in h)t.update(h[p],e.ARRAY_BUFFER);const d=f.morphAttributes;for(const p in d){const m=d[p];for(let g=0,_=m.length;g<_;g++)t.update(m[g],e.ARRAY_BUFFER)}}function l(f){const h=[],d=f.index,p=f.attributes.position;let m=0;if(d!==null){const M=d.array;m=d.version;for(let x=0,v=M.length;x<v;x+=3){const b=M[x+0],A=M[x+1],w=M[x+2];h.push(b,A,A,w,w,b)}}else if(p!==void 0){const M=p.array;m=p.version;for(let x=0,v=M.length/3-1;x<v;x+=3){const b=x+0,A=x+1,w=x+2;h.push(b,A,A,w,w,b)}}else return;const g=new(VS(h)?KS:ZS)(h,1);g.version=m;const _=s.get(f);_&&t.remove(_),s.set(f,g)}function u(f){const h=s.get(f);if(h){const d=f.index;d!==null&&h.version<d.version&&l(f)}else l(f);return s.get(f)}return{get:a,update:c,getWireframeAttribute:u}}function f3(e,t,n){let i;function o(h){i=h}let s,r;function a(h){s=h.type,r=h.bytesPerElement}function c(h,d){e.drawElements(i,d,s,h*r),n.update(d,i,1)}function l(h,d,p){p!==0&&(e.drawElementsInstanced(i,d,s,h*r,p),n.update(d,i,p))}function u(h,d,p){if(p===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,d,0,s,h,0,p);let g=0;for(let _=0;_<p;_++)g+=d[_];n.update(g,i,1)}function f(h,d,p,m){if(p===0)return;const g=t.get("WEBGL_multi_draw");if(g===null)for(let _=0;_<h.length;_++)l(h[_]/r,d[_],m[_]);else{g.multiDrawElementsInstancedWEBGL(i,d,0,s,h,0,m,0,p);let _=0;for(let M=0;M<p;M++)_+=d[M]*m[M];n.update(_,i,1)}}this.setMode=o,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=u,this.renderMultiDrawInstances=f}function h3(e){const t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function i(s,r,a){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=a*(s/3);break;case e.LINES:n.lines+=a*(s/2);break;case e.LINE_STRIP:n.lines+=a*(s-1);break;case e.LINE_LOOP:n.lines+=a*s;break;case e.POINTS:n.points+=a*s;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",r);break}}function o(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:o,update:i}}function d3(e,t,n){const i=new WeakMap,o=new de;function s(r,a,c){const l=r.morphTargetInfluences,u=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,f=u!==void 0?u.length:0;let h=i.get(a);if(h===void 0||h.count!==f){let y=function(){w.dispose(),i.delete(a),a.removeEventListener("dispose",y)};h!==void 0&&h.texture.dispose();const d=a.morphAttributes.position!==void 0,p=a.morphAttributes.normal!==void 0,m=a.morphAttributes.color!==void 0,g=a.morphAttributes.position||[],_=a.morphAttributes.normal||[],M=a.morphAttributes.color||[];let x=0;d===!0&&(x=1),p===!0&&(x=2),m===!0&&(x=3);let v=a.attributes.position.count*x,b=1;v>t.maxTextureSize&&(b=Math.ceil(v/t.maxTextureSize),v=t.maxTextureSize);const A=new Float32Array(v*b*4*f),w=new YS(A,v,b,f);w.type=mi,w.needsUpdate=!0;const C=x*4;for(let S=0;S<f;S++){const I=g[S],F=_[S],U=M[S],B=v*b*4*S;for(let $=0;$<I.count;$++){const H=$*C;d===!0&&(o.fromBufferAttribute(I,$),A[B+H+0]=o.x,A[B+H+1]=o.y,A[B+H+2]=o.z,A[B+H+3]=0),p===!0&&(o.fromBufferAttribute(F,$),A[B+H+4]=o.x,A[B+H+5]=o.y,A[B+H+6]=o.z,A[B+H+7]=0),m===!0&&(o.fromBufferAttribute(U,$),A[B+H+8]=o.x,A[B+H+9]=o.y,A[B+H+10]=o.z,A[B+H+11]=U.itemSize===4?o.w:1)}}h={count:f,texture:w,size:new Et(v,b)},i.set(a,h),a.addEventListener("dispose",y)}if(r.isInstancedMesh===!0&&r.morphTexture!==null)c.getUniforms().setValue(e,"morphTexture",r.morphTexture,n);else{let d=0;for(let m=0;m<l.length;m++)d+=l[m];const p=a.morphTargetsRelative?1:1-d;c.getUniforms().setValue(e,"morphTargetBaseInfluence",p),c.getUniforms().setValue(e,"morphTargetInfluences",l)}c.getUniforms().setValue(e,"morphTargetsTexture",h.texture,n),c.getUniforms().setValue(e,"morphTargetsTextureSize",h.size)}return{update:s}}function p3(e,t,n,i){let o=new WeakMap;function s(c){const l=i.render.frame,u=c.geometry,f=t.get(c,u);if(o.get(f)!==l&&(t.update(f),o.set(f,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),o.get(c)!==l&&(n.update(c.instanceMatrix,e.ARRAY_BUFFER),c.instanceColor!==null&&n.update(c.instanceColor,e.ARRAY_BUFFER),o.set(c,l))),c.isSkinnedMesh){const h=c.skeleton;o.get(h)!==l&&(h.update(),o.set(h,l))}return f}function r(){o=new WeakMap}function a(c){const l=c.target;l.removeEventListener("dispose",a),n.remove(l.instanceMatrix),l.instanceColor!==null&&n.remove(l.instanceColor)}return{update:s,dispose:r}}class ty extends je{constructor(t,n,i,o,s,r,a,c,l,u=rr){if(u!==rr&&u!==vr)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&u===rr&&(i=rs),i===void 0&&u===vr&&(i=Mr),super(null,o,s,r,a,c,u,i,l),this.isDepthTexture=!0,this.image={width:t,height:n},this.magFilter=a!==void 0?a:pn,this.minFilter=c!==void 0?c:pn,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){const n=super.toJSON(t);return this.compareFunction!==null&&(n.compareFunction=this.compareFunction),n}}const ey=new je,$g=new ty(1,1),ny=new YS,iy=new tR,oy=new QS,Zg=[],Kg=[],qg=new Float32Array(16),Jg=new Float32Array(9),Qg=new Float32Array(4);function Fr(e,t,n){const i=e[0];if(i<=0||i>0)return e;const o=t*n;let s=Zg[o];if(s===void 0&&(s=new Float32Array(o),Zg[o]=s),t!==0){i.toArray(s,0);for(let r=1,a=0;r!==t;++r)a+=n,e[r].toArray(s,a)}return s}function Ge(e,t){if(e.length!==t.length)return!1;for(let n=0,i=e.length;n<i;n++)if(e[n]!==t[n])return!1;return!0}function We(e,t){for(let n=0,i=t.length;n<i;n++)e[n]=t[n]}function Vu(e,t){let n=Kg[t];n===void 0&&(n=new Int32Array(t),Kg[t]=n);for(let i=0;i!==t;++i)n[i]=e.allocateTextureUnit();return n}function m3(e,t){const n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function g3(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ge(n,t))return;e.uniform2fv(this.addr,t),We(n,t)}}function _3(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(Ge(n,t))return;e.uniform3fv(this.addr,t),We(n,t)}}function M3(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ge(n,t))return;e.uniform4fv(this.addr,t),We(n,t)}}function v3(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ge(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),We(n,t)}else{if(Ge(n,i))return;Qg.set(i),e.uniformMatrix2fv(this.addr,!1,Qg),We(n,i)}}function x3(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ge(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),We(n,t)}else{if(Ge(n,i))return;Jg.set(i),e.uniformMatrix3fv(this.addr,!1,Jg),We(n,i)}}function S3(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ge(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),We(n,t)}else{if(Ge(n,i))return;qg.set(i),e.uniformMatrix4fv(this.addr,!1,qg),We(n,i)}}function y3(e,t){const n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function E3(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ge(n,t))return;e.uniform2iv(this.addr,t),We(n,t)}}function T3(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ge(n,t))return;e.uniform3iv(this.addr,t),We(n,t)}}function A3(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ge(n,t))return;e.uniform4iv(this.addr,t),We(n,t)}}function w3(e,t){const n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function b3(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ge(n,t))return;e.uniform2uiv(this.addr,t),We(n,t)}}function R3(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ge(n,t))return;e.uniform3uiv(this.addr,t),We(n,t)}}function C3(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ge(n,t))return;e.uniform4uiv(this.addr,t),We(n,t)}}function I3(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o);let s;this.type===e.SAMPLER_2D_SHADOW?($g.compareFunction=WS,s=$g):s=ey,n.setTexture2D(t||s,o)}function L3(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTexture3D(t||iy,o)}function P3(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTextureCube(t||oy,o)}function D3(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTexture2DArray(t||ny,o)}function N3(e){switch(e){case 5126:return m3;case 35664:return g3;case 35665:return _3;case 35666:return M3;case 35674:return v3;case 35675:return x3;case 35676:return S3;case 5124:case 35670:return y3;case 35667:case 35671:return E3;case 35668:case 35672:return T3;case 35669:case 35673:return A3;case 5125:return w3;case 36294:return b3;case 36295:return R3;case 36296:return C3;case 35678:case 36198:case 36298:case 36306:case 35682:return I3;case 35679:case 36299:case 36307:return L3;case 35680:case 36300:case 36308:case 36293:return P3;case 36289:case 36303:case 36311:case 36292:return D3}}function O3(e,t){e.uniform1fv(this.addr,t)}function U3(e,t){const n=Fr(t,this.size,2);e.uniform2fv(this.addr,n)}function F3(e,t){const n=Fr(t,this.size,3);e.uniform3fv(this.addr,n)}function B3(e,t){const n=Fr(t,this.size,4);e.uniform4fv(this.addr,n)}function k3(e,t){const n=Fr(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function H3(e,t){const n=Fr(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function z3(e,t){const n=Fr(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function G3(e,t){e.uniform1iv(this.addr,t)}function W3(e,t){e.uniform2iv(this.addr,t)}function V3(e,t){e.uniform3iv(this.addr,t)}function X3(e,t){e.uniform4iv(this.addr,t)}function Y3(e,t){e.uniform1uiv(this.addr,t)}function $3(e,t){e.uniform2uiv(this.addr,t)}function Z3(e,t){e.uniform3uiv(this.addr,t)}function K3(e,t){e.uniform4uiv(this.addr,t)}function q3(e,t,n){const i=this.cache,o=t.length,s=Vu(n,o);Ge(i,s)||(e.uniform1iv(this.addr,s),We(i,s));for(let r=0;r!==o;++r)n.setTexture2D(t[r]||ey,s[r])}function J3(e,t,n){const i=this.cache,o=t.length,s=Vu(n,o);Ge(i,s)||(e.uniform1iv(this.addr,s),We(i,s));for(let r=0;r!==o;++r)n.setTexture3D(t[r]||iy,s[r])}function Q3(e,t,n){const i=this.cache,o=t.length,s=Vu(n,o);Ge(i,s)||(e.uniform1iv(this.addr,s),We(i,s));for(let r=0;r!==o;++r)n.setTextureCube(t[r]||oy,s[r])}function j3(e,t,n){const i=this.cache,o=t.length,s=Vu(n,o);Ge(i,s)||(e.uniform1iv(this.addr,s),We(i,s));for(let r=0;r!==o;++r)n.setTexture2DArray(t[r]||ny,s[r])}function tL(e){switch(e){case 5126:return O3;case 35664:return U3;case 35665:return F3;case 35666:return B3;case 35674:return k3;case 35675:return H3;case 35676:return z3;case 5124:case 35670:return G3;case 35667:case 35671:return W3;case 35668:case 35672:return V3;case 35669:case 35673:return X3;case 5125:return Y3;case 36294:return $3;case 36295:return Z3;case 36296:return K3;case 35678:case 36198:case 36298:case 36306:case 35682:return q3;case 35679:case 36299:case 36307:return J3;case 35680:case 36300:case 36308:case 36293:return Q3;case 36289:case 36303:case 36311:case 36292:return j3}}class eL{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.setValue=N3(n.type)}}class nL{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.size=n.size,this.setValue=tL(n.type)}}class iL{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,n,i){const o=this.seq;for(let s=0,r=o.length;s!==r;++s){const a=o[s];a.setValue(t,n[a.id],i)}}}const ih=/(\w+)(\])?(\[|\.)?/g;function jg(e,t){e.seq.push(t),e.map[t.id]=t}function oL(e,t,n){const i=e.name,o=i.length;for(ih.lastIndex=0;;){const s=ih.exec(i),r=ih.lastIndex;let a=s[1];const c=s[2]==="]",l=s[3];if(c&&(a=a|0),l===void 0||l==="["&&r+2===o){jg(n,l===void 0?new eL(a,e,t):new nL(a,e,t));break}else{let f=n.map[a];f===void 0&&(f=new iL(a),jg(n,f)),n=f}}}class Fl{constructor(t,n){this.seq=[],this.map={};const i=t.getProgramParameter(n,t.ACTIVE_UNIFORMS);for(let o=0;o<i;++o){const s=t.getActiveUniform(n,o),r=t.getUniformLocation(n,s.name);oL(s,r,this)}}setValue(t,n,i,o){const s=this.map[n];s!==void 0&&s.setValue(t,i,o)}setOptional(t,n,i){const o=n[i];o!==void 0&&this.setValue(t,i,o)}static upload(t,n,i,o){for(let s=0,r=n.length;s!==r;++s){const a=n[s],c=i[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,o)}}static seqWithValue(t,n){const i=[];for(let o=0,s=t.length;o!==s;++o){const r=t[o];r.id in n&&i.push(r)}return i}}function t_(e,t,n){const i=e.createShader(t);return e.shaderSource(i,n),e.compileShader(i),i}const sL=37297;let rL=0;function aL(e,t){const n=e.split(`
`),i=[],o=Math.max(t-6,0),s=Math.min(t+6,n.length);for(let r=o;r<s;r++){const a=r+1;i.push(`${a===t?">":" "} ${a}: ${n[r]}`)}return i.join(`
`)}const e_=new Wt;function cL(e){ne._getMatrix(e_,ne.workingColorSpace,e);const t=`mat3( ${e_.elements.map(n=>n.toFixed(4))} )`;switch(ne.getTransfer(e)){case Gu:return[t,"LinearTransferOETF"];case me:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",e),[t,"LinearTransferOETF"]}}function n_(e,t,n){const i=e.getShaderParameter(t,e.COMPILE_STATUS),o=e.getShaderInfoLog(t).trim();if(i&&o==="")return"";const s=/ERROR: 0:(\d+)/.exec(o);if(s){const r=parseInt(s[1]);return n.toUpperCase()+`

`+o+`

`+aL(e.getShaderSource(t),r)}else return o}function lL(e,t){const n=cL(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,"}"].join(`
`)}function uL(e,t){let n;switch(t){case fb:n="Linear";break;case hb:n="Reinhard";break;case db:n="Cineon";break;case PS:n="ACESFilmic";break;case mb:n="AgX";break;case gb:n="Neutral";break;case pb:n="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),n="Linear"}return"vec3 "+e+"( vec3 color ) { return "+n+"ToneMapping( color ); }"}const qc=new P;function fL(){ne.getLuminanceCoefficients(qc);const e=qc.x.toFixed(4),t=qc.y.toFixed(4),n=qc.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${e}, ${t}, ${n} );`,"	return dot( weights, rgb );","}"].join(`
`)}function hL(e){return[e.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",e.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(va).join(`
`)}function dL(e){const t=[];for(const n in e){const i=e[n];i!==!1&&t.push("#define "+n+" "+i)}return t.join(`
`)}function pL(e,t){const n={},i=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let o=0;o<i;o++){const s=e.getActiveAttrib(t,o),r=s.name;let a=1;s.type===e.FLOAT_MAT2&&(a=2),s.type===e.FLOAT_MAT3&&(a=3),s.type===e.FLOAT_MAT4&&(a=4),n[r]={type:s.type,location:e.getAttribLocation(t,r),locationSize:a}}return n}function va(e){return e!==""}function i_(e,t){const n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function o_(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const mL=/^[ \t]*#include +<([\w\d./]+)>/gm;function $d(e){return e.replace(mL,_L)}const gL=new Map;function _L(e,t){let n=Xt[t];if(n===void 0){const i=gL.get(t);if(i!==void 0)n=Xt[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return $d(n)}const ML=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function s_(e){return e.replace(ML,vL)}function vL(e,t,n,i){let o="";for(let s=parseInt(t);s<parseInt(n);s++)o+=i.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return o}function r_(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}function xL(e){let t="SHADOWMAP_TYPE_BASIC";return e.shadowMapType===LS?t="SHADOWMAP_TYPE_PCF":e.shadowMapType===Vw?t="SHADOWMAP_TYPE_PCF_SOFT":e.shadowMapType===Pi&&(t="SHADOWMAP_TYPE_VSM"),t}function SL(e){let t="ENVMAP_TYPE_CUBE";if(e.envMap)switch(e.envMapMode){case gr:case _r:t="ENVMAP_TYPE_CUBE";break;case zu:t="ENVMAP_TYPE_CUBE_UV";break}return t}function yL(e){let t="ENVMAP_MODE_REFLECTION";if(e.envMap)switch(e.envMapMode){case _r:t="ENVMAP_MODE_REFRACTION";break}return t}function EL(e){let t="ENVMAP_BLENDING_NONE";if(e.envMap)switch(e.combine){case mp:t="ENVMAP_BLENDING_MULTIPLY";break;case lb:t="ENVMAP_BLENDING_MIX";break;case ub:t="ENVMAP_BLENDING_ADD";break}return t}function TL(e){const t=e.envMapCubeUVHeight;if(t===null)return null;const n=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,n),112)),texelHeight:i,maxMip:n}}function AL(e,t,n,i){const o=e.getContext(),s=n.defines;let r=n.vertexShader,a=n.fragmentShader;const c=xL(n),l=SL(n),u=yL(n),f=EL(n),h=TL(n),d=hL(n),p=dL(s),m=o.createProgram();let g,_,M=n.glslVersion?"#version "+n.glslVersion+`
`:"";n.isRawShaderMaterial?(g=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p].filter(va).join(`
`),g.length>0&&(g+=`
`),_=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p].filter(va).join(`
`),_.length>0&&(_+=`
`)):(g=[r_(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p,n.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",n.batching?"#define USE_BATCHING":"",n.batchingColor?"#define USE_BATCHING_COLOR":"",n.instancing?"#define USE_INSTANCING":"",n.instancingColor?"#define USE_INSTANCING_COLOR":"",n.instancingMorph?"#define USE_INSTANCING_MORPH":"",n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+u:"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.displacementMap?"#define USE_DISPLACEMENTMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.mapUv?"#define MAP_UV "+n.mapUv:"",n.alphaMapUv?"#define ALPHAMAP_UV "+n.alphaMapUv:"",n.lightMapUv?"#define LIGHTMAP_UV "+n.lightMapUv:"",n.aoMapUv?"#define AOMAP_UV "+n.aoMapUv:"",n.emissiveMapUv?"#define EMISSIVEMAP_UV "+n.emissiveMapUv:"",n.bumpMapUv?"#define BUMPMAP_UV "+n.bumpMapUv:"",n.normalMapUv?"#define NORMALMAP_UV "+n.normalMapUv:"",n.displacementMapUv?"#define DISPLACEMENTMAP_UV "+n.displacementMapUv:"",n.metalnessMapUv?"#define METALNESSMAP_UV "+n.metalnessMapUv:"",n.roughnessMapUv?"#define ROUGHNESSMAP_UV "+n.roughnessMapUv:"",n.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+n.anisotropyMapUv:"",n.clearcoatMapUv?"#define CLEARCOATMAP_UV "+n.clearcoatMapUv:"",n.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+n.clearcoatNormalMapUv:"",n.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+n.clearcoatRoughnessMapUv:"",n.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+n.iridescenceMapUv:"",n.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+n.iridescenceThicknessMapUv:"",n.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+n.sheenColorMapUv:"",n.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+n.sheenRoughnessMapUv:"",n.specularMapUv?"#define SPECULARMAP_UV "+n.specularMapUv:"",n.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+n.specularColorMapUv:"",n.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+n.specularIntensityMapUv:"",n.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+n.transmissionMapUv:"",n.thicknessMapUv?"#define THICKNESSMAP_UV "+n.thicknessMapUv:"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.flatShading?"#define FLAT_SHADED":"",n.skinning?"#define USE_SKINNING":"",n.morphTargets?"#define USE_MORPHTARGETS":"",n.morphNormals&&n.flatShading===!1?"#define USE_MORPHNORMALS":"",n.morphColors?"#define USE_MORPHCOLORS":"",n.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+n.morphTextureStride:"",n.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+n.morphTargetsCount:"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.sizeAttenuation?"#define USE_SIZEATTENUATION":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(va).join(`
`),_=[r_(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p,n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",n.map?"#define USE_MAP":"",n.matcap?"#define USE_MATCAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+l:"",n.envMap?"#define "+u:"",n.envMap?"#define "+f:"",h?"#define CUBEUV_TEXEL_WIDTH "+h.texelWidth:"",h?"#define CUBEUV_TEXEL_HEIGHT "+h.texelHeight:"",h?"#define CUBEUV_MAX_MIP "+h.maxMip+".0":"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoat?"#define USE_CLEARCOAT":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.dispersion?"#define USE_DISPERSION":"",n.iridescence?"#define USE_IRIDESCENCE":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaTest?"#define USE_ALPHATEST":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.sheen?"#define USE_SHEEN":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors||n.instancingColor||n.batchingColor?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.gradientMap?"#define USE_GRADIENTMAP":"",n.flatShading?"#define FLAT_SHADED":"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",n.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",n.toneMapping!==mo?"#define TONE_MAPPING":"",n.toneMapping!==mo?Xt.tonemapping_pars_fragment:"",n.toneMapping!==mo?uL("toneMapping",n.toneMapping):"",n.dithering?"#define DITHERING":"",n.opaque?"#define OPAQUE":"",Xt.colorspace_pars_fragment,lL("linearToOutputTexel",n.outputColorSpace),fL(),n.useDepthPacking?"#define DEPTH_PACKING "+n.depthPacking:"",`
`].filter(va).join(`
`)),r=$d(r),r=i_(r,n),r=o_(r,n),a=$d(a),a=i_(a,n),a=o_(a,n),r=s_(r),a=s_(a),n.isRawShaderMaterial!==!0&&(M=`#version 300 es
`,g=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,_=["#define varying in",n.glslVersion===vg?"":"layout(location = 0) out highp vec4 pc_fragColor;",n.glslVersion===vg?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+_);const x=M+g+r,v=M+_+a,b=t_(o,o.VERTEX_SHADER,x),A=t_(o,o.FRAGMENT_SHADER,v);o.attachShader(m,b),o.attachShader(m,A),n.index0AttributeName!==void 0?o.bindAttribLocation(m,0,n.index0AttributeName):n.morphTargets===!0&&o.bindAttribLocation(m,0,"position"),o.linkProgram(m);function w(I){if(e.debug.checkShaderErrors){const F=o.getProgramInfoLog(m).trim(),U=o.getShaderInfoLog(b).trim(),B=o.getShaderInfoLog(A).trim();let $=!0,H=!0;if(o.getProgramParameter(m,o.LINK_STATUS)===!1)if($=!1,typeof e.debug.onShaderError=="function")e.debug.onShaderError(o,m,b,A);else{const K=n_(o,b,"vertex"),G=n_(o,A,"fragment");console.error("THREE.WebGLProgram: Shader Error "+o.getError()+" - VALIDATE_STATUS "+o.getProgramParameter(m,o.VALIDATE_STATUS)+`

Material Name: `+I.name+`
Material Type: `+I.type+`

Program Info Log: `+F+`
`+K+`
`+G)}else F!==""?console.warn("THREE.WebGLProgram: Program Info Log:",F):(U===""||B==="")&&(H=!1);H&&(I.diagnostics={runnable:$,programLog:F,vertexShader:{log:U,prefix:g},fragmentShader:{log:B,prefix:_}})}o.deleteShader(b),o.deleteShader(A),C=new Fl(o,m),y=pL(o,m)}let C;this.getUniforms=function(){return C===void 0&&w(this),C};let y;this.getAttributes=function(){return y===void 0&&w(this),y};let S=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return S===!1&&(S=o.getProgramParameter(m,sL)),S},this.destroy=function(){i.releaseStatesOfProgram(this),o.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=rL++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=A,this}let wL=0;class bL{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const n=t.vertexShader,i=t.fragmentShader,o=this._getShaderStage(n),s=this._getShaderStage(i),r=this._getShaderCacheForMaterial(t);return r.has(o)===!1&&(r.add(o),o.usedTimes++),r.has(s)===!1&&(r.add(s),s.usedTimes++),this}remove(t){const n=this.materialCache.get(t);for(const i of n)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const n=this.materialCache;let i=n.get(t);return i===void 0&&(i=new Set,n.set(t,i)),i}_getShaderStage(t){const n=this.shaderCache;let i=n.get(t);return i===void 0&&(i=new RL(t),n.set(t,i)),i}}class RL{constructor(t){this.id=wL++,this.code=t,this.usedTimes=0}}function CL(e,t,n,i,o,s,r){const a=new Ap,c=new bL,l=new Set,u=[],f=o.logarithmicDepthBuffer,h=o.vertexTextures;let d=o.precision;const p={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function m(y){return l.add(y),y===0?"uv":`uv${y}`}function g(y,S,I,F,U){const B=F.fog,$=U.geometry,H=y.isMeshStandardMaterial?F.environment:null,K=(y.isMeshStandardMaterial?n:t).get(y.envMap||H),G=K&&K.mapping===zu?K.image.height:null,et=p[y.type];y.precision!==null&&(d=o.getMaxPrecision(y.precision),d!==y.precision&&console.warn("THREE.WebGLProgram.getParameters:",y.precision,"not supported, using",d,"instead."));const ct=$.morphAttributes.position||$.morphAttributes.normal||$.morphAttributes.color,dt=ct!==void 0?ct.length:0;let It=0;$.morphAttributes.position!==void 0&&(It=1),$.morphAttributes.normal!==void 0&&(It=2),$.morphAttributes.color!==void 0&&(It=3);let kt,X,q,ht;if(et){const fe=di[et];kt=fe.vertexShader,X=fe.fragmentShader}else kt=y.vertexShader,X=y.fragmentShader,c.update(y),q=c.getVertexShaderID(y),ht=c.getFragmentShaderID(y);const ot=e.getRenderTarget(),yt=e.state.buffers.depth.getReversed(),Lt=U.isInstancedMesh===!0,Ft=U.isBatchedMesh===!0,ue=!!y.map,$t=!!y.matcap,pe=!!K,D=!!y.aoMap,Nn=!!y.lightMap,Qt=!!y.bumpMap,jt=!!y.normalMap,bt=!!y.displacementMap,Me=!!y.emissiveMap,Tt=!!y.metalnessMap,R=!!y.roughnessMap,E=y.anisotropy>0,k=y.clearcoat>0,J=y.dispersion>0,tt=y.iridescence>0,Z=y.sheen>0,xt=y.transmission>0,at=E&&!!y.anisotropyMap,pt=k&&!!y.clearcoatMap,ee=k&&!!y.clearcoatNormalMap,nt=k&&!!y.clearcoatRoughnessMap,mt=tt&&!!y.iridescenceMap,Rt=tt&&!!y.iridescenceThicknessMap,Dt=Z&&!!y.sheenColorMap,gt=Z&&!!y.sheenRoughnessMap,te=!!y.specularMap,Vt=!!y.specularColorMap,ge=!!y.specularIntensityMap,L=xt&&!!y.transmissionMap,rt=xt&&!!y.thicknessMap,V=!!y.gradientMap,Q=!!y.alphaMap,ft=y.alphaTest>0,lt=!!y.alphaHash,Ht=!!y.extensions;let be=mo;y.toneMapped&&(ot===null||ot.isXRRenderTarget===!0)&&(be=e.toneMapping);const tn={shaderID:et,shaderType:y.type,shaderName:y.name,vertexShader:kt,fragmentShader:X,defines:y.defines,customVertexShaderID:q,customFragmentShaderID:ht,isRawShaderMaterial:y.isRawShaderMaterial===!0,glslVersion:y.glslVersion,precision:d,batching:Ft,batchingColor:Ft&&U._colorsTexture!==null,instancing:Lt,instancingColor:Lt&&U.instanceColor!==null,instancingMorph:Lt&&U.morphTexture!==null,supportsVertexTextures:h,outputColorSpace:ot===null?e.outputColorSpace:ot.isXRRenderTarget===!0?ot.texture.colorSpace:Or,alphaToCoverage:!!y.alphaToCoverage,map:ue,matcap:$t,envMap:pe,envMapMode:pe&&K.mapping,envMapCubeUVHeight:G,aoMap:D,lightMap:Nn,bumpMap:Qt,normalMap:jt,displacementMap:h&&bt,emissiveMap:Me,normalMapObjectSpace:jt&&y.normalMapType===xb,normalMapTangentSpace:jt&&y.normalMapType===Ep,metalnessMap:Tt,roughnessMap:R,anisotropy:E,anisotropyMap:at,clearcoat:k,clearcoatMap:pt,clearcoatNormalMap:ee,clearcoatRoughnessMap:nt,dispersion:J,iridescence:tt,iridescenceMap:mt,iridescenceThicknessMap:Rt,sheen:Z,sheenColorMap:Dt,sheenRoughnessMap:gt,specularMap:te,specularColorMap:Vt,specularIntensityMap:ge,transmission:xt,transmissionMap:L,thicknessMap:rt,gradientMap:V,opaque:y.transparent===!1&&y.blending===sr&&y.alphaToCoverage===!1,alphaMap:Q,alphaTest:ft,alphaHash:lt,combine:y.combine,mapUv:ue&&m(y.map.channel),aoMapUv:D&&m(y.aoMap.channel),lightMapUv:Nn&&m(y.lightMap.channel),bumpMapUv:Qt&&m(y.bumpMap.channel),normalMapUv:jt&&m(y.normalMap.channel),displacementMapUv:bt&&m(y.displacementMap.channel),emissiveMapUv:Me&&m(y.emissiveMap.channel),metalnessMapUv:Tt&&m(y.metalnessMap.channel),roughnessMapUv:R&&m(y.roughnessMap.channel),anisotropyMapUv:at&&m(y.anisotropyMap.channel),clearcoatMapUv:pt&&m(y.clearcoatMap.channel),clearcoatNormalMapUv:ee&&m(y.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:nt&&m(y.clearcoatRoughnessMap.channel),iridescenceMapUv:mt&&m(y.iridescenceMap.channel),iridescenceThicknessMapUv:Rt&&m(y.iridescenceThicknessMap.channel),sheenColorMapUv:Dt&&m(y.sheenColorMap.channel),sheenRoughnessMapUv:gt&&m(y.sheenRoughnessMap.channel),specularMapUv:te&&m(y.specularMap.channel),specularColorMapUv:Vt&&m(y.specularColorMap.channel),specularIntensityMapUv:ge&&m(y.specularIntensityMap.channel),transmissionMapUv:L&&m(y.transmissionMap.channel),thicknessMapUv:rt&&m(y.thicknessMap.channel),alphaMapUv:Q&&m(y.alphaMap.channel),vertexTangents:!!$.attributes.tangent&&(jt||E),vertexColors:y.vertexColors,vertexAlphas:y.vertexColors===!0&&!!$.attributes.color&&$.attributes.color.itemSize===4,pointsUvs:U.isPoints===!0&&!!$.attributes.uv&&(ue||Q),fog:!!B,useFog:y.fog===!0,fogExp2:!!B&&B.isFogExp2,flatShading:y.flatShading===!0,sizeAttenuation:y.sizeAttenuation===!0,logarithmicDepthBuffer:f,reverseDepthBuffer:yt,skinning:U.isSkinnedMesh===!0,morphTargets:$.morphAttributes.position!==void 0,morphNormals:$.morphAttributes.normal!==void 0,morphColors:$.morphAttributes.color!==void 0,morphTargetsCount:dt,morphTextureStride:It,numDirLights:S.directional.length,numPointLights:S.point.length,numSpotLights:S.spot.length,numSpotLightMaps:S.spotLightMap.length,numRectAreaLights:S.rectArea.length,numHemiLights:S.hemi.length,numDirLightShadows:S.directionalShadowMap.length,numPointLightShadows:S.pointShadowMap.length,numSpotLightShadows:S.spotShadowMap.length,numSpotLightShadowsWithMaps:S.numSpotLightShadowsWithMaps,numLightProbes:S.numLightProbes,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:y.dithering,shadowMapEnabled:e.shadowMap.enabled&&I.length>0,shadowMapType:e.shadowMap.type,toneMapping:be,decodeVideoTexture:ue&&y.map.isVideoTexture===!0&&ne.getTransfer(y.map.colorSpace)===me,decodeVideoTextureEmissive:Me&&y.emissiveMap.isVideoTexture===!0&&ne.getTransfer(y.emissiveMap.colorSpace)===me,premultipliedAlpha:y.premultipliedAlpha,doubleSided:y.side===Kt,flipSided:y.side===dn,useDepthPacking:y.depthPacking>=0,depthPacking:y.depthPacking||0,index0AttributeName:y.index0AttributeName,extensionClipCullDistance:Ht&&y.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ht&&y.extensions.multiDraw===!0||Ft)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:y.customProgramCacheKey()};return tn.vertexUv1s=l.has(1),tn.vertexUv2s=l.has(2),tn.vertexUv3s=l.has(3),l.clear(),tn}function _(y){const S=[];if(y.shaderID?S.push(y.shaderID):(S.push(y.customVertexShaderID),S.push(y.customFragmentShaderID)),y.defines!==void 0)for(const I in y.defines)S.push(I),S.push(y.defines[I]);return y.isRawShaderMaterial===!1&&(M(S,y),x(S,y),S.push(e.outputColorSpace)),S.push(y.customProgramCacheKey),S.join()}function M(y,S){y.push(S.precision),y.push(S.outputColorSpace),y.push(S.envMapMode),y.push(S.envMapCubeUVHeight),y.push(S.mapUv),y.push(S.alphaMapUv),y.push(S.lightMapUv),y.push(S.aoMapUv),y.push(S.bumpMapUv),y.push(S.normalMapUv),y.push(S.displacementMapUv),y.push(S.emissiveMapUv),y.push(S.metalnessMapUv),y.push(S.roughnessMapUv),y.push(S.anisotropyMapUv),y.push(S.clearcoatMapUv),y.push(S.clearcoatNormalMapUv),y.push(S.clearcoatRoughnessMapUv),y.push(S.iridescenceMapUv),y.push(S.iridescenceThicknessMapUv),y.push(S.sheenColorMapUv),y.push(S.sheenRoughnessMapUv),y.push(S.specularMapUv),y.push(S.specularColorMapUv),y.push(S.specularIntensityMapUv),y.push(S.transmissionMapUv),y.push(S.thicknessMapUv),y.push(S.combine),y.push(S.fogExp2),y.push(S.sizeAttenuation),y.push(S.morphTargetsCount),y.push(S.morphAttributeCount),y.push(S.numDirLights),y.push(S.numPointLights),y.push(S.numSpotLights),y.push(S.numSpotLightMaps),y.push(S.numHemiLights),y.push(S.numRectAreaLights),y.push(S.numDirLightShadows),y.push(S.numPointLightShadows),y.push(S.numSpotLightShadows),y.push(S.numSpotLightShadowsWithMaps),y.push(S.numLightProbes),y.push(S.shadowMapType),y.push(S.toneMapping),y.push(S.numClippingPlanes),y.push(S.numClipIntersection),y.push(S.depthPacking)}function x(y,S){a.disableAll(),S.supportsVertexTextures&&a.enable(0),S.instancing&&a.enable(1),S.instancingColor&&a.enable(2),S.instancingMorph&&a.enable(3),S.matcap&&a.enable(4),S.envMap&&a.enable(5),S.normalMapObjectSpace&&a.enable(6),S.normalMapTangentSpace&&a.enable(7),S.clearcoat&&a.enable(8),S.iridescence&&a.enable(9),S.alphaTest&&a.enable(10),S.vertexColors&&a.enable(11),S.vertexAlphas&&a.enable(12),S.vertexUv1s&&a.enable(13),S.vertexUv2s&&a.enable(14),S.vertexUv3s&&a.enable(15),S.vertexTangents&&a.enable(16),S.anisotropy&&a.enable(17),S.alphaHash&&a.enable(18),S.batching&&a.enable(19),S.dispersion&&a.enable(20),S.batchingColor&&a.enable(21),y.push(a.mask),a.disableAll(),S.fog&&a.enable(0),S.useFog&&a.enable(1),S.flatShading&&a.enable(2),S.logarithmicDepthBuffer&&a.enable(3),S.reverseDepthBuffer&&a.enable(4),S.skinning&&a.enable(5),S.morphTargets&&a.enable(6),S.morphNormals&&a.enable(7),S.morphColors&&a.enable(8),S.premultipliedAlpha&&a.enable(9),S.shadowMapEnabled&&a.enable(10),S.doubleSided&&a.enable(11),S.flipSided&&a.enable(12),S.useDepthPacking&&a.enable(13),S.dithering&&a.enable(14),S.transmission&&a.enable(15),S.sheen&&a.enable(16),S.opaque&&a.enable(17),S.pointsUvs&&a.enable(18),S.decodeVideoTexture&&a.enable(19),S.decodeVideoTextureEmissive&&a.enable(20),S.alphaToCoverage&&a.enable(21),y.push(a.mask)}function v(y){const S=p[y.type];let I;if(S){const F=di[S];I=hR.clone(F.uniforms)}else I=y.uniforms;return I}function b(y,S){let I;for(let F=0,U=u.length;F<U;F++){const B=u[F];if(B.cacheKey===S){I=B,++I.usedTimes;break}}return I===void 0&&(I=new AL(e,S,y,s),u.push(I)),I}function A(y){if(--y.usedTimes===0){const S=u.indexOf(y);u[S]=u[u.length-1],u.pop(),y.destroy()}}function w(y){c.remove(y)}function C(){c.dispose()}return{getParameters:g,getProgramCacheKey:_,getUniforms:v,acquireProgram:b,releaseProgram:A,releaseShaderCache:w,programs:u,dispose:C}}function IL(){let e=new WeakMap;function t(r){return e.has(r)}function n(r){let a=e.get(r);return a===void 0&&(a={},e.set(r,a)),a}function i(r){e.delete(r)}function o(r,a,c){e.get(r)[a]=c}function s(){e=new WeakMap}return{has:t,get:n,remove:i,update:o,dispose:s}}function LL(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.material.id!==t.material.id?e.material.id-t.material.id:e.z!==t.z?e.z-t.z:e.id-t.id}function a_(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.z!==t.z?t.z-e.z:e.id-t.id}function c_(){const e=[];let t=0;const n=[],i=[],o=[];function s(){t=0,n.length=0,i.length=0,o.length=0}function r(f,h,d,p,m,g){let _=e[t];return _===void 0?(_={id:f.id,object:f,geometry:h,material:d,groupOrder:p,renderOrder:f.renderOrder,z:m,group:g},e[t]=_):(_.id=f.id,_.object=f,_.geometry=h,_.material=d,_.groupOrder=p,_.renderOrder=f.renderOrder,_.z=m,_.group=g),t++,_}function a(f,h,d,p,m,g){const _=r(f,h,d,p,m,g);d.transmission>0?i.push(_):d.transparent===!0?o.push(_):n.push(_)}function c(f,h,d,p,m,g){const _=r(f,h,d,p,m,g);d.transmission>0?i.unshift(_):d.transparent===!0?o.unshift(_):n.unshift(_)}function l(f,h){n.length>1&&n.sort(f||LL),i.length>1&&i.sort(h||a_),o.length>1&&o.sort(h||a_)}function u(){for(let f=t,h=e.length;f<h;f++){const d=e[f];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:n,transmissive:i,transparent:o,init:s,push:a,unshift:c,finish:u,sort:l}}function PL(){let e=new WeakMap;function t(i,o){const s=e.get(i);let r;return s===void 0?(r=new c_,e.set(i,[r])):o>=s.length?(r=new c_,s.push(r)):r=s[o],r}function n(){e=new WeakMap}return{get:t,dispose:n}}function DL(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={direction:new P,color:new Y};break;case"SpotLight":n={position:new P,direction:new P,color:new Y,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":n={position:new P,color:new Y,distance:0,decay:0};break;case"HemisphereLight":n={direction:new P,skyColor:new Y,groundColor:new Y};break;case"RectAreaLight":n={color:new Y,position:new P,halfWidth:new P,halfHeight:new P};break}return e[t.id]=n,n}}}function NL(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Et};break;case"SpotLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Et};break;case"PointLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Et,shadowCameraNear:1,shadowCameraFar:1e3};break}return e[t.id]=n,n}}}let OL=0;function UL(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+(t.map?1:0)-(e.map?1:0)}function FL(e){const t=new DL,n=NL(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)i.probe.push(new P);const o=new P,s=new ie,r=new ie;function a(l){let u=0,f=0,h=0;for(let y=0;y<9;y++)i.probe[y].set(0,0,0);let d=0,p=0,m=0,g=0,_=0,M=0,x=0,v=0,b=0,A=0,w=0;l.sort(UL);for(let y=0,S=l.length;y<S;y++){const I=l[y],F=I.color,U=I.intensity,B=I.distance,$=I.shadow&&I.shadow.map?I.shadow.map.texture:null;if(I.isAmbientLight)u+=F.r*U,f+=F.g*U,h+=F.b*U;else if(I.isLightProbe){for(let H=0;H<9;H++)i.probe[H].addScaledVector(I.sh.coefficients[H],U);w++}else if(I.isDirectionalLight){const H=t.get(I);if(H.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){const K=I.shadow,G=n.get(I);G.shadowIntensity=K.intensity,G.shadowBias=K.bias,G.shadowNormalBias=K.normalBias,G.shadowRadius=K.radius,G.shadowMapSize=K.mapSize,i.directionalShadow[d]=G,i.directionalShadowMap[d]=$,i.directionalShadowMatrix[d]=I.shadow.matrix,M++}i.directional[d]=H,d++}else if(I.isSpotLight){const H=t.get(I);H.position.setFromMatrixPosition(I.matrixWorld),H.color.copy(F).multiplyScalar(U),H.distance=B,H.coneCos=Math.cos(I.angle),H.penumbraCos=Math.cos(I.angle*(1-I.penumbra)),H.decay=I.decay,i.spot[m]=H;const K=I.shadow;if(I.map&&(i.spotLightMap[b]=I.map,b++,K.updateMatrices(I),I.castShadow&&A++),i.spotLightMatrix[m]=K.matrix,I.castShadow){const G=n.get(I);G.shadowIntensity=K.intensity,G.shadowBias=K.bias,G.shadowNormalBias=K.normalBias,G.shadowRadius=K.radius,G.shadowMapSize=K.mapSize,i.spotShadow[m]=G,i.spotShadowMap[m]=$,v++}m++}else if(I.isRectAreaLight){const H=t.get(I);H.color.copy(F).multiplyScalar(U),H.halfWidth.set(I.width*.5,0,0),H.halfHeight.set(0,I.height*.5,0),i.rectArea[g]=H,g++}else if(I.isPointLight){const H=t.get(I);if(H.color.copy(I.color).multiplyScalar(I.intensity),H.distance=I.distance,H.decay=I.decay,I.castShadow){const K=I.shadow,G=n.get(I);G.shadowIntensity=K.intensity,G.shadowBias=K.bias,G.shadowNormalBias=K.normalBias,G.shadowRadius=K.radius,G.shadowMapSize=K.mapSize,G.shadowCameraNear=K.camera.near,G.shadowCameraFar=K.camera.far,i.pointShadow[p]=G,i.pointShadowMap[p]=$,i.pointShadowMatrix[p]=I.shadow.matrix,x++}i.point[p]=H,p++}else if(I.isHemisphereLight){const H=t.get(I);H.skyColor.copy(I.color).multiplyScalar(U),H.groundColor.copy(I.groundColor).multiplyScalar(U),i.hemi[_]=H,_++}}g>0&&(e.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=st.LTC_FLOAT_1,i.rectAreaLTC2=st.LTC_FLOAT_2):(i.rectAreaLTC1=st.LTC_HALF_1,i.rectAreaLTC2=st.LTC_HALF_2)),i.ambient[0]=u,i.ambient[1]=f,i.ambient[2]=h;const C=i.hash;(C.directionalLength!==d||C.pointLength!==p||C.spotLength!==m||C.rectAreaLength!==g||C.hemiLength!==_||C.numDirectionalShadows!==M||C.numPointShadows!==x||C.numSpotShadows!==v||C.numSpotMaps!==b||C.numLightProbes!==w)&&(i.directional.length=d,i.spot.length=m,i.rectArea.length=g,i.point.length=p,i.hemi.length=_,i.directionalShadow.length=M,i.directionalShadowMap.length=M,i.pointShadow.length=x,i.pointShadowMap.length=x,i.spotShadow.length=v,i.spotShadowMap.length=v,i.directionalShadowMatrix.length=M,i.pointShadowMatrix.length=x,i.spotLightMatrix.length=v+b-A,i.spotLightMap.length=b,i.numSpotLightShadowsWithMaps=A,i.numLightProbes=w,C.directionalLength=d,C.pointLength=p,C.spotLength=m,C.rectAreaLength=g,C.hemiLength=_,C.numDirectionalShadows=M,C.numPointShadows=x,C.numSpotShadows=v,C.numSpotMaps=b,C.numLightProbes=w,i.version=OL++)}function c(l,u){let f=0,h=0,d=0,p=0,m=0;const g=u.matrixWorldInverse;for(let _=0,M=l.length;_<M;_++){const x=l[_];if(x.isDirectionalLight){const v=i.directional[f];v.direction.setFromMatrixPosition(x.matrixWorld),o.setFromMatrixPosition(x.target.matrixWorld),v.direction.sub(o),v.direction.transformDirection(g),f++}else if(x.isSpotLight){const v=i.spot[d];v.position.setFromMatrixPosition(x.matrixWorld),v.position.applyMatrix4(g),v.direction.setFromMatrixPosition(x.matrixWorld),o.setFromMatrixPosition(x.target.matrixWorld),v.direction.sub(o),v.direction.transformDirection(g),d++}else if(x.isRectAreaLight){const v=i.rectArea[p];v.position.setFromMatrixPosition(x.matrixWorld),v.position.applyMatrix4(g),r.identity(),s.copy(x.matrixWorld),s.premultiply(g),r.extractRotation(s),v.halfWidth.set(x.width*.5,0,0),v.halfHeight.set(0,x.height*.5,0),v.halfWidth.applyMatrix4(r),v.halfHeight.applyMatrix4(r),p++}else if(x.isPointLight){const v=i.point[h];v.position.setFromMatrixPosition(x.matrixWorld),v.position.applyMatrix4(g),h++}else if(x.isHemisphereLight){const v=i.hemi[m];v.direction.setFromMatrixPosition(x.matrixWorld),v.direction.transformDirection(g),m++}}}return{setup:a,setupView:c,state:i}}function l_(e){const t=new FL(e),n=[],i=[];function o(u){l.camera=u,n.length=0,i.length=0}function s(u){n.push(u)}function r(u){i.push(u)}function a(){t.setup(n)}function c(u){t.setupView(n,u)}const l={lightsArray:n,shadowsArray:i,camera:null,lights:t,transmissionRenderTarget:{}};return{init:o,state:l,setupLights:a,setupLightsView:c,pushLight:s,pushShadow:r}}function BL(e){let t=new WeakMap;function n(o,s=0){const r=t.get(o);let a;return r===void 0?(a=new l_(e),t.set(o,[a])):s>=r.length?(a=new l_(e),r.push(a)):a=r[s],a}function i(){t=new WeakMap}return{get:n,dispose:i}}class kL extends Vi{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=Mb,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class HL extends Vi{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}const zL=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,GL=`uniform sampler2D shadow_pass;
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
}`;function WL(e,t,n){let i=new wp;const o=new Et,s=new Et,r=new de,a=new kL({depthPacking:vb}),c=new HL,l={},u=n.maxTextureSize,f={[Mo]:dn,[dn]:Mo,[Kt]:Kt},h=new ai({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Et},radius:{value:4}},vertexShader:zL,fragmentShader:GL}),d=h.clone();d.defines.HORIZONTAL_PASS=1;const p=new re;p.setAttribute("position",new wt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const m=new Ct(p,h),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=LS;let _=this.type;this.render=function(A,w,C){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||A.length===0)return;const y=e.getRenderTarget(),S=e.getActiveCubeFace(),I=e.getActiveMipmapLevel(),F=e.state;F.setBlending(po),F.buffers.color.setClear(1,1,1,1),F.buffers.depth.setTest(!0),F.setScissorTest(!1);const U=_!==Pi&&this.type===Pi,B=_===Pi&&this.type!==Pi;for(let $=0,H=A.length;$<H;$++){const K=A[$],G=K.shadow;if(G===void 0){console.warn("THREE.WebGLShadowMap:",K,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;o.copy(G.mapSize);const et=G.getFrameExtents();if(o.multiply(et),s.copy(G.mapSize),(o.x>u||o.y>u)&&(o.x>u&&(s.x=Math.floor(u/et.x),o.x=s.x*et.x,G.mapSize.x=s.x),o.y>u&&(s.y=Math.floor(u/et.y),o.y=s.y*et.y,G.mapSize.y=s.y)),G.map===null||U===!0||B===!0){const dt=this.type!==Pi?{minFilter:pn,magFilter:pn}:{};G.map!==null&&G.map.dispose(),G.map=new vo(o.x,o.y,dt),G.map.texture.name=K.name+".shadowMap",G.camera.updateProjectionMatrix()}e.setRenderTarget(G.map),e.clear();const ct=G.getViewportCount();for(let dt=0;dt<ct;dt++){const It=G.getViewport(dt);r.set(s.x*It.x,s.y*It.y,s.x*It.z,s.y*It.w),F.viewport(r),G.updateMatrices(K,dt),i=G.getFrustum(),v(w,C,G.camera,K,this.type)}G.isPointLightShadow!==!0&&this.type===Pi&&M(G,C),G.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(y,S,I)};function M(A,w){const C=t.update(m);h.defines.VSM_SAMPLES!==A.blurSamples&&(h.defines.VSM_SAMPLES=A.blurSamples,d.defines.VSM_SAMPLES=A.blurSamples,h.needsUpdate=!0,d.needsUpdate=!0),A.mapPass===null&&(A.mapPass=new vo(o.x,o.y)),h.uniforms.shadow_pass.value=A.map.texture,h.uniforms.resolution.value=A.mapSize,h.uniforms.radius.value=A.radius,e.setRenderTarget(A.mapPass),e.clear(),e.renderBufferDirect(w,null,C,h,m,null),d.uniforms.shadow_pass.value=A.mapPass.texture,d.uniforms.resolution.value=A.mapSize,d.uniforms.radius.value=A.radius,e.setRenderTarget(A.map),e.clear(),e.renderBufferDirect(w,null,C,d,m,null)}function x(A,w,C,y){let S=null;const I=C.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(I!==void 0)S=I;else if(S=C.isPointLight===!0?c:a,e.localClippingEnabled&&w.clipShadows===!0&&Array.isArray(w.clippingPlanes)&&w.clippingPlanes.length!==0||w.displacementMap&&w.displacementScale!==0||w.alphaMap&&w.alphaTest>0||w.map&&w.alphaTest>0){const F=S.uuid,U=w.uuid;let B=l[F];B===void 0&&(B={},l[F]=B);let $=B[U];$===void 0&&($=S.clone(),B[U]=$,w.addEventListener("dispose",b)),S=$}if(S.visible=w.visible,S.wireframe=w.wireframe,y===Pi?S.side=w.shadowSide!==null?w.shadowSide:w.side:S.side=w.shadowSide!==null?w.shadowSide:f[w.side],S.alphaMap=w.alphaMap,S.alphaTest=w.alphaTest,S.map=w.map,S.clipShadows=w.clipShadows,S.clippingPlanes=w.clippingPlanes,S.clipIntersection=w.clipIntersection,S.displacementMap=w.displacementMap,S.displacementScale=w.displacementScale,S.displacementBias=w.displacementBias,S.wireframeLinewidth=w.wireframeLinewidth,S.linewidth=w.linewidth,C.isPointLight===!0&&S.isMeshDistanceMaterial===!0){const F=e.properties.get(S);F.light=C}return S}function v(A,w,C,y,S){if(A.visible===!1)return;if(A.layers.test(w.layers)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&S===Pi)&&(!A.frustumCulled||i.intersectsObject(A))){A.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse,A.matrixWorld);const U=t.update(A),B=A.material;if(Array.isArray(B)){const $=U.groups;for(let H=0,K=$.length;H<K;H++){const G=$[H],et=B[G.materialIndex];if(et&&et.visible){const ct=x(A,et,y,S);A.onBeforeShadow(e,A,w,C,U,ct,G),e.renderBufferDirect(C,null,U,ct,A,G),A.onAfterShadow(e,A,w,C,U,ct,G)}}}else if(B.visible){const $=x(A,B,y,S);A.onBeforeShadow(e,A,w,C,U,$,null),e.renderBufferDirect(C,null,U,$,A,null),A.onAfterShadow(e,A,w,C,U,$,null)}}const F=A.children;for(let U=0,B=F.length;U<B;U++)v(F[U],w,C,y,S)}function b(A){A.target.removeEventListener("dispose",b);for(const C in l){const y=l[C],S=A.target.uuid;S in y&&(y[S].dispose(),delete y[S])}}}const VL={[ld]:ud,[fd]:pd,[hd]:md,[mr]:dd,[ud]:ld,[pd]:fd,[md]:hd,[dd]:mr};function XL(e,t){function n(){let L=!1;const rt=new de;let V=null;const Q=new de(0,0,0,0);return{setMask:function(ft){V!==ft&&!L&&(e.colorMask(ft,ft,ft,ft),V=ft)},setLocked:function(ft){L=ft},setClear:function(ft,lt,Ht,be,tn){tn===!0&&(ft*=be,lt*=be,Ht*=be),rt.set(ft,lt,Ht,be),Q.equals(rt)===!1&&(e.clearColor(ft,lt,Ht,be),Q.copy(rt))},reset:function(){L=!1,V=null,Q.set(-1,0,0,0)}}}function i(){let L=!1,rt=!1,V=null,Q=null,ft=null;return{setReversed:function(lt){if(rt!==lt){const Ht=t.get("EXT_clip_control");rt?Ht.clipControlEXT(Ht.LOWER_LEFT_EXT,Ht.ZERO_TO_ONE_EXT):Ht.clipControlEXT(Ht.LOWER_LEFT_EXT,Ht.NEGATIVE_ONE_TO_ONE_EXT);const be=ft;ft=null,this.setClear(be)}rt=lt},getReversed:function(){return rt},setTest:function(lt){lt?ot(e.DEPTH_TEST):yt(e.DEPTH_TEST)},setMask:function(lt){V!==lt&&!L&&(e.depthMask(lt),V=lt)},setFunc:function(lt){if(rt&&(lt=VL[lt]),Q!==lt){switch(lt){case ld:e.depthFunc(e.NEVER);break;case ud:e.depthFunc(e.ALWAYS);break;case fd:e.depthFunc(e.LESS);break;case mr:e.depthFunc(e.LEQUAL);break;case hd:e.depthFunc(e.EQUAL);break;case dd:e.depthFunc(e.GEQUAL);break;case pd:e.depthFunc(e.GREATER);break;case md:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}Q=lt}},setLocked:function(lt){L=lt},setClear:function(lt){ft!==lt&&(rt&&(lt=1-lt),e.clearDepth(lt),ft=lt)},reset:function(){L=!1,V=null,Q=null,ft=null,rt=!1}}}function o(){let L=!1,rt=null,V=null,Q=null,ft=null,lt=null,Ht=null,be=null,tn=null;return{setTest:function(fe){L||(fe?ot(e.STENCIL_TEST):yt(e.STENCIL_TEST))},setMask:function(fe){rt!==fe&&!L&&(e.stencilMask(fe),rt=fe)},setFunc:function(fe,Kn,Ti){(V!==fe||Q!==Kn||ft!==Ti)&&(e.stencilFunc(fe,Kn,Ti),V=fe,Q=Kn,ft=Ti)},setOp:function(fe,Kn,Ti){(lt!==fe||Ht!==Kn||be!==Ti)&&(e.stencilOp(fe,Kn,Ti),lt=fe,Ht=Kn,be=Ti)},setLocked:function(fe){L=fe},setClear:function(fe){tn!==fe&&(e.clearStencil(fe),tn=fe)},reset:function(){L=!1,rt=null,V=null,Q=null,ft=null,lt=null,Ht=null,be=null,tn=null}}}const s=new n,r=new i,a=new o,c=new WeakMap,l=new WeakMap;let u={},f={},h=new WeakMap,d=[],p=null,m=!1,g=null,_=null,M=null,x=null,v=null,b=null,A=null,w=new Y(0,0,0),C=0,y=!1,S=null,I=null,F=null,U=null,B=null;const $=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let H=!1,K=0;const G=e.getParameter(e.VERSION);G.indexOf("WebGL")!==-1?(K=parseFloat(/^WebGL (\d)/.exec(G)[1]),H=K>=1):G.indexOf("OpenGL ES")!==-1&&(K=parseFloat(/^OpenGL ES (\d)/.exec(G)[1]),H=K>=2);let et=null,ct={};const dt=e.getParameter(e.SCISSOR_BOX),It=e.getParameter(e.VIEWPORT),kt=new de().fromArray(dt),X=new de().fromArray(It);function q(L,rt,V,Q){const ft=new Uint8Array(4),lt=e.createTexture();e.bindTexture(L,lt),e.texParameteri(L,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(L,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let Ht=0;Ht<V;Ht++)L===e.TEXTURE_3D||L===e.TEXTURE_2D_ARRAY?e.texImage3D(rt,0,e.RGBA,1,1,Q,0,e.RGBA,e.UNSIGNED_BYTE,ft):e.texImage2D(rt+Ht,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,ft);return lt}const ht={};ht[e.TEXTURE_2D]=q(e.TEXTURE_2D,e.TEXTURE_2D,1),ht[e.TEXTURE_CUBE_MAP]=q(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ht[e.TEXTURE_2D_ARRAY]=q(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ht[e.TEXTURE_3D]=q(e.TEXTURE_3D,e.TEXTURE_3D,1,1),s.setClear(0,0,0,1),r.setClear(1),a.setClear(0),ot(e.DEPTH_TEST),r.setFunc(mr),Qt(!1),jt(mg),ot(e.CULL_FACE),D(po);function ot(L){u[L]!==!0&&(e.enable(L),u[L]=!0)}function yt(L){u[L]!==!1&&(e.disable(L),u[L]=!1)}function Lt(L,rt){return f[L]!==rt?(e.bindFramebuffer(L,rt),f[L]=rt,L===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=rt),L===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=rt),!0):!1}function Ft(L,rt){let V=d,Q=!1;if(L){V=h.get(rt),V===void 0&&(V=[],h.set(rt,V));const ft=L.textures;if(V.length!==ft.length||V[0]!==e.COLOR_ATTACHMENT0){for(let lt=0,Ht=ft.length;lt<Ht;lt++)V[lt]=e.COLOR_ATTACHMENT0+lt;V.length=ft.length,Q=!0}}else V[0]!==e.BACK&&(V[0]=e.BACK,Q=!0);Q&&e.drawBuffers(V)}function ue(L){return p!==L?(e.useProgram(L),p=L,!0):!1}const $t={[Vo]:e.FUNC_ADD,[Yw]:e.FUNC_SUBTRACT,[$w]:e.FUNC_REVERSE_SUBTRACT};$t[Zw]=e.MIN,$t[Kw]=e.MAX;const pe={[qw]:e.ZERO,[Jw]:e.ONE,[Qw]:e.SRC_COLOR,[ad]:e.SRC_ALPHA,[ob]:e.SRC_ALPHA_SATURATE,[nb]:e.DST_COLOR,[tb]:e.DST_ALPHA,[jw]:e.ONE_MINUS_SRC_COLOR,[cd]:e.ONE_MINUS_SRC_ALPHA,[ib]:e.ONE_MINUS_DST_COLOR,[eb]:e.ONE_MINUS_DST_ALPHA,[sb]:e.CONSTANT_COLOR,[rb]:e.ONE_MINUS_CONSTANT_COLOR,[ab]:e.CONSTANT_ALPHA,[cb]:e.ONE_MINUS_CONSTANT_ALPHA};function D(L,rt,V,Q,ft,lt,Ht,be,tn,fe){if(L===po){m===!0&&(yt(e.BLEND),m=!1);return}if(m===!1&&(ot(e.BLEND),m=!0),L!==Xw){if(L!==g||fe!==y){if((_!==Vo||v!==Vo)&&(e.blendEquation(e.FUNC_ADD),_=Vo,v=Vo),fe)switch(L){case sr:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case ss:e.blendFunc(e.ONE,e.ONE);break;case gg:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case _g:e.blendFuncSeparate(e.ZERO,e.SRC_COLOR,e.ZERO,e.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}else switch(L){case sr:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case ss:e.blendFunc(e.SRC_ALPHA,e.ONE);break;case gg:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case _g:e.blendFunc(e.ZERO,e.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}M=null,x=null,b=null,A=null,w.set(0,0,0),C=0,g=L,y=fe}return}ft=ft||rt,lt=lt||V,Ht=Ht||Q,(rt!==_||ft!==v)&&(e.blendEquationSeparate($t[rt],$t[ft]),_=rt,v=ft),(V!==M||Q!==x||lt!==b||Ht!==A)&&(e.blendFuncSeparate(pe[V],pe[Q],pe[lt],pe[Ht]),M=V,x=Q,b=lt,A=Ht),(be.equals(w)===!1||tn!==C)&&(e.blendColor(be.r,be.g,be.b,tn),w.copy(be),C=tn),g=L,y=!1}function Nn(L,rt){L.side===Kt?yt(e.CULL_FACE):ot(e.CULL_FACE);let V=L.side===dn;rt&&(V=!V),Qt(V),L.blending===sr&&L.transparent===!1?D(po):D(L.blending,L.blendEquation,L.blendSrc,L.blendDst,L.blendEquationAlpha,L.blendSrcAlpha,L.blendDstAlpha,L.blendColor,L.blendAlpha,L.premultipliedAlpha),r.setFunc(L.depthFunc),r.setTest(L.depthTest),r.setMask(L.depthWrite),s.setMask(L.colorWrite);const Q=L.stencilWrite;a.setTest(Q),Q&&(a.setMask(L.stencilWriteMask),a.setFunc(L.stencilFunc,L.stencilRef,L.stencilFuncMask),a.setOp(L.stencilFail,L.stencilZFail,L.stencilZPass)),Me(L.polygonOffset,L.polygonOffsetFactor,L.polygonOffsetUnits),L.alphaToCoverage===!0?ot(e.SAMPLE_ALPHA_TO_COVERAGE):yt(e.SAMPLE_ALPHA_TO_COVERAGE)}function Qt(L){S!==L&&(L?e.frontFace(e.CW):e.frontFace(e.CCW),S=L)}function jt(L){L!==Gw?(ot(e.CULL_FACE),L!==I&&(L===mg?e.cullFace(e.BACK):L===Ww?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))):yt(e.CULL_FACE),I=L}function bt(L){L!==F&&(H&&e.lineWidth(L),F=L)}function Me(L,rt,V){L?(ot(e.POLYGON_OFFSET_FILL),(U!==rt||B!==V)&&(e.polygonOffset(rt,V),U=rt,B=V)):yt(e.POLYGON_OFFSET_FILL)}function Tt(L){L?ot(e.SCISSOR_TEST):yt(e.SCISSOR_TEST)}function R(L){L===void 0&&(L=e.TEXTURE0+$-1),et!==L&&(e.activeTexture(L),et=L)}function E(L,rt,V){V===void 0&&(et===null?V=e.TEXTURE0+$-1:V=et);let Q=ct[V];Q===void 0&&(Q={type:void 0,texture:void 0},ct[V]=Q),(Q.type!==L||Q.texture!==rt)&&(et!==V&&(e.activeTexture(V),et=V),e.bindTexture(L,rt||ht[L]),Q.type=L,Q.texture=rt)}function k(){const L=ct[et];L!==void 0&&L.type!==void 0&&(e.bindTexture(L.type,null),L.type=void 0,L.texture=void 0)}function J(){try{e.compressedTexImage2D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function tt(){try{e.compressedTexImage3D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Z(){try{e.texSubImage2D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function xt(){try{e.texSubImage3D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function at(){try{e.compressedTexSubImage2D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function pt(){try{e.compressedTexSubImage3D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function ee(){try{e.texStorage2D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function nt(){try{e.texStorage3D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function mt(){try{e.texImage2D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Rt(){try{e.texImage3D.apply(e,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Dt(L){kt.equals(L)===!1&&(e.scissor(L.x,L.y,L.z,L.w),kt.copy(L))}function gt(L){X.equals(L)===!1&&(e.viewport(L.x,L.y,L.z,L.w),X.copy(L))}function te(L,rt){let V=l.get(rt);V===void 0&&(V=new WeakMap,l.set(rt,V));let Q=V.get(L);Q===void 0&&(Q=e.getUniformBlockIndex(rt,L.name),V.set(L,Q))}function Vt(L,rt){const Q=l.get(rt).get(L);c.get(rt)!==Q&&(e.uniformBlockBinding(rt,Q,L.__bindingPointIndex),c.set(rt,Q))}function ge(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),u={},et=null,ct={},f={},h=new WeakMap,d=[],p=null,m=!1,g=null,_=null,M=null,x=null,v=null,b=null,A=null,w=new Y(0,0,0),C=0,y=!1,S=null,I=null,F=null,U=null,B=null,kt.set(0,0,e.canvas.width,e.canvas.height),X.set(0,0,e.canvas.width,e.canvas.height),s.reset(),r.reset(),a.reset()}return{buffers:{color:s,depth:r,stencil:a},enable:ot,disable:yt,bindFramebuffer:Lt,drawBuffers:Ft,useProgram:ue,setBlending:D,setMaterial:Nn,setFlipSided:Qt,setCullFace:jt,setLineWidth:bt,setPolygonOffset:Me,setScissorTest:Tt,activeTexture:R,bindTexture:E,unbindTexture:k,compressedTexImage2D:J,compressedTexImage3D:tt,texImage2D:mt,texImage3D:Rt,updateUBOMapping:te,uniformBlockBinding:Vt,texStorage2D:ee,texStorage3D:nt,texSubImage2D:Z,texSubImage3D:xt,compressedTexSubImage2D:at,compressedTexSubImage3D:pt,scissor:Dt,viewport:gt,reset:ge}}function u_(e,t,n,i){const o=YL(i);switch(n){case FS:return e*t;case kS:return e*t;case HS:return e*t*2;case vp:return e*t/o.components*o.byteLength;case xp:return e*t/o.components*o.byteLength;case zS:return e*t*2/o.components*o.byteLength;case Sp:return e*t*2/o.components*o.byteLength;case BS:return e*t*3/o.components*o.byteLength;case an:return e*t*4/o.components*o.byteLength;case yp:return e*t*4/o.components*o.byteLength;case Ll:case Pl:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Dl:case Nl:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case xd:case yd:return Math.max(e,16)*Math.max(t,8)/4;case vd:case Sd:return Math.max(e,8)*Math.max(t,8)/2;case Ed:case Td:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Ad:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case wd:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case bd:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case Rd:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case Cd:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case Id:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case Ld:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case Pd:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case Dd:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case Nd:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Od:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case Ud:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case Fd:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Bd:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case kd:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case Ol:case Hd:case zd:return Math.ceil(e/4)*Math.ceil(t/4)*16;case GS:case Gd:return Math.ceil(e/4)*Math.ceil(t/4)*8;case Wd:case Vd:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${n} format.`)}function YL(e){switch(e){case xi:case NS:return{byteLength:1,components:1};case $a:case OS:case Nr:return{byteLength:2,components:1};case _p:case Mp:return{byteLength:2,components:4};case rs:case gp:case mi:return{byteLength:4,components:1};case US:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${e}.`)}function $L(e,t,n,i,o,s,r){const a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Et,u=new WeakMap;let f;const h=new WeakMap;let d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(R,E){return d?new OffscreenCanvas(R,E):Ka("canvas")}function m(R,E,k){let J=1;const tt=Tt(R);if((tt.width>k||tt.height>k)&&(J=k/Math.max(tt.width,tt.height)),J<1)if(typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&R instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&R instanceof ImageBitmap||typeof VideoFrame<"u"&&R instanceof VideoFrame){const Z=Math.floor(J*tt.width),xt=Math.floor(J*tt.height);f===void 0&&(f=p(Z,xt));const at=E?p(Z,xt):f;return at.width=Z,at.height=xt,at.getContext("2d").drawImage(R,0,0,Z,xt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+tt.width+"x"+tt.height+") to ("+Z+"x"+xt+")."),at}else return"data"in R&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+tt.width+"x"+tt.height+")."),R;return R}function g(R){return R.generateMipmaps}function _(R){e.generateMipmap(R)}function M(R){return R.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:R.isWebGL3DRenderTarget?e.TEXTURE_3D:R.isWebGLArrayRenderTarget||R.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function x(R,E,k,J,tt=!1){if(R!==null){if(e[R]!==void 0)return e[R];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+R+"'")}let Z=E;if(E===e.RED&&(k===e.FLOAT&&(Z=e.R32F),k===e.HALF_FLOAT&&(Z=e.R16F),k===e.UNSIGNED_BYTE&&(Z=e.R8)),E===e.RED_INTEGER&&(k===e.UNSIGNED_BYTE&&(Z=e.R8UI),k===e.UNSIGNED_SHORT&&(Z=e.R16UI),k===e.UNSIGNED_INT&&(Z=e.R32UI),k===e.BYTE&&(Z=e.R8I),k===e.SHORT&&(Z=e.R16I),k===e.INT&&(Z=e.R32I)),E===e.RG&&(k===e.FLOAT&&(Z=e.RG32F),k===e.HALF_FLOAT&&(Z=e.RG16F),k===e.UNSIGNED_BYTE&&(Z=e.RG8)),E===e.RG_INTEGER&&(k===e.UNSIGNED_BYTE&&(Z=e.RG8UI),k===e.UNSIGNED_SHORT&&(Z=e.RG16UI),k===e.UNSIGNED_INT&&(Z=e.RG32UI),k===e.BYTE&&(Z=e.RG8I),k===e.SHORT&&(Z=e.RG16I),k===e.INT&&(Z=e.RG32I)),E===e.RGB_INTEGER&&(k===e.UNSIGNED_BYTE&&(Z=e.RGB8UI),k===e.UNSIGNED_SHORT&&(Z=e.RGB16UI),k===e.UNSIGNED_INT&&(Z=e.RGB32UI),k===e.BYTE&&(Z=e.RGB8I),k===e.SHORT&&(Z=e.RGB16I),k===e.INT&&(Z=e.RGB32I)),E===e.RGBA_INTEGER&&(k===e.UNSIGNED_BYTE&&(Z=e.RGBA8UI),k===e.UNSIGNED_SHORT&&(Z=e.RGBA16UI),k===e.UNSIGNED_INT&&(Z=e.RGBA32UI),k===e.BYTE&&(Z=e.RGBA8I),k===e.SHORT&&(Z=e.RGBA16I),k===e.INT&&(Z=e.RGBA32I)),E===e.RGB&&k===e.UNSIGNED_INT_5_9_9_9_REV&&(Z=e.RGB9_E5),E===e.RGBA){const xt=tt?Gu:ne.getTransfer(J);k===e.FLOAT&&(Z=e.RGBA32F),k===e.HALF_FLOAT&&(Z=e.RGBA16F),k===e.UNSIGNED_BYTE&&(Z=xt===me?e.SRGB8_ALPHA8:e.RGBA8),k===e.UNSIGNED_SHORT_4_4_4_4&&(Z=e.RGBA4),k===e.UNSIGNED_SHORT_5_5_5_1&&(Z=e.RGB5_A1)}return(Z===e.R16F||Z===e.R32F||Z===e.RG16F||Z===e.RG32F||Z===e.RGBA16F||Z===e.RGBA32F)&&t.get("EXT_color_buffer_float"),Z}function v(R,E){let k;return R?E===null||E===rs||E===Mr?k=e.DEPTH24_STENCIL8:E===mi?k=e.DEPTH32F_STENCIL8:E===$a&&(k=e.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===rs||E===Mr?k=e.DEPTH_COMPONENT24:E===mi?k=e.DEPTH_COMPONENT32F:E===$a&&(k=e.DEPTH_COMPONENT16),k}function b(R,E){return g(R)===!0||R.isFramebufferTexture&&R.minFilter!==pn&&R.minFilter!==we?Math.log2(Math.max(E.width,E.height))+1:R.mipmaps!==void 0&&R.mipmaps.length>0?R.mipmaps.length:R.isCompressedTexture&&Array.isArray(R.image)?E.mipmaps.length:1}function A(R){const E=R.target;E.removeEventListener("dispose",A),C(E),E.isVideoTexture&&u.delete(E)}function w(R){const E=R.target;E.removeEventListener("dispose",w),S(E)}function C(R){const E=i.get(R);if(E.__webglInit===void 0)return;const k=R.source,J=h.get(k);if(J){const tt=J[E.__cacheKey];tt.usedTimes--,tt.usedTimes===0&&y(R),Object.keys(J).length===0&&h.delete(k)}i.remove(R)}function y(R){const E=i.get(R);e.deleteTexture(E.__webglTexture);const k=R.source,J=h.get(k);delete J[E.__cacheKey],r.memory.textures--}function S(R){const E=i.get(R);if(R.depthTexture&&(R.depthTexture.dispose(),i.remove(R.depthTexture)),R.isWebGLCubeRenderTarget)for(let J=0;J<6;J++){if(Array.isArray(E.__webglFramebuffer[J]))for(let tt=0;tt<E.__webglFramebuffer[J].length;tt++)e.deleteFramebuffer(E.__webglFramebuffer[J][tt]);else e.deleteFramebuffer(E.__webglFramebuffer[J]);E.__webglDepthbuffer&&e.deleteRenderbuffer(E.__webglDepthbuffer[J])}else{if(Array.isArray(E.__webglFramebuffer))for(let J=0;J<E.__webglFramebuffer.length;J++)e.deleteFramebuffer(E.__webglFramebuffer[J]);else e.deleteFramebuffer(E.__webglFramebuffer);if(E.__webglDepthbuffer&&e.deleteRenderbuffer(E.__webglDepthbuffer),E.__webglMultisampledFramebuffer&&e.deleteFramebuffer(E.__webglMultisampledFramebuffer),E.__webglColorRenderbuffer)for(let J=0;J<E.__webglColorRenderbuffer.length;J++)E.__webglColorRenderbuffer[J]&&e.deleteRenderbuffer(E.__webglColorRenderbuffer[J]);E.__webglDepthRenderbuffer&&e.deleteRenderbuffer(E.__webglDepthRenderbuffer)}const k=R.textures;for(let J=0,tt=k.length;J<tt;J++){const Z=i.get(k[J]);Z.__webglTexture&&(e.deleteTexture(Z.__webglTexture),r.memory.textures--),i.remove(k[J])}i.remove(R)}let I=0;function F(){I=0}function U(){const R=I;return R>=o.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+R+" texture units while this GPU supports only "+o.maxTextures),I+=1,R}function B(R){const E=[];return E.push(R.wrapS),E.push(R.wrapT),E.push(R.wrapR||0),E.push(R.magFilter),E.push(R.minFilter),E.push(R.anisotropy),E.push(R.internalFormat),E.push(R.format),E.push(R.type),E.push(R.generateMipmaps),E.push(R.premultiplyAlpha),E.push(R.flipY),E.push(R.unpackAlignment),E.push(R.colorSpace),E.join()}function $(R,E){const k=i.get(R);if(R.isVideoTexture&&bt(R),R.isRenderTargetTexture===!1&&R.version>0&&k.__version!==R.version){const J=R.image;if(J===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(J.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{X(k,R,E);return}}n.bindTexture(e.TEXTURE_2D,k.__webglTexture,e.TEXTURE0+E)}function H(R,E){const k=i.get(R);if(R.version>0&&k.__version!==R.version){X(k,R,E);return}n.bindTexture(e.TEXTURE_2D_ARRAY,k.__webglTexture,e.TEXTURE0+E)}function K(R,E){const k=i.get(R);if(R.version>0&&k.__version!==R.version){X(k,R,E);return}n.bindTexture(e.TEXTURE_3D,k.__webglTexture,e.TEXTURE0+E)}function G(R,E){const k=i.get(R);if(R.version>0&&k.__version!==R.version){q(k,R,E);return}n.bindTexture(e.TEXTURE_CUBE_MAP,k.__webglTexture,e.TEXTURE0+E)}const et={[si]:e.REPEAT,[Yo]:e.CLAMP_TO_EDGE,[Md]:e.MIRRORED_REPEAT},ct={[pn]:e.NEAREST,[_b]:e.NEAREST_MIPMAP_NEAREST,[Ic]:e.NEAREST_MIPMAP_LINEAR,[we]:e.LINEAR,[Lf]:e.LINEAR_MIPMAP_NEAREST,[so]:e.LINEAR_MIPMAP_LINEAR},dt={[Eb]:e.NEVER,[Cb]:e.ALWAYS,[Tb]:e.LESS,[WS]:e.LEQUAL,[Ab]:e.EQUAL,[Rb]:e.GEQUAL,[wb]:e.GREATER,[bb]:e.NOTEQUAL};function It(R,E){if(E.type===mi&&t.has("OES_texture_float_linear")===!1&&(E.magFilter===we||E.magFilter===Lf||E.magFilter===Ic||E.magFilter===so||E.minFilter===we||E.minFilter===Lf||E.minFilter===Ic||E.minFilter===so)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),e.texParameteri(R,e.TEXTURE_WRAP_S,et[E.wrapS]),e.texParameteri(R,e.TEXTURE_WRAP_T,et[E.wrapT]),(R===e.TEXTURE_3D||R===e.TEXTURE_2D_ARRAY)&&e.texParameteri(R,e.TEXTURE_WRAP_R,et[E.wrapR]),e.texParameteri(R,e.TEXTURE_MAG_FILTER,ct[E.magFilter]),e.texParameteri(R,e.TEXTURE_MIN_FILTER,ct[E.minFilter]),E.compareFunction&&(e.texParameteri(R,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(R,e.TEXTURE_COMPARE_FUNC,dt[E.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===pn||E.minFilter!==Ic&&E.minFilter!==so||E.type===mi&&t.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||i.get(E).__currentAnisotropy){const k=t.get("EXT_texture_filter_anisotropic");e.texParameterf(R,k.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,o.getMaxAnisotropy())),i.get(E).__currentAnisotropy=E.anisotropy}}}function kt(R,E){let k=!1;R.__webglInit===void 0&&(R.__webglInit=!0,E.addEventListener("dispose",A));const J=E.source;let tt=h.get(J);tt===void 0&&(tt={},h.set(J,tt));const Z=B(E);if(Z!==R.__cacheKey){tt[Z]===void 0&&(tt[Z]={texture:e.createTexture(),usedTimes:0},r.memory.textures++,k=!0),tt[Z].usedTimes++;const xt=tt[R.__cacheKey];xt!==void 0&&(tt[R.__cacheKey].usedTimes--,xt.usedTimes===0&&y(E)),R.__cacheKey=Z,R.__webglTexture=tt[Z].texture}return k}function X(R,E,k){let J=e.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(J=e.TEXTURE_2D_ARRAY),E.isData3DTexture&&(J=e.TEXTURE_3D);const tt=kt(R,E),Z=E.source;n.bindTexture(J,R.__webglTexture,e.TEXTURE0+k);const xt=i.get(Z);if(Z.version!==xt.__version||tt===!0){n.activeTexture(e.TEXTURE0+k);const at=ne.getPrimaries(ne.workingColorSpace),pt=E.colorSpace===Di?null:ne.getPrimaries(E.colorSpace),ee=E.colorSpace===Di||at===pt?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,E.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,ee);let nt=m(E.image,!1,o.maxTextureSize);nt=Me(E,nt);const mt=s.convert(E.format,E.colorSpace),Rt=s.convert(E.type);let Dt=x(E.internalFormat,mt,Rt,E.colorSpace,E.isVideoTexture);It(J,E);let gt;const te=E.mipmaps,Vt=E.isVideoTexture!==!0,ge=xt.__version===void 0||tt===!0,L=Z.dataReady,rt=b(E,nt);if(E.isDepthTexture)Dt=v(E.format===vr,E.type),ge&&(Vt?n.texStorage2D(e.TEXTURE_2D,1,Dt,nt.width,nt.height):n.texImage2D(e.TEXTURE_2D,0,Dt,nt.width,nt.height,0,mt,Rt,null));else if(E.isDataTexture)if(te.length>0){Vt&&ge&&n.texStorage2D(e.TEXTURE_2D,rt,Dt,te[0].width,te[0].height);for(let V=0,Q=te.length;V<Q;V++)gt=te[V],Vt?L&&n.texSubImage2D(e.TEXTURE_2D,V,0,0,gt.width,gt.height,mt,Rt,gt.data):n.texImage2D(e.TEXTURE_2D,V,Dt,gt.width,gt.height,0,mt,Rt,gt.data);E.generateMipmaps=!1}else Vt?(ge&&n.texStorage2D(e.TEXTURE_2D,rt,Dt,nt.width,nt.height),L&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,nt.width,nt.height,mt,Rt,nt.data)):n.texImage2D(e.TEXTURE_2D,0,Dt,nt.width,nt.height,0,mt,Rt,nt.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){Vt&&ge&&n.texStorage3D(e.TEXTURE_2D_ARRAY,rt,Dt,te[0].width,te[0].height,nt.depth);for(let V=0,Q=te.length;V<Q;V++)if(gt=te[V],E.format!==an)if(mt!==null)if(Vt){if(L)if(E.layerUpdates.size>0){const ft=u_(gt.width,gt.height,E.format,E.type);for(const lt of E.layerUpdates){const Ht=gt.data.subarray(lt*ft/gt.data.BYTES_PER_ELEMENT,(lt+1)*ft/gt.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,V,0,0,lt,gt.width,gt.height,1,mt,Ht)}E.clearLayerUpdates()}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,V,0,0,0,gt.width,gt.height,nt.depth,mt,gt.data)}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,V,Dt,gt.width,gt.height,nt.depth,0,gt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Vt?L&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,V,0,0,0,gt.width,gt.height,nt.depth,mt,Rt,gt.data):n.texImage3D(e.TEXTURE_2D_ARRAY,V,Dt,gt.width,gt.height,nt.depth,0,mt,Rt,gt.data)}else{Vt&&ge&&n.texStorage2D(e.TEXTURE_2D,rt,Dt,te[0].width,te[0].height);for(let V=0,Q=te.length;V<Q;V++)gt=te[V],E.format!==an?mt!==null?Vt?L&&n.compressedTexSubImage2D(e.TEXTURE_2D,V,0,0,gt.width,gt.height,mt,gt.data):n.compressedTexImage2D(e.TEXTURE_2D,V,Dt,gt.width,gt.height,0,gt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Vt?L&&n.texSubImage2D(e.TEXTURE_2D,V,0,0,gt.width,gt.height,mt,Rt,gt.data):n.texImage2D(e.TEXTURE_2D,V,Dt,gt.width,gt.height,0,mt,Rt,gt.data)}else if(E.isDataArrayTexture)if(Vt){if(ge&&n.texStorage3D(e.TEXTURE_2D_ARRAY,rt,Dt,nt.width,nt.height,nt.depth),L)if(E.layerUpdates.size>0){const V=u_(nt.width,nt.height,E.format,E.type);for(const Q of E.layerUpdates){const ft=nt.data.subarray(Q*V/nt.data.BYTES_PER_ELEMENT,(Q+1)*V/nt.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,Q,nt.width,nt.height,1,mt,Rt,ft)}E.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,nt.width,nt.height,nt.depth,mt,Rt,nt.data)}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,Dt,nt.width,nt.height,nt.depth,0,mt,Rt,nt.data);else if(E.isData3DTexture)Vt?(ge&&n.texStorage3D(e.TEXTURE_3D,rt,Dt,nt.width,nt.height,nt.depth),L&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,nt.width,nt.height,nt.depth,mt,Rt,nt.data)):n.texImage3D(e.TEXTURE_3D,0,Dt,nt.width,nt.height,nt.depth,0,mt,Rt,nt.data);else if(E.isFramebufferTexture){if(ge)if(Vt)n.texStorage2D(e.TEXTURE_2D,rt,Dt,nt.width,nt.height);else{let V=nt.width,Q=nt.height;for(let ft=0;ft<rt;ft++)n.texImage2D(e.TEXTURE_2D,ft,Dt,V,Q,0,mt,Rt,null),V>>=1,Q>>=1}}else if(te.length>0){if(Vt&&ge){const V=Tt(te[0]);n.texStorage2D(e.TEXTURE_2D,rt,Dt,V.width,V.height)}for(let V=0,Q=te.length;V<Q;V++)gt=te[V],Vt?L&&n.texSubImage2D(e.TEXTURE_2D,V,0,0,mt,Rt,gt):n.texImage2D(e.TEXTURE_2D,V,Dt,mt,Rt,gt);E.generateMipmaps=!1}else if(Vt){if(ge){const V=Tt(nt);n.texStorage2D(e.TEXTURE_2D,rt,Dt,V.width,V.height)}L&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,mt,Rt,nt)}else n.texImage2D(e.TEXTURE_2D,0,Dt,mt,Rt,nt);g(E)&&_(J),xt.__version=Z.version,E.onUpdate&&E.onUpdate(E)}R.__version=E.version}function q(R,E,k){if(E.image.length!==6)return;const J=kt(R,E),tt=E.source;n.bindTexture(e.TEXTURE_CUBE_MAP,R.__webglTexture,e.TEXTURE0+k);const Z=i.get(tt);if(tt.version!==Z.__version||J===!0){n.activeTexture(e.TEXTURE0+k);const xt=ne.getPrimaries(ne.workingColorSpace),at=E.colorSpace===Di?null:ne.getPrimaries(E.colorSpace),pt=E.colorSpace===Di||xt===at?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,E.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,pt);const ee=E.isCompressedTexture||E.image[0].isCompressedTexture,nt=E.image[0]&&E.image[0].isDataTexture,mt=[];for(let Q=0;Q<6;Q++)!ee&&!nt?mt[Q]=m(E.image[Q],!0,o.maxCubemapSize):mt[Q]=nt?E.image[Q].image:E.image[Q],mt[Q]=Me(E,mt[Q]);const Rt=mt[0],Dt=s.convert(E.format,E.colorSpace),gt=s.convert(E.type),te=x(E.internalFormat,Dt,gt,E.colorSpace),Vt=E.isVideoTexture!==!0,ge=Z.__version===void 0||J===!0,L=tt.dataReady;let rt=b(E,Rt);It(e.TEXTURE_CUBE_MAP,E);let V;if(ee){Vt&&ge&&n.texStorage2D(e.TEXTURE_CUBE_MAP,rt,te,Rt.width,Rt.height);for(let Q=0;Q<6;Q++){V=mt[Q].mipmaps;for(let ft=0;ft<V.length;ft++){const lt=V[ft];E.format!==an?Dt!==null?Vt?L&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,ft,0,0,lt.width,lt.height,Dt,lt.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,ft,te,lt.width,lt.height,0,lt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Vt?L&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,ft,0,0,lt.width,lt.height,Dt,gt,lt.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,ft,te,lt.width,lt.height,0,Dt,gt,lt.data)}}}else{if(V=E.mipmaps,Vt&&ge){V.length>0&&rt++;const Q=Tt(mt[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,rt,te,Q.width,Q.height)}for(let Q=0;Q<6;Q++)if(nt){Vt?L&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,0,0,0,mt[Q].width,mt[Q].height,Dt,gt,mt[Q].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,0,te,mt[Q].width,mt[Q].height,0,Dt,gt,mt[Q].data);for(let ft=0;ft<V.length;ft++){const Ht=V[ft].image[Q].image;Vt?L&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,ft+1,0,0,Ht.width,Ht.height,Dt,gt,Ht.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,ft+1,te,Ht.width,Ht.height,0,Dt,gt,Ht.data)}}else{Vt?L&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,0,0,0,Dt,gt,mt[Q]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,0,te,Dt,gt,mt[Q]);for(let ft=0;ft<V.length;ft++){const lt=V[ft];Vt?L&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,ft+1,0,0,Dt,gt,lt.image[Q]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Q,ft+1,te,Dt,gt,lt.image[Q])}}}g(E)&&_(e.TEXTURE_CUBE_MAP),Z.__version=tt.version,E.onUpdate&&E.onUpdate(E)}R.__version=E.version}function ht(R,E,k,J,tt,Z){const xt=s.convert(k.format,k.colorSpace),at=s.convert(k.type),pt=x(k.internalFormat,xt,at,k.colorSpace),ee=i.get(E),nt=i.get(k);if(nt.__renderTarget=E,!ee.__hasExternalTextures){const mt=Math.max(1,E.width>>Z),Rt=Math.max(1,E.height>>Z);tt===e.TEXTURE_3D||tt===e.TEXTURE_2D_ARRAY?n.texImage3D(tt,Z,pt,mt,Rt,E.depth,0,xt,at,null):n.texImage2D(tt,Z,pt,mt,Rt,0,xt,at,null)}n.bindFramebuffer(e.FRAMEBUFFER,R),jt(E)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,J,tt,nt.__webglTexture,0,Qt(E)):(tt===e.TEXTURE_2D||tt>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&tt<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,J,tt,nt.__webglTexture,Z),n.bindFramebuffer(e.FRAMEBUFFER,null)}function ot(R,E,k){if(e.bindRenderbuffer(e.RENDERBUFFER,R),E.depthBuffer){const J=E.depthTexture,tt=J&&J.isDepthTexture?J.type:null,Z=v(E.stencilBuffer,tt),xt=E.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,at=Qt(E);jt(E)?a.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,at,Z,E.width,E.height):k?e.renderbufferStorageMultisample(e.RENDERBUFFER,at,Z,E.width,E.height):e.renderbufferStorage(e.RENDERBUFFER,Z,E.width,E.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,xt,e.RENDERBUFFER,R)}else{const J=E.textures;for(let tt=0;tt<J.length;tt++){const Z=J[tt],xt=s.convert(Z.format,Z.colorSpace),at=s.convert(Z.type),pt=x(Z.internalFormat,xt,at,Z.colorSpace),ee=Qt(E);k&&jt(E)===!1?e.renderbufferStorageMultisample(e.RENDERBUFFER,ee,pt,E.width,E.height):jt(E)?a.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ee,pt,E.width,E.height):e.renderbufferStorage(e.RENDERBUFFER,pt,E.width,E.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function yt(R,E){if(E&&E.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(n.bindFramebuffer(e.FRAMEBUFFER,R),!(E.depthTexture&&E.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const J=i.get(E.depthTexture);J.__renderTarget=E,(!J.__webglTexture||E.depthTexture.image.width!==E.width||E.depthTexture.image.height!==E.height)&&(E.depthTexture.image.width=E.width,E.depthTexture.image.height=E.height,E.depthTexture.needsUpdate=!0),$(E.depthTexture,0);const tt=J.__webglTexture,Z=Qt(E);if(E.depthTexture.format===rr)jt(E)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,tt,0,Z):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,tt,0);else if(E.depthTexture.format===vr)jt(E)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,tt,0,Z):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,tt,0);else throw new Error("Unknown depthTexture format")}function Lt(R){const E=i.get(R),k=R.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==R.depthTexture){const J=R.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),J){const tt=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,J.removeEventListener("dispose",tt)};J.addEventListener("dispose",tt),E.__depthDisposeCallback=tt}E.__boundDepthTexture=J}if(R.depthTexture&&!E.__autoAllocateDepthBuffer){if(k)throw new Error("target.depthTexture not supported in Cube render targets");yt(E.__webglFramebuffer,R)}else if(k){E.__webglDepthbuffer=[];for(let J=0;J<6;J++)if(n.bindFramebuffer(e.FRAMEBUFFER,E.__webglFramebuffer[J]),E.__webglDepthbuffer[J]===void 0)E.__webglDepthbuffer[J]=e.createRenderbuffer(),ot(E.__webglDepthbuffer[J],R,!1);else{const tt=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,Z=E.__webglDepthbuffer[J];e.bindRenderbuffer(e.RENDERBUFFER,Z),e.framebufferRenderbuffer(e.FRAMEBUFFER,tt,e.RENDERBUFFER,Z)}}else if(n.bindFramebuffer(e.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=e.createRenderbuffer(),ot(E.__webglDepthbuffer,R,!1);else{const J=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,tt=E.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,tt),e.framebufferRenderbuffer(e.FRAMEBUFFER,J,e.RENDERBUFFER,tt)}n.bindFramebuffer(e.FRAMEBUFFER,null)}function Ft(R,E,k){const J=i.get(R);E!==void 0&&ht(J.__webglFramebuffer,R,R.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),k!==void 0&&Lt(R)}function ue(R){const E=R.texture,k=i.get(R),J=i.get(E);R.addEventListener("dispose",w);const tt=R.textures,Z=R.isWebGLCubeRenderTarget===!0,xt=tt.length>1;if(xt||(J.__webglTexture===void 0&&(J.__webglTexture=e.createTexture()),J.__version=E.version,r.memory.textures++),Z){k.__webglFramebuffer=[];for(let at=0;at<6;at++)if(E.mipmaps&&E.mipmaps.length>0){k.__webglFramebuffer[at]=[];for(let pt=0;pt<E.mipmaps.length;pt++)k.__webglFramebuffer[at][pt]=e.createFramebuffer()}else k.__webglFramebuffer[at]=e.createFramebuffer()}else{if(E.mipmaps&&E.mipmaps.length>0){k.__webglFramebuffer=[];for(let at=0;at<E.mipmaps.length;at++)k.__webglFramebuffer[at]=e.createFramebuffer()}else k.__webglFramebuffer=e.createFramebuffer();if(xt)for(let at=0,pt=tt.length;at<pt;at++){const ee=i.get(tt[at]);ee.__webglTexture===void 0&&(ee.__webglTexture=e.createTexture(),r.memory.textures++)}if(R.samples>0&&jt(R)===!1){k.__webglMultisampledFramebuffer=e.createFramebuffer(),k.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,k.__webglMultisampledFramebuffer);for(let at=0;at<tt.length;at++){const pt=tt[at];k.__webglColorRenderbuffer[at]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,k.__webglColorRenderbuffer[at]);const ee=s.convert(pt.format,pt.colorSpace),nt=s.convert(pt.type),mt=x(pt.internalFormat,ee,nt,pt.colorSpace,R.isXRRenderTarget===!0),Rt=Qt(R);e.renderbufferStorageMultisample(e.RENDERBUFFER,Rt,mt,R.width,R.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+at,e.RENDERBUFFER,k.__webglColorRenderbuffer[at])}e.bindRenderbuffer(e.RENDERBUFFER,null),R.depthBuffer&&(k.__webglDepthRenderbuffer=e.createRenderbuffer(),ot(k.__webglDepthRenderbuffer,R,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(Z){n.bindTexture(e.TEXTURE_CUBE_MAP,J.__webglTexture),It(e.TEXTURE_CUBE_MAP,E);for(let at=0;at<6;at++)if(E.mipmaps&&E.mipmaps.length>0)for(let pt=0;pt<E.mipmaps.length;pt++)ht(k.__webglFramebuffer[at][pt],R,E,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+at,pt);else ht(k.__webglFramebuffer[at],R,E,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+at,0);g(E)&&_(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(xt){for(let at=0,pt=tt.length;at<pt;at++){const ee=tt[at],nt=i.get(ee);n.bindTexture(e.TEXTURE_2D,nt.__webglTexture),It(e.TEXTURE_2D,ee),ht(k.__webglFramebuffer,R,ee,e.COLOR_ATTACHMENT0+at,e.TEXTURE_2D,0),g(ee)&&_(e.TEXTURE_2D)}n.unbindTexture()}else{let at=e.TEXTURE_2D;if((R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(at=R.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(at,J.__webglTexture),It(at,E),E.mipmaps&&E.mipmaps.length>0)for(let pt=0;pt<E.mipmaps.length;pt++)ht(k.__webglFramebuffer[pt],R,E,e.COLOR_ATTACHMENT0,at,pt);else ht(k.__webglFramebuffer,R,E,e.COLOR_ATTACHMENT0,at,0);g(E)&&_(at),n.unbindTexture()}R.depthBuffer&&Lt(R)}function $t(R){const E=R.textures;for(let k=0,J=E.length;k<J;k++){const tt=E[k];if(g(tt)){const Z=M(R),xt=i.get(tt).__webglTexture;n.bindTexture(Z,xt),_(Z),n.unbindTexture()}}}const pe=[],D=[];function Nn(R){if(R.samples>0){if(jt(R)===!1){const E=R.textures,k=R.width,J=R.height;let tt=e.COLOR_BUFFER_BIT;const Z=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,xt=i.get(R),at=E.length>1;if(at)for(let pt=0;pt<E.length;pt++)n.bindFramebuffer(e.FRAMEBUFFER,xt.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+pt,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,xt.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+pt,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,xt.__webglMultisampledFramebuffer),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,xt.__webglFramebuffer);for(let pt=0;pt<E.length;pt++){if(R.resolveDepthBuffer&&(R.depthBuffer&&(tt|=e.DEPTH_BUFFER_BIT),R.stencilBuffer&&R.resolveStencilBuffer&&(tt|=e.STENCIL_BUFFER_BIT)),at){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,xt.__webglColorRenderbuffer[pt]);const ee=i.get(E[pt]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,ee,0)}e.blitFramebuffer(0,0,k,J,0,0,k,J,tt,e.NEAREST),c===!0&&(pe.length=0,D.length=0,pe.push(e.COLOR_ATTACHMENT0+pt),R.depthBuffer&&R.resolveDepthBuffer===!1&&(pe.push(Z),D.push(Z),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,D)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,pe))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),at)for(let pt=0;pt<E.length;pt++){n.bindFramebuffer(e.FRAMEBUFFER,xt.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+pt,e.RENDERBUFFER,xt.__webglColorRenderbuffer[pt]);const ee=i.get(E[pt]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,xt.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+pt,e.TEXTURE_2D,ee,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,xt.__webglMultisampledFramebuffer)}else if(R.depthBuffer&&R.resolveDepthBuffer===!1&&c){const E=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[E])}}}function Qt(R){return Math.min(o.maxSamples,R.samples)}function jt(R){const E=i.get(R);return R.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function bt(R){const E=r.render.frame;u.get(R)!==E&&(u.set(R,E),R.update())}function Me(R,E){const k=R.colorSpace,J=R.format,tt=R.type;return R.isCompressedTexture===!0||R.isVideoTexture===!0||k!==Or&&k!==Di&&(ne.getTransfer(k)===me?(J!==an||tt!==xi)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",k)),E}function Tt(R){return typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement?(l.width=R.naturalWidth||R.width,l.height=R.naturalHeight||R.height):typeof VideoFrame<"u"&&R instanceof VideoFrame?(l.width=R.displayWidth,l.height=R.displayHeight):(l.width=R.width,l.height=R.height),l}this.allocateTextureUnit=U,this.resetTextureUnits=F,this.setTexture2D=$,this.setTexture2DArray=H,this.setTexture3D=K,this.setTextureCube=G,this.rebindTextures=Ft,this.setupRenderTarget=ue,this.updateRenderTargetMipmap=$t,this.updateMultisampleRenderTarget=Nn,this.setupDepthRenderbuffer=Lt,this.setupFrameBufferTexture=ht,this.useMultisampledRTT=jt}function ZL(e,t){function n(i,o=Di){let s;const r=ne.getTransfer(o);if(i===xi)return e.UNSIGNED_BYTE;if(i===_p)return e.UNSIGNED_SHORT_4_4_4_4;if(i===Mp)return e.UNSIGNED_SHORT_5_5_5_1;if(i===US)return e.UNSIGNED_INT_5_9_9_9_REV;if(i===NS)return e.BYTE;if(i===OS)return e.SHORT;if(i===$a)return e.UNSIGNED_SHORT;if(i===gp)return e.INT;if(i===rs)return e.UNSIGNED_INT;if(i===mi)return e.FLOAT;if(i===Nr)return e.HALF_FLOAT;if(i===FS)return e.ALPHA;if(i===BS)return e.RGB;if(i===an)return e.RGBA;if(i===kS)return e.LUMINANCE;if(i===HS)return e.LUMINANCE_ALPHA;if(i===rr)return e.DEPTH_COMPONENT;if(i===vr)return e.DEPTH_STENCIL;if(i===vp)return e.RED;if(i===xp)return e.RED_INTEGER;if(i===zS)return e.RG;if(i===Sp)return e.RG_INTEGER;if(i===yp)return e.RGBA_INTEGER;if(i===Ll||i===Pl||i===Dl||i===Nl)if(r===me)if(s=t.get("WEBGL_compressed_texture_s3tc_srgb"),s!==null){if(i===Ll)return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Pl)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Dl)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Nl)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(s=t.get("WEBGL_compressed_texture_s3tc"),s!==null){if(i===Ll)return s.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Pl)return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Dl)return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Nl)return s.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===vd||i===xd||i===Sd||i===yd)if(s=t.get("WEBGL_compressed_texture_pvrtc"),s!==null){if(i===vd)return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===xd)return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===Sd)return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===yd)return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===Ed||i===Td||i===Ad)if(s=t.get("WEBGL_compressed_texture_etc"),s!==null){if(i===Ed||i===Td)return r===me?s.COMPRESSED_SRGB8_ETC2:s.COMPRESSED_RGB8_ETC2;if(i===Ad)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:s.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===wd||i===bd||i===Rd||i===Cd||i===Id||i===Ld||i===Pd||i===Dd||i===Nd||i===Od||i===Ud||i===Fd||i===Bd||i===kd)if(s=t.get("WEBGL_compressed_texture_astc"),s!==null){if(i===wd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:s.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===bd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:s.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===Rd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:s.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===Cd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:s.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===Id)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:s.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===Ld)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:s.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===Pd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:s.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===Dd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:s.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===Nd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:s.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===Od)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:s.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===Ud)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:s.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===Fd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:s.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===Bd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:s.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===kd)return r===me?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:s.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===Ol||i===Hd||i===zd)if(s=t.get("EXT_texture_compression_bptc"),s!==null){if(i===Ol)return r===me?s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:s.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Hd)return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===zd)return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===GS||i===Gd||i===Wd||i===Vd)if(s=t.get("EXT_texture_compression_rgtc"),s!==null){if(i===Ol)return s.COMPRESSED_RED_RGTC1_EXT;if(i===Gd)return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Wd)return s.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Vd)return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Mr?e.UNSIGNED_INT_24_8:e[i]!==void 0?e[i]:null}return{convert:n}}class KL extends Mn{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}}class gi extends Te{constructor(){super(),this.isGroup=!0,this.type="Group"}}const qL={type:"move"};class oh{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new gi,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new gi,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new P,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new P),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new gi,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new P,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new P),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const n=this._hand;if(n)for(const i of t.hand.values())this._getHandJoint(n,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,n,i){let o=null,s=null,r=null;const a=this._targetRay,c=this._grip,l=this._hand;if(t&&n.session.visibilityState!=="visible-blurred"){if(l&&t.hand){r=!0;for(const m of t.hand.values()){const g=n.getJointPose(m,i),_=this._getHandJoint(l,m);g!==null&&(_.matrix.fromArray(g.transform.matrix),_.matrix.decompose(_.position,_.rotation,_.scale),_.matrixWorldNeedsUpdate=!0,_.jointRadius=g.radius),_.visible=g!==null}const u=l.joints["index-finger-tip"],f=l.joints["thumb-tip"],h=u.position.distanceTo(f.position),d=.02,p=.005;l.inputState.pinching&&h>d+p?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&h<=d-p&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(s=n.getPose(t.gripSpace,i),s!==null&&(c.matrix.fromArray(s.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,s.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(s.linearVelocity)):c.hasLinearVelocity=!1,s.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(s.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(o=n.getPose(t.targetRaySpace,i),o===null&&s!==null&&(o=s),o!==null&&(a.matrix.fromArray(o.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,o.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(o.linearVelocity)):a.hasLinearVelocity=!1,o.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(o.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(qL)))}return a!==null&&(a.visible=o!==null),c!==null&&(c.visible=s!==null),l!==null&&(l.visible=r!==null),this}_getHandJoint(t,n){if(t.joints[n.jointName]===void 0){const i=new gi;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[n.jointName]=i,t.add(i)}return t.joints[n.jointName]}}const JL=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,QL=`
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

}`;class jL{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,n,i){if(this.texture===null){const o=new je,s=t.properties.get(o);s.__webglTexture=n.texture,(n.depthNear!=i.depthNear||n.depthFar!=i.depthFar)&&(this.depthNear=n.depthNear,this.depthFar=n.depthFar),this.texture=o}}getMesh(t){if(this.texture!==null&&this.mesh===null){const n=t.cameras[0].viewport,i=new ai({vertexShader:JL,fragmentShader:QL,uniforms:{depthColor:{value:this.texture},depthWidth:{value:n.z},depthHeight:{value:n.w}}});this.mesh=new Ct(new yi(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class tP extends Ur{constructor(t,n){super();const i=this;let o=null,s=1,r=null,a="local-floor",c=1,l=null,u=null,f=null,h=null,d=null,p=null;const m=new jL,g=n.getContextAttributes();let _=null,M=null;const x=[],v=[],b=new Et;let A=null;const w=new Mn;w.viewport=new de;const C=new Mn;C.viewport=new de;const y=[w,C],S=new KL;let I=null,F=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(X){let q=x[X];return q===void 0&&(q=new oh,x[X]=q),q.getTargetRaySpace()},this.getControllerGrip=function(X){let q=x[X];return q===void 0&&(q=new oh,x[X]=q),q.getGripSpace()},this.getHand=function(X){let q=x[X];return q===void 0&&(q=new oh,x[X]=q),q.getHandSpace()};function U(X){const q=v.indexOf(X.inputSource);if(q===-1)return;const ht=x[q];ht!==void 0&&(ht.update(X.inputSource,X.frame,l||r),ht.dispatchEvent({type:X.type,data:X.inputSource}))}function B(){o.removeEventListener("select",U),o.removeEventListener("selectstart",U),o.removeEventListener("selectend",U),o.removeEventListener("squeeze",U),o.removeEventListener("squeezestart",U),o.removeEventListener("squeezeend",U),o.removeEventListener("end",B),o.removeEventListener("inputsourceschange",$);for(let X=0;X<x.length;X++){const q=v[X];q!==null&&(v[X]=null,x[X].disconnect(q))}I=null,F=null,m.reset(),t.setRenderTarget(_),d=null,h=null,f=null,o=null,M=null,kt.stop(),i.isPresenting=!1,t.setPixelRatio(A),t.setSize(b.width,b.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(X){s=X,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(X){a=X,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||r},this.setReferenceSpace=function(X){l=X},this.getBaseLayer=function(){return h!==null?h:d},this.getBinding=function(){return f},this.getFrame=function(){return p},this.getSession=function(){return o},this.setSession=async function(X){if(o=X,o!==null){if(_=t.getRenderTarget(),o.addEventListener("select",U),o.addEventListener("selectstart",U),o.addEventListener("selectend",U),o.addEventListener("squeeze",U),o.addEventListener("squeezestart",U),o.addEventListener("squeezeend",U),o.addEventListener("end",B),o.addEventListener("inputsourceschange",$),g.xrCompatible!==!0&&await n.makeXRCompatible(),A=t.getPixelRatio(),t.getSize(b),o.renderState.layers===void 0){const q={antialias:g.antialias,alpha:!0,depth:g.depth,stencil:g.stencil,framebufferScaleFactor:s};d=new XRWebGLLayer(o,n,q),o.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),M=new vo(d.framebufferWidth,d.framebufferHeight,{format:an,type:xi,colorSpace:t.outputColorSpace,stencilBuffer:g.stencil})}else{let q=null,ht=null,ot=null;g.depth&&(ot=g.stencil?n.DEPTH24_STENCIL8:n.DEPTH_COMPONENT24,q=g.stencil?vr:rr,ht=g.stencil?Mr:rs);const yt={colorFormat:n.RGBA8,depthFormat:ot,scaleFactor:s};f=new XRWebGLBinding(o,n),h=f.createProjectionLayer(yt),o.updateRenderState({layers:[h]}),t.setPixelRatio(1),t.setSize(h.textureWidth,h.textureHeight,!1),M=new vo(h.textureWidth,h.textureHeight,{format:an,type:xi,depthTexture:new ty(h.textureWidth,h.textureHeight,ht,void 0,void 0,void 0,void 0,void 0,void 0,q),stencilBuffer:g.stencil,colorSpace:t.outputColorSpace,samples:g.antialias?4:0,resolveDepthBuffer:h.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(c),l=null,r=await o.requestReferenceSpace(a),kt.setContext(o),kt.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(o!==null)return o.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function $(X){for(let q=0;q<X.removed.length;q++){const ht=X.removed[q],ot=v.indexOf(ht);ot>=0&&(v[ot]=null,x[ot].disconnect(ht))}for(let q=0;q<X.added.length;q++){const ht=X.added[q];let ot=v.indexOf(ht);if(ot===-1){for(let Lt=0;Lt<x.length;Lt++)if(Lt>=v.length){v.push(ht),ot=Lt;break}else if(v[Lt]===null){v[Lt]=ht,ot=Lt;break}if(ot===-1)break}const yt=x[ot];yt&&yt.connect(ht)}}const H=new P,K=new P;function G(X,q,ht){H.setFromMatrixPosition(q.matrixWorld),K.setFromMatrixPosition(ht.matrixWorld);const ot=H.distanceTo(K),yt=q.projectionMatrix.elements,Lt=ht.projectionMatrix.elements,Ft=yt[14]/(yt[10]-1),ue=yt[14]/(yt[10]+1),$t=(yt[9]+1)/yt[5],pe=(yt[9]-1)/yt[5],D=(yt[8]-1)/yt[0],Nn=(Lt[8]+1)/Lt[0],Qt=Ft*D,jt=Ft*Nn,bt=ot/(-D+Nn),Me=bt*-D;if(q.matrixWorld.decompose(X.position,X.quaternion,X.scale),X.translateX(Me),X.translateZ(bt),X.matrixWorld.compose(X.position,X.quaternion,X.scale),X.matrixWorldInverse.copy(X.matrixWorld).invert(),yt[10]===-1)X.projectionMatrix.copy(q.projectionMatrix),X.projectionMatrixInverse.copy(q.projectionMatrixInverse);else{const Tt=Ft+bt,R=ue+bt,E=Qt-Me,k=jt+(ot-Me),J=$t*ue/R*Tt,tt=pe*ue/R*Tt;X.projectionMatrix.makePerspective(E,k,J,tt,Tt,R),X.projectionMatrixInverse.copy(X.projectionMatrix).invert()}}function et(X,q){q===null?X.matrixWorld.copy(X.matrix):X.matrixWorld.multiplyMatrices(q.matrixWorld,X.matrix),X.matrixWorldInverse.copy(X.matrixWorld).invert()}this.updateCamera=function(X){if(o===null)return;let q=X.near,ht=X.far;m.texture!==null&&(m.depthNear>0&&(q=m.depthNear),m.depthFar>0&&(ht=m.depthFar)),S.near=C.near=w.near=q,S.far=C.far=w.far=ht,(I!==S.near||F!==S.far)&&(o.updateRenderState({depthNear:S.near,depthFar:S.far}),I=S.near,F=S.far),w.layers.mask=X.layers.mask|2,C.layers.mask=X.layers.mask|4,S.layers.mask=w.layers.mask|C.layers.mask;const ot=X.parent,yt=S.cameras;et(S,ot);for(let Lt=0;Lt<yt.length;Lt++)et(yt[Lt],ot);yt.length===2?G(S,w,C):S.projectionMatrix.copy(w.projectionMatrix),ct(X,S,ot)};function ct(X,q,ht){ht===null?X.matrix.copy(q.matrixWorld):(X.matrix.copy(ht.matrixWorld),X.matrix.invert(),X.matrix.multiply(q.matrixWorld)),X.matrix.decompose(X.position,X.quaternion,X.scale),X.updateMatrixWorld(!0),X.projectionMatrix.copy(q.projectionMatrix),X.projectionMatrixInverse.copy(q.projectionMatrixInverse),X.isPerspectiveCamera&&(X.fov=Za*2*Math.atan(1/X.projectionMatrix.elements[5]),X.zoom=1)}this.getCamera=function(){return S},this.getFoveation=function(){if(!(h===null&&d===null))return c},this.setFoveation=function(X){c=X,h!==null&&(h.fixedFoveation=X),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=X)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(S)};let dt=null;function It(X,q){if(u=q.getViewerPose(l||r),p=q,u!==null){const ht=u.views;d!==null&&(t.setRenderTargetFramebuffer(M,d.framebuffer),t.setRenderTarget(M));let ot=!1;ht.length!==S.cameras.length&&(S.cameras.length=0,ot=!0);for(let Lt=0;Lt<ht.length;Lt++){const Ft=ht[Lt];let ue=null;if(d!==null)ue=d.getViewport(Ft);else{const pe=f.getViewSubImage(h,Ft);ue=pe.viewport,Lt===0&&(t.setRenderTargetTextures(M,pe.colorTexture,h.ignoreDepthValues?void 0:pe.depthStencilTexture),t.setRenderTarget(M))}let $t=y[Lt];$t===void 0&&($t=new Mn,$t.layers.enable(Lt),$t.viewport=new de,y[Lt]=$t),$t.matrix.fromArray(Ft.transform.matrix),$t.matrix.decompose($t.position,$t.quaternion,$t.scale),$t.projectionMatrix.fromArray(Ft.projectionMatrix),$t.projectionMatrixInverse.copy($t.projectionMatrix).invert(),$t.viewport.set(ue.x,ue.y,ue.width,ue.height),Lt===0&&(S.matrix.copy($t.matrix),S.matrix.decompose(S.position,S.quaternion,S.scale)),ot===!0&&S.cameras.push($t)}const yt=o.enabledFeatures;if(yt&&yt.includes("depth-sensing")){const Lt=f.getDepthInformation(ht[0]);Lt&&Lt.isValid&&Lt.texture&&m.init(t,Lt,o.renderState)}}for(let ht=0;ht<x.length;ht++){const ot=v[ht],yt=x[ht];ot!==null&&yt!==void 0&&yt.update(ot,q,l||r)}dt&&dt(X,q),q.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:q}),p=null}const kt=new jS;kt.setAnimationLoop(It),this.setAnimationLoop=function(X){dt=X},this.dispose=function(){}}}const Fo=new ri,eP=new ie;function nP(e,t){function n(g,_){g.matrixAutoUpdate===!0&&g.updateMatrix(),_.value.copy(g.matrix)}function i(g,_){_.color.getRGB(g.fogColor.value,qS(e)),_.isFog?(g.fogNear.value=_.near,g.fogFar.value=_.far):_.isFogExp2&&(g.fogDensity.value=_.density)}function o(g,_,M,x,v){_.isMeshBasicMaterial||_.isMeshLambertMaterial?s(g,_):_.isMeshToonMaterial?(s(g,_),f(g,_)):_.isMeshPhongMaterial?(s(g,_),u(g,_)):_.isMeshStandardMaterial?(s(g,_),h(g,_),_.isMeshPhysicalMaterial&&d(g,_,v)):_.isMeshMatcapMaterial?(s(g,_),p(g,_)):_.isMeshDepthMaterial?s(g,_):_.isMeshDistanceMaterial?(s(g,_),m(g,_)):_.isMeshNormalMaterial?s(g,_):_.isLineBasicMaterial?(r(g,_),_.isLineDashedMaterial&&a(g,_)):_.isPointsMaterial?c(g,_,M,x):_.isSpriteMaterial?l(g,_):_.isShadowMaterial?(g.color.value.copy(_.color),g.opacity.value=_.opacity):_.isShaderMaterial&&(_.uniformsNeedUpdate=!1)}function s(g,_){g.opacity.value=_.opacity,_.color&&g.diffuse.value.copy(_.color),_.emissive&&g.emissive.value.copy(_.emissive).multiplyScalar(_.emissiveIntensity),_.map&&(g.map.value=_.map,n(_.map,g.mapTransform)),_.alphaMap&&(g.alphaMap.value=_.alphaMap,n(_.alphaMap,g.alphaMapTransform)),_.bumpMap&&(g.bumpMap.value=_.bumpMap,n(_.bumpMap,g.bumpMapTransform),g.bumpScale.value=_.bumpScale,_.side===dn&&(g.bumpScale.value*=-1)),_.normalMap&&(g.normalMap.value=_.normalMap,n(_.normalMap,g.normalMapTransform),g.normalScale.value.copy(_.normalScale),_.side===dn&&g.normalScale.value.negate()),_.displacementMap&&(g.displacementMap.value=_.displacementMap,n(_.displacementMap,g.displacementMapTransform),g.displacementScale.value=_.displacementScale,g.displacementBias.value=_.displacementBias),_.emissiveMap&&(g.emissiveMap.value=_.emissiveMap,n(_.emissiveMap,g.emissiveMapTransform)),_.specularMap&&(g.specularMap.value=_.specularMap,n(_.specularMap,g.specularMapTransform)),_.alphaTest>0&&(g.alphaTest.value=_.alphaTest);const M=t.get(_),x=M.envMap,v=M.envMapRotation;x&&(g.envMap.value=x,Fo.copy(v),Fo.x*=-1,Fo.y*=-1,Fo.z*=-1,x.isCubeTexture&&x.isRenderTargetTexture===!1&&(Fo.y*=-1,Fo.z*=-1),g.envMapRotation.value.setFromMatrix4(eP.makeRotationFromEuler(Fo)),g.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=_.reflectivity,g.ior.value=_.ior,g.refractionRatio.value=_.refractionRatio),_.lightMap&&(g.lightMap.value=_.lightMap,g.lightMapIntensity.value=_.lightMapIntensity,n(_.lightMap,g.lightMapTransform)),_.aoMap&&(g.aoMap.value=_.aoMap,g.aoMapIntensity.value=_.aoMapIntensity,n(_.aoMap,g.aoMapTransform))}function r(g,_){g.diffuse.value.copy(_.color),g.opacity.value=_.opacity,_.map&&(g.map.value=_.map,n(_.map,g.mapTransform))}function a(g,_){g.dashSize.value=_.dashSize,g.totalSize.value=_.dashSize+_.gapSize,g.scale.value=_.scale}function c(g,_,M,x){g.diffuse.value.copy(_.color),g.opacity.value=_.opacity,g.size.value=_.size*M,g.scale.value=x*.5,_.map&&(g.map.value=_.map,n(_.map,g.uvTransform)),_.alphaMap&&(g.alphaMap.value=_.alphaMap,n(_.alphaMap,g.alphaMapTransform)),_.alphaTest>0&&(g.alphaTest.value=_.alphaTest)}function l(g,_){g.diffuse.value.copy(_.color),g.opacity.value=_.opacity,g.rotation.value=_.rotation,_.map&&(g.map.value=_.map,n(_.map,g.mapTransform)),_.alphaMap&&(g.alphaMap.value=_.alphaMap,n(_.alphaMap,g.alphaMapTransform)),_.alphaTest>0&&(g.alphaTest.value=_.alphaTest)}function u(g,_){g.specular.value.copy(_.specular),g.shininess.value=Math.max(_.shininess,1e-4)}function f(g,_){_.gradientMap&&(g.gradientMap.value=_.gradientMap)}function h(g,_){g.metalness.value=_.metalness,_.metalnessMap&&(g.metalnessMap.value=_.metalnessMap,n(_.metalnessMap,g.metalnessMapTransform)),g.roughness.value=_.roughness,_.roughnessMap&&(g.roughnessMap.value=_.roughnessMap,n(_.roughnessMap,g.roughnessMapTransform)),_.envMap&&(g.envMapIntensity.value=_.envMapIntensity)}function d(g,_,M){g.ior.value=_.ior,_.sheen>0&&(g.sheenColor.value.copy(_.sheenColor).multiplyScalar(_.sheen),g.sheenRoughness.value=_.sheenRoughness,_.sheenColorMap&&(g.sheenColorMap.value=_.sheenColorMap,n(_.sheenColorMap,g.sheenColorMapTransform)),_.sheenRoughnessMap&&(g.sheenRoughnessMap.value=_.sheenRoughnessMap,n(_.sheenRoughnessMap,g.sheenRoughnessMapTransform))),_.clearcoat>0&&(g.clearcoat.value=_.clearcoat,g.clearcoatRoughness.value=_.clearcoatRoughness,_.clearcoatMap&&(g.clearcoatMap.value=_.clearcoatMap,n(_.clearcoatMap,g.clearcoatMapTransform)),_.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=_.clearcoatRoughnessMap,n(_.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),_.clearcoatNormalMap&&(g.clearcoatNormalMap.value=_.clearcoatNormalMap,n(_.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(_.clearcoatNormalScale),_.side===dn&&g.clearcoatNormalScale.value.negate())),_.dispersion>0&&(g.dispersion.value=_.dispersion),_.iridescence>0&&(g.iridescence.value=_.iridescence,g.iridescenceIOR.value=_.iridescenceIOR,g.iridescenceThicknessMinimum.value=_.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=_.iridescenceThicknessRange[1],_.iridescenceMap&&(g.iridescenceMap.value=_.iridescenceMap,n(_.iridescenceMap,g.iridescenceMapTransform)),_.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=_.iridescenceThicknessMap,n(_.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),_.transmission>0&&(g.transmission.value=_.transmission,g.transmissionSamplerMap.value=M.texture,g.transmissionSamplerSize.value.set(M.width,M.height),_.transmissionMap&&(g.transmissionMap.value=_.transmissionMap,n(_.transmissionMap,g.transmissionMapTransform)),g.thickness.value=_.thickness,_.thicknessMap&&(g.thicknessMap.value=_.thicknessMap,n(_.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=_.attenuationDistance,g.attenuationColor.value.copy(_.attenuationColor)),_.anisotropy>0&&(g.anisotropyVector.value.set(_.anisotropy*Math.cos(_.anisotropyRotation),_.anisotropy*Math.sin(_.anisotropyRotation)),_.anisotropyMap&&(g.anisotropyMap.value=_.anisotropyMap,n(_.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=_.specularIntensity,g.specularColor.value.copy(_.specularColor),_.specularColorMap&&(g.specularColorMap.value=_.specularColorMap,n(_.specularColorMap,g.specularColorMapTransform)),_.specularIntensityMap&&(g.specularIntensityMap.value=_.specularIntensityMap,n(_.specularIntensityMap,g.specularIntensityMapTransform))}function p(g,_){_.matcap&&(g.matcap.value=_.matcap)}function m(g,_){const M=t.get(_).light;g.referencePosition.value.setFromMatrixPosition(M.matrixWorld),g.nearDistance.value=M.shadow.camera.near,g.farDistance.value=M.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:o}}function iP(e,t,n,i){let o={},s={},r=[];const a=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(M,x){const v=x.program;i.uniformBlockBinding(M,v)}function l(M,x){let v=o[M.id];v===void 0&&(p(M),v=u(M),o[M.id]=v,M.addEventListener("dispose",g));const b=x.program;i.updateUBOMapping(M,b);const A=t.render.frame;s[M.id]!==A&&(h(M),s[M.id]=A)}function u(M){const x=f();M.__bindingPointIndex=x;const v=e.createBuffer(),b=M.__size,A=M.usage;return e.bindBuffer(e.UNIFORM_BUFFER,v),e.bufferData(e.UNIFORM_BUFFER,b,A),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,x,v),v}function f(){for(let M=0;M<a;M++)if(r.indexOf(M)===-1)return r.push(M),M;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function h(M){const x=o[M.id],v=M.uniforms,b=M.__cache;e.bindBuffer(e.UNIFORM_BUFFER,x);for(let A=0,w=v.length;A<w;A++){const C=Array.isArray(v[A])?v[A]:[v[A]];for(let y=0,S=C.length;y<S;y++){const I=C[y];if(d(I,A,y,b)===!0){const F=I.__offset,U=Array.isArray(I.value)?I.value:[I.value];let B=0;for(let $=0;$<U.length;$++){const H=U[$],K=m(H);typeof H=="number"||typeof H=="boolean"?(I.__data[0]=H,e.bufferSubData(e.UNIFORM_BUFFER,F+B,I.__data)):H.isMatrix3?(I.__data[0]=H.elements[0],I.__data[1]=H.elements[1],I.__data[2]=H.elements[2],I.__data[3]=0,I.__data[4]=H.elements[3],I.__data[5]=H.elements[4],I.__data[6]=H.elements[5],I.__data[7]=0,I.__data[8]=H.elements[6],I.__data[9]=H.elements[7],I.__data[10]=H.elements[8],I.__data[11]=0):(H.toArray(I.__data,B),B+=K.storage/Float32Array.BYTES_PER_ELEMENT)}e.bufferSubData(e.UNIFORM_BUFFER,F,I.__data)}}}e.bindBuffer(e.UNIFORM_BUFFER,null)}function d(M,x,v,b){const A=M.value,w=x+"_"+v;if(b[w]===void 0)return typeof A=="number"||typeof A=="boolean"?b[w]=A:b[w]=A.clone(),!0;{const C=b[w];if(typeof A=="number"||typeof A=="boolean"){if(C!==A)return b[w]=A,!0}else if(C.equals(A)===!1)return C.copy(A),!0}return!1}function p(M){const x=M.uniforms;let v=0;const b=16;for(let w=0,C=x.length;w<C;w++){const y=Array.isArray(x[w])?x[w]:[x[w]];for(let S=0,I=y.length;S<I;S++){const F=y[S],U=Array.isArray(F.value)?F.value:[F.value];for(let B=0,$=U.length;B<$;B++){const H=U[B],K=m(H),G=v%b,et=G%K.boundary,ct=G+et;v+=et,ct!==0&&b-ct<K.storage&&(v+=b-ct),F.__data=new Float32Array(K.storage/Float32Array.BYTES_PER_ELEMENT),F.__offset=v,v+=K.storage}}}const A=v%b;return A>0&&(v+=b-A),M.__size=v,M.__cache={},this}function m(M){const x={boundary:0,storage:0};return typeof M=="number"||typeof M=="boolean"?(x.boundary=4,x.storage=4):M.isVector2?(x.boundary=8,x.storage=8):M.isVector3||M.isColor?(x.boundary=16,x.storage=12):M.isVector4?(x.boundary=16,x.storage=16):M.isMatrix3?(x.boundary=48,x.storage=48):M.isMatrix4?(x.boundary=64,x.storage=64):M.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",M),x}function g(M){const x=M.target;x.removeEventListener("dispose",g);const v=r.indexOf(x.__bindingPointIndex);r.splice(v,1),e.deleteBuffer(o[x.id]),delete o[x.id],delete s[x.id]}function _(){for(const M in o)e.deleteBuffer(o[M]);r=[],o={},s={}}return{bind:c,update:l,dispose:_}}class ZJ{constructor(t={}){const{canvas:n=Yb(),context:i=null,depth:o=!0,stencil:s=!1,alpha:r=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:f=!1,reverseDepthBuffer:h=!1}=t;this.isWebGLRenderer=!0;let d;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=i.getContextAttributes().alpha}else d=r;const p=new Uint32Array(4),m=new Int32Array(4);let g=null,_=null;const M=[],x=[];this.domElement=n,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=on,this.toneMapping=mo,this.toneMappingExposure=1;const v=this;let b=!1,A=0,w=0,C=null,y=-1,S=null;const I=new de,F=new de;let U=null;const B=new Y(0);let $=0,H=n.width,K=n.height,G=1,et=null,ct=null;const dt=new de(0,0,H,K),It=new de(0,0,H,K);let kt=!1;const X=new wp;let q=!1,ht=!1;const ot=new ie,yt=new ie,Lt=new P,Ft=new de,ue={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let $t=!1;function pe(){return C===null?G:1}let D=i;function Nn(T,N){return n.getContext(T,N)}try{const T={alpha:!0,depth:o,stencil:s,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:u,failIfMajorPerformanceCaveat:f};if("setAttribute"in n&&n.setAttribute("data-engine",`three.js r${pp}`),n.addEventListener("webglcontextlost",Q,!1),n.addEventListener("webglcontextrestored",ft,!1),n.addEventListener("webglcontextcreationerror",lt,!1),D===null){const N="webgl2";if(D=Nn(N,T),D===null)throw Nn(N)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(T){throw console.error("THREE.WebGLRenderer: "+T.message),T}let Qt,jt,bt,Me,Tt,R,E,k,J,tt,Z,xt,at,pt,ee,nt,mt,Rt,Dt,gt,te,Vt,ge,L;function rt(){Qt=new l3(D),Qt.init(),Vt=new ZL(D,Qt),jt=new i3(D,Qt,t,Vt),bt=new XL(D,Qt),jt.reverseDepthBuffer&&h&&bt.buffers.depth.setReversed(!0),Me=new h3(D),Tt=new IL,R=new $L(D,Qt,bt,Tt,jt,Vt,Me),E=new s3(v),k=new c3(v),J=new vR(D),ge=new e3(D,J),tt=new u3(D,J,Me,ge),Z=new p3(D,tt,J,Me),Dt=new d3(D,jt,R),nt=new o3(Tt),xt=new CL(v,E,k,Qt,jt,ge,nt),at=new nP(v,Tt),pt=new PL,ee=new BL(Qt),Rt=new t3(v,E,k,bt,Z,d,c),mt=new WL(v,Z,jt),L=new iP(D,Me,jt,bt),gt=new n3(D,Qt,Me),te=new f3(D,Qt,Me),Me.programs=xt.programs,v.capabilities=jt,v.extensions=Qt,v.properties=Tt,v.renderLists=pt,v.shadowMap=mt,v.state=bt,v.info=Me}rt();const V=new tP(v,D);this.xr=V,this.getContext=function(){return D},this.getContextAttributes=function(){return D.getContextAttributes()},this.forceContextLoss=function(){const T=Qt.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){const T=Qt.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return G},this.setPixelRatio=function(T){T!==void 0&&(G=T,this.setSize(H,K,!1))},this.getSize=function(T){return T.set(H,K)},this.setSize=function(T,N,z=!0){if(V.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}H=T,K=N,n.width=Math.floor(T*G),n.height=Math.floor(N*G),z===!0&&(n.style.width=T+"px",n.style.height=N+"px"),this.setViewport(0,0,T,N)},this.getDrawingBufferSize=function(T){return T.set(H*G,K*G).floor()},this.setDrawingBufferSize=function(T,N,z){H=T,K=N,G=z,n.width=Math.floor(T*z),n.height=Math.floor(N*z),this.setViewport(0,0,T,N)},this.getCurrentViewport=function(T){return T.copy(I)},this.getViewport=function(T){return T.copy(dt)},this.setViewport=function(T,N,z,W){T.isVector4?dt.set(T.x,T.y,T.z,T.w):dt.set(T,N,z,W),bt.viewport(I.copy(dt).multiplyScalar(G).round())},this.getScissor=function(T){return T.copy(It)},this.setScissor=function(T,N,z,W){T.isVector4?It.set(T.x,T.y,T.z,T.w):It.set(T,N,z,W),bt.scissor(F.copy(It).multiplyScalar(G).round())},this.getScissorTest=function(){return kt},this.setScissorTest=function(T){bt.setScissorTest(kt=T)},this.setOpaqueSort=function(T){et=T},this.setTransparentSort=function(T){ct=T},this.getClearColor=function(T){return T.copy(Rt.getClearColor())},this.setClearColor=function(){Rt.setClearColor.apply(Rt,arguments)},this.getClearAlpha=function(){return Rt.getClearAlpha()},this.setClearAlpha=function(){Rt.setClearAlpha.apply(Rt,arguments)},this.clear=function(T=!0,N=!0,z=!0){let W=0;if(T){let O=!1;if(C!==null){const it=C.texture.format;O=it===yp||it===Sp||it===xp}if(O){const it=C.texture.type,ut=it===xi||it===rs||it===$a||it===Mr||it===_p||it===Mp,_t=Rt.getClearColor(),Mt=Rt.getClearAlpha(),Ot=_t.r,zt=_t.g,vt=_t.b;ut?(p[0]=Ot,p[1]=zt,p[2]=vt,p[3]=Mt,D.clearBufferuiv(D.COLOR,0,p)):(m[0]=Ot,m[1]=zt,m[2]=vt,m[3]=Mt,D.clearBufferiv(D.COLOR,0,m))}else W|=D.COLOR_BUFFER_BIT}N&&(W|=D.DEPTH_BUFFER_BIT),z&&(W|=D.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),D.clear(W)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){n.removeEventListener("webglcontextlost",Q,!1),n.removeEventListener("webglcontextrestored",ft,!1),n.removeEventListener("webglcontextcreationerror",lt,!1),pt.dispose(),ee.dispose(),Tt.dispose(),E.dispose(),k.dispose(),Z.dispose(),ge.dispose(),L.dispose(),xt.dispose(),V.dispose(),V.removeEventListener("sessionstart",ag),V.removeEventListener("sessionend",cg),Lo.stop()};function Q(T){T.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),b=!0}function ft(){console.log("THREE.WebGLRenderer: Context Restored."),b=!1;const T=Me.autoReset,N=mt.enabled,z=mt.autoUpdate,W=mt.needsUpdate,O=mt.type;rt(),Me.autoReset=T,mt.enabled=N,mt.autoUpdate=z,mt.needsUpdate=W,mt.type=O}function lt(T){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function Ht(T){const N=T.target;N.removeEventListener("dispose",Ht),be(N)}function be(T){tn(T),Tt.remove(T)}function tn(T){const N=Tt.get(T).programs;N!==void 0&&(N.forEach(function(z){xt.releaseProgram(z)}),T.isShaderMaterial&&xt.releaseShaderCache(T))}this.renderBufferDirect=function(T,N,z,W,O,it){N===null&&(N=ue);const ut=O.isMesh&&O.matrixWorld.determinant()<0,_t=kw(T,N,z,W,O);bt.setMaterial(W,ut);let Mt=z.index,Ot=1;if(W.wireframe===!0){if(Mt=tt.getWireframeAttribute(z),Mt===void 0)return;Ot=2}const zt=z.drawRange,vt=z.attributes.position;let oe=zt.start*Ot,_e=(zt.start+zt.count)*Ot;it!==null&&(oe=Math.max(oe,it.start*Ot),_e=Math.min(_e,(it.start+it.count)*Ot)),Mt!==null?(oe=Math.max(oe,0),_e=Math.min(_e,Mt.count)):vt!=null&&(oe=Math.max(oe,0),_e=Math.min(_e,vt.count));const ve=_e-oe;if(ve<0||ve===1/0)return;ge.setup(O,W,_t,z,Mt);let mn,ae=gt;if(Mt!==null&&(mn=J.get(Mt),ae=te,ae.setIndex(mn)),O.isMesh)W.wireframe===!0?(bt.setLineWidth(W.wireframeLinewidth*pe()),ae.setMode(D.LINES)):ae.setMode(D.TRIANGLES);else if(O.isLine){let St=W.linewidth;St===void 0&&(St=1),bt.setLineWidth(St*pe()),O.isLineSegments?ae.setMode(D.LINES):O.isLineLoop?ae.setMode(D.LINE_LOOP):ae.setMode(D.LINE_STRIP)}else O.isPoints?ae.setMode(D.POINTS):O.isSprite&&ae.setMode(D.TRIANGLES);if(O.isBatchedMesh)if(O._multiDrawInstances!==null)ae.renderMultiDrawInstances(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount,O._multiDrawInstances);else if(Qt.get("WEBGL_multi_draw"))ae.renderMultiDraw(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount);else{const St=O._multiDrawStarts,Ai=O._multiDrawCounts,ce=O._multiDrawCount,qn=Mt?J.get(Mt).bytesPerElement:1,ys=Tt.get(W).currentProgram.getUniforms();for(let wn=0;wn<ce;wn++)ys.setValue(D,"_gl_DrawID",wn),ae.render(St[wn]/qn,Ai[wn])}else if(O.isInstancedMesh)ae.renderInstances(oe,ve,O.count);else if(z.isInstancedBufferGeometry){const St=z._maxInstanceCount!==void 0?z._maxInstanceCount:1/0,Ai=Math.min(z.instanceCount,St);ae.renderInstances(oe,ve,Ai)}else ae.render(oe,ve)};function fe(T,N,z){T.transparent===!0&&T.side===Kt&&T.forceSinglePass===!1?(T.side=dn,T.needsUpdate=!0,Cc(T,N,z),T.side=Mo,T.needsUpdate=!0,Cc(T,N,z),T.side=Kt):Cc(T,N,z)}this.compile=function(T,N,z=null){z===null&&(z=T),_=ee.get(z),_.init(N),x.push(_),z.traverseVisible(function(O){O.isLight&&O.layers.test(N.layers)&&(_.pushLight(O),O.castShadow&&_.pushShadow(O))}),T!==z&&T.traverseVisible(function(O){O.isLight&&O.layers.test(N.layers)&&(_.pushLight(O),O.castShadow&&_.pushShadow(O))}),_.setupLights();const W=new Set;return T.traverse(function(O){if(!(O.isMesh||O.isPoints||O.isLine||O.isSprite))return;const it=O.material;if(it)if(Array.isArray(it))for(let ut=0;ut<it.length;ut++){const _t=it[ut];fe(_t,z,O),W.add(_t)}else fe(it,z,O),W.add(it)}),x.pop(),_=null,W},this.compileAsync=function(T,N,z=null){const W=this.compile(T,N,z);return new Promise(O=>{function it(){if(W.forEach(function(ut){Tt.get(ut).currentProgram.isReady()&&W.delete(ut)}),W.size===0){O(T);return}setTimeout(it,10)}Qt.get("KHR_parallel_shader_compile")!==null?it():setTimeout(it,10)})};let Kn=null;function Ti(T){Kn&&Kn(T)}function ag(){Lo.stop()}function cg(){Lo.start()}const Lo=new jS;Lo.setAnimationLoop(Ti),typeof self<"u"&&Lo.setContext(self),this.setAnimationLoop=function(T){Kn=T,V.setAnimationLoop(T),T===null?Lo.stop():Lo.start()},V.addEventListener("sessionstart",ag),V.addEventListener("sessionend",cg),this.render=function(T,N){if(N!==void 0&&N.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(b===!0)return;if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),N.parent===null&&N.matrixWorldAutoUpdate===!0&&N.updateMatrixWorld(),V.enabled===!0&&V.isPresenting===!0&&(V.cameraAutoUpdate===!0&&V.updateCamera(N),N=V.getCamera()),T.isScene===!0&&T.onBeforeRender(v,T,N,C),_=ee.get(T,x.length),_.init(N),x.push(_),yt.multiplyMatrices(N.projectionMatrix,N.matrixWorldInverse),X.setFromProjectionMatrix(yt),ht=this.localClippingEnabled,q=nt.init(this.clippingPlanes,ht),g=pt.get(T,M.length),g.init(),M.push(g),V.enabled===!0&&V.isPresenting===!0){const it=v.xr.getDepthSensingMesh();it!==null&&If(it,N,-1/0,v.sortObjects)}If(T,N,0,v.sortObjects),g.finish(),v.sortObjects===!0&&g.sort(et,ct),$t=V.enabled===!1||V.isPresenting===!1||V.hasDepthSensing()===!1,$t&&Rt.addToRenderList(g,T),this.info.render.frame++,q===!0&&nt.beginShadows();const z=_.state.shadowsArray;mt.render(z,T,N),q===!0&&nt.endShadows(),this.info.autoReset===!0&&this.info.reset();const W=g.opaque,O=g.transmissive;if(_.setupLights(),N.isArrayCamera){const it=N.cameras;if(O.length>0)for(let ut=0,_t=it.length;ut<_t;ut++){const Mt=it[ut];ug(W,O,T,Mt)}$t&&Rt.render(T);for(let ut=0,_t=it.length;ut<_t;ut++){const Mt=it[ut];lg(g,T,Mt,Mt.viewport)}}else O.length>0&&ug(W,O,T,N),$t&&Rt.render(T),lg(g,T,N);C!==null&&(R.updateMultisampleRenderTarget(C),R.updateRenderTargetMipmap(C)),T.isScene===!0&&T.onAfterRender(v,T,N),ge.resetDefaultState(),y=-1,S=null,x.pop(),x.length>0?(_=x[x.length-1],q===!0&&nt.setGlobalState(v.clippingPlanes,_.state.camera)):_=null,M.pop(),M.length>0?g=M[M.length-1]:g=null};function If(T,N,z,W){if(T.visible===!1)return;if(T.layers.test(N.layers)){if(T.isGroup)z=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(N);else if(T.isLight)_.pushLight(T),T.castShadow&&_.pushShadow(T);else if(T.isSprite){if(!T.frustumCulled||X.intersectsSprite(T)){W&&Ft.setFromMatrixPosition(T.matrixWorld).applyMatrix4(yt);const ut=Z.update(T),_t=T.material;_t.visible&&g.push(T,ut,_t,z,Ft.z,null)}}else if((T.isMesh||T.isLine||T.isPoints)&&(!T.frustumCulled||X.intersectsObject(T))){const ut=Z.update(T),_t=T.material;if(W&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),Ft.copy(T.boundingSphere.center)):(ut.boundingSphere===null&&ut.computeBoundingSphere(),Ft.copy(ut.boundingSphere.center)),Ft.applyMatrix4(T.matrixWorld).applyMatrix4(yt)),Array.isArray(_t)){const Mt=ut.groups;for(let Ot=0,zt=Mt.length;Ot<zt;Ot++){const vt=Mt[Ot],oe=_t[vt.materialIndex];oe&&oe.visible&&g.push(T,ut,oe,z,Ft.z,vt)}}else _t.visible&&g.push(T,ut,_t,z,Ft.z,null)}}const it=T.children;for(let ut=0,_t=it.length;ut<_t;ut++)If(it[ut],N,z,W)}function lg(T,N,z,W){const O=T.opaque,it=T.transmissive,ut=T.transparent;_.setupLightsView(z),q===!0&&nt.setGlobalState(v.clippingPlanes,z),W&&bt.viewport(I.copy(W)),O.length>0&&Rc(O,N,z),it.length>0&&Rc(it,N,z),ut.length>0&&Rc(ut,N,z),bt.buffers.depth.setTest(!0),bt.buffers.depth.setMask(!0),bt.buffers.color.setMask(!0),bt.setPolygonOffset(!1)}function ug(T,N,z,W){if((z.isScene===!0?z.overrideMaterial:null)!==null)return;_.state.transmissionRenderTarget[W.id]===void 0&&(_.state.transmissionRenderTarget[W.id]=new vo(1,1,{generateMipmaps:!0,type:Qt.has("EXT_color_buffer_half_float")||Qt.has("EXT_color_buffer_float")?Nr:xi,minFilter:so,samples:4,stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:ne.workingColorSpace}));const it=_.state.transmissionRenderTarget[W.id],ut=W.viewport||I;it.setSize(ut.z,ut.w);const _t=v.getRenderTarget();v.setRenderTarget(it),v.getClearColor(B),$=v.getClearAlpha(),$<1&&v.setClearColor(16777215,.5),v.clear(),$t&&Rt.render(z);const Mt=v.toneMapping;v.toneMapping=mo;const Ot=W.viewport;if(W.viewport!==void 0&&(W.viewport=void 0),_.setupLightsView(W),q===!0&&nt.setGlobalState(v.clippingPlanes,W),Rc(T,z,W),R.updateMultisampleRenderTarget(it),R.updateRenderTargetMipmap(it),Qt.has("WEBGL_multisampled_render_to_texture")===!1){let zt=!1;for(let vt=0,oe=N.length;vt<oe;vt++){const _e=N[vt],ve=_e.object,mn=_e.geometry,ae=_e.material,St=_e.group;if(ae.side===Kt&&ve.layers.test(W.layers)){const Ai=ae.side;ae.side=dn,ae.needsUpdate=!0,fg(ve,z,W,mn,ae,St),ae.side=Ai,ae.needsUpdate=!0,zt=!0}}zt===!0&&(R.updateMultisampleRenderTarget(it),R.updateRenderTargetMipmap(it))}v.setRenderTarget(_t),v.setClearColor(B,$),Ot!==void 0&&(W.viewport=Ot),v.toneMapping=Mt}function Rc(T,N,z){const W=N.isScene===!0?N.overrideMaterial:null;for(let O=0,it=T.length;O<it;O++){const ut=T[O],_t=ut.object,Mt=ut.geometry,Ot=W===null?ut.material:W,zt=ut.group;_t.layers.test(z.layers)&&fg(_t,N,z,Mt,Ot,zt)}}function fg(T,N,z,W,O,it){T.onBeforeRender(v,N,z,W,O,it),T.modelViewMatrix.multiplyMatrices(z.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),O.onBeforeRender(v,N,z,W,T,it),O.transparent===!0&&O.side===Kt&&O.forceSinglePass===!1?(O.side=dn,O.needsUpdate=!0,v.renderBufferDirect(z,N,W,O,T,it),O.side=Mo,O.needsUpdate=!0,v.renderBufferDirect(z,N,W,O,T,it),O.side=Kt):v.renderBufferDirect(z,N,W,O,T,it),T.onAfterRender(v,N,z,W,O,it)}function Cc(T,N,z){N.isScene!==!0&&(N=ue);const W=Tt.get(T),O=_.state.lights,it=_.state.shadowsArray,ut=O.state.version,_t=xt.getParameters(T,O.state,it,N,z),Mt=xt.getProgramCacheKey(_t);let Ot=W.programs;W.environment=T.isMeshStandardMaterial?N.environment:null,W.fog=N.fog,W.envMap=(T.isMeshStandardMaterial?k:E).get(T.envMap||W.environment),W.envMapRotation=W.environment!==null&&T.envMap===null?N.environmentRotation:T.envMapRotation,Ot===void 0&&(T.addEventListener("dispose",Ht),Ot=new Map,W.programs=Ot);let zt=Ot.get(Mt);if(zt!==void 0){if(W.currentProgram===zt&&W.lightsStateVersion===ut)return dg(T,_t),zt}else _t.uniforms=xt.getUniforms(T),T.onBeforeCompile(_t,v),zt=xt.acquireProgram(_t,Mt),Ot.set(Mt,zt),W.uniforms=_t.uniforms;const vt=W.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(vt.clippingPlanes=nt.uniform),dg(T,_t),W.needsLights=zw(T),W.lightsStateVersion=ut,W.needsLights&&(vt.ambientLightColor.value=O.state.ambient,vt.lightProbe.value=O.state.probe,vt.directionalLights.value=O.state.directional,vt.directionalLightShadows.value=O.state.directionalShadow,vt.spotLights.value=O.state.spot,vt.spotLightShadows.value=O.state.spotShadow,vt.rectAreaLights.value=O.state.rectArea,vt.ltc_1.value=O.state.rectAreaLTC1,vt.ltc_2.value=O.state.rectAreaLTC2,vt.pointLights.value=O.state.point,vt.pointLightShadows.value=O.state.pointShadow,vt.hemisphereLights.value=O.state.hemi,vt.directionalShadowMap.value=O.state.directionalShadowMap,vt.directionalShadowMatrix.value=O.state.directionalShadowMatrix,vt.spotShadowMap.value=O.state.spotShadowMap,vt.spotLightMatrix.value=O.state.spotLightMatrix,vt.spotLightMap.value=O.state.spotLightMap,vt.pointShadowMap.value=O.state.pointShadowMap,vt.pointShadowMatrix.value=O.state.pointShadowMatrix),W.currentProgram=zt,W.uniformsList=null,zt}function hg(T){if(T.uniformsList===null){const N=T.currentProgram.getUniforms();T.uniformsList=Fl.seqWithValue(N.seq,T.uniforms)}return T.uniformsList}function dg(T,N){const z=Tt.get(T);z.outputColorSpace=N.outputColorSpace,z.batching=N.batching,z.batchingColor=N.batchingColor,z.instancing=N.instancing,z.instancingColor=N.instancingColor,z.instancingMorph=N.instancingMorph,z.skinning=N.skinning,z.morphTargets=N.morphTargets,z.morphNormals=N.morphNormals,z.morphColors=N.morphColors,z.morphTargetsCount=N.morphTargetsCount,z.numClippingPlanes=N.numClippingPlanes,z.numIntersection=N.numClipIntersection,z.vertexAlphas=N.vertexAlphas,z.vertexTangents=N.vertexTangents,z.toneMapping=N.toneMapping}function kw(T,N,z,W,O){N.isScene!==!0&&(N=ue),R.resetTextureUnits();const it=N.fog,ut=W.isMeshStandardMaterial?N.environment:null,_t=C===null?v.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:Or,Mt=(W.isMeshStandardMaterial?k:E).get(W.envMap||ut),Ot=W.vertexColors===!0&&!!z.attributes.color&&z.attributes.color.itemSize===4,zt=!!z.attributes.tangent&&(!!W.normalMap||W.anisotropy>0),vt=!!z.morphAttributes.position,oe=!!z.morphAttributes.normal,_e=!!z.morphAttributes.color;let ve=mo;W.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(ve=v.toneMapping);const mn=z.morphAttributes.position||z.morphAttributes.normal||z.morphAttributes.color,ae=mn!==void 0?mn.length:0,St=Tt.get(W),Ai=_.state.lights;if(q===!0&&(ht===!0||T!==S)){const On=T===S&&W.id===y;nt.setState(W,T,On)}let ce=!1;W.version===St.__version?(St.needsLights&&St.lightsStateVersion!==Ai.state.version||St.outputColorSpace!==_t||O.isBatchedMesh&&St.batching===!1||!O.isBatchedMesh&&St.batching===!0||O.isBatchedMesh&&St.batchingColor===!0&&O.colorTexture===null||O.isBatchedMesh&&St.batchingColor===!1&&O.colorTexture!==null||O.isInstancedMesh&&St.instancing===!1||!O.isInstancedMesh&&St.instancing===!0||O.isSkinnedMesh&&St.skinning===!1||!O.isSkinnedMesh&&St.skinning===!0||O.isInstancedMesh&&St.instancingColor===!0&&O.instanceColor===null||O.isInstancedMesh&&St.instancingColor===!1&&O.instanceColor!==null||O.isInstancedMesh&&St.instancingMorph===!0&&O.morphTexture===null||O.isInstancedMesh&&St.instancingMorph===!1&&O.morphTexture!==null||St.envMap!==Mt||W.fog===!0&&St.fog!==it||St.numClippingPlanes!==void 0&&(St.numClippingPlanes!==nt.numPlanes||St.numIntersection!==nt.numIntersection)||St.vertexAlphas!==Ot||St.vertexTangents!==zt||St.morphTargets!==vt||St.morphNormals!==oe||St.morphColors!==_e||St.toneMapping!==ve||St.morphTargetsCount!==ae)&&(ce=!0):(ce=!0,St.__version=W.version);let qn=St.currentProgram;ce===!0&&(qn=Cc(W,N,O));let ys=!1,wn=!1,Wr=!1;const xe=qn.getUniforms(),fi=St.uniforms;if(bt.useProgram(qn.program)&&(ys=!0,wn=!0,Wr=!0),W.id!==y&&(y=W.id,wn=!0),ys||S!==T){bt.buffers.depth.getReversed()?(ot.copy(T.projectionMatrix),Zb(ot),Kb(ot),xe.setValue(D,"projectionMatrix",ot)):xe.setValue(D,"projectionMatrix",T.projectionMatrix),xe.setValue(D,"viewMatrix",T.matrixWorldInverse);const Yi=xe.map.cameraPosition;Yi!==void 0&&Yi.setValue(D,Lt.setFromMatrixPosition(T.matrixWorld)),jt.logarithmicDepthBuffer&&xe.setValue(D,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(W.isMeshPhongMaterial||W.isMeshToonMaterial||W.isMeshLambertMaterial||W.isMeshBasicMaterial||W.isMeshStandardMaterial||W.isShaderMaterial)&&xe.setValue(D,"isOrthographic",T.isOrthographicCamera===!0),S!==T&&(S=T,wn=!0,Wr=!0)}if(O.isSkinnedMesh){xe.setOptional(D,O,"bindMatrix"),xe.setOptional(D,O,"bindMatrixInverse");const On=O.skeleton;On&&(On.boneTexture===null&&On.computeBoneTexture(),xe.setValue(D,"boneTexture",On.boneTexture,R))}O.isBatchedMesh&&(xe.setOptional(D,O,"batchingTexture"),xe.setValue(D,"batchingTexture",O._matricesTexture,R),xe.setOptional(D,O,"batchingIdTexture"),xe.setValue(D,"batchingIdTexture",O._indirectTexture,R),xe.setOptional(D,O,"batchingColorTexture"),O._colorsTexture!==null&&xe.setValue(D,"batchingColorTexture",O._colorsTexture,R));const Vr=z.morphAttributes;if((Vr.position!==void 0||Vr.normal!==void 0||Vr.color!==void 0)&&Dt.update(O,z,qn),(wn||St.receiveShadow!==O.receiveShadow)&&(St.receiveShadow=O.receiveShadow,xe.setValue(D,"receiveShadow",O.receiveShadow)),W.isMeshGouraudMaterial&&W.envMap!==null&&(fi.envMap.value=Mt,fi.flipEnvMap.value=Mt.isCubeTexture&&Mt.isRenderTargetTexture===!1?-1:1),W.isMeshStandardMaterial&&W.envMap===null&&N.environment!==null&&(fi.envMapIntensity.value=N.environmentIntensity),wn&&(xe.setValue(D,"toneMappingExposure",v.toneMappingExposure),St.needsLights&&Hw(fi,Wr),it&&W.fog===!0&&at.refreshFogUniforms(fi,it),at.refreshMaterialUniforms(fi,W,G,K,_.state.transmissionRenderTarget[T.id]),Fl.upload(D,hg(St),fi,R)),W.isShaderMaterial&&W.uniformsNeedUpdate===!0&&(Fl.upload(D,hg(St),fi,R),W.uniformsNeedUpdate=!1),W.isSpriteMaterial&&xe.setValue(D,"center",O.center),xe.setValue(D,"modelViewMatrix",O.modelViewMatrix),xe.setValue(D,"normalMatrix",O.normalMatrix),xe.setValue(D,"modelMatrix",O.matrixWorld),W.isShaderMaterial||W.isRawShaderMaterial){const On=W.uniformsGroups;for(let Yi=0,$i=On.length;Yi<$i;Yi++){const pg=On[Yi];L.update(pg,qn),L.bind(pg,qn)}}return qn}function Hw(T,N){T.ambientLightColor.needsUpdate=N,T.lightProbe.needsUpdate=N,T.directionalLights.needsUpdate=N,T.directionalLightShadows.needsUpdate=N,T.pointLights.needsUpdate=N,T.pointLightShadows.needsUpdate=N,T.spotLights.needsUpdate=N,T.spotLightShadows.needsUpdate=N,T.rectAreaLights.needsUpdate=N,T.hemisphereLights.needsUpdate=N}function zw(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return A},this.getActiveMipmapLevel=function(){return w},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(T,N,z){Tt.get(T.texture).__webglTexture=N,Tt.get(T.depthTexture).__webglTexture=z;const W=Tt.get(T);W.__hasExternalTextures=!0,W.__autoAllocateDepthBuffer=z===void 0,W.__autoAllocateDepthBuffer||Qt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),W.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(T,N){const z=Tt.get(T);z.__webglFramebuffer=N,z.__useDefaultFramebuffer=N===void 0},this.setRenderTarget=function(T,N=0,z=0){C=T,A=N,w=z;let W=!0,O=null,it=!1,ut=!1;if(T){const Mt=Tt.get(T);if(Mt.__useDefaultFramebuffer!==void 0)bt.bindFramebuffer(D.FRAMEBUFFER,null),W=!1;else if(Mt.__webglFramebuffer===void 0)R.setupRenderTarget(T);else if(Mt.__hasExternalTextures)R.rebindTextures(T,Tt.get(T.texture).__webglTexture,Tt.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){const vt=T.depthTexture;if(Mt.__boundDepthTexture!==vt){if(vt!==null&&Tt.has(vt)&&(T.width!==vt.image.width||T.height!==vt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");R.setupDepthRenderbuffer(T)}}const Ot=T.texture;(Ot.isData3DTexture||Ot.isDataArrayTexture||Ot.isCompressedArrayTexture)&&(ut=!0);const zt=Tt.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(zt[N])?O=zt[N][z]:O=zt[N],it=!0):T.samples>0&&R.useMultisampledRTT(T)===!1?O=Tt.get(T).__webglMultisampledFramebuffer:Array.isArray(zt)?O=zt[z]:O=zt,I.copy(T.viewport),F.copy(T.scissor),U=T.scissorTest}else I.copy(dt).multiplyScalar(G).floor(),F.copy(It).multiplyScalar(G).floor(),U=kt;if(bt.bindFramebuffer(D.FRAMEBUFFER,O)&&W&&bt.drawBuffers(T,O),bt.viewport(I),bt.scissor(F),bt.setScissorTest(U),it){const Mt=Tt.get(T.texture);D.framebufferTexture2D(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_CUBE_MAP_POSITIVE_X+N,Mt.__webglTexture,z)}else if(ut){const Mt=Tt.get(T.texture),Ot=N||0;D.framebufferTextureLayer(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0,Mt.__webglTexture,z||0,Ot)}y=-1},this.readRenderTargetPixels=function(T,N,z,W,O,it,ut){if(!(T&&T.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let _t=Tt.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ut!==void 0&&(_t=_t[ut]),_t){bt.bindFramebuffer(D.FRAMEBUFFER,_t);try{const Mt=T.texture,Ot=Mt.format,zt=Mt.type;if(!jt.textureFormatReadable(Ot)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!jt.textureTypeReadable(zt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}N>=0&&N<=T.width-W&&z>=0&&z<=T.height-O&&D.readPixels(N,z,W,O,Vt.convert(Ot),Vt.convert(zt),it)}finally{const Mt=C!==null?Tt.get(C).__webglFramebuffer:null;bt.bindFramebuffer(D.FRAMEBUFFER,Mt)}}},this.readRenderTargetPixelsAsync=async function(T,N,z,W,O,it,ut){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let _t=Tt.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ut!==void 0&&(_t=_t[ut]),_t){const Mt=T.texture,Ot=Mt.format,zt=Mt.type;if(!jt.textureFormatReadable(Ot))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!jt.textureTypeReadable(zt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(N>=0&&N<=T.width-W&&z>=0&&z<=T.height-O){bt.bindFramebuffer(D.FRAMEBUFFER,_t);const vt=D.createBuffer();D.bindBuffer(D.PIXEL_PACK_BUFFER,vt),D.bufferData(D.PIXEL_PACK_BUFFER,it.byteLength,D.STREAM_READ),D.readPixels(N,z,W,O,Vt.convert(Ot),Vt.convert(zt),0);const oe=C!==null?Tt.get(C).__webglFramebuffer:null;bt.bindFramebuffer(D.FRAMEBUFFER,oe);const _e=D.fenceSync(D.SYNC_GPU_COMMANDS_COMPLETE,0);return D.flush(),await $b(D,_e,4),D.bindBuffer(D.PIXEL_PACK_BUFFER,vt),D.getBufferSubData(D.PIXEL_PACK_BUFFER,0,it),D.deleteBuffer(vt),D.deleteSync(_e),it}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(T,N=null,z=0){T.isTexture!==!0&&(Ma("WebGLRenderer: copyFramebufferToTexture function signature has changed."),N=arguments[0]||null,T=arguments[1]);const W=Math.pow(2,-z),O=Math.floor(T.image.width*W),it=Math.floor(T.image.height*W),ut=N!==null?N.x:0,_t=N!==null?N.y:0;R.setTexture2D(T,0),D.copyTexSubImage2D(D.TEXTURE_2D,z,0,0,ut,_t,O,it),bt.unbindTexture()},this.copyTextureToTexture=function(T,N,z=null,W=null,O=0){T.isTexture!==!0&&(Ma("WebGLRenderer: copyTextureToTexture function signature has changed."),W=arguments[0]||null,T=arguments[1],N=arguments[2],O=arguments[3]||0,z=null);let it,ut,_t,Mt,Ot,zt,vt,oe,_e;const ve=T.isCompressedTexture?T.mipmaps[O]:T.image;z!==null?(it=z.max.x-z.min.x,ut=z.max.y-z.min.y,_t=z.isBox3?z.max.z-z.min.z:1,Mt=z.min.x,Ot=z.min.y,zt=z.isBox3?z.min.z:0):(it=ve.width,ut=ve.height,_t=ve.depth||1,Mt=0,Ot=0,zt=0),W!==null?(vt=W.x,oe=W.y,_e=W.z):(vt=0,oe=0,_e=0);const mn=Vt.convert(N.format),ae=Vt.convert(N.type);let St;N.isData3DTexture?(R.setTexture3D(N,0),St=D.TEXTURE_3D):N.isDataArrayTexture||N.isCompressedArrayTexture?(R.setTexture2DArray(N,0),St=D.TEXTURE_2D_ARRAY):(R.setTexture2D(N,0),St=D.TEXTURE_2D),D.pixelStorei(D.UNPACK_FLIP_Y_WEBGL,N.flipY),D.pixelStorei(D.UNPACK_PREMULTIPLY_ALPHA_WEBGL,N.premultiplyAlpha),D.pixelStorei(D.UNPACK_ALIGNMENT,N.unpackAlignment);const Ai=D.getParameter(D.UNPACK_ROW_LENGTH),ce=D.getParameter(D.UNPACK_IMAGE_HEIGHT),qn=D.getParameter(D.UNPACK_SKIP_PIXELS),ys=D.getParameter(D.UNPACK_SKIP_ROWS),wn=D.getParameter(D.UNPACK_SKIP_IMAGES);D.pixelStorei(D.UNPACK_ROW_LENGTH,ve.width),D.pixelStorei(D.UNPACK_IMAGE_HEIGHT,ve.height),D.pixelStorei(D.UNPACK_SKIP_PIXELS,Mt),D.pixelStorei(D.UNPACK_SKIP_ROWS,Ot),D.pixelStorei(D.UNPACK_SKIP_IMAGES,zt);const Wr=T.isDataArrayTexture||T.isData3DTexture,xe=N.isDataArrayTexture||N.isData3DTexture;if(T.isRenderTargetTexture||T.isDepthTexture){const fi=Tt.get(T),Vr=Tt.get(N),On=Tt.get(fi.__renderTarget),Yi=Tt.get(Vr.__renderTarget);bt.bindFramebuffer(D.READ_FRAMEBUFFER,On.__webglFramebuffer),bt.bindFramebuffer(D.DRAW_FRAMEBUFFER,Yi.__webglFramebuffer);for(let $i=0;$i<_t;$i++)Wr&&D.framebufferTextureLayer(D.READ_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Tt.get(T).__webglTexture,O,zt+$i),T.isDepthTexture?(xe&&D.framebufferTextureLayer(D.DRAW_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Tt.get(N).__webglTexture,O,_e+$i),D.blitFramebuffer(Mt,Ot,it,ut,vt,oe,it,ut,D.DEPTH_BUFFER_BIT,D.NEAREST)):xe?D.copyTexSubImage3D(St,O,vt,oe,_e+$i,Mt,Ot,it,ut):D.copyTexSubImage2D(St,O,vt,oe,_e+$i,Mt,Ot,it,ut);bt.bindFramebuffer(D.READ_FRAMEBUFFER,null),bt.bindFramebuffer(D.DRAW_FRAMEBUFFER,null)}else xe?T.isDataTexture||T.isData3DTexture?D.texSubImage3D(St,O,vt,oe,_e,it,ut,_t,mn,ae,ve.data):N.isCompressedArrayTexture?D.compressedTexSubImage3D(St,O,vt,oe,_e,it,ut,_t,mn,ve.data):D.texSubImage3D(St,O,vt,oe,_e,it,ut,_t,mn,ae,ve):T.isDataTexture?D.texSubImage2D(D.TEXTURE_2D,O,vt,oe,it,ut,mn,ae,ve.data):T.isCompressedTexture?D.compressedTexSubImage2D(D.TEXTURE_2D,O,vt,oe,ve.width,ve.height,mn,ve.data):D.texSubImage2D(D.TEXTURE_2D,O,vt,oe,it,ut,mn,ae,ve);D.pixelStorei(D.UNPACK_ROW_LENGTH,Ai),D.pixelStorei(D.UNPACK_IMAGE_HEIGHT,ce),D.pixelStorei(D.UNPACK_SKIP_PIXELS,qn),D.pixelStorei(D.UNPACK_SKIP_ROWS,ys),D.pixelStorei(D.UNPACK_SKIP_IMAGES,wn),O===0&&N.generateMipmaps&&D.generateMipmap(St),bt.unbindTexture()},this.copyTextureToTexture3D=function(T,N,z=null,W=null,O=0){return T.isTexture!==!0&&(Ma("WebGLRenderer: copyTextureToTexture3D function signature has changed."),z=arguments[0]||null,W=arguments[1]||null,T=arguments[2],N=arguments[3],O=arguments[4]||0),Ma('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(T,N,z,W,O)},this.initRenderTarget=function(T){Tt.get(T).__webglFramebuffer===void 0&&R.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?R.setTextureCube(T,0):T.isData3DTexture?R.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?R.setTexture2DArray(T,0):R.setTexture2D(T,0),bt.unbindTexture()},this.resetState=function(){A=0,w=0,C=null,bt.reset(),ge.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ni}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const n=this.getContext();n.drawingBufferColorspace=ne._getDrawingBufferColorSpace(t),n.unpackColorSpace=ne._getUnpackColorSpace()}}class qa{constructor(t,n=1,i=1e3){this.isFog=!0,this.name="",this.color=new Y(t),this.near=n,this.far=i}clone(){return new qa(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class sy extends Te{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new ri,this.environmentIntensity=1,this.environmentRotation=new ri,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,n){return super.copy(t,n),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const n=super.toJSON(t);return this.fog!==null&&(n.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(n.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(n.object.backgroundIntensity=this.backgroundIntensity),n.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(n.object.environmentIntensity=this.environmentIntensity),n.object.environmentRotation=this.environmentRotation.toArray(),n}}class ry{constructor(t,n){this.isInterleavedBuffer=!0,this.array=t,this.stride=n,this.count=t!==void 0?t.length/n:0,this.usage=Xd,this.updateRanges=[],this.version=0,this.uuid=Fi()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,n){this.updateRanges.push({start:t,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,n,i){t*=this.stride,i*=n.stride;for(let o=0,s=this.stride;o<s;o++)this.array[t+o]=n.array[i+o];return this}set(t,n=0){return this.array.set(t,n),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Fi()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const n=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),i=new this.constructor(n,this.stride);return i.setUsage(this.usage),i}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Fi()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const ln=new P;class Ja{constructor(t,n,i,o=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=n,this.offset=i,this.normalized=o}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let n=0,i=this.data.count;n<i;n++)ln.fromBufferAttribute(this,n),ln.applyMatrix4(t),this.setXYZ(n,ln.x,ln.y,ln.z);return this}applyNormalMatrix(t){for(let n=0,i=this.count;n<i;n++)ln.fromBufferAttribute(this,n),ln.applyNormalMatrix(t),this.setXYZ(n,ln.x,ln.y,ln.z);return this}transformDirection(t){for(let n=0,i=this.count;n<i;n++)ln.fromBufferAttribute(this,n),ln.transformDirection(t),this.setXYZ(n,ln.x,ln.y,ln.z);return this}getComponent(t,n){let i=this.array[t*this.data.stride+this.offset+n];return this.normalized&&(i=ni(i,this.array)),i}setComponent(t,n,i){return this.normalized&&(i=he(i,this.array)),this.data.array[t*this.data.stride+this.offset+n]=i,this}setX(t,n){return this.normalized&&(n=he(n,this.array)),this.data.array[t*this.data.stride+this.offset]=n,this}setY(t,n){return this.normalized&&(n=he(n,this.array)),this.data.array[t*this.data.stride+this.offset+1]=n,this}setZ(t,n){return this.normalized&&(n=he(n,this.array)),this.data.array[t*this.data.stride+this.offset+2]=n,this}setW(t,n){return this.normalized&&(n=he(n,this.array)),this.data.array[t*this.data.stride+this.offset+3]=n,this}getX(t){let n=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(n=ni(n,this.array)),n}getY(t){let n=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(n=ni(n,this.array)),n}getZ(t){let n=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(n=ni(n,this.array)),n}getW(t){let n=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(n=ni(n,this.array)),n}setXY(t,n,i){return t=t*this.data.stride+this.offset,this.normalized&&(n=he(n,this.array),i=he(i,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this}setXYZ(t,n,i,o){return t=t*this.data.stride+this.offset,this.normalized&&(n=he(n,this.array),i=he(i,this.array),o=he(o,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this.data.array[t+2]=o,this}setXYZW(t,n,i,o,s){return t=t*this.data.stride+this.offset,this.normalized&&(n=he(n,this.array),i=he(i,this.array),o=he(o,this.array),s=he(s,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this.data.array[t+2]=o,this.data.array[t+3]=s,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const n=[];for(let i=0;i<this.count;i++){const o=i*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)n.push(this.data.array[o+s])}return new wt(new this.array.constructor(n),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new Ja(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const n=[];for(let i=0;i<this.count;i++){const o=i*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)n.push(this.data.array[o+s])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:n,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class oP extends Vi{static get type(){return"SpriteMaterial"}constructor(t){super(),this.isSpriteMaterial=!0,this.color=new Y(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.rotation=t.rotation,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}let Fs;const Kr=new P,Bs=new P,ks=new P,Hs=new Et,qr=new Et,ay=new ie,Jc=new P,Jr=new P,Qc=new P,f_=new Et,sh=new Et,h_=new Et;class KJ extends Te{constructor(t=new oP){if(super(),this.isSprite=!0,this.type="Sprite",Fs===void 0){Fs=new re;const n=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),i=new ry(n,5);Fs.setIndex([0,1,2,0,2,3]),Fs.setAttribute("position",new Ja(i,3,0,!1)),Fs.setAttribute("uv",new Ja(i,2,3,!1))}this.geometry=Fs,this.material=t,this.center=new Et(.5,.5)}raycast(t,n){t.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Bs.setFromMatrixScale(this.matrixWorld),ay.copy(t.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(t.camera.matrixWorldInverse,this.matrixWorld),ks.setFromMatrixPosition(this.modelViewMatrix),t.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Bs.multiplyScalar(-ks.z);const i=this.material.rotation;let o,s;i!==0&&(s=Math.cos(i),o=Math.sin(i));const r=this.center;jc(Jc.set(-.5,-.5,0),ks,r,Bs,o,s),jc(Jr.set(.5,-.5,0),ks,r,Bs,o,s),jc(Qc.set(.5,.5,0),ks,r,Bs,o,s),f_.set(0,0),sh.set(1,0),h_.set(1,1);let a=t.ray.intersectTriangle(Jc,Jr,Qc,!1,Kr);if(a===null&&(jc(Jr.set(-.5,.5,0),ks,r,Bs,o,s),sh.set(0,1),a=t.ray.intersectTriangle(Jc,Qc,Jr,!1,Kr),a===null))return;const c=t.ray.origin.distanceTo(Kr);c<t.near||c>t.far||n.push({distance:c,point:Kr.clone(),uv:Hn.getInterpolation(Kr,Jc,Jr,Qc,f_,sh,h_,new Et),face:null,object:this})}copy(t,n){return super.copy(t,n),t.center!==void 0&&this.center.copy(t.center),this.material=t.material,this}}function jc(e,t,n,i,o,s){Hs.subVectors(e,n).addScalar(.5).multiply(i),o!==void 0?(qr.x=s*Hs.x-o*Hs.y,qr.y=o*Hs.x+s*Hs.y):qr.copy(Hs),e.copy(t),e.x+=qr.x,e.y+=qr.y,e.applyMatrix4(ay)}class vs extends je{constructor(t=null,n=1,i=1,o,s,r,a,c,l=pn,u=pn,f,h){super(null,r,a,c,l,u,o,s,f,h),this.isDataTexture=!0,this.image={data:t,width:n,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Kl extends wt{constructor(t,n,i,o=1){super(t,n,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=o}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){const t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}}const zs=new ie,d_=new ie,tl=[],p_=new bo,sP=new ie,Qr=new Ct,jr=new _s;class Ro extends Ct{constructor(t,n,i){super(t,n),this.isInstancedMesh=!0,this.instanceMatrix=new Kl(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let o=0;o<i;o++)this.setMatrixAt(o,sP)}computeBoundingBox(){const t=this.geometry,n=this.count;this.boundingBox===null&&(this.boundingBox=new bo),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<n;i++)this.getMatrixAt(i,zs),p_.copy(t.boundingBox).applyMatrix4(zs),this.boundingBox.union(p_)}computeBoundingSphere(){const t=this.geometry,n=this.count;this.boundingSphere===null&&(this.boundingSphere=new _s),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<n;i++)this.getMatrixAt(i,zs),jr.copy(t.boundingSphere).applyMatrix4(zs),this.boundingSphere.union(jr)}copy(t,n){return super.copy(t,n),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,n){n.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,n){n.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,n){const i=n.morphTargetInfluences,o=this.morphTexture.source.data.data,s=i.length+1,r=t*s+1;for(let a=0;a<i.length;a++)i[a]=o[r+a]}raycast(t,n){const i=this.matrixWorld,o=this.count;if(Qr.geometry=this.geometry,Qr.material=this.material,Qr.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),jr.copy(this.boundingSphere),jr.applyMatrix4(i),t.ray.intersectsSphere(jr)!==!1))for(let s=0;s<o;s++){this.getMatrixAt(s,zs),d_.multiplyMatrices(i,zs),Qr.matrixWorld=d_,Qr.raycast(t,tl);for(let r=0,a=tl.length;r<a;r++){const c=tl[r];c.instanceId=s,c.object=this,n.push(c)}tl.length=0}}setColorAt(t,n){this.instanceColor===null&&(this.instanceColor=new Kl(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),n.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,n){n.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,n){const i=n.morphTargetInfluences,o=i.length+1;this.morphTexture===null&&(this.morphTexture=new vs(new Float32Array(o*this.count),o,this.count,vp,mi));const s=this.morphTexture.source.data.data;let r=0;for(let l=0;l<i.length;l++)r+=i[l];const a=this.geometry.morphTargetsRelative?1:1-r,c=o*t;s[c]=a,s.set(i,c+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}class rP extends Vi{static get type(){return"LineBasicMaterial"}constructor(t){super(),this.isLineBasicMaterial=!0,this.color=new Y(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}}const ql=new P,Jl=new P,m_=new ie,ta=new Wu,el=new _s,rh=new P,g_=new P;class qJ extends Te{constructor(t=new re,n=new rP){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){const t=this.geometry;if(t.index===null){const n=t.attributes.position,i=[0];for(let o=1,s=n.count;o<s;o++)ql.fromBufferAttribute(n,o-1),Jl.fromBufferAttribute(n,o),i[o]=i[o-1],i[o]+=ql.distanceTo(Jl);t.setAttribute("lineDistance",new Ut(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,n){const i=this.geometry,o=this.matrixWorld,s=t.params.Line.threshold,r=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),el.copy(i.boundingSphere),el.applyMatrix4(o),el.radius+=s,t.ray.intersectsSphere(el)===!1)return;m_.copy(o).invert(),ta.copy(t.ray).applyMatrix4(m_);const a=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=this.isLineSegments?2:1,u=i.index,h=i.attributes.position;if(u!==null){const d=Math.max(0,r.start),p=Math.min(u.count,r.start+r.count);for(let m=d,g=p-1;m<g;m+=l){const _=u.getX(m),M=u.getX(m+1),x=nl(this,t,ta,c,_,M);x&&n.push(x)}if(this.isLineLoop){const m=u.getX(p-1),g=u.getX(d),_=nl(this,t,ta,c,m,g);_&&n.push(_)}}else{const d=Math.max(0,r.start),p=Math.min(h.count,r.start+r.count);for(let m=d,g=p-1;m<g;m+=l){const _=nl(this,t,ta,c,m,m+1);_&&n.push(_)}if(this.isLineLoop){const m=nl(this,t,ta,c,p-1,d);m&&n.push(m)}}}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}}function nl(e,t,n,i,o,s){const r=e.geometry.attributes.position;if(ql.fromBufferAttribute(r,o),Jl.fromBufferAttribute(r,s),n.distanceSqToSegment(ql,Jl,rh,g_)>i)return;rh.applyMatrix4(e.matrixWorld);const c=t.ray.origin.distanceTo(rh);if(!(c<t.near||c>t.far))return{distance:c,point:g_.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}class aP extends Vi{static get type(){return"PointsMaterial"}constructor(t){super(),this.isPointsMaterial=!0,this.color=new Y(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}const __=new ie,Zd=new Wu,il=new _s,ol=new P;class JJ extends Te{constructor(t=new re,n=new aP){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,n){const i=this.geometry,o=this.matrixWorld,s=t.params.Points.threshold,r=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),il.copy(i.boundingSphere),il.applyMatrix4(o),il.radius+=s,t.ray.intersectsSphere(il)===!1)return;__.copy(o).invert(),Zd.copy(t.ray).applyMatrix4(__);const a=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=i.index,f=i.attributes.position;if(l!==null){const h=Math.max(0,r.start),d=Math.min(l.count,r.start+r.count);for(let p=h,m=d;p<m;p++){const g=l.getX(p);ol.fromBufferAttribute(f,g),M_(ol,g,c,o,t,n,this)}}else{const h=Math.max(0,r.start),d=Math.min(f.count,r.start+r.count);for(let p=h,m=d;p<m;p++)ol.fromBufferAttribute(f,p),M_(ol,p,c,o,t,n,this)}}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}}function M_(e,t,n,i,o,s,r){const a=Zd.distanceSqToPoint(e);if(a<n){const c=new P;Zd.closestPointToPoint(e,c),c.applyMatrix4(i);const l=o.ray.origin.distanceTo(c);if(l<o.near||l>o.far)return;s.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:t,face:null,faceIndex:null,barycoord:null,object:r})}}class cy extends je{constructor(t,n,i,o,s,r,a,c,l){super(t,n,i,o,s,r,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}}class Xu extends re{constructor(t=1,n=32,i=0,o=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:n,thetaStart:i,thetaLength:o},n=Math.max(3,n);const s=[],r=[],a=[],c=[],l=new P,u=new Et;r.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let f=0,h=3;f<=n;f++,h+=3){const d=i+f/n*o;l.x=t*Math.cos(d),l.y=t*Math.sin(d),r.push(l.x,l.y,l.z),a.push(0,0,1),u.x=(r[h]/t+1)/2,u.y=(r[h+1]/t+1)/2,c.push(u.x,u.y)}for(let f=1;f<=n;f++)s.push(f,f+1,0);this.setIndex(s),this.setAttribute("position",new Ut(r,3)),this.setAttribute("normal",new Ut(a,3)),this.setAttribute("uv",new Ut(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Xu(t.radius,t.segments,t.thetaStart,t.thetaLength)}}class Yu extends re{constructor(t=1,n=1,i=1,o=32,s=1,r=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:n,height:i,radialSegments:o,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:c};const l=this;o=Math.floor(o),s=Math.floor(s);const u=[],f=[],h=[],d=[];let p=0;const m=[],g=i/2;let _=0;M(),r===!1&&(t>0&&x(!0),n>0&&x(!1)),this.setIndex(u),this.setAttribute("position",new Ut(f,3)),this.setAttribute("normal",new Ut(h,3)),this.setAttribute("uv",new Ut(d,2));function M(){const v=new P,b=new P;let A=0;const w=(n-t)/i;for(let C=0;C<=s;C++){const y=[],S=C/s,I=S*(n-t)+t;for(let F=0;F<=o;F++){const U=F/o,B=U*c+a,$=Math.sin(B),H=Math.cos(B);b.x=I*$,b.y=-S*i+g,b.z=I*H,f.push(b.x,b.y,b.z),v.set($,w,H).normalize(),h.push(v.x,v.y,v.z),d.push(U,1-S),y.push(p++)}m.push(y)}for(let C=0;C<o;C++)for(let y=0;y<s;y++){const S=m[y][C],I=m[y+1][C],F=m[y+1][C+1],U=m[y][C+1];(t>0||y!==0)&&(u.push(S,I,U),A+=3),(n>0||y!==s-1)&&(u.push(I,F,U),A+=3)}l.addGroup(_,A,0),_+=A}function x(v){const b=p,A=new Et,w=new P;let C=0;const y=v===!0?t:n,S=v===!0?1:-1;for(let F=1;F<=o;F++)f.push(0,g*S,0),h.push(0,S,0),d.push(.5,.5),p++;const I=p;for(let F=0;F<=o;F++){const B=F/o*c+a,$=Math.cos(B),H=Math.sin(B);w.x=y*H,w.y=g*S,w.z=y*$,f.push(w.x,w.y,w.z),h.push(0,S,0),A.x=$*.5+.5,A.y=H*.5*S+.5,d.push(A.x,A.y),p++}for(let F=0;F<o;F++){const U=b+F,B=I+F;v===!0?u.push(B,B+1,U):u.push(B+1,B,U),C+=3}l.addGroup(_,C,v===!0?1:2),_+=C}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Yu(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class ly extends Yu{constructor(t=1,n=1,i=32,o=1,s=!1,r=0,a=Math.PI*2){super(0,t,n,i,o,s,r,a),this.type="ConeGeometry",this.parameters={radius:t,height:n,radialSegments:i,heightSegments:o,openEnded:s,thetaStart:r,thetaLength:a}}static fromJSON(t){return new ly(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class uy extends re{constructor(t=.5,n=1,i=32,o=1,s=0,r=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:n,thetaSegments:i,phiSegments:o,thetaStart:s,thetaLength:r},i=Math.max(3,i),o=Math.max(1,o);const a=[],c=[],l=[],u=[];let f=t;const h=(n-t)/o,d=new P,p=new Et;for(let m=0;m<=o;m++){for(let g=0;g<=i;g++){const _=s+g/i*r;d.x=f*Math.cos(_),d.y=f*Math.sin(_),c.push(d.x,d.y,d.z),l.push(0,0,1),p.x=(d.x/n+1)/2,p.y=(d.y/n+1)/2,u.push(p.x,p.y)}f+=h}for(let m=0;m<o;m++){const g=m*(i+1);for(let _=0;_<i;_++){const M=_+g,x=M,v=M+i+1,b=M+i+2,A=M+1;a.push(x,v,A),a.push(v,b,A)}}this.setIndex(a),this.setAttribute("position",new Ut(c,3)),this.setAttribute("normal",new Ut(l,3)),this.setAttribute("uv",new Ut(u,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new uy(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}}class fy extends re{constructor(t=1,n=32,i=16,o=0,s=Math.PI*2,r=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:n,heightSegments:i,phiStart:o,phiLength:s,thetaStart:r,thetaLength:a},n=Math.max(3,Math.floor(n)),i=Math.max(2,Math.floor(i));const c=Math.min(r+a,Math.PI);let l=0;const u=[],f=new P,h=new P,d=[],p=[],m=[],g=[];for(let _=0;_<=i;_++){const M=[],x=_/i;let v=0;_===0&&r===0?v=.5/n:_===i&&c===Math.PI&&(v=-.5/n);for(let b=0;b<=n;b++){const A=b/n;f.x=-t*Math.cos(o+A*s)*Math.sin(r+x*a),f.y=t*Math.cos(r+x*a),f.z=t*Math.sin(o+A*s)*Math.sin(r+x*a),p.push(f.x,f.y,f.z),h.copy(f).normalize(),m.push(h.x,h.y,h.z),g.push(A+v,1-x),M.push(l++)}u.push(M)}for(let _=0;_<i;_++)for(let M=0;M<n;M++){const x=u[_][M+1],v=u[_][M],b=u[_+1][M],A=u[_+1][M+1];(_!==0||r>0)&&d.push(x,v,A),(_!==i-1||c<Math.PI)&&d.push(v,b,A)}this.setIndex(d),this.setAttribute("position",new Ut(p,3)),this.setAttribute("normal",new Ut(m,3)),this.setAttribute("uv",new Ut(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new fy(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}}class v_ extends Vi{static get type(){return"MeshStandardMaterial"}constructor(t){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.color=new Y(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Y(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Ep,this.normalScale=new Et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ri,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class Oe extends Vi{static get type(){return"MeshLambertMaterial"}constructor(t){super(),this.isMeshLambertMaterial=!0,this.color=new Y(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Y(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Ep,this.normalScale=new Et(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ri,this.combine=mp,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}const x_={enabled:!1,files:{},add:function(e,t){this.enabled!==!1&&(this.files[e]=t)},get:function(e){if(this.enabled!==!1)return this.files[e]},remove:function(e){delete this.files[e]},clear:function(){this.files={}}};class cP{constructor(t,n,i){const o=this;let s=!1,r=0,a=0,c;const l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=n,this.onError=i,this.itemStart=function(u){a++,s===!1&&o.onStart!==void 0&&o.onStart(u,r,a),s=!0},this.itemEnd=function(u){r++,o.onProgress!==void 0&&o.onProgress(u,r,a),r===a&&(s=!1,o.onLoad!==void 0&&o.onLoad())},this.itemError=function(u){o.onError!==void 0&&o.onError(u)},this.resolveURL=function(u){return c?c(u):u},this.setURLModifier=function(u){return c=u,this},this.addHandler=function(u,f){return l.push(u,f),this},this.removeHandler=function(u){const f=l.indexOf(u);return f!==-1&&l.splice(f,2),this},this.getHandler=function(u){for(let f=0,h=l.length;f<h;f+=2){const d=l[f],p=l[f+1];if(d.global&&(d.lastIndex=0),d.test(u))return p}return null}}}const lP=new cP;class Cp{constructor(t){this.manager=t!==void 0?t:lP,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,n){const i=this;return new Promise(function(o,s){i.load(t,o,n,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}}Cp.DEFAULT_MATERIAL_NAME="__DEFAULT";class uP extends Cp{constructor(t){super(t)}load(t,n,i,o){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);const s=this,r=x_.get(t);if(r!==void 0)return s.manager.itemStart(t),setTimeout(function(){n&&n(r),s.manager.itemEnd(t)},0),r;const a=Ka("img");function c(){u(),x_.add(t,this),n&&n(this),s.manager.itemEnd(t)}function l(f){u(),o&&o(f),s.manager.itemError(t),s.manager.itemEnd(t)}function u(){a.removeEventListener("load",c,!1),a.removeEventListener("error",l,!1)}return a.addEventListener("load",c,!1),a.addEventListener("error",l,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),s.manager.itemStart(t),a.src=t,a}}class fP extends Cp{constructor(t){super(t)}load(t,n,i,o){const s=new je,r=new uP(this.manager);return r.setCrossOrigin(this.crossOrigin),r.setPath(this.path),r.load(t,function(a){s.image=a,s.needsUpdate=!0,n!==void 0&&n(s)},i,o),s}}class Ip extends Te{constructor(t,n=1){super(),this.isLight=!0,this.type="Light",this.color=new Y(t),this.intensity=n}dispose(){}copy(t,n){return super.copy(t,n),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const n=super.toJSON(t);return n.object.color=this.color.getHex(),n.object.intensity=this.intensity,this.groundColor!==void 0&&(n.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(n.object.distance=this.distance),this.angle!==void 0&&(n.object.angle=this.angle),this.decay!==void 0&&(n.object.decay=this.decay),this.penumbra!==void 0&&(n.object.penumbra=this.penumbra),this.shadow!==void 0&&(n.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(n.object.target=this.target.uuid),n}}class hP extends Ip{constructor(t,n,i){super(t,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Te.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Y(n)}copy(t,n){return super.copy(t,n),this.groundColor.copy(t.groundColor),this}}const ah=new ie,S_=new P,y_=new P;class hy{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Et(512,512),this.map=null,this.mapPass=null,this.matrix=new ie,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new wp,this._frameExtents=new Et(1,1),this._viewportCount=1,this._viewports=[new de(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){const n=this.camera,i=this.matrix;S_.setFromMatrixPosition(t.matrixWorld),n.position.copy(S_),y_.setFromMatrixPosition(t.target.matrixWorld),n.lookAt(y_),n.updateMatrixWorld(),ah.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(ah),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(ah)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}const E_=new ie,ea=new P,ch=new P;class dP extends hy{constructor(){super(new Mn(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new Et(4,2),this._viewportCount=6,this._viewports=[new de(2,1,1,1),new de(0,1,1,1),new de(3,1,1,1),new de(1,1,1,1),new de(3,0,1,1),new de(1,0,1,1)],this._cubeDirections=[new P(1,0,0),new P(-1,0,0),new P(0,0,1),new P(0,0,-1),new P(0,1,0),new P(0,-1,0)],this._cubeUps=[new P(0,1,0),new P(0,1,0),new P(0,1,0),new P(0,1,0),new P(0,0,1),new P(0,0,-1)]}updateMatrices(t,n=0){const i=this.camera,o=this.matrix,s=t.distance||i.far;s!==i.far&&(i.far=s,i.updateProjectionMatrix()),ea.setFromMatrixPosition(t.matrixWorld),i.position.copy(ea),ch.copy(i.position),ch.add(this._cubeDirections[n]),i.up.copy(this._cubeUps[n]),i.lookAt(ch),i.updateMatrixWorld(),o.makeTranslation(-ea.x,-ea.y,-ea.z),E_.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),this._frustum.setFromProjectionMatrix(E_)}}class pP extends Ip{constructor(t,n,i=0,o=2){super(t,n),this.isPointLight=!0,this.type="PointLight",this.distance=i,this.decay=o,this.shadow=new dP}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,n){return super.copy(t,n),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}}class mP extends hy{constructor(){super(new bp(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class gP extends Ip{constructor(t,n){super(t,n),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Te.DEFAULT_UP),this.updateMatrix(),this.target=new Te,this.shadow=new mP}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}const T_=new ie;class QJ{constructor(t,n,i=0,o=1/0){this.ray=new Wu(t,n),this.near=i,this.far=o,this.camera=null,this.layers=new Ap,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,n){this.ray.set(t,n)}setFromCamera(t,n){n.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(n.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(n).sub(this.ray.origin).normalize(),this.camera=n):n.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,(n.near+n.far)/(n.near-n.far)).unproject(n),this.ray.direction.set(0,0,-1).transformDirection(n.matrixWorld),this.camera=n):console.error("THREE.Raycaster: Unsupported camera type: "+n.type)}setFromXRController(t){return T_.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(T_),this}intersectObject(t,n=!0,i=[]){return Kd(t,this,i,n),i.sort(A_),i}intersectObjects(t,n=!0,i=[]){for(let o=0,s=t.length;o<s;o++)Kd(t[o],this,i,n);return i.sort(A_),i}}function A_(e,t){return e.distance-t.distance}function Kd(e,t,n,i){let o=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(o=!1),o===!0&&i===!0){const s=e.children;for(let r=0,a=s.length;r<a;r++)Kd(s[r],t,n,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:pp}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=pp);function Qe(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(const[s,r]of e)t=Math.min(t,s),n=Math.max(n,s),i=Math.min(i,r),o=Math.max(o,r);return{minX:t,maxX:n,minY:i,maxY:o}}function _P(e,t){return e.minX<=t.maxX&&t.minX<=e.maxX&&e.minY<=t.maxY&&t.minY<=e.maxY}function Fe(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t/2}function $u(e,t){return{gx0:Math.floor(e.minX/t),gx1:Math.floor(e.maxX/t),gy0:Math.floor(e.minY/t),gy1:Math.floor(e.maxY/t)}}function dy(e){if(e.length===0){const f=new Int32Array(1);return{minGx:0,minGy:0,spanX:0,spanY:0,cellStart:f,cellEnd:f,cellItems:new Int32Array(0)}}let t=1/0,n=1/0,i=-1/0,o=-1/0;for(const f of e)t=Math.min(t,f.gx0),n=Math.min(n,f.gy0),i=Math.max(i,f.gx1),o=Math.max(o,f.gy1);const s=i-t+1,r=o-n+1,a=s*r,c=new Int32Array(a+2);w_(e,t,n,s,f=>{c[f+1]++});for(let f=0;f<=a;f++)c[f+1]+=c[f];const l=c.slice(0,a),u=new Int32Array(c[a]);return w_(e,t,n,s,(f,h)=>{u[l[f]++]=h}),{minGx:t,minGy:n,spanX:s,spanY:r,cellStart:c,cellEnd:c.slice(1),cellItems:u}}function w_(e,t,n,i,o){for(let s=0;s<e.length;s++){const r=e[s];for(let a=r.gy0;a<=r.gy1;a++){const c=(a-n)*i-t;for(let l=r.gx0;l<=r.gx1;l++)o(c+l,s)}}}function py(e,t,n){const i=t-e.minGx,o=n-e.minGy;return i>=0&&i<e.spanX&&o>=0&&o<e.spanY?o*e.spanX+i:e.spanX*e.spanY}function yn(e,t,n){const i=Math.min(1,Math.max(0,(n-e)/(t-e)));return i*i*(3-2*i)}function pc(e,t,n){let i=0;for(const o of[16,8,0]){const s=e>>o&255,r=t>>o&255;i|=Math.round(s+(r-s)*n)<<o}return i}function Jt(e,t,n,i){return[[e,t],[n,t],[n,i],[e,i]]}function my(e,t,n,i){return Jt(e-n/2,t-i/2,e+n/2,t+i/2)}function MP(e,t=16){let n=Math.imul(e^e>>>t,2246822507);return n=Math.imul(n^n>>>13,3266489909),((n^n>>>16)>>>0)/4294967296}function mc(e,t,n=0,i=668265261,o=374761393,s=16){const r=Math.imul(e|0,i)^Math.imul(t|0,o)^Math.imul(n|0,2654435761);return MP(r,s)}function Zu(e,t,n){let i=!1;for(let o=0,s=n.length-1;o<n.length;s=o++){const[r,a]=n[o],[c,l]=n[s];a>t!=l>t&&e<(c-r)*(t-a)/(l-a+1e-9)+r&&(i=!i)}return i}function xs(e,t,n,i,o,s,r=0){const a=o-n,c=s-i,l=a*a+c*c;return l<=r?0:Math.max(0,Math.min(1,((e-n)*a+(t-i)*c)/l))}function Xi(e,t,n,i,o,s){const r=xs(e,t,n,i,o,s),a=n+(o-n)*r,c=i+(s-i)*r;return{x:a,y:c,dist:Math.hypot(e-a,t-c)}}function as(e,t){let n=1/0;for(let i=1;i<t.length;i++){const[o,s]=[t[i-1],t[i]];n=Math.min(n,Xi(e[0],e[1],o[0],o[1],s[0],s[1]).dist)}return n}const Le=200,jJ=4,Ze=25,ro=Le/Ze,le=10,cn=Le/le,vP=1;function xP(e,t,n=!1){if(!(!!n&&e>=3&&t>=3))return{minX:0,maxX:e*Le,minY:0,maxY:t*Le,hasBorder:!1};const o=vP*Le;return{minX:o,maxX:e*Le-o,minY:o,maxY:t*Le-o,hasBorder:!0}}function gy(e){return xP(e.spec.chunksX,e.spec.chunksY,!!e.spec.hasBorderPadding)}const Zt=4,Ce=Ze/Zt,SP=Ce*Math.SQRT2/2,yP=.05,na=1e-6;function EP(e,t,n){if(e.kind==="polygon"&&Zu(t,n,e.polygon))return 0;const i=e.kind==="band"?e.pts:e.polygon,o=e.kind==="band"?Math.max(1,i.length-1):i.length;let s=1/0;for(let r=0;r<o;r++){const[a,c]=[i[r],i[(r+1)%i.length]];s=Math.min(s,Xi(t,n,a[0],a[1],c[0],c[1]).dist)}return s}class TP{constructor(t,n){this.subCols=t,this.subRows=n,this.bits=new Uint8Array(t*n)}sources=new Map;bits;range(t,n){const i=Qe(t),o=$u({minX:i.minX-n,maxX:i.maxX+n,minY:i.minY-n,maxY:i.maxY+n},Ce);return{sx0:Math.max(0,o.gx0),sx1:Math.min(this.subCols-1,o.gx1),sy0:Math.max(0,o.gy0),sy1:Math.min(this.subRows-1,o.gy1)}}add(t){const n=t.kind==="band"?t.pts:t.polygon,i=(t.kind==="band"?t.halfWidth:t.margin)+SP,o=this.range(n,i);for(let s=o.sy0;s<=o.sy1;s++)for(let r=o.sx0;r<=o.sx1;r++)EP(t,(r+.5)*Ce,(s+.5)*Ce)<=i&&this.mark(s*this.subCols+r,t.sourceId)}mark(t,n){this.bits[t]=1;const i=this.sources.get(t);i?i.includes(n)||i.push(n):this.sources.set(t,[n])}has(t,n){return t>=0&&t<this.subCols&&this.bits[n*this.subCols+t]===1}}function AP(e,t){return e.side!==t.side?e.side<t.side?-1:1:e.line!==t.line?e.line-t.line:e.t0-t.t0}function wP(e){const t=(e.t0+e.t1)/2,n=Math.floor(t/Ze),i=e.side==="east";return{side:e.side,cellX:i?e.cell:n,cellY:i?n:e.cell,x:i?e.line:t,y:i?t:e.line,dropMeters:e.drop,grade:e.drop/Ze,sourceIds:[...e.sources].sort()}}function bP(e){const t=[];for(const n of[...e].sort(AP)){const i=t[t.length-1];i&&RP(i,n)?CP(i,n):t.push({...n,sources:[...n.sources]})}return t.map(wP)}function RP(e,t){return e.side===t.side&&e.line===t.line&&Math.abs(e.t1-t.t0)<1e-6}function CP(e,t){e.t1=t.t1,e.drop=Math.max(e.drop,t.drop);for(const n of t.sources)e.sources.includes(n)||e.sources.push(n)}function Gs(e,t,n){return(e.z00*(1-t)+e.z10*t)*(1-n)+(e.z01*(1-t)+e.z11*t)*n}const b_=1,R_=2;class IP{constructor(t,n,i){if(this.cells=t,this.cols=n*ro,this.cols<=0||t.length===0)throw new Error("buildTerrainSurface: invalid terrain grid");this.rows=Math.floor(t.length/this.cols),this.subCols=this.cols*Zt,this.subRows=this.rows*Zt,this.mask=new TP(this.subCols,this.subRows);for(const o of i)this.mask.add(o);this.edgeFlags=this.buildEdgeFlags(),this.cliffRamps=bP(this.collectRampPieces())}cols;rows;cliffRamps;subCols;subRows;mask;edgeFlags;buildEdgeFlags(){const t=new Uint8Array(this.cols*this.rows);for(const n of t.keys()){const i=n%this.cols,o=Math.floor(n/this.cols),s=this.isEastEdgeSlope(i,o)?b_:0,r=this.isSouthEdgeSlope(i,o)?R_:0;t[n]=s|r}return t}cellAt(t,n){return this.cells[Math.max(0,Math.min(this.rows-1,n))*this.cols+Math.max(0,Math.min(this.cols-1,t))]}isEastEdgeSlope(t,n){return this.cellAt(t,n).slopeEast&&(this.cellAt(t+1,n).slopeWest??!0)}isSouthEdgeSlope(t,n){return this.cellAt(t,n).slopeSouth&&(this.cellAt(t,n+1).slopeNorth??!0)}corners(t,n,i){const o=this.cellAt(t,n),s=i||this.isEastEdgeSlope(t,n),r=i||this.isSouthEdgeSlope(t,n),a=o.z;return{z00:a,z10:s?this.cellAt(t+1,n).z:a,z01:r?this.cellAt(t,n+1).z:a,z11:s&&r?this.cellAt(t+1,n+1).z:a,east:s,south:r}}locate(t,n){const i=Math.max(0,Math.min(this.cols-1e-6,t/Ze)),o=Math.max(0,Math.min(this.rows-1e-6,n/Ze)),s=Math.floor(i),r=Math.floor(o),a=Math.min(this.subCols-1,Math.floor(i*Zt)),c=Math.min(this.subRows-1,Math.floor(o*Zt));return{k:this.corners(s,r,this.mask.has(a,c)),u:i-s,v:o-r}}heightAt(t,n){const i=this.locate(t,n);return Gs(i.k,i.u,i.v)}evaluate(t,n){const{k:i,u:o,v:s}=this.locate(t,n),r=(i.z10-i.z00)/Ze,a=(i.z01-i.z00)/Ze;return{z:Gs(i,o,s),slopeRadians:Math.atan(Math.hypot(r,a)),isCliffEdge:!i.east||!i.south}}outOfBoundsSubCorners(t,n){const i=t*Ce,o=n*Ce,s=i+Ce,r=o+Ce;return[this.heightAt(i,o),this.heightAt(s,o),this.heightAt(i,r),this.heightAt(s,r)]}subQuadCorners(t,n){if(t<0||n<0||t>=this.subCols||n>=this.subRows)return this.outOfBoundsSubCorners(t,n);const i=Math.floor(t/Zt),o=Math.floor(n/Zt),s=this.corners(i,o,this.mask.has(t,n)),r=(t-i*Zt)/Zt,a=(n-o*Zt)/Zt,c=r+1/Zt,l=a+1/Zt;return[Gs(s,r,a),Gs(s,c,a),Gs(s,r,l),Gs(s,c,l)]}meshHeightAt(t,n){const i=t/Ce,o=n/Ce,s=Math.floor(i),r=Math.floor(o),a=i-s,c=o-r;if(s<0||r<0||s>=this.subCols||r>=this.subRows){const[U,B,$,H]=this.outOfBoundsSubCorners(s,r);return c<=a?U+(B-U)*a+(H-B)*c:U+($-U)*c+(H-$)*a}const l=Math.floor(s/Zt),u=Math.floor(r/Zt),f=this.cellAt(l,u),h=this.mask.has(s,r),d=this.edgeFlags[u*this.cols+l],p=h||(d&b_)!==0,m=h||(d&R_)!==0,g=f.z,_=p?this.cellAt(l+1,u).z:g,M=m?this.cellAt(l,u+1).z:g,x=p&&m?this.cellAt(l+1,u+1).z:g,v=1/Zt,b=(s-l*Zt)*v,A=(r-u*Zt)*v,w=b+v,C=A+v,y=g*(1-b)*(1-A)+_*b*(1-A)+M*(1-b)*A+x*b*A,S=g*(1-w)*(1-A)+_*w*(1-A)+M*(1-w)*A+x*w*A,I=g*(1-b)*(1-C)+_*b*(1-C)+M*(1-b)*C+x*b*C,F=g*(1-w)*(1-C)+_*w*(1-C)+M*(1-w)*C+x*w*C;return c<=a?y+(S-y)*a+(F-S)*c:y+(I-y)*c+(F-I)*a}isRamp(t,n){return this.mask.has(t,n)}isPlanarCell(t,n){for(let o=0;o<Zt*Zt;o++)if(this.mask.has(t*Zt+o%Zt,n*Zt+Math.floor(o/Zt)))return!1;const i=this.corners(t,n,!1);return Math.abs(i.z00+i.z11-i.z10-i.z01)<na}subQuadPlane(t,n){const[i,o,s,r]=this.subQuadCorners(t,n);if(Math.abs(i+r-o-s)>=na)return null;const a=(o-i)/Ce,c=(s-i)/Ce;return{c:i-a*t*Ce-c*n*Ce,gx:a,gy:c}}planeOver(t,n,i,o){const s=this.subQuadPlane(t,n);if(!s)return null;for(let r=n;r<=o;r++)for(let a=t;a<=i;a++){const c=this.subQuadPlane(a,r);if(!c||Math.abs(c.c-s.c)>=na||Math.abs(c.gx-s.gx)>=na||Math.abs(c.gy-s.gy)>=na)return null}return s}collectRampPieces(){const t=[];for(const[n,i]of this.mask.sources){const o=n%this.subCols,s=Math.floor(n/this.subCols),r=this.rampPiece("east",o,s,i),a=this.rampPiece("south",o,s,i);r&&t.push(r),a&&t.push(a)}return t}rampPiece(t,n,i,o){const s=Math.floor(n/Zt),r=Math.floor(i/Zt),a=this.cellAt(s,r),c=t==="east";if((c?n:i)%Zt!==Zt-1||(c?this.isEastEdgeSlope(s,r):this.isSouthEdgeSlope(s,r)))return null;const u=Math.abs((c?this.cellAt(s+1,r):this.cellAt(s,r+1)).z-a.z);if(u<=yP)return null;const f=c?i:n;return{side:t,line:((c?s:r)+1)*Ze,t0:f*Ce,t1:(f+1)*Ce,cell:c?s:r,drop:u,sources:o}}}function Ql(e){return new IP(e.cells,e.chunksX,e.corridors??[])}const Vn={R1_1L:3.5,R1_2L:6.5,R2_4L:13,R3_4L_MED:16,R4_6L_MED:22.5},Re={S1_STANDARD:2.5,S2_BOULEVARD:4.5,S3_COMMERCIAL:4.5,S4_ARCADE:3.5,S5_WATERFRONT:3},Qa={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:4,R4_6L_MED:6};function Tn(e){return Vn[e]*.5}function cs(e){return e==="station"?"rail":e}function $n(e){return cs(e.kind)==="rail"}const LP=2,PP=4*Math.PI/180,C_=8,I_=257,DP=7,NP=5*Math.PI/180,OP=512,L_=2;function _i(e,t){return Math.hypot(t[0]-e[0],t[1]-e[1])}function En(e,t,n){return[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n]}function ja(e,t,n,i){const o=1-i;return[o*o*e[0]+2*o*i*t[0]+i*i*n[0],o*o*e[1]+2*o*i*t[1]+i*i*n[1]]}function P_(e,t,n,i){const o=2*(1-i)*(t[0]-e[0])+2*i*(n[0]-t[0]),s=2*(1-i)*(t[1]-e[1])+2*i*(n[1]-t[1]);return Math.atan2(s,o)}function _y(e,t){const n=Math.abs(e-t)%(Math.PI*2);return Math.min(n,Math.PI*2-n)}function D_(e,t){const n=_i(e,t);return n<1e-9?null:[-(t[1]-e[1])/n,(t[0]-e[0])/n]}function UP(e,t,n){let i=Array.from({length:C_+1},(o,s)=>s/C_);for(let o=0;o<8&&i.length<I_;o++){const s=[i[0]];let r=!1;for(let a=1;a<i.length;a++){const c=i[a-1],l=i[a],u=_i(ja(e,t,n,c),ja(e,t,n,l))>LP,f=_y(P_(e,t,n,c),P_(e,t,n,l))>PP;(u||f)&&s.length+(i.length-a)<I_&&(s.push((c+l)/2),r=!0),s.push(l)}if(i=s,!r)break}return i}function N_(e,t){return[(e[0]+t[0])*.5,(e[1]+t[1])*.5]}function My(e,t,n){const i=[{p:e,param:0}];for(let o=0;o<t.length;o++){const s=[t[o][0],t[o][1]],r=o===0?e:N_([t[o-1][0],t[o-1][1]],s),a=o===t.length-1?n:N_(s,[t[o+1][0],t[o+1][1]]),c=UP(r,s,a).slice(1);i.push(...c.map(l=>({p:ja(r,s,a,l),param:o+l})))}return i}function Ku(e,t,n){const i=[t.x,t.y],o=[n.x,n.y];if(e.geometryType==="spline"&&e.controlPoints.length>0)return My(i,e.controlPoints,o).map(r=>r.p);const s=[i,...e.controlPoints.map(r=>[r[0],r[1]]),o];return s.length<=2?s:vy(s,Math.max(DP,Tn(e.roadProfile)+1))}function Pe(e){let t=0;for(let n=1;n<e.length;n++)t+=_i(e[n-1],e[n]);return t}function Lp(e,t,n){const{point:i,tangent:o}=e;return[i[0]+o[0]*t-o[1]*n,i[1]+o[1]*t+o[0]*n]}function De(e,t){if(e.length===0)return{point:[0,0],tangent:[1,0]};if(e.length===1)return{point:[e[0][0],e[0][1]],tangent:[1,0]};let n=Math.max(0,t),i=[1,0];for(let s=1;s<e.length;s++){const r=_i(e[s-1],e[s]);if(!(r<1e-9)){if(i=[(e[s][0]-e[s-1][0])/r,(e[s][1]-e[s-1][1])/r],n<=r)return{point:En(e[s-1],e[s],n/r),tangent:i};n-=r}}const o=e[e.length-1];return{point:[o[0],o[1]],tangent:i}}function Sr(e,t,n){const i=Pe(e);let o=Math.max(0,t),s=Math.max(0,n);if(o+s>i*.98){const r=i*.98/(o+s);o*=r,s*=r}return FP(e,o,i-s)}function FP(e,t,n){const i=[De(e,t).point];let o=0;for(let s=1;s<e.length-1;s++)o+=_i(e[s-1],e[s]),o>t+1e-6&&o<n-1e-6&&i.push([e[s][0],e[s][1]]);return i.push(De(e,n).point),i}function Ae(e,t){const n=e.length,i=[];for(let o=0;o<n;o++){const s=o>0?D_(e[o-1],e[o]):null,r=o<n-1?D_(e[o],e[o+1]):null,a=s??r??[0,0],c=r??s??[0,0];let l=a[0]+c[0],u=a[1]+c[1];const f=Math.hypot(l,u)||1;l/=f,u/=f;const h=Math.min(L_,1/Math.max(1/L_,l*a[0]+u*a[1]));i.push([e[o][0]+l*t*h,e[o][1]+u*t*h])}return i}function vy(e,t){const n=e.filter((s,r)=>r===0||_i(e[r-1],s)>1e-6);if(n.length<=2)return n.map(s=>[s[0],s[1]]);const i=[[n[0][0],n[0][1]]];for(let s=1;s<n.length-1;s++){const r=n[s],a=n[s-1],c=n[s+1],l=_i(r,a),u=_i(r,c),f=_y(Math.atan2(r[1]-a[1],r[0]-a[0]),Math.atan2(c[1]-r[1],c[0]-r[0]));if(f<.001){i.push([r[0],r[1]]);continue}const h=Math.min(t,l/2,u/2),d=En(r,a,h/l),p=En(r,c,h/u),m=Math.max(2,Math.ceil(f/NP));for(let g=0;g<=m;g++)i.push(ja(d,r,p,g/m))}const o=n[n.length-1];return i.push([o[0],o[1]]),i.filter((s,r)=>r===0||_i(i[r-1],s)>1e-6)}function Br(e,t){if(e.length<2)return e.map(o=>[o[0],o[1]]);const n=[[e[0][0],e[0][1]]],i=Math.max(t,Pe(e)/OP);for(let o=1;o<e.length;o++){const s=Math.max(1,Math.ceil(_i(e[o-1],e[o])/i));for(let r=1;r<=s;r++)n.push(En(e[o-1],e[o],r/s))}return n}function BP(e,t,n,i){const o=t[0]*i[1]-t[1]*i[0];if(Math.abs(o)<1e-6)return null;const s=n[0]-e[0],r=n[1]-e[1];return{s:(s*i[1]-r*i[0])/o,r:(s*t[1]-r*t[0])/o}}const O_=5,U_=.5,kP=2,HP=35,zP=.45,qu=Math.PI/180,qd=60*qu,GP=.5*qu,WP=30*qu,xy=20*qu,VP=40,XP=10,YP=2,$P=.85,F_=10,ZP=8,KP="_wp_",La=Math.PI*2;function jl(e){return(e%La+La)%La}function Sy(e,t){const n=jl(e-t);return n>Math.PI?La-n:n}function Ju(e,t){return jl(t-e)||La}function yy(e,t){return Math.hypot(t[0]-e[0],t[1]-e[1])}function Ey(e){return e.includes(KP)}function Pp(e,t){const n=e.lines.get(t.edge.id)??[];return t.end==="from"?n:[...n].reverse()}function Ty(e){const t=De(e,Math.min(.5,Pe(e)/2));return Math.atan2(t.tangent[1],t.tangent[0])}function Ay(e){const t=Re[e.edge.sidewalkLeft],n=Re[e.edge.sidewalkRight];return e.end==="from"?{plus:t,minus:n}:{plus:n,minus:t}}function B_(e){const t=Ay(e);return Tn(e.edge.roadProfile)+Math.max(t.plus,t.minus)}function wy(e,t){return(e.incident.get(t)??[]).map(n=>({...n,angle:Ty(Pp(e,n))})).sort((n,i)=>n.angle-i.angle)}function qP(e,t){const n={nodeMap:new Map(e.map(i=>[i.id,i])),lines:new Map,incident:new Map,valid:[],bent:new Set,warnings:[]};for(const i of t){const o=n.nodeMap.get(i.from),s=n.nodeMap.get(i.to);if(!o||!s||i.kind==="river")continue;if(i.from===i.to){n.warnings.push({code:"SELF_LOOP_EDGE",edgeId:i.id,x:o.x,y:o.y});continue}const r=Ku(i,o,s);if(!(Pe(r)<.5)){n.lines.set(i.id,r),n.valid.push(i);for(const a of[{id:i.from,end:"from"},{id:i.to,end:"to"}]){const c=n.incident.get(a.id)??[];c.push({edge:i,end:a.end}),n.incident.set(a.id,c)}}}return n}function JP(e,t){const n=wy(e,t.id);if(n.length<2)return;n.some((o,s)=>Ju(o.angle,n[(s+1)%n.length].angle)<WP)&&e.warnings.push({code:"ACUTE_INTERSECTION",nodeId:t.id,x:t.x,y:t.y})}function k_(e,t){return t.some(n=>n!==e&&Sy(n.angle,e.angle)>=Math.PI-xy)}function QP(e,t,n){const i=Qa[e.edge.roadProfile],o=Qa[t.edge.roadProfile];if(i!==o)return i<o;const s=Vn[e.edge.roadProfile],r=Vn[t.edge.roadProfile];if(s!==r)return s<r;const a=k_(e,n),c=k_(t,n);return a!==c?!a:e.edge.id>t.edge.id}function jP(e,t,n){const i=e.angle+n*(Math.PI/2);if(Sy(i,t.angle)>=qd)return i;const o=n>0?jl(t.angle-e.angle):jl(e.angle-t.angle);return o/2<qd?null:e.angle+n*(o/2)}function tD(e,t,n){const i=e.length,o=e[t],s=e[(t+1)%i],r=Ju(o.angle,s.angle);if(r>=qd-GP)return null;const a=QP(o,s,e),c=a?o:s,l=`${c.edge.id}|${c.end}`;if(n.has(l))return null;n.add(l);const u=a?-1:1,f=e[(e.indexOf(c)+u+i)%i],h=a?s:o,d=jP(h,f,u);return d===null?null:{bendee:c,partner:h,target:d,gap:r}}function eD(e,t){for(let n=0;n<e.length;n++){const i=tD(e,n,t);if(i)return i}return null}function nD(e,t,n){const i=Pe(t);if(i<VP)return null;const o=B_(n.partner),s=Math.min(o+XP,.35*i),r=Math.max(Math.sin(n.gap),.001),a=(o+B_(n.bendee)+YP)/r,c=Math.min(Math.max(s/r,a,1.5*s),$P*i),l=[e[0]+Math.cos(n.target)*s,e[1]+Math.sin(n.target)*s],u=Sr(t,c,0);return vy([e,l,...u],Math.max(7,Tn(n.bendee.edge.roadProfile)+1))}function iD(e,t){const n=e.incident.get(t.id)?.length??0;if(n<3||Ey(t.id))return;const i=new Set;for(let o=0;o<n;o++){const s=eD(wy(e,t.id),i);if(!s)return;const r=nD([t.x,t.y],Pp(e,s.bendee),s);r&&(e.lines.set(s.bendee.edge.id,s.bendee.end==="from"?r:[...r].reverse()),e.bent.add(`${t.id}|${s.bendee.edge.id}|${s.bendee.end}`),e.warnings.push({code:"SHALLOW_ARM_BENT",nodeId:t.id,edgeId:s.bendee.edge.id,x:t.x,y:t.y}))}}function oD(e,t){return(e.incident.get(t.id)??[]).map(n=>{const i=Pp(e,n),o=Ay(n),s=Ty(i);return{edgeId:n.edge.id,end:n.end,angle:s,trim:0,mouth:[t.x,t.y],dir:[Math.cos(s),Math.sin(s)],halfWidth:Tn(n.edge.roadProfile),sidewalkPlus:o.plus,sidewalkMinus:o.minus,bent:e.bent.has(`${t.id}|${n.edge.id}|${n.end}`),outward:i}}).sort((n,i)=>n.angle-i.angle)}function sD(e,t,n){return t===1?"dead_end":n==="none"?"none":t===2?Ey(e)?"waypoint":"pedestrian_crossing":"junction"}function rD(e,t){const n=Ju(e.angle,t.angle);if(n>=Math.PI-1e-6)return[0,0];const i=Math.sin(n),o=Math.cos(n),s=e.halfWidth,r=t.halfWidth,a=s+e.sidewalkPlus,c=r+t.sidewalkMinus;return[Math.max((r+s*o)/i+O_,(c+a*o)/i+U_),Math.max((s+r*o)/i+O_,(a+c*o)/i+U_)]}function by(e,t){return e.incident.get(t)?.every(n=>$n(n.edge))??!1}function aD(e,t,n){if(n){for(const s of e){const r=De(s.outward,0);s.mouth=r.point,s.dir=r.tangent}return}const i=e.length;if(i<2)return;const o=e.map(()=>t?0:kP);for(let s=0;s<i;s++){const r=(s+1)%i,[a,c]=rD(e[s],e[r]);o[s]=Math.max(o[s],a),o[r]=Math.max(o[r],c)}e.forEach((s,r)=>{s.trim=Math.min(o[r],HP,zP*Pe(s.outward));const a=De(s.outward,s.trim);s.mouth=a.point,s.dir=a.tangent})}function ia(e,t){return[e.mouth[0]-e.dir[1]*t,e.mouth[1]+e.dir[0]*t]}function H_(e,t,n){return Array.from({length:F_+1},(i,o)=>{const s=o/F_;return t?ja(e,t,n,s):[e[0]+(n[0]-e[0])*s,e[1]+(n[1]-e[1])*s]})}function z_(e,t,n,i,o){const s=BP(t,n,i,o);if(!s||s.s>1e-6||s.r>1e-6)return null;const r=[t[0]+n[0]*s.s,t[1]+n[1]*s.s];return e.reflex&&yy(r,e.center)>e.reach?null:r}function cD(e,t){const{arms:n}=e;if(n.length<2)return;const i=[];n.forEach((o,s)=>{const r=n[(s+1)%n.length],a={center:t,reflex:Ju(o.angle,r.angle)>=Math.PI-1e-6,reach:Math.max(o.trim,r.trim)+2*Math.max(o.halfWidth,r.halfWidth)},c=ia(o,o.halfWidth),l=ia(r,-r.halfWidth),u=H_(c,z_(a,c,o.dir,l,r.dir),l),f=ia(o,o.halfWidth+o.sidewalkPlus),h=ia(r,-(r.halfWidth+r.sidewalkMinus)),d={...a,reach:a.reach+ZP},p=H_(f,z_(d,f,o.dir,h,r.dir),h);i.push(ia(o,-o.halfWidth),...u.slice(0,-1)),e.sidewalkCorners.push({inner:u,outer:p})}),e.carriageway=i.filter((o,s)=>yy(o,i[(s+i.length-1)%i.length])>1e-6)}function lD(e,t,n){const i=oD(e,t);if(i.length===0)return null;const o=by(e,t.id);aD(i,t.override==="none",o);for(const r of i)n.set(`${r.edgeId}|${r.end}`,r.trim);const s={nodeId:t.id,kind:o?"none":sD(t.id,i.length,t.override),arms:i,carriageway:[],sidewalkCorners:[]};return o||cD(s,[t.x,t.y]),s}function Qu(e,t){const n=qP(e,t);for(const r of e)by(n,r.id)||(JP(n,r),iD(n,r));const i=new Map,o=new Map;for(const r of e){const a=lD(n,r,o);a&&i.set(r.id,a)}const s=new Map;for(const r of n.valid){const a=n.lines.get(r.id)??[],c=o.get(`${r.id}|from`)??0,l=o.get(`${r.id}|to`)??0;s.set(r.id,{edgeId:r.id,centerline:a,trimStart:c,trimEnd:l,base:Sr(a,c,l)})}return{nodes:i,edges:s,warnings:n.warnings}}const G_=new WeakMap;function An(e,t){const n=G_.get(t);if(n&&n.nodes===e)return n.layout;const i=Qu(e,t);return G_.set(t,{nodes:e,layout:i}),i}const W_=1;function Ry(e,t,n=Qu(e,t)){const i=new Map(t.map(s=>[s.id,s])),o=[];for(const[s,r]of n.edges){const a=i.get(s);if(!a||a.elevationMode!=="ground"||r.centerline.length<2)continue;const c=Math.max(Re[a.sidewalkLeft],Re[a.sidewalkRight]);o.push({kind:"band",sourceId:s,pts:r.centerline,halfWidth:Vn[a.roadProfile]/2+c+W_})}for(const[s,r]of n.nodes){if(r.carriageway.length<3||!r.arms.every(c=>i.get(c.edgeId)?.elevationMode==="ground"))continue;const a=Math.max(0,...r.arms.map(c=>Math.max(c.sidewalkPlus,c.sidewalkMinus)));o.push({kind:"polygon",sourceId:s,polygon:r.carriageway,margin:a+W_})}return o}function uD(e){return Ql({cells:e.terrainCells,chunksX:e.spec.chunksX,corridors:Ry(e.nodes,e.edges)})}const V_=new WeakMap;function Ei(e){const t=V_.get(e);if(t&&t.terrainCells===e.terrainCells&&t.chunksX===e.spec.chunksX&&t.nodes===e.nodes&&t.edges===e.edges)return t.surface;const n=uD(e);return V_.set(e,{terrainCells:e.terrainCells,chunksX:e.spec.chunksX,nodes:e.nodes,edges:e.edges,surface:n}),n}const fD="none",hD=300,dD=12/hD,Cy={morning:6.5,noon:12,night:21},lh=[[0,"night"],[4.5,"night"],[5.5,"dusk"],[7,"noon"],[16.5,"noon"],[18,"dusk"],[19.5,"night"],[24,"night"]];function tQ(e){return e==="morning"||e==="noon"||e==="night"||e==="none"?e:fD}function eQ(e){return e==="none"?null:Cy[e]}function nQ(e,t){const n=(e+t*dD)%24;return n<0?n+24:n}function pD(e,t){const n=Math.min(24,Math.max(0,e));for(let i=1;i<lh.length;i++){const[o,s]=lh[i];if(n>o)continue;const[r,a]=lh[i-1];return t.a=a,t.b=s,t.t=a===s?0:(n-r)/(o-r),t}return t.a="night",t.b="night",t.t=0,t}function mD(e){return e.t<.5?e.a:e.b}function ju(e,t){const n=t[e.a];return n+(t[e.b]-n)*e.t}function iQ(e){const t=Math.round(e*60),n=Math.floor(t/60)%24,i=t%60;return`${n}:${i<10?"0":""}${i}`}function kr(e){let t=e>>>0;return()=>{t=t+1831565813|0;let n=Math.imul(t^t>>>15,1|t);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296}}function Iy(e){const t=new Map;for(const n of e)for(const i of[n.from,n.to])t.set(i,[...t.get(i)??[],n]);return t}const Jd=4,gD=1e-12,_D=10;class Qd{coefs=[];ranges=[];add(t,n){const i=t[n],o=t[n+2],s=t[n+3],r=t[n+5],a=t[n+6],c=t[n+8],l=(r-c)*(i-a)+(a-s)*(o-c);if(Math.abs(l)<gD)return;this.coefs.push(a,c,r-c,a-s,c-o,i-a,1/l,t[n+1],t[n+4],t[n+7]);const u={minX:Math.min(i,s,a),minY:Math.min(o,r,c),maxX:Math.max(i,s,a),maxY:Math.max(o,r,c)};this.ranges.push($u(u,Jd))}build(){return{index:dy(this.ranges),coef:Float64Array.from(this.coefs)}}}function Ly(e,t,n){return py(e.index,Math.floor(t/Jd),Math.floor(n/Jd))}function MD(e,t,n,i){return(e[t+2]*(n-e[t])+e[t+3]*(i-e[t+1]))*e[t+6]}function vD(e,t,n,i){return(e[t+4]*(n-e[t])+e[t+5]*(i-e[t+1]))*e[t+6]}function Py(e,t,n,i){const o=t*_D,s=MD(e,o,n,i);if(s<-1e-6)return Number.NaN;const r=vD(e,o,n,i);if(r<-1e-6)return Number.NaN;const a=1-s-r;return a<-1e-6?Number.NaN:s*e[o+7]+r*e[o+8]+a*e[o+9]}function jd(e,t,n,i=1/0){let o=null;const{cellStart:s,cellEnd:r,cellItems:a}=e.index,c=Ly(e,t,n),l=r[c];for(let u=s[c];u!==l;u++){const f=Py(e.coef,a[u],t,n);f<=i&&(o=o===null?f:Math.max(o,f))}return o}function Dy(e,t,n){const{cellStart:i,cellEnd:o,cellItems:s}=e.index,r=Ly(e,t,n),a=o[r];for(let c=i[r];c!==a;c++)if(!Number.isNaN(Py(e.coef,s[c],t,n)))return!0;return!1}const xD=20,SD=6,yD=80,ED=25;function Dp(e){return e.kind==="river"}function Np(e){const t=e.riverWidthMeters;return t===void 0||!Number.isFinite(t)?xD:Math.min(yD,Math.max(SD,t))}function X_(e,t,n,i){const o=n.get(e)??[];if(o.length===2)return o.find(s=>i.has(s)&&Np(s)===t)}function TD(e,t,n,i){let o=X_(e.ends[1],e.width,n,i);for(;o;){i.delete(o);const s=Op(o,t),r=o.from===e.ends[1];e.line.push(...(r?s:s.reverse()).slice(1)),e.ends[1]=r?o.to:o.from,o=X_(e.ends[1],e.width,n,i)}}function Op(e,t){const[n,i]=[t.get(e.from),t.get(e.to)];return n&&i?Ku(e,n,i):[]}function AD(e,t,n){const i=new Set(e),o=[];for(const s of e){if(!i.delete(s))continue;const r={line:Op(s,t),width:Np(s),ends:[s.from,s.to]};for(let a=0;a<2;a++)TD(r,t,n,i),r.line.reverse(),r.ends.reverse();o.push(r)}return o}function wD(e){const t=e.map((n,i)=>i);return e.forEach((n,i)=>{for(let o=0;o<i;o++){if(!e[o].ends.some(a=>n.ends.includes(a)))continue;const[s,r]=[t[o],t[i]];t.forEach((a,c)=>{a===s&&(t[c]=r)})}}),t}function bD(e,t){const n=Br(e,ED),[i,o]=[Ae(n,t),Ae(n,-t)];return n.slice(1).map((s,r)=>{const a=[i[r],i[r+1],o[r+1],o[r]];return{polygon:a,bounds:Qe(a)}})}function Ny(e,t){const n=new Qd;for(const i of e){const o=t(i);for(const{polygon:s}of i.quads){const[r,a,c,l]=s,u=Float32Array.from([r,a,c,r,c,l].flatMap(([f,h])=>[f,o,h]));n.add(u,0),n.add(u,9)}}return n.build()}function RD(e,t){const n=new Map(e.map(l=>[l.id,l])),i=t.filter(l=>Dp(l)&&Pe(Op(l,n))>.5);if(i.length===0)return null;const o=Iy(i),s=AD(i,n,o),r=wD(s),a=s.map(({line:l,width:u,ends:f},h)=>{const[d,p]=f.map(g=>o.get(g)?.length===1),m=u/2;return{line:l,halfWidth:m,group:r[h],deadEnds:[d,p],quads:bD(l,m)}}),c=Ny(a,()=>0);return{reaches:a,contains:(l,u)=>Dy(c,l,u)}}const Y_=new WeakMap;function Co(e,t){const n=Y_.get(t);if(n?.nodes===e)return n.network;const i=RD(e,t);return Y_.set(t,{nodes:e,network:i}),i}const Oy={R1_1L:7,R1_2L:8.5,R2_4L:12,R3_4L_MED:14,R4_6L_MED:17.5},$_=new WeakMap;function Uy(e){const t=$_.get(e);if(t)return t;const n=new Float64Array([1/0,1/0,-1/0,-1/0]);for(const[o,s]of e)n[0]=Math.min(n[0],o),n[1]=Math.min(n[1],s),n[2]=Math.max(n[2],o),n[3]=Math.max(n[3],s);const i=4*Number.EPSILON*Math.max(1,Math.abs(n[0]),Math.abs(n[1]),Math.abs(n[2]),Math.abs(n[3]));return n[0]-=i,n[1]-=i,n[2]+=i,n[3]+=i,$_.set(e,n),n}const Bl=4,Z_=new WeakMap,CD=1e-6;function ID(e,t){const n=Z_.get(t);if(n&&n.edges===e&&n.bounds.length===e.length*Bl)return n;const i=[-1/0,-1/0,1/0,1/0],o=new Float64Array(e.length*Bl);e.forEach((r,a)=>{const c=t.edges.get(r.id)?.centerline;o.set(c?Uy(c):i,a*Bl)});const s={edges:e,bounds:o,lastNearest:0};return Z_.set(t,s),s}function Fy(e,t,n,i,o){return n<e[t]-o||i<e[t+1]-o||n>e[t+2]+o||i>e[t+3]+o}function LD(e,t,n,i){if(t.elevationMode!=="custom")return!1;const o=e.terrainCells.length>0?Ei(e).evaluate(n,i).z:0;return(t.customHeightMeters??0)-o<=-2}function By(e,t,n,i){if(Fy(Uy(e),0,t,n,i))return null;let o=null;for(let s=0;s<e.length-1;s++){const r=UD(t,n,e[s],e[s+1],i);r&&(o=r,i=r.dist)}return o}function PD(e,t,n,i,o,s){return e.geometryType!=="line"?!1:i<Math.min(t.x,n.x)-s||i>Math.max(t.x,n.x)+s||o<Math.min(t.y,n.y)-s||o>Math.max(t.y,n.y)+s}function Up(e,t,n,i,o,s,r){const a=t.get(i.from),c=t.get(i.to);if(!a||!c||LD(e,i,o,s)||PD(i,a,c,o,s,r+25))return null;const l=n.edges.get(i.id)?.centerline??Ku(i,a,c);return By(l,o,s,r)}function DD(e,t,n,i,o,s){const r=i.edges.at(i.lastNearest),a=r?Up(e,t,n,r,o,s,1/0):null;return a?a.dist+CD:1/0}const ND=8,K_=new WeakMap;function ky(e){if(!Co(e.nodes,e.edges))return e.edges;const t=K_.get(e.edges);if(t)return t;const n=e.edges.filter(i=>!Dp(i));return K_.set(e.edges,n),n}function Hy(e,t,n){return(Co(e.nodes,e.edges)?.reaches??[]).some(o=>By(o.line,t,n,o.halfWidth+ND)!==null)}function Fp(e,t,n,i){let o=Hy(e,n,i),s=1/0,r=0,a={nx:0,ny:1};const c=ky(e),l=An(e.nodes,e.edges),u=ID(c,l);let f=DD(e,t,l,u,n,i);for(let h=0;h<c.length;h++){const d=Oy[c[h].roadProfile],p=Math.max(d,f);if(Fy(u.bounds,h*Bl,n,i,p))continue;const m=Up(e,t,l,c[h],n,i,p);m&&(m.dist<d&&(o=!0),m.dist<s&&(s=m.dist,f=Math.min(f,m.dist),r=d,a={nx:m.nx,ny:m.ny},u.lastNearest=h))}return{blocked:o,minRoadDist:s,minClearance:r,bestNormal:a}}function OD(e,t,n,i){if(Hy(e,n,i))return!0;const o=An(e.nodes,e.edges);return ky(e).some(s=>!$n(s)&&Up(e,t,o,s,n,i,Oy[s.roadProfile])!==null)}function UD(e,t,n,i,o){const s=xs(e,t,n[0],n[1],i[0],i[1],1e-9),r=e-(n[0]+(i[0]-n[0])*s),a=t-(n[1]+(i[1]-n[1])*s);if(Math.abs(r)>o||Math.abs(a)>o)return null;const c=Math.hypot(r,a);return c<o?{dist:c,nx:c>1e-6?r/c:0,ny:c>1e-6?a/c:1}:null}function zy(e,t,n){let i;for(const o of e)Zu(t,n,o.polygon)&&(!i||o.priority>i.priority||o.priority===i.priority&&o.id<i.id)&&(i=o);return i}function FD(e,t){const n=Math.atan2(-t,-e);return Math.round(n/(Math.PI/2))*(Math.PI/2)}function tf(e,t,n,i){return[e*Le+(n+.5)*le,t*Le+(i+.5)*le]}function ls(e,t){return t*65536+e}function yr(e,t,n){const i=Math.floor(Math.min(e,t)/n),o=Math.floor(Math.max(e,t)/n);return Array.from({length:o-i+1},(s,r)=>i+r)}function Gy(e,t,n){const i=e.get(t);i?i.push(n):e.set(t,[n])}function gc(e,t,n,i){const o=yr(t.minX,t.maxX,n);for(const s of yr(t.minY,t.maxY,n))for(const r of o)Gy(e,ls(r,s),i)}function Xn(e,t,n){const i=Math.floor((t-e)/n+1e-6);return Array.from({length:Math.max(0,i+1)},(o,s)=>e+s*n)}const Wy=1e-8;function q_(e,t,n,i){return i*((t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0]))}function Vy(e,t,n,i=1){const o=[];for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length],c=q_(t,n,r,i),l=q_(t,n,a,i);if(c>=0&&o.push(r),c>=0!=l>=0){const u=c/(c-l);o.push([r[0]+(a[0]-r[0])*u,r[1]+(a[1]-r[1])*u])}}return o}function BD(e,t){const n=Math.sign(Fe(t));let i=e;return t.forEach((o,s)=>{i=Vy(i,o,t[(s+1)%t.length],n)}),i}function kD(e,t,n){const i=Ce,[o,s,r,a]=e.subQuadCorners(t,n),c=t*i,l=n*i,u=c+i,f=l+i;return[{poly:[[c,l],[u,l],[u,f]],z0:o,x0:c,y0:l,gx:(s-o)/i,gy:(a-s)/i},{poly:[[c,l],[u,f],[c,f]],z0:o,x0:c,y0:l,gx:(a-r)/i,gy:(r-o)/i}]}function uh(e,t){return e.z0+e.gx*(t[0]-e.x0)+e.gy*(t[1]-e.y0)}function HD(e,t,n,i){const o=BD(e,t.poly);for(let s=1;s+1<o.length;s++){const[r,a,c]=[o[0],o[s],o[s+1]];Math.abs(Fe([r,a,c]))<Wy||i.push(r[0],uh(t,r)+n,r[1],a[0],uh(t,a)+n,a[1],c[0],uh(t,c)+n,c[1])}}function t0(e,t,n,i,o,s){const r=[t,n,i];if(Math.abs(Fe(r))<Wy)return;const{gx0:a,gx1:c,gy0:l,gy1:u}=$u(Qe(r),Ce),f=e.planeOver(a,l,c,u);if(f){for(const h of r)s.push(h[0],f.c+f.gx*h[0]+f.gy*h[1]+o,h[1]);return}for(let h=l;h<=u;h++)for(let d=a;d<=c;d++)for(const p of kD(e,d,h))HD(r,p,o,s)}const kn=.17,zD=2.4,J_=.48,Q_=1.05,GD=.45,j_=2.6,WD=.25;function VD(e){if(e.kind==="stop_line")return[t1(e,GD,e.width??4,0)];const t=e.kind==="scramble_crosswalk",n=t?j_:zD,i=t?j_/2+WD+J_/2:-1,o=Math.max(3,Math.floor((e.width??6)/Q_)),s=[];for(let r=0;r<o;r++){const a=(r-(o-1)/2)*Q_;Math.abs(a)>=i&&s.push(t1(e,n,J_,a))}return s}function t1(e,t,n,i){const o=Math.cos(e.angle),s=Math.sin(e.angle);return[[-t/2,i-n/2],[t/2,i-n/2],[t/2,i+n/2],[-t/2,i+n/2]].map(([a,c])=>[e.x+a*o-c*s,e.y+a*s+c*o])}function XD(e,t,n,i,o,s){const r=o(e)+kn,a=o(t)+kn,c=o(n)+kn,l=o(i)+kn,u=o([(e[0]+n[0])*.5,(e[1]+n[1])*.5])+kn,f=Math.min((r+c)*.5,(a+l)*.5);let h=Math.max(0,u-f);const d=[[e,t,r,a],[t,n,a,c],[n,i,c,l],[i,e,l,r]];for(const[M,x,v,b]of d){const A=o([(M[0]+x[0])*.5,(M[1]+x[1])*.5])+kn;h=Math.max(h,A-(v+b)*.5)}const p=r+h,m=a+h,g=c+h,_=l+h;s.push(e[0],p,e[1],t[0],m,t[1],n[0],g,n[1],e[0],p,e[1],n[0],g,n[1],i[0],_,i[1])}function YD(e,t,n,i){for(const o of e)for(const[s,r,a,c]of VD(o)){if(i){XD(s,r,a,c,i,t);continue}const l=o.z+kn;t.push(s[0],l,s[1],r[0],l,r[1],a[0],l,a[1],s[0],l,s[1],a[0],l,a[1],c[0],l,c[1])}}const $D={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3},ZD=.65,Hr=new Set(["R3_4L_MED","R4_6L_MED"]);function Xy(e){return Math.max(1.2,Tn(e)-.35)}function ef(e){const t=Xy(e);if(e==="R1_1L")return[t,-t];const n=Hr.has(e)?ZD:0,i=$D[e];return i===2?[t,Tn(e)*.5,n]:Array.from({length:i+1},(o,s)=>t-(t-n)*s/i)}function KD(e){const t=ef(e);return t.slice(0,-1).map((n,i)=>(n+t[i+1])/2)}function Bp(e){return e==="R1_1L"?[]:ef(e).slice(1,-1)}const Yy=4869200,qD=10263188,JD=7027250,QD=15048733,jD=30,e1=.09,t5=.16,e5=5988456,n5=2829876,i5=11054515,o5=4156213,$y=.1,n1=.05,i1=1,kl=3,Zy=.4,s5=kl*3+Zy*2,r5=2,tc=5,a5=[5,17],c5=[30,50],sl=.75,xa=2.5,l5=.2,Er=12,u5=.82,f5=.75,o1=.25,s1=6,fh=30,h5=30,e0=.45,d5=.2,hh=.14,r1=.36,a1=12,n0=.45,p5=.12,m5=.15,g5=.35,_5=.15,M5=2,Ky=new Set(["R3_4L_MED","R4_6L_MED"]),v5={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3};function Si(e){const t=n=>{const i=n/255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4};return[t(e>>16&255),t(e>>8&255),t(e&255)]}const Sa=80,tu=240;function qy(e,t){const n=[];for(let i=0;i+1<e.length;i++)n.push([e[i],e[i+1],t[i+1]],[e[i],t[i+1],t[i]]);return n}const dh=Jt(32.5,0,47.5,tu),x5=[{char:"れ",polys:[dh,Jt(0,50,32.5,80),[[0,180],[32.5,104],[32.5,141],[0,217]],[[47.5,65],[57.5,40],[57.5,80],[47.5,104]],Jt(57.5,40,72.5,200),[[57.5,200],[80,200],[80,230],[57.5,240]]]},{char:"ま",polys:[dh,Jt(0,35,Sa,65),Jt(0,90,Sa,120),...qy([[32.5,151.5],[18,155],[5.8,166],[0,181],[0,208],[5.8,222.6],[18,235],[27.8,238.6],[32.5,tu]],[[32.5,166],[25.3,166.3],[16.8,178],[14.4,192],[15.6,212.7],[20,220],[25.3,224],[30,225],[32.5,225]]),[[47.5,151.5],[54.6,154.8],[61.9,158.4],[80,200.4],[80,237.4],[47.5,166]]]},{char:"止",polys:[dh,Jt(47.5,60,Sa,90),Jt(9,80,24,210),Jt(0,210,Sa,tu)]}];function Jy(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t<0?[...e].reverse():e}function S5(){const e=i1/Sa,t=kl/tu;return x5.map((n,i)=>{const o=i*(kl+Zy)+kl;return{char:n.char,polys:n.polys.map(s=>Jy(s.map(([r,a])=>[-i1/2+r*e,o-a*t])))}})}const ec=.075,c1=.225;function Qy(e){const t=tc-e;return[Jt(-ec,0,ec,t),[[-c1,t],[c1,t],[0,tc]]]}function l1(){const e=-ec-.2;return[...Qy(2.2),Jt(e,.9,-ec,1.65),[[e,.15],[e,2.35],[e-.35,1.25]]]}function y5(){const e=ec,t=-.28;return[Jt(-e,0,e,3.44),[[t,tc-2.2],[t,tc],[e-.75,3.85]],...qy([[t,4.18],[-.08,4.1],[.04,3.95],[e,3.75],[e,3.44]],[[t,3.6],[-.2,3.59],[-.13,3.53],[-.09,3.47],[-e,3.44]])]}function u1(e){return e.map(t=>t.map(([n,i])=>[-n,i]))}function E5(e){let t;return e==="straight"?t=Qy(2.5):e==="straight_left"?t=l1():e==="straight_right"?t=u1(l1()):t=u1(y5()),t.map(Jy)}function T5(){const e=[[0,-xa],[sl,0],[0,xa],[-sl,0]],t=sl*xa/Math.hypot(sl,xa),n=1-l5/t,i=e.map(([o,s])=>[o*n,s*n]);return e.map((o,s)=>{const r=(s+1)%4;return[o,e[r],i[r],i[s]]})}function A5(){const e=[],t=n0,n=t*2;for(let i=.3;i+.3+n<=Er;i+=1.2)e.push([[-t,-i],[-t,-(i+.3)],[t,-(i+.3+n)],[t,-(i+n)]]);return e}function kp(e){let t=2166136261;for(let n=0;n<e.length;n++)t=Math.imul(t^e.charCodeAt(n),16777619);return kr(t>>>0)}function w5(e,t){const n=t===1?1:-1;return e.profile!=="R1_1L"||e.onewayDirection!=="backward"===(n===1)?n:null}function b5(e,t){return KD(e).map(n=>-t*n)}function R5(e){return e>=3?["straight_left",...Array(e-2).fill("straight"),"right"]:["straight_left","straight_right"]}function eu(e,t,n,i,o,s,r=!1){if(i>e.input.length/2)return;const a=(r?e.sCross:e.sStop)-e.dir*n;e.plan.shapes.push({kind:t,s:a,offset:o,dir:e.dir,polys:s})}function C5(e){if(!(e.input.profile==="R1_1L"||e.input.profile==="R1_2L")||!e.end.isJunction||e.end.signalized)return;const n=S5().flatMap(o=>o.polys),i=r5+s5;for(const o of e.lanes)eu(e,"stop_text",i,e.end.stopLineFromMouth+i,o,n)}function I5(e){const t=v5[e.input.profile];if(!e.end.signalized||t<2)return;const n=R5(t);e.lanes.forEach((i,o)=>{for(const s of a5){const r=s+tc;eu(e,`arrow_${n[o]}`,r,e.end.stopLineFromMouth+r,i,E5(n[o]))}})}function L5(e){for(const t of e.lanes)for(const n of c5)eu(e,"diamond",n,e.end.crosswalkFromMouth+n+xa,t,T5(),!0);Ky.has(e.input.profile)&&eu(e,"median_zebra",0,e.end.stopLineFromMouth+Er,0,A5())}function P5(e){if(e.end.stopLineFromMouth+Er>e.input.length/2)return;const t=Si(Yy),n=Hl(t,u5),i=e.sStop-e.dir*Er,[o,s]=e.dir===1?[t,n]:[n,t];for(const r of e.lanes)for(const a of[-1,1]){const c=r+a*f5;e.plan.strips.push({kind:"grime",s0:Math.min(i,e.sStop),s1:Math.max(i,e.sStop),o0:c-o1,o1:c+o1,color0:o,color1:s})}}function D5(e){const t=Bp(e.input.profile);if(t.length===0)return;const n=Math.min(jD,e.input.length/2-e.end.stopLineFromMouth);if(n<1)return;const i=Si(QD),o=e.sStop-e.dir*n,s=Math.min(o,e.sStop),r=Math.max(o,e.sStop);for(const a of t){const c=-e.dir*a;e.plan.strips.push({kind:"yellow_lane_line",s0:s,s1:r,o0:c-e1,o1:c+e1,color0:i,color1:i})}}function f1(e,t,n){const i=e.ends[t],o=w5(e,t);if(!i.hasStopLine||o===null)return;const s=t===0,r={input:e,end:i,dir:o,sStop:s?i.stopLineFromMouth:e.length-i.stopLineFromMouth,sCross:s?i.crosswalkFromMouth:e.length-i.crosswalkFromMouth,lanes:b5(e.profile,o),plan:n};C5(r),I5(r),L5(r),P5(r),D5(r)}function h1(e,t){return e.hasStopLine?e.stopLineFromMouth+(t?Er:0):0}function N5(e,t){if(e.profile!=="R4_6L_MED")return;const[n,i]=ef(e.profile),o=Si(JD),[s,r]=e.ends;for(const a of[1,-1]){const c=h1(s,a===-1),l=e.length-h1(r,a===1);l-c<1||t.strips.push({kind:"bus_lane",s0:c,s1:l,o0:-a*n,o1:-a*i,color0:o,color1:o})}}function O5(e,t){const n=Tn(e.profile),i=d5+e0,o=[1,-1].map(c=>({side:c,width:e.sidewalkWidths[c===1?0:1]})).filter(c=>c.width>=i*2);if(o.length===0)return;const s=e.length-s1,r=kp(`manhole:${e.edgeId}`);let a=s1+r()*fh;for(let c=0;c<=s/fh&&a<=s;c++){const{side:l,width:u}=o[Math.floor(r()*o.length)%o.length],f=i+r()*(u-i*2);t.manholes.push({s:a,offset:l*(n+f)}),a+=fh+r()*h5}}function d1(e){return e.hasStopLine?e.stopLineFromMouth+Er:M5}function U5(e,t){if(!Ky.has(e.profile)||e.medianStyle!=="planted_trees")return;const n=d1(e.ends[0]),i=e.length-d1(e.ends[1]);i-n>=2&&(t.planter={s0:n,s1:i,seed:Math.floor(kp(`planter:${e.edgeId}`)()*1e9)})}function F5(e){const t={shapes:[],strips:[],manholes:[],planter:null};return e.ground&&(f1(e,0,t),f1(e,1,t),N5(e,t),O5(e,t),U5(e,t)),t}function Tr(e,t){const n=De(e,t);return{p:n.point,t:n.tangent,n:[-n.tangent[1],n.tangent[0]]}}function $o(e,t){return[e.p[0]+e.n[0]*t,e.p[1]+e.n[1]*t]}function jy(e,t,n,i,o,s){if(e.drape){t0(e.drape,n,i,o,s,t);return}for(const r of[n,i,o])t.push(r[0],e.surfaceAt(r)+s,r[1])}function Pa(e,t,n,i,o,s,r,a=$y){const c=e.out.tintVertices,l=c.length;jy(e,c,t,n,i,a);const u=(n[1]-i[1])*(t[0]-i[0])+(i[0]-n[0])*(t[1]-i[1]);for(let f=l;f<c.length;f+=3){let h=.3333333333333333,d=1/3;Math.abs(u)>1e-12&&(h=((n[1]-i[1])*(c[f]-i[0])+(i[0]-n[0])*(c[f+2]-i[1]))/u,d=((i[1]-t[1])*(c[f]-i[0])+(t[0]-i[0])*(c[f+2]-i[1]))/u);const p=1-h-d;for(let m=0;m<3;m++)e.out.tintColors.push(o[m]*h+s[m]*d+r[m]*p)}}function B5(e,t,n){const i=Tr(t,n.s),o=$o(i,n.offset),s=[i.t[0]*n.dir,i.t[1]*n.dir],r=[-s[1],s[0]];for(const a of n.polys){const c=a.map(([l,u])=>[o[0]+r[0]*l+s[0]*u,o[1]+r[1]*l+s[1]*u]);for(let l=1;l+1<c.length;l++)jy(e,e.out.white,c[0],c[l],c[l+1],kn)}}function tE(e,t,n){const i=Math.max(1,Math.ceil((t-e)/n));return Array.from({length:i+1},(o,s)=>e+(t-e)*s/i)}function k5(e,t,n){const i=tE(n.s0,n.s1,2),o=n.kind==="yellow_lane_line"?t5:$y,s=r=>{const a=n.s1>n.s0?(r-n.s0)/(n.s1-n.s0):0;return[0,1,2].map(c=>n.color0[c]+(n.color1[c]-n.color0[c])*a)};for(let r=0;r+1<i.length;r++){const a=Tr(t,i[r]),c=Tr(t,i[r+1]),l=s(i[r]),u=s(i[r+1]),f=$o(a,n.o0),h=$o(a,n.o1),d=$o(c,n.o0),p=$o(c,n.o1);Pa(e,f,h,d,l,l,u,o),Pa(e,h,p,d,l,u,u,o)}}function H5(e,t,n){const i=$o(Tr(t,n.s),n.offset),o=Si(e5),s=Si(n5),r=(a,c)=>{const l=a/a1*Math.PI*2;return[i[0]+Math.cos(l)*c,i[1]+Math.sin(l)*c]};for(let a=0;a<a1;a++){const c=r(a,e0),l=r(a+1,e0),u=r(a,r1),f=r(a+1,r1);Pa(e,c,l,f,o,o,o,hh),Pa(e,c,f,u,o,o,o,hh),Pa(e,i,u,f,s,s,s,hh)}}function oa(e,t,n){for(const i of[0,1,2,0,2,3])e.planterVertices.push(t[i][0],t[i][1],t[i][2]),e.planterColors.push(n[0],n[1],n[2])}function Hl(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function z5(e,t,n){const i=kp(`shrub:${n.seed}`),o=Si(i5),s=Si(o5),r=tE(n.s0,n.s1,1),a=n0-p5;for(let c=0;c+1<r.length;c++){const l=Tr(t,r[c]),u=Tr(t,r[c+1]),f=e.surfaceAt(l.p)+n1,h=e.surfaceAt(u.p)+n1,d=(x,v,b)=>{const A=$o(x,v);return[A[0],b,A[1]]},p=m5;for(const x of[-1,1]){const v=x*n0,b=x*a;oa(e.out,[d(l,v,f+p),d(u,v,h+p),d(u,b,h+p),d(l,b,f+p)],o),oa(e.out,[d(l,v,f),d(u,v,h),d(u,v,h+p),d(l,v,f+p)],Hl(o,.8))}const m=g5+i()*_5,g=.85+i()*.3,_=Hl(s,g),M=Hl(s,g*.7);oa(e.out,[d(l,-a,f+m),d(u,-a,h+m),d(u,a,h+m),d(l,a,f+m)],_);for(const x of[-a,a])oa(e.out,[d(l,x,f+p),d(u,x,h+p),d(u,x,h+m),d(l,x,f+m)],M);for(const[x,v]of[[l,f],[u,h]])oa(e.out,[d(x,-a,v+p),d(x,a,v+p),d(x,a,v+m),d(x,-a,v+m)],M)}}function G5(e,t,n,i,o={white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]}){const s={surfaceAt:n,drape:i,out:o};for(const r of e.shapes)B5(s,t,r);for(const r of e.strips)k5(s,t,r);for(const r of e.manholes)H5(s,t,r);return e.planter&&z5(s,t,e.planter),o}const W5=3.5,V5=.6,X5=10,Y5=20;function eE(e){return e-V5}function $5(e,t){if(!t)return 0;const n=Br(e.line,X5);return[e.halfWidth,0,-e.halfWidth].flatMap(o=>Ae(n,o)).reduce((o,[s,r])=>Math.min(o,t.meshHeightAt(s,r)),1/0)}function Z5(e,t){const n=new Map;for(const s of e.reaches){const r=$5(s,t)-W5;n.set(s.group,Math.min(r,n.get(s.group)??1/0))}const i=s=>n.get(s.group)??0,o=Ny(e.reaches,s=>eE(i(s)));return{network:e,waterZ:i,bedAt:(s,r)=>jd(o,s,r)}}const p1=new WeakMap;function Hp(e,t,n){const i=Co(e,t);if(!i)return null;const o=p1.get(i);if(o&&o.surface===n)return o.levels;const s=Z5(i,n);return p1.set(i,{surface:n,levels:s}),s}function K5(e){return e.network.reaches.flatMap(t=>{const n=Br(t.line,Y5),i=Ae(n,t.halfWidth),o=Ae(n,-t.halfWidth),s=e.waterZ(t);return n.slice(1).map((r,a)=>({left:[i[a],i[a+1]],center:[n[a],n[a+1]],right:[o[a],o[a+1]],waterZ:s}))})}const m1=new WeakMap;function q5(e){const t=Ei(e),n=Hp(e.nodes,e.edges,t);if(!n)return t;const i=m1.get(n);if(i)return i;const o=Object.create(t);return o.heightAt=(s,r)=>n.bedAt(s,r)??t.heightAt(s,r),o.meshHeightAt=(s,r)=>n.bedAt(s,r)??t.meshHeightAt(s,r),o.evaluate=(s,r)=>{const a=t.evaluate(s,r),c=n.bedAt(s,r);return c===null?a:{...a,z:c,slopeRadians:0}},m1.set(n,o),o}const J5=22,Q5=16,g1=2.5,j5=4.6,tN=5.5,eN=5.5,nN=5,_1=.6,iN=1.6,M1=.55,oN=.65;function sN(e,t){const n=e.w*.5,i=e.d*.5,o=[[e.x,e.y],[e.x-n,e.y-i],[e.x+n,e.y-i],[e.x+n,e.y+i],[e.x-n,e.y+i]];let s=Number.POSITIVE_INFINITY;for(const[r,a]of o)s=Math.min(s,Xi(r,a,t.x0,t.y0,t.x1,t.y1).dist);return s}function rN(e,t,n){const{localW:i,localD:o}=zp(e,t,n);return i>=tN&&o>=eN}function v1(e,t,n=0){return Math.abs(e.x-t.x)<(e.w+t.w)*.5+n&&Math.abs(e.y-t.y)<(e.d+t.d)*.5+n}function aN(e,t){return Math.abs(e)>=Math.abs(t)?e>=0?0:Math.PI:t>=0?Math.PI*.5:-Math.PI*.5}function cN(e,t){let n=Number.POSITIVE_INFINITY,i=0,o=0;for(const r of t){const a=r.clearanceHalf;if(a===void 0)continue;const c=sN(e,r);if(c<a-1.5)return null;const l=c-a;if(l<n){n=l;const u=Xi(e.x,e.y,r.x0,r.y0,r.x1,r.y1);i=u.x-e.x,o=u.y-e.y}}if(n>nN||Math.hypot(i,o)<1e-4)return null;const s=aN(i,o);return rN(e.w,e.d,s)?s:null}function lN(e){const t=e.layers.map(n=>n.zBottom+n.height);return Math.max(e.baseZ,...t)-e.baseZ}function uN(e){return e.kind==="station_complex"||e.footprintShape&&e.footprintShape!=="box"||e.footprintPolygon&&e.footprintPolygon.length>0?!1:lN(e)<J5}function fN(e,t){return uN(e)?Math.floor(t)%Q5===0:!1}function zp(e,t,n){return Math.abs(Math.cos(n))>.7?{localW:t,localD:e}:{localW:e,localD:t}}function hN(e,t,n,i,o){const s=Math.cos(n),r=Math.sin(n),a=r,c=-s;return[e+a*i+s*o,t+c*i+r*o]}function dN(e,t,n){const i=Math.max(g1,e-_1*2),o=Math.floor(i/g1),s=i/o,r=Math.min(j5,Math.max(3.2,t-iN)),a=-t*.5+_1+r*.5;return Array.from({length:o},(c,l)=>({localX:-i*.5+(l+.5)*s,localY:a,width:s,depth:r,index:l+1,flapRaised:(n>>l%16&1)===1}))}function pN(e){const{localW:t,localD:n}=zp(e.w,e.d,e.facingRad),i=dN(t,n,e.hash),o=(e.hash&2)===0?-1:1,s={localX:o*(t*.5-M1),localY:n*.5-M1},r={localX:o*(t*.5-oN),localY:n*.5-Math.min(2.1,n*.3)},a=[{localX:-o*(t*.5-.5),localY:-n*.5+.5}];return t>=12&&a.push({localX:o*(t*.5-.5),localY:-n*.5+.5}),{cx:e.cx,cy:e.cy,bx:e.bx,by:e.by,x:e.x,y:e.y,w:e.w,d:e.d,baseZ:e.baseZ,facingRad:e.facingRad,stalls:i,signPos:s,payMachinePos:r,lightPositions:a,isVacant:(e.hash&4)===0,variantHash:Math.abs(Math.floor(e.hash))}}const mN=2.6,gN=.6,_N=.95;function MN(e,t,n,i){const[o,s]=n?[(t.x-e.x)*i,(e.w+t.w)/2]:[(t.y-e.y)*i,(e.d+t.d)/2];if(o<=0||Math.abs(o-s)>mN)return!1;const[r,a,c]=n?[t.y-e.y,e.d,t.d]:[t.x-e.x,e.w,t.w];return Math.min(a/2,r+c/2)-Math.max(-a/2,r-c/2)>=a*gN}function vN(e){for(const t of e){if(!t.blindSides)continue;const n=Math.abs(Math.sin(t.facingRad))>Math.abs(Math.cos(t.facingRad)),i=[-1,1].filter(o=>e.some(s=>MN(t,s,n,o)));t.blindSides.push(...i.map(o=>n?[o,0]:[0,o]))}}function Gp(e,t,n){return e.blindSides?.some(([i,o])=>i*t+o*n>_N)??!1}const xN={office:[{value:"office_building",weight:62},{value:"commercial_building",weight:23},{value:"plaza_pavement",weight:8},{value:"park_greenery",weight:7}],commercial:[{value:"commercial_building",weight:58},{value:"office_building",weight:18},{value:"mansion_building",weight:10},{value:"plaza_pavement",weight:7},{value:"park_greenery",weight:7}],residential:[{value:"detached_house",weight:50},{value:"apartment_building",weight:25},{value:"mansion_building",weight:15},{value:"park_greenery",weight:10}],industrial:[{value:"warehouse",weight:70},{value:"office_building",weight:20},{value:"park_greenery",weight:10}],park:[{value:"park_greenery",weight:100}],plaza:[{value:"plaza_pavement",weight:100}],station:[{value:"station_complex",weight:100}]},SN={office_building:[{value:"flat_parapet",weight:75},{value:"stepped_crown",weight:25}],commercial_building:[{value:"flat_parapet",weight:85},{value:"shed",weight:15}],apartment_building:[{value:"gable",weight:50},{value:"hip",weight:30},{value:"shed",weight:20}],mansion_building:[{value:"flat_parapet",weight:85},{value:"stepped_crown",weight:15}],warehouse:[{value:"gable",weight:55},{value:"shed",weight:45}],detached_house:[{value:"gable",weight:45},{value:"hip",weight:35},{value:"shed",weight:20}],station_complex:[{value:"flat_parapet",weight:65},{value:"stepped_crown",weight:35}]},yN={office_building:[15132907,13949150,12633806,11055290,14343392],commercial_building:[15790579,15001321,14475493,15198183,14212580],apartment_building:[15197404,14473165,13617856,13948120],mansion_building:[15131354,14077892,13024688,14473942,12497572,13814466],warehouse:[10265519,9741240,6583435,11051678],detached_house:[16710083,16639626,15197668,14415103,16698835],station_complex:[14870768,13358561,13949150,15131354]},EN={flat_parapet:[6583435,4674921],stepped_crown:[4674921,3359061],gable:[10105874,3621201,1981066,1332013],hip:[8138002,3359061,4153874],shed:[4674921,5722958,1982639]},TN={gable:2.4,hip:2.4,shed:1.8,stepped_crown:2.2,flat_parapet:.4};function us(e,t,n,i){let o=e*374761393+t*668265263+n*1442695041+i*2147483647|0;return o=(o^o>>13)*1274126177|0,(o^o>>16)>>>0}function Wp(e,t){const n=e.reduce((o,s)=>o+s.weight,0);let i=t%n;for(const o of e){if(i<o.weight)return o.value;i-=o.weight}return e[0].value}function x1(e){const t=e.toLowerCase();return t.includes("station")?"station":t.includes("plaza")||t.includes("square")?"plaza":t.includes("park")||t.includes("green")?"park":t.includes("water")||t.includes("river")?"water":t.includes("res")||t.includes("house")||t.includes("suburb")?"residential":t.includes("ind")||t.includes("ware")||t.includes("factory")?"industrial":["com","shop","retail"].some(n=>t.includes(n))?"commercial":t.includes("off")||t.includes("down")||t.includes("cbd")?"office":"commercial"}function nE(e,t,n,i,o,s,r){const a=cn,c=t*a+i,l=n*a+o,u=zy(e.zoningAreas,s,r),f=Math.max(.4,u?.heightMultiplier??1),d={zoneId:u?.id??"",heightMultiplier:f,streetscape:u?.streetscape},p=e.tileRoles?.[`${c},${l}`];return p!==void 0?{role:x1(p),...d}:u?{role:x1(u.archetype),...d}:{role:e.tileRoles===void 0?"commercial":"plaza",...d}}const AN=60,Da=3.2,zl=1.2;function wN(e){return e>0?{setbackMeters:e}:{}}class _c{hasGarden=!1;followsRoadAngle=!0;hasBlindSides=!1;baseModuleId="base_concrete";groundModuleId="ground_shop";groundHeight=4;hasSignFloors=!1;midInset=.1;fits(t){return!0}footprintShape(t,n){return"box"}plan(t,n){return t}lotCount(t,n){return 1}roofShape(t){return Wp(this.roofWeights(),t>>3)}wallColor(t){const n=this.palette();return n[t%n.length]}buildLayers(t,n){const{baseZ:i,hash:o}=n,s=[];let r=Math.min(n.minZ-2,i-1.2);const a=(m,g=0)=>{const{role:_,moduleId:M,height:x,repeatY:v,insetMeters:b,wallPattern:A}=m;s.push({role:_,moduleId:M,zBottom:r,height:x,repeatY:v,insetMeters:b+g,...wN(g),...A?{wallPattern:A}:{}}),r+=x};a({role:"base",moduleId:this.baseModuleId,height:i-r,repeatY:1,insetMeters:0}),r=i,a({role:"ground",moduleId:this.groundModuleId,height:this.groundHeight,repeatY:1,insetMeters:0});const c=this.signFloors(o);c>0&&a({role:"lower",moduleId:"lower_sign",height:c*3.4,repeatY:c,insetMeters:.12});const l=t==="flat_parapet"||t==="stepped_crown"?zl:0,u=Math.floor((AN-(r-i)-l+1e-6)/Da),f=this.midModuleId(o),h=Math.min(this.midFloors(bN(n),o),u),d=this.wallPattern(f,1+c+h),p=this.floorBlocks(h,n);for(const{floors:m,setback:g}of p){const _=m*Da;a({role:"mid",moduleId:f,height:_,repeatY:m,insetMeters:this.midInset,wallPattern:d},g)}if(l>0){const m=t==="stepped_crown"?.65:.15,{setback:g}=p[p.length-1];a({role:"crown",moduleId:"crown_parapet",height:l,repeatY:1,insetMeters:m},g)}return s}signFloors(t){return this.hasSignFloors?t%3===0?2:1:0}wallPattern(t,n){}floorBlocks(t,n){return[{floors:t,setback:0}]}roofWeights(){return SN[this.kind]}palette(){return yN[this.kind]}}function bN(e){return Math.max(.5,Math.min(2.5,e.heightMultiplier))}const RN=["tetromino_l","tetromino_l","tetromino_t","tetromino_t","tetromino_z","rounded_barrel","rounded_barrel","box","box","box"];function iE(e,t){const n=(t>>6)%10;return Math.min(...e)>=2?RN[n]:n<2?"rounded_barrel":"box"}const CN=5,IN=4;function Vp(e,t){return Math.max(2,Math.round((2+t%4)*e))}class oE extends _c{kind="office_building";groundModuleId="ground_lobby";hasSignFloors=!0;midInset=.2;footprintShape(t,n){return iE(t,n)}midModuleId(t){return(t>>3)%3===0?"mid_office_ribbon":"mid_office"}midFloors(t,n){const i=Math.floor(n/7)%CN===0?IN:0;return Math.max(2,Math.round((3+n%7)*t))+i}}class Xp extends _c{kind="commercial_building";hasSignFloors=!0;footprintShape(t,n){return iE(t,n)}midModuleId(t){return(t>>3)%2===0?"mid_commercial_glass":"mid_office"}midFloors(t,n){return Vp(t,n)}}class LN extends _c{kind="station_complex";hasSignFloors=!0;midModuleId(){return"mid_office"}midFloors(t,n){return Vp(t,n)}}class Yp extends _c{baseModuleId="base_stone";midModuleId(){return"mid_apartment"}}class sE extends Yp{kind="mansion_building";midFloors(t,n){return Vp(t,n)}}class PN extends Yp{kind="apartment_building";groundModuleId="ground_house";groundHeight=3.2;plan(t){return{...t,w:8,d:5.8}}midFloors(){return 1}}class DN extends Yp{kind="detached_house";hasGarden=!0;followsRoadAngle=!1;groundModuleId="ground_house";groundHeight=3.2;plan(t,n){return{x:t.x+((n>>8)%3-1)*.6,y:t.y+((n>>10)%3-1)*.6,w:5.4+n%15*.1,d:5.4+(n>>4)%15*.1}}midModuleId(){return"mid_house"}midFloors(t,n){return n%2===0?1:0}}class NN extends _c{kind="warehouse";midModuleId(){return"mid_warehouse"}midFloors(){return 1}}const ON={office_building:new oE,commercial_building:new Xp,station_complex:new LN,mansion_building:new sE,apartment_building:new PN,detached_house:new DN,warehouse:new NN};function $p(e){return ON[e]}const js=.4,UN=4.4,S1=[4.8,5.6,6.8],y1=["mid_office","mid_apartment","mid_office_ribbon","mid_commercial_glass"],rE=[15789282,11898226,14272424,11038552,13225684,9278105,14930895,11122608],FN=4,BN=2,kN=2,HN=5,zN=5,aE=8,GN=[12894908,11842478,10987428,13618372],cE=[{value:"flat_parapet",weight:1}];function lE(e){return e<=zN?"balcony":"tile"}function uE(e,t){return e==="mid_apartment"?lE(t):e==="mid_office"?"tile":void 0}class Zp extends Xp{hasBlindSides=!0;fits(t){return t.span[0]*t.span[1]<=FN}footprintShape(){return"box"}lotCount(t,n){const i=S1[(n>>9)%S1.length],o=Math.floor((t+js)/(UN+js));return Math.max(1,Math.min(o,Math.round((t+js)/(i+js))))}midModuleId(t){return y1[(t>>3)%y1.length]}midFloors(t,n){return Math.max(1,Math.round((1+n%5)*t))}roofWeights(){return cE}palette(){return rE}wallPattern(t,n){return uE(t,n)}}class WN extends Zp{wallPattern(t,n){return n<=aE?"signs":super.wallPattern(t,n)}}class VN extends Zp{palette(){return GN}wallPattern(t,n){return n<=aE?"concrete":super.wallPattern(t,n)}}class XN extends Xp{hasBlindSides=!0;hasSignFloors=!1;fits(t){return t.heightMultiplier<=1.25&&t.span[0]*t.span[1]<=BN}footprintShape(){return"box"}midFloors(t,n){return 1+n%2}palette(){return rE}wallPattern(t,n){return uE(t,n)}}class YN extends sE{hasBlindSides=!0;wallPattern(t,n){return lE(n)}}class fE extends oE{footprintShape(t,n){return(n>>6)%4===0?"rounded_barrel":"box"}roofWeights(){return cE}}class hE extends fE{fits(t){return t.heightMultiplier>=.75}midFloors(t,n){return super.midFloors(t,n)+kN}floorBlocks(t,n){const i=Math.min(2.6,n.shortSide*.11),o=Math.ceil(t*.55);if(t<7)return[{floors:o,setback:0},{floors:t-o,setback:i*1.5}];const s=Math.ceil((t-o)*.6);return[{floors:o,setback:0},{floors:s,setback:i},{floors:t-o-s,setback:i*2}]}}class $N extends hE{midModuleId(){return"mid_commercial_glass"}wallPattern(){return"louver"}}class ZN extends fE{fits(t){return Math.min(...t.span)>=2&&t.heightMultiplier>=1}midFloors(t,n){return super.midFloors(t,n)+HN}floorBlocks(t,n){const i=t>=6?1+(n.hash>>4)%2:1,o=.16+(n.hash>>5)%4*.02;return[{floors:i,setback:0},{floors:t-i,setback:n.shortSide*o}]}}function nf(e,t,n,i){const[o,s]=[n*.5,i*.5];return[[e-o,t+s],[e+o,t+s],[e+o,t-s],[e-o,t-s]]}function dE(e){const{minX:t,maxX:n,minY:i,maxY:o}=Qe(e);return{x:(t+n)*.5,y:(i+o)*.5,w:n-t,d:o-i}}function of(e,t){if(t<=.001)return e.map(([r,a])=>[r,a]);let n=0,i=0;for(const[r,a]of e)n+=r,i+=a;n/=e.length,i/=e.length;let o=.5;for(const[r,a]of e)o=Math.max(o,Math.hypot(r-n,a-i));const s=Math.max(.25,1-t/o);return e.map(([r,a])=>[n+(r-n)*s,i+(a-i)*s])}function Kp(e,t,n){const i=t[0]-e[0],o=t[1]-e[1],s=Math.hypot(i,o);return s<1e-6?[1,0]:n?[o/s,-i/s]:[-o/s,i/s]}function Ar(e,t,n,i,o,s){const r=[];for(let a=0;a<e.length;a++){const c=e[a],l=e[(a+1)%e.length],u=(c[0]-t)*i+(c[1]-n)*o-s,f=(l[0]-t)*i+(l[1]-n)*o-s;if(u<=0&&r.push(c),u<=0&&f>0||u>0&&f<=0){const h=u/(u-f);r.push([c[0]+(l[0]-c[0])*h,c[1]+(l[1]-c[1])*h])}}return r}const KN=Math.PI/6,qN=2,E1=4;function JN(e,t,n,i,o){const s=e[0]-t[0],r=e[1]-t[1],a=n[0]-t[0],c=n[1]-t[1],l=Math.hypot(s,r),u=Math.hypot(a,c);if(l<1e-4||u<1e-4){o.push([t[0],t[1]]);return}const f=Math.max(-1,Math.min(1,(s*a+r*c)/(l*u)));if(Math.acos(f)>i+1e-6){o.push([t[0],t[1]]);return}const h=Math.min(qN,l*.35,u*.35),d=t[0]+s/l*h,p=t[1]+r/l*h,m=t[0]+a/u*h,g=t[1]+c/u*h;for(let _=0;_<=E1;_++){const M=_/E1,x=1-M;o.push([x*x*d+2*x*M*t[0]+M*M*m,x*x*p+2*x*M*t[1]+M*M*g])}}function pE(e,t=KN){const n=e.length;if(n<3)return e.map(([o,s])=>[o,s]);const i=[];for(let o=0;o<n;o++)JN(e[(o-1+n)%n],e[o],e[(o+1)%n],t,i);return i}const QN=1e-6;function sf(e,t,n){const i=n+QN;return Math.min(t.x0,t.x1)-e.maxX>i||e.minX-Math.max(t.x0,t.x1)>i||Math.min(t.y0,t.y1)-e.maxY>i||e.minY-Math.max(t.y0,t.y1)>i}function qp(e,t){return{minX:e,maxX:e,minY:t,maxY:t}}function jN(e,t,n){for(const[i,o]of e)if(n-Mc(i,o,t).dist>.05)return!0;return!1}function tO(e,t,n,i){let o=e.map(([a,c])=>[a,c]),s=!1;const r=Qe(e);for(const a of i){const c=a.clearanceHalf;if(c===void 0||sf(r,a,c)||!jN(o,a,c))continue;const l=Mc(t,n,a);if(l.dist<1e-4)return"remove";const u=(l.x-t)/l.dist,f=(l.y-n)/l.dist,h=Ar(o,l.x,l.y,u,f,-c);if(s=!0,h.length<3)return"remove";o=h}return{poly:o,clipped:s}}function eO(e,t){const n=t.clearanceHalf;if(n===void 0)return;const i=n+Math.max(e.w,e.d)*.5;if(sf(qp(e.x,e.y),t,i))return;const o=Mc(e.x,e.y,t);if(o.dist<=1e-4||o.dist>=i)return;const s=(e.x-o.x)/o.dist,r=(e.y-o.y)/o.dist,a=Math.abs(s)>=Math.abs(r),c=a?e.w:e.d,l=Math.abs(a?e.x-o.x:e.y-o.y)-c*.5,u=Math.min(n-l,c-4);u<=.01||(a?(e.w-=u,e.x+=Math.sign(s)*u*.5):(e.d-=u,e.y+=Math.sign(r)*u*.5))}function nu(e,t,n,i,o){const s={x:e,y:t,w:n,d:i};for(const r of o)eO(s,r);return s}function nO(e,t,n,i){return mE(e,t,i)<=n}function mE(e,t,n){const i=qp(e,t);let o=1/0;for(const s of n)sf(i,s,o)||(o=Math.min(o,Mc(e,t,s).dist));return o}function Mc(e,t,n){return Xi(e,t,n.x0,n.y0,n.x1,n.y1)}function iO(e,t,n,i){let o=n,s=null;const r=qp(e,t);for(const a of i){if(sf(r,a,o))continue;const c=Math.hypot(a.x1-a.x0,a.y1-a.y0);if(c<1)continue;const l=(a.x1-a.x0)/c,u=(a.y1-a.y0)/c;if(Math.abs(l)<=.12||Math.abs(u)<=.12)continue;const f=Mc(e,t,a);f.dist>=o||f.dist<.5||(o=f.dist,s={nx:(f.x-e)/f.dist,ny:(f.y-t)/f.dist})}return s}function oO(e,t,n,i,o){const s=iO(e,t,Math.max(n,i)*.5+18,o);if(!s)return;const{nx:r,ny:a}=s,c=(Math.abs(r)*n+Math.abs(a)*i)*.5,l=Math.min(3.8,c*.7);return pE(Ar(nf(e,t,n,i),e,t,r,a,c-l))}function sO(e,t,n,i){return i&&i.length>=2?i.map(([o,s])=>({x:o,y:s})):[{x:t.x,y:t.y},...(e.controlPoints??[]).map(([o,s])=>({x:o,y:s})),{x:n.x,y:n.y}]}function gE(e,t){const n=An(e.nodes,e.edges),i=[];for(const o of e.edges){if(o.kind!=="road")continue;const s=t.get(o.from),r=t.get(o.to);if(!s||!r)continue;const a=sO(o,s,r,n.edges.get(o.id)?.base),c=o.elevationMode==="viaduct"?void 0:Tn(o.roadProfile)+Math.max(Re[o.sidewalkLeft],Re[o.sidewalkRight])+2;for(let l=0;l+1<a.length;l++)i.push({x0:a[l].x,y0:a[l].y,x1:a[l+1].x,y1:a[l+1].y,clearanceHalf:c})}return i}const T1=[15680580,3900150,16096779,1096065,14870768,15485081],_E=1,rO=.18,i0=_E*.5-rO,aO=1.5;function cO(e,t,n,i,o){const s=(o>>9)%5===0?1:2+(o>>10)%2,r=1.35,a=.25,c=[];for(let l=0;l<s;l++)c.push({x:e,y:t,zBottom:n+l*(r+a),height:r,width:_E,depth:.28,angleRad:i,colorHex:T1[(o>>4+l*3)%T1.length]});return c}function lO(e,t){const n=of(e,t),i=Fe(n)>=0;return n.map((o,s)=>{const r=n[(s+1)%n.length],[a,c]=Kp(o,r,i),l=Math.hypot(r[0]-o[0],r[1]-o[1]);return{mx:(o[0]+r[0])*.5,my:(o[1]+r[1])*.5,nx:a,ny:c,length:l}}).filter(o=>o.length>=aO)}function uO(e,t){const n=e.map(o=>({x:o.x,y:o.y,hw:Math.max(1.2,o.w-t*2)*.5,hd:Math.max(1.2,o.d-t*2)*.5}));return n.flatMap(o=>[{mx:o.x+o.hw,my:o.y,nx:1,ny:0,length:o.hd*2},{mx:o.x-o.hw,my:o.y,nx:-1,ny:0,length:o.hd*2},{mx:o.x,my:o.y+o.hd,nx:0,ny:1,length:o.hw*2},{mx:o.x,my:o.y-o.hd,nx:0,ny:-1,length:o.hw*2}]).filter(({mx:o,my:s,nx:r,ny:a})=>{const[c,l]=[o+r*.2,s+a*.2];return!n.some(u=>Math.abs(c-u.x)<u.hw-.05&&Math.abs(l-u.y)<u.hd-.05)})}function A1(e,t,n){if(e.length===0)return null;const i=e.map(f=>mE(f.mx,f.my,n)),{mx:o,my:s,nx:r,ny:a,length:c}=e[i.indexOf(Math.min(...i))],l=Math.max(0,c*.5-1.2),u=((t>>11)%3-1)*Math.min(1.5,l);return{sx:o-a*u+r*i0,sy:s+r*u+a*i0,angleRad:Math.atan2(a,r)}}function fO(e,t,n,i,o,s,r){const a=Math.round(Math.cos(o)),c=Math.round(Math.sin(o)),l=Math.abs(a)>=Math.abs(c),u=l?Math.sign(a)||1:0,f=l?0:Math.sign(c)||1,h=(l?n:i)*.5-s+i0,d=Math.max(.5,(l?i:n)*.25),p=((r>>11)%3-1)*d*.6;return{sx:e+u*h+(l?0:p),sy:t+f*h+(l?p:0),angleRad:Math.atan2(f,u)}}function hO(e,t,n,i,o,s,r,a,c,l,u){if(s==="detached_house"||s==="warehouse")return;const f=r.find(g=>g.role==="lower"),h=f??r.find(g=>g.role==="ground");if(!h||(a>>7)%10>=8||!nO(e,t,Math.max(n,i)*.5+18,c))return;const d=f?f.zBottom+.25:h.zBottom+h.height+.25,{insetMeters:p}=h,m=A1(lO(l??[],p),a,c)??A1(uO(u??[],p),a,c)??fO(e,t,n,i,o,p,a);return cO(m.sx,m.sy,d,m.angleRad,a)}const w1={viaduct:!1,tunnel:!1};function ph(e,t,n){return n?.hasBorder?e<n.minX||e>n.maxX||t<n.minY||t>n.maxY:!1}function oQ(e,t){const n=e.points.length;if(n<2)return{startIndex:0,nextWaypointIndex:0,direction:1};if(e.closed){const s=e.points.findIndex(a=>ph(a.x,a.y,t)),r=Math.max(s,0);return{startIndex:r,nextWaypointIndex:(r+1)%n,direction:1}}const i=ph(e.points[0].x,e.points[0].y,t),o=ph(e.points[n-1].x,e.points[n-1].y,t);return!e.pairedTrackId&&!i&&o?{startIndex:n-1,nextWaypointIndex:n-2,direction:-1}:{startIndex:0,nextWaypointIndex:1,direction:1}}function dO(e,t){const n=[0],i=e.length,o=t?i:Math.max(0,i-1);let s=0;for(let r=0;r<o;r++){const a=e[r],c=e[(r+1)%i];s+=Math.hypot(c.x-a.x,c.y-a.y),n.push(s)}return{cumulative:n,totalLength:s}}function ME(e,t,n){const i=e.points.length,o=n===1?t-1:t;return e.closed?(o+i)%i:Math.max(0,Math.min(i-2,o))}function sQ(e,t,n){return e?.segmentStructures?e.segmentStructures[ME(e,t,n)]??w1:w1}function rQ(e,t,n,i,o,s){const r=e.points.length;if(r<2)return 0;const a=ME(e,o,s),c=e.points[a],l=e.points[(a+1)%r],u=l.x-c.x,f=l.y-c.y,h=u*u+f*f;if(h<1e-6)return t[a];const d=Math.max(0,Math.min(1,((n-c.x)*u+(i-c.y)*f)/h));return t[a]+d*Math.sqrt(h)}function aQ(e,t,n){if(e&&e.length>0){const i=e.find(s=>s.id===n),o=i&&i.points.length>=2?i:e[0];return o.points.length>=2?o:null}return t.length>=2?{id:"loop_main",points:[...t],closed:t.length>=4}:null}function pO(e,t,n){for(let i=0;i<t;i++)if(n<=e[i+1])return i;return t-1}function mO(e,t,n,i,o){const s=e.points.length;if(s===0)return{x:0,y:0,angle:0,inBounds:!1};if(s===1||n<=1e-6){const _=e.points[0];return{x:_.x,y:_.y,z:_.z,angle:0,inBounds:!0}}const r=e.closed||i>=0&&i<=n,a=e.closed?(i%n+n)%n:Math.max(0,Math.min(n,i)),c=pO(t,e.closed?s:s-1,a),l=e.points[c],u=e.points[(c+1)%s],f=Math.max(1e-6,t[c+1]-t[c]),h=(a-t[c])/f,d=u.x-l.x,p=u.y-l.y,m=Math.atan2(p,d),g=l.z!==void 0&&u.z!==void 0?l.z+(u.z-l.z)*h:l.z??u.z;return{x:l.x+d*h,y:l.y+p*h,z:g,angle:o===1?m:m+Math.PI,inBounds:r}}const Jp=3.2,gO=15;function vE(e){return Array.from({length:e},(t,n)=>(n-(e-1)*.5)*Jp)}function cQ(e){if(e.length===2)return[[e[0].edgeId,e[1].edgeId]];const t=e.flatMap((o,s)=>e.slice(s+1).map(r=>({a:o,b:r,dot:o.dir[0]*r.dir[0]+o.dir[1]*r.dir[1]}))).filter(o=>o.dot<0).map(o=>({...o,rank:o.a.trackCount===o.b.trackCount?o.dot-1:o.dot})).sort((o,s)=>o.rank-s.rank),n=new Set,i=[];for(const{a:o,b:s}of t)n.has(o.edgeId)||n.has(s.edgeId)||(n.add(o.edgeId).add(s.edgeId),i.push([o.edgeId,s.edgeId]));return i}function _O(e,t,n=t,i=t){const{cumulative:o,totalLength:s}=dO(e,!1),r=Math.min(gO,s/2),a=e.map((u,f)=>({...u,offset:t,at:o[f]})),c=(u,f,h)=>{if(Math.abs(f)>=Math.abs(t))return;u.offset=f;const{x:d,y:p,z:m}=mO({points:e,closed:!1},o,s,h,1);a.push({x:d,y:p,z:m,offset:t,at:h})},l=a[a.length-1];return c(a[0],n,r),c(l,i,s-r),a.sort((u,f)=>u.at-f.at)}function MO(e,t){const n=e.map(o=>[o.x,o.y]),i=t?Ae([n[n.length-1],...n,n[0]],1).slice(1,-1):Ae(n,1);return e.map(({x:o,y:s,z:r,offset:a},c)=>({x:o+(i[c][0]-o)*a,y:s+(i[c][1]-s)*a,z:r}))}function vO(e,t){const n=t?e.length-1:e.length;return[...e.slice(0,n).reverse(),...e.slice(n)]}function lQ(e,t,n){const i=Math.min(...t.map(r=>r.trackCount)),o=t.length,s=t.every(r=>!r.structure?.viaduct&&!r.structure?.tunnel);return Array.from({length:i},(r,a)=>{const c=t.map(p=>vE(p.trackCount)[Math.floor((p.trackCount-i)/2)+a]),l=[],u=t.flatMap((p,m)=>{const g=c[n?(m+o-1)%o:m-1],_=c[n?(m+1)%o:m+1],M=_O(p.points,c[m],g,_),x=p.structure??{viaduct:!1,tunnel:!1};return l.push(...M.slice(1).map(()=>x)),M.slice(m===0?0:1)});n&&u.pop();const f=MO(u,n);if(i===1)return{id:e,points:f,closed:n,...s?{}:{segmentStructures:l}};const h=`${e}#${a%2===0?a+2:a}`,d=a%2!==0;return{id:`${e}#${a+1}`,points:d?f.reverse():f,closed:n,pairedTrackId:h,...s?{}:{segmentStructures:d?vO(l,n):l}}})}const ao=.05,ns=.12,is=.15;function o0(e,t){const n=t.map(i=>[i[0],i[1]]);for(let i=1;i<n.length;i++){const o=n[i][0]-n[i-1][0],s=n[i][1]-n[i-1][1],r=e[i][0]-e[i-1][0],a=e[i][1]-e[i-1][1];o*r+s*a<0&&(n[i]=n[i-1])}return n}class Ws{data=[];tri(t,n,i,o){this.data.push(t[0],o[0],t[1],n[0],o[1],n[1],i[0],o[2],i[1])}ribbon(t,n,i,o,s){if(t.length<2)return;const r=o0(t,Ae(t,n)),a=o0(t,Ae(t,i));for(let c=0;c<t.length-1;c++){const l=s(r[c],c)+o,u=s(r[c+1],c+1)+o,f=s(a[c],c)+o,h=s(a[c+1],c+1)+o;this.tri(r[c],a[c],r[c+1],[l,f,u]),this.tri(a[c],a[c+1],r[c+1],[f,h,u])}}}function xO(){return{road:new Ws,sidewalk:new Ws,lines:new Ws,decals:new Ws,markings:{white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]},railSleepers:new Ws,railTracks:new Ws,viaductVerts:[],viaductBarriers:[],viaductPillars:[],viaductDecks:[],retainingWalls:[]}}function ci(e){return Qa[e]*Jp*.5+.4}function Qp(e){const t=new Map(e.map(i=>[i.join(),i])),n=[];for(const[i,o]of t)t.delete(i),n.push(xE([o],t));return n}function xE(e,t){const n=e.at(-1);if(!n)return[];const[i,o]=n,r=[[i+1,o],[i-1,o],[i,o+1],[i,o-1]].filter(a=>t.delete(a.join()));return[n,...xE([...e.slice(0,-1),...r],t)]}const SE=60,SO=80,yO=26,b1=20,EO=8,TO=24,AO=12,wO=4;function bO(e){const t=Object.entries(e??{}).filter(([,n])=>n==="station").map(([n])=>n.split(",").map(Number));return Qp(t).map(RO)}function RO(e){const[t,n]=[0,1].map(i=>e.reduce((o,s)=>o+s[i]+.5,0)/e.length);return{x:t*le,y:n*le}}function CO(e,t){let n=null;for(const i of e){const o=i.points,s=i.closed?o.length:o.length-1;for(let r=0;r<s;r++){const a=IO(o[r],o[(r+1)%o.length],t);a&&(!n||a.dist<n.dist)&&(n={...a,trackCount:i.trackCount??1})}}return n}function IO(e,t,n){const i=t.x-e.x,o=t.y-e.y,s=Math.hypot(i,o);if(s<1e-6)return null;const r=Math.max(0,Math.min(1,((n.x-e.x)*i+(n.y-e.y)*o)/(s*s))),a=e.x+i*r,c=e.y+o*r;return{x:a,y:c,dx:i/s,dy:o/s,dist:Math.hypot(n.x-a,n.y-c)}}function rl(e,t,n,i,o,s){const r=(Math.abs(n)*o+Math.abs(i)*s)/2,a=(Math.abs(i)*o+Math.abs(n)*s)/2;return{x:e-r,y:t-a,w:r*2,h:a*2}}function LO(e,t,n){const{x:i,y:o,dx:s,dy:r}=e,a=yO,c=Math.max(AO,e.trackCount*Jp);return{id:`station_${t+1}`,name:n.name??`駅${t+1}`,entry:rl(i-s*a,o-r*a,s,r,b1,c),stop:rl(i,o,s,r,EO,c),platform:rl(i,o,s,r,TO,c+wO),exit:rl(i+s*a,o+r*a,s,r,b1,c),...n.heading===void 0?{}:{heading:n.heading}}}function PO(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(const r of e.points)t=Math.min(t,r.x),n=Math.max(n,r.x),i=Math.min(i,r.y),o=Math.max(o,r.y);const s=(t+n)/2;return[{x:s,y:i},{x:s,y:o}]}function uQ(e,t){const n=t.length>0?t.map(s=>({site:s,paths:s.edgeId===void 0?e:e.filter(r=>r.edgeId===s.edgeId),maxDist:SE})):e.filter(s=>s.closed&&s.points.length>=3).flatMap(s=>PO(s).map(r=>({site:r,paths:[s],maxDist:1/0}))),i=[],o=[];for(const{site:s,paths:r,maxDist:a}of n){const c=CO(r,s);if(!c||c.dist>a)continue;const l=o.some(u=>Math.hypot(u.x-c.x,u.y-c.y)<SO);s.edgeId===void 0&&l||(o.push({x:c.x,y:c.y}),i.push(LO(c,i.length,s)))}return i}const Yn=4.5,DO="新駅";function yE(e,t){return e.kind!=="station"?[]:[{name:e.stationName??DO,form:e.stationForm??"elevated",edge:e,pts:t,halfWidth:ci(e.roadProfile)}]}function EE(e){if(!e.edges.some(n=>n.kind==="station"))return[];const t=An(e.nodes,e.edges);return e.edges.flatMap(n=>{const i=t.edges.get(n.id)?.centerline;return i?yE(n,i):[]})}function NO(e){return{pts:e.pts,halfWidth:e.halfWidth+Yn}}function OO(e,t,n){const i=Pe(e.pts);return n.some((o,s)=>{const r=[o.edge.from,o.edge.to].some(c=>c===e.edge.from||c===e.edge.to);if(s===t||o.name!==e.name||!r)return!1;const a=Pe(o.pts)-i;return a>0||a===0&&s<t})}function fQ(e){const t=EE(e),i=t.filter((s,r)=>!OO(s,r,t)).map(({name:s,edge:r,pts:a})=>{const{point:c,tangent:l}=De(a,Pe(a)/2);return{x:c[0],y:c[1],edgeId:r.id,name:s,heading:Math.atan2(l[1],l[0])}}),o=bO(e.tileRoles).filter(({x:s,y:r})=>t.every(a=>as([s,r],a.pts)>SE));return[...i,...o]}const TE=1,UO=1;function AE(e,t,n){const i=[t.x,t.y],o=[n.x,n.y],s=e.controlPoints??[];return e.geometryType==="spline"&&s.length>0?My(i,s,o):[i,...s.map(a=>[a[0],a[1]]),o].map((a,c)=>({p:a,param:c}))}function FO(e,t){return cs(e.kind)!==cs(t.kind)||e.elevationMode!==t.elevationMode?!1:e.elevationMode==="custom"?Math.abs((e.customHeightMeters??0)-(t.customHeightMeters??0))<.5:!0}function BO(e,t){const n=new Map(e.map(o=>[o.id,o])),i=[];for(const o of t){const s=n.get(o.from),r=n.get(o.to);if(!s||!r||o.from===o.to)continue;const a=AE(o,s,r);i.push({e:o,a:s,b:r,pts:a,box:Qe(a.map(c=>c.p))})}return i}function kO(e,t,n,i){return n&&!n.has(e.e.id)&&!n.has(t.e.id)||(i?!i(e.e,t.e):!FO(e.e,t.e))?!1:_P(e.box,t.box)}function HO(e,t,n,i){const o=t[0]*i[1]-t[1]*i[0];if(Math.abs(o)<1e-9)return null;const s=((n[0]-e[0])*i[1]-(n[1]-e[1])*i[0])/o,r=((n[0]-e[0])*t[1]-(n[1]-e[1])*t[0])/o;return s<0||s>1||r<0||r>1?null:{t:s,u:r}}function zO(e,t){const n=[e.a,e.b,t.a,t.b],i=[];for(let o=0;o<e.pts.length-1;o++){const s=e.pts[o].p,r=[e.pts[o+1].p[0]-s[0],e.pts[o+1].p[1]-s[1]];for(let a=0;a<t.pts.length-1;a++){const c=t.pts[a].p,l=HO(s,r,c,[t.pts[a+1].p[0]-c[0],t.pts[a+1].p[1]-c[1]]);if(!l)continue;const u=[s[0]+r[0]*l.t,s[1]+r[1]*l.t],f=n.some(d=>Math.hypot(d.x-u[0],d.y-u[1])<TE),h=i.some(d=>Math.hypot(d.point[0]-u[0],d.point[1]-u[1])<UO);f||h||i.push({edgeA:e.e.id,edgeB:t.e.id,point:u,paramA:e.pts[o].param+(e.pts[o+1].param-e.pts[o].param)*l.t,paramB:t.pts[a].param+(t.pts[a+1].param-t.pts[a].param)*l.u})}}return i}function GO(e,t,n={}){const i=n.edgeIds?new Set(n.edgeIds):null;return wE(e,t,i,n.pairFilter).map(o=>o.crossing)}function wE(e,t,n,i){const o=BO(e,t);return o.flatMap((s,r)=>o.slice(r+1).filter(a=>kO(s,a,n,i)).flatMap(a=>zO(s,a).map(c=>({A:s,B:a,crossing:c}))))}function iu(e,t,n){if(n&&!t.has(e))return e;const i=n?`${e}_`:e;let o=1;for(const s of t){if(!t.has(`${i}${o}`))break;o++}return`${i}${o}`}function bE(e,t,n,i,o,s){if(e.geometryType==="spline"&&e.controlPoints.length===1){const[a,c]=e.controlPoints[0],l=[t.x+(a-t.x)*i,t.y+(c-t.y)*i],u=[a+(n.x-a)*i,c+(n.y-c)*i];return[{...e,to:o.id,controlPoints:[l]},{...e,id:s,from:o.id,controlPoints:[u]}]}const r=e.geometryType==="spline"?Math.round(i):Math.floor(i);return[{...e,to:o.id,controlPoints:e.controlPoints.slice(0,r).map(a=>[a[0],a[1]])},{...e,id:s,from:o.id,controlPoints:e.controlPoints.slice(r).map(a=>[a[0],a[1]])}]}function RE(e,t,n,i){const o=e.controlPoints.length,s=e.geometryType==="spline"?Math.max(1,o):o+1;return t.z+(n.z-t.z)*i/s}function WO(e,t){const{A:n,B:i,crossing:o}=t,s={id:iu(`${n.e.id}_x_${i.e.id}`,ou(e.nodes),!0),x:o.point[0],y:o.point[1],z:RE(n.e,n.a,n.b,o.paramA)};return e.nodes.push(s),R1(e,n,o.paramA,s),R1(e,i,o.paramB,s),s.id}function ou(e){return new Set(e.map(t=>t.id))}function R1(e,t,n,i){const{e:o,a:s,b:r}=t,a=iu(`${o.id}_p`,ou(e.edges),!1);e.edges.splice(e.edges.indexOf(o),1,...bE(o,s,r,n,i,a)),e.only?.has(o.id)&&e.only.add(a)}function C1(e){return wE(e.nodes,e.edges,e.only)}function hQ(e,t={}){const n={nodes:[...e.nodes],edges:[...e.edges],only:t.edgeIds?new Set(t.edgeIds):null},i=[];let o=C1(n);for(const s of[...o,...o]){if(o.length===0)break;i.push(WO(n,o[0])),o=C1(n)}return{nodes:n.nodes,edges:n.edges,insertedNodeIds:i}}function VO(e,t,n,i){const o=AE(e,t,n);let s={point:o[0].p,param:o[0].param,distance:1/0};for(let r=1;r<o.length;r++){const a=o[r-1],c=o[r],l=xs(i[0],i[1],a.p[0],a.p[1],c.p[0],c.p[1],1e-9),u=En(a.p,c.p,l),f=Math.hypot(i[0]-u[0],i[1]-u[1]);f<s.distance&&(s={point:u,param:a.param+(c.param-a.param)*l,distance:f})}return s}function dQ(e,t,n,i){const o=e.edges.find(h=>h.id===t),s=o&&e.nodes.find(h=>h.id===o.from),r=o&&e.nodes.find(h=>h.id===o.to);if(!o||!s||!r)return null;const a=VO(o,s,r,n);if([s,r].some(h=>Math.hypot(h.x-a.point[0],h.y-a.point[1])<=TE))return null;const l={id:iu(i,ou(e.nodes),!0),x:a.point[0],y:a.point[1],z:RE(o,s,r,a.param)},u=iu(`${o.id}_p`,ou(e.edges),!1),f=[...e.edges];return f.splice(f.indexOf(o),1,...bE(o,s,r,a.param,l,u)),{nodes:[...e.nodes,l],edges:f,nodeId:l.id}}const I1=10,XO=60,s0=10,YO=10,$O=20,ZO=80,L1={rail:0,river:1,road:2,sidewalk:3};function nc(e){if(typeof e!="number"||!Number.isFinite(e))return I1;const t=Math.round(e/s0)*s0;return Math.max(I1,Math.min(XO,t))}function KO(e,t){return e.elevationMode==="viaduct"&&t.elevationMode==="viaduct"&&cs(e.kind)!==cs(t.kind)&&Math.abs(nc(e.viaductHeightMeters)-nc(t.viaductHeightMeters))<s0}function qO(e,t){const n=new Map(t.map(s=>[s.id,s])),i=GO(e,t,{pairFilter:KO}),o=new Map;for(const s of i){const r=n.get(s.edgeA),a=n.get(s.edgeB);if(!r||!a)continue;const c=L1[cs(r.kind)]>L1[cs(a.kind)]?r.id:a.id,l=o.get(c);l?l.push({point:s.point}):o.set(c,[{point:s.point}])}return o}function JO(e,t){if(!e||e.length===0)return 0;let n=0;for(const i of e){const o=Math.hypot(t[0]-i.point[0],t[1]-i.point[1]),s=Math.max(0,Math.min(1,1-(o-$O)/ZO)),r=YO*s;r>n&&(n=r)}return n}const jp=10;function QO(e,t){if(e.elevationMode==="viaduct")return"viaduct";if(e.elevationMode==="ramp")return"ramp";if(e.elevationMode==="custom"){const n=(e.customHeightMeters??0)-t;return n<=-2?"tunnel":n>=2?"cliff":"ground"}return"ground"}const jO=.15;function go(e,t,n,i){return e.surface?e.surface.heightAt(t,n):i}function CE(e,t,n,i){return e.riverBedAt?.(t,n)??go(e,t,n,i)}function r0(e,t){let n=0;for(const i of e??[])i.id!==t&&i.elevationMode==="viaduct"&&(n=Math.max(n,nc(i.viaductHeightMeters)));return n}function IE(e,t){const n=r0(t.get(e.from),e.id),i=r0(t.get(e.to),e.id);return n===0&&i===0?[0,jp]:[n,i]}function rf(e,t,n,i,o=0,s=[0,jp],r){if(e.elevationMode==="viaduct")return go(t,n[0],n[1],i)+nc(e.viaductHeightMeters)+JO(r,n);if(e.elevationMode==="ramp"){const a=s[0]+(s[1]-s[0])*Math.max(0,Math.min(1,o));return go(t,n[0],n[1],i)+a}return e.elevationMode==="custom"?e.customHeightMeters??i:go(t,n[0],n[1],i)}function zr(e){return e.some(t=>t.elevationMode==="viaduct")&&e.every(t=>t.elevationMode==="viaduct"||t.elevationMode==="ramp")}function af(e){return e.length>0&&e.every(t=>t.elevationMode==="custom")}function LE(e,t,n,i){if(zr(e)){const o=Math.max(jp,r0(e));return go(t,n[0],n[1],i)+o}return af(e)?e.reduce((o,s)=>o+(s.customHeightMeters??i),0)/e.length:go(t,n[0],n[1],i)}function tm(e,t,n){const i=go(e,t[0],t[1],n);return e.surface?Math.max(i,e.surface.meshHeightAt(t[0],t[1])):i}const tU=6.5;function eU(e,t,n,i){const o=[],s=r=>{o.push({x:r[0],y:r[1],z:tm(i,r,t.z)})};s([t.x,t.y]);for(const r of e.arms){const a=n.get(r.edgeId);if(!a||a.elevationMode!=="ground")continue;const c=Vn[a.roadProfile]*.5,l=c+Re[a.sidewalkLeft],u=c+Re[a.sidewalkRight],f=-Math.sin(r.angle),h=Math.cos(r.angle);s(r.mouth),s([r.mouth[0]+f*l,r.mouth[1]+h*l]),s([r.mouth[0]-f*u,r.mouth[1]-h*u])}for(const r of e.carriageway)s(r),s([(r[0]+t.x)*.5,(r[1]+t.y)*.5]);for(const r of e.sidewalkCorners)for(const a of r.outer)s(a);return o}function nU(e,t){const n=p=>e.reduce((m,g)=>m+p(g),0)/e.length,[i,o]=[n(p=>p.x),n(p=>p.y)],s=n(p=>(p.x-i)**2),r=n(p=>(p.y-o)**2),a=n(p=>(p.x-i)*p.y),c=n(p=>(p.x-i)*p.z),l=n(p=>(p.y-o)*p.z),u=s*r-a*a;if(u<1e-6)return()=>t;const f=(c*r-l*a)/u,h=(l*s-c*a)/u,d=Math.max(...e.map(p=>p.z-f*(p.x-i)-h*(p.y-o)));return p=>d+f*(p[0]-i)+h*(p[1]-o)}function iU(e,t,n,i){if(e.carriageway.length<3||!t||em(e))return null;const o=e.arms.map(l=>n.get(l.edgeId)).filter(l=>!!l);if(zr(o)||af(o))return null;const s=eU(e,t,n,i),r=s.map(l=>l.z),a=Math.max(...r);return{zAt:a-Math.min(...r)<=tU?()=>a:nU(s,a)}}function oU(e,t,n,i){const o=new Map;for(const[s,r]of e.nodes){const a=iU(r,t.get(s),n,i);a!==null&&o.set(s,a)}return o}function P1(e,t,n,i,o){if(!(e.elevationMode!=="ground"||!i.surface))return o.get(t)?.zAt(n)}function sU(e,t){const n=Math.abs(e.angle-t.angle)%(Math.PI*2);return n>Math.PI?Math.PI*2-n:n}function em(e){return e.kind==="pedestrian_crossing"&&sU(e.arms[0],e.arms[1])>=Math.PI-xy}function rU(e,t,n,i){const{angle:o}=e.arms[0],[s,r]=[Math.cos(o),Math.sin(o)],a=(i[0]-t.x)*s+(i[1]-t.y)*r,c=Math.max(...e.arms.map(l=>l.halfWidth+Math.max(l.sidewalkPlus,l.sidewalkMinus)));return Math.max(...[-1,-.5,0,.5,1].map(l=>{const u=c*l,f=[t.x+s*a-r*u,t.y+r*a+s*u];return tm(n,f,t.z)}))}function aU(e,t,n,i,o){return o?o.zAt:!(zr(n)||af(n))&&i.surface&&em(e)?r=>rU(e,t,i,r):r=>LE(n,i,r,t.z)}const cU=6,lU=8,uU=16;function PE(e){const t=[0];for(let n=1;n<e.length;n++)t.push(t[n-1]+Math.hypot(e[n][0]-e[n-1][0],e[n][1]-e[n-1][1]));return t}function fU(e,t,n,i){const o=[De(e,n).point];for(let s=1;s<e.length-1;s++)t[s]>n+.05&&t[s]<i-.05&&o.push(e[s]);return o.push(De(e,i).point),o}function DE(e,t){let n=1/0,i=0,o=0;for(let s=0;s<e.length-1;s++){const r=e[s],a=e[s+1],c=xs(t[0],t[1],r[0],r[1],a[0],a[1],1e-8),l=r[0]+(a[0]-r[0])*c-t[0],u=r[1]+(a[1]-r[1])*c-t[1],f=l*l+u*u;f<n&&(n=f,i=s,o=c)}return{idx:i,t:o,point:En(e[i],e[i+1],o)}}function a0(e,t){return e[t.idx]+(e[t.idx+1]-e[t.idx])*t.t}function cf(e,t,n){return a0(t,DE(e,n))}function NE(e){return Math.min(uU,e[e.length-1]*.5)}function D1(e,t,n,i){if(i===void 0)return e;const o=yn(0,n,t);return Math.max(e,i*(1-o)+e*o)}function hU(e){if($n(e)){const n=ci(e.roadProfile);return{left:n,right:n}}const t=Vn[e.roadProfile]*.5;return{left:t+Re[e.sidewalkLeft],right:t+Re[e.sidewalkRight]}}function N1(e,t,n){return n?e/Math.max(.5,t):e}function dU(e,t,n,i,o,s){const[r,a]=[e[n],e[n+1]],c=Math.min(lU,Math.max(2,Math.ceil(Math.hypot(a[0]-r[0],a[1]-r[1])/2)));for(let l=1;l<c;l++){const u=l/c,f=[r[0]+(a[0]-r[0])*u,r[1]+(a[1]-r[1])*u],h=t[n]+(t[n+1]-t[n])*u,d=Math.max(0,OE(i,f,[r,a],o,t[n])-h);s[0]||(t[n]+=N1(d,1-u,s[1])),s[1]||(t[n+1]+=N1(d,u,s[0]))}}function OE(e,t,n,i,o){const[s,r]=n,a=r[0]-s[0],c=r[1]-s[1],l=Math.hypot(a,c)||1,u=[0,-i.right,-i.right*.5,i.left*.5,i.left].map(f=>tm(e,[t[0]-c/l*f,t[1]+a/l*f],o));return Math.max(...u)}function UE(e,t,n,i,o){return e.elevationMode==="ramp"?o>1e-6?n/o:0:Math.min(1,(t.trimStart+n)/i)}function pU(e,t,n,i,o,s,r,a,c){const[l,u]=t,f=Pe(n.centerline)||1,h=o[o.length-1],d=IE(e,r),p=i.length-1,m=o.map(A=>UE(e,n,A,f,h)),g=m.map(A=>l.z+(u.z-l.z)*A);if(e.elevationMode!=="ground"||!s.surface)return i.map((A,w)=>rf(e,s,A,g[w],m[w],d,c));const _=NE(o),M=P1(e,e.from,i[0],s,a),x=P1(e,e.to,i[p],s,a),v=hU(e),b=i.map((A,w)=>{const C=[i[Math.max(0,w-1)],i[Math.min(p,w+1)]],y=OE(s,A,C,v,g[w]);return D1(D1(y,o[w],_,M),h-o[w],_,x)});for(let A=0;A<p;A++){const w=[A===0&&M!==void 0,A+1===p&&x!==void 0];dU(i,b,A,s,v,w)}return b}function FE(e,t,n,i,o,s){const r=NE(n),a=[t,n[n.length-1]-t];return s.reduce((c,l,u)=>l?c+(1-yn(0,r,a[u]))*(l.zAt(i)-l.zAt(o)):c,e)}function mU(e,t,n,i,o){return(s,r)=>FE(n[r],t[r],t,s,e[r],[i,o])}function gU(e,t,n,i,o,s,r){const a=Br(n.base,cU),c=PE(a),l=pU(e,t,n,a,c,i,o,s,r);if(e.elevationMode!=="ground")return{pts:a,cum:c,centerZs:l};const u=i.surface?[s.get(e.from),s.get(e.to)]:[void 0,void 0];return{pts:a,cum:c,centerZs:l,surfaceAt:h=>{const d=DE(a,h),p=a0(c,d);return FE(a0(l,d),p,c,h,d.point,u)}}}const _U=.03;function mh(e,t,n,i,o,s,r){Math.max(Math.abs(i-s),Math.abs(o-r))>=_U&&e.push({x0:t[0],y0:t[1],x1:n[0],y1:n[1],zBottom:Math.min(i,s),zTop:Math.max(i,s),zBottom1:Math.min(o,r),zTop1:Math.max(o,r),batterX:0,batterY:0,noRail:!0})}function BE(e,t,n,i,o,s){const r=t.meshHeightAt(n[0],n[1]),a=t.meshHeightAt(i[0],i[1]),c=o-r,l=s-a;if(c*l<0){const u=Math.abs(c)/(Math.abs(c)+Math.abs(l)),f=En(n,i,u),h=o+(s-o)*u;mh(e,n,f,o,h,r,h),mh(e,f,i,h,s,h,a);return}mh(e,n,i,o,s,r,a)}function kE(e,t,n,i,o,s){const r=o0(n,Ae(n,o));for(let a=0;a<r.length-1;a++)BE(e,t,r[a],r[a+1],i[a]+s,i[a+1]+s)}function MU(e,t,n,i){for(const o of e.sidewalkCorners)for(let s=0;s<o.outer.length-1;s++){const r=o.outer[s],a=o.outer[s+1];BE(i.retainingWalls,t,r,a,n.zAt(r)+ns,n.zAt(a)+ns)}}const ic=2.2,xo=12,Gi=3.5,c0=.15,HE=2,zE=1.2,gh=[3.2,0,-3.2],vU=15911244,xU=12106944,O1=.18,U1=6,SU=.18,yU=.95,GE=2.3,su=.4,ru=.3,F1=.1,lf=.4,EU=.45,TU=.8,AU=120,B1=22,k1=60,wU=1.5,bU=8*Math.PI/180;function RU(e){return Qa[e]>=4}function CU(e){return e==="forward"?[1]:e==="backward"?[-1]:[1,-1]}function IU(e,t,n){if(!e)return!0;const i=xo*.5,o=t===1?i+Gi:i,s=t===1?i:i+Gi,r=n-o,a=6;let c=0,l=De(e,r).tangent;for(let u=1;u<=a;u++){const f=De(e,r+(o+s)*u/a).tangent;c+=Math.acos(Math.max(-1,Math.min(1,l[0]*f[0]+l[1]*f[1]))),l=f}return c<=bU}function LU(e,t,n,i,o,s,r){if(o<wU)return;const a=xo*.5,c=B1+(t===1?a+Gi:a),l=i-B1-(t===1?a:a+Gi),u=t===-1&&l-c>=k1?k1:0,f=-t*n,h=-t*(n-ic*.5);for(const d of Xn(c+u,l,AU))IU(s,t,d)&&r.push({edgeId:e,dir:t,zoneCenterS:d,poleS:d+t*(a-TU),bayCenterOffset:h,curbOffset:f,sidewalkWidth:o})}function WE(e,t,n,i,o,s,r){if(!RU(t))return[];const a=Tn(t),c=[];for(const l of CU(o)){const u=l===1?s[1]:s[0];LU(e,l,a,n,u,r,c)}return c}function H1(e,t){const n=An(e.nodes,e.edges),i=[];for(const o of e.edges){if(!PU(o))continue;const s=n.edges.get(o.id)?.base;if(!s)continue;const r=Pe(s),a=WE(o.id,o.roadProfile,r,!0,o.onewayDirection,[Re[o.sidewalkLeft],Re[o.sidewalkRight]],s);for(const c of a){const{point:l,tangent:u}=De(s,c.poleS),f=-u[1],h=u[0],d=-c.dir*(Tn(o.roadProfile)+EU),p=l[0]+f*d,m=l[1]+h*d,g=Math.atan2(h*c.dir,f*c.dir),_=De(s,c.zoneCenterS),M=-_.tangent[1],x=_.tangent[0],v=_.point[0]+M*c.bayCenterOffset,b=_.point[1]+x*c.bayCenterOffset,A=Math.atan2(_.tangent[1]*c.dir,_.tangent[0]*c.dir);i.push({...c,poleX:p,poleY:m,poleZ:t(p,m),poleAngle:g,bayCenterX:v,bayCenterY:b,headingRad:A})}}return i}function PU(e){return e.kind==="road"&&e.elevationMode==="ground"}function tr(e,t,n,i){return[[e,t],[n,t],[n,i],[e,i]]}function gn(e,t,n,i,o,s){const r=zE/120,a=HE/200;return tr(e+(n-60)*r,t+(i-100)*a,e+(o-60)*r,t+(s-100)*a)}function Zo(e,t,n){const i=zE/120,o=HE/200;return n.map(([s,r])=>[e+(s-60)*i,t+(r-100)*o])}function DU(e,t){return[Zo(e,t,[[10,20],[28,20],[50,155],[34,155]]),Zo(e,t,[[92,20],[110,20],[84,155],[68,155]]),Zo(e,t,[[88,165],[98,165],[92,195],[82,195]]),Zo(e,t,[[104,165],[114,165],[108,195],[98,195]])]}function NU(e,t){return[gn(e,t,16,155,102,185),Zo(e,t,[[14,25],[36,25],[102,160],[82,160]]),Zo(e,t,[[92,20],[110,20],[74,98],[56,98]])]}function OU(e,t){return[Zo(e,t,[[6,115],[20,115],[36,192],[22,192]]),gn(e,t,16,14,30,130),gn(e,t,66,174,80,196),gn(e,t,38,158,110,178),gn(e,t,46,136,102,150),gn(e,t,46,108,102,122),gn(e,t,46,118,60,140),gn(e,t,88,118,102,140),gn(e,t,38,86,110,102),gn(e,t,38,70,52,92),gn(e,t,96,70,110,92),gn(e,t,42,54,106,72),gn(e,t,68,14,82,62),gn(e,t,52,14,82,30)]}function Bo(e,t,n,i){const o=[];for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length],c=t*r[0]+n*r[1]-i,l=t*a[0]+n*a[1]-i;if(c>=-1e-9&&o.push(r),c>=-1e-9!=l>=-1e-9){const u=c/(c-l);o.push([r[0]+(a[0]-r[0])*u,r[1]+(a[1]-r[1])*u])}}return o}function UU(){const e=ic*.5,t=-xo*.5-Gi,n=-xo*.5,i=[],o=ic,s=Gi,r=Math.hypot(o,s),a=-s/r*c0,c=o/r*c0;let l=[[-e,t],[e,n],[e+a,n+c],[-e+a,t+c]];l=Bo(l,1,0,-e),l=Bo(l,-1,0,-e),l=Bo(l,0,1,t),l=Bo(l,0,-1,-n),i.push(l);const u=Math.SQRT1_2,f=-e-n,h=-e-t,d=SU*.5/u,p=yU;for(const m of Xn(f+p*.6,h,p)){let g=tr(-e,t,e,n);g=Bo(g,-s,o,-17.05),g=Bo(g,1,-1,m-d),g=Bo(g,-1,1,-(m+d)),i.push(g)}return i}function FU(){const e=ic*.5,t=xo*.5,n=c0;return[tr(e-n,-t,e,t),tr(-e,t-n,e,t),tr(-e,-t-Gi,-e+n,t),tr(-e,-t,e,-t+n),...UU(),...DU(0,gh[0]),...NU(0,gh[1]),...OU(0,gh[2])]}function BU(e){return{kind:"bus_stop",s:e.zoneCenterS,offset:e.bayCenterOffset,dir:e.dir,polys:FU()}}const z1=2.5,G1=1;function kU(e,t,n,i){if(e.dir!==i.dir||Math.abs(e.offset-i.bayCenterOffset)>ic+1.5)return!1;const o=xo*.5,s=i.zoneCenterS-(i.dir===1?o+Gi:o),r=i.zoneCenterS+(i.dir===1?o:o+Gi);return n>=s&&t<=r}function HU(e,t){if(e.kind!=="diamond")return!1;const n=e.s-z1-G1,i=e.s+z1+G1;return t.some(o=>kU(e,n,i,o))}function zU(e){const t=Si(vU),n=Si(xU),i=xo*.5,o=e.zoneCenterS-i,s=xo/U1,r=e.dir===1?e.curbOffset:e.curbOffset-O1,a=e.dir===1?e.curbOffset+O1:e.curbOffset,c=[];for(let l=0;l<U1;l++){const u=l%2===0?t:n;c.push({kind:"bus_stop_curb",s0:o+l*s,s1:o+(l+1)*s,o0:r,o1:a,color0:u,color1:u})}return c}function nm(e,t,n){if(t.kind!=="junction"||e.override==="roundabout"||e.hasTrafficLight===!1)return!1;const i=t.arms.map(o=>n.get(o.edgeId)).filter(o=>!!o&&o.kind==="road");return i.length<3?!1:i.every(o=>o.elevationMode!=="viaduct"&&o.elevationMode!=="ramp")}function GU(e,t){const n=An(e,t),i=new Map(t.map(s=>[s.id,s])),o=[];for(let s=0;s<e.length;s++){const r=e[s],a=n.nodes.get(r.id);if(!a||!nm(r,a,i))continue;const c=a.arms.reduce((u,f)=>Math.max(u,Math.hypot(f.mouth[0]-r.x,f.mouth[1]-r.y)),8),l=r.override==="scramble";o.push({nodeId:r.id,x:r.x,y:r.y,radius:Math.max(l?22:14,Math.ceil(c+6)),phaseOffsetSec:s%2*6,isScramble:l})}return o}const au=2,l0=3.2,WU=8,VU=au+l0,Na=3,XU=3,YU=6,VE=6e3;function $U(e,t,n,i,o){const s=Ae(t,n),r=PE(s),a=Math.min(VE,r[r.length-1]);for(let c=0;c+.05<a;c+=YU)e.ribbon(fU(s,r,c,Math.min(a,c+XU)),-i,i,is,o)}function _h(e,t,n,i,o,s){for(const r of t)e.lines.ribbon(r,i-o,i+o,is,s);n&&$U(e.lines,n,i,o,s)}function ZU(e,t,n,i,o,s){if(e.roadProfile==="R1_1L"||n-i[0]-i[1]<1)return;const r=Bp(e.roadProfile),a=KU(t,n,i),c=i[0]>0?i[0]+Na:0,l=i[1]>0?i[1]+Na:0,u=n-c-l>=1?Sr(t,c,l):null;if(!Hr.has(e.roadProfile))if(r.length===1){const f=Sr(t,i[0],i[1]);s.lines.ribbon(f,-.1,.1,is,o)}else _h(s,a,u,0,.1,o);for(const f of r)_h(s,a,u,f,.08,o),_h(s,a,u,-f,.08,o)}function KU(e,t,n){const i=[];if(n[0]>0){const o=Math.min(t-n[1],n[0]+Na);i.push(Sr(e,n[0],t-o))}if(n[1]>0){const o=Math.max(n[0]+Na,t-n[1]-Na);t-n[1]-o>=.5&&i.push(Sr(e,o,n[1]))}return i}function W1(e,t,n,i){return{hasStopLine:n>0,stopLineFromMouth:n,crosswalkFromMouth:au,signalized:e?nm(t,e,i):!1,isJunction:e?.kind==="junction"}}function qU(e,t,n,i,o){if($n(e)||e.elevationMode!=="ground")return;const s=Math.min(VE,Pe(t));if(s<1)return;const r=[Re[e.sidewalkLeft],Re[e.sidewalkRight]],a=F5({edgeId:e.id,profile:e.roadProfile,length:s,onewayDirection:e.onewayDirection,medianStyle:e.medianStyle,ground:!0,sidewalkWidths:r,ends:i}),c=WE(e.id,e.roadProfile,s,!0,e.onewayDirection,r,t);a.shapes=a.shapes.filter(l=>!HU(l,c));for(const l of c)a.shapes.push(BU(l)),a.strips.push(...zU(l));G5(a,t,l=>cf(t,n,l),void 0,o)}function im(e,t){return t.override==="no_crosswalk"?!1:e.kind==="junction"||e.kind==="pedestrian_crossing"}function V1(e,t,n){return!e||!im(e,t)||zr(n.get(t.id)??[])?0:VU}function XE(e,t){const n=De(e.outward,t);return{p:n.point,angle:Math.atan2(n.tangent[1],n.tangent[0]),n:[-n.tangent[1],n.tangent[0]]}}function X1(e,t,n,i,o){const s=XE(e,t);if(i?.roadProfile==="R1_1L")return(i.onewayDirection==="backward"?i.to:i.from)===n?null:{kind:"stop_line",x:s.p[0],y:s.p[1],z:o(s.p),angle:s.angle,width:e.halfWidth*1.5};const r=e.halfWidth*.48,a=[s.p[0]+s.n[0]*r,s.p[1]+s.n[1]*r];return{kind:"stop_line",x:a[0],y:a[1],z:o(a),angle:s.angle,width:e.halfWidth*.85}}function Y1(e,t,n){const i=t.get(e);return i?i.surfaceAt??(o=>cf(i.pts,i.centerZs,o)):n}function JU(e,t,n,i,o,s){if(!im(e,t))return[];const r=e.arms.filter(a=>Pe(n.get(a.edgeId)?.base??[])>=WU);if(em(e)){if(r.length<e.arms.length)return[];const a=Math.max(...e.arms.map(h=>h.halfWidth)),c=[t.x,t.y],l=o(c),u=[];for(const h of e.arms){const d=Y1(h.edgeId,s,o),p=X1(h,l0,t.id,i.get(h.edgeId),d);p&&u.push({decal:p,surfaceAt:d})}const f=h=>Math.max(o(h),l);return[{decal:{kind:"crosswalk",x:t.x,y:t.y,z:l,angle:e.arms[0].angle,width:a*1.9},surfaceAt:f},...u]}return r.flatMap(a=>{const c=Y1(a.edgeId,s,o),l=[];if(i.get(a.edgeId)?.elevationMode!=="ramp"){const f=XE(a,a.trim+au);l.push({decal:{kind:"crosswalk",x:f.p[0],y:f.p[1],z:c(f.p),angle:f.angle,width:a.halfWidth*1.9},surfaceAt:c})}const u=X1(a,a.trim+au+l0,t.id,i.get(a.edgeId),c);return u&&l.push({decal:u,surfaceAt:c}),l})}function QU(e,t,n){const i=n([t.x,t.y]),s=e.arms.reduce((r,a)=>Math.max(r,Math.hypot(a.mouth[0]-t.x,a.mouth[1]-t.y)),8)*1.35;return[Math.PI/4,-Math.PI/4].map(r=>({decal:{kind:"scramble_crosswalk",x:t.x,y:t.y,z:i,angle:e.arms[0].angle+r,width:s},surfaceAt:n}))}function jU(e,t,n,i,o,s,r,a,c){const l=t.override==="scramble"&&!r?QU(e,t,o):[],u=a?[]:JU(e,t,n,i,o,s),f=[...l,...u];for(const{decal:h,surfaceAt:d}of f)YD([h],c,void 0,d);return f.map(h=>h.decal)}const tF=.5,eF=.01,nF=10;function YE(e,t){const n=t.pts.length-2;for(let i=0;i<=n;i++){const[o,s]=[t.pts[i],t.pts[i+1]],[r,a]=[s[0]-o[0],s[1]-o[1]],c=((e[0]-o[0])*r+(e[1]-o[1])*a)/(r*r+a*a);if(c<0||i===n&&c>1)continue;const l=Math.min(1,c);if(Math.hypot(e[0]-o[0]-r*l,e[1]-o[1]-a*l)<t.halfWidth-eF)return!0}return!1}function om(e,t,n){const i=a=>{const c=[e[0]+(t[0]-e[0])*a,e[1]+(t[1]-e[1])*a];return!n.some(l=>YE(c,l))},o=Math.max(1,Math.ceil(Math.hypot(t[0]-e[0],t[1]-e[1])/tF)),s=[];let r=i(0)?0:null;for(let a=1;a<=o;a++){const c=r!==null;if(i(a/o)===c)continue;const l=iF((a-1)/o,a/o,u=>i(u)===c);r!==null&&s.push([r,l]),r=c?null:l}return r!==null&&s.push([r,1]),s}function iF(e,t,n){let[i,o]=[e,t];for(let s=0;s<nF;s++){const r=(i+o)/2;n(r)?i=r:o=r}return(i+o)/2}const qe=.8,fs=.35,cr=1,Mh=28,oF=6,$1=.7;function Z1(e,t,n,i){e.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2])}function rn(e,t,n,i,o){Z1(e,t,n,i),Z1(e,t,i,o)}function er(e,t,n,i,o,s,r){const a=i*.5,c=o*.5,l=t-a,u=t+a,f=n-c,h=n+c;rn(e,[l,s,f],[u,s,f],[u,r,f],[l,r,f]),rn(e,[u,s,h],[l,s,h],[l,r,h],[u,r,h]),rn(e,[l,s,h],[l,s,f],[l,r,f],[l,r,h]),rn(e,[u,s,f],[u,s,h],[u,r,h],[u,r,f]),rn(e,[l,r,f],[u,r,f],[u,r,h],[l,r,h])}function sm(e,t,n,i,o,s,r=s){const a=n[0]-t[0],c=n[1]-t[1],l=Math.hypot(a,c);if(l<1e-4)return;const u=-c/l*i,f=a/l*i,h=[t[0]+u,t[1]+f],d=[n[0]+u,n[1]+f],p=[t[0]-u,t[1]-f],m=[n[0]-u,n[1]-f];rn(e,[h[0],o,h[1]],[d[0],o,d[1]],[d[0],r,d[1]],[h[0],s,h[1]]),rn(e,[m[0],o,m[1]],[p[0],o,p[1]],[p[0],s,p[1]],[m[0],r,m[1]]),rn(e,[h[0],s,h[1]],[d[0],r,d[1]],[m[0],r,m[1]],[p[0],s,p[1]]),rn(e,[p[0],o,p[1]],[m[0],o,m[1]],[d[0],o,d[1]],[h[0],o,h[1]])}function sF(e,t,n){return[t(e[n],n),t(e[n+1],n+1)]}function rF(e,t,n,i,o,s,r=[]){if(e.length<2)return;const a=Ae(e,t),c=Ae(e,t+fs),l=Ae(e,-t),u=Ae(e,-(t+fs));s?.push({left:c.map((f,h)=>[f[0],f[1],n(e[h],h)]),right:u.map((f,h)=>[f[0],f[1],n(e[h],h)])});for(let f=0;f<e.length-1;f++){const[h,d]=sF(e,n,f);$E(c.slice(f,f+2),u.slice(f,f+2),[h,d],i);const p=[h,d];u0([a[f],a[f+1]],[c[f],c[f+1]],p,r,!1,i,o),u0([l[f],l[f+1]],[u[f],u[f+1]],p,r,!0,i,o)}}function $E(e,t,n,i){for(let o=0;o<e.length-1;o++){const[s,r]=[n[o]-qe,n[o+1]-qe];rn(i,[e[o][0],s,e[o][1]],[t[o][0],s,t[o][1]],[t[o+1][0],r,t[o+1][1]],[e[o+1][0],r,e[o+1][1]])}}function u0(e,t,n,i,o,s,r){for(const a of om(e[0],e[1],i)){const[c,l]=a.map(v=>En(e[0],e[1],v)),[u,f]=a.map(v=>En(t[0],t[1],v)),[h,d]=a.map(v=>n[0]+(n[1]-n[0])*v),p=[{inner:c,outer:u,z:h},{inner:l,outer:f,z:d}],[m,g]=o?[p[1],p[0]]:p,[_,M]=[m.z+cr,g.z+cr];rn(s,[m.outer[0],m.z-qe,m.outer[1]],[g.outer[0],g.z-qe,g.outer[1]],[g.outer[0],M,g.outer[1]],[m.outer[0],_,m.outer[1]]),rn(s,[g.inner[0],g.z,g.inner[1]],[m.inner[0],m.z,m.inner[1]],[m.inner[0],_,m.inner[1]],[g.inner[0],M,g.inner[1]]),rn(s,[m.inner[0],_,m.inner[1]],[m.outer[0],_,m.outer[1]],[g.outer[0],M,g.outer[1]],[g.inner[0],M,g.inner[1]]);const x=(h+d)*.5;r.push({x0:c[0],y0:c[1],x1:l[0],y1:l[1],zBottom:x,zTop:x+cr})}}const ZE=5;function al(e){return e.z-e.g<ZE}function K1(e,t){const n=e.z-e.g,i=(ZE-n)/(t.z-t.g-n);return{left:En(e.left,t.left,i),right:En(e.right,t.right,i),z:e.z+(t.z-e.z)*i,g:e.g+(t.g-e.g)*i}}function aF(e,t,n,i){const[o,s]=[e.z-qe,t.z-qe];if(o>e.g||s>t.g){const[c,l]=[Math.min(o,e.g-.5),Math.min(s,t.g-.5)];rn(n,[e.left[0],c,e.left[1]],[t.left[0],l,t.left[1]],[t.left[0],s,t.left[1]],[e.left[0],o,e.left[1]]),rn(n,[t.right[0],l,t.right[1]],[e.right[0],c,e.right[1]],[e.right[0],o,e.right[1]],[t.right[0],s,t.right[1]])}const r=(e.z+t.z)*.5,a=(e.g+t.g)*.5;if(!(r-a<.45))for(const c of["left","right"]){const[[l,u],[f,h]]=[e[c],t[c]];i.push({x0:l,y0:u,x1:f,y1:h,zBottom:a-.5,zTop:r-.2})}}function q1(e,t,n){const i=e.g-.5,o=e.z-qe;for(const[s,r]of[[e.left,e.right],[e.right,e.left]])rn(t,[s[0],i,s[1]],[r[0],i,r[1]],[r[0],o,r[1]],[s[0],o,s[1]]);n.push({x0:e.left[0],y0:e.left[1],x1:e.right[0],y1:e.right[1],zBottom:i,zTop:e.z-.2})}function cF(e,t,n,i){if(!al(e)&&!al(t))return;const o=al(e)?e:K1(e,t),s=al(t)?t:K1(e,t);aF(o,s,n,i),o!==e&&q1(o,n,i),s!==t&&q1(s,n,i)}function lF(e,t,n,i,o,s){const r=t+fs,a=Ae(e,r),c=Ae(e,-r),l=e.map((u,f)=>{const[h,d]=[a[f],c[f]];return{left:h,right:d,z:n(u,f),g:(i(h)+i(d))*.5}});for(let u=0;u<l.length-1;u++)cF(l[u],l[u+1],o,s)}function KE(e,t,n,i,o=[]){for(let s=0;s<e.length-1;s++){const r=e[s],a=e[s+1],c=(t(r)+t(a))*.5,l=c+cr;for(const u of om(r,a,o)){const[f,h]=u.map(d=>En(r,a,d));sm(n,f,h,fs*.5,c-qe,l),i.push({x0:f[0],y0:f[1],x1:h[0],y1:h[1],zBottom:c,zTop:l})}}}function uF(e,t){let n=1/0,i=t[0],o=[1,0];for(let s=0;s<t.length-1;s++){const r=t[s],a=t[s+1],c=a[0]-r[0],l=a[1]-r[1],u=c*c+l*l;if(u<1e-8)continue;const f=xs(e[0],e[1],r[0],r[1],a[0],a[1],1e-8),h=r[0]+c*f,d=r[1]+l*f,p=Math.hypot(e[0]-h,e[1]-d);if(p<n){n=p,i=[h,d];const m=Math.sqrt(u);o=[c/m,l/m]}}return{dist:n,closest:i,dir:o}}function qE(e,t,n,i,o,s,r=2){const a=[0];for(let d=1;d<e.length;d++)a.push(a[d-1]+Math.hypot(e[d][0]-e[d-1][0],e[d][1]-e[d-1][1]));const c=a[a.length-1];if(c<16)return;const l=Math.min(c*.5,Mh*.5),u=Math.floor((c-oF-l)/Mh)+1,f=Array.from({length:u},(d,p)=>l+p*Mh),h=Math.max(r,2+qe);for(const d of f){const p=a.findIndex(b=>b>=d),m=p-1,g=(d-a[m])/(a[p]-a[m]),_=En(e[m],e[p],g),M=t(e[m],m),x=M+(t(e[p],p)-M)*g,v=n(_);x-v>=h&&fF(_,v,x-qe,i,o,s)}}function fF(e,t,n,i,o,s){let r=null,a=null;for(const p of i){const m=uF(e,p.pts),g=p.halfWidth+p.sidewalkWidth;m.dist<=g+1&&(!a||m.dist<a.dist)&&(r=p,a=m)}if(!r||!a){er(o,e[0],e[1],1.8,1.8,t,n),s.push({x:e[0],y:e[1],w:1.8,d:1.8,zBottom:t,zTop:n,kind:"column"});return}if(r.hasMedian){const p=a.closest[0],m=a.closest[1];er(o,p,m,1.1,1.1,t,n),s.push({x:p,y:m,w:1.1,d:1.1,zBottom:t,zTop:n,kind:"column"});return}const c=-a.dir[1],l=a.dir[0],u=r.halfWidth+r.sidewalkWidth+1.5,f=[a.closest[0]+c*u,a.closest[1]+l*u],h=[a.closest[0]-c*u,a.closest[1]-l*u],d=Math.max(t+4.5,n-1.2);er(o,f[0],f[1],1.2,1.2,t,n),er(o,h[0],h[1],1.2,1.2,t,n),sm(o,f,h,$1,d,n),s.push({x:f[0],y:f[1],w:1.2,d:1.2,zBottom:t,zTop:n,kind:"portal",beam:{toX:h[0],toY:h[1],zBottom:d,halfThick:$1}},{x:h[0],y:h[1],w:1.2,d:1.2,zBottom:t,zTop:n,kind:"portal"})}function J1(e,t,n){return(t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0])}function hF(e,t,n,i){const o=t[(n+t.length-1)%t.length],s=t[n],r=t[(n+1)%t.length],[a,c,l]=[e[o],e[s],e[r]];if(J1(a,c,l)*i<=1e-12)return!1;const u=[[a,c],[c,l],[l,a]];return!t.filter(h=>h!==o&&h!==s&&h!==r).some(h=>u.every(([d,p])=>J1(d,p,e[h])*i>=-1e-9))}function dF(e){const t=e.length,n=Fe(e)>=0?1:-1,i=e.map((s,r)=>r),o=[];for(let s=t;s>3;s--){const r=i.findIndex((a,c)=>hF(e,i,c,n));if(r<0)break;o.push([i[(r+i.length-1)%i.length],i[r],i[(r+1)%i.length]]),i.splice(r,1)}return i.length===3?[...o,[i[0],i[1],i[2]]]:Array.from({length:t-2},(s,r)=>[0,r+1,r+2])}function pF(e,t,n,i){if(i){const o=t(i)+ao;for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length];n.tri(i,r,a,[o,t(r)+ao,t(a)+ao])}return}for(const[o,s,r]of dF(e)){const[a,c,l]=[o,s,r].map(u=>t(e[u])+ao);n.tri(e[o],e[s],e[r],[a,c,l])}}function mF(e,t,n,i,o){if(pF(e.carriageway,t,n.road,o),i){for(const s of e.sidewalkCorners)KE(s.inner,t,n.viaductVerts,n.viaductBarriers);return}for(const s of e.sidewalkCorners)for(let r=0;r<s.inner.length-1;r++){const[a,c,l,u]=[s.inner[r],s.inner[r+1],s.outer[r],s.outer[r+1]],[f,h,d,p]=[a,c,l,u].map(m=>t(m)+ns);n.sidewalk.tri(a,l,c,[f,d,h]),n.sidewalk.tri(l,u,c,[d,p,h])}}const Q1=.72,j1=.08,tM=1.25,cl=.14,eM=1.2,gF=5;function _F(e,t,n,i,o){const s=Math.ceil(t/eM-.5),r=Array.from({length:s},(a,c)=>(c+.5)*eM);for(const a of r){const c=De(e,a),l=cf(e,n,c.point)+ns*.85,u=(f,h)=>Lp(c,f,h);for(const f of i){const[h,d]=[f+tM,f-tM],p=u(-cl,d),m=u(cl,h);o.tri(u(-cl,h),p,m,[l,l,l]),o.tri(p,u(cl,d),m,[l,l,l])}}}function JE(e,t,n){const i=e.filter(o=>$n(o)&&(o.elevationMode==="viaduct"||o.elevationMode==="ramp"));return i.length<3?[]:i.flatMap(o=>{const s=t.get(o.id);return!s||o.id===n?[]:[{pts:s.base,halfWidth:ci(o.roadProfile)}]})}function QE(e,t,n,i,o,s,r,a=[],c=[]){const{viaductVerts:l,viaductBarriers:u,viaductDecks:f,viaductPillars:h}=r,d=f.length;if(rF(n,t,i,l,u,f,[...a,...c]),$n(e))for(const g of f.slice(d))g.rail=!0,c.length>0&&(g.portalGaps=c);const p=e.elevationMode==="ramp";p&&lF(n,t,i,o,l,u),qE(n,i,o,s,l,h,p?gF:void 0)}function MF(e,t,n,i,o,s,r,a,c,l,u=[]){const f=e.elevationMode==="ground"?(p,m)=>o[m]:s,h=ci(e.roadProfile);if(c.road.ribbon(n,-h,h,ao,f),e.elevationMode==="ground"&&r.surface)for(const p of[h,-h])kE(c.retainingWalls,r.surface,n,o,p,ao);(e.elevationMode==="viaduct"||e.elevationMode==="ramp")&&QE(e,h,n,f,p=>CE(r,p[0],p[1],t),a,c,l,u);const d=vE(Qa[e.roadProfile]);_F(n,i[i.length-1],o,d,c.railSleepers);for(const p of d.flatMap(m=>[m-Q1,m+Q1]))c.railTracks.ribbon(n,p-j1,p+j1,is,f)}function vF(e,t,n,i,o,s,r){const a=e.arms.length;if(a<2)return;const c=[t.x,t.y],l=zr(n),u=LE(n,s,c,t.z),f=JE(n,o);for(let h=0;h<a;h++)xF(e.arms[h],e.arms[(h+1)%a],c,u,l,i,r,f)}function xF(e,t,n,i,o,s,r,a){const c=s.get(e.edgeId),l=s.get(t.edgeId);if(!c||!l)return;const u=ci(c.roadProfile),f=ci(l.roadProfile),h=[n[0]-e.dir[1]*u,n[1]+e.dir[0]*u],d=[n[0]+t.dir[1]*f,n[1]-t.dir[0]*f];if(Math.hypot(d[0]-h[0],d[1]-h[1])<.05)return;const p=i+ao;if(r.road.tri(n,h,d,[p,p,p]),!o)return;const m=i-qe;r.viaductVerts.push(n[0],m,n[1],d[0],m,d[1],h[0],m,h[1]),KE([h,d],()=>i,r.viaductVerts,r.viaductBarriers,a)}const SF=1.8,yF=2.8,EF=.22,TF=.3,nM=1.2,AF=1,wF=.11,bF=.45,RF=2.5,ll=.4,CF=Math.PI/4,iM=24;function oM(e){let t=e;for(;t<=-Math.PI;)t+=Math.PI*2;for(;t>Math.PI;)t-=Math.PI*2;return t}function sM(e,t,n,i,o){const s=t[0]*i[1]-t[1]*i[0];if(Math.abs(s)<1e-4)return null;const r=n[0]-e[0],a=n[1]-e[1],c=(r*i[1]-a*i[0])/s;return c<=.2||c>o?null:[e[0]+t[0]*c,e[1]+t[1]*c]}function ya(e,t,n,i){const o=1-i;return[o*o*e[0]+2*o*i*t[0]+i*i*n[0],o*o*e[1]+2*o*i*t[1]+i*i*n[1]]}function jE(e,t,n){const i=t[0]-e[0],o=t[1]-e[1],s=Math.hypot(i,o);if(s<1e-4)return null;const r=-o/s*n,a=i/s*n;return[[e[0]-r,e[1]-a],[t[0]-r,t[1]-a],[t[0]+r,t[1]+a],[e[0]+r,e[1]+a]]}function IF(e,t){return!e||e.kind!=="road"||e.elevationMode!=="ground"?!1:e.roadProfile!=="R1_1L"?!0:(e.onewayDirection==="backward"?e.to:e.from)!==t}function LF(e,t){return!e||e.kind!=="road"||e.elevationMode!=="ground"?!1:e.roadProfile!=="R1_1L"?!0:(e.onewayDirection==="backward"?e.to:e.from)===t}function PF(e,t,n,i){let o=null,s=CF;for(const r of t){if(r.edgeId===e.edgeId||!LF(i.get(r.edgeId),n))continue;const a=oM(r.angle-e.angle),c=Math.abs(oM(a+Math.PI/2));c<=s&&(s=c,o=r)}return o}function rM(e,t){if(e.roadProfile==="R1_1L"){const i=Math.min(1.4,t.halfWidth*.75);return[-i,i]}const n=ef(e.roadProfile);return[n[n.length-1],n[n.length-2]]}function DF(e,t,n){const i=Math.max(.3,t-TF*Math.SQRT2),o=[],s=[];for(let r=0;r<4;r++){const a=n+r*Math.PI/2,c=Math.cos(a),l=Math.sin(a);o.push([e[0]+c*t,e[1]+l*t]),s.push([e[0]+c*i,e[1]+l*i])}return[0,1,2,3].map(r=>{const a=(r+1)%4;return[o[r],o[a],s[a],s[r]]})}function aM(e,t,n,i){const o=[],s=[0];for(let l=0;l<=iM;l++){const u=ya(e,t,n,i*l/iM);l>0&&s.push(s[l-1]+Math.hypot(u[0]-o[l-1][0],u[1]-o[l-1][1])),o.push(u)}const r=s[s.length-1],a=nM+AF,c=[];for(let l=0;l+.35<r;l+=a){const u=Math.min(r,l+nM),f=cM(o,s,l),h=cM(o,s,u),d=jE(f,h,wF);d&&c.push(d)}return c}function cM(e,t,n){for(let i=1;i<t.length;i++)if(t[i]>=n){const o=t[i]-t[i-1],s=o>1e-6?(n-t[i-1])/o:0;return[e[i-1][0]+(e[i][0]-e[i-1][0])*s,e[i-1][1]+(e[i][1]-e[i-1][1])*s]}return e[e.length-1]}function lM(e,t){return[(e[0]+t[0])*.5,(e[1]+t[1])*.5]}function NF(e,t,n,i,o,s){const r=[Math.cos(e.angle),Math.sin(e.angle)],a=[-r[1],r[0]],c=[-r[0],-r[1]],l=[Math.cos(t.angle),Math.sin(t.angle)],u=[-l[1],l[0]],f=[-l[0],-l[1]],[h,d]=rM(n,e),[p,m]=rM(i,t),g=[e.mouth[0]+c[0]*ll+a[0]*h,e.mouth[1]+c[1]*ll+a[1]*h],_=[e.mouth[0]+c[0]*ll+a[0]*d,e.mouth[1]+c[1]*ll+a[1]*d],M=[t.mouth[0]-u[0]*p,t.mouth[1]-u[1]*p],x=[t.mouth[0]-u[0]*m,t.mouth[1]-u[1]*m],v=Math.max(e.trim,t.trim)*2.2,b=sM(g,c,M,f,v)??lM(g,M),A=sM(_,c,x,f,v)??lM(_,x),w=s+1.8;let C=.44;for(let F=0;F<12;F++){const U=ya(g,b,M,C),B=ya(_,A,x,C),$=[(U[0]+B[0])*.5,(U[1]+B[1])*.5],H=Math.hypot(U[0]-o[0],U[1]-o[1]),K=Math.hypot($[0]-o[0],$[1]-o[1]);if(H>=w&&K>=w)break;C-=.03}if(C<.22)return null;const y=ya(g,b,M,C),S=ya(_,A,x,C);if(Math.hypot(y[0]-g[0],y[1]-g[1])<RF)return null;const I=jE(y,S,bF*.5);return I?{armEdgeId:e.edgeId,targetEdgeId:t.edgeId,dashQuads:[...aM(g,b,M,C),...aM(_,A,x,C)],stopLineQuad:I}:null}function OF(e){return e?.kind==="road"&&e.elevationMode==="ground"&&Bp(e.roadProfile).length>0}function UF(e,t,n,i,o){const s=[];for(const r of e.arms){const a=n.get(r.edgeId);if(!IF(a,t))continue;const c=PF(r,e.arms,t,n),l=c?n.get(c.edgeId):void 0;if(!c||!l)continue;const u=NF(r,c,a,l,i,o);u&&s.push(u)}return s}function FF(e,t,n){if(t.override==="scramble"||!im(e,t)||!nm(t,e,n)||e.arms.filter(u=>OF(n.get(u.edgeId))).length<2)return null;const o=[t.x,t.y],s=e.arms.reduce((u,f)=>Math.min(u,Math.hypot(f.mouth[0]-o[0],f.mouth[1]-o[1])),1/0);if(!Number.isFinite(s)||s<6)return null;const r=Math.max(SF,Math.min(yF,s*EF)),a=e.arms.reduce((u,f)=>f.halfWidth>u.halfWidth?f:u),c=DF(o,r,a.angle),l=UF(e,t.id,n,o,r);return l.length===0?null:{center:o,diamondOuterRadius:r,diamondQuads:c,guides:l}}function vh(e,t,n){const[i,o,s,r]=e,a=t(i)+kn,c=t(o)+kn,l=t(s)+kn,u=t(r)+kn;n.push(i[0],a,i[1],o[0],c,o[1],s[0],l,s[1],i[0],a,i[1],s[0],l,s[1],r[0],u,r[1])}function BF(e,t,n,i,o){const s=FF(e,t,n);if(s){for(const r of s.diamondQuads)vh(r,i,o);for(const r of s.guides){for(const a of r.dashQuads)vh(a,i,o);vh(r.stopLineQuad,i,o)}}}const t2=.25,uM=1,kF=5,HF=2;function e2(e){if(e.elevationMode!=="ground"||e.kind==="river")return null;if($n(e)){const n=ci(e.roadProfile);return{left:n,right:-n}}const t=Tn(e.roadProfile);return{left:t+Re[e.sidewalkLeft],right:-t-Re[e.sidewalkRight]}}function n2(e,t){const n=new Map;for(const i of e){const o=e2(i),s=t.edges.get(i.id)?.centerline;!o||!s||n.set(i.id,{pts:Ae(s,(o.left+o.right)/2),halfWidth:(o.left-o.right)/2+fs})}return n}function fM(e){const t=e.map((i,o)=>i||e[o-1]===!0||e[o+1]===!0),n=[];return t.forEach((i,o)=>{i&&(t[o-1]?n[n.length-1][1]=o:n.push([o,o]))}),n.filter(([i,o])=>o>i)}function zF(e,t,n,i,o){const{pts:s,centerZs:r}=t,{contains:a}=n.network,c=p=>p.map(([m,g])=>a(m,g)),l=[e.left+fs,e.right-fs].map(p=>Ae(s,p)),u=[e.left,e.right].map(p=>Ae(s,p)),[f,h,d]=[l[0],s,l[1]].map(c);l.forEach((p,m)=>{for(const[g,_]of fM(m===0?f:d))for(let M=g;M<_;M++)u0([u[m][M],u[m][M+1]],[p[M],p[M+1]],[r[M],r[M+1]],i,m===1,o.viaductVerts,o.viaductBarriers)});for(const[p,m]of fM(h.map((g,_)=>g||f[_]||d[_]))){const g=r.slice(p,m+1),[_,M]=l.map(x=>x.slice(p,m+1));$E(_,M,g,o.viaductVerts),qE(Ae(s,(e.left+e.right)/2).slice(p,m+1),(x,v)=>g[v],([x,v])=>n.bedAt(x,v)??1/0,[],o.viaductVerts,o.viaductPillars,HF)}}function GF(e,t,n,i,o){const s=Br(e,kF);return s.slice(1).flatMap((r,a)=>om(s[a],r,i).map(c=>{const[l,u]=c.map(d=>En(s[a],r,d)),[f,h]=[n(l)+uM,n(u)+uM];return sm(o,l,u,t2,t,f,h),{x0:l[0],y0:l[1],x1:u[0],y1:u[1],zBottom:t,zTop:f,zTop1:h,batterX:0,batterY:0,noRail:!0}}))}function WF(e){const t=e.halfWidth+t2,[n,i]=[Ae(e.line,t),Ae(e.line,-t)],o=[[n[0],i[0]],[n[n.length-1],i[i.length-1]]];return[n,i,...o.filter((s,r)=>e.deadEnds[r])]}function VF(e,t,n,i,o,s){if(!i)return[];const r=n2(e,t);for(const c of e){const l=e2(c),u=n.get(c.id);if(!l||!u)continue;const f=[...r].filter(([h])=>h!==c.id).map(([,h])=>h);zF(l,u,i,f,s)}const{reaches:a}=i.network;return a.flatMap(c=>{const l=a.filter(f=>f!==c).map(f=>({pts:f.line,halfWidth:f.halfWidth})),u=eE(i.waterZ(c));return WF(c).flatMap(f=>GF(f,u,([h,d])=>o?.meshHeightAt(h,d)??0,[...r.values(),...l],s.viaductVerts))})}function XF(e,t,n,i){Hr.has(e.roadProfile)&&e.medianStyle!=="none"&&Math.hypot(n.x-t.x,n.y-t.y)<20&&i.push({code:"SHORT_MEDIAN_FALLBACK",edgeId:e.id,x:(t.x+n.x)*.5,y:(t.y+n.y)*.5});const o=e.controlPoints.at(0);if(e.geometryType!=="spline"||!o)return;const s=Vn[e.roadProfile]*.5+3;(Math.hypot(o[0]-t.x,o[1]-t.y)<s||Math.hypot(n.x-o[0],n.y-o[1])<s)&&i.push({code:"SHARP_CURVE",edgeId:e.id,x:o[0],y:o[1]})}function YF(e,t,n,i,o,s,r,a,c){if(e.elevationMode==="viaduct"||e.elevationMode==="ramp"){QE(e,t,n,o,s,a,c);return}const l=t+Re[e.sidewalkLeft],u=-t-Re[e.sidewalkRight];if(c.sidewalk.ribbon(n,t,l,ns,o),c.sidewalk.ribbon(n,u,-t,ns,o),!(e.elevationMode!=="ground"||!r.surface))for(const f of[l,u])kE(c.retainingWalls,r.surface,n,i,f,ns)}function $F(e,t,n,i,o,s,r,a,c,l,u,f,h,d,p=[]){const m=o[o.length-1];if(m<.05)return;const[g,_]=t,M=Pe(n.centerline)||1,x=IE(e,l),v=(I,F)=>{const U=UE(e,n,o[F],M,m);return rf(e,r,I,g.z+(_.z-g.z)*U,U,x,h)},[b,A]=[e.from,e.to].map(I=>r.surface?f.get(I):void 0),w=e.elevationMode==="ground"?mU(i,o,s,b,A):v,C=I=>cf(i,s,I);if($n(e)){MF(e,g.z,i,o,s,v,r,u,a,d,p);return}const y=Vn[e.roadProfile]*.5;a.road.ribbon(i,-y,y,ao,w),YF(e,y,i,s,w,I=>CE(r,I[0],I[1],g.z),r,u,a);const S=Xy(e.roadProfile);for(const I of[S,-S])a.lines.ribbon(i,I-.09,I+.09,is,w);Hr.has(e.roadProfile)&&(a.lines.ribbon(i,.45,.65,is,w),a.lines.ribbon(i,-.65,-.45,is,w)),ZU(e,i,m,c,C,a)}const hM=16,ul=.8,ZF=.9,KF=4,dM=1;function qF(e,t,n,i,o){return n.riverBedAt?.(e[0],e[1])!==void 0||i.some(s=>as(e,s.pts)<s.halfWidth+s.sidewalkWidth+dM)?!1:[...o.layout.edges.values()].every(({edgeId:s,centerline:r})=>{const a=o.edgeMap.get(s);if(!a||!$n(a)||s===t)return!0;const c=ci(a.roadProfile)+Yn+dM;return as(e,r)>c})}function JF(e,t,n,i,o,s){for(const r of e)QF(r,t,n,i,o,s)}function QF(e,t,n,i,o,s){const{edge:r,pts:a}=e,c=e.halfWidth+Yn-ZF,l=Math.floor(Pe(a)/hM);for(const u of Array.from({length:l},(f,h)=>(h+.5)*hM)){const f=De(a,u),h=rf(r,n,f.point,t)-qe;for(const d of[c,-c]){const[p,m]=Lp(f,0,d),g=go(n,p,m,t);h-g<KF||!qF([p,m],r.id,n,i,o)||(er(s.viaductVerts,p,m,ul,ul,g,h),s.viaductPillars.push({x:p,y:m,w:ul,d:ul,zBottom:g,zTop:h,kind:"column"}))}}}function jF(e,t,n,i,o,s,r,a){const c=e.arms.map(m=>n.get(m.edgeId)).filter(m=>!!m);if(c.length>0&&c.every(m=>$n(m)))return vF(e,t,c,n,i,o,a),{core:null,decals:[]};const l=s.get(t.id),u=zr(c),f=u||af(c),h=aU(e,t,c,o,l);let d=null;if(e.carriageway.length>=3){d={nodeId:t.id,polygon:e.carriageway};const m=!f&&l===void 0?[t.x,t.y]:void 0;mF(e,h,a,u,m),o.surface&&l&&MU(e,o.surface,l,a)}const p=jU(e,t,i,n,h,r,f,u,a.decals.data);return f||BF(e,t,n,h,a.markings.white),{core:d,decals:p}}function t4(e,t,n,i,o){if(!(!i?.length||!o))return Ql({cells:i,chunksX:o,corridors:Ry(e,t,n)})}function e4(e,t){const n=[];for(const[i,o]of e.edges){const s=t.get(i);!s||s.kind!=="road"||s.elevationMode!=="ground"||n.push({pts:o.centerline,halfWidth:Vn[s.roadProfile]*.5,hasMedian:Hr.has(s.roadProfile),sidewalkWidth:Math.max(Re[s.sidewalkLeft],Re[s.sidewalkRight])})}return n}function i2(e,t,n,i,o){const s=new Map(e.map(b=>[b.id,b])),r=new Map(t.map(b=>[b.id,b])),a=Qu(e,t),c={surface:o??t4(e,t,a,n,i)},l=Hp(e,t,c.surface);c.riverBedAt=l?.bedAt;const u=o2(e,t,a,c.surface),f=xO(),h=Iy(t),d=e4(a,r),p=qO(e,t),m=oU(a,s,r,c),g=new Map,_=[],M=[];for(const[b,A]of a.edges){const w=r.get(b),C=w&&s.get(w.from),y=w&&s.get(w.to);if(!w||!C||!y)continue;const S=[V1(a.nodes.get(w.from),C,h),V1(a.nodes.get(w.to),y,h)],I=gU(w,[C,y],A,c,h,m,p.get(b)),{pts:F,cum:U,centerZs:B,surfaceAt:$}=I,H=yE(w,A.centerline);g.set(b,{pts:F,centerZs:B,surfaceAt:$}),$F(w,[C,y],A,F,U,B,c,f,S,h,d,m,p.get(b),[w.from,w.to].flatMap(G=>JE(h.get(G)??[],a.edges,b)),H.map(NO)),JF(H,C.z,c,d,{layout:a,edgeMap:r},f);const K=[W1(a.nodes.get(w.from),C,S[0],r),W1(a.nodes.get(w.to),y,S[1],r)];qU(w,F,B,K,f.markings)}for(const[b,A]of a.nodes){const w=s.get(b);if(!w)continue;const C=jF(A,w,r,a.edges,c,m,g,f);C.core&&M.push(C.core),_.push(...C.decals)}const x=VF(t,a,g,l,c.surface,f),v=n4(f.viaductPillars);return{layer1RoadVertices:new Float32Array(f.road.data),layer1SidewalkVertices:new Float32Array(f.sidewalk.data),layer2LineVertices:new Float32Array(f.lines.data),layer3DecalVertices:new Float32Array(f.decals.data),layer3MarkingVertices:new Float32Array(f.markings.white),layer3TintVertices:new Float32Array(f.markings.tintVertices),layer3TintColors:new Float32Array(f.markings.tintColors),medianPlanterVertices:new Float32Array(f.markings.planterVertices),medianPlanterColors:new Float32Array(f.markings.planterColors),railSleeperVertices:new Float32Array(f.railSleepers.data),railTrackVertices:new Float32Array(f.railTracks.data),viaductPillarCapVertices:new Float32Array(v),viaductStructureVertices:new Float32Array(f.viaductVerts),viaductBarriers:f.viaductBarriers,viaductPillars:f.viaductPillars,viaductDecks:f.viaductDecks,layer3DecalPlacements:_,intersectionCores:M,junctions:[...a.nodes.values()].map(b=>({nodeId:b.nodeId,kind:b.kind,arms:b.arms.map(A=>({edgeId:A.edgeId,trim:A.trim,angle:A.angle,bent:A.bent}))})),retainingWalls:f.retainingWalls,riverBankWalls:x,warnings:u}}function n4(e){const t=[];for(const n of e){const i=Math.min(n.zTop-.15,n.zBottom+1.85),o=n.x-n.w*.5,s=n.x+n.w*.5,r=n.y-n.d*.5,a=n.y+n.d*.5;t.push(o,i,r,s,i,r,s,i,a),t.push(o,i,r,s,i,a,o,i,a)}return t}function pQ(e){return e==="CLIFF_RAMP"?"info":"warning"}function i4(e,t,n){if(!e)return[];const i=new Set([...t.map(s=>s.id),...n.map(s=>s.id)]),o=[];for(const s of e.cliffRamps)s.sourceIds.some(r=>i.has(r))&&(o.push({code:"CLIFF_RAMP",x:s.x,y:s.y}),s.grade>jO&&o.push({code:"STEEP_CLIFF_RAMP",x:s.x,y:s.y}));return o}function o2(e,t,n,i){const o=[...n.warnings,...i4(i,e,t)],s=new Map(e.map(a=>[a.id,a])),r=new Map(t.map(a=>[a.id,a]));for(const a of n.edges.keys()){const c=r.get(a),l=c&&s.get(c.from),u=c&&s.get(c.to);c&&l&&u&&XF(c,l,u,o)}return o}function mQ(e,t,n){return o2(e,t,An(e,t),n)}function rm(e,t){const{minX:n,maxX:i,minY:o,maxY:s}=Qe(e);return{minX:n-t,maxX:i+t,minY:o-t,maxY:s+t}}function o4(e,t,n,i,o,s){if(e+n<s.minX||e-n>s.maxX||t+i<s.minY||t-i>s.maxY)return!1;const r=s.polygon;if(Zu(e,t,r))return!0;for(let a=0,c=r.length-1;a<r.length;c=a++)if(Xi(e,t,r[c][0],r[c][1],r[a][0],r[a][1]).dist<=o)return!0;return!1}function s4(e,t,n,i,o,s){if(e+n<s.minX||e-n>s.maxX||t+i<s.minY||t-i>s.maxY)return!1;const r=s.halfWidth+o,a=s.points;for(let c=0;c+1<a.length;c++)if(Xi(e,t,a[c][0],a[c][1],a[c+1][0],a[c+1][1]).dist<=r)return!0;return!1}function f0(e,t,n,i,o){if(!e)return!1;const s=Math.hypot(i,o);for(const r of e.edges)if(s4(t,n,i,o,s,r))return!0;for(const r of e.junctions)if(o4(t,n,i,o,s,r))return!0;return!1}function r4(e,t,n){const i=[];for(const[o,s]of e.edges){const r=t.get(o);if(!r||r.kind!=="road"||s.centerline.length<2)continue;const a=s.centerline[Math.floor(s.centerline.length/2)],c=n?n.heightAt(a[0],a[1]):0;if(QO(r,c)!=="ground")continue;const l=Tn(r.roadProfile);i.push({points:s.centerline,halfWidth:l,...rm(s.centerline,l)})}return i}function a4(e,t){const n=[];for(const i of e.nodes.values()){if(i.carriageway.length<3)continue;i.arms.some(s=>t.get(s.edgeId)?.elevationMode!=="viaduct")&&n.push({polygon:i.carriageway,...rm(i.carriageway,0)})}return n}function uf(e,t){const n=Qu(e.nodes,e.edges),i=new Map(e.edges.map(s=>[s.id,s])),o=(Co(e.nodes,e.edges)?.reaches??[]).map(({line:s,halfWidth:r})=>({points:s,halfWidth:r,...rm(s,r)}));return{edges:[...r4(n,i,t),...o],junctions:a4(n,i)}}const cu=.12,c4=.9;function So(e,t,n){return e?e.meshHeightAt(t,n):0}function s2(e,t,n,i){const[o,s]=[n*.5,i*.5];return[[e-o,t-s],[e+o,t-s],[e-o,t+s],[e+o,t+s]]}function r2(e,t,n,i,o){const s=So(e,t,n),r=[s,...s2(t,n,i,o).map(([a,c])=>So(e,a,c))];return{minZ:Math.min(...r),maxZ:Math.max(...r),centerZ:s}}function a2(e,t,n,i,o,s,r,a,c,l){for(let u=0;u<c;u++){const f=us(u,Math.round(o),Math.round(s),l+11),h=us(u,Math.round(s),Math.round(o),l+29),d=o+(f%1e3/1e3-.5)*(r-.8),p=s+(h%1e3/1e3-.5)*(a-.8),m=Fp(e,t,d,p);m.blocked||m.minRoadDist<m.minClearance+c4||n.push({x:d,y:p,z:So(i,d,p),rotationRad:f%360*Math.PI/180,scale:.8+h%81/100,scaleY:.4+(f>>8)%200/100})}}function am(e,t,n){const i=.5+.5*Math.sin(e*.03+n%17)*Math.cos(t*.03-n%13);return pc(4153874,5078031,i)}function c2(e,t,n){const i=.5+.5*Math.sin(e*.04+n%11)*Math.cos(t*.04+n%7);return pc(13358561,14870768,i)}function pM(e,t,n,i,o,s){const[r,a,c,l]=s2(t,n,i,o).map(([u,f])=>So(e,u,f)+s);return{z:So(e,t,n)+s,zNW:r,zNE:a,zSW:c,zSE:l}}function cm(e,t,n,i,o,s,r,a,c){const l=pM(e,n,i,o,s,r),u=[l.zNW,l.zNE,l.zSW,l.zSE],f=Math.max(...u)-Math.min(...u)<=.05,h=f0(c,n,i,o*.5,s*.5);if(!h&&f){t.push({x:n,y:i,...l,w:o,d:s,colorHex:a});return}const d=h?2:2.5,p=Math.max(1,Math.round(o/d)),m=Math.max(1,Math.round(s/d)),g=o/p,_=s/m,M=n-o*.5,x=i-s*.5;for(let v=0;v<m;v++)for(let b=0;b<p;b++){const A=M+(b+.5)*g,w=x+(v+.5)*_;if(h&&f0(c,A,w,g*.5,_*.5))continue;const C=pM(e,A,w,g,_,r);t.push({x:A,y:w,...C,w:g,d:_,colorHex:a})}}const mM=[8,9,10,11,12,13,14];function l4(e,t,n,i,o,s,r){const a=cn;if(t+s>a)return!1;for(let c=0;c<r;c++){const l=(n+c)*a+t;for(let u=0;u<s;u++){const f=l+u;if(e.blocked[f]||e.occupied[f]||e.roles[f]!==i||e.zoneIds[f]!==o)return!1}}return!0}const u4=new Set(["office","commercial","industrial","station"]),f4=[[3,3],[3,2],[2,3],[2,2],[3,1],[1,3],[2,1],[1,2]],lu=[[3,2],[2,3],[2,2],[2,1],[1,2]],gM=lu.slice(2),h4=lu.slice(3);function d4(e,t){return e==="office"?t%4===0?f4:t%2===0?lu:gM:t%3===0?lu:t%2===0?gM:h4}function p4(e,t,n,i,o){if(!u4.has(i))return[1,1];const s=e.zoneIds[n*cn+t];for(const[r,a]of d4(i,o))if(l4(e,t,n,i,s,r,a))return[r,a];return[1,1]}function lm(e,t,n,i){const o=n*.5,s=i*.5,r=Math.min(o,s)*.45;return[[e-o+r,t+s],[e+o-r,t+s],[e+o,t+s-r],[e+o,t-s+r],[e+o-r,t-s],[e-o+r,t-s],[e-o,t-s+r],[e-o,t+s-r]]}function m4(e,t,n,i,o){const s=n*.25,r=i*.25;return o==="tetromino_l"?[{x:e-s,y:t,w:n*.5,d:i},{x:e+s,y:t+r,w:n*.5,d:i*.5}]:o==="tetromino_t"?[{x:e,y:t-r,w:n,d:i*.5},{x:e,y:t+r,w:n*.5,d:i*.5}]:o==="tetromino_z"?[{x:e-s,y:t-r,w:n*.5,d:i*.5},{x:e+s,y:t+r,w:n*.5,d:i*.5},{x:e,y:t,w:n*.5,d:i*.5}]:[{x:e,y:t,w:n,d:i}]}function g4(e,t,n){const{project:i,nodeMap:o,surface:s,bx:r,by:a,hash:c,grassOut:l}=e;l&&a2(i,o,l,s,t,n,le*.94,le*.94,mM[c%mM.length],i.spec.seed+r*13+a*37)}function _4(e,t,n,i,o,s,r){const a=s==="box"&&o?oO(e,t,n,i,r):void 0,c=tO(a??nf(e,t,n,i),e,t,r);if(c==="remove")return null;if(!c.clipped)return{x:e,y:t,w:n,d:i,footprintShape:s,footprintPolygon:a};const l=pE(c.poly),u=Math.abs(Fe(l)),f=dE(l);return u<Math.max(24,n*i*.35)||f.w<4||f.d<4?null:{x:f.x,y:f.y,w:f.w,d:f.d,footprintShape:"box",footprintPolygon:l}}const M4=4,v4=20;function x4(e,t,n){if(n<=1)return[e];const{x:i,y:o,w:s,d:r,footprintPolygon:a}=e,c=a??nf(i,o,s,r),l=t?s:r,u=(l-js*(n-1))/n,[f,h]=t?[1,0]:[0,1],d=[];for(let p=0;p<n;p++){const m=-l/2+p*(u+js),g=Ar(c,i,o,f,h,m+u),_=Ar(g,i,o,-f,-h,-m);if(_.length<3||Math.abs(Fe(_))<v4)return[e];const M=dE(_);if(Math.min(M.w,M.d)<M4)return[e];d.push({...M,footprintShape:"box",...a?{footprintPolygon:_}:{}})}return d}function S4(e,t,n,i){const{surface:o,facingRad:s,roadSegments:r}=e,{kind:a}=t,{x:c,y:l,w:u,d:f,footprintShape:h,footprintPolygon:d}=n,{minZ:p,centerZ:m}=r2(o,c,l,u,f),g=h==="box"&&!d?t.roofShape(i):"flat_parapet",_=EN[g],{heightMultiplier:M}=e,x=t.buildLayers(g,{minZ:p,baseZ:m,heightMultiplier:M,hash:i,shortSide:Math.min(u,f)}).filter(A=>A.height>.05),v=m4(c,l,u,f,h),b=hO(c,l,u,f,s,a,x,i,r,d,h.startsWith("tetromino_")?v:void 0);return{kind:a,footprintShape:h,cx:e.cx,cy:e.cy,bx:e.bx,by:e.by,x:c,y:l,w:u,d:f,baseZ:m,facingRad:s,colorHex:t.wallColor(i),roofShape:g,roofHeight:TN[g],roofColorHex:_[(i>>5)%_.length],layers:x,collisionParts:v,...d?{footprintPolygon:d}:{},...b?{projectingSigns:b}:{},...t.hasBlindSides?{blindSides:[]}:{}}}function y4(e,t){const{cx:n,cy:i,bx:o,by:s,span:r,facingRad:a,hash:c,roadSegments:l}=e,[u,f]=r,h=n*Le+(o+u*.5)*le,d=i*Le+(s+f*.5)*le;t.hasGarden&&g4(e,h,d);const p={x:h,y:d,w:u*le-2,d:f*le-2},m=t.plan(p,c),g=nu(m.x,m.y,m.w,m.d,l),_=_4(g.x,g.y,g.w,g.d,t.followsRoadAngle,t.footprintShape(r,c),l);if(!_)return[];const M=Math.abs(Math.sin(a))>Math.abs(Math.cos(a)),x=t.lotCount(M?_.w:_.d,c),v=x4(_,M,x);return v.map((b,A)=>S4(e,t,b,v.length>1?us(c,A,1,0):c))}const E4=new YN,_M=new Zp,T4=new WN,MM=new VN,vM=new XN,xM=new hE,SM=new $N,yM=new ZN,EM={electric_town:[{value:_M,weight:28},{value:T4,weight:13},{value:MM,weight:7},{value:vM,weight:18},{value:xM,weight:5},{value:SM,weight:5},{value:yM,weight:6}],hillside:[{value:_M,weight:15},{value:MM,weight:9},{value:vM,weight:14},{value:xM,weight:14},{value:SM,weight:12},{value:yM,weight:14}]},A4=20,w4=1489;function b4(e,t,n,i){const o=$p(e);if(!t||!Object.hasOwn(EM,t))return o;if(e==="mansion_building")return E4;if(e!=="office_building"&&e!=="commercial_building")return o;const s=EM[t].filter(({value:r})=>r.fits(n));return Wp([...s,{value:o,weight:A4}],us(i,w4,0,0))}const R4=.65,h0=2.4,C4=3.4,d0=6.5,I4=9.5,L4=1.5,P4=[1,.35],Oa=.38;function ko(e,t,n){return mc(e,t,n)}function D4(e,t){const n=Math.round(e.cx),i=Math.round(e.cy);if(ko(n,i,e.seed+101)>=R4)return;const o=Math.max(0,e.size/2-L4),s=ko(n,i,e.seed+103)*2-1,r=ko(n,i,e.seed+107)*2-1,a=P4.find(f=>e.isClear(e.cx+s*o*f,e.cy+r*o*f));if(a===void 0)return;const c=e.cx+s*o*a,l=e.cy+r*o*a,u=ko(n,i,e.seed+109);t.push({x:c,y:l,z:e.groundAt(c,l),canopyRadius:h0+(C4-h0)*u,height:d0+(I4-d0)*(.5*u+.5*ko(n,i,e.seed+113)),rotationRad:ko(n,i,e.seed+127)*Math.PI*2,tint:ko(n,i,e.seed+131)})}function N4(e){const t=(e-.35)/.7;return Math.sqrt(Math.max(.08,1-t*t))}const O4=1.5,TM=[18,19,20,21,22,23,24,25,26,27,28,29,30],l2=.02;function AM(e,t,n,i,o,s,r,a,c,l){const u=a*cn+r;if(i.occupied[u]=1,i.surfaceKinds[u]="park",!l.includeVisualDetails)return;const[f,h]=tf(o,s,r,a);cm(n,l.parkPads,f,h,le,le,cu,am(f,h,e.spec.seed),l.carriagewayMask),a2(e,t,l.grassClumps,n,f,h,le*.96,le*.96,TM[c%TM.length],e.spec.seed+r*17+a*31),D4({cx:f,cy:h,size:le,seed:e.spec.seed,isClear:(d,p)=>U4(e,t,d,p),groundAt:(d,p)=>So(n,d,p)+cu},l.parkTrees)}function U4(e,t,n,i){const o=Fp(e,t,n,i);return!o.blocked&&o.minRoadDist>=o.minClearance+O4}function Ua(e,t,n,i,o,s,r,a){if(!a.includeVisualDetails)return;const[c,l]=r,u=c*le,f=l*le,h=n*Le+(o+c*.5)*le,d=i*Le+(s+l*.5)*le;cm(t,a.plazaPads,h,d,u,f,cu,c2(h,d,e.spec.seed),a.carriagewayMask)}function F4(e,t,n,i,o,s,r){const a=s*cn+o;t.occupied[a]=1,t.surfaceKinds[a]="water";const[c,l]=tf(n,i,o,s);cm(e,r.waterPads,c,l,le,le,l2,165063)}function Fa(e,t,n,i,o){const s=cn;for(let r=0;r<i[1];r++){const a=(n+r)*s+t;for(let c=0;c<i[0];c++)e.occupied[a+c]=1,e.surfaceKinds[a+c]=o}}const B4=.5,wM=Ze/Zt;function k4(e,t,n,i){return[n-1,n].some(o=>t?e.isRamp(o,i):e.isRamp(i,o))}function bM(e,t,n){const{isVertical:i,across:o,along:s,z:r,nextZ:a}=n;if(Math.abs(r-a)<B4)return;const c=(o+1)*Ze,l=(o+1)*Zt,u=Math.sign(r-a)*Ze,f={zBottom:Math.min(r,a),zTop:Math.max(r,a)};for(let h=0;h<Zt;h++){const d=s*Zt+h;if(k4(t,i,l,d))continue;const p=s*Ze+h*wM,m=s*Ze+(h+1)*wM;i?e.push({x0:c,y0:p,x1:c,y1:m,...f,batterX:u,batterY:0}):e.push({x0:p,y0:c,x1:m,y1:c,...f,batterX:0,batterY:u})}}function u2(e,t){const n=[];if(!t)return n;const i=e.spec.chunksX*ro;for(const[o,s]of e.terrainCells.entries()){const[r,a]=[o%i,Math.floor(o/i)],{z:c}=s;if(r+1<i&&!s.slopeEast){const u=e.terrainCells[o+1].z;bM(n,t,{isVertical:!0,across:r,along:a,z:c,nextZ:u})}const l=e.terrainCells[o+i];l&&!s.slopeSouth&&bM(n,t,{isVertical:!1,across:a,along:r,z:c,nextZ:l.z})}return n}const RM=8,H4=9,f2=1.2,h2=1.8,p0=.8,CM=5.2,IM=1.4,LM=1.2;function z4(e){return e.elevationMode==="viaduct"?nc(e.viaductHeightMeters):e.elevationMode==="custom"?e.customHeightMeters??RM:RM}function G4(e,t,n,i){for(const o of e.edges){if(!$n(o))continue;const s=t.get(o.from),r=t.get(o.to);if(!s||!r)continue;const{x:a,y:c,dist:l}=Xi(n,i,s.x,s.y,r.x,r.y);if(!(l>H4))return{offset:z4(o),alongX:Math.abs(r.x-s.x)>=Math.abs(r.y-s.y),halfWidth:ci(o.roadProfile),center:{x:a,y:c}}}return null}function W4(e,t){const{x:n,y:i,w:o,d:s}=e,r=t.halfWidth+f2,a=Math.max(h2,(t.alongX?s:o)*.5-r),c=r+a*.5;return t.alongX?[{x:n,y:i-c,w:o,d:a},{x:n,y:i+c,w:o,d:a}]:[{x:n-c,y:i,w:a,d:s},{x:n+c,y:i,w:a,d:s}]}function V4(e,t,n,i,o){const[s,r]=t,a=r.zBottom+r.height,c=e+n,l=c-p0,u=c+CM,f=u+IM,h=2+o%4,d=h*3.2,p={role:"lower",repeatY:1},m={...p,moduleId:"lower_sign"},g={role:"mid",moduleId:"mid_office"},_={...m,zBottom:a,height:l-a,insetMeters:.12};return[s,r,..._.height>.1?[_]:[],{...p,moduleId:"base_stone",zBottom:l,height:p0,insetMeters:.05},...i.map(M=>({...g,zBottom:c,height:CM,repeatY:1,insetMeters:0,customBox:M})),{...m,zBottom:u,height:IM,insetMeters:.05},{...g,zBottom:f,height:d,repeatY:h,insetMeters:.3},{role:"crown",moduleId:"crown_parapet",zBottom:f+d,height:1.2,repeatY:1,insetMeters:.35}]}function X4(e,t,n){const i=(t.halfWidth+f2+h2)*2;return t.alongX?nu(e.x,t.center.y,e.w,Math.max(e.d,i),n):nu(t.center.x,e.y,Math.max(e.w,i),e.d,n)}function Y4(e,t,n,i,o,s,r){const a=le,[c,l]=[i.map(([b])=>b),i.map(([,b])=>b)],[u,f]=[Math.min(...c),Math.min(...l)],[h,d]=[Math.max(...c)+1,Math.max(...l)+1],p=nu(t*Le+(u+h)*.5*a,n*Le+(f+d)*.5*a,(h-u)*a-LM,(d-f)*a-LM,r),m=e?e.meshHeightAt(p.x,p.y):0,g=us(t*31+u,n*31+f,i.length,s),_=$p("station_complex").buildLayers("flat_parapet",{minZ:m,baseZ:m,heightMultiplier:1,hash:g,shortSide:Math.min(p.w,p.d)}),M=o?X4(p,o,r):p,x={kind:"station_complex",footprintShape:"box",cx:t,cy:n,bx:u,by:f,...M,baseZ:m,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:_,collisionParts:[{...M}]};if(!o)return x;const v=W4(M,o);return{...x,layers:V4(m,_,o.offset,v,g),collisionParts:o.offset-p0>3?x.collisionParts:v}}function $4(e,t,n,i,o,s,r){const a=cn,c=u=>G4(e,t,...tf(o,s,...u)),l=i.roles.flatMap((u,f)=>{if(u!=="station"||i.occupied[f]||i.steepSlope[f])return[];const h=[f%a,Math.floor(f/a)];return i.graphBlocked[f]&&!c(h)?[]:[h]});for(const u of Qp(l)){for(const[h,d]of u)Fa(i,h,d,[1,1],"plaza"),Ua(e,n,o,s,h,d,[1,1],r);if(r.skipBuildings)continue;const f=u.map(c).find(h=>h!==null)??null;r.buildings.push(Y4(n,o,s,u,f,e.spec.seed,r.roadSegments))}}const Z4=5,Oi=1.1,K4=.35,q4=[.45,.8],m0=.18,J4=1.3,g0=[4.3,4.6],d2=.9,Q4=10,PM=[5.7,6.05],p2={elevated:[.14,.86],overtrack:[.36,.64]},co=[6.6,7.4],j4=.6,tB=[{range:[0,.3],house:[.04,.24],floors:2,stairs:[.3,.36]},{range:[.7,1],house:[.78,.96],floors:1,stairs:[.7,.64]}],eB=1.8,DM=3.6,NM=[.7,2.8];function Gl(e,t){return Math.round(t*(e.pts.length-1))}function hn(e,t,n,i,o=[0,1]){const{pts:s,zs:r}=e,[a,c]=n.map(f=>Ae(s,f)),[l,u]=o.map(f=>Gl(e,f));for(let f=l;f<u;f++)e.out.solids.push({material:t,base:[a[f],c[f],c[f+1],a[f+1]],bottom:[r[f]+i[0],r[f+1]+i[0]],top:[r[f]+i[1],r[f+1]+i[1]]})}function uu(e,t){const n=t*(e.pts.length-1),i=Math.min(Math.floor(n),e.pts.length-2),o=e.zs[i]+(e.zs[i+1]-e.zs[i])*(n-i);return{...De(e.pts,t*e.length),z:o}}function oc(e,t,n,i,o,s){const r=uu(e,n),{z:a}=r,c=(h,d)=>Lp(r,h,d),l=s/2,[u,f]=[a+o[0],a+o[1]];e.out.solids.push({material:t,base:[c(-l,i[0]),c(-l,i[1]),c(l,i[1]),c(l,i[0])],bottom:[u,u],top:[f,f]})}function um(e,t){const n=Math.max(2,Math.round((t[1]-t[0])*e.length/Q4));return Array.from({length:n},(i,o)=>t[0]+(o+.5)/n*(t[1]-t[0]))}function m2(e,t,n,i,o,s,r){const{point:a,tangent:c,z:l}=uu(e,n),u=Math.sign(i)*(r?-1:1);e.out.signs.push({style:t,name:e.name,x:a[0]-c[1]*i,y:a[1]+c[0]*i,z:l+o,facing:Math.atan2(c[0]*u,-c[1]*u),width:s[0],height:s[1]})}function nB(e,t){const n=e.halfWidth-K4,i=e.halfWidth+Yn,o=Oi;hn(e,"platform",[t*n,t*i],[-qe,o]),hn(e,"edge",[t*n,t*(n+.2)],[o,o+.02]);const[s,r]=q4;hn(e,"tactile",[t*(e.halfWidth+s),t*(e.halfWidth+r)],[o,o+.03]),hn(e,"wall",[t*(i-m0),t*i],[o,o+J4]);for(const a of[.08,.35,.65,.92])m2(e,"board",a,t*(i-m0-.05),o+1.75,[3.2,1.05],!0)}function iB(e,t,n){const i=e.halfWidth+d2,o=e.halfWidth+Yn+.3,[s,r]=g0;hn(e,"roof",[t*i,t*o],g0,n),hn(e,"skylight",[t*(i+1.5),t*(i+2.3)],[r,r+.05],n),hn(e,"fascia",[t*(i-.12),t*i],[s-.25,r+.05],n);const a=Gl(e,n[1])-Gl(e,n[0]);for(let l=0;l<=a;l++){const u=(Gl(e,n[0])+l)/(e.pts.length-1);oc(e,"rib",u,[t*i,t*o],[r,r+.12],.22)}const c=e.halfWidth+Yn*.6;for(const l of um(e,n))oc(e,"steel",l,[t*(c-.15),t*(c+.15)],[Oi,s],.3)}function oB(e){const t=p2.elevated,n=e.halfWidth+d2+.4;for(const s of um(e,t).filter((r,a)=>a%2===0)){oc(e,"steel",s,[-n,n],PM,.3);for(const r of[1,-1])oc(e,"steel",s,[r*(n-.3),r*n],[g0[1],PM[1]],.3)}const[i,o]=[e.halfWidth+1.7,e.halfWidth+Yn-.6];for(const s of[1,-1])for(const r of[[.03,.1],[.9,.97]])hn(e,"stairs",[s*i,s*o],[Oi,Oi+.04],r),hn(e,"wall",[s*(i-.12),s*i],[Oi,Oi+1],r)}function sB(e,t,n,i){const o=i-eB,s=co[1],r=s+n*DM;hn(e,"house",[-o,o],[s,r],t);for(let a=0;a<n;a++){const c=s+a*DM,l=[c+NM[0],c+NM[1]];hn(e,"glass",[-o-.06,o+.06],l,[t[0]+.01,t[1]-.01])}hn(e,"roof",[-o-.6,o+.6],[r,r+.3],t),hn(e,"skylight",[-o*.4,o*.4],[r+.3,r+.9],[t[0]+.04,t[1]-.04]);for(const a of[1,-1])m2(e,"gate",(t[0]+t[1])/2,a*(o+.75),r-.35,[9,1.5],!1)}function rB(e,t,n){const[i,o]=[uu(e,n[0]),uu(e,n[1])],s=[e.halfWidth+1.7,e.halfWidth+Yn-.5],r=f=>s.map(h=>[f.point[0]-f.tangent[1]*h*t,f.point[1]+f.tangent[0]*h*t]),[a,c,l,u]=[...r(i),...r(o).reverse()];e.out.solids.push({material:"stairs",base:[a,c,l,u],bottom:[i.z+co[0],o.z+Oi],top:[i.z+co[1],o.z+Oi+.3]})}function aB(e){const t=e.halfWidth+Yn+j4,n=e.halfWidth+Yn-.6;for(const{range:i,house:o,floors:s,stairs:r}of tB){hn(e,"deck",[-t,t],co,i),sB(e,o,s,t);for(const a of[1,-1]){hn(e,"wall",[a*(t-m0),a*t],[co[1],co[1]+1.1],i);for(const c of um(e,i))oc(e,"steel",c,[a*(n-.25),a*(n+.25)],[Oi,co[0]],.5);rB(e,a,r)}}}function cB(e,t){const n=Br(e.pts,Z4),i={solids:[],signs:[]},{name:o,form:s}=e,r={name:o,pts:n,zs:n.map(t),halfWidth:e.halfWidth,length:Pe(n),out:i};for(const a of[1,-1])nB(r,a),iB(r,a,p2[s]);return s==="overtrack"?aB(r):oB(r),i}const OM=2.4,_0=1e-6;function lB(e,t){return as(e,t.line)<t.half}function fu(e){return{x0:e.y0,y0:e.x0,x1:e.y1,y1:e.x1,ceiling:e.ceiling}}function uB(e,t,n,i){const o=[];let s=t;for(let r=1;r<e.length;r++){const[[a,c],[l,u]]=[e[r-1],e[r]],[f,h]=[Math.max(n,Math.min(c,u)),Math.min(i,Math.max(c,u))];if(!(f>=h)){for(const d of[f,h])o.push(a+(l-a)*(d-c)/(u-c));s=Math.max(s,t*Math.hypot(l-a,u-c)/Math.abs(u-c))}}return o.length>0?[Math.min(...o)-s,Math.max(...o)+s]:null}function UM(e,t){const n=uB(t.line,t.half,e.y0,e.y1);if(!n||n[0]>=e.x1||n[1]<=e.x0)return[e];const i=n[0]-e.x0<OM?e.x0:n[0],o=e.x1-n[1]<OM?e.x1:n[1];return[{...e,x1:i},{...e,x0:i,x1:o,ceiling:Math.min(e.ceiling,t.ceiling)},{...e,x0:o}].filter(s=>s.x1>s.x0)}function fB(e,t){const[n,i]=[(t.x0+t.x1)/2,(t.y0+t.y1)/2];let o={dist:1/0,alongX:!1};for(let s=1;s<e.length;s++){const[[r,a],[c,l]]=[e[s-1],e[s]],[u,f]=[c-r,l-a],h=Math.max(0,Math.min(1,((n-r)*u+(i-a)*f)/(u*u+f*f||1))),d=Math.hypot(n-r-u*h,i-a-f*h);d<o.dist&&(o={dist:d,alongX:Math.abs(u)>Math.abs(f)})}return o.alongX}function hB(e,t){if(!fB(t.line,e))return UM(e,t);const n=t.line.map(([i,o])=>[o,i]);return UM(fu(e),{...t,line:n}).map(fu)}function FM(e){const t=[];for(const n of[...e].sort((i,o)=>i.y0-o.y0||i.y1-o.y1||i.x0-o.x0)){const i=t.at(-1);i!==void 0&&i.y0===n.y0&&i.y1===n.y1&&Math.abs(i.x1-n.x0)<_0?i.x1=n.x1:t.push({...n})}return t}function BM(e){return FM(FM(e).map(fu)).map(fu)}function dB(e,t){const n=t.filter(s=>Math.abs(s.x0-e.x1)<_0&&s.y1>e.y0&&s.y0<e.y1).sort((s,r)=>s.y0-r.y0),i=[];let o=e.y0;for(const s of n)i.push([o,s.y0]),o=Math.max(o,s.y1);return i.push([o,e.y1]),i.filter(([s,r])=>r-s>_0)}const pB=[([e,t])=>[e,t],([e,t])=>[-e,t],([e,t])=>[t,e],([e,t])=>[-t,-e]];function mB(e,t){return pB.flatMap(n=>{const i=s=>{const[[r,a],[c,l]]=[n([s.x0,s.y0]),n([s.x1,s.y1])];return{x0:Math.min(r,c),y0:Math.min(a,l),x1:Math.max(r,c),y1:Math.max(a,l),ceiling:s.ceiling}},o=i(e);return dB(o,t.map(i)).map(([s,r])=>({from:n([o.x1,s]),to:n([o.x1,r]),normal:n([1,0])}))})}const ii=le,vn=cn,gB=5.6,_B=1.2,MB=.4,g2=[5,9],vB=.3,xB=9,kM=4;function vc(e){const[t,n]=e;return[(t+.5)*ii,(n+.5)*ii]}function M0(e,t){const[n,i]=t,[o,s]=[Math.floor(n/vn),Math.floor(i/vn)];return nE(e,o,s,n-o*vn,i-s*vn,...vc(t)).role}function fm(e,t){const{surface:n,nodeMap:i}=e,o=i.get(t.from)?.z??0;return s=>rf(t,{surface:n},s,o)}function HM(e,t){const[n,i]=[e.spec.chunksX*vn,e.spec.chunksY*vn];return Array.from({length:n*i},(o,s)=>[s%n,Math.floor(s/n)]).filter(t)}function SB(e,t){const n=new Map(t.map(s=>[s.join(),s])),[i,o]=[e.spec.chunksX*vn,e.spec.chunksY*vn];for(const[s,r]of t)for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const l=[s+a,r+c];!(l[0]>=0&&l[1]>=0&&l[0]<i&&l[1]<o)||n.has(l.join())||["commercial","office"].includes(M0(e,l))&&n.set(l.join(),l)}return[...n.values()]}function yB(e,t){const{project:n,spans:i}=e,o=An(n.nodes,n.edges),s=t.map(vc),r=(l,u,f)=>{const h=s.filter(p=>as(p,u)<f+ii);if(h.length===0)return[];const d=fm(e,l);return[{line:u,half:f,ceiling:Math.min(...h.map(d))-qe-vB}]},a=i.flatMap(l=>r(l.edge,l.pts,l.halfWidth+Yn+MB)),c=n.edges.flatMap(l=>{const u=$n(l)?o.edges.get(l.id)?.centerline:void 0;return u?r(l,u,ci(l.roadProfile)+_B):[]});return[...a,...c].sort((l,u)=>l.ceiling-u.ceiling)}function EB(e,t){const{minZ:n,baseZ:i,topZ:o,hash:s}=e,[r,a]=$p("station_complex").buildLayers("flat_parapet",{minZ:n,baseZ:i,heightMultiplier:1,hash:s,shortSide:ii}).slice(0,2).map(d=>({...d,insetMeters:0})),c=a.zBottom+a.height,l={role:"lower",moduleId:"lower_sign",zBottom:c,repeatY:1,insetMeters:0};if(t<o){const d=Math.min(t,i+g2[1])-c;return d>.4?[r,a,{...l,height:d}]:[r,a]}const u=c+Da,f=Math.max(1,Math.round((o-zl-u)/Da)),h=o-zl;return[r,a,{...l,height:Da},{role:"mid",moduleId:"mid_office",zBottom:u,height:h-u,repeatY:f,insetMeters:0},{role:"crown",moduleId:"crown_parapet",zBottom:h,height:zl,repeatY:1,insetMeters:0}]}function TB(e,t,n,i){const[o,s]=t,[r,a]=[Math.min(...n.map(f=>f.x0)),Math.max(...n.map(f=>f.x1))],[c,l]=[Math.min(...n.map(f=>f.y0)),Math.max(...n.map(f=>f.y1))],{ceiling:u}=n[0];return{kind:"station_complex",footprintShape:"tetromino_l",cx:o,cy:s,bx:Math.floor(r/ii)-o*vn,by:Math.floor(c/ii)-s*vn,x:(r+a)/2,y:(c+l)/2,w:a-r,d:l-c,baseZ:e.baseZ,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:EB(e,u),collisionParts:n.map(f=>({x:(f.x0+f.x1)/2,y:(f.y0+f.y1)/2,w:f.x1-f.x0,d:f.y1-f.y0})),...u<e.topZ?{underDeck:!0}:{roofEdges:i}}}function AB(e,t,n){const i=t.map(c=>e.surface?.meshHeightAt(...vc(c))??0),o=i.reduce((c,l)=>c+l,0)/i.length,{name:s}=n[0],r=us(s.length,s.codePointAt(0)??0,0,e.project.spec.seed),a=n.map(({edge:c,pts:l,form:u})=>Math.max(...l.map(fm(e,c)))+(u==="overtrack"?co[1]:gB));return{name:s,minZ:Math.min(...i),baseZ:o,topZ:Math.max(...a,o+12),hash:r}}function zM(e,t){return e.flatMap(n=>mB(n,t))}function wB(e,t,n){const i=new Map;for(const o of t){const{from:s,to:r,normal:a}=o,c=Math.hypot(r[0]-s[0],r[1]-s[1]),l=[(s[0]+r[0])/2+a[0]*kM,(s[1]+r[1])/2+a[1]*kM];if(c<xB||n.some(f=>lB(l,f)))continue;const u=a.join();c>(i.get(u)?.length??0)&&i.set(u,{wall:o,length:c})}return[...i.values()].map(({wall:{from:o,to:s,normal:r},length:a})=>({style:"gate",name:e.name,x:(o[0]+s[0])/2+r[0]*.3,y:(o[1]+s[1])/2+r[1]*.3,z:e.baseZ+5.6,facing:Math.atan2(r[1],r[0]),width:Math.min(12,a*.75),height:2.4}))}function bB(e,t,n,i){const{project:o,nodeMap:s}=e,r=t.filter(d=>!OD(o,s,...vc(d)));if(r.length===0)return;const a=AB(e,r,n),c=yB(e,r),u=r.map(([d,p])=>({x0:d*ii,y0:p*ii,x1:(d+1)*ii,y1:(p+1)*ii,ceiling:1/0})).flatMap(d=>c.reduce((p,m)=>p.flatMap(g=>hB(g,m)),[d])).filter(d=>d.ceiling>=a.baseZ+g2[0]),f=u.filter(d=>d.ceiling===1/0);for(const d of RB(u)){const p=_2(i,d.cell);for(const m of new Set(d.pieces.map(g=>g.ceiling))){const g=BM(d.pieces.filter(_=>_.ceiling===m));p.buildings.push(TB(a,d.cell,g,zM(g,f)))}}const h=BM(f);i.structure.signs.push(...wB(a,zM(h,h),c))}function RB(e){const t=new Map;for(const n of e){const i=[Math.floor(n.x0/Le),Math.floor(n.y0/Le)],o=t.get(i.join())??{cell:i,pieces:[]};o.pieces.push(n),t.set(i.join(),o)}return[...t.values()]}function _2(e,t){const n=e.chunks.get(t.join())??{cells:[],buildings:[]};return e.chunks.set(t.join(),n),n}function GM(e,t){const{pts:n}=t,i=vc(e),o=as(i,n);return o>=t.halfWidth+Yn+ii/2?!1:[n,[...n].reverse()].every(([s,r])=>{const a=Math.hypot(i[0]-s[0],i[1]-s[1])-o<1e-6,c=(i[0]-s[0])*(r[0]-s[0])+(i[1]-s[1])*(r[1]-s[1]);return!a||c>=0})}function CB(e,t){const{project:n,spans:i}=e,o=HM(n,a=>M0(n,a)==="station"),s=HM(n,a=>i.some(c=>GM(a,c))&&!["park","water"].includes(M0(n,a))),r=new Map([...s,...o].map(a=>[a.join(),a]));return Qp([...r.values()]).flatMap(a=>{const c=i.filter(u=>a.some(f=>GM(f,u)));if(c.length===0)return[];const l=SB(n,a);return bB(e,l,c,t),l})}const WM=new WeakMap;function M2(e,t,n){const i=EE(e);if(i.length===0)return;const o=[e.nodes,e.tileRoles,e.zoningAreas,e.spec,n],s=WM.get(e.edges);if(s?.inputs.every((c,l)=>c===o[l]))return s.plan;const r={project:e,nodeMap:t,surface:n,spans:i},a={chunks:new Map,structure:{solids:[],signs:[]}};for(const[c,l]of CB(r,a)){const u=[Math.floor(c/vn),Math.floor(l/vn)];_2(a,u).cells.push([c-u[0]*vn,l-u[1]*vn])}for(const c of i){const{solids:l,signs:u}=cB(c,fm(r,c.edge));a.structure.solids.push(...l),a.structure.signs.push(...u)}return WM.set(e.edges,{inputs:o,plan:a}),a}function IB(e,t,n,i,o,s){const r=s.stationPlan?.chunks.get(`${i},${o}`);if(r){for(const[a,c]of r.cells)Fa(n,a,c,[1,1],"plaza"),Ua(e,t,i,o,a,c,[1,1],s);s.skipBuildings||s.buildings.push(...r.buildings)}}const LB=1,PB=2,DB=4,NB=8;function OB(e,t,n,i){return(e?LB:0)|(t?PB:0)|(n?DB:0)|(i?NB:0)}const UB={3:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:-1},12:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:1},5:{x0:0,y0:-1,x1:0,y1:1,nx:-1,ny:0},10:{x0:0,y0:-1,x1:0,y1:1,nx:1,ny:0}},FB={1:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1}],14:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:1}],2:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1}],13:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:1}],4:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],11:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:1}],8:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}],7:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:1}],6:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1},{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],9:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1},{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}]},xh=6;function BB(e){const t=e&15,n=UB[t];if(n)return[{...n}];const i=[];for(const o of FB[t]??[])for(let s=0;s<xh;s++){const r=o.a0+(o.a1-o.a0)*s/xh,a=o.a0+(o.a1-o.a0)*(s+1)/xh,c=(r+a)*.5;i.push({x0:o.ox+Math.cos(r),y0:o.oy+Math.sin(r),x1:o.ox+Math.cos(a),y1:o.oy+Math.sin(a),nx:Math.cos(c)*o.sign,ny:Math.sin(c)*o.sign})}return i}function fl(e,t,n){const i=Math.max(0,Math.min(e.length-1,n)),o=e[i];return o[Math.max(0,Math.min(o.length-1,t))]}function kB(e,t,n,i){return e==="plaza"?c2(t,n,i):am(t,n,i)}function HB(e,t,n,i,o){const s=[fl(n,i,o),fl(n,i+1,o),fl(n,i,o+1),fl(n,i+1,o+1)],[r,a,c,l]=s.map(v=>v==="water"),u=OB(r,a,c,l);if(u===0)return null;const f=le,h=(i+1)*f,d=(o+1)*f,p=f*.5,m=[[h-p,d-p],[h+p,d-p],[h-p,d+p],[h+p,d+p]],g=m.map(([v,b])=>So(t,v,b)),_=s.findIndex(v=>v!=="water"),M=_>=0?kB(s[_],m[_][0],m[_][1],e.spec.seed):am(h,d,e.spec.seed),x=So(t,h,d);return{cx:h,cy:d,size:f,mask:u,mode:s.includes("park")?"park_curve":"plaza_wall",zLand:x+cu,zWater:x+l2,zCorners:g,landColorHex:M}}function v2(e,t,n){const i=[];if(!n)return i;const o=n[0].length,s=n.length;for(let r=-1;r<s;r++)for(let a=-1;a<o;a++){const c=HB(e,t,n,a,r);c&&i.push(c)}return i}function ff(e){return e.terrainCells.length>0?Ei(e):void 0}function x2(e){return{...e,buildings:[],parkingLots:[],parkPads:[],plazaPads:[],waterPads:[],waterShoreCurves:[],dualWaterCells:[],riverStrips:[],grassClumps:[],parkTrees:[],retainingWalls:[]}}function S2(e){return Array.from({length:e.spec.chunksY*cn},()=>Array(e.spec.chunksX*cn).fill("plaza"))}function*y2(e,t,n,i,o){for(let s=0;s<e.spec.chunksY;s++)for(let r=0;r<e.spec.chunksX;r++)o&&!o.has(`${r},${s}`)||(JB(e,t,n,r,s,i),yield)}function zB(e,t,n){if(!e)return!1;if(e.evaluate(t,n).slopeRadians>.25)return!0;const{minZ:i,maxZ:o}=r2(e,t,n,le*.9,le*.9);return o-i>=1.5}const GB=new Set(["paint_shop","crusher"]),WB=6;function VB(e,t,n,i,o){const s=cn,r=le,a=WB;for(const c of e.objects??[]){if(!GB.has(c.kind))continue;const l=yr(c.x-a,c.x+a,r).filter(f=>Math.floor(f/s)===t),u=yr(c.y-a,c.y+a,r).filter(f=>Math.floor(f/s)===n);for(const f of u)for(const h of l){const d=(f-n*s)*s+(h-t*s);i[d]=1,o[d]=1}}}function XB(e,t,n,i,o,s,r,a){const c=r*cn+s,[l,u]=tf(i,o,s,r),f=Fp(e,n,l,u),h=zB(t,l,u),d=nE(e,i,o,s,r,l,u);a.roles[c]=d.role,a.zoneIds[c]=d.zoneId,a.heightMults[c]=d.heightMultiplier,a.streetscapes[c]=d.streetscape,a.graphBlocked[c]=f.blocked?1:0,a.steepSlope[c]=h?1:0,a.blocked[c]=f.blocked||d.role!=="water"&&d.role!=="plaza"&&h?1:0,a.facings[c]=FD(f.bestNormal.nx,f.bestNormal.ny)}function YB(e,t,n,i,o){const s=cn,r=s*s,a={blocked:new Uint8Array(r),graphBlocked:new Uint8Array(r),steepSlope:new Uint8Array(r),occupied:new Uint8Array(r),roles:[],zoneIds:[],streetscapes:[],heightMults:new Float32Array(r),facings:new Float32Array(r),surfaceKinds:[]};for(let c=0;c<s;c++)for(let l=0;l<s;l++)XB(e,t,n,i,o,l,c,a);return VB(e,i,o,a.blocked,a.graphBlocked),a}function $B(e,t){for(const n of t.buildings)for(const i of n.collisionParts)if(v1(e,i,.2))return!0;for(const n of t.parkingLots)if(v1(e,n,.2))return!0;return!1}function ZB(e,t,n){if(fN(e,t)){const i={x:e.x,y:e.y,w:e.w,d:e.d},o=cN(i,n.roadSegments),s=n.carriagewayMask!==void 0&&f0(n.carriagewayMask,i.x,i.y,i.w*.5,i.d*.5);if(o!==null&&!s&&!$B(i,n)){n.parkingLots.push(pN({cx:e.cx,cy:e.cy,bx:e.bx,by:e.by,x:e.x,y:e.y,w:e.w,d:e.d,baseZ:e.baseZ,facingRad:o,hash:t}));return}}n.buildings.push(e)}function KB(e,t,n,i,o,s,r,a,c){const l=cn,u=a*l+r;if(i.occupied[u])return;const f=i.roles[u],h=us(o*l+r,s*l+a,f.length,e.spec.seed);if(i.graphBlocked[u]){Fa(i,r,a,[1,1],"plaza"),Ua(e,n,o,s,r,a,[1,1],c);return}if(f==="water"){F4(n,i,o,s,r,a,c);return}if(i.steepSlope[u]){AM(e,t,n,i,o,s,r,a,h,c);return}const d=Wp(xN[f],h);if(d==="park_greenery"){AM(e,t,n,i,o,s,r,a,h,c);return}if(d==="plaza_pavement"){Fa(i,r,a,[1,1],"plaza"),Ua(e,n,o,s,r,a,[1,1],c);return}const p=p4(i,r,a,f,h);if(Fa(i,r,a,p,"plaza"),Ua(e,n,o,s,r,a,p,c),c.skipBuildings)return;const m=i.heightMults[u],g=b4(d,i.streetscapes[u],{span:p,heightMultiplier:m},h),_=y4({project:e,nodeMap:t,surface:n,cx:o,cy:s,bx:r,by:a,span:p,heightMultiplier:m,facingRad:i.facings[u],hash:h,roadSegments:c.roadSegments,grassOut:c.includeVisualDetails?c.grassClumps:void 0},g);for(const[M,x]of _.entries())ZB(x,h+M,c)}function qB(e,t,n,i){const o=i.surfaceGrid;if(!o)return;const s=cn;for(let r=0;r<s;r++){const a=r*s,c=o[n*s+r];for(let l=0;l<s;l++)c[t*s+l]=e.surfaceKinds[a+l]}}function JB(e,t,n,i,o,s){const r=cn,a=YB(e,t,n,i,o),c=s.buildings.length;IB(e,t,a,i,o,s),$4(e,n,t,a,i,o,s);for(let l=0;l<r;l++)for(let u=0;u<r;u++)KB(e,n,t,a,i,o,u,l,s);s.includeVisualDetails&&vN(s.buildings.slice(c)),qB(a,i,o,s)}function xc(e,t){const n=E2(e,t);let i=n.next();for(;!i.done;)i=n.next();return i.value}function QB(e,t,n,i){i.stationPlan=M2(e,t,n),i.includeVisualDetails&&i.stationPlan&&(i.stations=i.stationPlan.structure)}function*E2(e,t){const n=t?.includeVisualDetails??!0,i=t?.cachedSurface??ff(e),o=new Map(e.nodes.map(l=>[l.id,l])),s=e.precomputed,r=t?.cachedDualWaterCells??s?.dualWaterCells,a=!!t?.skipGlobalWaterAndWalls,c=x2({includeVisualDetails:n,roadSegments:gE(e,o),surfaceGrid:n&&!r?S2(e):null});if(r&&(c.dualWaterCells=r.slice()),c.carriagewayMask=t?.cachedCarriagewayMask,QB(e,o,i,c),n){const l=Hp(e.nodes,e.edges,i);l&&(c.riverStrips=K5(l)),c.carriagewayMask??=uf(e,i),a||(c.retainingWalls=u2(e,i))}return yield*y2(e,i,o,c,t?.chunkKeysFilter),!r&&!a&&(c.dualWaterCells=v2(e,i,c.surfaceGrid)),c.surfaceGrid=null,delete c.stationPlan,c}const VM=new WeakMap;function T2(e){const t=VM.get(e);if(t&&t.nodesRef===e.nodes&&t.edgesRef===e.edges&&t.cellsRef===e.terrainCells&&t.tileRolesRef===e.tileRoles)return t.grid;const n=ff(e),i=new Map(e.nodes.map(a=>[a.id,a])),o=S2(e),s=x2({includeVisualDetails:!1,skipBuildings:!0,roadSegments:gE(e,i),surfaceGrid:o});s.stationPlan=M2(e,i,n);const r=y2(e,n,i,s);for(;!r.next().done;);return VM.set(e,{nodesRef:e.nodes,edgesRef:e.edges,cellsRef:e.terrainCells,tileRolesRef:e.tileRoles,grid:o}),o}function jB(e){if(e.precomputed?.dualWaterCells)return e.precomputed.dualWaterCells;const t=ff(e);return v2(e,t,T2(e))}function gQ(e){const t=ff(e),n=xc({...e,precomputed:void 0}),i=e.objects?.map(o=>o.heightMode==="manual"||!t?o:{...o,z:t.meshHeightAt(o.x,o.y)});return{...e,objects:i,precomputed:{objectZPrebaked:!0,dualWaterCells:n.dualWaterCells}}}function A2(e,t,n,i,o){return o==="rounded_barrel"?lm(e,t,n,i):nf(e,t,n,i)}function w2(e,t){return t.customBox?[t.customBox]:e.footprintShape.startsWith("tetromino_")&&e.collisionParts.length>0?e.collisionParts:[{x:e.x,y:e.y,w:e.w,d:e.d}]}function b2(e,t,n){if(!t.customBox&&e.footprintPolygon&&e.footprintPolygon.length>=3)return of(e.footprintPolygon,t.insetMeters);const i=Math.max(1.2,n.w-t.insetMeters*2),o=Math.max(1.2,n.d-t.insetMeters*2),s=t.customBox?"box":e.footprintShape;return A2(n.x,n.y,i,o,s)}function hm(e){const t=e.layers[e.layers.length-1];return t?t.zBottom+t.height:e.baseZ}function R2(e){const t=e.layers[e.layers.length-1];return t?w2(e,t).map(n=>b2(e,t,n)):[]}function C2(e){return e.layers.reduce((t,n)=>n.role==="ground"||n.role==="lower"||n.role==="mid"?t+n.repeatY:t,0)}const tk={concrete:12434356,urethane_gray:10988978,urethane_green:6262144,sheet:13225423},ek=[["concrete",.4],["urethane_gray",.3],["urethane_green",.08],["sheet",.22]],XM=.92,nk=1.06,ik=13816009,ok=.7;function sk(e){let t=0;for(const[n,i]of ek)if(t+=i,e<t)return n;return"sheet"}function rk(e,t){const n=i=>Math.min(255,Math.round((e>>i&255)*t));return n(16)<<16|n(8)<<8|n(0)}function dm(e){const t=kr((N2(e)^795548986)>>>0),n=sk(t()),i=XM+t()*(nk-XM),o=t()<ok?ik:e.colorHex;return{surface:n,colorHex:rk(tk[n],i),penthouseColorHex:o}}const hf=.6,hl=.6,ak=32,ck=3.5,YM=3,v0=.6,lk=2,$M=2.4,uk=2.8,hu=1.24,ZM=.76,fk=1.7,du=.05,pu=1,hk=8,dk=200,pk=48,KM=3,qM=1.2,mk=2.2,JM=10,QM=20,gk=31,_k=45,Mk=.5,vk=.1,xk=2,Sk=400,yk=.3,Ek=.15,Tk=[1,.9,.8,.7,.6,.5],Ak=[1,.85,.7,.55],x0=1.65,mu=1,gu=10*Math.PI/180,I2=.8,wk=12,bk=4,Rk=5,Ea=.3,Ck=1.5,Ik=1,Lk=["shibuya","akihabara","shinjuku"],jM=[15680580,3900150,16096779,1096065,14870768,15485081];function pm(e){return e.roofShape==="flat_parapet"||e.roofShape==="stepped_crown"}function mm(e,t){const n=Fe(e)>=0?1:-1;let i=Number.POSITIVE_INFINITY;for(let o=0;o<e.length;o++){const[s,r]=e[o],[a,c]=e[(o+1)%e.length],l=Math.hypot(a-s,c-r);if(l<1e-9)continue;const u=((a-s)*(t[1]-r)-(c-r)*(t[0]-s))/l;i=Math.min(i,u*n)}return i}function L2(e,t,n){return[[n.x0,n.y0],[n.x1,n.y0],[n.x1,n.y1],[n.x0,n.y1]].every(o=>mm(e.rings[t],o)>=hf-1e-9)?e.taken.every(o=>o.ring!==t||n.x1+hl<=o.x0||o.x1+hl<=n.x0||n.y1+hl<=o.y0||o.y1+hl<=n.y0):!1}function Ss(e,t,n){const{minX:i,minY:o,maxX:s,maxY:r}=Qe(e.rings[t]),a=n.w+(n.aisleX??0),c=n.d+(n.aisleY??0);for(const l of Array.from({length:ak},()=>e.rand)){const u=i+l()*Math.max(0,s-i-a),f=o+l()*Math.max(0,r-o-c),h={x0:u,y0:f,x1:u+a,y1:f+c};if(L2(e,t,h))return e.taken.push({ring:t,...h}),[u+n.w/2,f+n.d/2]}return null}function Sc(e){return e==="office_building"||e==="commercial_building"}function Pk(e){let t=0;return e.forEach((n,i)=>{Math.abs(Fe(n))>Math.abs(Fe(e[t]))&&(t=i)}),t}function Dk(e,t,n){if(t.b.roofShape!=="flat_parapet"||t.floors<4)return null;const i=Math.abs(Fe(e.rings[t.main]))*(.08+e.rand()*.07),o=1+e.rand();let s=Math.max(YM,Math.sqrt(i*o)),r=Math.max(YM,i/s);e.rand()<.5&&([s,r]=[r,s]);const a=Ss(e,t.main,{w:s,d:r});if(!a)return null;const c={kind:"penthouse",x:a[0],y:a[1],w:s,d:r,z:t.z,h:ck,ring:t.main,colorHex:t.finish.penthouseColorHex};return n.push(c),c}function Nk(e,t,n,i){if(t.floors<4||t.floors>9||e.rand()>=.5)return;const o=e.rand()<.5?3:2,s=2,r=v0+lk;if(n&&n.w>=o+.4&&n.d>=s+.4){const c=n.z+n.h;i.push({kind:"water_tank",x:n.x,y:n.y,w:o,d:s,z:c,h:r,ring:n.ring});return}const a=Ss(e,t.main,{w:o,d:s});a&&i.push({kind:"water_tank",x:a[0],y:a[1],w:o,d:s,z:t.z,h:r,ring:t.main})}function Ok(e){return e.floors<10||!Sc(e.b.kind)?0:e.roofArea*e.floors>5e3?2:1}function Uk(e){const t=e.roofArea*e.floors;return e.floors<5||!Sc(e.b.kind)||t<2e3?0:t>6e3?2:1}function Fk(e,t){return e.b.kind==="mansion_building"?1+Math.floor(t()*2):Math.min(pk,Math.max(2,Math.round(e.roofArea*e.floors/dk)))}function gm(e,t,n){const i=Ss(e.ctx,t,n);return i?{c:i,ring:e.itemRing??t}:null}function _m(e,t,n){const i=Array.from({length:e},n).filter(o=>o!==null);return t.push(...i),e-i.length}function S0(e,t,n,i){const o={w:$M,d:$M};return _m(i,n,()=>{const s=gm(e,e.rings[0],o);return s&&{kind:"cooling_tower",x:s.c[0],y:s.c[1],...o,z:t.z,h:uk,ring:s.ring}})}function P2(e,t,n,i){return _m(i,n,()=>{const o=e.ctx.rand()<.5?{w:KM,d:qM}:{w:qM,d:KM},s=gm(e,e.rings[0],o);return s&&{kind:"cubicle",x:s.c[0],y:s.c[1],...o,z:t.z,h:mk,ring:s.ring}})}function y0(e,t,n,i){let o=0;const s=Math.ceil(i/D2(e)),r=Array.from({length:s},(a,c)=>Math.ceil((i-c)/s));for(const[a,c]of r.entries()){const l=e.ctx.rand()<.5?"x":"y",u=Hk(c,l),f=gm(e,e.rings[a%e.rings.length],u);f?n.push({kind:"ac_row",x:f.c[0],y:f.c[1],w:u.w,d:u.d,z:t.z,h:fk,ring:f.ring,units:c,axis:l}):o+=c}return o}function D2(e){const{minX:t,minY:n,maxX:i,maxY:o}=Qe(e.ctx.rings[e.rings[0]]),s=Math.min(i-t,o-n)-2*hf;return Math.max(1,Math.min(hk,Math.floor((s+du)/(hu+du))))}function Bk(e,t,n){const i=t.z-t.b.baseZ;if(!Sc(t.b.kind)||i<gk)return;let o=[];i>=_k?o=[QM,JM]:e.rand()<Mk&&(o=[JM]);for(const s of o){const r=Ss(e,t.main,{w:s,d:s});if(!r)continue;const a=s===QM?"H":"R";n.push({kind:"helipad",x:r[0],y:r[1],w:s,d:s,z:t.z,h:vk,ring:t.main,mark:a});return}}function kk(e,t,n,i){const o=Math.abs(Fe(e.rings[t.main]));if(!Sc(t.b.kind)||o<Sk)return i;const s=o*(yk+e.rand()*Ek),r=1+e.rand()*.6;let a=Math.sqrt(s*r),c=s/a;e.rand()<.5&&([a,c]=[c,a]);for(const l of Tk){const u=Ss(e,t.main,{w:a*l,d:c*l});if(!u)continue;const f=a*l,h=c*l;n.push({kind:"mech_yard",x:u[0],y:u[1],w:f,d:h,z:t.z,h:xk,ring:t.main});const p={ctx:{rings:[[[u[0]-f/2,u[1]-h/2],[u[0]+f/2,u[1]-h/2],[u[0]+f/2,u[1]+h/2],[u[0]-f/2,u[1]+h/2]]],rand:e.rand,taken:[]},rings:[0],itemRing:t.main},m=n.length,g=Math.min(i.acUnits,D2(p)),_=y0(p,t,n,g),M=S0(p,t,n,i.towers),x=P2(p,t,n,i.cubicles),v=_+y0(p,t,n,i.acUnits-g);for(let b=m;b<n.length;b++)n[b].inYard=!0;return{towers:M,cubicles:x,acUnits:v}}return i}function Hk(e,t){const n=e*hu+(e-1)*du;return t==="x"?{w:n,d:ZM,aisleY:pu}:{w:ZM,d:n,aisleX:pu}}function zk(e,t,n){if(!Sc(t.b.kind)||e.rand()>=.25)return;const i=1+Math.floor(e.rand()*3),o=mu*Math.cos(gu);_m(i,n,()=>{const s=2+Math.floor(e.rand()*3);for(const r of Xn(4+Math.floor(e.rand()*7),2,-2)){const a=r*x0,c=s*o+(s-1)*I2,l=Ss(e,t.main,{w:a,d:c});if(!l)continue;const u=mu*Math.sin(gu)+.3;return{kind:"solar_array",x:l[0],y:l[1],w:a,d:c,z:t.z,h:u,ring:t.main,rows:s,modules:r}}return null})}function Gk(e,t,n){if(t.b.kind!=="commercial_building"||t.roofArea<200||e.rand()>=.2)return;const i=Math.abs(Fe(e.rings[t.main]))*(.2+e.rand()*.15),o=1+e.rand();for(const s of Ak){const r=Math.sqrt(i*o)*s,a=i/Math.sqrt(i*o)*s,c=Ss(e,t.main,{w:r,d:a});if(c){n.push({kind:"green_roof",x:c[0],y:c[1],w:r,d:a,z:t.z,h:.15,ring:t.main});return}}}function Wk(e){const t=Math.sin(e),n=Math.cos(e);return Math.abs(t)>=Math.abs(n)?[Math.sign(t),0]:[0,Math.sign(n)]}function Vk(e,t,n){if(t.b.kind!=="commercial_building"||t.floors<4||!Lk.some(r=>t.biome.includes(r))||e.rand()>=.35)return;const i=Wk(t.b.facingRad),o=Xk(e.rings[t.main],i),s=jM[Math.floor(e.rand()*jM.length)];for(const r of Xn(Math.min(o.span-2,wk),bk,-1)){const a=o.alongX?r:o.depth,c=o.alongX?o.depth:r,l={x0:o.cx-a/2,y0:o.cy-c/2,x1:o.cx+a/2,y1:o.cy+c/2};if(!L2(e,t.main,l))continue;e.taken.push({ring:t.main,...l});const u=Rk+1;n.push({kind:"billboard",x:o.cx,y:o.cy,w:a,d:c,z:t.z,h:u,ring:t.main,facing:i,colorHex:s});return}}function Xk(e,t){const{minX:n,minY:i,maxX:o,maxY:s}=Qe(e),r=t[1]!==0,a=t[0]+t[1],c=Ea+Ck,l=r?i:n,u=r?s:o,f=(a>0?u:l)-a*(Ik+c/2),h=(r?o-n:s-i)-2*hf;return{cx:r?(n+o)/2:f,cy:r?f:(i+s)/2,alongX:r,span:h,depth:c}}function N2(e){return(Math.imul(Math.round(e.x*10),73856093)^Math.imul(Math.round(e.y*10),19349663)^1540483477)>>>0}function Mm(e,t={}){if(!pm(e)||e.underDeck)return null;const n=R2(e).filter(p=>p.length>=3);if(n.length===0)return null;const i=hm(e),o={rings:n,rand:kr(N2(e)),taken:[]};if(e.roofShape==="stepped_crown"){const p=e.w*.55/2,m=e.d*.55/2;o.taken.push({ring:0,x0:e.x-p,y0:e.y-m,x1:e.x+p,y1:e.y+m})}const s=n.reduce((p,m)=>p+Math.abs(Fe(m)),0),r=dm(e),a=C2(e),c={b:e,floors:a,roofArea:s,main:Pk(n),z:i,biome:t.biome??"",finish:r},l=[];Vk(o,c,l),Bk(o,c,l);const u={towers:Ok(c),cubicles:Uk(c),acUnits:Fk(c,o.rand)},f=Dk(o,c,l);Gk(o,c,l);const h=kk(o,c,l,u),d={ctx:o,rings:[c.main]};return S0(d,c,l,h.towers),P2(d,c,l,h.cubicles),Nk(o,c,f,l),y0({ctx:o,rings:n.map((p,m)=>m)},c,l,h.acUnits),zk(o,c,l),e.kind==="station_complex"&&s>=1e3&&(S0(d,c,l,2),f&&f.w>=9&&f.d>=5&&!l.some(p=>p.z>i)&&(f.ventBank=!0)),{rings:n,z:i,surface:r.surface,surfaceColorHex:r.colorHex,roofColorHex:e.roofColorHex,wallColorHex:e.colorHex,items:l,...e.roofEdges?{edges:e.roofEdges}:{}}}const Ko=.24;function Yk(e,t){return{x0:Math.min(e[0],t[0])-Ko,x1:Math.max(e[0],t[0])+Ko,y0:Math.min(e[1],t[1])-Ko,y1:Math.max(e[1],t[1])+Ko}}function $k(e,t,n){const i=t.kind==="ac_row"?t.axis:void 0;if(t===n&&!i)return!1;const o=i==="y",s=i==="x",r=t.x+t.w/2,a=t.y+t.d/2,c=t===n&&o?r:r-t.w,l=t===n&&s?a:a-t.d;return e.x1>c&&e.y1>l&&e.x0<r+(o?pu:0)&&e.y0<a+(s?pu:0)}function*Zk(e,t){const{x:n,y:i,w:o,d:s}=t,r=o/2+Ko+.1,a=s/2+Ko+.1;for(const c of[0,1.5,3,6,10,15]){const l=n-r-c,u=i-a-c;yield[[e[0],u],[n,u]],yield[[l,e[1]],[l,i]];for(const f of[-1,1]){const h=n+f*(r+c),d=i+f*(a+c);yield[[h,e[1]],[h,i-a],[n,i-a]],yield[[e[0],d],[n-r,d],[n-r,i]]}}}function Kk(e,t,n){if(t.ring!==n.ring||n.z!==e.z||n.inYard)return[];const i=[t.x,t.y],o=[n.x,n.y],s=e.rings[t.ring],r=[[[n.x,t.y]],[[t.x,n.y]]];Math.abs(Fe(s))>=1e3&&r.push(...Zk(i,n));const a=e.items.filter(l=>l!==t&&l.z===e.z),c=l=>a.every(u=>!$k(l,u,n));for(const l of r){if(l.some(h=>mm(s,h)<hf))continue;const u=[i,...l,o],f=u.slice(1).map((h,d)=>Yk(u[d],h)).filter(h=>Math.max(h.x1-h.x0,h.y1-h.y0)>2*Ko+.001);if(f.every(c))return f}return[]}const qk=.36,Jk=.035,Qk=16,jk=.4,tH=6,tv=10,eH={R:[Jt(0,0,1.3,10),Jt(1.3,0,4.6,1.3),[[4.6,0],[5.9,1.3],[5.9,4],[4.6,5.3]],Jt(1.3,4,4.6,5.3),[[2.4,5.3],[3.9,5.3],[6,10],[4.5,10]]],H:[Jt(0,0,1.3,10),Jt(4.7,0,6,10),Jt(1.3,4.35,4.7,5.65)]};function nH(e,t,n){const i=qk*n,o=i-Jk*n,s=Qk,r=(a,c)=>[e+a*Math.cos(c/s*Math.PI*2),t+a*Math.sin(c/s*Math.PI*2)];return Array.from({length:s},(a,c)=>[r(i,c),r(i,c+1),r(o,c+1),r(o,c)])}function iH(e,t,n,i){const o=jk*i/tv;return eH[e].map(s=>s.map(([r,a])=>[t+(r-tH/2)*o,n+(a-tv/2)*o]))}function He(e,t,n){(e.details??=[]).push({first:e.positions.length/9-t,count:t,kind:n})}const oH={low:2e3,medium:6e3,high:12e3},dl=3,sH=.08,rH=.03,aH=.75,O2=.6,hs=.3,cH=14473940,U2=.05,lH=.58,uH=.06,fH=.07,hH=.08,ev={deck:4173467,mark:14707260},dH=.1,pH=35,F2=.3,mH=2.5,ze={acBody:14210508,fan:3816770,tank:15129792,tankSeam:11905936,steel:7041144,towerBody:11452362,towerStack:9413552,solarFrame:12633804,solarCell:2043740,green:6261308,greenRim:13222576,fence:12172995,cubicle:13159632,vent:5988456};function vm(){return{positions:[],colors:[]}}function se(e,t=1){const[n,i,o]=Si(e);return[Math.min(1,n*t),Math.min(1,i*t),Math.min(1,o*t)]}function yo(e,t,n,i,o){e.positions.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2]),e.colors.push(o[0],o[1],o[2])}function Ke(e,t,n,i){for(let o=1;o+1<t.length;o++)yo(e,[t[0][0],n,t[0][1]],[t[o][0],n,t[o][1]],[t[o+1][0],n,t[o+1][1]],i)}function Ln(e,t,n,i=n){const o=Jt(t.x0,t.y0,t.x1,t.y1);for(let s=0;s<4;s++){const[r,a]=o[s],[c,l]=o[(s+1)%4];yo(e,[r,t.z0,a],[c,t.z0,l],[c,t.z1,l],n),yo(e,[r,t.z0,a],[c,t.z1,l],[r,t.z1,a],n)}Ke(e,o,t.z1,i)}function B2(e,t,n,i){return Array.from({length:i},(o,s)=>[e+n*Math.cos(s/i*Math.PI*2),t+n*Math.sin(s/i*Math.PI*2)])}function gH(e,t,n,i,o,s){const r=B2(t[0],t[1],n,o);for(let a=0;a<o;a++){const c=r[a],l=r[(a+1)%o];yo(e,[t[0],i,t[1]],[c[0],i,c[1]],[l[0],i,l[1]],s)}}const _H=.25,sa=12,nv=.9,Sh=.4,iv=1,to=.2;function k2(e,t=1){return se(e.surfaceColorHex,t)}function MH(e,t){if(e.surface!=="concrete")return;const n=k2(e,aH),i=e.z+rH;for(const o of e.rings)for(const s of vH(o)){const r=LH(s,o);r.length>0&&Ke(t,r,i,n)}}function vH(e){const{minX:t,maxX:n,minY:i,maxY:o}=Qe(e),s=sH/2,r=[];for(const a of Xn(t+dl,n-.001,dl))r.push(Jt(a-s,i-1,a+s,o+1));for(const a of Xn(i+dl,o-.001,dl))r.push(Jt(t-1,a-s,n+1,a+s));return r}function xH(e,t,n){const i=li(t,t.z,t.z+t.h);if(Ln(e,i,se(t.colorHex??n.wallColorHex),k2(n)),He(e,10,7),!t.ventBank)return;const o=t.z+t.h+1.25;Ln(e,li({...t,w:7.8,d:2.8},t.z+t.h,o),se(ze.towerBody)),He(e,10,2);for(const s of[t.x-2.55,t.x,t.x+2.55])Ke(e,Jt(s-1.12,t.y-1.12,s+1.12,t.y+1.12),o+.02,se(ze.fan)),He(e,2,1)}function SH(e,t){const n=li(t,t.z,t.z);Ke(e,Jt(n.x0,n.y0,n.x1,n.y1),t.z+uH,se(ev.deck)),He(e,2,10);const i=se(ev.mark);for(const o of nH(t.x,t.y,t.w))Ke(e,o,t.z+fH,i);for(const o of iH(t.mark??"R",t.x,t.y,t.w))Ke(e,o,t.z+hH,i)}function H2(e){const t=li(e,e.z,e.z+e.h),n=dH;return[{...t,y1:t.y0+n},{...t,y0:t.y1-n},{...t,y0:t.y0+n,y1:t.y1-n,x1:t.x0+n},{...t,y0:t.y0+n,y1:t.y1-n,x0:t.x1-n}]}function yH(e,t){const n=se(ze.fence);for(const i of H2(t))Ln(e,i,n,se(ze.fence,1.1))}function EH(e,t){const n=t.z+t.h;Ln(e,li(t,t.z,n),se(ze.cubicle)),He(e,10,8);const i=se(ze.vent),o=t.w>=t.d,s=(o?t.w:t.d)/2-.2;for(const r of[-.25,.25]){const a=o?Jt(t.x-s,t.y+r-.075,t.x+s,t.y+r+.075):Jt(t.x+r-.075,t.y-s,t.x+r+.075,t.y+s);Ke(e,a,n+.01,i)}}function li(e,t,n,i=0){return{x0:e.x-e.w/2+i,y0:e.y-e.d/2+i,x1:e.x+e.w/2-i,y1:e.y+e.d/2-i,z0:t,z1:n}}function TH(e,t){const n=t.z+t.h;Ln(e,li(t,t.z,t.z+v0,.1),se(ze.steel)),Ln(e,li(t,t.z+v0,n),se(ze.tank)),He(e,10,8);const i=t.x-t.w/2,o=t.y-t.d/2,s=se(ze.tankSeam);for(let r=1;r<Math.round(t.w);r++)Ke(e,Jt(i+r-.03,o,i+r+.03,o+t.d),n+.01,s);for(let r=1;r<Math.round(t.d);r++)Ke(e,Jt(i,o+r-.03,i+t.w,o+r+.03),n+.01,s)}function AH(e,t){const n=t.z+t.h-Sh;Ln(e,li(t,t.z,n),se(ze.towerBody)),He(e,10,2);const i=B2(t.x,t.y,nv,sa),o=se(ze.towerStack);for(let s=0;s<sa;s++){const r=i[s],a=i[(s+1)%sa],c=n+Sh;yo(e,[r[0],n,r[1]],[a[0],n,a[1]],[a[0],c,a[1]],o),yo(e,[r[0],n,r[1]],[a[0],c,a[1]],[r[0],c,r[1]],o)}gH(e,[t.x,t.y],nv-.05,n+Sh-.05,sa,se(ze.fan)),He(e,sa,1)}function wH(e,t){const n=t.z+t.h;Ln(e,li(t,t.z,n),se(ze.acBody)),He(e,10,2);const i=se(ze.fan),o=t.axis==="x",s=(o?t.x-t.w/2:t.y-t.d/2)+hu/2;for(let r=0;r<(t.units??0);r++){const a=s+r*(hu+du);for(const c of[-.3,.3]){const l=o?[a+c,t.y]:[t.x,a+c],u=_H;Ke(e,Jt(l[0]-u,l[1]-u,l[0]+u,l[1]+u),n+.01,i),He(e,2,1)}}}function ov(e,t,n,i,o){const[s,r,a,c]=t;yo(e,[s,i,c],[a,i,c],[a,n,r],o),yo(e,[s,i,c],[a,n,r],[s,n,r],o)}function bH(e,t){const n=mu*Math.cos(gu),i=mu*Math.sin(gu),o=t.z+.3,s=t.x-t.w/2,r=se(ze.solarFrame),a=se(ze.solarCell);for(let c=0;c<(t.rows??0);c++){const l=t.y-t.d/2+c*(n+I2),u=l+n;ov(e,[s,l,s+t.w,u],o+i,o,r);for(let f=0;f<(t.modules??0);f++){const h=s+f*x0;ov(e,[h+.03,l+.03,h+x0-.03,u-.03],o+i+.01,o+.01,a),He(e,2,11)}}}function RH(e,t){const n=li(t,t.z,t.z);Ke(e,Jt(n.x0,n.y0,n.x1,n.y1),t.z+.1,se(ze.greenRim)),Ke(e,Jt(n.x0+.15,n.y0+.15,n.x1-.15,n.y1-.15),t.z+t.h,se(ze.green)),He(e,2,9)}function pl(e,t,n,i){const o=e.facing??[0,1],s=Math.abs(o[1]),r=Math.abs(o[0]),a=[e.x+s*t[0]+o[0]*n[0],e.x+s*t[1]+o[0]*n[1]],c=[e.y+r*t[0]+o[1]*n[0],e.y+r*t[1]+o[1]*n[1]];return{x0:Math.min(...a),x1:Math.max(...a),y0:Math.min(...c),y1:Math.max(...c),z0:e.z+i[0],z1:e.z+i[1]}}function z2(e){const t=e.facing??[0,1],n=t[1]!==0?e.w:e.d,i=t[1]!==0?e.d:e.w;return{facing:t,width:n,depth:i}}function CH(e,t){const{width:n,depth:i}=z2(t),o=n/2,s=i/2,r=-i/2,a=se(ze.steel);Ln(e,pl(t,[-o,o],[s-Ea,s],[iv,t.h]),se(t.colorHex??14870768)),He(e,10,15);for(const c of[-1,0,1]){const l=[c*(o-to)-to/2,c*(o-to)+to/2];Ln(e,pl(t,l,[r,r+to],[0,t.h]),a),Ln(e,pl(t,l,[r+to,s-Ea],[t.h-to,t.h]),a),Ln(e,pl(t,l,[s-Ea,s-Ea+to],[0,iv]),a)}}function IH(e,t,n){switch(e.kind){case"penthouse":xH(n,e,t);break;case"water_tank":TH(n,e);break;case"cooling_tower":AH(n,e);break;case"ac_row":wH(n,e);break;case"solar_array":bH(n,e);break;case"green_roof":RH(n,e);break;case"helipad":SH(n,e);break;case"mech_yard":yH(n,e);break;case"cubicle":EH(n,e);break;default:CH(n,e)}}function yc(e){return Fe(e)<0?[...e].reverse():[...e]}function LH(e,t){const n=yc(t);let i=[...e];for(let o=0;o<n.length&&i.length>0;o++)i=Vy(i,n[o],n[(o+1)%n.length],1);return i.length>=3?i:[]}function G2(e,t){let n=1,i=0,o=-1;for(let f=0;f<e.length;f++){const h=e[f],d=e[(f+1)%e.length],p=Math.hypot(d[0]-h[0],d[1]-h[1]);p<=o+1e-9||(o=p,n=(d[0]-h[0])/p,i=(d[1]-h[1])/p)}let s=Number.POSITIVE_INFINITY,r=Number.NEGATIVE_INFINITY,a=Number.POSITIVE_INFINITY,c=Number.NEGATIVE_INFINITY;for(const[f,h]of e){const d=f*n+h*i,p=-f*i+h*n;s=Math.min(s,d),r=Math.max(r,d),a=Math.min(a,p),c=Math.max(c,p)}const l=(s+r)/2,u=(a+c)/2;return{cx:l*n-u*i,cy:l*i+u*n,hx:Math.max(0,(r-s)/2-t),hy:Math.max(0,(c-a)/2-t),ux:n,uy:i}}function PH(e,t,n,i=hs){if(e.z>t.z+1e-6||e.kind==="green_roof"||e.kind==="helipad")return;const o=G2(t.rings[e.ring],i),s=e.kind==="mech_yard"?H2(e):[li(e,0,0)];for(const r of s)n.push({poly:Jt(r.x0,r.y0,r.x1,r.y1),z:t.z+U2,h:e.h,clip:o})}function W2(e,t){const n=yc(e),i=n.length,o=n.map((s,r)=>{const a=n[(r+1)%i],c=Math.hypot(a[0]-s[0],a[1]-s[1])||1,l=-(a[1]-s[1])/c,u=(a[0]-s[0])/c;return{a:[s[0]+l*t,s[1]+u*t],d:[a[0]-s[0],a[1]-s[1]]}});return o.map((s,r)=>{const a=o[(r-1+i)%i],c=a.d[0]*s.d[1]-a.d[1]*s.d[0];if(Math.abs(c)<1e-12)return s.a;const l=((s.a[0]-a.a[0])*s.d[1]-(s.a[1]-a.a[1])*s.d[0])/c;return[a.a[0]+a.d[0]*l,a.a[1]+a.d[1]*l]})}function DH(e,t){const n=se(cH),i=e.z+O2;if(e.edges){for(const o of e.edges.map(NH))Ke(t,o,i,n),He(t,2,12);return}for(const o of e.rings){const s=yc(o),r=W2(s,hs);for(let a=0;a<s.length;a++){const c=(a+1)%s.length;Ke(t,[s[a],s[c],r[c],r[a]],i,n),He(t,2,12)}}}function NH(e){const{from:t,to:n,normal:i}=e,o=s=>[s[0]-i[0]*hs,s[1]-i[1]*hs];return yc([t,n,o(n),o(t)])}function OH(e,t){if(!e.edges)for(const n of e.rings){const i=yc(n),o=W2(i,hs),s=G2(n,hs);for(let r=0;r<i.length;r++){const a=(r+1)%i.length;t.push({poly:[i[r],i[a],o[a],o[r]],z:e.z+U2,h:O2,clip:s})}}}function V2(e,t){for(const n of t.details??[])(e.details??=[]).push({...n,first:n.first+e.positions.length/9});for(const n of t.positions)e.positions.push(n);for(const n of t.colors)e.colors.push(n)}function UH(e,t){if(!e.inYard)return e.w*e.d;const n=t.items.find(i=>i.kind==="mech_yard");return n?n.w*n.d-1e-6*(1+t.items.indexOf(e)):e.w*e.d}function FH(e,t,n={}){const i=n.parapets??!0,o=vm(),s=[],r=n.renderDetails?Math.floor(t*.78):t;i&&BH(e,o,s,r);const{used:a,dropped:c,keptKinds:l,kept:u}=kH(e,r,o,s,i);if(n.renderDetails){if(i){const f=Math.floor(t*.86);zH(e,u,o,f),YH(e,u,o,f)}s.sort((f,h)=>h.h-f.h),s.length=Math.min(s.length,Math.floor((t-o.positions.length/9)/12))}else i&&c===0&&$H(e,t-a,o);return{...o,droppedItems:c,keptKinds:l,shadows:s}}function BH(e,t,n,i){for(const o of e)t.positions.length/9+o.rings.reduce((s,r)=>s+2*r.length,0)>i||(DH(o,t),OH(o,n))}function kH(e,t,n,i,o){const s=new Set,r=e.flatMap(u=>u.items.map(f=>({plan:u,it:f,key:UH(f,u)})));r.sort((u,f)=>f.key-u.key);const a=new Set;let c=n.positions.length/9,l=0;for(const{plan:u,it:f}of r){const h=vm();IH(f,u,h);const d=h.positions.length/9;if(l>0||c+d>t){l++;continue}V2(n,h),PH(f,u,i,o?hs:0),c+=d,a.add(f.kind),s.add(f)}return{used:c,dropped:l,keptKinds:a,kept:s}}function HH(e,t,n,i){const o=e.items.filter(a=>t.has(a)),s=o.find(a=>a.kind==="penthouse");if(!s)return n;let r=n;for(const a of o){if(a.kind!=="ac_row"&&a.kind!=="cooling_tower"&&a.kind!=="cubicle")continue;const c=Kk(e,s,a),l=c.length*2;l>r||(r-=l,i.push({strips:c,z:e.z}))}return r}function zH(e,t,n,i){const o=[];let s=i-n.positions.length/9;for(const r of e)s=HH(r,t,s,o);for(const{strips:r,z:a}of o){const c=r.length*10,l=s>=c;l&&(s-=c),GH(r,a,n,l)}}function GH(e,t,n,i){for(const o of e){const s=Jt(o.x0,o.y0,o.x1,o.y1);if(!i){Ke(n,s,t+.045,se(11843769)),He(n,2,3);continue}const r=o.x1-o.x0>o.y1-o.y0;Ke(n,s,t+.04,se(3817028));const a={x0:o.x0+.045,y0:o.y0+.045,x1:o.x1-.105,y1:o.y1-.105,z0:t+.055,z1:t+(r?.34:.31)};Ln(n,a,se(7304829),se(13357264)),He(n,10,3)}}function WH(e,t,n,i,o){const[s,r,a,c]=e;return Jt(s,r,a,c).every(l=>mm(t,l)>=.4)?n.every(l=>l===i||l.ring!==i.ring||l.z>o+.01||a+.1<=l.x-l.w/2||l.x+l.w/2+.1<=s||c+.1<=l.y-l.d/2||l.y+l.d/2+.1<=r):!1}function VH(e,t,n,i){const o=t.find(h=>h.kind==="penthouse"),s=o?e.rings[o.ring]:void 0;if(!o||!s)return 0;const{x:r,y:a,w:c,d:l}=o,f=[[r-c*.45,a+l/2+.14,r+c*.45,a+l/2+1.04],[r-c*.45,a-l/2-1.04,r+c*.45,a-l/2-.14],[r+c/2+.14,a-l*.45,r+c/2+1.04,a+l*.45],[r-c/2-1.04,a-l*.45,r-c/2-.14,a+l*.45]].find(h=>WH(h,s,t,o,e.z));return f?(Ke(n,Jt(f[0],f[1],f[2],f[3]),e.z+.032,i),He(n,2,13),2):0}function XH(e,t,n,i,o){if(e.length<4||i<2)return 0;const s=Math.min(4,e.length,Math.floor(i/2));for(let r=0;r<s;r++){const[a,c]=e[r],l=e[(r+1)%e.length],u=e[(r+e.length-1)%e.length],f=Math.hypot(l[0]-a,l[1]-c)||1,h=Math.hypot(u[0]-a,u[1]-c)||1,d=a+((l[0]-a)/f+(u[0]-a)/h)*1.15,p=c+((l[1]-c)/f+(u[1]-c)/h)*1.15;Ke(n,Jt(d-.36,p-.36,d+.36,p+.36),t+.028,o),He(n,2,14)}return s*2}function YH(e,t,n,i){const o=se(4947307),s=se(3817026);let r=i-n.positions.length/9;for(const a of e){if(r<2)return;const c=a.items.filter(l=>t.has(l));r-=VH(a,c,n,o),a.rings[0]&&(r-=XH(a.rings[0],a.z,n,r,s))}}function $H(e,t,n){let i=t;for(const o of e){const s=vm();MH(o,s);const r=s.positions.length/9;if(r>i)break;V2(n,s),i-=r}}function ZH(e){if(!e)return[];const t=[];for(const n of e.items){if(n.kind!=="helipad")continue;const i=n.z+F2;for(const o of[-1,1])for(const s of[-1,1])t.push([n.x+s*n.w/2,i,n.y+o*n.d/2])}return t}function KH(e,t=null){const n=hm(e),i=ZH(t);if(n-e.baseZ<pH&&i.length===0)return[];const o=R2(e).flat();if(o.length===0)return[];const s=c=>o.reduce((l,u)=>c(u)>c(l)?u:l),a=[s(c=>-c[0]-c[1]),s(c=>c[0]-c[1]),s(c=>-c[0]+c[1]),s(c=>c[0]+c[1])].map(c=>[c[0],n+F2,c[1]]);return e.roofShape==="stepped_crown"&&a.push([e.x,n+e.roofHeight+mH,e.y]),a.push(...i),a}const qH=2.4,sv=1,rv=.3,JH=.5,QH=2,jH=16722458,tz=16,ez=`
uniform float uTime;
uniform float uRadius;
varying vec2 vLocal;
varying float vOn;
void main() {
  vLocal = position.xz;
  float phase = mod(uTime + ${rv.toFixed(2)}, ${qH.toFixed(2)});
  vOn = smoothstep(0.0, ${rv.toFixed(2)}, phase)
    * (1.0 - smoothstep(${sv.toFixed(2)}, ${(sv+JH).toFixed(2)}, phase));
  vec4 world = modelMatrix * instanceMatrix * vec4(position * uRadius * ${QH.toFixed(1)}, 1.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,nz=`
uniform float uIntensity;
uniform vec3 uColor;
varying vec2 vLocal;
varying float vOn;
void main() {
  float e = length(vLocal);
  float coreEdge = e * 6.0;
  float core = 1.0 - smoothstep(0.0, 1.0, coreEdge);
  float outer = max(0.0, 1.0 - e * 1.35);
  float halo = 0.11 * outer * outer * outer * outer;
  float streak = 0.045 * outer * outer * outer * (exp(-abs(vLocal.x) * 72.0) + exp(-abs(vLocal.y) * 72.0));
  float glow = core * core * 1.05 + halo + streak;
  vec3 col = mix(uColor, vec3(1.0, 0.72, 0.62), core * core * 0.45);
  gl_FragColor = vec4(col * glow * uIntensity * vOn, 1.0);
}
`;function iz(e,t,n){if(e.length===0)return null;const i=new Xu(1,tz);i.rotateX(-Math.PI/2);const o={uTime:{value:0},uRadius:{value:t},uIntensity:{value:n},uColor:{value:new Y(jH)}},s=new ai({uniforms:o,vertexShader:ez,fragmentShader:nz,transparent:!0,blending:ss,depthWrite:!1,fog:!1}),r=new Ro(i,s,e.length),a=new ie;return e.forEach(([c,l,u],f)=>{a.makeTranslation(c,l,u),r.setMatrixAt(f,a)}),r.instanceMatrix.needsUpdate=!0,r.frustumCulled=!1,r.renderOrder=10,r.name="aviationLights",r.userData.noOcclusion=!0,r.userData.noSeeThrough=!0,r.userData.aviationUniforms=o,r}function oz(e,t,n){const i=e.userData.aviationUniforms;i&&(i.uRadius.value=t,i.uIntensity.value=n)}function sz(e,t){const n=e.userData.aviationUniforms;n&&(n.uTime.value=t)}const rz=1,az=1;function xm(e){return(t,n)=>zy(e.zoningAreas,t,n)?.biome??""}function cz(e,t,n,i=!0){return{plans:e.map(s=>Mm(s,{biome:t(s.x,s.y)})).filter(s=>s!==null),triangleBudget:n,parapets:i}}function av(e,t,n){const i=iz(t.flatMap(o=>KH(o,n?Mm(o,{biome:n(o.x,o.y)}):null)),rz,az);return i?(e.add(i),e.userData.aviationLights=i,i):null}function _Q(e,t,n){const i=e.userData.aviationLights;i&&oz(i,t,n)}function lz(e,t){const n=e.userData.aviationLights;n&&sz(n,t)}function yh(e,t,n){return e.terrainCells.length>0?Ei(e).evaluate(t,n).z:0}function uz(e,t,n){if(e.kind!=="road"||e.elevationMode==="viaduct")return null;const i=t.get(e.from),o=t.get(e.to);if(!i||!o||Math.hypot(o.x-i.x,o.y-i.y)<15)return null;const s=n.edges.get(e.id)?.centerline;if(!s)return null;const r=De(s,Pe(s)*.5);return{midX:r.point[0],midY:r.point[1],nx:-r.tangent[1],ny:r.tangent[0],offset:Vn[e.roadProfile]*.5+2}}function MQ(e){const t=[],n=Co(e.nodes,e.edges),i=new Map(e.nodes.map(s=>[s.id,s])),o=An(e.nodes,e.edges);for(const s of e.edges){const r=uz(s,i,o);if(!r)continue;const{midX:a,midY:c,nx:l,ny:u,offset:f}=r,h=Math.round(a+l*f),d=Math.round(c+u*f);t.push({id:`bulk_lamp_${s.id}`,kind:"lamp",x:h,y:d,z:yh(e,h,d),rotationRad:Math.atan2(-u,-l),heightMode:"terrain"});const p=Math.round(a-l*f),m=Math.round(c-u*f);t.push({id:`bulk_vend_${s.id}`,kind:"vending",x:p,y:m,z:yh(e,p,m),rotationRad:Math.atan2(u,l),heightMode:"terrain"});const g=Math.round(a+l*(f+2.5)),_=Math.round(c+u*(f+2.5));n?.contains(g,_)||t.push({id:`bulk_pk_${s.id}`,kind:"pickup_weapon",x:g,y:_,z:yh(e,g,_),rotationRad:0,heightMode:"terrain",weaponId:"pistol"})}return t}function fz(e){return[...e.objects??[]]}const cv=1e-6;function hz(e,t){const n=e.map(t);if(n.every(s=>s<=cv))return[[...e],[]];if(n.every(s=>s>=-cv))return[[],[...e]];const i=[],o=[];return e.forEach((s,r)=>{const a=(r+1)%e.length;if(n[r]<=0&&i.push(s),n[r]>=0&&o.push(s),n[r]*n[a]>=0)return;const c=n[r]/(n[r]-n[a]),l=e[a],u=[s[0]+(l[0]-s[0])*c,s[1]+(l[1]-s[1])*c,s[2]+(l[2]-s[2])*c];i.push(u),o.push(u)}),[i,o]}function dz(e,t){const n=[];let i=[...e];const{polygon:o}=t,s=(o[1][0]-o[0][0])*(o[2][1]-o[0][1])-(o[1][1]-o[0][1])*(o[2][0]-o[0][0]);for(let r=0;r<o.length&&i.length>0;r++){const[a,c]=[o[r],o[(r+1)%o.length]],l=-Math.sign(s)/(Math.hypot(c[0]-a[0],c[1]-a[1])||1),[u,f]=hz(i,h=>((c[0]-a[0])*(h[2]-a[1])-(c[1]-a[1])*(h[0]-a[0]))*l);f.length>0&&n.push(f),i=u}return n}function pz(e,t){return e.minX<t.maxX&&e.maxX>t.minX&&e.minY<t.maxY&&e.maxY>t.minY}function mz(e,t){if(!t)return e;const n=t.reaches.flatMap(o=>o.quads),i=[];for(let o=0;o<e.length;o+=9){const s=[0,3,6].map(l=>[e[o+l],e[o+l+1],e[o+l+2]]),r=Qe(s.map(([l,,u])=>[l,u])),a=n.filter(l=>pz(l.bounds,r));let c=[s];for(const l of a)c=c.flatMap(u=>dz(u,l));for(const l of c)for(let u=1;u<l.length-1;u++)i.push(...l[0],...l[u],...l[u+1])}return i}const sc=.05;function lo(e){return e>sc?Ze:0}function gz(e){const{chunksX:t,chunksY:n}=e.spec;if(e.terrainCells.length>0)return Ql({cells:e.terrainCells,chunksX:t});const i=t*n*ro*ro,o=Array.from({length:i},()=>({z:0,slopeEast:!0,slopeSouth:!0}));return Ql({cells:o,chunksX:t})}function _z(e,t,n,i,o,s){if(t+1>=e.cols*Zt)return;const[r,,a]=e.subQuadCorners(t+1,n);if(Math.abs(i-r)<=sc&&Math.abs(o-a)<=sc)return;const c=Ce,l=(t+1)*c,u=n*c,f=u+c,h=l-lo(r-i),d=l+lo(i-r),p=l-lo(a-o),m=l+lo(o-a);s.push(h,i,u,d,r,u,m,a,f,h,i,u,m,a,f,p,o,f)}function Mz(e,t,n,i,o,s){if(n+1>=e.rows*Zt)return;const[r,a]=e.subQuadCorners(t,n+1);if(Math.abs(i-r)<=sc&&Math.abs(o-a)<=sc)return;const c=Ce,l=t*c,u=l+c,f=(n+1)*c,h=f-lo(r-i),d=f+lo(i-r),p=f-lo(a-o),m=f+lo(o-a);s.push(l,i,h,u,o,p,u,a,m,l,i,h,u,a,m,l,r,d)}function E0(e,t,n,i,o,s){const[,r,a,c]=i;s!=="south"&&_z(e,t,n,r,c,o),s!=="east"&&Mz(e,t,n,a,c,o)}function vz(e,t,n,i){const o=Zt,s=t*o,r=n*o,a=e.subQuadCorners(s,r)[0],c=e.subQuadCorners(s+o-1,r)[1],l=e.subQuadCorners(s,r+o-1)[2],u=e.subQuadCorners(s+o-1,r+o-1)[3],f=t*Ze,h=n*Ze,d=Ze;i.push(f,a,h,f+d,c,h,f+d,u,h+d,f,a,h,f+d,u,h+d,f,l,h+d);for(let p=0;p<o;p++)E0(e,s+o-1,r+p,e.subQuadCorners(s+o-1,r+p),i,"east"),E0(e,s+p,r+o-1,e.subQuadCorners(s+p,r+o-1),i,"south")}function xz(e,t,n,i){const o=Ce;for(let s=n*Zt;s<(n+1)*Zt;s++)for(let r=t*Zt;r<(t+1)*Zt;r++){const a=e.subQuadCorners(r,s),[c,l,u,f]=a,h=r*o,d=s*o;i.push(h,c,d,h+o,l,d,h+o,f,d+o,h,c,d,h+o,f,d+o,h,u,d+o),E0(e,r,s,a,i,"both")}}function X2(e,t,n,i=gz(e)){const o=[],s=Math.min(i.rows,(n+1)*ro),r=Math.min(i.cols,(t+1)*ro);for(let a=n*ro;a<s;a++)for(let c=t*ro;c<r;c++)i.isPlanarCell(c,a)?vz(i,c,a,o):xz(i,c,a,o);return new Float32Array(mz(o,Co(e.nodes,e.edges)))}function Sz(e){return e.kind==="road"&&e.elevationMode==="ground"}function lv(e,t,n,i,o,s){const r=n==="left"?e.sidewalkLeft:e.sidewalkRight,a=Re[r]??0;if(a<=0)return;const c=Pe(t),l=c-o*2;if(l<0)return;const u=Math.floor(l/i)+1,f=u>1?l/(u-1):0,h=n==="left"?1:-1;for(let d=0;d<u;d++){const p=u>1?o+f*d:c/2,{point:m,tangent:g}=De(t,p);s.push({edgeId:e.id,side:n,cx:m[0],cy:m[1],tx:g[0],ty:g[1],nx:-g[1]*h,ny:g[0]*h,curbOffset:Vn[e.roadProfile]*.5,sidewalkWidth:a,pattern:r})}}function Y2(e,t,n){const i=An(e.nodes,e.edges),o=[];for(const s of e.edges){if(!Sz(s))continue;const r=i.edges.get(s.id)?.base;!r||r.length<2||(lv(s,r,"left",t,n,o),lv(s,r,"right",t,n,o))}return o}function Sm(e,t,n=0){const i=e.curbOffset+t;return{x:e.cx+e.nx*i+e.tx*n,y:e.cy+e.ny*i+e.ty*n}}const yz=2.8,Ez=8,$2=.15,Z2=.02,Tz=.25;function Az(e){if(!pm(e))return null;const t=e.collisionParts[0]??{x:e.x,y:e.y,w:e.w,d:e.d};if(Math.min(t.w,t.d)<Ez)return null;const n=e.layers.at(-1)?.setbackMeters??0;return{x:t.x+t.w/2-n-yz,y:t.y,z:hm(e),groundZ:e.baseZ}}function wz(e,t,n,i){const o=[];for(const s of e){const r=Az(s);r&&o.push(r)}for(const s of t){const r=Sm(s,s.sidewalkWidth*Tz),a=n(r.x,r.y);o.push({x:r.x,y:r.y,z:a+$2+Z2,groundZ:a})}return i?o.filter(s=>s.x>=i.minX&&s.x<=i.maxX&&s.y>=i.minY&&s.y<=i.maxY):o}function bz(e,t){return(n,i)=>e(n,i)+(t.isSidewalk(n,i)?$2+Z2:q2)}const uv=6,Rz=1.5,K2=9,q2=.02,_u=20;function Cz(e){const t=new Map;return e.forEach((n,i)=>{for(const o of n.collisionParts)Iz(t,{building:i,x:o.x,y:o.y,hw:o.w/2,hd:o.d/2})}),t}function Iz(e,t){const n=K2;for(const i of yr(t.x-t.hw-n,t.x+t.hw+n,_u))for(const o of yr(t.y-t.hd-n,t.y+t.hd+n,_u))Gy(e,`${i},${o}`,t)}function fv(e){const t=uv/2;return Xn(e*_u+t,(e+1)*_u-t,uv)}function Lz(e,t,n){const i=new Set;for(const o of n){const s=Math.hypot(Math.max(0,Math.abs(e-o.x)-o.hw),Math.max(0,Math.abs(t-o.y)-o.hd));if(s<Rz)return!1;s<=K2&&i.add(o.building)}return i.size>=2}function Pz(e,t,n,i){const o=Cz(e),s=[],r=(a,c,l)=>(!i||a>=i.minX&&a<=i.maxX&&c>=i.minY&&c<=i.maxY)&&!t.isRoad(a,c)&&!t.isSidewalk(a,c)&&Lz(a,c,l);for(const[a,c]of o){const[l,u]=a.split(",").map(Number);for(const f of fv(l))for(const h of fv(u)){if(!r(f,h,c))continue;const d=n(f,h);s.push({x:f,y:h,z:d+q2,groundZ:d})}}return s}const T0=[12597547,1997382,2051724,13849600,8072486,2899536],A0=[15022389,16635957,2001125,4431943,16777215,16485376],Dz=[2236962,12000284,1793568,870305,16361509],w0=1.8,Vs=2.2,Nz=.8,Oz=.8,Uz=1,Fz=.7,Bz=.35,kz=4,hv=1,Hz=.85,zz=.6,Gz=.6,Eh=.45,Wz=4,Vz=3,Xz=7,dv=1.3,Yz=3.1,$z=2.35,Zz=.7,Kz=.6,qz=3,Jz=1.3,Qz=.7,jz=12,pv=.5,tG=Xn(pv,jz,pv);function In(e,t,n){return mc(e,t,n,739982445,695872825,15)}function b0(e){const t=e.reduce((o,s)=>o+s[0],0)/e.length,n=e.reduce((o,s)=>o+s[1],0)/e.length,i=[];for(let o=0;o<e.length;o++){const s=e[o],r=e[(o+1)%e.length],a=Math.hypot(r[0]-s[0],r[1]-s[1]);if(a<1e-6)continue;let c=(r[1]-s[1])/a,l=-(r[0]-s[0])/a;c*((s[0]+r[0])/2-t)+l*((s[1]+r[1])/2-n)<0&&(c=-c,l=-l),i.push({a:s,b:r,nx:c,ny:l,length:a})}return i}function J2(e){return e.footprintPolygon&&e.footprintPolygon.length>=3?b0(e.footprintPolygon):e.collisionParts.flatMap(t=>b0(my(t.x,t.y,t.w,t.d)))}function ki(e,t,n){return[e.a[0]+(e.b[0]-e.a[0])*t+e.nx*n,e.a[1]+(e.b[1]-e.a[1])*t+e.ny*n]}function Th(e,t,n){for(const i of tG){const[o,s]=ki(e,t,i);if(n.isSidewalk(o,s))return i;if(n.isRoad(o,s))return null}return null}function Q2(e,t){return Th(e,.5,t)===null?!1:Th(e,.25,t)!==null||Th(e,.75,t)!==null}function eG(e,t,n,i,o){if(In(n[0],n[1],11)>=Zz)return null;const s=Math.min(Xz,Math.max(Vz,e.length*(.4+In(n[0],n[1],13)*.3)));if(s>e.length-.4)return null;const r=s/2/e.length,a=r+(1-2*r)*(.3+In(n[0],n[1],17)*.4),[c,l]=ki(e,a,0),[u,f]=ki(e,a,dv);return o.push({x:c,y:l,angle:Math.atan2(e.ny,e.nx),width:s,depth:dv,zTop:t+Yz,zBottom:t+$z,groundZ:i(u,f),color:Math.floor(In(n[0],n[1],19)*T0.length),striped:In(n[0],n[1],23)<.5}),[a-r,a+r]}function j2(e){return In(e[0],e[1],43)<.5?-1:1}function nG(e,t,n,i,o,s){const r=(t[0]+t[1])/2,a=Math.atan2(e.ny,e.nx),[c,l]=ki(e,r,0),[u,f]=ki(e,r,Nz);if(s.entrances.push({x:c,y:l,angle:a,width:w0,floorZ:n,spawnX:u,spawnY:f}),In(i[0],i[1],41)>=Oz)return;const h=r+j2(i)*(w0/2+Fz)/e.length;if(h<=.02||h>=.98)return;const[d,p]=ki(e,h,Uz);o.isRoad(d,p)||s.signs.push({x:d,y:p,angle:a,color:Math.floor(In(i[0],i[1],47)*Dz.length)})}function iG(e,t,n,i,o,s){if(In(n[0],n[1],53)>=Bz)return;const r=1+Math.floor(In(n[0],n[1],59)*kz),a=(t[0]+t[1])/2*e.length,c=Math.atan2(e.ny,e.nx);for(let l=0;l<r;l++){const u=a-j2(n)*(w0/2+zz+l*Hz);if(u<Eh||u>e.length-Eh)return;const[f,h]=ki(e,u/e.length,hv),[d,p]=ki(e,u/e.length,hv+Gz);if(i.isRoad(f,h)||i.isRoad(d,p)||o.some(m=>Math.abs((m.x-f)*e.ny-(m.y-h)*e.nx)<Eh))return;s.push({x:f,y:h,angle:c})}}function oG(e,t,n,i,o,s){if(In(n[0],n[1],29)>=Kz)return;const r=1+Math.floor(In(n[0],n[1],31)*qz),a=Jz/e.length,c=t?t[1]+a*.6:.5-a*(r-1)/2,l=Math.floor(In(n[0],n[1],37)*A0.length),u=Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0]);for(let f=0;f<r;f++){const h=c+a*f;if(h<=.05||h>=.95)break;const[d,p]=ki(e,h,Qz);i.isRoad(d,p)||s.push({x:d,y:p,z:o(d,p),angle:u,color:l})}}function tT(e,t,n){const i={awnings:[],flags:[],entrances:[],signs:[],kickboards:[]};for(const o of e){if(o.kind!=="commercial_building")continue;const s=o.layers.find(r=>r.role==="ground");s&&J2(o).forEach((r,a)=>{if(r.length<Wz||!Q2(r,t))return;const c=[Math.round(o.x*4)+a*7919,Math.round(o.y*4)],l=eG(r,s.zBottom,c,n,i.awnings);l&&nG(r,l,s.zBottom,c,t,i);const u=i.flags.length;oG(r,l,c,t,n,i.flags),l&&iG(r,l,c,t,i.flags.slice(u),i.kickboards)})}return i}function sG(e){const t=Math.cos(e.angle),n=Math.sin(e.angle),i=-n*(e.width/2),o=t*(e.width/2),s=e.x+t*e.depth,r=e.y+n*e.depth;return{polygon:[[e.x-i,e.y-o],[e.x+i,e.y+o],[s+i,r+o],[s-i,r-o]],height:e.zTop-e.groundZ,baseHeight:e.zBottom-e.groundZ}}function sn(e){return Number.isInteger(e)?`${e}.0`:`${e}`}const rG={noon:0,dusk:.8,night:1};function aG(e){return ju(e,rG)}const cG={noon:1,dusk:.55,night:.22};function lG(e){return ju(e,cG)}const uG=3.4,mv=2.5,fG=.42,Ah=[1,.82,.52],hG=1.05,dG=`
vec3 winCell = floor(vec3(wp.x / ${sn(mv)}, wp.z / ${sn(mv)}, wp.y / ${sn(uG)}));
float winHash = fract(sin(winCell.x * 12.9898 + winCell.y * 78.233 + winCell.z * 37.719) * 43758.5453);
float windowLit = step(winHash, ${sn(fG)});
`,pG=3,mG=1,gG=4,wh=.26,_G=[.62,.5,.32],eT=1.2,MG=2.2,vG=.8,gv=.05,nT=.05;function xG(e){const t=e.length;if(t<3)return[];const n=Fe(e)>0?1:-1;return e.map((i,o)=>{const s=e[(o+1)%t],r=Math.hypot(s[0]-i[0],s[1]-i[1]),a=r>0?(s[0]-i[0])/r:0,c=r>0?(s[1]-i[1])/r:0;return{ax:i[0],ay:i[1],dx:a,dy:c,nx:c*n,ny:-a*n,len:r}})}function SG(e,t,n,i){if(e.len<=0)return;const o=Math.max(1,Math.round(e.len/t.spacing)),s=e.len/o;for(const r of Xn(s/2,e.len,s)){const a=e.ax+e.dx*r+e.nx*t.offset,c=e.ay+e.dy*r+e.ny*t.offset;i.push({...wr(a,c,n(a,c)+nT,t.radius,t.rgb),group:t.group})}}const yG=[Ah[0]*wh,Ah[1]*wh,Ah[2]*wh];function EG(e,t){const n={radius:pG,offset:mG,spacing:gG,rgb:yG,group:"spill"},i=[];for(const o of xG(e))SG(o,n,t,i);return i}function iT(e,t,n,i,o,s){const r=Math.cos(n),a=Math.sin(n),c=-a,l=r,u=s+nT,f=gv,h=gv+o,d=i/2,p=Math.min(vG,i/4),m=[-d,-d+p,d-p,d],g=(M,x)=>[e+c*M+r*x,t+l*M+a*x,u];return[[0,1,0,0],[1,1,0,0],[1,0,0,0]].map((M,x)=>({corners:[g(m[x],f),g(m[x+1],f),g(m[x+1],h),g(m[x],h)],rgb:_G,pool:!1,cornerScale:M,group:"shop"}))}function TG(e){return iT(e.x,e.y,e.angle,e.width,e.depth+eT,e.groundZ)}function AG(e,t){return iT(e.x,e.y,e.angle,e.width+eT,MG,t)}const wG=5,_v=1.5,oT=.06,bG=[1,.78,.45],RG=5.5,CG=2.6,sT=.04;function IG(e){return[(e>>16&255)/255,(e>>8&255)/255,(e&255)/255]}function LG(e){const t=[e>>16&255,e>>8&255,e&255].map(i=>i/255),n=Math.max(.001,...t);return t.map(i=>Math.min(1,.25+i/n*.75))}function wr(e,t,n,i,o){return{corners:[[e-i,t-i,n],[e+i,t-i,n],[e+i,t+i,n],[e-i,t+i,n]],rgb:o,pool:!0}}function PG(e,t){const n=e.x+Math.cos(e.rotationRad)*_v,i=e.y+Math.sin(e.rotationRad)*_v;return wr(n,i,t(n,i)+oT,wG,bG)}function DG(e,t){const n=e.angleRad??0,i=Math.cos(n),o=Math.sin(n),s=e.width/2,r=e.depth/2+sT,a=IG(e.colorHex),c=e.zBottom,l=e.zBottom+e.height,u=[];for(const h of[1,-1]){const d=e.x-o*r*h,p=e.y+i*r*h,m=[d-i*s*h,p-o*s*h,c],g=[d+i*s*h,p+o*s*h,c];u.push({corners:[m,g,[g[0],g[1],l],[m[0],m[1],l]],rgb:a,pool:!1})}const f=t(e.x,e.y)+oT;return u.push(wr(e.x,e.y,f,RG,a)),u.push(wr(e.x,e.y,f,CG,a)),u}const NG=1;function OG(e){const{facing:t,width:n,depth:i}=z2(e),o=n/2,s=i/2+sT,r=-t[1],a=t[0],c=e.x+t[0]*s,l=e.y+t[1]*s,u=e.z+NG,f=e.z+e.h,h=[c-r*o,l-a*o,u],d=[c+r*o,l+a*o,u];return{corners:[h,d,[d[0],d[1],f],[h[0],h[1],f]],rgb:LG(e.colorHex??14870768),pool:!1}}const rT=1.4,aT=16,cT=12,R0=5,lT=3.5,vQ=[1,.96,.85],xQ=[1,.12,.1],SQ=1.35,yQ=1.25,C0=.25,EQ=90;function UG(e,t){return yn(.68,.94,t)/(1+.035*e*e)*yn(1.2,2.2,e)}function FG(e,t){return yn(.55,.9,-t)/(1+.25*e*e)*yn(1,1.6,e)}function uT(e,t){return yn(1,1-C0,e)*yn(1,1-C0,Math.abs(t*2-1))}function TQ(e,t){const n=e*aT,i=(t*2-1)*cT,o=Math.hypot(n,i);return o<1e-6?0:UG(o,n/o)*uT(e,t)}function AQ(e,t){const n=e*R0,i=(t*2-1)*lT,o=Math.hypot(n,i);return o<1e-6?0:FG(o,-n/o)*uT(e,t)}function wQ(e,t,n=1,i=1,o=0){const s=Math.cos(e.angle),r=Math.sin(e.angle),a=aT*n,c=e.length/2-rT+a/2;return t.x=e.x+s*c-r*o,t.y=e.y+r*c+s*o,t.heading=e.angle,t.length=a,t.width=cT*2*i,t}function bQ(e,t){const n=Math.cos(e.angle),i=Math.sin(e.angle),o=e.length/2-rT+R0/2;return t.x=e.x-n*o,t.y=e.y-i*o,t.heading=e.angle+Math.PI,t.length=R0,t.width=lT*2,t}const BG=10,kG=6,HG=8;function df(e,t,n,i){const o=(e*2-1)*n,s=(t*2-1)*n,r=Math.hypot(o,s),a=r/n,c=yn(1,1-C0,a);return r<1e-6?i(0,1)*c:i(r,o/r)*c}function RQ(e,t){return df(e,t,BG,(n,i)=>yn(.8,.97,Math.abs(i))/(1+.03*n*n)*yn(.6,1.4,n))}function CQ(e,t){return df(e,t,kG,n=>yn(.3,.9,n)/(1+.08*n*n))}function IQ(e,t){return df(e,t,HG,n=>1/(1+.05*n*n))}const fT=5,Mv=1,zG=2.5,vv=.5,xv=.55;function GG(e,t){return df(e,t,fT,n=>1/(1+.15*n*n))}const WG=4,LQ=6,Sv=4.5,PQ=40;function DQ(e,t){return e>=WG&&t>.001}function NQ(e,t){return t.x=Sv*Math.sin(e*.53)*Math.cos(e*.21),t.y=Sv*Math.sin(e*.37+1.3),t}const hT=30,Ba=12,dT=15,VG=.5,XG=1.5,YG=5.6,$G=5.6,ZG=14,yv=.18,Mu=1.8,Ev=.1,vu=.7,ym=.3,KG=.15,Tv=10,qG=1.75,JG=[.3,.22,.14],QG=[.25,.3,.36],jG=.07,t6=[.78,.72,.6],e6=[.74,.8,.88];function n6(e){let t=2166136261;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return t^=t>>>16,t=Math.imul(t,2246822507),t^=t>>>13,(t>>>0)/4294967295}function Av(e,t,n,i,o){const s=n==="left"?e.sidewalkLeft:e.sidewalkRight;if((Re[s]??0)<XG)return;const r=Pe(t),a=Vn[e.roadProfile],c=a*.5+VG,l=a>=ZG?$G:YG,u=n==="left"?1:-1,f=Ba+(n==="right"?dT:0);for(const h of Xn(f,r-Ba,hT)){const{point:d,tangent:p}=De(t,h),m=-p[1]*u,g=p[0]*u,_=d[0]+m*c,M=d[1]+g*c;o.push({edgeId:e.id,side:n,along:h,x:_,y:M,z:i(_,M),angle:Math.atan2(-g,-m),height:l,headX:_-m*Mu,headY:M-g*Mu})}}function wv(e,t){const n=An(e.nodes,e.edges),i=(e.objects??[]).filter(r=>r.kind==="lamp"),o=Tv*Tv,s=[];for(const r of e.edges){if(r.kind!=="road"||r.elevationMode!=="ground")continue;const a=n.edges.get(r.id)?.base;!a||a.length<2||(Av(r,a,"left",t,s),Av(r,a,"right",t,s))}return s.filter(r=>i.every(a=>(a.x-r.x)**2+(a.y-r.y)**2>o))}function ka(e,t,n,i,o){const s=Math.cos(n)*(i/2),r=Math.sin(n)*(i/2),a=-Math.sin(n)*(o/2),c=Math.cos(n)*(o/2);return[[e-s-a,t-r-c],[e+s-a,t+r-c],[e+s+a,t+r+c],[e-s+a,t-r+c]]}function pT(e){const t=e.height,n=Mu+vu/2,i=Math.cos(e.angle),o=Math.sin(e.angle);return[{polygon:ka(e.x,e.y,e.angle,yv,yv),z0:0,z1:t,kind:"pole"},{polygon:ka(e.x+i*n/2,e.y+o*n/2,e.angle,n,Ev),z0:t-Ev,z1:t,kind:"arm"},{polygon:ka(e.headX,e.headY,e.angle,vu,ym),z0:t-KG,z1:t+.02,kind:"luminaire"}]}function i6(e){const[t,n,i]=pT(e),o=Mu+vu/2,s=Math.cos(e.angle),r=Math.sin(e.angle),a=ka(e.x+s*o/2,e.y+r*o/2,e.angle,o,ym);return[{polygon:t.polygon,height:t.z1},{polygon:a,baseHeight:i.z0,height:n.z1}]}function o6(e,t){const n=n6(e.edgeId)>=.45,i=n?QG:JG,o=n?e6:t6,s=wr(e.headX,e.headY,t(e.headX,e.headY)+jG,e.height*qG,i),r=e.z+e.height+.03,a=ka(e.headX,e.headY,e.angle,vu*.9,ym*.8),c={corners:[[a[0][0],a[0][1],r],[a[1][0],a[1][1],r],[a[2][0],a[2][1],r],[a[3][0],a[3][1],r]],rgb:o,pool:!1};return[s,c]}const s6=1,r6=.3,a6=.6,c6=.9,l6=2,u6=1,f6=.12,h6=.012,d6=1.8,bv=3;function p6(e,t){const n=[];let i=[],o="",s={x:0,y:0};for(const r of e){const a=`${r.edgeId}:${r.side}`,c=Sm(r,r.sidewalkWidth/2),l=r.sidewalkWidth>=l6&&t.isSidewalk(c.x,c.y),u=Math.hypot(c.x-s.x,c.y-s.y)>d6;(a!==o||!l||u)&&(i.length>=bv&&n.push(i),i=[],o=a),l&&i.push(r),s=c}return i.length>=bv&&n.push(i),n}function Em(e){const t=Math.cos(e.angle)*(e.length/2),n=Math.sin(e.angle)*(e.length/2),i=-Math.sin(e.angle)*(e.width/2),o=Math.cos(e.angle)*(e.width/2);return[[e.x-t-i,e.y-n-o],[e.x+t-i,e.y+n-o],[e.x+t+i,e.y+n+o],[e.x-t+i,e.y-n+o]]}function m6(e,t){return e?{kind:"dot",length:a6,width:c6}:{kind:"line",length:t+.02,width:r6}}function g6(e,t,n,i,o){const s=e.map(a=>Sm(a,a.sidewalkWidth/2)),r=(a,c,l)=>(t.sidewalkHeightAt?.(a,c)??l??n(a,c)+f6)+h6;for(let a=0;a<e.length;a++){const c=e[a],l=s[a];if(o&&!o.has(`${Math.floor(l.x/Le)},${Math.floor(l.y/Le)}`))continue;const u=s[a+1]??s[a-1],f=Math.hypot(u.x-l.x,u.y-l.y),h=a===0||a===e.length-1,d=Math.atan2(c.ty,c.tx),p={...l,angle:d,...m6(h,f)},m=Em(p);if(m.some(([_,M])=>t.isRoad?.(Math.fround(_),Math.fround(M))))continue;const g=t.sidewalkHeightAt?.(l.x,l.y)??null;i.push({...p,z:r(l.x,l.y,g),zCorners:m.map(([_,M])=>r(_,M,g))})}}function _6(e,t,n,i){const o=[],s=Y2(e,s6,u6);for(const r of p6(s,t))g6(r,t,n,o,i);return o}const I0="S2_BOULEVARD",Rv=3,M6=1.1,L0=1.2,v6=.4,x6=1,S6=2.5,y6=3;function E6(e){if(Dp(e))return Np(e)/2;if(e.kind==="rail"||e.kind==="station")return ci(e.roadProfile);if(e.kind==="road"&&e.elevationMode!=="ground")return Tn(e.roadProfile)}function T6(e){const t=new Map(e.nodes.map(n=>[n.id,n]));return e.edges.flatMap(n=>{const i=E6(n),o=t.get(n.from),s=t.get(n.to);return i===void 0||!o||!s?[]:[{pts:Ku(n,o,s),reach:i+y6}]})}function A6(e,t){const n=hT/Rv,i=Ba+(t==="right"?dT:0),o=Math.floor((i-Ba)/n);return Xn(i-o*n,e-Ba,n).filter((s,r)=>(r-o)%Rv!==0)}function mT(e,t=L0){return Em({x:e.x,y:e.y,angle:e.pitAngle,length:t,width:t})}function w6(e,t,n,i,o){if((n==="left"?e.sidewalkLeft:e.sidewalkRight)!==I0)return[];const s=(Tn(e.roadProfile)+M6)*(n==="left"?1:-1);return A6(Pe(t),n).map(r=>{const{point:a,tangent:c}=De(t,r),l=a[0]-c[1]*s,u=a[1]+c[0]*s,f=h=>mc(Math.round(l*10),Math.round(u*10),i+h);return{edgeId:e.id,side:n,x:l,y:u,z:o(l,u),canopyRadius:h0+v6*f(211),height:d0+x6*f(223),rotationRad:f(227)*Math.PI*2,tint:f(229),pitAngle:Math.atan2(c[1],c[0])}})}function b6(e,t,n=[],i){const o=e.edges.filter(c=>c.kind==="road"&&c.elevationMode==="ground"&&(c.sidewalkLeft===I0||c.sidewalkRight===I0));if(o.length===0)return[];const s=An(e.nodes,e.edges),r=T6(e),a=[...n,...e.objects??[]];return o.flatMap(c=>{const l=s.edges.get(c.id)?.base;return!l||l.length<2?[]:["left","right"].flatMap(u=>w6(c,l,u,e.spec.seed,t))}).filter(c=>a.every(l=>Math.hypot(l.x-c.x,l.y-c.y)>=S6)&&r.every(l=>as([c.x,c.y],l.pts)>=l.reach)&&(!i||mT(c).every(([l,u])=>i.isSidewalk(l,u))))}const R6=.12,C6=5;function I6(e,t,n){for(let i=0;i<9;i+=3)if(e[t+i+1]-n.meshHeightAt(e[t+i],e[t+i+2])>C6)return!1;return!0}const oi=16,L6=.65;function gT(e,t,n,i,o,s,r){const a=e-(n+(o-n)*r),c=t-(i+(s-i)*r);return a*a+c*c}function P6(e,t,n,i,o,s){return gT(e,t,n,i,o,s,xs(e,t,n,i,o,s))}function D6(e){const t=new Map;for(const n of e){const i=n.w*.5+2,o=n.d*.5+2,s={minX:n.x-i,minY:n.y-o,maxX:n.x+i,maxY:n.y+o};gc(t,s,oi,n)}return t}const ml=2;function _T(e){return{minX:Math.min(e.x0,e.x1)-ml,minY:Math.min(e.y0,e.y1)-ml,maxX:Math.max(e.x0,e.x1)+ml,maxY:Math.max(e.y0,e.y1)+ml}}function Cv(e){const t=new Map;for(const n of e)gc(t,_T(n),oi,n);return t}function N6(e,t,n,i,o){if(!e)return!1;for(const s of e)if(i>=s.zBottom-.5&&i<s.zTop&&Math.abs(t-s.x)<s.w*.5+o&&Math.abs(n-s.y)<s.d*.5+o)return!0;return!1}function O6(e,t,n,i,o){if(!e)return!1;for(const s of e)if(i>=s.zBottom-.5&&i<s.zTop-.15&&P6(t,n,s.x0,s.y0,s.x1,s.y1)<o)return!0;return!1}const U6=8;function F6(e){const t=e.flatMap(i=>[i.x0,i.y0,i.x1,i.y1,i.zBottom,i.zBottom1??i.zBottom,i.zTop,i.zTop1??i.zTop]),n=e.map(i=>$u(_T(i),oi));return{index:dy(n),data:Float64Array.from(t)}}function B6(e,t,n,i,o,s){if(o<Math.min(e[t+4],e[t+5])-1||o>=Math.max(e[t+6],e[t+7]))return!1;const r=xs(n,i,e[t],e[t+1],e[t+2],e[t+3]);if(gT(n,i,e[t],e[t+1],e[t+2],e[t+3],r)>=s)return!1;const a=e[t+4]+(e[t+5]-e[t+4])*r,c=e[t+6]+(e[t+7]-e[t+6])*r;return o>=a-.5&&c>o+L6}function k6(e,t,n,i,o){const{index:s,data:r}=e,a=py(s,Math.floor(t/oi),Math.floor(n/oi)),c=s.cellEnd[a];for(let l=s.cellStart[a];l!==c;l++)if(B6(r,s.cellItems[l]*U6,t,n,i,o))return!0;return!1}const H6=[];function z6(e,t){return e.length===0?t:[...new Set([...e,...t])]}function G6(e,t,n,i,o){const s=Math.floor(t/oi),r=Math.floor(i/oi),a=Math.floor(n/oi)-s,c=Math.floor(o/oi)-r;let l=H6;for(let u=0;u<=c;u++)for(let f=0;f<=a;f++){const h=e.get(ls(s+f,r+u));h&&(l=z6(l,h))}return l}function bh(e,t,n=[],i=[],o,s=[]){const r=new Qd,a=new Qd;for(const m of e)for(let g=0;g+9<=m.length;g+=9)(I6(m,g,t)?r:a).add(m,g);const c=r.build(),l=a.build(),u=D6(i),f=Cv(n),h=Cv(s),d=F6(s),p=(m,g)=>{const _=jd(c,m,g),M=o?o(m,g):null;return _===null?M:M===null?_:Math.max(_,M)};return{viaductBarriers:n,viaductPillars:i,retainingWalls:s,heightAt(m,g){return p(m,g)},heightAtForZ(m,g,_){const M=p(m,g),x=jd(l,m,g,_+1.5);return x!==null&&(M===null||x>M)?x:M},isViaductBlocked(m,g,_,M){const x=ls(Math.floor(m/oi),Math.floor(g/oi)),v=M+.18;return N6(u.get(x),m,g,_,M)||O6(f.get(x),m,g,_,v*v)},isRetainingWallBlocked(m,g,_,M){const x=M+.15;return k6(d,m,g,_,x*x)},getRetainingWallsNear(m,g,_,M){return G6(h,m,g,_,M)},contains(m,g){return Dy(c,m,g)}}}function Iv(e){return e==="plaza"||e==="park"}const Lv=new WeakMap;function W6(e){return MT(e).index}function ds(e){return MT(e).surfaces}function MT(e){const t=Lv.get(e);if(t&&t.terrainCells===e.terrainCells&&t.chunksX===e.spec.chunksX&&t.nodes===e.nodes&&t.edges===e.edges&&t.tileRoles===e.tileRoles)return t;const n=Ei(e),i=i2(e.nodes,e.edges,e.terrainCells,e.spec.chunksX,n),s=typeof e.spec.chunksY=="number"&&typeof e.spec.seed=="number"?T2(e).map(d=>d.map(p=>Iv(p))):null,r=Co(e.nodes,e.edges),a=(d,p)=>{const m=Math.floor(d/le),g=Math.floor(p/le);return r?.contains(d,p)?null:(s?s[g]?.[m]:Iv(e.tileRoles?.[`${m},${g}`]))?n.meshHeightAt(d,p)+R6:null},c=bh([i.layer1RoadVertices,i.layer1SidewalkVertices],n,i.viaductBarriers,i.viaductPillars,a,[...i.retainingWalls,...i.riverBankWalls??[]]),l=bh([i.layer1RoadVertices],n),u=bh([i.layer1SidewalkVertices],n),f={isRoad:(d,p)=>l.contains(d,p)&&!u.contains(d,p),isSidewalk:(d,p)=>u.contains(d,p),sidewalkHeightAt:(d,p)=>u.heightAt(d,p)},h={terrainCells:e.terrainCells,chunksX:e.spec.chunksX,nodes:e.nodes,edges:e.edges,tileRoles:e.tileRoles,index:c,surfaces:f};return Lv.set(e,h),h}function Tm(e){const t=[];for(const{zBottom:n,height:i,setbackMeters:o=0}of e){const s=n+i,r=t.at(-1);r?.setback===o?r.zTop=Math.max(r.zTop,s):t.push({setback:o,zBottom:n,zTop:s})}return t}function vT(e,t){if(e.footprintPolygon&&e.footprintPolygon.length>=3){const n=e.footprintPolygon.map(([i,o])=>[i,o]);return{polygon:of(n,t)}}return e.footprintShape==="rounded_barrel"?{polygon:lm(e.x,e.y,e.w-t*2,e.d-t*2)}:{parts:e.collisionParts.map(n=>({...n,w:n.w-t*2,d:n.d-t*2}))}}const pf=.7;function mf(e,t,n){return Math.cos(e)*t+Math.sin(e)*n}function xT(e,t){return e.layers.some(n=>n.wallPattern===t)}function ST(e,t,n){return mf(e.facingRad,t,n)>pf&&xT(e,"signs")}function V6(e,t,n){return Gp(e,t,n)||ST(e,t,n)?!0:Math.abs(mf(e.facingRad,t,n))>pf&&xT(e,"louver")}const yT=[54015,16723349,16758531,2278750],Am=[15087942,1920728,16096779,889992,2042167,16347926,16317180,14362487],wm=.24,X6=8,Y6=8.5,$6=4.2,xu=4,ET=1;function zn(e,t,n){return mc(e,t,n,73244475,295559667,16)}function Z6(e){return e.underDeck?!1:e.kind==="commercial_building"||e.kind==="office_building"||e.kind==="station_complex"}function K6(e){return Math.max(e.baseZ,Tm(e.layers)[0]?.zTop??e.baseZ)}function q6(e,t,n,i){if(t.length<Y6)return null;const o=n-e.baseZ-xu-ET;if(o<4)return null;const s=e.kind==="commercial_building"?.65:e.kind==="station_complex"?.72:.3;if(zn(i,Math.round(t.length*10),101)>=s)return null;const r=Math.min(t.length*.72,6.8+zn(i,1,103)*5.2),a=Math.min(o,4.8+zn(i,2,107)*3.4),c=e.baseZ+xu+Math.min(o-a,o*.25);return bm("led_vision",e,t,{t:.5,offset:wm,width:r,zBottom:c,height:a,variant:Math.floor(zn(i,3,109)*yT.length)})}function J6(e){return e==="commercial_building"?.9:e==="station_complex"?.55:.62}function bm(e,t,n,i){const o=n.a[0]+(n.b[0]-n.a[0])*i.t+n.nx*i.offset,s=n.a[1]+(n.b[1]-n.a[1])*i.t+n.ny*i.offset,r=e==="led_vision"?yT:Am;return{kind:e,x:o,y:s,zBottom:i.zBottom,zTop:i.zBottom+i.height,width:i.width,depth:i.depth,projecting:i.projecting,angleRad:Math.atan2(n.ny,n.nx),variant:i.variant,colorHex:r[i.variant],cx:t.cx,cy:t.cy}}function Q6(e,t,n,i,o,s,r){const a=e.kind==="commercial_building"?5:4,c=Math.min(n,10+zn(i,o+15,227)*14),l=Math.max(2,Math.min(a,Math.floor(c/3.2))),u=.28,f=(c-u*(l-1))/l,h=e.baseZ+xu,d=e.kind==="commercial_building"?1.15:.95;for(const p of Array(l).keys()){const m=d+zn(i,o*13+p,239)*.65;r.push(bm("vertical_sign",e,t,{t:s,offset:wm+m*.5,width:.42,depth:m,projecting:!0,zBottom:h+p*(f+u),height:f,variant:Math.floor(zn(i,o*17+p*7+30,233)*Am.length)}))}}function j6(e,t,n){return t.length>=16&&e.kind==="commercial_building"?[.06,.5,.94]:t.length>=9.5?[.08,.92]:[zn(n,5,223)<.5?.12:.88]}function TT(e,t,n,i,o){if(t.length<$6)return;const s=n-e.baseZ-xu-ET;if(s<4.5||zn(i,4,211)>=J6(e.kind))return;const r=j6(e,t,i);for(const[a,c]of r.entries())Q6(e,t,s,i,a,c,o)}function t8(e,t,n,i,o,s){const r=e.baseZ+s,a=o===0?1.35:1.15;if(r+a>n-.8)return null;const c=o===0?.82:.42;return zn(i,8+o*3,307+o)>=c?null:bm("facade_banner",e,t,{t:.5,offset:wm,width:Math.min(t.length*.82,5.2+zn(i,9+o,311)*5.2),zBottom:r,height:a,variant:Math.floor(zn(i,10+o*5,313)*Am.length)})}function AT(e,t,n,i,o){if(t.length<5.5)return;const s=e.kind==="commercial_building"?[3.35,6.2,9.1]:[3.4];for(const[r,a]of s.entries()){const c=t8(e,t,n,i,r,a);c&&o.push(c)}}const Pv=.1;function e8(e,t){if(Math.min(e.zTop,t.zTop)-Math.max(e.zBottom,t.zBottom)<=Pv)return!1;const i=Math.abs((e.y-t.y)*Math.cos(t.angleRad)-(e.x-t.x)*Math.sin(t.angleRad));return(e.width+t.width)/2-i>Pv}function n8(e,t,n,i,o){const s=e.layers.find(a=>a.wallPattern==="signs")?.zBottom??n,r=[];AT(e,t,n,i,r),o.push(...r.filter(a=>a.zTop<=s)),TT(e,t,n,i,o)}function i8(e,t,n){if(!Z6(e))return;const i=K6(e);if(i-e.baseZ<X6)return;const o=J2(e),s=Math.round(e.x*10)*31+Math.round(e.y*10)*17;for(const[r,a]of o.entries()){if(!Q2(a,t))continue;const c=s+r*97;if(ST(e,a.nx,a.ny)){n8(e,a,i,c,n);continue}const l=q6(e,a,i,c),u=[];AT(e,a,i,c,u),TT(e,a,i,c,u),l?n.push(l,...u.filter(f=>!e8(f,l))):n.push(...u)}}function o8(e,t){const n=[];for(const i of e)i8(i,t,n);return n}const Ve={x:-Math.SQRT1_2,y:-Math.SQRT1_2},Dn=.55,wT={dirX:Ve.x,dirY:Ve.y,lengthPerMeter:Dn};function Dv(e,t,n){return(t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0])}function Rm(e){const t=[...e].sort((o,s)=>o[0]-s[0]||o[1]-s[1]);if(t.length<=2)return t;const n=[];for(const o of t){for(;n.length>=2&&Dv(n[n.length-2],n[n.length-1],o)<=0;)n.pop();n.push(o)}const i=[];for(let o=t.length-1;o>=0;o--){const s=t[o];for(;i.length>=2&&Dv(i[i.length-2],i[i.length-1],s)<=0;)i.pop();i.push(s)}return n.slice(0,-1).concat(i.slice(0,-1))}function Cm(e,t,n=0){const i=o=>{const s=Math.max(0,o)*Dn;return e.map(([r,a])=>[r+Ve.x*s,a+Ve.y*s])};return Rm([...i(n),...i(t)])}function Ec(e){const t=Tm(e.layers);return t.flatMap(({setback:n,zBottom:i,zTop:o},s)=>{const r=s===t.length-1?e.roofHeight??0:0,a={height:Math.max(0,o)+r,...s>0?{baseHeight:i}:{}},{polygon:c,parts:l}=vT(e,n);return l?l.map(u=>({polygon:my(u.x,u.y,u.w,u.d),...a})):[{polygon:e.footprintPolygon?Rm(c):c,...a}]})}function s8(e){const t=-Ve.x*Dn,n=-Ve.y*Dn,i=e/Math.hypot(t,1,n);return{x:t*i,y:i,z:n*i}}const ps=.085;function bT(e,t,n,i){let o=!0;const s=[0,0,0];for(let r=0;r<3;r++){const a=e[t+r*3],c=e[t+r*3+2],l=e[t+r*3+1]-n(a,c);l<i&&(o=!1),s[r]=l}return o?s:null}function Im(e,t,n,i){const o=[];for(let s=0;s+8<e.length;s+=9){const r=bT(e,s,t,n);if(r)for(let a=0;a<3;a++){const c=r[a]*Dn,l=e[s+a*3]+Ve.x*c,u=e[s+a*3+2]+Ve.y*c;o.push(l,t(l,u)+ps,u),i?.push(r[a])}}return new Float32Array(o)}const Ha=.55,r8=[{along:1,across:1,alongFirst:!0},{along:-1,across:1,alongFirst:!1},{along:-1,across:-1,alongFirst:!0},{along:1,across:-1,alongFirst:!1}];function Nv(e,t,n){return e>0?n:t}function OQ(e,t,n,i,o,s,r,a,c,l=wT){const u=Math.cos(o),f=Math.sin(o),h=s*.5,d=r*.5,p=Math.max(0,a)*l.lengthPerMeter,m=Math.max(0,c)*l.lengthPerMeter,g=(l.dirX*u+l.dirY*f)*(m-p),_=(l.dirY*u-l.dirX*f)*(m-p);let M=0;for(const{along:b,across:A,alongFirst:w}of r8){const C=n+u*h*b-f*d*A,y=i+f*h*b+u*d*A,S=w?g*b:_*A,I=w?_*A:g*b,F=S*I<0,U=Nv(F?S:S+I,p,m);if(e[M]=C+l.dirX*U,t[M]=y+l.dirY*U,M++,!F)continue;const B=Nv(I,p,m);e[M]=C+l.dirX*B,t[M]=y+l.dirY*B,M++}const x=e[M-1],v=t[M-1];return e.fill(x,M,8),t.fill(v,M,8),M}const a8=20;function P0(e,t,n){let i=!1;for(let o=0,s=e.length-1;o<e.length;s=o++){const r=e[o][0],a=e[o][1],c=e[s][0],l=e[s][1];a>n!=l>n&&t<(c-r)*(n-a)/(l-a)+r&&(i=!i)}return i}function c8(e,t,n){return t<e.minX||t>e.maxX||n<e.minY||n>e.maxY?!1:P0(e.poly,t,n)}function l8(e){const t=a8,n=new Map;let i=0;for(let o=0;o<e.length;o++){const s=e[o];if(s.length<3)continue;i++;const r={poly:s,...Qe(s)};gc(n,r,t,r)}return{polygonCount:i,isShadowedAt(o,s){const r=n.get(ls(Math.floor(o/t),Math.floor(s/t)));if(!r)return!1;for(let a=0;a<r.length;a++)if(c8(r[a],o,s))return!0;return!1}}}function RT(e){const t=e.terrainCells.length>0?q5(e):void 0,n=e.terrainCells.length>0?W6(e):null;return(i,o)=>{const s=t?t.meshHeightAt(i,o):0,r=n?.heightAt(i,o)??null;return r!==null&&r>s?r:s}}const u8={awnings:[],flags:[],entrances:[],signs:[],kickboards:[]},f8=[],Ov=new WeakMap;function CT(e){const t=Ov.get(e);if(t)return t;const n=e.terrainCells.length>0?Ei(e):void 0,{buildings:i,parkingLots:o}=xc(e,{includeVisualDetails:!1,cachedSurface:n,cachedCarriagewayMask:uf(e,n)}),r={plan:tT(i,ds(e),RT(e)),parkingLots:o};return Ov.set(e,r),r}function IT(e){return e.terrainCells.length===0?u8:CT(e).plan}function UQ(e){return e.terrainCells.length===0?f8:CT(e).parkingLots}const Uv=4.8,h8=4.6*4.6;function d8(e,t,n){return mc(e,t,n,668265263,374761393,15)}function p8(e,t,n,i,o,s){return s?s(e,t)&&s(e-n*o,t-i*o)&&s(e+n*o,t+i*o):!0}function m8(e,t,n){for(const i of n){const o=i.x-e,s=i.y-t;if(o*o+s*s<h8)return!0}return!1}function g8(e,t,n,i,o){if(t<=.08)return;const s=Math.cos(e.angle),r=Math.sin(e.angle),a=-r,c=s,l=Math.atan2(c,a),u=Uv*.5;for(const f of[-8.4,-3.2,3.2,8.4]){const h=e.x+a*f+s*.2,d=e.y+c*f+r*.2;p8(h,d,a,c,u,i)&&(m8(h,d,o)||o.push({x:h,y:d,z:n(h,d),angleRad:l,length:Uv}))}}function _8(e,t,n){const i=[];for(let o=0;o<e.length;o++){const s=e[o],r=d8(Math.round(s.x*10),Math.round(s.y*10),o+7);g8(s,r,t,n,i)}return i}function Zn(e,t,n,i){if(e.userData[t])return;e.userData[t]=!0;const o=e.onBeforeCompile.bind(e),s=e.customProgramCacheKey.bind(e);e.onBeforeCompile=(r,a)=>{o(r,a),i(r)},e.customProgramCacheKey=()=>`${s()}|${n}`,e.needsUpdate=!0}function Tc(e,t,n){if(typeof document>"u")return null;const i=document.createElement("canvas");i.width=e,i.height=t;const o=i.getContext("2d");if(!o)return null;n(o);const s=new cy(i);return s.colorSpace=on,s}const Fv=.22,LT={uSignageNight:{value:0}};let ra=null;const PT=[{bg:"#0c2440",accent:"#0284c7",sub:"#db2777",title:"SHIBUYA",jp:"シティビジョン"},{bg:"#3b0764",accent:"#be123c",sub:"#d97706",title:"NEON 24",jp:"ネオン横丁"},{bg:"#451a03",accent:"#b45309",sub:"#0369a1",title:"TOKYO",jp:"ビートスクエア"},{bg:"#064e3b",accent:"#047857",sub:"#ca8a04",title:"CROSS",jp:"スクランブル館"}],D0=[{bg:"#b91c1c",border:"#fef08a",fg:"#ffffff",text:["シ","ブ","ヤ","館"]},{bg:"#1d4ed8",border:"#93c5fd",fg:"#ffffff",text:["カ","フ","ェ","音"]},{bg:"#facc15",border:"#111827",fg:"#111827",text:["麺","処","東","京"]},{bg:"#0f766e",border:"#99f6e4",fg:"#ffffff",text:["薬","＆","雑","貨"]},{bg:"#111827",border:"#f59e0b",fg:"#fef08a",text:["B","A","R","24"]},{bg:"#ea580c",border:"#ffedd5",fg:"#ffffff",text:["焼","肉","横","丁"]},{bg:"#f8fafc",border:"#0f172a",fg:"#0f172a",text:["書","店","・","CD"]},{bg:"#be185d",border:"#fbcfe8",fg:"#ffffff",text:["カ","ラ","オ","ケ"]}];function M8(e){LT.uSignageNight.value=Math.max(0,Math.min(1,e))}function v8(e,t,n,i,o,s){const r=e.createLinearGradient(t,n,t+i,n+o);r.addColorStop(0,s.bg),r.addColorStop(.55,s.accent),r.addColorStop(1,s.sub),e.fillStyle=r,e.fillRect(t,n,i,o),e.fillStyle="rgba(0,0,0,0.16)";for(let a=n;a<n+o;a+=4)e.fillRect(t,a,i,1);e.strokeStyle="#0f172a",e.lineWidth=10,e.strokeRect(t+5,n+5,i-10,o-10),e.strokeStyle="rgba(255,255,255,0.85)",e.lineWidth=3,e.strokeRect(t+11,n+11,i-22,o-22),e.fillStyle="#ffffff",e.textAlign="center",e.textBaseline="middle",e.font="bold 42px sans-serif",e.fillText(s.title,t+i*.5,n+o*.4),e.font="bold 26px sans-serif",e.fillStyle="#fef9c3",e.fillText(s.jp,t+i*.5,n+o*.72)}function x8(e,t,n,i,o,s){e.fillStyle=s.bg,e.fillRect(t,n,i,o),e.strokeStyle=s.border,e.lineWidth=6,e.strokeRect(t+4,n+4,i-8,o-8),e.fillStyle=s.fg,e.textAlign="center",e.textBaseline="middle";const r=(o-24)/s.text.length;e.font=`bold ${Math.round(Math.min(i*.62,r*.8))}px sans-serif`;for(const[a,c]of s.text.entries())e.fillText(c,t+i*.5,n+12+r*(a+.5))}function S8(){return Tc(512,512,e=>{for(const[t,n]of PT.entries())v8(e,t%2*256,Math.floor(t/2)*128,256,128,n);for(const[t,n]of D0.entries())x8(e,t*64,256,64,256,n)})}function y8(){if(ra)return ra;const e=S8();return ra=new Je({map:e,vertexColors:!e,side:Kt}),Zn(ra,"buildingSignageGlow","buildingSignageGlow",t=>{t.uniforms.uSignageNight=LT.uSignageNight,t.fragmentShader=`uniform float uSignageNight;
${t.fragmentShader}`.replace("#include <dithering_fragment>",`gl_FragColor.rgb *= mix(0.68, 0.94, uSignageNight);
#include <dithering_fragment>`)}),ra}function DT(e){if(e.kind==="facade_banner"){const i=e.variant%PT.length,o=i%2,s=Math.floor(i/2),r=o*.5,a=r+.5,c=1-s*.25,l=c-.25;return[r,l,a,c]}const t=e.variant/D0.length,n=t+1/D0.length;return[t,0,n,.5]}function Ye(e,t,n,i,o,s,r,a,c,l=1){e.push(o,s,r),t.push(a,c),n.push(i.r*l,i.g*l,i.b*l)}function E8(e,t,n,i){const o=Math.cos(i.angleRad),s=Math.sin(i.angleRad),r=i.width*.5,a=(i.depth??1.2)*.5,c=s*r,l=-o*r,u=o*a,f=s*a,h=new Y(i.colorHex),[d,p,m,g]=DT(i),_=(S,I,F,U,B=1)=>{Ye(e,t,n,h,S[0],S[1],S[2],d,p,B),Ye(e,t,n,h,I[0],I[1],I[2],m,p,B),Ye(e,t,n,h,F[0],F[1],F[2],m,g,B),Ye(e,t,n,h,S[0],S[1],S[2],d,p,B),Ye(e,t,n,h,F[0],F[1],F[2],m,g,B),Ye(e,t,n,h,U[0],U[1],U[2],d,g,B)},M=[i.x-u-c,i.zBottom,i.y-f-l],x=[i.x-u+c,i.zBottom,i.y-f+l],v=[i.x+u-c,i.zBottom,i.y+f-l],b=[i.x+u+c,i.zBottom,i.y+f+l],A=[M[0],i.zTop,M[2]],w=[x[0],i.zTop,x[2]],C=[v[0],i.zTop,v[2]],y=[b[0],i.zTop,b[2]];_(M,v,C,A,1),_(b,x,w,y,1),_(v,b,y,C,.55),_(A,C,y,w,.45),_(M,x,b,v,.4)}function T8(e,t,n,i){if(i.projecting){E8(e,t,n,i);return}const o=Math.cos(i.angleRad),s=Math.sin(i.angleRad),r=s*(i.width*.5),a=-o*(i.width*.5),c=o*Fv,l=s*Fv,u=new Y(i.colorHex),[f,h,d,p]=DT(i),m=i.x-r,g=i.y-a,_=i.x+r,M=i.y+a;Ye(e,t,n,u,m,i.zBottom,g,f,h),Ye(e,t,n,u,_,i.zBottom,M,d,h),Ye(e,t,n,u,_,i.zTop,M,d,p),Ye(e,t,n,u,m,i.zBottom,g,f,h),Ye(e,t,n,u,_,i.zTop,M,d,p),Ye(e,t,n,u,m,i.zTop,g,f,p),Ye(e,t,n,u,m,i.zTop,g,f,p,.45),Ye(e,t,n,u,_,i.zTop,M,d,p,.45),Ye(e,t,n,u,_-c,i.zTop,M-l,d,p,.45),Ye(e,t,n,u,m,i.zTop,g,f,p,.45),Ye(e,t,n,u,_-c,i.zTop,M-l,d,p,.45),Ye(e,t,n,u,m-c,i.zTop,g-l,f,p,.45)}function A8(e){const t=e.filter(a=>a.kind!=="led_vision");if(t.length===0)return null;const n=[],i=[],o=[];for(const a of t)T8(n,i,o,a);const s=new re;s.setAttribute("position",new Ut(n,3)),s.setAttribute("uv",new Ut(i,2)),s.setAttribute("color",new Ut(o,3)),s.computeBoundingSphere();const r=new Ct(s,y8());return r.name="buildingSignage",r.userData.noOcclusion=!0,r}const w8={balcony:7,tile:8,blind:9,rail:10,concrete:11,sign:12},b8={balcony:3,tile:2.2,blind:2.5,rail:1.5,concrete:1.8,sign:1.2},R8=`
#define FACADE_BOX(p,lo,hi,s) (smoothstep((lo).x-(s).x,(lo).x+(s).x,(p).x)*(1.0-smoothstep((hi).x-(s).x,(hi).x+(s).x,(p).x))*smoothstep((lo).y-(s).y,(lo).y+(s).y,(p).y)*(1.0-smoothstep((hi).y-(s).y,(hi).y+(s).y,(p).y)))
if(vFacade.z > 6.5){
  float shade = floor(vFacade.w+0.5);
  float tint = mod(shade,256.0)/255.0;
  float level = floor(shade/256.0);
  float bay = floor(vFacade.x);
  vec2 p = vec2(vFacade.x-bay,vFacade.y);
  vec2 s = clamp(facadePixel,vec2(0.004),vec2(0.24));
  float fine = 1.0-smoothstep(0.05,0.16,max(facadePixel.x,facadePixel.y));
  vec3 cell = fract(vec3(bay,level,tint)*vec3(0.1031,0.11369,3.13787));
  cell += dot(cell,cell.yzx+19.19);
  float seed = fract((cell.x+cell.y)*cell.z);
  float wear = fract(sin(dot(floor(vWinPos.xz*0.8),vec2(12.9898,78.233)))*43758.5453);
  vec3 wall = vColor.rgb*0.62;
  vec3 glass = mix(vec3(0.030,0.042,0.056),vec3(0.085,0.110,0.130),p.y*0.7+seed*0.3);
  vec3 sash = vec3(0.24,0.25,0.26);
  float window = 0.0;
  if(vFacade.z < 7.5){
    // バルコニーの奥の壁: 掃き出し窓と室外機。手すり・床・仕切りは立体で作る（BalconyMesh）
    float door = FACADE_BOX(p,vec2(0.16,0.05),vec2(0.84,0.84),s);
    float frame = door*(1.0-FACADE_BOX(p,vec2(0.19,0.05),vec2(0.81,0.80),s));
    float mullion = door*(1.0-smoothstep(0.012,0.012+s.x,abs(p.x-0.5)));
    vec3 inner = wall*0.52;
    vec3 curtain = mix(glass,vec3(0.40,0.38,0.33),step(0.62,seed)*0.62*step(0.5,fract(p.x+seed)));
    vec3 color = mix(inner,curtain,door);
    color = mix(color,sash,max(frame,mullion));
    float unit = FACADE_BOX(p,vec2(0.05,0.08),vec2(0.15,0.34),s)*step(0.45,seed);
    color = mix(color,vec3(0.50),unit);
    color *= mix(1.0,0.38,smoothstep(0.50,0.96,p.y));
    window = door;
    diffuseColor.rgb = color;
  } else if(vFacade.z < 8.5){
    // 小窓のタイル張り: 目地、引き違いの小窓、窓下の室外機
    vec2 joint = abs(fract(vec2(vFacade.x*9.0,vFacade.y*22.0))-0.5);
    float grout = max(smoothstep(0.40,0.48,joint.x),smoothstep(0.38,0.47,joint.y))*fine;
    float brick = fract(sin(dot(floor(vec2(vFacade.x*9.0,vFacade.y*22.0+level*3.0)),vec2(41.3,289.1)))*4375.85);
    vec3 color = wall*(1.0-0.16*grout)*(1.0+0.09*(brick-0.5)*fine);
    float wide = 0.17+0.10*step(0.5,tint);
    vec2 lo = vec2(0.5-wide,0.36), hi = vec2(0.5+wide,0.80);
    window = FACADE_BOX(p,lo,hi,s);
    float outer = FACADE_BOX(p,lo-vec2(0.030,0.026),hi+vec2(0.030,0.026),s);
    color = mix(color,sash,outer);
    color = mix(color,wall*1.22,FACADE_BOX(p,vec2(lo.x-0.05,0.31),vec2(hi.x+0.05,0.335),s));
    vec3 pane = mix(glass,vec3(0.44,0.42,0.37),step(0.66,seed)*0.55*step(0.55,p.y));
    pane = mix(pane,sash,1.0-smoothstep(0.010,0.010+s.x,abs(p.x-0.5)));
    pane *= mix(0.62,1.0,1.0-smoothstep(0.70,0.80,p.y));
    color = mix(color,pane,window);
    float unit = FACADE_BOX(p,vec2(0.34,0.07),vec2(0.64,0.27),s)*step(0.72,fract(seed*7.7));
    float fan = 1.0-smoothstep(0.30,0.36,length((p-vec2(0.45,0.17))*vec2(4.0,4.6)));
    color = mix(color,mix(vec3(0.52),vec3(0.20),fan*fine),unit);
    diffuseColor.rgb = color;
  } else if(vFacade.z > 11.5){
    // 看板: 看板ごとに 1 色の地と、画数の多い文字に見える線の並び。夜は内照式として面全体が光る
    float hue = floor(fract(tint*17.31)*8.0);
    vec3 board = hue < 1.0 ? vec3(0.58,0.03,0.04) : (hue < 2.0 ? vec3(0.03,0.13,0.50)
      : (hue < 3.0 ? vec3(0.78,0.54,0.03) : (hue < 4.0 ? vec3(0.72,0.72,0.68)
      : (hue < 5.0 ? vec3(0.03,0.035,0.05) : (hue < 6.0 ? vec3(0.76,0.22,0.02)
      : (hue < 7.0 ? vec3(0.02,0.32,0.17) : vec3(0.68,0.06,0.32)))))));
    bool pale = hue == 2.0 || hue == 3.0;
    vec3 ink = pale ? (tint > 0.5 ? vec3(0.55,0.02,0.03) : vec3(0.04,0.05,0.10)) : vec3(0.84,0.83,0.78);
    float design = fract(tint*29.7);
    vec2 g = (p-vec2(0.13,design < 0.5 ? 0.24 : 0.40))/vec2(0.74,design < 0.5 ? 0.52 : 0.44);
    float inside = step(0.0,g.x)*step(g.x,1.0)*step(0.0,g.y)*step(g.y,1.0);
    vec2 cellId = floor(g*vec2(3.0,4.0)), q = abs(fract(g*vec2(3.0,4.0))-0.5);
    vec2 dice = fract(sin(vec2(dot(cellId,vec2(12.7,31.1)),dot(cellId,vec2(26.9,18.3)))+seed*61.7+tint*9.0)*43758.5);
    float stroke = max(step(0.34,dice.x)*step(q.y,0.19),step(0.52,dice.y)*step(q.x,0.17));
    float glyph = inside*mix(0.42,stroke,fine);
    vec3 color = board*(0.90+0.14*p.y);
    if(design >= 0.5) color = mix(color,mix(ink,board,0.35),FACADE_BOX(p,vec2(-1.0,0.12),vec2(2.0,0.28),s));
    color = mix(color,ink,glyph);
    color = mix(color,ink*0.75,1.0-smoothstep(0.022,0.022+s.y,min(p.y,1.0-p.y)));
    totalEmissiveRadiance += color*(0.10+0.55*uWindowGlow);
    diffuseColor.rgb = color;
  } else if(vFacade.z > 10.5){
    // 打ち放しコンクリート: 型枠の継ぎ目、セパレーターの丸い穴、板ごとの色むら、雨だれ
    float course = vWinPos.y/0.9;
    vec2 f = vec2(p.x,fract(course));
    float board = fract(sin(dot(vec2(bay,floor(course)),vec2(41.3,289.1))+tint*31.7)*4375.85);
    vec3 color = wall*(0.93+0.13*board+0.05*wear);
    vec2 seam = min(f,1.0-f)*vec2(1.8,0.9);
    color *= 1.0-0.34*(1.0-smoothstep(0.012,0.030,min(seam.x,seam.y)))*fine;
    vec2 hole = (abs(f-0.5)-vec2(0.25,0.24))*vec2(1.8,0.9);
    color *= 1.0-0.52*(1.0-smoothstep(0.030,0.048,length(hole)))*fine;
    float drip = fract(sin(floor(vFacade.x*6.0)*12.9898+tint*78.2)*43758.5453);
    color *= 1.0-0.15*step(0.70,drip)*smoothstep(0.25,1.0,p.y);
    diffuseColor.rgb = color;
  } else if(vFacade.z > 9.5){
    // バルコニーの手すり: 床版の小口と、棟ごとに違う腰壁（縦格子・コンクリート・ガラス）
    float post = 1.0-smoothstep(0.022,0.022+s.x,min(p.x,1.0-p.x));
    float bars = mix(0.42,step(0.30,abs(fract(vFacade.x*11.0)-0.5)),fine);
    vec3 color = wall*(1.04+0.05*wear);
    if(tint < 0.34) color = mix(wall*0.16,vec3(0.34,0.35,0.36),max(bars,post));
    else if(tint > 0.70) color = mix(vec3(0.13,0.19,0.21)+0.07*p.y,vec3(0.42,0.43,0.44),post);
    color = mix(color,vec3(0.60),smoothstep(0.92-s.y,0.92+s.y,p.y)*step(0.34,abs(tint-0.52)+0.16));
    float slab = 1.0-smoothstep(0.17-s.y,0.17+s.y,p.y);
    color = mix(color*(1.0-0.35*(1.0-smoothstep(0.17,0.25,p.y))),wall*1.18,slab);
    diffuseColor.rgb = color;
  } else {
    // 窓のない側面: モルタルの打ち継ぎ・雨だれ・縦配管・換気口
    float streak = fract(sin(floor(vFacade.x*7.0)*12.9898+tint*78.2)*43758.5453);
    vec3 color = mix(wall,vec3(dot(wall,vec3(0.333))),0.45)*(0.84+0.07*wear);
    color *= 1.0-0.13*step(0.72,streak)*fine;
    color *= 1.0-0.20*(1.0-smoothstep(0.012,0.012+s.y,p.y));
    float lane = step(0.70,fract(sin(bay*91.7+tint*311.7)*4375.85));
    float pipe = lane*(1.0-smoothstep(0.022,0.022+s.x,abs(p.x-0.30)));
    color = mix(color,vec3(0.40,0.41,0.41),pipe);
    color *= 1.0-0.30*lane*(1.0-smoothstep(0.018,0.018+s.x,abs(p.x-0.345)))*fine;
    float vent = FACADE_BOX(p,vec2(0.62,0.58),vec2(0.74,0.70),s)*step(0.74,seed);
    color = mix(color,mix(vec3(0.42),vec3(0.16),step(0.5,fract(p.y*42.0))*fine),vent);
    diffuseColor.rgb = color;
  }
  facadeMask = window;
}
`;function C8(e,t,n){const i=n%5;if(t>3)return e;if(e.length===8)return e.flatMap((r,a)=>N0(e,a,t,!1));if(e.length===5)return I8(e,t,n);if(e.length!==4||i===4)return e;const o=(n>>2)%4,s=e.slice();for(let r=3;r>=0;r--){if(r!==o&&!(i===3&&r===(o+1)%4))continue;const a=N0(e,r,t,i===1||i===2);s.splice(r,1,...a)}return s}function I8(e,t,n){for(let i=0;i<e.length;i++){const o=((n>>2)+i)%e.length,s=N0(e,o,t,!0);if(s.length>1)return[...e.slice(0,o),...s,...e.slice(o+1)]}return e}function N0(e,t,n,i){const[o,s]=e[t],r=e[(t+e.length-1)%e.length],a=e[(t+1)%e.length],c=Math.hypot(r[0]-o,r[1]-s),l=Math.hypot(a[0]-o,a[1]-s),u=(r[0]-o)*(a[1]-s)-(r[1]-s)*(a[0]-o),f=e.length===5?5:8;if(Math.min(c,l)<f||Math.abs(u)<.4*c*l)return[e[t]];const h=i?Math.min(5.6,c*.34,l*.34):Math.min(n===3?3.2:2.3,c*.22,l*.22),d=[o+(r[0]-o)*h/c,s+(r[1]-s)*h/c],p=[o+(a[0]-o)*h/l,s+(a[1]-s)*h/l];return i?[0,1/3,2/3,1].map(m=>[o+(d[0]-o)*(1-m)**2+(p[0]-o)*m*m,s+(d[1]-s)*(1-m)**2+(p[1]-s)*m*m]):[d,p]}function za(e){return(Math.imul(Math.round(e.x*10),73)^Math.imul(Math.round(e.y*10),151))&255}function Su(e,t){return{kind:w8[e],pitch:b8[e],tint:t}}const Lm={kind:3,pitch:2};function L8(e,t){return e==="louver"?{...Lm,tint:t}:Su(e==="signs"?"tile":e,t)}const P8=new Set(["ground","lower","mid"]);function D8(e,t,n,i){if(P8.has(t.role)&&Gp(e,...i))return Su("blind",za(e));const o=Math.abs(mf(e.facingRad,...i))>pf;return t.wallPattern==="balcony"&&!o?Su("tile",za(e)):t.wallPattern==="concrete"&&o?{...Lm,tint:za(e)}:n}const N8=new Map([["mid_office",{kind:1,pitch:1.65}],["mid_office_ribbon",{kind:2,pitch:1.8}],["mid_commercial_glass",Lm]]);function NT(e,t){const n=za(e),i=e.kind==="station_complex";if(t.role==="ground"){if(i)return{kind:6,pitch:2.5,tint:n,stationBase:e.baseZ};if(e.kind==="commercial_building")return{kind:5,pitch:2,tint:n}}if(t.role!=="mid")return;if(t.wallPattern)return L8(t.wallPattern,n);if(i)return{kind:4,pitch:2.4,tint:n,stationBase:e.baseZ};const o=N8.get(t.moduleId);return o&&{...o,tint:n}}const O8=`
float facadeMask = -1.0;
vec2 facadePixel = clamp(fwidth(vFacade.xy)*0.48,vec2(0.002),vec2(0.24));
${R8} else if(vFacade.z > 0.5){
  float style = floor(vFacade.z+0.5);
  float shade = floor(vFacade.w+0.5);
  float tint = mod(shade,256.0) / 255.0;
  float pal = fract(tint * 5.73 + 0.17);
  bool shop = style >= 5.0;
  bool station = style == 4.0 || style == 6.0;
  vec2 panel = vec2(fract(vFacade.x),vFacade.y);
  vec2 rim = min(panel,1.0-panel);
  float post = station ? 0.036 : (style==1.0 ? 0.14 : (style==2.0 ? 0.042 : 0.030));
  float band = style==1.0 ? 0.17 : (style==2.0 ? 0.125 : 0.042);
  vec2 edge = vec2(post,band);
  vec2 pane = smoothstep(edge-facadePixel, edge+facadePixel, rim);
  facadeMask = pane.x*pane.y;
  float bay = floor(vFacade.x);
  float level = floor(shade/256.0);
  vec3 cell = fract(vec3(bay,level,tint)*vec3(0.1031,0.11369,3.13787));
  cell += dot(cell,cell.yzx+19.19);
  float variation = fract((cell.x+cell.y)*cell.z);
  float blindSeed = fract(variation * 13.37 + tint * 4.1);
  vec3 viewRay = normalize(cameraPosition-vWinPos);
  vec3 wallNormal = inverseTransformDirection(normal,viewMatrix);
  vec2 interiorRay = vec2(dot(viewRay.xz,vec2(wallNormal.z,-wallNormal.x)),viewRay.y)
    / max(0.42,abs(dot(viewRay,wallNormal)));
  vec3 mirror = reflect(-viewRay,wallNormal);
  float sky = clamp(0.52+0.42*mirror.x+0.28*mirror.z+vWinPos.y*0.006,0.0,1.0);
  float skyline = fract((vWinPos.x+vWinPos.z)*0.052+mirror.x*0.42+tint+vWinPos.y*0.011);
  float reflected = smoothstep(0.24,0.28,skyline)*(1.0-smoothstep(0.56,0.61,skyline));
  // 棟ごとの外壁パレット（ベージュ・オフホワイト・赤茶タイル・ウォームグレー・ダークチャコール）
  vec3 wallBase = pal < 0.28 ? vec3(0.60,0.54,0.44)
    : (pal < 0.50 ? vec3(0.66,0.67,0.66)
    : (pal < 0.68 ? vec3(0.48,0.32,0.27)
    : (pal < 0.84 ? vec3(0.45,0.44,0.42)
    : vec3(0.16,0.19,0.23))));
  // タイル目地・コンクリート打ち継ぎを低負荷で付与
  float tileX = 1.0 - smoothstep(0.0, 0.055, abs(fract(vFacade.x * 4.0) - 0.5));
  float tileY = 1.0 - smoothstep(0.0, 0.065, abs(fract(vFacade.y * 5.0) - 0.5));
  float masonry = (style <= 2.0) ? (1.0 - 0.11 * max(tileX, tileY)) : 1.0;
  // ガラス色（高層カーテンウォール・横連窓は濃色ダークブルー〜チャコールで引き締める）
  vec3 glassTone = style == 3.0
    ? mix(vec3(0.022,0.042,0.072), vec3(0.045,0.088,0.118), pal)
    : (style == 2.0
      ? mix(vec3(0.026,0.036,0.052), vec3(0.050,0.048,0.044), pal)
      : (pal < 0.35 ? vec3(0.042,0.048,0.056)
        : (pal < 0.68 ? vec3(0.052,0.045,0.040)
        : vec3(0.032,0.052,0.078))));
  vec3 glass = glassTone * (0.28 + sky*0.72 + 0.65*variation + 1.05*reflected + 0.35*(1.0-panel.y));
  glass += mix(vec3(0.16,0.22,0.28), vec3(0.24,0.28,0.32), pal) * smoothstep(0.76,1.0,skyline) * sky * (0.45 + 0.55*variation);
  // 窓ごとのブラインド（上端からランダム高さで降りた淡い横縞）
  if(style <= 3.0 && blindSeed > 0.42){
    float blindDrop = mix(0.26, 0.85, fract(blindSeed * 7.13));
    float inBlind = step(1.0 - blindDrop, panel.y);
    float slat = 0.90 + 0.10 * sin(panel.y * 78.0);
    vec3 blindCol = mix(vec3(0.36,0.34,0.31), vec3(0.50,0.49,0.46), fract(variation*3.7));
    glass = mix(glass, blindCol * slat * (0.40 + 0.24*sky), inBlind * (style==3.0 ? 0.22 : 0.46));
  }
  float trim = smoothstep(-facadePixel.y,0.044+facadePixel.y,rim.y)*smoothstep(-facadePixel.x,0.038+facadePixel.x,rim.x);
  vec3 frame = mix(vec3(0.045,0.058,0.072),vec3(0.90,0.91,0.89),trim);
  if(style<=3.0){
    vec3 sashCol = pal > 0.82 ? vec3(0.10,0.12,0.15) : vec3(0.16,0.17,0.19);
    float lip = smoothstep(0.0,0.052,panel.y)*(1.0-smoothstep(0.052,0.115,panel.y));
    float pier = 1.0-step(0.5,mod(floor(vFacade.x+0.5),mix(3.0,5.0,step(0.5,tint))));
    float pillar = pier*(1.0-smoothstep(0.06,0.13,rim.x));
    float innerRim = (1.0 - smoothstep(0.0, 0.032, rim.x - post)) * (1.0 - smoothstep(0.0, 0.038, rim.y - band));
    if(style == 3.0){
      // 全面カーテンウォール: 濃い外壁帯＋細いアルミマリオン
      vec3 mullion = mix(vec3(0.10,0.12,0.15), vec3(0.32,0.36,0.40), lip);
      float spandrel = 1.0 - smoothstep(0.10, 0.14, panel.y);
      float cwCol = mix(0.20, 0.34, pal);
      frame = mix(wallBase * cwCol, mullion, trim);
      glass = mix(glass, wallBase * 0.16 * (0.85 + 0.35*sky), spandrel * 0.85);
      facadeMask *= 1.0 - 0.82*pillar;
      frame = mix(frame, wallBase * 0.24, pillar * 0.68);
    } else {
      // 雑居・オフィスビル: タイル/コンクリート外壁＋アルミサッシ窓
      float sill = smoothstep(band - 0.035, band, panel.y) * (1.0 - smoothstep(band, band + 0.045, panel.y));
      frame = wallBase * masonry * (0.86 + 0.14*lip - 0.14*(1.0-panel.y)*0.5);
      // 窓の内枠（暗色アルミサッシ）
      frame = mix(frame, sashCol, smoothstep(post - 0.032, post - 0.004, rim.x) * smoothstep(band - 0.032, band - 0.004, rim.y));
      frame = mix(frame, wallBase * 1.10, sill * 0.48);
      if(style == 2.0){
        // 横連窓: シマウマ感を抑え、引き締まったダーク系スパンドレル帯にする
        float isDarkTower = step(28.0, vWinPos.y) + step(0.80, pal);
        vec3 ribbonCol = isDarkTower > 0.5 ? vec3(0.18,0.21,0.25) : wallBase * 0.72;
        frame = mix(frame, ribbonCol * masonry, 0.78);
        glass *= 0.88;
      } else {
        facadeMask *= 1.0 - 0.78*pillar;
      }
      // 商業低層階のみ（ワールド標高基準で高層への誤混入を防止）ごく控えめにテナント窓貼りシートを散らす
      if(vWinPos.y < 14.0 && variation > 0.86 && pal < 0.55){
        float poster = smoothstep(0.20, 0.26, panel.y) * (1.0 - smoothstep(0.58, 0.64, panel.y))
          * smoothstep(0.18, 0.24, panel.x) * (1.0 - smoothstep(0.76, 0.82, panel.x));
        vec3 decal = fract(variation * 19.7) < 0.38 ? vec3(0.78,0.20,0.18)
          : (fract(variation * 19.7) < 0.70 ? vec3(0.85,0.66,0.14) : vec3(0.16,0.44,0.74));
        glass = mix(glass, decal * 0.80, poster * 0.68);
      }
      // 窓下辺・上辺の奥行き影
      glass *= mix(0.68, 1.0, smoothstep(band, band + 0.14, panel.y));
      glass *= mix(0.72, 1.0, smoothstep(0.0, 0.16, 1.0 - panel.y));
    }
    glass *= 1.0 - 0.18 * innerRim;
  }
  if(station){
    float major = 1.0-step(0.5,mod(floor(vFacade.x+0.5),4.0));
    frame = mix(vec3(0.044,0.075,0.095),vec3(0.53,0.62,0.64),trim+major*0.28);
    vec2 concourse = vFacade.xy-interiorRay*vec2(0.58,0.23);
    float brace = abs(fract(concourse.x*0.25)-0.5)*2.0;
    float steel = 1.0-smoothstep(0.03,0.11,abs(fract(concourse.y)-brace));
    float beam = 1.0-smoothstep(0.04,0.12,abs(fract(concourse.y)-0.32));
    float hall = 1.0-smoothstep(13.0,26.0,level*0.5);
    vec2 gallery = vFacade.xy-interiorRay*vec2(1.28,0.42);
    float stairY=abs(fract(gallery.x/8.0)-0.5)*2.0;
    float stairDist=fract(gallery.y)-stairY;
    float stair=1.0-smoothstep(0.055,0.12,abs(stairDist));
    float rail=1.0-smoothstep(0.014,0.055,abs(stairDist-0.19));
    float lamp = smoothstep(0.17,0.29,fract(gallery.x*1.5))*
      (1.0-smoothstep(0.035,0.10,abs(fract(gallery.y)-0.68)));
    float structure=max(beam,steel*0.83);
    glass=mix(glass,vec3(0.13,0.17,0.19),hall*stair);
    glass=mix(glass,vec3(0.018,0.037,0.05),hall*structure);
    float interior=(0.12+0.63*lamp)*(1.0-stair)+0.32*rail;
    totalEmissiveRadiance += vec3(1.0,0.53,0.17)*facadeMask*hall*(1.0-structure)*interior*mix(1.0,0.72,uWindowGlow);
  }
  float lit = step(station ? 0.85 : 0.88,variation);
  float strip = 1.0-smoothstep(0.05,0.18,abs(panel.y-0.68));
  glass += vec3(0.58,0.40,0.20)*lit*(0.16+strip*0.55);
  if(shop){
    vec2 shelfDepth = vFacade.xy-interiorRay*vec2(0.37,0.15);
    float shelf = smoothstep(0.04,0.11,shelfDepth.y)*(1.0-smoothstep(0.53,0.60,shelfDepth.y));
    float door = step(0.5,mod(bay,4.0));
    float stock = fract(floor(shelfDepth.x*5.0)*0.43+floor(shelfDepth.y*6.0)*0.31+tint);
    float ceiling = 1.0-smoothstep(0.035,0.095,abs(shelfDepth.y-0.60));
    float divider = smoothstep(0.02,0.13,abs(fract(shelfDepth.x*0.5)-0.5));
    float light = (0.16+0.42*variation+ceiling*1.16)*(1.0-shelf*door*(0.28+0.68*stock))*(0.20+0.80*divider);
    float jamb = smoothstep(0.018,0.065,abs(panel.x-0.5));
    facadeMask *= mix(jamb,1.0,door);
    totalEmissiveRadiance += mix(vec3(1.0,0.40,0.08),vec3(1.0,0.70,0.28),tint)*light*facadeMask*mix(1.0,0.72,uWindowGlow);
    glass *= 0.26;
    frame *= 0.14;
  }
  diffuseColor.rgb = mix(frame,glass,facadeMask);
}
`,O0=256,Bv=.68,kv=.78,U8=4,F8=64;function Xs(e,t,n){let i=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967295}function B8(e,t,n,i,o){const s=i/n,r=e/n,a=t/n,c=Math.floor(r),l=Math.floor(a),u=r-c,f=a-l,h=u*u*(3-2*u),d=f*f*(3-2*f),p=c%s,m=(c+1)%s,g=l%s,_=(l+1)%s,M=Xs(p,g,o)+(Xs(m,g,o)-Xs(p,g,o))*h,x=Xs(p,_,o)+(Xs(m,_,o)-Xs(p,_,o))*h;return M+(x-M)*d}function Rh(e,t,n,i,o,s){let r=0,a=0;for(let l=0;l<n.length;l++){const[u,f]=n[l];r+=B8(e,t,u,i,o+l*7919)*f,a+=f}const c=.5+(r/a-.5)*s;return Math.max(0,Math.min(255,Math.round(c*255)))}const k8=[[2,.35],[4,.3],[8,.2],[16,.15]],H8=[[32,.6],[64,.4]],z8=[[8,.55],[16,.45]];function G8(e=O0){const t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let i=0;i<e;i++){const o=(n*e+i)*4;t[o]=Rh(i,n,k8,e,11,2.4),t[o+1]=Rh(i,n,H8,e,23,2),t[o+2]=Rh(i,n,z8,e,37,2),t[o+3]=255}return t}let Ch=null;const OT={value:0};function W8(e){OT.value=Math.max(0,Math.min(1,e))}function UT(){if(Ch)return Ch;const e=new vs(G8(),O0,O0,an);return e.wrapS=si,e.wrapT=si,e.generateMipmaps=!0,e.minFilter=so,e.magFilter=we,e.needsUpdate=!0,Ch=e,e}function V8(){return`
      // ASPHALT_REPAIR_AND_WEAR: 矩形補修パッチ・タール目地・タイヤ走行ムラ・マンホール蓋
      float aa = max(0.035, 0.5 * length(fwidth(vRoadUv)));
      vec2 repairCell = floor(vRoadUv / 12.0);
      vec3 seed = fract(repairCell.xyx * vec3(0.1031, 0.1030, 0.0973));
      seed += dot(seed, seed.yzx + 33.33);
      vec3 jitter = fract((seed.xxy + seed.yzz) * seed.zyx);
      vec2 halfSize = mix(vec2(1.2, 2.7), vec2(2.7, 1.2), step(0.5, jitter.z));
      vec2 edgeDist = abs(mod(vRoadUv, 12.0) - 3.0 - 6.0 * jitter.xy) - halfSize;
      float rim = max(edgeDist.x, edgeDist.y);
      float repairMask = 1.0 - smoothstep(-aa, aa, rim);
      float seam = 1.0 - smoothstep(0.0, aa + 0.07, abs(rim));
      float repairActive = step(0.42, jitter.x);
      vec3 patchTint = mix(vec3(0.78, 0.80, 0.84), vec3(0.86, 0.87, 0.89), step(0.7, jitter.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * patchTint, repairActive * repairMask);
      diffuseColor.rgb *= 1.0 - repairActive * 0.28 * seam;

      // タイヤ走行帯の微細な摩耗・黒ずみ（ワールド軸に沿った走行帯＋交差点内の油染み）
      float wearNoise = texture2D(uRoadDetail, vRoadUv * 0.0625 + vec2(0.17, 0.43)).b;
      float trackBand = 0.5 + 0.5 * cos(vRoadUv.x * 1.05) * cos(vRoadUv.y * 1.05);
      float tireWear = smoothstep(0.32, 0.82, wearNoise) * (0.35 + 0.65 * trackBand);
      diffuseColor.rgb *= 1.0 - 0.16 * tireWear;

      // 鋳鉄マンホール蓋（14m 格子内で決定論的に配置）＋細いタールクラック補修線
      float crackWave = abs(fract((vRoadUv.x * 0.09 + sin(vRoadUv.y * 0.35) * 0.14)) - 0.5);
      float crackLine = (1.0 - smoothstep(0.0, 0.004 + aa * 0.05, crackWave)) * step(0.58, wearNoise);
      diffuseColor.rgb *= 1.0 - 0.22 * crackLine;

      vec2 mhCell = floor(vRoadUv / 14.0);
      vec2 mhHash = fract(sin(vec2(dot(mhCell, vec2(127.1, 311.7)), dot(mhCell, vec2(269.5, 183.3)))) * 43758.5453);
      vec2 mhCenter = (mhCell + 0.22 + 0.56 * mhHash) * 14.0;
      float mhDist = length(vRoadUv - mhCenter);
      float mhActive = step(0.32, fract(mhHash.x * 13.7 + mhHash.y * 7.3));
      float mhRimOut = (1.0 - smoothstep(0.47 - aa, 0.47 + aa, mhDist)) * mhActive;
      float mhOuter = (1.0 - smoothstep(0.41 - aa, 0.41 + aa, mhDist)) * mhActive;
      float mhInner = (1.0 - smoothstep(0.34 - aa, 0.34 + aa, mhDist)) * mhActive;
      float mhMetalRim = max(0.0, mhRimOut - mhOuter);
      float mhGroove = max(0.0, mhOuter - mhInner);
      float mhPattern = 0.78 + 0.24 * step(0.48, fract((vRoadUv.x - mhCenter.x) * 9.0)) * step(0.48, fract((vRoadUv.y - mhCenter.y) * 9.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.36, 0.39), mhMetalRim * 0.85);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.09, 0.10), mhGroove * 0.92);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.26, 0.29) * mhPattern, mhInner * 0.88);
    `}function X8(){return["// SIDEWALK_TILE_GRID: 渋谷風インターロッキング舗装（千鳥目地・タイル色むら）＋石造り縁石・側溝","float swAa = max(0.015, 0.45 * length(fwidth(vRoadUv)));","vec2 swUv = vRoadUv / vec2(0.65, 0.45);","float swRow = floor(swUv.y);","vec2 swStagger = vec2(swUv.x + mod(swRow, 2.0) * 0.5, swUv.y);","vec2 swId = floor(swStagger);","vec2 swF = abs(fract(swStagger) - 0.5);","float swJoint = 1.0 - smoothstep(0.42 - swAa, 0.485 + swAa, max(swF.x, swF.y));","vec2 swMacroF = abs(fract(vRoadUv / 3.6) - 0.5);","float swMacroJoint = 1.0 - smoothstep(0.475 - swAa * 0.4, 0.496 + swAa * 0.4, max(swMacroF.x, swMacroF.y));","float swTileHash = fract(sin(dot(swId, vec2(127.1, 311.7))) * 43758.5453);","float swTileTone = 0.91 + 0.14 * swTileHash;","vec3 swTileTint = mix(vec3(0.98, 0.97, 0.96), vec3(1.04, 1.01, 0.96), fract(swTileHash * 7.13));","diffuseColor.rgb *= vec3(1.07, 1.03, 0.96) * mix(vec3(1.0), vec3(1.16, 1.12, 1.06), uRoadWetness) * swTileTint * swTileTone * mix(mix(0.76, 0.85, uRoadWetness), 1.0, swJoint) * mix(mix(0.84, 0.90, uRoadWetness), 1.0, swMacroJoint);","float curbInnerLine = 1.0 - smoothstep(0.0, 0.018, abs(vCurbEdge - 0.875));","diffuseColor.rgb *= 1.0 - 0.24 * curbInnerLine;","float curb = smoothstep(0.875, 0.905, vCurbEdge);","float curbBlock = 1.0 - smoothstep(0.44, 0.49, abs(fract((vRoadUv.x + vRoadUv.y) / 0.95) - 0.5));","vec3 curbColor = vec3(0.57, 0.54, 0.49) * (0.86 + 0.14 * curbBlock);","diffuseColor.rgb = mix(diffuseColor.rgb, curbColor, curb);","float drainBand = smoothstep(0.945, 0.965, vCurbEdge);","float drainSlot = step(0.82, fract((vRoadUv.x + vRoadUv.y) / 5.2));","float drainBars = 0.38 + 0.62 * step(0.45, fract((vRoadUv.x + vRoadUv.y) * 11.0));","diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.16, 0.18) * drainBars, drainBand * drainSlot * 0.85);","diffuseColor.rgb *= 1.0 - mix(0.46, 0.28, uRoadWetness) * smoothstep(0.955, 1.0, vCurbEdge);"].join(`
`)}function Y8(e){const t=[],n=e.asphalt?"vec3(0.74, 0.78, 0.88)":"vec3(0.79, 0.83, 0.94)",i=e.asphalt?"0.24":"0.17";return(e.grain||e.sparkle)&&t.push(`float roadGrain = texture2D(uRoadDetail, vRoadUv * ${(1/U8).toFixed(6)}).r;`),e.grain&&t.push(`float roadGrainGain = ${e.asphalt?"mix(0.42, 0.22, uRoadWetness)":"0.30"};`,"diffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * roadGrainGain;"),e.mottle&&t.push("// ROAD_MOTTLE: 補修跡（新しいアスファルトの暗く青い色）と汚れ",`vec3 roadMottle = texture2D(uRoadDetail, vRoadUv * ${(1/F8).toFixed(6)}).rgb;`,`float roadPatch = smoothstep(${Bv.toFixed(3)}, ${(Bv+.03).toFixed(3)}, roadMottle.g);`,`diffuseColor.rgb *= mix(vec3(1.0), ${n}, roadPatch);`,`float roadStain = smoothstep(${kv.toFixed(3)}, ${(kv+.12).toFixed(3)}, roadMottle.b);`,`diffuseColor.rgb *= 1.0 - ${i} * roadStain;`),e.mottle&&e.asphalt&&t.push(V8()),e.tileGrid&&t.push(X8()),t.join(`
`)}function $8(e){const t=[];return e.mottle&&t.push("// ROAD_WETNESS: 天気を変えない乾いた夜路面を保ちつつ、黒つぶれを防いで補修パッチ・走行帯を視認可能にする","if (uRoadWetness > 0.001) {","  float wetMask = smoothstep(0.66, 0.92, max(roadMottle.g, roadMottle.b));","  vec3 wetView = normalize(cameraPosition - vec3(vRoadUv.x, 0.0, vRoadUv.y));","  float wetFresnel = pow(max(0.0, 1.0 - abs(wetView.y)), 2.6);","  totalEmissiveRadiance += vec3(0.004, 0.005, 0.009) * (uRoadWetness * wetMask * (0.25 + 0.75 * wetFresnel));",e.asphalt?"  totalEmissiveRadiance += diffuseColor.rgb * (0.20 * uRoadWetness) + vec3(0.0032, 0.0038, 0.0056) * uRoadWetness;":"  totalEmissiveRadiance += diffuseColor.rgb * (0.10 * uRoadWetness) + vec3(0.004, 0.0048, 0.0068) * uRoadWetness;","}"),e.sparkle&&t.push("// ROAD_SPARKLE: 昼の骨材反射のみに限定し、夜間の白い粒ノイズを抑える","float roadGlint = step(0.996, fract(roadGrain * 97.0 + dot(cameraPosition.xz, vec2(0.05, 0.03))));","totalEmissiveRadiance += vec3(0.08) * roadGlint * (1.0 - clamp(uRoadWetness, 0.0, 1.0));"),t.join(`
`)}function Ga(e,t){if(!t.grain&&!t.mottle&&!t.sparkle)return;const n={...t},i=UT(),o=n.asphalt&&n.mottle?":asphalt":"",s=`road-detail:g${n.grain?1:0}m${n.mottle?1:0}s${n.sparkle?1:0}t${n.tileGrid?1:0}${o}`;Zn(e,"roadDetail",s,r=>{r.uniforms.uRoadDetail={value:i},r.uniforms.uRoadWetness=OT,r.vertexShader=`varying vec2 vRoadUv;
${r.vertexShader}`.replace("#include <project_vertex>",`#include <project_vertex>
vRoadUv = (modelMatrix * vec4(transformed, 1.0)).xz;`),r.fragmentShader=`uniform sampler2D uRoadDetail;
uniform float uRoadWetness;
varying vec2 vRoadUv;
${r.fragmentShader}`.replace("#include <color_fragment>",`#include <color_fragment>
${Y8(n)}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${$8(n)}`),n.tileGrid&&(r.vertexShader=`attribute float curbEdge; varying float vCurbEdge;
`+r.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
vCurbEdge = curbEdge;`),r.fragmentShader=`varying float vCurbEdge;
`+r.fragmentShader)})}function Z8(e,t,n,i,o,s,r){e[t*3]=Math.round(255*(r?i:n));const c=s===1||s>=9&&s!==15?r?n:i:o;e[t*3+1]=Math.round(255*c),e[t*3+2]=s}function K8(e,t,n,i){const o=Array.from({length:3*i.count},(h,d)=>n+3*i.first+d),s=new bo,r=new P;for(const h of o)s.expandByPoint(r.fromBufferAttribute(t,h));const{min:a}=s,c=s.getSize(new P),l=Math.max(1e-4,c.x),u=Math.max(1e-4,c.z),f=(i.kind===3||i.kind===12)&&l>u||i.kind===15&&u>l;for(const h of o){r.fromBufferAttribute(t,h).sub(a);const d=c.y===0?1:r.y/c.y;Z8(e,h,r.x/l,r.z/u,d,i.kind,f)}}function q8(e,t,n,i){const o=e.getAttribute("position"),s=new Uint8Array(o.count*3),r=o.count-t*3;for(const a of n)K8(s,o,r,a);for(const[a,c]of i.entries())s[(r-i.length+a)*3+2]=c;e.setAttribute("roofDetail",new wt(s,3))}const J8=`
varying vec3 vRoofDetail;
float roofHash(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
}
float roofNoise(vec2 p){
  vec2 i=floor(p);
  vec2 f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(
    mix(roofHash(i),roofHash(i+vec2(1.0,0.0)),f.x),
    mix(roofHash(i+vec2(0.0,1.0)),roofHash(i+vec2(1.0,1.0)),f.x),
    f.y
  );
}
`,Q8=`
vec2 localRoof = vRoofDetail.xy/255.0;
float part = floor(vRoofDetail.z+0.5);
float roofGrit = roofNoise(vRoadUv*2.3)*0.6 + roofNoise(vRoadUv*6.7)*0.4;
float roofStain = roofNoise(vRoadUv*0.17)*0.62 + roofNoise(vRoadUv*0.43)*0.38;
if(part==1.0){
  vec2 q=localRoof*2.0-1.0;
  float r=length(q);
  float blade=sin(7.0*atan(q.y,q.x+0.0001)+4.5*r);
  float ringMesh=step(0.76,fract(r*5.0));
  float hub=1.0-smoothstep(0.11,0.20,r);
  float bezel=smoothstep(0.78,0.88,r);
  float fan=0.042+0.075*blade*blade+0.075*ringMesh+0.26*hub+0.26*bezel;
  float spoke=exp(-min(abs(q.x),abs(q.y))*18.0)*step(r,0.92)*0.09;
  diffuseColor.rgb=vec3(mix(fan+spoke,0.68,smoothstep(0.91,1.0,r)));
}else if(part==2.0){
  float h=localRoof.y;
  float grille=0.58+0.42*smoothstep(0.12,0.48,fract(h*9.0));
  float plinth=mix(0.18,1.0,smoothstep(0.06,0.28,h));
  float panel=1.0-0.14*(1.0-smoothstep(0.0,0.06,abs(fract(localRoof.x*3.0)-0.5)));
  float topEdge=min(min(localRoof.x,1.0-localRoof.x),0.5);
  float topRim=step(0.93,h)*mix(0.84,1.16,smoothstep(0.0,0.12,topEdge));
  float shade=step(0.93,h)>0.5?topRim*(0.94+0.10*roofGrit):grille*panel;
  diffuseColor.rgb*=plinth*shade;
}else if(part==3.0){
  float d1=abs(localRoof.x-0.30);
  float d2=abs(localRoof.x-0.68);
  float pipeA=0.22+1.25*(1.0-smoothstep(0.0,0.20,d1));
  float pipeB=0.20+1.15*(1.0-smoothstep(0.0,0.19,d2));
  float pipes=max(pipeA,pipeB);
  float gap=smoothstep(0.45,0.52,localRoof.x)*smoothstep(0.56,0.49,localRoof.x);
  float joint=abs(fract((vRoadUv.x+vRoadUv.y)/2.1)-0.5);
  float collar=1.0-smoothstep(0.015,0.06,joint);
  float sleeper=1.0-smoothstep(0.04,0.09,abs(fract((vRoadUv.x+vRoadUv.y)/3.6)-0.5));
  float duct=mix(0.40,1.05,localRoof.y)*mix(pipes,0.38,gap*0.55);
  duct=mix(duct,0.26,collar*0.85);
  duct=mix(duct,0.20,sleeper*0.45*(1.0-localRoof.y*0.6));
  diffuseColor.rgb*=duct;
}else if(part==7.0){
  float h=localRoof.y;
  if(h>0.93){
    vec2 pc=vRoadUv/2.2;
    vec2 ps=abs(fract(pc+0.5)-0.5);
    vec2 paa=max(vec2(0.01),fwidth(pc)*0.55);
    float seam=min(smoothstep(vec2(0.025)-paa,vec2(0.025)+paa,ps).x,smoothstep(vec2(0.025)-paa,vec2(0.025)+paa,ps).y);
    vec2 hc=fract(vRoadUv*0.14);
    float hatch=step(0.55,hc.x)*step(hc.x,0.72)*step(0.28,hc.y)*step(hc.y,0.48);
    float hatchRim=step(0.525,hc.x)*step(hc.x,0.745)*step(0.255,hc.y)*step(hc.y,0.505)-hatch;
    float coping=1.0-smoothstep(0.0,0.09,min(localRoof.x,1.0-localRoof.x));
    float tone=(0.74+0.34*roofStain)*(0.90+0.16*roofGrit)*mix(0.56,1.0,seam);
    tone=mix(tone,0.44,hatch*0.68);
    tone=mix(tone,1.06,hatchRim*0.62);
    tone=mix(tone,1.16,coping*0.58);
    diffuseColor.rgb*=tone;
  }else{
    float panelX=smoothstep(0.0,0.06,abs(fract(localRoof.x*4.0)-0.5));
    float panelY=smoothstep(0.0,0.08,abs(fract(h*2.0)-0.5));
    float louver=0.72+0.28*smoothstep(0.15,0.45,fract(h*10.0))*step(0.54,h)*step(h,0.84);
    float plinth=mix(0.18,1.0,smoothstep(0.04,0.36,h));
    diffuseColor.rgb*=plinth*louver*mix(0.70,1.0,min(panelX,panelY))*(0.86+0.18*roofStain);
  }
}else if(part==8.0){
  float h=localRoof.y;
  vec2 cell=vRoadUv/1.0;
  vec2 cs=abs(fract(cell+0.5)-0.5);
  float seam=min(smoothstep(0.02,0.06,cs.x),smoothstep(0.02,0.06,cs.y));
  float plinth=mix(0.22,1.0,smoothstep(0.04,0.30,h));
  float sideSeam=mix(0.72,1.0,smoothstep(0.0,0.06,abs(fract(localRoof.x*3.0)-0.5)));
  diffuseColor.rgb*=plinth*(0.88+0.18*roofGrit)*mix(0.64,1.0,h>0.93?seam:sideSeam);
}else if(part==9.0){
  float border=min(min(localRoof.x,1.0-localRoof.x),min(localRoof.y,1.0-localRoof.y));
  float gravel=1.0-smoothstep(0.085,0.115,border);
  float curbLine=smoothstep(0.08,0.095,border)*(1.0-smoothstep(0.105,0.125,border));
  float rimShadow=smoothstep(0.0,0.055,border);
  float mow=0.90+0.12*sin(vRoadUv.x*1.6);
  float turf=roofNoise(vRoadUv*1.2)*0.55+roofNoise(vRoadUv*4.8)*0.45;
  vec3 grassCol=diffuseColor.rgb*(0.64+0.64*turf)*mow;
  vec3 gravelCol=vec3(0.60,0.58,0.53)*(0.72+0.54*roofGrit);
  diffuseColor.rgb=mix(grassCol,gravelCol,gravel)*mix(0.50,1.0,rimShadow);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.26,0.24,0.22),curbLine*0.62);
}else if(part==10.0){
  float border=min(min(localRoof.x,1.0-localRoof.x),min(localRoof.y,1.0-localRoof.y));
  float frame=1.0-smoothstep(0.025,0.06,border);
  float railTick=step(0.45,abs(fract((vRoadUv.x+vRoadUv.y)*0.9)-0.5));
  float scuff=0.72+0.36*roofStain;
  float grit=0.86+0.24*roofGrit;
  vec3 padCol=diffuseColor.rgb*scuff*grit;
  vec3 fenceCol=mix(vec3(0.62,0.59,0.54),vec3(0.84,0.82,0.78),railTick);
  diffuseColor.rgb=mix(padCol,fenceCol,frame*0.72);
}else if(part==11.0){
  vec2 sub=fract(localRoof*vec2(6.0,4.0));
  vec2 bus=abs(sub-0.5);
  float grid=smoothstep(0.39,0.46,max(bus.x,bus.y));
  float busBar=1.0-smoothstep(0.01,0.032,abs(fract(localRoof.x*6.0)-0.5));
  float sheen=0.86+0.38*localRoof.y+0.16*sin(vRoadUv.x*0.6+vRoadUv.y*0.4);
  diffuseColor.rgb=mix(diffuseColor.rgb*sheen,vec3(0.66,0.72,0.80),grid*0.62+busBar*0.20);
}else if(part==12.0){
  float joint=abs(fract((vRoadUv.x+vRoadUv.y)/1.8)-0.5);
  float seam=1.0-smoothstep(0.012,0.045,joint);
  float edgeShade=smoothstep(0.0,0.28,min(localRoof.y,1.0-localRoof.y));
  float grime=0.84+0.24*roofStain;
  diffuseColor.rgb*=grime*mix(0.64,1.12,edgeShade)*mix(1.0,0.42,seam);
}else if(part==13.0){
  float border=min(min(localRoof.x,1.0-localRoof.x),min(localRoof.y,1.0-localRoof.y));
  float rim=1.0-smoothstep(0.04,0.10,border);
  float grip=0.90+0.16*step(0.5,fract((vRoadUv.x+vRoadUv.y)*6.0));
  vec3 matCol=diffuseColor.rgb*grip*(0.88+0.18*roofGrit);
  diffuseColor.rgb=mix(matCol,vec3(0.76,0.74,0.58),rim*0.55);
}else if(part==14.0){
  vec2 q=localRoof*2.0-1.0;
  float r=length(q);
  float grate=0.45+0.55*step(0.5,fract(localRoof.x*5.0));
  float ring=smoothstep(0.55,0.72,r);
  diffuseColor.rgb=vec3(mix(0.14*grate,0.34,ring));
}else if(part==15.0){
  float bx=localRoof.x;
  float by=localRoof.y;
  float bezel=1.0-smoothstep(0.05,0.09,min(min(bx,1.0-bx),min(by,1.0-by)));
  float stripe=smoothstep(0.24,0.28,by)*(1.0-smoothstep(0.68,0.72,by));
  float textBar=step(0.14,bx)*step(bx,0.86)*step(0.40,by)*step(by,0.60)*step(0.26,fract(bx*6.0));
  float subBar=step(0.22,bx)*step(bx,0.78)*step(0.18,by)*step(by,0.26);
  float seed=fract((vRoadUv.x+vRoadUv.y)*0.17);
  vec3 bg=seed<0.33?vec3(0.76,0.16,0.14):(seed<0.66?vec3(0.10,0.34,0.72):vec3(0.88,0.60,0.10));
  vec3 accent=seed<0.33?vec3(0.98,0.82,0.20):vec3(0.96,0.96,0.94);
  vec3 panelCol=mix(bg,mix(bg*0.65,vec3(0.12,0.14,0.18),0.45),step(0.55,bx*0.7+by*0.3)*0.4);
  panelCol=mix(panelCol,bg*1.22,stripe*0.4);
  panelCol=mix(panelCol,accent,textBar*0.90);
  panelCol=mix(panelCol,vec3(0.92,0.92,0.90),subBar*0.65);
  diffuseColor.rgb=mix(panelCol,vec3(0.08,0.10,0.13),bezel*0.95);
}else if(part>=4.0){
  vec2 cell=vRoadUv/(part==4.0?vec2(2.0,6.0):vec2(3.0));
  vec2 seam=abs(fract(cell+0.5)-0.5);
  vec2 aa=max(vec2(0.008),fwidth(cell)*0.55);
  vec2 lines=smoothstep(vec2(0.018)-aa,vec2(0.018)+aa,seam);
  float fade=min(lines.x,lines.y);
  float dirtNearSeam=smoothstep(0.015,0.22,min(seam.x,seam.y));
  float panelHash=roofHash(floor(cell+0.5));
  float stainPool=smoothstep(0.56,0.88,roofStain);
  float seamDark=part==6.0?0.68:(part==5.0?0.38:0.46);
  float weather=(0.72+0.38*roofStain)*(0.86+0.22*roofGrit)*(0.82+0.22*panelHash);
  diffuseColor.rgb*=weather*mix(0.76,1.0,dirtNearSeam)*mix(1.0,0.78,stainPool*0.45)*mix(seamDark,1.0,fade);
}
`;function j8(e){Zn(e,"roofDetail","roof-detail",t=>{t.vertexShader=`attribute vec3 roofDetail; varying vec3 vRoofDetail;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vRoofDetail=roofDetail;`),t.fragmentShader=J8+t.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
`+Q8)})}const tW=.18,eW=2.4;function Hv(e){const t=Fe(e)>0;return e.map((n,i)=>{const o=e[(i+1)%e.length];return{a:n,b:o,normal:Kp(n,o,t),length:Math.hypot(o[0]-n[0],o[1]-n[1])}})}function Pm(e,t){return e[0]*t[0]+e[1]*t[1]}function nW(e,t){const n=e.map(i=>Pm(i,t));return Math.max(...n)-Math.min(...n)}function iW(e,t){const n=[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2];return t.some(({a:i,normal:o})=>Math.abs(Pm([n[0]-i[0],n[1]-i[1]],o))<1e-6)}function oW(e,t,n,i=!1){let o=e.map(([a,c])=>[a,c]);const s=[],r=Hv(e);for(const{a,normal:c,length:l}of r){const u=mf(t,...c);if(l<eW||(i?u:Math.abs(u))<=pf)continue;const f=Math.min(n,nW(e,c)*tW),[h,d]=c,p=Ar(o,a[0],a[1],-h,-d,f),m=Hv(p).filter(_=>iW(_,r)),g=_=>Pm(_.normal,c)>.99;s.push({ring:p,normal:c,depth:f,fronts:m.filter(g),ends:m.filter(_=>!g(_))}),o=Ar(o,a[0],a[1],h,d,-f)}return{wallRing:o,strips:s}}function Hi(e,t,n,i,o,s=1){return{points:[[e[0],n,e[1]],[t[0],n,t[1]],[t[0],i,t[1]],[e[0],i,e[1]]],kind:o,shade:s}}function yu(e,t,n){return{points:e.map(([i,o])=>[i,t,o]),kind:"plain",shade:n}}function Gn(e,t,n){const{a:i,b:o,normal:s,length:r}=e,a=t/r;return[i[0]+(o[0]-i[0])*a-s[0]*n,i[1]+(o[1]-i[1])*a-s[1]*n]}function gf(e,t,n,i){const{from:o,to:s,zBottom:r,zTop:a,near:c,far:l}=t,[u,f]=[Gn(e,o,c),Gn(e,s,c)];return[{...Hi(u,f,r,a,n.kind),...n},Hi(Gn(e,o,l),u,r,a,"plain",i),Hi(f,Gn(e,s,l),r,a,"plain",i)]}function Eu(e,t,n,i){const{from:o,to:s,near:r,far:a}=t,c=[Gn(e,o,r),Gn(e,s,r),Gn(e,s,a),Gn(e,o,a)];return yu(c,n,i)}const sW=1.2,rW=1.15,Wa=.14,Dm=.16,zv=.1,aW=3,Gv=2,br={floor:.34,ceiling:.2,railTop:.86,railInside:.3,divider:.46};function cW(e,t){const n=t+rW,i={from:0,to:e.length,near:0,far:Wa},o=[Gn(e,e.length,Wa),Gn(e,0,Wa)];return[Hi(e.a,e.b,t,n,"rail"),Eu(e,i,n,br.railTop),Hi(...o,t+Dm,n,"plain",br.railInside)]}function lW(e,t,n,i){const o=Math.max(1,Math.round(e.length/aW)),s=[];for(let r=Gv;r<o;r+=Gv){const a=e.length*r/o-zv/2,c={from:a,to:a+zv,zBottom:n+Dm,zTop:n+i,near:Wa,far:Math.max(Wa,t)};s.push(...gf(e,c,{kind:"plain",shade:br.railTop},br.divider))}return s}function uW(e,t,n,i){const o=[yu(e.ring,t+Dm,br.floor),yu(e.ring,t+n,br.ceiling)];for(const s of[...e.fronts,...e.ends])i(s.normal)?o.push(Hi(s.a,s.b,t,t+n,"blind")):o.push(...cW(s,t));for(const s of e.fronts)o.push(...lW(s,e.depth,t,n));return o}const fW=.9,Wv=.12,hW=.3,U0=.18,dW=.3,pW=2.6,mW=5,gW=1.5,_W=6,MW=.95,vW=.5,xW=2.8;function Ac(e){return Array.from({length:e.floors},(t,n)=>e.zBottom+n*e.height)}function Nm(e,t,n){return e.ends.flatMap(({a:i,b:o,normal:s})=>Ac(t).map(r=>Hi(i,o,r,r+t.height,t.isBlind(s)?"blind":n,.62)))}function SW(e,t){const n=t.zBottom+t.floors*t.height,i=Nm(e,t,"plain");for(const o of e.fronts){const s=Math.max(2,Math.round(o.length/fW));for(let c=0;c<=s;c++){const l=(o.length-Wv)*c/s,u={from:l,to:l+Wv,zBottom:t.zBottom,zTop:n,near:0,far:e.depth};i.push(...gf(o,u,{kind:"plain",shade:.8},.5))}const[r,a]=[Gn(o,0,e.depth*.7),Gn(o,o.length,e.depth*.7)];i.push(...Ac(t).map(c=>Hi(r,a,c,c+hW,"plain",.36)))}return i}function yW(e,t,n){if(t-e<_W)return[[e,t]];const i=e+(t-e)*[.38,.5,.62][n%3];return[[e,i-U0/2],[i+U0/2,t]]}function EW(e,t){const n=e>=mW?gW:0,i=n>0?n+U0:0,o=t.seed%2===0,[s,r]=o?[i,e]:[0,e-i],a=o?[0,n]:[e-n,e];return Ac(t).flatMap((c,l)=>{const u=c+dW,f=yW(s,r,t.seed+l).map((h,d)=>({span:h,zBottom:u,zTop:u+pW,seed:1+l*2+d}));return n>0?[...f,{span:a,zBottom:c,zTop:c+t.height,seed:0}]:f})}function TW(e,t){const n=e.fronts.flatMap(i=>EW(i.length,t).flatMap(({span:[o,s],zBottom:r,zTop:a,seed:c})=>{const l={from:o,to:s,zBottom:r,zTop:a,near:0,far:e.depth};return[...gf(i,l,{kind:"sign",shade:1,seed:c},.22),Eu(i,l,a,.5),Eu(i,l,r,.16)]}));return[...Nm(e,t,"plain"),...n]}function AW(e,t){const n=Nm(e,t,"concrete");for(const i of e.fronts){const o=Math.max(1,Math.round(i.length/xW)),s=Math.min(vW,i.length/4);for(const r of Ac(t)){const a=r+MW;n.push(Hi(i.a,i.b,r,a,"concrete"),Eu(i,{from:0,to:i.length,near:0,far:e.depth},a,.56));for(let c=0;c<=o;c++){const l=(i.length-s)*c/o,u={from:l,to:l+s,zBottom:a,zTop:r+t.height,near:0,far:e.depth};n.push(...gf(i,u,{kind:"concrete",shade:1},.36))}}}return n}const wW={balcony:{depth:sW,faces:(e,t)=>Ac(t).flatMap(n=>uW(e,n,t.height,t.isBlind))},louver:{depth:.5,faces:SW},signs:{depth:.4,frontOnly:!0,faces:TW},concrete:{depth:.6,faces:AW}};function bW(e,t,n){const i=t.wallPattern&&wW[t.wallPattern];if(!i)return{wallRing:n,faces:[]};const{wallRing:o,strips:s}=oW(n,e.facingRad,i.depth,i.frontOnly),r={zBottom:t.zBottom,floors:t.repeatY,height:t.height/t.repeatY,seed:Math.abs(Math.round(e.x*10)*7+Math.round(e.y*10)*13),isBlind:c=>Gp(e,...c)},a=s.flatMap(c=>i.faces(c,r));return t.wallPattern!=="balcony"&&a.push(...s.map(c=>yu(c.ring,t.zBottom+t.height,.7))),{wallRing:o,faces:a}}const Tu={uWindowGlow:{value:0},tWindowMask:{value:null}};function RW(e){Tu.uWindowGlow.value=e}function CW(e){Tu.tWindowMask.value=e}const IW=`#include <emissivemap_fragment>
#ifdef USE_MAP
${O8}
if (uWindowGlow > 0.001) {
  vec3 wp = vWinPos;
${dG}
  float winMask = facadeMask < 0.0 ? texture2D(tWindowMask, vMapUv).r : facadeMask;
  float winVar = fract(winHash * 17.31 + winCell.z * 0.37);
  vec3 winTemp = winVar < 0.56
    ? vec3(1.0, 0.74, 0.42)
    : (winVar < 0.86 ? vec3(0.92, 0.88, 0.78) : vec3(0.68, 0.84, 1.0));
  float winDim = mix(0.22, 0.68, fract(winHash * 9.73));
  totalEmissiveRadiance += winTemp * (${(hG*.56).toFixed(3)} * uWindowGlow * winMask * windowLit * winDim);
}
#endif`;function LW(e){Zn(e,"windowGlow","windowGlow",t=>{t.uniforms.uWindowGlow=Tu.uWindowGlow,t.uniforms.tWindowMask=Tu.tWindowMask,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 facade;
varying vec4 vFacade;
varying vec3 vWinPos;`).replace("#include <project_vertex>",`#include <project_vertex>
vFacade = facade;
vWinPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying vec4 vFacade;
varying vec3 vWinPos;
uniform float uWindowGlow;
uniform sampler2D tWindowMask;`).replace("#include <emissivemap_fragment>",IW)})}const nr={u0:0,v0:0,u1:1,v1:1};class Gr{pos=[];uv=[];col=[];facadeWalls=[];markWall(t,n,i){const o=Math.max(1,Math.round(n/t.pitch)),s=(this.pos.length/3-6)*4,{kind:r,tint:a}=t,c=t.stationBase===void 0?Math.round(i*10)&255:Math.max(0,Math.min(255,Math.round((i-t.stationBase)*2))),u=(t.stationBase===void 0?a:Math.min(255,o))+(c<<8),f=[[0,0],[o,0],[o,1],[0,0],[o,1],[0,1]];this.facadeWalls.push({offset:s,values:f.flatMap(([h,d])=>[h,d,r,u])})}pushTri(t,n,i,o,s,r,a){this.pos.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2]),this.uv.push(o[0],o[1],s[0],s[1],r[0],r[1]),this.col.push(a[0],a[1],a[2],a[0],a[1],a[2],a[0],a[1],a[2])}pushQuad(t,n,i,o,s,r){this.pushTri(t,n,i,[s.u0,s.v0],[s.u1,s.v0],[s.u1,s.v1],r),this.pushTri(t,i,o,[s.u0,s.v0],[s.u1,s.v1],[s.u0,s.v1],r)}pushQuadNwSe(t,n,i,o,s,r){this.pushTri(o,t,n,[s.u0,s.v1],[s.u0,s.v0],[s.u1,s.v0],r),this.pushTri(o,n,i,[s.u0,s.v1],[s.u1,s.v0],[s.u1,s.v1],r)}build(){if(this.pos.length===0)return null;const t=new re;if(this.facadeWalls.length){const n=new Uint16Array(this.pos.length/3*4);for(const i of this.facadeWalls)n.set(i.values,i.offset);t.setAttribute("facade",new wt(n,4))}return t.setAttribute("position",new Ut(this.pos,3)),t.setAttribute("uv",new Ut(this.uv,2)),t.setAttribute("color",new Ut(this.col,3)),t.computeVertexNormals(),t}}function xn(e,t=1){const n=new Y(e);return[Math.min(1,n.r*t),Math.min(1,n.g*t),Math.min(1,n.b*t)]}function Rr(e,t,n,i,o){const s=n*.5,r=i*.5;return[[e-s,o,t+r],[e+s,o,t+r],[e+s,o,t-r],[e-s,o,t-r]]}function rc(e,t,n=0){const i=e?.modules[t]??{front:nr,right:nr,back:nr,left:nr},o=Math.round(n/(Math.PI/2))%4,s=[i.front,i.right,i.back,i.left],[r,a,c,l]=[...s,...s,...s].slice(4-o);return{front:r,right:a,back:c,left:l}}function Au(e,t,n,i,o){if(t.length<3)return;let s=0,r=0;for(const c of t)s+=c[0],r+=c[1];const a=[s/t.length,n,r/t.length];for(let c=0;c<t.length;c++){const l=t[c],u=t[(c+1)%t.length];e.pushTri(a,[l[0],n,l[1]],[u[0],n,u[1]],i,i,i,o)}}function PW(e,t,n,i,o,s,r,a,c,l){const u=Fe(t)>0,f=[o.front,o.right,o.back,o.left];for(let h=0;h<t.length;h++){const d=t[h],p=t[(h+1)%t.length],m=f[h%4];e.pushQuad([d[0],n,d[1]],[p[0],n,p[1]],[p[0],i,p[1]],[d[0],i,d[1]],m,s);const g=l(Kp(d,p,u));g&&e.markWall(g,Math.hypot(p[0]-d[0],p[1]-d[1]),n)}if(c){const h=[(a.u0+a.u1)*.5,(a.v0+a.v1)*.5];Au(e,t,i,h,r)}}function DW(e,t,n){if(!t.wallPattern){if(n)return n;if(!(t.role!=="crown"||e.kind==="station_complex"||e.layers.some(i=>i.wallPattern)))return NT(e,{...t,role:"mid",moduleId:"mid_office"})}}function NW(e,t,n,i){const{wallRing:o,faces:s}=bW(t,n,i),r=[Cr.u0,Cr.v0];for(const{points:a,kind:c,shade:l,seed:u=0}of s){const f=xn(t.colorHex,c==="plain"?l:1);for(let m=2;m<a.length;m++)e.pushTri(a[0],a[m-1],a[m],r,r,r,f);if(c==="plain")continue;const[h,d]=a,p=Su(c,za(t)+u*53&255);e.markWall(p,Math.hypot(d[0]-h[0],d[2]-h[2]),h[1])}return o}function OW(e,t,n,i,o=null){const s=rc(i,n.moduleId,t.facingRad),r=xn(t.colorHex),a=o===null?xn(t.roofColorHex,.9):xn(o),c=o===null?rc(i,"roof_tiles").front:Cr,l=Math.max(1,n.repeatY),u=n.height/l,f=NT(t,n),h=DW(t,n,f),d=n.zBottom>t.baseZ&&(t.footprintShape==="box"||t.footprintShape==="rounded_barrel"),p=m=>D8(t,n,f,m);for(const m of w2(t,n)){const g=b2(t,n,m),_=h&&d?C8(g,h.kind,h.tint):g,M=NW(e,t,n,_);for(let x=0;x<l;x++){const v=n.zBottom+x*u;PW(e,M,v,v+u,s,r,a,c,x===l-1,p)}}}const Vv=new WeakMap,Xv=new Map;function ac(e,t={}){return new Oe({vertexColors:!0,side:Kt,map:e,...t})}function Om(e,t={}){const n=JSON.stringify(t);if(!e){let s=Xv.get(n);return s||(s=ac(null,t),Xv.set(n,s)),s}let i=Vv.get(e);i||(i=new Map,Vv.set(e,i));let o=i.get(n);return o||(o=ac(e,t),i.set(n,o)),o}function UW(e,t,n){for(const i of t.projectingSigns??[])$W(e,i.x,i.y,i.width,i.depth,i.zBottom,i.height,i.angleRad??0,n,xn(i.colorHex))}function FW(e,t){const n=e.at(t+1);return t===e.length-1||(n?.setbackMeters??0)>(e[t].setbackMeters??0)}function BW(e,t,n,i={}){const o=new Gr,s=rc(t,"crown_parapet").front;for(const a of e){const c=i.roofFinish&&pm(a)?dm(a).colorHex:null;for(const[l,u]of a.layers.entries())OW(o,a,u,t,FW(a.layers,l)?c:null);UW(o,a,s)}const r=o.build();return r?new Ct(r,HW(n)):null}const Yv=new WeakMap;let gl=null;function kW(e){if(!e)return gl||(gl=ac(null),Ga(gl,{grain:!0,mottle:!0,sparkle:!1})),gl;let t=Yv.get(e);return t||(t=ac(e),Ga(t,{grain:!0,mottle:!0,sparkle:!1}),Yv.set(e,t)),t}function HW(e){const t=Om(e);return e&&LW(t),t}function zW(e,t){let n=t.baseZ;for(const a of t.layers)n=Math.max(n,a.zBottom+a.height);if(n<=t.baseZ+.3)return;const i=Math.min(n-.15,t.baseZ+1.85),o=[.5,.5],s=xn(t.colorHex,.85);if(t.footprintPolygon&&t.footprintPolygon.length>=3){Au(e,of(t.footprintPolygon,.05),i,o,s);return}const r=t.collisionParts.length>0?t.collisionParts:[{x:t.x,y:t.y,w:t.w,d:t.d}];for(const a of r){const c=A2(a.x,a.y,Math.max(.8,a.w-.1),Math.max(.8,a.d-.1),t.footprintShape);Au(e,c,i,o,s)}}function GW(e){const t=new Gr;for(const o of e)zW(t,o);const n=t.build();if(!n)return null;const i=new Ct(n,new Oe({vertexColors:!0,side:Kt}));return i.userData.noSeeThrough=!0,i.userData.noOcclusion=!0,i}function WW(e,t){const{builder:n,b:i,zBase:o,uv:s,rgb:r}=e;if(i.roofShape==="stepped_crown"){const a=t?Cr:s,c=t?xn(dm(i).penthouseColorHex,.95):r;Ih(n,i.x,i.y,i.w*.55,i.d*.55,o,i.roofHeight,a,c),Ih(n,i.x,i.y,.25,.25,o+i.roofHeight,2.5,s,[.85,.88,.92]);return}t||Ih(n,i.x-i.w*.15,i.y+i.d*.1,Math.min(2.2,i.w*.25),Math.min(2.2,i.d*.25),o,Math.max(.6,i.roofHeight*2),s,xn(9741240))}function VW(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=Rr(n.x,n.y,n.w,n.d,i),u=[n.x-n.w*.5,i+n.roofHeight,n.y],f=[n.x+n.w*.5,i+n.roofHeight,n.y];t.pushQuad(r,a,f,u,o,s),t.pushQuad(c,l,u,f,o,s),t.pushTri(l,r,u,[o.u0,o.v0],[o.u1,o.v0],[(o.u0+o.u1)*.5,o.v1],s),t.pushTri(a,c,f,[o.u0,o.v0],[o.u1,o.v0],[(o.u0+o.u1)*.5,o.v1],s)}function XW(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=Rr(n.x,n.y,n.w,n.d,i),[u,f,h,d]=Rr(n.x,n.y,n.w*.4,n.d*.4,i+n.roofHeight);t.pushQuad(r,a,f,u,o,s),t.pushQuad(a,c,h,f,o,s),t.pushQuad(c,l,d,h,o,s),t.pushQuad(l,r,u,d,o,s),t.pushQuad(u,f,h,d,o,s)}function YW(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=Rr(n.x,n.y,n.w,n.d,i),u=[c[0],i+n.roofHeight,c[2]],f=[l[0],i+n.roofHeight,l[2]];t.pushQuad(r,a,u,f,o,s),t.pushQuad(c,l,f,u,o,s),t.pushTri(a,c,u,[o.u0,o.v0],[o.u1,o.v0],[o.u1,o.v1],s),t.pushTri(l,r,f,[o.u0,o.v0],[o.u1,o.v0],[o.u0,o.v1],s)}function FT(e,t,n,i,o,s=!1){const[r,a,c,l]=t,[u,f,h,d]=n;e.pushQuad(r,a,f,u,i,o),e.pushQuad(a,c,h,f,i,o),e.pushQuad(c,l,d,h,i,o),e.pushQuad(l,r,u,d,i,o),e.pushQuad(u,f,h,d,i,o),s&&e.pushQuad(l,c,a,r,i,o)}function Ih(e,t,n,i,o,s,r,a,c){FT(e,Rr(t,n,i,o,s),Rr(t,n,i,o,s+r),a,c)}function $W(e,t,n,i,o,s,r,a,c,l){const u=i*.5,f=o*.5,h=Math.cos(a),d=Math.sin(a),p=[t+-u*h-f*d,s,n+-u*d+f*h],m=[t+u*h-f*d,s,n+u*d+f*h],g=[t+u*h- -f*d,s,n+u*d+-f*h],_=[t+-u*h- -f*d,s,n+-u*d+-f*h],M=[p[0],s+r,p[2]],x=[m[0],s+r,m[2]],v=[g[0],s+r,g[2]],b=[_[0],s+r,_[2]];FT(e,[p,m,g,_],[M,x,v,b],c,l,!0)}const Ta=[.0195,.8635],Cr={u0:Ta[0],v0:Ta[1],u1:Ta[0],v1:Ta[1]};function ZW(e,t){const n=Ta,i=t.positions,o=t.colors;for(const s of Array.from({length:i.length/9}).keys()){const r=s*9;e.pushTri([i[r],i[r+1],i[r+2]],[i[r+3],i[r+4],i[r+5]],[i[r+6],i[r+7],i[r+8]],n,n,n,[o[s*3],o[s*3+1],o[s*3+2]])}}function KW(e,t){const n=e.b.roofShape;n==="gable"?VW(e):n==="hip"?XW(e):n==="shed"?YW(e):WW(e,t)}function qW(e,t){const n=[Cr.u0,Cr.v0],i=[];for(const o of t.plans){const s=xn(o.surfaceColorHex,.88),r=t.parapets===!1?0:JW(o);for(const a of o.rings)a.length<3||i.length/3+a.length>t.triangleBudget||(Au(e,a,o.z+.015,n,s),i.push(...Array(a.length*3).fill(r)))}return i}function JW(e){return e.surface==="sheet"?4:e.surface==="concrete"?5:6}function QW(e,t,n,i){const o=new Gr,s=rc(t,"roof_tiles").front;for(const f of e){const h=f.layers[f.layers.length-1],d=h?h.zBottom+h.height:f.baseZ,p=xn(f.roofColorHex);KW({builder:o,b:f,zBase:d,uv:s,rgb:p},!!i)}let r,a=[];if(i){a=qW(o,i);const f=Math.max(0,i.triangleBudget-a.length/3);r=FH(i.plans,f,{parapets:i.parapets,renderDetails:!0}),ZW(o,r)}const c=o.build();if(!c)return null;r&&q8(c,r.positions.length/9,r.details??[],a);const l=kW(n);j8(l);const u=new Ct(c,l);return u.name="proceduralRoofs",r&&(u.userData.rooftopShadows=r.shadows),u}function Lh(e,t,n){return n>0?[e/n,t/n]:[0,0]}function jW(e,t,n,i,o){const s=t.w*.5,r=t.d*.5,a=[t.x-s,t.y-r],c=[t.x-s,t.y+r],l=[t.x+s,t.y+r],u=[t.x+s,t.y-r],f=[];t0(n,a,c,l,i,f),t0(n,a,l,u,i,f);const h=xn(t.colorHex);for(let d=0;d<f.length;d+=9){const p=[f[d],f[d+1],f[d+2]],m=[f[d+3],f[d+4],f[d+5]],g=[f[d+6],f[d+7],f[d+8]];e.pushTri(p,m,g,Lh(p[0],p[2],o),Lh(m[0],m[2],o),Lh(g[0],g[2],o),h)}}function BT(e,t=null,n=0,i={},o,s=.12){const r=new Gr;for(const c of e){if(o){jW(r,c,o,s,n);continue}const l=c.w*.5,u=c.d*.5,f=[c.x-l,c.zSW??c.z,c.y+u],h=[c.x+l,c.zSE??c.z,c.y+u],d=[c.x+l,c.zNE??c.z,c.y-u],p=[c.x-l,c.zNW??c.z,c.y-u],m=n>0?{u0:(c.x-l)/n,v0:(c.y-u)/n,u1:(c.x+l)/n,v1:(c.y+u)/n}:nr;r.pushQuadNwSe(f,h,d,p,m,xn(c.colorHex))}const a=r.build();return a?new Ct(a,Om(t,i)):null}const kT={polygonOffset:!0,polygonOffsetFactor:1,polygonOffsetUnits:1};function tV(e,t){return BT(e,null,0,kT,t)}function eV(e,t,n){return BT(e,t,4,kT,n)}function nV(e,t,n){const i=[.95,.96,.98],o=[.75,.8,.85],s=t.zBottom,r=t.zBottom1??t.zBottom,a=t.zTop,c=t.zTop1??t.zTop,l=[t.x0+t.batterX,s,t.y0+t.batterY],u=[t.x1+t.batterX,r,t.y1+t.batterY],f=[t.x0,a,t.y0],h=[t.x1,c,t.y1];if(e.pushQuad(l,u,h,f,n,i),t.noRail)return;const d=[t.x0,a+.65,t.y0],p=[t.x1,c+.65,t.y1];e.pushQuad(f,h,p,d,n,o)}function HT(e,t,n){const i=new Gr,o=rc(t,"retaining_wall").front;for(const r of e)nV(i,r,o);const s=i.build();return s?new Ct(s,Om(n,{polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})):null}function iV(e,t){const i=xn(5078031),o=xn(165063);for(let s=0;s<4;s++){const r=s/4,a=(s+1)/4,c=.5*(1-Math.cos(r*Math.PI)),l=.5*(1-Math.cos(a*Math.PI)),u=t.zLand+(t.zWater-t.zLand)*c,f=t.zLand+(t.zWater-t.zLand)*l,h=t.widthMeters*r,d=t.widthMeters*a,p=[t.x0+t.dirX*h,u,t.y0+t.dirY*h],m=[t.x1+t.dirX*h,u,t.y1+t.dirY*h],g=[t.x1+t.dirX*d,f,t.y1+t.dirY*d],_=[t.x0+t.dirX*d,f,t.y0+t.dirY*d],M=(c+l)*.5,x=[i[0]*(1-M)+o[0]*M,i[1]*(1-M)+o[1]*M,i[2]*(1-M)+o[2]*M];e.pushQuad(p,m,g,_,nr,x)}}function oV(e){const t=new Gr;for(const i of e)iV(t,i);const n=t.build();return n?new Ct(n,new Oe({vertexColors:!0,side:Kt})):null}const sV=4,rV=1500,aV=16,cV=1.6;function Um(e,t){const n=e.length;if(n<=t||t<=0)return e;const i=n/t,o=Math.min(cV,Math.sqrt(i)),s=[],r=Math.min(n,t);for(let a=0;a<r;a++){const c=e[Math.floor(a*i)];s.push({...c,scale:c.scale*o})}return s}function lV(e,t){const n=Math.max(1,e.sliceCount),i=e.textureSliceCount??aV,o=e.widthMeters*.5,s=[],r=[],a=[],c=[],l=[];for(let h=0;h<n;h++){const d=n<=1?0:h/(n-1),p=(.05+d*.95)*e.heightMeters,m=Math.round(d*(i-1)),g=m/i,_=(m+1)/i,M=.35+.65*d,x=t?[M,M,M]:[.25*M,.72*M,.25*M],v=h*4;s.push(-o,p,o,o,p,o,o,p,-o,-o,p,-o),r.push(g,0,_,0,_,1,g,1);for(let b=0;b<4;b++)a.push(x[0],x[1],x[2]),c.push(d);l.push(v,v+1,v+2,v,v+2,v+3)}const u=new re;u.setAttribute("position",new Ut(s,3));const f=new Float32Array(s.length);for(let h=1;h<f.length;h+=3)f[h]=1;return u.setAttribute("normal",new wt(f,3)),u.setAttribute("uv",new Ut(r,2)),u.setAttribute("color",new Ut(a,3)),u.setAttribute("aShellT",new Ut(c,1)),u.setIndex(l),u}const uV={phaseX:.15,phaseZ:.15,speed:2.2,amp:.14,zRatio:.85,cacheKey:"grass-shell"};function Fm(e,t,n){e.userData.gpuWindUniform=t;const i=o=>o.toFixed(3);e.onBeforeCompile=o=>{o.uniforms.uWindTime=t,o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
uniform float uWindTime;
attribute float aShellT;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3][0] * ${i(n.phaseX)} + instanceMatrix[3][2] * ${i(n.phaseZ)} + uWindTime * ${i(n.speed)};
          float wAmp = aShellT * aShellT * ${i(n.amp)};
          transformed.x += cos(wPhase) * wAmp;
          transformed.z += sin(wPhase * ${i(n.zRatio)}) * wAmp;
        #endif`)},e.customProgramCacheKey=()=>n.cacheKey}const $v=new WeakMap;function fV(e,t){let n=$v.get(t);n||(n=new Map,$v.set(t,n));let i=n.get(e);return i||(i=ac(e,{vertexColors:!0,alphaTest:.35,transparent:!1}),Fm(i,t,uV),n.set(e,i)),i}function hV(e,t,n){const i=new Y(1,1,1),o=new Y(Ha,Ha,Ha);t.forEach((s,r)=>{e.setColorAt(r,n.isShadowedAt(s.x,s.y)?o:i)}),e.instanceColor&&(e.instanceColor.needsUpdate=!0)}function dV(e,t,n,i){if(e.length===0||n.sliceCount<=0)return null;const o=Um(e,n.maxInstances??Number.POSITIVE_INFINITY),s=new gi,r=i??{value:0};s.userData.gpuWindUniform=r;const a=lV(n,t!==null),c=new Ro(a,fV(t,r),o.length),l=new Te;for(let u=0;u<o.length;u++){const f=o[u];l.position.set(f.x,f.z,f.y),l.rotation.set(0,f.rotationRad,0),l.scale.set(f.scale,f.scaleY??f.scale,f.scale),l.updateMatrix(),c.setMatrixAt(u,l.matrix)}return c.instanceMatrix.needsUpdate=!0,n.shadowField&&hV(c,o,n.shadowField),c.computeBoundingSphere(),s.add(c),s}const pV=.5,mV=.28,zT=3,F0=.05,Va=.6,Aa=2.9,Wl=1,gV=new Y(9080726),Zv=new Y(1911347),_V=new Y(12106944),MV=.04,vV=.08,xV=new Y(16052714),SV={phaseX:.31,phaseZ:.27,speed:3.2,amp:.16,zRatio:1.3,cacheKey:"nobori-flag-cloth"};function B0(e,t,n){for(const[i,o,s]of t)e.pos.push(i,s,o),e.col.push(n.r,n.g,n.b)}function Yt(e,t,n,i,o,s){B0(e,[t,n,i],s),B0(e,[t,i,o],s)}function Bm(e){const t=Math.cos(e.angle)*(e.length/2),n=Math.sin(e.angle)*(e.length/2),i=-Math.sin(e.angle)*(e.width/2),o=Math.cos(e.angle)*(e.width/2);return[[e.x-t-i,e.y-n-o],[e.x+t-i,e.y+n-o],[e.x+t+i,e.y+n+o],[e.x-t+i,e.y-n+o]]}function uo(e,t,n){const i=Bm(t);for(let o=0;o<4;o++){const[s,r]=i[o],[a,c]=i[(o+1)%4];Yt(e,[s,r,t.z0],[a,c,t.z0],[a,c,t.z1],[s,r,t.z1],n)}Yt(e,[...i[0],t.z1],[...i[1],t.z1],[...i[2],t.z1],[...i[3],t.z1],n)}const yV=[.93,.74,.08],EV=[.98,.83,.2],TV=new Y().setRGB(...yV),AV=new Y().setRGB(...EV);function wV(e,t){const n=Em(t),i=t.zCorners?.[0]??t.z,o=t.zCorners?.[1]??t.z,s=t.zCorners?.[2]??t.z,r=t.zCorners?.[3]??t.z;Yt(e,[...n[0],i],[...n[1],o],[...n[2],s],[...n[3],r],t.kind==="dot"?AV:TV)}function bV(e,t){const n=Math.cos(t.angle),i=Math.sin(t.angle),o=-i,s=n,r=new Y(T0[t.color]??T0[0]),a=Math.max(1,Math.round(t.width/pV)),c=t.zBottom+mV;for(let l=0;l<a;l++){const u=-t.width/2+t.width*l/a,f=-t.width/2+t.width*(l+1)/a,h=t.striped&&l%2===1?xV:r,d=[t.x+o*u,t.y+s*u,t.zTop],p=[t.x+o*f,t.y+s*f,t.zTop],m=[d[0]+n*t.depth,d[1]+i*t.depth,c],g=[p[0]+n*t.depth,p[1]+i*t.depth,c];Yt(e,d,p,g,m,h),Yt(e,m,g,[g[0],g[1],t.zBottom],[m[0],m[1],t.zBottom],h)}}function RV(e,t){const n=Math.cos(t.angle),i=Math.sin(t.angle),o=-i,s=n,r=(f,h,d)=>[t.x+o*f+n*d,t.y+s*f+i*d,t.floorZ+h],a=t.width/2,c=vV,l=MV;Yt(e,r(-a,0,l),r(a,0,l),r(a,Vs,l),r(-a,Vs,l),_V);const u=l+.01;Yt(e,r(-a+c,.02,u),r(-c/2,.02,u),r(-c/2,Vs-c,u),r(-a+c,Vs-c,u),Zv),Yt(e,r(c/2,.02,u),r(a-c,.02,u),r(a-c,Vs-c,u),r(c/2,Vs-c,u),Zv)}function GT(e){const t=F0/2;return[[e.x-t,e.y-t],[e.x+t,e.y-t],[e.x+t,e.y+t],[e.x-t,e.y+t]]}function CV(e,t){const n=GT(t),i=t.z+zT;for(let o=0;o<4;o++){const[s,r]=n[o],[a,c]=n[(o+1)%4];Yt(e,[s,r,t.z],[a,c,t.z],[a,c,i],[s,r,i],gV)}}const IV=new Y(6581366),LV=new Y(15133423),PV=new Y(2633013);function DV(e,t){uo(e,{x:t.x,y:t.y,z0:t.z+.01,z1:t.z+.08,angle:t.angle,length:.42,width:.42},PV);for(const n of pT(t)){const i=n.polygon,o=t.z+n.z0,s=t.z+n.z1,r=n.kind==="luminaire"?LV:IV;for(let a=0;a<4;a++){const[c,l]=i[a],[u,f]=i[(a+1)%4];Yt(e,[c,l,o],[u,f,o],[u,f,s],[c,l,s],r)}Yt(e,[...i[0],s],[...i[1],s],[...i[2],s],[...i[3],s],r)}}const NV=new Y(11118495),OV=new Y(4864555),UV=.12,FV=.02,BV=.035;function kV(e,t){const n=[{size:L0,lift:FV,color:NV},{size:L0-UV*2,lift:BV,color:OV}];for(const i of t.trees)for(const{size:o,lift:s,color:r}of n){const[a,c,l,u]=mT(i,o).map(([f,h])=>[f,h,t.groundAt(f,h)+s]);Yt(e,a,c,l,u,r)}}function HV(e,t,n=[],i=[],o=[],s){const r={pos:[],col:[]};for(const c of e)bV(r,c);for(const c of i)RV(r,c);for(const c of t)CV(r,c);for(const c of n)wV(r,c);for(const c of o)DV(r,c);if(s&&kV(r,s),r.pos.length===0)return null;const a=e.length+t.length+i.length+o.length>0;return wc(r,a?"streetAwnings":"sidewalkTactile")}function wc(e,t){const n=new re;n.setAttribute("position",new Ut(e.pos,3)),n.setAttribute("color",new Ut(e.col,3)),n.computeVertexNormals();const i=new Ct(n,zV());return i.name=t,i}let Ph=null;function zV(){return Ph||(Ph=new Oe({vertexColors:!0,side:Kt})),Ph}function GV(){const e=new yi(Va,Aa-Wl,2,3);e.translate(Va/2+F0/2,(Aa+Wl)/2,0);const t=e.getAttribute("position"),n=new Float32Array(t.count);for(let i=0;i<t.count;i++){const o=(t.getX(i)-F0/2)/Va,s=(Aa-t.getY(i))/(Aa-Wl);n[i]=Math.min(1,Math.max(0,o*.8+s*.4))}return e.setAttribute("aShellT",new wt(n,1)),e}const Kv=new WeakMap;function WV(e){let t=Kv.get(e);return t||(t=new Oe({side:Kt}),Fm(t,e,SV),Kv.set(e,t)),t}function VV(e,t){if(e.length===0)return null;const n=new Ro(GV(),WV(t),e.length);n.name="noboriFlags";const i=new Te,o=new Y;return e.forEach((s,r)=>{i.position.set(s.x,s.z,s.y),i.rotation.set(0,-s.angle,0),i.updateMatrix(),n.setMatrixAt(r,i.matrix),n.setColorAt(r,o.set(A0[s.color]??A0[0]))}),n.instanceMatrix.needsUpdate=!0,n.instanceColor&&(n.instanceColor.needsUpdate=!0),n.computeBoundingSphere(),n}function XV(e){const t=Math.cos(e.angle),n=Math.sin(e.angle),i=-n*.03,o=t*.03,s=e.x+t*Va,r=e.y+n*Va;return[{polygon:GT(e),height:zT},{polygon:[[e.x-i,e.y-o],[s-i,r-o],[s+i,r+o],[e.x+i,e.y+o]],height:Aa,baseHeight:Wl}]}const YV=new Y(5397351),$V=new Y(3554630),ZV=new Y(2304048),KV=new Y(2040876);function qV(e,t){const n=t.length*.5,i=Math.cos(t.angleRad),o=Math.sin(t.angleRad);uo(e,{x:t.x,y:t.y,z0:t.z+.01,z1:t.z+.03,angle:t.angleRad,length:t.length+.12,width:.26},KV),uo(e,{x:t.x,y:t.y,z0:t.z+.72,z1:t.z+.9,angle:t.angleRad,length:t.length,width:.13},YV),uo(e,{x:t.x,y:t.y,z0:t.z+.36,z1:t.z+.48,angle:t.angleRad,length:t.length,width:.1},$V);for(const s of[-n+.18,-n*.33,n*.33,n-.18])uo(e,{x:t.x+i*s,y:t.y+o*s,z0:t.z,z1:t.z+.86,angle:t.angleRad,length:.11,width:.11},ZV)}function JV(e){if(e.length===0)return null;const t={pos:[],col:[]};for(const o of e)qV(t,o);const n=new re;n.setAttribute("position",new Ut(t.pos,3)),n.setAttribute("color",new Ut(t.col,3)),n.computeVertexNormals();const i=new Ct(n,new Oe({vertexColors:!0,side:Kt}));return i.name="streetGuardrails",i}const QV=new Y(10396584),Dh=new Y(12765390),wu=lf*.5,Vl=GE-wu,WT=.04,VT=lf,km=1.04,k0=.78,jV=k0+km*.5,Hm=.045,qv=.002;function t7(){return Tc(256,256,t=>{t.clearRect(0,0,256,256),t.beginPath(),t.arc(128,128,122.88,0,Math.PI*2),t.fillStyle="#f8faf8",t.fill(),t.lineWidth=10,t.strokeStyle="#1f7a3e",t.stroke(),t.save(),t.translate(128,110),t.fillStyle="#1e8e46",t.beginPath(),t.moveTo(0,44),t.lineTo(-8,44),t.lineTo(-10,18),t.quadraticCurveTo(-56,10,-72,-32),t.quadraticCurveTo(-40,-68,-6,-54),t.lineTo(0,-28),t.lineTo(6,-54),t.quadraticCurveTo(40,-68,72,-32),t.quadraticCurveTo(56,10,10,18),t.lineTo(8,44),t.closePath(),t.fill(),t.restore(),t.fillStyle="#1f7a3e",t.beginPath(),t.arc(128,128,122.88-6,.22*Math.PI,.78*Math.PI,!1),t.closePath(),t.fill(),t.fillStyle="#ffffff",t.font="bold 28px sans-serif",t.textAlign="center",t.textBaseline="middle",t.fillText("都営バス",128,206)})}function e7(){return Tc(160,416,n=>{n.fillStyle="#f5f7f5",n.fillRect(0,0,160,416),n.strokeStyle="#1f7a3e",n.lineWidth=6,n.strokeRect(3,3,154,410),n.fillStyle="#1f7a3e",n.fillRect(6,6,148,46),n.fillStyle="#ffffff",n.font="bold 22px sans-serif",n.textAlign="center",n.textBaseline="middle",n.fillText("バス停留所",160*.5,30),n.fillStyle="#e8f1eb",n.fillRect(10,60,140,62),n.strokeStyle="#9db8a6",n.lineWidth=2,n.strokeRect(10,60,140,62),n.fillStyle="#1b2d22",n.font="bold 18px sans-serif",n.fillText("都営バス",160*.5,82),n.fillStyle="#3b4a40",n.font="13px sans-serif",n.fillText("BUS STOP",160*.5,106);const i=136,o=228;n.fillStyle="#d7e3ee",n.fillRect(10,i,46,22),n.fillStyle="#e7edf2",n.fillRect(57,i,46,22),n.fillStyle="#f2dede",n.fillRect(104,i,46,22),n.strokeStyle="#aeb6be",n.lineWidth=1.5,n.strokeRect(10,i,140,o);for(let s=1;s<=9;s++){const r=i+22+s*21;n.beginPath(),n.moveTo(10,r),n.lineTo(150,r),n.stroke()}for(const s of[57,104])n.beginPath(),n.moveTo(s,i),n.lineTo(s,i+o),n.stroke();n.fillStyle="#1f7a3e",n.fillRect(6,376,148,34),n.fillStyle="#ffffff",n.font="bold 13px sans-serif",n.fillText("東京都交通局",160*.5,394)})}function Jv(e,t,n){return new Oe({map:e,color:e?16777215:t,side:Kt,alphaTest:n})}let Qv=null;function n7(){return Qv??=[{name:"busStopDiscs",geometry:new Xu(wu,20),material:Jv(t7(),2062910,.2),offset:WT*.5+qv,height:Vl},{name:"busStopPanels",geometry:new yi(VT-.02,km-.02),material:Jv(e7(),15660014,0),offset:Hm*.5+qv,height:jV}],Qv}function H0(e,t,n,i,o){return{x:e.poleX,y:e.poleY,z0:e.poleZ+i,z1:e.poleZ+o,angle:e.poleAngle,length:t,width:n}}const i7=[[su,su,0,ru,QV],[F1,F1,ru,Vl,Dh],[Hm,VT,k0,k0+km,Dh],[WT,lf*.85,Vl-wu*.85,Vl+wu*.85,Dh]];function o7(e,t){const n=new Ro(t.geometry,t.material,e.length*2);n.name=t.name;const i=new Te,o=e.flatMap(s=>[{stop:s,angle:s.poleAngle},{stop:s,angle:s.poleAngle+Math.PI}]);for(const[s,{stop:r,angle:a}]of o.entries()){const c=Math.cos(a),l=Math.sin(a);i.position.set(r.poleX+c*t.offset,r.poleZ+t.height,r.poleY+l*t.offset),i.rotation.set(0,Math.atan2(c,l),0),i.updateMatrix(),n.setMatrixAt(s,i.matrix)}return n.computeBoundingSphere(),n}function s7(e){if(e.length===0)return null;const t=new gi;t.name="busStopPoles";const n={pos:[],col:[]};for(const i of e)for(const[o,s,r,a,c]of i7)uo(n,H0(i,o,s,r,a),c);return t.add(wc(n,"busStopFrames"),...n7().map(i=>o7(e,i))),t}function r7(e){return[H0(e,su,su,0,ru),H0(e,Hm+.04,lf,ru,GE)].map(t=>({polygon:Bm(t),height:t.z1,baseHeight:t.z0}))}const a7=65536,jv=1e-4;function c7(e){const t=Object.values(e.attributes);return t.every(n=>n instanceof wt)?t:null}function l7(e,t,n){for(const{array:i,itemSize:o}of e)for(let s=0;s<o;s++)if(i[t*o+s]!==i[n*o+s])return!1;return!0}function u7(e,t,n){let i=0;for(let o=0;o<e.itemSize;o++)i=Math.imul(i^Math.round(e.array[t*e.itemSize+o]*1024),2654435761),i^=i>>>15;return i&n}function f7(e,t){const{count:n}=t,i=2**Math.ceil(Math.log2(n+1)),o=new Uint32Array(i),s=new Uint32Array(n+1),r=new Uint32Array(n),a=new Uint32Array(n);let c=0;for(let l=0;l<n;l++){const u=u7(t,l,i-1);let f=o[u];for(;f>0&&!l7(e,r[f-1],l);)f=s[f];f===0&&(r[c++]=l,f=c,s[f]=o[u],o[u]=f),a[l]=f-1}return{kept:r.slice(0,c),index:a}}function h7(e,t){const{array:n,itemSize:i}=e,o=new n.constructor(t.length*i);return t.forEach((s,r)=>{for(let a=0;a<i;a++)o[r*i+a]=n[s*i+a]}),new wt(o,i,e.normalized)}function d7(e){const t=c7(e);if(e.index||!t)return;const{kept:n,index:i}=f7(t,e.getAttribute("position"));if(n.length===i.length)return;for(const[s,r]of Object.entries(e.attributes))e.setAttribute(s,h7(r,n));const o=n.length<=a7?new Uint16Array(i):i;e.setIndex(new wt(o,1))}function p7(e,t,n){for(let i=0;i<e.length;i++)if(e[i]<t||e[i]>n)return!1;return!0}function tx(e,t,n,i){const o=e.getAttribute(t);if(!o||o.itemSize!==3||!(o.array instanceof Float32Array)||!p7(o.array,n-jv,1+jv))return;const s=i(o.count*4),r=Ul.normalize(1,s);for(let a=0;a<o.count;a++)for(let c=0;c<3;c++)s[a*4+c]=Math.round(Math.max(n,Math.min(1,o.array[a*3+c]))*r);e.setAttribute(t,new Ja(new ry(s,4),3,0,!0))}function m7(e){e.traverse(t=>{const n=t;!n.geometry?.getAttribute("position")||n.isInstancedMesh||(d7(n.geometry),tx(n.geometry,"normal",-1,i=>new Int8Array(i)),tx(n.geometry,"color",0,i=>new Uint16Array(i)))})}const Eo=4,z0=9,g7=.36,_7=1/15,XT=[14231209,16758605,54527,2450411,440020,16007006],M7=z0+2.1,v7=1;function x7(e,t){const n=t+v7+e*M7,i=Math.floor(n/z0),o=n-i*z0;return{program:i%XT.length,time:n,transition:Math.min(1,o/g7)}}function S7(e,t){let n=-1,i=_7;for(const[o,s]of e.entries()){const r=Math.abs(t-s.drawnAt);!s.visible||r<i||n>=0&&r===i||(n=o,i=r)}return n}const YT=512,$T=384,At=YT,Nt=$T,Sn="#ffffff",lr="#0f172a",cc="#1e293b",_f="#38bdf8",zm="#f59e0b",G0="#ea580c",W0="#fda4af",Gm="#facc15",V0="#fef08a",ZT="#f43f5e";function y7(e){return`900 ${e}px "Orbitron", "Noto Sans JP", sans-serif`}function Mf(e,t,n){const i=e.createLinearGradient(0,0,t,Nt);for(const[o,s]of n)i.addColorStop(o,s);e.fillStyle=i,e.fillRect(0,0,At,Nt)}function Ir(e,t,n){e.fillStyle=t,e.beginPath();for(const[i,[o,s]]of n.entries())i===0?e.moveTo(o,s):e.lineTo(o,s);e.closePath(),e.fill()}function ke(e,t,n,i,o,s,r=0){e.fillStyle=t,e.beginPath(),e.ellipse(n,i,o,s,r,0,Math.PI*2),e.fill()}const X0=At,Y0=160,ex=new Map;function KT(e,t,n,i){const o=ex.get(e);if(o)return o;const s=document.createElement("canvas");s.width=t,s.height=n;const r=s.getContext("2d");return r&&i(r),ex.set(e,s),s}function qT(e,t,n){e.font=y7(n.px),e.textAlign=n.align??"center",e.textBaseline="middle",e.fillStyle=n.color,e.fillText(t,n.x,n.y)}function E7(e,t,n){const i=`${e}|${t.px}|${t.color}|${n}`;return KT(i,X0,Y0,o=>{o.shadowColor=n,o.shadowBlur=22;const s={x:X0/2,y:Y0/2,px:t.px,color:t.color};for(let r=0;r<2;r++)qT(o,e,s)})}function ye(e,t,n){if(n.glow){e.drawImage(E7(t,n,n.glow),n.x-X0/2,n.y-Y0/2);return}qT(e,t,n)}function JT(e,t,n,i){e.save(),e.fillStyle=i.back,e.fillRect(i.x,i.y,i.w,i.h),e.beginPath(),e.rect(i.x,i.y,i.w,i.h),e.clip();const s=[...t].reduce((a,c)=>a+(c.charCodeAt(0)<256?.62:1)*i.px,0),r=i.x-n*i.speed%s;for(const a of[0,1])ye(e,t,{x:r+s*a,y:i.y+i.h/2,px:i.px,color:i.color,align:"left"});e.restore()}function T7(e,t){Mf(e,At,[[0,"#1e0046"],[.38+Math.sin(t*1.1)*.075,"#8f0d64"],[.75,"#e84118"],[1,"#f79f1f"]]);const n=Nt*.56;e.strokeStyle="rgba(255, 110, 230, 0.32)",e.lineWidth=2,e.beginPath();for(let s=-8;s<=8;s++)e.moveTo(At/2+s*26,n),e.lineTo(At/2+s*115,Nt);for(let s=0;s<7;s++){const r=n+(s/7+t*.45%.14285714285714285)**1.8*(Nt-n);e.moveTo(0,r),e.lineTo(At,r)}e.stroke();const i=t*240%(At+300)-150;Ir(e,"rgba(255, 255, 255, 0.2)",[[i,0],[i+65,0],[i-45,Nt],[i-110,Nt]]),e.strokeStyle=`rgba(255, 255, 255, ${.85*(.75+.25*Math.sin(t*7))})`,e.lineWidth=6,e.strokeRect(14,14,At-28,Nt-28),e.strokeStyle="#00f2fe",e.lineWidth=2,e.strokeRect(24,24,At-48,Nt-48);const o={x:At/2,y:Nt*.41,px:94};if(Math.sin(t*17.3)>.93){const s=Math.sin(t*91)*7;ye(e,"NEON 24",{...o,x:o.x+s,color:"rgba(0, 255, 255, 0.8)"}),ye(e,"NEON 24",{...o,x:o.x-s,color:"rgba(255, 0, 128, 0.8)"})}ye(e,"NEON 24",{...o,color:Sn,glow:"#ff00cc"}),ye(e,"ネオン横丁",{x:At/2,y:Nt*.65,px:50,color:"#fff5b8",glow:"#00f2fe"}),JT(e,"★ 24時間営業 SHIBUYA NIGHT SPOT ★ グルメ・エンタメ・ライブ ★ OPEN NOW ",t,{x:28,y:Nt-68,w:At-56,h:34,back:"rgba(0, 0, 0, 0.55)",color:_f,px:18,speed:95})}const Pt={x:56,y:44,innerX:110,innerY:86},A7=[["#93c5fd",[[Pt.innerX,Pt.innerY],[At-Pt.innerX,Pt.innerY],[At-Pt.innerX,Nt-Pt.innerY],[Pt.innerX,Nt-Pt.innerY]]],["#e2e8f0",[[Pt.x,Pt.y],[Pt.innerX,Pt.innerY],[Pt.innerX,Nt-Pt.innerY],[Pt.x,Nt-Pt.y]]],["#cbd5e1",[[At-Pt.x,Pt.y],[At-Pt.innerX,Pt.innerY],[At-Pt.innerX,Nt-Pt.innerY],[At-Pt.x,Nt-Pt.y]]],[zm,[[Pt.x,Nt-Pt.y],[Pt.innerX,Nt-Pt.innerY],[At-Pt.innerX,Nt-Pt.innerY],[At-Pt.x,Nt-Pt.y]]],["#f8fafc",[[Pt.x,Pt.y],[At-Pt.x,Pt.y],[At-Pt.innerX,Pt.innerY],[Pt.innerX,Pt.innerY]]]];function nx(e,t,n,i){e.save(),e.rotate(i),Ir(e,n,[[78*t,-32],[96*t,-125],[18*t,-76]]),Ir(e,W0,[[72*t,-45],[85*t,-104],[32*t,-72]]),e.restore()}function w7(e,t,n){const i=40*t;if(Math.sin(n*2.1)>.94)e.strokeStyle=cc,e.lineWidth=5,e.beginPath(),e.arc(i,-6,16,.15*Math.PI,.85*Math.PI),e.stroke();else{const o=Math.sin(n*1.5)*5;ke(e,zm,i,-6,18,20),ke(e,lr,i+o,-6,10,14),ke(e,Sn,i+o-5,-13,5,5)}e.strokeStyle="#64748b",e.lineWidth=2.5,e.beginPath();for(let o=-1;o<=1;o++)e.moveTo(t*52,16+o*10),e.lineTo(t*120,10+o*18);e.stroke()}function b7(e,t){nx(e,-1,G0,-.18-(Math.sin(t*9)>.85?.14:0)),nx(e,1,cc,.18),ke(e,Sn,0,0,108,92),e.save(),e.beginPath(),e.ellipse(0,0,108,92,0,0,Math.PI*2),e.clip(),ke(e,G0,-68,-58,66,66),ke(e,cc,72,-55,62,62),e.restore(),e.lineCap="round";for(const n of[-1,1])w7(e,n,t);Ir(e,"#fb7185",[[-9,14],[9,14],[0,24]]),e.strokeStyle="#334155",e.lineWidth=4,e.beginPath(),e.arc(10,28,10,Math.PI*.15,Math.PI),e.arc(-10,28,10,0,Math.PI*.85),e.stroke()}function ix(e,t,n,i){e.save(),e.translate(t,n),e.scale(i,i),ke(e,"rgba(0, 0, 0, 0.3)",0,8,41,30),ke(e,Sn,0,0,38,28),ke(e,W0,0,5,14,10);for(const o of[-16,0,16])ke(e,W0,o,o===0?-14:-10,6,6);e.restore()}function R7(e,t){e.fillStyle=cc,e.fillRect(0,0,At,Nt);for(const[s,r]of A7)Ir(e,s,r);e.strokeStyle=Sn,e.lineWidth=14,e.strokeRect(Pt.x,Pt.y,At-Pt.x*2,Nt-Pt.y*2);const n=At*.5,i=Nt*.53+Math.sin(t*2.4)*8,o=Math.max(0,Math.sin(t*2.2));ke(e,"rgba(15, 23, 42, 0.35)",n+12,Nt-Pt.y+6,115,22),ke(e,"#fffbeb",n,i+70,105,80),ke(e,G0,n-58,i+52,42,34,-.4),ke(e,cc,n+55,i+62,36,30,.3),e.save(),e.translate(n,i-18),e.rotate(Math.sin(t*1.3)*.08),b7(e,t),e.restore(),ix(e,n-72,Nt-Pt.y+4+o*16,1+o*.28),ix(e,n+76,Nt-Pt.y+8-o*6,1),e.fillStyle="rgba(15, 23, 42, 0.85)",e.fillRect(At-156,12,142,32),ye(e,"3D VISION",{x:At-85,y:28,px:16,color:_f})}function C7(e,t){Mf(e,At,[[0,"#070b19"],[.45,"#1e1b4b"],[.85,"#9a3412"],[1,"#f97316"]]);const n=Math.abs(Math.sin(t*Math.PI*2.1))**3;e.save(),e.translate(At/2,Nt/2),e.rotate(t*.5),e.strokeStyle="rgba(56, 189, 248, 0.45)",e.lineWidth=3;const i=(100+n*35)*.7;for(let s=0;s<3;s++)e.rotate(Math.PI/6),e.strokeRect(-i,-i,i*2,i*2);e.restore();const o=(At-48)/24;for(let s=0;s<24;s++){const a=24+Math.abs(Math.sin(t*5.2+s*.55)*Math.cos(t*2.8-s*.3))*110+n*40;e.fillStyle=`hsla(${Math.floor((190+s*7+t*40)%360)}, 95%, 60%, 0.85)`,e.fillRect(26+s*o,Nt-22-a,o-4,a)}e.save(),e.translate(At/2,Nt*.42),e.scale(1+n*.08,1+n*.08),ye(e,"TOKYO",{x:0,y:-18,px:84,color:Sn,glow:"#f97316"}),ye(e,"ビートスクエア",{x:0,y:48,px:42,color:"#e0f2fe",glow:"#0ea5e9"}),e.restore(),e.fillStyle="#ef4444",e.fillRect(22,18,86,26),ye(e,"● LIVE MV",{x:65,y:31,px:14,color:Sn}),ye(e,"NEW SINGLE OUT NOW",{x:At-24,y:31,px:16,color:"#fed7aa",align:"right"})}function I7(e){const t=Math.floor(e*60)%1440;return`${String(Math.floor(t/60)).padStart(2,"0")}:${String(t%60).padStart(2,"0")}`}function L7(e,t,n){Mf(e,At,[[0,lr],[1,"#1d4ed8"]]),e.fillStyle="#0284c7",e.fillRect(0,0,At,58),ye(e,"SHIBUYA CITY INFO",{x:20,y:30,px:26,color:Sn,align:"left"}),ye(e,I7(n),{x:At-20,y:30,px:32,color:V0,align:"right"}),e.fillStyle="rgba(255, 255, 255, 0.12)",e.fillRect(20,76,224,210),e.fillRect(262,76,230,210),ye(e,"東京・渋谷の天気",{x:34,y:100,px:18,color:"#bae6fd",align:"left"}),e.save(),e.translate(92,185),e.rotate(t*.6),e.strokeStyle="#fbbf24",e.lineWidth=5,e.beginPath();for(let i=0;i<8;i++){const o=i*Math.PI/4;e.moveTo(Math.cos(o)*28,Math.sin(o)*28),e.lineTo(Math.cos(o)*40,Math.sin(o)*40)}e.stroke(),e.restore(),ke(e,zm,92,185,22,22),ye(e,"22℃",{x:190,y:185,px:40,color:Sn}),ye(e,"晴れ  降水確率 10%",{x:34,y:260,px:16,color:"#7dd3fc",align:"left"}),ye(e,"TOKYO INDEX",{x:278,y:100,px:18,color:"#fde047",align:"left"}),ye(e,"▲ 39,420",{x:278,y:136,px:28,color:"#4ade80",align:"left"}),e.strokeStyle="#4ade80",e.lineWidth=4,e.beginPath();for(let i=0;i<=14;i++)e.lineTo(278+i*14,235-Math.sin(i*.6+t*2)*24-i*2.5);e.stroke(),JT(e,"渋谷駅前スクランブル交差点で大型ビジョン稼働中！　交通情報：環状線は平常運転　",t,{x:112,y:Nt-68,w:At-112,h:68,back:"#f8fafc",color:lr,px:26,speed:120}),e.fillStyle="#dc2626",e.fillRect(0,Nt-68,112,68),ye(e,"速報",{x:56,y:Nt-33,px:28,color:Sn})}const qo=kr(23322),P7=Array.from({length:34},(e,t)=>({x:qo()*At,y:qo(),r:4+qo()*18,speed:.12+qo()*.25,phase:t*.7})),D7=Array.from({length:48},(e,t)=>({angle:qo()*Math.PI*2,dist:qo(),speed:.5+qo()*1.4,color:[ZT,_f,Gm][t%3]})),aa=48,Nh=22;function N7(e,t){const n=KT("bubble",aa,aa,i=>{i.translate(aa/2,aa/2),ke(i,"rgba(255, 255, 255, 0.22)",0,0,Nh,Nh),i.strokeStyle="rgba(255, 255, 255, 0.85)",i.lineWidth=3,i.stroke(),ke(i,Sn,-7,-7,5.5,5.5)});for(const i of P7){const o=i.x+Math.sin(t*2.5+i.phase)*14,s=(1.15-(i.y+t*i.speed)%1.3)*Nt,r=i.r/Nh*aa;e.drawImage(n,o-r/2,s-r/2,r,r)}}function O7(e,t){Mf(e,At,[[0,"#0284c7"],[.5,"#06b6d4"],[1,"#10b981"]]);const n=Array.from({length:23},(o,s)=>[s*24,Nt*.65+Math.sin(s*.36+t*3)*26]);Ir(e,"rgba(255, 255, 255, 0.14)",[[0,Nt],...n,[At+16,Nt]]),N7(e,t),e.save(),e.translate(125,Nt*.54+Math.sin(t*3)*10),e.rotate(-.2+Math.sin(t*1.8)*.08);const i=e.createLinearGradient(-48,0,48,0);i.addColorStop(0,lr),i.addColorStop(.35,_f),i.addColorStop(.6,Sn),i.addColorStop(1,"#0284c7"),ke(e,"#e2e8f0",0,86,46,12),e.fillStyle=i,e.fillRect(-46,-86,92,172),ke(e,"#e2e8f0",0,-86,46,12),ye(e,"SPARK",{x:0,y:0,px:22,color:Gm,glow:lr}),e.restore(),ye(e,"弾ける爽快!",{x:345,y:120,px:50,color:V0,glow:"#003c78"}),ye(e,"SODA 24",{x:345,y:198,px:52,color:Sn,glow:"#003c78"}),e.fillStyle=lr,e.fillRect(245,250,200,42),ye(e,"好評発売中!!",{x:345,y:272,px:22,color:V0})}const ox=["新時代、覚醒。","CYBER BLADE","近日公開決定"];function U7(e,t){e.fillStyle="#09090b",e.fillRect(0,0,At,Nt),e.save(),e.translate(At/2,Nt/2);for(const s of D7){const r=(s.dist+t*s.speed)%1,a=30+r*260,c=a+35+r*75;e.strokeStyle=s.color,e.lineWidth=2+r*4,e.beginPath(),e.moveTo(Math.cos(s.angle)*a,Math.sin(s.angle)*a),e.lineTo(Math.cos(s.angle)*c,Math.sin(s.angle)*c),e.stroke()}e.rotate(-.14),e.fillStyle=Gm,e.fillRect(-At,-72,At*2,144),e.fillStyle="#e11d48",e.fillRect(-At,-62,At*2,124);const n=t*.9,i=ox[Math.floor(n)%ox.length],o=1+Math.max(0,.35-n%1*1.4);e.scale(o,o),ye(e,i,{x:5,y:5,px:62,color:"#000000"}),ye(e,i,{x:0,y:0,px:62,color:Sn}),e.restore(),e.fillStyle="#000000",e.fillRect(0,0,At,34),e.fillRect(0,Nt-34,At,34),ye(e,"OFFICIAL TEASER // SPECIAL SCREENING",{x:At/2,y:Nt-17,px:15,color:ZT})}function F7(e,t){const n=1-t,i=kr(Math.floor(t*1e3));e.fillStyle=`rgba(255, 255, 255, ${n*.65})`,e.fillRect(0,Nt*t-12,At,24);for(let o=0;o<8;o++)e.fillStyle=o%2===0?`rgba(0, 255, 255, ${n*.5})`:`rgba(255, 0, 180, ${n*.5})`,e.fillRect(0,i()*Nt,At,4+i()*18)}const B7=[T7,R7,C7,L7,O7,U7];function k7(e,t,n){e.save(),B7[t.program](e,t.time,n),e.restore(),t.transition<1&&F7(e,t.transition)}const H7=64;function QT(e){const t=H7,n=new Uint8Array(t*t*4);for(let o=0;o<t;o++)for(let s=0;s<t;s++){const r=(o*t+s)*4;n[r]=255,n[r+1]=255,n[r+2]=255,n[r+3]=Math.round(Math.min(1,Math.max(0,e((s+.5)/t,(o+.5)/t)))*255)}const i=new vs(n,t,t,an);return i.magFilter=we,i.minFilter=we,i.needsUpdate=!0,i}let sx=null;function jT(){return sx??=QT((e,t)=>{const n=Math.max(0,1-Math.hypot(e*2-1,t*2-1));return n*n*(3-2*n)*.65}),sx}let ca=null;const tA={uGlowGains:{value:new Et(1,1)}};function z7(e,t){tA.uGlowGains.value.set(e,t)}const G7="vColor.rgb *= glowGroup < 0.5 ? 0.60 : (glowGroup < 1.5 ? 0.36 * uGlowGains.x : 0.42 * uGlowGains.y);";function W7(e){e.uniforms.uGlowGains=tA.uGlowGains,e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
attribute float glowGroup;
uniform vec2 uGlowGains;`).replace("#include <color_vertex>",`#include <color_vertex>
${G7}`)}function eA(){return ca||(ca=new Je({map:jT(),vertexColors:!0,transparent:!0,opacity:0,blending:ss,depthWrite:!1,fog:!1,side:Kt,visible:!1}),Zn(ca,"nightGlowGains","nightGlowGains",W7),ca)}function V7(e){const t=eA();t.opacity=e,t.visible=e>.001}function bu(e,t,n,i,o={}){const s=[];for(const r of e.objects??[])r.kind==="lamp"&&s.push(PG({x:r.x,y:r.y,z:r.z??0,rotationRad:r.rotationRad??0},n));for(const r of o.streetLights??[])s.push(...o6(r,n));for(const r of t)Y7(r,n,i,o,s);return o.shopFront&&X7(o.shopFront,n,s),s}const rx=1;function X7(e,t,n){if(e.underAwnings){for(const i of e.awnings)n.push(...TG(i));return}for(const i of e.entrances){const o=i.x+Math.cos(i.angle)*rx,s=i.y+Math.sin(i.angle)*rx;n.push(...AG(i,t(o,s)))}}function Y7(e,t,n,i,o){for(const s of e.projectingSigns??[])o.push(...DG(s,t));n&&K7(e,n,o),i.windowSpill&&$7(e,t,o)}function $7(e,t,n){for(const i of Ec(e))(i.baseHeight??0)>0||n.push(...EG(i.polygon,t))}const Z7={spill:1,shop:2};function K7(e,t,n){if(e.kind!=="commercial_building")return;const i=Mm(e,{biome:t(e.x,e.y)});for(const o of i?.items??[])o.kind==="billboard"&&n.push(OG(o))}const ax=.5,q7=[1,2,4,8],nA=8,Ru=nA*2,fo=Ru+1,J7=.02,Q7=.12;function iA(e,t,n){const[i,o,,s]=e.corners;return[i[0]+(o[0]-i[0])*t+(s[0]-i[0])*n,i[1]+(o[1]-i[1])*t+(s[1]-i[1])*n]}function j7(e,t){const n=new Float32Array(fo*fo);for(let i=0;i<n.length;i++){const[o,s]=iA(e,i%fo/Ru,Math.floor(i/fo)/Ru);n[i]=t(o,s)}return n}function t9(e,t,n){const i=n*fo,[o,s,r,a]=[e[t],e[t+n],e[t+i+n],e[t+i]];let c=0,l=0;for(let u=0;u<=n;u++)for(let f=0;f<=n;f++){const[h,d]=[f/n,u/n],p=h>=d?o+(s-o)*h+(r-s)*d:o+(r-a)*h+(a-o)*d,m=e[t+u*fo+f]-p;c=Math.max(c,m),l=Math.max(l,-m)}return{above:c,below:l}}function e9(e,t,n){const i=Ru/t,o=t+1,s=new Float32Array(o*o);for(let r=0;r<t*t;r++){const a=r%t,c=Math.floor(r/t),{above:l,below:u}=t9(e,(c*fo+a)*i,i);if(t<nA&&Math.max(l,u)>J7)return null;const f=c*o+a;for(const h of[f,f+1,f+o,f+o+1])s[h]=Math.max(s[h],l)}return s.map((r,a)=>e[(Math.floor(a/o)*fo+a%o)*i]+n+r)}function n9(e,t){if(!t||!e.pool)return{quad:e,n:1,heights:null};const n=j7(e,t),i=n[(n.length-1)/2],o=Math.max(Q7,e.corners[0][2]-i);for(const s of q7){const r=e9(n,s,o);if(r)return{quad:e,n:s,heights:r}}return{quad:e,n:1,heights:null}}const i9=65536;function o9(e,t,n){const{quad:i,n:o,heights:s}=e;if(!s)return i.corners[s9(t,n)];const[r,a]=iA(i,t/o,n/o);return[r,a,s[n*(o+1)+t]]}function s9(e,t){return t?3-e:e}function r9(e,t,n){if(!e.cornerScale)return 1;const[i,o,s,r]=e.cornerScale;return(i*(1-t)+o*t)*(1-n)+(r*(1-t)+s*t)*n}function a9(e,t,n){const{quad:i,n:o}=e,s=o+1;for(let r=0;r<s*s;r++){const[a,c]=[r%s,Math.floor(r/s)],[l,u]=[a/o,c/o],[f,h,d]=o9(e,a,c),p=r9(i,l,u),m=t+r;n.position.set([f,d,h],m*3),n.color.set([...i.rgb.map(_=>Ul.normalize(_*p,n.color)),n.opaque],m*4);const g=i.pool?[l,u]:[ax,ax];n.uv.set([Ul.normalize(g[0],n.uv),Ul.normalize(g[1],n.uv)],m*2),n.group[m*4]=i.group?Z7[i.group]:0}}function c9(e,t,n,i){for(let o=0;o<e*e;o++){const s=t+Math.floor(o/e)*(e+1)+o%e,r=s+e+1;i.set([s,s+1,r+1,s,r+1,r],n+o*6)}}function l9(e,t,n){return{position:new Float32Array(e*3),color:n?new Float32Array(e*4):new Uint8Array(e*4),opaque:n?1:255,uv:new Uint16Array(e*2),group:new Uint8Array(e*4),index:e<=i9?new Uint16Array(t):new Uint32Array(t)}}function*oA(e,t){const n=[];let i=0,o=0;for(const f of e){const h=n9(f,t);n.push(h),i+=(h.n+1)**2,o+=h.n**2*6,yield}const s=e.some(f=>f.rgb.some(h=>h>1)),r=l9(i,o,s);let a=0,c=0;for(const f of n)a9(f,a,r),c9(f.n,a,c,r.index),a+=(f.n+1)**2,c+=f.n**2*6,yield;const l=new re;l.setAttribute("position",new wt(r.position,3)),l.setAttribute("color",new wt(r.color,4,!0)),l.setAttribute("uv",new wt(r.uv,2,!0)),l.setAttribute("glowGroup",new wt(r.group,4)),l.setIndex(new wt(r.index,1)),l.computeBoundingSphere();const u=new Ct(l,eA());return u.name="nightGlow",u.renderOrder=6,u.userData.noOcclusion=!0,u}function Wm(e,t){if(e.length===0)return null;const n=oA(e,t);let i=n.next();for(;!i.done;)i=n.next();return i.value}async function FQ(e,t,n){if(e.length===0||n.aborted)return null;const i=oA(e,t);let o=performance.now(),s=i.next();for(;!s.done;){if(performance.now()-o>=6){if(await new Promise(r=>setTimeout(r,0)),n.aborted)return null;o=performance.now()}s=i.next()}return s.value}function u9(e,...t){const n=t[2],i=Wm(bu(...t),n);return i&&e.add(i),i}const _l=.75,Ho=.24,f9=.22,h9=.12,d9=1120295,p9=-1,cx=5,m9=9,g9=.12,sA=12,vf={uVisionNight:{value:0},uVisionColors:{value:Array.from({length:Eo},()=>new Y)}};let Jo=null,la=null,Ys=null,rA=sA,lx=null;function aA(e,t,n){const i=x7(t,n);k7(e.ctx,i,rA),e.texture.needsUpdate=!0,e.drawnAt=n,vf.uVisionColors.value[t].setHex(XT[i.program])}function _9(e){const t={},n=Tc(YT*_l,$T*_l,o=>{o.scale(_l,_l),t.ctx=o});if(!n||!t.ctx)return null;const i={texture:n,ctx:t.ctx,drawnAt:0,visible:!1};return aA(i,e,0),i}function cA(){return Jo??=Array.from({length:Eo},(e,t)=>_9(t)).filter(e=>e!==null),Jo}function M9(e){if(!Jo||e===lx)return;lx=e;const t=S7(Jo,e);t>=0&&aA(Jo[t],t,e);for(const n of Jo)n.visible=!1}function v9(e,t){vf.uVisionNight.value=e,rA=t??sA;const n=lA();n.opacity=e,n.visible=e>.001}const x9=`attribute vec3 vision;
varying vec3 vVision;
varying float vVisionFresnel;
`,S9=`#include <project_vertex>
vVision = vision;
vVisionFresnel = pow(1.0 - abs(dot(normalize(normalMatrix * normal), normalize(mvPosition.xyz))), 3.0);
`,y9=`uniform sampler2D uVisionMaps[${Eo}];
uniform float uVisionNight;
varying vec3 vVision;
varying float vVisionFresnel;

vec3 visionTexel(vec2 uv, vec2 dx, vec2 dy) {
  vec3 texel = vec3(0.0);
${Array.from({length:Eo},(e,t)=>`  ${t>0?"else ":""}if (vVision.x < ${t}.5) texel = textureGrad(uVisionMaps[${t}], uv, dx, dy).rgb;`).join(`
`)}
  return texel;
}

// LED の粒（縦の RGB と黒い隙間）。平均を 1 に揃え、粒が 1 画素より細かくなる距離では消して縞模様を防ぐ
vec3 visionLedMask(vec2 uv, vec2 size) {
  vec2 cell = uv * size / ${h9.toFixed(2)};
  vec2 w = fwidth(cell);
  vec2 g = fract(cell);
  vec3 lo = vec3(0.02, 0.35, 0.68);
  vec3 sub = smoothstep(lo, lo + 0.12, vec3(g.x)) * (1.0 - smoothstep(lo + 0.22, lo + 0.31, vec3(g.x)));
  float row = smoothstep(0.05, 0.18, g.y) * (1.0 - smoothstep(0.82, 0.95, g.y));
  vec3 led = (sub * 1.45 + 0.38) * (0.65 + 0.35 * row) * 1.55;
  return mix(led, vec3(1.0), smoothstep(0.2, 0.6, max(w.x, w.y)));
}
`,E9=`{
  vec2 vDx = dFdx(vMapUv);
  vec2 vDy = dFdy(vMapUv);
  vec3 ledMask = visionLedMask(vMapUv, vVision.yz);
  if (vVision.x > -0.5) {
    vec2 edge = smoothstep(vec2(0.0), vec2(0.035), vMapUv) * smoothstep(vec2(0.0), vec2(0.035), 1.0 - vMapUv);
    vec3 screen = visionTexel(vMapUv, vDx, vDy) * ledMask * mix(0.68, 1.0, edge.x * edge.y);
    diffuseColor.rgb = screen * mix(0.9, 1.15, uVisionNight)
      + vec3(0.45, 0.58, 0.75) * vVisionFresnel * 0.18 * (1.0 - uVisionNight);
  }
}
`;function T9(e){e.uniforms.uVisionNight=vf.uVisionNight,e.uniforms.uVisionMaps={value:cA().map(t=>t.texture)},e.vertexShader=(x9+e.vertexShader).replace("#include <project_vertex>",S9),e.fragmentShader=(y9+e.fragmentShader).replace("#include <map_fragment>","").replace("#include <color_fragment>",`#include <color_fragment>
${E9}`)}function A9(){if(la)return la;const e=cA()[0]?.texture??null;return la=new Je({map:e,vertexColors:!0}),e&&Zn(la,"giantVision","giantVision",T9),la}function lA(){return Ys||(Ys=new Je({map:jT(),vertexColors:!0,transparent:!0,opacity:0,blending:ss,depthWrite:!1,fog:!1,visible:!1}),Zn(Ys,"giantVisionGlow","giantVisionGlow",e=>{e.uniforms.uVisionColors=vf.uVisionColors,e.vertexShader=`uniform vec3 uVisionColors[${Eo}];
${e.vertexShader}`.replace("#include <color_vertex>",`#include <color_vertex>
vColor.rgb = uVisionColors[int(color.r + 0.5)] * 0.5;`)}),Ys.side=Kt,Ys)}const w9=[0,1,2,0,2,3],b9=[[0,0],[1,0],[1,1],[0,1]];function R9(e,t){const n=Math.cos(t.angleRad),i=Math.sin(t.angleRad),o=new Y(d9),s=new Y(t.colorHex),r=t.width/2,a=t.zTop-t.zBottom,c=r-Ho,l=a-Ho,u=-.46,f=t.variant%Eo,h=(p,m,g)=>{const _=g===null?s:o;for(const M of w9){const[x,v,b]=p[M],A=f9+b;e.pos.push(t.x+i*x+n*A,t.zBottom+v,t.y-n*x+i*A),e.normal.push(i*m[0]+n*m[2],m[1],-n*m[0]+i*m[2]),e.uv.push(...b9[M]),e.color.push(_.r*(g??1),_.g*(g??1),_.b*(g??1)),e.vision.push(g===null?f:p9,c*2,l-Ho)}},d=(p,m,g,_,M)=>{h([[p,m,0],[g,m,0],[g,_,0],[p,_,0]],[0,0,1],M)};d(-c,Ho,c,l,null),d(-r,0,r,Ho,1),d(-r,l,r,a,1),d(-r,Ho,-c,l,1),d(c,Ho,r,l,1),h([[-r,a,0],[r,a,0],[r,a,u],[-r,a,u]],[0,1,0],2.2),h([[-r,0,u],[r,0,u],[r,0,0],[-r,0,0]],[0,-1,0],.4),h([[-r,0,u],[-r,0,0],[-r,a,0],[-r,a,u]],[-1,0,0],1.4),h([[r,0,0],[r,0,u],[r,a,u],[r,a,0]],[1,0,0],1.4)}function uA(e){return e.filter(t=>t.kind==="led_vision")}function C9(e){const t=uA(e);if(t.length===0)return null;const n={pos:[],normal:[],uv:[],color:[],vision:[]};for(const r of t)R9(n,r);const i=new re;i.setAttribute("position",new Ut(n.pos,3)),i.setAttribute("normal",new Ut(n.normal,3)),i.setAttribute("uv",new Ut(n.uv,2)),i.setAttribute("color",new Ut(n.color,3)),i.setAttribute("vision",new Ut(n.vision,3)),i.computeBoundingSphere();const o=new Ct(i,A9());o.name="giantVision",o.userData.noOcclusion=!0;const s=new Set(t.map(r=>r.variant%Eo));return o.onBeforeRender=()=>{for(const r of s){const a=Jo?.[r];a&&(a.visible=!0)}},o}function I9(e,t){const n=uA(e).map(o=>{const s=o.x+Math.cos(o.angleRad)*cx,r=o.y+Math.sin(o.angleRad)*cx;return wr(s,r,t(s,r)+g9,m9,[o.variant%Eo,0,0])}),i=Wm(n,t);return i?(i.material=lA(),i.name="giantVisionGlow",i):null}const L9=10,P9=6,D9=.25,N9=.85,O9=.25,U9=.45,ux=.06,F9=.1,B9=.35,k9=.5,Ml=.3,H9=2;function z9(e,t){const n=e.normal,i=t.dirX*n[0]+t.dirY*n[1],o=t.dirX-2*i*n[0],s=t.dirY-2*i*n[1],r=e.z0*t.lengthPerMeter,a=e.z1*t.lengthPerMeter,[c,l]=e.wall;return[[c[0]+o*r,c[1]+s*r],[l[0]+o*r,l[1]+s*r],[l[0]+o*a,l[1]+s*a],[c[0]+o*a,c[1]+s*a]]}function G9(e){return e.kind==="office_building"||C2(e)>=L9}function W9(e){let t=Math.imul(Math.round(e.x*10),73856093)^Math.imul(Math.round(e.y*10),19349663)|0;t=Math.imul(t^t>>>15,2246822519),t^=t>>>13;const n=(t>>>0)/4294967296;return ux+(F9-ux)*n}function V9(e){const t=[];for(const n of e.layers){if(n.setbackMeters||n.role!=="ground"&&n.role!=="lower"&&n.role!=="mid")continue;const i=Math.max(1,n.repeatY),o=n.height/i;for(let s=0;s<i&&t.length<P9;s++){const r=n.zBottom-e.baseZ+s*o;t.push([r+o*D9,r+o*N9])}}return t.sort((n,i)=>n[0]-i[0])}function X9(e,t){return t<=1?1:1-(1-k9)*e/(t-1)}function Y9(e,t,n,i){const{a:o,b:s,nx:r,ny:a,length:c}=e;if(c<H9)return;const l=(s[0]-o[0])/c,u=(s[1]-o[1])/c,f=[o[0]+l*Ml,o[1]+u*Ml],h=[s[0]-l*Ml,s[1]-u*Ml];for(const[d,[p,m]]of t.entries()){const g=n*X9(d,t.length);i.push({wall:[f,h],z0:p,z1:m,normal:[r,a],opacity:g,farOpacity:g*B9})}}function $9(e){if(!G9(e))return[];const t=V9(e);if(t.length===0)return[];const n=W9(e),i=[];for(const o of Ec(e))if(o.baseHeight===void 0)for(const s of b0(o.polygon))V6(e,s.nx,s.ny)||Y9(s,t,n,i);return i}const Z9=62,Cu=2.5,K9=12,fx=6,q9=18,Qo=Object.freeze({dirX:Ve.x,dirY:Ve.y,lengthPerMeter:Dn,strength:1});function J9(e,t){const n=(e-12)*Math.PI/12;t.dirX=Math.sin(n),t.dirY=-Math.cos(n);const i=(e-fx)/(q9-fx),o=i>0&&i<1?Z9*Math.sin(Math.PI*i):0,s=Math.tan(o*Math.PI/180);return t.lengthPerMeter=s>1/Cu?1/s:Cu,t.strength=yn(0,K9,o),t}function Q9(e,t,n){const i=-e.dirX*e.lengthPerMeter,o=-e.dirY*e.lengthPerMeter,s=t/Math.hypot(i,1,o);return n.x=i*s,n.y=s,n.z=o*s,n}const ir={uShadowDelta:{value:new Et(0,0)},uSunDir:{value:new Et(Qo.dirX,Qo.dirY)},uSunLength:{value:Qo.lengthPerMeter},uSunStrength:{value:Qo.strength}},or={...Qo},fA=[];function hA(){return ir}function j9(){return or}function dA(e){const t=or.strength;e.material.opacity=e.opacity*t,e.material.alphaTest=e.alphaTest*t,e.material.visible=t>.001}function tX(e){or.dirX=e.dirX,or.dirY=e.dirY,or.lengthPerMeter=e.lengthPerMeter,or.strength=e.strength,ir.uShadowDelta.value.set(e.dirX*e.lengthPerMeter-Ve.x*Dn,e.dirY*e.lengthPerMeter-Ve.y*Dn),ir.uSunDir.value.set(e.dirX,e.dirY),ir.uSunLength.value=e.lengthPerMeter,ir.uSunStrength.value=e.strength;for(const t of fA)dA(t)}const Oh="#include <common>",Iu="#include <project_vertex>",eX=`attribute float shadowH;
uniform vec2 uShadowDelta;
`,nX=`attribute float shadowH;
attribute vec2 shadowSlope;
uniform vec2 uShadowDelta;
`,iX=`${Iu}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, 0.0, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`,oX=`${Iu}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, dot(shadowSlope, uShadowDelta) * shadowH, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`;function pA(e,t=!1){if(e.userData.sunShadowAttached)return;const n=t?nX:eX,i=t?oX:iX;Zn(e,"sunShadowAttached",t?"sunShadowSlope":"sunShadow",o=>{o.vertexShader.includes(Iu)&&(o.uniforms.uShadowDelta=ir.uShadowDelta,o.vertexShader=o.vertexShader.includes(Oh)?o.vertexShader.replace(Oh,`${Oh}
${n}`):n+o.vertexShader,o.vertexShader=o.vertexShader.replace(Iu,i))}),mA(e)}function mA(e){const t={material:e,opacity:e.opacity,alphaTest:e.alphaTest};fA.push(t),dA(t)}const sX=16771266,rX=ps+.02,aX=3;let ua=null;const cX=`attribute vec3 glare;
uniform vec2 uSunDir;
uniform float uSunLength;
uniform float uSunStrength;
varying float vGlareFacing;
`,lX=`#include <begin_vertex>
vec2 glareR = reflect(uSunDir, glare.yz);
transformed.xz += glareR * glare.x * uSunLength;
vGlareFacing = smoothstep(${O9.toFixed(2)}, ${U9.toFixed(2)}, -dot(uSunDir, glare.yz)) * uSunStrength;
`;function uX(e){Zn(e,"glareSunAttached","glareSun",t=>{const n=hA();t.uniforms.uSunDir=n.uSunDir,t.uniforms.uSunLength=n.uSunLength,t.uniforms.uSunStrength=n.uSunStrength,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
${cX}`).replace("#include <begin_vertex>",lX),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying float vGlareFacing;`).replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.a *= vGlareFacing;`)})}function gA(){return ua||(ua=new Je({color:sX,vertexColors:!0,transparent:!0,blending:ss,depthWrite:!1,side:Kt,polygonOffset:!0,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),uX(ua),ua)}function fX(e){const t=gA();t.opacity=e,t.visible=e>.001}const hX=[0,1,2,0,2,3];function dX(e,t,n){const i=z9(e,wT);for(const o of hX){const s=e.wall[o===0||o===3?0:1],[r,a]=i[o];n.pos.push(s[0],t(r,a)+rX,s[1]),n.col.push(1,1,1,o<2?e.opacity:e.farOpacity),n.glare.push(o<2?e.z0:e.z1,e.normal[0],e.normal[1])}}function pX(e,t){const n={pos:[],col:[],glare:[]};let i=0;for(const r of e)for(const a of $9(r))dX(a,t,n),i=Math.max(i,a.z1);if(n.pos.length===0)return null;const o=new re;o.setAttribute("position",new wt(new Float32Array(n.pos),3)),o.setAttribute("color",new wt(new Float32Array(n.col),4)),o.setAttribute("glare",new wt(new Float32Array(n.glare),3)),o.computeBoundingSphere(),o.boundingSphere&&(o.boundingSphere.radius+=i*Cu);const s=new Ct(o,gA());return s.name="glassGlare",s.renderOrder=aX,s.userData.noOcclusion=!0,s}const Io=.05,$0=.075,mX=new Y(3553598),gX=new Y(2895668),To=new Y(16173326),lc=new Y(2040617),hx=new Y(15856629),_A=new Y(12107462),_X=new Y(5396576),MX=new Y(3093564),dx=new Y(1581614),vX=new Y(2830650),xX=new Y(2278750),SX=new Y(15680580),px=new Y(4937059),yX=new Y(16774604);function wa(e,t,n,i){const[o,s]=hN(e.cx,e.cy,e.facingRad,t,n);return[o,s,e.baseZ+i]}function Wn(e,t,n,i){return{x:[-e,e],y:[-t,t],z:n,color:i}}const Uh=.18,EX=.23,TX=[.05,.13],mx=[.62,.72],Fh=.09,gx=.04,AX=[Io,.78],wX=3,_x=.09,bX=[-.55,.55],RX=.3,CX=[{x:[-.28,.28],y:[.55,.73],z:[Io,.18],color:_A},{x:[-.22,.22],y:[.71,.74],z:[.1,.16],color:To}],IX=[[-.24,-.1,3.38,4.1],[-.24,.2,3.96,4.1],[-.24,.2,3.68,3.82],[.08,.22,3.7,4.08]].map(([e,t,n,i])=>({x:[e,t],y:[-.015,.015],z:[n,i],color:lc})),LX=[Wn(.07,.07,[Io,4.1],To),Wn(.58,.14,[3.05,4.35],lc),Wn(.5,.155,[3.13,4.27],To)],PX=[Wn(.36,.3,[Io,.18],_A),Wn(.28,.22,[.18,1.58],To),{x:[-.2,.2],y:[.2,.24],z:[.92,1.38],color:dx},{x:[-.2,.2],y:[-.24,-.2],z:[.92,1.38],color:dx},Wn(.38,.36,[1.58,1.66],vX)],DX=[Wn(.05,.05,[Io,3.85],px),{x:[-.18,.18],y:[-.12,.28],z:[3.82,3.96],color:px},{x:[-.13,.13],y:[-.06,.22],z:[3.79,3.84],color:yX}];function ba(e,t,n){const[i,o]=n.x,[s,r]=n.y,a=[[i,s],[o,s],[o,r],[i,r]],[c,l]=n.z.map(u=>a.map(([f,h])=>wa(t,f,h,u)));Yt(e,l[0],l[1],l[2],l[3],n.color);for(const[u,f]of c.entries()){const h=(u+1)%4;Yt(e,f,c[h],l[h],l[u],n.color)}}function zi(e,t,n,i,o){for(const s of n)ba(e,t,{...s,x:[i+s.x[0],i+s.x[1]],y:[o+s.y[0],o+s.y[1]]})}function Xa(e,t,n,i,o,s){const[r,a]=n,[c,l]=i;Yt(e,wa(t,r,c,o),wa(t,a,c,o),wa(t,a,l,o),wa(t,r,l,o),s)}function NX(e,t){const n=t.localW*.5,i=t.localD*.5,o=[-n+.15,n-.15];Xa(e,t,[-n,n],[-i,i],Io,mX),Xa(e,t,o,[i-.35,i-.12],$0,To),Xa(e,t,o,[i-.9,i-.35],.06,gX)}function Mx(e,t,n){const i=Math.round(e/wX);return Array.from({length:i+1},(o,s)=>t+n*s/i)}function OX(e,t){const n=-t.localW*.5+Fh,i=-t.localD*.5+Fh,o=Wn(gx,gx,AX,MX);for(const s of Mx(t.localW,n,t.localW-Fh*2))zi(e,t,[o],s,i);for(const s of[n,-n])for(const r of Mx(t.localD,i,t.localD-.55))zi(e,t,[o],s,r)}function UX(e,t){const n=t.localW*.5,i=t.localD*.5,o=[Io,EX],[s,r]=TX;ba(e,t,{x:[-n,n],y:[-i,-i+Uh],z:o,color:lc}),ba(e,t,{x:[-n+s,n-s],y:[-i+s,-i+r],z:mx,color:To});const a=[[-n,-n+Uh],[n-Uh,n]],c=[[-n+s,-n+r],[n-r,n-s]];for(const l of a)ba(e,t,{x:l,y:[-i,i-.35],z:o,color:lc});for(const l of c)ba(e,t,{x:l,y:[-i+s,i-.4],z:mx,color:To});OX(e,t)}function FX(e,t,n){const i=n.width*.5,o=n.localX-i,s=n.localX+i,r=n.localY-n.depth*.5,a=n.localY+n.depth*.5,c=_x*.5;for(const f of[o,s])Xa(e,t,[f-c,f+c],[r,a],$0,hx);Xa(e,t,[o,s],[r,r+_x],$0,hx);for(const f of bX)Math.abs(f)+RX<=i&&zi(e,t,CX,n.localX+f,r);const l=Math.min(1.4,n.width*.62),u=[Wn(l*.5,.22,[Io,.1],_X),Wn(l*.44,.14,[.09,n.flapRaised?.29:.14],To)];zi(e,t,u,n.localX,n.localY-.15)}function BX(e,t,n){const{localX:i,localY:o}=n.signPos;zi(e,t,LX,i,o);for(const r of[.17,-.17])zi(e,t,IX,i,o+r);const s=[Wn(.48,.15,[2.75,3.02],lc),Wn(.32,.165,[2.81,2.96],n.isVacant?xX:SX)];zi(e,t,s,i,o)}function kX(e,t){if(e.length===0)return null;const n={pos:[],col:[]};for(const o of e){const s=o.x,r=o.y,a=t?t(s,r):o.baseZ,{localW:c,localD:l}=zp(o.w,o.d,o.facingRad),u={cx:s,cy:r,facingRad:o.facingRad,baseZ:a,localW:c,localD:l};NX(n,u),UX(n,u);for(const f of o.stalls)FX(n,u,f);BX(n,u,o),zi(n,u,PX,o.payMachinePos.localX,o.payMachinePos.localY);for(const f of o.lightPositions)zi(n,u,DX,f.localX,f.localY)}const i=wc(n,"parkingLots");return i.userData.noOcclusion=!0,i}const jo=8,oo=64,Lu=jo+1,HX=.07,zX=.035,$s=[52,86,40],Bh=[145,180,72],kh=[92,74,58];function vl(e,t,n){let i=Math.imul(e|0,668265261)^Math.imul(t|0,374761393)^Math.imul(n|0,2654435761);return i=Math.imul(i^i>>>16,2246822507),i=Math.imul(i^i>>>13,3266489909),((i^i>>>16)>>>0)/4294967296}function Z0(e,t,n){const i=Math.floor(e),o=Math.floor(t),s=e-i,r=t-o,a=s*s*(3-2*s),c=r*r*(3-2*r),l=vl(i,o,n),u=vl(i+1,o,n),f=vl(i,o+1,n),h=vl(i+1,o+1,n);return(l+(u-l)*a)*(1-c)+(f+(h-f)*a)*c}function GX(e,t,n){return .6*Z0(e/11,t/11,n)+.4*Z0(e/4.5,t/4.5,n+50)}function WX(e,t,n){const i=oo/2,o=Math.hypot(e+.5-i,t+.5-i)/i,s=GX(e,t,n),r=Math.min(1,Math.max(0,(o-.6)/.4)),a=.12+.5*r*r*(3-2*r),c=n/(jo-1),l=Z0(e/15,t/15,121)-.5,u=Math.min(1,Math.max(0,(s-.5)*1.55+l*.98+c*.43+.35-.24*o));return[Math.round($s[0]+(Bh[0]-$s[0])*u),Math.round($s[1]+(Bh[1]-$s[1])*u),Math.round($s[2]+(Bh[2]-$s[2])*u),o<=1&&s>a?255:0]}function VX(){const e=oo*Lu,t=new Uint8Array(e*oo*4);for(let n=0;n<oo;n++)for(let i=0;i<e;i++){const o=Math.floor(i/oo),s=i%oo,r=(n*e+i)*4;o<jo?t.set(WX(s,n,o),r):t.set([kh[0],kh[1],kh[2],255],r)}return t}let Hh=null;function XX(){if(Hh)return Hh;const e=new vs(VX(),oo*Lu,oo,an);return e.colorSpace=on,e.magFilter=we,e.minFilter=we,e.generateMipmaps=!1,e.needsUpdate=!0,Hh=e,e}function zh(e,t,n,i,o){const s=e.pos.length/3,r=n/Lu,a=(n+1)/Lu;for(const c of t)e.pos.push(c[0],c[1],c[2]);e.uv.push(r,0,a,0,a,1,r,1);for(let c=0;c<4;c++)e.col.push(i,i,i),e.shellT.push(o);e.index.push(s,s+1,s+2,s,s+2,s+3)}function YX(){const e={pos:[],uv:[],col:[],shellT:[],index:[]},t=Oa+.1,n=HX;zh(e,[[-n,0,0],[n,0,0],[n,t,0],[-n,t,0]],jo,.75,0),zh(e,[[0,0,-n],[0,0,n],[0,t,n],[0,t,-n]],jo,.75,0);for(let s=0;s<jo;s++){const r=s/(jo-1),a=Oa+(1-Oa)*r,c=N4(r);zh(e,[[-c,a,c],[c,a,c],[c,a,-c],[-c,a,-c]],s,.55+.45*r,r)}const i=new re;i.setAttribute("position",new Ut(e.pos,3));const o=new Float32Array(e.pos.length);for(let s=1;s<o.length;s+=3)o[s]=1;return i.setAttribute("normal",new wt(o,3)),i.setAttribute("uv",new Ut(e.uv,2)),i.setAttribute("color",new Ut(e.col,3)),i.setAttribute("aShellT",new Ut(e.shellT,1)),i.setIndex(e.index),i}const $X={phaseX:.07,phaseZ:.09,speed:.9,amp:zX,zRatio:.8,cacheKey:"park-tree-canopy"},vx=new WeakMap;function ZX(e){let t=vx.get(e);return t||(t=new Oe({map:XX(),vertexColors:!0,alphaTest:.5,side:Kt}),Fm(t,e,$X),vx.set(e,t)),t}const KX=new Y(.88,1,.9),qX=new Y(1.06,1.03,.86);function JX(e,t,n){if(e.length===0)return null;const i=new Ro(YX(),ZX(t),e.length);i.name="parkTreeCanopy";const o=new Te,s=new Y;return e.forEach((r,a)=>{o.position.set(r.x,r.z,r.y),o.rotation.set(0,r.rotationRad,0),o.scale.set(r.canopyRadius,r.height,r.canopyRadius),o.updateMatrix(),i.setMatrixAt(a,o.matrix),s.copy(KX).lerp(qX,r.tint),n?.isShadowedAt(r.x,r.y)&&s.multiplyScalar(Ha),i.setColorAt(a,s)}),i.instanceMatrix.needsUpdate=!0,i.instanceColor&&(i.instanceColor.needsUpdate=!0),i.computeBoundingSphere(),i}const QX={platform:new Y(11120048),edge:new Y(16053488),tactile:new Y(15250452),wall:new Y(14277851),roof:new Y(10465466),rib:new Y(14015969),skylight:new Y(8365752),fascia:new Y(2068301),steel:new Y(8227476),deck:new Y(11841188),house:new Y(15130836),glass:new Y(3495531),stairs:new Y(6120553)},jX=new Set(["platform","roof","deck","house"]),MA=.16,tY=.02,eY=64,nY=new Y(3884107);function iY(e,t){const n=QX[t.material],i=[0,0,1,1],o=t.base.map(([r,a],c)=>[r,a,t.bottom[i[c]]]),s=t.base.map(([r,a],c)=>[r,a,t.top[i[c]]]);for(let r=0;r<4;r++){const a=(r+1)%4;Yt(e,o[r],o[a],s[a],s[r],n)}Yt(e,s[0],s[1],s[2],s[3],n),Yt(e,o[3],o[2],o[1],o[0],n)}function oY(e,t,n,i){e.fillStyle="#fbfbf8",e.fillRect(0,0,n,i),e.fillStyle="#1f8f4d",e.fillRect(0,i*.72,n,i*.13),e.fillStyle="#14532d",e.fillRect(n*.44,i*.72,n*.12,i*.13),e.fillStyle="#16191c",e.font=`bold ${Math.round(i*.44)}px sans-serif`,e.fillText(t,n/2,i*.38,n*.9)}function sY(e,t,n,i){e.fillStyle="#14703c",e.fillRect(0,0,n,i),e.fillStyle="#f7f9f5",e.fillRect(0,i*.86,n,i*.06),e.font=`bold ${Math.round(i*.6)}px sans-serif`,e.fillText(`${t}駅`,n/2,i*.45,n*.92)}const xx=new Map;function rY(e){const[t,n]=[e.width,e.height].map(c=>Math.round(c*eY)),i=[e.style,e.name,t,n].join("|"),o=xx.get(i);if(o)return o;const s=Tc(t,n,c=>{c.textAlign="center",c.textBaseline="middle",(e.style==="board"?oY:sY)(c,e.name,t,n)}),r=s?{emissive:16777215,emissiveMap:s,emissiveIntensity:.35}:{},a=new Oe({map:s,side:Kt,...r});return xx.set(i,a),a}function aY(e){const t=new Ct(new yi(e.width,e.height),rY(e)),n=MA/2+tY,[i,o]=[Math.cos(e.facing),Math.sin(e.facing)];return t.position.set(e.x+i*n,e.z,e.y+o*n),t.rotation.y=Math.atan2(i,o),t}function cY(e){if(e.solids.length===0&&e.signs.length===0)return null;const t={pos:[],col:[]};for(const i of e.solids)iY(t,i);for(const i of e.signs){const[o,s]=[i.z-i.height/2-.08,i.z+i.height/2+.08],r={x:i.x,y:i.y,z0:o,z1:s,angle:i.facing+Math.PI/2,length:i.width+.16,width:MA};uo(t,r,nY)}const n=new gi;return n.name="station",n.add(wc(t,"stationStructure"),...e.signs.map(aY)),n}function lY(e,t){return e.filter(n=>jX.has(n.material)).map(n=>{const i=t(...n.base[0]);return{polygon:n.base.map(([o,s])=>[o,s]),height:Math.max(...n.top)-i,baseHeight:Math.max(0,Math.min(...n.bottom)-i)}})}const uY=.04,vA=.07,fY=.35,Sx=.25,hY=`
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
`,dY=`
attribute vec2 aCell;
attribute float aMask;
attribute vec3 aLandColor;
attribute float aShoreKind;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
`,pY=`#include <begin_vertex>
vCell = aCell;
vMask = aMask;
vLandColor = aLandColor;
vShoreKind = aShoreKind;
vWaterXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
`,mY=`
uniform float uWaterTime;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
${hY}
`,gY=`#include <color_fragment>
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
`,_Y=`#include <color_fragment>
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
`;function yx(e,t,n,i){e.onBeforeCompile=o=>{o.uniforms.uWaterTime=n??{value:0},o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
${dY}`).replace("#include <begin_vertex>",pY),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
${mY}`).replace("#include <color_fragment>",t).replace("#include <emissivemap_fragment>",i==="dual-grid-water"?`#include <emissivemap_fragment>
totalEmissiveRadiance += waterGlint;`:"#include <emissivemap_fragment>")},e.customProgramCacheKey=()=>i}const Ex=[[-1,-1],[1,-1],[-1,1],[1,1]];function Tx(e,t){return xA(e.map(n=>{const i=n.size*.5;return{corners:Ex.map(([o,s],r)=>[n.cx+o*i,n.zCorners[r]+t,n.cy+s*i]),cells:Ex,mask:n.mask,landColorHex:n.landColorHex,shore:n.mode==="plaza_wall"?1:0}}))}const MY=[[-1,-1],[1,-1],[-1,0],[1,0]],vY=3;function Ax(e,t){return xA(e.flatMap(({left:n,center:i,right:o,waterZ:s})=>[[...i,...n],[i[1],i[0],o[1],o[0]]].map(r=>({corners:r.map(([a,c])=>[a,s+t,c]),cells:MY,mask:vY,landColorHex:0,shore:1}))))}function xA(e){const t=e.length,n=new Float32Array(t*12),i=new Float32Array(t*12),o=new Float32Array(t*8),s=new Float32Array(t*4),r=new Float32Array(t*12),a=new Float32Array(t*4),c=[],l=new Y;e.forEach((f,h)=>{l.setHex(f.landColorHex),f.corners.forEach((p,m)=>{const g=h*4+m;n.set(p,g*3),i.set([0,1,0],g*3),o.set(f.cells[m],g*2),s[g]=f.mask,r.set([l.r,l.g,l.b],g*3),a[g]=f.shore});const d=h*4;c.push(d,d+2,d+3,d,d+3,d+1)});const u=new re;return u.setAttribute("position",new wt(n,3)),u.setAttribute("normal",new wt(i,3)),u.setAttribute("aCell",new wt(o,2)),u.setAttribute("aMask",new wt(s,1)),u.setAttribute("aLandColor",new wt(r,3)),u.setAttribute("aShoreKind",new wt(a,1)),u.setIndex(c),u.computeBoundingSphere(),u}function xY(e){const t=[];for(const n of e){if(n.mode!=="plaza_wall"||n.mask===15)continue;const i=n.size*.5,o=(n.zCorners[0]+n.zCorners[1]+n.zCorners[2]+n.zCorners[3])/4+vA;for(const s of BB(n.mask))t.push({x0:n.cx+s.x0*i,y0:n.cy+s.y0*i,x1:n.cx+s.x1*i,y1:n.cy+s.y1*i,zBottom:o-.04,zTop:o+fY,batterX:s.nx*Sx,batterY:s.ny*Sx})}return t}function SY(e,t,n,i){if(e.length===0)return{bedMesh:null,waterMesh:null,wallMesh:null};const o=SA(Tx(e,uY),Tx(e,vA),i),s=xY(e),r=s.length>0?HT(s,t,n):null;return{...o,wallMesh:r}}function yY(e,t){return e.length===0?{bedMesh:null,waterMesh:null}:SA(Ax(e,-.3),Ax(e,0),t)}function SA(e,t,n){const i=new Oe({side:Kt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1});yx(i,gY,n,"dual-grid-bed");const o=new Oe({side:Kt,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});yx(o,_Y,n,"dual-grid-water");const s=new Ct(e,i),r=new Ct(t,o);return r.renderOrder=1,{bedMesh:s,waterMesh:r}}const EY=3,wx=.82,TY=.22,AY=.34,wY=21;function bY(e){const t=[];for(const n of e){const i=t[t.length-1];(!i||i[0]!==n[0]||i[1]!==n[1])&&t.push([n[0],n[1]])}for(;t.length>1&&t[0][0]===t[t.length-1][0]&&t[0][1]===t[t.length-1][1];)t.pop();return t}function RY(e,t=EY,n=wx){const i=bY(e),o=i.length;if(o<3)return new Float32Array(0);const s=Fe(i)>=0?1:-1,r=[];for(let f=0;f<o;f++){const[h,d]=i[f],[p,m]=i[(f+1)%o],g=Math.hypot(p-h,m-d);r.push([(m-d)/g*s,-(p-h)/g*s])}const a=[[0,n],[t*TY,n*(AY/wx)],[t,0]],c=new Float32Array(o*wY*3);let l=0;const u=(f,h,d)=>{c[l++]=f,c[l++]=h,c[l++]=d};for(let f=0;f<o;f++){const[h,d]=i[f],[p,m]=i[(f+1)%o],[g,_]=r[f],[M,x]=r[(f+1)%o];for(let v=0;v+1<a.length;v++){const[b,A]=a[v],[w,C]=a[v+1];u(h+g*b,d+_*b,A),u(p+g*b,m+_*b,A),u(p+g*w,m+_*w,C),u(h+g*b,d+_*b,A),u(p+g*w,m+_*w,C),u(h+g*w,d+_*w,C),b===0?u(p,m,A):(u(p+g*b,m+_*b,A),u(p+M*b,m+x*b,A),u(p+M*w,m+x*w,C),u(p+g*b,m+_*b,A)),u(p+g*w,m+_*w,C),u(p+M*w,m+x*w,C)}}return c}function CY(e,t){const n=new Uint8Array(e*e*4);for(let o=0;o<e;o++)for(let s=0;s<e;s++){const r=Math.hypot((s+.5)/e-.5,(o+.5)/e-.5)*2;n.set([255,255,255,Math.round(Math.max(0,Math.min(1,t(r)))*255)],(o*e+s)*4)}const i=new vs(n,e,e);return i.needsUpdate=!0,i}const IY=Cu+Dn,yA=.48,xf=2,EA=1,LY=2;function Vm(e){return{color:1976635,transparent:!0,opacity:yA,depthWrite:!1,side:Kt,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,stencilWrite:!0,stencilRef:e,stencilFuncMask:e,stencilWriteMask:e,stencilFunc:yb,stencilZPass:Sb}}let xl=null;const PY=yA*.5;let fa=null;function DY(){return xl||(xl=new Je(Vm(EA)),pA(xl)),xl}function TA(){if(fa)return fa;const e=CY(32,t=>Math.min(1,Math.max(0,.5+(1-t)*4)));return e.magFilter=we,e.minFilter=we,e.needsUpdate=!0,fa=new Je({...Vm(LY),map:e,alphaTest:PY}),pA(fa,!0),fa}function Xm(e,t){e&&(e.radius+=t*IY)}function Ym(e,t){if(e.length===0)return null;const n=new re;n.setAttribute("position",new wt(e,3));const i=t??new Float32Array(e.length/3);n.setAttribute("shadowH",new wt(i,1)),n.computeBoundingSphere();let o=0;for(const r of i)o=Math.max(o,r);Xm(n.boundingSphere,o);const s=new Ct(n,DY());return s.renderOrder=xf,s}function bx(e,t,n,i,o){const s=i*Dn,r=t+Ve.x*s,a=n+Ve.y*s;e.pos.push(r,o(r,a)+ps,a),e.h.push(i)}function AA(e,t,n,i,o){for(const s of[n,i])for(let r=1;r+1<t.length;r++)for(const a of[0,r,r+1])bx(e,t[a][0],t[a][1],s,o);for(let s=0;s<t.length;s++){const r=t[s],a=t[(s+1)%t.length];for(const[c,l]of[[r,n],[a,n],[a,i],[r,n],[a,i],[r,i]])bx(e,c[0],c[1],l,o)}}function Sf(e,t){const n={pos:[],h:[]};for(const i of e)i.polygon.length<3||AA(n,i.polygon,Math.max(0,i.baseHeight??0),Math.max(0,i.height),t);return Ym(new Float32Array(n.pos),new Float32Array(n.h))}const NY=`attribute float shadowH;
attribute vec4 roofClip;
attribute vec2 roofAxis;
uniform vec2 uShadowDelta;
`,OY=`#include <begin_vertex>
transformed.xz += uShadowDelta * shadowH;
vec2 roofSide = vec2(-roofAxis.y, roofAxis.x);
vec2 roofD = transformed.xz - roofClip.xy;
vec2 roofUv = clamp(vec2(dot(roofD, roofAxis), dot(roofD, roofSide)), -roofClip.zw, roofClip.zw);
transformed.xz = roofClip.xy + roofUv.x * roofAxis + roofUv.y * roofSide;
`;let Gh=null;function UY(){if(Gh)return Gh;const e=new Je({...Vm(EA),color:0,opacity:lH});return Zn(e,"rooftopShadowAttached","rooftopShadow",t=>{t.uniforms.uShadowDelta=hA().uShadowDelta,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
${NY}`).replace("#include <begin_vertex>",OY)}),mA(e),Gh=e,e}function FY(e){const t={pos:[],h:[]},n=[],i=[];let o=0;for(const a of e){if(a.poly.length<3)continue;const c=t.h.length,l=a.z-ps;AA(t,a.poly,0,a.h,()=>l);for(let u=c;u<t.h.length;u++)n.push(a.clip.cx,a.clip.cy,a.clip.hx,a.clip.hy),i.push(a.clip.ux,a.clip.uy);o=Math.max(o,a.h)}if(t.pos.length===0)return null;const s=new re;s.setAttribute("position",new wt(new Float32Array(t.pos),3)),s.setAttribute("shadowH",new wt(new Float32Array(t.h),1)),s.setAttribute("roofClip",new wt(new Float32Array(n),4)),s.setAttribute("roofAxis",new wt(new Float32Array(i),2)),s.computeBoundingSphere(),Xm(s.boundingSphere,o);const r=new Ct(s,UY());return r.name="rooftopShadows",r.renderOrder=xf,r}let Rx=null;function BY(){return Rx??=new Je({color:16777215,vertexColors:!0,transparent:!0,depthWrite:!1,side:Kt,polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-2}),Rx}function kY(e,t){const n=new Map(e.map(u=>[u.polygon.join(";"),u.polygon])),i=Array.from(n.values(),u=>RY(u)),o=i.reduce((u,f)=>u+f.length/3,0);if(o===0)return null;const s=new Float32Array(o*3),r=new Float32Array(o*4);let a=0;for(const u of i)for(let f=0;f<u.length;f+=3,a++)s[a*3]=u[f],s[a*3+1]=t(u[f],u[f+1])+ps,s[a*3+2]=u[f+1],r[a*4+3]=u[f+2];const c=new re;c.setAttribute("position",new wt(s,3)),c.setAttribute("color",new wt(r,4)),c.computeBoundingSphere();const l=new Ct(c,BY());return l.renderOrder=xf,l}function HY(e,t,n,i,o,s){if(e.rotation.order="YZX",!s)return e.position.set(t,i+ps,n),e.rotation.set(0,0,0),{slopeX:0,slopeY:0};const r=Math.max(.25,o*.5),a=s(t-r,n),c=s(t+r,n),l=s(t,n-r),u=s(t,n+r),f=(a+c+l+u)*.25,h=(c-a)/(r*2),d=(u-l)/(r*2),p=Math.atan2(c-a,r*2),m=-Math.atan2(u-l,r*2),g=Math.sin(p),_=Math.cos(p),M=Math.sin(m),x=Math.cos(m);let v=0;for(const b of[-1,-.5,0,.5,1])for(const A of[-1,-.5,0,.5,1]){const w=b*r*_+A*r*M*g,C=A*r*x,y=s(t+w,n+C),S=f+b*r*g-A*r*M*_;y-S>v&&(v=y-S)}return e.position.set(t,f+v+ps,n),e.rotation.set(m,0,p),{slopeX:h,slopeY:d}}function wA(e,t){if(e.length===0)return null;const n=new yi(1,1,4,4);n.rotateX(-Math.PI/2);const i=new Ro(n,TA(),e.length),o=new Te,s=new Float32Array(e.length),r=new Float32Array(e.length*2);let a=0;return e.forEach((c,l)=>{s[l]=c.casterHeight,a=Math.max(a,c.casterHeight);const u=c.casterHeight*Dn,f=HY(o,c.x+Ve.x*u,c.y+Ve.y*u,c.z,c.size,t);r[l*2]=f.slopeX,r[l*2+1]=f.slopeY,o.scale.set(c.size,1,c.size),o.updateMatrix(),i.setMatrixAt(l,o.matrix)}),i.instanceMatrix.needsUpdate=!0,n.setAttribute("shadowH",new Kl(s,1)),n.setAttribute("shadowSlope",new Kl(r,2)),i.computeBoundingSphere(),Xm(i.boundingSphere,a),i.renderOrder=xf,i}function zY(e,t,n,i=Number.POSITIVE_INFINITY,o){const s=Um(e,i);return wA(s.map(r=>({x:r.x,y:r.y,z:r.z,casterHeight:n*(r.scaleY??r.scale),size:t*r.scale*.9})),o)}const GY=.35;function WY(e,t){const n=wA(e.map(i=>({x:i.x,y:i.y,z:i.z,casterHeight:i.height*(Oa+(1-Oa)*GY),size:i.canopyRadius*2*.95})),t);return n&&(n.name="parkTreeShadow",n.userData.noOcclusion=!0),n}const VY=380,XY=150,Sl=100,YY=105,$Y=75,ZY=360,KY=new Set(["rooftopShadows","streetAwnings","footprintAo","glassGlare","noboriFlags"]);function qY(e,t,n){for(let i=0;i<e.length;i++){const o=e[i],s=Math.max(Math.abs(o.centerX-t),Math.abs(o.centerY-n));o.grass&&(o.grass.visible=s<=YY),o.shadow&&(o.shadow.visible=s<=$Y)}}function JY(e,t){if(!e)return;const n=t<=ZY;for(const i of e)i.visible=n}function QY(e,t,n,i){if(!e.grassGroup)return;const o=i<=XY;e.grassGroup.visible=o,o&&e.grassSubCells&&qY(e.grassSubCells,t,n)}function BQ(e,t,n,i){const o=e.userData.gpuWindUniform;o&&(o.value=i),lz(e,i),M9(i);const s=e.userData.worldBorderTexture;s&&(s.offset.x=i*.15%1,s.offset.y=-(i*.1)%1);const r=e.userData.v3ChunkEntries;if(r)for(const a of r){const c=Math.max(Math.abs(a.centerX-t),Math.abs(a.centerY-n)),l=c<=VY;a.group.visible=l,l&&(JY(a.detailObjects,c),QY(a,t,n,c))}}const kQ=.58,jY=1.5;function t$(e,t){const n=t.toX-e.x,i=t.toY-e.y,o=Math.hypot(n,i)||1,s=-i/o*t.halfThick,r=n/o*t.halfThick;return{polygon:[[e.x+s,e.y+r],[t.toX+s,t.toY+r],[t.toX-s,t.toY-r],[e.x-s,e.y-r]],height:e.zTop-e.zBottom,baseHeight:Math.max(0,t.zBottom-e.zBottom)}}function yf(e){const t=[];for(const n of e){const i=n.zTop-n.zBottom;if(i<=0)continue;n.beam&&t.push(t$(n,n.beam));const o=n.w/2,s=n.d/2;t.push({polygon:[[n.x-o,n.y-s],[n.x+o,n.y-s],[n.x+o,n.y+s],[n.x-o,n.y+s]],height:i})}return t}const Cx=20;function bA(e){const t=new Map;let n=0;for(const o of e)for(let s=0;s+1<o.left.length;s++){const r=o.left[s],a=o.left[s+1],c=o.right[s],l=o.right[s+1],u={poly:[[r[0],r[1]],[a[0],a[1]],[l[0],l[1]],[c[0],c[1]]],zMin:Math.min(r[2],a[2],c[2],l[2])};gc(t,Qe(u.poly),Cx,u),n++}const i=Cx;return{segmentCount:n,isUnderDeckAt(o,s,r){const a=t.get(ls(Math.floor(o/i),Math.floor(s/i)));if(!a)return!1;for(let c=0;c<a.length;c++){const l=a[c];if(r<l.zMin-jY&&P0(l.poly,o,s))return!0}return!1},deckAbove(o,s,r){const a=t.get(ls(Math.floor(o/i),Math.floor(s/i)));if(!a)return null;let c=null;for(let l=0;l<a.length;l++){const u=a[l];u.zMin-qe<r-RA||c!==null&&u.zMin>=c||P0(u.poly,o,s)&&(c=u.zMin)}return c}}}const RA=.05,e$=.3,n$=Ha;function i$(e,t,n,i){const o=e.deckAbove(t,n,i);if(o===null)return!1;const s=Math.max(0,o-qe-i),r=s*Dn+e$;return e.deckAbove(t-Ve.x*r,n-Ve.y*r,i+s-RA)!==null}function o$(e,t){const n=new Float32Array(e.length);for(let i=0;i+2<e.length;i+=3){const o=i$(t,e[i],e[i+2],e[i+1])?n$:1;n[i]=o,n[i+1]=o,n[i+2]=o}return n}function Ix(e,t){const n=e[0]-t[0],i=e[1]-t[1],o=Math.hypot(n,i)||1;return{x:e[0],y:e[1],z:e[2],nx:n/o,ny:i/o}}function ts(e,t,n,i,o){const[s,r,a,c,l,u=l]=i;for(const[f,h]of[!1,!0,!0,!1,!0,!1].entries()){const d=h?r:s,p=h?u:l,m=(t.x+t.nx*p)*(1-d)+(n.x+n.nx*p)*d,g=(t.y+t.ny*p)*(1-d)+(n.y+n.ny*p)*d,_=f===0||f===1||f===3?a:c;e.verts.push(m,t.z+(n.z-t.z)*d+_,g),e.colors.push(...o)}}const K0=.035,Wh=.105,Vh=2.4,Lx=.18;function s$(e,t,n,i,o){const s=.2-qe,r=cr-.13,a=Math.max(0,i/o),c=Math.min(1,(i+Lx)/o);c-a<1e-9||(ts(e,t,n,[a,c,s,r,Wh],[.89,.99,.73]),i>=-1e-8&&ts(e,t,n,[a,a,s,r,K0,Wh],[.35,.28,.18]),i+Lx<=o+1e-8&&ts(e,t,n,[c,c,s,r,Wh,K0],[.08,.16,.15]))}function r$(e,t,n,i){const o=Math.hypot(n.x-t.x,n.y-t.y);if(o<.001)return i;const s=-qe,r=cr;ts(e,t,n,[0,1,s,r,K0],[.29,.64,.51]),ts(e,t,n,[0,1,s,s+.2,.11],[.17,.21,.17]),ts(e,t,n,[0,1,r-.36,r-.13,.055],[.095,.24,.22]),ts(e,t,n,[0,1,r-.13,r,.11],[.79,1.04,.9]);for(let a=Math.floor(i/Vh);a*Vh<i+o;a++)s$(e,t,n,a*Vh-i,o);return i+o}function a$(e){const t={verts:[],colors:[]};for(const{left:n,right:i,rail:o}of e)if(o)for(const[s,r]of[[n,i],[i,n]]){let a=0;for(let c=1;c<Math.min(s.length,r.length);c++)a=r$(t,Ix(s[c-1],r[c-1]),Ix(s[c],r[c]),a)}return t}function CA(e,t){const n=a$(t),i=o$(e,bA(t));if(!n.verts.length)return{verts:e,colors:i};const o=new Float32Array(e.length+n.verts.length),s=new Float32Array(o.length);return o.set(e),o.set(n.verts,e.length),s.set(i),s.set(n.colors,i.length),{verts:o,colors:s}}function c$(e){const t=new Float32Array(e.length),n=new Y(IA),i=new Y(6571827),o=[i.r/n.r,i.g/n.g,i.b/n.b];for(let s=0;s<e.length;s+=9){const[r,a]=l$(e,s),l=.67+((Math.imul(Math.round(r*50),73)^Math.imul(Math.round(a*50),151))&255)/340;for(let u=0;u<9;u++)t[s+u]=o[u%3]*l}return t}function l$(e,t){let n=-1,i=0,o=0;for(let s=0;s<9;s+=3){const r=t+s,a=t+(s+3)%9,c=(e[r]-e[a])**2+(e[r+2]-e[a+2])**2;c<=n||(n=c,i=e[r]+e[a],o=e[r+2]+e[a+2])}return[i,o]}const IA=4862760;function u$(){return new Oe({name:"railSleepers",color:IA,vertexColors:!0,side:Kt})}const LA=new WeakMap;function PA(e,t){return Math.round(e[t]*1e3)+","+Math.round(e[t+2]*1e3)}function f$(e,t,n){const i=LA.get(t);if(!i)return;const o=new Uint8Array(n.length/3);for(let s=0;s<n.length;s+=3)o[s/3]=i.has(PA(n,s))?1:0;e.setAttribute("curbEdge",new wt(o,1))}function Xh(e){const t=new Float32Array(e.reduce((i,o)=>i+o.length,0));let n=0;for(const i of e)t.set(i,n),n+=i.length;return t}function DA(e,t){const n=[e.decalVertices],i=[],o=[];return t.markings&&(n.push(e.markingVertices),i.push(e.tintVertices),o.push(e.tintColors)),t.medianPlanting&&(i.push(e.planterVertices),o.push(e.planterColors)),{decalVertices:Xh(n),tintVertices:Xh(i),tintColors:Xh(o)}}const h$=200;function Px(e){return Math.max(0,Math.floor(e/h$))}function q0(e,t,n){const i=new Map;for(let o=0;o+8<e.length;o+=9){const s=Px((e[o]+e[o+3]+e[o+6])/3),r=Px((e[o+2]+e[o+5]+e[o+8])/3),a=`${s},${r}`,c=i.get(a)??{cx:s,cy:r,v:[],c:[]};i.has(a)||i.set(a,c);for(let l=0;l<9;l++)c.v.push(e[o+l]),c.c.push(t[o+l])}return[...i.values()].map(o=>({cx:o.cx,cy:o.cy,verts:new Float32Array(o.v),colors:new Float32Array(o.c)}))}function NA(e,t){const n=new Oe({color:Yy,side:Kt}),i=new Oe({color:qD,side:Kt,polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-1}),o=new Oe({vertexColors:!0,side:Kt});if(e){if(t){const s=new Set;for(let r=0;r<t.length;r+=3)s.add(PA(t,r));LA.set(i,s)}Ga(n,{...e,asphalt:!0}),Ga(i,{...e,tileGrid:!0}),Ga(o,e)}return{road:n,sidewalk:i,tint:o}}function ui(e,t,n,i){const o=`${n},${i}`;let s=e.get(o);if(!s){const r=new gi;t.add(r),s={cx:n,cy:i,centerX:(n+.5)*J0,centerY:(i+.5)*J0,group:r,grassGroup:null},e.set(o,s)}return s}const d$=9;function $m(e){return OA(e,d$)}function OA(e,t){return Array.from({length:Math.floor(e.length/t)},(n,i)=>i*t)}function Ef(e,t){const n=new Map;for(const o of $m(e)){const s=Bt((e[o]+e[o+3]+e[o+6])/3),r=Bt((e[o+2]+e[o+5]+e[o+8])/3),a=`${s},${r}`;let c=n.get(a);c||(c={cx:s,cy:r,arr:[],h:[]},n.set(a,c));const l=o/3;c.h.push(t?.[l]??0,t?.[l+1]??0,t?.[l+2]??0),c.arr.push(e[o],e[o+1],e[o+2],e[o+3],e[o+4],e[o+5],e[o+6],e[o+7],e[o+8])}const i=[];for(const o of n.values())i.push({cx:o.cx,cy:o.cy,verts:new Float32Array(o.arr),heights:new Float32Array(o.h)});return i}function p$(e,t,n,i){const o=UA();t.forEach((s,r)=>{FA(e,s,o,r%n,Math.floor(r/n),i)})}function UA(){return new Oe({vertexColors:!0,side:Kt,polygonOffset:!0,polygonOffsetFactor:2,polygonOffsetUnits:2})}function m$(e){const t=new Float32Array(e.length);for(const n of OA(e,3)){const i=Math.max(0,Math.min(1,(e[n+1]+5)/25));t[n]=.14+i*.28,t[n+1]=.22+i*.32,t[n+2]=.25+i*.18}return t}function FA(e,t,n,i,o,s){if(t.length===0)return;const r=new re;r.setAttribute("position",new wt(t,3)),r.setAttribute("color",new wt(m$(t),3)),r.computeVertexNormals();const a=new Ct(r,n);a.name="terrainMesh",a.userData.noOcclusion=!0,a.userData.v3TerrainOrEnv=!0,ui(s,e,i,o).group.add(a)}function Fn(e,t,n,i,o,s,r){for(const a of Ef(t))Cn(ui(i,e,a.cx,a.cy).group,a.verts,n,void 0,o,s,r)}function Pu(e,t,n){const i=[],o=[];for(const s of $m(e)){const r=(e[s]+e[s+3]+e[s+6])/3,a=(e[s+1]+e[s+4]+e[s+7])/3,c=(e[s+2]+e[s+5]+e[s+8])/3,l=a-t(r,c)>=n?o:i;for(let u=0;u<9;u++)l.push(e[s+u])}return{ground:new Float32Array(i),elevated:new Float32Array(o)}}function Dx(e,t,n,i,o){for(const s of q0(t,n)){const r=new re;r.setAttribute("position",new wt(s.verts,3)),r.setAttribute("color",new wt(s.colors,3)),r.computeVertexNormals();const a=new Ct(r,i);a.name="roadTint",a.userData.noOcclusion=!0,ui(o,e,s.cx,s.cy).group.add(a)}}const ur=new Float32Array(0),J0=200;function Bt(e){return Math.max(0,Math.floor(e/J0))}function Ie(e){return e&&(e.userData.noOcclusion=!0),e}function Tf(e,t){const n=`${Bt(t.x)},${Bt(t.y)}`,i=e.get(n);i?i.push(t):e.set(n,[t])}function Cn(e,t,n,i,o,s,r){if(!t||t.length===0)return;const a=new re;a.setAttribute("position",new wt(t,3)),s==="sidewalkSurface"&&f$(a,n,t),n.name==="railSleepers"&&a.setAttribute("color",new wt(c$(t),3)),i&&a.setAttribute("color",new wt(i,3)),a.computeVertexNormals();const c=new Ct(a,n);s&&(c.name=s),o&&(c.userData[o]=!0),r&&(c.userData[r]=!0),e.add(c)}const Du=new fP;let Yh=null,$h=null,ha=null;function Nu(e){return e.magFilter=pn,e.minFilter=pn,e.colorSpace=on,e}function g$(){return Yh||(Yh=(async()=>{try{const e=await fetch("./assets/buildings/building_atlas_meta.json");if(!e.ok)return{meta:null,tex:null};const t=await e.json(),n=Nu(Du.load("./assets/buildings/building_atlas.png"));return t.windowMask&&CW(Nu(Du.load(`./assets/buildings/${t.windowMask}`))),{meta:t,tex:n}}catch{return{meta:null,tex:null}}})()),Yh}function _$(){return typeof Image>"u"?null:($h||($h=Nu(Du.load("./assets/terrain/grass_shells.png"))),$h)}function M$(){return typeof Image>"u"?null:(ha||(ha=Nu(Du.load("./assets/terrain/plaza_pavement.png")),ha.wrapS=si,ha.wrapT=si),ha)}function $e(e,t,n){const i=`${t},${n}`;let o=e.get(i);return o||(o={cx:t,cy:n,buildings:[],parkingLots:[],parkPads:[],plazaPads:[],waterShoreCurves:[],dualWaterCells:[],riverStrips:[],grassClumps:[],parkTrees:[],retainingWalls:[],awnings:[],entrances:[],flags:[],tactile:[],streetLights:[],busStops:[],streetTrees:[],station:{solids:[],signs:[]}},e.set(i,o)),o}function BA(e,t,n=[],i=[],o=[],s=[]){const r=new Map;for(const a of e.buildings)$e(r,a.cx,a.cy).buildings.push(a);for(const a of e.parkingLots??[])$e(r,a.cx,a.cy).parkingLots.push(a);for(const a of e.parkPads)$e(r,Bt(a.x),Bt(a.y)).parkPads.push(a);for(const a of e.plazaPads)$e(r,Bt(a.x),Bt(a.y)).plazaPads.push(a);for(const a of e.waterShoreCurves)$e(r,Bt(a.x0),Bt(a.y0)).waterShoreCurves.push(a);for(const a of e.dualWaterCells)$e(r,Bt(a.cx),Bt(a.cy)).dualWaterCells.push(a);for(const a of e.riverStrips??[]){const[[c,l],[u,f]]=a.center;$e(r,Bt((c+u)/2),Bt((l+f)/2)).riverStrips.push(a)}for(const a of e.grassClumps)$e(r,Bt(a.x),Bt(a.y)).grassClumps.push(a);for(const a of e.parkTrees??[])$e(r,Bt(a.x),Bt(a.y)).parkTrees.push(a);for(const a of e.retainingWalls)$e(r,Bt(a.x0),Bt(a.y0)).retainingWalls.push(a);return v$(r,e.stations),x$(r,t,n,i,o,s),r}function v$(e,t){for(const n of t?.solids??[]){const[i,o]=n.base[0];$e(e,Bt(i),Bt(o)).station.solids.push(n)}for(const n of t?.signs??[])$e(e,Bt(n.x),Bt(n.y)).station.signs.push(n)}function x$(e,t,n,i,o,s){t?.awnings.forEach((r,a)=>{const c=$e(e,Bt(r.x),Bt(r.y));c.awnings.push(r);const l=t.entrances[a];l&&c.entrances.push(l)});for(const r of t?.flags??[])$e(e,Bt(r.x),Bt(r.y)).flags.push(r);for(const r of n)$e(e,Bt(r.x),Bt(r.y)).tactile.push(r);for(const r of i)$e(e,Bt(r.x),Bt(r.y)).streetLights.push(r);for(const r of s)$e(e,Bt(r.x),Bt(r.y)).streetTrees.push(r);for(const r of o)$e(e,Bt(r.poleX),Bt(r.poleY)).busStops.push(r)}const Nx=1.4,Ox=.65;function S$(e,t){const n=Um(e,rV);if(n.length===0)return null;const i=new Map;for(const r of n){const a=Math.floor(r.x/Sl),c=Math.floor(r.y/Sl),l=`${a},${c}`;let u=i.get(l);u||(u=[],i.set(l,u)),u.push(r)}const o=new gi;o.userData.noOcclusion=!0,o.userData.gpuWindUniform=t.windUniform;const s=[];for(const[r,a]of i.entries()){const[c,l]=r.split(","),u=(Number(c)+.5)*Sl,f=(Number(l)+.5)*Sl,h=Ie(dV(a,t.grassTex,{sliceCount:sV,widthMeters:Nx,heightMeters:Ox,shadowField:t.shadowField},t.windUniform)),d=Ie(zY(a,Nx,Ox,Number.POSITIVE_INFINITY,t.groundAt));h&&o.add(h),d&&o.add(d),s.push({centerX:u,centerY:f,grass:h,shadow:d})}return{grassGroup:o,subCells:s}}function y$(e,t){return t.parkTrees?[WY(e,t.groundAt),JX(e,t.windUniform,t.shadowField)]:[]}function E$(e,t,n){const i=[...e];for(const o of t.awnings)i.push(sG(o));for(const o of t.flags)i.push(...XV(o));for(const o of t.streetLights)i.push(...i6(o));for(const o of t.busStops)i.push(...r7(o));return i.push(...lY(t.station.solids,n)),i}function kA(e,t,n){const{meta:i,tex:o,plazaTex:s,windUniform:r,groundAt:a}=t,c=n.group,l=QW(e.buildings,i,o,t.rooftop?cz(e.buildings,t.rooftop.biomeAt,t.rooftop.triangleBudget,t.rooftop.parapets):void 0),u=[BW(e.buildings,i,o,{roofFinish:!!t.rooftop}),GW(e.buildings),l,Ie(tV(e.parkPads,t.surface)),Ie(eV(e.plazaPads,s,t.surface)),Ie(kX(e.parkingLots,a)),Ie(oV(e.waterShoreCurves))],f=SY(e.dualWaterCells,i,o,r),h=yY(e.riverStrips,r);u.push(Ie(h.bedMesh),Ie(h.waterMesh),Ie(f.bedMesh),Ie(f.waterMesh),f.wallMesh,HT(e.retainingWalls,i,o)),u.push(...A$(e,t,l)),t.glassGlare&&u.push(pX(e.buildings,a)),u.push(...y$([...e.parkTrees,...e.streetTrees],t)),u.push(Ie(HV(e.awnings,e.flags,e.tactile,e.entrances,e.streetLights,{trees:e.streetTrees,groundAt:a}))),u.push(Ie(VV(e.flags,r))),u.push(Ie(s7(e.busStops))),u.push(cY(e.station)),u.push(...T$(e,t));const d=S$(e.grassClumps,t);d&&(u.push(d.grassGroup),n.grassGroup=d.grassGroup,n.grassSubCells=d.subCells);const p=[];for(const m of u)m&&(m7(m),c.add(m),KY.has(m.name)&&p.push(m));return n.detailObjects=p,n}function T$(e,t){const n=t.roadSurfaces;if(!n)return[];const i=_8(e.streetLights,t.groundAt,(s,r)=>n.isSidewalk(s,r)),o=o8(e.buildings,n);return[A8(o),C9(o),t.nightLights?I9(o,t.groundAt):null,Ie(JV(i))]}function A$(e,t,n){const{groundAt:i}=t,o=[],s=e.buildings.flatMap(Ec);if(t.footprintAo){const a=Ie(kY(s,i));a&&(a.name="footprintAo"),o.push(a)}o.push(Ie(Sf(E$(s,e,i),i)));const r=n?.userData.rooftopShadows;return r&&o.push(Ie(FY(r))),o}const w$=12;async function uc(e,t=w$){performance.now()-e.sliceStart<t||(await new Promise(n=>setTimeout(n,0)),e.sliceStart=performance.now())}async function b$(e,t,n,i,o,s,r={}){const{surface:a}=r,{meta:c,tex:l}=await g$(),u={value:0},f={meta:c,tex:l,plazaTex:M$(),grassTex:_$(),windUniform:u,groundAt:n,shadowField:i,surface:a,footprintAo:r.footprintAo??!1,rooftop:r.rooftop,glassGlare:r.glassGlare??!1,parkTrees:r.parkTrees??!1,nightLights:r.nightLights??!1,roadSurfaces:r.roadSurfaces},h=BA(t,r.streetDressing,r.tactile,r.streetLights,r.busStops,r.streetTrees);for(const[d,p]of h){if(r.signal?.throwIfAborted(),r.chunkKeysFilter&&!r.chunkKeysFilter.has(d))continue;const m=ui(o,e,p.cx,p.cy),g=m.group.children.length;kA(p,f,m);for(let _=g;_<m.group.children.length;_++)m.group.children[_].userData.v3TerrainOrEnv=!0;await uc(s)}return e.userData.gpuWindUniform=u,f}function R$(e,t,n,i,o,s=[]){const r=e.terrainCells.length>0,a=r?_6(e,ds(e),n,t.chunkKeysFilter):void 0;return{surface:r?Ei(e):void 0,footprintAo:t.footprintAo,rooftop:t.rooftop?.equipment?{biomeAt:xm(e),triangleBudget:t.rooftop.triangleBudget,parapets:t.rooftop.parapets}:void 0,glassGlare:t.glassGlare,parkTrees:t.parkTrees,nightLights:t.nightLights,streetDressing:t.streetDressing&&r?o??IT(e):void 0,tactile:a,streetLights:i,busStops:s,roadSurfaces:r?ds(e):void 0,chunkKeysFilter:t.chunkKeysFilter,signal:t.preview?.signal}}const yl=24,Ux=6.2,Fx=.4,Bx=.34,C$=.18,I$=.08,L$=5.4,P$=.08,kx=.22;function da(e,t,n){return[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n]}function HA(e,t,n,i,o,s){const r=n[0]-t[0],a=n[1]-t[1],c=Math.hypot(r,a);if(c<1e-4)return;const l=-a/c*o,u=r/c*o,[f,h]=[[l,u],[-l,-u]],d=(A,w,C)=>[A[0]+w[0],A[2]+i+C,A[1]+w[1]],[p,m,g,_]=[d(t,f,0),d(t,f,s),d(t,h,0),d(t,h,s)],[M,x,v,b]=[d(n,f,0),d(n,f,s),d(n,h,0),d(n,h,s)];for(const[A,w,C,y]of[[p,M,x,m],[v,g,_,b],[m,x,b,_],[g,v,M,p]])e.push(...A,...w,...C,...A,...C,...y)}function D$(e,t,n){for(const[o,s,r]of[t,n])er(e,o,s,Fx,Fx,r,r+Ux);const i=Ux-Bx;HA(e,t,n,i,C$,Bx)}function N$(e,t){const n=Math.min(e.left.length,e.right.length);let i=yl*.5;for(let o=0;o+1<n;o++){const[s,r,a,c]=[e.left[o],e.left[o+1],e.right[o],e.right[o+1]],l=da(s,a,.5),u=da(r,c,.5),f=Math.hypot(u[0]-l[0],u[1]-l[1]);for(const d of[-kx,kx]){const p=(a[0]-s[0])*d,m=(a[1]-s[1])*d;HA(t,[l[0]+p,l[1]+m,l[2]],[u[0]+p,u[1]+m,u[2]],L$,I$,P$)}i+=f;const h=Math.floor(i/yl);for(const d of Array.from({length:h},(p,m)=>m+1)){const p=1-(i-d*yl)/f,[m,g]=da(l,u,p);e.portalGaps?.some(_=>YE([m,g],_))||D$(t,da(s,r,p),da(a,c,p))}i%=yl}}function zA(e){const t=[];for(const n of e)n.rail&&N$(n,t);return new Float32Array(t)}const GA=16317180,WA=15857145;let El=null,Tl=null;const VA={side:Kt,polygonOffset:!0,polygonOffsetFactor:0},O$=new Y(GA),U$=new Y(WA);function XA(e,t,n){const i=UT();e.onBeforeCompile=o=>{o.uniforms.uMarkRoadDetail={value:i},o.vertexShader=`varying vec2 vMarkUv;
${o.vertexShader}`.replace("#include <project_vertex>",`#include <project_vertex>
vMarkUv = (modelMatrix * vec4(transformed, 1.0)).xz;`),o.fragmentShader=`uniform sampler2D uMarkRoadDetail;
varying vec2 vMarkUv;
${o.fragmentShader}`.replace("#include <color_fragment>",`#include <color_fragment>
        // MARKING_WEATHERING: 骨材粒の透けとタイヤ走行による擦れ・かすれ
        float mGrain = texture2D(uMarkRoadDetail, vMarkUv * 0.25).r;
        float mMicro = texture2D(uMarkRoadDetail, vMarkUv * 0.85 + vec2(0.37, 0.19)).r;
        vec3 mMacro = texture2D(uMarkRoadDetail, vMarkUv * 0.015625).rgb;
        float mTireTrack = smoothstep(0.38, 0.80, mMacro.b * 0.65 + mMacro.g * 0.35);
        float mScuff = smoothstep(0.36, 0.74, (1.0 - mGrain) * 0.52 + (1.0 - mMicro) * 0.48) * (0.50 + 0.50 * mTireTrack);
        float mWear = clamp(mScuff * ${t.toFixed(3)}, 0.0, 0.56);
        vec3 mAsphalt = vec3(0.22, 0.23, 0.25) * (0.82 + 0.34 * mGrain);
        diffuseColor.rgb *= (0.89 + 0.08 * mGrain) * (1.0 - 0.11 * mTireTrack);
        diffuseColor.rgb = mix(diffuseColor.rgb, mAsphalt, mWear);`)},e.customProgramCacheKey=()=>`road-marking-wear:${n}`}function Zm(){return El||(El=new Je({color:GA,...VA,polygonOffsetUnits:-1}),XA(El,.36,"line")),El}function Km(){return Tl||(Tl=new Je({color:WA,...VA,polygonOffsetUnits:-2}),XA(Tl,.48,"decal")),Tl}function F$(e){Zm().color.copy(O$).multiplyScalar(e),Km().color.copy(U$).multiplyScalar(e)}const es=20;function B$(e,t,n,i,o){const s=i-t,r=o-n;let a=0,c=1;for(let l=0;l<e.length;l++){const u=e[l],f=e[(l+1)%e.length],h=f[0]-u[0],d=f[1]-u[1],p=h*(n-u[1])-d*(t-u[0]),m=h*r-d*s;if(m===0){if(p<0)return!1}else m>0?a=Math.max(a,-p/m):c=Math.min(c,-p/m);if(a>c)return!1}return!0}const _n=new Float64Array(6);function Hx(e,t,n,i){if(t===0){_n[i]=Number.POSITIVE_INFINITY,_n[i+1]=Number.POSITIVE_INFINITY,_n[i+2]=0;return}const o=t>0?n+1:n;_n[i]=(o*es-e)/t,_n[i+1]=es/Math.abs(t),_n[i+2]=Math.sign(t)}function k$(e,t,n,i,o){let s=Math.floor(e/es),r=Math.floor(t/es);const a=Math.abs(Math.floor(n/es)-s)+Math.abs(Math.floor(i/es)-r);Hx(e,n-e,s,0),Hx(t,i-t,r,3);for(let c=0;c<=a;c++){if(o(s,r))return!0;_n[0]<_n[3]?(_n[0]+=_n[1],s+=_n[2]):(_n[3]+=_n[4],r+=_n[5])}return!1}function H$(e,t){const n=new Map;let i=0,o=0;for(const f of e){const h=Rm(f.polygon);if(h.length<3||f.height<=0)continue;const d={poly:h,base:Math.max(0,f.baseHeight??0),top:f.height,stamp:-1};gc(n,Qe(d.poly),es,d),i=Math.max(i,d.top),o++}let s=0,r=0,a=0,c=0,l=0;const u=(f,h)=>{const d=n.get(ls(f,h));if(!d)return!1;for(const p of d)if(p.stamp!==s&&(p.stamp=s,B$(p.poly,r-c*p.base,a-l*p.base,r-c*p.top,a-l*p.top)))return!0;return!1};return{polygonCount:o,isShadowedAt(f,h){return t.strength<=0?!1:(s++,r=f,a=h,c=t.dirX*t.lengthPerMeter,l=t.dirY*t.lengthPerMeter,k$(f,h,f-c*i,h-l*i,u))}}}function z$(e,t,n){const i=[];for(let o=0;o+8<e.length;o+=9){const s=bT(e,o,t,n);if(!s)continue;const r=s[0]+s[1]+s[2],a=[[e[o],e[o+2]],[e[o+3],e[o+5]],[e[o+6],e[o+8]]];i.push({polygon:a,height:r/3,baseHeight:r/3})}return i}const Ao=2;function G$(e,t,n,i){for(const o of[t.roadVertices,t.sidewalkVertices]){const s=[],r=Im(o,n,Ao,s);for(const a of Ef(r,s)){const c=Ym(a.verts,a.heights);c&&(c.userData.elevatedShadow=!0,c.userData.noOcclusion=!0,ui(i,e,a.cx,a.cy).group.add(c))}}W$(e,t,n,i)}function W$(e,t,n,i){const o=new Map;for(const s of yf(t.viaductPillars)){const r=Bt(s.polygon[0][0]),a=Bt(s.polygon[0][1]),c=`${r},${a}`;let l=o.get(c);l||(l={cx:r,cy:a,casters:[]},o.set(c,l)),l.casters.push(s)}for(const s of o.values()){const r=Sf(s.casters,n);r&&(r.name="viaductPillarShadow",r.userData.elevatedShadow=!0,r.userData.noOcclusion=!0,ui(i,e,s.cx,s.cy).group.add(r))}}function YA(e,t){const n=e.proceduralEnv.buildings.flatMap(Ec).map(i=>Cm(i.polygon,i.height,i.baseHeight));return l8([...n,...t])}function $A(e){return $m(e).map(t=>[[e[t],e[t+2]],[e[t+3],e[t+5]],[e[t+6],e[t+8]]])}function V$(e,t){const n=yf(e.viaductPillars).map(o=>Cm(o.polygon,o.height,o.baseHeight)),i=[e.roadVertices,e.sidewalkVertices].flatMap(o=>$A(Im(o,t,Ao)));return YA(e,[...n,...i])}function X$(e,t){const n=e.proceduralEnv.buildings.flatMap(Ec);n.push(...yf(e.viaductPillars));for(const i of[e.roadVertices,e.sidewalkVertices])n.push(...z$(i,t,Ao));return H$(n,j9())}function Y$(e){return RT(e)}function $$(e,t,n,i,o){if(o){const s=[...i??o.chunks.keys()];return YA(t,s.flatMap(r=>o.chunks.get(r)?.elevatedShadowPolygons??[]))}return e.userData.shadowField=X$(t,n),e.userData.underDeckField=bA(t.viaductDecks),V$(t,n)}function ZA(){return{viaductMat:new Oe({color:10134445,vertexColors:!0,side:Kt}),catenaryMat:new Oe({color:6583435,side:Kt}),sleeperMat:u$(),pillarCapMat:new Oe({color:10134445,side:Kt}),railTrackMat:new Oe({color:15067115,side:Kt})}}function Z$(e,t,n,i,o){const s=NA(i.detail,t.roadVertices),r=DA(t,i);if(o){const l=Pu(t.roadVertices,o,Ao),u=Pu(t.sidewalkVertices,o,Ao);Fn(e,l.ground,s.road,n,"noOcclusion","roadSurface","noSeeThrough"),Fn(e,l.elevated,s.road,n,void 0,"roadSurface"),Fn(e,u.ground,s.sidewalk,n,"noOcclusion","sidewalkSurface","noSeeThrough"),Fn(e,u.elevated,s.sidewalk,n,void 0,"sidewalkSurface")}else Fn(e,t.roadVertices,s.road,n,void 0,"roadSurface"),Fn(e,t.sidewalkVertices,s.sidewalk,n,void 0,"sidewalkSurface");Dx(e,r.tintVertices,r.tintColors,s.tint,n),Fn(e,t.lineVertices,Zm(),n,"noOcclusion"),Fn(e,r.decalVertices,Km(),n,"noOcclusion");const a=CA(t.viaductStructureVertices,t.viaductDecks),c=ZA();Dx(e,a.verts,a.colors,c.viaductMat,n),Fn(e,zA(t.viaductDecks),c.catenaryMat,n,"noOcclusion"),Fn(e,t.railSleeperVertices??ur,c.sleeperMat,n),Fn(e,t.viaductPillarCapVertices??ur,c.pillarCapMat,n,"noSeeThrough"),Fn(e,t.railTrackVertices??ur,c.railTrackMat,n,"noOcclusion")}function fc(e,t,n){const i=`${t},${n}`;let o=e.get(i);return o||(o={cx:t,cy:n,elevatedShadows:[],pillarCasters:[],elevatedShadowPolygons:[]},e.set(i,o)),o}function K$(e,t,n,i){for(const o of t){const s=[],r=Im(o,i,Ao,s);for(const a of Ef(r,s)){const c=fc(e,a.cx,a.cy);c.elevatedShadows.push({verts:a.verts,heights:a.heights}),c.elevatedShadowPolygons.push(...$A(a.verts))}}for(const o of yf(n)){const s=fc(e,Bt(o.polygon[0][0]),Bt(o.polygon[0][1]));s.pillarCasters.push(o),s.elevatedShadowPolygons.push(Cm(o.polygon,o.height,o.baseHeight))}}function hi(e,t,n){for(const i of Ef(t))fc(e,i.cx,i.cy)[n]=i.verts}function KA(e){return JSON.stringify([e.detail,e.markings,e.medianPlanting])}function q$(e,t,n){const i=new Map,o=NA(t.detail,e.roadVertices),s=DA(e,t),r=Pu(e.roadVertices,n,Ao),a=Pu(e.sidewalkVertices,n,Ao);hi(i,r.ground,"roadGround"),hi(i,r.elevated,"roadElevated"),hi(i,a.ground,"sidewalkGround"),hi(i,a.elevated,"sidewalkElevated");for(const l of q0(s.tintVertices,s.tintColors))fc(i,l.cx,l.cy).tint=l;hi(i,e.lineVertices,"line"),hi(i,s.decalVertices,"decal");const c=CA(e.viaductStructureVertices,e.viaductDecks);for(const l of q0(c.verts,c.colors))fc(i,l.cx,l.cy).viaductStructure=l;return hi(i,zA(e.viaductDecks),"viaductCatenary"),hi(i,e.railSleeperVertices??ur,"railSleeper"),hi(i,e.viaductPillarCapVertices??ur,"viaductPillarCap"),hi(i,e.railTrackVertices??ur,"railTrack"),K$(i,[r.elevated,a.elevated],e.viaductPillars,n),{surfaceKey:KA(t),chunks:i,mats:o,...ZA()}}function J$(e,t,n){for(const o of t.elevatedShadows){const s=Ym(o.verts,o.heights);s&&(s.userData.elevatedShadow=!0,s.userData.noOcclusion=!0,e.add(s))}const i=Sf(t.pillarCasters,n);i&&(i.name="viaductPillarShadow",i.userData.elevatedShadow=!0,i.userData.noOcclusion=!0,e.add(i))}function Q$(e,t,n,i,o){const s=o??t.chunks.keys(),{mats:r,viaductMat:a}=t;for(const c of s){const l=t.chunks.get(c);if(!l)continue;const u=ui(n,e,l.cx,l.cy).group;Cn(u,l.roadGround,r.road,void 0,"noOcclusion","roadSurface","noSeeThrough"),Cn(u,l.roadElevated,r.road,void 0,void 0,"roadSurface"),Cn(u,l.sidewalkGround,r.sidewalk,void 0,"noOcclusion","sidewalkSurface","noSeeThrough"),Cn(u,l.sidewalkElevated,r.sidewalk,void 0,void 0,"sidewalkSurface"),Cn(u,l.tint?.verts,r.tint,l.tint?.colors,"noOcclusion","roadTint"),Cn(u,l.line,Zm(),void 0,"noOcclusion"),Cn(u,l.decal,Km(),void 0,"noOcclusion");const f=l.viaductStructure;Cn(u,f?.verts,a,f?.colors,"noOcclusion","roadTint"),Cn(u,l.viaductCatenary,t.catenaryMat,void 0,"noOcclusion"),Cn(u,l.railSleeper,t.sleeperMat),Cn(u,l.viaductPillarCap,t.pillarCapMat,void 0,"noSeeThrough"),Cn(u,l.railTrack,t.railTrackMat,void 0,"noOcclusion"),J$(u,l,i)}}function j$(e,t,n,i,o){const s=o.roadSurface??{},r=o.preview?.cache;if(r){r.roadCache?.surfaceKey!==KA(s)&&(r.roadCache=q$(t,s,i)),Q$(e,r.roadCache,n,i,o.chunkKeysFilter);return}Z$(e,t,n,s,i),G$(e,t,i,n)}const qA=62,qm=80,zx=.35,JA=.7,QA=3,tZ=5,eZ=2,nZ=30,iZ=34,jA=2;function tw(e,t){const n=Math.max(2,e.cycleSec);return((t-e.phaseOffsetSec)%n+n)%n}function Gx(e){return Math.abs(Math.cos(e))>=Math.abs(Math.sin(e))}function ew(e,t){const n=Math.max(2,e.cycleSec);if(e.isScramble){const o=jA*(n/qm);return Gx(t)?[0,n*zx-o]:[n*zx,n*JA-o]}const i=n/qA;return Gx(t)?[eZ*i,nZ*i]:[iZ*i,n]}function oZ(e,t,n){const i=tw(e,t),[o,s]=ew(e,n);return i<o||i>=s?"red":i>=s-Math.min(QA,(s-o)/3)?"yellow":"green"}function sZ(e,t){const n=Math.max(2,e.cycleSec);if(e.isScramble){const s=jA*(n/qm);return[n*JA,n-s]}const[i,o]=ew(e,t+Math.PI/2);return[i,o-Math.min(QA,(o-i)/3)]}function Xl(e,t,n){const i=tw(e,t),[o,s]=sZ(e,n);return i<o||i>=s?"stop":i>=s-Math.min(tZ,(s-o)/2)?"blink":"walk"}function HQ(e,t){return e.isScramble?Xl(e,t,0)==="walk"?"scramble":"none":Xl(e,t,Math.PI/2)==="walk"?"piyo":Xl(e,t,0)==="walk"?"kakko":"none"}const rZ=5.6,hc=5.3,ei=5,aZ=2,cZ=6,Lr=2.45,Pr=2.95;function Wx(e,t,n,i,o){const[s,r]=n.dir,a=-r*i,c=s*i,l=i===1?n.sidewalkPlus:n.sidewalkMinus,u=n.halfWidth+l*.5,f=n.mouth[0]+a*u,h=n.mouth[1]+c*u,d=Math.min(cZ,Math.max(aZ,n.halfWidth*.6+l*.5)),p=Math.atan2(r,s);return{nodeId:e,timing:t,x:f,y:h,z:o(f,h),armAngle:Math.atan2(-c,-a),armLength:d,headX:f-a*d,headY:h-c*d,facing:p,vehicleHeading:p+Math.PI,roadHeading:p}}function lZ(e,t,n,i,o,s){e.push(Wx(t,n,i,1,s));const r=o.get(i.edgeId)?.roadProfile;r&&Hr.has(r)&&i.sidewalkMinus>0&&e.push(Wx(t,n,i,-1,s))}function uZ(e,t,n){const i=An(e,t),o=new Map(t.map(r=>[r.id,r])),s=[];for(const r of GU(e,t)){const a=i.nodes.get(r.nodeId);if(!a)continue;const c={cycleSec:r.isScramble?qm:qA,phaseOffsetSec:r.phaseOffsetSec,isScramble:r.isScramble};for(const l of a.arms)lZ(s,r.nodeId,c,l,o,n)}return s}const fr=.2,Zh=.12,pi={length:1.3,height:.42,depth:.13,backInsetL:.04,backInsetH:.045},Se={pipeHalfGap:.06,pipeHalfT:.024,tipOverhang:.56,bandOffsets:[-.075,.075],bandHeight:.045,clampOffsets:[-.46,.46],clampHalfU:.045,jboxZ0:hc+.18,jboxZ1:hc+.42,jboxDepth:.1,jboxWidth:.12},fZ=.015,hZ=.42,qt={width:.42,depth:.26,front:.08,mid:-.04,back:-.18,chamfer:.09,backScaleW:.78,backScaleH:.82,z0:Lr-.22,z1:Pr+.22,forwardOffset:.22,sideOffset:.63},Vx=Lr-.34,Xx=Pr+.34,dZ=.045,Yx=.05,Gt={centerU:.26,width:.24,z0:Lr-.15,z1:Pr+.15,halfDepth:.008,frameWidth:.016},$x=.3,Q0=.08,pZ=.015,zo=8,mZ=2,gZ=new Y(9211795),_Z=new Y(6909556),Zx=new Y(5396318),MZ=new Y(10923187),pa=new Y(8554639),Kx=new Y(2040358),qx=new Y(7896450),Jx=new Y(6054246),vZ=new Y(2303529),ho=new Y(9409690),xZ=new Y(15264492),Zs=new Y(1920906),SZ=new Y(4079682);function nw(e){const t=Math.cos(e.armAngle),n=Math.sin(e.armAngle);return{x:e.x,y:e.y,z:e.z,fx:t,fy:n,rx:-n,ry:t}}function yZ(e){return{x:e.x,y:e.y,z:e.z,fx:Math.cos(e.facing),fy:Math.sin(e.facing),rx:Math.cos(e.armAngle),ry:Math.sin(e.armAngle)}}function j(e,t,n,i){return[e.x+e.rx*t+e.fx*n,e.y+e.ry*t+e.fy*n,e.z+i]}function Al(e,t,n,i,o,s,r){const a=Math.min(s,i*.8),c=Math.min(s,o*.8);return[j(e,t-i+a,r,n-o),j(e,t+i-a,r,n-o),j(e,t+i,r,n-o+c),j(e,t+i,r,n+o-c),j(e,t+i-a,r,n+o),j(e,t-i+a,r,n+o),j(e,t-i,r,n+o-c),j(e,t-i,r,n-o+c)]}function Ya(e,t,n,i=!1){const o=t[0];for(let s=1;s<t.length-1;s++){const r=t[i?s+1:s],a=t[i?s:s+1];B0(e,[o,r,a],n)}}function j0(e,t,n,i){const o=t.length;for(let s=0;s<o;s++){const r=(s+1)%o;Yt(e,t[s],t[r],n[r],n[s],i)}}function EZ(e,t){const n=qt.sideOffset,i=(qt.z0+qt.z1)/2,o=qt.width/2,s=(qt.z1-qt.z0)/2,r=qt.forwardOffset+qt.front,a=qt.forwardOffset+qt.mid,c=qt.forwardOffset+qt.back,l=Al(t,n,i,o,s,qt.chamfer,r),u=Al(t,n,i,o,s,qt.chamfer,a),f=Al(t,n,i,o*qt.backScaleW,s*qt.backScaleH,qt.chamfer*.85,c);Ya(e,l,qx,!1),j0(e,l,u,qx),j0(e,u,f,Jx),Ya(e,f,Jx,!0);for(const p of[Pr,Lr]){const m=Al(t,n,p,.15,.17,.055,r+.006);Ya(e,m,vZ,!1)}const h=n+o,d=h+.03;for(const p of[Pr,Lr]){const m=p-.035,g=p+.035,_=qt.forwardOffset-.03,M=qt.forwardOffset+.03;Yt(e,j(t,d,_,m),j(t,d,M,m),j(t,d,M,g),j(t,d,_,g),ho),Yt(e,j(t,h,M,m),j(t,d,M,m),j(t,d,M,g),j(t,h,M,g),ho),Yt(e,j(t,h,_,g),j(t,d,_,g),j(t,d,M,g),j(t,h,M,g),ho),Yt(e,j(t,h,_,m),j(t,d,_,m),j(t,d,_,g),j(t,h,_,g),ho)}}function hr(e,t,n,i,o,s,r,a,c){const l=[[n,o],[i,o],[i,s],[n,s]];for(let u=0;u<4;u++){const[f,h]=l[u],[d,p]=l[(u+1)%4];Yt(e,j(t,f,h,r),j(t,d,p,r),j(t,d,p,a),j(t,f,h,a),c)}}function iw(e,t,n,i,o,s,r,a){const c=o-r,l=o+r,u=s-r,f=s+r;Yt(e,j(t,n,l,u),j(t,i,l,u),j(t,i,l,f),j(t,n,l,f),a),Yt(e,j(t,i,c,u),j(t,n,c,u),j(t,n,c,f),j(t,i,c,f),a),Yt(e,j(t,n,c,f),j(t,i,c,f),j(t,i,l,f),j(t,n,l,f),a),Yt(e,j(t,n,l,u),j(t,i,l,u),j(t,i,c,u),j(t,n,c,u),a)}function TZ(e,t){const n=dZ/2,i=qt.forwardOffset,o=fr/2+.015;for(const m of[Vx,Xx])hr(e,t,-o,o,-o,o,m-Yx/2,m+Yx/2,ho),iw(e,t,0,qt.sideOffset+n,i,m,n,ho);const s=qt.sideOffset-n,r=qt.sideOffset+n;hr(e,t,s,r,i-n,i+n,Vx,qt.z0+.02,ho),hr(e,t,s,r,i-n,i+n,qt.z1-.02,Xx,ho);const a=Gt.centerU-Gt.width/2,c=Gt.centerU+Gt.width/2,l=i+Gt.halfDepth,u=i-Gt.halfDepth;Yt(e,j(t,a,l,Gt.z0),j(t,c,l,Gt.z0),j(t,c,l,Gt.z1),j(t,a,l,Gt.z1),xZ),Yt(e,j(t,c,u,Gt.z0),j(t,a,u,Gt.z0),j(t,a,u,Gt.z1),j(t,c,u,Gt.z1),SZ);const f=Gt.frameWidth,h=l+.002;Yt(e,j(t,a,h,Gt.z0),j(t,c,h,Gt.z0),j(t,c,h,Gt.z0+f),j(t,a,h,Gt.z0+f),Zs),Yt(e,j(t,a,h,Gt.z1-f),j(t,c,h,Gt.z1-f),j(t,c,h,Gt.z1),j(t,a,h,Gt.z1),Zs),Yt(e,j(t,a,h,Gt.z0+f),j(t,a+f,h,Gt.z0+f),j(t,a+f,h,Gt.z1-f),j(t,a,h,Gt.z1-f),Zs),Yt(e,j(t,c-f,h,Gt.z0+f),j(t,c,h,Gt.z0+f),j(t,c,h,Gt.z1-f),j(t,c-f,h,Gt.z1-f),Zs);const d=Gt.centerU+.036,p=Gt.centerU-.036;Yt(e,j(t,d-.018,h,Gt.z0+.25),j(t,d+.018,h,Gt.z0+.25),j(t,d+.018,h,Gt.z1-.07),j(t,d-.018,h,Gt.z1-.07),Zs),Yt(e,j(t,p-.018,h,Gt.z0+.07),j(t,p+.018,h,Gt.z0+.07),j(t,p+.018,h,Gt.z1-.07),j(t,p-.018,h,Gt.z1-.07),Zs)}function AZ(e,t){const n=nw(t);EZ(e,n),TZ(e,n)}function wZ(e,t,n){const i=ei,o=pi.length/2,s=pi.height/2,r=pi.depth/2,a=-.13/2,c=o-pi.backInsetL,l=s-pi.backInsetH,u=[j(t,n-o,r,i-s),j(t,n+o,r,i-s),j(t,n+o,r,i+s),j(t,n-o,r,i+s)],f=[j(t,n-c,a,i-l),j(t,n+c,a,i-l),j(t,n+c,a,i+l),j(t,n-c,a,i+l)];Ya(e,u,_Z,!1),j0(e,u,f,Zx),Ya(e,f,Zx,!0)}function bZ(e,t,n){const i=n+Se.tipOverhang,o=hc;for(const h of[-.06,Se.pipeHalfGap])iw(e,t,0,i,h,o,Se.pipeHalfT,MZ);const s=fr/2+.018;for(const h of Se.bandOffsets)hr(e,t,-s,s,-s,s,o+h-Se.bandHeight/2,o+h+Se.bandHeight/2,pa);const r=-fr/2-Se.jboxDepth,a=-fr/2,c=Se.jboxWidth/2;hr(e,t,r,a,-c,c,Se.jboxZ0,Se.jboxZ1,pa),Yt(e,j(t,r,-c,Se.jboxZ1),j(t,a,-c,Se.jboxZ1),j(t,a,c,Se.jboxZ1),j(t,r,c,Se.jboxZ1),pa);const l=Se.pipeHalfGap+Se.pipeHalfT+.015,u=ei+pi.height/2-.04;for(const h of Se.clampOffsets){const d=n+h;hr(e,t,d-Se.clampHalfU,d+Se.clampHalfU,-l,l,o-Se.pipeHalfT-.015,o+Se.pipeHalfT+.015,pa),Yt(e,j(t,d-.025,-.02,u),j(t,d+.025,-.02,u),j(t,d+.025,-.04,o-Se.pipeHalfT),j(t,d-.025,-.04,o-Se.pipeHalfT),pa)}const f=n-.14;Yt(e,j(t,f-.015,-.13/2,ei+.08),j(t,f+.015,-.13/2,ei+.08),j(t,f+.015,-.14,ei+.17),j(t,f-.015,-.14,ei+.17),Kx),Yt(e,j(t,f-.015,-.14,ei+.17),j(t,f+.015,-.14,ei+.17),j(t,f+.015,-.06,o-Se.pipeHalfT),j(t,f-.015,-.06,o-Se.pipeHalfT),Kx)}function RZ(e,t){const n=yZ(t);bZ(e,n,t.armLength),wZ(e,n,t.armLength)}const Jm=new Y(.05,.95,.75),CZ=new Y(1,.72,.05),Qm=new Y(1,.12,.08),Ra=new Y(.1,.11,.12);function ow(e){const t=Math.cos(e.armAngle),n=Math.sin(e.armAngle),i=-n,o=t,s=pi.height/2;return[{x:e.x,y:e.y,z0:e.z,z1:e.z+rZ,angle:0,length:fr,width:fr},{x:e.x+t*e.armLength/2,y:e.y+n*e.armLength/2,z0:e.z+hc-Zh/2,z1:e.z+hc+Zh/2,angle:e.armAngle,length:e.armLength,width:Zh},{x:e.headX,y:e.headY,z0:e.z+ei-s,z1:e.z+ei+s,angle:e.armAngle,length:pi.length,width:pi.depth},{x:e.x+t*qt.forwardOffset+i*qt.sideOffset,y:e.y+n*qt.forwardOffset+o*qt.sideOffset,z0:e.z+qt.z0,z1:e.z+qt.z1,angle:e.armAngle+Math.PI/2,length:qt.width,width:qt.depth}]}function IZ(e){if(e.length===0)return null;const t={pos:[],col:[]};for(const n of e){const[i]=ow(n);uo(t,i,gZ),RZ(t,n),AZ(t,n)}return wc(t,"trafficSignalPoles")}function LZ(e){return ow(e).map(t=>({polygon:Bm(t),height:t.z1-e.z,...t.z0>e.z+.01?{baseHeight:t.z0-e.z}:{}}))}function PZ(e,t){if(t<3||t>=5){const a=t>=5,c=a?t-5:t,l=-Math.sin(e.vehicleHeading),u=Math.cos(e.vehicleHeading),f=(c-1)*hZ*(a?-1:1),h=a?e.facing+Math.PI:e.facing,d=pi.depth/2+fZ-Q0/2,p=Math.cos(h)*d,m=Math.sin(h)*d;return{x:e.headX+l*f+p,y:e.headY+u*f+m,z:e.z+ei,facing:h}}const n=nw(e),i=qt.forwardOffset+qt.front+pZ-Q0/2,[o,s,r]=j(n,qt.sideOffset,i,t===3?Pr:Lr);return{x:o,y:s,z:r,facing:e.armAngle}}const DZ={green:0,yellow:1,red:2};function NZ(e,t){const n=oZ(e.timing,t,e.vehicleHeading),i=Xl(e.timing,t,e.roadHeading),o=DZ[n];let s=i==="stop"?2:0;return i==="blink"&&Math.floor(t*mZ)%2===1&&(s=3),o*4+s}const Kh=[Jm,CZ,Qm];function Qx(e,t){const n=Math.floor(e/4),i=e%4;if(t<Kh.length)return n===t?Kh[t]:Ra;if(t>=5){const o=t-5;return n===o?Kh[o]:Ra}return t===3?i===2?Qm:Ra:i===0?Jm:Ra}const OZ=.07,io=2,tp=new Y(0,0,0);let jx=null;function UZ(e){jx??=QT(GG);const t=new yi(1,1);t.rotateX(-Math.PI/2);const n=new Je({map:jx,transparent:!0,opacity:0,blending:ss,depthWrite:!1,fog:!1,visible:!1}),i=new Ro(t,n,Math.max(1,e.length*io));i.name="trafficSignalGlow",i.count=e.length*io,i.renderOrder=6,i.frustumCulled=!1;const o=new ie,s=new gs,r=new P,a=new P;return e.forEach((c,l)=>{const u=c.z+OZ,f=fT*2;r.set(c.headX+Math.cos(c.facing)*Mv,u,c.headY+Math.sin(c.facing)*Mv),i.setMatrixAt(l*io,o.compose(r,s,a.set(f,1,f)));const h=zG*2;r.set(c.x+Math.cos(c.armAngle)*vv,u,c.y+Math.sin(c.armAngle)*vv),i.setMatrixAt(l*io+1,o.compose(r,s,a.set(h,1,h))),i.setColorAt(l*io,tp),i.setColorAt(l*io+1,tp)}),i}class FZ{constructor(t){this.poles=t;const n=new Yu($x/2,$x/2,Q0,6);n.rotateX(Math.PI/2);const i=new Je({color:16777215});this.mesh=new Ro(n,i,Math.max(1,t.length*zo)),this.mesh.name="trafficSignalLamps",this.mesh.count=t.length*zo,this.codes=new Int8Array(t.length).fill(-1);const o=new ie,s=new gs,r=new P,a=new P(1,1,1),c=new P(0,1,0);t.forEach((l,u)=>{for(let f=0;f<zo;f++){const h=PZ(l,f);s.setFromAxisAngle(c,Math.PI/2-h.facing),o.compose(r.set(h.x,h.z,h.y),s,a),this.mesh.setMatrixAt(u*zo+f,o),this.mesh.setColorAt(u*zo+f,Ra)}}),this.mesh.frustumCulled=!1,this.glowMesh=UZ(t)}mesh;glowMesh;codes;glowColor=new Y;setGlowStrength(t){const n=this.glowMesh.material;n.opacity=t,n.visible=t>.001,this.glowMesh.visible=n.visible}writeGlow(t,n){const i=Qx(n,Math.floor(n/4));this.glowMesh.setColorAt(t*io,this.glowColor.copy(i).multiplyScalar(xv));const o=n%4;let s=tp;o===2?s=Qm:o===0&&(s=Jm),this.glowMesh.setColorAt(t*io+1,this.glowColor.copy(s).multiplyScalar(xv))}update(t){let n=!1;for(let i=0;i<this.poles.length;i++){const o=NZ(this.poles[i],t);if(o!==this.codes[i]){this.codes[i]=o;for(let s=0;s<zo;s++)this.mesh.setColorAt(i*zo+s,Qx(o,s));this.writeGlow(i,o),n=!0}}n&&(this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0),this.glowMesh.instanceColor&&(this.glowMesh.instanceColor.needsUpdate=!0))}dispose(){for(const t of[this.mesh,this.glowMesh])t.geometry.dispose(),t.material.dispose(),t.dispose()}}function sw(e,t){const n=new FZ(t);return n.update(0),e.add(Ie(n.mesh)),e.add(Ie(n.glowMesh)),n}function BZ(e,t,n,i){const o=Ie(Sf(t.flatMap(LZ),n));o&&e.add(o);const s=Ie(IZ(t));s&&e.add(s),i&&sw(e,t)}function kZ(e,t,n){if(n?.signalPolesByChunk)return n.signalPolesByChunk;const i=uZ(e.nodes,e.edges,t),o=new Map;for(const s of i)Tf(o,s);return n&&(n.signalPolesByChunk=o),o}function HZ(e,t,n,i,o){const s=kZ(t,n,o.preview?.cache),r=o.chunkKeysFilter,a=[...s].filter(([l])=>r?.has(l)!==!1);for(const[l,u]of a){const[f,h]=l.split(",").map(Number);BZ(ui(i,e,f,h).group,u,n,!!o.preview)}if(o.preview)return;const c=a.flatMap(([,l])=>l);c.length!==0&&(e.userData.trafficSignalLights=sw(e,c))}function zZ(e,t,n,i,o,s,r,a){const c=o.preview&&r;if(GZ(e,n,t,o.rooftop,c),!o.nightLights)return;const l=o.rooftop?.equipment?xm(t):null,u=a??IT(t),f=[t,n,i,l,{streetLights:s,windowSpill:!0,shopFront:{awnings:u.awnings,entrances:u.entrances,underAwnings:o.streetDressing===!0}}];c&&o.chunkKeysFilter?WZ(e,c,o.chunkKeysFilter,f):r&&o.chunkKeysFilter&&!o.enableStreamCache?VZ(e,r,o.chunkKeysFilter,f):u9(e,...f)}function GZ(e,t,n,i,o){if(!i?.aviationLights)return;const s=i.equipment?xm(n):null;if(!o){av(e,t,s);return}const r=new Map;for(const a of t)Tf(r,a);for(const[a,c]of r){const l=o.get(a);l&&av(l.group,c,s)}}function WZ(e,t,n,i){const[o,s,r,a,c]=i,l=bu(o,[],r,null,c),u=rw(e,t,n,l),f=new Map;for(const d of s)Tf(f,d);const h={...o,objects:[]};for(const[d,p]of f){const m=bu(h,p,r,a,{windowSpill:!0}),g=u.get(d);g?u.set(d,g.concat(m)):u.set(d,m)}for(const[d,p]of u){const m=t.get(d);m&&p.length>0&&(m.nightGlow={quads:p,groundAt:r})}}function VZ(e,t,n,i){const o=rw(e,t,n,bu(...i));for(const[s,r]of o){const a=Wm(r,i[2]);a&&t.get(s)?.group.add(a)}}function rw(e,t,n,i){const o=new Map;for(const s of i){const[r,,a]=s.corners,c=Bt((r[0]+a[0])*.5),l=Bt((r[1]+a[1])*.5),u=`${c},${l}`;if(!n.has(u))continue;ui(t,e,c,l);const f=o.get(u)??[];f.push(s),o.set(u,f)}return o}function XZ(){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=64,e.height=64;const t=e.getContext("2d");if(!t)return null;t.clearRect(0,0,64,64),t.fillStyle="rgba(56, 189, 248, 0.18)",t.fillRect(0,0,64,64),t.strokeStyle="rgba(125, 211, 252, 0.78)",t.lineWidth=10;for(let i=-64;i<=128;i+=32)t.beginPath(),t.moveTo(i,0),t.lineTo(i+64,64),t.stroke();const n=new cy(e);return n.wrapS=si,n.wrapT=si,n}function YZ(e,t){const n=gy(t);if(!n.hasBorder)return;const i=n.maxX-n.minX,o=n.maxY-n.minY,s=(n.minX+n.maxX)*.5,r=(n.minY+n.maxY)*.5,a=36,c=14,l=XZ();l&&(l.repeat.set(Math.max(4,Math.round(Math.max(i,o)/8)),4),e.userData.worldBorderTexture=l);const u=new Je({color:3718648,map:l,transparent:!0,opacity:.48,side:Kt,depthWrite:!1}),f=[{w:i,x:s,y:n.minY,rotY:0},{w:i,x:s,y:n.maxY,rotY:0},{w:o,x:n.minX,y:r,rotY:Math.PI/2},{w:o,x:n.maxX,y:r,rotY:Math.PI/2}];for(const h of f){const d=new yi(h.w,a),p=new Ct(d,u);p.position.set(h.x,c,h.y),p.name="worldBorderWall",p.rotation.y=h.rotY,p.userData.noOcclusion=!0,e.add(p)}}const zQ=4;var Ue=(e=>(e[e.SIDEWALK=0]="SIDEWALK",e[e.ROAD=1]="ROAD",e[e.BUILDING=2]="BUILDING",e[e.PARK=3]="PARK",e[e.WATER=4]="WATER",e[e.RAIL=5]="RAIL",e[e.PAINT_SHOP=6]="PAINT_SHOP",e[e.CRUSHER=7]="CRUSHER",e))(Ue||{});const GQ=1,WQ=2,VQ=4,XQ=8,YQ={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:5,R4_6L_MED:7},$Q={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:2,S4_ARCADE:1,S5_WATERFRONT:1},ZQ={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:3,S4_ARCADE:4,S5_WATERFRONT:5},KQ={none:0,planted_trees:1,guardrail_lights:2,expressway_pillars:3},qQ=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],JQ={imperial_moat:0,marunouchi_cbd:1,shibuya_neon:2,shinjuku_west:3,akiba_rail:4,bunkyo_hill:5,ueno_shitamachi:6,bay_warehouse:7},QQ={imperial_moat:"皇居・日比谷エリア",marunouchi_cbd:"丸の内・大手町ビジネス街",shibuya_neon:"渋谷・原宿繁華街",shinjuku_west:"西新宿高層ビル街",akiba_rail:"秋葉原・神田電気街",bunkyo_hill:"本郷・文京山の手台地",ueno_shitamachi:"上野・御徒町下町",bay_warehouse:"芝浦・東京湾岸埠頭"},$Z=.5,jQ={imperial_moat:["park_moat","courtyard"],marunouchi_cbd:["courtyard","tower_deck","station_plaza"],shibuya_neon:["dense_alley","station_plaza","parking_lot"],shinjuku_west:["tower_deck","parking_lot","courtyard"],akiba_rail:["dense_alley","rooftop_cluster","parking_lot"],bunkyo_hill:["courtyard","park_moat","rooftop_cluster"],ueno_shitamachi:["dense_alley","park_moat","rooftop_cluster"],bay_warehouse:["pier_warehouse","parking_lot","courtyard"]},tj={imperial_moat:[0,2],marunouchi_cbd:[6,8],shibuya_neon:[4,7],shinjuku_west:[7,8],akiba_rail:[3,6],bunkyo_hill:[2,5],ueno_shitamachi:[2,4],bay_warehouse:[2,5]},ej=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],nj=["pistol","smg","shotgun","dual_pistol","flamethrower","rocket","grenade","molotov"];function ij(e,t,n,i){return e>=0&&t>=0&&e<n&&t<i}function oj(e){return kr(e)}function wl(e,t,n){return Zu(e,t,n)}const Ks=[{id:"shibuya",name:"渋谷スクランブル・アリーナ",description:"密集商業ビルと交差点での乱戦向き（1〜6人）",width:96,height:96,seed:101,hasCircularTrain:!1},{id:"shinjuku",name:"新宿西口・歌舞伎町エリア",description:"高層ビル街とネオン路地裏の二面性（2〜6人）",width:112,height:112,seed:202,hasCircularTrain:!1},{id:"tokyo",name:"東京・皇居外苑エリア",description:"広い大通りとお濠を巡る高速チェイス（2〜6人）",width:128,height:96,seed:303,hasCircularTrain:!1},{id:"yamanote_full",name:"山手線 全域マップ",description:"環状列車が走るフルスケール都市（4〜6人/探索）",width:320,height:560,seed:404,hasCircularTrain:!0},{id:"test_layers",name:"テスト区画（坂・段差・3レイヤー検証）",description:"坂・段差・高架・幹線/生活道路・抜け道を凝縮した検証専用マップ",width:96,height:96,seed:505,hasCircularTrain:!0}];let bl=null;const ep=new Map;function ZZ(e){return ep.get(e)}function sj(e={}){return typeof fetch!="function"?Promise.resolve(Ks):(e.refresh&&(bl=null),bl||(bl=fetch("./maps/v4/index.json",{cache:"no-cache"}).then(async t=>{if(!t.ok)return Ks;const n=await t.json();if(Array.isArray(n)&&n.length>0){Ks.splice(0,Ks.length,...n),ep.clear();for(const i of n)typeof i.hash=="string"&&i.hash.length>0&&ep.set(i.id,i.hash)}return Ks}).catch(()=>Ks)),bl)}function rj(e,t,n){if(t.terrainCells.length===0)return;const i=Ei(t);for(const o of e.baseElevations.keys()){const s=o%e.width,r=Math.floor(o/e.width),a=i.evaluate((s+.5)*n,(r+.5)*n).z;e.baseElevations[o]=Math.max(0,Math.min(255,Math.round(a/$Z)))}}function KZ(e){let t=0,n=0;for(const[i,o]of e)t+=i,n+=o;return{cx:t/e.length,cy:n/e.length}}function aw(e,t,n,i){const o=Math.max(0,Math.floor(t.minX/n)),s=Math.max(0,Math.floor(t.minY/n)),r=Math.min(e.width-1,Math.floor(t.maxX/n)),a=Math.min(e.height-1,Math.floor(t.maxY/n));for(let c=s;c<=a;c++)for(let l=o;l<=r;l++)i(l,c)}function qZ(e,t,n){const i=Qe(t);aw(e,i,n,(o,s)=>{const r=o*n,a=r+n,c=s*n,l=c+n;wl(r,c,t)&&wl(a,c,t)&&wl(a,l,t)&&wl(r,l,t)&&jm(e,s*e.width+o)})}function JZ(e){if(e.footprintPolygon&&e.footprintPolygon.length>=3)return e.footprintPolygon;if(e.footprintShape==="rounded_barrel")return lm(e.x,e.y,e.w,e.d)}function QZ(e){const t=Tm(e.layers);return t.flatMap(({setback:n,zTop:i},o)=>{const s=Math.max(e.baseZ,i)+(o===t.length-1?e.roofHeight:0),{polygon:r,parts:a}=vT(e,n);return r?[{...Qe(r),topZ:s,polygon:r}]:a.map(c=>({minX:c.x-c.w*.5,maxX:c.x+c.w*.5,minY:c.y-c.d*.5,maxY:c.y+c.d*.5,topZ:s}))})}function qh(e,t,n,i,o=!1){const s=Math.max(0,Math.min(e.width-1,Math.floor(t/i))),a=Math.max(0,Math.min(e.height-1,Math.floor(n/i)))*e.width+s;if(o&&e.tiles[a]===Ue.RAIL){e.tiles[a]=Ue.BUILDING;return}jm(e,a)}const jZ=Math.SQRT1_2;function tK(e,t,n){const i=Co(t.nodes,t.edges);if(!i)return;const o=[...n2(t.edges,An(t.nodes,t.edges)).values()],s=(r,a)=>o.some(({pts:c,halfWidth:l})=>c.slice(1).some((u,f)=>{const[h,d]=[c[f],l+n*jZ];return Xi(r,a,h[0],h[1],u[0],u[1]).dist<d}));for(const r of e.tiles.keys()){const[a,c]=[r%e.width*n,Math.floor(r/e.width)*n];[0,n].every(u=>[0,n].every(f=>i.contains(a+u,c+f)))&&!s(a+n/2,c+n/2)&&eK(e,r)}}function eK(e,t){cw(e,t),e.tiles[t]=Ue.WATER}function cw(e,t){e.roadArrows[t]=0,e.stopLines[t]=0,e.crosswalks[t]=0,e.roadMask[t]=0}function aj(e,t,n){for(const[s,r]of e.tiles.entries())r===Ue.BUILDING&&(e.tiles[s]=Ue.PARK);const{buildings:i,waterPads:o}=xc(t,{includeVisualDetails:!1});for(const s of o)lw(e,s.x,s.y,s.w,s.d,n,Ue.WATER);tK(e,t,n),e.buildingBoxes=i.flatMap(s=>QZ(s));for(const s of i)nK(e,s,n)}function nK(e,t,n){const i=JZ(t);if(i){qZ(e,i,n);const{cx:s,cy:r}=KZ(i);qh(e,s,r,n);const a=Qe(i);qh(e,(a.minX+a.maxX)*.5,(a.minY+a.maxY)*.5,n);return}const o=t.kind==="station_complex";for(const s of t.collisionParts)lw(e,s.x,s.y,s.w,s.d,n,Ue.BUILDING),qh(e,s.x,s.y,n,o)}function iK(e,t,n){if(n===Ue.BUILDING){jm(e,t);return}(e.tiles[t]===Ue.SIDEWALK||e.tiles[t]===Ue.PARK)&&(e.tiles[t]=n)}function tS(e,t,n,i,o){const s=e*t;if(o)return s>=n&&s+t<=i;const r=s+t*.5;return r>=n&&r<=i}function lw(e,t,n,i,o,s,r){const a=t-i*.5,c=t+i*.5,l=n-o*.5,u=n+o*.5,f=r===Ue.BUILDING;aw(e,{minX:a,maxX:c,minY:l,maxY:u},s,(h,d)=>{tS(d,s,l,u,f)&&tS(h,s,a,c,f)&&iK(e,d*e.width+h,r)})}const oK=new Set([Ue.SIDEWALK,Ue.PARK,Ue.ROAD]);function jm(e,t){oK.has(e.tiles[t])&&(e.tiles[t]===Ue.ROAD&&cw(e,t),e.tiles[t]=Ue.BUILDING,e.heights[t]=Math.max(2,e.heights[t]))}function cj(e,t){if(typeof BroadcastChannel>"u")throw new Error("BroadcastChannel is not available in this environment");const n=new BroadcastChannel(e);return n.onmessage=i=>{const o=i.data;o?.type==="MAP_PREVIEW_UPDATE"&&o.project&&t({project:o.project,focusCx:o.focusCx??0,focusCy:o.focusCy??0,focusX:o.focusX,focusY:o.focusY})},()=>{n.close()}}const Dr="drafts",uw="current_project";function tg(e,t){return new Promise((n,i)=>{e.onsuccess=()=>{n(e.result)},e.onerror=()=>{i(e.error??new Error(t))}})}function fw(e){if(typeof indexedDB>"u")throw new Error("IndexedDB is not available in this environment");const t=indexedDB.open(e,1);return t.onupgradeneeded=()=>{const n=t.result;n.objectStoreNames.contains(Dr)||n.createObjectStore(Dr)},tg(t,"Failed to open IndexedDB")}async function lj(e,t="map-editor-drafts"){const n=await fw(t);try{const i=n.transaction(Dr,"readwrite").objectStore(Dr);await tg(i.put(structuredClone(e),uw),"Failed to save draft")}finally{n.close()}}async function uj(e="map-editor-drafts"){const t=await fw(e);try{const n=t.transaction(Dr,"readonly").objectStore(Dr);return await tg(n.get(uw),"Failed to load draft")??null}finally{t.close()}}function sK(e,t,n,i){return t.heightMode==="manual"||!n||e.precomputed?.objectZPrebaked?t.z:(i??Ei(e)).meshHeightAt(t.x,t.y)}function rK(e,t){const n=[],i=e.terrainCells.length>0;for(const o of fz(e)){if(!o.kind.startsWith("pickup"))continue;const s=sK(e,o,i,t);n.push({id:o.id,kind:o.kind,x:o.x,y:o.y,z:s})}return n}function hw(e){return e.terrainCells.length>0?Ei(e):void 0}function aK(e,t,n){const i=[],{chunksX:o,chunksY:s}=e.spec;for(let r=0;r<s;r++)for(let a=0;a<o;a++)n&&!n.has(`${a},${r}`)?i.push(new Float32Array(0)):i.push(X2(e,a,r,t));return i}function cK(e,t){const n=xc(e,{chunkKeysFilter:t});return dw(e,n,t)}async function lK(e,t,n,i){const o=hw(e);n.water??=jB(e),await i(),n.carriagewayMask??=uf(e,o),await i(),n.retainingWalls??=u2(e,o),await i();const s=E2(e,{chunkKeysFilter:t,cachedSurface:o,cachedDualWaterCells:n.water,cachedCarriagewayMask:n.carriagewayMask,skipGlobalWaterAndWalls:!0});let r=s.next();for(;!r.done;)await i(),r=s.next();const a=r.value;return a.retainingWalls=n.retainingWalls.slice(),dw(e,a,t,n)}function dw(e,t,n,i){const o=hw(e),s=aK(e,o,n),r=i?.geometry??i2(e.nodes,e.edges,e.terrainCells,e.spec.chunksX,o);i&&(i.geometry=r),t.retainingWalls.push(...r.retainingWalls);const a=rK(e,o);return{terrainVertices:s,roadVertices:r.layer1RoadVertices,sidewalkVertices:r.layer1SidewalkVertices,lineVertices:r.layer2LineVertices,decalVertices:r.layer3DecalVertices,markingVertices:r.layer3MarkingVertices,tintVertices:r.layer3TintVertices,tintColors:r.layer3TintColors,planterVertices:r.medianPlanterVertices,planterColors:r.medianPlanterColors,railSleeperVertices:r.railSleeperVertices,railTrackVertices:r.railTrackVertices,viaductPillarCapVertices:r.viaductPillarCapVertices,viaductStructureVertices:r.viaductStructureVertices,viaductDecks:r.viaductDecks,viaductPillars:r.viaductPillars,crosswalkDecals:r.layer3DecalPlacements,pickupMarkers:a,proceduralEnv:t}}const Ui=8,eS=20,nS=new TextEncoder,iS=new TextDecoder;function qs(e,t){return e<0?0:e>=t?Math.max(0,t-1):e}function os(e,t){return`${e}_${t}`}function uK(e,t,n){const i=new Map;for(let o=0;o<t;o++)for(let s=0;s<e;s++)i.set(os(s,o),{cx:s,cy:o,biome:n?.[`${s},${o}`],terrainCells:[],tileRoles:{},objects:[]});return i}function fK(e,t=Date.now()){const n=Math.max(1,e.spec.chunksX),i=Math.max(1,e.spec.chunksY),o=e.spec.id||e.id||"untitled",s=uK(n,i,e.chunkBiomes),r=n*Ui;for(let c=0;c<e.terrainCells.length;c++){const l=qs(Math.floor(c%r/Ui),n),u=qs(Math.floor(Math.floor(c/r)/Ui),i);s.get(os(l,u))?.terrainCells.push(e.terrainCells[c])}for(const[c,l]of Object.entries(e.tileRoles??{})){const[u,f]=c.split(","),h=qs(Math.floor(Number(u)/eS),n),d=qs(Math.floor(Number(f)/eS),i),p=s.get(os(h,d));p&&(p.tileRoles[c]=l)}for(const c of e.objects??[]){const l=qs(Math.floor(c.x/Le),n),u=qs(Math.floor(c.y/Le),i);s.get(os(l,u))?.objects.push(c)}return{meta:{version:"4.0",id:o,spec:{...e.spec,id:o},nodes:e.nodes,edges:e.edges,zoningAreas:e.zoningAreas,chunkBiomes:e.chunkBiomes,precomputed:e.precomputed,updatedAt:t},chunks:Array.from(s.values())}}function hK(e,t,n){for(const[i,o]of e.terrainCells.entries()){const s=i%Ui,r=Math.floor(i/Ui),a=e.cx*Ui+s,l=(e.cy*Ui+r)*n+a;l>=0&&l<t.length&&(t[l]=o)}}function dK(e,t){const n=Math.max(1,e.spec.chunksX),i=Math.max(1,e.spec.chunksY),o=n*Ui,s=o*i*Ui,r=t.some(f=>f.terrainCells.length>0),a=r?Array.from({length:s},()=>({z:0,slopeNorth:!0,slopeEast:!0,slopeSouth:!0,slopeWest:!0})):[],c={},l=[],u={...e.chunkBiomes??{}};for(const f of t)r&&hK(f,a,o),Object.assign(c,f.tileRoles),l.push(...f.objects),f.biome&&(u[`${f.cx},${f.cy}`]=f.biome);return{version:"3.0",id:e.id,spec:e.spec,nodes:e.nodes,edges:e.edges,zoningAreas:e.zoningAreas,terrainCells:a,objects:l,chunkBiomes:Object.keys(u).length>0?u:void 0,tileRoles:Object.keys(c).length>0?c:void 0,precomputed:e.precomputed}}function pK(e,t){const n=[{name:"meta.json",data:nS.encode(JSON.stringify(e))}];for(const i of t)n.push({name:`chunks/${os(i.cx,i.cy)}.json`,data:nS.encode(JSON.stringify(i))});return n}function mK(e){let t=null;const n=[];for(const i of e){const o=i.name.replace(/^\.\//,"");o==="meta.json"?t=JSON.parse(iS.decode(i.data)):o.startsWith("chunks/")&&o.endsWith(".json")&&n.push(JSON.parse(iS.decode(i.data)))}if(!t)throw new Error("Invalid v4 tar archive: meta.json is missing");return{meta:t,chunks:n}}var Be=Uint8Array,Pn=Uint16Array,eg=Int32Array,Af=new Be([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),wf=new Be([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),np=new Be([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),pw=function(e,t){for(var n=new Pn(31),i=0;i<31;++i)n[i]=t+=1<<e[i-1];for(var o=new eg(n[30]),i=1;i<30;++i)for(var s=n[i];s<n[i+1];++s)o[s]=s-n[i]<<5|i;return{b:n,r:o}},mw=pw(Af,2),gw=mw.b,ip=mw.r;gw[28]=258,ip[258]=28;var _w=pw(wf,0),gK=_w.b,oS=_w.r,op=new Pn(32768);for(var Ee=0;Ee<32768;++Ee){var eo=(Ee&43690)>>1|(Ee&21845)<<1;eo=(eo&52428)>>2|(eo&13107)<<2,eo=(eo&61680)>>4|(eo&3855)<<4,op[Ee]=((eo&65280)>>8|(eo&255)<<8)>>1}var Mi=(function(e,t,n){for(var i=e.length,o=0,s=new Pn(t);o<i;++o)e[o]&&++s[e[o]-1];var r=new Pn(t);for(o=1;o<t;++o)r[o]=r[o-1]+s[o-1]<<1;var a;if(n){a=new Pn(1<<t);var c=15-t;for(o=0;o<i;++o)if(e[o])for(var l=o<<4|e[o],u=t-e[o],f=r[e[o]-1]++<<u,h=f|(1<<u)-1;f<=h;++f)a[op[f]>>c]=l}else for(a=new Pn(i),o=0;o<i;++o)e[o]&&(a[o]=op[r[e[o]-1]++]>>15-e[o]);return a}),wo=new Be(288);for(var Ee=0;Ee<144;++Ee)wo[Ee]=8;for(var Ee=144;Ee<256;++Ee)wo[Ee]=9;for(var Ee=256;Ee<280;++Ee)wo[Ee]=7;for(var Ee=280;Ee<288;++Ee)wo[Ee]=8;var dc=new Be(32);for(var Ee=0;Ee<32;++Ee)dc[Ee]=5;var _K=Mi(wo,9,0),MK=Mi(wo,9,1),vK=Mi(dc,5,0),xK=Mi(dc,5,1),Jh=function(e){for(var t=e[0],n=1;n<e.length;++n)e[n]>t&&(t=e[n]);return t},ti=function(e,t,n){var i=t/8|0;return(e[i]|e[i+1]<<8)>>(t&7)&n},Qh=function(e,t){var n=t/8|0;return(e[n]|e[n+1]<<8|e[n+2]<<16)>>(t&7)},ng=function(e){return(e+7)/8|0},bf=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new Be(e.subarray(t,n))},SK=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],Bn=function(e,t,n){var i=new Error(t||SK[e]);if(i.code=e,Error.captureStackTrace&&Error.captureStackTrace(i,Bn),!n)throw i;return i},yK=function(e,t,n,i){var o=e.length,s=0;if(!o||t.f&&!t.l)return n||new Be(0);var r=!n,a=r||t.i!=2,c=t.i;r&&(n=new Be(o*3));var l=function(ue){var $t=n.length;if(ue>$t){var pe=new Be(Math.max($t*2,ue));pe.set(n),n=pe}},u=t.f||0,f=t.p||0,h=t.b||0,d=t.l,p=t.d,m=t.m,g=t.n,_=o*8;do{if(!d){u=ti(e,f,1);var M=ti(e,f+1,3);if(f+=3,M)if(M==1)d=MK,p=xK,m=9,g=5;else if(M==2){var A=ti(e,f,31)+257,w=ti(e,f+10,15)+4,C=A+ti(e,f+5,31)+1;f+=14;for(var y=new Be(C),S=new Be(19),I=0;I<w;++I)S[np[I]]=ti(e,f+I*3,7);f+=w*3;for(var F=Jh(S),U=(1<<F)-1,B=Mi(S,F,1),I=0;I<C;){var $=B[ti(e,f,U)];f+=$&15;var x=$>>4;if(x<16)y[I++]=x;else{var H=0,K=0;for(x==16?(K=3+ti(e,f,3),f+=2,H=y[I-1]):x==17?(K=3+ti(e,f,7),f+=3):x==18&&(K=11+ti(e,f,127),f+=7);K--;)y[I++]=H}}var G=y.subarray(0,A),et=y.subarray(A);m=Jh(G),g=Jh(et),d=Mi(G,m,1),p=Mi(et,g,1)}else Bn(1);else{var x=ng(f)+4,v=e[x-4]|e[x-3]<<8,b=x+v;if(b>o){c&&Bn(0);break}a&&l(h+v),n.set(e.subarray(x,b),h),t.b=h+=v,t.p=f=b*8,t.f=u;continue}if(f>_){c&&Bn(0);break}}a&&l(h+131072);for(var ct=(1<<m)-1,dt=(1<<g)-1,It=f;;It=f){var H=d[Qh(e,f)&ct],kt=H>>4;if(f+=H&15,f>_){c&&Bn(0);break}if(H||Bn(2),kt<256)n[h++]=kt;else if(kt==256){It=f,d=null;break}else{var X=kt-254;if(kt>264){var I=kt-257,q=Af[I];X=ti(e,f,(1<<q)-1)+gw[I],f+=q}var ht=p[Qh(e,f)&dt],ot=ht>>4;ht||Bn(3),f+=ht&15;var et=gK[ot];if(ot>3){var q=wf[ot];et+=Qh(e,f)&(1<<q)-1,f+=q}if(f>_){c&&Bn(0);break}a&&l(h+131072);var yt=h+X;if(h<et){var Lt=s-et,Ft=Math.min(et,yt);for(Lt+h<0&&Bn(3);h<Ft;++h)n[h]=i[Lt+h]}for(;h<yt;++h)n[h]=n[h-et]}}t.l=d,t.p=It,t.b=h,t.f=u,d&&(u=1,t.m=m,t.d=p,t.n=g)}while(!u);return h!=n.length&&r?bf(n,0,h):n.subarray(0,h)},Li=function(e,t,n){n<<=t&7;var i=t/8|0;e[i]|=n,e[i+1]|=n>>8},ma=function(e,t,n){n<<=t&7;var i=t/8|0;e[i]|=n,e[i+1]|=n>>8,e[i+2]|=n>>16},jh=function(e,t){for(var n=[],i=0;i<e.length;++i)e[i]&&n.push({s:i,f:e[i]});var o=n.length,s=n.slice();if(!o)return{t:vw,l:0};if(o==1){var r=new Be(n[0].s+1);return r[n[0].s]=1,{t:r,l:1}}n.sort(function(b,A){return b.f-A.f}),n.push({s:-1,f:25001});var a=n[0],c=n[1],l=0,u=1,f=2;for(n[0]={s:-1,f:a.f+c.f,l:a,r:c};u!=o-1;)a=n[n[l].f<n[f].f?l++:f++],c=n[l!=u&&n[l].f<n[f].f?l++:f++],n[u++]={s:-1,f:a.f+c.f,l:a,r:c};for(var h=s[0].s,i=1;i<o;++i)s[i].s>h&&(h=s[i].s);var d=new Pn(h+1),p=sp(n[u-1],d,0);if(p>t){var i=0,m=0,g=p-t,_=1<<g;for(s.sort(function(A,w){return d[w.s]-d[A.s]||A.f-w.f});i<o;++i){var M=s[i].s;if(d[M]>t)m+=_-(1<<p-d[M]),d[M]=t;else break}for(m>>=g;m>0;){var x=s[i].s;d[x]<t?m-=1<<t-d[x]++-1:++i}for(;i>=0&&m;--i){var v=s[i].s;d[v]==t&&(--d[v],++m)}p=t}return{t:new Be(d),l:p}},sp=function(e,t,n){return e.s==-1?Math.max(sp(e.l,t,n+1),sp(e.r,t,n+1)):t[e.s]=n},sS=function(e){for(var t=e.length;t&&!e[--t];);for(var n=new Pn(++t),i=0,o=e[0],s=1,r=function(c){n[i++]=c},a=1;a<=t;++a)if(e[a]==o&&a!=t)++s;else{if(!o&&s>2){for(;s>138;s-=138)r(32754);s>2&&(r(s>10?s-11<<5|28690:s-3<<5|12305),s=0)}else if(s>3){for(r(o),--s;s>6;s-=6)r(8304);s>2&&(r(s-3<<5|8208),s=0)}for(;s--;)r(o);s=1,o=e[a]}return{c:n.subarray(0,i),n:t}},ga=function(e,t){for(var n=0,i=0;i<t.length;++i)n+=e[i]*t[i];return n},Mw=function(e,t,n){var i=n.length,o=ng(t+2);e[o]=i&255,e[o+1]=i>>8,e[o+2]=e[o]^255,e[o+3]=e[o+1]^255;for(var s=0;s<i;++s)e[o+s+4]=n[s];return(o+4+i)*8},rS=function(e,t,n,i,o,s,r,a,c,l,u){Li(t,u++,n),++o[256];for(var f=jh(o,15),h=f.t,d=f.l,p=jh(s,15),m=p.t,g=p.l,_=sS(h),M=_.c,x=_.n,v=sS(m),b=v.c,A=v.n,w=new Pn(19),C=0;C<M.length;++C)++w[M[C]&31];for(var C=0;C<b.length;++C)++w[b[C]&31];for(var y=jh(w,7),S=y.t,I=y.l,F=19;F>4&&!S[np[F-1]];--F);var U=l+5<<3,B=ga(o,wo)+ga(s,dc)+r,$=ga(o,h)+ga(s,m)+r+14+3*F+ga(w,S)+2*w[16]+3*w[17]+7*w[18];if(c>=0&&U<=B&&U<=$)return Mw(t,u,e.subarray(c,c+l));var H,K,G,et;if(Li(t,u,1+($<B)),u+=2,$<B){H=Mi(h,d,0),K=h,G=Mi(m,g,0),et=m;var ct=Mi(S,I,0);Li(t,u,x-257),Li(t,u+5,A-1),Li(t,u+10,F-4),u+=14;for(var C=0;C<F;++C)Li(t,u+3*C,S[np[C]]);u+=3*F;for(var dt=[M,b],It=0;It<2;++It)for(var kt=dt[It],C=0;C<kt.length;++C){var X=kt[C]&31;Li(t,u,ct[X]),u+=S[X],X>15&&(Li(t,u,kt[C]>>5&127),u+=kt[C]>>12)}}else H=_K,K=wo,G=vK,et=dc;for(var C=0;C<a;++C){var q=i[C];if(q>255){var X=q>>18&31;ma(t,u,H[X+257]),u+=K[X+257],X>7&&(Li(t,u,q>>23&31),u+=Af[X]);var ht=q&31;ma(t,u,G[ht]),u+=et[ht],ht>3&&(ma(t,u,q>>5&8191),u+=wf[ht])}else ma(t,u,H[q]),u+=K[q]}return ma(t,u,H[256]),u+K[256]},EK=new eg([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),vw=new Be(0),TK=function(e,t,n,i,o,s){var r=s.z||e.length,a=new Be(i+r+5*(1+Math.ceil(r/7e3))+o),c=a.subarray(i,a.length-o),l=s.l,u=(s.r||0)&7;if(t){u&&(c[0]=s.r>>3);for(var f=EK[t-1],h=f>>13,d=f&8191,p=(1<<n)-1,m=s.p||new Pn(32768),g=s.h||new Pn(p+1),_=Math.ceil(n/3),M=2*_,x=function(D){return(e[D]^e[D+1]<<_^e[D+2]<<M)&p},v=new eg(25e3),b=new Pn(288),A=new Pn(32),w=0,C=0,y=s.i||0,S=0,I=s.w||0,F=0;y+2<r;++y){var U=x(y),B=y&32767,$=g[U];if(m[B]=$,g[U]=B,I<=y){var H=r-y;if((w>7e3||S>24576)&&(H>423||!l)){u=rS(e,c,0,v,b,A,C,S,F,y-F,u),S=w=C=0,F=y;for(var K=0;K<286;++K)b[K]=0;for(var K=0;K<30;++K)A[K]=0}var G=2,et=0,ct=d,dt=B-$&32767;if(H>2&&U==x(y-dt))for(var It=Math.min(h,H)-1,kt=Math.min(32767,y),X=Math.min(258,H);dt<=kt&&--ct&&B!=$;){if(e[y+G]==e[y+G-dt]){for(var q=0;q<X&&e[y+q]==e[y+q-dt];++q);if(q>G){if(G=q,et=dt,q>It)break;for(var ht=Math.min(dt,q-2),ot=0,K=0;K<ht;++K){var yt=y-dt+K&32767,Lt=m[yt],Ft=yt-Lt&32767;Ft>ot&&(ot=Ft,$=yt)}}}B=$,$=m[B],dt+=B-$&32767}if(et){v[S++]=268435456|ip[G]<<18|oS[et];var ue=ip[G]&31,$t=oS[et]&31;C+=Af[ue]+wf[$t],++b[257+ue],++A[$t],I=y+G,++w}else v[S++]=e[y],++b[e[y]]}}for(y=Math.max(y,I);y<r;++y)v[S++]=e[y],++b[e[y]];u=rS(e,c,l,v,b,A,C,S,F,y-F,u),l||(s.r=u&7|c[u/8|0]<<3,u-=7,s.h=g,s.p=m,s.i=y,s.w=I)}else{for(var y=s.w||0;y<r+l;y+=65535){var pe=y+65535;pe>=r&&(c[u/8|0]=l,pe=r),u=Mw(c,u+1,e.subarray(y,pe))}s.i=r}return bf(a,0,i+ng(u)+o)},AK=(function(){for(var e=new Int32Array(256),t=0;t<256;++t){for(var n=t,i=9;--i;)n=(n&1&&-306674912)^n>>>1;e[t]=n}return e})(),wK=function(){var e=-1;return{p:function(t){for(var n=e,i=0;i<t.length;++i)n=AK[n&255^t[i]]^n>>>8;e=n},d:function(){return~e}}},bK=function(e,t,n,i,o){if(!o&&(o={l:1},t.dictionary)){var s=t.dictionary.subarray(-32768),r=new Be(s.length+e.length);r.set(s),r.set(e,s.length),e=r,o.w=s.length}return TK(e,t.level==null?6:t.level,t.mem==null?o.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+t.mem,n,i,o)},rp=function(e,t,n){for(;n;++t)e[t]=n,n>>>=8},RK=function(e,t){var n=t.filename;if(e[0]=31,e[1]=139,e[2]=8,e[8]=t.level<2?4:t.level==9?2:0,e[9]=3,t.mtime!=0&&rp(e,4,Math.floor(new Date(t.mtime||Date.now())/1e3)),n){e[3]=8;for(var i=0;i<=n.length;++i)e[i+10]=n.charCodeAt(i)}},CK=function(e){(e[0]!=31||e[1]!=139||e[2]!=8)&&Bn(6,"invalid gzip data");var t=e[3],n=10;t&4&&(n+=(e[10]|e[11]<<8)+2);for(var i=(t>>3&1)+(t>>4&1);i>0;i-=!e[n++]);return n+(t&2)},IK=function(e){var t=e.length;return(e[t-4]|e[t-3]<<8|e[t-2]<<16|e[t-1]<<24)>>>0},LK=function(e){return 10+(e.filename?e.filename.length+1:0)};function PK(e,t){t||(t={});var n=wK(),i=e.length;n.p(e);var o=bK(e,t,LK(t),8),s=o.length;return RK(o,t),rp(o,s-8,n.d()),rp(o,s-4,i),o}function DK(e,t){var n=CK(e);return n+8>e.length&&Bn(6,"invalid gzip data"),yK(e.subarray(n,-8),{i:2},new Be(IK(e)),t)}var aS=typeof TextEncoder<"u"&&new TextEncoder,ap=typeof TextDecoder<"u"&&new TextDecoder,NK=0;try{ap.decode(vw,{stream:!0}),NK=1}catch{}var OK=function(e){for(var t="",n=0;;){var i=e[n++],o=(i>127)+(i>223)+(i>239);if(n+o>e.length)return{s:t,r:bf(e,n-1)};o?o==3?(i=((i&15)<<18|(e[n++]&63)<<12|(e[n++]&63)<<6|e[n++]&63)-65536,t+=String.fromCharCode(55296|i>>10,56320|i&1023)):o&1?t+=String.fromCharCode((i&31)<<6|e[n++]&63):t+=String.fromCharCode((i&15)<<12|(e[n++]&63)<<6|e[n++]&63):t+=String.fromCharCode(i)}};function fj(e,t){var n;if(aS)return aS.encode(e);for(var i=e.length,o=new Be(e.length+(e.length>>1)),s=0,r=function(l){o[s++]=l},n=0;n<i;++n){if(s+5>o.length){var a=new Be(s+8+(i-n<<1));a.set(o),o=a}var c=e.charCodeAt(n);c<128||t?r(c):c<2048?(r(192|c>>6),r(128|c&63)):c>55295&&c<57344?(c=65536+(c&1047552)|e.charCodeAt(++n)&1023,r(240|c>>18),r(128|c>>12&63),r(128|c>>6&63),r(128|c&63)):(r(224|c>>12),r(128|c>>6&63),r(128|c&63))}return bf(o,0,s)}function hj(e,t){var n;if(ap)return ap.decode(e);var i=OK(e),o=i.s,n=i.r;return n.length&&Bn(8),o}const vi=512,xw=new TextEncoder,UK=new TextDecoder;function Yl(e,t,n,i){const o=xw.encode(i),s=Math.min(o.length,n);e.set(o.subarray(0,s),t)}function _a(e,t,n,i){const o=i.toString(8).padStart(n-1,"0");Yl(e,t,n-1,o),e[t+n-1]=0}function td(e,t,n){const i=e.subarray(t,t+n),o=i.indexOf(0);return UK.decode(o<0?i:i.subarray(0,o))}function FK(e,t){const n=new Uint8Array(vi),i=xw.encode(e);if(i.length>100)throw new Error(`tar entry name exceeds 100 bytes: ${e}`);n.set(i,0),_a(n,100,8,420),_a(n,108,8,0),_a(n,116,8,0),_a(n,124,12,t),_a(n,136,12,0),n.fill(32,148,156),n[156]=48,Yl(n,257,6,"ustar\0"),Yl(n,263,2,"00");const s=n.reduce((r,a)=>r+a,0).toString(8).padStart(6,"0");return Yl(n,148,6,s),n[154]=0,n[155]=32,n}function cp(e){return Math.ceil(e/vi)*vi}function BK(e){let t=vi*2;for(const o of e)t+=vi+cp(o.data.byteLength);const n=new Uint8Array(t);let i=0;for(const o of e){const s=FK(o.name,o.data.byteLength);n.set(s,i),i+=vi,n.set(o.data,i),i+=cp(o.data.byteLength)}return n}function kK(e,t){return e.subarray(t,t+vi).every(n=>n===0)}function HK(e,t){const n=td(e,t,100),i=td(e,t+345,155),o=td(e,t+124,12).trim(),s=e[t+156];return{name:i?`${i}/${n}`:n,size:Number.parseInt(o||"0",8),isFile:s===48||s===0}}function zK(e){const t=[];let n=0;for(const i of Xn(0,e.byteLength-vi,vi)){if(i!==n)continue;if(kK(e,i))break;const{name:o,size:s,isFile:r}=HK(e,i),a=i+vi,c=a+s;if(c>e.byteLength)throw new Error(`Unexpected EOF while reading tar entry "${o}"`);r&&t.push({name:o,data:e.slice(a,c)}),n=a+cp(s)}return t}function GK(e,t){const n=pK(e,t),i=BK(n);return PK(i,{level:6})}function WK(e){return e.byteLength>=2&&e[0]===31&&e[1]===139}function VK(e){return e.byteLength<512?!1:e[257]===117&&e[258]===115&&e[259]===116&&e[260]===97&&e[261]===114}function XK(e){let t;if(WK(e))t=DK(e);else if(VK(e))t=e;else throw new Error(`Invalid v4 map archive format (expected gzip or tar, got ${e.byteLength} bytes)`);const n=zK(t);return mK(n)}const cS=new TextEncoder,YK=new TextDecoder,ed=16;function lS(e){return e.endsWith("/")?e:`${e}/`}class $K{files=new Map;async readFile(t){const n=this.files.get(t);return n?new Uint8Array(n):null}async writeFile(t,n){this.files.set(t,new Uint8Array(n))}async listSubDirs(t){const n=lS(t),o=[...this.files.keys()].filter(s=>s.startsWith(n)).map(s=>s.slice(n.length).split("/")).filter(s=>s.length>1);return[...new Set(o.map(([s])=>s))].sort()}async deleteDir(t){const n=lS(t);for(const i of[...this.files.keys()].filter(o=>o.startsWith(n)))this.files.delete(i)}}function Sw(){return globalThis.navigator?.storage}class ZK{rootPromise=null;getRoot(){return this.rootPromise??=Sw()?.getDirectory?.()??null,this.rootPromise??Promise.reject(new Error("OPFS is not supported in this environment"))}async resolveDir(t,n){let i=await this.getRoot();for(const o of t)try{i=await i.getDirectoryHandle(o,{create:n})}catch{return null}return i}async readFile(t){const n=t.split("/").filter(Boolean),i=n.pop();if(!i)return null;const o=await this.resolveDir(n,!1);if(!o)return null;try{const r=await(await o.getFileHandle(i,{create:!1})).getFile();return new Uint8Array(await r.arrayBuffer())}catch{return null}}async writeFile(t,n){const i=t.split("/").filter(Boolean),o=i.pop();if(!o)throw new Error(`Invalid OPFS file path: ${t}`);const s=await this.resolveDir(i,!0);if(!s)throw new Error(`Failed to resolve OPFS directory for ${t}`);const a=await(await s.getFileHandle(o,{create:!0})).createWritable();await a.write(n),await a.close()}async listSubDirs(t){const n=t.split("/").filter(Boolean),i=await this.resolveDir(n,!1);if(!i)return[];const o=[];for await(const s of i.values())s.kind==="directory"&&o.push(s.name);return o.sort()}async deleteDir(t){const n=t.split("/").filter(Boolean),i=n.pop();if(!i)return;const o=await this.resolveDir(n,!1);if(o)try{await o.removeEntry(i,{recursive:!0})}catch{}}}const KK=new $K,qK=new ZK;function Rf(){return Sw()?.getDirectory?qK:KK}function yw(e){return e==="custom"?"maps_custom":"maps_cache"}function Cf(e,t){return`${yw(t)}/${e}`}async function Ew(e,t,n,i,o){const s=Rf(),r=Cf(e,i);await s.writeFile(`${r}/meta.json`,cS.encode(JSON.stringify(t)));const a=Array.from({length:Math.ceil(n.length/ed)},(l,u)=>n.slice(u*ed,(u+1)*ed));let c=0;for(const l of a)await Promise.all(l.map(u=>s.writeFile(`${r}/chunks/${os(u.cx,u.cy)}.json`,cS.encode(JSON.stringify(u))))),c+=l.length,o?.(c,n.length);return t}async function JK(e,t,n="cache",i,o){const{meta:s,chunks:r}=XK(t),a=s.hash??o,c={...s,...a?{hash:a}:{},id:e,spec:{...s.spec,id:e}};return Ew(e,c,r,n,i)}async function dj(e,t="custom"){const{meta:n,chunks:i}=fK(e);return Ew(n.id,n,i,t)}async function Tw(e){const t=await Rf().readFile(e);return t?JSON.parse(YK.decode(t)):null}async function bc(e,t="cache"){return Tw(`${Cf(e,t)}/meta.json`)}async function QK(e,t,n,i="cache"){return Tw(`${Cf(e,i)}/chunks/${os(t,n)}.json`)}async function jK(e,t,n,i){return(await Promise.all(n.flatMap(s=>t.map(r=>QK(e,r,s,i))))).filter(s=>s!==null)}function Aw(e,t,n){const[i,o]=[t.spec.chunksX,t.spec.chunksY].map(s=>Array.from({length:s},(r,a)=>a));return jK(e,i,o,n)}async function ig(e,t="custom"){const n=await bc(e,t);if(!n)return null;const i=await Aw(e,n,t);return dK(n,i)}async function pj(e,t){const n=["custom","cache"];for(const i of n){const o=await bc(e,i);if(!o)continue;const s=await Aw(e,o,i);return GK(o,s)}return null}async function mj(e="custom"){const n=await Rf().listSubDirs(yw(e)),i=await Promise.all(n.map(s=>bc(s,e))),o=[];for(const s of i)s&&o.push({id:s.id,name:s.spec.name,description:s.spec.description,chunksX:s.spec.chunksX,chunksY:s.spec.chunksY,seed:s.spec.seed,hasCircularTrain:!!s.spec.hasCircularTrain,updatedAt:s.updatedAt??0,scope:e});return o.sort((s,r)=>r.updatedAt-s.updatedAt)}async function gj(e,t="custom"){await Rf().deleteDir(Cf(e,t))}async function _j(e,t="custom"){return await bc(e,t)!==null}const Wi=new Map,ms=new Map;class tq extends Error{status=404;mapId;constructor(t){super(`Map "${t}" was not found (404)`),this.name="MapNotFoundError",this.mapId=t}}function Mj(e){return ms.get(e)?.scope??"cache"}function eq(e){e?(Wi.delete(e),ms.delete(e)):(Wi.clear(),ms.clear())}function vj(e,t){Wi.set(e,t)}function xj(e){const t=Wi.get(e);if(t)return t;const n=globalThis.__v3TestMapLoader;if(n){const i=n(e);if(i)return Wi.set(e,i),i}}async function nq(e,t){const n=await bc(e,"cache");if(t&&n?.hash!==t)return null;const i=await ig(e,"cache");return i?(ms.set(e,{scope:"cache",hash:n?.hash}),Wi.set(e,i),i):null}async function iq(e,t,n){const i=await ig(e,"custom");return i?(ms.set(e,{scope:"custom"}),Wi.set(e,i),i):t?null:nq(e,n)}function oq(e,t){const n=ms.get(e);if(n?.scope==="custom"||!t||n?.hash===t)return Wi.get(e);eq(e)}async function sq(e,t,n){if(typeof fetch>"u")throw new Error(`loadV4MapProject: fetch is unavailable for ${e}`);const i=n?`./maps/v4/${e}.tar.gz?v=${encodeURIComponent(n)}`:`./maps/v4/${e}.tar.gz`,o=await fetch(i);if(o.status===404||o.headers?.get("content-type")?.includes("text/html")){const s=t?await t(e):null;if(!s)throw new tq(e);return s}if(!o.ok)throw new Error(`Failed to load v4 map ${e}: HTTP ${o.status}`);return new Uint8Array(await o.arrayBuffer())}async function rq(e,t={}){const n=t.expectedHash??ZZ(e);if(!t.forceReload){const a=oq(e,n);if(a)return t.onProgress?.("マップデータをキャッシュから準備しました",100),a}t.onProgress?.("OPFS のマップデータを確認しています...",10);const i=await iq(e,!!t.forceReload,n);if(i)return t.onProgress?.("OPFS からマップデータを読み込みました",100),i;t.onProgress?.("マップデータをダウンロードしています...",20);const o=await sq(e,t.onNotFound,n);t.onProgress?.("マップデータを OPFS へ展開しています...",40);const s=await JK(e,o,"cache",(a,c)=>{const l=40+Math.round(a/Math.max(1,c)*45);t.onProgress?.(`マップデータを OPFS へ展開しています... (${a}/${c} チャンク)`,l)},n);ms.set(e,{scope:"cache",hash:s.hash}),t.onProgress?.("OPFS からマップデータを読み込んでいます...",90);const r=await ig(e,"cache");if(!r)throw new Error(`Failed to load extracted v4 map ${e} from OPFS`);return Wi.set(e,r),t.onProgress?.("マップデータの読み込みが完了しました",100),r}async function Sj(e,t){return rq(e,t)}const aq=40,cq=10;function uS(e,t){const n=new Ms(1.5,1.5,1.5),i=new Je({color:2278750});for(const o of t){const s=new Ct(n,i);s.name="pickupMarker",s.position.set(o.x,o.z+1,o.y),e.add(s)}}function lq(e,t,n,i){if(!i){uS(e,n);return}const o=new Map;for(const s of n)Tf(o,s);for(const[s,r]of o){if(!i.has(s))continue;const[a,c]=s.split(",").map(Number);uS(ui(t,e,a,c).group,r)}}function uq(e,t,n){if(!t.streetLights)return[];const i=t.preview?.cache;return i?(i.streetLights??=wv(e,n),i.streetLights):wv(e,n)}function fq(e,t,n){const i=t.preview?.cache;return i?(i.busStops??=H1(e,n),i.busStops):H1(e,n)}function hq(e,t,n,i){if(!t.parkTrees)return[];const o=t.preview?.cache.streetTrees;if(o)return o;const s=i.map(c=>({x:c.poleX,y:c.poleY})),r=e.terrainCells.length>0?ds(e):void 0,a=b6(e,n,s,r);return t.preview&&(t.preview.cache.streetTrees=a),a}function dq(e,t,n){const i=Y2(e,aq,cq),o=gy(e),s=wz(t,i,n,o);return e.terrainCells.length>0&&s.push(...Pz(t,ds(e),n,o)),s}async function pq(e,t,n={}){e.clear();const i={sliceStart:performance.now()},o=new Map,s=n.preview?.signal,r=async _=>{await uc(i,_),s?.throwIfAborted()},a=n.preview?await lK(t,n.chunkKeysFilter,n.preview.cache,()=>r(6)):cK(t,n.chunkKeysFilter);await r(),p$(e,a.terrainVertices,t.spec.chunksX,o),await r();const c=Y$(t);j$(e,a,o,c,n),await r();const l=uq(t,n,c),u=fq(t,n,c),f=hq(t,n,c,u),h=$$(e,a,c,n.chunkKeysFilter,n.preview?.cache.roadCache);await r();const d=n.preview&&t.terrainCells.length>0&&(n.streetDressing||n.nightLights)?tT(a.proceduralEnv.buildings,ds(t),c):void 0,p=R$(t,n,c,l,d,u),m=await b$(e,a.proceduralEnv,c,h,o,i,{...p,streetTrees:f});zZ(e,t,a.proceduralEnv.buildings,c,n,l,o,d),n.crowRoosts&&(e.userData.crowRoostCandidates=dq(t,a.proceduralEnv.buildings,c),t.terrainCells.length>0&&(e.userData.crowPerchAt=bz(c,ds(t)))),HZ(e,t,c,o,n),n.skipWorldBorder||YZ(e,t);const g=new Map;gq(e,o,n.chunkKeysFilter,n.enableStreamCache?g:void 0),n.includePickupMarkers&&lq(e,o,a.pickupMarkers,n.chunkKeysFilter),n.enableStreamCache&&(e.userData.v3StreamCache={surface:p?.surface,carriagewayMask:uf(t,p?.surface),terrainMaterial:UA(),groundAt:c,shadowField:h,assets:m,streetDressing:p?.streetDressing,tactile:p?.tactile,streetLights:l,busStops:u,streetTrees:f,standbyRoadObjects:g}),e.userData.v3ChunkEntries=Array.from(o.values())}function mq(e,t){if(!t)return;const n=`${e.cx},${e.cy}`,i=[];for(const o of[...e.group.children])o.userData.v3TerrainOrEnv!==!0&&(e.group.remove(o),i.push(o));i.length>0&&t.set(n,i)}function gq(e,t,n,i){if(n)for(const[o,s]of t)n.has(o)||(e.remove(s.group),ww(s,i),t.delete(o))}function _q(e){e.traverse(t=>{const n=t;n.geometry?.dispose(),n.isInstancedMesh&&n.dispose?.()})}function ww(e,t){_q(e.group),mq(e,t)}const lp=3;async function Mq(e,t,n,i,o,s){const[r,a]=i.split(","),c=Number(r),l=Number(a),u=ui(o,e,c,l);if(n.terrainCells.length>0){const d=X2(n,c,l,t.surface);FA(e,d,t.terrainMaterial,c,l,o)}await uc(s,lp);const f=xc(n,{chunkKeysFilter:new Set([i]),cachedSurface:t.surface,cachedCarriagewayMask:t.carriagewayMask,skipGlobalWaterAndWalls:!0});await uc(s,lp);const h=BA(f,t.streetDressing,t.tactile,t.streetLights,t.busStops,t.streetTrees).get(i);h&&kA(h,t.assets,u);for(const d of u.group.children)d.userData.v3TerrainOrEnv=!0;for(const d of t.standbyRoadObjects.get(i)??[])u.group.add(d);return t.standbyRoadObjects.delete(i),u}async function vq(e,t,n,i){const o=e.userData.v3ChunkEntries??[],s=new Set(o.map(l=>`${l.cx},${l.cy}`)),r=new Map,a={sliceStart:performance.now()},c=[];for(const l of i){if(s.has(l))continue;const u=await Mq(e,t,n,l,r,a);o.push(u),c.push(u),await uc(a,lp)}return e.userData.v3ChunkEntries=o,c}async function yj(e,t,n,i={}){if(n.size===0)return[];const o=e.userData.v3StreamCache;if(o)return vq(e,o,t,n);const s=new gi;await pq(s,t,{...i,chunkKeysFilter:n,skipWorldBorder:!0});const r=s.userData.v3ChunkEntries??[],a=e.userData.v3ChunkEntries??[],c=new Set(a.map(u=>`${u.cx},${u.cy}`)),l=[];for(const u of r){const f=`${u.cx},${u.cy}`;if(c.has(f)){ww(u);continue}e.add(u.group),a.push(u),l.push(u)}return e.userData.v3ChunkEntries=a,l}function Rl(e,t,n){let i=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967296}function fS(e){return e*e*(3-2*e)}function hS(e,t,n,i,o){const s=i/n,r=Math.floor(e/n),a=Math.floor(t/n),c=fS(e/n-r),l=fS(t/n-a),u=(r+1)%s,f=(a+1)%s,h=Rl(r%s,a%s,o),d=Rl(u,a%s,o),p=Rl(r%s,f,o),m=Rl(u,f,o);return(h+(d-h)*c)*(1-l)+(p+(m-p)*c)*l}const _o=256,dr=640,xq={x:2.4,y:-1.8},og=.25,bw=.52,Rw=.62,sg=.65,rg=.35,Sq=48,dS=.5,pS=.35,yq=.9,Eq=.63,Tq=.38,Aq=.62,wq=16,bq=8;let nd=null;function Cw(){if(nd)return nd;const e=_o,t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let i=0;i<e;i++){const o=(n*e+i)*4;t[o]=Math.round(hS(i,n,wq,_o,11)*255),t[o+1]=Math.round(hS(i,n,bq,_o,29)*255),t[o+3]=255}return nd=t,t}function Cl(e,t,n){const i=_o,o=(t%i+i)%i,r=((n%i+i)%i*i+o)*4;return(e[r]*sg+e[r+1]*rg)/255}function Rq(e,t){const n=Cw(),i=e*_o-.5,o=t*_o-.5,s=Math.floor(i),r=Math.floor(o),a=i-s,c=o-r,l=Cl(n,s,r),u=Cl(n,s+1,r),f=Cl(n,s,r+1),h=Cl(n,s+1,r+1);return(l+(u-l)*a)*(1-c)+(f+(h-f)*a)*c}function Ou(e,t){return(xq[t]*e%dr+dr)%dr}function Cq(e,t,n){const i=Rq((e-Ou(n,"x"))/dr,(t-Ou(n,"y"))/dr);return yn(bw,Rw,i)}function Ej(e,t,n,i){return i<=0?1:1-og*i*Cq(e,t,n)}function mS(e,t){return t==="x"?pS*Math.sin(e*yq):pS*Math.cos(e*Eq)}let id=null,gS=null;function Iq(){if(id)return id;const e=new vs(Cw(),_o,_o,an);return e.wrapS=si,e.wrapT=si,e.magFilter=we,e.minFilter=we,e.generateMipmaps=!1,e.colorSpace=Di,e.needsUpdate=!0,id=e,e}function Tj(){return gS??={uWlNoise:{value:Iq()},uCloudOffset:{value:new Et},uCloudDepth:{value:og},uDappleSway:{value:new Et}},gS}function Aj(e,t,n){e.uCloudOffset.value.set(Ou(t,"x"),Ou(t,"y")),e.uCloudDepth.value=og*n,e.uDappleSway.value.set(mS(t,"x"),mS(t,"y"))}const pr="#include <common>",Uu="#include <project_vertex>";function Iw(e,t){const n=`varying vec2 ${t};
`,i=`${Uu}
vec4 ${t}World = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
${t}World = instanceMatrix * ${t}World;
#endif
${t} = (modelMatrix * ${t}World).xz;
`;return(e.includes(pr)?e.replace(pr,`${pr}
${n}`):n+e).replace(Uu,i)}function Lw(e,t){return e.includes(pr)?e.replace(pr,`${pr}
${t}`):t+e}const Lq=`uniform sampler2D uWlNoise;
uniform vec2 uCloudOffset;
uniform float uCloudDepth;
varying vec2 vCloudXZ;
`,Pq=`#include <lights_fragment_end>
{
  vec4 cloudTex = texture2D(uWlNoise, (vCloudXZ - uCloudOffset) / ${sn(dr)});
  float cloudN = cloudTex.r * ${sn(sg)} + cloudTex.g * ${sn(rg)};
  reflectedLight.directDiffuse *= 1.0 - uCloudDepth * smoothstep(${sn(bw)}, ${sn(Rw)}, cloudN);
}
`,Dq=`uniform sampler2D uWlNoise;
uniform vec2 uDappleSway;
varying vec2 vDappleXZ;
`,Nq=`{
  vec4 dappleTex = texture2D(uWlNoise, (vDappleXZ + uDappleSway) / ${sn(Sq)});
  float dappleN = dappleTex.r * ${sn(sg)} + dappleTex.g * ${sn(rg)};
  diffuseColor.a *= ${sn(dS)} + ${sn(1-dS)} * smoothstep(${sn(Tq)}, ${sn(Aq)}, dappleN);
}
#include <opaque_fragment>
`;function Oq(e){const t=e;return!!(t.isMeshLambertMaterial||t.isMeshPhongMaterial||t.isMeshStandardMaterial)}function Uq(e,t){Oq(e)&&Zn(e,"cloudShadowAttached","cloud-shadow",n=>{!n.fragmentShader.includes("#include <lights_fragment_end>")||!n.vertexShader.includes(Uu)||(Object.assign(n.uniforms,{uWlNoise:t.uWlNoise,uCloudOffset:t.uCloudOffset,uCloudDepth:t.uCloudDepth}),n.vertexShader=Iw(n.vertexShader,"vCloudXZ"),n.fragmentShader=Lw(n.fragmentShader,Lq).replace("#include <lights_fragment_end>",Pq))})}function Fq(e,t){Zn(e,"dappledLightAttached","dappled-light",n=>{!n.fragmentShader.includes("#include <opaque_fragment>")||!n.vertexShader.includes(Uu)||(Object.assign(n.uniforms,{uWlNoise:t.uWlNoise,uDappleSway:t.uDappleSway}),n.vertexShader=Iw(n.vertexShader,"vDappleXZ"),n.fragmentShader=Lw(n.fragmentShader,Dq).replace("#include <opaque_fragment>",Nq))})}function wj(e,t,n){n.cloudShadows&&e.traverse(i=>{const o=i;if(!o.isMesh)return;const s=Array.isArray(o.material)?o.material:[o.material];for(const r of s)Uq(r,t)}),n.dappledLight&&Fq(TA(),t)}class Bq extends sy{constructor(){super();const t=new Ms;t.deleteAttribute("uv");const n=new v_({side:dn}),i=new v_,o=new pP(16777215,900,28,2);o.position.set(.418,16.199,.3),this.add(o);const s=new Ct(t,n);s.position.set(-.757,13.219,.717),s.scale.set(31.713,28.305,28.591),this.add(s);const r=new Ct(t,i);r.position.set(-10.906,2.009,1.846),r.rotation.set(0,-.195,0),r.scale.set(2.328,7.905,4.651),this.add(r);const a=new Ct(t,i);a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),this.add(a);const c=new Ct(t,i);c.position.set(6.167,.857,7.803),c.rotation.set(0,.561,0),c.scale.set(3.927,6.285,3.687),this.add(c);const l=new Ct(t,i);l.position.set(-2.017,.018,6.124),l.rotation.set(0,.333,0),l.scale.set(2.002,4.566,2.064),this.add(l);const u=new Ct(t,i);u.position.set(2.291,-.756,-2.621),u.rotation.set(0,-.286,0),u.scale.set(1.546,1.552,1.496),this.add(u);const f=new Ct(t,i);f.position.set(-2.193,-.369,-5.547),f.rotation.set(0,.516,0),f.scale.set(3.875,3.487,2.986),this.add(f);const h=new Ct(t,Js(50));h.position.set(-16.116,14.37,8.208),h.scale.set(.1,2.428,2.739),this.add(h);const d=new Ct(t,Js(50));d.position.set(-16.109,18.021,-8.207),d.scale.set(.1,2.425,2.751),this.add(d);const p=new Ct(t,Js(17));p.position.set(14.904,12.198,-1.832),p.scale.set(.15,4.265,6.331),this.add(p);const m=new Ct(t,Js(43));m.position.set(-.462,8.89,14.52),m.scale.set(4.38,5.441,.088),this.add(m);const g=new Ct(t,Js(20));g.position.set(3.235,11.486,-12.541),g.scale.set(2.5,2,.1),this.add(g);const _=new Ct(t,Js(100));_.position.set(0,20,0),_.scale.set(1,.1,1),this.add(_)}dispose(){const t=new Set;this.traverse(n=>{n.isMesh&&(t.add(n.geometry),t.add(n.material))});for(const n of t)n.dispose()}}function Js(e){const t=new Je;return t.color.setScalar(e),t}const Pw={TERRAIN:{yOffset:0,renderOrder:1},DECAL:{yOffset:.04,renderOrder:2},SHADOW:{yOffset:.08,renderOrder:3},VEHICLE:{yOffset:.12,renderOrder:4},PED:{yOffset:.16,renderOrder:5},VFX:{yOffset:.25,renderOrder:8}},kq={noon:{mode:"noon",skyHex:8900331,fogHex:14477554,fogNear:110,fogFar:460,ambientHex:14870768,groundHex:6051924,ambientIntensity:.88,sunHex:16776693,sunIntensity:2.3,environmentIntensity:1,shadowTintRgb:[.76,.82,.94],enableHeadlights:!1,hazeNearRatio:.3,hazeFarRatio:4,aviationLightRadius:1,aviationLightIntensity:1},dusk:{mode:"dusk",skyHex:2500925,fogHex:3486276,fogNear:120,fogFar:480,ambientHex:9347268,groundHex:3681318,ambientIntensity:.46,sunHex:16747563,sunIntensity:1.75,environmentIntensity:.55,shadowTintRgb:[.46,.5,.72],enableHeadlights:!0,hazeNearRatio:.4,hazeFarRatio:6,aviationLightRadius:1,aviationLightIntensity:1},night:{mode:"night",skyHex:725536,fogHex:1449779,fogNear:130,fogFar:520,ambientHex:9675189,groundHex:2370100,ambientIntensity:.44,sunHex:8364236,sunIntensity:.44,environmentIntensity:.44,shadowTintRgb:[.42,.48,.62],enableHeadlights:!0,hazeNearRatio:.5,hazeFarRatio:8,aviationLightRadius:1,aviationLightIntensity:1}};function Fu(e){return kq[e]}const Hq=["fogNear","fogFar","ambientIntensity","sunIntensity","environmentIntensity","hazeNearRatio","hazeFarRatio","aviationLightRadius","aviationLightIntensity"],zq=["skyHex","fogHex","ambientHex","groundHex","sunHex"];function Gq(e,t,n,i){for(const s of Hq)i[s]=e[s]+(t[s]-e[s])*n;for(const s of zq)i[s]=pc(e[s],t[s],n);for(let s=0;s<3;s++)i.shadowTintRgb[s]=e.shadowTintRgb[s]+(t.shadowTintRgb[s]-e.shadowTintRgb[s])*n;const o=n<.5?e:t;return i.mode=o.mode,i.enableHeadlights=o.enableHeadlights,i}function Wq(e,t,n,i){if(!e||!e.isFog)return;const o=e;if(!i){o.near=t.fogNear,o.far=t.fogFar;return}const s=Math.max(1,n);o.near=s*t.hazeNearRatio,o.far=s*t.hazeFarRatio}const _S=1.1,bj=.35;function Rj(e,t,n,i,o,s){return{x:e,y:s+Pw.SHADOW.yOffset,z:t,rotationY:-n,scaleX:i*_S,scaleZ:o*_S}}function Vq(e,t,n,i,o){let s=0;for(let r=1;r<=4;r++){const a=Math.round(t+i*r),c=Math.round(n+o*r);if(a<0||c<0||a>=e.width||c>=e.height)break;const l=c*e.width+a;if(e.tiles[l]!==Ue.BUILDING)continue;const u=e.baseElevations?e.baseElevations[l]:0;if(e.heights[l]+u*.5>=r*1.5){const h=Math.max(1,4-r);s=Math.max(s,h)}}return s}function Cj(e,t={x:1,y:1}){const n=new Uint8Array(e.width*e.height),i=Math.hypot(t.x,t.y)||1,o=-t.x/i,s=-t.y/i;for(let r=0;r<e.height;r++)for(let a=0;a<e.width;a++){const c=r*e.width+a;n[c]=e.tiles[c]===Ue.BUILDING?0:Vq(e,a,r,o,s)}return n}function Ij(e,t,n,i=0,o=Ve,s=Dn){const r=Math.max(0,n-i),c=.28+s*r;return{x:e+o.x*c,y:t+o.y*c,groundY:i+Pw.SHADOW.yOffset}}function Lj(e,t,n,i,o){const s=Math.hypot(i-t,o-n);if(s<.1)return!1;const r=e.tileSize*.4,a=Math.ceil(s/r);for(let c=1;c<a;c++){const l=c/a,u=t+(i-t)*l,f=n+(o-n)*l,h=Math.floor(u/e.tileSize),d=Math.floor(f/e.tileSize);if(h<0||d<0||h>=e.width||d>=e.height||e.tiles[d*e.width+h]===Ue.BUILDING)return!0}return!1}const Xq=1.15,Yq=100;function $q(e){e.toneMapping=PS,e.toneMappingExposure=Xq}function Zq(e){try{const t=new Yd(e),n=new Bq,i=t.fromScene(n,.04);return n.dispose(),t.dispose(),i}catch{return null}}function Pj(e,t,n,i){const o=Fu(n);$q(e),t.background=new Y(o.skyHex),t.fog=new qa(o.fogHex,o.fogNear,o.fogFar),t.environmentIntensity=o.environmentIntensity;const s=Zq(e);s&&(t.environment=s.texture);const r=new hP(o.ambientHex,o.groundHex,o.ambientIntensity),a=new gP(o.sunHex,o.sunIntensity),c=s8(Yq);a.position.set(c.x,c.y,c.z),t.add(r,a);const l={hemi:r,sun:a,envRenderTarget:s,palette:o,updateHaze(u){Wq(t.fog,l.palette,u,i)}};return l}const Kq=["windowSpill","shopFront","ambient","exposure","fog"],qq=2,Dw=Object.freeze({windowSpill:1,shopFront:1,ambient:1,exposure:1,fog:1});function Dj(e){const t=typeof e=="object"&&e!==null?e:{},n={...Dw};for(const i of Kq){const o=t[i];typeof o=="number"&&Number.isFinite(o)&&(n[i]=Math.min(qq,Math.max(0,o)))}return n}const Jq={noon:0,dusk:.4,night:1};function Qq(e){return ju(e,Jq)}const jq=10467046,tJ=.35,eJ=.5;function nJ(e,t,n,i,o){const s=n*i;return o.intensity=t+tJ*s,o.hex=pc(e,jq,Math.min(1,eJ*s)),o}const iJ=.35,oJ=.25;function sJ(e,t,n){const i=e*t;return n.exposure=1+iJ*i,n.gamma=1/(1+oJ*i),n}const rJ=2899824,aJ=.6;function cJ(e,t,n){return pc(e,rJ,Math.min(1,aJ*t*n))}const lJ=256,uJ={noon:1,dusk:0,night:0},fJ=100;function Nj(){const e=Fu("noon");return{blend:{a:"noon",b:"noon",t:0},palette:{...e,shadowTintRgb:[...e.shadowTintRgb]},sun:{...Qo},key:"",cloudStrength:1,nightStrength:0,markingBrightness:1,hours:null,dominant:"noon",tuning:{...Dw},nightTuneWeight:0,tone:{exposure:1,gamma:1}}}function Oj(e,t){t.hours=e,e===null?Object.assign(t.sun,Qo):J9(e,t.sun);const n=pD(e??Cy.noon,t.blend),i=`${n.a}>${n.b}:${Math.round(n.t*lJ)}`;return i===t.key?!1:(t.key=i,Gq(Fu(n.a),Fu(n.b),n.t,t.palette),t.cloudStrength=ju(n,uJ),t.nightStrength=aG(n),t.markingBrightness=lG(n),t.dominant=mD(n),t.nightTuneWeight=Qq(n),!0)}function Uj(e){return sJ(e.tuning.exposure,e.nightTuneWeight,e.tone)}const Il={x:0,y:0,z:0},od={hex:0,intensity:0};function hJ(e,t){t&&(Q9(e.sun,fJ,Il),t.position.set(Il.x,Il.y,Il.z))}function Fj(e,t){const n=e.palette,i=e.nightTuneWeight;if(t.scene){t.scene.background instanceof Y?t.scene.background.setHex(n.skyHex):t.scene.background=new Y(n.skyHex),t.scene.environmentIntensity=n.environmentIntensity;const o=cJ(n.fogHex,e.tuning.fog,i);t.scene.fog instanceof qa?t.scene.fog.color.setHex(o):t.scene.fog=new qa(o,n.fogNear,n.fogFar)}t.hemi&&(nJ(n.ambientHex,n.ambientIntensity,e.tuning.ambient,i,od),t.hemi.color.setHex(od.hex),t.hemi.groundColor.setHex(n.groundHex),t.hemi.intensity=od.intensity),t.sun&&(t.sun.color.setHex(n.sunHex),t.sun.intensity=n.sunIntensity,hJ(e,t.sun))}function Bj(e,t){fX(e.cloudStrength),RW(t.windowGlow?e.nightStrength:0),V7(e.nightStrength),M8(e.nightStrength),v9(e.nightStrength,e.hours),z7(e.tuning.windowSpill,e.tuning.shopFront),F$(e.markingBrightness),W8(e.nightStrength),tX(e.sun)}const MS={heightHaze:!0,footprintAo:!0,contactAo:!0,roadDetail:!0,roadMottle:!0,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!0,bloom:!1,cloudShadows:!0,dappledLight:!0,glassGlare:!0,parkTrees:!0,smokeShading:!0,vehicleSoot:!0,collisionDebris:!0,crows:!0,streetDressing:!0,crowdWave:!0,japaneseSignals:!0,windowGlow:!0,neonLights:!0,vehicleLightPools:!0,searchlight:!0,pigeons:!0,streetLights:!0},Nw={low:{heightHaze:!0,footprintAo:!0,contactAo:!1,roadDetail:!0,roadMottle:!1,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!1,bloom:!1,cloudShadows:!0,dappledLight:!1,glassGlare:!0,parkTrees:!0,smokeShading:!1,vehicleSoot:!0,collisionDebris:!0,crows:!1,streetDressing:!1,crowdWave:!1,japaneseSignals:!0,windowGlow:!0,neonLights:!0,vehicleLightPools:!0,searchlight:!0,pigeons:!1,streetLights:!0},medium:MS,high:{...MS,roadSparkle:!0,bloom:!0}},dJ=new Set(Object.keys(Nw.medium));function Ow(e){return e==="low"||e==="medium"||e==="high"}function kj(e,t={}){return{...Nw[Ow(e)?e:"medium"],...t}}function pJ(e){const t=e.trim().toLowerCase();return t==="on"?!0:t==="off"?!1:null}function Hj(e){const t=new URLSearchParams(e).get("gfx"),n={};if(!t)return n;for(const i of t.split(",")){const o=i.indexOf(":");if(o<0)continue;const s=i.slice(0,o).trim(),r=pJ(i.slice(o+1));!dJ.has(s)||r===null||(n[s]=r)}return n}function mJ(e){return{detail:e.roadDetail||e.roadMottle||e.roadSparkle?{grain:e.roadDetail,mottle:e.roadMottle,sparkle:e.roadSparkle}:void 0,markings:e.roadMarkings,medianPlanting:e.medianPlanting}}function gJ(e,t){return{equipment:e.rooftopEquipment,triangleBudget:oH[Ow(t)?t:"medium"],parapets:t!=="low",aviationLights:e.aviationLights}}function zj(e){return{enabled:e.postFx,bloom:e.postFx&&e.bloom}}function Gj(e){return{cloudShadows:e.cloudShadows,dappledLight:e.dappledLight}}function Wj(e,t){return{footprintAo:e.footprintAo,roadSurface:mJ(e),rooftop:gJ(e,t),glassGlare:e.glassGlare,parkTrees:e.parkTrees,streetDressing:e.streetDressing,crowRoosts:e.crows||e.pigeons,japaneseSignals:e.japaneseSignals,nightLights:e.neonLights,streetLights:e.streetLights}}function Vj(e){return{contactAo:e.contactAo,smokeShading:e.smokeShading,vehicleSoot:e.vehicleSoot,collisionDebris:e.collisionDebris}}const Bu=32,_J={noon:{saturation:1.05,greenBoost:.2,shadowTint:[.96,.985,1.022],highlightTint:[1.045,1.015,.96],contrast:.24},dusk:{saturation:1.12,greenBoost:.06,shadowTint:[.9,.94,1.1],highlightTint:[1.1,.98,.82],contrast:.13},night:{saturation:1.08,greenBoost:.04,shadowTint:[.95,.97,1.045],highlightTint:[1.02,1,.985],contrast:.07}};function $l(e){return Math.min(1,Math.max(0,e))}function sd(e,t,n){const i=$l((n-e)/(t-e));return i*i*(3-2*i)}function MJ(e,t,n,i){const o=_J[e],s=.2126*t+.7152*n+.0722*i,r=$l((n-Math.max(t,i))*4),a=o.saturation+o.greenBoost*r,c=1-sd(.05,.55,s),l=sd(.4,1,s),u=[0,0,0],f=[t,n,i];for(let h=0;h<3;h++){let d=s+(f[h]-s)*a;d*=1+(o.shadowTint[h]-1)*c,d*=1+(o.highlightTint[h]-1)*l,d=$l(d),u[h]=$l(d+(sd(0,1,d)-d)*o.contrast)}return u}function up(e,t=new Uint8Array(Bu**3*4)){const n=Bu,i=1/(n-1);for(let o=0;o<n;o++)for(let s=0;s<n;s++)for(let r=0;r<n;r++){const a=MJ(e,r*i,o*i,s*i),c=(o*n*n+s*n+r)*4;t[c]=Math.round(a[0]*255),t[c+1]=Math.round(a[1]*255),t[c+2]=Math.round(a[2]*255),t[c+3]=255}return t}const vS=new Map;function xS(e){let t=vS.get(e);return t||(t=up(e),vS.set(e,t)),t}function vJ(e,t,n,i){const o=xS(e),s=xS(t);if(n<=0||e===t)return i.set(o),i;if(n>=1)return i.set(s),i;for(let r=0;r<i.length;r++)i[r]=Math.round(o[r]+(s[r]-o[r])*n);return i}const xJ=.45;function SS(e){const t=1-e/xJ;return t<=0?0:t*t}const SJ=.2,yJ=.86,EJ=.08,TJ=.24,yS=4,Uw=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,AJ=`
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
uniform float uZoomBlur;
varying vec2 vUv;

const int ZOOM_BLUR_SAMPLES = 16;
const float ZOOM_BLUR_CLEAR_RADIUS = 0.15;
const float ZOOM_BLUR_MAX_SHRINK = 0.4;
const float SQRT2 = 1.41421356;

vec3 sampleScene(vec2 uv) { return texture2D(tScene, uv).rgb; }

// 画面の中央へ向かう放射状のぼかし。中央は鮮明なまま、外側ほど長く伸ばす（四隅で最大）
vec3 zoomBlur(vec2 uv) {
  vec2 d = uv - 0.5;
  float len = uZoomBlur * ZOOM_BLUR_MAX_SHRINK * smoothstep(ZOOM_BLUR_CLEAR_RADIUS, 1.0, length(d) * SQRT2);
  // 画素ごとに標本の位置をずらし、縞が見えないようにする
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ZOOM_BLUR_SAMPLES; i++) {
    sum += sampleScene(0.5 + d * (1.0 - len * (float(i) + jitter) / float(ZOOM_BLUR_SAMPLES)));
  }
  return sum / float(ZOOM_BLUR_SAMPLES);
}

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
  if (uZoomBlur > 0.0) {
    color = zoomBlur(vUv);
  } else if (uShock.z > 0.0) {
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
`,wJ=`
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
`,bJ=`
uniform sampler2D tSrc;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
  c += (texture2D(tSrc, vUv + uStep * 1.3846).rgb + texture2D(tSrc, vUv - uStep * 1.3846).rgb) * 0.3162;
  c += (texture2D(tSrc, vUv + uStep * 3.2308).rgb + texture2D(tSrc, vUv - uStep * 3.2308).rgb) * 0.0702;
  gl_FragColor = vec4(c, 1.0);
}
`;function RJ(e){return e.extensions.has("EXT_color_buffer_float")||e.extensions.has("EXT_color_buffer_half_float")}function Xj(e,t,n){return!t.enabled||!RJ(e)?null:new IJ(e,{bloom:t.bloom},n)}function ES(e,t){return new ai({vertexShader:Uw,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,toneMapped:!1})}const rd=64;function fp(e){return new vo(1,1,{type:Nr,depthBuffer:e,stencilBuffer:e,minFilter:we,magFilter:we,generateMipmaps:!1})}function CJ(){const e=fp(!0);return e.texture.colorSpace=on,e.isXRRenderTarget=!0,e}class IJ{constructor(t,n,i){this.renderer=t;const o=Bu;up(i,this.lutData),this.lutTexture=new vs(this.lutData,o*o,o,an,xi),this.lutTexture.minFilter=we,this.lutTexture.magFilter=we,this.lutTexture.generateMipmaps=!1,this.lutTexture.needsUpdate=!0,this.bloomA=n.bloom?fp(!1):null,this.bloomB=n.bloom?fp(!1):null;const s={FXAA:""};n.bloom&&(s.BLOOM=""),this.uber=new ai({vertexShader:Uw,fragmentShader:AJ,defines:s,uniforms:{tScene:{value:this.sceneTarget.texture},tLut:{value:this.lutTexture},tBloom:{value:this.bloomA?.texture??null},uTexel:{value:new Et(1,1)},uAspect:{value:1},uShock:{value:new de(.5,.5,0,0)},uVignette:{value:SJ},uLutSize:{value:o},uBloomStrength:{value:TJ},uNightTone:{value:new Et(1,1)},uZoomBlur:{value:0}},depthTest:!1,depthWrite:!1,toneMapped:!1}),this.brightMat=n.bloom?ES(wJ,{tSrc:{value:this.sceneTarget.texture},uSrcTexel:{value:new Et(1,1)},uThreshold:{value:yJ},uKnee:{value:EJ}}):null,this.blurMat=n.bloom?ES(bJ,{tSrc:{value:null},uStep:{value:new Et(1,0)}}):null;const r=new re;r.setAttribute("position",new Ut([-1,-1,0,3,-1,0,-1,3,0],3)),this.quad=new Ct(r,this.uber),this.quad.frustumCulled=!1,this.quadScene.add(this.quad),this.setSize()}sceneTarget=CJ();bloomA;bloomB;quadScene=new sy;quadCamera=new bp(-1,1,1,-1,0,1);quad;uber;brightMat;blurMat;lutData=new Uint8Array(Bu**3*4);lutTexture;bufSize=new Et;shockWorld=new P;shockProj=new P;shockStrength=0;lutKey="";shockElapsed=0;getSceneTarget(){return this.sceneTarget}getUberMaterial(){return this.uber}getBloomTargetSize(){return{width:this.bloomA?.width??0,height:this.bloomA?.height??0}}setSize(){const{x:t,y:n}=this.renderer.getDrawingBufferSize(this.bufSize),i=Math.max(1,Math.floor(t)),o=Math.max(1,Math.floor(n));if(this.sceneTarget.setSize(i,o),this.uber.uniforms.uTexel.value.set(1/i,1/o),this.uber.uniforms.uAspect.value=i/o,this.bloomA&&this.bloomB&&this.brightMat){const s=Math.max(1,Math.floor(i/yS)),r=Math.max(1,Math.floor(o/yS));this.bloomA.setSize(s,r),this.bloomB.setSize(s,r),this.brightMat.uniforms.uSrcTexel.value.set(1/i,1/o)}}setTimeOfDay(t){up(t,this.lutData),this.lutTexture.needsUpdate=!0,this.lutKey=""}setDayBlend(t){const n=Math.round(Math.min(1,Math.max(0,t.t))*rd);let i=`${t.a}>${t.b}:${n}`;n===0?i=t.a:n===rd&&(i=t.b),i!==this.lutKey&&(this.lutKey=i,vJ(t.a,t.b,n/rd,this.lutData),this.lutTexture.needsUpdate=!0)}setNightTone(t,n){this.uber.uniforms.uNightTone.value.set(t,n)}setZoomBlur(t){this.uber.uniforms.uZoomBlur.value=Math.min(1,Math.max(0,t))}triggerShock(t,n,i,o){o<=0||o<this.shockStrength*SS(this.shockElapsed)||(this.shockStrength=o,this.shockElapsed=0,this.shockWorld.set(t,i,n))}update(t,n){const i=this.uber.uniforms.uShock.value;if(this.shockStrength<=0){i.z=0;return}this.shockElapsed+=t;const o=this.shockStrength*SS(this.shockElapsed);if(o<=0){this.shockStrength=0,i.z=0;return}this.shockProj.copy(this.shockWorld).project(n),i.set(this.shockProj.x*.5+.5,this.shockProj.y*.5+.5,o,this.shockElapsed)}render(t,n){const i=this.renderer;i.setRenderTarget(this.sceneTarget),i.render(t,n),this.renderBloom(),i.setRenderTarget(null),this.quad.material=this.uber,i.render(this.quadScene,this.quadCamera)}renderBloom(){if(!this.bloomA||!this.bloomB||!this.brightMat||!this.blurMat)return;const t=this.renderer,n=this.blurMat.uniforms.uStep.value;this.quad.material=this.brightMat,t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera),this.quad.material=this.blurMat,this.blurMat.uniforms.tSrc.value=this.bloomA.texture,n.set(1/this.bloomA.width,0),t.setRenderTarget(this.bloomB),t.render(this.quadScene,this.quadCamera),this.blurMat.uniforms.tSrc.value=this.bloomB.texture,n.set(0,1/this.bloomA.height),t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera)}warmUp(t){const n=this.renderer;if(n.setRenderTarget(this.sceneTarget),t(),this.bloomA&&this.brightMat&&this.blurMat){n.setRenderTarget(this.bloomA);for(const i of[this.brightMat,this.blurMat])this.quad.material=i,n.compile(this.quadScene,this.quadCamera)}n.setRenderTarget(null),this.quad.material=this.uber,n.compile(this.quadScene,this.quadCamera)}dispose(){this.sceneTarget.dispose(),this.bloomA?.dispose(),this.bloomB?.dispose(),this.uber.dispose(),this.brightMat?.dispose(),this.blurMat?.dispose(),this.lutTexture.dispose(),this.quad.geometry.dispose()}}const TS=15*Math.PI/180,hp=48,AS=400,LJ=1.5,PJ=1.7,wS=180,dp=2,ku=.35,Hu=.9;function DJ(e){const t=ku+Hu,n=Math.min(dp,Math.floor(e/t)),i=Math.max(0,Math.min(1,(e-n*t-ku)/Hu)),o=i*i*(3-2*i);return Math.max(0,1-(n+o)/dp)}function NJ(e){return Math.max(0,1-(1-e)*dp)}function OJ(e){const t=e%(ku+Hu),n=Math.max(0,(t-ku)/Hu);return 4*n*(1-n)}function Fw(e,t,n,i,o=0){const s={x:t,y:o,z:n};return e==="classic"?{position:{x:t,y:o+i,z:n+LJ},lookAt:s}:{position:{x:t,y:o+i*Math.cos(TS),z:n+i*Math.sin(TS)},lookAt:s}}class UJ{camera;mode;currentX=0;currentY=0;currentHeight=32;baseZoom=1;currentZ=null;spawnZoom=null;shakeAmplitude=0;shakeTimer=0;shakeDuration=.35;shakePhase=0;constructor(t,n="aerial"){this.mode=n,this.camera=new Mn(hp,t,1,AS),this.camera.up.set(0,0,-1)}setMode(t){this.mode=t}setBaseZoom(t){this.baseZoom=t}getMode(){return this.mode}getHudZoomScale(){return Math.max(.4,this.currentHeight/32)}resize(t,n){this.camera.aspect=Math.max(.5,t/Math.max(1,n)),this.camera.updateProjectionMatrix()}restoreProjection(){this.camera.fov=hp,this.camera.near=1,this.camera.far=AS,this.camera.up.set(0,0,-1),this.camera.updateProjectionMatrix()}snapTo(t,n){this.currentX=t,this.currentY=n}startSpawnZoom(t){this.spawnZoom={elapsed:0,origin:t},this.currentX=t.x,this.currentY=t.y,this.currentZ=t.z,this.currentHeight=wS}isSpawnZooming(){return this.spawnZoom!==null}getSpawnZoomBlur(){return this.spawnZoom?OJ(this.spawnZoom.elapsed):0}advanceSpawnZoom(t,n,i){if(!this.spawnZoom)return!1;this.spawnZoom.elapsed+=i;const{elapsed:o,origin:s}=this.spawnZoom,r=DJ(o),a=NJ(r);return this.currentX=t.x+(s.x-t.x)*a,this.currentY=t.y+(s.y-t.y)*a,this.currentZ=t.z+(s.z-t.z)*a,this.currentHeight=n*(wS/n)**r,r<=0&&(this.spawnZoom=null),!0}followTarget(t,n,i,o,s){const r=1-Math.exp(-i*s);this.currentX+=(t.x-this.currentX)*r,this.currentY+=(t.y-this.currentY)*r,this.currentHeight+=(n-this.currentHeight)*(1-Math.exp(-o*s)),this.currentZ=this.currentZ===null?t.z:this.currentZ+(t.z-this.currentZ)*r}triggerShake(t,n){t<=.001||t>=this.shakeAmplitude*(this.shakeTimer/Math.max(.001,this.shakeDuration))&&(this.shakeAmplitude=t,this.shakeDuration=n,this.shakeTimer=n)}update(t,n,i,o,s,r,a=0,c=0,l=!1,u=0,f=0){const h=Math.hypot(i,o),d=f>.1||h>.5,{desiredX:p,desiredY:m,desiredHeight:g}=this.computeDesiredTarget(t,n,i,o,s,a,c,l,f),_=l&&d?5.5:8,M=l&&d?3.2:4;l&&(this.spawnZoom=null);const x={x:p,y:m,z:u};this.advanceSpawnZoom(x,g,r)||this.followTarget(x,g,_,M,r);const{shakeOffsetX:v,shakeOffsetY:b}=this.advanceShake(r),{position:A,lookAt:w}=Fw(this.mode,this.currentX,this.currentY,this.currentHeight,this.currentZ??u);this.camera.position.set(A.x+v,A.y,A.z+b),this.camera.lookAt(w.x+v*.5,w.y,w.z+b*.5)}getHeight(){return this.currentHeight}getCenterX(){return this.currentX}getCenterY(){return this.currentY}computeDesiredTarget(t,n,i,o,s,r,a,c,l){const u=Math.hypot(i,o),f=l>.1||u>.5;if(c&&!f)return{desiredX:t,desiredY:n,desiredHeight:14};let h=s?.45:.15;c&&(h=.05);const d=s?36:20.8,p=d/(PJ*this.baseZoom),m=64+Math.max(0,p-d),g=s?.9:.72,_=Math.max(0,l)*.45;return{desiredX:t+i*h+r,desiredY:n+o*h+a,desiredHeight:Math.min(m,p+u*g+_)}}advanceShake(t){if(this.shakeTimer<=0)return{shakeOffsetX:0,shakeOffsetY:0};this.shakeTimer=Math.max(0,this.shakeTimer-t),this.shakePhase+=t*55;const n=this.shakeTimer/Math.max(.001,this.shakeDuration),i=this.shakeAmplitude*n;return{shakeOffsetX:Math.sin(this.shakePhase*1.7)*i,shakeOffsetY:Math.cos(this.shakePhase*2.3)*i}}}const Bw=[{value:"classic",label:"標準（ゲーム本体・真上）"},{value:"aerial",label:"航空写真（ゲーム本体・斜め15°）"},{value:"free-classic",label:"自由俯瞰・標準角度（真上・ズーム可）"},{value:"free-aerial",label:"自由俯瞰・航空写真角度（斜め15°・ズーム可）"},{value:"free",label:"自由俯瞰・従来（斜め約33°・ズーム可）"}],FJ=[{value:"walk",label:"徒歩"},{value:"vehicle",label:"乗車"},{value:"vmax",label:"乗車・最高速"}],BJ=50;function Yj(e){return FJ.some(t=>t.value===e)?e:"walk"}const bS=.65,RS=75*Math.PI/180,CS=45,kJ=3e3,HJ=160,zJ=40,GJ=800,WJ=240,VJ=30,XJ=400,YJ=10;function $j(e){return Bw.some(t=>t.value===e)?e:"free"}function no(e){return e==="classic"||e==="aerial"}function IS(e){return e==="free-classic"?"classic":e==="free-aerial"?"aerial":null}class Zj{mode;gameCtrl;freeCamera;centerX=0;centerY=0;freeHeight;freeYawRad=0;freeTiltRad=Math.atan(bS);minFreeHeight;maxFreeHeight;pose;vehicleTopSpeed;constructor(t,n="free",i={}){this.mode=n,this.freeHeight=i.freeHeight??HJ,this.minFreeHeight=i.minFreeHeight??zJ,this.maxFreeHeight=i.maxFreeHeight??GJ,this.pose=i.pose??"walk",this.vehicleTopSpeed=i.vehicleTopSpeed??BJ,this.gameCtrl=new UJ(t,no(n)?n:"aerial"),this.freeCamera=new Mn(CS,t,1,kJ),this.freeCamera.up.set(0,0,-1),this.applyFreeFov()}getPose(){return this.pose}getMode(){return this.mode}isFreeView(){return!no(this.mode)}setMode(t){this.mode=t,no(t)?(this.gameCtrl.setMode(t),this.gameCtrl.snapTo(this.centerX,this.centerY)):this.applyFreeFov()}getCamera(){return no(this.mode)?this.gameCtrl.camera:this.freeCamera}getCenter(){return{x:this.centerX,y:this.centerY}}setCenter(t,n){this.centerX=t,this.centerY=n}focusOn(t,n){this.setCenter(t,n),this.gameCtrl.snapTo(t,n)}getHeight(){return no(this.mode)?this.gameCtrl.getHeight():this.freeHeight}orbitFree(t,n){this.mode==="free"&&(this.freeYawRad+=t,this.freeTiltRad=Math.max(0,Math.min(RS,this.freeTiltRad+n)))}resetFreeOrbit(){this.freeYawRad=0,this.freeTiltRad=Math.atan(bS)}setFreeOrbit(t,n){this.freeYawRad=t,this.freeTiltRad=Math.max(0,Math.min(RS,n))}getFreeOrbit(){return{yawRad:this.freeYawRad,tiltRad:this.freeTiltRad}}setFreeHeight(t){Number.isFinite(t)&&(this.freeHeight=Math.max(this.minFreeHeight,Math.min(this.maxFreeHeight,t)))}getDragScale(){return this.getHeight()/XJ}getDragDeltaWorld(t,n){const i=this.getDragScale(),o=this.mode==="free"?this.freeYawRad:0,s=Math.cos(o),r=Math.sin(o);return{dx:(-t*s-n*r)*i,dy:(t*r-n*s)*i}}zoom(t){if(no(this.mode)||t===0)return;const n=this.freeHeight*(t>0?1.12:.89);this.freeHeight=Math.max(this.minFreeHeight,Math.min(this.maxFreeHeight,n))}resize(t,n){this.gameCtrl.resize(t,n),this.freeCamera.aspect=this.gameCtrl.camera.aspect,this.freeCamera.updateProjectionMatrix()}update(t,n,i){const o=no(this.mode)?VJ:WJ,s=n*o,r=i*o;if(this.centerX+=s*t,this.centerY+=r*t,no(this.mode)){const h=s===0&&r===0&&this.pose==="vmax";this.gameCtrl.update(this.centerX,this.centerY,s,h?-this.vehicleTopSpeed:r,this.pose!=="walk",t);return}const a=IS(this.mode);if(a){const{position:h,lookAt:d}=Fw(a,this.centerX,this.centerY,this.freeHeight);this.freeCamera.up.set(0,0,-1),this.freeCamera.position.set(h.x,h.y,h.z),this.freeCamera.lookAt(d.x,d.y,d.z);return}const c=this.freeHeight*Math.cos(this.freeTiltRad),l=this.freeHeight*Math.sin(this.freeTiltRad),u=Math.sin(this.freeYawRad),f=Math.cos(this.freeYawRad);this.freeCamera.up.set(-u,0,-f),this.freeCamera.position.set(this.centerX+u*l,c,this.centerY+f*l),this.freeCamera.lookAt(this.centerX,0,this.centerY)}settle(){this.update(YJ,0,0)}applyFreeFov(){this.freeCamera.fov=IS(this.mode)?hp:CS,this.freeCamera.updateProjectionMatrix()}}function Kj(e,t,n,i={}){const o=document.createElement("label");o.style.cssText=`position:${i.position??"fixed"};top:12px;right:12px;z-index:21;background:rgba(15,23,42,0.88);color:#f8fafc;padding:8px 12px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;display:flex;gap:8px;align-items:center;`,o.textContent="カメラモード";const s=document.createElement("select");s.id=i.id??"preview-camera-mode";for(const r of Bw){const a=document.createElement("option");a.value=r.value,a.textContent=r.label,s.appendChild(a)}return s.value=t.getMode(),s.addEventListener("change",()=>{const r=s.value;t.setMode(r),n?.(r),s.blur()}),o.appendChild(s),e.appendChild(o),s}export{kj as $,ig as A,mj as B,Le as C,DO as D,gj as E,gQ as F,lj as G,uj as H,XK as I,dK as J,Zj as K,VY as L,gi as M,Ul as N,pq as O,le as P,FQ as Q,QJ as R,Ro as S,Ze as T,Ct as U,Et as V,Bw as W,$j as X,ZJ as Y,sy as Z,Y as _,cs as a,oZ as a$,Hj as a0,Pj as a1,Xj as a2,Nj as a3,Wj as a4,wj as a5,Tj as a6,Kj as a7,Oj as a8,Fj as a9,qQ as aA,Qa as aB,lQ as aC,$Z as aD,cQ as aE,QO as aF,GU as aG,qm as aH,qA as aI,jJ as aJ,fQ as aK,gy as aL,rj as aM,aj as aN,zQ as aO,xj as aP,vj as aQ,i2 as aR,Qu as aS,yr as aT,Gy as aU,ls as aV,KD as aW,Ae as aX,xs as aY,Xn as aZ,MP as a_,Bj as aa,Aj as ab,_Q as ac,Gj as ad,BQ as ae,zj as af,ej as ag,jQ as ah,tj as ai,Ue as aj,oj as ak,YQ as al,KQ as am,$Q as an,ZQ as ao,ij as ap,XQ as aq,VQ as ar,WQ as as,GQ as at,uQ as au,nj as av,JQ as aw,wl as ax,Qe as ay,Ks as az,yE as b,we as b$,aQ as b0,ph as b1,oQ as b2,Rl as b3,Xl as b4,gc as b5,mc as b6,Tn as b7,Vn as b8,H1 as b9,ss as bA,QT as bB,LQ as bC,Yu as bD,PQ as bE,Kt as bF,DQ as bG,NQ as bH,Te as bI,TQ as bJ,AQ as bK,wQ as bL,bQ as bM,vQ as bN,xQ as bO,EQ as bP,SQ as bQ,yQ as bR,Kl as bS,$J as bT,Lj as bU,hS as bV,s8 as bW,sn as bX,vs as bY,an as bZ,si as b_,UQ as ba,hN as bb,kr as bc,dy as bd,IT as be,ds as bf,W6 as bg,q5 as bh,QQ as bi,PK as bj,fj as bk,hj as bl,DK as bm,P as bn,ie as bo,Wu as bp,bo as bq,_s as br,Zn as bs,bc as bt,ww as bu,QK as bv,yj as bw,UJ as bx,yi as by,Je as bz,mQ as c,Dw as c$,sr as c0,Pw as c1,gs as c2,ai as c3,JJ as c4,re as c5,wt as c6,pP as c7,rP as c8,qJ as c9,BG as cA,kG as cB,HG as cC,de as cD,Fu as cE,DY as cF,bj as cG,CY as cH,OQ as cI,Rj as cJ,dO as cK,rQ as cL,mO as cM,aP as cN,Or as cO,Cj as cP,Dn as cQ,Ve as cR,zV as cS,Yt as cT,Dz as cU,RT as cV,Go as cW,Kq as cX,qq as cY,Dj as cZ,fD as c_,Xu as ca,cd as cb,Jw as cc,Vo as cd,Xw as ce,ly as cf,v_ as cg,pn as ch,Yo as ci,kQ as cj,Ha as ck,Oe as cl,Ut as cm,Ij as cn,fy as co,Ms as cp,uy as cq,j9 as cr,je as cs,on as ct,cy as cu,IQ as cv,RQ as cw,CQ as cx,KJ as cy,oP as cz,Dp as d,Xi as d0,sQ as d1,HQ as d2,Ej as d3,nQ as d4,tX as d5,hJ as d6,Uj as d7,eQ as d8,tQ as d9,$q as da,Vj as db,Mj as dc,_j as dd,Wq as de,_q as df,pj as dg,rq as dh,sj as di,Sj as dj,ZZ as dk,hP as dl,gP as dm,cj as dn,M9 as dp,Yj as dq,FJ as dr,Ku as e,iQ as f,Ei as g,Np as h,$n as i,nc as j,hQ as k,cn as l,ro as m,VO as n,MQ as o,Pe as p,fz as q,pQ as r,dQ as s,Fp as t,iu as u,xP as v,NO as w,De as x,dj as y,eq as z};
