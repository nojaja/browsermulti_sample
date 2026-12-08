(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))i(o);new MutationObserver(o=>{for(const s of o)if(s.type==="childList")for(const r of s.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&i(r)}).observe(document,{childList:!0,subtree:!0});function n(o){const s={};return o.integrity&&(s.integrity=o.integrity),o.referrerPolicy&&(s.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?s.credentials="include":o.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function i(o){if(o.ep)return;o.ep=!0;const s=n(o);fetch(o.href,s)}})();/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const Eh="170",Kx=0,Gf=1,qx=2,rg=1,Zx=2,$n=3,Ti=0,He=1,qt=2,Si=0,Vo=1,Zo=2,Wf=3,Vf=4,Jx=5,Gi=100,Qx=101,jx=102,t1=103,e1=104,n1=200,i1=201,o1=202,s1=203,Ql=204,jl=205,r1=206,a1=207,c1=208,l1=209,u1=210,h1=211,f1=212,d1=213,p1=214,tu=0,eu=1,nu=2,Jo=3,iu=4,ou=5,su=6,ru=7,Th=0,m1=1,g1=2,vi=0,_1=1,M1=2,x1=3,ag=4,S1=5,v1=6,y1=7,cg=300,Qo=301,jo=302,au=303,cu=304,_c=306,wn=1e3,Vi=1001,lu=1002,ze=1003,E1=1004,Er=1005,_e=1006,kc=1007,mi=1008,Un=1009,lg=1010,ug=1011,sr=1012,wh=1013,Zi=1014,In=1015,cs=1016,Ah=1017,bh=1018,ts=1020,hg=35902,fg=1021,dg=1022,Ne=1023,pg=1024,mg=1025,Xo=1026,es=1027,Rh=1028,Ch=1029,gg=1030,Ih=1031,Ph=1033,Sa=33776,va=33777,ya=33778,Ea=33779,uu=35840,hu=35841,fu=35842,du=35843,pu=36196,mu=37492,gu=37496,_u=37808,Mu=37809,xu=37810,Su=37811,vu=37812,yu=37813,Eu=37814,Tu=37815,wu=37816,Au=37817,bu=37818,Ru=37819,Cu=37820,Iu=37821,Ta=36492,Pu=36494,Lu=36495,_g=36283,Du=36284,Nu=36285,Ou=36286,T1=3200,w1=3201,Lh=0,A1=1,Kn="",Be="srgb",ls="srgb-linear",Mc="linear",oe="srgb",co=7680,b1=7681,R1=517,Xf=519,C1=512,I1=513,P1=514,Mg=515,L1=516,D1=517,N1=518,O1=519,Uu=35044,UH=35048,Yf="300 es",qn=2e3,Na=2001;class us{addEventListener(t,n){this._listeners===void 0&&(this._listeners={});const i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(n)===-1&&i[t].push(n)}hasEventListener(t,n){if(this._listeners===void 0)return!1;const i=this._listeners;return i[t]!==void 0&&i[t].indexOf(n)!==-1}removeEventListener(t,n){if(this._listeners===void 0)return;const o=this._listeners[t];if(o!==void 0){const s=o.indexOf(n);s!==-1&&o.splice(s,1)}}dispatchEvent(t){if(this._listeners===void 0)return;const i=this._listeners[t.type];if(i!==void 0){t.target=this;const o=i.slice(0);for(let s=0,r=o.length;s<r;s++)o[s].call(this,t);t.target=null}}}const Pe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let $f=1234567;const $s=Math.PI/180,rr=180/Math.PI;function Jn(){const e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Pe[e&255]+Pe[e>>8&255]+Pe[e>>16&255]+Pe[e>>24&255]+"-"+Pe[t&255]+Pe[t>>8&255]+"-"+Pe[t>>16&15|64]+Pe[t>>24&255]+"-"+Pe[n&63|128]+Pe[n>>8&255]+"-"+Pe[n>>16&255]+Pe[n>>24&255]+Pe[i&255]+Pe[i>>8&255]+Pe[i>>16&255]+Pe[i>>24&255]).toLowerCase()}function ke(e,t,n){return Math.max(t,Math.min(n,e))}function Dh(e,t){return(e%t+t)%t}function U1(e,t,n,i,o){return i+(e-t)*(o-i)/(n-t)}function F1(e,t,n){return e!==t?(n-e)/(t-e):0}function Ks(e,t,n){return(1-n)*e+n*t}function B1(e,t,n,i){return Ks(e,t,1-Math.exp(-n*i))}function k1(e,t=1){return t-Math.abs(Dh(e,t*2)-t)}function H1(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*(3-2*e))}function z1(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*e*(e*(e*6-15)+10))}function G1(e,t){return e+Math.floor(Math.random()*(t-e+1))}function W1(e,t){return e+Math.random()*(t-e)}function V1(e){return e*(.5-Math.random())}function X1(e){e!==void 0&&($f=e);let t=$f+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Y1(e){return e*$s}function $1(e){return e*rr}function K1(e){return(e&e-1)===0&&e!==0}function q1(e){return Math.pow(2,Math.ceil(Math.log(e)/Math.LN2))}function Z1(e){return Math.pow(2,Math.floor(Math.log(e)/Math.LN2))}function J1(e,t,n,i,o){const s=Math.cos,r=Math.sin,a=s(n/2),c=r(n/2),l=s((t+i)/2),u=r((t+i)/2),h=s((t-i)/2),f=r((t-i)/2),d=s((i-t)/2),p=r((i-t)/2);switch(o){case"XYX":e.set(a*u,c*h,c*f,a*l);break;case"YZY":e.set(c*f,a*u,c*h,a*l);break;case"ZXZ":e.set(c*h,c*f,a*u,a*l);break;case"XZX":e.set(a*u,c*p,c*d,a*l);break;case"YXY":e.set(c*d,a*u,c*p,a*l);break;case"ZYZ":e.set(c*p,c*d,a*u,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+o)}}function vn(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return e/4294967295;case Uint16Array:return e/65535;case Uint8Array:return e/255;case Int32Array:return Math.max(e/2147483647,-1);case Int16Array:return Math.max(e/32767,-1);case Int8Array:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}function ee(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return Math.round(e*4294967295);case Uint16Array:return Math.round(e*65535);case Uint8Array:return Math.round(e*255);case Int32Array:return Math.round(e*2147483647);case Int16Array:return Math.round(e*32767);case Int8Array:return Math.round(e*127);default:throw new Error("Invalid component type.")}}const FH={DEG2RAD:$s,RAD2DEG:rr,generateUUID:Jn,clamp:ke,euclideanModulo:Dh,mapLinear:U1,inverseLerp:F1,lerp:Ks,damp:B1,pingpong:k1,smoothstep:H1,smootherstep:z1,randInt:G1,randFloat:W1,randFloatSpread:V1,seededRandom:X1,degToRad:Y1,radToDeg:$1,isPowerOfTwo:K1,ceilPowerOfTwo:q1,floorPowerOfTwo:Z1,setQuaternionFromProperEuler:J1,normalize:ee,denormalize:vn};class yt{constructor(t=0,n=0){yt.prototype.isVector2=!0,this.x=t,this.y=n}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,n){return this.x=t,this.y=n,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const n=this.x,i=this.y,o=t.elements;return this.x=o[0]*n+o[3]*i+o[6],this.y=o[1]*n+o[4]*i+o[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(ke(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y;return n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this}rotateAround(t,n){const i=Math.cos(n),o=Math.sin(n),s=this.x-t.x,r=this.y-t.y;return this.x=s*i-r*o+t.x,this.y=s*o+r*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Ot{constructor(t,n,i,o,s,r,a,c,l){Ot.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,n,i,o,s,r,a,c,l)}set(t,n,i,o,s,r,a,c,l){const u=this.elements;return u[0]=t,u[1]=o,u[2]=a,u[3]=n,u[4]=s,u[5]=c,u[6]=i,u[7]=r,u[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],this}extractBasis(t,n,i){return t.setFromMatrix3Column(this,0),n.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const n=t.elements;return this.set(n[0],n[4],n[8],n[1],n[5],n[9],n[2],n[6],n[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,o=n.elements,s=this.elements,r=i[0],a=i[3],c=i[6],l=i[1],u=i[4],h=i[7],f=i[2],d=i[5],p=i[8],g=o[0],m=o[3],_=o[6],S=o[1],x=o[4],M=o[7],b=o[2],w=o[5],A=o[8];return s[0]=r*g+a*S+c*b,s[3]=r*m+a*x+c*w,s[6]=r*_+a*M+c*A,s[1]=l*g+u*S+h*b,s[4]=l*m+u*x+h*w,s[7]=l*_+u*M+h*A,s[2]=f*g+d*S+p*b,s[5]=f*m+d*x+p*w,s[8]=f*_+d*M+p*A,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[3]*=t,n[6]*=t,n[1]*=t,n[4]*=t,n[7]*=t,n[2]*=t,n[5]*=t,n[8]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8];return n*r*u-n*a*l-i*s*u+i*a*c+o*s*l-o*r*c}invert(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8],h=u*r-a*l,f=a*c-u*s,d=l*s-r*c,p=n*h+i*f+o*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);const g=1/p;return t[0]=h*g,t[1]=(o*l-u*i)*g,t[2]=(a*i-o*r)*g,t[3]=f*g,t[4]=(u*n-o*c)*g,t[5]=(o*s-a*n)*g,t[6]=d*g,t[7]=(i*c-l*n)*g,t[8]=(r*n-i*s)*g,this}transpose(){let t;const n=this.elements;return t=n[1],n[1]=n[3],n[3]=t,t=n[2],n[2]=n[6],n[6]=t,t=n[5],n[5]=n[7],n[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const n=this.elements;return t[0]=n[0],t[1]=n[3],t[2]=n[6],t[3]=n[1],t[4]=n[4],t[5]=n[7],t[6]=n[2],t[7]=n[5],t[8]=n[8],this}setUvTransform(t,n,i,o,s,r,a){const c=Math.cos(s),l=Math.sin(s);return this.set(i*c,i*l,-i*(c*r+l*a)+r+t,-o*l,o*c,-o*(-l*r+c*a)+a+n,0,0,1),this}scale(t,n){return this.premultiply(Hc.makeScale(t,n)),this}rotate(t){return this.premultiply(Hc.makeRotation(-t)),this}translate(t,n){return this.premultiply(Hc.makeTranslation(t,n)),this}makeTranslation(t,n){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,n,0,0,1),this}makeRotation(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,i,n,0,0,0,1),this}makeScale(t,n){return this.set(t,0,0,0,n,0,0,0,1),this}equals(t){const n=this.elements,i=t.elements;for(let o=0;o<9;o++)if(n[o]!==i[o])return!1;return!0}fromArray(t,n=0){for(let i=0;i<9;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const Hc=new Ot;function xg(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function ar(e){return document.createElementNS("http://www.w3.org/1999/xhtml",e)}function Q1(){const e=ar("canvas");return e.style.display="block",e}const Kf={};function Bs(e){e in Kf||(Kf[e]=!0,console.warn(e))}function j1(e,t,n){return new Promise(function(i,o){function s(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:o();break;case e.TIMEOUT_EXPIRED:setTimeout(s,n);break;default:i()}}setTimeout(s,n)})}function tS(e){const t=e.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function eS(e){const t=e.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}const Kt={enabled:!0,workingColorSpace:ls,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===oe&&(e.r=Qn(e.r),e.g=Qn(e.g),e.b=Qn(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===oe&&(e.r=Yo(e.r),e.g=Yo(e.g),e.b=Yo(e.b))),e},fromWorkingColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},toWorkingColorSpace:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===Kn?Mc:this.spaces[e].transfer},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[t].toXYZ).multiply(this.spaces[n].fromXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}};function Qn(e){return e<.04045?e*.0773993808:Math.pow(e*.9478672986+.0521327014,2.4)}function Yo(e){return e<.0031308?e*12.92:1.055*Math.pow(e,.41666)-.055}const qf=[.64,.33,.3,.6,.15,.06],Zf=[.2126,.7152,.0722],Jf=[.3127,.329],Qf=new Ot().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),jf=new Ot().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Kt.define({[ls]:{primaries:qf,whitePoint:Jf,transfer:Mc,toXYZ:Qf,fromXYZ:jf,luminanceCoefficients:Zf,workingColorSpaceConfig:{unpackColorSpace:Be},outputColorSpaceConfig:{drawingBufferColorSpace:Be}},[Be]:{primaries:qf,whitePoint:Jf,transfer:oe,toXYZ:Qf,fromXYZ:jf,luminanceCoefficients:Zf,outputColorSpaceConfig:{drawingBufferColorSpace:Be}}});let lo;class nS{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{lo===void 0&&(lo=ar("canvas")),lo.width=t.width,lo.height=t.height;const i=lo.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=lo}return n.width>2048||n.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),n.toDataURL("image/jpeg",.6)):n.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const n=ar("canvas");n.width=t.width,n.height=t.height;const i=n.getContext("2d");i.drawImage(t,0,0,t.width,t.height);const o=i.getImageData(0,0,t.width,t.height),s=o.data;for(let r=0;r<s.length;r++)s[r]=Qn(s[r]/255)*255;return i.putImageData(o,0,0),n}else if(t.data){const n=t.data.slice(0);for(let i=0;i<n.length;i++)n instanceof Uint8Array||n instanceof Uint8ClampedArray?n[i]=Math.floor(Qn(n[i]/255)*255):n[i]=Qn(n[i]);return{data:n,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let iS=0;class Sg{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:iS++}),this.uuid=Jn(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const i={uuid:this.uuid,url:""},o=this.data;if(o!==null){let s;if(Array.isArray(o)){s=[];for(let r=0,a=o.length;r<a;r++)o[r].isDataTexture?s.push(zc(o[r].image)):s.push(zc(o[r]))}else s=zc(o);i.url=s}return n||(t.images[this.uuid]=i),i}}function zc(e){return typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap?nS.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let oS=0;class Re extends us{constructor(t=Re.DEFAULT_IMAGE,n=Re.DEFAULT_MAPPING,i=Vi,o=Vi,s=_e,r=mi,a=Ne,c=Un,l=Re.DEFAULT_ANISOTROPY,u=Kn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:oS++}),this.uuid=Jn(),this.name="",this.source=new Sg(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=i,this.wrapT=o,this.magFilter=s,this.minFilter=r,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new yt(0,0),this.repeat=new yt(1,1),this.center=new yt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ot,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),n||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==cg)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case wn:t.x=t.x-Math.floor(t.x);break;case Vi:t.x=t.x<0?0:1;break;case lu:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case wn:t.y=t.y-Math.floor(t.y);break;case Vi:t.y=t.y<0?0:1;break;case lu:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}Re.DEFAULT_IMAGE=null;Re.DEFAULT_MAPPING=cg;Re.DEFAULT_ANISOTROPY=1;class ne{constructor(t=0,n=0,i=0,o=1){ne.prototype.isVector4=!0,this.x=t,this.y=n,this.z=i,this.w=o}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,n,i,o){return this.x=t,this.y=n,this.z=i,this.w=o,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;case 3:this.w=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this.w=t.w+n.w,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this.w+=t.w*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this.w=t.w-n.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const n=this.x,i=this.y,o=this.z,s=this.w,r=t.elements;return this.x=r[0]*n+r[4]*i+r[8]*o+r[12]*s,this.y=r[1]*n+r[5]*i+r[9]*o+r[13]*s,this.z=r[2]*n+r[6]*i+r[10]*o+r[14]*s,this.w=r[3]*n+r[7]*i+r[11]*o+r[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const n=Math.sqrt(1-t.w*t.w);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let n,i,o,s;const c=t.elements,l=c[0],u=c[4],h=c[8],f=c[1],d=c[5],p=c[9],g=c[2],m=c[6],_=c[10];if(Math.abs(u-f)<.01&&Math.abs(h-g)<.01&&Math.abs(p-m)<.01){if(Math.abs(u+f)<.1&&Math.abs(h+g)<.1&&Math.abs(p+m)<.1&&Math.abs(l+d+_-3)<.1)return this.set(1,0,0,0),this;n=Math.PI;const x=(l+1)/2,M=(d+1)/2,b=(_+1)/2,w=(u+f)/4,A=(h+g)/4,I=(p+m)/4;return x>M&&x>b?x<.01?(i=0,o=.707106781,s=.707106781):(i=Math.sqrt(x),o=w/i,s=A/i):M>b?M<.01?(i=.707106781,o=0,s=.707106781):(o=Math.sqrt(M),i=w/o,s=I/o):b<.01?(i=.707106781,o=.707106781,s=0):(s=Math.sqrt(b),i=A/s,o=I/s),this.set(i,o,s,n),this}let S=Math.sqrt((m-p)*(m-p)+(h-g)*(h-g)+(f-u)*(f-u));return Math.abs(S)<.001&&(S=1),this.x=(m-p)/S,this.y=(h-g)/S,this.z=(f-u)/S,this.w=Math.acos((l+d+_-1)/2),this}setFromMatrixPosition(t){const n=t.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this.w=n[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this.w=Math.max(t.w,Math.min(n.w,this.w)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this.w=Math.max(t,Math.min(n,this.w)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this.w+=(t.w-this.w)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this.w=t.w+(n.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this.w=t[n+3],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t[n+3]=this.w,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this.w=t.getW(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class sS extends us{constructor(t=1,n=1,i={}){super(),this.isRenderTarget=!0,this.width=t,this.height=n,this.depth=1,this.scissor=new ne(0,0,t,n),this.scissorTest=!1,this.viewport=new ne(0,0,t,n);const o={width:t,height:n,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:_e,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);const s=new Re(o,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);s.flipY=!1,s.generateMipmaps=i.generateMipmaps,s.internalFormat=i.internalFormat,this.textures=[];const r=i.count;for(let a=0;a<r;a++)this.textures[a]=s.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,n,i=1){if(this.width!==t||this.height!==n||this.depth!==i){this.width=t,this.height=n,this.depth=i;for(let o=0,s=this.textures.length;o<s;o++)this.textures[o].image.width=t,this.textures[o].image.height=n,this.textures[o].image.depth=i;this.dispose()}this.viewport.set(0,0,t,n),this.scissor.set(0,0,t,n)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let i=0,o=t.textures.length;i<o;i++)this.textures[i]=t.textures[i].clone(),this.textures[i].isRenderTargetTexture=!0;const n=Object.assign({},t.texture.image);return this.texture.source=new Sg(n),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class wi extends sS{constructor(t=1,n=1,i={}){super(t,n,i),this.isWebGLRenderTarget=!0}}class vg extends Re{constructor(t=null,n=1,i=1,o=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:n,height:i,depth:o},this.magFilter=ze,this.minFilter=ze,this.wrapR=Vi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class rS extends Re{constructor(t=null,n=1,i=1,o=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:n,height:i,depth:o},this.magFilter=ze,this.minFilter=ze,this.wrapR=Vi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class to{constructor(t=0,n=0,i=0,o=1){this.isQuaternion=!0,this._x=t,this._y=n,this._z=i,this._w=o}static slerpFlat(t,n,i,o,s,r,a){let c=i[o+0],l=i[o+1],u=i[o+2],h=i[o+3];const f=s[r+0],d=s[r+1],p=s[r+2],g=s[r+3];if(a===0){t[n+0]=c,t[n+1]=l,t[n+2]=u,t[n+3]=h;return}if(a===1){t[n+0]=f,t[n+1]=d,t[n+2]=p,t[n+3]=g;return}if(h!==g||c!==f||l!==d||u!==p){let m=1-a;const _=c*f+l*d+u*p+h*g,S=_>=0?1:-1,x=1-_*_;if(x>Number.EPSILON){const b=Math.sqrt(x),w=Math.atan2(b,_*S);m=Math.sin(m*w)/b,a=Math.sin(a*w)/b}const M=a*S;if(c=c*m+f*M,l=l*m+d*M,u=u*m+p*M,h=h*m+g*M,m===1-a){const b=1/Math.sqrt(c*c+l*l+u*u+h*h);c*=b,l*=b,u*=b,h*=b}}t[n]=c,t[n+1]=l,t[n+2]=u,t[n+3]=h}static multiplyQuaternionsFlat(t,n,i,o,s,r){const a=i[o],c=i[o+1],l=i[o+2],u=i[o+3],h=s[r],f=s[r+1],d=s[r+2],p=s[r+3];return t[n]=a*p+u*h+c*d-l*f,t[n+1]=c*p+u*f+l*h-a*d,t[n+2]=l*p+u*d+a*f-c*h,t[n+3]=u*p-a*h-c*f-l*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,n,i,o){return this._x=t,this._y=n,this._z=i,this._w=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,n=!0){const i=t._x,o=t._y,s=t._z,r=t._order,a=Math.cos,c=Math.sin,l=a(i/2),u=a(o/2),h=a(s/2),f=c(i/2),d=c(o/2),p=c(s/2);switch(r){case"XYZ":this._x=f*u*h+l*d*p,this._y=l*d*h-f*u*p,this._z=l*u*p+f*d*h,this._w=l*u*h-f*d*p;break;case"YXZ":this._x=f*u*h+l*d*p,this._y=l*d*h-f*u*p,this._z=l*u*p-f*d*h,this._w=l*u*h+f*d*p;break;case"ZXY":this._x=f*u*h-l*d*p,this._y=l*d*h+f*u*p,this._z=l*u*p+f*d*h,this._w=l*u*h-f*d*p;break;case"ZYX":this._x=f*u*h-l*d*p,this._y=l*d*h+f*u*p,this._z=l*u*p-f*d*h,this._w=l*u*h+f*d*p;break;case"YZX":this._x=f*u*h+l*d*p,this._y=l*d*h+f*u*p,this._z=l*u*p-f*d*h,this._w=l*u*h-f*d*p;break;case"XZY":this._x=f*u*h-l*d*p,this._y=l*d*h-f*u*p,this._z=l*u*p+f*d*h,this._w=l*u*h+f*d*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+r)}return n===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,n){const i=n/2,o=Math.sin(i);return this._x=t.x*o,this._y=t.y*o,this._z=t.z*o,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){const n=t.elements,i=n[0],o=n[4],s=n[8],r=n[1],a=n[5],c=n[9],l=n[2],u=n[6],h=n[10],f=i+a+h;if(f>0){const d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(u-c)*d,this._y=(s-l)*d,this._z=(r-o)*d}else if(i>a&&i>h){const d=2*Math.sqrt(1+i-a-h);this._w=(u-c)/d,this._x=.25*d,this._y=(o+r)/d,this._z=(s+l)/d}else if(a>h){const d=2*Math.sqrt(1+a-i-h);this._w=(s-l)/d,this._x=(o+r)/d,this._y=.25*d,this._z=(c+u)/d}else{const d=2*Math.sqrt(1+h-i-a);this._w=(r-o)/d,this._x=(s+l)/d,this._y=(c+u)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,n){let i=t.dot(n)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*n.z-t.z*n.y,this._y=t.z*n.x-t.x*n.z,this._z=t.x*n.y-t.y*n.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(ke(this.dot(t),-1,1)))}rotateTowards(t,n){const i=this.angleTo(t);if(i===0)return this;const o=Math.min(1,n/i);return this.slerp(t,o),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,n){const i=t._x,o=t._y,s=t._z,r=t._w,a=n._x,c=n._y,l=n._z,u=n._w;return this._x=i*u+r*a+o*l-s*c,this._y=o*u+r*c+s*a-i*l,this._z=s*u+r*l+i*c-o*a,this._w=r*u-i*a-o*c-s*l,this._onChangeCallback(),this}slerp(t,n){if(n===0)return this;if(n===1)return this.copy(t);const i=this._x,o=this._y,s=this._z,r=this._w;let a=r*t._w+i*t._x+o*t._y+s*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=r,this._x=i,this._y=o,this._z=s,this;const c=1-a*a;if(c<=Number.EPSILON){const d=1-n;return this._w=d*r+n*this._w,this._x=d*i+n*this._x,this._y=d*o+n*this._y,this._z=d*s+n*this._z,this.normalize(),this}const l=Math.sqrt(c),u=Math.atan2(l,a),h=Math.sin((1-n)*u)/l,f=Math.sin(n*u)/l;return this._w=r*h+this._w*f,this._x=i*h+this._x*f,this._y=o*h+this._y*f,this._z=s*h+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,n,i){return this.copy(t).slerp(n,i)}random(){const t=2*Math.PI*Math.random(),n=2*Math.PI*Math.random(),i=Math.random(),o=Math.sqrt(1-i),s=Math.sqrt(i);return this.set(o*Math.sin(t),o*Math.cos(t),s*Math.sin(n),s*Math.cos(n))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,n=0){return this._x=t[n],this._y=t[n+1],this._z=t[n+2],this._w=t[n+3],this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._w,t}fromBufferAttribute(t,n){return this._x=t.getX(n),this._y=t.getY(n),this._z=t.getZ(n),this._w=t.getW(n),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class L{constructor(t=0,n=0,i=0){L.prototype.isVector3=!0,this.x=t,this.y=n,this.z=i}set(t,n,i){return i===void 0&&(i=this.z),this.x=t,this.y=n,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,n){return this.x=t.x*n.x,this.y=t.y*n.y,this.z=t.z*n.z,this}applyEuler(t){return this.applyQuaternion(td.setFromEuler(t))}applyAxisAngle(t,n){return this.applyQuaternion(td.setFromAxisAngle(t,n))}applyMatrix3(t){const n=this.x,i=this.y,o=this.z,s=t.elements;return this.x=s[0]*n+s[3]*i+s[6]*o,this.y=s[1]*n+s[4]*i+s[7]*o,this.z=s[2]*n+s[5]*i+s[8]*o,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const n=this.x,i=this.y,o=this.z,s=t.elements,r=1/(s[3]*n+s[7]*i+s[11]*o+s[15]);return this.x=(s[0]*n+s[4]*i+s[8]*o+s[12])*r,this.y=(s[1]*n+s[5]*i+s[9]*o+s[13])*r,this.z=(s[2]*n+s[6]*i+s[10]*o+s[14])*r,this}applyQuaternion(t){const n=this.x,i=this.y,o=this.z,s=t.x,r=t.y,a=t.z,c=t.w,l=2*(r*o-a*i),u=2*(a*n-s*o),h=2*(s*i-r*n);return this.x=n+c*l+r*h-a*u,this.y=i+c*u+a*l-s*h,this.z=o+c*h+s*u-r*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const n=this.x,i=this.y,o=this.z,s=t.elements;return this.x=s[0]*n+s[4]*i+s[8]*o,this.y=s[1]*n+s[5]*i+s[9]*o,this.z=s[2]*n+s[6]*i+s[10]*o,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,n){const i=t.x,o=t.y,s=t.z,r=n.x,a=n.y,c=n.z;return this.x=o*c-s*a,this.y=s*r-i*c,this.z=i*a-o*r,this}projectOnVector(t){const n=t.lengthSq();if(n===0)return this.set(0,0,0);const i=t.dot(this)/n;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Gc.copy(this).projectOnVector(t),this.sub(Gc)}reflect(t){return this.sub(Gc.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(ke(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y,o=this.z-t.z;return n*n+i*i+o*o}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,n,i){const o=Math.sin(n)*t;return this.x=o*Math.sin(i),this.y=Math.cos(n)*t,this.z=o*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,n,i){return this.x=t*Math.sin(n),this.y=i,this.z=t*Math.cos(n),this}setFromMatrixPosition(t){const n=t.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this}setFromMatrixScale(t){const n=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),o=this.setFromMatrixColumn(t,2).length();return this.x=n,this.y=i,this.z=o,this}setFromMatrixColumn(t,n){return this.fromArray(t.elements,n*4)}setFromMatrix3Column(t,n){return this.fromArray(t.elements,n*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,n=Math.random()*2-1,i=Math.sqrt(1-n*n);return this.x=i*Math.cos(t),this.y=n,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Gc=new L,td=new to;class eo{constructor(t=new L(1/0,1/0,1/0),n=new L(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=n}set(t,n){return this.min.copy(t),this.max.copy(n),this}setFromArray(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n+=3)this.expandByPoint(mn.fromArray(t,n));return this}setFromBufferAttribute(t){this.makeEmpty();for(let n=0,i=t.count;n<i;n++)this.expandByPoint(mn.fromBufferAttribute(t,n));return this}setFromPoints(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n++)this.expandByPoint(t[n]);return this}setFromCenterAndSize(t,n){const i=mn.copy(n).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,n=!1){return this.makeEmpty(),this.expandByObject(t,n)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,n=!1){t.updateWorldMatrix(!1,!1);const i=t.geometry;if(i!==void 0){const s=i.getAttribute("position");if(n===!0&&s!==void 0&&t.isInstancedMesh!==!0)for(let r=0,a=s.count;r<a;r++)t.isMesh===!0?t.getVertexPosition(r,mn):mn.fromBufferAttribute(s,r),mn.applyMatrix4(t.matrixWorld),this.expandByPoint(mn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Tr.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Tr.copy(i.boundingBox)),Tr.applyMatrix4(t.matrixWorld),this.union(Tr)}const o=t.children;for(let s=0,r=o.length;s<r;s++)this.expandByObject(o[s],n);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,n){return n.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,mn),mn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let n,i;return t.normal.x>0?(n=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(n=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(n+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(n+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(n+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(n+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),n<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Ms),wr.subVectors(this.max,Ms),uo.subVectors(t.a,Ms),ho.subVectors(t.b,Ms),fo.subVectors(t.c,Ms),ii.subVectors(ho,uo),oi.subVectors(fo,ho),Pi.subVectors(uo,fo);let n=[0,-ii.z,ii.y,0,-oi.z,oi.y,0,-Pi.z,Pi.y,ii.z,0,-ii.x,oi.z,0,-oi.x,Pi.z,0,-Pi.x,-ii.y,ii.x,0,-oi.y,oi.x,0,-Pi.y,Pi.x,0];return!Wc(n,uo,ho,fo,wr)||(n=[1,0,0,0,1,0,0,0,1],!Wc(n,uo,ho,fo,wr))?!1:(Ar.crossVectors(ii,oi),n=[Ar.x,Ar.y,Ar.z],Wc(n,uo,ho,fo,wr))}clampPoint(t,n){return n.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,mn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(mn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Gn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Gn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Gn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Gn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Gn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Gn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Gn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Gn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Gn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const Gn=[new L,new L,new L,new L,new L,new L,new L,new L],mn=new L,Tr=new eo,uo=new L,ho=new L,fo=new L,ii=new L,oi=new L,Pi=new L,Ms=new L,wr=new L,Ar=new L,Li=new L;function Wc(e,t,n,i,o){for(let s=0,r=e.length-3;s<=r;s+=3){Li.fromArray(e,s);const a=o.x*Math.abs(Li.x)+o.y*Math.abs(Li.y)+o.z*Math.abs(Li.z),c=t.dot(Li),l=n.dot(Li),u=i.dot(Li);if(Math.max(-Math.max(c,l,u),Math.min(c,l,u))>a)return!1}return!0}const aS=new eo,xs=new L,Vc=new L;class no{constructor(t=new L,n=-1){this.isSphere=!0,this.center=t,this.radius=n}set(t,n){return this.center.copy(t),this.radius=n,this}setFromPoints(t,n){const i=this.center;n!==void 0?i.copy(n):aS.setFromPoints(t).getCenter(i);let o=0;for(let s=0,r=t.length;s<r;s++)o=Math.max(o,i.distanceToSquared(t[s]));return this.radius=Math.sqrt(o),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const n=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=n*n}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,n){const i=this.center.distanceToSquared(t);return n.copy(t),i>this.radius*this.radius&&(n.sub(this.center).normalize(),n.multiplyScalar(this.radius).add(this.center)),n}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;xs.subVectors(t,this.center);const n=xs.lengthSq();if(n>this.radius*this.radius){const i=Math.sqrt(n),o=(i-this.radius)*.5;this.center.addScaledVector(xs,o/i),this.radius+=o}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Vc.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(xs.copy(t.center).add(Vc)),this.expandByPoint(xs.copy(t.center).sub(Vc))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const Wn=new L,Xc=new L,br=new L,si=new L,Yc=new L,Rr=new L,$c=new L;class xc{constructor(t=new L,n=new L(0,0,-1)){this.origin=t,this.direction=n}set(t,n){return this.origin.copy(t),this.direction.copy(n),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,n){return n.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Wn)),this}closestPointToPoint(t,n){n.subVectors(t,this.origin);const i=n.dot(this.direction);return i<0?n.copy(this.origin):n.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const n=Wn.subVectors(t,this.origin).dot(this.direction);return n<0?this.origin.distanceToSquared(t):(Wn.copy(this.origin).addScaledVector(this.direction,n),Wn.distanceToSquared(t))}distanceSqToSegment(t,n,i,o){Xc.copy(t).add(n).multiplyScalar(.5),br.copy(n).sub(t).normalize(),si.copy(this.origin).sub(Xc);const s=t.distanceTo(n)*.5,r=-this.direction.dot(br),a=si.dot(this.direction),c=-si.dot(br),l=si.lengthSq(),u=Math.abs(1-r*r);let h,f,d,p;if(u>0)if(h=r*c-a,f=r*a-c,p=s*u,h>=0)if(f>=-p)if(f<=p){const g=1/u;h*=g,f*=g,d=h*(h+r*f+2*a)+f*(r*h+f+2*c)+l}else f=s,h=Math.max(0,-(r*f+a)),d=-h*h+f*(f+2*c)+l;else f=-s,h=Math.max(0,-(r*f+a)),d=-h*h+f*(f+2*c)+l;else f<=-p?(h=Math.max(0,-(-r*s+a)),f=h>0?-s:Math.min(Math.max(-s,-c),s),d=-h*h+f*(f+2*c)+l):f<=p?(h=0,f=Math.min(Math.max(-s,-c),s),d=f*(f+2*c)+l):(h=Math.max(0,-(r*s+a)),f=h>0?s:Math.min(Math.max(-s,-c),s),d=-h*h+f*(f+2*c)+l);else f=r>0?-s:s,h=Math.max(0,-(r*f+a)),d=-h*h+f*(f+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,h),o&&o.copy(Xc).addScaledVector(br,f),d}intersectSphere(t,n){Wn.subVectors(t.center,this.origin);const i=Wn.dot(this.direction),o=Wn.dot(Wn)-i*i,s=t.radius*t.radius;if(o>s)return null;const r=Math.sqrt(s-o),a=i-r,c=i+r;return c<0?null:a<0?this.at(c,n):this.at(a,n)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const n=t.normal.dot(this.direction);if(n===0)return t.distanceToPoint(this.origin)===0?0:null;const i=-(this.origin.dot(t.normal)+t.constant)/n;return i>=0?i:null}intersectPlane(t,n){const i=this.distanceToPlane(t);return i===null?null:this.at(i,n)}intersectsPlane(t){const n=t.distanceToPoint(this.origin);return n===0||t.normal.dot(this.direction)*n<0}intersectBox(t,n){let i,o,s,r,a,c;const l=1/this.direction.x,u=1/this.direction.y,h=1/this.direction.z,f=this.origin;return l>=0?(i=(t.min.x-f.x)*l,o=(t.max.x-f.x)*l):(i=(t.max.x-f.x)*l,o=(t.min.x-f.x)*l),u>=0?(s=(t.min.y-f.y)*u,r=(t.max.y-f.y)*u):(s=(t.max.y-f.y)*u,r=(t.min.y-f.y)*u),i>r||s>o||((s>i||isNaN(i))&&(i=s),(r<o||isNaN(o))&&(o=r),h>=0?(a=(t.min.z-f.z)*h,c=(t.max.z-f.z)*h):(a=(t.max.z-f.z)*h,c=(t.min.z-f.z)*h),i>c||a>o)||((a>i||i!==i)&&(i=a),(c<o||o!==o)&&(o=c),o<0)?null:this.at(i>=0?i:o,n)}intersectsBox(t){return this.intersectBox(t,Wn)!==null}intersectTriangle(t,n,i,o,s){Yc.subVectors(n,t),Rr.subVectors(i,t),$c.crossVectors(Yc,Rr);let r=this.direction.dot($c),a;if(r>0){if(o)return null;a=1}else if(r<0)a=-1,r=-r;else return null;si.subVectors(this.origin,t);const c=a*this.direction.dot(Rr.crossVectors(si,Rr));if(c<0)return null;const l=a*this.direction.dot(Yc.cross(si));if(l<0||c+l>r)return null;const u=-a*si.dot($c);return u<0?null:this.at(u/r,s)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class Zt{constructor(t,n,i,o,s,r,a,c,l,u,h,f,d,p,g,m){Zt.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,n,i,o,s,r,a,c,l,u,h,f,d,p,g,m)}set(t,n,i,o,s,r,a,c,l,u,h,f,d,p,g,m){const _=this.elements;return _[0]=t,_[4]=n,_[8]=i,_[12]=o,_[1]=s,_[5]=r,_[9]=a,_[13]=c,_[2]=l,_[6]=u,_[10]=h,_[14]=f,_[3]=d,_[7]=p,_[11]=g,_[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Zt().fromArray(this.elements)}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],n[9]=i[9],n[10]=i[10],n[11]=i[11],n[12]=i[12],n[13]=i[13],n[14]=i[14],n[15]=i[15],this}copyPosition(t){const n=this.elements,i=t.elements;return n[12]=i[12],n[13]=i[13],n[14]=i[14],this}setFromMatrix3(t){const n=t.elements;return this.set(n[0],n[3],n[6],0,n[1],n[4],n[7],0,n[2],n[5],n[8],0,0,0,0,1),this}extractBasis(t,n,i){return t.setFromMatrixColumn(this,0),n.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,n,i){return this.set(t.x,n.x,i.x,0,t.y,n.y,i.y,0,t.z,n.z,i.z,0,0,0,0,1),this}extractRotation(t){const n=this.elements,i=t.elements,o=1/po.setFromMatrixColumn(t,0).length(),s=1/po.setFromMatrixColumn(t,1).length(),r=1/po.setFromMatrixColumn(t,2).length();return n[0]=i[0]*o,n[1]=i[1]*o,n[2]=i[2]*o,n[3]=0,n[4]=i[4]*s,n[5]=i[5]*s,n[6]=i[6]*s,n[7]=0,n[8]=i[8]*r,n[9]=i[9]*r,n[10]=i[10]*r,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromEuler(t){const n=this.elements,i=t.x,o=t.y,s=t.z,r=Math.cos(i),a=Math.sin(i),c=Math.cos(o),l=Math.sin(o),u=Math.cos(s),h=Math.sin(s);if(t.order==="XYZ"){const f=r*u,d=r*h,p=a*u,g=a*h;n[0]=c*u,n[4]=-c*h,n[8]=l,n[1]=d+p*l,n[5]=f-g*l,n[9]=-a*c,n[2]=g-f*l,n[6]=p+d*l,n[10]=r*c}else if(t.order==="YXZ"){const f=c*u,d=c*h,p=l*u,g=l*h;n[0]=f+g*a,n[4]=p*a-d,n[8]=r*l,n[1]=r*h,n[5]=r*u,n[9]=-a,n[2]=d*a-p,n[6]=g+f*a,n[10]=r*c}else if(t.order==="ZXY"){const f=c*u,d=c*h,p=l*u,g=l*h;n[0]=f-g*a,n[4]=-r*h,n[8]=p+d*a,n[1]=d+p*a,n[5]=r*u,n[9]=g-f*a,n[2]=-r*l,n[6]=a,n[10]=r*c}else if(t.order==="ZYX"){const f=r*u,d=r*h,p=a*u,g=a*h;n[0]=c*u,n[4]=p*l-d,n[8]=f*l+g,n[1]=c*h,n[5]=g*l+f,n[9]=d*l-p,n[2]=-l,n[6]=a*c,n[10]=r*c}else if(t.order==="YZX"){const f=r*c,d=r*l,p=a*c,g=a*l;n[0]=c*u,n[4]=g-f*h,n[8]=p*h+d,n[1]=h,n[5]=r*u,n[9]=-a*u,n[2]=-l*u,n[6]=d*h+p,n[10]=f-g*h}else if(t.order==="XZY"){const f=r*c,d=r*l,p=a*c,g=a*l;n[0]=c*u,n[4]=-h,n[8]=l*u,n[1]=f*h+g,n[5]=r*u,n[9]=d*h-p,n[2]=p*h-d,n[6]=a*u,n[10]=g*h+f}return n[3]=0,n[7]=0,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromQuaternion(t){return this.compose(cS,t,lS)}lookAt(t,n,i){const o=this.elements;return qe.subVectors(t,n),qe.lengthSq()===0&&(qe.z=1),qe.normalize(),ri.crossVectors(i,qe),ri.lengthSq()===0&&(Math.abs(i.z)===1?qe.x+=1e-4:qe.z+=1e-4,qe.normalize(),ri.crossVectors(i,qe)),ri.normalize(),Cr.crossVectors(qe,ri),o[0]=ri.x,o[4]=Cr.x,o[8]=qe.x,o[1]=ri.y,o[5]=Cr.y,o[9]=qe.y,o[2]=ri.z,o[6]=Cr.z,o[10]=qe.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,o=n.elements,s=this.elements,r=i[0],a=i[4],c=i[8],l=i[12],u=i[1],h=i[5],f=i[9],d=i[13],p=i[2],g=i[6],m=i[10],_=i[14],S=i[3],x=i[7],M=i[11],b=i[15],w=o[0],A=o[4],I=o[8],E=o[12],v=o[1],C=o[5],F=o[9],U=o[13],B=o[2],Y=o[6],W=o[10],K=o[14],G=o[3],et=o[7],ut=o[11],Mt=o[15];return s[0]=r*w+a*v+c*B+l*G,s[4]=r*A+a*C+c*Y+l*et,s[8]=r*I+a*F+c*W+l*ut,s[12]=r*E+a*U+c*K+l*Mt,s[1]=u*w+h*v+f*B+d*G,s[5]=u*A+h*C+f*Y+d*et,s[9]=u*I+h*F+f*W+d*ut,s[13]=u*E+h*U+f*K+d*Mt,s[2]=p*w+g*v+m*B+_*G,s[6]=p*A+g*C+m*Y+_*et,s[10]=p*I+g*F+m*W+_*ut,s[14]=p*E+g*U+m*K+_*Mt,s[3]=S*w+x*v+M*B+b*G,s[7]=S*A+x*C+M*Y+b*et,s[11]=S*I+x*F+M*W+b*ut,s[15]=S*E+x*U+M*K+b*Mt,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[4]*=t,n[8]*=t,n[12]*=t,n[1]*=t,n[5]*=t,n[9]*=t,n[13]*=t,n[2]*=t,n[6]*=t,n[10]*=t,n[14]*=t,n[3]*=t,n[7]*=t,n[11]*=t,n[15]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[4],o=t[8],s=t[12],r=t[1],a=t[5],c=t[9],l=t[13],u=t[2],h=t[6],f=t[10],d=t[14],p=t[3],g=t[7],m=t[11],_=t[15];return p*(+s*c*h-o*l*h-s*a*f+i*l*f+o*a*d-i*c*d)+g*(+n*c*d-n*l*f+s*r*f-o*r*d+o*l*u-s*c*u)+m*(+n*l*h-n*a*d-s*r*h+i*r*d+s*a*u-i*l*u)+_*(-o*a*u-n*c*h+n*a*f+o*r*h-i*r*f+i*c*u)}transpose(){const t=this.elements;let n;return n=t[1],t[1]=t[4],t[4]=n,n=t[2],t[2]=t[8],t[8]=n,n=t[6],t[6]=t[9],t[9]=n,n=t[3],t[3]=t[12],t[12]=n,n=t[7],t[7]=t[13],t[13]=n,n=t[11],t[11]=t[14],t[14]=n,this}setPosition(t,n,i){const o=this.elements;return t.isVector3?(o[12]=t.x,o[13]=t.y,o[14]=t.z):(o[12]=t,o[13]=n,o[14]=i),this}invert(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8],h=t[9],f=t[10],d=t[11],p=t[12],g=t[13],m=t[14],_=t[15],S=h*m*l-g*f*l+g*c*d-a*m*d-h*c*_+a*f*_,x=p*f*l-u*m*l-p*c*d+r*m*d+u*c*_-r*f*_,M=u*g*l-p*h*l+p*a*d-r*g*d-u*a*_+r*h*_,b=p*h*c-u*g*c-p*a*f+r*g*f+u*a*m-r*h*m,w=n*S+i*x+o*M+s*b;if(w===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const A=1/w;return t[0]=S*A,t[1]=(g*f*s-h*m*s-g*o*d+i*m*d+h*o*_-i*f*_)*A,t[2]=(a*m*s-g*c*s+g*o*l-i*m*l-a*o*_+i*c*_)*A,t[3]=(h*c*s-a*f*s-h*o*l+i*f*l+a*o*d-i*c*d)*A,t[4]=x*A,t[5]=(u*m*s-p*f*s+p*o*d-n*m*d-u*o*_+n*f*_)*A,t[6]=(p*c*s-r*m*s-p*o*l+n*m*l+r*o*_-n*c*_)*A,t[7]=(r*f*s-u*c*s+u*o*l-n*f*l-r*o*d+n*c*d)*A,t[8]=M*A,t[9]=(p*h*s-u*g*s-p*i*d+n*g*d+u*i*_-n*h*_)*A,t[10]=(r*g*s-p*a*s+p*i*l-n*g*l-r*i*_+n*a*_)*A,t[11]=(u*a*s-r*h*s-u*i*l+n*h*l+r*i*d-n*a*d)*A,t[12]=b*A,t[13]=(u*g*o-p*h*o+p*i*f-n*g*f-u*i*m+n*h*m)*A,t[14]=(p*a*o-r*g*o-p*i*c+n*g*c+r*i*m-n*a*m)*A,t[15]=(r*h*o-u*a*o+u*i*c-n*h*c-r*i*f+n*a*f)*A,this}scale(t){const n=this.elements,i=t.x,o=t.y,s=t.z;return n[0]*=i,n[4]*=o,n[8]*=s,n[1]*=i,n[5]*=o,n[9]*=s,n[2]*=i,n[6]*=o,n[10]*=s,n[3]*=i,n[7]*=o,n[11]*=s,this}getMaxScaleOnAxis(){const t=this.elements,n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],o=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(n,i,o))}makeTranslation(t,n,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,n,0,0,1,i,0,0,0,1),this}makeRotationX(t){const n=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,n,-i,0,0,i,n,0,0,0,0,1),this}makeRotationY(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,0,i,0,0,1,0,0,-i,0,n,0,0,0,0,1),this}makeRotationZ(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,0,i,n,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,n){const i=Math.cos(n),o=Math.sin(n),s=1-i,r=t.x,a=t.y,c=t.z,l=s*r,u=s*a;return this.set(l*r+i,l*a-o*c,l*c+o*a,0,l*a+o*c,u*a+i,u*c-o*r,0,l*c-o*a,u*c+o*r,s*c*c+i,0,0,0,0,1),this}makeScale(t,n,i){return this.set(t,0,0,0,0,n,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,n,i,o,s,r){return this.set(1,i,s,0,t,1,r,0,n,o,1,0,0,0,0,1),this}compose(t,n,i){const o=this.elements,s=n._x,r=n._y,a=n._z,c=n._w,l=s+s,u=r+r,h=a+a,f=s*l,d=s*u,p=s*h,g=r*u,m=r*h,_=a*h,S=c*l,x=c*u,M=c*h,b=i.x,w=i.y,A=i.z;return o[0]=(1-(g+_))*b,o[1]=(d+M)*b,o[2]=(p-x)*b,o[3]=0,o[4]=(d-M)*w,o[5]=(1-(f+_))*w,o[6]=(m+S)*w,o[7]=0,o[8]=(p+x)*A,o[9]=(m-S)*A,o[10]=(1-(f+g))*A,o[11]=0,o[12]=t.x,o[13]=t.y,o[14]=t.z,o[15]=1,this}decompose(t,n,i){const o=this.elements;let s=po.set(o[0],o[1],o[2]).length();const r=po.set(o[4],o[5],o[6]).length(),a=po.set(o[8],o[9],o[10]).length();this.determinant()<0&&(s=-s),t.x=o[12],t.y=o[13],t.z=o[14],gn.copy(this);const l=1/s,u=1/r,h=1/a;return gn.elements[0]*=l,gn.elements[1]*=l,gn.elements[2]*=l,gn.elements[4]*=u,gn.elements[5]*=u,gn.elements[6]*=u,gn.elements[8]*=h,gn.elements[9]*=h,gn.elements[10]*=h,n.setFromRotationMatrix(gn),i.x=s,i.y=r,i.z=a,this}makePerspective(t,n,i,o,s,r,a=qn){const c=this.elements,l=2*s/(n-t),u=2*s/(i-o),h=(n+t)/(n-t),f=(i+o)/(i-o);let d,p;if(a===qn)d=-(r+s)/(r-s),p=-2*r*s/(r-s);else if(a===Na)d=-r/(r-s),p=-r*s/(r-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=l,c[4]=0,c[8]=h,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=d,c[14]=p,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,n,i,o,s,r,a=qn){const c=this.elements,l=1/(n-t),u=1/(i-o),h=1/(r-s),f=(n+t)*l,d=(i+o)*u;let p,g;if(a===qn)p=(r+s)*h,g=-2*h;else if(a===Na)p=s*h,g=-1*h;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-f,c[1]=0,c[5]=2*u,c[9]=0,c[13]=-d,c[2]=0,c[6]=0,c[10]=g,c[14]=-p,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){const n=this.elements,i=t.elements;for(let o=0;o<16;o++)if(n[o]!==i[o])return!1;return!0}fromArray(t,n=0){for(let i=0;i<16;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t[n+9]=i[9],t[n+10]=i[10],t[n+11]=i[11],t[n+12]=i[12],t[n+13]=i[13],t[n+14]=i[14],t[n+15]=i[15],t}}const po=new L,gn=new Zt,cS=new L(0,0,0),lS=new L(1,1,1),ri=new L,Cr=new L,qe=new L,ed=new Zt,nd=new to;class An{constructor(t=0,n=0,i=0,o=An.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=i,this._order=o}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,n,i,o=this._order){return this._x=t,this._y=n,this._z=i,this._order=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,n=this._order,i=!0){const o=t.elements,s=o[0],r=o[4],a=o[8],c=o[1],l=o[5],u=o[9],h=o[2],f=o[6],d=o[10];switch(n){case"XYZ":this._y=Math.asin(ke(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,d),this._z=Math.atan2(-r,s)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-ke(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-h,s),this._z=0);break;case"ZXY":this._x=Math.asin(ke(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-h,d),this._z=Math.atan2(-r,l)):(this._y=0,this._z=Math.atan2(c,s));break;case"ZYX":this._y=Math.asin(-ke(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,s)):(this._x=0,this._z=Math.atan2(-r,l));break;case"YZX":this._z=Math.asin(ke(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,l),this._y=Math.atan2(-h,s)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-ke(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(a,s)):(this._x=Math.atan2(-u,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+n)}return this._order=n,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,n,i){return ed.makeRotationFromQuaternion(t),this.setFromRotationMatrix(ed,n,i)}setFromVector3(t,n=this._order){return this.set(t.x,t.y,t.z,n)}reorder(t){return nd.setFromEuler(this),this.setFromQuaternion(nd,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}An.DEFAULT_ORDER="XYZ";class Nh{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let uS=0;const id=new L,mo=new to,Vn=new Zt,Ir=new L,Ss=new L,hS=new L,fS=new to,od=new L(1,0,0),sd=new L(0,1,0),rd=new L(0,0,1),ad={type:"added"},dS={type:"removed"},go={type:"childadded",child:null},Kc={type:"childremoved",child:null};class ge extends us{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:uS++}),this.uuid=Jn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=ge.DEFAULT_UP.clone();const t=new L,n=new An,i=new to,o=new L(1,1,1);function s(){i.setFromEuler(n,!1)}function r(){n.setFromQuaternion(i,void 0,!1)}n._onChange(s),i._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:o},modelViewMatrix:{value:new Zt},normalMatrix:{value:new Ot}}),this.matrix=new Zt,this.matrixWorld=new Zt,this.matrixAutoUpdate=ge.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=ge.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Nh,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,n){this.quaternion.setFromAxisAngle(t,n)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,n){return mo.setFromAxisAngle(t,n),this.quaternion.multiply(mo),this}rotateOnWorldAxis(t,n){return mo.setFromAxisAngle(t,n),this.quaternion.premultiply(mo),this}rotateX(t){return this.rotateOnAxis(od,t)}rotateY(t){return this.rotateOnAxis(sd,t)}rotateZ(t){return this.rotateOnAxis(rd,t)}translateOnAxis(t,n){return id.copy(t).applyQuaternion(this.quaternion),this.position.add(id.multiplyScalar(n)),this}translateX(t){return this.translateOnAxis(od,t)}translateY(t){return this.translateOnAxis(sd,t)}translateZ(t){return this.translateOnAxis(rd,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Vn.copy(this.matrixWorld).invert())}lookAt(t,n,i){t.isVector3?Ir.copy(t):Ir.set(t,n,i);const o=this.parent;this.updateWorldMatrix(!0,!1),Ss.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Vn.lookAt(Ss,Ir,this.up):Vn.lookAt(Ir,Ss,this.up),this.quaternion.setFromRotationMatrix(Vn),o&&(Vn.extractRotation(o.matrixWorld),mo.setFromRotationMatrix(Vn),this.quaternion.premultiply(mo.invert()))}add(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.add(arguments[n]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(ad),go.child=t,this.dispatchEvent(go),go.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}const n=this.children.indexOf(t);return n!==-1&&(t.parent=null,this.children.splice(n,1),t.dispatchEvent(dS),Kc.child=t,this.dispatchEvent(Kc),Kc.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Vn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Vn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Vn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(ad),go.child=t,this.dispatchEvent(go),go.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,n){if(this[t]===n)return this;for(let i=0,o=this.children.length;i<o;i++){const r=this.children[i].getObjectByProperty(t,n);if(r!==void 0)return r}}getObjectsByProperty(t,n,i=[]){this[t]===n&&i.push(this);const o=this.children;for(let s=0,r=o.length;s<r;s++)o[s].getObjectsByProperty(t,n,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ss,t,hS),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ss,fS,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const n=this.matrixWorld.elements;return t.set(n[8],n[9],n[10]).normalize()}raycast(){}traverse(t){t(this);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].traverseVisible(t)}traverseAncestors(t){const n=this.parent;n!==null&&(t(n),n.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].updateMatrixWorld(t)}updateWorldMatrix(t,n){const i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),n===!0){const o=this.children;for(let s=0,r=o.length;s<r;s++)o[s].updateWorldMatrix(!1,!0)}}toJSON(t){const n=t===void 0||typeof t=="string",i={};n&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const o={};o.uuid=this.uuid,o.type=this.type,this.name!==""&&(o.name=this.name),this.castShadow===!0&&(o.castShadow=!0),this.receiveShadow===!0&&(o.receiveShadow=!0),this.visible===!1&&(o.visible=!1),this.frustumCulled===!1&&(o.frustumCulled=!1),this.renderOrder!==0&&(o.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(o.userData=this.userData),o.layers=this.layers.mask,o.matrix=this.matrix.toArray(),o.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(o.matrixAutoUpdate=!1),this.isInstancedMesh&&(o.type="InstancedMesh",o.count=this.count,o.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(o.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(o.type="BatchedMesh",o.perObjectFrustumCulled=this.perObjectFrustumCulled,o.sortObjects=this.sortObjects,o.drawRanges=this._drawRanges,o.reservedRanges=this._reservedRanges,o.visibility=this._visibility,o.active=this._active,o.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),o.maxInstanceCount=this._maxInstanceCount,o.maxVertexCount=this._maxVertexCount,o.maxIndexCount=this._maxIndexCount,o.geometryInitialized=this._geometryInitialized,o.geometryCount=this._geometryCount,o.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(o.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(o.boundingSphere={center:o.boundingSphere.center.toArray(),radius:o.boundingSphere.radius}),this.boundingBox!==null&&(o.boundingBox={min:o.boundingBox.min.toArray(),max:o.boundingBox.max.toArray()}));function s(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?o.background=this.background.toJSON():this.background.isTexture&&(o.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(o.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){o.geometry=s(t.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const c=a.shapes;if(Array.isArray(c))for(let l=0,u=c.length;l<u;l++){const h=c[l];s(t.shapes,h)}else s(t.shapes,c)}}if(this.isSkinnedMesh&&(o.bindMode=this.bindMode,o.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),o.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(s(t.materials,this.material[c]));o.material=a}else o.material=s(t.materials,this.material);if(this.children.length>0){o.children=[];for(let a=0;a<this.children.length;a++)o.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){o.animations=[];for(let a=0;a<this.animations.length;a++){const c=this.animations[a];o.animations.push(s(t.animations,c))}}if(n){const a=r(t.geometries),c=r(t.materials),l=r(t.textures),u=r(t.images),h=r(t.shapes),f=r(t.skeletons),d=r(t.animations),p=r(t.nodes);a.length>0&&(i.geometries=a),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),u.length>0&&(i.images=u),h.length>0&&(i.shapes=h),f.length>0&&(i.skeletons=f),d.length>0&&(i.animations=d),p.length>0&&(i.nodes=p)}return i.object=o,i;function r(a){const c=[];for(const l in a){const u=a[l];delete u.metadata,c.push(u)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,n=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),n===!0)for(let i=0;i<t.children.length;i++){const o=t.children[i];this.add(o.clone())}return this}}ge.DEFAULT_UP=new L(0,1,0);ge.DEFAULT_MATRIX_AUTO_UPDATE=!0;ge.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const _n=new L,Xn=new L,qc=new L,Yn=new L,_o=new L,Mo=new L,cd=new L,Zc=new L,Jc=new L,Qc=new L,jc=new ne,tl=new ne,el=new ne;class an{constructor(t=new L,n=new L,i=new L){this.a=t,this.b=n,this.c=i}static getNormal(t,n,i,o){o.subVectors(i,n),_n.subVectors(t,n),o.cross(_n);const s=o.lengthSq();return s>0?o.multiplyScalar(1/Math.sqrt(s)):o.set(0,0,0)}static getBarycoord(t,n,i,o,s){_n.subVectors(o,n),Xn.subVectors(i,n),qc.subVectors(t,n);const r=_n.dot(_n),a=_n.dot(Xn),c=_n.dot(qc),l=Xn.dot(Xn),u=Xn.dot(qc),h=r*l-a*a;if(h===0)return s.set(0,0,0),null;const f=1/h,d=(l*c-a*u)*f,p=(r*u-a*c)*f;return s.set(1-d-p,p,d)}static containsPoint(t,n,i,o){return this.getBarycoord(t,n,i,o,Yn)===null?!1:Yn.x>=0&&Yn.y>=0&&Yn.x+Yn.y<=1}static getInterpolation(t,n,i,o,s,r,a,c){return this.getBarycoord(t,n,i,o,Yn)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(s,Yn.x),c.addScaledVector(r,Yn.y),c.addScaledVector(a,Yn.z),c)}static getInterpolatedAttribute(t,n,i,o,s,r){return jc.setScalar(0),tl.setScalar(0),el.setScalar(0),jc.fromBufferAttribute(t,n),tl.fromBufferAttribute(t,i),el.fromBufferAttribute(t,o),r.setScalar(0),r.addScaledVector(jc,s.x),r.addScaledVector(tl,s.y),r.addScaledVector(el,s.z),r}static isFrontFacing(t,n,i,o){return _n.subVectors(i,n),Xn.subVectors(t,n),_n.cross(Xn).dot(o)<0}set(t,n,i){return this.a.copy(t),this.b.copy(n),this.c.copy(i),this}setFromPointsAndIndices(t,n,i,o){return this.a.copy(t[n]),this.b.copy(t[i]),this.c.copy(t[o]),this}setFromAttributeAndIndices(t,n,i,o){return this.a.fromBufferAttribute(t,n),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,o),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return _n.subVectors(this.c,this.b),Xn.subVectors(this.a,this.b),_n.cross(Xn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return an.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return an.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,i,o,s){return an.getInterpolation(t,this.a,this.b,this.c,n,i,o,s)}containsPoint(t){return an.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return an.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,n){const i=this.a,o=this.b,s=this.c;let r,a;_o.subVectors(o,i),Mo.subVectors(s,i),Zc.subVectors(t,i);const c=_o.dot(Zc),l=Mo.dot(Zc);if(c<=0&&l<=0)return n.copy(i);Jc.subVectors(t,o);const u=_o.dot(Jc),h=Mo.dot(Jc);if(u>=0&&h<=u)return n.copy(o);const f=c*h-u*l;if(f<=0&&c>=0&&u<=0)return r=c/(c-u),n.copy(i).addScaledVector(_o,r);Qc.subVectors(t,s);const d=_o.dot(Qc),p=Mo.dot(Qc);if(p>=0&&d<=p)return n.copy(s);const g=d*l-c*p;if(g<=0&&l>=0&&p<=0)return a=l/(l-p),n.copy(i).addScaledVector(Mo,a);const m=u*p-d*h;if(m<=0&&h-u>=0&&d-p>=0)return cd.subVectors(s,o),a=(h-u)/(h-u+(d-p)),n.copy(o).addScaledVector(cd,a);const _=1/(m+g+f);return r=g*_,a=f*_,n.copy(i).addScaledVector(_o,r).addScaledVector(Mo,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const yg={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ai={h:0,s:0,l:0},Pr={h:0,s:0,l:0};function nl(e,t,n){return n<0&&(n+=1),n>1&&(n-=1),n<1/6?e+(t-e)*6*n:n<1/2?t:n<2/3?e+(t-e)*6*(2/3-n):e}class lt{constructor(t,n,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,n,i)}set(t,n,i){if(n===void 0&&i===void 0){const o=t;o&&o.isColor?this.copy(o):typeof o=="number"?this.setHex(o):typeof o=="string"&&this.setStyle(o)}else this.setRGB(t,n,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,n=Be){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Kt.toWorkingColorSpace(this,n),this}setRGB(t,n,i,o=Kt.workingColorSpace){return this.r=t,this.g=n,this.b=i,Kt.toWorkingColorSpace(this,o),this}setHSL(t,n,i,o=Kt.workingColorSpace){if(t=Dh(t,1),n=ke(n,0,1),i=ke(i,0,1),n===0)this.r=this.g=this.b=i;else{const s=i<=.5?i*(1+n):i+n-i*n,r=2*i-s;this.r=nl(r,s,t+1/3),this.g=nl(r,s,t),this.b=nl(r,s,t-1/3)}return Kt.toWorkingColorSpace(this,o),this}setStyle(t,n=Be){function i(s){s!==void 0&&parseFloat(s)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let o;if(o=/^(\w+)\(([^\)]*)\)/.exec(t)){let s;const r=o[1],a=o[2];switch(r){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,n);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,n);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,n);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(o=/^\#([A-Fa-f\d]+)$/.exec(t)){const s=o[1],r=s.length;if(r===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,n);if(r===6)return this.setHex(parseInt(s,16),n);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,n);return this}setColorName(t,n=Be){const i=yg[t.toLowerCase()];return i!==void 0?this.setHex(i,n):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Qn(t.r),this.g=Qn(t.g),this.b=Qn(t.b),this}copyLinearToSRGB(t){return this.r=Yo(t.r),this.g=Yo(t.g),this.b=Yo(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Be){return Kt.fromWorkingColorSpace(Le.copy(this),t),Math.round(ke(Le.r*255,0,255))*65536+Math.round(ke(Le.g*255,0,255))*256+Math.round(ke(Le.b*255,0,255))}getHexString(t=Be){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,n=Kt.workingColorSpace){Kt.fromWorkingColorSpace(Le.copy(this),n);const i=Le.r,o=Le.g,s=Le.b,r=Math.max(i,o,s),a=Math.min(i,o,s);let c,l;const u=(a+r)/2;if(a===r)c=0,l=0;else{const h=r-a;switch(l=u<=.5?h/(r+a):h/(2-r-a),r){case i:c=(o-s)/h+(o<s?6:0);break;case o:c=(s-i)/h+2;break;case s:c=(i-o)/h+4;break}c/=6}return t.h=c,t.s=l,t.l=u,t}getRGB(t,n=Kt.workingColorSpace){return Kt.fromWorkingColorSpace(Le.copy(this),n),t.r=Le.r,t.g=Le.g,t.b=Le.b,t}getStyle(t=Be){Kt.fromWorkingColorSpace(Le.copy(this),t);const n=Le.r,i=Le.g,o=Le.b;return t!==Be?`color(${t} ${n.toFixed(3)} ${i.toFixed(3)} ${o.toFixed(3)})`:`rgb(${Math.round(n*255)},${Math.round(i*255)},${Math.round(o*255)})`}offsetHSL(t,n,i){return this.getHSL(ai),this.setHSL(ai.h+t,ai.s+n,ai.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,n){return this.r=t.r+n.r,this.g=t.g+n.g,this.b=t.b+n.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,n){return this.r+=(t.r-this.r)*n,this.g+=(t.g-this.g)*n,this.b+=(t.b-this.b)*n,this}lerpColors(t,n,i){return this.r=t.r+(n.r-t.r)*i,this.g=t.g+(n.g-t.g)*i,this.b=t.b+(n.b-t.b)*i,this}lerpHSL(t,n){this.getHSL(ai),t.getHSL(Pr);const i=Ks(ai.h,Pr.h,n),o=Ks(ai.s,Pr.s,n),s=Ks(ai.l,Pr.l,n);return this.setHSL(i,o,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const n=this.r,i=this.g,o=this.b,s=t.elements;return this.r=s[0]*n+s[3]*i+s[6]*o,this.g=s[1]*n+s[4]*i+s[7]*o,this.b=s[2]*n+s[5]*i+s[8]*o,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,n=0){return this.r=t[n],this.g=t[n+1],this.b=t[n+2],this}toArray(t=[],n=0){return t[n]=this.r,t[n+1]=this.g,t[n+2]=this.b,t}fromBufferAttribute(t,n){return this.r=t.getX(n),this.g=t.getY(n),this.b=t.getZ(n),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Le=new lt;lt.NAMES=yg;let pS=0;class jn extends us{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:pS++}),this.uuid=Jn(),this.name="",this.blending=Vo,this.side=Ti,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Ql,this.blendDst=jl,this.blendEquation=Gi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new lt(0,0,0),this.blendAlpha=0,this.depthFunc=Jo,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Xf,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=co,this.stencilZFail=co,this.stencilZPass=co,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const n in t){const i=t[n];if(i===void 0){console.warn(`THREE.Material: parameter '${n}' has value of undefined.`);continue}const o=this[n];if(o===void 0){console.warn(`THREE.Material: '${n}' is not a property of THREE.${this.type}.`);continue}o&&o.isColor?o.set(i):o&&o.isVector3&&i&&i.isVector3?o.copy(i):this[n]=i}}toJSON(t){const n=t===void 0||typeof t=="string";n&&(t={textures:{},images:{}});const i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==Vo&&(i.blending=this.blending),this.side!==Ti&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==Ql&&(i.blendSrc=this.blendSrc),this.blendDst!==jl&&(i.blendDst=this.blendDst),this.blendEquation!==Gi&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==Jo&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Xf&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==co&&(i.stencilFail=this.stencilFail),this.stencilZFail!==co&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==co&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function o(s){const r=[];for(const a in s){const c=s[a];delete c.metadata,r.push(c)}return r}if(n){const s=o(t.textures),r=o(t.images);s.length>0&&(i.textures=s),r.length>0&&(i.images=r)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const n=t.clippingPlanes;let i=null;if(n!==null){const o=n.length;i=new Array(o);for(let s=0;s!==o;++s)i[s]=n[s].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Ve extends jn{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new lt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new An,this.combine=Th,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const Se=new L,Lr=new yt;class Ut{constructor(t,n,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=n,this.count=t!==void 0?t.length/n:0,this.normalized=i,this.usage=Uu,this.updateRanges=[],this.gpuType=In,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,n){this.updateRanges.push({start:t,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,n,i){t*=this.itemSize,i*=n.itemSize;for(let o=0,s=this.itemSize;o<s;o++)this.array[t+o]=n.array[i+o];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let n=0,i=this.count;n<i;n++)Lr.fromBufferAttribute(this,n),Lr.applyMatrix3(t),this.setXY(n,Lr.x,Lr.y);else if(this.itemSize===3)for(let n=0,i=this.count;n<i;n++)Se.fromBufferAttribute(this,n),Se.applyMatrix3(t),this.setXYZ(n,Se.x,Se.y,Se.z);return this}applyMatrix4(t){for(let n=0,i=this.count;n<i;n++)Se.fromBufferAttribute(this,n),Se.applyMatrix4(t),this.setXYZ(n,Se.x,Se.y,Se.z);return this}applyNormalMatrix(t){for(let n=0,i=this.count;n<i;n++)Se.fromBufferAttribute(this,n),Se.applyNormalMatrix(t),this.setXYZ(n,Se.x,Se.y,Se.z);return this}transformDirection(t){for(let n=0,i=this.count;n<i;n++)Se.fromBufferAttribute(this,n),Se.transformDirection(t),this.setXYZ(n,Se.x,Se.y,Se.z);return this}set(t,n=0){return this.array.set(t,n),this}getComponent(t,n){let i=this.array[t*this.itemSize+n];return this.normalized&&(i=vn(i,this.array)),i}setComponent(t,n,i){return this.normalized&&(i=ee(i,this.array)),this.array[t*this.itemSize+n]=i,this}getX(t){let n=this.array[t*this.itemSize];return this.normalized&&(n=vn(n,this.array)),n}setX(t,n){return this.normalized&&(n=ee(n,this.array)),this.array[t*this.itemSize]=n,this}getY(t){let n=this.array[t*this.itemSize+1];return this.normalized&&(n=vn(n,this.array)),n}setY(t,n){return this.normalized&&(n=ee(n,this.array)),this.array[t*this.itemSize+1]=n,this}getZ(t){let n=this.array[t*this.itemSize+2];return this.normalized&&(n=vn(n,this.array)),n}setZ(t,n){return this.normalized&&(n=ee(n,this.array)),this.array[t*this.itemSize+2]=n,this}getW(t){let n=this.array[t*this.itemSize+3];return this.normalized&&(n=vn(n,this.array)),n}setW(t,n){return this.normalized&&(n=ee(n,this.array)),this.array[t*this.itemSize+3]=n,this}setXY(t,n,i){return t*=this.itemSize,this.normalized&&(n=ee(n,this.array),i=ee(i,this.array)),this.array[t+0]=n,this.array[t+1]=i,this}setXYZ(t,n,i,o){return t*=this.itemSize,this.normalized&&(n=ee(n,this.array),i=ee(i,this.array),o=ee(o,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=o,this}setXYZW(t,n,i,o,s){return t*=this.itemSize,this.normalized&&(n=ee(n,this.array),i=ee(i,this.array),o=ee(o,this.array),s=ee(s,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=o,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Uu&&(t.usage=this.usage),t}}class Eg extends Ut{constructor(t,n,i){super(new Uint16Array(t),n,i)}}class Tg extends Ut{constructor(t,n,i){super(new Uint32Array(t),n,i)}}class Yt extends Ut{constructor(t,n,i){super(new Float32Array(t),n,i)}}let mS=0;const on=new Zt,il=new ge,xo=new L,Ze=new eo,vs=new eo,be=new L;class ae extends us{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:mS++}),this.uuid=Jn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(xg(t)?Tg:Eg)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,n){return this.attributes[t]=n,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,n,i=0){this.groups.push({start:t,count:n,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,n){this.drawRange.start=t,this.drawRange.count=n}applyMatrix4(t){const n=this.attributes.position;n!==void 0&&(n.applyMatrix4(t),n.needsUpdate=!0);const i=this.attributes.normal;if(i!==void 0){const s=new Ot().getNormalMatrix(t);i.applyNormalMatrix(s),i.needsUpdate=!0}const o=this.attributes.tangent;return o!==void 0&&(o.transformDirection(t),o.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return on.makeRotationFromQuaternion(t),this.applyMatrix4(on),this}rotateX(t){return on.makeRotationX(t),this.applyMatrix4(on),this}rotateY(t){return on.makeRotationY(t),this.applyMatrix4(on),this}rotateZ(t){return on.makeRotationZ(t),this.applyMatrix4(on),this}translate(t,n,i){return on.makeTranslation(t,n,i),this.applyMatrix4(on),this}scale(t,n,i){return on.makeScale(t,n,i),this.applyMatrix4(on),this}lookAt(t){return il.lookAt(t),il.updateMatrix(),this.applyMatrix4(il.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(xo).negate(),this.translate(xo.x,xo.y,xo.z),this}setFromPoints(t){const n=this.getAttribute("position");if(n===void 0){const i=[];for(let o=0,s=t.length;o<s;o++){const r=t[o];i.push(r.x,r.y,r.z||0)}this.setAttribute("position",new Yt(i,3))}else{for(let i=0,o=n.count;i<o;i++){const s=t[i];n.setXYZ(i,s.x,s.y,s.z||0)}t.length>n.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),n.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new eo);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new L(-1/0,-1/0,-1/0),new L(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),n)for(let i=0,o=n.length;i<o;i++){const s=n[i];Ze.setFromBufferAttribute(s),this.morphTargetsRelative?(be.addVectors(this.boundingBox.min,Ze.min),this.boundingBox.expandByPoint(be),be.addVectors(this.boundingBox.max,Ze.max),this.boundingBox.expandByPoint(be)):(this.boundingBox.expandByPoint(Ze.min),this.boundingBox.expandByPoint(Ze.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new no);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new L,1/0);return}if(t){const i=this.boundingSphere.center;if(Ze.setFromBufferAttribute(t),n)for(let s=0,r=n.length;s<r;s++){const a=n[s];vs.setFromBufferAttribute(a),this.morphTargetsRelative?(be.addVectors(Ze.min,vs.min),Ze.expandByPoint(be),be.addVectors(Ze.max,vs.max),Ze.expandByPoint(be)):(Ze.expandByPoint(vs.min),Ze.expandByPoint(vs.max))}Ze.getCenter(i);let o=0;for(let s=0,r=t.count;s<r;s++)be.fromBufferAttribute(t,s),o=Math.max(o,i.distanceToSquared(be));if(n)for(let s=0,r=n.length;s<r;s++){const a=n[s],c=this.morphTargetsRelative;for(let l=0,u=a.count;l<u;l++)be.fromBufferAttribute(a,l),c&&(xo.fromBufferAttribute(t,l),be.add(xo)),o=Math.max(o,i.distanceToSquared(be))}this.boundingSphere.radius=Math.sqrt(o),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,n=this.attributes;if(t===null||n.position===void 0||n.normal===void 0||n.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const i=n.position,o=n.normal,s=n.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Ut(new Float32Array(4*i.count),4));const r=this.getAttribute("tangent"),a=[],c=[];for(let I=0;I<i.count;I++)a[I]=new L,c[I]=new L;const l=new L,u=new L,h=new L,f=new yt,d=new yt,p=new yt,g=new L,m=new L;function _(I,E,v){l.fromBufferAttribute(i,I),u.fromBufferAttribute(i,E),h.fromBufferAttribute(i,v),f.fromBufferAttribute(s,I),d.fromBufferAttribute(s,E),p.fromBufferAttribute(s,v),u.sub(l),h.sub(l),d.sub(f),p.sub(f);const C=1/(d.x*p.y-p.x*d.y);isFinite(C)&&(g.copy(u).multiplyScalar(p.y).addScaledVector(h,-d.y).multiplyScalar(C),m.copy(h).multiplyScalar(d.x).addScaledVector(u,-p.x).multiplyScalar(C),a[I].add(g),a[E].add(g),a[v].add(g),c[I].add(m),c[E].add(m),c[v].add(m))}let S=this.groups;S.length===0&&(S=[{start:0,count:t.count}]);for(let I=0,E=S.length;I<E;++I){const v=S[I],C=v.start,F=v.count;for(let U=C,B=C+F;U<B;U+=3)_(t.getX(U+0),t.getX(U+1),t.getX(U+2))}const x=new L,M=new L,b=new L,w=new L;function A(I){b.fromBufferAttribute(o,I),w.copy(b);const E=a[I];x.copy(E),x.sub(b.multiplyScalar(b.dot(E))).normalize(),M.crossVectors(w,E);const C=M.dot(c[I])<0?-1:1;r.setXYZW(I,x.x,x.y,x.z,C)}for(let I=0,E=S.length;I<E;++I){const v=S[I],C=v.start,F=v.count;for(let U=C,B=C+F;U<B;U+=3)A(t.getX(U+0)),A(t.getX(U+1)),A(t.getX(U+2))}}computeVertexNormals(){const t=this.index,n=this.getAttribute("position");if(n!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new Ut(new Float32Array(n.count*3),3),this.setAttribute("normal",i);else for(let f=0,d=i.count;f<d;f++)i.setXYZ(f,0,0,0);const o=new L,s=new L,r=new L,a=new L,c=new L,l=new L,u=new L,h=new L;if(t)for(let f=0,d=t.count;f<d;f+=3){const p=t.getX(f+0),g=t.getX(f+1),m=t.getX(f+2);o.fromBufferAttribute(n,p),s.fromBufferAttribute(n,g),r.fromBufferAttribute(n,m),u.subVectors(r,s),h.subVectors(o,s),u.cross(h),a.fromBufferAttribute(i,p),c.fromBufferAttribute(i,g),l.fromBufferAttribute(i,m),a.add(u),c.add(u),l.add(u),i.setXYZ(p,a.x,a.y,a.z),i.setXYZ(g,c.x,c.y,c.z),i.setXYZ(m,l.x,l.y,l.z)}else for(let f=0,d=n.count;f<d;f+=3)o.fromBufferAttribute(n,f+0),s.fromBufferAttribute(n,f+1),r.fromBufferAttribute(n,f+2),u.subVectors(r,s),h.subVectors(o,s),u.cross(h),i.setXYZ(f+0,u.x,u.y,u.z),i.setXYZ(f+1,u.x,u.y,u.z),i.setXYZ(f+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let n=0,i=t.count;n<i;n++)be.fromBufferAttribute(t,n),be.normalize(),t.setXYZ(n,be.x,be.y,be.z)}toNonIndexed(){function t(a,c){const l=a.array,u=a.itemSize,h=a.normalized,f=new l.constructor(c.length*u);let d=0,p=0;for(let g=0,m=c.length;g<m;g++){a.isInterleavedBufferAttribute?d=c[g]*a.data.stride+a.offset:d=c[g]*u;for(let _=0;_<u;_++)f[p++]=l[d++]}return new Ut(f,u,h)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const n=new ae,i=this.index.array,o=this.attributes;for(const a in o){const c=o[a],l=t(c,i);n.setAttribute(a,l)}const s=this.morphAttributes;for(const a in s){const c=[],l=s[a];for(let u=0,h=l.length;u<h;u++){const f=l[u],d=t(f,i);c.push(d)}n.morphAttributes[a]=c}n.morphTargetsRelative=this.morphTargetsRelative;const r=this.groups;for(let a=0,c=r.length;a<c;a++){const l=r[a];n.addGroup(l.start,l.count,l.materialIndex)}return n}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const c=this.parameters;for(const l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};const n=this.index;n!==null&&(t.data.index={type:n.array.constructor.name,array:Array.prototype.slice.call(n.array)});const i=this.attributes;for(const c in i){const l=i[c];t.data.attributes[c]=l.toJSON(t.data)}const o={};let s=!1;for(const c in this.morphAttributes){const l=this.morphAttributes[c],u=[];for(let h=0,f=l.length;h<f;h++){const d=l[h];u.push(d.toJSON(t.data))}u.length>0&&(o[c]=u,s=!0)}s&&(t.data.morphAttributes=o,t.data.morphTargetsRelative=this.morphTargetsRelative);const r=this.groups;r.length>0&&(t.data.groups=JSON.parse(JSON.stringify(r)));const a=this.boundingSphere;return a!==null&&(t.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const n={};this.name=t.name;const i=t.index;i!==null&&this.setIndex(i.clone(n));const o=t.attributes;for(const l in o){const u=o[l];this.setAttribute(l,u.clone(n))}const s=t.morphAttributes;for(const l in s){const u=[],h=s[l];for(let f=0,d=h.length;f<d;f++)u.push(h[f].clone(n));this.morphAttributes[l]=u}this.morphTargetsRelative=t.morphTargetsRelative;const r=t.groups;for(let l=0,u=r.length;l<u;l++){const h=r[l];this.addGroup(h.start,h.count,h.materialIndex)}const a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());const c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const ld=new Zt,Di=new xc,Dr=new no,ud=new L,Nr=new L,Or=new L,Ur=new L,ol=new L,Fr=new L,hd=new L,Br=new L;class Pt extends ge{constructor(t=new ae,n=new Ve){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}getVertexPosition(t,n){const i=this.geometry,o=i.attributes.position,s=i.morphAttributes.position,r=i.morphTargetsRelative;n.fromBufferAttribute(o,t);const a=this.morphTargetInfluences;if(s&&a){Fr.set(0,0,0);for(let c=0,l=s.length;c<l;c++){const u=a[c],h=s[c];u!==0&&(ol.fromBufferAttribute(h,t),r?Fr.addScaledVector(ol,u):Fr.addScaledVector(ol.sub(n),u))}n.add(Fr)}return n}raycast(t,n){const i=this.geometry,o=this.material,s=this.matrixWorld;o!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Dr.copy(i.boundingSphere),Dr.applyMatrix4(s),Di.copy(t.ray).recast(t.near),!(Dr.containsPoint(Di.origin)===!1&&(Di.intersectSphere(Dr,ud)===null||Di.origin.distanceToSquared(ud)>(t.far-t.near)**2))&&(ld.copy(s).invert(),Di.copy(t.ray).applyMatrix4(ld),!(i.boundingBox!==null&&Di.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,n,Di)))}_computeIntersections(t,n,i){let o;const s=this.geometry,r=this.material,a=s.index,c=s.attributes.position,l=s.attributes.uv,u=s.attributes.uv1,h=s.attributes.normal,f=s.groups,d=s.drawRange;if(a!==null)if(Array.isArray(r))for(let p=0,g=f.length;p<g;p++){const m=f[p],_=r[m.materialIndex],S=Math.max(m.start,d.start),x=Math.min(a.count,Math.min(m.start+m.count,d.start+d.count));for(let M=S,b=x;M<b;M+=3){const w=a.getX(M),A=a.getX(M+1),I=a.getX(M+2);o=kr(this,_,t,i,l,u,h,w,A,I),o&&(o.faceIndex=Math.floor(M/3),o.face.materialIndex=m.materialIndex,n.push(o))}}else{const p=Math.max(0,d.start),g=Math.min(a.count,d.start+d.count);for(let m=p,_=g;m<_;m+=3){const S=a.getX(m),x=a.getX(m+1),M=a.getX(m+2);o=kr(this,r,t,i,l,u,h,S,x,M),o&&(o.faceIndex=Math.floor(m/3),n.push(o))}}else if(c!==void 0)if(Array.isArray(r))for(let p=0,g=f.length;p<g;p++){const m=f[p],_=r[m.materialIndex],S=Math.max(m.start,d.start),x=Math.min(c.count,Math.min(m.start+m.count,d.start+d.count));for(let M=S,b=x;M<b;M+=3){const w=M,A=M+1,I=M+2;o=kr(this,_,t,i,l,u,h,w,A,I),o&&(o.faceIndex=Math.floor(M/3),o.face.materialIndex=m.materialIndex,n.push(o))}}else{const p=Math.max(0,d.start),g=Math.min(c.count,d.start+d.count);for(let m=p,_=g;m<_;m+=3){const S=m,x=m+1,M=m+2;o=kr(this,r,t,i,l,u,h,S,x,M),o&&(o.faceIndex=Math.floor(m/3),n.push(o))}}}}function gS(e,t,n,i,o,s,r,a){let c;if(t.side===He?c=i.intersectTriangle(r,s,o,!0,a):c=i.intersectTriangle(o,s,r,t.side===Ti,a),c===null)return null;Br.copy(a),Br.applyMatrix4(e.matrixWorld);const l=n.ray.origin.distanceTo(Br);return l<n.near||l>n.far?null:{distance:l,point:Br.clone(),object:e}}function kr(e,t,n,i,o,s,r,a,c,l){e.getVertexPosition(a,Nr),e.getVertexPosition(c,Or),e.getVertexPosition(l,Ur);const u=gS(e,t,n,i,Nr,Or,Ur,hd);if(u){const h=new L;an.getBarycoord(hd,Nr,Or,Ur,h),o&&(u.uv=an.getInterpolatedAttribute(o,a,c,l,h,new yt)),s&&(u.uv1=an.getInterpolatedAttribute(s,a,c,l,h,new yt)),r&&(u.normal=an.getInterpolatedAttribute(r,a,c,l,h,new L),u.normal.dot(i.direction)>0&&u.normal.multiplyScalar(-1));const f={a,b:c,c:l,normal:new L,materialIndex:0};an.getNormal(Nr,Or,Ur,f.normal),u.face=f,u.barycoord=h}return u}class Ri extends ae{constructor(t=1,n=1,i=1,o=1,s=1,r=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:n,depth:i,widthSegments:o,heightSegments:s,depthSegments:r};const a=this;o=Math.floor(o),s=Math.floor(s),r=Math.floor(r);const c=[],l=[],u=[],h=[];let f=0,d=0;p("z","y","x",-1,-1,i,n,t,r,s,0),p("z","y","x",1,-1,i,n,-t,r,s,1),p("x","z","y",1,1,t,i,n,o,r,2),p("x","z","y",1,-1,t,i,-n,o,r,3),p("x","y","z",1,-1,t,n,i,o,s,4),p("x","y","z",-1,-1,t,n,-i,o,s,5),this.setIndex(c),this.setAttribute("position",new Yt(l,3)),this.setAttribute("normal",new Yt(u,3)),this.setAttribute("uv",new Yt(h,2));function p(g,m,_,S,x,M,b,w,A,I,E){const v=M/A,C=b/I,F=M/2,U=b/2,B=w/2,Y=A+1,W=I+1;let K=0,G=0;const et=new L;for(let ut=0;ut<W;ut++){const Mt=ut*C-U;for(let Lt=0;Lt<Y;Lt++){const Ht=Lt*v-F;et[g]=Ht*S,et[m]=Mt*x,et[_]=B,l.push(et.x,et.y,et.z),et[g]=0,et[m]=0,et[_]=w>0?1:-1,u.push(et.x,et.y,et.z),h.push(Lt/A),h.push(1-ut/I),K+=1}}for(let ut=0;ut<I;ut++)for(let Mt=0;Mt<A;Mt++){const Lt=f+Mt+Y*ut,Ht=f+Mt+Y*(ut+1),X=f+(Mt+1)+Y*(ut+1),j=f+(Mt+1)+Y*ut;c.push(Lt,Ht,j),c.push(Ht,X,j),G+=6}a.addGroup(d,G,E),d+=G,f+=K}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ri(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function ns(e){const t={};for(const n in e){t[n]={};for(const i in e[n]){const o=e[n][i];o&&(o.isColor||o.isMatrix3||o.isMatrix4||o.isVector2||o.isVector3||o.isVector4||o.isTexture||o.isQuaternion)?o.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[n][i]=null):t[n][i]=o.clone():Array.isArray(o)?t[n][i]=o.slice():t[n][i]=o}}return t}function Fe(e){const t={};for(let n=0;n<e.length;n++){const i=ns(e[n]);for(const o in i)t[o]=i[o]}return t}function _S(e){const t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function wg(e){const t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Kt.workingColorSpace}const MS={clone:ns,merge:Fe};var xS=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,SS=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class bn extends jn{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=xS,this.fragmentShader=SS,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=ns(t.uniforms),this.uniformsGroups=_S(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const n=super.toJSON(t);n.glslVersion=this.glslVersion,n.uniforms={};for(const o in this.uniforms){const r=this.uniforms[o].value;r&&r.isTexture?n.uniforms[o]={type:"t",value:r.toJSON(t).uuid}:r&&r.isColor?n.uniforms[o]={type:"c",value:r.getHex()}:r&&r.isVector2?n.uniforms[o]={type:"v2",value:r.toArray()}:r&&r.isVector3?n.uniforms[o]={type:"v3",value:r.toArray()}:r&&r.isVector4?n.uniforms[o]={type:"v4",value:r.toArray()}:r&&r.isMatrix3?n.uniforms[o]={type:"m3",value:r.toArray()}:r&&r.isMatrix4?n.uniforms[o]={type:"m4",value:r.toArray()}:n.uniforms[o]={value:r}}Object.keys(this.defines).length>0&&(n.defines=this.defines),n.vertexShader=this.vertexShader,n.fragmentShader=this.fragmentShader,n.lights=this.lights,n.clipping=this.clipping;const i={};for(const o in this.extensions)this.extensions[o]===!0&&(i[o]=!0);return Object.keys(i).length>0&&(n.extensions=i),n}}class Ag extends ge{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Zt,this.projectionMatrix=new Zt,this.projectionMatrixInverse=new Zt,this.coordinateSystem=qn}copy(t,n){return super.copy(t,n),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,n){super.updateWorldMatrix(t,n),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const ci=new L,fd=new yt,dd=new yt;class $e extends Ag{constructor(t=50,n=1,i=.1,o=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=o,this.focus=10,this.aspect=n,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const n=.5*this.getFilmHeight()/t;this.fov=rr*2*Math.atan(n),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan($s*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return rr*2*Math.atan(Math.tan($s*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,n,i){ci.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ci.x,ci.y).multiplyScalar(-t/ci.z),ci.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(ci.x,ci.y).multiplyScalar(-t/ci.z)}getViewSize(t,n){return this.getViewBounds(t,fd,dd),n.subVectors(dd,fd)}setViewOffset(t,n,i,o,s,r){this.aspect=t/n,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=o,this.view.width=s,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let n=t*Math.tan($s*.5*this.fov)/this.zoom,i=2*n,o=this.aspect*i,s=-.5*o;const r=this.view;if(this.view!==null&&this.view.enabled){const c=r.fullWidth,l=r.fullHeight;s+=r.offsetX*o/c,n-=r.offsetY*i/l,o*=r.width/c,i*=r.height/l}const a=this.filmOffset;a!==0&&(s+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+o,n,n-i,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.fov=this.fov,n.object.zoom=this.zoom,n.object.near=this.near,n.object.far=this.far,n.object.focus=this.focus,n.object.aspect=this.aspect,this.view!==null&&(n.object.view=Object.assign({},this.view)),n.object.filmGauge=this.filmGauge,n.object.filmOffset=this.filmOffset,n}}const So=-90,vo=1;class vS extends ge{constructor(t,n,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;const o=new $e(So,vo,t,n);o.layers=this.layers,this.add(o);const s=new $e(So,vo,t,n);s.layers=this.layers,this.add(s);const r=new $e(So,vo,t,n);r.layers=this.layers,this.add(r);const a=new $e(So,vo,t,n);a.layers=this.layers,this.add(a);const c=new $e(So,vo,t,n);c.layers=this.layers,this.add(c);const l=new $e(So,vo,t,n);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){const t=this.coordinateSystem,n=this.children.concat(),[i,o,s,r,a,c]=n;for(const l of n)this.remove(l);if(t===qn)i.up.set(0,1,0),i.lookAt(1,0,0),o.up.set(0,1,0),o.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),r.up.set(0,0,1),r.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===Na)i.up.set(0,-1,0),i.lookAt(-1,0,0),o.up.set(0,-1,0),o.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),r.up.set(0,0,-1),r.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const l of n)this.add(l),l.updateMatrixWorld()}update(t,n){this.parent===null&&this.updateMatrixWorld();const{renderTarget:i,activeMipmapLevel:o}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[s,r,a,c,l,u]=this.children,h=t.getRenderTarget(),f=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),p=t.xr.enabled;t.xr.enabled=!1;const g=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,o),t.render(n,s),t.setRenderTarget(i,1,o),t.render(n,r),t.setRenderTarget(i,2,o),t.render(n,a),t.setRenderTarget(i,3,o),t.render(n,c),t.setRenderTarget(i,4,o),t.render(n,l),i.texture.generateMipmaps=g,t.setRenderTarget(i,5,o),t.render(n,u),t.setRenderTarget(h,f,d),t.xr.enabled=p,i.texture.needsPMREMUpdate=!0}}class bg extends Re{constructor(t,n,i,o,s,r,a,c,l,u){t=t!==void 0?t:[],n=n!==void 0?n:Qo,super(t,n,i,o,s,r,a,c,l,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class yS extends wi{constructor(t=1,n={}){super(t,t,n),this.isWebGLCubeRenderTarget=!0;const i={width:t,height:t,depth:1},o=[i,i,i,i,i,i];this.texture=new bg(o,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=n.generateMipmaps!==void 0?n.generateMipmaps:!1,this.texture.minFilter=n.minFilter!==void 0?n.minFilter:_e}fromEquirectangularTexture(t,n){this.texture.type=n.type,this.texture.colorSpace=n.colorSpace,this.texture.generateMipmaps=n.generateMipmaps,this.texture.minFilter=n.minFilter,this.texture.magFilter=n.magFilter;const i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},o=new Ri(5,5,5),s=new bn({name:"CubemapFromEquirect",uniforms:ns(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:He,blending:Si});s.uniforms.tEquirect.value=n;const r=new Pt(o,s),a=n.minFilter;return n.minFilter===mi&&(n.minFilter=_e),new vS(1,10,this).update(t,r),n.minFilter=a,r.geometry.dispose(),r.material.dispose(),this}clear(t,n,i,o){const s=t.getRenderTarget();for(let r=0;r<6;r++)t.setRenderTarget(this,r),t.clear(n,i,o);t.setRenderTarget(s)}}const sl=new L,ES=new L,TS=new Ot;class Hi{constructor(t=new L(1,0,0),n=0){this.isPlane=!0,this.normal=t,this.constant=n}set(t,n){return this.normal.copy(t),this.constant=n,this}setComponents(t,n,i,o){return this.normal.set(t,n,i),this.constant=o,this}setFromNormalAndCoplanarPoint(t,n){return this.normal.copy(t),this.constant=-n.dot(this.normal),this}setFromCoplanarPoints(t,n,i){const o=sl.subVectors(i,n).cross(ES.subVectors(t,n)).normalize();return this.setFromNormalAndCoplanarPoint(o,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,n){return n.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,n){const i=t.delta(sl),o=this.normal.dot(i);if(o===0)return this.distanceToPoint(t.start)===0?n.copy(t.start):null;const s=-(t.start.dot(this.normal)+this.constant)/o;return s<0||s>1?null:n.copy(t.start).addScaledVector(i,s)}intersectsLine(t){const n=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return n<0&&i>0||i<0&&n>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,n){const i=n||TS.getNormalMatrix(t),o=this.coplanarPoint(sl).applyMatrix4(t),s=this.normal.applyMatrix3(i).normalize();return this.constant=-o.dot(s),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Ni=new no,Hr=new L;class Oh{constructor(t=new Hi,n=new Hi,i=new Hi,o=new Hi,s=new Hi,r=new Hi){this.planes=[t,n,i,o,s,r]}set(t,n,i,o,s,r){const a=this.planes;return a[0].copy(t),a[1].copy(n),a[2].copy(i),a[3].copy(o),a[4].copy(s),a[5].copy(r),this}copy(t){const n=this.planes;for(let i=0;i<6;i++)n[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,n=qn){const i=this.planes,o=t.elements,s=o[0],r=o[1],a=o[2],c=o[3],l=o[4],u=o[5],h=o[6],f=o[7],d=o[8],p=o[9],g=o[10],m=o[11],_=o[12],S=o[13],x=o[14],M=o[15];if(i[0].setComponents(c-s,f-l,m-d,M-_).normalize(),i[1].setComponents(c+s,f+l,m+d,M+_).normalize(),i[2].setComponents(c+r,f+u,m+p,M+S).normalize(),i[3].setComponents(c-r,f-u,m-p,M-S).normalize(),i[4].setComponents(c-a,f-h,m-g,M-x).normalize(),n===qn)i[5].setComponents(c+a,f+h,m+g,M+x).normalize();else if(n===Na)i[5].setComponents(a,h,g,x).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+n);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Ni.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const n=t.geometry;n.boundingSphere===null&&n.computeBoundingSphere(),Ni.copy(n.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Ni)}intersectsSprite(t){return Ni.center.set(0,0,0),Ni.radius=.7071067811865476,Ni.applyMatrix4(t.matrixWorld),this.intersectsSphere(Ni)}intersectsSphere(t){const n=this.planes,i=t.center,o=-t.radius;for(let s=0;s<6;s++)if(n[s].distanceToPoint(i)<o)return!1;return!0}intersectsBox(t){const n=this.planes;for(let i=0;i<6;i++){const o=n[i];if(Hr.x=o.normal.x>0?t.max.x:t.min.x,Hr.y=o.normal.y>0?t.max.y:t.min.y,Hr.z=o.normal.z>0?t.max.z:t.min.z,o.distanceToPoint(Hr)<0)return!1}return!0}containsPoint(t){const n=this.planes;for(let i=0;i<6;i++)if(n[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function Rg(){let e=null,t=!1,n=null,i=null;function o(s,r){n(s,r),i=e.requestAnimationFrame(o)}return{start:function(){t!==!0&&n!==null&&(i=e.requestAnimationFrame(o),t=!0)},stop:function(){e.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(s){n=s},setContext:function(s){e=s}}}function wS(e){const t=new WeakMap;function n(a,c){const l=a.array,u=a.usage,h=l.byteLength,f=e.createBuffer();e.bindBuffer(c,f),e.bufferData(c,l,u),a.onUploadCallback();let d;if(l instanceof Float32Array)d=e.FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?d=e.HALF_FLOAT:d=e.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=e.SHORT;else if(l instanceof Uint32Array)d=e.UNSIGNED_INT;else if(l instanceof Int32Array)d=e.INT;else if(l instanceof Int8Array)d=e.BYTE;else if(l instanceof Uint8Array)d=e.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=e.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:h}}function i(a,c,l){const u=c.array,h=c.updateRanges;if(e.bindBuffer(l,a),h.length===0)e.bufferSubData(l,0,u);else{h.sort((d,p)=>d.start-p.start);let f=0;for(let d=1;d<h.length;d++){const p=h[f],g=h[d];g.start<=p.start+p.count+1?p.count=Math.max(p.count,g.start+g.count-p.start):(++f,h[f]=g)}h.length=f+1;for(let d=0,p=h.length;d<p;d++){const g=h[d];e.bufferSubData(l,g.start*u.BYTES_PER_ELEMENT,u,g.start,g.count)}c.clearUpdateRanges()}c.onUploadCallback()}function o(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function s(a){a.isInterleavedBufferAttribute&&(a=a.data);const c=t.get(a);c&&(e.deleteBuffer(c.buffer),t.delete(a))}function r(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const u=t.get(a);(!u||u.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const l=t.get(a);if(l===void 0)t.set(a,n(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(l.buffer,a,c),l.version=a.version}}return{get:o,remove:s,update:r}}class Ci extends ae{constructor(t=1,n=1,i=1,o=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:n,widthSegments:i,heightSegments:o};const s=t/2,r=n/2,a=Math.floor(i),c=Math.floor(o),l=a+1,u=c+1,h=t/a,f=n/c,d=[],p=[],g=[],m=[];for(let _=0;_<u;_++){const S=_*f-r;for(let x=0;x<l;x++){const M=x*h-s;p.push(M,-S,0),g.push(0,0,1),m.push(x/a),m.push(1-_/c)}}for(let _=0;_<c;_++)for(let S=0;S<a;S++){const x=S+l*_,M=S+l*(_+1),b=S+1+l*(_+1),w=S+1+l*_;d.push(x,M,w),d.push(M,b,w)}this.setIndex(d),this.setAttribute("position",new Yt(p,3)),this.setAttribute("normal",new Yt(g,3)),this.setAttribute("uv",new Yt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ci(t.width,t.height,t.widthSegments,t.heightSegments)}}var AS=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,bS=`#ifdef USE_ALPHAHASH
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
#endif`,RS=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,CS=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,IS=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,PS=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,LS=`#ifdef USE_AOMAP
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
#endif`,DS=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,NS=`#ifdef USE_BATCHING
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
#endif`,OS=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,US=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,FS=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,BS=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,kS=`#ifdef USE_IRIDESCENCE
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
#endif`,HS=`#ifdef USE_BUMPMAP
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
#endif`,zS=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,GS=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,WS=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,VS=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,XS=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,YS=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,$S=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,KS=`#if defined( USE_COLOR_ALPHA )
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
#endif`,qS=`#define PI 3.141592653589793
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
} // validated`,ZS=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,JS=`vec3 transformedNormal = objectNormal;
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
#endif`,QS=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,jS=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,tv=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,ev=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,nv="gl_FragColor = linearToOutputTexel( gl_FragColor );",iv=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,ov=`#ifdef USE_ENVMAP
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
#endif`,sv=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,rv=`#ifdef USE_ENVMAP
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
#endif`,av=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,cv=`#ifdef USE_ENVMAP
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
#endif`,lv=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,uv=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,hv=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fv=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,dv=`#ifdef USE_GRADIENTMAP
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
}`,pv=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,mv=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,gv=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,_v=`uniform bool receiveShadow;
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
#endif`,Mv=`#ifdef USE_ENVMAP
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
#endif`,xv=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Sv=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,vv=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,yv=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Ev=`PhysicalMaterial material;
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
#endif`,Tv=`struct PhysicalMaterial {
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
}`,wv=`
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
#endif`,Av=`#if defined( RE_IndirectDiffuse )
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
#endif`,bv=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Rv=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Cv=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Iv=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Pv=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Lv=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Dv=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Nv=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Ov=`#if defined( USE_POINTS_UV )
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
#endif`,Uv=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Fv=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Bv=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,kv=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Hv=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,zv=`#ifdef USE_MORPHTARGETS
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
#endif`,Gv=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Wv=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Vv=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Xv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Yv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,$v=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Kv=`#ifdef USE_NORMALMAP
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
#endif`,qv=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Zv=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Jv=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Qv=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,jv=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,ty=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,ey=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,ny=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,iy=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,oy=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,sy=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,ry=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,ay=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,cy=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,ly=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,uy=`float getShadowMask() {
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
}`,hy=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,fy=`#ifdef USE_SKINNING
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
#endif`,dy=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,py=`#ifdef USE_SKINNING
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
#endif`,my=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,gy=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,_y=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,My=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,xy=`#ifdef USE_TRANSMISSION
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
#endif`,Sy=`#ifdef USE_TRANSMISSION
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
#endif`,vy=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,yy=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ey=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ty=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const wy=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Ay=`uniform sampler2D t2D;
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
}`,by=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ry=`#ifdef ENVMAP_TYPE_CUBE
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
}`,Cy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Iy=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Py=`#include <common>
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
}`,Ly=`#if DEPTH_PACKING == 3200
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
}`,Dy=`#define DISTANCE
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
}`,Ny=`#define DISTANCE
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
}`,Oy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Uy=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Fy=`uniform float scale;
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
}`,By=`uniform vec3 diffuse;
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
}`,ky=`#include <common>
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
}`,Hy=`uniform vec3 diffuse;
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
}`,zy=`#define LAMBERT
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
}`,Gy=`#define LAMBERT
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
}`,Wy=`#define MATCAP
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
}`,Vy=`#define MATCAP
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
}`,Xy=`#define NORMAL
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
}`,Yy=`#define NORMAL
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
}`,$y=`#define PHONG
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
}`,Ky=`#define PHONG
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
}`,qy=`#define STANDARD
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
}`,Zy=`#define STANDARD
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
}`,Jy=`#define TOON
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
}`,Qy=`#define TOON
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
}`,jy=`uniform float size;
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
}`,tE=`uniform vec3 diffuse;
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
}`,eE=`#include <common>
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
}`,nE=`uniform vec3 color;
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
}`,iE=`uniform float rotation;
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
}`,oE=`uniform vec3 diffuse;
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
}`,Bt={alphahash_fragment:AS,alphahash_pars_fragment:bS,alphamap_fragment:RS,alphamap_pars_fragment:CS,alphatest_fragment:IS,alphatest_pars_fragment:PS,aomap_fragment:LS,aomap_pars_fragment:DS,batching_pars_vertex:NS,batching_vertex:OS,begin_vertex:US,beginnormal_vertex:FS,bsdfs:BS,iridescence_fragment:kS,bumpmap_pars_fragment:HS,clipping_planes_fragment:zS,clipping_planes_pars_fragment:GS,clipping_planes_pars_vertex:WS,clipping_planes_vertex:VS,color_fragment:XS,color_pars_fragment:YS,color_pars_vertex:$S,color_vertex:KS,common:qS,cube_uv_reflection_fragment:ZS,defaultnormal_vertex:JS,displacementmap_pars_vertex:QS,displacementmap_vertex:jS,emissivemap_fragment:tv,emissivemap_pars_fragment:ev,colorspace_fragment:nv,colorspace_pars_fragment:iv,envmap_fragment:ov,envmap_common_pars_fragment:sv,envmap_pars_fragment:rv,envmap_pars_vertex:av,envmap_physical_pars_fragment:Mv,envmap_vertex:cv,fog_vertex:lv,fog_pars_vertex:uv,fog_fragment:hv,fog_pars_fragment:fv,gradientmap_pars_fragment:dv,lightmap_pars_fragment:pv,lights_lambert_fragment:mv,lights_lambert_pars_fragment:gv,lights_pars_begin:_v,lights_toon_fragment:xv,lights_toon_pars_fragment:Sv,lights_phong_fragment:vv,lights_phong_pars_fragment:yv,lights_physical_fragment:Ev,lights_physical_pars_fragment:Tv,lights_fragment_begin:wv,lights_fragment_maps:Av,lights_fragment_end:bv,logdepthbuf_fragment:Rv,logdepthbuf_pars_fragment:Cv,logdepthbuf_pars_vertex:Iv,logdepthbuf_vertex:Pv,map_fragment:Lv,map_pars_fragment:Dv,map_particle_fragment:Nv,map_particle_pars_fragment:Ov,metalnessmap_fragment:Uv,metalnessmap_pars_fragment:Fv,morphinstance_vertex:Bv,morphcolor_vertex:kv,morphnormal_vertex:Hv,morphtarget_pars_vertex:zv,morphtarget_vertex:Gv,normal_fragment_begin:Wv,normal_fragment_maps:Vv,normal_pars_fragment:Xv,normal_pars_vertex:Yv,normal_vertex:$v,normalmap_pars_fragment:Kv,clearcoat_normal_fragment_begin:qv,clearcoat_normal_fragment_maps:Zv,clearcoat_pars_fragment:Jv,iridescence_pars_fragment:Qv,opaque_fragment:jv,packing:ty,premultiplied_alpha_fragment:ey,project_vertex:ny,dithering_fragment:iy,dithering_pars_fragment:oy,roughnessmap_fragment:sy,roughnessmap_pars_fragment:ry,shadowmap_pars_fragment:ay,shadowmap_pars_vertex:cy,shadowmap_vertex:ly,shadowmask_pars_fragment:uy,skinbase_vertex:hy,skinning_pars_vertex:fy,skinning_vertex:dy,skinnormal_vertex:py,specularmap_fragment:my,specularmap_pars_fragment:gy,tonemapping_fragment:_y,tonemapping_pars_fragment:My,transmission_fragment:xy,transmission_pars_fragment:Sy,uv_pars_fragment:vy,uv_pars_vertex:yy,uv_vertex:Ey,worldpos_vertex:Ty,background_vert:wy,background_frag:Ay,backgroundCube_vert:by,backgroundCube_frag:Ry,cube_vert:Cy,cube_frag:Iy,depth_vert:Py,depth_frag:Ly,distanceRGBA_vert:Dy,distanceRGBA_frag:Ny,equirect_vert:Oy,equirect_frag:Uy,linedashed_vert:Fy,linedashed_frag:By,meshbasic_vert:ky,meshbasic_frag:Hy,meshlambert_vert:zy,meshlambert_frag:Gy,meshmatcap_vert:Wy,meshmatcap_frag:Vy,meshnormal_vert:Xy,meshnormal_frag:Yy,meshphong_vert:$y,meshphong_frag:Ky,meshphysical_vert:qy,meshphysical_frag:Zy,meshtoon_vert:Jy,meshtoon_frag:Qy,points_vert:jy,points_frag:tE,shadow_vert:eE,shadow_frag:nE,sprite_vert:iE,sprite_frag:oE},nt={common:{diffuse:{value:new lt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ot},alphaMap:{value:null},alphaMapTransform:{value:new Ot},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ot}},envmap:{envMap:{value:null},envMapRotation:{value:new Ot},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ot}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ot}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ot},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ot},normalScale:{value:new yt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ot},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ot}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ot}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ot}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new lt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new lt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ot},alphaTest:{value:0},uvTransform:{value:new Ot}},sprite:{diffuse:{value:new lt(16777215)},opacity:{value:1},center:{value:new yt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ot},alphaMap:{value:null},alphaMapTransform:{value:new Ot},alphaTest:{value:0}}},Cn={basic:{uniforms:Fe([nt.common,nt.specularmap,nt.envmap,nt.aomap,nt.lightmap,nt.fog]),vertexShader:Bt.meshbasic_vert,fragmentShader:Bt.meshbasic_frag},lambert:{uniforms:Fe([nt.common,nt.specularmap,nt.envmap,nt.aomap,nt.lightmap,nt.emissivemap,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.fog,nt.lights,{emissive:{value:new lt(0)}}]),vertexShader:Bt.meshlambert_vert,fragmentShader:Bt.meshlambert_frag},phong:{uniforms:Fe([nt.common,nt.specularmap,nt.envmap,nt.aomap,nt.lightmap,nt.emissivemap,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.fog,nt.lights,{emissive:{value:new lt(0)},specular:{value:new lt(1118481)},shininess:{value:30}}]),vertexShader:Bt.meshphong_vert,fragmentShader:Bt.meshphong_frag},standard:{uniforms:Fe([nt.common,nt.envmap,nt.aomap,nt.lightmap,nt.emissivemap,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.roughnessmap,nt.metalnessmap,nt.fog,nt.lights,{emissive:{value:new lt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Bt.meshphysical_vert,fragmentShader:Bt.meshphysical_frag},toon:{uniforms:Fe([nt.common,nt.aomap,nt.lightmap,nt.emissivemap,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.gradientmap,nt.fog,nt.lights,{emissive:{value:new lt(0)}}]),vertexShader:Bt.meshtoon_vert,fragmentShader:Bt.meshtoon_frag},matcap:{uniforms:Fe([nt.common,nt.bumpmap,nt.normalmap,nt.displacementmap,nt.fog,{matcap:{value:null}}]),vertexShader:Bt.meshmatcap_vert,fragmentShader:Bt.meshmatcap_frag},points:{uniforms:Fe([nt.points,nt.fog]),vertexShader:Bt.points_vert,fragmentShader:Bt.points_frag},dashed:{uniforms:Fe([nt.common,nt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Bt.linedashed_vert,fragmentShader:Bt.linedashed_frag},depth:{uniforms:Fe([nt.common,nt.displacementmap]),vertexShader:Bt.depth_vert,fragmentShader:Bt.depth_frag},normal:{uniforms:Fe([nt.common,nt.bumpmap,nt.normalmap,nt.displacementmap,{opacity:{value:1}}]),vertexShader:Bt.meshnormal_vert,fragmentShader:Bt.meshnormal_frag},sprite:{uniforms:Fe([nt.sprite,nt.fog]),vertexShader:Bt.sprite_vert,fragmentShader:Bt.sprite_frag},background:{uniforms:{uvTransform:{value:new Ot},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Bt.background_vert,fragmentShader:Bt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ot}},vertexShader:Bt.backgroundCube_vert,fragmentShader:Bt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Bt.cube_vert,fragmentShader:Bt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Bt.equirect_vert,fragmentShader:Bt.equirect_frag},distanceRGBA:{uniforms:Fe([nt.common,nt.displacementmap,{referencePosition:{value:new L},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Bt.distanceRGBA_vert,fragmentShader:Bt.distanceRGBA_frag},shadow:{uniforms:Fe([nt.lights,nt.fog,{color:{value:new lt(0)},opacity:{value:1}}]),vertexShader:Bt.shadow_vert,fragmentShader:Bt.shadow_frag}};Cn.physical={uniforms:Fe([Cn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ot},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ot},clearcoatNormalScale:{value:new yt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ot},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ot},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ot},sheen:{value:0},sheenColor:{value:new lt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ot},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ot},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ot},transmissionSamplerSize:{value:new yt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ot},attenuationDistance:{value:0},attenuationColor:{value:new lt(0)},specularColor:{value:new lt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ot},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ot},anisotropyVector:{value:new yt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ot}}]),vertexShader:Bt.meshphysical_vert,fragmentShader:Bt.meshphysical_frag};const zr={r:0,b:0,g:0},Oi=new An,sE=new Zt;function rE(e,t,n,i,o,s,r){const a=new lt(0);let c=s===!0?0:1,l,u,h=null,f=0,d=null;function p(S){let x=S.isScene===!0?S.background:null;return x&&x.isTexture&&(x=(S.backgroundBlurriness>0?n:t).get(x)),x}function g(S){let x=!1;const M=p(S);M===null?_(a,c):M&&M.isColor&&(_(M,1),x=!0);const b=e.xr.getEnvironmentBlendMode();b==="additive"?i.buffers.color.setClear(0,0,0,1,r):b==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,r),(e.autoClear||x)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function m(S,x){const M=p(x);M&&(M.isCubeTexture||M.mapping===_c)?(u===void 0&&(u=new Pt(new Ri(1,1,1),new bn({name:"BackgroundCubeMaterial",uniforms:ns(Cn.backgroundCube.uniforms),vertexShader:Cn.backgroundCube.vertexShader,fragmentShader:Cn.backgroundCube.fragmentShader,side:He,depthTest:!1,depthWrite:!1,fog:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(b,w,A){this.matrixWorld.copyPosition(A.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),o.update(u)),Oi.copy(x.backgroundRotation),Oi.x*=-1,Oi.y*=-1,Oi.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(Oi.y*=-1,Oi.z*=-1),u.material.uniforms.envMap.value=M,u.material.uniforms.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=x.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(sE.makeRotationFromEuler(Oi)),u.material.toneMapped=Kt.getTransfer(M.colorSpace)!==oe,(h!==M||f!==M.version||d!==e.toneMapping)&&(u.material.needsUpdate=!0,h=M,f=M.version,d=e.toneMapping),u.layers.enableAll(),S.unshift(u,u.geometry,u.material,0,0,null)):M&&M.isTexture&&(l===void 0&&(l=new Pt(new Ci(2,2),new bn({name:"BackgroundMaterial",uniforms:ns(Cn.background.uniforms),vertexShader:Cn.background.vertexShader,fragmentShader:Cn.background.fragmentShader,side:Ti,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),o.update(l)),l.material.uniforms.t2D.value=M,l.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,l.material.toneMapped=Kt.getTransfer(M.colorSpace)!==oe,M.matrixAutoUpdate===!0&&M.updateMatrix(),l.material.uniforms.uvTransform.value.copy(M.matrix),(h!==M||f!==M.version||d!==e.toneMapping)&&(l.material.needsUpdate=!0,h=M,f=M.version,d=e.toneMapping),l.layers.enableAll(),S.unshift(l,l.geometry,l.material,0,0,null))}function _(S,x){S.getRGB(zr,wg(e)),i.buffers.color.setClear(zr.r,zr.g,zr.b,x,r)}return{getClearColor:function(){return a},setClearColor:function(S,x=1){a.set(S),c=x,_(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(S){c=S,_(a,c)},render:g,addToRenderList:m}}function aE(e,t){const n=e.getParameter(e.MAX_VERTEX_ATTRIBS),i={},o=f(null);let s=o,r=!1;function a(v,C,F,U,B){let Y=!1;const W=h(U,F,C);s!==W&&(s=W,l(s.object)),Y=d(v,U,F,B),Y&&p(v,U,F,B),B!==null&&t.update(B,e.ELEMENT_ARRAY_BUFFER),(Y||r)&&(r=!1,M(v,C,F,U),B!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(B).buffer))}function c(){return e.createVertexArray()}function l(v){return e.bindVertexArray(v)}function u(v){return e.deleteVertexArray(v)}function h(v,C,F){const U=F.wireframe===!0;let B=i[v.id];B===void 0&&(B={},i[v.id]=B);let Y=B[C.id];Y===void 0&&(Y={},B[C.id]=Y);let W=Y[U];return W===void 0&&(W=f(c()),Y[U]=W),W}function f(v){const C=[],F=[],U=[];for(let B=0;B<n;B++)C[B]=0,F[B]=0,U[B]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:C,enabledAttributes:F,attributeDivisors:U,object:v,attributes:{},index:null}}function d(v,C,F,U){const B=s.attributes,Y=C.attributes;let W=0;const K=F.getAttributes();for(const G in K)if(K[G].location>=0){const ut=B[G];let Mt=Y[G];if(Mt===void 0&&(G==="instanceMatrix"&&v.instanceMatrix&&(Mt=v.instanceMatrix),G==="instanceColor"&&v.instanceColor&&(Mt=v.instanceColor)),ut===void 0||ut.attribute!==Mt||Mt&&ut.data!==Mt.data)return!0;W++}return s.attributesNum!==W||s.index!==U}function p(v,C,F,U){const B={},Y=C.attributes;let W=0;const K=F.getAttributes();for(const G in K)if(K[G].location>=0){let ut=Y[G];ut===void 0&&(G==="instanceMatrix"&&v.instanceMatrix&&(ut=v.instanceMatrix),G==="instanceColor"&&v.instanceColor&&(ut=v.instanceColor));const Mt={};Mt.attribute=ut,ut&&ut.data&&(Mt.data=ut.data),B[G]=Mt,W++}s.attributes=B,s.attributesNum=W,s.index=U}function g(){const v=s.newAttributes;for(let C=0,F=v.length;C<F;C++)v[C]=0}function m(v){_(v,0)}function _(v,C){const F=s.newAttributes,U=s.enabledAttributes,B=s.attributeDivisors;F[v]=1,U[v]===0&&(e.enableVertexAttribArray(v),U[v]=1),B[v]!==C&&(e.vertexAttribDivisor(v,C),B[v]=C)}function S(){const v=s.newAttributes,C=s.enabledAttributes;for(let F=0,U=C.length;F<U;F++)C[F]!==v[F]&&(e.disableVertexAttribArray(F),C[F]=0)}function x(v,C,F,U,B,Y,W){W===!0?e.vertexAttribIPointer(v,C,F,B,Y):e.vertexAttribPointer(v,C,F,U,B,Y)}function M(v,C,F,U){g();const B=U.attributes,Y=F.getAttributes(),W=C.defaultAttributeValues;for(const K in Y){const G=Y[K];if(G.location>=0){let et=B[K];if(et===void 0&&(K==="instanceMatrix"&&v.instanceMatrix&&(et=v.instanceMatrix),K==="instanceColor"&&v.instanceColor&&(et=v.instanceColor)),et!==void 0){const ut=et.normalized,Mt=et.itemSize,Lt=t.get(et);if(Lt===void 0)continue;const Ht=Lt.buffer,X=Lt.type,j=Lt.bytesPerElement,pt=X===e.INT||X===e.UNSIGNED_INT||et.gpuType===wh;if(et.isInterleavedBufferAttribute){const it=et.data,Tt=it.stride,Ct=et.offset;if(it.isInstancedInterleavedBuffer){for(let kt=0;kt<G.locationSize;kt++)_(G.location+kt,it.meshPerAttribute);v.isInstancedMesh!==!0&&U._maxInstanceCount===void 0&&(U._maxInstanceCount=it.meshPerAttribute*it.count)}else for(let kt=0;kt<G.locationSize;kt++)m(G.location+kt);e.bindBuffer(e.ARRAY_BUFFER,Ht);for(let kt=0;kt<G.locationSize;kt++)x(G.location+kt,Mt/G.locationSize,X,ut,Tt*j,(Ct+Mt/G.locationSize*kt)*j,pt)}else{if(et.isInstancedBufferAttribute){for(let it=0;it<G.locationSize;it++)_(G.location+it,et.meshPerAttribute);v.isInstancedMesh!==!0&&U._maxInstanceCount===void 0&&(U._maxInstanceCount=et.meshPerAttribute*et.count)}else for(let it=0;it<G.locationSize;it++)m(G.location+it);e.bindBuffer(e.ARRAY_BUFFER,Ht);for(let it=0;it<G.locationSize;it++)x(G.location+it,Mt/G.locationSize,X,ut,Mt*j,Mt/G.locationSize*it*j,pt)}}else if(W!==void 0){const ut=W[K];if(ut!==void 0)switch(ut.length){case 2:e.vertexAttrib2fv(G.location,ut);break;case 3:e.vertexAttrib3fv(G.location,ut);break;case 4:e.vertexAttrib4fv(G.location,ut);break;default:e.vertexAttrib1fv(G.location,ut)}}}}S()}function b(){I();for(const v in i){const C=i[v];for(const F in C){const U=C[F];for(const B in U)u(U[B].object),delete U[B];delete C[F]}delete i[v]}}function w(v){if(i[v.id]===void 0)return;const C=i[v.id];for(const F in C){const U=C[F];for(const B in U)u(U[B].object),delete U[B];delete C[F]}delete i[v.id]}function A(v){for(const C in i){const F=i[C];if(F[v.id]===void 0)continue;const U=F[v.id];for(const B in U)u(U[B].object),delete U[B];delete F[v.id]}}function I(){E(),r=!0,s!==o&&(s=o,l(s.object))}function E(){o.geometry=null,o.program=null,o.wireframe=!1}return{setup:a,reset:I,resetDefaultState:E,dispose:b,releaseStatesOfGeometry:w,releaseStatesOfProgram:A,initAttributes:g,enableAttribute:m,disableUnusedAttributes:S}}function cE(e,t,n){let i;function o(l){i=l}function s(l,u){e.drawArrays(i,l,u),n.update(u,i,1)}function r(l,u,h){h!==0&&(e.drawArraysInstanced(i,l,u,h),n.update(u,i,h))}function a(l,u,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,u,0,h);let d=0;for(let p=0;p<h;p++)d+=u[p];n.update(d,i,1)}function c(l,u,h,f){if(h===0)return;const d=t.get("WEBGL_multi_draw");if(d===null)for(let p=0;p<l.length;p++)r(l[p],u[p],f[p]);else{d.multiDrawArraysInstancedWEBGL(i,l,0,u,0,f,0,h);let p=0;for(let g=0;g<h;g++)p+=u[g]*f[g];n.update(p,i,1)}}this.setMode=o,this.render=s,this.renderInstances=r,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function lE(e,t,n,i){let o;function s(){if(o!==void 0)return o;if(t.has("EXT_texture_filter_anisotropic")===!0){const A=t.get("EXT_texture_filter_anisotropic");o=e.getParameter(A.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else o=0;return o}function r(A){return!(A!==Ne&&i.convert(A)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(A){const I=A===cs&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(A!==Un&&i.convert(A)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)&&A!==In&&!I)}function c(A){if(A==="highp"){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return"highp";A="mediump"}return A==="mediump"&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=n.precision!==void 0?n.precision:"highp";const u=c(l);u!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",u,"instead."),l=u);const h=n.logarithmicDepthBuffer===!0,f=n.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),d=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),p=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),g=e.getParameter(e.MAX_TEXTURE_SIZE),m=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),S=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),x=e.getParameter(e.MAX_VARYING_VECTORS),M=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),b=p>0,w=e.getParameter(e.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:s,getMaxPrecision:c,textureFormatReadable:r,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:h,reverseDepthBuffer:f,maxTextures:d,maxVertexTextures:p,maxTextureSize:g,maxCubemapSize:m,maxAttributes:_,maxVertexUniforms:S,maxVaryings:x,maxFragmentUniforms:M,vertexTextures:b,maxSamples:w}}function uE(e){const t=this;let n=null,i=0,o=!1,s=!1;const r=new Hi,a=new Ot,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(h,f){const d=h.length!==0||f||i!==0||o;return o=f,i=h.length,d},this.beginShadows=function(){s=!0,u(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(h,f){n=u(h,f,0)},this.setState=function(h,f,d){const p=h.clippingPlanes,g=h.clipIntersection,m=h.clipShadows,_=e.get(h);if(!o||p===null||p.length===0||s&&!m)s?u(null):l();else{const S=s?0:i,x=S*4;let M=_.clippingState||null;c.value=M,M=u(p,f,x,d);for(let b=0;b!==x;++b)M[b]=n[b];_.clippingState=M,this.numIntersection=g?this.numPlanes:0,this.numPlanes+=S}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function u(h,f,d,p){const g=h!==null?h.length:0;let m=null;if(g!==0){if(m=c.value,p!==!0||m===null){const _=d+g*4,S=f.matrixWorldInverse;a.getNormalMatrix(S),(m===null||m.length<_)&&(m=new Float32Array(_));for(let x=0,M=d;x!==g;++x,M+=4)r.copy(h[x]).applyMatrix4(S,a),r.normal.toArray(m,M),m[M+3]=r.constant}c.value=m,c.needsUpdate=!0}return t.numPlanes=g,t.numIntersection=0,m}}function hE(e){let t=new WeakMap;function n(r,a){return a===au?r.mapping=Qo:a===cu&&(r.mapping=jo),r}function i(r){if(r&&r.isTexture){const a=r.mapping;if(a===au||a===cu)if(t.has(r)){const c=t.get(r).texture;return n(c,r.mapping)}else{const c=r.image;if(c&&c.height>0){const l=new yS(c.height);return l.fromEquirectangularTexture(e,r),t.set(r,l),r.addEventListener("dispose",o),n(l.texture,r.mapping)}else return null}}return r}function o(r){const a=r.target;a.removeEventListener("dispose",o);const c=t.get(a);c!==void 0&&(t.delete(a),c.dispose())}function s(){t=new WeakMap}return{get:i,dispose:s}}class Uh extends Ag{constructor(t=-1,n=1,i=1,o=-1,s=.1,r=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=n,this.top=i,this.bottom=o,this.near=s,this.far=r,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,n,i,o,s,r){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=o,this.view.width=s,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),n=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,o=(this.top+this.bottom)/2;let s=i-t,r=i+t,a=o+n,c=o-n;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=l*this.view.offsetX,r=s+l*this.view.width,a-=u*this.view.offsetY,c=a-u*this.view.height}this.projectionMatrix.makeOrthographic(s,r,a,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.zoom=this.zoom,n.object.left=this.left,n.object.right=this.right,n.object.top=this.top,n.object.bottom=this.bottom,n.object.near=this.near,n.object.far=this.far,this.view!==null&&(n.object.view=Object.assign({},this.view)),n}}const Uo=4,pd=[.125,.215,.35,.446,.526,.582],Wi=20,rl=new Uh,md=new lt;let al=null,cl=0,ll=0,ul=!1;const zi=(1+Math.sqrt(5))/2,yo=1/zi,gd=[new L(-zi,yo,0),new L(zi,yo,0),new L(-yo,0,zi),new L(yo,0,zi),new L(0,zi,-yo),new L(0,zi,yo),new L(-1,1,-1),new L(1,1,-1),new L(-1,1,1),new L(1,1,1)];class Fu{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,n=0,i=.1,o=100){al=this._renderer.getRenderTarget(),cl=this._renderer.getActiveCubeFace(),ll=this._renderer.getActiveMipmapLevel(),ul=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(t,i,o,s),n>0&&this._blur(s,0,0,n),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(t,n=null){return this._fromTexture(t,n)}fromCubemap(t,n=null){return this._fromTexture(t,n)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=xd(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Md(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(al,cl,ll),this._renderer.xr.enabled=ul,t.scissorTest=!1,Gr(t,0,0,t.width,t.height)}_fromTexture(t,n){t.mapping===Qo||t.mapping===jo?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),al=this._renderer.getRenderTarget(),cl=this._renderer.getActiveCubeFace(),ll=this._renderer.getActiveMipmapLevel(),ul=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const i=n||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),n=4*this._cubeSize,i={magFilter:_e,minFilter:_e,generateMipmaps:!1,type:cs,format:Ne,colorSpace:ls,depthBuffer:!1},o=_d(t,n,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==n){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=_d(t,n,i);const{_lodMax:s}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=fE(s)),this._blurMaterial=dE(s,t,n)}return o}_compileMaterial(t){const n=new Pt(this._lodPlanes[0],t);this._renderer.compile(n,rl)}_sceneToCubeUV(t,n,i,o){const a=new $e(90,1,n,i),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],u=this._renderer,h=u.autoClear,f=u.toneMapping;u.getClearColor(md),u.toneMapping=vi,u.autoClear=!1;const d=new Ve({name:"PMREM.Background",side:He,depthWrite:!1,depthTest:!1}),p=new Pt(new Ri,d);let g=!1;const m=t.background;m?m.isColor&&(d.color.copy(m),t.background=null,g=!0):(d.color.copy(md),g=!0);for(let _=0;_<6;_++){const S=_%3;S===0?(a.up.set(0,c[_],0),a.lookAt(l[_],0,0)):S===1?(a.up.set(0,0,c[_]),a.lookAt(0,l[_],0)):(a.up.set(0,c[_],0),a.lookAt(0,0,l[_]));const x=this._cubeSize;Gr(o,S*x,_>2?x:0,x,x),u.setRenderTarget(o),g&&u.render(p,a),u.render(t,a)}p.geometry.dispose(),p.material.dispose(),u.toneMapping=f,u.autoClear=h,t.background=m}_textureToCubeUV(t,n){const i=this._renderer,o=t.mapping===Qo||t.mapping===jo;o?(this._cubemapMaterial===null&&(this._cubemapMaterial=xd()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Md());const s=o?this._cubemapMaterial:this._equirectMaterial,r=new Pt(this._lodPlanes[0],s),a=s.uniforms;a.envMap.value=t;const c=this._cubeSize;Gr(n,0,0,3*c,2*c),i.setRenderTarget(n),i.render(r,rl)}_applyPMREM(t){const n=this._renderer,i=n.autoClear;n.autoClear=!1;const o=this._lodPlanes.length;for(let s=1;s<o;s++){const r=Math.sqrt(this._sigmas[s]*this._sigmas[s]-this._sigmas[s-1]*this._sigmas[s-1]),a=gd[(o-s-1)%gd.length];this._blur(t,s-1,s,r,a)}n.autoClear=i}_blur(t,n,i,o,s){const r=this._pingPongRenderTarget;this._halfBlur(t,r,n,i,o,"latitudinal",s),this._halfBlur(r,t,i,i,o,"longitudinal",s)}_halfBlur(t,n,i,o,s,r,a){const c=this._renderer,l=this._blurMaterial;r!=="latitudinal"&&r!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const u=3,h=new Pt(this._lodPlanes[o],l),f=l.uniforms,d=this._sizeLods[i]-1,p=isFinite(s)?Math.PI/(2*d):2*Math.PI/(2*Wi-1),g=s/p,m=isFinite(s)?1+Math.floor(u*g):Wi;m>Wi&&console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${Wi}`);const _=[];let S=0;for(let A=0;A<Wi;++A){const I=A/g,E=Math.exp(-I*I/2);_.push(E),A===0?S+=E:A<m&&(S+=2*E)}for(let A=0;A<_.length;A++)_[A]=_[A]/S;f.envMap.value=t.texture,f.samples.value=m,f.weights.value=_,f.latitudinal.value=r==="latitudinal",a&&(f.poleAxis.value=a);const{_lodMax:x}=this;f.dTheta.value=p,f.mipInt.value=x-i;const M=this._sizeLods[o],b=3*M*(o>x-Uo?o-x+Uo:0),w=4*(this._cubeSize-M);Gr(n,b,w,3*M,2*M),c.setRenderTarget(n),c.render(h,rl)}}function fE(e){const t=[],n=[],i=[];let o=e;const s=e-Uo+1+pd.length;for(let r=0;r<s;r++){const a=Math.pow(2,o);n.push(a);let c=1/a;r>e-Uo?c=pd[r-e+Uo-1]:r===0&&(c=0),i.push(c);const l=1/(a-2),u=-l,h=1+l,f=[u,u,h,u,h,h,u,u,h,h,u,h],d=6,p=6,g=3,m=2,_=1,S=new Float32Array(g*p*d),x=new Float32Array(m*p*d),M=new Float32Array(_*p*d);for(let w=0;w<d;w++){const A=w%3*2/3-1,I=w>2?0:-1,E=[A,I,0,A+2/3,I,0,A+2/3,I+1,0,A,I,0,A+2/3,I+1,0,A,I+1,0];S.set(E,g*p*w),x.set(f,m*p*w);const v=[w,w,w,w,w,w];M.set(v,_*p*w)}const b=new ae;b.setAttribute("position",new Ut(S,g)),b.setAttribute("uv",new Ut(x,m)),b.setAttribute("faceIndex",new Ut(M,_)),t.push(b),o>Uo&&o--}return{lodPlanes:t,sizeLods:n,sigmas:i}}function _d(e,t,n){const i=new wi(e,t,n);return i.texture.mapping=_c,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Gr(e,t,n,i,o){e.viewport.set(t,n,i,o),e.scissor.set(t,n,i,o)}function dE(e,t,n){const i=new Float32Array(Wi),o=new L(0,1,0);return new bn({name:"SphericalGaussianBlur",defines:{n:Wi,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:o}},vertexShader:Fh(),fragmentShader:`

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
		`,blending:Si,depthTest:!1,depthWrite:!1})}function Md(){return new bn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Fh(),fragmentShader:`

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
		`,blending:Si,depthTest:!1,depthWrite:!1})}function xd(){return new bn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Fh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Si,depthTest:!1,depthWrite:!1})}function Fh(){return`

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
	`}function pE(e){let t=new WeakMap,n=null;function i(a){if(a&&a.isTexture){const c=a.mapping,l=c===au||c===cu,u=c===Qo||c===jo;if(l||u){let h=t.get(a);const f=h!==void 0?h.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==f)return n===null&&(n=new Fu(e)),h=l?n.fromEquirectangular(a,h):n.fromCubemap(a,h),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),h.texture;if(h!==void 0)return h.texture;{const d=a.image;return l&&d&&d.height>0||u&&d&&o(d)?(n===null&&(n=new Fu(e)),h=l?n.fromEquirectangular(a):n.fromCubemap(a),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),a.addEventListener("dispose",s),h.texture):null}}}return a}function o(a){let c=0;const l=6;for(let u=0;u<l;u++)a[u]!==void 0&&c++;return c===l}function s(a){const c=a.target;c.removeEventListener("dispose",s);const l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function r(){t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:r}}function mE(e){const t={};function n(i){if(t[i]!==void 0)return t[i];let o;switch(i){case"WEBGL_depth_texture":o=e.getExtension("WEBGL_depth_texture")||e.getExtension("MOZ_WEBGL_depth_texture")||e.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":o=e.getExtension("EXT_texture_filter_anisotropic")||e.getExtension("MOZ_EXT_texture_filter_anisotropic")||e.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":o=e.getExtension("WEBGL_compressed_texture_s3tc")||e.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":o=e.getExtension("WEBGL_compressed_texture_pvrtc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:o=e.getExtension(i)}return t[i]=o,o}return{has:function(i){return n(i)!==null},init:function(){n("EXT_color_buffer_float"),n("WEBGL_clip_cull_distance"),n("OES_texture_float_linear"),n("EXT_color_buffer_half_float"),n("WEBGL_multisampled_render_to_texture"),n("WEBGL_render_shared_exponent")},get:function(i){const o=n(i);return o===null&&Bs("THREE.WebGLRenderer: "+i+" extension not supported."),o}}}function gE(e,t,n,i){const o={},s=new WeakMap;function r(h){const f=h.target;f.index!==null&&t.remove(f.index);for(const p in f.attributes)t.remove(f.attributes[p]);for(const p in f.morphAttributes){const g=f.morphAttributes[p];for(let m=0,_=g.length;m<_;m++)t.remove(g[m])}f.removeEventListener("dispose",r),delete o[f.id];const d=s.get(f);d&&(t.remove(d),s.delete(f)),i.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,n.memory.geometries--}function a(h,f){return o[f.id]===!0||(f.addEventListener("dispose",r),o[f.id]=!0,n.memory.geometries++),f}function c(h){const f=h.attributes;for(const p in f)t.update(f[p],e.ARRAY_BUFFER);const d=h.morphAttributes;for(const p in d){const g=d[p];for(let m=0,_=g.length;m<_;m++)t.update(g[m],e.ARRAY_BUFFER)}}function l(h){const f=[],d=h.index,p=h.attributes.position;let g=0;if(d!==null){const S=d.array;g=d.version;for(let x=0,M=S.length;x<M;x+=3){const b=S[x+0],w=S[x+1],A=S[x+2];f.push(b,w,w,A,A,b)}}else if(p!==void 0){const S=p.array;g=p.version;for(let x=0,M=S.length/3-1;x<M;x+=3){const b=x+0,w=x+1,A=x+2;f.push(b,w,w,A,A,b)}}else return;const m=new(xg(f)?Tg:Eg)(f,1);m.version=g;const _=s.get(h);_&&t.remove(_),s.set(h,m)}function u(h){const f=s.get(h);if(f){const d=h.index;d!==null&&f.version<d.version&&l(h)}else l(h);return s.get(h)}return{get:a,update:c,getWireframeAttribute:u}}function _E(e,t,n){let i;function o(f){i=f}let s,r;function a(f){s=f.type,r=f.bytesPerElement}function c(f,d){e.drawElements(i,d,s,f*r),n.update(d,i,1)}function l(f,d,p){p!==0&&(e.drawElementsInstanced(i,d,s,f*r,p),n.update(d,i,p))}function u(f,d,p){if(p===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,d,0,s,f,0,p);let m=0;for(let _=0;_<p;_++)m+=d[_];n.update(m,i,1)}function h(f,d,p,g){if(p===0)return;const m=t.get("WEBGL_multi_draw");if(m===null)for(let _=0;_<f.length;_++)l(f[_]/r,d[_],g[_]);else{m.multiDrawElementsInstancedWEBGL(i,d,0,s,f,0,g,0,p);let _=0;for(let S=0;S<p;S++)_+=d[S]*g[S];n.update(_,i,1)}}this.setMode=o,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=u,this.renderMultiDrawInstances=h}function ME(e){const t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function i(s,r,a){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=a*(s/3);break;case e.LINES:n.lines+=a*(s/2);break;case e.LINE_STRIP:n.lines+=a*(s-1);break;case e.LINE_LOOP:n.lines+=a*s;break;case e.POINTS:n.points+=a*s;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",r);break}}function o(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:o,update:i}}function xE(e,t,n){const i=new WeakMap,o=new ne;function s(r,a,c){const l=r.morphTargetInfluences,u=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,h=u!==void 0?u.length:0;let f=i.get(a);if(f===void 0||f.count!==h){let E=function(){A.dispose(),i.delete(a),a.removeEventListener("dispose",E)};f!==void 0&&f.texture.dispose();const d=a.morphAttributes.position!==void 0,p=a.morphAttributes.normal!==void 0,g=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],_=a.morphAttributes.normal||[],S=a.morphAttributes.color||[];let x=0;d===!0&&(x=1),p===!0&&(x=2),g===!0&&(x=3);let M=a.attributes.position.count*x,b=1;M>t.maxTextureSize&&(b=Math.ceil(M/t.maxTextureSize),M=t.maxTextureSize);const w=new Float32Array(M*b*4*h),A=new vg(w,M,b,h);A.type=In,A.needsUpdate=!0;const I=x*4;for(let v=0;v<h;v++){const C=m[v],F=_[v],U=S[v],B=M*b*4*v;for(let Y=0;Y<C.count;Y++){const W=Y*I;d===!0&&(o.fromBufferAttribute(C,Y),w[B+W+0]=o.x,w[B+W+1]=o.y,w[B+W+2]=o.z,w[B+W+3]=0),p===!0&&(o.fromBufferAttribute(F,Y),w[B+W+4]=o.x,w[B+W+5]=o.y,w[B+W+6]=o.z,w[B+W+7]=0),g===!0&&(o.fromBufferAttribute(U,Y),w[B+W+8]=o.x,w[B+W+9]=o.y,w[B+W+10]=o.z,w[B+W+11]=U.itemSize===4?o.w:1)}}f={count:h,texture:A,size:new yt(M,b)},i.set(a,f),a.addEventListener("dispose",E)}if(r.isInstancedMesh===!0&&r.morphTexture!==null)c.getUniforms().setValue(e,"morphTexture",r.morphTexture,n);else{let d=0;for(let g=0;g<l.length;g++)d+=l[g];const p=a.morphTargetsRelative?1:1-d;c.getUniforms().setValue(e,"morphTargetBaseInfluence",p),c.getUniforms().setValue(e,"morphTargetInfluences",l)}c.getUniforms().setValue(e,"morphTargetsTexture",f.texture,n),c.getUniforms().setValue(e,"morphTargetsTextureSize",f.size)}return{update:s}}function SE(e,t,n,i){let o=new WeakMap;function s(c){const l=i.render.frame,u=c.geometry,h=t.get(c,u);if(o.get(h)!==l&&(t.update(h),o.set(h,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),o.get(c)!==l&&(n.update(c.instanceMatrix,e.ARRAY_BUFFER),c.instanceColor!==null&&n.update(c.instanceColor,e.ARRAY_BUFFER),o.set(c,l))),c.isSkinnedMesh){const f=c.skeleton;o.get(f)!==l&&(f.update(),o.set(f,l))}return h}function r(){o=new WeakMap}function a(c){const l=c.target;l.removeEventListener("dispose",a),n.remove(l.instanceMatrix),l.instanceColor!==null&&n.remove(l.instanceColor)}return{update:s,dispose:r}}class Cg extends Re{constructor(t,n,i,o,s,r,a,c,l,u=Xo){if(u!==Xo&&u!==es)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&u===Xo&&(i=Zi),i===void 0&&u===es&&(i=ts),super(null,o,s,r,a,c,u,i,l),this.isDepthTexture=!0,this.image={width:t,height:n},this.magFilter=a!==void 0?a:ze,this.minFilter=c!==void 0?c:ze,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){const n=super.toJSON(t);return this.compareFunction!==null&&(n.compareFunction=this.compareFunction),n}}const Ig=new Re,Sd=new Cg(1,1),Pg=new vg,Lg=new rS,Dg=new bg,vd=[],yd=[],Ed=new Float32Array(16),Td=new Float32Array(9),wd=new Float32Array(4);function hs(e,t,n){const i=e[0];if(i<=0||i>0)return e;const o=t*n;let s=vd[o];if(s===void 0&&(s=new Float32Array(o),vd[o]=s),t!==0){i.toArray(s,0);for(let r=1,a=0;r!==t;++r)a+=n,e[r].toArray(s,a)}return s}function Ee(e,t){if(e.length!==t.length)return!1;for(let n=0,i=e.length;n<i;n++)if(e[n]!==t[n])return!1;return!0}function Te(e,t){for(let n=0,i=t.length;n<i;n++)e[n]=t[n]}function Sc(e,t){let n=yd[t];n===void 0&&(n=new Int32Array(t),yd[t]=n);for(let i=0;i!==t;++i)n[i]=e.allocateTextureUnit();return n}function vE(e,t){const n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function yE(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ee(n,t))return;e.uniform2fv(this.addr,t),Te(n,t)}}function EE(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(Ee(n,t))return;e.uniform3fv(this.addr,t),Te(n,t)}}function TE(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ee(n,t))return;e.uniform4fv(this.addr,t),Te(n,t)}}function wE(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ee(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Te(n,t)}else{if(Ee(n,i))return;wd.set(i),e.uniformMatrix2fv(this.addr,!1,wd),Te(n,i)}}function AE(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ee(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Te(n,t)}else{if(Ee(n,i))return;Td.set(i),e.uniformMatrix3fv(this.addr,!1,Td),Te(n,i)}}function bE(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ee(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Te(n,t)}else{if(Ee(n,i))return;Ed.set(i),e.uniformMatrix4fv(this.addr,!1,Ed),Te(n,i)}}function RE(e,t){const n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function CE(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ee(n,t))return;e.uniform2iv(this.addr,t),Te(n,t)}}function IE(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ee(n,t))return;e.uniform3iv(this.addr,t),Te(n,t)}}function PE(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ee(n,t))return;e.uniform4iv(this.addr,t),Te(n,t)}}function LE(e,t){const n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function DE(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ee(n,t))return;e.uniform2uiv(this.addr,t),Te(n,t)}}function NE(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ee(n,t))return;e.uniform3uiv(this.addr,t),Te(n,t)}}function OE(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ee(n,t))return;e.uniform4uiv(this.addr,t),Te(n,t)}}function UE(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o);let s;this.type===e.SAMPLER_2D_SHADOW?(Sd.compareFunction=Mg,s=Sd):s=Ig,n.setTexture2D(t||s,o)}function FE(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTexture3D(t||Lg,o)}function BE(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTextureCube(t||Dg,o)}function kE(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTexture2DArray(t||Pg,o)}function HE(e){switch(e){case 5126:return vE;case 35664:return yE;case 35665:return EE;case 35666:return TE;case 35674:return wE;case 35675:return AE;case 35676:return bE;case 5124:case 35670:return RE;case 35667:case 35671:return CE;case 35668:case 35672:return IE;case 35669:case 35673:return PE;case 5125:return LE;case 36294:return DE;case 36295:return NE;case 36296:return OE;case 35678:case 36198:case 36298:case 36306:case 35682:return UE;case 35679:case 36299:case 36307:return FE;case 35680:case 36300:case 36308:case 36293:return BE;case 36289:case 36303:case 36311:case 36292:return kE}}function zE(e,t){e.uniform1fv(this.addr,t)}function GE(e,t){const n=hs(t,this.size,2);e.uniform2fv(this.addr,n)}function WE(e,t){const n=hs(t,this.size,3);e.uniform3fv(this.addr,n)}function VE(e,t){const n=hs(t,this.size,4);e.uniform4fv(this.addr,n)}function XE(e,t){const n=hs(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function YE(e,t){const n=hs(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function $E(e,t){const n=hs(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function KE(e,t){e.uniform1iv(this.addr,t)}function qE(e,t){e.uniform2iv(this.addr,t)}function ZE(e,t){e.uniform3iv(this.addr,t)}function JE(e,t){e.uniform4iv(this.addr,t)}function QE(e,t){e.uniform1uiv(this.addr,t)}function jE(e,t){e.uniform2uiv(this.addr,t)}function tT(e,t){e.uniform3uiv(this.addr,t)}function eT(e,t){e.uniform4uiv(this.addr,t)}function nT(e,t,n){const i=this.cache,o=t.length,s=Sc(n,o);Ee(i,s)||(e.uniform1iv(this.addr,s),Te(i,s));for(let r=0;r!==o;++r)n.setTexture2D(t[r]||Ig,s[r])}function iT(e,t,n){const i=this.cache,o=t.length,s=Sc(n,o);Ee(i,s)||(e.uniform1iv(this.addr,s),Te(i,s));for(let r=0;r!==o;++r)n.setTexture3D(t[r]||Lg,s[r])}function oT(e,t,n){const i=this.cache,o=t.length,s=Sc(n,o);Ee(i,s)||(e.uniform1iv(this.addr,s),Te(i,s));for(let r=0;r!==o;++r)n.setTextureCube(t[r]||Dg,s[r])}function sT(e,t,n){const i=this.cache,o=t.length,s=Sc(n,o);Ee(i,s)||(e.uniform1iv(this.addr,s),Te(i,s));for(let r=0;r!==o;++r)n.setTexture2DArray(t[r]||Pg,s[r])}function rT(e){switch(e){case 5126:return zE;case 35664:return GE;case 35665:return WE;case 35666:return VE;case 35674:return XE;case 35675:return YE;case 35676:return $E;case 5124:case 35670:return KE;case 35667:case 35671:return qE;case 35668:case 35672:return ZE;case 35669:case 35673:return JE;case 5125:return QE;case 36294:return jE;case 36295:return tT;case 36296:return eT;case 35678:case 36198:case 36298:case 36306:case 35682:return nT;case 35679:case 36299:case 36307:return iT;case 35680:case 36300:case 36308:case 36293:return oT;case 36289:case 36303:case 36311:case 36292:return sT}}class aT{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.setValue=HE(n.type)}}class cT{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.size=n.size,this.setValue=rT(n.type)}}class lT{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,n,i){const o=this.seq;for(let s=0,r=o.length;s!==r;++s){const a=o[s];a.setValue(t,n[a.id],i)}}}const hl=/(\w+)(\])?(\[|\.)?/g;function Ad(e,t){e.seq.push(t),e.map[t.id]=t}function uT(e,t,n){const i=e.name,o=i.length;for(hl.lastIndex=0;;){const s=hl.exec(i),r=hl.lastIndex;let a=s[1];const c=s[2]==="]",l=s[3];if(c&&(a=a|0),l===void 0||l==="["&&r+2===o){Ad(n,l===void 0?new aT(a,e,t):new cT(a,e,t));break}else{let h=n.map[a];h===void 0&&(h=new lT(a),Ad(n,h)),n=h}}}class wa{constructor(t,n){this.seq=[],this.map={};const i=t.getProgramParameter(n,t.ACTIVE_UNIFORMS);for(let o=0;o<i;++o){const s=t.getActiveUniform(n,o),r=t.getUniformLocation(n,s.name);uT(s,r,this)}}setValue(t,n,i,o){const s=this.map[n];s!==void 0&&s.setValue(t,i,o)}setOptional(t,n,i){const o=n[i];o!==void 0&&this.setValue(t,i,o)}static upload(t,n,i,o){for(let s=0,r=n.length;s!==r;++s){const a=n[s],c=i[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,o)}}static seqWithValue(t,n){const i=[];for(let o=0,s=t.length;o!==s;++o){const r=t[o];r.id in n&&i.push(r)}return i}}function bd(e,t,n){const i=e.createShader(t);return e.shaderSource(i,n),e.compileShader(i),i}const hT=37297;let fT=0;function dT(e,t){const n=e.split(`
`),i=[],o=Math.max(t-6,0),s=Math.min(t+6,n.length);for(let r=o;r<s;r++){const a=r+1;i.push(`${a===t?">":" "} ${a}: ${n[r]}`)}return i.join(`
`)}const Rd=new Ot;function pT(e){Kt._getMatrix(Rd,Kt.workingColorSpace,e);const t=`mat3( ${Rd.elements.map(n=>n.toFixed(4))} )`;switch(Kt.getTransfer(e)){case Mc:return[t,"LinearTransferOETF"];case oe:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",e),[t,"LinearTransferOETF"]}}function Cd(e,t,n){const i=e.getShaderParameter(t,e.COMPILE_STATUS),o=e.getShaderInfoLog(t).trim();if(i&&o==="")return"";const s=/ERROR: 0:(\d+)/.exec(o);if(s){const r=parseInt(s[1]);return n.toUpperCase()+`

`+o+`

`+dT(e.getShaderSource(t),r)}else return o}function mT(e,t){const n=pT(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,"}"].join(`
`)}function gT(e,t){let n;switch(t){case _1:n="Linear";break;case M1:n="Reinhard";break;case x1:n="Cineon";break;case ag:n="ACESFilmic";break;case v1:n="AgX";break;case y1:n="Neutral";break;case S1:n="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),n="Linear"}return"vec3 "+e+"( vec3 color ) { return "+n+"ToneMapping( color ); }"}const Wr=new L;function _T(){Kt.getLuminanceCoefficients(Wr);const e=Wr.x.toFixed(4),t=Wr.y.toFixed(4),n=Wr.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${e}, ${t}, ${n} );`,"	return dot( weights, rgb );","}"].join(`
`)}function MT(e){return[e.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",e.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ks).join(`
`)}function xT(e){const t=[];for(const n in e){const i=e[n];i!==!1&&t.push("#define "+n+" "+i)}return t.join(`
`)}function ST(e,t){const n={},i=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let o=0;o<i;o++){const s=e.getActiveAttrib(t,o),r=s.name;let a=1;s.type===e.FLOAT_MAT2&&(a=2),s.type===e.FLOAT_MAT3&&(a=3),s.type===e.FLOAT_MAT4&&(a=4),n[r]={type:s.type,location:e.getAttribLocation(t,r),locationSize:a}}return n}function ks(e){return e!==""}function Id(e,t){const n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Pd(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const vT=/^[ \t]*#include +<([\w\d./]+)>/gm;function Bu(e){return e.replace(vT,ET)}const yT=new Map;function ET(e,t){let n=Bt[t];if(n===void 0){const i=yT.get(t);if(i!==void 0)n=Bt[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return Bu(n)}const TT=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Ld(e){return e.replace(TT,wT)}function wT(e,t,n,i){let o="";for(let s=parseInt(t);s<parseInt(n);s++)o+=i.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return o}function Dd(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}function AT(e){let t="SHADOWMAP_TYPE_BASIC";return e.shadowMapType===rg?t="SHADOWMAP_TYPE_PCF":e.shadowMapType===Zx?t="SHADOWMAP_TYPE_PCF_SOFT":e.shadowMapType===$n&&(t="SHADOWMAP_TYPE_VSM"),t}function bT(e){let t="ENVMAP_TYPE_CUBE";if(e.envMap)switch(e.envMapMode){case Qo:case jo:t="ENVMAP_TYPE_CUBE";break;case _c:t="ENVMAP_TYPE_CUBE_UV";break}return t}function RT(e){let t="ENVMAP_MODE_REFLECTION";if(e.envMap)switch(e.envMapMode){case jo:t="ENVMAP_MODE_REFRACTION";break}return t}function CT(e){let t="ENVMAP_BLENDING_NONE";if(e.envMap)switch(e.combine){case Th:t="ENVMAP_BLENDING_MULTIPLY";break;case m1:t="ENVMAP_BLENDING_MIX";break;case g1:t="ENVMAP_BLENDING_ADD";break}return t}function IT(e){const t=e.envMapCubeUVHeight;if(t===null)return null;const n=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,n),112)),texelHeight:i,maxMip:n}}function PT(e,t,n,i){const o=e.getContext(),s=n.defines;let r=n.vertexShader,a=n.fragmentShader;const c=AT(n),l=bT(n),u=RT(n),h=CT(n),f=IT(n),d=MT(n),p=xT(s),g=o.createProgram();let m,_,S=n.glslVersion?"#version "+n.glslVersion+`
`:"";n.isRawShaderMaterial?(m=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p].filter(ks).join(`
`),m.length>0&&(m+=`
`),_=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p].filter(ks).join(`
`),_.length>0&&(_+=`
`)):(m=[Dd(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p,n.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",n.batching?"#define USE_BATCHING":"",n.batchingColor?"#define USE_BATCHING_COLOR":"",n.instancing?"#define USE_INSTANCING":"",n.instancingColor?"#define USE_INSTANCING_COLOR":"",n.instancingMorph?"#define USE_INSTANCING_MORPH":"",n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+u:"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.displacementMap?"#define USE_DISPLACEMENTMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.mapUv?"#define MAP_UV "+n.mapUv:"",n.alphaMapUv?"#define ALPHAMAP_UV "+n.alphaMapUv:"",n.lightMapUv?"#define LIGHTMAP_UV "+n.lightMapUv:"",n.aoMapUv?"#define AOMAP_UV "+n.aoMapUv:"",n.emissiveMapUv?"#define EMISSIVEMAP_UV "+n.emissiveMapUv:"",n.bumpMapUv?"#define BUMPMAP_UV "+n.bumpMapUv:"",n.normalMapUv?"#define NORMALMAP_UV "+n.normalMapUv:"",n.displacementMapUv?"#define DISPLACEMENTMAP_UV "+n.displacementMapUv:"",n.metalnessMapUv?"#define METALNESSMAP_UV "+n.metalnessMapUv:"",n.roughnessMapUv?"#define ROUGHNESSMAP_UV "+n.roughnessMapUv:"",n.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+n.anisotropyMapUv:"",n.clearcoatMapUv?"#define CLEARCOATMAP_UV "+n.clearcoatMapUv:"",n.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+n.clearcoatNormalMapUv:"",n.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+n.clearcoatRoughnessMapUv:"",n.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+n.iridescenceMapUv:"",n.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+n.iridescenceThicknessMapUv:"",n.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+n.sheenColorMapUv:"",n.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+n.sheenRoughnessMapUv:"",n.specularMapUv?"#define SPECULARMAP_UV "+n.specularMapUv:"",n.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+n.specularColorMapUv:"",n.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+n.specularIntensityMapUv:"",n.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+n.transmissionMapUv:"",n.thicknessMapUv?"#define THICKNESSMAP_UV "+n.thicknessMapUv:"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.flatShading?"#define FLAT_SHADED":"",n.skinning?"#define USE_SKINNING":"",n.morphTargets?"#define USE_MORPHTARGETS":"",n.morphNormals&&n.flatShading===!1?"#define USE_MORPHNORMALS":"",n.morphColors?"#define USE_MORPHCOLORS":"",n.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+n.morphTextureStride:"",n.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+n.morphTargetsCount:"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.sizeAttenuation?"#define USE_SIZEATTENUATION":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ks).join(`
`),_=[Dd(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p,n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",n.map?"#define USE_MAP":"",n.matcap?"#define USE_MATCAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+l:"",n.envMap?"#define "+u:"",n.envMap?"#define "+h:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoat?"#define USE_CLEARCOAT":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.dispersion?"#define USE_DISPERSION":"",n.iridescence?"#define USE_IRIDESCENCE":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaTest?"#define USE_ALPHATEST":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.sheen?"#define USE_SHEEN":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors||n.instancingColor||n.batchingColor?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.gradientMap?"#define USE_GRADIENTMAP":"",n.flatShading?"#define FLAT_SHADED":"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",n.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",n.toneMapping!==vi?"#define TONE_MAPPING":"",n.toneMapping!==vi?Bt.tonemapping_pars_fragment:"",n.toneMapping!==vi?gT("toneMapping",n.toneMapping):"",n.dithering?"#define DITHERING":"",n.opaque?"#define OPAQUE":"",Bt.colorspace_pars_fragment,mT("linearToOutputTexel",n.outputColorSpace),_T(),n.useDepthPacking?"#define DEPTH_PACKING "+n.depthPacking:"",`
`].filter(ks).join(`
`)),r=Bu(r),r=Id(r,n),r=Pd(r,n),a=Bu(a),a=Id(a,n),a=Pd(a,n),r=Ld(r),a=Ld(a),n.isRawShaderMaterial!==!0&&(S=`#version 300 es
`,m=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,_=["#define varying in",n.glslVersion===Yf?"":"layout(location = 0) out highp vec4 pc_fragColor;",n.glslVersion===Yf?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+_);const x=S+m+r,M=S+_+a,b=bd(o,o.VERTEX_SHADER,x),w=bd(o,o.FRAGMENT_SHADER,M);o.attachShader(g,b),o.attachShader(g,w),n.index0AttributeName!==void 0?o.bindAttribLocation(g,0,n.index0AttributeName):n.morphTargets===!0&&o.bindAttribLocation(g,0,"position"),o.linkProgram(g);function A(C){if(e.debug.checkShaderErrors){const F=o.getProgramInfoLog(g).trim(),U=o.getShaderInfoLog(b).trim(),B=o.getShaderInfoLog(w).trim();let Y=!0,W=!0;if(o.getProgramParameter(g,o.LINK_STATUS)===!1)if(Y=!1,typeof e.debug.onShaderError=="function")e.debug.onShaderError(o,g,b,w);else{const K=Cd(o,b,"vertex"),G=Cd(o,w,"fragment");console.error("THREE.WebGLProgram: Shader Error "+o.getError()+" - VALIDATE_STATUS "+o.getProgramParameter(g,o.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+F+`
`+K+`
`+G)}else F!==""?console.warn("THREE.WebGLProgram: Program Info Log:",F):(U===""||B==="")&&(W=!1);W&&(C.diagnostics={runnable:Y,programLog:F,vertexShader:{log:U,prefix:m},fragmentShader:{log:B,prefix:_}})}o.deleteShader(b),o.deleteShader(w),I=new wa(o,g),E=ST(o,g)}let I;this.getUniforms=function(){return I===void 0&&A(this),I};let E;this.getAttributes=function(){return E===void 0&&A(this),E};let v=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return v===!1&&(v=o.getProgramParameter(g,hT)),v},this.destroy=function(){i.releaseStatesOfProgram(this),o.deleteProgram(g),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=fT++,this.cacheKey=t,this.usedTimes=1,this.program=g,this.vertexShader=b,this.fragmentShader=w,this}let LT=0;class DT{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const n=t.vertexShader,i=t.fragmentShader,o=this._getShaderStage(n),s=this._getShaderStage(i),r=this._getShaderCacheForMaterial(t);return r.has(o)===!1&&(r.add(o),o.usedTimes++),r.has(s)===!1&&(r.add(s),s.usedTimes++),this}remove(t){const n=this.materialCache.get(t);for(const i of n)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const n=this.materialCache;let i=n.get(t);return i===void 0&&(i=new Set,n.set(t,i)),i}_getShaderStage(t){const n=this.shaderCache;let i=n.get(t);return i===void 0&&(i=new NT(t),n.set(t,i)),i}}class NT{constructor(t){this.id=LT++,this.code=t,this.usedTimes=0}}function OT(e,t,n,i,o,s,r){const a=new Nh,c=new DT,l=new Set,u=[],h=o.logarithmicDepthBuffer,f=o.vertexTextures;let d=o.precision;const p={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function g(E){return l.add(E),E===0?"uv":`uv${E}`}function m(E,v,C,F,U){const B=F.fog,Y=U.geometry,W=E.isMeshStandardMaterial?F.environment:null,K=(E.isMeshStandardMaterial?n:t).get(E.envMap||W),G=K&&K.mapping===_c?K.image.height:null,et=p[E.type];E.precision!==null&&(d=o.getMaxPrecision(E.precision),d!==E.precision&&console.warn("THREE.WebGLProgram.getParameters:",E.precision,"not supported, using",d,"instead."));const ut=Y.morphAttributes.position||Y.morphAttributes.normal||Y.morphAttributes.color,Mt=ut!==void 0?ut.length:0;let Lt=0;Y.morphAttributes.position!==void 0&&(Lt=1),Y.morphAttributes.normal!==void 0&&(Lt=2),Y.morphAttributes.color!==void 0&&(Lt=3);let Ht,X,j,pt;if(et){const te=Cn[et];Ht=te.vertexShader,X=te.fragmentShader}else Ht=E.vertexShader,X=E.fragmentShader,c.update(E),j=c.getVertexShaderID(E),pt=c.getFragmentShaderID(E);const it=e.getRenderTarget(),Tt=e.state.buffers.depth.getReversed(),Ct=U.isInstancedMesh===!0,kt=U.isBatchedMesh===!0,ue=!!E.map,zt=!!E.matcap,Gt=!!K,N=!!E.aoMap,en=!!E.lightMap,Wt=!!E.bumpMap,Vt=!!E.normalMap,wt=!!E.displacementMap,he=!!E.emissiveMap,Et=!!E.metalnessMap,R=!!E.roughnessMap,y=E.anisotropy>0,k=E.clearcoat>0,q=E.dispersion>0,J=E.iridescence>0,$=E.sheen>0,xt=E.transmission>0,st=y&&!!E.anisotropyMap,ht=k&&!!E.clearcoatMap,$t=k&&!!E.clearcoatNormalMap,Q=k&&!!E.clearcoatRoughnessMap,ft=J&&!!E.iridescenceMap,At=J&&!!E.iridescenceThicknessMap,Rt=$&&!!E.sheenColorMap,dt=$&&!!E.sheenRoughnessMap,Xt=!!E.specularMap,Ft=!!E.specularColorMap,ce=!!E.specularIntensityMap,P=xt&&!!E.transmissionMap,ot=xt&&!!E.thicknessMap,V=!!E.gradientMap,Z=!!E.alphaMap,ct=E.alphaTest>0,rt=!!E.alphaHash,Dt=!!E.extensions;let xe=vi;E.toneMapped&&(it===null||it.isXRRenderTarget===!0)&&(xe=e.toneMapping);const Ie={shaderID:et,shaderType:E.type,shaderName:E.name,vertexShader:Ht,fragmentShader:X,defines:E.defines,customVertexShaderID:j,customFragmentShaderID:pt,isRawShaderMaterial:E.isRawShaderMaterial===!0,glslVersion:E.glslVersion,precision:d,batching:kt,batchingColor:kt&&U._colorsTexture!==null,instancing:Ct,instancingColor:Ct&&U.instanceColor!==null,instancingMorph:Ct&&U.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:it===null?e.outputColorSpace:it.isXRRenderTarget===!0?it.texture.colorSpace:ls,alphaToCoverage:!!E.alphaToCoverage,map:ue,matcap:zt,envMap:Gt,envMapMode:Gt&&K.mapping,envMapCubeUVHeight:G,aoMap:N,lightMap:en,bumpMap:Wt,normalMap:Vt,displacementMap:f&&wt,emissiveMap:he,normalMapObjectSpace:Vt&&E.normalMapType===A1,normalMapTangentSpace:Vt&&E.normalMapType===Lh,metalnessMap:Et,roughnessMap:R,anisotropy:y,anisotropyMap:st,clearcoat:k,clearcoatMap:ht,clearcoatNormalMap:$t,clearcoatRoughnessMap:Q,dispersion:q,iridescence:J,iridescenceMap:ft,iridescenceThicknessMap:At,sheen:$,sheenColorMap:Rt,sheenRoughnessMap:dt,specularMap:Xt,specularColorMap:Ft,specularIntensityMap:ce,transmission:xt,transmissionMap:P,thicknessMap:ot,gradientMap:V,opaque:E.transparent===!1&&E.blending===Vo&&E.alphaToCoverage===!1,alphaMap:Z,alphaTest:ct,alphaHash:rt,combine:E.combine,mapUv:ue&&g(E.map.channel),aoMapUv:N&&g(E.aoMap.channel),lightMapUv:en&&g(E.lightMap.channel),bumpMapUv:Wt&&g(E.bumpMap.channel),normalMapUv:Vt&&g(E.normalMap.channel),displacementMapUv:wt&&g(E.displacementMap.channel),emissiveMapUv:he&&g(E.emissiveMap.channel),metalnessMapUv:Et&&g(E.metalnessMap.channel),roughnessMapUv:R&&g(E.roughnessMap.channel),anisotropyMapUv:st&&g(E.anisotropyMap.channel),clearcoatMapUv:ht&&g(E.clearcoatMap.channel),clearcoatNormalMapUv:$t&&g(E.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Q&&g(E.clearcoatRoughnessMap.channel),iridescenceMapUv:ft&&g(E.iridescenceMap.channel),iridescenceThicknessMapUv:At&&g(E.iridescenceThicknessMap.channel),sheenColorMapUv:Rt&&g(E.sheenColorMap.channel),sheenRoughnessMapUv:dt&&g(E.sheenRoughnessMap.channel),specularMapUv:Xt&&g(E.specularMap.channel),specularColorMapUv:Ft&&g(E.specularColorMap.channel),specularIntensityMapUv:ce&&g(E.specularIntensityMap.channel),transmissionMapUv:P&&g(E.transmissionMap.channel),thicknessMapUv:ot&&g(E.thicknessMap.channel),alphaMapUv:Z&&g(E.alphaMap.channel),vertexTangents:!!Y.attributes.tangent&&(Vt||y),vertexColors:E.vertexColors,vertexAlphas:E.vertexColors===!0&&!!Y.attributes.color&&Y.attributes.color.itemSize===4,pointsUvs:U.isPoints===!0&&!!Y.attributes.uv&&(ue||Z),fog:!!B,useFog:E.fog===!0,fogExp2:!!B&&B.isFogExp2,flatShading:E.flatShading===!0,sizeAttenuation:E.sizeAttenuation===!0,logarithmicDepthBuffer:h,reverseDepthBuffer:Tt,skinning:U.isSkinnedMesh===!0,morphTargets:Y.morphAttributes.position!==void 0,morphNormals:Y.morphAttributes.normal!==void 0,morphColors:Y.morphAttributes.color!==void 0,morphTargetsCount:Mt,morphTextureStride:Lt,numDirLights:v.directional.length,numPointLights:v.point.length,numSpotLights:v.spot.length,numSpotLightMaps:v.spotLightMap.length,numRectAreaLights:v.rectArea.length,numHemiLights:v.hemi.length,numDirLightShadows:v.directionalShadowMap.length,numPointLightShadows:v.pointShadowMap.length,numSpotLightShadows:v.spotShadowMap.length,numSpotLightShadowsWithMaps:v.numSpotLightShadowsWithMaps,numLightProbes:v.numLightProbes,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:E.dithering,shadowMapEnabled:e.shadowMap.enabled&&C.length>0,shadowMapType:e.shadowMap.type,toneMapping:xe,decodeVideoTexture:ue&&E.map.isVideoTexture===!0&&Kt.getTransfer(E.map.colorSpace)===oe,decodeVideoTextureEmissive:he&&E.emissiveMap.isVideoTexture===!0&&Kt.getTransfer(E.emissiveMap.colorSpace)===oe,premultipliedAlpha:E.premultipliedAlpha,doubleSided:E.side===qt,flipSided:E.side===He,useDepthPacking:E.depthPacking>=0,depthPacking:E.depthPacking||0,index0AttributeName:E.index0AttributeName,extensionClipCullDistance:Dt&&E.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Dt&&E.extensions.multiDraw===!0||kt)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:E.customProgramCacheKey()};return Ie.vertexUv1s=l.has(1),Ie.vertexUv2s=l.has(2),Ie.vertexUv3s=l.has(3),l.clear(),Ie}function _(E){const v=[];if(E.shaderID?v.push(E.shaderID):(v.push(E.customVertexShaderID),v.push(E.customFragmentShaderID)),E.defines!==void 0)for(const C in E.defines)v.push(C),v.push(E.defines[C]);return E.isRawShaderMaterial===!1&&(S(v,E),x(v,E),v.push(e.outputColorSpace)),v.push(E.customProgramCacheKey),v.join()}function S(E,v){E.push(v.precision),E.push(v.outputColorSpace),E.push(v.envMapMode),E.push(v.envMapCubeUVHeight),E.push(v.mapUv),E.push(v.alphaMapUv),E.push(v.lightMapUv),E.push(v.aoMapUv),E.push(v.bumpMapUv),E.push(v.normalMapUv),E.push(v.displacementMapUv),E.push(v.emissiveMapUv),E.push(v.metalnessMapUv),E.push(v.roughnessMapUv),E.push(v.anisotropyMapUv),E.push(v.clearcoatMapUv),E.push(v.clearcoatNormalMapUv),E.push(v.clearcoatRoughnessMapUv),E.push(v.iridescenceMapUv),E.push(v.iridescenceThicknessMapUv),E.push(v.sheenColorMapUv),E.push(v.sheenRoughnessMapUv),E.push(v.specularMapUv),E.push(v.specularColorMapUv),E.push(v.specularIntensityMapUv),E.push(v.transmissionMapUv),E.push(v.thicknessMapUv),E.push(v.combine),E.push(v.fogExp2),E.push(v.sizeAttenuation),E.push(v.morphTargetsCount),E.push(v.morphAttributeCount),E.push(v.numDirLights),E.push(v.numPointLights),E.push(v.numSpotLights),E.push(v.numSpotLightMaps),E.push(v.numHemiLights),E.push(v.numRectAreaLights),E.push(v.numDirLightShadows),E.push(v.numPointLightShadows),E.push(v.numSpotLightShadows),E.push(v.numSpotLightShadowsWithMaps),E.push(v.numLightProbes),E.push(v.shadowMapType),E.push(v.toneMapping),E.push(v.numClippingPlanes),E.push(v.numClipIntersection),E.push(v.depthPacking)}function x(E,v){a.disableAll(),v.supportsVertexTextures&&a.enable(0),v.instancing&&a.enable(1),v.instancingColor&&a.enable(2),v.instancingMorph&&a.enable(3),v.matcap&&a.enable(4),v.envMap&&a.enable(5),v.normalMapObjectSpace&&a.enable(6),v.normalMapTangentSpace&&a.enable(7),v.clearcoat&&a.enable(8),v.iridescence&&a.enable(9),v.alphaTest&&a.enable(10),v.vertexColors&&a.enable(11),v.vertexAlphas&&a.enable(12),v.vertexUv1s&&a.enable(13),v.vertexUv2s&&a.enable(14),v.vertexUv3s&&a.enable(15),v.vertexTangents&&a.enable(16),v.anisotropy&&a.enable(17),v.alphaHash&&a.enable(18),v.batching&&a.enable(19),v.dispersion&&a.enable(20),v.batchingColor&&a.enable(21),E.push(a.mask),a.disableAll(),v.fog&&a.enable(0),v.useFog&&a.enable(1),v.flatShading&&a.enable(2),v.logarithmicDepthBuffer&&a.enable(3),v.reverseDepthBuffer&&a.enable(4),v.skinning&&a.enable(5),v.morphTargets&&a.enable(6),v.morphNormals&&a.enable(7),v.morphColors&&a.enable(8),v.premultipliedAlpha&&a.enable(9),v.shadowMapEnabled&&a.enable(10),v.doubleSided&&a.enable(11),v.flipSided&&a.enable(12),v.useDepthPacking&&a.enable(13),v.dithering&&a.enable(14),v.transmission&&a.enable(15),v.sheen&&a.enable(16),v.opaque&&a.enable(17),v.pointsUvs&&a.enable(18),v.decodeVideoTexture&&a.enable(19),v.decodeVideoTextureEmissive&&a.enable(20),v.alphaToCoverage&&a.enable(21),E.push(a.mask)}function M(E){const v=p[E.type];let C;if(v){const F=Cn[v];C=MS.clone(F.uniforms)}else C=E.uniforms;return C}function b(E,v){let C;for(let F=0,U=u.length;F<U;F++){const B=u[F];if(B.cacheKey===v){C=B,++C.usedTimes;break}}return C===void 0&&(C=new PT(e,v,E,s),u.push(C)),C}function w(E){if(--E.usedTimes===0){const v=u.indexOf(E);u[v]=u[u.length-1],u.pop(),E.destroy()}}function A(E){c.remove(E)}function I(){c.dispose()}return{getParameters:m,getProgramCacheKey:_,getUniforms:M,acquireProgram:b,releaseProgram:w,releaseShaderCache:A,programs:u,dispose:I}}function UT(){let e=new WeakMap;function t(r){return e.has(r)}function n(r){let a=e.get(r);return a===void 0&&(a={},e.set(r,a)),a}function i(r){e.delete(r)}function o(r,a,c){e.get(r)[a]=c}function s(){e=new WeakMap}return{has:t,get:n,remove:i,update:o,dispose:s}}function FT(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.material.id!==t.material.id?e.material.id-t.material.id:e.z!==t.z?e.z-t.z:e.id-t.id}function Nd(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.z!==t.z?t.z-e.z:e.id-t.id}function Od(){const e=[];let t=0;const n=[],i=[],o=[];function s(){t=0,n.length=0,i.length=0,o.length=0}function r(h,f,d,p,g,m){let _=e[t];return _===void 0?(_={id:h.id,object:h,geometry:f,material:d,groupOrder:p,renderOrder:h.renderOrder,z:g,group:m},e[t]=_):(_.id=h.id,_.object=h,_.geometry=f,_.material=d,_.groupOrder=p,_.renderOrder=h.renderOrder,_.z=g,_.group=m),t++,_}function a(h,f,d,p,g,m){const _=r(h,f,d,p,g,m);d.transmission>0?i.push(_):d.transparent===!0?o.push(_):n.push(_)}function c(h,f,d,p,g,m){const _=r(h,f,d,p,g,m);d.transmission>0?i.unshift(_):d.transparent===!0?o.unshift(_):n.unshift(_)}function l(h,f){n.length>1&&n.sort(h||FT),i.length>1&&i.sort(f||Nd),o.length>1&&o.sort(f||Nd)}function u(){for(let h=t,f=e.length;h<f;h++){const d=e[h];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:n,transmissive:i,transparent:o,init:s,push:a,unshift:c,finish:u,sort:l}}function BT(){let e=new WeakMap;function t(i,o){const s=e.get(i);let r;return s===void 0?(r=new Od,e.set(i,[r])):o>=s.length?(r=new Od,s.push(r)):r=s[o],r}function n(){e=new WeakMap}return{get:t,dispose:n}}function kT(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={direction:new L,color:new lt};break;case"SpotLight":n={position:new L,direction:new L,color:new lt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":n={position:new L,color:new lt,distance:0,decay:0};break;case"HemisphereLight":n={direction:new L,skyColor:new lt,groundColor:new lt};break;case"RectAreaLight":n={color:new lt,position:new L,halfWidth:new L,halfHeight:new L};break}return e[t.id]=n,n}}}function HT(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new yt};break;case"SpotLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new yt};break;case"PointLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new yt,shadowCameraNear:1,shadowCameraFar:1e3};break}return e[t.id]=n,n}}}let zT=0;function GT(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+(t.map?1:0)-(e.map?1:0)}function WT(e){const t=new kT,n=HT(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)i.probe.push(new L);const o=new L,s=new Zt,r=new Zt;function a(l){let u=0,h=0,f=0;for(let E=0;E<9;E++)i.probe[E].set(0,0,0);let d=0,p=0,g=0,m=0,_=0,S=0,x=0,M=0,b=0,w=0,A=0;l.sort(GT);for(let E=0,v=l.length;E<v;E++){const C=l[E],F=C.color,U=C.intensity,B=C.distance,Y=C.shadow&&C.shadow.map?C.shadow.map.texture:null;if(C.isAmbientLight)u+=F.r*U,h+=F.g*U,f+=F.b*U;else if(C.isLightProbe){for(let W=0;W<9;W++)i.probe[W].addScaledVector(C.sh.coefficients[W],U);A++}else if(C.isDirectionalLight){const W=t.get(C);if(W.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){const K=C.shadow,G=n.get(C);G.shadowIntensity=K.intensity,G.shadowBias=K.bias,G.shadowNormalBias=K.normalBias,G.shadowRadius=K.radius,G.shadowMapSize=K.mapSize,i.directionalShadow[d]=G,i.directionalShadowMap[d]=Y,i.directionalShadowMatrix[d]=C.shadow.matrix,S++}i.directional[d]=W,d++}else if(C.isSpotLight){const W=t.get(C);W.position.setFromMatrixPosition(C.matrixWorld),W.color.copy(F).multiplyScalar(U),W.distance=B,W.coneCos=Math.cos(C.angle),W.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),W.decay=C.decay,i.spot[g]=W;const K=C.shadow;if(C.map&&(i.spotLightMap[b]=C.map,b++,K.updateMatrices(C),C.castShadow&&w++),i.spotLightMatrix[g]=K.matrix,C.castShadow){const G=n.get(C);G.shadowIntensity=K.intensity,G.shadowBias=K.bias,G.shadowNormalBias=K.normalBias,G.shadowRadius=K.radius,G.shadowMapSize=K.mapSize,i.spotShadow[g]=G,i.spotShadowMap[g]=Y,M++}g++}else if(C.isRectAreaLight){const W=t.get(C);W.color.copy(F).multiplyScalar(U),W.halfWidth.set(C.width*.5,0,0),W.halfHeight.set(0,C.height*.5,0),i.rectArea[m]=W,m++}else if(C.isPointLight){const W=t.get(C);if(W.color.copy(C.color).multiplyScalar(C.intensity),W.distance=C.distance,W.decay=C.decay,C.castShadow){const K=C.shadow,G=n.get(C);G.shadowIntensity=K.intensity,G.shadowBias=K.bias,G.shadowNormalBias=K.normalBias,G.shadowRadius=K.radius,G.shadowMapSize=K.mapSize,G.shadowCameraNear=K.camera.near,G.shadowCameraFar=K.camera.far,i.pointShadow[p]=G,i.pointShadowMap[p]=Y,i.pointShadowMatrix[p]=C.shadow.matrix,x++}i.point[p]=W,p++}else if(C.isHemisphereLight){const W=t.get(C);W.skyColor.copy(C.color).multiplyScalar(U),W.groundColor.copy(C.groundColor).multiplyScalar(U),i.hemi[_]=W,_++}}m>0&&(e.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=nt.LTC_FLOAT_1,i.rectAreaLTC2=nt.LTC_FLOAT_2):(i.rectAreaLTC1=nt.LTC_HALF_1,i.rectAreaLTC2=nt.LTC_HALF_2)),i.ambient[0]=u,i.ambient[1]=h,i.ambient[2]=f;const I=i.hash;(I.directionalLength!==d||I.pointLength!==p||I.spotLength!==g||I.rectAreaLength!==m||I.hemiLength!==_||I.numDirectionalShadows!==S||I.numPointShadows!==x||I.numSpotShadows!==M||I.numSpotMaps!==b||I.numLightProbes!==A)&&(i.directional.length=d,i.spot.length=g,i.rectArea.length=m,i.point.length=p,i.hemi.length=_,i.directionalShadow.length=S,i.directionalShadowMap.length=S,i.pointShadow.length=x,i.pointShadowMap.length=x,i.spotShadow.length=M,i.spotShadowMap.length=M,i.directionalShadowMatrix.length=S,i.pointShadowMatrix.length=x,i.spotLightMatrix.length=M+b-w,i.spotLightMap.length=b,i.numSpotLightShadowsWithMaps=w,i.numLightProbes=A,I.directionalLength=d,I.pointLength=p,I.spotLength=g,I.rectAreaLength=m,I.hemiLength=_,I.numDirectionalShadows=S,I.numPointShadows=x,I.numSpotShadows=M,I.numSpotMaps=b,I.numLightProbes=A,i.version=zT++)}function c(l,u){let h=0,f=0,d=0,p=0,g=0;const m=u.matrixWorldInverse;for(let _=0,S=l.length;_<S;_++){const x=l[_];if(x.isDirectionalLight){const M=i.directional[h];M.direction.setFromMatrixPosition(x.matrixWorld),o.setFromMatrixPosition(x.target.matrixWorld),M.direction.sub(o),M.direction.transformDirection(m),h++}else if(x.isSpotLight){const M=i.spot[d];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(m),M.direction.setFromMatrixPosition(x.matrixWorld),o.setFromMatrixPosition(x.target.matrixWorld),M.direction.sub(o),M.direction.transformDirection(m),d++}else if(x.isRectAreaLight){const M=i.rectArea[p];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(m),r.identity(),s.copy(x.matrixWorld),s.premultiply(m),r.extractRotation(s),M.halfWidth.set(x.width*.5,0,0),M.halfHeight.set(0,x.height*.5,0),M.halfWidth.applyMatrix4(r),M.halfHeight.applyMatrix4(r),p++}else if(x.isPointLight){const M=i.point[f];M.position.setFromMatrixPosition(x.matrixWorld),M.position.applyMatrix4(m),f++}else if(x.isHemisphereLight){const M=i.hemi[g];M.direction.setFromMatrixPosition(x.matrixWorld),M.direction.transformDirection(m),g++}}}return{setup:a,setupView:c,state:i}}function Ud(e){const t=new WT(e),n=[],i=[];function o(u){l.camera=u,n.length=0,i.length=0}function s(u){n.push(u)}function r(u){i.push(u)}function a(){t.setup(n)}function c(u){t.setupView(n,u)}const l={lightsArray:n,shadowsArray:i,camera:null,lights:t,transmissionRenderTarget:{}};return{init:o,state:l,setupLights:a,setupLightsView:c,pushLight:s,pushShadow:r}}function VT(e){let t=new WeakMap;function n(o,s=0){const r=t.get(o);let a;return r===void 0?(a=new Ud(e),t.set(o,[a])):s>=r.length?(a=new Ud(e),r.push(a)):a=r[s],a}function i(){t=new WeakMap}return{get:n,dispose:i}}class XT extends jn{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=T1,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class YT extends jn{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}const $T=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,KT=`uniform sampler2D shadow_pass;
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
}`;function qT(e,t,n){let i=new Oh;const o=new yt,s=new yt,r=new ne,a=new XT({depthPacking:w1}),c=new YT,l={},u=n.maxTextureSize,h={[Ti]:He,[He]:Ti,[qt]:qt},f=new bn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new yt},radius:{value:4}},vertexShader:$T,fragmentShader:KT}),d=f.clone();d.defines.HORIZONTAL_PASS=1;const p=new ae;p.setAttribute("position",new Ut(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const g=new Pt(p,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=rg;let _=this.type;this.render=function(w,A,I){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||w.length===0)return;const E=e.getRenderTarget(),v=e.getActiveCubeFace(),C=e.getActiveMipmapLevel(),F=e.state;F.setBlending(Si),F.buffers.color.setClear(1,1,1,1),F.buffers.depth.setTest(!0),F.setScissorTest(!1);const U=_!==$n&&this.type===$n,B=_===$n&&this.type!==$n;for(let Y=0,W=w.length;Y<W;Y++){const K=w[Y],G=K.shadow;if(G===void 0){console.warn("THREE.WebGLShadowMap:",K,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;o.copy(G.mapSize);const et=G.getFrameExtents();if(o.multiply(et),s.copy(G.mapSize),(o.x>u||o.y>u)&&(o.x>u&&(s.x=Math.floor(u/et.x),o.x=s.x*et.x,G.mapSize.x=s.x),o.y>u&&(s.y=Math.floor(u/et.y),o.y=s.y*et.y,G.mapSize.y=s.y)),G.map===null||U===!0||B===!0){const Mt=this.type!==$n?{minFilter:ze,magFilter:ze}:{};G.map!==null&&G.map.dispose(),G.map=new wi(o.x,o.y,Mt),G.map.texture.name=K.name+".shadowMap",G.camera.updateProjectionMatrix()}e.setRenderTarget(G.map),e.clear();const ut=G.getViewportCount();for(let Mt=0;Mt<ut;Mt++){const Lt=G.getViewport(Mt);r.set(s.x*Lt.x,s.y*Lt.y,s.x*Lt.z,s.y*Lt.w),F.viewport(r),G.updateMatrices(K,Mt),i=G.getFrustum(),M(A,I,G.camera,K,this.type)}G.isPointLightShadow!==!0&&this.type===$n&&S(G,I),G.needsUpdate=!1}_=this.type,m.needsUpdate=!1,e.setRenderTarget(E,v,C)};function S(w,A){const I=t.update(g);f.defines.VSM_SAMPLES!==w.blurSamples&&(f.defines.VSM_SAMPLES=w.blurSamples,d.defines.VSM_SAMPLES=w.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),w.mapPass===null&&(w.mapPass=new wi(o.x,o.y)),f.uniforms.shadow_pass.value=w.map.texture,f.uniforms.resolution.value=w.mapSize,f.uniforms.radius.value=w.radius,e.setRenderTarget(w.mapPass),e.clear(),e.renderBufferDirect(A,null,I,f,g,null),d.uniforms.shadow_pass.value=w.mapPass.texture,d.uniforms.resolution.value=w.mapSize,d.uniforms.radius.value=w.radius,e.setRenderTarget(w.map),e.clear(),e.renderBufferDirect(A,null,I,d,g,null)}function x(w,A,I,E){let v=null;const C=I.isPointLight===!0?w.customDistanceMaterial:w.customDepthMaterial;if(C!==void 0)v=C;else if(v=I.isPointLight===!0?c:a,e.localClippingEnabled&&A.clipShadows===!0&&Array.isArray(A.clippingPlanes)&&A.clippingPlanes.length!==0||A.displacementMap&&A.displacementScale!==0||A.alphaMap&&A.alphaTest>0||A.map&&A.alphaTest>0){const F=v.uuid,U=A.uuid;let B=l[F];B===void 0&&(B={},l[F]=B);let Y=B[U];Y===void 0&&(Y=v.clone(),B[U]=Y,A.addEventListener("dispose",b)),v=Y}if(v.visible=A.visible,v.wireframe=A.wireframe,E===$n?v.side=A.shadowSide!==null?A.shadowSide:A.side:v.side=A.shadowSide!==null?A.shadowSide:h[A.side],v.alphaMap=A.alphaMap,v.alphaTest=A.alphaTest,v.map=A.map,v.clipShadows=A.clipShadows,v.clippingPlanes=A.clippingPlanes,v.clipIntersection=A.clipIntersection,v.displacementMap=A.displacementMap,v.displacementScale=A.displacementScale,v.displacementBias=A.displacementBias,v.wireframeLinewidth=A.wireframeLinewidth,v.linewidth=A.linewidth,I.isPointLight===!0&&v.isMeshDistanceMaterial===!0){const F=e.properties.get(v);F.light=I}return v}function M(w,A,I,E,v){if(w.visible===!1)return;if(w.layers.test(A.layers)&&(w.isMesh||w.isLine||w.isPoints)&&(w.castShadow||w.receiveShadow&&v===$n)&&(!w.frustumCulled||i.intersectsObject(w))){w.modelViewMatrix.multiplyMatrices(I.matrixWorldInverse,w.matrixWorld);const U=t.update(w),B=w.material;if(Array.isArray(B)){const Y=U.groups;for(let W=0,K=Y.length;W<K;W++){const G=Y[W],et=B[G.materialIndex];if(et&&et.visible){const ut=x(w,et,E,v);w.onBeforeShadow(e,w,A,I,U,ut,G),e.renderBufferDirect(I,null,U,ut,w,G),w.onAfterShadow(e,w,A,I,U,ut,G)}}}else if(B.visible){const Y=x(w,B,E,v);w.onBeforeShadow(e,w,A,I,U,Y,null),e.renderBufferDirect(I,null,U,Y,w,null),w.onAfterShadow(e,w,A,I,U,Y,null)}}const F=w.children;for(let U=0,B=F.length;U<B;U++)M(F[U],A,I,E,v)}function b(w){w.target.removeEventListener("dispose",b);for(const I in l){const E=l[I],v=w.target.uuid;v in E&&(E[v].dispose(),delete E[v])}}}const ZT={[tu]:eu,[nu]:su,[iu]:ru,[Jo]:ou,[eu]:tu,[su]:nu,[ru]:iu,[ou]:Jo};function JT(e,t){function n(){let P=!1;const ot=new ne;let V=null;const Z=new ne(0,0,0,0);return{setMask:function(ct){V!==ct&&!P&&(e.colorMask(ct,ct,ct,ct),V=ct)},setLocked:function(ct){P=ct},setClear:function(ct,rt,Dt,xe,Ie){Ie===!0&&(ct*=xe,rt*=xe,Dt*=xe),ot.set(ct,rt,Dt,xe),Z.equals(ot)===!1&&(e.clearColor(ct,rt,Dt,xe),Z.copy(ot))},reset:function(){P=!1,V=null,Z.set(-1,0,0,0)}}}function i(){let P=!1,ot=!1,V=null,Z=null,ct=null;return{setReversed:function(rt){if(ot!==rt){const Dt=t.get("EXT_clip_control");ot?Dt.clipControlEXT(Dt.LOWER_LEFT_EXT,Dt.ZERO_TO_ONE_EXT):Dt.clipControlEXT(Dt.LOWER_LEFT_EXT,Dt.NEGATIVE_ONE_TO_ONE_EXT);const xe=ct;ct=null,this.setClear(xe)}ot=rt},getReversed:function(){return ot},setTest:function(rt){rt?it(e.DEPTH_TEST):Tt(e.DEPTH_TEST)},setMask:function(rt){V!==rt&&!P&&(e.depthMask(rt),V=rt)},setFunc:function(rt){if(ot&&(rt=ZT[rt]),Z!==rt){switch(rt){case tu:e.depthFunc(e.NEVER);break;case eu:e.depthFunc(e.ALWAYS);break;case nu:e.depthFunc(e.LESS);break;case Jo:e.depthFunc(e.LEQUAL);break;case iu:e.depthFunc(e.EQUAL);break;case ou:e.depthFunc(e.GEQUAL);break;case su:e.depthFunc(e.GREATER);break;case ru:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}Z=rt}},setLocked:function(rt){P=rt},setClear:function(rt){ct!==rt&&(ot&&(rt=1-rt),e.clearDepth(rt),ct=rt)},reset:function(){P=!1,V=null,Z=null,ct=null,ot=!1}}}function o(){let P=!1,ot=null,V=null,Z=null,ct=null,rt=null,Dt=null,xe=null,Ie=null;return{setTest:function(te){P||(te?it(e.STENCIL_TEST):Tt(e.STENCIL_TEST))},setMask:function(te){ot!==te&&!P&&(e.stencilMask(te),ot=te)},setFunc:function(te,dn,Hn){(V!==te||Z!==dn||ct!==Hn)&&(e.stencilFunc(te,dn,Hn),V=te,Z=dn,ct=Hn)},setOp:function(te,dn,Hn){(rt!==te||Dt!==dn||xe!==Hn)&&(e.stencilOp(te,dn,Hn),rt=te,Dt=dn,xe=Hn)},setLocked:function(te){P=te},setClear:function(te){Ie!==te&&(e.clearStencil(te),Ie=te)},reset:function(){P=!1,ot=null,V=null,Z=null,ct=null,rt=null,Dt=null,xe=null,Ie=null}}}const s=new n,r=new i,a=new o,c=new WeakMap,l=new WeakMap;let u={},h={},f=new WeakMap,d=[],p=null,g=!1,m=null,_=null,S=null,x=null,M=null,b=null,w=null,A=new lt(0,0,0),I=0,E=!1,v=null,C=null,F=null,U=null,B=null;const Y=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let W=!1,K=0;const G=e.getParameter(e.VERSION);G.indexOf("WebGL")!==-1?(K=parseFloat(/^WebGL (\d)/.exec(G)[1]),W=K>=1):G.indexOf("OpenGL ES")!==-1&&(K=parseFloat(/^OpenGL ES (\d)/.exec(G)[1]),W=K>=2);let et=null,ut={};const Mt=e.getParameter(e.SCISSOR_BOX),Lt=e.getParameter(e.VIEWPORT),Ht=new ne().fromArray(Mt),X=new ne().fromArray(Lt);function j(P,ot,V,Z){const ct=new Uint8Array(4),rt=e.createTexture();e.bindTexture(P,rt),e.texParameteri(P,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(P,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let Dt=0;Dt<V;Dt++)P===e.TEXTURE_3D||P===e.TEXTURE_2D_ARRAY?e.texImage3D(ot,0,e.RGBA,1,1,Z,0,e.RGBA,e.UNSIGNED_BYTE,ct):e.texImage2D(ot+Dt,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,ct);return rt}const pt={};pt[e.TEXTURE_2D]=j(e.TEXTURE_2D,e.TEXTURE_2D,1),pt[e.TEXTURE_CUBE_MAP]=j(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),pt[e.TEXTURE_2D_ARRAY]=j(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),pt[e.TEXTURE_3D]=j(e.TEXTURE_3D,e.TEXTURE_3D,1,1),s.setClear(0,0,0,1),r.setClear(1),a.setClear(0),it(e.DEPTH_TEST),r.setFunc(Jo),Wt(!1),Vt(Gf),it(e.CULL_FACE),N(Si);function it(P){u[P]!==!0&&(e.enable(P),u[P]=!0)}function Tt(P){u[P]!==!1&&(e.disable(P),u[P]=!1)}function Ct(P,ot){return h[P]!==ot?(e.bindFramebuffer(P,ot),h[P]=ot,P===e.DRAW_FRAMEBUFFER&&(h[e.FRAMEBUFFER]=ot),P===e.FRAMEBUFFER&&(h[e.DRAW_FRAMEBUFFER]=ot),!0):!1}function kt(P,ot){let V=d,Z=!1;if(P){V=f.get(ot),V===void 0&&(V=[],f.set(ot,V));const ct=P.textures;if(V.length!==ct.length||V[0]!==e.COLOR_ATTACHMENT0){for(let rt=0,Dt=ct.length;rt<Dt;rt++)V[rt]=e.COLOR_ATTACHMENT0+rt;V.length=ct.length,Z=!0}}else V[0]!==e.BACK&&(V[0]=e.BACK,Z=!0);Z&&e.drawBuffers(V)}function ue(P){return p!==P?(e.useProgram(P),p=P,!0):!1}const zt={[Gi]:e.FUNC_ADD,[Qx]:e.FUNC_SUBTRACT,[jx]:e.FUNC_REVERSE_SUBTRACT};zt[t1]=e.MIN,zt[e1]=e.MAX;const Gt={[n1]:e.ZERO,[i1]:e.ONE,[o1]:e.SRC_COLOR,[Ql]:e.SRC_ALPHA,[u1]:e.SRC_ALPHA_SATURATE,[c1]:e.DST_COLOR,[r1]:e.DST_ALPHA,[s1]:e.ONE_MINUS_SRC_COLOR,[jl]:e.ONE_MINUS_SRC_ALPHA,[l1]:e.ONE_MINUS_DST_COLOR,[a1]:e.ONE_MINUS_DST_ALPHA,[h1]:e.CONSTANT_COLOR,[f1]:e.ONE_MINUS_CONSTANT_COLOR,[d1]:e.CONSTANT_ALPHA,[p1]:e.ONE_MINUS_CONSTANT_ALPHA};function N(P,ot,V,Z,ct,rt,Dt,xe,Ie,te){if(P===Si){g===!0&&(Tt(e.BLEND),g=!1);return}if(g===!1&&(it(e.BLEND),g=!0),P!==Jx){if(P!==m||te!==E){if((_!==Gi||M!==Gi)&&(e.blendEquation(e.FUNC_ADD),_=Gi,M=Gi),te)switch(P){case Vo:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case Zo:e.blendFunc(e.ONE,e.ONE);break;case Wf:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case Vf:e.blendFuncSeparate(e.ZERO,e.SRC_COLOR,e.ZERO,e.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",P);break}else switch(P){case Vo:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case Zo:e.blendFunc(e.SRC_ALPHA,e.ONE);break;case Wf:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case Vf:e.blendFunc(e.ZERO,e.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",P);break}S=null,x=null,b=null,w=null,A.set(0,0,0),I=0,m=P,E=te}return}ct=ct||ot,rt=rt||V,Dt=Dt||Z,(ot!==_||ct!==M)&&(e.blendEquationSeparate(zt[ot],zt[ct]),_=ot,M=ct),(V!==S||Z!==x||rt!==b||Dt!==w)&&(e.blendFuncSeparate(Gt[V],Gt[Z],Gt[rt],Gt[Dt]),S=V,x=Z,b=rt,w=Dt),(xe.equals(A)===!1||Ie!==I)&&(e.blendColor(xe.r,xe.g,xe.b,Ie),A.copy(xe),I=Ie),m=P,E=!1}function en(P,ot){P.side===qt?Tt(e.CULL_FACE):it(e.CULL_FACE);let V=P.side===He;ot&&(V=!V),Wt(V),P.blending===Vo&&P.transparent===!1?N(Si):N(P.blending,P.blendEquation,P.blendSrc,P.blendDst,P.blendEquationAlpha,P.blendSrcAlpha,P.blendDstAlpha,P.blendColor,P.blendAlpha,P.premultipliedAlpha),r.setFunc(P.depthFunc),r.setTest(P.depthTest),r.setMask(P.depthWrite),s.setMask(P.colorWrite);const Z=P.stencilWrite;a.setTest(Z),Z&&(a.setMask(P.stencilWriteMask),a.setFunc(P.stencilFunc,P.stencilRef,P.stencilFuncMask),a.setOp(P.stencilFail,P.stencilZFail,P.stencilZPass)),he(P.polygonOffset,P.polygonOffsetFactor,P.polygonOffsetUnits),P.alphaToCoverage===!0?it(e.SAMPLE_ALPHA_TO_COVERAGE):Tt(e.SAMPLE_ALPHA_TO_COVERAGE)}function Wt(P){v!==P&&(P?e.frontFace(e.CW):e.frontFace(e.CCW),v=P)}function Vt(P){P!==Kx?(it(e.CULL_FACE),P!==C&&(P===Gf?e.cullFace(e.BACK):P===qx?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))):Tt(e.CULL_FACE),C=P}function wt(P){P!==F&&(W&&e.lineWidth(P),F=P)}function he(P,ot,V){P?(it(e.POLYGON_OFFSET_FILL),(U!==ot||B!==V)&&(e.polygonOffset(ot,V),U=ot,B=V)):Tt(e.POLYGON_OFFSET_FILL)}function Et(P){P?it(e.SCISSOR_TEST):Tt(e.SCISSOR_TEST)}function R(P){P===void 0&&(P=e.TEXTURE0+Y-1),et!==P&&(e.activeTexture(P),et=P)}function y(P,ot,V){V===void 0&&(et===null?V=e.TEXTURE0+Y-1:V=et);let Z=ut[V];Z===void 0&&(Z={type:void 0,texture:void 0},ut[V]=Z),(Z.type!==P||Z.texture!==ot)&&(et!==V&&(e.activeTexture(V),et=V),e.bindTexture(P,ot||pt[P]),Z.type=P,Z.texture=ot)}function k(){const P=ut[et];P!==void 0&&P.type!==void 0&&(e.bindTexture(P.type,null),P.type=void 0,P.texture=void 0)}function q(){try{e.compressedTexImage2D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function J(){try{e.compressedTexImage3D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function $(){try{e.texSubImage2D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function xt(){try{e.texSubImage3D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function st(){try{e.compressedTexSubImage2D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function ht(){try{e.compressedTexSubImage3D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function $t(){try{e.texStorage2D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function Q(){try{e.texStorage3D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function ft(){try{e.texImage2D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function At(){try{e.texImage3D.apply(e,arguments)}catch(P){console.error("THREE.WebGLState:",P)}}function Rt(P){Ht.equals(P)===!1&&(e.scissor(P.x,P.y,P.z,P.w),Ht.copy(P))}function dt(P){X.equals(P)===!1&&(e.viewport(P.x,P.y,P.z,P.w),X.copy(P))}function Xt(P,ot){let V=l.get(ot);V===void 0&&(V=new WeakMap,l.set(ot,V));let Z=V.get(P);Z===void 0&&(Z=e.getUniformBlockIndex(ot,P.name),V.set(P,Z))}function Ft(P,ot){const Z=l.get(ot).get(P);c.get(ot)!==Z&&(e.uniformBlockBinding(ot,Z,P.__bindingPointIndex),c.set(ot,Z))}function ce(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),u={},et=null,ut={},h={},f=new WeakMap,d=[],p=null,g=!1,m=null,_=null,S=null,x=null,M=null,b=null,w=null,A=new lt(0,0,0),I=0,E=!1,v=null,C=null,F=null,U=null,B=null,Ht.set(0,0,e.canvas.width,e.canvas.height),X.set(0,0,e.canvas.width,e.canvas.height),s.reset(),r.reset(),a.reset()}return{buffers:{color:s,depth:r,stencil:a},enable:it,disable:Tt,bindFramebuffer:Ct,drawBuffers:kt,useProgram:ue,setBlending:N,setMaterial:en,setFlipSided:Wt,setCullFace:Vt,setLineWidth:wt,setPolygonOffset:he,setScissorTest:Et,activeTexture:R,bindTexture:y,unbindTexture:k,compressedTexImage2D:q,compressedTexImage3D:J,texImage2D:ft,texImage3D:At,updateUBOMapping:Xt,uniformBlockBinding:Ft,texStorage2D:$t,texStorage3D:Q,texSubImage2D:$,texSubImage3D:xt,compressedTexSubImage2D:st,compressedTexSubImage3D:ht,scissor:Rt,viewport:dt,reset:ce}}function Fd(e,t,n,i){const o=QT(i);switch(n){case fg:return e*t;case pg:return e*t;case mg:return e*t*2;case Rh:return e*t/o.components*o.byteLength;case Ch:return e*t/o.components*o.byteLength;case gg:return e*t*2/o.components*o.byteLength;case Ih:return e*t*2/o.components*o.byteLength;case dg:return e*t*3/o.components*o.byteLength;case Ne:return e*t*4/o.components*o.byteLength;case Ph:return e*t*4/o.components*o.byteLength;case Sa:case va:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case ya:case Ea:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case hu:case du:return Math.max(e,16)*Math.max(t,8)/4;case uu:case fu:return Math.max(e,8)*Math.max(t,8)/2;case pu:case mu:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case gu:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case _u:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case Mu:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case xu:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case Su:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case vu:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case yu:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case Eu:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case Tu:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case wu:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Au:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case bu:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case Ru:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Cu:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Iu:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case Ta:case Pu:case Lu:return Math.ceil(e/4)*Math.ceil(t/4)*16;case _g:case Du:return Math.ceil(e/4)*Math.ceil(t/4)*8;case Nu:case Ou:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${n} format.`)}function QT(e){switch(e){case Un:case lg:return{byteLength:1,components:1};case sr:case ug:case cs:return{byteLength:2,components:1};case Ah:case bh:return{byteLength:2,components:4};case Zi:case wh:case In:return{byteLength:4,components:1};case hg:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${e}.`)}function jT(e,t,n,i,o,s,r){const a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new yt,u=new WeakMap;let h;const f=new WeakMap;let d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(R,y){return d?new OffscreenCanvas(R,y):ar("canvas")}function g(R,y,k){let q=1;const J=Et(R);if((J.width>k||J.height>k)&&(q=k/Math.max(J.width,J.height)),q<1)if(typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&R instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&R instanceof ImageBitmap||typeof VideoFrame<"u"&&R instanceof VideoFrame){const $=Math.floor(q*J.width),xt=Math.floor(q*J.height);h===void 0&&(h=p($,xt));const st=y?p($,xt):h;return st.width=$,st.height=xt,st.getContext("2d").drawImage(R,0,0,$,xt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+J.width+"x"+J.height+") to ("+$+"x"+xt+")."),st}else return"data"in R&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+J.width+"x"+J.height+")."),R;return R}function m(R){return R.generateMipmaps}function _(R){e.generateMipmap(R)}function S(R){return R.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:R.isWebGL3DRenderTarget?e.TEXTURE_3D:R.isWebGLArrayRenderTarget||R.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function x(R,y,k,q,J=!1){if(R!==null){if(e[R]!==void 0)return e[R];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+R+"'")}let $=y;if(y===e.RED&&(k===e.FLOAT&&($=e.R32F),k===e.HALF_FLOAT&&($=e.R16F),k===e.UNSIGNED_BYTE&&($=e.R8)),y===e.RED_INTEGER&&(k===e.UNSIGNED_BYTE&&($=e.R8UI),k===e.UNSIGNED_SHORT&&($=e.R16UI),k===e.UNSIGNED_INT&&($=e.R32UI),k===e.BYTE&&($=e.R8I),k===e.SHORT&&($=e.R16I),k===e.INT&&($=e.R32I)),y===e.RG&&(k===e.FLOAT&&($=e.RG32F),k===e.HALF_FLOAT&&($=e.RG16F),k===e.UNSIGNED_BYTE&&($=e.RG8)),y===e.RG_INTEGER&&(k===e.UNSIGNED_BYTE&&($=e.RG8UI),k===e.UNSIGNED_SHORT&&($=e.RG16UI),k===e.UNSIGNED_INT&&($=e.RG32UI),k===e.BYTE&&($=e.RG8I),k===e.SHORT&&($=e.RG16I),k===e.INT&&($=e.RG32I)),y===e.RGB_INTEGER&&(k===e.UNSIGNED_BYTE&&($=e.RGB8UI),k===e.UNSIGNED_SHORT&&($=e.RGB16UI),k===e.UNSIGNED_INT&&($=e.RGB32UI),k===e.BYTE&&($=e.RGB8I),k===e.SHORT&&($=e.RGB16I),k===e.INT&&($=e.RGB32I)),y===e.RGBA_INTEGER&&(k===e.UNSIGNED_BYTE&&($=e.RGBA8UI),k===e.UNSIGNED_SHORT&&($=e.RGBA16UI),k===e.UNSIGNED_INT&&($=e.RGBA32UI),k===e.BYTE&&($=e.RGBA8I),k===e.SHORT&&($=e.RGBA16I),k===e.INT&&($=e.RGBA32I)),y===e.RGB&&k===e.UNSIGNED_INT_5_9_9_9_REV&&($=e.RGB9_E5),y===e.RGBA){const xt=J?Mc:Kt.getTransfer(q);k===e.FLOAT&&($=e.RGBA32F),k===e.HALF_FLOAT&&($=e.RGBA16F),k===e.UNSIGNED_BYTE&&($=xt===oe?e.SRGB8_ALPHA8:e.RGBA8),k===e.UNSIGNED_SHORT_4_4_4_4&&($=e.RGBA4),k===e.UNSIGNED_SHORT_5_5_5_1&&($=e.RGB5_A1)}return($===e.R16F||$===e.R32F||$===e.RG16F||$===e.RG32F||$===e.RGBA16F||$===e.RGBA32F)&&t.get("EXT_color_buffer_float"),$}function M(R,y){let k;return R?y===null||y===Zi||y===ts?k=e.DEPTH24_STENCIL8:y===In?k=e.DEPTH32F_STENCIL8:y===sr&&(k=e.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):y===null||y===Zi||y===ts?k=e.DEPTH_COMPONENT24:y===In?k=e.DEPTH_COMPONENT32F:y===sr&&(k=e.DEPTH_COMPONENT16),k}function b(R,y){return m(R)===!0||R.isFramebufferTexture&&R.minFilter!==ze&&R.minFilter!==_e?Math.log2(Math.max(y.width,y.height))+1:R.mipmaps!==void 0&&R.mipmaps.length>0?R.mipmaps.length:R.isCompressedTexture&&Array.isArray(R.image)?y.mipmaps.length:1}function w(R){const y=R.target;y.removeEventListener("dispose",w),I(y),y.isVideoTexture&&u.delete(y)}function A(R){const y=R.target;y.removeEventListener("dispose",A),v(y)}function I(R){const y=i.get(R);if(y.__webglInit===void 0)return;const k=R.source,q=f.get(k);if(q){const J=q[y.__cacheKey];J.usedTimes--,J.usedTimes===0&&E(R),Object.keys(q).length===0&&f.delete(k)}i.remove(R)}function E(R){const y=i.get(R);e.deleteTexture(y.__webglTexture);const k=R.source,q=f.get(k);delete q[y.__cacheKey],r.memory.textures--}function v(R){const y=i.get(R);if(R.depthTexture&&(R.depthTexture.dispose(),i.remove(R.depthTexture)),R.isWebGLCubeRenderTarget)for(let q=0;q<6;q++){if(Array.isArray(y.__webglFramebuffer[q]))for(let J=0;J<y.__webglFramebuffer[q].length;J++)e.deleteFramebuffer(y.__webglFramebuffer[q][J]);else e.deleteFramebuffer(y.__webglFramebuffer[q]);y.__webglDepthbuffer&&e.deleteRenderbuffer(y.__webglDepthbuffer[q])}else{if(Array.isArray(y.__webglFramebuffer))for(let q=0;q<y.__webglFramebuffer.length;q++)e.deleteFramebuffer(y.__webglFramebuffer[q]);else e.deleteFramebuffer(y.__webglFramebuffer);if(y.__webglDepthbuffer&&e.deleteRenderbuffer(y.__webglDepthbuffer),y.__webglMultisampledFramebuffer&&e.deleteFramebuffer(y.__webglMultisampledFramebuffer),y.__webglColorRenderbuffer)for(let q=0;q<y.__webglColorRenderbuffer.length;q++)y.__webglColorRenderbuffer[q]&&e.deleteRenderbuffer(y.__webglColorRenderbuffer[q]);y.__webglDepthRenderbuffer&&e.deleteRenderbuffer(y.__webglDepthRenderbuffer)}const k=R.textures;for(let q=0,J=k.length;q<J;q++){const $=i.get(k[q]);$.__webglTexture&&(e.deleteTexture($.__webglTexture),r.memory.textures--),i.remove(k[q])}i.remove(R)}let C=0;function F(){C=0}function U(){const R=C;return R>=o.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+R+" texture units while this GPU supports only "+o.maxTextures),C+=1,R}function B(R){const y=[];return y.push(R.wrapS),y.push(R.wrapT),y.push(R.wrapR||0),y.push(R.magFilter),y.push(R.minFilter),y.push(R.anisotropy),y.push(R.internalFormat),y.push(R.format),y.push(R.type),y.push(R.generateMipmaps),y.push(R.premultiplyAlpha),y.push(R.flipY),y.push(R.unpackAlignment),y.push(R.colorSpace),y.join()}function Y(R,y){const k=i.get(R);if(R.isVideoTexture&&wt(R),R.isRenderTargetTexture===!1&&R.version>0&&k.__version!==R.version){const q=R.image;if(q===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(q.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{X(k,R,y);return}}n.bindTexture(e.TEXTURE_2D,k.__webglTexture,e.TEXTURE0+y)}function W(R,y){const k=i.get(R);if(R.version>0&&k.__version!==R.version){X(k,R,y);return}n.bindTexture(e.TEXTURE_2D_ARRAY,k.__webglTexture,e.TEXTURE0+y)}function K(R,y){const k=i.get(R);if(R.version>0&&k.__version!==R.version){X(k,R,y);return}n.bindTexture(e.TEXTURE_3D,k.__webglTexture,e.TEXTURE0+y)}function G(R,y){const k=i.get(R);if(R.version>0&&k.__version!==R.version){j(k,R,y);return}n.bindTexture(e.TEXTURE_CUBE_MAP,k.__webglTexture,e.TEXTURE0+y)}const et={[wn]:e.REPEAT,[Vi]:e.CLAMP_TO_EDGE,[lu]:e.MIRRORED_REPEAT},ut={[ze]:e.NEAREST,[E1]:e.NEAREST_MIPMAP_NEAREST,[Er]:e.NEAREST_MIPMAP_LINEAR,[_e]:e.LINEAR,[kc]:e.LINEAR_MIPMAP_NEAREST,[mi]:e.LINEAR_MIPMAP_LINEAR},Mt={[C1]:e.NEVER,[O1]:e.ALWAYS,[I1]:e.LESS,[Mg]:e.LEQUAL,[P1]:e.EQUAL,[N1]:e.GEQUAL,[L1]:e.GREATER,[D1]:e.NOTEQUAL};function Lt(R,y){if(y.type===In&&t.has("OES_texture_float_linear")===!1&&(y.magFilter===_e||y.magFilter===kc||y.magFilter===Er||y.magFilter===mi||y.minFilter===_e||y.minFilter===kc||y.minFilter===Er||y.minFilter===mi)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),e.texParameteri(R,e.TEXTURE_WRAP_S,et[y.wrapS]),e.texParameteri(R,e.TEXTURE_WRAP_T,et[y.wrapT]),(R===e.TEXTURE_3D||R===e.TEXTURE_2D_ARRAY)&&e.texParameteri(R,e.TEXTURE_WRAP_R,et[y.wrapR]),e.texParameteri(R,e.TEXTURE_MAG_FILTER,ut[y.magFilter]),e.texParameteri(R,e.TEXTURE_MIN_FILTER,ut[y.minFilter]),y.compareFunction&&(e.texParameteri(R,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(R,e.TEXTURE_COMPARE_FUNC,Mt[y.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(y.magFilter===ze||y.minFilter!==Er&&y.minFilter!==mi||y.type===In&&t.has("OES_texture_float_linear")===!1)return;if(y.anisotropy>1||i.get(y).__currentAnisotropy){const k=t.get("EXT_texture_filter_anisotropic");e.texParameterf(R,k.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(y.anisotropy,o.getMaxAnisotropy())),i.get(y).__currentAnisotropy=y.anisotropy}}}function Ht(R,y){let k=!1;R.__webglInit===void 0&&(R.__webglInit=!0,y.addEventListener("dispose",w));const q=y.source;let J=f.get(q);J===void 0&&(J={},f.set(q,J));const $=B(y);if($!==R.__cacheKey){J[$]===void 0&&(J[$]={texture:e.createTexture(),usedTimes:0},r.memory.textures++,k=!0),J[$].usedTimes++;const xt=J[R.__cacheKey];xt!==void 0&&(J[R.__cacheKey].usedTimes--,xt.usedTimes===0&&E(y)),R.__cacheKey=$,R.__webglTexture=J[$].texture}return k}function X(R,y,k){let q=e.TEXTURE_2D;(y.isDataArrayTexture||y.isCompressedArrayTexture)&&(q=e.TEXTURE_2D_ARRAY),y.isData3DTexture&&(q=e.TEXTURE_3D);const J=Ht(R,y),$=y.source;n.bindTexture(q,R.__webglTexture,e.TEXTURE0+k);const xt=i.get($);if($.version!==xt.__version||J===!0){n.activeTexture(e.TEXTURE0+k);const st=Kt.getPrimaries(Kt.workingColorSpace),ht=y.colorSpace===Kn?null:Kt.getPrimaries(y.colorSpace),$t=y.colorSpace===Kn||st===ht?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,y.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,y.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,$t);let Q=g(y.image,!1,o.maxTextureSize);Q=he(y,Q);const ft=s.convert(y.format,y.colorSpace),At=s.convert(y.type);let Rt=x(y.internalFormat,ft,At,y.colorSpace,y.isVideoTexture);Lt(q,y);let dt;const Xt=y.mipmaps,Ft=y.isVideoTexture!==!0,ce=xt.__version===void 0||J===!0,P=$.dataReady,ot=b(y,Q);if(y.isDepthTexture)Rt=M(y.format===es,y.type),ce&&(Ft?n.texStorage2D(e.TEXTURE_2D,1,Rt,Q.width,Q.height):n.texImage2D(e.TEXTURE_2D,0,Rt,Q.width,Q.height,0,ft,At,null));else if(y.isDataTexture)if(Xt.length>0){Ft&&ce&&n.texStorage2D(e.TEXTURE_2D,ot,Rt,Xt[0].width,Xt[0].height);for(let V=0,Z=Xt.length;V<Z;V++)dt=Xt[V],Ft?P&&n.texSubImage2D(e.TEXTURE_2D,V,0,0,dt.width,dt.height,ft,At,dt.data):n.texImage2D(e.TEXTURE_2D,V,Rt,dt.width,dt.height,0,ft,At,dt.data);y.generateMipmaps=!1}else Ft?(ce&&n.texStorage2D(e.TEXTURE_2D,ot,Rt,Q.width,Q.height),P&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,Q.width,Q.height,ft,At,Q.data)):n.texImage2D(e.TEXTURE_2D,0,Rt,Q.width,Q.height,0,ft,At,Q.data);else if(y.isCompressedTexture)if(y.isCompressedArrayTexture){Ft&&ce&&n.texStorage3D(e.TEXTURE_2D_ARRAY,ot,Rt,Xt[0].width,Xt[0].height,Q.depth);for(let V=0,Z=Xt.length;V<Z;V++)if(dt=Xt[V],y.format!==Ne)if(ft!==null)if(Ft){if(P)if(y.layerUpdates.size>0){const ct=Fd(dt.width,dt.height,y.format,y.type);for(const rt of y.layerUpdates){const Dt=dt.data.subarray(rt*ct/dt.data.BYTES_PER_ELEMENT,(rt+1)*ct/dt.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,V,0,0,rt,dt.width,dt.height,1,ft,Dt)}y.clearLayerUpdates()}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,V,0,0,0,dt.width,dt.height,Q.depth,ft,dt.data)}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,V,Rt,dt.width,dt.height,Q.depth,0,dt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Ft?P&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,V,0,0,0,dt.width,dt.height,Q.depth,ft,At,dt.data):n.texImage3D(e.TEXTURE_2D_ARRAY,V,Rt,dt.width,dt.height,Q.depth,0,ft,At,dt.data)}else{Ft&&ce&&n.texStorage2D(e.TEXTURE_2D,ot,Rt,Xt[0].width,Xt[0].height);for(let V=0,Z=Xt.length;V<Z;V++)dt=Xt[V],y.format!==Ne?ft!==null?Ft?P&&n.compressedTexSubImage2D(e.TEXTURE_2D,V,0,0,dt.width,dt.height,ft,dt.data):n.compressedTexImage2D(e.TEXTURE_2D,V,Rt,dt.width,dt.height,0,dt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Ft?P&&n.texSubImage2D(e.TEXTURE_2D,V,0,0,dt.width,dt.height,ft,At,dt.data):n.texImage2D(e.TEXTURE_2D,V,Rt,dt.width,dt.height,0,ft,At,dt.data)}else if(y.isDataArrayTexture)if(Ft){if(ce&&n.texStorage3D(e.TEXTURE_2D_ARRAY,ot,Rt,Q.width,Q.height,Q.depth),P)if(y.layerUpdates.size>0){const V=Fd(Q.width,Q.height,y.format,y.type);for(const Z of y.layerUpdates){const ct=Q.data.subarray(Z*V/Q.data.BYTES_PER_ELEMENT,(Z+1)*V/Q.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,Z,Q.width,Q.height,1,ft,At,ct)}y.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,Q.width,Q.height,Q.depth,ft,At,Q.data)}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,Rt,Q.width,Q.height,Q.depth,0,ft,At,Q.data);else if(y.isData3DTexture)Ft?(ce&&n.texStorage3D(e.TEXTURE_3D,ot,Rt,Q.width,Q.height,Q.depth),P&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,Q.width,Q.height,Q.depth,ft,At,Q.data)):n.texImage3D(e.TEXTURE_3D,0,Rt,Q.width,Q.height,Q.depth,0,ft,At,Q.data);else if(y.isFramebufferTexture){if(ce)if(Ft)n.texStorage2D(e.TEXTURE_2D,ot,Rt,Q.width,Q.height);else{let V=Q.width,Z=Q.height;for(let ct=0;ct<ot;ct++)n.texImage2D(e.TEXTURE_2D,ct,Rt,V,Z,0,ft,At,null),V>>=1,Z>>=1}}else if(Xt.length>0){if(Ft&&ce){const V=Et(Xt[0]);n.texStorage2D(e.TEXTURE_2D,ot,Rt,V.width,V.height)}for(let V=0,Z=Xt.length;V<Z;V++)dt=Xt[V],Ft?P&&n.texSubImage2D(e.TEXTURE_2D,V,0,0,ft,At,dt):n.texImage2D(e.TEXTURE_2D,V,Rt,ft,At,dt);y.generateMipmaps=!1}else if(Ft){if(ce){const V=Et(Q);n.texStorage2D(e.TEXTURE_2D,ot,Rt,V.width,V.height)}P&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,ft,At,Q)}else n.texImage2D(e.TEXTURE_2D,0,Rt,ft,At,Q);m(y)&&_(q),xt.__version=$.version,y.onUpdate&&y.onUpdate(y)}R.__version=y.version}function j(R,y,k){if(y.image.length!==6)return;const q=Ht(R,y),J=y.source;n.bindTexture(e.TEXTURE_CUBE_MAP,R.__webglTexture,e.TEXTURE0+k);const $=i.get(J);if(J.version!==$.__version||q===!0){n.activeTexture(e.TEXTURE0+k);const xt=Kt.getPrimaries(Kt.workingColorSpace),st=y.colorSpace===Kn?null:Kt.getPrimaries(y.colorSpace),ht=y.colorSpace===Kn||xt===st?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,y.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,y.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,ht);const $t=y.isCompressedTexture||y.image[0].isCompressedTexture,Q=y.image[0]&&y.image[0].isDataTexture,ft=[];for(let Z=0;Z<6;Z++)!$t&&!Q?ft[Z]=g(y.image[Z],!0,o.maxCubemapSize):ft[Z]=Q?y.image[Z].image:y.image[Z],ft[Z]=he(y,ft[Z]);const At=ft[0],Rt=s.convert(y.format,y.colorSpace),dt=s.convert(y.type),Xt=x(y.internalFormat,Rt,dt,y.colorSpace),Ft=y.isVideoTexture!==!0,ce=$.__version===void 0||q===!0,P=J.dataReady;let ot=b(y,At);Lt(e.TEXTURE_CUBE_MAP,y);let V;if($t){Ft&&ce&&n.texStorage2D(e.TEXTURE_CUBE_MAP,ot,Xt,At.width,At.height);for(let Z=0;Z<6;Z++){V=ft[Z].mipmaps;for(let ct=0;ct<V.length;ct++){const rt=V[ct];y.format!==Ne?Rt!==null?Ft?P&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ct,0,0,rt.width,rt.height,Rt,rt.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ct,Xt,rt.width,rt.height,0,rt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ft?P&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ct,0,0,rt.width,rt.height,Rt,dt,rt.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ct,Xt,rt.width,rt.height,0,Rt,dt,rt.data)}}}else{if(V=y.mipmaps,Ft&&ce){V.length>0&&ot++;const Z=Et(ft[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,ot,Xt,Z.width,Z.height)}for(let Z=0;Z<6;Z++)if(Q){Ft?P&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0,0,0,ft[Z].width,ft[Z].height,Rt,dt,ft[Z].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0,Xt,ft[Z].width,ft[Z].height,0,Rt,dt,ft[Z].data);for(let ct=0;ct<V.length;ct++){const Dt=V[ct].image[Z].image;Ft?P&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ct+1,0,0,Dt.width,Dt.height,Rt,dt,Dt.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ct+1,Xt,Dt.width,Dt.height,0,Rt,dt,Dt.data)}}else{Ft?P&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0,0,0,Rt,dt,ft[Z]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0,Xt,Rt,dt,ft[Z]);for(let ct=0;ct<V.length;ct++){const rt=V[ct];Ft?P&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ct+1,0,0,Rt,dt,rt.image[Z]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ct+1,Xt,Rt,dt,rt.image[Z])}}}m(y)&&_(e.TEXTURE_CUBE_MAP),$.__version=J.version,y.onUpdate&&y.onUpdate(y)}R.__version=y.version}function pt(R,y,k,q,J,$){const xt=s.convert(k.format,k.colorSpace),st=s.convert(k.type),ht=x(k.internalFormat,xt,st,k.colorSpace),$t=i.get(y),Q=i.get(k);if(Q.__renderTarget=y,!$t.__hasExternalTextures){const ft=Math.max(1,y.width>>$),At=Math.max(1,y.height>>$);J===e.TEXTURE_3D||J===e.TEXTURE_2D_ARRAY?n.texImage3D(J,$,ht,ft,At,y.depth,0,xt,st,null):n.texImage2D(J,$,ht,ft,At,0,xt,st,null)}n.bindFramebuffer(e.FRAMEBUFFER,R),Vt(y)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,q,J,Q.__webglTexture,0,Wt(y)):(J===e.TEXTURE_2D||J>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&J<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,q,J,Q.__webglTexture,$),n.bindFramebuffer(e.FRAMEBUFFER,null)}function it(R,y,k){if(e.bindRenderbuffer(e.RENDERBUFFER,R),y.depthBuffer){const q=y.depthTexture,J=q&&q.isDepthTexture?q.type:null,$=M(y.stencilBuffer,J),xt=y.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,st=Wt(y);Vt(y)?a.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,st,$,y.width,y.height):k?e.renderbufferStorageMultisample(e.RENDERBUFFER,st,$,y.width,y.height):e.renderbufferStorage(e.RENDERBUFFER,$,y.width,y.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,xt,e.RENDERBUFFER,R)}else{const q=y.textures;for(let J=0;J<q.length;J++){const $=q[J],xt=s.convert($.format,$.colorSpace),st=s.convert($.type),ht=x($.internalFormat,xt,st,$.colorSpace),$t=Wt(y);k&&Vt(y)===!1?e.renderbufferStorageMultisample(e.RENDERBUFFER,$t,ht,y.width,y.height):Vt(y)?a.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,$t,ht,y.width,y.height):e.renderbufferStorage(e.RENDERBUFFER,ht,y.width,y.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Tt(R,y){if(y&&y.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(n.bindFramebuffer(e.FRAMEBUFFER,R),!(y.depthTexture&&y.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const q=i.get(y.depthTexture);q.__renderTarget=y,(!q.__webglTexture||y.depthTexture.image.width!==y.width||y.depthTexture.image.height!==y.height)&&(y.depthTexture.image.width=y.width,y.depthTexture.image.height=y.height,y.depthTexture.needsUpdate=!0),Y(y.depthTexture,0);const J=q.__webglTexture,$=Wt(y);if(y.depthTexture.format===Xo)Vt(y)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,J,0,$):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,J,0);else if(y.depthTexture.format===es)Vt(y)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,J,0,$):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,J,0);else throw new Error("Unknown depthTexture format")}function Ct(R){const y=i.get(R),k=R.isWebGLCubeRenderTarget===!0;if(y.__boundDepthTexture!==R.depthTexture){const q=R.depthTexture;if(y.__depthDisposeCallback&&y.__depthDisposeCallback(),q){const J=()=>{delete y.__boundDepthTexture,delete y.__depthDisposeCallback,q.removeEventListener("dispose",J)};q.addEventListener("dispose",J),y.__depthDisposeCallback=J}y.__boundDepthTexture=q}if(R.depthTexture&&!y.__autoAllocateDepthBuffer){if(k)throw new Error("target.depthTexture not supported in Cube render targets");Tt(y.__webglFramebuffer,R)}else if(k){y.__webglDepthbuffer=[];for(let q=0;q<6;q++)if(n.bindFramebuffer(e.FRAMEBUFFER,y.__webglFramebuffer[q]),y.__webglDepthbuffer[q]===void 0)y.__webglDepthbuffer[q]=e.createRenderbuffer(),it(y.__webglDepthbuffer[q],R,!1);else{const J=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,$=y.__webglDepthbuffer[q];e.bindRenderbuffer(e.RENDERBUFFER,$),e.framebufferRenderbuffer(e.FRAMEBUFFER,J,e.RENDERBUFFER,$)}}else if(n.bindFramebuffer(e.FRAMEBUFFER,y.__webglFramebuffer),y.__webglDepthbuffer===void 0)y.__webglDepthbuffer=e.createRenderbuffer(),it(y.__webglDepthbuffer,R,!1);else{const q=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,J=y.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,J),e.framebufferRenderbuffer(e.FRAMEBUFFER,q,e.RENDERBUFFER,J)}n.bindFramebuffer(e.FRAMEBUFFER,null)}function kt(R,y,k){const q=i.get(R);y!==void 0&&pt(q.__webglFramebuffer,R,R.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),k!==void 0&&Ct(R)}function ue(R){const y=R.texture,k=i.get(R),q=i.get(y);R.addEventListener("dispose",A);const J=R.textures,$=R.isWebGLCubeRenderTarget===!0,xt=J.length>1;if(xt||(q.__webglTexture===void 0&&(q.__webglTexture=e.createTexture()),q.__version=y.version,r.memory.textures++),$){k.__webglFramebuffer=[];for(let st=0;st<6;st++)if(y.mipmaps&&y.mipmaps.length>0){k.__webglFramebuffer[st]=[];for(let ht=0;ht<y.mipmaps.length;ht++)k.__webglFramebuffer[st][ht]=e.createFramebuffer()}else k.__webglFramebuffer[st]=e.createFramebuffer()}else{if(y.mipmaps&&y.mipmaps.length>0){k.__webglFramebuffer=[];for(let st=0;st<y.mipmaps.length;st++)k.__webglFramebuffer[st]=e.createFramebuffer()}else k.__webglFramebuffer=e.createFramebuffer();if(xt)for(let st=0,ht=J.length;st<ht;st++){const $t=i.get(J[st]);$t.__webglTexture===void 0&&($t.__webglTexture=e.createTexture(),r.memory.textures++)}if(R.samples>0&&Vt(R)===!1){k.__webglMultisampledFramebuffer=e.createFramebuffer(),k.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,k.__webglMultisampledFramebuffer);for(let st=0;st<J.length;st++){const ht=J[st];k.__webglColorRenderbuffer[st]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,k.__webglColorRenderbuffer[st]);const $t=s.convert(ht.format,ht.colorSpace),Q=s.convert(ht.type),ft=x(ht.internalFormat,$t,Q,ht.colorSpace,R.isXRRenderTarget===!0),At=Wt(R);e.renderbufferStorageMultisample(e.RENDERBUFFER,At,ft,R.width,R.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+st,e.RENDERBUFFER,k.__webglColorRenderbuffer[st])}e.bindRenderbuffer(e.RENDERBUFFER,null),R.depthBuffer&&(k.__webglDepthRenderbuffer=e.createRenderbuffer(),it(k.__webglDepthRenderbuffer,R,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if($){n.bindTexture(e.TEXTURE_CUBE_MAP,q.__webglTexture),Lt(e.TEXTURE_CUBE_MAP,y);for(let st=0;st<6;st++)if(y.mipmaps&&y.mipmaps.length>0)for(let ht=0;ht<y.mipmaps.length;ht++)pt(k.__webglFramebuffer[st][ht],R,y,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+st,ht);else pt(k.__webglFramebuffer[st],R,y,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+st,0);m(y)&&_(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(xt){for(let st=0,ht=J.length;st<ht;st++){const $t=J[st],Q=i.get($t);n.bindTexture(e.TEXTURE_2D,Q.__webglTexture),Lt(e.TEXTURE_2D,$t),pt(k.__webglFramebuffer,R,$t,e.COLOR_ATTACHMENT0+st,e.TEXTURE_2D,0),m($t)&&_(e.TEXTURE_2D)}n.unbindTexture()}else{let st=e.TEXTURE_2D;if((R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(st=R.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(st,q.__webglTexture),Lt(st,y),y.mipmaps&&y.mipmaps.length>0)for(let ht=0;ht<y.mipmaps.length;ht++)pt(k.__webglFramebuffer[ht],R,y,e.COLOR_ATTACHMENT0,st,ht);else pt(k.__webglFramebuffer,R,y,e.COLOR_ATTACHMENT0,st,0);m(y)&&_(st),n.unbindTexture()}R.depthBuffer&&Ct(R)}function zt(R){const y=R.textures;for(let k=0,q=y.length;k<q;k++){const J=y[k];if(m(J)){const $=S(R),xt=i.get(J).__webglTexture;n.bindTexture($,xt),_($),n.unbindTexture()}}}const Gt=[],N=[];function en(R){if(R.samples>0){if(Vt(R)===!1){const y=R.textures,k=R.width,q=R.height;let J=e.COLOR_BUFFER_BIT;const $=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,xt=i.get(R),st=y.length>1;if(st)for(let ht=0;ht<y.length;ht++)n.bindFramebuffer(e.FRAMEBUFFER,xt.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+ht,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,xt.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+ht,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,xt.__webglMultisampledFramebuffer),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,xt.__webglFramebuffer);for(let ht=0;ht<y.length;ht++){if(R.resolveDepthBuffer&&(R.depthBuffer&&(J|=e.DEPTH_BUFFER_BIT),R.stencilBuffer&&R.resolveStencilBuffer&&(J|=e.STENCIL_BUFFER_BIT)),st){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,xt.__webglColorRenderbuffer[ht]);const $t=i.get(y[ht]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,$t,0)}e.blitFramebuffer(0,0,k,q,0,0,k,q,J,e.NEAREST),c===!0&&(Gt.length=0,N.length=0,Gt.push(e.COLOR_ATTACHMENT0+ht),R.depthBuffer&&R.resolveDepthBuffer===!1&&(Gt.push($),N.push($),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,N)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Gt))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),st)for(let ht=0;ht<y.length;ht++){n.bindFramebuffer(e.FRAMEBUFFER,xt.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+ht,e.RENDERBUFFER,xt.__webglColorRenderbuffer[ht]);const $t=i.get(y[ht]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,xt.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+ht,e.TEXTURE_2D,$t,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,xt.__webglMultisampledFramebuffer)}else if(R.depthBuffer&&R.resolveDepthBuffer===!1&&c){const y=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[y])}}}function Wt(R){return Math.min(o.maxSamples,R.samples)}function Vt(R){const y=i.get(R);return R.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&y.__useRenderToTexture!==!1}function wt(R){const y=r.render.frame;u.get(R)!==y&&(u.set(R,y),R.update())}function he(R,y){const k=R.colorSpace,q=R.format,J=R.type;return R.isCompressedTexture===!0||R.isVideoTexture===!0||k!==ls&&k!==Kn&&(Kt.getTransfer(k)===oe?(q!==Ne||J!==Un)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",k)),y}function Et(R){return typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement?(l.width=R.naturalWidth||R.width,l.height=R.naturalHeight||R.height):typeof VideoFrame<"u"&&R instanceof VideoFrame?(l.width=R.displayWidth,l.height=R.displayHeight):(l.width=R.width,l.height=R.height),l}this.allocateTextureUnit=U,this.resetTextureUnits=F,this.setTexture2D=Y,this.setTexture2DArray=W,this.setTexture3D=K,this.setTextureCube=G,this.rebindTextures=kt,this.setupRenderTarget=ue,this.updateRenderTargetMipmap=zt,this.updateMultisampleRenderTarget=en,this.setupDepthRenderbuffer=Ct,this.setupFrameBufferTexture=pt,this.useMultisampledRTT=Vt}function tw(e,t){function n(i,o=Kn){let s;const r=Kt.getTransfer(o);if(i===Un)return e.UNSIGNED_BYTE;if(i===Ah)return e.UNSIGNED_SHORT_4_4_4_4;if(i===bh)return e.UNSIGNED_SHORT_5_5_5_1;if(i===hg)return e.UNSIGNED_INT_5_9_9_9_REV;if(i===lg)return e.BYTE;if(i===ug)return e.SHORT;if(i===sr)return e.UNSIGNED_SHORT;if(i===wh)return e.INT;if(i===Zi)return e.UNSIGNED_INT;if(i===In)return e.FLOAT;if(i===cs)return e.HALF_FLOAT;if(i===fg)return e.ALPHA;if(i===dg)return e.RGB;if(i===Ne)return e.RGBA;if(i===pg)return e.LUMINANCE;if(i===mg)return e.LUMINANCE_ALPHA;if(i===Xo)return e.DEPTH_COMPONENT;if(i===es)return e.DEPTH_STENCIL;if(i===Rh)return e.RED;if(i===Ch)return e.RED_INTEGER;if(i===gg)return e.RG;if(i===Ih)return e.RG_INTEGER;if(i===Ph)return e.RGBA_INTEGER;if(i===Sa||i===va||i===ya||i===Ea)if(r===oe)if(s=t.get("WEBGL_compressed_texture_s3tc_srgb"),s!==null){if(i===Sa)return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===va)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===ya)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Ea)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(s=t.get("WEBGL_compressed_texture_s3tc"),s!==null){if(i===Sa)return s.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===va)return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===ya)return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Ea)return s.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===uu||i===hu||i===fu||i===du)if(s=t.get("WEBGL_compressed_texture_pvrtc"),s!==null){if(i===uu)return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===hu)return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===fu)return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===du)return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===pu||i===mu||i===gu)if(s=t.get("WEBGL_compressed_texture_etc"),s!==null){if(i===pu||i===mu)return r===oe?s.COMPRESSED_SRGB8_ETC2:s.COMPRESSED_RGB8_ETC2;if(i===gu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:s.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===_u||i===Mu||i===xu||i===Su||i===vu||i===yu||i===Eu||i===Tu||i===wu||i===Au||i===bu||i===Ru||i===Cu||i===Iu)if(s=t.get("WEBGL_compressed_texture_astc"),s!==null){if(i===_u)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:s.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===Mu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:s.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===xu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:s.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===Su)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:s.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===vu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:s.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===yu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:s.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===Eu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:s.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===Tu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:s.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===wu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:s.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===Au)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:s.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===bu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:s.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===Ru)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:s.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===Cu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:s.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===Iu)return r===oe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:s.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===Ta||i===Pu||i===Lu)if(s=t.get("EXT_texture_compression_bptc"),s!==null){if(i===Ta)return r===oe?s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:s.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Pu)return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===Lu)return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===_g||i===Du||i===Nu||i===Ou)if(s=t.get("EXT_texture_compression_rgtc"),s!==null){if(i===Ta)return s.COMPRESSED_RED_RGTC1_EXT;if(i===Du)return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Nu)return s.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Ou)return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===ts?e.UNSIGNED_INT_24_8:e[i]!==void 0?e[i]:null}return{convert:n}}class ew extends $e{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}}class Xi extends ge{constructor(){super(),this.isGroup=!0,this.type="Group"}}const nw={type:"move"};class fl{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Xi,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Xi,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new L,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new L),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Xi,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new L,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new L),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const n=this._hand;if(n)for(const i of t.hand.values())this._getHandJoint(n,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,n,i){let o=null,s=null,r=null;const a=this._targetRay,c=this._grip,l=this._hand;if(t&&n.session.visibilityState!=="visible-blurred"){if(l&&t.hand){r=!0;for(const g of t.hand.values()){const m=n.getJointPose(g,i),_=this._getHandJoint(l,g);m!==null&&(_.matrix.fromArray(m.transform.matrix),_.matrix.decompose(_.position,_.rotation,_.scale),_.matrixWorldNeedsUpdate=!0,_.jointRadius=m.radius),_.visible=m!==null}const u=l.joints["index-finger-tip"],h=l.joints["thumb-tip"],f=u.position.distanceTo(h.position),d=.02,p=.005;l.inputState.pinching&&f>d+p?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=d-p&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(s=n.getPose(t.gripSpace,i),s!==null&&(c.matrix.fromArray(s.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,s.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(s.linearVelocity)):c.hasLinearVelocity=!1,s.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(s.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(o=n.getPose(t.targetRaySpace,i),o===null&&s!==null&&(o=s),o!==null&&(a.matrix.fromArray(o.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,o.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(o.linearVelocity)):a.hasLinearVelocity=!1,o.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(o.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(nw)))}return a!==null&&(a.visible=o!==null),c!==null&&(c.visible=s!==null),l!==null&&(l.visible=r!==null),this}_getHandJoint(t,n){if(t.joints[n.jointName]===void 0){const i=new Xi;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[n.jointName]=i,t.add(i)}return t.joints[n.jointName]}}const iw=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,ow=`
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

}`;class sw{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,n,i){if(this.texture===null){const o=new Re,s=t.properties.get(o);s.__webglTexture=n.texture,(n.depthNear!=i.depthNear||n.depthFar!=i.depthFar)&&(this.depthNear=n.depthNear,this.depthFar=n.depthFar),this.texture=o}}getMesh(t){if(this.texture!==null&&this.mesh===null){const n=t.cameras[0].viewport,i=new bn({vertexShader:iw,fragmentShader:ow,uniforms:{depthColor:{value:this.texture},depthWidth:{value:n.z},depthHeight:{value:n.w}}});this.mesh=new Pt(new Ci(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class rw extends us{constructor(t,n){super();const i=this;let o=null,s=1,r=null,a="local-floor",c=1,l=null,u=null,h=null,f=null,d=null,p=null;const g=new sw,m=n.getContextAttributes();let _=null,S=null;const x=[],M=[],b=new yt;let w=null;const A=new $e;A.viewport=new ne;const I=new $e;I.viewport=new ne;const E=[A,I],v=new ew;let C=null,F=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(X){let j=x[X];return j===void 0&&(j=new fl,x[X]=j),j.getTargetRaySpace()},this.getControllerGrip=function(X){let j=x[X];return j===void 0&&(j=new fl,x[X]=j),j.getGripSpace()},this.getHand=function(X){let j=x[X];return j===void 0&&(j=new fl,x[X]=j),j.getHandSpace()};function U(X){const j=M.indexOf(X.inputSource);if(j===-1)return;const pt=x[j];pt!==void 0&&(pt.update(X.inputSource,X.frame,l||r),pt.dispatchEvent({type:X.type,data:X.inputSource}))}function B(){o.removeEventListener("select",U),o.removeEventListener("selectstart",U),o.removeEventListener("selectend",U),o.removeEventListener("squeeze",U),o.removeEventListener("squeezestart",U),o.removeEventListener("squeezeend",U),o.removeEventListener("end",B),o.removeEventListener("inputsourceschange",Y);for(let X=0;X<x.length;X++){const j=M[X];j!==null&&(M[X]=null,x[X].disconnect(j))}C=null,F=null,g.reset(),t.setRenderTarget(_),d=null,f=null,h=null,o=null,S=null,Ht.stop(),i.isPresenting=!1,t.setPixelRatio(w),t.setSize(b.width,b.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(X){s=X,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(X){a=X,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||r},this.setReferenceSpace=function(X){l=X},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return h},this.getFrame=function(){return p},this.getSession=function(){return o},this.setSession=async function(X){if(o=X,o!==null){if(_=t.getRenderTarget(),o.addEventListener("select",U),o.addEventListener("selectstart",U),o.addEventListener("selectend",U),o.addEventListener("squeeze",U),o.addEventListener("squeezestart",U),o.addEventListener("squeezeend",U),o.addEventListener("end",B),o.addEventListener("inputsourceschange",Y),m.xrCompatible!==!0&&await n.makeXRCompatible(),w=t.getPixelRatio(),t.getSize(b),o.renderState.layers===void 0){const j={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:s};d=new XRWebGLLayer(o,n,j),o.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),S=new wi(d.framebufferWidth,d.framebufferHeight,{format:Ne,type:Un,colorSpace:t.outputColorSpace,stencilBuffer:m.stencil})}else{let j=null,pt=null,it=null;m.depth&&(it=m.stencil?n.DEPTH24_STENCIL8:n.DEPTH_COMPONENT24,j=m.stencil?es:Xo,pt=m.stencil?ts:Zi);const Tt={colorFormat:n.RGBA8,depthFormat:it,scaleFactor:s};h=new XRWebGLBinding(o,n),f=h.createProjectionLayer(Tt),o.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),S=new wi(f.textureWidth,f.textureHeight,{format:Ne,type:Un,depthTexture:new Cg(f.textureWidth,f.textureHeight,pt,void 0,void 0,void 0,void 0,void 0,void 0,j),stencilBuffer:m.stencil,colorSpace:t.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(c),l=null,r=await o.requestReferenceSpace(a),Ht.setContext(o),Ht.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(o!==null)return o.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function Y(X){for(let j=0;j<X.removed.length;j++){const pt=X.removed[j],it=M.indexOf(pt);it>=0&&(M[it]=null,x[it].disconnect(pt))}for(let j=0;j<X.added.length;j++){const pt=X.added[j];let it=M.indexOf(pt);if(it===-1){for(let Ct=0;Ct<x.length;Ct++)if(Ct>=M.length){M.push(pt),it=Ct;break}else if(M[Ct]===null){M[Ct]=pt,it=Ct;break}if(it===-1)break}const Tt=x[it];Tt&&Tt.connect(pt)}}const W=new L,K=new L;function G(X,j,pt){W.setFromMatrixPosition(j.matrixWorld),K.setFromMatrixPosition(pt.matrixWorld);const it=W.distanceTo(K),Tt=j.projectionMatrix.elements,Ct=pt.projectionMatrix.elements,kt=Tt[14]/(Tt[10]-1),ue=Tt[14]/(Tt[10]+1),zt=(Tt[9]+1)/Tt[5],Gt=(Tt[9]-1)/Tt[5],N=(Tt[8]-1)/Tt[0],en=(Ct[8]+1)/Ct[0],Wt=kt*N,Vt=kt*en,wt=it/(-N+en),he=wt*-N;if(j.matrixWorld.decompose(X.position,X.quaternion,X.scale),X.translateX(he),X.translateZ(wt),X.matrixWorld.compose(X.position,X.quaternion,X.scale),X.matrixWorldInverse.copy(X.matrixWorld).invert(),Tt[10]===-1)X.projectionMatrix.copy(j.projectionMatrix),X.projectionMatrixInverse.copy(j.projectionMatrixInverse);else{const Et=kt+wt,R=ue+wt,y=Wt-he,k=Vt+(it-he),q=zt*ue/R*Et,J=Gt*ue/R*Et;X.projectionMatrix.makePerspective(y,k,q,J,Et,R),X.projectionMatrixInverse.copy(X.projectionMatrix).invert()}}function et(X,j){j===null?X.matrixWorld.copy(X.matrix):X.matrixWorld.multiplyMatrices(j.matrixWorld,X.matrix),X.matrixWorldInverse.copy(X.matrixWorld).invert()}this.updateCamera=function(X){if(o===null)return;let j=X.near,pt=X.far;g.texture!==null&&(g.depthNear>0&&(j=g.depthNear),g.depthFar>0&&(pt=g.depthFar)),v.near=I.near=A.near=j,v.far=I.far=A.far=pt,(C!==v.near||F!==v.far)&&(o.updateRenderState({depthNear:v.near,depthFar:v.far}),C=v.near,F=v.far),A.layers.mask=X.layers.mask|2,I.layers.mask=X.layers.mask|4,v.layers.mask=A.layers.mask|I.layers.mask;const it=X.parent,Tt=v.cameras;et(v,it);for(let Ct=0;Ct<Tt.length;Ct++)et(Tt[Ct],it);Tt.length===2?G(v,A,I):v.projectionMatrix.copy(A.projectionMatrix),ut(X,v,it)};function ut(X,j,pt){pt===null?X.matrix.copy(j.matrixWorld):(X.matrix.copy(pt.matrixWorld),X.matrix.invert(),X.matrix.multiply(j.matrixWorld)),X.matrix.decompose(X.position,X.quaternion,X.scale),X.updateMatrixWorld(!0),X.projectionMatrix.copy(j.projectionMatrix),X.projectionMatrixInverse.copy(j.projectionMatrixInverse),X.isPerspectiveCamera&&(X.fov=rr*2*Math.atan(1/X.projectionMatrix.elements[5]),X.zoom=1)}this.getCamera=function(){return v},this.getFoveation=function(){if(!(f===null&&d===null))return c},this.setFoveation=function(X){c=X,f!==null&&(f.fixedFoveation=X),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=X)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(v)};let Mt=null;function Lt(X,j){if(u=j.getViewerPose(l||r),p=j,u!==null){const pt=u.views;d!==null&&(t.setRenderTargetFramebuffer(S,d.framebuffer),t.setRenderTarget(S));let it=!1;pt.length!==v.cameras.length&&(v.cameras.length=0,it=!0);for(let Ct=0;Ct<pt.length;Ct++){const kt=pt[Ct];let ue=null;if(d!==null)ue=d.getViewport(kt);else{const Gt=h.getViewSubImage(f,kt);ue=Gt.viewport,Ct===0&&(t.setRenderTargetTextures(S,Gt.colorTexture,f.ignoreDepthValues?void 0:Gt.depthStencilTexture),t.setRenderTarget(S))}let zt=E[Ct];zt===void 0&&(zt=new $e,zt.layers.enable(Ct),zt.viewport=new ne,E[Ct]=zt),zt.matrix.fromArray(kt.transform.matrix),zt.matrix.decompose(zt.position,zt.quaternion,zt.scale),zt.projectionMatrix.fromArray(kt.projectionMatrix),zt.projectionMatrixInverse.copy(zt.projectionMatrix).invert(),zt.viewport.set(ue.x,ue.y,ue.width,ue.height),Ct===0&&(v.matrix.copy(zt.matrix),v.matrix.decompose(v.position,v.quaternion,v.scale)),it===!0&&v.cameras.push(zt)}const Tt=o.enabledFeatures;if(Tt&&Tt.includes("depth-sensing")){const Ct=h.getDepthInformation(pt[0]);Ct&&Ct.isValid&&Ct.texture&&g.init(t,Ct,o.renderState)}}for(let pt=0;pt<x.length;pt++){const it=M[pt],Tt=x[pt];it!==null&&Tt!==void 0&&Tt.update(it,j,l||r)}Mt&&Mt(X,j),j.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:j}),p=null}const Ht=new Rg;Ht.setAnimationLoop(Lt),this.setAnimationLoop=function(X){Mt=X},this.dispose=function(){}}}const Ui=new An,aw=new Zt;function cw(e,t){function n(m,_){m.matrixAutoUpdate===!0&&m.updateMatrix(),_.value.copy(m.matrix)}function i(m,_){_.color.getRGB(m.fogColor.value,wg(e)),_.isFog?(m.fogNear.value=_.near,m.fogFar.value=_.far):_.isFogExp2&&(m.fogDensity.value=_.density)}function o(m,_,S,x,M){_.isMeshBasicMaterial||_.isMeshLambertMaterial?s(m,_):_.isMeshToonMaterial?(s(m,_),h(m,_)):_.isMeshPhongMaterial?(s(m,_),u(m,_)):_.isMeshStandardMaterial?(s(m,_),f(m,_),_.isMeshPhysicalMaterial&&d(m,_,M)):_.isMeshMatcapMaterial?(s(m,_),p(m,_)):_.isMeshDepthMaterial?s(m,_):_.isMeshDistanceMaterial?(s(m,_),g(m,_)):_.isMeshNormalMaterial?s(m,_):_.isLineBasicMaterial?(r(m,_),_.isLineDashedMaterial&&a(m,_)):_.isPointsMaterial?c(m,_,S,x):_.isSpriteMaterial?l(m,_):_.isShadowMaterial?(m.color.value.copy(_.color),m.opacity.value=_.opacity):_.isShaderMaterial&&(_.uniformsNeedUpdate=!1)}function s(m,_){m.opacity.value=_.opacity,_.color&&m.diffuse.value.copy(_.color),_.emissive&&m.emissive.value.copy(_.emissive).multiplyScalar(_.emissiveIntensity),_.map&&(m.map.value=_.map,n(_.map,m.mapTransform)),_.alphaMap&&(m.alphaMap.value=_.alphaMap,n(_.alphaMap,m.alphaMapTransform)),_.bumpMap&&(m.bumpMap.value=_.bumpMap,n(_.bumpMap,m.bumpMapTransform),m.bumpScale.value=_.bumpScale,_.side===He&&(m.bumpScale.value*=-1)),_.normalMap&&(m.normalMap.value=_.normalMap,n(_.normalMap,m.normalMapTransform),m.normalScale.value.copy(_.normalScale),_.side===He&&m.normalScale.value.negate()),_.displacementMap&&(m.displacementMap.value=_.displacementMap,n(_.displacementMap,m.displacementMapTransform),m.displacementScale.value=_.displacementScale,m.displacementBias.value=_.displacementBias),_.emissiveMap&&(m.emissiveMap.value=_.emissiveMap,n(_.emissiveMap,m.emissiveMapTransform)),_.specularMap&&(m.specularMap.value=_.specularMap,n(_.specularMap,m.specularMapTransform)),_.alphaTest>0&&(m.alphaTest.value=_.alphaTest);const S=t.get(_),x=S.envMap,M=S.envMapRotation;x&&(m.envMap.value=x,Ui.copy(M),Ui.x*=-1,Ui.y*=-1,Ui.z*=-1,x.isCubeTexture&&x.isRenderTargetTexture===!1&&(Ui.y*=-1,Ui.z*=-1),m.envMapRotation.value.setFromMatrix4(aw.makeRotationFromEuler(Ui)),m.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=_.reflectivity,m.ior.value=_.ior,m.refractionRatio.value=_.refractionRatio),_.lightMap&&(m.lightMap.value=_.lightMap,m.lightMapIntensity.value=_.lightMapIntensity,n(_.lightMap,m.lightMapTransform)),_.aoMap&&(m.aoMap.value=_.aoMap,m.aoMapIntensity.value=_.aoMapIntensity,n(_.aoMap,m.aoMapTransform))}function r(m,_){m.diffuse.value.copy(_.color),m.opacity.value=_.opacity,_.map&&(m.map.value=_.map,n(_.map,m.mapTransform))}function a(m,_){m.dashSize.value=_.dashSize,m.totalSize.value=_.dashSize+_.gapSize,m.scale.value=_.scale}function c(m,_,S,x){m.diffuse.value.copy(_.color),m.opacity.value=_.opacity,m.size.value=_.size*S,m.scale.value=x*.5,_.map&&(m.map.value=_.map,n(_.map,m.uvTransform)),_.alphaMap&&(m.alphaMap.value=_.alphaMap,n(_.alphaMap,m.alphaMapTransform)),_.alphaTest>0&&(m.alphaTest.value=_.alphaTest)}function l(m,_){m.diffuse.value.copy(_.color),m.opacity.value=_.opacity,m.rotation.value=_.rotation,_.map&&(m.map.value=_.map,n(_.map,m.mapTransform)),_.alphaMap&&(m.alphaMap.value=_.alphaMap,n(_.alphaMap,m.alphaMapTransform)),_.alphaTest>0&&(m.alphaTest.value=_.alphaTest)}function u(m,_){m.specular.value.copy(_.specular),m.shininess.value=Math.max(_.shininess,1e-4)}function h(m,_){_.gradientMap&&(m.gradientMap.value=_.gradientMap)}function f(m,_){m.metalness.value=_.metalness,_.metalnessMap&&(m.metalnessMap.value=_.metalnessMap,n(_.metalnessMap,m.metalnessMapTransform)),m.roughness.value=_.roughness,_.roughnessMap&&(m.roughnessMap.value=_.roughnessMap,n(_.roughnessMap,m.roughnessMapTransform)),_.envMap&&(m.envMapIntensity.value=_.envMapIntensity)}function d(m,_,S){m.ior.value=_.ior,_.sheen>0&&(m.sheenColor.value.copy(_.sheenColor).multiplyScalar(_.sheen),m.sheenRoughness.value=_.sheenRoughness,_.sheenColorMap&&(m.sheenColorMap.value=_.sheenColorMap,n(_.sheenColorMap,m.sheenColorMapTransform)),_.sheenRoughnessMap&&(m.sheenRoughnessMap.value=_.sheenRoughnessMap,n(_.sheenRoughnessMap,m.sheenRoughnessMapTransform))),_.clearcoat>0&&(m.clearcoat.value=_.clearcoat,m.clearcoatRoughness.value=_.clearcoatRoughness,_.clearcoatMap&&(m.clearcoatMap.value=_.clearcoatMap,n(_.clearcoatMap,m.clearcoatMapTransform)),_.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=_.clearcoatRoughnessMap,n(_.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),_.clearcoatNormalMap&&(m.clearcoatNormalMap.value=_.clearcoatNormalMap,n(_.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(_.clearcoatNormalScale),_.side===He&&m.clearcoatNormalScale.value.negate())),_.dispersion>0&&(m.dispersion.value=_.dispersion),_.iridescence>0&&(m.iridescence.value=_.iridescence,m.iridescenceIOR.value=_.iridescenceIOR,m.iridescenceThicknessMinimum.value=_.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=_.iridescenceThicknessRange[1],_.iridescenceMap&&(m.iridescenceMap.value=_.iridescenceMap,n(_.iridescenceMap,m.iridescenceMapTransform)),_.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=_.iridescenceThicknessMap,n(_.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),_.transmission>0&&(m.transmission.value=_.transmission,m.transmissionSamplerMap.value=S.texture,m.transmissionSamplerSize.value.set(S.width,S.height),_.transmissionMap&&(m.transmissionMap.value=_.transmissionMap,n(_.transmissionMap,m.transmissionMapTransform)),m.thickness.value=_.thickness,_.thicknessMap&&(m.thicknessMap.value=_.thicknessMap,n(_.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=_.attenuationDistance,m.attenuationColor.value.copy(_.attenuationColor)),_.anisotropy>0&&(m.anisotropyVector.value.set(_.anisotropy*Math.cos(_.anisotropyRotation),_.anisotropy*Math.sin(_.anisotropyRotation)),_.anisotropyMap&&(m.anisotropyMap.value=_.anisotropyMap,n(_.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=_.specularIntensity,m.specularColor.value.copy(_.specularColor),_.specularColorMap&&(m.specularColorMap.value=_.specularColorMap,n(_.specularColorMap,m.specularColorMapTransform)),_.specularIntensityMap&&(m.specularIntensityMap.value=_.specularIntensityMap,n(_.specularIntensityMap,m.specularIntensityMapTransform))}function p(m,_){_.matcap&&(m.matcap.value=_.matcap)}function g(m,_){const S=t.get(_).light;m.referencePosition.value.setFromMatrixPosition(S.matrixWorld),m.nearDistance.value=S.shadow.camera.near,m.farDistance.value=S.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:o}}function lw(e,t,n,i){let o={},s={},r=[];const a=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(S,x){const M=x.program;i.uniformBlockBinding(S,M)}function l(S,x){let M=o[S.id];M===void 0&&(p(S),M=u(S),o[S.id]=M,S.addEventListener("dispose",m));const b=x.program;i.updateUBOMapping(S,b);const w=t.render.frame;s[S.id]!==w&&(f(S),s[S.id]=w)}function u(S){const x=h();S.__bindingPointIndex=x;const M=e.createBuffer(),b=S.__size,w=S.usage;return e.bindBuffer(e.UNIFORM_BUFFER,M),e.bufferData(e.UNIFORM_BUFFER,b,w),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,x,M),M}function h(){for(let S=0;S<a;S++)if(r.indexOf(S)===-1)return r.push(S),S;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(S){const x=o[S.id],M=S.uniforms,b=S.__cache;e.bindBuffer(e.UNIFORM_BUFFER,x);for(let w=0,A=M.length;w<A;w++){const I=Array.isArray(M[w])?M[w]:[M[w]];for(let E=0,v=I.length;E<v;E++){const C=I[E];if(d(C,w,E,b)===!0){const F=C.__offset,U=Array.isArray(C.value)?C.value:[C.value];let B=0;for(let Y=0;Y<U.length;Y++){const W=U[Y],K=g(W);typeof W=="number"||typeof W=="boolean"?(C.__data[0]=W,e.bufferSubData(e.UNIFORM_BUFFER,F+B,C.__data)):W.isMatrix3?(C.__data[0]=W.elements[0],C.__data[1]=W.elements[1],C.__data[2]=W.elements[2],C.__data[3]=0,C.__data[4]=W.elements[3],C.__data[5]=W.elements[4],C.__data[6]=W.elements[5],C.__data[7]=0,C.__data[8]=W.elements[6],C.__data[9]=W.elements[7],C.__data[10]=W.elements[8],C.__data[11]=0):(W.toArray(C.__data,B),B+=K.storage/Float32Array.BYTES_PER_ELEMENT)}e.bufferSubData(e.UNIFORM_BUFFER,F,C.__data)}}}e.bindBuffer(e.UNIFORM_BUFFER,null)}function d(S,x,M,b){const w=S.value,A=x+"_"+M;if(b[A]===void 0)return typeof w=="number"||typeof w=="boolean"?b[A]=w:b[A]=w.clone(),!0;{const I=b[A];if(typeof w=="number"||typeof w=="boolean"){if(I!==w)return b[A]=w,!0}else if(I.equals(w)===!1)return I.copy(w),!0}return!1}function p(S){const x=S.uniforms;let M=0;const b=16;for(let A=0,I=x.length;A<I;A++){const E=Array.isArray(x[A])?x[A]:[x[A]];for(let v=0,C=E.length;v<C;v++){const F=E[v],U=Array.isArray(F.value)?F.value:[F.value];for(let B=0,Y=U.length;B<Y;B++){const W=U[B],K=g(W),G=M%b,et=G%K.boundary,ut=G+et;M+=et,ut!==0&&b-ut<K.storage&&(M+=b-ut),F.__data=new Float32Array(K.storage/Float32Array.BYTES_PER_ELEMENT),F.__offset=M,M+=K.storage}}}const w=M%b;return w>0&&(M+=b-w),S.__size=M,S.__cache={},this}function g(S){const x={boundary:0,storage:0};return typeof S=="number"||typeof S=="boolean"?(x.boundary=4,x.storage=4):S.isVector2?(x.boundary=8,x.storage=8):S.isVector3||S.isColor?(x.boundary=16,x.storage=12):S.isVector4?(x.boundary=16,x.storage=16):S.isMatrix3?(x.boundary=48,x.storage=48):S.isMatrix4?(x.boundary=64,x.storage=64):S.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",S),x}function m(S){const x=S.target;x.removeEventListener("dispose",m);const M=r.indexOf(x.__bindingPointIndex);r.splice(M,1),e.deleteBuffer(o[x.id]),delete o[x.id],delete s[x.id]}function _(){for(const S in o)e.deleteBuffer(o[S]);r=[],o={},s={}}return{bind:c,update:l,dispose:_}}class BH{constructor(t={}){const{canvas:n=Q1(),context:i=null,depth:o=!0,stencil:s=!1,alpha:r=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:h=!1,reverseDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let d;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=i.getContextAttributes().alpha}else d=r;const p=new Uint32Array(4),g=new Int32Array(4);let m=null,_=null;const S=[],x=[];this.domElement=n,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Be,this.toneMapping=vi,this.toneMappingExposure=1;const M=this;let b=!1,w=0,A=0,I=null,E=-1,v=null;const C=new ne,F=new ne;let U=null;const B=new lt(0);let Y=0,W=n.width,K=n.height,G=1,et=null,ut=null;const Mt=new ne(0,0,W,K),Lt=new ne(0,0,W,K);let Ht=!1;const X=new Oh;let j=!1,pt=!1;const it=new Zt,Tt=new Zt,Ct=new L,kt=new ne,ue={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let zt=!1;function Gt(){return I===null?G:1}let N=i;function en(T,D){return n.getContext(T,D)}try{const T={alpha:!0,depth:o,stencil:s,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:u,failIfMajorPerformanceCaveat:h};if("setAttribute"in n&&n.setAttribute("data-engine",`three.js r${Eh}`),n.addEventListener("webglcontextlost",Z,!1),n.addEventListener("webglcontextrestored",ct,!1),n.addEventListener("webglcontextcreationerror",rt,!1),N===null){const D="webgl2";if(N=en(D,T),N===null)throw en(D)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(T){throw console.error("THREE.WebGLRenderer: "+T.message),T}let Wt,Vt,wt,he,Et,R,y,k,q,J,$,xt,st,ht,$t,Q,ft,At,Rt,dt,Xt,Ft,ce,P;function ot(){Wt=new mE(N),Wt.init(),Ft=new tw(N,Wt),Vt=new lE(N,Wt,t,Ft),wt=new JT(N,Wt),Vt.reverseDepthBuffer&&f&&wt.buffers.depth.setReversed(!0),he=new ME(N),Et=new UT,R=new jT(N,Wt,wt,Et,Vt,Ft,he),y=new hE(M),k=new pE(M),q=new wS(N),ce=new aE(N,q),J=new gE(N,q,he,ce),$=new SE(N,J,q,he),Rt=new xE(N,Vt,R),Q=new uE(Et),xt=new OT(M,y,k,Wt,Vt,ce,Q),st=new cw(M,Et),ht=new BT,$t=new VT(Wt),At=new rE(M,y,k,wt,$,d,c),ft=new qT(M,$,Vt),P=new lw(N,he,Vt,wt),dt=new cE(N,Wt,he),Xt=new _E(N,Wt,he),he.programs=xt.programs,M.capabilities=Vt,M.extensions=Wt,M.properties=Et,M.renderLists=ht,M.shadowMap=ft,M.state=wt,M.info=he}ot();const V=new rw(M,N);this.xr=V,this.getContext=function(){return N},this.getContextAttributes=function(){return N.getContextAttributes()},this.forceContextLoss=function(){const T=Wt.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){const T=Wt.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return G},this.setPixelRatio=function(T){T!==void 0&&(G=T,this.setSize(W,K,!1))},this.getSize=function(T){return T.set(W,K)},this.setSize=function(T,D,H=!0){if(V.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}W=T,K=D,n.width=Math.floor(T*G),n.height=Math.floor(D*G),H===!0&&(n.style.width=T+"px",n.style.height=D+"px"),this.setViewport(0,0,T,D)},this.getDrawingBufferSize=function(T){return T.set(W*G,K*G).floor()},this.setDrawingBufferSize=function(T,D,H){W=T,K=D,G=H,n.width=Math.floor(T*H),n.height=Math.floor(D*H),this.setViewport(0,0,T,D)},this.getCurrentViewport=function(T){return T.copy(C)},this.getViewport=function(T){return T.copy(Mt)},this.setViewport=function(T,D,H,z){T.isVector4?Mt.set(T.x,T.y,T.z,T.w):Mt.set(T,D,H,z),wt.viewport(C.copy(Mt).multiplyScalar(G).round())},this.getScissor=function(T){return T.copy(Lt)},this.setScissor=function(T,D,H,z){T.isVector4?Lt.set(T.x,T.y,T.z,T.w):Lt.set(T,D,H,z),wt.scissor(F.copy(Lt).multiplyScalar(G).round())},this.getScissorTest=function(){return Ht},this.setScissorTest=function(T){wt.setScissorTest(Ht=T)},this.setOpaqueSort=function(T){et=T},this.setTransparentSort=function(T){ut=T},this.getClearColor=function(T){return T.copy(At.getClearColor())},this.setClearColor=function(){At.setClearColor.apply(At,arguments)},this.getClearAlpha=function(){return At.getClearAlpha()},this.setClearAlpha=function(){At.setClearAlpha.apply(At,arguments)},this.clear=function(T=!0,D=!0,H=!0){let z=0;if(T){let O=!1;if(I!==null){const tt=I.texture.format;O=tt===Ph||tt===Ih||tt===Ch}if(O){const tt=I.texture.type,at=tt===Un||tt===Zi||tt===sr||tt===ts||tt===Ah||tt===bh,mt=At.getClearColor(),gt=At.getClearAlpha(),It=mt.r,Nt=mt.g,_t=mt.b;at?(p[0]=It,p[1]=Nt,p[2]=_t,p[3]=gt,N.clearBufferuiv(N.COLOR,0,p)):(g[0]=It,g[1]=Nt,g[2]=_t,g[3]=gt,N.clearBufferiv(N.COLOR,0,g))}else z|=N.COLOR_BUFFER_BIT}D&&(z|=N.DEPTH_BUFFER_BIT),H&&(z|=N.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),N.clear(z)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){n.removeEventListener("webglcontextlost",Z,!1),n.removeEventListener("webglcontextrestored",ct,!1),n.removeEventListener("webglcontextcreationerror",rt,!1),ht.dispose(),$t.dispose(),Et.dispose(),y.dispose(),k.dispose(),$.dispose(),ce.dispose(),P.dispose(),xt.dispose(),V.dispose(),V.removeEventListener("sessionstart",Nf),V.removeEventListener("sessionend",Of),Ii.stop()};function Z(T){T.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),b=!0}function ct(){console.log("THREE.WebGLRenderer: Context Restored."),b=!1;const T=he.autoReset,D=ft.enabled,H=ft.autoUpdate,z=ft.needsUpdate,O=ft.type;ot(),he.autoReset=T,ft.enabled=D,ft.autoUpdate=H,ft.needsUpdate=z,ft.type=O}function rt(T){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function Dt(T){const D=T.target;D.removeEventListener("dispose",Dt),xe(D)}function xe(T){Ie(T),Et.remove(T)}function Ie(T){const D=Et.get(T).programs;D!==void 0&&(D.forEach(function(H){xt.releaseProgram(H)}),T.isShaderMaterial&&xt.releaseShaderCache(T))}this.renderBufferDirect=function(T,D,H,z,O,tt){D===null&&(D=ue);const at=O.isMesh&&O.matrixWorld.determinant()<0,mt=Xx(T,D,H,z,O);wt.setMaterial(z,at);let gt=H.index,It=1;if(z.wireframe===!0){if(gt=J.getWireframeAttribute(H),gt===void 0)return;It=2}const Nt=H.drawRange,_t=H.attributes.position;let Jt=Nt.start*It,le=(Nt.start+Nt.count)*It;tt!==null&&(Jt=Math.max(Jt,tt.start*It),le=Math.min(le,(tt.start+tt.count)*It)),gt!==null?(Jt=Math.max(Jt,0),le=Math.min(le,gt.count)):_t!=null&&(Jt=Math.max(Jt,0),le=Math.min(le,_t.count));const fe=le-Jt;if(fe<0||fe===1/0)return;ce.setup(O,z,mt,H,gt);let Xe,Qt=dt;if(gt!==null&&(Xe=q.get(gt),Qt=Xt,Qt.setIndex(Xe)),O.isMesh)z.wireframe===!0?(wt.setLineWidth(z.wireframeLinewidth*Gt()),Qt.setMode(N.LINES)):Qt.setMode(N.TRIANGLES);else if(O.isLine){let St=z.linewidth;St===void 0&&(St=1),wt.setLineWidth(St*Gt()),O.isLineSegments?Qt.setMode(N.LINES):O.isLineLoop?Qt.setMode(N.LINE_LOOP):Qt.setMode(N.LINE_STRIP)}else O.isPoints?Qt.setMode(N.POINTS):O.isSprite&&Qt.setMode(N.TRIANGLES);if(O.isBatchedMesh)if(O._multiDrawInstances!==null)Qt.renderMultiDrawInstances(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount,O._multiDrawInstances);else if(Wt.get("WEBGL_multi_draw"))Qt.renderMultiDraw(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount);else{const St=O._multiDrawStarts,zn=O._multiDrawCounts,jt=O._multiDrawCount,pn=gt?q.get(gt).bytesPerElement:1,ao=Et.get(z).currentProgram.getUniforms();for(let Ke=0;Ke<jt;Ke++)ao.setValue(N,"_gl_DrawID",Ke),Qt.render(St[Ke]/pn,zn[Ke])}else if(O.isInstancedMesh)Qt.renderInstances(Jt,fe,O.count);else if(H.isInstancedBufferGeometry){const St=H._maxInstanceCount!==void 0?H._maxInstanceCount:1/0,zn=Math.min(H.instanceCount,St);Qt.renderInstances(Jt,fe,zn)}else Qt.render(Jt,fe)};function te(T,D,H){T.transparent===!0&&T.side===qt&&T.forceSinglePass===!1?(T.side=He,T.needsUpdate=!0,yr(T,D,H),T.side=Ti,T.needsUpdate=!0,yr(T,D,H),T.side=qt):yr(T,D,H)}this.compile=function(T,D,H=null){H===null&&(H=T),_=$t.get(H),_.init(D),x.push(_),H.traverseVisible(function(O){O.isLight&&O.layers.test(D.layers)&&(_.pushLight(O),O.castShadow&&_.pushShadow(O))}),T!==H&&T.traverseVisible(function(O){O.isLight&&O.layers.test(D.layers)&&(_.pushLight(O),O.castShadow&&_.pushShadow(O))}),_.setupLights();const z=new Set;return T.traverse(function(O){if(!(O.isMesh||O.isPoints||O.isLine||O.isSprite))return;const tt=O.material;if(tt)if(Array.isArray(tt))for(let at=0;at<tt.length;at++){const mt=tt[at];te(mt,H,O),z.add(mt)}else te(tt,H,O),z.add(tt)}),x.pop(),_=null,z},this.compileAsync=function(T,D,H=null){const z=this.compile(T,D,H);return new Promise(O=>{function tt(){if(z.forEach(function(at){Et.get(at).currentProgram.isReady()&&z.delete(at)}),z.size===0){O(T);return}setTimeout(tt,10)}Wt.get("KHR_parallel_shader_compile")!==null?tt():setTimeout(tt,10)})};let dn=null;function Hn(T){dn&&dn(T)}function Nf(){Ii.stop()}function Of(){Ii.start()}const Ii=new Rg;Ii.setAnimationLoop(Hn),typeof self<"u"&&Ii.setContext(self),this.setAnimationLoop=function(T){dn=T,V.setAnimationLoop(T),T===null?Ii.stop():Ii.start()},V.addEventListener("sessionstart",Nf),V.addEventListener("sessionend",Of),this.render=function(T,D){if(D!==void 0&&D.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(b===!0)return;if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),D.parent===null&&D.matrixWorldAutoUpdate===!0&&D.updateMatrixWorld(),V.enabled===!0&&V.isPresenting===!0&&(V.cameraAutoUpdate===!0&&V.updateCamera(D),D=V.getCamera()),T.isScene===!0&&T.onBeforeRender(M,T,D,I),_=$t.get(T,x.length),_.init(D),x.push(_),Tt.multiplyMatrices(D.projectionMatrix,D.matrixWorldInverse),X.setFromProjectionMatrix(Tt),pt=this.localClippingEnabled,j=Q.init(this.clippingPlanes,pt),m=ht.get(T,S.length),m.init(),S.push(m),V.enabled===!0&&V.isPresenting===!0){const tt=M.xr.getDepthSensingMesh();tt!==null&&Bc(tt,D,-1/0,M.sortObjects)}Bc(T,D,0,M.sortObjects),m.finish(),M.sortObjects===!0&&m.sort(et,ut),zt=V.enabled===!1||V.isPresenting===!1||V.hasDepthSensing()===!1,zt&&At.addToRenderList(m,T),this.info.render.frame++,j===!0&&Q.beginShadows();const H=_.state.shadowsArray;ft.render(H,T,D),j===!0&&Q.endShadows(),this.info.autoReset===!0&&this.info.reset();const z=m.opaque,O=m.transmissive;if(_.setupLights(),D.isArrayCamera){const tt=D.cameras;if(O.length>0)for(let at=0,mt=tt.length;at<mt;at++){const gt=tt[at];Ff(z,O,T,gt)}zt&&At.render(T);for(let at=0,mt=tt.length;at<mt;at++){const gt=tt[at];Uf(m,T,gt,gt.viewport)}}else O.length>0&&Ff(z,O,T,D),zt&&At.render(T),Uf(m,T,D);I!==null&&(R.updateMultisampleRenderTarget(I),R.updateRenderTargetMipmap(I)),T.isScene===!0&&T.onAfterRender(M,T,D),ce.resetDefaultState(),E=-1,v=null,x.pop(),x.length>0?(_=x[x.length-1],j===!0&&Q.setGlobalState(M.clippingPlanes,_.state.camera)):_=null,S.pop(),S.length>0?m=S[S.length-1]:m=null};function Bc(T,D,H,z){if(T.visible===!1)return;if(T.layers.test(D.layers)){if(T.isGroup)H=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(D);else if(T.isLight)_.pushLight(T),T.castShadow&&_.pushShadow(T);else if(T.isSprite){if(!T.frustumCulled||X.intersectsSprite(T)){z&&kt.setFromMatrixPosition(T.matrixWorld).applyMatrix4(Tt);const at=$.update(T),mt=T.material;mt.visible&&m.push(T,at,mt,H,kt.z,null)}}else if((T.isMesh||T.isLine||T.isPoints)&&(!T.frustumCulled||X.intersectsObject(T))){const at=$.update(T),mt=T.material;if(z&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),kt.copy(T.boundingSphere.center)):(at.boundingSphere===null&&at.computeBoundingSphere(),kt.copy(at.boundingSphere.center)),kt.applyMatrix4(T.matrixWorld).applyMatrix4(Tt)),Array.isArray(mt)){const gt=at.groups;for(let It=0,Nt=gt.length;It<Nt;It++){const _t=gt[It],Jt=mt[_t.materialIndex];Jt&&Jt.visible&&m.push(T,at,Jt,H,kt.z,_t)}}else mt.visible&&m.push(T,at,mt,H,kt.z,null)}}const tt=T.children;for(let at=0,mt=tt.length;at<mt;at++)Bc(tt[at],D,H,z)}function Uf(T,D,H,z){const O=T.opaque,tt=T.transmissive,at=T.transparent;_.setupLightsView(H),j===!0&&Q.setGlobalState(M.clippingPlanes,H),z&&wt.viewport(C.copy(z)),O.length>0&&vr(O,D,H),tt.length>0&&vr(tt,D,H),at.length>0&&vr(at,D,H),wt.buffers.depth.setTest(!0),wt.buffers.depth.setMask(!0),wt.buffers.color.setMask(!0),wt.setPolygonOffset(!1)}function Ff(T,D,H,z){if((H.isScene===!0?H.overrideMaterial:null)!==null)return;_.state.transmissionRenderTarget[z.id]===void 0&&(_.state.transmissionRenderTarget[z.id]=new wi(1,1,{generateMipmaps:!0,type:Wt.has("EXT_color_buffer_half_float")||Wt.has("EXT_color_buffer_float")?cs:Un,minFilter:mi,samples:4,stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Kt.workingColorSpace}));const tt=_.state.transmissionRenderTarget[z.id],at=z.viewport||C;tt.setSize(at.z,at.w);const mt=M.getRenderTarget();M.setRenderTarget(tt),M.getClearColor(B),Y=M.getClearAlpha(),Y<1&&M.setClearColor(16777215,.5),M.clear(),zt&&At.render(H);const gt=M.toneMapping;M.toneMapping=vi;const It=z.viewport;if(z.viewport!==void 0&&(z.viewport=void 0),_.setupLightsView(z),j===!0&&Q.setGlobalState(M.clippingPlanes,z),vr(T,H,z),R.updateMultisampleRenderTarget(tt),R.updateRenderTargetMipmap(tt),Wt.has("WEBGL_multisampled_render_to_texture")===!1){let Nt=!1;for(let _t=0,Jt=D.length;_t<Jt;_t++){const le=D[_t],fe=le.object,Xe=le.geometry,Qt=le.material,St=le.group;if(Qt.side===qt&&fe.layers.test(z.layers)){const zn=Qt.side;Qt.side=He,Qt.needsUpdate=!0,Bf(fe,H,z,Xe,Qt,St),Qt.side=zn,Qt.needsUpdate=!0,Nt=!0}}Nt===!0&&(R.updateMultisampleRenderTarget(tt),R.updateRenderTargetMipmap(tt))}M.setRenderTarget(mt),M.setClearColor(B,Y),It!==void 0&&(z.viewport=It),M.toneMapping=gt}function vr(T,D,H){const z=D.isScene===!0?D.overrideMaterial:null;for(let O=0,tt=T.length;O<tt;O++){const at=T[O],mt=at.object,gt=at.geometry,It=z===null?at.material:z,Nt=at.group;mt.layers.test(H.layers)&&Bf(mt,D,H,gt,It,Nt)}}function Bf(T,D,H,z,O,tt){T.onBeforeRender(M,D,H,z,O,tt),T.modelViewMatrix.multiplyMatrices(H.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),O.onBeforeRender(M,D,H,z,T,tt),O.transparent===!0&&O.side===qt&&O.forceSinglePass===!1?(O.side=He,O.needsUpdate=!0,M.renderBufferDirect(H,D,z,O,T,tt),O.side=Ti,O.needsUpdate=!0,M.renderBufferDirect(H,D,z,O,T,tt),O.side=qt):M.renderBufferDirect(H,D,z,O,T,tt),T.onAfterRender(M,D,H,z,O,tt)}function yr(T,D,H){D.isScene!==!0&&(D=ue);const z=Et.get(T),O=_.state.lights,tt=_.state.shadowsArray,at=O.state.version,mt=xt.getParameters(T,O.state,tt,D,H),gt=xt.getProgramCacheKey(mt);let It=z.programs;z.environment=T.isMeshStandardMaterial?D.environment:null,z.fog=D.fog,z.envMap=(T.isMeshStandardMaterial?k:y).get(T.envMap||z.environment),z.envMapRotation=z.environment!==null&&T.envMap===null?D.environmentRotation:T.envMapRotation,It===void 0&&(T.addEventListener("dispose",Dt),It=new Map,z.programs=It);let Nt=It.get(gt);if(Nt!==void 0){if(z.currentProgram===Nt&&z.lightsStateVersion===at)return Hf(T,mt),Nt}else mt.uniforms=xt.getUniforms(T),T.onBeforeCompile(mt,M),Nt=xt.acquireProgram(mt,gt),It.set(gt,Nt),z.uniforms=mt.uniforms;const _t=z.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(_t.clippingPlanes=Q.uniform),Hf(T,mt),z.needsLights=$x(T),z.lightsStateVersion=at,z.needsLights&&(_t.ambientLightColor.value=O.state.ambient,_t.lightProbe.value=O.state.probe,_t.directionalLights.value=O.state.directional,_t.directionalLightShadows.value=O.state.directionalShadow,_t.spotLights.value=O.state.spot,_t.spotLightShadows.value=O.state.spotShadow,_t.rectAreaLights.value=O.state.rectArea,_t.ltc_1.value=O.state.rectAreaLTC1,_t.ltc_2.value=O.state.rectAreaLTC2,_t.pointLights.value=O.state.point,_t.pointLightShadows.value=O.state.pointShadow,_t.hemisphereLights.value=O.state.hemi,_t.directionalShadowMap.value=O.state.directionalShadowMap,_t.directionalShadowMatrix.value=O.state.directionalShadowMatrix,_t.spotShadowMap.value=O.state.spotShadowMap,_t.spotLightMatrix.value=O.state.spotLightMatrix,_t.spotLightMap.value=O.state.spotLightMap,_t.pointShadowMap.value=O.state.pointShadowMap,_t.pointShadowMatrix.value=O.state.pointShadowMatrix),z.currentProgram=Nt,z.uniformsList=null,Nt}function kf(T){if(T.uniformsList===null){const D=T.currentProgram.getUniforms();T.uniformsList=wa.seqWithValue(D.seq,T.uniforms)}return T.uniformsList}function Hf(T,D){const H=Et.get(T);H.outputColorSpace=D.outputColorSpace,H.batching=D.batching,H.batchingColor=D.batchingColor,H.instancing=D.instancing,H.instancingColor=D.instancingColor,H.instancingMorph=D.instancingMorph,H.skinning=D.skinning,H.morphTargets=D.morphTargets,H.morphNormals=D.morphNormals,H.morphColors=D.morphColors,H.morphTargetsCount=D.morphTargetsCount,H.numClippingPlanes=D.numClippingPlanes,H.numIntersection=D.numClipIntersection,H.vertexAlphas=D.vertexAlphas,H.vertexTangents=D.vertexTangents,H.toneMapping=D.toneMapping}function Xx(T,D,H,z,O){D.isScene!==!0&&(D=ue),R.resetTextureUnits();const tt=D.fog,at=z.isMeshStandardMaterial?D.environment:null,mt=I===null?M.outputColorSpace:I.isXRRenderTarget===!0?I.texture.colorSpace:ls,gt=(z.isMeshStandardMaterial?k:y).get(z.envMap||at),It=z.vertexColors===!0&&!!H.attributes.color&&H.attributes.color.itemSize===4,Nt=!!H.attributes.tangent&&(!!z.normalMap||z.anisotropy>0),_t=!!H.morphAttributes.position,Jt=!!H.morphAttributes.normal,le=!!H.morphAttributes.color;let fe=vi;z.toneMapped&&(I===null||I.isXRRenderTarget===!0)&&(fe=M.toneMapping);const Xe=H.morphAttributes.position||H.morphAttributes.normal||H.morphAttributes.color,Qt=Xe!==void 0?Xe.length:0,St=Et.get(z),zn=_.state.lights;if(j===!0&&(pt===!0||T!==v)){const nn=T===v&&z.id===E;Q.setState(z,T,nn)}let jt=!1;z.version===St.__version?(St.needsLights&&St.lightsStateVersion!==zn.state.version||St.outputColorSpace!==mt||O.isBatchedMesh&&St.batching===!1||!O.isBatchedMesh&&St.batching===!0||O.isBatchedMesh&&St.batchingColor===!0&&O.colorTexture===null||O.isBatchedMesh&&St.batchingColor===!1&&O.colorTexture!==null||O.isInstancedMesh&&St.instancing===!1||!O.isInstancedMesh&&St.instancing===!0||O.isSkinnedMesh&&St.skinning===!1||!O.isSkinnedMesh&&St.skinning===!0||O.isInstancedMesh&&St.instancingColor===!0&&O.instanceColor===null||O.isInstancedMesh&&St.instancingColor===!1&&O.instanceColor!==null||O.isInstancedMesh&&St.instancingMorph===!0&&O.morphTexture===null||O.isInstancedMesh&&St.instancingMorph===!1&&O.morphTexture!==null||St.envMap!==gt||z.fog===!0&&St.fog!==tt||St.numClippingPlanes!==void 0&&(St.numClippingPlanes!==Q.numPlanes||St.numIntersection!==Q.numIntersection)||St.vertexAlphas!==It||St.vertexTangents!==Nt||St.morphTargets!==_t||St.morphNormals!==Jt||St.morphColors!==le||St.toneMapping!==fe||St.morphTargetsCount!==Qt)&&(jt=!0):(jt=!0,St.__version=z.version);let pn=St.currentProgram;jt===!0&&(pn=yr(z,D,O));let ao=!1,Ke=!1,gs=!1;const de=pn.getUniforms(),Rn=St.uniforms;if(wt.useProgram(pn.program)&&(ao=!0,Ke=!0,gs=!0),z.id!==E&&(E=z.id,Ke=!0),ao||v!==T){wt.buffers.depth.getReversed()?(it.copy(T.projectionMatrix),tS(it),eS(it),de.setValue(N,"projectionMatrix",it)):de.setValue(N,"projectionMatrix",T.projectionMatrix),de.setValue(N,"viewMatrix",T.matrixWorldInverse);const ei=de.map.cameraPosition;ei!==void 0&&ei.setValue(N,Ct.setFromMatrixPosition(T.matrixWorld)),Vt.logarithmicDepthBuffer&&de.setValue(N,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(z.isMeshPhongMaterial||z.isMeshToonMaterial||z.isMeshLambertMaterial||z.isMeshBasicMaterial||z.isMeshStandardMaterial||z.isShaderMaterial)&&de.setValue(N,"isOrthographic",T.isOrthographicCamera===!0),v!==T&&(v=T,Ke=!0,gs=!0)}if(O.isSkinnedMesh){de.setOptional(N,O,"bindMatrix"),de.setOptional(N,O,"bindMatrixInverse");const nn=O.skeleton;nn&&(nn.boneTexture===null&&nn.computeBoneTexture(),de.setValue(N,"boneTexture",nn.boneTexture,R))}O.isBatchedMesh&&(de.setOptional(N,O,"batchingTexture"),de.setValue(N,"batchingTexture",O._matricesTexture,R),de.setOptional(N,O,"batchingIdTexture"),de.setValue(N,"batchingIdTexture",O._indirectTexture,R),de.setOptional(N,O,"batchingColorTexture"),O._colorsTexture!==null&&de.setValue(N,"batchingColorTexture",O._colorsTexture,R));const _s=H.morphAttributes;if((_s.position!==void 0||_s.normal!==void 0||_s.color!==void 0)&&Rt.update(O,H,pn),(Ke||St.receiveShadow!==O.receiveShadow)&&(St.receiveShadow=O.receiveShadow,de.setValue(N,"receiveShadow",O.receiveShadow)),z.isMeshGouraudMaterial&&z.envMap!==null&&(Rn.envMap.value=gt,Rn.flipEnvMap.value=gt.isCubeTexture&&gt.isRenderTargetTexture===!1?-1:1),z.isMeshStandardMaterial&&z.envMap===null&&D.environment!==null&&(Rn.envMapIntensity.value=D.environmentIntensity),Ke&&(de.setValue(N,"toneMappingExposure",M.toneMappingExposure),St.needsLights&&Yx(Rn,gs),tt&&z.fog===!0&&st.refreshFogUniforms(Rn,tt),st.refreshMaterialUniforms(Rn,z,G,K,_.state.transmissionRenderTarget[T.id]),wa.upload(N,kf(St),Rn,R)),z.isShaderMaterial&&z.uniformsNeedUpdate===!0&&(wa.upload(N,kf(St),Rn,R),z.uniformsNeedUpdate=!1),z.isSpriteMaterial&&de.setValue(N,"center",O.center),de.setValue(N,"modelViewMatrix",O.modelViewMatrix),de.setValue(N,"normalMatrix",O.normalMatrix),de.setValue(N,"modelMatrix",O.matrixWorld),z.isShaderMaterial||z.isRawShaderMaterial){const nn=z.uniformsGroups;for(let ei=0,ni=nn.length;ei<ni;ei++){const zf=nn[ei];P.update(zf,pn),P.bind(zf,pn)}}return pn}function Yx(T,D){T.ambientLightColor.needsUpdate=D,T.lightProbe.needsUpdate=D,T.directionalLights.needsUpdate=D,T.directionalLightShadows.needsUpdate=D,T.pointLights.needsUpdate=D,T.pointLightShadows.needsUpdate=D,T.spotLights.needsUpdate=D,T.spotLightShadows.needsUpdate=D,T.rectAreaLights.needsUpdate=D,T.hemisphereLights.needsUpdate=D}function $x(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return w},this.getActiveMipmapLevel=function(){return A},this.getRenderTarget=function(){return I},this.setRenderTargetTextures=function(T,D,H){Et.get(T.texture).__webglTexture=D,Et.get(T.depthTexture).__webglTexture=H;const z=Et.get(T);z.__hasExternalTextures=!0,z.__autoAllocateDepthBuffer=H===void 0,z.__autoAllocateDepthBuffer||Wt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),z.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(T,D){const H=Et.get(T);H.__webglFramebuffer=D,H.__useDefaultFramebuffer=D===void 0},this.setRenderTarget=function(T,D=0,H=0){I=T,w=D,A=H;let z=!0,O=null,tt=!1,at=!1;if(T){const gt=Et.get(T);if(gt.__useDefaultFramebuffer!==void 0)wt.bindFramebuffer(N.FRAMEBUFFER,null),z=!1;else if(gt.__webglFramebuffer===void 0)R.setupRenderTarget(T);else if(gt.__hasExternalTextures)R.rebindTextures(T,Et.get(T.texture).__webglTexture,Et.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){const _t=T.depthTexture;if(gt.__boundDepthTexture!==_t){if(_t!==null&&Et.has(_t)&&(T.width!==_t.image.width||T.height!==_t.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");R.setupDepthRenderbuffer(T)}}const It=T.texture;(It.isData3DTexture||It.isDataArrayTexture||It.isCompressedArrayTexture)&&(at=!0);const Nt=Et.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(Nt[D])?O=Nt[D][H]:O=Nt[D],tt=!0):T.samples>0&&R.useMultisampledRTT(T)===!1?O=Et.get(T).__webglMultisampledFramebuffer:Array.isArray(Nt)?O=Nt[H]:O=Nt,C.copy(T.viewport),F.copy(T.scissor),U=T.scissorTest}else C.copy(Mt).multiplyScalar(G).floor(),F.copy(Lt).multiplyScalar(G).floor(),U=Ht;if(wt.bindFramebuffer(N.FRAMEBUFFER,O)&&z&&wt.drawBuffers(T,O),wt.viewport(C),wt.scissor(F),wt.setScissorTest(U),tt){const gt=Et.get(T.texture);N.framebufferTexture2D(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_CUBE_MAP_POSITIVE_X+D,gt.__webglTexture,H)}else if(at){const gt=Et.get(T.texture),It=D||0;N.framebufferTextureLayer(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0,gt.__webglTexture,H||0,It)}E=-1},this.readRenderTargetPixels=function(T,D,H,z,O,tt,at){if(!(T&&T.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let mt=Et.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&at!==void 0&&(mt=mt[at]),mt){wt.bindFramebuffer(N.FRAMEBUFFER,mt);try{const gt=T.texture,It=gt.format,Nt=gt.type;if(!Vt.textureFormatReadable(It)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Vt.textureTypeReadable(Nt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}D>=0&&D<=T.width-z&&H>=0&&H<=T.height-O&&N.readPixels(D,H,z,O,Ft.convert(It),Ft.convert(Nt),tt)}finally{const gt=I!==null?Et.get(I).__webglFramebuffer:null;wt.bindFramebuffer(N.FRAMEBUFFER,gt)}}},this.readRenderTargetPixelsAsync=async function(T,D,H,z,O,tt,at){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let mt=Et.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&at!==void 0&&(mt=mt[at]),mt){const gt=T.texture,It=gt.format,Nt=gt.type;if(!Vt.textureFormatReadable(It))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Vt.textureTypeReadable(Nt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(D>=0&&D<=T.width-z&&H>=0&&H<=T.height-O){wt.bindFramebuffer(N.FRAMEBUFFER,mt);const _t=N.createBuffer();N.bindBuffer(N.PIXEL_PACK_BUFFER,_t),N.bufferData(N.PIXEL_PACK_BUFFER,tt.byteLength,N.STREAM_READ),N.readPixels(D,H,z,O,Ft.convert(It),Ft.convert(Nt),0);const Jt=I!==null?Et.get(I).__webglFramebuffer:null;wt.bindFramebuffer(N.FRAMEBUFFER,Jt);const le=N.fenceSync(N.SYNC_GPU_COMMANDS_COMPLETE,0);return N.flush(),await j1(N,le,4),N.bindBuffer(N.PIXEL_PACK_BUFFER,_t),N.getBufferSubData(N.PIXEL_PACK_BUFFER,0,tt),N.deleteBuffer(_t),N.deleteSync(le),tt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(T,D=null,H=0){T.isTexture!==!0&&(Bs("WebGLRenderer: copyFramebufferToTexture function signature has changed."),D=arguments[0]||null,T=arguments[1]);const z=Math.pow(2,-H),O=Math.floor(T.image.width*z),tt=Math.floor(T.image.height*z),at=D!==null?D.x:0,mt=D!==null?D.y:0;R.setTexture2D(T,0),N.copyTexSubImage2D(N.TEXTURE_2D,H,0,0,at,mt,O,tt),wt.unbindTexture()},this.copyTextureToTexture=function(T,D,H=null,z=null,O=0){T.isTexture!==!0&&(Bs("WebGLRenderer: copyTextureToTexture function signature has changed."),z=arguments[0]||null,T=arguments[1],D=arguments[2],O=arguments[3]||0,H=null);let tt,at,mt,gt,It,Nt,_t,Jt,le;const fe=T.isCompressedTexture?T.mipmaps[O]:T.image;H!==null?(tt=H.max.x-H.min.x,at=H.max.y-H.min.y,mt=H.isBox3?H.max.z-H.min.z:1,gt=H.min.x,It=H.min.y,Nt=H.isBox3?H.min.z:0):(tt=fe.width,at=fe.height,mt=fe.depth||1,gt=0,It=0,Nt=0),z!==null?(_t=z.x,Jt=z.y,le=z.z):(_t=0,Jt=0,le=0);const Xe=Ft.convert(D.format),Qt=Ft.convert(D.type);let St;D.isData3DTexture?(R.setTexture3D(D,0),St=N.TEXTURE_3D):D.isDataArrayTexture||D.isCompressedArrayTexture?(R.setTexture2DArray(D,0),St=N.TEXTURE_2D_ARRAY):(R.setTexture2D(D,0),St=N.TEXTURE_2D),N.pixelStorei(N.UNPACK_FLIP_Y_WEBGL,D.flipY),N.pixelStorei(N.UNPACK_PREMULTIPLY_ALPHA_WEBGL,D.premultiplyAlpha),N.pixelStorei(N.UNPACK_ALIGNMENT,D.unpackAlignment);const zn=N.getParameter(N.UNPACK_ROW_LENGTH),jt=N.getParameter(N.UNPACK_IMAGE_HEIGHT),pn=N.getParameter(N.UNPACK_SKIP_PIXELS),ao=N.getParameter(N.UNPACK_SKIP_ROWS),Ke=N.getParameter(N.UNPACK_SKIP_IMAGES);N.pixelStorei(N.UNPACK_ROW_LENGTH,fe.width),N.pixelStorei(N.UNPACK_IMAGE_HEIGHT,fe.height),N.pixelStorei(N.UNPACK_SKIP_PIXELS,gt),N.pixelStorei(N.UNPACK_SKIP_ROWS,It),N.pixelStorei(N.UNPACK_SKIP_IMAGES,Nt);const gs=T.isDataArrayTexture||T.isData3DTexture,de=D.isDataArrayTexture||D.isData3DTexture;if(T.isRenderTargetTexture||T.isDepthTexture){const Rn=Et.get(T),_s=Et.get(D),nn=Et.get(Rn.__renderTarget),ei=Et.get(_s.__renderTarget);wt.bindFramebuffer(N.READ_FRAMEBUFFER,nn.__webglFramebuffer),wt.bindFramebuffer(N.DRAW_FRAMEBUFFER,ei.__webglFramebuffer);for(let ni=0;ni<mt;ni++)gs&&N.framebufferTextureLayer(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,Et.get(T).__webglTexture,O,Nt+ni),T.isDepthTexture?(de&&N.framebufferTextureLayer(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,Et.get(D).__webglTexture,O,le+ni),N.blitFramebuffer(gt,It,tt,at,_t,Jt,tt,at,N.DEPTH_BUFFER_BIT,N.NEAREST)):de?N.copyTexSubImage3D(St,O,_t,Jt,le+ni,gt,It,tt,at):N.copyTexSubImage2D(St,O,_t,Jt,le+ni,gt,It,tt,at);wt.bindFramebuffer(N.READ_FRAMEBUFFER,null),wt.bindFramebuffer(N.DRAW_FRAMEBUFFER,null)}else de?T.isDataTexture||T.isData3DTexture?N.texSubImage3D(St,O,_t,Jt,le,tt,at,mt,Xe,Qt,fe.data):D.isCompressedArrayTexture?N.compressedTexSubImage3D(St,O,_t,Jt,le,tt,at,mt,Xe,fe.data):N.texSubImage3D(St,O,_t,Jt,le,tt,at,mt,Xe,Qt,fe):T.isDataTexture?N.texSubImage2D(N.TEXTURE_2D,O,_t,Jt,tt,at,Xe,Qt,fe.data):T.isCompressedTexture?N.compressedTexSubImage2D(N.TEXTURE_2D,O,_t,Jt,fe.width,fe.height,Xe,fe.data):N.texSubImage2D(N.TEXTURE_2D,O,_t,Jt,tt,at,Xe,Qt,fe);N.pixelStorei(N.UNPACK_ROW_LENGTH,zn),N.pixelStorei(N.UNPACK_IMAGE_HEIGHT,jt),N.pixelStorei(N.UNPACK_SKIP_PIXELS,pn),N.pixelStorei(N.UNPACK_SKIP_ROWS,ao),N.pixelStorei(N.UNPACK_SKIP_IMAGES,Ke),O===0&&D.generateMipmaps&&N.generateMipmap(St),wt.unbindTexture()},this.copyTextureToTexture3D=function(T,D,H=null,z=null,O=0){return T.isTexture!==!0&&(Bs("WebGLRenderer: copyTextureToTexture3D function signature has changed."),H=arguments[0]||null,z=arguments[1]||null,T=arguments[2],D=arguments[3],O=arguments[4]||0),Bs('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(T,D,H,z,O)},this.initRenderTarget=function(T){Et.get(T).__webglFramebuffer===void 0&&R.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?R.setTextureCube(T,0):T.isData3DTexture?R.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?R.setTexture2DArray(T,0):R.setTexture2D(T,0),wt.unbindTexture()},this.resetState=function(){w=0,A=0,I=null,wt.reset(),ce.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return qn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const n=this.getContext();n.drawingBufferColorspace=Kt._getDrawingBufferColorSpace(t),n.unpackColorSpace=Kt._getUnpackColorSpace()}}class cr{constructor(t,n=1,i=1e3){this.isFog=!0,this.name="",this.color=new lt(t),this.near=n,this.far=i}clone(){return new cr(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class Ng extends ge{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new An,this.environmentIntensity=1,this.environmentRotation=new An,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,n){return super.copy(t,n),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const n=super.toJSON(t);return this.fog!==null&&(n.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(n.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(n.object.backgroundIntensity=this.backgroundIntensity),n.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(n.object.environmentIntensity=this.environmentIntensity),n.object.environmentRotation=this.environmentRotation.toArray(),n}}class uw{constructor(t,n){this.isInterleavedBuffer=!0,this.array=t,this.stride=n,this.count=t!==void 0?t.length/n:0,this.usage=Uu,this.updateRanges=[],this.version=0,this.uuid=Jn()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,n){this.updateRanges.push({start:t,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,n,i){t*=this.stride,i*=n.stride;for(let o=0,s=this.stride;o<s;o++)this.array[t+o]=n.array[i+o];return this}set(t,n=0){return this.array.set(t,n),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Jn()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const n=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),i=new this.constructor(n,this.stride);return i.setUsage(this.usage),i}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Jn()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const Ue=new L;class Oa{constructor(t,n,i,o=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=n,this.offset=i,this.normalized=o}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let n=0,i=this.data.count;n<i;n++)Ue.fromBufferAttribute(this,n),Ue.applyMatrix4(t),this.setXYZ(n,Ue.x,Ue.y,Ue.z);return this}applyNormalMatrix(t){for(let n=0,i=this.count;n<i;n++)Ue.fromBufferAttribute(this,n),Ue.applyNormalMatrix(t),this.setXYZ(n,Ue.x,Ue.y,Ue.z);return this}transformDirection(t){for(let n=0,i=this.count;n<i;n++)Ue.fromBufferAttribute(this,n),Ue.transformDirection(t),this.setXYZ(n,Ue.x,Ue.y,Ue.z);return this}getComponent(t,n){let i=this.array[t*this.data.stride+this.offset+n];return this.normalized&&(i=vn(i,this.array)),i}setComponent(t,n,i){return this.normalized&&(i=ee(i,this.array)),this.data.array[t*this.data.stride+this.offset+n]=i,this}setX(t,n){return this.normalized&&(n=ee(n,this.array)),this.data.array[t*this.data.stride+this.offset]=n,this}setY(t,n){return this.normalized&&(n=ee(n,this.array)),this.data.array[t*this.data.stride+this.offset+1]=n,this}setZ(t,n){return this.normalized&&(n=ee(n,this.array)),this.data.array[t*this.data.stride+this.offset+2]=n,this}setW(t,n){return this.normalized&&(n=ee(n,this.array)),this.data.array[t*this.data.stride+this.offset+3]=n,this}getX(t){let n=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(n=vn(n,this.array)),n}getY(t){let n=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(n=vn(n,this.array)),n}getZ(t){let n=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(n=vn(n,this.array)),n}getW(t){let n=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(n=vn(n,this.array)),n}setXY(t,n,i){return t=t*this.data.stride+this.offset,this.normalized&&(n=ee(n,this.array),i=ee(i,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this}setXYZ(t,n,i,o){return t=t*this.data.stride+this.offset,this.normalized&&(n=ee(n,this.array),i=ee(i,this.array),o=ee(o,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this.data.array[t+2]=o,this}setXYZW(t,n,i,o,s){return t=t*this.data.stride+this.offset,this.normalized&&(n=ee(n,this.array),i=ee(i,this.array),o=ee(o,this.array),s=ee(s,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this.data.array[t+2]=o,this.data.array[t+3]=s,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const n=[];for(let i=0;i<this.count;i++){const o=i*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)n.push(this.data.array[o+s])}return new Ut(new this.array.constructor(n),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new Oa(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const n=[];for(let i=0;i<this.count;i++){const o=i*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)n.push(this.data.array[o+s])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:n,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class hw extends jn{static get type(){return"SpriteMaterial"}constructor(t){super(),this.isSpriteMaterial=!0,this.color=new lt(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.rotation=t.rotation,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}let Eo;const ys=new L,To=new L,wo=new L,Ao=new yt,Es=new yt,Og=new Zt,Vr=new L,Ts=new L,Xr=new L,Bd=new yt,dl=new yt,kd=new yt;class kH extends ge{constructor(t=new hw){if(super(),this.isSprite=!0,this.type="Sprite",Eo===void 0){Eo=new ae;const n=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),i=new uw(n,5);Eo.setIndex([0,1,2,0,2,3]),Eo.setAttribute("position",new Oa(i,3,0,!1)),Eo.setAttribute("uv",new Oa(i,2,3,!1))}this.geometry=Eo,this.material=t,this.center=new yt(.5,.5)}raycast(t,n){t.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),To.setFromMatrixScale(this.matrixWorld),Og.copy(t.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(t.camera.matrixWorldInverse,this.matrixWorld),wo.setFromMatrixPosition(this.modelViewMatrix),t.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&To.multiplyScalar(-wo.z);const i=this.material.rotation;let o,s;i!==0&&(s=Math.cos(i),o=Math.sin(i));const r=this.center;Yr(Vr.set(-.5,-.5,0),wo,r,To,o,s),Yr(Ts.set(.5,-.5,0),wo,r,To,o,s),Yr(Xr.set(.5,.5,0),wo,r,To,o,s),Bd.set(0,0),dl.set(1,0),kd.set(1,1);let a=t.ray.intersectTriangle(Vr,Ts,Xr,!1,ys);if(a===null&&(Yr(Ts.set(-.5,.5,0),wo,r,To,o,s),dl.set(0,1),a=t.ray.intersectTriangle(Vr,Xr,Ts,!1,ys),a===null))return;const c=t.ray.origin.distanceTo(ys);c<t.near||c>t.far||n.push({distance:c,point:ys.clone(),uv:an.getInterpolation(ys,Vr,Ts,Xr,Bd,dl,kd,new yt),face:null,object:this})}copy(t,n){return super.copy(t,n),t.center!==void 0&&this.center.copy(t.center),this.material=t.material,this}}function Yr(e,t,n,i,o,s){Ao.subVectors(e,n).addScalar(.5).multiply(i),o!==void 0?(Es.x=s*Ao.x-o*Ao.y,Es.y=o*Ao.x+s*Ao.y):Es.copy(Ao),e.copy(t),e.x+=Es.x,e.y+=Es.y,e.applyMatrix4(Og)}class io extends Re{constructor(t=null,n=1,i=1,o,s,r,a,c,l=ze,u=ze,h,f){super(null,r,a,c,l,u,o,s,h,f),this.isDataTexture=!0,this.image={data:t,width:n,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Ua extends Ut{constructor(t,n,i,o=1){super(t,n,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=o}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){const t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}}const bo=new Zt,Hd=new Zt,$r=[],zd=new eo,fw=new Zt,ws=new Pt,As=new no;class oo extends Pt{constructor(t,n,i){super(t,n),this.isInstancedMesh=!0,this.instanceMatrix=new Ua(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let o=0;o<i;o++)this.setMatrixAt(o,fw)}computeBoundingBox(){const t=this.geometry,n=this.count;this.boundingBox===null&&(this.boundingBox=new eo),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<n;i++)this.getMatrixAt(i,bo),zd.copy(t.boundingBox).applyMatrix4(bo),this.boundingBox.union(zd)}computeBoundingSphere(){const t=this.geometry,n=this.count;this.boundingSphere===null&&(this.boundingSphere=new no),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<n;i++)this.getMatrixAt(i,bo),As.copy(t.boundingSphere).applyMatrix4(bo),this.boundingSphere.union(As)}copy(t,n){return super.copy(t,n),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,n){n.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,n){n.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,n){const i=n.morphTargetInfluences,o=this.morphTexture.source.data.data,s=i.length+1,r=t*s+1;for(let a=0;a<i.length;a++)i[a]=o[r+a]}raycast(t,n){const i=this.matrixWorld,o=this.count;if(ws.geometry=this.geometry,ws.material=this.material,ws.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),As.copy(this.boundingSphere),As.applyMatrix4(i),t.ray.intersectsSphere(As)!==!1))for(let s=0;s<o;s++){this.getMatrixAt(s,bo),Hd.multiplyMatrices(i,bo),ws.matrixWorld=Hd,ws.raycast(t,$r);for(let r=0,a=$r.length;r<a;r++){const c=$r[r];c.instanceId=s,c.object=this,n.push(c)}$r.length=0}}setColorAt(t,n){this.instanceColor===null&&(this.instanceColor=new Ua(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),n.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,n){n.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,n){const i=n.morphTargetInfluences,o=i.length+1;this.morphTexture===null&&(this.morphTexture=new io(new Float32Array(o*this.count),o,this.count,Rh,In));const s=this.morphTexture.source.data.data;let r=0;for(let l=0;l<i.length;l++)r+=i[l];const a=this.geometry.morphTargetsRelative?1:1-r,c=o*t;s[c]=a,s.set(i,c+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}class dw extends jn{static get type(){return"LineBasicMaterial"}constructor(t){super(),this.isLineBasicMaterial=!0,this.color=new lt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}}const Fa=new L,Ba=new L,Gd=new Zt,bs=new xc,Kr=new no,pl=new L,Wd=new L;class HH extends ge{constructor(t=new ae,n=new dw){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){const t=this.geometry;if(t.index===null){const n=t.attributes.position,i=[0];for(let o=1,s=n.count;o<s;o++)Fa.fromBufferAttribute(n,o-1),Ba.fromBufferAttribute(n,o),i[o]=i[o-1],i[o]+=Fa.distanceTo(Ba);t.setAttribute("lineDistance",new Yt(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,n){const i=this.geometry,o=this.matrixWorld,s=t.params.Line.threshold,r=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),Kr.copy(i.boundingSphere),Kr.applyMatrix4(o),Kr.radius+=s,t.ray.intersectsSphere(Kr)===!1)return;Gd.copy(o).invert(),bs.copy(t.ray).applyMatrix4(Gd);const a=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=this.isLineSegments?2:1,u=i.index,f=i.attributes.position;if(u!==null){const d=Math.max(0,r.start),p=Math.min(u.count,r.start+r.count);for(let g=d,m=p-1;g<m;g+=l){const _=u.getX(g),S=u.getX(g+1),x=qr(this,t,bs,c,_,S);x&&n.push(x)}if(this.isLineLoop){const g=u.getX(p-1),m=u.getX(d),_=qr(this,t,bs,c,g,m);_&&n.push(_)}}else{const d=Math.max(0,r.start),p=Math.min(f.count,r.start+r.count);for(let g=d,m=p-1;g<m;g+=l){const _=qr(this,t,bs,c,g,g+1);_&&n.push(_)}if(this.isLineLoop){const g=qr(this,t,bs,c,p-1,d);g&&n.push(g)}}}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}}function qr(e,t,n,i,o,s){const r=e.geometry.attributes.position;if(Fa.fromBufferAttribute(r,o),Ba.fromBufferAttribute(r,s),n.distanceSqToSegment(Fa,Ba,pl,Wd)>i)return;pl.applyMatrix4(e.matrixWorld);const c=t.ray.origin.distanceTo(pl);if(!(c<t.near||c>t.far))return{distance:c,point:Wd.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}class pw extends jn{static get type(){return"PointsMaterial"}constructor(t){super(),this.isPointsMaterial=!0,this.color=new lt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}const Vd=new Zt,ku=new xc,Zr=new no,Jr=new L;class zH extends ge{constructor(t=new ae,n=new pw){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,n){const i=this.geometry,o=this.matrixWorld,s=t.params.Points.threshold,r=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),Zr.copy(i.boundingSphere),Zr.applyMatrix4(o),Zr.radius+=s,t.ray.intersectsSphere(Zr)===!1)return;Vd.copy(o).invert(),ku.copy(t.ray).applyMatrix4(Vd);const a=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=i.index,h=i.attributes.position;if(l!==null){const f=Math.max(0,r.start),d=Math.min(l.count,r.start+r.count);for(let p=f,g=d;p<g;p++){const m=l.getX(p);Jr.fromBufferAttribute(h,m),Xd(Jr,m,c,o,t,n,this)}}else{const f=Math.max(0,r.start),d=Math.min(h.count,r.start+r.count);for(let p=f,g=d;p<g;p++)Jr.fromBufferAttribute(h,p),Xd(Jr,p,c,o,t,n,this)}}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}}function Xd(e,t,n,i,o,s,r){const a=ku.distanceSqToPoint(e);if(a<n){const c=new L;ku.closestPointToPoint(e,c),c.applyMatrix4(i);const l=o.ray.origin.distanceTo(c);if(l<o.near||l>o.far)return;s.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:t,face:null,faceIndex:null,barycoord:null,object:r})}}class mw extends Re{constructor(t,n,i,o,s,r,a,c,l){super(t,n,i,o,s,r,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}}class Bh extends ae{constructor(t=1,n=32,i=0,o=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:n,thetaStart:i,thetaLength:o},n=Math.max(3,n);const s=[],r=[],a=[],c=[],l=new L,u=new yt;r.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let h=0,f=3;h<=n;h++,f+=3){const d=i+h/n*o;l.x=t*Math.cos(d),l.y=t*Math.sin(d),r.push(l.x,l.y,l.z),a.push(0,0,1),u.x=(r[f]/t+1)/2,u.y=(r[f+1]/t+1)/2,c.push(u.x,u.y)}for(let h=1;h<=n;h++)s.push(h,h+1,0);this.setIndex(s),this.setAttribute("position",new Yt(r,3)),this.setAttribute("normal",new Yt(a,3)),this.setAttribute("uv",new Yt(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Bh(t.radius,t.segments,t.thetaStart,t.thetaLength)}}class kh extends ae{constructor(t=1,n=1,i=1,o=32,s=1,r=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:n,height:i,radialSegments:o,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:c};const l=this;o=Math.floor(o),s=Math.floor(s);const u=[],h=[],f=[],d=[];let p=0;const g=[],m=i/2;let _=0;S(),r===!1&&(t>0&&x(!0),n>0&&x(!1)),this.setIndex(u),this.setAttribute("position",new Yt(h,3)),this.setAttribute("normal",new Yt(f,3)),this.setAttribute("uv",new Yt(d,2));function S(){const M=new L,b=new L;let w=0;const A=(n-t)/i;for(let I=0;I<=s;I++){const E=[],v=I/s,C=v*(n-t)+t;for(let F=0;F<=o;F++){const U=F/o,B=U*c+a,Y=Math.sin(B),W=Math.cos(B);b.x=C*Y,b.y=-v*i+m,b.z=C*W,h.push(b.x,b.y,b.z),M.set(Y,A,W).normalize(),f.push(M.x,M.y,M.z),d.push(U,1-v),E.push(p++)}g.push(E)}for(let I=0;I<o;I++)for(let E=0;E<s;E++){const v=g[E][I],C=g[E+1][I],F=g[E+1][I+1],U=g[E][I+1];(t>0||E!==0)&&(u.push(v,C,U),w+=3),(n>0||E!==s-1)&&(u.push(C,F,U),w+=3)}l.addGroup(_,w,0),_+=w}function x(M){const b=p,w=new yt,A=new L;let I=0;const E=M===!0?t:n,v=M===!0?1:-1;for(let F=1;F<=o;F++)h.push(0,m*v,0),f.push(0,v,0),d.push(.5,.5),p++;const C=p;for(let F=0;F<=o;F++){const B=F/o*c+a,Y=Math.cos(B),W=Math.sin(B);A.x=E*W,A.y=m*v,A.z=E*Y,h.push(A.x,A.y,A.z),f.push(0,v,0),w.x=Y*.5+.5,w.y=W*.5*v+.5,d.push(w.x,w.y),p++}for(let F=0;F<o;F++){const U=b+F,B=C+F;M===!0?u.push(B,B+1,U):u.push(B+1,B,U),I+=3}l.addGroup(_,I,M===!0?1:2),_+=I}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new kh(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class Ug extends kh{constructor(t=1,n=1,i=32,o=1,s=!1,r=0,a=Math.PI*2){super(0,t,n,i,o,s,r,a),this.type="ConeGeometry",this.parameters={radius:t,height:n,radialSegments:i,heightSegments:o,openEnded:s,thetaStart:r,thetaLength:a}}static fromJSON(t){return new Ug(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class Fg extends ae{constructor(t=.5,n=1,i=32,o=1,s=0,r=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:n,thetaSegments:i,phiSegments:o,thetaStart:s,thetaLength:r},i=Math.max(3,i),o=Math.max(1,o);const a=[],c=[],l=[],u=[];let h=t;const f=(n-t)/o,d=new L,p=new yt;for(let g=0;g<=o;g++){for(let m=0;m<=i;m++){const _=s+m/i*r;d.x=h*Math.cos(_),d.y=h*Math.sin(_),c.push(d.x,d.y,d.z),l.push(0,0,1),p.x=(d.x/n+1)/2,p.y=(d.y/n+1)/2,u.push(p.x,p.y)}h+=f}for(let g=0;g<o;g++){const m=g*(i+1);for(let _=0;_<i;_++){const S=_+m,x=S,M=S+i+1,b=S+i+2,w=S+1;a.push(x,M,w),a.push(M,b,w)}}this.setIndex(a),this.setAttribute("position",new Yt(c,3)),this.setAttribute("normal",new Yt(l,3)),this.setAttribute("uv",new Yt(u,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Fg(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}}class Bg extends ae{constructor(t=1,n=32,i=16,o=0,s=Math.PI*2,r=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:n,heightSegments:i,phiStart:o,phiLength:s,thetaStart:r,thetaLength:a},n=Math.max(3,Math.floor(n)),i=Math.max(2,Math.floor(i));const c=Math.min(r+a,Math.PI);let l=0;const u=[],h=new L,f=new L,d=[],p=[],g=[],m=[];for(let _=0;_<=i;_++){const S=[],x=_/i;let M=0;_===0&&r===0?M=.5/n:_===i&&c===Math.PI&&(M=-.5/n);for(let b=0;b<=n;b++){const w=b/n;h.x=-t*Math.cos(o+w*s)*Math.sin(r+x*a),h.y=t*Math.cos(r+x*a),h.z=t*Math.sin(o+w*s)*Math.sin(r+x*a),p.push(h.x,h.y,h.z),f.copy(h).normalize(),g.push(f.x,f.y,f.z),m.push(w+M,1-x),S.push(l++)}u.push(S)}for(let _=0;_<i;_++)for(let S=0;S<n;S++){const x=u[_][S+1],M=u[_][S],b=u[_+1][S],w=u[_+1][S+1];(_!==0||r>0)&&d.push(x,M,w),(_!==i-1||c<Math.PI)&&d.push(M,b,w)}this.setIndex(d),this.setAttribute("position",new Yt(p,3)),this.setAttribute("normal",new Yt(g,3)),this.setAttribute("uv",new Yt(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Bg(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}}class Yd extends jn{static get type(){return"MeshStandardMaterial"}constructor(t){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.color=new lt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new lt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Lh,this.normalScale=new yt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new An,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class Oe extends jn{static get type(){return"MeshLambertMaterial"}constructor(t){super(),this.isMeshLambertMaterial=!0,this.color=new lt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new lt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Lh,this.normalScale=new yt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new An,this.combine=Th,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}const $d={enabled:!1,files:{},add:function(e,t){this.enabled!==!1&&(this.files[e]=t)},get:function(e){if(this.enabled!==!1)return this.files[e]},remove:function(e){delete this.files[e]},clear:function(){this.files={}}};class gw{constructor(t,n,i){const o=this;let s=!1,r=0,a=0,c;const l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=n,this.onError=i,this.itemStart=function(u){a++,s===!1&&o.onStart!==void 0&&o.onStart(u,r,a),s=!0},this.itemEnd=function(u){r++,o.onProgress!==void 0&&o.onProgress(u,r,a),r===a&&(s=!1,o.onLoad!==void 0&&o.onLoad())},this.itemError=function(u){o.onError!==void 0&&o.onError(u)},this.resolveURL=function(u){return c?c(u):u},this.setURLModifier=function(u){return c=u,this},this.addHandler=function(u,h){return l.push(u,h),this},this.removeHandler=function(u){const h=l.indexOf(u);return h!==-1&&l.splice(h,2),this},this.getHandler=function(u){for(let h=0,f=l.length;h<f;h+=2){const d=l[h],p=l[h+1];if(d.global&&(d.lastIndex=0),d.test(u))return p}return null}}}const _w=new gw;class Hh{constructor(t){this.manager=t!==void 0?t:_w,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,n){const i=this;return new Promise(function(o,s){i.load(t,o,n,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}}Hh.DEFAULT_MATERIAL_NAME="__DEFAULT";class Mw extends Hh{constructor(t){super(t)}load(t,n,i,o){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);const s=this,r=$d.get(t);if(r!==void 0)return s.manager.itemStart(t),setTimeout(function(){n&&n(r),s.manager.itemEnd(t)},0),r;const a=ar("img");function c(){u(),$d.add(t,this),n&&n(this),s.manager.itemEnd(t)}function l(h){u(),o&&o(h),s.manager.itemError(t),s.manager.itemEnd(t)}function u(){a.removeEventListener("load",c,!1),a.removeEventListener("error",l,!1)}return a.addEventListener("load",c,!1),a.addEventListener("error",l,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),s.manager.itemStart(t),a.src=t,a}}class xw extends Hh{constructor(t){super(t)}load(t,n,i,o){const s=new Re,r=new Mw(this.manager);return r.setCrossOrigin(this.crossOrigin),r.setPath(this.path),r.load(t,function(a){s.image=a,s.needsUpdate=!0,n!==void 0&&n(s)},i,o),s}}class zh extends ge{constructor(t,n=1){super(),this.isLight=!0,this.type="Light",this.color=new lt(t),this.intensity=n}dispose(){}copy(t,n){return super.copy(t,n),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const n=super.toJSON(t);return n.object.color=this.color.getHex(),n.object.intensity=this.intensity,this.groundColor!==void 0&&(n.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(n.object.distance=this.distance),this.angle!==void 0&&(n.object.angle=this.angle),this.decay!==void 0&&(n.object.decay=this.decay),this.penumbra!==void 0&&(n.object.penumbra=this.penumbra),this.shadow!==void 0&&(n.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(n.object.target=this.target.uuid),n}}class Sw extends zh{constructor(t,n,i){super(t,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(ge.DEFAULT_UP),this.updateMatrix(),this.groundColor=new lt(n)}copy(t,n){return super.copy(t,n),this.groundColor.copy(t.groundColor),this}}const ml=new Zt,Kd=new L,qd=new L;class kg{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new yt(512,512),this.map=null,this.mapPass=null,this.matrix=new Zt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Oh,this._frameExtents=new yt(1,1),this._viewportCount=1,this._viewports=[new ne(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){const n=this.camera,i=this.matrix;Kd.setFromMatrixPosition(t.matrixWorld),n.position.copy(Kd),qd.setFromMatrixPosition(t.target.matrixWorld),n.lookAt(qd),n.updateMatrixWorld(),ml.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(ml),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(ml)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}const Zd=new Zt,Rs=new L,gl=new L;class vw extends kg{constructor(){super(new $e(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new yt(4,2),this._viewportCount=6,this._viewports=[new ne(2,1,1,1),new ne(0,1,1,1),new ne(3,1,1,1),new ne(1,1,1,1),new ne(3,0,1,1),new ne(1,0,1,1)],this._cubeDirections=[new L(1,0,0),new L(-1,0,0),new L(0,0,1),new L(0,0,-1),new L(0,1,0),new L(0,-1,0)],this._cubeUps=[new L(0,1,0),new L(0,1,0),new L(0,1,0),new L(0,1,0),new L(0,0,1),new L(0,0,-1)]}updateMatrices(t,n=0){const i=this.camera,o=this.matrix,s=t.distance||i.far;s!==i.far&&(i.far=s,i.updateProjectionMatrix()),Rs.setFromMatrixPosition(t.matrixWorld),i.position.copy(Rs),gl.copy(i.position),gl.add(this._cubeDirections[n]),i.up.copy(this._cubeUps[n]),i.lookAt(gl),i.updateMatrixWorld(),o.makeTranslation(-Rs.x,-Rs.y,-Rs.z),Zd.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Zd)}}class yw extends zh{constructor(t,n,i=0,o=2){super(t,n),this.isPointLight=!0,this.type="PointLight",this.distance=i,this.decay=o,this.shadow=new vw}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,n){return super.copy(t,n),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}}class Ew extends kg{constructor(){super(new Uh(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Tw extends zh{constructor(t,n){super(t,n),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(ge.DEFAULT_UP),this.updateMatrix(),this.target=new ge,this.shadow=new Ew}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}const Jd=new Zt;class GH{constructor(t,n,i=0,o=1/0){this.ray=new xc(t,n),this.near=i,this.far=o,this.camera=null,this.layers=new Nh,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,n){this.ray.set(t,n)}setFromCamera(t,n){n.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(n.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(n).sub(this.ray.origin).normalize(),this.camera=n):n.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,(n.near+n.far)/(n.near-n.far)).unproject(n),this.ray.direction.set(0,0,-1).transformDirection(n.matrixWorld),this.camera=n):console.error("THREE.Raycaster: Unsupported camera type: "+n.type)}setFromXRController(t){return Jd.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Jd),this}intersectObject(t,n=!0,i=[]){return Hu(t,this,i,n),i.sort(Qd),i}intersectObjects(t,n=!0,i=[]){for(let o=0,s=t.length;o<s;o++)Hu(t[o],this,i,n);return i.sort(Qd),i}}function Qd(e,t){return e.distance-t.distance}function Hu(e,t,n,i){let o=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(o=!1),o===!0&&i===!0){const s=e.children;for(let r=0,a=s.length;r<a;r++)Hu(s[r],t,n,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Eh}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Eh);const pe=200,jd=4,me=25,Pn=pe/me,ie=10,we=pe/ie,ww=1;function Aw(e,t,n=!1){if(!(!!n&&e>=3&&t>=3))return{minX:0,maxX:e*pe,minY:0,maxY:t*pe,hasBorder:!1};const o=ww*pe;return{minX:o,maxX:e*pe-o,minY:o,maxY:t*pe-o,hasBorder:!0}}function Gh(e){return Aw(e.spec.chunksX,e.spec.chunksY,!!e.spec.hasBorderPadding)}const bt=4,se=me/bt,bw=se*Math.SQRT2/2,Rw=.05,Cs=1e-6;function Cw(e,t,n,i){const o=i[0]-n[0],s=i[1]-n[1],r=o*o+s*s,a=r>0?Math.max(0,Math.min(1,((e-n[0])*o+(t-n[1])*s)/r)):0;return Math.hypot(n[0]+o*a-e,n[1]+s*a-t)}function Iw(e,t,n){let i=!1;for(let o=0,s=n.length-1;o<n.length;s=o++){const[r,a]=n[o],[c,l]=n[s];a>t!=l>t&&e<(c-r)*(t-a)/(l-a)+r&&(i=!i)}return i}function Pw(e,t,n){if(e.kind==="polygon"&&Iw(t,n,e.polygon))return 0;const i=e.kind==="band"?e.pts:e.polygon;if(i.length===1)return Math.hypot(i[0][0]-t,i[0][1]-n);let o=1/0;const s=e.kind==="band"?i.length-1:i.length;for(let r=0;r<s;r++)o=Math.min(o,Cw(t,n,i[r],i[(r+1)%i.length]));return o}class Lw{constructor(t,n){this.subCols=t,this.subRows=n}sources=new Map;range(t,n){const i=t.map(s=>s[0]),o=t.map(s=>s[1]);return{sx0:Math.max(0,Math.floor((Math.min(...i)-n)/se)),sx1:Math.min(this.subCols-1,Math.floor((Math.max(...i)+n)/se)),sy0:Math.max(0,Math.floor((Math.min(...o)-n)/se)),sy1:Math.min(this.subRows-1,Math.floor((Math.max(...o)+n)/se))}}add(t){const n=t.kind==="band"?t.pts:t.polygon;if(n.length===0)return;const i=(t.kind==="band"?t.halfWidth:t.margin)+bw,o=this.range(n,i);for(let s=o.sy0;s<=o.sy1;s++)for(let r=o.sx0;r<=o.sx1;r++)Pw(t,(r+.5)*se,(s+.5)*se)<=i&&this.mark(s*this.subCols+r,t.sourceId)}mark(t,n){const i=this.sources.get(t);i?i.includes(n)||i.push(n):this.sources.set(t,[n])}has(t,n){return t>=0&&n>=0&&t<this.subCols&&n<this.subRows&&this.sources.has(n*this.subCols+t)}}function Dw(e,t){return e.side!==t.side?e.side<t.side?-1:1:e.line!==t.line?e.line-t.line:e.t0-t.t0}function Nw(e){const t=(e.t0+e.t1)/2,n=Math.floor(t/me),i=e.side==="east";return{side:e.side,cellX:i?e.cell:n,cellY:i?n:e.cell,x:i?e.line:t,y:i?t:e.line,dropMeters:e.drop,grade:e.drop/me,sourceIds:[...e.sources].sort()}}function Ow(e){const t=[];for(const n of[...e].sort(Dw)){const i=t[t.length-1];i&&Uw(i,n)?Fw(i,n):t.push({...n,sources:[...n.sources]})}return t.map(Nw)}function Uw(e,t){return e.side===t.side&&e.line===t.line&&Math.abs(e.t1-t.t0)<1e-6}function Fw(e,t){e.t1=t.t1,e.drop=Math.max(e.drop,t.drop);for(const n of t.sources)e.sources.includes(n)||e.sources.push(n)}function Ro(e,t,n){return(e.z00*(1-t)+e.z10*t)*(1-n)+(e.z01*(1-t)+e.z11*t)*n}class Bw{constructor(t,n,i){if(this.cells=t,this.cols=n*Pn,this.cols<=0||t.length===0)throw new Error("buildTerrainSurface: invalid terrain grid");this.rows=Math.floor(t.length/this.cols),this.subCols=this.cols*bt,this.subRows=this.rows*bt,this.mask=new Lw(this.subCols,this.subRows);for(const o of i)this.mask.add(o);this.cliffRamps=Ow(this.collectRampPieces())}cols;rows;cliffRamps;subCols;subRows;mask;cellAt(t,n){return this.cells[Math.max(0,Math.min(this.rows-1,n))*this.cols+Math.max(0,Math.min(this.cols-1,t))]}isEastEdgeSlope(t,n){return this.cellAt(t,n).slopeEast&&(this.cellAt(t+1,n).slopeWest??!0)}isSouthEdgeSlope(t,n){return this.cellAt(t,n).slopeSouth&&(this.cellAt(t,n+1).slopeNorth??!0)}corners(t,n,i){const o=this.cellAt(t,n),s=i||this.isEastEdgeSlope(t,n),r=i||this.isSouthEdgeSlope(t,n),a=o.z;return{z00:a,z10:s?this.cellAt(t+1,n).z:a,z01:r?this.cellAt(t,n+1).z:a,z11:s&&r?this.cellAt(t+1,n+1).z:a,east:s,south:r}}locate(t,n){const i=Math.max(0,Math.min(this.cols-1e-6,t/me)),o=Math.max(0,Math.min(this.rows-1e-6,n/me)),s=Math.floor(i),r=Math.floor(o),a=Math.min(this.subCols-1,Math.floor(i*bt)),c=Math.min(this.subRows-1,Math.floor(o*bt));return{k:this.corners(s,r,this.mask.has(a,c)),u:i-s,v:o-r}}heightAt(t,n){const i=this.locate(t,n);return Ro(i.k,i.u,i.v)}evaluate(t,n){const{k:i,u:o,v:s}=this.locate(t,n),r=(i.z10-i.z00)/me,a=(i.z01-i.z00)/me;return{z:Ro(i,o,s),slopeRadians:Math.atan(Math.hypot(r,a)),isCliffEdge:!i.east||!i.south}}subQuadCorners(t,n){if(t<0||n<0||t>=this.subCols||n>=this.subRows){const u=t*se,h=n*se,f=u+se,d=h+se;return[this.heightAt(u,h),this.heightAt(f,h),this.heightAt(u,d),this.heightAt(f,d)]}const i=Math.floor(t/bt),o=Math.floor(n/bt),s=this.corners(i,o,this.mask.has(t,n)),r=(t-i*bt)/bt,a=(n-o*bt)/bt,c=r+1/bt,l=a+1/bt;return[Ro(s,r,a),Ro(s,c,a),Ro(s,r,l),Ro(s,c,l)]}meshHeightAt(t,n){const i=t/se,o=n/se,s=Math.floor(i),r=Math.floor(o),a=i-s,c=o-r;if(s<0||r<0||s>=this.subCols||r>=this.subRows){const F=s*se,U=r*se,B=F+se,Y=U+se,W=this.heightAt(F,U),K=this.heightAt(B,U),G=this.heightAt(F,Y),et=this.heightAt(B,Y);return c<=a?W+(K-W)*a+(et-K)*c:W+(G-W)*c+(et-G)*a}const l=Math.floor(s/bt),u=Math.floor(r/bt),h=this.cellAt(l,u),f=this.mask.has(s,r),d=f||this.isEastEdgeSlope(l,u),p=f||this.isSouthEdgeSlope(l,u),g=h.z,m=d?this.cellAt(l+1,u).z:g,_=p?this.cellAt(l,u+1).z:g,S=d&&p?this.cellAt(l+1,u+1).z:g,x=1/bt,M=(s-l*bt)*x,b=(r-u*bt)*x,w=M+x,A=b+x,I=g*(1-M)*(1-b)+m*M*(1-b)+_*(1-M)*b+S*M*b,E=g*(1-w)*(1-b)+m*w*(1-b)+_*(1-w)*b+S*w*b,v=g*(1-M)*(1-A)+m*M*(1-A)+_*(1-M)*A+S*M*A,C=g*(1-w)*(1-A)+m*w*(1-A)+_*(1-w)*A+S*w*A;return c<=a?I+(E-I)*a+(C-E)*c:I+(v-I)*c+(C-v)*a}isRamp(t,n){return this.mask.has(t,n)}isPlanarCell(t,n){for(let o=0;o<bt*bt;o++)if(this.mask.has(t*bt+o%bt,n*bt+Math.floor(o/bt)))return!1;const i=this.corners(t,n,!1);return Math.abs(i.z00+i.z11-i.z10-i.z01)<Cs}subQuadPlane(t,n){const[i,o,s,r]=this.subQuadCorners(t,n);if(Math.abs(i+r-o-s)>=Cs)return null;const a=(o-i)/se,c=(s-i)/se;return{c:i-a*t*se-c*n*se,gx:a,gy:c}}planeOver(t,n,i,o){const s=this.subQuadPlane(t,n);if(!s)return null;for(let r=n;r<=o;r++)for(let a=t;a<=i;a++){const c=this.subQuadPlane(a,r);if(!c||Math.abs(c.c-s.c)>=Cs||Math.abs(c.gx-s.gx)>=Cs||Math.abs(c.gy-s.gy)>=Cs)return null}return s}collectRampPieces(){const t=[];for(const[n,i]of this.mask.sources){const o=n%this.subCols,s=Math.floor(n/this.subCols),r=this.rampPiece("east",o,s,i),a=this.rampPiece("south",o,s,i);r&&t.push(r),a&&t.push(a)}return t}rampPiece(t,n,i,o){const s=Math.floor(n/bt),r=Math.floor(i/bt),a=this.cellAt(s,r),c=t==="east";if((c?n:i)%bt!==bt-1||(c?this.isEastEdgeSlope(s,r)||s+1>=this.cols:this.isSouthEdgeSlope(s,r)||r+1>=this.rows))return null;const u=Math.abs((c?this.cellAt(s+1,r):this.cellAt(s,r+1)).z-a.z);if(u<=Rw)return null;const h=c?i:n;return{side:t,line:((c?s:r)+1)*me,t0:h*se,t1:(h+1)*se,cell:c?s:r,drop:u,sources:o}}}function ka(e){return new Bw(e.cells,e.chunksX,e.corridors??[])}const zu=1e-8;function Ha(e){let t=0;for(let n=0;n<e.length;n++){const i=e[n],o=e[(n+1)%e.length];t+=i[0]*o[1]-o[0]*i[1]}return t}function tp(e,t,n,i){return i*((t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0]))}function kw(e,t,n,i){const o=[];for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length],c=tp(t,n,r,i),l=tp(t,n,a,i);if(c>=0&&o.push(r),c>=0!=l>=0){const u=c/(c-l);o.push([r[0]+(a[0]-r[0])*u,r[1]+(a[1]-r[1])*u])}}return o}function Hw(e,t){const n=Math.sign(Ha(t));let i=e;for(let o=0;o<t.length&&i.length>0;o++)i=kw(i,t[o],t[(o+1)%t.length],n);return i}function zw(e,t,n){const i=se,[o,s,r,a]=e.subQuadCorners(t,n),c=t*i,l=n*i,u=c+i,h=l+i;return[{poly:[[c,l],[u,l],[u,h]],z0:o,x0:c,y0:l,gx:(s-o)/i,gy:(a-s)/i},{poly:[[c,l],[u,h],[c,h]],z0:o,x0:c,y0:l,gx:(a-r)/i,gy:(r-o)/i}]}function _l(e,t){return e.z0+e.gx*(t[0]-e.x0)+e.gy*(t[1]-e.y0)}function Gw(e,t,n,i){const o=Hw(e,t.poly);if(!(o.length<3||Math.abs(Ha(o))<zu*2))for(let s=1;s+1<o.length;s++){const[r,a,c]=[o[0],o[s],o[s+1]];Math.abs(Ha([r,a,c]))<zu*2||i.push(r[0],_l(t,r)+n,r[1],a[0],_l(t,a)+n,a[1],c[0],_l(t,c)+n,c[1])}}function lr(e,t,n,i,o,s){const r=[t,n,i];if(Math.abs(Ha(r))<zu*2)return;const a=se,c=Math.floor(Math.min(t[0],n[0],i[0])/a),l=Math.floor(Math.max(t[0],n[0],i[0])/a),u=Math.floor(Math.min(t[1],n[1],i[1])/a),h=Math.floor(Math.max(t[1],n[1],i[1])/a),f=e.planeOver(c,u,l,h);if(f){for(const d of r)s.push(d[0],f.c+f.gx*d[0]+f.gy*d[1]+o,d[1]);return}for(let d=u;d<=h;d++)for(let p=c;p<=l;p++)for(const g of zw(e,p,d))Gw(r,g,o,s)}const Ge={R1_1L:3.5,R1_2L:6.5,R2_4L:13,R3_4L_MED:16,R4_6L_MED:22.5},ye={S1_STANDARD:2.5,S2_BOULEVARD:4.5,S3_COMMERCIAL:4.5,S4_ARCADE:3.5,S5_WATERFRONT:3},za={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:4,R4_6L_MED:6};function ti(e){return Ge[e]*.5}const Ww=2,Vw=4*Math.PI/180,ep=8,np=257,Xw=7,Yw=5*Math.PI/180,ip=2;function Ln(e,t){return Math.hypot(t[0]-e[0],t[1]-e[1])}function Ga(e,t,n){return[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n]}function Ji(e,t,n,i){const o=1-i;return[o*o*e[0]+2*o*i*t[0]+i*i*n[0],o*o*e[1]+2*o*i*t[1]+i*i*n[1]]}function op(e,t,n,i){const o=2*(1-i)*(t[0]-e[0])+2*i*(n[0]-t[0]),s=2*(1-i)*(t[1]-e[1])+2*i*(n[1]-t[1]);return Math.atan2(s,o)}function Hg(e,t){const n=Math.abs(e-t)%(Math.PI*2);return n>Math.PI?Math.PI*2-n:n}function sp(e,t){const n=Ln(e,t);return n<1e-9?null:[-(t[1]-e[1])/n,(t[0]-e[0])/n]}function Wh(e,t,n){let i=Array.from({length:ep+1},(o,s)=>s/ep);for(let o=0;o<8&&i.length<np;o++){const s=[i[0]];let r=!1;for(let a=1;a<i.length;a++){const c=i[a-1],l=i[a],u=Ln(Ji(e,t,n,c),Ji(e,t,n,l))>Ww,h=Hg(op(e,t,n,c),op(e,t,n,l))>Vw;(u||h)&&s.length+(i.length-a)<np&&(s.push((c+l)/2),r=!0),s.push(l)}if(i=s,!r)break}return i}function rp(e,t){return[(e[0]+t[0])*.5,(e[1]+t[1])*.5]}function $w(e,t,n){const i=[e];for(let o=0;o<t.length;o++){const s=[t[o][0],t[o][1]],r=o===0?e:rp([t[o-1][0],t[o-1][1]],s),a=o===t.length-1?n:rp(s,[t[o+1][0],t[o+1][1]]),c=Wh(r,s,a).map(l=>Ji(r,s,a,l));for(let l=1;l<c.length;l++)i.push(c[l])}return i[0]=e,i[i.length-1]=n,i}function vc(e,t,n){const i=[t.x,t.y],o=[n.x,n.y];if(e.geometryType==="spline"&&e.controlPoints.length===1){const r=[e.controlPoints[0][0],e.controlPoints[0][1]],a=Wh(i,r,o).map(c=>Ji(i,r,o,c));return a[0]=i,a[a.length-1]=o,a}if(e.geometryType==="spline"&&e.controlPoints.length>=2)return $w(i,e.controlPoints,o);const s=[i,...e.controlPoints.map(r=>[r[0],r[1]]),o];return s.length<=2?s:zg(s,Math.max(Xw,ti(e.roadProfile)+1))}function je(e){let t=0;for(let n=1;n<e.length;n++)t+=Ln(e[n-1],e[n]);return t}function hn(e,t){if(e.length===0)return{point:[0,0],tangent:[1,0]};if(e.length===1)return{point:[e[0][0],e[0][1]],tangent:[1,0]};let n=Math.max(0,t),i=[1,0];for(let s=1;s<e.length;s++){const r=Ln(e[s-1],e[s]);if(!(r<1e-9)){if(i=[(e[s][0]-e[s-1][0])/r,(e[s][1]-e[s-1][1])/r],n<=r)return{point:Ga(e[s-1],e[s],n/r),tangent:i};n-=r}}const o=e[e.length-1];return{point:[o[0],o[1]],tangent:i}}function is(e,t,n){const i=je(e);let o=Math.max(0,t),s=Math.max(0,n);if(o+s>i*.98){const c=i*.98/(o+s||1);o*=c,s*=c}const r=[hn(e,o).point];let a=0;for(let c=1;c<e.length-1;c++)a+=Ln(e[c-1],e[c]),a>o+1e-6&&a<i-s-1e-6&&r.push([e[c][0],e[c][1]]);return r.push(hn(e,i-s).point),r}function Dn(e,t){const n=e.length,i=[];for(let o=0;o<n;o++){const s=o>0?sp(e[o-1],e[o]):null,r=o<n-1?sp(e[o],e[o+1]):null,a=s??r??[0,0],c=r??s??[0,0];let l=a[0]+c[0],u=a[1]+c[1];const h=Math.hypot(l,u)||1;l/=h,u/=h;const f=Math.min(ip,1/Math.max(1/ip,l*a[0]+u*a[1]));i.push([e[o][0]+l*t*f,e[o][1]+u*t*f])}return i}function zg(e,t){const n=e.filter((s,r)=>r===0||Ln(e[r-1],s)>1e-6);if(n.length<=2)return n.map(s=>[s[0],s[1]]);const i=[[n[0][0],n[0][1]]];for(let s=1;s<n.length-1;s++){const r=n[s],a=n[s-1],c=n[s+1],l=Ln(r,a),u=Ln(r,c),h=Hg(Math.atan2(r[1]-a[1],r[0]-a[0]),Math.atan2(c[1]-r[1],c[0]-r[0]));if(h<.001){i.push([r[0],r[1]]);continue}const f=Math.min(t,l/2,u/2),d=Ga(r,a,f/l),p=Ga(r,c,f/u),g=Math.max(2,Math.ceil(h/Yw));for(let m=0;m<=g;m++)i.push(Ji(d,r,p,m/g))}const o=n[n.length-1];return i.push([o[0],o[1]]),i.filter((s,r)=>r===0||Ln(i[r-1],s)>1e-6)}function Kw(e,t){if(e.length<2)return e.map(i=>[i[0],i[1]]);const n=[[e[0][0],e[0][1]]];for(let i=1;i<e.length;i++){const o=Math.max(1,Math.ceil(Ln(e[i-1],e[i])/t));for(let s=1;s<=o;s++)n.push(Ga(e[i-1],e[i],s/o))}return n}function qw(e,t,n,i){const o=t[0]*i[1]-t[1]*i[0];if(Math.abs(o)<1e-6)return null;const s=n[0]-e[0],r=n[1]-e[1];return{s:(s*i[1]-r*i[0])/o,r:(s*t[1]-r*t[0])/o}}const Zw={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3},Jw=.65,Qw=new Set(["R3_4L_MED","R4_6L_MED"]);function Gg(e){return Math.max(1.2,ti(e)-.35)}function Vh(e){const t=Gg(e);if(e==="R1_1L")return[t,-t];const n=Qw.has(e)?Jw:0,i=Zw[e];return i===2?[t,ti(e)*.5,n]:Array.from({length:i+1},(o,s)=>t-(t-n)*s/i)}function jw(e){const t=Vh(e);return t.slice(0,-1).map((n,i)=>(n+t[i+1])/2)}function tA(e){return e==="R1_1L"?[]:Vh(e).slice(1,-1)}const hi=.17,eA=2.4,ap=.48,cp=1.05,nA=.45,lp=2.6,iA=.25;function oA(e){if(e.kind==="stop_line")return[up(e,nA,e.width??4,0)];const t=e.kind==="scramble_crosswalk",n=t?lp:eA,i=t?lp/2+iA+ap/2:-1,o=Math.max(3,Math.floor((e.width??6)/cp)),s=[];for(let r=0;r<o;r++){const a=(r-(o-1)/2)*cp;Math.abs(a)>=i&&s.push(up(e,n,ap,a))}return s}function up(e,t,n,i){const o=Math.cos(e.angle),s=Math.sin(e.angle);return[[-t/2,i-n/2],[t/2,i-n/2],[t/2,i+n/2],[-t/2,i+n/2]].map(([a,c])=>[e.x+a*o-c*s,e.y+a*s+c*o])}function sA(e,t,n,i,o,s){const r=o(e)+hi,a=o(t)+hi,c=o(n)+hi,l=o(i)+hi,u=o([(e[0]+n[0])*.5,(e[1]+n[1])*.5])+hi,h=Math.min((r+c)*.5,(a+l)*.5);let f=Math.max(0,u-h);const d=[[e,t,r,a],[t,n,a,c],[n,i,c,l],[i,e,l,r]];for(const[S,x,M,b]of d){const w=o([(S[0]+x[0])*.5,(S[1]+x[1])*.5])+hi;f=Math.max(f,w-(M+b)*.5)}const p=r+f,g=a+f,m=c+f,_=l+f;s.push(e[0],p,e[1],t[0],g,t[1],n[0],m,n[1],e[0],p,e[1],n[0],m,n[1],i[0],_,i[1])}function rA(e,t,n,i){for(const o of e)for(const[s,r,a,c]of oA(o)){if(i){sA(s,r,a,c,i,t);continue}const l=o.z+hi;t.push(s[0],l,s[1],r[0],l,r[1],a[0],l,a[1],s[0],l,s[1],a[0],l,a[1],c[0],l,c[1])}}const Wg=4869200,aA=10263188,cA=7027250,lA=5988456,uA=2829876,hA=11054515,fA=4156213,dA=.1,hp=.05,fp=1,Aa=3,Vg=.4,pA=Aa*3+Vg*2,mA=2,ur=5,gA=[5,17],_A=[30,50],Qr=.75,Hs=2.5,MA=.2,os=12,xA=.82,SA=.75,dp=.25,pp=6,mp=30,vA=30,Gu=.45,yA=.2,Ml=.14,gp=.36,_p=12,Wu=.45,EA=.12,TA=.15,wA=.35,AA=.15,bA=2,Xg=new Set(["R3_4L_MED","R4_6L_MED"]),RA={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3};function Qi(e){const t=n=>{const i=n/255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4};return[t(e>>16&255),t(e>>8&255),t(e&255)]}function Sn(e,t,n,i){return[[e,t],[n,t],[n,i],[e,i]]}const zs=80,Wa=240;function Yg(e,t){const n=[];for(let i=0;i+1<e.length;i++)n.push([e[i],e[i+1],t[i+1]],[e[i],t[i+1],t[i]]);return n}const xl=Sn(32.5,0,47.5,Wa),CA=[{char:"れ",polys:[xl,Sn(0,50,32.5,80),[[0,180],[32.5,104],[32.5,141],[0,217]],[[47.5,65],[57.5,40],[57.5,80],[47.5,104]],Sn(57.5,40,72.5,200),[[57.5,200],[80,200],[80,230],[57.5,240]]]},{char:"ま",polys:[xl,Sn(0,35,zs,65),Sn(0,90,zs,120),...Yg([[32.5,151.5],[18,155],[5.8,166],[0,181],[0,208],[5.8,222.6],[18,235],[27.8,238.6],[32.5,Wa]],[[32.5,166],[25.3,166.3],[16.8,178],[14.4,192],[15.6,212.7],[20,220],[25.3,224],[30,225],[32.5,225]]),[[47.5,151.5],[54.6,154.8],[61.9,158.4],[80,200.4],[80,237.4],[47.5,166]]]},{char:"止",polys:[xl,Sn(47.5,60,zs,90),Sn(9,80,24,210),Sn(0,210,zs,Wa)]}];function $g(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t<0?[...e].reverse():e}function IA(){const e=fp/zs,t=Aa/Wa;return CA.map((n,i)=>{const o=i*(Aa+Vg)+Aa;return{char:n.char,polys:n.polys.map(s=>$g(s.map(([r,a])=>[-fp/2+r*e,o-a*t])))}})}const hr=.075,Mp=.225;function Kg(e){const t=ur-e;return[Sn(-hr,0,hr,t),[[-Mp,t],[Mp,t],[0,ur]]]}function xp(){const e=-hr-.2;return[...Kg(2.2),Sn(e,.9,-hr,1.65),[[e,.15],[e,2.35],[e-.35,1.25]]]}function PA(){const e=hr,t=-.28;return[Sn(-e,0,e,3.44),[[t,ur-2.2],[t,ur],[e-.75,3.85]],...Yg([[t,4.18],[-.08,4.1],[.04,3.95],[e,3.75],[e,3.44]],[[t,3.6],[-.2,3.59],[-.13,3.53],[-.09,3.47],[-e,3.44]])]}function Sp(e){return e.map(t=>t.map(([n,i])=>[-n,i]))}function LA(e){let t;return e==="straight"?t=Kg(2.5):e==="straight_left"?t=xp():e==="straight_right"?t=Sp(xp()):t=Sp(PA()),t.map($g)}function DA(){const e=[[0,-Hs],[Qr,0],[0,Hs],[-Qr,0]],t=Qr*Hs/Math.hypot(Qr,Hs),n=1-MA/t,i=e.map(([o,s])=>[o*n,s*n]);return e.map((o,s)=>{const r=(s+1)%4;return[o,e[r],i[r],i[s]]})}function NA(){const e=[],t=Wu,n=t*2;for(let i=.3;i+.3+n<=os;i+=1.2)e.push([[-t,-i],[-t,-(i+.3)],[t,-(i+.3+n)],[t,-(i+n)]]);return e}function Xh(e){let t=2166136261;for(let i=0;i<e.length;i++)t=Math.imul(t^e.charCodeAt(i),16777619);let n=t>>>0;return()=>{n=n+1831565813|0;let i=Math.imul(n^n>>>15,1|n);return i=i+Math.imul(i^i>>>7,61|i)^i,((i^i>>>14)>>>0)/4294967296}}function OA(e,t){const n=t===1?1:-1;return e.profile!=="R1_1L"||e.onewayDirection!=="backward"===(n===1)?n:null}function UA(e,t){return jw(e).map(n=>-t*n)}function FA(e){return e>=3?["straight_left",...Array(e-2).fill("straight"),"right"]:["straight_left","straight_right"]}function Va(e,t,n,i,o,s,r=!1){if(i>e.input.length/2)return;const a=(r?e.sCross:e.sStop)-e.dir*n;e.plan.shapes.push({kind:t,s:a,offset:o,dir:e.dir,polys:s})}function BA(e){if(!(e.input.profile==="R1_1L"||e.input.profile==="R1_2L")||!e.end.isJunction||e.end.signalized)return;const n=IA().flatMap(o=>o.polys),i=mA+pA;for(const o of e.lanes)Va(e,"stop_text",i,e.end.stopLineFromMouth+i,o,n)}function kA(e){const t=RA[e.input.profile];if(!e.end.signalized||t<2)return;const n=FA(t);e.lanes.forEach((i,o)=>{for(const s of gA){const r=s+ur;Va(e,`arrow_${n[o]}`,r,e.end.stopLineFromMouth+r,i,LA(n[o]))}})}function HA(e){for(const t of e.lanes)for(const n of _A)Va(e,"diamond",n,e.end.crosswalkFromMouth+n+Hs,t,DA(),!0);Xg.has(e.input.profile)&&Va(e,"median_zebra",0,e.end.stopLineFromMouth+os,0,NA())}function zA(e){if(e.end.stopLineFromMouth+os>e.input.length/2)return;const t=Qi(Wg),n=ba(t,xA),i=e.sStop-e.dir*os,[o,s]=e.dir===1?[t,n]:[n,t];for(const r of e.lanes)for(const a of[-1,1]){const c=r+a*SA;e.plan.strips.push({kind:"grime",s0:Math.min(i,e.sStop),s1:Math.max(i,e.sStop),o0:c-dp,o1:c+dp,color0:o,color1:s})}}function vp(e,t,n){const i=e.ends[t],o=OA(e,t);if(!i.hasStopLine||o===null)return;const s=t===0,r={input:e,end:i,dir:o,sStop:s?i.stopLineFromMouth:e.length-i.stopLineFromMouth,sCross:s?i.crosswalkFromMouth:e.length-i.crosswalkFromMouth,lanes:UA(e.profile,o),plan:n};BA(r),kA(r),HA(r),zA(r)}function yp(e,t){return e.hasStopLine?e.stopLineFromMouth+(t?os:0):0}function GA(e,t){if(e.profile!=="R4_6L_MED")return;const[n,i]=Vh(e.profile),o=Qi(cA),[s,r]=e.ends;for(const a of[1,-1]){const c=yp(s,a===-1),l=e.length-yp(r,a===1);l-c<1||t.strips.push({kind:"bus_lane",s0:c,s1:l,o0:-a*n,o1:-a*i,color0:o,color1:o})}}function WA(e,t){const n=ti(e.profile),i=yA+Gu,o=[1,-1].map(c=>({side:c,width:e.sidewalkWidths[c===1?0:1]})).filter(c=>c.width>=i*2);if(o.length===0)return;const s=e.length-pp,r=Xh(`manhole:${e.edgeId}`);let a=pp+r()*mp;for(;a<=s;){const{side:c,width:l}=o[Math.floor(r()*o.length)%o.length],u=i+r()*(l-i*2);t.manholes.push({s:a,offset:c*(n+u)}),a+=mp+r()*vA}}function Ep(e){return e.hasStopLine?e.stopLineFromMouth+os:bA}function VA(e,t){if(!Xg.has(e.profile)||e.medianStyle!=="planted_trees")return;const n=Ep(e.ends[0]),i=e.length-Ep(e.ends[1]);i-n>=2&&(t.planter={s0:n,s1:i,seed:Math.floor(Xh(`planter:${e.edgeId}`)()*1e9)})}function XA(e){const t={shapes:[],strips:[],manholes:[],planter:null};return e.ground&&(vp(e,0,t),vp(e,1,t),GA(e,t),WA(e,t),VA(e,t)),t}function ss(e,t){const n=hn(e,t);return{p:n.point,t:n.tangent,n:[-n.tangent[1],n.tangent[0]]}}function Yi(e,t){return[e.p[0]+e.n[0]*t,e.p[1]+e.n[1]*t]}function qg(e,t,n,i,o,s){if(e.drape){lr(e.drape,n,i,o,s,t);return}for(const r of[n,i,o])t.push(r[0],e.surfaceAt(r)+s,r[1])}function qs(e,t,n,i,o,s,r,a=dA){const c=e.out.tintVertices,l=c.length;qg(e,c,t,n,i,a);const u=(n[1]-i[1])*(t[0]-i[0])+(i[0]-n[0])*(t[1]-i[1]);for(let h=l;h<c.length;h+=3){let f=.3333333333333333,d=1/3;Math.abs(u)>1e-12&&(f=((n[1]-i[1])*(c[h]-i[0])+(i[0]-n[0])*(c[h+2]-i[1]))/u,d=((i[1]-t[1])*(c[h]-i[0])+(t[0]-i[0])*(c[h+2]-i[1]))/u);const p=1-f-d;for(let g=0;g<3;g++)e.out.tintColors.push(o[g]*f+s[g]*d+r[g]*p)}}function YA(e,t,n){const i=ss(t,n.s),o=Yi(i,n.offset),s=[i.t[0]*n.dir,i.t[1]*n.dir],r=[-s[1],s[0]];for(const a of n.polys){const c=a.map(([l,u])=>[o[0]+r[0]*l+s[0]*u,o[1]+r[1]*l+s[1]*u]);for(let l=1;l+1<c.length;l++)qg(e,e.out.white,c[0],c[l],c[l+1],hi)}}function Zg(e,t,n){const i=Math.max(1,Math.ceil((t-e)/n));return Array.from({length:i+1},(o,s)=>e+(t-e)*s/i)}function $A(e,t,n){const i=Zg(n.s0,n.s1,2),o=s=>{const r=n.s1>n.s0?(s-n.s0)/(n.s1-n.s0):0;return[0,1,2].map(a=>n.color0[a]+(n.color1[a]-n.color0[a])*r)};for(let s=0;s+1<i.length;s++){const r=ss(t,i[s]),a=ss(t,i[s+1]),c=o(i[s]),l=o(i[s+1]),u=Yi(r,n.o0),h=Yi(r,n.o1),f=Yi(a,n.o0),d=Yi(a,n.o1);qs(e,u,h,f,c,c,l),qs(e,h,d,f,c,l,l)}}function KA(e,t,n){const i=Yi(ss(t,n.s),n.offset),o=Qi(lA),s=Qi(uA),r=(a,c)=>{const l=a/_p*Math.PI*2;return[i[0]+Math.cos(l)*c,i[1]+Math.sin(l)*c]};for(let a=0;a<_p;a++){const c=r(a,Gu),l=r(a+1,Gu),u=r(a,gp),h=r(a+1,gp);qs(e,c,l,h,o,o,o,Ml),qs(e,c,h,u,o,o,o,Ml),qs(e,i,u,h,s,s,s,Ml)}}function Is(e,t,n){for(const i of[0,1,2,0,2,3])e.planterVertices.push(t[i][0],t[i][1],t[i][2]),e.planterColors.push(n[0],n[1],n[2])}function ba(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function qA(e,t,n){const i=Xh(`shrub:${n.seed}`),o=Qi(hA),s=Qi(fA),r=Zg(n.s0,n.s1,1),a=Wu-EA;for(let c=0;c+1<r.length;c++){const l=ss(t,r[c]),u=ss(t,r[c+1]),h=e.surfaceAt(l.p)+hp,f=e.surfaceAt(u.p)+hp,d=(x,M,b)=>{const w=Yi(x,M);return[w[0],b,w[1]]},p=TA;for(const x of[-1,1]){const M=x*Wu,b=x*a;Is(e.out,[d(l,M,h+p),d(u,M,f+p),d(u,b,f+p),d(l,b,h+p)],o),Is(e.out,[d(l,M,h),d(u,M,f),d(u,M,f+p),d(l,M,h+p)],ba(o,.8))}const g=wA+i()*AA,m=.85+i()*.3,_=ba(s,m),S=ba(s,m*.7);Is(e.out,[d(l,-a,h+g),d(u,-a,f+g),d(u,a,f+g),d(l,a,h+g)],_);for(const x of[-a,a])Is(e.out,[d(l,x,h+p),d(u,x,f+p),d(u,x,f+g),d(l,x,h+g)],S);for(const[x,M]of[[l,h],[u,f]])Is(e.out,[d(x,-a,M+p),d(x,a,M+p),d(x,a,M+g),d(x,-a,M+g)],S)}}function ZA(e,t,n,i,o={white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]}){const s={surfaceAt:n,drape:i,out:o};for(const r of e.shapes)YA(s,t,r);for(const r of e.strips)$A(s,t,r);for(const r of e.manholes)KA(s,t,r);return e.planter&&qA(s,t,e.planter),o}const JA=.65,Tp=2.4,QA=3.4,wp=6.5,jA=9.5,tb=1.5,eb=[1,.35],Zs=.38;function Fi(e,t,n){let i=Math.imul(e|0,668265261)^Math.imul(t|0,374761393)^Math.imul(n|0,2654435761);return i=Math.imul(i^i>>>16,2246822507),i=Math.imul(i^i>>>13,3266489909),((i^i>>>16)>>>0)/4294967296}function nb(e,t){const n=Math.round(e.cx),i=Math.round(e.cy);if(Fi(n,i,e.seed+101)>=JA)return;const o=Math.max(0,e.size/2-tb),s=Fi(n,i,e.seed+103)*2-1,r=Fi(n,i,e.seed+107)*2-1,a=eb.find(h=>e.isClear(e.cx+s*o*h,e.cy+r*o*h));if(a===void 0)return;const c=e.cx+s*o*a,l=e.cy+r*o*a,u=Fi(n,i,e.seed+109);t.push({x:c,y:l,z:e.groundAt(c,l),canopyRadius:Tp+(QA-Tp)*u,height:wp+(jA-wp)*(.5*u+.5*Fi(n,i,e.seed+113)),rotationRad:Fi(n,i,e.seed+127)*Math.PI*2,tint:Fi(n,i,e.seed+131)})}function ib(e){const t=(e-.35)/.7;return Math.sqrt(Math.max(.08,1-t*t))}const Ap=5,bp=.5,ob=2,sb=35,rb=.45,yc=Math.PI/180,Vu=60*yc,ab=.5*yc,cb=30*yc,Ec=20*yc,lb=40,ub=10,hb=2,fb=.85,Rp=10,db=8,pb="_wp_",Js=Math.PI*2;function Xa(e){return(e%Js+Js)%Js}function Jg(e,t){const n=Xa(e-t);return n>Math.PI?Js-n:n}function Tc(e,t){return Xa(t-e)||Js}function Qg(e,t){return Math.hypot(t[0]-e[0],t[1]-e[1])}function jg(e){return e.includes(pb)}function Yh(e,t){const n=e.lines.get(t.edge.id)??[];return t.end==="from"?n:[...n].reverse()}function t_(e){const t=hn(e,Math.min(.5,je(e)/2));return Math.atan2(t.tangent[1],t.tangent[0])}function e_(e){const t=ye[e.edge.sidewalkLeft],n=ye[e.edge.sidewalkRight];return e.end==="from"?{plus:t,minus:n}:{plus:n,minus:t}}function Cp(e){const t=e_(e);return ti(e.edge.roadProfile)+Math.max(t.plus,t.minus)}function n_(e,t){return(e.incident.get(t)??[]).map(n=>({...n,angle:t_(Yh(e,n))})).sort((n,i)=>n.angle-i.angle)}function mb(e,t){const n={nodeMap:new Map(e.map(i=>[i.id,i])),lines:new Map,incident:new Map,valid:[],bent:new Set,warnings:[]};for(const i of t){const o=n.nodeMap.get(i.from),s=n.nodeMap.get(i.to);if(!o||!s)continue;if(i.from===i.to){n.warnings.push({code:"SELF_LOOP_EDGE",edgeId:i.id,x:o.x,y:o.y});continue}const r=vc(i,o,s);if(!(je(r)<.5)){n.lines.set(i.id,r),n.valid.push(i);for(const a of[{id:i.from,end:"from"},{id:i.to,end:"to"}]){const c=n.incident.get(a.id)??[];c.push({edge:i,end:a.end}),n.incident.set(a.id,c)}}}return n}function gb(e,t){const n=n_(e,t.id);if(n.length<2)return;n.some((o,s)=>Tc(o.angle,n[(s+1)%n.length].angle)<cb)&&e.warnings.push({code:"ACUTE_INTERSECTION",nodeId:t.id,x:t.x,y:t.y})}function Ip(e,t){return t.some(n=>n!==e&&Jg(n.angle,e.angle)>=Math.PI-Ec)}function _b(e,t,n){const i=za[e.edge.roadProfile],o=za[t.edge.roadProfile];if(i!==o)return i<o;const s=Ge[e.edge.roadProfile],r=Ge[t.edge.roadProfile];if(s!==r)return s<r;const a=Ip(e,n),c=Ip(t,n);return a!==c?!a:e.edge.id>t.edge.id}function Mb(e,t,n){const i=e.angle+n*(Math.PI/2);if(Jg(i,t.angle)>=Vu)return i;const o=n>0?Xa(t.angle-e.angle):Xa(e.angle-t.angle);return o/2<Vu?null:e.angle+n*(o/2)}function xb(e,t,n){const i=e.length,o=e[t],s=e[(t+1)%i],r=Tc(o.angle,s.angle);if(r>=Vu-ab)return null;const a=_b(o,s,e),c=a?o:s,l=`${c.edge.id}|${c.end}`;if(n.has(l))return null;n.add(l);const u=a?-1:1,h=e[(e.indexOf(c)+u+i)%i],f=a?s:o,d=Mb(f,h,u);return d===null?null:{bendee:c,partner:f,target:d,gap:r}}function Sb(e,t){for(let n=0;n<e.length;n++){const i=xb(e,n,t);if(i)return i}return null}function vb(e,t,n){const i=je(t);if(i<lb)return null;const o=Cp(n.partner),s=Math.min(o+ub,.35*i),r=Math.max(Math.sin(n.gap),.001),a=(o+Cp(n.bendee)+hb)/r,c=Math.min(Math.max(s/r,a,1.5*s),fb*i),l=[e[0]+Math.cos(n.target)*s,e[1]+Math.sin(n.target)*s],u=is(t,c,0);return zg([e,l,...u],Math.max(7,ti(n.bendee.edge.roadProfile)+1))}function yb(e,t){const n=e.incident.get(t.id)?.length??0;if(n<3||jg(t.id))return;const i=new Set;for(let o=0;o<n;o++){const s=Sb(n_(e,t.id),i);if(!s)return;const r=vb([t.x,t.y],Yh(e,s.bendee),s);r&&(e.lines.set(s.bendee.edge.id,s.bendee.end==="from"?r:[...r].reverse()),e.bent.add(`${t.id}|${s.bendee.edge.id}|${s.bendee.end}`),e.warnings.push({code:"SHALLOW_ARM_BENT",nodeId:t.id,edgeId:s.bendee.edge.id,x:t.x,y:t.y}))}}function Eb(e,t){return(e.incident.get(t.id)??[]).map(n=>{const i=Yh(e,n),o=e_(n),s=t_(i);return{edgeId:n.edge.id,end:n.end,angle:s,trim:0,mouth:[t.x,t.y],dir:[Math.cos(s),Math.sin(s)],halfWidth:ti(n.edge.roadProfile),sidewalkPlus:o.plus,sidewalkMinus:o.minus,bent:e.bent.has(`${t.id}|${n.edge.id}|${n.end}`),outward:i}}).sort((n,i)=>n.angle-i.angle)}function Tb(e,t,n){return t===1?"dead_end":n==="none"?"none":t===2?jg(e)?"waypoint":"pedestrian_crossing":"junction"}function wb(e,t){const n=Tc(e.angle,t.angle);if(n>=Math.PI-1e-6)return[0,0];const i=Math.sin(n),o=Math.cos(n),s=e.halfWidth,r=t.halfWidth,a=s+e.sidewalkPlus,c=r+t.sidewalkMinus;return[Math.max((r+s*o)/i+Ap,(c+a*o)/i+bp),Math.max((s+r*o)/i+Ap,(a+c*o)/i+bp)]}function Ab(e,t=!1){const n=e.length;if(n<2)return;const i=e.map(()=>t?0:ob);for(let o=0;o<n;o++){const s=(o+1)%n,[r,a]=wb(e[o],e[s]);i[o]=Math.max(i[o],r),i[s]=Math.max(i[s],a)}e.forEach((o,s)=>{o.trim=Math.min(i[s],sb,rb*je(o.outward));const r=hn(o.outward,o.trim);o.mouth=r.point,o.dir=r.tangent})}function Ps(e,t){return[e.mouth[0]-e.dir[1]*t,e.mouth[1]+e.dir[0]*t]}function Pp(e,t,n){const i=[];for(let o=0;o<=Rp;o++){const s=o/Rp;i.push(t?Ji(e,t,n,s):[e[0]+(n[0]-e[0])*s,e[1]+(n[1]-e[1])*s])}return i}function Lp(e,t,n,i,o){const s=qw(t,n,i,o);if(!s||s.s>1e-6||s.r>1e-6)return null;const r=[t[0]+n[0]*s.s,t[1]+n[1]*s.s];return e.reflex&&Qg(r,e.center)>e.reach?null:r}function bb(e,t){const{arms:n}=e;if(n.length<2)return;const i=[];n.forEach((o,s)=>{const r=n[(s+1)%n.length],a={center:t,reflex:Tc(o.angle,r.angle)>=Math.PI-1e-6,reach:Math.max(o.trim,r.trim)+2*Math.max(o.halfWidth,r.halfWidth)},c=Ps(o,o.halfWidth),l=Ps(r,-r.halfWidth),u=Pp(c,Lp(a,c,o.dir,l,r.dir),l),h=Ps(o,o.halfWidth+o.sidewalkPlus),f=Ps(r,-(r.halfWidth+r.sidewalkMinus)),d={...a,reach:a.reach+db},p=Pp(h,Lp(d,h,o.dir,f,r.dir),f);i.push(Ps(o,-o.halfWidth),...u.slice(0,-1)),e.sidewalkCorners.push({inner:u,outer:p})}),e.carriageway=i.filter((o,s)=>Qg(o,i[(s+i.length-1)%i.length])>1e-6)}function wc(e,t){const n=mb(e,t);for(const r of e)gb(n,r),yb(n,r);const i=new Map,o=new Map;for(const r of e){const a=Eb(n,r);if(a.length===0)continue;Ab(a,r.override==="none");for(const l of a)o.set(`${l.edgeId}|${l.end}`,l.trim);const c={nodeId:r.id,kind:Tb(r.id,a.length,r.override),arms:a,carriageway:[],sidewalkCorners:[]};bb(c,[r.x,r.y]),i.set(r.id,c)}const s=new Map;for(const r of n.valid){const a=n.lines.get(r.id)??[],c=o.get(`${r.id}|from`)??0,l=o.get(`${r.id}|to`)??0;s.set(r.id,{edgeId:r.id,centerline:a,trimStart:c,trimEnd:l,base:is(a,c,l)})}return{nodes:i,edges:s,warnings:n.warnings}}const Dp=new WeakMap;function fs(e,t){const n=Dp.get(t);if(n&&n.nodes===e)return n.layout;const i=wc(e,t);return Dp.set(t,{nodes:e,layout:i}),i}const Np=1;function i_(e,t,n=wc(e,t)){const i=new Map(t.map(s=>[s.id,s])),o=[];for(const[s,r]of n.edges){const a=i.get(s);if(!a||a.elevationMode!=="ground"||r.centerline.length<2)continue;const c=Math.max(ye[a.sidewalkLeft],ye[a.sidewalkRight]);o.push({kind:"band",sourceId:s,pts:r.centerline,halfWidth:Ge[a.roadProfile]/2+c+Np})}for(const[s,r]of n.nodes){if(r.carriageway.length<3||!r.arms.every(c=>i.get(c.edgeId)?.elevationMode==="ground"))continue;const a=Math.max(0,...r.arms.map(c=>Math.max(c.sidewalkPlus,c.sidewalkMinus)));o.push({kind:"polygon",sourceId:s,polygon:r.carriageway,margin:a+Np})}return o}function Rb(e){return ka({cells:e.terrainCells,chunksX:e.spec.chunksX,corridors:i_(e.nodes,e.edges)})}const Op=new WeakMap;function We(e){const t=Op.get(e);if(t&&t.terrainCells===e.terrainCells&&t.chunksX===e.spec.chunksX&&t.nodes===e.nodes&&t.edges===e.edges)return t.surface;const n=Rb(e);return Op.set(e,{terrainCells:e.terrainCells,chunksX:e.spec.chunksX,nodes:e.nodes,edges:e.edges,surface:n}),n}function o_(e,t,n){if(t.kind!=="junction"||e.override==="roundabout"||e.hasTrafficLight===!1)return!1;const i=t.arms.map(o=>n.get(o.edgeId)).filter(o=>!!o&&o.kind==="road");return i.length<3?!1:i.every(o=>o.elevationMode!=="viaduct"&&o.elevationMode!=="ramp")}function s_(e,t){const n=fs(e,t),i=new Map(t.map(s=>[s.id,s])),o=[];for(let s=0;s<e.length;s++){const r=e[s],a=n.nodes.get(r.id);if(!a||!o_(r,a,i))continue;const c=a.arms.reduce((u,h)=>Math.max(u,Math.hypot(h.mouth[0]-r.x,h.mouth[1]-r.y)),8),l=r.override==="scramble";o.push({nodeId:r.id,x:r.x,y:r.y,radius:Math.max(l?22:14,Math.ceil(c+6)),phaseOffsetSec:s%2*6,isScramble:l})}return o}const r_=1,Cb=1,Ib=1e3;function a_(e,t,n){const i=[t.x,t.y],o=[n.x,n.y];if(e.geometryType==="spline"&&e.controlPoints.length>0){const r=[e.controlPoints[0][0],e.controlPoints[0][1]];return Wh(i,r,o).map(a=>({p:Ji(i,r,o,a),param:a}))}return[i,...e.controlPoints.map(r=>[r[0],r[1]]),o].map((r,a)=>({p:r,param:a}))}function Pb(e,t){return e.kind!==t.kind||e.elevationMode!==t.elevationMode?!1:e.elevationMode==="custom"?Math.abs((e.customHeightMeters??0)-(t.customHeightMeters??0))<.5:!0}function Lb(e,t){const n=new Map(e.map(o=>[o.id,o])),i=[];for(const o of t){const s=n.get(o.from),r=n.get(o.to);if(!s||!r||o.from===o.to)continue;const a=a_(o,s,r),c=a.map(u=>u.p[0]),l=a.map(u=>u.p[1]);i.push({e:o,a:s,b:r,pts:a,box:[Math.min(...c),Math.min(...l),Math.max(...c),Math.max(...l)]})}return i}function Db(e,t,n,i){return n&&!n.has(e.e.id)&&!n.has(t.e.id)||(i?!i(e.e,t.e):!Pb(e.e,t.e))?!1:!(e.box[0]>t.box[2]||t.box[0]>e.box[2]||e.box[1]>t.box[3]||t.box[1]>e.box[3])}function Nb(e,t,n,i){const o=t[0]*i[1]-t[1]*i[0];if(Math.abs(o)<1e-9)return null;const s=((n[0]-e[0])*i[1]-(n[1]-e[1])*i[0])/o,r=((n[0]-e[0])*t[1]-(n[1]-e[1])*t[0])/o;return s<0||s>1||r<0||r>1?null:{t:s,u:r}}function Ob(e,t){const n=[e.a,e.b,t.a,t.b],i=[];for(let o=0;o<e.pts.length-1;o++){const s=e.pts[o].p,r=[e.pts[o+1].p[0]-s[0],e.pts[o+1].p[1]-s[1]];for(let a=0;a<t.pts.length-1;a++){const c=t.pts[a].p,l=Nb(s,r,c,[t.pts[a+1].p[0]-c[0],t.pts[a+1].p[1]-c[1]]);if(!l)continue;const u=[s[0]+r[0]*l.t,s[1]+r[1]*l.t],h=n.some(d=>Math.hypot(d.x-u[0],d.y-u[1])<r_),f=i.some(d=>Math.hypot(d.point[0]-u[0],d.point[1]-u[1])<Cb);h||f||i.push({edgeA:e.e.id,edgeB:t.e.id,point:u,paramA:e.pts[o].param+(e.pts[o+1].param-e.pts[o].param)*l.t,paramB:t.pts[a].param+(t.pts[a+1].param-t.pts[a].param)*l.u})}}return i}function c_(e,t,n={}){const i=n.edgeIds?new Set(n.edgeIds):null,o=Lb(e,t),s=[];for(let r=0;r<o.length;r++)for(let a=r+1;a<o.length;a++)Db(o[r],o[a],i,n.pairFilter)&&s.push(...Ob(o[r],o[a]));return s}function Ya(e,t,n){if(n&&!t.has(e))return e;for(let i=1;;i++){const o=n?`${e}_${i}`:`${e}${i}`;if(!t.has(o))return o}}function l_(e,t,n,i,o,s){if(e.geometryType==="spline"&&e.controlPoints.length===1){const[c,l]=e.controlPoints[0],u=Math.min(1,Math.max(0,i)),h=[t.x+(c-t.x)*u,t.y+(l-t.y)*u],f=[c+(n.x-c)*u,l+(n.y-l)*u];return[{...e,to:o.id,controlPoints:[h]},{...e,id:s,from:o.id,controlPoints:[f]}]}const r=Math.max(0,Math.min(e.controlPoints.length,Math.round(i*e.controlPoints.length))),a=e.geometryType==="spline"?r:Math.floor(i);return[{...e,to:o.id,controlPoints:e.controlPoints.slice(0,a).map(c=>[c[0],c[1]])},{...e,id:s,from:o.id,controlPoints:e.controlPoints.slice(a).map(c=>[c[0],c[1]])}]}function u_(e,t,n,i){const s=e.geometryType==="spline"&&e.controlPoints.length>0?i:i/(e.controlPoints.length+1);return t.z+(n.z-t.z)*Math.min(1,Math.max(0,s))}function Ub(e,t){const n=new Map(e.nodes.map(r=>[r.id,r])),i=[{edge:e.edges.find(r=>r.id===t.edgeA),param:t.paramA},{edge:e.edges.find(r=>r.id===t.edgeB),param:t.paramB}].map(r=>({...r,a:r.edge&&n.get(r.edge.from),b:r.edge&&n.get(r.edge.to)})),[o]=i;if(i.some(r=>!r.edge||!r.a||!r.b)||!o.edge||!o.a||!o.b)return null;const s={id:Ya(`${t.edgeA}_x_${t.edgeB}`,e.usedNodeIds,!0),x:t.point[0],y:t.point[1],z:u_(o.edge,o.a,o.b,t.paramA)};e.usedNodeIds.add(s.id),e.nodes.push(s);for(const r of i){if(!r.edge||!r.a||!r.b)continue;const a=Ya(`${r.edge.id}_p`,e.usedEdgeIds,!1);e.usedEdgeIds.add(a),e.edges.splice(e.edges.indexOf(r.edge),1,...l_(r.edge,r.a,r.b,r.param,s,a)),e.only?.has(r.edge.id)&&e.only.add(a)}return s.id}function WH(e,t={}){const n={nodes:[...e.nodes],edges:[...e.edges],usedNodeIds:new Set(e.nodes.map(o=>o.id)),usedEdgeIds:new Set(e.edges.map(o=>o.id)),only:t.edgeIds?new Set(t.edgeIds):null},i=[];for(let o=0;o<Ib;o++){const s=c_(n.nodes,n.edges,n.only?{edgeIds:[...n.only]}:{}),r=s.length>0?Ub(n,s[0]):null;if(!r)break;i.push(r)}return{nodes:n.nodes,edges:n.edges,insertedNodeIds:i}}function Fb(e,t,n,i){const o=a_(e,t,n);let s={point:o[0].p,param:o[0].param,distance:Math.hypot(i[0]-o[0].p[0],i[1]-o[0].p[1])};for(let r=1;r<o.length;r++){const a=o[r-1],c=o[r],l=c.p[0]-a.p[0],u=c.p[1]-a.p[1],h=l*l+u*u,f=h>1e-9?Math.max(0,Math.min(1,((i[0]-a.p[0])*l+(i[1]-a.p[1])*u)/h)):0,d=[a.p[0]+l*f,a.p[1]+u*f],p=Math.hypot(i[0]-d[0],i[1]-d[1]);p<s.distance&&(s={point:d,param:a.param+(c.param-a.param)*f,distance:p})}return s}function VH(e,t,n,i){const o=e.edges.find(f=>f.id===t),s=o&&e.nodes.find(f=>f.id===o.from),r=o&&e.nodes.find(f=>f.id===o.to);if(!o||!s||!r)return null;const a=Fb(o,s,r,n);if([s,r].some(f=>Math.hypot(f.x-a.point[0],f.y-a.point[1])<=r_))return null;const l={id:Ya(i,new Set(e.nodes.map(f=>f.id)),!0),x:a.point[0],y:a.point[1],z:u_(o,s,r,a.param)},u=Ya(`${o.id}_p`,new Set(e.edges.map(f=>f.id)),!1),h=[...e.edges];return h.splice(h.indexOf(o),1,...l_(o,s,r,a.param,l,u)),{nodes:[...e.nodes,l],edges:h,nodeId:l.id}}const Up=10,Bb=60,Xu=10,kb=10,Hb=20,zb=80,Fp={rail:0,river:1,road:2,sidewalk:3};function rs(e){if(typeof e!="number"||!Number.isFinite(e))return Up;const t=Math.round(e/Xu)*Xu;return Math.max(Up,Math.min(Bb,t))}function Gb(e,t){return e.elevationMode==="viaduct"&&t.elevationMode==="viaduct"&&e.kind!==t.kind&&Math.abs(rs(e.viaductHeightMeters)-rs(t.viaductHeightMeters))<Xu}function Wb(e,t){const n=new Map(t.map(s=>[s.id,s])),i=c_(e,t,{pairFilter:Gb}),o=new Map;for(const s of i){const r=n.get(s.edgeA),a=n.get(s.edgeB);if(!r||!a)continue;const c=Fp[r.kind],l=Fp[a.kind],u=c>l||c===l&&r.id>a.id?r.id:a.id,h=o.get(u);h?h.push({point:s.point}):o.set(u,[{point:s.point}])}return o}function Vb(e,t){if(!e||e.length===0)return 0;let n=0;for(const i of e){const o=Math.hypot(t[0]-i.point[0],t[1]-i.point[1]),s=Math.max(0,Math.min(1,1-(o-Hb)/zb)),r=kb*s;r>n&&(n=r)}return n}const fr=.05;function gi(e){return e>fr?me:0}function Xb(e){const{chunksX:t,chunksY:n}=e.spec;if(e.terrainCells.length>0)return ka({cells:e.terrainCells,chunksX:t});const i=[],o=t*n*Pn*Pn;for(let s=0;s<o;s++)i.push({z:0,slopeEast:!0,slopeSouth:!0});return ka({cells:i,chunksX:t})}function Yb(e,t,n,i,o,s){if(t+1>=e.cols*bt)return;const[r,,a]=e.subQuadCorners(t+1,n);if(Math.abs(i-r)<=fr&&Math.abs(o-a)<=fr)return;const c=se,l=(t+1)*c,u=n*c,h=u+c,f=l-gi(r-i),d=l+gi(i-r),p=l-gi(a-o),g=l+gi(o-a);s.push(f,i,u,d,r,u,g,a,h,f,i,u,g,a,h,p,o,h)}function $b(e,t,n,i,o,s){if(n+1>=e.rows*bt)return;const[r,a]=e.subQuadCorners(t,n+1);if(Math.abs(i-r)<=fr&&Math.abs(o-a)<=fr)return;const c=se,l=t*c,u=l+c,h=(n+1)*c,f=h-gi(r-i),d=h+gi(i-r),p=h-gi(a-o),g=h+gi(o-a);s.push(l,i,f,u,o,p,u,a,g,l,i,f,u,a,g,l,r,d)}function Yu(e,t,n,i,o,s){const[,r,a,c]=i;s!=="south"&&Yb(e,t,n,r,c,o),s!=="east"&&$b(e,t,n,a,c,o)}function Kb(e,t,n,i){const o=bt,s=t*o,r=n*o,a=e.subQuadCorners(s,r)[0],c=e.subQuadCorners(s+o-1,r)[1],l=e.subQuadCorners(s,r+o-1)[2],u=e.subQuadCorners(s+o-1,r+o-1)[3],h=t*me,f=n*me,d=me;i.push(h,a,f,h+d,c,f,h+d,u,f+d,h,a,f,h+d,u,f+d,h,l,f+d);for(let p=0;p<o;p++)Yu(e,s+o-1,r+p,e.subQuadCorners(s+o-1,r+p),i,"east"),Yu(e,s+p,r+o-1,e.subQuadCorners(s+p,r+o-1),i,"south")}function qb(e,t,n,i){const o=se;for(let s=n*bt;s<(n+1)*bt;s++)for(let r=t*bt;r<(t+1)*bt;r++){const a=e.subQuadCorners(r,s),[c,l,u,h]=a,f=r*o,d=s*o;i.push(f,c,d,f+o,l,d,f+o,h,d+o,f,c,d,f+o,h,d+o,f,u,d+o),Yu(e,r,s,a,i,"both")}}function h_(e,t,n,i=Xb(e)){const o=[],s=Math.min(i.rows,(n+1)*Pn),r=Math.min(i.cols,(t+1)*Pn);for(let a=n*Pn;a<s;a++)for(let c=t*Pn;c<r;c++)i.isPlanarCell(c,a)?Kb(i,c,a,o):qb(i,c,a,o);return new Float32Array(o)}function Zb(e,t,n,i){const o=t*Pn;if(o<=0||e.length===0)throw new Error("evaluateTerrainElevation: invalid terrain grid");const s=Math.floor(e.length/o),r=Math.max(0,Math.min(o-1e-6,n/me)),a=Math.max(0,Math.min(s-1e-6,i/me)),c=Math.floor(r),l=Math.floor(a),u=r-c,h=a-l,f=(U,B)=>Math.min(s-1,Math.max(0,B))*o+Math.min(o-1,Math.max(0,U)),d=e[f(c,l)],p=e[f(c+1,l)],g=e[f(c,l+1)],m=e[f(c+1,l+1)],_=d.slopeEast&&(p.slopeWest??!0),S=d.slopeSouth&&(g.slopeNorth??!0),x=_?p.z:d.z,M=S?g.z:d.z,b=_&&S?m.z:d.z,w=d.z*(1-u)+x*u,A=M*(1-u)+b*u,I=w*(1-h)+A*h,E=(x-d.z)/me,v=(M-d.z)/me,C=Math.atan(Math.hypot(E,v));return{z:I,slopeRadians:C,isCliffEdge:!_||!S}}const Fn=.8,$a=.35,Ka=1,Bp=28,kp=.7;function Hp(e,t,n,i){e.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2])}function ve(e,t,n,i,o){Hp(e,t,n,i),Hp(e,t,i,o)}function jr(e,t,n,i,o,s,r){const a=i*.5,c=o*.5,l=t-a,u=t+a,h=n-c,f=n+c;ve(e,[l,s,h],[u,s,h],[u,r,h],[l,r,h]),ve(e,[u,s,f],[l,s,f],[l,r,f],[u,r,f]),ve(e,[l,s,f],[l,s,h],[l,r,h],[l,r,f]),ve(e,[u,s,h],[u,s,f],[u,r,f],[u,r,h]),ve(e,[l,r,h],[u,r,h],[u,r,f],[l,r,f])}function f_(e,t,n,i,o,s){const r=n[0]-t[0],a=n[1]-t[1],c=Math.hypot(r,a);if(c<1e-4)return;const l=-a/c*i,u=r/c*i,h=[t[0]+l,t[1]+u],f=[n[0]+l,n[1]+u],d=[t[0]-l,t[1]-u],p=[n[0]-l,n[1]-u];ve(e,[h[0],o,h[1]],[f[0],o,f[1]],[f[0],s,f[1]],[h[0],s,h[1]]),ve(e,[p[0],o,p[1]],[d[0],o,d[1]],[d[0],s,d[1]],[p[0],s,p[1]]),ve(e,[h[0],s,h[1]],[f[0],s,f[1]],[p[0],s,p[1]],[d[0],s,d[1]]),ve(e,[d[0],o,d[1]],[p[0],o,p[1]],[f[0],o,f[1]],[h[0],o,h[1]])}function Jb(e,t,n,i,o,s){if(e.length<2)return;const r=Dn(e,t),a=Dn(e,t+$a),c=Dn(e,-t),l=Dn(e,-(t+$a));s?.push({left:a.map((u,h)=>[u[0],u[1],n(e[h],h)]),right:l.map((u,h)=>[u[0],u[1],n(e[h],h)])});for(let u=0;u<e.length-1;u++){const h=n(e[u],u),f=n(e[u+1],u+1),d=h-Fn,p=f-Fn,g=h+Ka,m=f+Ka;ve(i,[a[u][0],d,a[u][1]],[l[u][0],d,l[u][1]],[l[u+1][0],p,l[u+1][1]],[a[u+1][0],p,a[u+1][1]]),ve(i,[a[u][0],d,a[u][1]],[a[u+1][0],p,a[u+1][1]],[a[u+1][0],m,a[u+1][1]],[a[u][0],g,a[u][1]]),ve(i,[r[u+1][0],f,r[u+1][1]],[r[u][0],h,r[u][1]],[r[u][0],g,r[u][1]],[r[u+1][0],m,r[u+1][1]]),ve(i,[r[u][0],g,r[u][1]],[a[u][0],g,a[u][1]],[a[u+1][0],m,a[u+1][1]],[r[u+1][0],m,r[u+1][1]]),ve(i,[l[u+1][0],p,l[u+1][1]],[l[u][0],d,l[u][1]],[l[u][0],g,l[u][1]],[l[u+1][0],m,l[u+1][1]]),ve(i,[c[u][0],h,c[u][1]],[c[u+1][0],f,c[u+1][1]],[c[u+1][0],m,c[u+1][1]],[c[u][0],g,c[u][1]]),ve(i,[l[u][0],g,l[u][1]],[c[u][0],g,c[u][1]],[c[u+1][0],m,c[u+1][1]],[l[u+1][0],m,l[u+1][1]]);const _=(h+f)*.5,S=(g+m)*.5;o.push({x0:r[u][0],y0:r[u][1],x1:r[u+1][0],y1:r[u+1][1],zBottom:_,zTop:S},{x0:c[u][0],y0:c[u][1],x1:c[u+1][0],y1:c[u+1][1],zBottom:_,zTop:S})}}const Fo=5;function zp(e,t,n){return[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n]}function $u(e,t,n,i,o,s,r,a,c,l){const u=o-Fn,h=s-Fn;(u>r||h>a)&&(ve(c,[e[0],Math.min(u,r-.5),e[1]],[t[0],Math.min(h,a-.5),t[1]],[t[0],h,t[1]],[e[0],u,e[1]]),ve(c,[i[0],Math.min(h,a-.5),i[1]],[n[0],Math.min(u,r-.5),n[1]],[n[0],u,n[1]],[i[0],h,i[1]]));const f=(o+s)*.5,d=(r+a)*.5;if(f-d>=.45){const p=d-.5,g=f-.2;l.push({x0:e[0],y0:e[1],x1:t[0],y1:t[1],zBottom:p,zTop:g},{x0:n[0],y0:n[1],x1:i[0],y1:i[1],zBottom:p,zTop:g})}}function Qb(e,t,n,i,o,s){const r=i-.5,a=n-Fn;a>i&&(ve(o,[e[0],r,e[1]],[t[0],r,t[1]],[t[0],a,t[1]],[e[0],a,e[1]]),ve(o,[t[0],r,t[1]],[e[0],r,e[1]],[e[0],a,e[1]],[t[0],a,t[1]])),s.push({x0:e[0],y0:e[1],x1:t[0],y1:t[1],zBottom:r,zTop:n-.2})}function jb(e,t,n,i,o,s,r,a,c,l){const u=o-r,h=s-a,f=Math.max(0,Math.min(1,(Fo-u)/(h-u))),d=zp(e,t,f),p=zp(n,i,f),g=o+(s-o)*f,m=r+(a-r)*f;u<Fo?$u(e,d,n,p,o,g,r,m,c,l):$u(d,t,p,i,g,s,m,a,c,l),Qb(d,p,g,m,c,l)}function tR(e,t,n,i,o,s){if(e.length<2)return;const r=t+$a,a=Dn(e,r),c=Dn(e,-r);for(let l=0;l<e.length-1;l++){const u=n(e[l],l),h=n(e[l+1],l+1),f=(i(a[l])+i(c[l]))*.5,d=(i(a[l+1])+i(c[l+1]))*.5,p=u-f,g=h-d;if(!(p>=Fo&&g>=Fo)){if(p<Fo&&g<Fo){$u(a[l],a[l+1],c[l],c[l+1],u,h,f,d,o,s);continue}jb(a[l],a[l+1],c[l],c[l+1],u,h,f,d,o,s)}}}function eR(e,t,n,i){for(let o=0;o<e.length-1;o++){const s=e[o],r=e[o+1],a=(t(s)+t(r))*.5;f_(n,s,r,$a*.5,a-Fn,a+Ka),i.push({x0:s[0],y0:s[1],x1:r[0],y1:r[1],zBottom:a,zTop:a+Ka})}}function nR(e,t){let n=1/0,i=t[0],o=[1,0];for(let s=0;s<t.length-1;s++){const r=t[s],a=t[s+1],c=a[0]-r[0],l=a[1]-r[1],u=c*c+l*l;if(u<1e-8)continue;const h=Math.max(0,Math.min(1,((e[0]-r[0])*c+(e[1]-r[1])*l)/u)),f=r[0]+c*h,d=r[1]+l*h,p=Math.hypot(e[0]-f,e[1]-d);if(p<n){n=p,i=[f,d];const g=Math.sqrt(u);o=[c/g,l/g]}}return{dist:n,closest:i,dir:o}}function Gp(e,t,n,i,o,s,r=2){if(e.length<2)return;const a=[0];for(let f=1;f<e.length;f++)a.push(a[f-1]+Math.hypot(e[f][0]-e[f-1][0],e[f][1]-e[f-1][1]));const c=a[a.length-1];if(c<16)return;let l=Math.min(c*.5,Bp*.5);const u=c-6,h=Math.max(r,2+Fn);for(let f=0;f<e.length-1&&l<=u;f++){if(a[f+1]<l)continue;const d=Math.max(1e-4,a[f+1]-a[f]),p=(l-a[f])/d,g=[e[f][0]+(e[f+1][0]-e[f][0])*p,e[f][1]+(e[f+1][1]-e[f][1])*p],m=t(e[f],f),_=m+(t(e[f+1],f+1)-m)*p,S=n(g);_-S>=h&&iR(g,S,_-Fn,i,o,s),l+=Bp}}function iR(e,t,n,i,o,s){let r=null,a=null;for(const p of i){const g=nR(e,p.pts),m=p.halfWidth+p.sidewalkWidth;g.dist<=m+1&&(!a||g.dist<a.dist)&&(r=p,a=g)}if(!r||!a){jr(o,e[0],e[1],1.8,1.8,t,n),s.push({x:e[0],y:e[1],w:1.8,d:1.8,zBottom:t,zTop:n,kind:"column"});return}if(r.hasMedian){const p=a.closest[0],g=a.closest[1];jr(o,p,g,1.1,1.1,t,n),s.push({x:p,y:g,w:1.1,d:1.1,zBottom:t,zTop:n,kind:"column"});return}const c=-a.dir[1],l=a.dir[0],u=r.halfWidth+r.sidewalkWidth+1.5,h=[a.closest[0]+c*u,a.closest[1]+l*u],f=[a.closest[0]-c*u,a.closest[1]-l*u],d=Math.max(t+4.5,n-1.2);jr(o,h[0],h[1],1.2,1.2,t,n),jr(o,f[0],f[1],1.2,1.2,t,n),f_(o,h,f,kp,d,n),s.push({x:h[0],y:h[1],w:1.2,d:1.2,zBottom:t,zTop:n,kind:"portal",beam:{toX:f[0],toY:f[1],zBottom:d,halfThick:kp}},{x:f[0],y:f[1],w:1.2,d:1.2,zBottom:t,zTop:n,kind:"portal"})}const $h=10,Nn=.05,_i=.12,Zn=.15,oR=6,sR=6.5,Kh=16,rR=.03,qa=2,Ku=3.2,aR=8,cR=qa+Ku,Qs=3,Ac=new Set(["R3_4L_MED","R4_6L_MED"]);function lR(e,t){if(e.elevationMode==="viaduct")return"viaduct";if(e.elevationMode==="ramp")return"ramp";if(e.elevationMode==="custom"){const n=(e.customHeightMeters??0)-t;return n<=-2?"tunnel":n>=2?"cliff":"ground"}return"ground"}const uR=.15;function yi(e,t,n,i){return e.surface?e.surface.heightAt(t,n):e.cells&&e.chunksX?Zb(e.cells,e.chunksX,t,n).z:i}function Wp(e,t){let n=0;for(const i of e??[])i.id!==t&&i.elevationMode==="viaduct"&&(n=Math.max(n,rs(i.viaductHeightMeters)));return n}function d_(e,t){const n=Wp(t.get(e.from),e.id),i=Wp(t.get(e.to),e.id);return n===0&&i===0?[0,$h]:[n,i]}function p_(e,t,n,i,o=0,s=[0,$h],r){if(e.elevationMode==="viaduct")return yi(t,n[0],n[1],i)+rs(e.viaductHeightMeters)+Vb(r,n);if(e.elevationMode==="ramp"){const a=s[0]+(s[1]-s[0])*Math.max(0,Math.min(1,o));return yi(t,n[0],n[1],i)+a}return e.elevationMode==="custom"?e.customHeightMeters??i:yi(t,n[0],n[1],i)}function bc(e){return e.length===0||!e.some(n=>n.elevationMode==="viaduct")?!1:e.every(n=>n.elevationMode==="viaduct"||n.elevationMode==="ramp")}function hR(e,t,n,i){if(bc(e)){let o=$h;for(const s of e)s.elevationMode==="viaduct"&&(o=Math.max(o,rs(s.viaductHeightMeters)));return yi(t,n[0],n[1],i)+o}return e.length>0&&e.every(o=>o.elevationMode==="custom")?e.reduce((o,s)=>o+(s.customHeightMeters??i),0)/e.length:yi(t,n[0],n[1],i)}function qu(e,t){const n=t.map(i=>[i[0],i[1]]);for(let i=1;i<n.length;i++){const o=n[i][0]-n[i-1][0],s=n[i][1]-n[i-1][1],r=e[i][0]-e[i-1][0],a=e[i][1]-e[i-1][1];o*r+s*a<0&&(n[i]=n[i-1])}return n}class Co{data=[];tri(t,n,i,o){this.data.push(t[0],o[0],t[1],n[0],o[1],n[1],i[0],o[2],i[1])}ribbon(t,n,i,o,s,r){if(t.length<2)return;const a=qu(t,Dn(t,n)),c=qu(t,Dn(t,i));for(let l=0;l<t.length-1;l++){if(r){lr(r,a[l],c[l],a[l+1],o,this.data),lr(r,c[l],c[l+1],a[l+1],o,this.data);continue}const u=s(a[l],l)+o,h=s(a[l+1],l+1)+o,f=s(c[l],l)+o,d=s(c[l+1],l+1)+o;this.tri(a[l],c[l],a[l+1],[u,f,h]),this.tri(c[l],c[l+1],a[l+1],[f,d,h])}}}function m_(e){const t=[0];for(let n=1;n<e.length;n++)t.push(t[n-1]+Math.hypot(e[n][0]-e[n-1][0],e[n][1]-e[n-1][1]));return t}function fR(e,t,n,i){const o=[hn(e,n).point];for(let s=1;s<e.length-1;s++)t[s]>n+.05&&t[s]<i-.05&&o.push(e[s]);return o.push(hn(e,i).point),o}function dR(e,t,n,i,o,s){const c=Dn(t,n),l=m_(c),u=l[l.length-1];for(let h=0;h+.05<u;h+=6)e.ribbon(fR(c,l,h,Math.min(u,h+3)),-i,i,Zn,f=>o(f),s)}function ta(e,t,n){return(t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0])}function pR(e){let t=0;for(let n=0;n<e.length;n++){const i=e[n],o=e[(n+1)%e.length];t+=i[0]*o[1]-o[0]*i[1]}return t>=0?1:-1}function mR(e,t,n,i){const o=t[(n+t.length-1)%t.length],s=t[n],r=t[(n+1)%t.length],[a,c,l]=[e[o],e[s],e[r]];return ta(a,c,l)*i<=1e-12?!1:!t.some(u=>u!==o&&u!==s&&u!==r&&ta(a,c,e[u])*i>=-1e-9&&ta(c,l,e[u])*i>=-1e-9&&ta(l,a,e[u])*i>=-1e-9)}function gR(e){const t=e.length;if(t<3)return[];const n=pR(e),i=e.map((s,r)=>r),o=[];for(;i.length>3;){const s=i.findIndex((r,a)=>mR(e,i,a,n));if(s<0)break;o.push([i[(s+i.length-1)%i.length],i[s],i[(s+1)%i.length]]),i.splice(s,1)}return i.length===3?[...o,[i[0],i[1],i[2]]]:Array.from({length:t-2},(s,r)=>[0,r+1,r+2])}const g_=3.2,ea=.72,na=.08,li=1.25,ia=.14,Vp=1.2;function Za(e){const t=Math.max(1,za[e]);return Math.max(2,t*g_*.5+.4)}function _r(e,t,n){if(e.length===0)return 0;if(e.length===1)return t[0];let i=1/0,o=t[0];for(let s=0;s<e.length-1;s++){const r=e[s][0],a=e[s][1],c=e[s+1][0],l=e[s+1][1],u=c-r,h=l-a,f=u*u+h*h,d=f>1e-8?Math.max(0,Math.min(1,((n[0]-r)*u+(n[1]-a)*h)/f)):0,p=r+u*d-n[0],g=a+h*d-n[1],m=p*p+g*g;m<i&&(i=m,o=t[s]+(t[s+1]-t[s])*d)}return o}function Xp(e,t,n,i){if(i===void 0||n<=1e-4||t>=n)return e;const o=Math.max(0,Math.min(1,t/n)),s=o*o*(3-2*o);return Math.max(e,i*(1-s)+e*s)}function $o(e,t,n){const i=yi(e,t[0],t[1],n);return e.surface?Math.max(i,e.surface.meshHeightAt(t[0],t[1])):i}function _R(e,t,n,i,o,s,r,a){const c=Math.hypot(e[n+1][0]-e[n][0],e[n+1][1]-e[n][1]),l=Math.max(2,Math.ceil(c/2));for(let u=1;u<l;u++){const h=u/l,f=e[n][0]+(e[n+1][0]-e[n][0])*h,d=e[n][1]+(e[n+1][1]-e[n][1])*h,p=__(i,[f,d],e[n],e[n+1],o,s,t[n]),g=t[n]+(t[n+1]-t[n])*h;if(p<=g)continue;const m=p-g;r&&!a?t[n+1]+=Math.min(m*2,m/Math.max(.5,h)):a&&!r?t[n]+=Math.min(m*2,m/Math.max(.5,1-h)):!r&&!a&&(t[n]+=m,t[n+1]+=m)}}function MR(e,t,n,i,o,s,r){for(let a=0;a<e.length-1;a++)_R(e,t,a,n,i,o,s&&a===0,r&&a+1===e.length-1)}function __(e,t,n,i,o,s,r){const a=i[0]-n[0],c=i[1]-n[1],l=Math.hypot(a,c);if(l<1e-6)return $o(e,t,r);const u=-c/l,h=a/l;let f=$o(e,t,r);for(const d of[-s,-s*.5,o*.5,o]){const p=$o(e,[t[0]+u*d,t[1]+h*d],r);p>f&&(f=p)}return f}function xR(e,t,n,i,o,s){return __(e,t[n],t[Math.max(0,n-1)],t[Math.min(t.length-1,n+1)],i,o,s)}function SR(e,t,n,i){const o=[],s=r=>{o.push({x:r[0],y:r[1],z:$o(i,r,t.z)})};s([t.x,t.y]);for(const r of e.arms){const a=n.get(r.edgeId);if(!a||a.elevationMode!=="ground")continue;const c=Ge[a.roadProfile]*.5,l=c+ye[a.sidewalkLeft],u=c+ye[a.sidewalkRight],h=-Math.sin(r.angle),f=Math.cos(r.angle);s(r.mouth),s([r.mouth[0]+h*l,r.mouth[1]+f*l]),s([r.mouth[0]-h*u,r.mouth[1]-f*u])}for(const r of e.carriageway)s(r),s([(r[0]+t.x)*.5,(r[1]+t.y)*.5]);for(const r of e.sidewalkCorners)for(const a of r.outer)s(a);return o}function vR(e,t){let n=t;for(let o=t+1;o<3;o++)Math.abs(e[o][t])>Math.abs(e[n][t])&&(n=o);if(Math.abs(e[n][t])<1e-8)return!1;[e[t],e[n]]=[e[n],e[t]];const i=1/e[t][t];for(let o=t;o<4;o++)e[t][o]*=i;for(let o=0;o<3;o++){if(o===t)continue;const s=e[o][t];for(let r=t;r<4;r++)e[o][r]-=s*e[t][r]}return!0}function yR(e,t){const n=e.map((i,o)=>[...i,t[o]]);for(let i=0;i<3;i++)if(!vR(n,i))return null;return[n[0][3],n[1][3],n[2][3]]}function ER(e,t,n,i){const o=[[0,0,0],[0,0,0],[0,0,0]],s=[0,0,0];for(const f of e){const d=f.x-t,p=f.y-n;o[0][0]+=1,o[0][1]+=d,o[0][2]+=p,o[1][1]+=d*d,o[1][2]+=d*p,o[2][2]+=p*p,s[0]+=f.z,s[1]+=d*f.z,s[2]+=p*f.z}o[1][0]=o[0][1],o[2][0]=o[0][2],o[2][1]=o[1][2];const r=yR(o,s);if(!r)return()=>i;const[a,c,l]=r;let u=a,h=0;for(const f of e){const d=u+c*(f.x-t)+l*(f.y-n);f.z-d>h&&(h=f.z-d)}return u+=h,f=>u+c*(f[0]-t)+l*(f[1]-n)}function TR(e){let t=1/0,n=-1/0;for(const i of e)i.z<t&&(t=i.z),i.z>n&&(n=i.z);return{minZ:t,maxZ:n}}function wR(e){return{zAt:()=>e}}function AR(e,t,n,i){if(e.carriageway.length<3||!t||e.kind==="pedestrian_crossing"&&e.arms.length===2&&qh(e.arms[0],e.arms[1])>=Math.PI-Ec)return null;const o=e.arms.map(c=>n.get(c.edgeId)).filter(c=>!!c);if(bc(o)||o.length>0&&o.every(c=>c.elevationMode==="custom"))return null;const s=SR(e,t,n,i),{minZ:r,maxZ:a}=TR(s);return a-r<=sR?wR(a):{zAt:ER(s,t.x,t.y,a)}}function bR(e,t,n,i){const o=new Map;for(const[s,r]of e.nodes){const a=AR(r,t.get(s),n,i);a!==null&&o.set(s,a)}return o}function Yp(e,t,n,i,o){if(!(e.elevationMode!=="ground"||!i.surface||!n))return o.get(t)?.zAt(n)}function RR(e,t,n,i,o,s,r,a,c){const[l,u]=t,h=je(n.centerline)||1,f=o[o.length-1]??0,d=Math.min(Kh,f*.5),p=e.elevationMode==="ramp"?d_(e,r):[0,0],g=Yp(e,e.from,i[0],s,a),m=Yp(e,e.to,i[i.length-1],s,a),_=e.elevationMode==="ground",S=e.kind==="rail"?Za(e.roadProfile):Ge[e.roadProfile]*.5+ye[e.sidewalkLeft],x=e.kind==="rail"?Za(e.roadProfile):Ge[e.roadProfile]*.5+ye[e.sidewalkRight],M=i.map((b,w)=>{const A=Math.min(1,(n.trimStart+o[w])/h),I=l.z+(u.z-l.z)*A;if(!_||!s.surface)return p_(e,s,b,I,A,p,c);let E=xR(s,i,w,S,x,I);return E=Xp(E,o[w],d,g),E=Xp(E,f-o[w],d,m),E});return _&&s.surface&&MR(i,M,s,S,x,g!==void 0,m!==void 0),M}function Sl(e,t,n,i,o,s,r){Math.max(Math.abs(i-s),Math.abs(o-r))<rR||e.push({x0:t[0],y0:t[1],x1:n[0],y1:n[1],zBottom:Math.min(i,s),zTop:Math.max(i,s),zBottom1:Math.min(o,r),zTop1:Math.max(o,r),batterX:0,batterY:0,noRail:!0})}function M_(e,t,n,i,o,s){const r=t.meshHeightAt(n[0],n[1]),a=t.meshHeightAt(i[0],i[1]),c=o-r,l=s-a;if(c*l<0){const u=c/(c-l),h=[n[0]+(i[0]-n[0])*u,n[1]+(i[1]-n[1])*u],f=o+(s-o)*u,d=r+(a-r)*u;Sl(e,n,h,o,f,r,d),Sl(e,h,i,f,s,d,a);return}Sl(e,n,i,o,s,r,a)}function Ja(e,t,n,i,o,s){if(n.length<2)return;const r=qu(n,Dn(n,o));for(let a=0;a<r.length-1;a++)M_(e,t,r[a],r[a+1],i[a]+s,i[a+1]+s)}function x_(e,t,n,i,o,s,r){if(Jb(n,t,i,r.viaductVerts,r.viaductBarriers,r.viaductDecks),e.elevationMode==="viaduct"){Gp(n,i,o,s,r.viaductVerts,r.viaductPillars);return}tR(n,t,i,o,r.viaductVerts,r.viaductBarriers),Gp(n,i,o,s,r.viaductVerts,r.viaductPillars,5)}function CR(e,t,n,i,o,s,r,a,c){const[l]=t,u=e.elevationMode==="ground"?(g,m)=>o[m]:s,h=Math.max(1,za[e.roadProfile]),f=Za(e.roadProfile);c.road.ribbon(n,-f,f,Nn,u),e.elevationMode==="ground"&&r.surface&&(Ja(c.retainingWalls,r.surface,n,o,f,Nn),Ja(c.retainingWalls,r.surface,n,o,-f,Nn)),(e.elevationMode==="viaduct"||e.elevationMode==="ramp")&&x_(e,f,n,u,g=>yi(r,g[0],g[1],l.z),a,c);const d=Array.from({length:h},(g,m)=>(m-(h-1)*.5)*g_),p=i[i.length-1];for(let g=Vp*.5;g<p;g+=Vp){const m=hn(n,g),_=-m.tangent[1],S=m.tangent[0],x=[m.point[0]-m.tangent[0]*ia,m.point[1]-m.tangent[1]*ia],M=[m.point[0]+m.tangent[0]*ia,m.point[1]+m.tangent[1]*ia],b=_r(n,o,m.point)+_i*.85;for(const w of d){const A=x[0]+_*w,I=x[1]+S*w,E=M[0]+_*w,v=M[1]+S*w,C=[A+_*li,I+S*li],F=[A-_*li,I-S*li],U=[E+_*li,v+S*li],B=[E-_*li,v-S*li];c.railSleepers.tri(C,F,U,[b,b,b]),c.railSleepers.tri(F,B,U,[b,b,b])}}for(const g of d)c.railTracks.ribbon(n,g-ea-na,g-ea+na,Zn,u),c.railTracks.ribbon(n,g+ea-na,g+ea+na,Zn,u)}function IR(e,t,n,i){if(Ac.has(e.roadProfile)&&e.medianStyle!=="none"&&Math.hypot(n.x-t.x,n.y-t.y)<20&&i.push({code:"SHORT_MEDIAN_FALLBACK",edgeId:e.id,x:(t.x+n.x)*.5,y:(t.y+n.y)*.5}),e.geometryType!=="spline"||e.controlPoints.length===0)return;const o=e.controlPoints[0],s=Ge[e.roadProfile]*.5+3;(Math.hypot(o[0]-t.x,o[1]-t.y)<s||Math.hypot(n.x-o[0],n.y-o[1])<s)&&i.push({code:"SHARP_CURVE",edgeId:e.id,x:o[0],y:o[1]})}function PR(e,t,n,i,o,s,r,a,c){if(e.elevationMode==="viaduct"||e.elevationMode==="ramp"){x_(e,t,n,o,s,a,c);return}const l=ye[e.sidewalkLeft],u=ye[e.sidewalkRight];if(c.sidewalk.ribbon(n,t,t+l,_i,o),c.sidewalk.ribbon(n,-(t+u),-t,_i,o),e.elevationMode==="ground"&&r.surface){const h=l>0?_i:Nn,f=u>0?_i:Nn;Ja(c.retainingWalls,r.surface,n,i,t+l,h),Ja(c.retainingWalls,r.surface,n,i,-(t+u),f)}}function LR(e,t,n,i){let o=1/0,s=n[0]??0,r=0,a=e[0]??i;for(let c=0;c<e.length-1;c++){const l=e[c][0],u=e[c][1],h=e[c+1][0],f=e[c+1][1],d=h-l,p=f-u,g=d*d+p*p,m=g>1e-8?Math.max(0,Math.min(1,((i[0]-l)*d+(i[1]-u)*p)/g)):0,_=l+d*m,S=u+p*m,x=_-i[0],M=S-i[1],b=x*x+M*M;b<o&&(o=b,s=n[c]+(n[c+1]-n[c])*m,r=t[c]+(t[c+1]-t[c])*m,a=[_,S])}return{z:s,dist:r,centerPt:a}}function S_(e,t,n,i,o,s,r,a){if(i<=1e-4)return e;let c=e;if(r&&t<i){const u=Math.max(0,Math.min(1,t/i)),h=1-u*u*(3-2*u);c+=h*(r.zAt(o)-r.zAt(s))}const l=n-t;if(a&&l<i){const u=Math.max(0,Math.min(1,l/i)),h=1-u*u*(3-2*u);c+=h*(a.zAt(o)-a.zAt(s))}return c}function DR(e,t,n,i,o){if(!i&&!o||e.length===0)return a=>_r(e,n,a);const s=t[t.length-1]??0,r=Math.min(Kh,s*.5);return a=>{const c=LR(e,t,n,a);return S_(c.z,c.dist,s,r,a,c.centerPt,i,o)}}function NR(e,t,n,i,o){if(!i&&!o||e.length===0)return(a,c)=>n[c];const s=t[t.length-1]??0,r=Math.min(Kh,s*.5);return(a,c)=>S_(n[c],t[c],s,r,a,e[c],i,o)}function OR(e,t,n,i,o,s,r,a,c,l,u,h,f){if(je(i)<.05)return;const[d,p]=t,g=je(n.centerline)||1,m=e.elevationMode==="ramp"?d_(e,l):[0,0],_=(E,v)=>{const C=Math.min(1,(n.trimStart+o[v])/g);return p_(e,r,E,d.z+(p.z-d.z)*C,C,m,f)},S=e.elevationMode==="ground"&&r.surface?h.get(e.from):void 0,x=e.elevationMode==="ground"&&r.surface?h.get(e.to):void 0,M=e.elevationMode==="ground"?NR(i,o,s,S,x):_,b=E=>_r(i,s,E);if(e.kind==="rail"){CR(e,t,i,o,s,_,r,u,a);return}const w=Ge[e.roadProfile]*.5;a.road.ribbon(i,-w,w,Nn,M),PR(e,w,i,s,M,E=>yi(r,E[0],E[1],d.z),r,u,a);const A=Gg(e.roadProfile);a.lines.ribbon(i,A-.09,A+.09,Zn,M),a.lines.ribbon(i,-A-.09,-A+.09,Zn,M),Ac.has(e.roadProfile)&&(a.lines.ribbon(i,.45,.65,Zn,M),a.lines.ribbon(i,-.65,-.45,Zn,M));const I=o[o.length-1];UR(e,i,I,c,b,void 0,a)}function vl(e,t,n,i,o,s,r){for(const a of t)e.lines.ribbon(a,i-o,i+o,Zn,s,r);n&&dR(e.lines,n,i,o,s,r)}function UR(e,t,n,i,o,s,r){if(e.roadProfile==="R1_1L"||n-i[0]-i[1]<1)return;const a=tA(e.roadProfile),c=FR(t,n,i),l=i[0]>0?i[0]+Qs:0,u=i[1]>0?i[1]+Qs:0,h=n-l-u>=1?is(t,l,u):null;if(!Ac.has(e.roadProfile))if(a.length===1){const f=is(t,i[0],i[1]);r.lines.ribbon(f,-.1,.1,Zn,o,s)}else vl(r,c,h,0,.1,o,s);for(const f of a)vl(r,c,h,f,.08,o,s),vl(r,c,h,-f,.08,o,s)}function FR(e,t,n){const i=[];if(n[0]>0){const o=Math.min(t-n[1],n[0]+Qs);o-n[0]>=.5&&i.push(is(e,n[0],t-o))}if(n[1]>0){const o=Math.max(n[0]+Qs,t-n[1]-Qs);t-n[1]-o>=.5&&i.push(is(e,o,n[1]))}return i}function $p(e,t,n,i){return{hasStopLine:n>0,stopLineFromMouth:n,crosswalkFromMouth:qa,signalized:e?o_(t,e,i):!1,isJunction:e?.kind==="junction"}}function BR(e,t,n,i,o){if(e.kind==="rail"||e.elevationMode!=="ground")return;const s=je(t);if(s<1)return;const r=XA({edgeId:e.id,profile:e.roadProfile,length:s,onewayDirection:e.onewayDirection,medianStyle:e.medianStyle,ground:!0,sidewalkWidths:[ye[e.sidewalkLeft],ye[e.sidewalkRight]],ends:i});ZA(r,t,a=>_r(t,n,a),void 0,o)}function Kp(e,t,n){return!e||t.override==="no_crosswalk"||bc(n.get(t.id)??[])?0:e.kind==="junction"||e.kind==="pedestrian_crossing"?cR:0}function kR(e,t,n,i){if(i&&e.length>=3){const o=t(i)+Nn;for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length];n.tri(i,r,a,[o,t(r)+Nn,t(a)+Nn])}return}for(const[o,s,r]of gR(e)){const a=[e[o],e[s],e[r]].map(c=>t(c)+Nn);n.tri(e[o],e[s],e[r],a)}}function HR(e,t,n,i=!1,o){if(kR(e.carriageway,t,n.road,o),i){for(const s of e.sidewalkCorners)eR(s.inner,t,n.viaductVerts,n.viaductBarriers);return}for(const s of e.sidewalkCorners)for(let r=0;r<s.inner.length-1;r++){const[a,c,l,u]=[s.inner[r],s.inner[r+1],s.outer[r],s.outer[r+1]],[h,f,d,p]=[a,c,l,u].map(g=>t(g)+_i);n.sidewalk.tri(a,l,c,[h,d,f]),n.sidewalk.tri(l,u,c,[d,p,f])}}function qh(e,t){const n=Math.abs(e.angle-t.angle)%(Math.PI*2);return n>Math.PI?Math.PI*2-n:n}function v_(e,t){const n=hn(e.outward,t);return{p:n.point,angle:Math.atan2(n.tangent[1],n.tangent[0]),n:[-n.tangent[1],n.tangent[0]]}}function qp(e,t,n,i,o){const s=v_(e,t);if(i?.roadProfile==="R1_1L")return(i.onewayDirection==="backward"?i.to:i.from)===n?null:{kind:"stop_line",x:s.p[0],y:s.p[1],z:o(s.p),angle:s.angle,width:e.halfWidth*1.5};const r=e.halfWidth*.48,a=[s.p[0]+s.n[0]*r,s.p[1]+s.n[1]*r];return{kind:"stop_line",x:a[0],y:a[1],z:o(a),angle:s.angle,width:e.halfWidth*.85}}function Zp(e,t,n){const i=t.get(e);return i?i.surfaceAt??(o=>_r(i.pts,i.centerZs,o)):n}function zR(e,t,n,i,o){const s=e.arms[0],r=Math.cos(s.angle),a=Math.sin(s.angle),c=(o[0]-t.x)*r+(o[1]-t.y)*a,l=t.x+r*c,u=t.y+a*c,h=-a,f=r,d=Math.max(s.halfWidth+Math.max(s.sidewalkPlus,s.sidewalkMinus),...n.map(g=>Ge[g.roadProfile]*.5+Math.max(ye[g.sidewalkLeft],ye[g.sidewalkRight])));let p=$o(i,[l,u],t.z);for(const g of[-d,-d*.5,d*.5,d])p=Math.max(p,$o(i,[l+h*g,u+f*g],t.z));return p}function GR(e,t,n,i,o,s){if(e.kind==="dead_end"||e.kind==="waypoint"||e.kind==="none"||t.override==="no_crosswalk"||t.override==="none")return[];const r=e.arms.filter(c=>je(n.get(c.edgeId)?.base??[])>=aR);if(e.kind==="pedestrian_crossing"&&qh(e.arms[0],e.arms[1])>=Math.PI-Ec){if(r.length<e.arms.length)return[];const c=Math.max(...e.arms.map(d=>d.halfWidth)),l=[t.x,t.y],u=o(l),h=[];for(const d of e.arms){const p=Zp(d.edgeId,s,o),g=qp(d,Ku,t.id,i.get(d.edgeId),p);g&&h.push({decal:g,surfaceAt:p})}const f=d=>Math.max(o(d),u);return[{decal:{kind:"crosswalk",x:t.x,y:t.y,z:u,angle:e.arms[0].angle,width:c*1.9},surfaceAt:f},...h]}return r.flatMap(c=>{const l=Zp(c.edgeId,s,o),u=v_(c,c.trim+qa),h=[{decal:{kind:"crosswalk",x:u.p[0],y:u.p[1],z:l(u.p),angle:u.angle,width:c.halfWidth*1.9},surfaceAt:l}],f=qp(c,c.trim+qa+Ku,t.id,i.get(c.edgeId),l);return f&&h.push({decal:f,surfaceAt:l}),h})}function WR(e,t,n,i){for(const o of e.sidewalkCorners)for(let s=0;s<o.outer.length-1;s++){const r=o.outer[s],a=o.outer[s+1];M_(i.retainingWalls,t,r,a,n.zAt(r)+_i,n.zAt(a)+_i)}}function VR(e,t,n,i){const o=e.arms[0]?.angle??0,s=e.arms.reduce((a,c)=>Math.max(a,Math.hypot(c.mouth[0]-t.x,c.mouth[1]-t.y)),8),r=Math.max(6,s*1.35);i.unshift({kind:"scramble_crosswalk",x:t.x,y:t.y,z:n,angle:o+Math.PI/4,width:r},{kind:"scramble_crosswalk",x:t.x,y:t.y,z:n,angle:o-Math.PI/4,width:r})}function XR(e,t,n,i,o,s){return!s&&o!==void 0?o.zAt:!s&&e.kind==="pedestrian_crossing"&&e.arms.length===2&&qh(e.arms[0],e.arms[1])>=Math.PI-Ec&&!!i.surface?a=>zR(e,t,n,i,a):a=>hR(n,i,a,t.z)}function YR(e,t,n,i,o,s,r,a,c){const l=a?[]:GR(e,t,n,i,o,s),u=l.map(h=>h.decal);if(t.override==="scramble"&&!r){const h=u.length;VR(e,t,o([t.x,t.y]),u);for(let f=0;f<u.length-h;f++)l.unshift({decal:u[f],surfaceAt:o})}for(const h of l)rA([h.decal],c,void 0,h.surfaceAt);return u}function $R(e,t,n,i,o,s,r,a){const c=e.arms.map(g=>n.get(g.edgeId)).filter(g=>!!g);if(c.length>0&&c.every(g=>g.kind==="rail"))return{core:null,decals:[]};const l=s.get(t.id),u=bc(c),h=u||c.length>0&&c.every(g=>g.elevationMode==="custom"),f=XR(e,t,c,o,l,h);let d=null;if(e.carriageway.length>=3){d={nodeId:t.id,polygon:e.carriageway};const g=!h&&l===void 0?[t.x,t.y]:void 0;HR(e,f,a,u,g),!h&&o.surface&&l!==void 0&&WR(e,o.surface,l,a)}const p=YR(e,t,i,n,f,r,h,u,a.decals.data);return{core:d,decals:p}}function KR(e,t,n,i,o){if(!(!i||i.length===0||!o))return ka({cells:i,chunksX:o,corridors:i_(e,t,n)})}function qR(e){const t=new Map;for(const n of e){const i=t.get(n.from)??[];i.push(n),t.set(n.from,i);const o=t.get(n.to)??[];o.push(n),t.set(n.to,o)}return t}function ZR(e,t){const n=[];for(const[i,o]of e.edges){const s=t.get(i);!s||s.kind!=="road"||s.elevationMode!=="ground"||n.push({pts:o.centerline,halfWidth:Ge[s.roadProfile]*.5,hasMedian:Ac.has(s.roadProfile),sidewalkWidth:Math.max(ye[s.sidewalkLeft],ye[s.sidewalkRight])})}return n}function JR(e,t,n,i,o,s,r){const a=e.elevationMode==="ground"&&!!i.surface,c=Kw(n.base,oR),l=m_(c),u=RR(e,t,n,c,l,i,o,s,r),h=a?s.get(e.from):void 0,f=a?s.get(e.to):void 0,d=e.elevationMode==="ground"?DR(c,l,u,h,f):void 0;return{pts:c,cum:l,centerZs:u,surfaceAt:d}}function y_(e,t,n,i,o){const s=new Map(e.map(x=>[x.id,x])),r=new Map(t.map(x=>[x.id,x])),a=wc(e,t),c={cells:n,chunksX:i,surface:o??KR(e,t,a,n,i)},l=[...a.warnings,...jR(c.surface,e,t)],u={road:new Co,sidewalk:new Co,lines:new Co,decals:new Co,markings:{white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]},railSleepers:new Co,railTracks:new Co,viaductVerts:[],viaductBarriers:[],viaductPillars:[],viaductDecks:[],retainingWalls:[]},h=qR(t),f=ZR(a,r),d=Wb(e,t),p=bR(a,s,r,c),g=new Map,m=[],_=[];for(const[x,M]of a.edges){const b=r.get(x),w=b&&s.get(b.from),A=b&&s.get(b.to);if(!b||!w||!A)continue;IR(b,w,A,l);const I=[Kp(a.nodes.get(b.from),w,h),Kp(a.nodes.get(b.to),A,h)],E=JR(b,[w,A],M,c,h,p,d.get(x)),{pts:v,cum:C,centerZs:F,surfaceAt:U}=E;g.set(x,{pts:v,centerZs:F,surfaceAt:U}),OR(b,[w,A],M,v,C,F,c,u,I,h,f,p,d.get(x));const B=[$p(a.nodes.get(b.from),w,I[0],r),$p(a.nodes.get(b.to),A,I[1],r)];BR(b,v,F,B,u.markings)}for(const[x,M]of a.nodes){const b=s.get(x);if(!b)continue;const w=$R(M,b,r,a.edges,c,p,g,u);w.core&&_.push(w.core),m.push(...w.decals)}const S=QR(u.viaductPillars);return{layer1RoadVertices:new Float32Array(u.road.data),layer1SidewalkVertices:new Float32Array(u.sidewalk.data),layer2LineVertices:new Float32Array(u.lines.data),layer3DecalVertices:new Float32Array(u.decals.data),layer3MarkingVertices:new Float32Array(u.markings.white),layer3TintVertices:new Float32Array(u.markings.tintVertices),layer3TintColors:new Float32Array(u.markings.tintColors),medianPlanterVertices:new Float32Array(u.markings.planterVertices),medianPlanterColors:new Float32Array(u.markings.planterColors),railSleeperVertices:new Float32Array(u.railSleepers.data),railTrackVertices:new Float32Array(u.railTracks.data),viaductPillarCapVertices:new Float32Array(S),viaductStructureVertices:new Float32Array(u.viaductVerts),viaductBarriers:u.viaductBarriers,viaductPillars:u.viaductPillars,viaductDecks:u.viaductDecks,layer3DecalPlacements:m,intersectionCores:_,junctions:[...a.nodes.values()].map(x=>({nodeId:x.nodeId,kind:x.kind,arms:x.arms.map(M=>({edgeId:M.edgeId,trim:M.trim,angle:M.angle,bent:M.bent}))})),retainingWalls:u.retainingWalls,warnings:l}}function QR(e){const t=[];for(const n of e){const i=Math.min(n.zTop-.15,n.zBottom+1.85),o=n.x-n.w*.5,s=n.x+n.w*.5,r=n.y-n.d*.5,a=n.y+n.d*.5;t.push(o,i,r,s,i,r,s,i,a),t.push(o,i,r,s,i,a,o,i,a)}return t}function XH(e){return e==="CLIFF_RAMP"?"info":"warning"}function jR(e,t,n){if(!e)return[];const i=new Set([...t.map(s=>s.id),...n.map(s=>s.id)]),o=[];for(const s of e.cliffRamps)s.sourceIds.some(r=>i.has(r))&&(o.push({code:"CLIFF_RAMP",x:s.x,y:s.y}),s.grade>uR&&o.push({code:"STEEP_CLIFF_RAMP",x:s.x,y:s.y}));return o}const t2=1,e2=2,n2=4,i2=8;function o2(e,t,n,i){return(e?t2:0)|(t?e2:0)|(n?n2:0)|(i?i2:0)}const s2={3:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:-1},12:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:1},5:{x0:0,y0:-1,x1:0,y1:1,nx:-1,ny:0},10:{x0:0,y0:-1,x1:0,y1:1,nx:1,ny:0}},r2={1:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1}],14:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:1}],2:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1}],13:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:1}],4:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],11:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:1}],8:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}],7:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:1}],6:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1},{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],9:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1},{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}]},yl=6;function a2(e){const t=e&15,n=s2[t];if(n)return[{...n}];const i=[];for(const o of r2[t]??[])for(let s=0;s<yl;s++){const r=o.a0+(o.a1-o.a0)*s/yl,a=o.a0+(o.a1-o.a0)*(s+1)/yl,c=(r+a)*.5;i.push({x0:o.ox+Math.cos(r),y0:o.oy+Math.sin(r),x1:o.ox+Math.cos(a),y1:o.oy+Math.sin(a),nx:Math.cos(c)*o.sign,ny:Math.sin(c)*o.sign})}return i}function E_(e){let t=e>>>0;return()=>{t=t+1831565813|0;let n=Math.imul(t^t>>>15,1|t);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296}}const c2={R1_1L:7,R1_2L:8.5,R2_4L:12,R3_4L_MED:14,R4_6L_MED:17.5};function l2(e,t,n,i){if(t.elevationMode!=="custom")return!1;const o=e.terrainCells.length>0?We(e).evaluate(n,i).z:0;return(t.customHeightMeters??0)-o<=-2}function u2(e,t,n){let i={dist:1/0,nx:0,ny:1};for(let o=0;o<e.length-1;o++){const s=d2(t,n,e[o][0],e[o][1],e[o+1][0],e[o+1][1]);s.dist<i.dist&&(i=s)}return i}function h2(e,t,n,i,o,s){return e.geometryType!=="line"?!1:i<Math.min(t.x,n.x)-s||i>Math.max(t.x,n.x)+s||o<Math.min(t.y,n.y)-s||o>Math.max(t.y,n.y)+s}function Zh(e,t,n,i){let o=!1,s=1/0,r=0,a={nx:0,ny:1};const c=fs(e.nodes,e.edges);for(const l of e.edges){const u=t.get(l.from),h=t.get(l.to);if(!u||!h||l2(e,l,n,i))continue;const f=c2[l.roadProfile];if(h2(l,u,h,n,i,Math.max(f,s)+25))continue;const d=c.edges.get(l.id)?.centerline??vc(l,u,h),p=u2(d,n,i);p.dist<f&&(o=!0),p.dist<s&&(s=p.dist,r=f,a={nx:p.nx,ny:p.ny})}return{blocked:o,minRoadDist:s,minClearance:r,bestNormal:a}}function f2(e,t,n){let i=!1;for(let o=0,s=n.length-1;o<n.length;s=o++){const[r,a]=n[o],[c,l]=n[s];a>t!=l>t&&e<(c-r)*(t-a)/(l-a+1e-9)+r&&(i=!i)}return i}function d2(e,t,n,i,o,s){const r=o-n,a=s-i,c=r*r+a*a,l=c>1e-9?Math.max(0,Math.min(1,((e-n)*r+(t-i)*a)/c)):0,u=n+r*l,h=i+a*l,f=e-u,d=t-h,p=Math.hypot(f,d);return{dist:p,nx:p>1e-6?f/p:0,ny:p>1e-6?d/p:1}}function T_(e,t,n){let i;for(const o of e)f2(t,n,o.polygon)&&(!i||o.priority>i.priority||o.priority===i.priority&&o.id<i.id)&&(i=o);return i}function p2(e,t){const n=Math.atan2(-t,-e);return Math.round(n/(Math.PI/2))*(Math.PI/2)}function Mr(e,t,n,i){return[e*pe+(n+.5)*ie,t*pe+(i+.5)*ie]}const m2=1.5,Qa=.12,w_=.02,g2={office:[{value:"office_building",weight:62},{value:"commercial_building",weight:23},{value:"plaza_pavement",weight:8},{value:"park_greenery",weight:7}],commercial:[{value:"commercial_building",weight:58},{value:"office_building",weight:18},{value:"mansion_building",weight:10},{value:"plaza_pavement",weight:7},{value:"park_greenery",weight:7}],residential:[{value:"detached_house",weight:50},{value:"apartment_building",weight:25},{value:"mansion_building",weight:15},{value:"park_greenery",weight:10}],industrial:[{value:"warehouse",weight:70},{value:"office_building",weight:20},{value:"park_greenery",weight:10}],park:[{value:"park_greenery",weight:100}],plaza:[{value:"plaza_pavement",weight:100}],station:[{value:"station_complex",weight:100}]},_2={office_building:[{value:"flat_parapet",weight:75},{value:"stepped_crown",weight:25}],commercial_building:[{value:"flat_parapet",weight:85},{value:"shed",weight:15}],apartment_building:[{value:"gable",weight:50},{value:"hip",weight:30},{value:"shed",weight:20}],mansion_building:[{value:"flat_parapet",weight:85},{value:"stepped_crown",weight:15}],warehouse:[{value:"gable",weight:55},{value:"shed",weight:45}],detached_house:[{value:"gable",weight:45},{value:"hip",weight:35},{value:"shed",weight:20}],station_complex:[{value:"flat_parapet",weight:65},{value:"stepped_crown",weight:35}]},M2={office_building:[15132907,13949150,12633806,11055290,14343392],commercial_building:[15790579,15001321,14475493,15198183,14212580],apartment_building:[15197404,14473165,13617856,13948120],mansion_building:[15131354,14077892,13024688,14473942,12497572,13814466],warehouse:[10265519,9741240,6583435,11051678],detached_house:[16710083,16639626,15197668,14415103,16698835],station_complex:[14870768,13358561,13949150,15131354]},x2={flat_parapet:[6583435,4674921],stepped_crown:[4674921,3359061],gable:[10105874,3621201,1981066,1332013],hip:[8138002,3359061,4153874],shed:[4674921,5722958,1982639]},S2={gable:2.4,hip:2.4,shed:1.8,stepped_crown:2.2,flat_parapet:.4};function ja(e,t,n,i){let o=e*374761393+t*668265263+n*1442695041+i*2147483647|0;return o=(o^o>>13)*1274126177|0,(o^o>>16)>>>0}function A_(e,t){const n=e.reduce((o,s)=>o+s.weight,0);let i=t%n;for(const o of e){if(i<o.weight)return o.value;i-=o.weight}return e[0].value}function Jp(e){const t=(e??"").toLowerCase();return t.includes("station")?"station":t.includes("plaza")||t.includes("square")?"plaza":t.includes("park")||t.includes("green")?"park":t.includes("water")||t.includes("river")?"water":t.includes("res")||t.includes("house")||t.includes("suburb")?"residential":t.includes("ind")||t.includes("ware")||t.includes("factory")?"industrial":t.includes("com")||t.includes("shop")||t.includes("retail")?"commercial":t.includes("off")||t.includes("down")||t.includes("cbd")?"office":"commercial"}function v2(e,t,n,i,o,s,r){const a=we,c=t*a+i,l=n*a+o,u=T_(e.zoningAreas,s,r),h=Math.max(.4,u?.heightMultiplier??1),f=u?.id??"",d=e.tileRoles?.[`${c},${l}`];return d!==void 0?{role:Jp(d),zoneId:f,heightMultiplier:h}:u?{role:Jp(u.archetype),zoneId:f,heightMultiplier:h}:e.tileRoles!==void 0?{role:"plaza",zoneId:f,heightMultiplier:h}:{role:"commercial",zoneId:f,heightMultiplier:h}}function b_(e,t,n,i,o){if(!e)return{minZ:0,maxZ:0,centerZ:0};const s=i*.5,r=o*.5,a=[[t,n],[t-s,n-r],[t+s,n-r],[t-s,n+r],[t+s,n+r]];let c=1/0,l=-1/0;for(const[u,h]of a){const f=e.meshHeightAt(u,h);f<c&&(c=f),f>l&&(l=f)}return{minZ:c,maxZ:l,centerZ:e.meshHeightAt(t,n)}}function y2(e){return e==="detached_house"||e==="apartment_building"?"ground_house":e==="office_building"?"ground_lobby":"ground_shop"}const E2=60,Qp=3.2,jp=1.2,T2=5,w2=4;function A2(e,t){return e==="office_building"?(t>>3)%3===0?"mid_office_ribbon":"mid_office":e==="commercial_building"?(t>>3)%2===0?"mid_commercial_glass":"mid_office":e==="station_complex"?"mid_office":e==="mansion_building"||e==="apartment_building"?"mid_apartment":e==="warehouse"?"mid_warehouse":"mid_house"}function b2(e,t,n){const i=Math.max(.5,Math.min(2.5,t)),o=A2(e,n);if(e==="office_building"){const s=Math.floor(n/7)%T2===0?w2:0;return{floors:Math.max(2,Math.round((3+n%7)*i))+s,moduleId:o}}return e==="commercial_building"||e==="station_complex"||e==="mansion_building"?{floors:Math.max(2,Math.round((2+n%4)*i)),moduleId:o}:e==="apartment_building"||e==="warehouse"?{floors:1,moduleId:o}:{floors:n%2===0?1:0,moduleId:o}}function Jh(e,t,n,i,o,s){const r=[],c=e==="detached_house"||e==="apartment_building"||e==="mansion_building"?"base_stone":"base_concrete",l=Math.min(n-2,i-1.2);r.push({role:"base",moduleId:c,zBottom:l,height:i-l,repeatY:1,insetMeters:0});const u=e==="detached_house"||e==="apartment_building"?3.2:4;let h=i;if(r.push({role:"ground",moduleId:y2(e),zBottom:h,height:u,repeatY:1,insetMeters:0}),h+=u,e==="office_building"||e==="commercial_building"||e==="station_complex"){const _=s%3===0?2:1,S=_*3.4;r.push({role:"lower",moduleId:"lower_sign",zBottom:h,height:S,repeatY:_,insetMeters:.12}),h+=S}const f=b2(e,o,s),d=t==="flat_parapet"||t==="stepped_crown"?jp:0,p=Math.floor((E2-(h-i)-d+1e-6)/Qp),g=Math.min(f.floors,Math.max(0,p)),m=g*Qp;return r.push({role:"mid",moduleId:f.moduleId,zBottom:h,height:m,repeatY:g,insetMeters:e==="office_building"?.2:.1}),h+=m,(t==="flat_parapet"||t==="stepped_crown")&&r.push({role:"crown",moduleId:"crown_parapet",zBottom:h,height:jp,repeatY:1,insetMeters:t==="stepped_crown"?.65:.15}),r}function R_(e,t,n,i,o,s,r,a,c,l){const u=e.edges.length>0;for(let h=0;h<c;h++){const f=ja(h,Math.round(o),Math.round(s),l+11),d=ja(h,Math.round(s),Math.round(o),l+29),p=o+(f%1e3/1e3-.5)*(r-.8),g=s+(d%1e3/1e3-.5)*(a-.8);if(u){const m=Zh(e,t,p,g);if(m.blocked||m.minRoadDist<m.minClearance+.9)continue}n.push({x:p,y:g,z:i?i.meshHeightAt(p,g):0,rotationRad:f%360*Math.PI/180,scale:.8+d%81/100,scaleY:.4+(f>>8)%200/100})}}function R2(e,t,n,i,o,s,r){const a=we;if(t+s>a||n+r>a)return!1;for(let c=0;c<r;c++){const l=(n+c)*a+t;for(let u=0;u<s;u++){const h=l+u;if(e.blocked[h]||e.occupied[h]||e.roles[h]!==i||e.zoneIds[h]!==o)return!1}}return!0}function C2(e,t){return e==="office"?t%4===0?[[3,3],[3,2],[2,3],[2,2],[3,1],[1,3],[2,1],[1,2]]:t%2===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:[[2,2],[2,1],[1,2]]:t%3===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:t%2===0?[[2,2],[2,1],[1,2]]:[[2,1],[1,2]]}function I2(e,t,n,i,o){if(i!=="office"&&i!=="commercial"&&i!=="industrial"&&i!=="station")return[1,1];const s=e.zoneIds[n*we+t];for(const[r,a]of C2(i,o))if(R2(e,t,n,i,s,r,a))return[r,a];return[1,1]}const P2=["tetromino_l","tetromino_l","tetromino_t","tetromino_t","tetromino_z","rounded_barrel","rounded_barrel","box","box","box"],L2=["rounded_barrel","rounded_barrel","box","box","box","box","box","box","box","box"];function D2(e,t,n){if(e!=="office_building"&&e!=="commercial_building")return"box";const[i,o]=t,s=(n>>6)%10;return i>=2&&o>=2?P2[s]:L2[s]}function Qh(e,t,n,i){const o=n*.5,s=i*.5,r=Math.min(o,s)*.45;return[[e-o+r,t+s],[e+o-r,t+s],[e+o,t+s-r],[e+o,t-s+r],[e+o-r,t-s],[e-o+r,t-s],[e-o,t-s+r],[e-o,t+s-r]]}function N2(e,t,n,i,o){const s=n*.25,r=i*.25;return o==="tetromino_l"?[{x:e-s,y:t,w:n*.5,d:i},{x:e+s,y:t+r,w:n*.5,d:i*.5}]:o==="tetromino_t"?[{x:e,y:t-r,w:n,d:i*.5},{x:e,y:t+r,w:n*.5,d:i*.5}]:o==="tetromino_z"?[{x:e-s,y:t-r,w:n*.5,d:i*.5},{x:e+s,y:t+r,w:n*.5,d:i*.5},{x:e,y:t,w:n*.5,d:i*.5}]:[{x:e,y:t,w:n,d:i}]}function O2(e,t,n,i,o,s,r,a,c,l,u,h){if(l==="detached_house"){const f=i+((u>>8)%3-1)*.6,d=o+((u>>10)%3-1)*.6;return h&&R_(e,t,h,n,i,o,ie*.94,ie*.94,8+u%7,e.spec.seed+s*13+r*37),{x:f,y:d,w:5.4+u%15*.1,d:5.4+(u>>4)%15*.1}}return l==="apartment_building"?{x:i,y:o,w:8,d:5.8}:{x:i,y:o,w:Math.max(4,a*ie-2),d:Math.max(4,c*ie-2)}}function U2(e,t,n,i,o,s,r,a,c,l,u,h,f,d){const[p,g]=a,m=i*pe+(s+p*.5)*ie,_=o*pe+(r+g*.5)*ie,S=O2(e,t,n,m,_,s,r,p,g,c,h,d),{x,y:M,w:b,d:w}=B2(S.x,S.y,S.w,S.d,f),{minZ:A,centerZ:I}=b_(n,x,M,b,w),E=D2(c,a,h),v=E==="box"&&c!=="detached_house"?SC(x,M,b,w,f):void 0,C=E==="box"&&!v?A_(_2[c],h>>3):"flat_parapet",F=M2[c],U=x2[C],B=Jh(c,C,A,I,l,h).filter(K=>K.height>.05),Y=N2(x,M,b,w,E),W=q2(x,M,b,w,u,c,B,h,f,v,E.startsWith("tetromino_")?Y:void 0);return{kind:c,footprintShape:E,cx:i,cy:o,bx:s,by:r,x,y:M,w:b,d:w,baseZ:I,facingRad:u,colorHex:F[h%F.length],roofShape:C,roofHeight:S2[C],roofColorHex:U[(h>>5)%U.length],layers:B,collisionParts:Y,...v?{footprintPolygon:v}:{},...W?{projectingSigns:W}:{}}}const tm=[15680580,3900150,16096779,1096065,14870768,15485081];function F2(e,t){const n=t.clearanceHalf;if(n===void 0)return;const i=Cc(e.x,e.y,t);if(i.dist<=1e-4||i.dist>=n+Math.max(e.w,e.d)*.5)return;const o=(e.x-i.x)/i.dist,s=(e.y-i.y)/i.dist,r=Math.abs(o)>=Math.abs(s),a=r?e.w:e.d,c=Math.abs(r?e.x-i.x:e.y-i.y)-a*.5,l=Math.min(n-c,a-4);l<=.01||(r?(e.w-=l,e.x+=Math.sign(o)*l*.5):(e.d-=l,e.y+=Math.sign(s)*l*.5))}function B2(e,t,n,i,o){const s={x:e,y:t,w:n,d:i};for(const r of o)r.clearanceHalf!==void 0&&F2(s,r);return s}function k2(e,t,n,i){for(const o of i)if(Cc(e,t,o).dist<=n)return!0;return!1}const Rc=1,jh=.18;function H2(e,t,n,i,o){const s=(o>>9)%5===0?1:2+(o>>10)%2,r=1.35,a=.25,c=[];for(let l=0;l<s;l++)c.push({x:e,y:t,zBottom:n+l*(r+a),height:r,width:Rc,depth:.28,angleRad:i,colorHex:tm[(o>>4+l*3)%tm.length]});return c}function C_(e,t,n){let i=1/0;for(const o of n){const s=Cc(e,t,o).dist;s<i&&(i=s)}return i}function z2(e,t){if(t<=.001)return e.map(([r,a])=>[r,a]);let n=0,i=0;for(const[r,a]of e)n+=r,i+=a;n/=e.length,i/=e.length;let o=.5;for(const[r,a]of e)o=Math.max(o,Math.hypot(r-n,a-i));const s=Math.max(.25,1-t/o);return e.map(([r,a])=>[n+(r-n)*s,i+(a-i)*s])}function G2(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t}function W2(e,t,n){const i=t[0]-e[0],o=t[1]-e[1],s=Math.hypot(i,o);return s<1e-6?[1,0]:n?[o/s,-i/s]:[-o/s,i/s]}function V2(e,t,n,i){if(e.length<3||i.length===0)return null;const o=z2(e,t),s=G2(o)>=0;let r=null;for(let f=0;f<o.length;f++){const d=o[f],p=o[(f+1)%o.length],g=Math.hypot(p[0]-d[0],p[1]-d[1]);if(g<1.5)continue;const m=(d[0]+p[0])*.5,_=(d[1]+p[1])*.5,S=C_(m,_,i);if(!r||S<r.dist){const[x,M]=W2(d,p,s);r={mx:m,my:_,nx:x,ny:M,len:g,dist:S}}}if(!r)return null;const a=-r.ny,c=r.nx,l=Math.max(0,r.len*.5-1.2),u=((n>>11)%3-1)*Math.min(1.5,l),h=Rc*.5-jh;return{sx:r.mx+a*u+r.nx*h,sy:r.my+c*u+r.ny*h,angleRad:Math.atan2(r.ny,r.nx)}}function X2(e,t,n,i){return e.some((o,s)=>s!==i&&Math.abs(t-o.x)<o.hw-.05&&Math.abs(n-o.y)<o.hd-.05)}function Y2(e,t,n){const i=e[t],o=[[i.x+i.hw,i.y,1,0,i.hd*2],[i.x-i.hw,i.y,-1,0,i.hd*2],[i.x,i.y+i.hd,0,1,i.hw*2],[i.x,i.y-i.hd,0,-1,i.hw*2]];let s=null;for(const[r,a,c,l,u]of o){if(X2(e,r+c*.2,a+l*.2,t))continue;const h=C_(r,a,n);(!s||h<s.dist)&&(s={mx:r,my:a,nx:c,ny:l,span:u,dist:h})}return s}function $2(e,t,n,i){if(e.length===0||i.length===0)return null;const o=e.map(l=>({x:l.x,y:l.y,hw:Math.max(1.2,l.w-t*2)*.5,hd:Math.max(1.2,l.d-t*2)*.5}));let s=null;for(let l=0;l<o.length;l++){const u=Y2(o,l,i);u&&(!s||u.dist<s.dist)&&(s=u)}if(!s)return null;const r=Math.max(0,s.span*.5-1.2),a=((n>>11)%3-1)*Math.min(1.5,r),c=Rc*.5-jh;return{sx:s.mx+-s.ny*a+s.nx*c,sy:s.my+s.nx*a+s.ny*c,angleRad:Math.atan2(s.ny,s.nx)}}function K2(e,t,n,i,o,s,r){const a=Math.round(Math.cos(o)),c=Math.round(Math.sin(o)),l=Math.abs(a)>=Math.abs(c),u=l?Math.sign(a)||1:0,h=l?0:Math.sign(c)||1,f=Rc*.5-jh,d=(l?n:i)*.5-s+f,p=Math.max(.5,(l?i:n)*.25),g=((r>>11)%3-1)*p*.6;return{sx:e+u*d+(l?0:g),sy:t+h*d+(l?g:0),angleRad:Math.atan2(h,u)}}function q2(e,t,n,i,o,s,r,a,c,l,u){if(s==="detached_house"||s==="warehouse")return;const h=r.find(_=>_.role==="lower"),f=h??r.find(_=>_.role==="ground");if(!f||(a>>7)%10>=8||!k2(e,t,Math.max(n,i)*.5+18,c))return;const d=h?h.zBottom+.25:f.zBottom+f.height+.25,p=l&&l.length>=3?V2(l,f.insetMeters,a,c):null,g=!p&&u&&u.length>0?$2(u,f.insetMeters,a,c):null,m=p??g??K2(e,t,n,i,o,f.insetMeters,a);return H2(m.sx,m.sy,d,m.angleRad,a)}function Z2(e,t,n,i,o,s,r){if(Math.abs(n-i)<.5)return;const c=(o+1)*me,l=s*me,u=o*bt+bt-1,h=(o+1)*bt,f=me,d=n>i?1:-1;for(let p=0;p<bt;p++){const g=s*bt+p;t.isRamp(u,g)||t.isRamp(h,g)||e.push({x0:c,y0:l+p*r,x1:c,y1:l+(p+1)*r,zBottom:Math.min(n,i),zTop:Math.max(n,i),batterX:d*f,batterY:0})}}function J2(e,t,n,i,o,s,r){if(Math.abs(n-i)<.5)return;const c=o*me,l=(s+1)*me,u=s*bt+bt-1,h=(s+1)*bt,f=me,d=n>i?1:-1;for(let p=0;p<bt;p++){const g=o*bt+p;t.isRamp(g,u)||t.isRamp(g,h)||e.push({x0:c+p*r,y0:l,x1:c+(p+1)*r,y1:l,zBottom:Math.min(n,i),zTop:Math.max(n,i),batterX:0,batterY:d*f})}}function Q2(e,t,n,i,o,s,r,a){const c=o*s+i,l=t.terrainCells[c];if(l){if(i+1<s&&!l.slopeEast){const u=t.terrainCells[c+1];u&&Z2(e,n,l.z,u.z,i,o,a)}if(o+1<r&&!l.slopeSouth){const u=t.terrainCells[c+s];u&&J2(e,n,l.z,u.z,i,o,a)}}}function j2(e,t){if(!t||e.terrainCells.length===0)return[];const n=e.spec.chunksX*Pn,i=e.spec.chunksY*Pn,o=me/bt,s=[];for(let r=0;r<i;r++)for(let a=0;a<n;a++)Q2(s,e,t,a,r,n,i,o);return s}function I_(e,t,n){const i=Math.max(0,Math.min(1,n)),o=Math.round((e>>16&255)*(1-i)+(t>>16&255)*i),s=Math.round((e>>8&255)*(1-i)+(t>>8&255)*i),r=Math.round((e&255)*(1-i)+(t&255)*i);return o<<16|s<<8|r}function tf(e,t,n){const i=.5+.5*Math.sin(e*.03+n%17)*Math.cos(t*.03-n%13);return I_(4153874,5078031,i)}function P_(e,t,n){const i=.5+.5*Math.sin(e*.04+n%11)*Math.cos(t*.04+n%7);return I_(13358561,14870768,i)}function em(e,t,n,i,o,s){if(!e)return{z:s,zNW:s,zNE:s,zSW:s,zSE:s};const r=i*.5,a=o*.5;return{z:e.meshHeightAt(t,n)+s,zNW:e.meshHeightAt(t-r,n-a)+s,zNE:e.meshHeightAt(t+r,n-a)+s,zSW:e.meshHeightAt(t-r,n+a)+s,zSE:e.meshHeightAt(t+r,n+a)+s}}function L_(e,t,n,i,o,s){const r=o-n,a=s-i,c=r*r+a*a,l=c>1e-6?Math.max(0,Math.min(1,((e-n)*r+(t-i)*a)/c)):0;return Math.hypot(e-(n+r*l),t-(i+a*l))}function D_(e,t){let n=1/0,i=-1/0,o=1/0,s=-1/0;for(const[r,a]of e)r<n&&(n=r),r>i&&(i=r),a<o&&(o=a),a>s&&(s=a);return{minX:n-t,maxX:i+t,minY:o-t,maxY:s+t}}function Ls(e,t,n){let i=!1;for(let o=0,s=n.length-1;o<n.length;s=o++){const[r,a]=n[o],[c,l]=n[s];a>t!=l>t&&e<(c-r)*(t-a)/(l-a+1e-12)+r&&(i=!i)}return i}function tC(e,t,n,i,o,s){if(e+n<s.minX||e-n>s.maxX||t+i<s.minY||t-i>s.maxY)return!1;const r=s.polygon;if(Ls(e,t,r)||Ls(e-n,t-i,r)||Ls(e+n,t-i,r)||Ls(e-n,t+i,r)||Ls(e+n,t+i,r))return!0;for(let a=0,c=r.length-1;a<r.length;c=a++)if(L_(e,t,r[c][0],r[c][1],r[a][0],r[a][1])<=o)return!0;return!1}function eC(e,t,n,i,o,s){if(e+n<s.minX||e-n>s.maxX||t+i<s.minY||t-i>s.maxY)return!1;const r=s.halfWidth+o,a=s.points;for(let c=0;c+1<a.length;c++)if(L_(e,t,a[c][0],a[c][1],a[c+1][0],a[c+1][1])<=r)return!0;return!1}function nm(e,t,n,i,o){if(!e)return!1;const s=Math.hypot(i,o);for(const r of e.edges)if(eC(t,n,i,o,s,r))return!0;for(const r of e.junctions)if(tC(t,n,i,o,s,r))return!0;return!1}function nC(e,t,n){const i=[];for(const[o,s]of e.edges){const r=t.get(o);if(!r||r.kind!=="road"||s.centerline.length<2)continue;const a=s.centerline[Math.floor(s.centerline.length/2)],c=n?n.heightAt(a[0],a[1]):0;if(lR(r,c)!=="ground")continue;const l=ti(r.roadProfile);i.push({points:s.centerline,halfWidth:l,...D_(s.centerline,l)})}return i}function iC(e,t){const n=[];for(const i of e.nodes.values()){if(i.carriageway.length<3)continue;i.arms.some(s=>t.get(s.edgeId)?.elevationMode!=="viaduct")&&n.push({polygon:i.carriageway,...D_(i.carriageway,0)})}return n}function oC(e,t){const n=wc(e.nodes,e.edges),i=new Map(e.edges.map(o=>[o.id,o]));return{edges:nC(n,i,t),junctions:iC(n,i)}}function ef(e,t,n,i,o,s,r,a,c){const l=em(e,n,i,o,s,r),u=Math.max(l.zNW,l.zNE,l.zSW,l.zSE)-Math.min(l.zNW,l.zNE,l.zSW,l.zSE),h=nm(c,n,i,o*.5,s*.5);if(!h&&(!e||u<=.05)){t.push({x:n,y:i,...l,w:o,d:s,colorHex:a});return}const f=h?2:2.5,d=Math.max(1,Math.round(o/f)),p=Math.max(1,Math.round(s/f)),g=o/d,m=s/p,_=n-o*.5,S=i-s*.5;for(let x=0;x<p;x++)for(let M=0;M<d;M++){const b=_+(M+.5)*g,w=S+(x+.5)*m;if(h&&nm(c,b,w,g*.5,m*.5))continue;const A=em(e,b,w,g,m,r);t.push({x:b,y:w,...A,w:g,d:m,colorHex:a})}}function sC(e,t,n){if(!e)return!1;if(e.evaluate(t,n).slopeRadians>.25)return!0;const{minZ:i,maxZ:o}=b_(e,t,n,ie*.9,ie*.9);return o-i>=1.5}const rC=new Set(["paint_shop","crusher"]),aC=6;function cC(e,t,n,i,o){const s=we,r=ie,a=aC;for(const c of e.objects??[]){if(!rC.has(c.kind))continue;const l=Math.max(0,Math.floor((c.x-a)/r)-t*s),u=Math.min(s-1,Math.floor((c.x+a)/r)-t*s),h=Math.max(0,Math.floor((c.y-a)/r)-n*s),f=Math.min(s-1,Math.floor((c.y+a)/r)-n*s);for(let d=h;d<=f;d++){const p=d*s;for(let g=l;g<=u;g++)i[p+g]=1,o[p+g]=1}}}function lC(e,t,n,i,o,s,r,a){const c=r*we+s,[l,u]=Mr(i,o,s,r),h=Zh(e,n,l,u),f=sC(t,l,u),d=v2(e,i,o,s,r,l,u);a.roles[c]=d.role,a.zoneIds[c]=d.zoneId,a.heightMults[c]=d.heightMultiplier,a.graphBlocked[c]=h.blocked?1:0,a.steepSlope[c]=f?1:0,a.blocked[c]=h.blocked||d.role!=="water"&&d.role!=="plaza"&&f?1:0,a.facings[c]=p2(h.bestNormal.nx,h.bestNormal.ny)}function uC(e,t,n,i,o){const s=we,r=s*s,a={blocked:new Uint8Array(r),graphBlocked:new Uint8Array(r),steepSlope:new Uint8Array(r),occupied:new Uint8Array(r),roles:new Array(r).fill("plaza"),zoneIds:new Array(r).fill(""),heightMults:new Float32Array(r),facings:new Float32Array(r),surfaceKinds:new Array(r).fill("plaza")};for(let c=0;c<s;c++)for(let l=0;l<s;l++)lC(e,t,n,i,o,l,c,a);return cC(e,i,o,a.blocked,a.graphBlocked),a}function im(e,t,n,i,o,s,r,a,c,l){const u=a*we+r;if(i.occupied[u]=1,i.surfaceKinds[u]="park",!l.includeVisualDetails)return;const[h,f]=Mr(o,s,r,a);ef(n,l.parkPads,h,f,ie,ie,Qa,tf(h,f,e.spec.seed),l.carriagewayMask),R_(e,t,l.grassClumps,n,h,f,ie*.96,ie*.96,18+c%13,e.spec.seed+r*17+a*31),nb({cx:h,cy:f,size:ie,seed:e.spec.seed,isClear:(d,p)=>hC(e,t,d,p),groundAt:(d,p)=>(n?n.meshHeightAt(d,p):0)+Qa},l.parkTrees)}function hC(e,t,n,i){if(e.edges.length===0)return!0;const o=Zh(e,t,n,i);return!o.blocked&&o.minRoadDist>=o.minClearance+m2}function Ra(e,t,n,i,o,s,r,a){if(!a.includeVisualDetails)return;const[c,l]=r,u=c*ie,h=l*ie,f=n*pe+(o+c*.5)*ie,d=i*pe+(s+l*.5)*ie;ef(t,a.plazaPads,f,d,u,h,Qa,P_(f,d,e.spec.seed),a.carriagewayMask)}function fC(e,t,n,i,o,s,r){const a=s*we+o;t.occupied[a]=1,t.surfaceKinds[a]="water";const[c,l]=Mr(n,i,o,s);ef(e,r.waterPads,c,l,ie,ie,w_,165063)}function Ca(e,t,n,i,o){const s=we;for(let r=0;r<i[1];r++){const a=(n+r)*s+t;for(let c=0;c<i[0];c++)e.occupied[a+c]=1,e.surfaceKinds[a+c]=o}}function Cc(e,t,n){const i=n.x1-n.x0,o=n.y1-n.y0,s=i*i+o*o,r=s>1e-6?Math.max(0,Math.min(1,((e-n.x0)*i+(t-n.y0)*o)/s)):0,a=n.x0+i*r,c=n.y0+o*r;return{x:a,y:c,dist:Math.hypot(e-a,t-c)}}function dC(e,t,n,i,o,s){const r=[];for(let a=0;a<e.length;a++){const c=e[a],l=e[(a+1)%e.length],u=(c[0]-t)*i+(c[1]-n)*o-s,h=(l[0]-t)*i+(l[1]-n)*o-s;if(u<=0&&r.push(c),u<=0&&h>0||u>0&&h<=0){const f=u/(u-h);r.push([c[0]+(l[0]-c[0])*f,c[1]+(l[1]-c[1])*f])}}return r}function pC(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return Math.abs(t)*.5}function mC(e,t,n,i){let o=n,s=0,r=0;for(const a of i){const c=Math.hypot(a.x1-a.x0,a.y1-a.y0);if(c<1)continue;const l=(a.x1-a.x0)/c,u=(a.y1-a.y0)/c;if(Math.abs(l)<=.12||Math.abs(u)<=.12)continue;const h=Cc(e,t,a);h.dist>=o||h.dist<.5||(o=h.dist,s=(h.x-e)/h.dist,r=(h.y-t)/h.dist)}return s!==0||r!==0?{nx:s,ny:r}:null}const gC=Math.PI/6,_C=2,om=4;function MC(e,t,n,i,o){const s=e[0]-t[0],r=e[1]-t[1],a=n[0]-t[0],c=n[1]-t[1],l=Math.hypot(s,r),u=Math.hypot(a,c);if(l<1e-4||u<1e-4){o.push([t[0],t[1]]);return}const h=Math.max(-1,Math.min(1,(s*a+r*c)/(l*u)));if(Math.acos(h)>i+1e-6){o.push([t[0],t[1]]);return}const f=Math.min(_C,l*.35,u*.35),d=t[0]+s/l*f,p=t[1]+r/l*f,g=t[0]+a/u*f,m=t[1]+c/u*f;for(let _=0;_<=om;_++){const S=_/om,x=1-S;o.push([x*x*d+2*x*S*t[0]+S*S*g,x*x*p+2*x*S*t[1]+S*S*m])}}function xC(e,t=gC){const n=e.length;if(n<3)return e.map(([o,s])=>[o,s]);const i=[];for(let o=0;o<n;o++)MC(e[(o-1+n)%n],e[o],e[(o+1)%n],t,i);return i}function SC(e,t,n,i,o){const s=mC(e,t,Math.max(n,i)*.5+18,o);if(!s)return;const r=n*.5,a=i*.5,c=[[e-r,t+a],[e+r,t+a],[e+r,t-a],[e-r,t-a]];let l=1/0,u=-1/0;for(const[d,p]of c){const g=(d-e)*s.nx+(p-t)*s.ny;l=Math.min(l,g),u=Math.max(u,g)}const h=u-Math.min(3.8,(u-l)*.35),f=dC(c,e,t,s.nx,s.ny,h);if(!(f.length<3||pC(f)<n*i*.45))return xC(f)}function vC(e,t,n,i){const o=i.x-n.x,s=i.y-n.y,r=o*o+s*s;if(r<1e-6)return 1/0;const a=Math.max(0,Math.min(1,((e-n.x)*o+(t-n.y)*s)/r));return Math.hypot(e-(n.x+o*a),t-(n.y+s*a))}function N_(e,t,n,i){for(const o of e.edges){if(o.kind!=="rail")continue;const s=t.get(o.from),r=t.get(o.to);if(!s||!r||vC(n,i,s,r)>9)continue;const a=Math.abs(r.x-s.x)>=Math.abs(r.y-s.y);let c=8;o.elevationMode==="viaduct"?c=rs(o.viaductHeightMeters):o.elevationMode==="custom"&&(c=o.customHeightMeters??8);const l=Za(o.roadProfile),u=r.x-s.x,h=r.y-s.y,f=Math.max(1e-6,u*u+h*h),d=Math.max(0,Math.min(1,((n-s.x)*u+(i-s.y)*h)/f));return{offset:c,alongX:a,railHalfWidth:l,railCenterX:s.x+u*d,railCenterY:s.y+h*d}}return null}function yC(e,t,n,i,o){for(const s of o){const[r,a]=Mr(n,i,s.bx,s.by),c=N_(e,t,r,a);if(c)return c}return null}function EC(e,t,n,i,o,s,r,a){const c=i.railHalfWidth+1.2,l=e+i.offset,u=5.2,h=c+r*.5,f=i.alongX?{x:o,y:s-h,w:t,d:r}:{x:o-h,y:s,w:r,d:n},d=i.alongX?{x:o,y:s+h,w:t,d:r}:{x:o+h,y:s,w:r,d:n},p=Jh("station_complex","flat_parapet",e,e,1,a),g=p.find(A=>A.role==="base"),m=p.find(A=>A.role==="ground"),_=m.zBottom+m.height,S=l-.8,x=2+a%4,M=x*3.2,b=l+u+1.4,w=[g,m];return S>_+.1&&w.push({role:"lower",moduleId:"lower_sign",zBottom:_,height:S-_,repeatY:1,insetMeters:.12}),w.push({role:"lower",moduleId:"base_stone",zBottom:S,height:.8,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:f},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:d},{role:"lower",moduleId:"lower_sign",zBottom:l+u,height:1.4,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:b,height:M,repeatY:x,insetMeters:.3},{role:"crown",moduleId:"crown_parapet",zBottom:b+M,height:1.2,repeatY:1,insetMeters:.35}),w}function TC(e,t,n,i,o,s,r,a,c){if(e+t-.8>e+3)return[{x:s,y:r,w:a,d:c}];const u=n+i*.5;return o?[{x:s,y:r-u,w:a,d:i},{x:s,y:r+u,w:a,d:i}]:[{x:s-u,y:r,w:i,d:c},{x:s+u,y:r,w:i,d:c}]}function wC(e,t,n,i,o,s){const r=ie;let a=1/0,c=-1/0,l=1/0,u=-1/0;for(const v of i)a=Math.min(a,v.bx),c=Math.max(c,v.bx),l=Math.min(l,v.by),u=Math.max(u,v.by);const h=t*pe+(a+c+1)*.5*r,f=n*pe+(l+u+1)*.5*r,d=Math.max(8,(c-a+1)*r-1.2),p=Math.max(8,(u-l+1)*r-1.2),g=e?e.meshHeightAt(h,f):0,m=ja(t*31+a,n*31+l,i.length,s);if(!o){const v=Jh("station_complex","flat_parapet",g,g,1,m);return{kind:"station_complex",footprintShape:"box",cx:t,cy:n,bx:a,by:l,x:h,y:f,w:d,d:p,baseZ:g,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:v,collisionParts:[{x:h,y:f,w:d,d:p}]}}const _=o.railHalfWidth+1.2,S=Math.max(1.8,((o.alongX?p:d)-_*2)*.5),x=_*2+S*2,M=o.alongX?h:o.railCenterX,b=o.alongX?o.railCenterY:f,w=o.alongX?d:Math.max(d,x),A=o.alongX?Math.max(p,x):p,I=TC(g,o.offset,_,S,o.alongX,M,b,w,A),E=EC(g,w,A,o,M,b,S,m);return{kind:"station_complex",footprintShape:"box",cx:t,cy:n,bx:a,by:l,x:M,y:b,w,d:A,baseZ:g,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:E,collisionParts:I}}function O_(e,t,n,i,o,s,r){const a=we;if(s<0||r<0||s>=a||r>=a)return!1;const c=r*a+s;if(n.occupied[c]||n.roles[c]!=="station"||n.steepSlope[c])return!1;if(!n.graphBlocked[c])return!0;const[l,u]=Mr(i,o,s,r);return N_(e,t,l,u)!==null}function AC(e,t,n,i,o,s,r,a){const c=we,l=[],u=[{bx:s,by:r}];for(a[r*c+s]=1;u.length>0;){const h=u.pop();l.push(h);for(const[f,d]of[[1,0],[-1,0],[0,1],[0,-1]]){const p=h.bx+f,g=h.by+d;if(!O_(e,t,n,i,o,p,g))continue;const m=g*c+p;a[m]||(a[m]=1,u.push({bx:p,by:g}))}}return l}function bC(e,t,n,i,o,s,r){for(const a of s)Ca(n,a.bx,a.by,[1,1],"plaza"),Ra(e,t,i,o,a.bx,a.by,[1,1],r)}function RC(e,t,n,i,o,s,r){const a=we,c=new Uint8Array(a*a);for(let l=0;l<a;l++)for(let u=0;u<a;u++){if(c[l*a+u]||!O_(e,t,i,o,s,u,l))continue;const h=AC(e,t,i,o,s,u,l,c);if(bC(e,n,i,o,s,h,r),r.skipBuildings)continue;const f=yC(e,t,o,s,h);r.buildings.push(wC(n,o,s,h,f,e.spec.seed))}}function CC(e,t,n,i,o,s,r,a,c){const l=we,u=a*l+r;if(i.occupied[u])return;const h=i.roles[u],f=ja(o*l+r,s*l+a,h.length,e.spec.seed);if(i.graphBlocked[u]){Ca(i,r,a,[1,1],"plaza"),Ra(e,n,o,s,r,a,[1,1],c);return}if(h==="water"){fC(n,i,o,s,r,a,c);return}if(i.steepSlope[u]){im(e,t,n,i,o,s,r,a,f,c);return}const d=A_(g2[h],f);if(d==="park_greenery"){im(e,t,n,i,o,s,r,a,f,c);return}if(d==="plaza_pavement"){Ca(i,r,a,[1,1],"plaza"),Ra(e,n,o,s,r,a,[1,1],c);return}const p=I2(i,r,a,h,f);Ca(i,r,a,p,"plaza"),Ra(e,n,o,s,r,a,p,c),c.skipBuildings||c.buildings.push(U2(e,t,n,o,s,r,a,p,d,i.heightMults[u],i.facings[u],f,c.roadSegments,c.includeVisualDetails?c.grassClumps:void 0))}function oa(e,t,n){const i=Math.max(0,Math.min(e.length-1,n)),o=e[i];return o[Math.max(0,Math.min(o.length-1,t))]}function IC(e,t,n,i){return e==="plaza"?P_(t,n,i):tf(t,n,i)}function PC(e,t,n,i,o){const s=[oa(n,i,o),oa(n,i+1,o),oa(n,i,o+1),oa(n,i+1,o+1)],r=o2(s[0]==="water",s[1]==="water",s[2]==="water",s[3]==="water");if(r===0)return null;const a=ie,c=(i+1)*a,l=(o+1)*a,u=a*.5,h=[[c-u,l-u],[c+u,l-u],[c-u,l+u],[c+u,l+u]],f=(_,S)=>t?t.meshHeightAt(_,S):0,d=h.map(([_,S])=>f(_,S)),p=s.findIndex(_=>_!=="water"),g=p>=0?IC(s[p],h[p][0],h[p][1],e.spec.seed):tf(c,l,e.spec.seed),m=f(c,l);return{cx:c,cy:l,size:a,mask:r,mode:s.includes("park")?"park_curve":"plaza_wall",zLand:m+Qa,zWater:m+w_,zCorners:d,landColorHex:g}}function LC(e,t,n){const i=n.surfaceGrid;if(!i||i.length===0)return;const o=i[0].length,s=i.length;for(let r=-1;r<s;r++)for(let a=-1;a<o;a++){const c=PC(e,t,i,a,r);c&&n.dualWaterCells.push(c)}}function DC(e,t,n,i){const o=i.surfaceGrid;if(!o)return;const s=we;for(let r=0;r<s;r++){const a=r*s,c=o[n*s+r];for(let l=0;l<s;l++)c[t*s+l]=e.surfaceKinds[a+l]}}function U_(e,t,n,i,o,s){const r=we,a=uC(e,t,n,i,o);RC(e,n,t,a,i,o,s);for(let c=0;c<r;c++)for(let l=0;l<r;l++)CC(e,n,t,a,i,o,l,c,s);DC(a,i,o,s)}function nf(e,t){const n=[];for(const i of e.edges){if(i.kind!=="road")continue;const o=t.get(i.from),s=t.get(i.to);if(!o||!s)continue;const r=[{x:o.x,y:o.y},...(i.controlPoints??[]).map(([c,l])=>({x:c,y:l})),{x:s.x,y:s.y}],a=i.elevationMode==="viaduct"?void 0:ti(i.roadProfile)+Math.max(ye[i.sidewalkLeft],ye[i.sidewalkRight])+2;for(let c=0;c+1<r.length;c++)n.push({x0:r[c].x,y0:r[c].y,x1:r[c+1].x,y1:r[c+1].y,clearanceHalf:a})}return n}function Ic(e,t){const n=t?.includeVisualDetails??!0,i=e.terrainCells.length>0?We(e):void 0,o=new Map(e.nodes.map(a=>[a.id,a])),s=e.precomputed,r={includeVisualDetails:n,roadSegments:s?.roadSegments??nf(e,o),carriagewayMask:n?oC(e,i):void 0,buildings:[],parkPads:[],plazaPads:[],waterPads:[],waterShoreCurves:[],dualWaterCells:s?.dualWaterCells?s.dualWaterCells.slice():[],grassClumps:[],parkTrees:[],retainingWalls:n?j2(e,i):[],surfaceGrid:n?Array.from({length:e.spec.chunksY*we},()=>Array(e.spec.chunksX*we).fill("plaza")):null};for(let a=0;a<e.spec.chunksY;a++)for(let c=0;c<e.spec.chunksX;c++)U_(e,i,o,c,a,r);return s?.dualWaterCells||LC(e,i,r),r.surfaceGrid=null,r}function NC(e){const t=e.terrainCells.length>0?We(e):void 0,n=new Map(e.nodes.map(o=>[o.id,o])),i={includeVisualDetails:!1,skipBuildings:!0,roadSegments:e.precomputed?.roadSegments??nf(e,n),buildings:[],parkPads:[],plazaPads:[],waterPads:[],grassClumps:[],parkTrees:[],surfaceGrid:Array.from({length:e.spec.chunksY*we},()=>Array(e.spec.chunksX*we).fill("plaza"))};for(let o=0;o<e.spec.chunksY;o++)for(let s=0;s<e.spec.chunksX;s++)U_(e,t,n,s,o,i);return i.surfaceGrid??[]}function OC(e){const t=e.terrainCells.length>0?We(e):void 0,n=new Map(e.nodes.map(r=>[r.id,r])),i=nf(e,n),o=Ic({...e,precomputed:void 0}),s=e.objects?.map(r=>r.heightMode==="manual"||!t?r:{...r,z:t.meshHeightAt(r.x,r.y)});return{...e,...s?{objects:s}:{},precomputed:{objectZPrebaked:!0,roadSegments:i,dualWaterCells:o.dualWaterCells}}}function F_(e,t,n,i,o){if(o==="rounded_barrel")return Qh(e,t,n,i);const s=n*.5,r=i*.5;return[[e-s,t+r],[e+s,t+r],[e+s,t-r],[e-s,t-r]]}function B_(e,t){if(t<=.001)return e.map(([r,a])=>[r,a]);let n=0,i=0;for(const[r,a]of e)n+=r,i+=a;n/=e.length,i/=e.length;let o=.5;for(const[r,a]of e)o=Math.max(o,Math.hypot(r-n,a-i));const s=Math.max(.25,1-t/o);return e.map(([r,a])=>[n+(r-n)*s,i+(a-i)*s])}function k_(e,t){return t.customBox?[t.customBox]:e.footprintShape.startsWith("tetromino_")&&e.collisionParts.length>0?e.collisionParts:[{x:e.x,y:e.y,w:e.w,d:e.d}]}function H_(e,t,n){if(!t.customBox&&e.footprintPolygon&&e.footprintPolygon.length>=3)return B_(e.footprintPolygon,t.insetMeters);const i=Math.max(1.2,n.w-t.insetMeters*2),o=Math.max(1.2,n.d-t.insetMeters*2),s=t.customBox?"box":e.footprintShape;return F_(n.x,n.y,i,o,s)}function of(e){const t=e.layers[e.layers.length-1];return t?t.zBottom+t.height:e.baseZ}function z_(e){const t=e.layers[e.layers.length-1];return t?k_(e,t).map(n=>H_(e,t,n)):[]}function G_(e){return e.layers.reduce((t,n)=>n.role==="ground"||n.role==="lower"||n.role==="mid"?t+n.repeatY:t,0)}const UC=.36,FC=.035,BC=16,kC=.4,HC=6,sm=10;function Io(e,t,n,i){return[[e,t],[n,t],[n,i],[e,i]]}const zC={R:[Io(0,0,1.3,10),Io(1.3,0,4.6,1.3),[[4.6,0],[5.9,1.3],[5.9,4],[4.6,5.3]],Io(1.3,4,4.6,5.3),[[2.4,5.3],[3.9,5.3],[6,10],[4.5,10]]],H:[Io(0,0,1.3,10),Io(4.7,0,6,10),Io(1.3,4.35,4.7,5.65)]};function GC(e,t,n){const i=UC*n,o=i-FC*n,s=BC,r=(a,c)=>[e+a*Math.cos(c/s*Math.PI*2),t+a*Math.sin(c/s*Math.PI*2)];return Array.from({length:s},(a,c)=>[r(i,c),r(i,c+1),r(o,c+1),r(o,c)])}function WC(e,t,n,i){const o=kC*i/sm;return zC[e].map(s=>s.map(([r,a])=>[t+(r-HC/2)*o,n+(a-sm/2)*o]))}const VC={concrete:12434356,urethane_gray:10988978,urethane_green:6262144,sheet:13225423},XC=[["concrete",.4],["urethane_gray",.3],["urethane_green",.08],["sheet",.22]],rm=.92,YC=1.06,$C=13816009,KC=.7;function qC(e){let t=0;for(const[n,i]of XC)if(t+=i,e<t)return n;return"sheet"}function ZC(e,t){const n=i=>Math.min(255,Math.round((e>>i&255)*t));return n(16)<<16|n(8)<<8|n(0)}function sf(e){const t=E_((K_(e)^795548986)>>>0),n=qC(t()),i=rm+t()*(YC-rm),o=t()<KC?$C:e.colorHex;return{surface:n,colorHex:ZC(VC[n],i),penthouseColorHex:o}}const rf=.6,sa=.6,JC=32,QC=3.5,am=3,Zu=.6,jC=2,tI=2.4,eI=2.8,tc=1.24,cm=.76,nI=1.7,ec=.05,lm=1,iI=8,oI=200,sI=48,um=3,hm=1.2,rI=2.2,fm=10,dm=20,aI=31,cI=45,lI=.5,uI=.1,hI=2,fI=400,dI=.3,pI=.15,Ju=1.65,nc=1,ic=10*Math.PI/180,W_=.8,mI=12,gI=5,Gs=.3,_I=1.5,MI=1,xI=["shibuya","akihabara","shinjuku"],pm=[15680580,3900150,16096779,1096065,14870768,15485081];function af(e){return e.roofShape==="flat_parapet"||e.roofShape==="stepped_crown"}function Ai(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t/2}function SI(e,t){const n=Ai(e)>=0?1:-1;let i=Number.POSITIVE_INFINITY;for(let o=0;o<e.length;o++){const[s,r]=e[o],[a,c]=e[(o+1)%e.length],l=Math.hypot(a-s,c-r);if(l<1e-9)continue;const u=((a-s)*(t[1]-r)-(c-r)*(t[0]-s))/l;i=Math.min(i,u*n)}return i}function V_(e,t,n){return[[n.x0,n.y0],[n.x1,n.y0],[n.x1,n.y1],[n.x0,n.y1]].every(o=>SI(e.rings[t],o)>=rf-1e-9)?e.taken.every(o=>o.ring!==t||n.x1+sa<=o.x0||o.x1+sa<=n.x0||n.y1+sa<=o.y0||o.y1+sa<=n.y0):!1}function cf(e){const t=e.map(i=>i[0]),n=e.map(i=>i[1]);return[Math.min(...t),Math.min(...n),Math.max(...t),Math.max(...n)]}function so(e,t,n){const[i,o,s,r]=cf(e.rings[t]),a=n.w+(n.aisleX??0),c=n.d+(n.aisleY??0);for(let l=0;l<JC;l++){const u=i+e.rand()*Math.max(0,s-i-a),h=o+e.rand()*Math.max(0,r-o-c),f={x0:u,y0:h,x1:u+a,y1:h+c};if(V_(e,t,f))return e.taken.push({ring:t,...f}),[u+n.w/2,h+n.d/2]}return null}function xr(e){return e==="office_building"||e==="commercial_building"}function vI(e){let t=0;return e.forEach((n,i)=>{Math.abs(Ai(n))>Math.abs(Ai(e[t]))&&(t=i)}),t}function yI(e,t,n){if(t.b.roofShape!=="flat_parapet"||t.floors<4)return null;const i=Math.abs(Ai(e.rings[t.main]))*(.08+e.rand()*.07),o=1+e.rand();let s=Math.max(am,Math.sqrt(i*o)),r=Math.max(am,i/s);e.rand()<.5&&([s,r]=[r,s]);const a=so(e,t.main,{w:s,d:r});if(!a)return null;const c={kind:"penthouse",x:a[0],y:a[1],w:s,d:r,z:t.z,h:QC,ring:t.main,colorHex:t.finish.penthouseColorHex};return n.push(c),c}function EI(e,t,n,i){if(t.floors<4||t.floors>9||e.rand()>=.5)return;const o=e.rand()<.5?3:2,s=2,r=Zu+jC;if(n&&n.w>=o+.4&&n.d>=s+.4){const c=n.z+n.h;i.push({kind:"water_tank",x:n.x,y:n.y,w:o,d:s,z:c,h:r,ring:n.ring});return}const a=so(e,t.main,{w:o,d:s});a&&i.push({kind:"water_tank",x:a[0],y:a[1],w:o,d:s,z:t.z,h:r,ring:t.main})}function TI(e){return e.floors<10||!xr(e.b.kind)?0:e.roofArea*e.floors>5e3?2:1}function wI(e){const t=e.roofArea*e.floors;return e.floors<5||!xr(e.b.kind)||t<2e3?0:t>6e3?2:1}function AI(e,t){return e.b.kind==="mansion_building"?1+Math.floor(t()*2):Math.min(sI,Math.max(2,Math.round(e.roofArea*e.floors/oI)))}function lf(e,t,n){const i=so(e.ctx,t,n);return i?{c:i,ring:e.itemRing??t}:null}function X_(e,t,n,i){const o=tI;let s=0;for(let r=0;r<i;r++){const a=lf(e,e.rings[0],{w:o,d:o});a?n.push({kind:"cooling_tower",x:a.c[0],y:a.c[1],w:o,d:o,z:t.z,h:eI,ring:a.ring}):s++}return s}function Y_(e,t,n,i){let o=0;for(let s=0;s<i;s++){const r=e.ctx.rand()<.5,a=r?um:hm,c=r?hm:um,l=lf(e,e.rings[0],{w:a,d:c});l?n.push({kind:"cubicle",x:l.c[0],y:l.c[1],w:a,d:c,z:t.z,h:rI,ring:l.ring}):o++}return o}function Qu(e,t,n,i){let o=i,s=0;const r=Math.ceil(o/$_(e));for(let a=0;a<r&&o>0;a++){const c=Math.min(o,Math.ceil(o/(r-a)));o-=c;const l=e.ctx.rand()<.5?"x":"y",u=CI(c,l),h=lf(e,e.rings[a%e.rings.length],u);h?n.push({kind:"ac_row",x:h.c[0],y:h.c[1],w:u.w,d:u.d,z:t.z,h:nI,ring:h.ring,units:c,axis:l}):s+=c}return s}function $_(e){const[t,n,i,o]=cf(e.ctx.rings[e.rings[0]]),s=Math.min(i-t,o-n)-2*rf;return Math.max(1,Math.min(iI,Math.floor((s+ec)/(tc+ec))))}function bI(e,t,n){const i=t.z-t.b.baseZ;if(!xr(t.b.kind)||i<aI)return;let o=[];i>=cI?o=[dm,fm]:e.rand()<lI&&(o=[fm]);for(const s of o){const r=so(e,t.main,{w:s,d:s});if(!r)continue;const a=s===dm?"H":"R";n.push({kind:"helipad",x:r[0],y:r[1],w:s,d:s,z:t.z,h:uI,ring:t.main,mark:a});return}}function RI(e,t,n,i){const o=Math.abs(Ai(e.rings[t.main]));if(!xr(t.b.kind)||o<fI)return i;const s=o*(dI+e.rand()*pI),r=1+e.rand()*.6;let a=Math.sqrt(s*r),c=s/a;e.rand()<.5&&([a,c]=[c,a]);for(let l=1;l>=.5-1e-9;l-=.1){const u=so(e,t.main,{w:a*l,d:c*l});if(!u)continue;const h=a*l,f=c*l;n.push({kind:"mech_yard",x:u[0],y:u[1],w:h,d:f,z:t.z,h:hI,ring:t.main});const p={ctx:{rings:[[[u[0]-h/2,u[1]-f/2],[u[0]+h/2,u[1]-f/2],[u[0]+h/2,u[1]+f/2],[u[0]-h/2,u[1]+f/2]]],rand:e.rand,taken:[]},rings:[0],itemRing:t.main},g=n.length,m=Math.min(i.acUnits,$_(p)),_=Qu(p,t,n,m),S=X_(p,t,n,i.towers),x=Y_(p,t,n,i.cubicles),M=_+Qu(p,t,n,i.acUnits-m);for(let b=g;b<n.length;b++)n[b].inYard=!0;return{towers:S,cubicles:x,acUnits:M}}return i}function CI(e,t){const n=e*tc+(e-1)*ec;return t==="x"?{w:n,d:cm,aisleY:lm}:{w:cm,d:n,aisleX:lm}}function II(e,t,n){if(!xr(t.b.kind)||e.rand()>=.25)return;const i=1+Math.floor(e.rand()*3),o=nc*Math.cos(ic);for(let s=0;s<i;s++){const r=2+Math.floor(e.rand()*3);for(let a=4+Math.floor(e.rand()*7);a>=2;a-=2){const c=a*Ju,l=r*o+(r-1)*W_,u=so(e,t.main,{w:c,d:l});if(!u)continue;const h=nc*Math.sin(ic)+.3;n.push({kind:"solar_array",x:u[0],y:u[1],w:c,d:l,z:t.z,h,ring:t.main,rows:r,modules:a});break}}}function PI(e,t,n){if(t.b.kind!=="commercial_building"||t.roofArea<200||e.rand()>=.2)return;const i=Math.abs(Ai(e.rings[t.main]))*(.2+e.rand()*.15),o=1+e.rand();for(let s=1;s>=.4;s-=.15){const r=Math.sqrt(i*o)*s,a=i/Math.sqrt(i*o)*s,c=so(e,t.main,{w:r,d:a});if(c){n.push({kind:"green_roof",x:c[0],y:c[1],w:r,d:a,z:t.z,h:.15,ring:t.main});return}}}function LI(e){const t=Math.sin(e),n=Math.cos(e);return Math.abs(t)>=Math.abs(n)?[Math.sign(t),0]:[0,Math.sign(n)]}function DI(e,t,n){if(t.b.kind!=="commercial_building"||t.floors<4||!xI.some(r=>t.biome.includes(r))||e.rand()>=.35)return;const i=LI(t.b.facingRad),o=NI(e.rings[t.main],i),s=pm[Math.floor(e.rand()*pm.length)];for(let r=Math.min(o.span-2,mI);r>=4;r-=1){const a=o.alongX?r:o.depth,c=o.alongX?o.depth:r,l={x0:o.cx-a/2,y0:o.cy-c/2,x1:o.cx+a/2,y1:o.cy+c/2};if(!V_(e,t.main,l))continue;e.taken.push({ring:t.main,...l});const u=gI+1;n.push({kind:"billboard",x:o.cx,y:o.cy,w:a,d:c,z:t.z,h:u,ring:t.main,facing:i,colorHex:s});return}}function NI(e,t){const[n,i,o,s]=cf(e),r=t[1]!==0,a=t[0]+t[1],c=Gs+_I,l=r?i:n,u=r?s:o,h=(a>0?u:l)-a*(MI+c/2),f=(r?o-n:s-i)-2*rf;return{cx:r?(n+o)/2:h,cy:r?h:(i+s)/2,alongX:r,span:f,depth:c}}function K_(e){return(Math.imul(Math.round(e.x*10),73856093)^Math.imul(Math.round(e.y*10),19349663)^1540483477)>>>0}function uf(e,t={}){if(!af(e))return null;const n=z_(e).filter(p=>p.length>=3);if(n.length===0)return null;const i=of(e),o={rings:n,rand:E_(K_(e)),taken:[]};if(e.roofShape==="stepped_crown"){const p=e.w*.55/2,g=e.d*.55/2;o.taken.push({ring:0,x0:e.x-p,y0:e.y-g,x1:e.x+p,y1:e.y+g})}const s=n.reduce((p,g)=>p+Math.abs(Ai(g)),0),r=sf(e),a=G_(e),c={b:e,floors:a,roofArea:s,main:vI(n),z:i,biome:t.biome??"",finish:r},l=[];DI(o,c,l),bI(o,c,l);const u={towers:TI(c),cubicles:wI(c),acUnits:AI(c,o.rand)},h=yI(o,c,l);PI(o,c,l);const f=RI(o,c,l,u),d={ctx:o,rings:[c.main]};return X_(d,c,l,f.towers),Y_(d,c,l,f.cubicles),EI(o,c,h,l),Qu({ctx:o,rings:n.map((p,g)=>g)},c,l,f.acUnits),II(o,c,l),{rings:n,z:i,surface:r.surface,surfaceColorHex:r.colorHex,roofColorHex:e.roofColorHex,wallColorHex:e.colorHex,items:l}}const OI={low:2e3,medium:6e3,high:12e3},ra=3,UI=.08,FI=.03,BI=.75,q_=.6,dr=.3,kI=14473940,Z_=.05,HI=.5,zI=.06,GI=.07,WI=.08,mm={deck:4173467,mark:14707260},VI=.1,XI=35,J_=.3,YI=2.5,Ce={acBody:14210508,fan:3816770,tank:15129792,tankSeam:11905936,steel:7041144,towerBody:11452362,towerStack:9413552,solarFrame:12633804,solarCell:2043740,green:6261308,greenRim:13222576,fence:12172995,cubicle:13159632,vent:5988456};function hf(){return{positions:[],colors:[]}}function Me(e,t=1){const[n,i,o]=Qi(e);return[Math.min(1,n*t),Math.min(1,i*t),Math.min(1,o*t)]}function bi(e,t,n,i,o){e.positions.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2]),e.colors.push(o[0],o[1],o[2])}function ln(e,t,n,i){for(let o=1;o+1<t.length;o++)bi(e,[t[0][0],n,t[0][1]],[t[o][0],n,t[o][1]],[t[o+1][0],n,t[o+1][1]],i)}function fn(e,t,n,i){return[[e,t],[n,t],[n,i],[e,i]]}function En(e,t,n,i=n){const o=fn(t.x0,t.y0,t.x1,t.y1);for(let s=0;s<4;s++){const[r,a]=o[s],[c,l]=o[(s+1)%4];bi(e,[r,t.z0,a],[c,t.z0,l],[c,t.z1,l],n),bi(e,[r,t.z0,a],[c,t.z1,l],[r,t.z1,a],n)}ln(e,o,t.z1,i)}function Q_(e,t,n,i){return Array.from({length:i},(o,s)=>[e+n*Math.cos(s/i*Math.PI*2),t+n*Math.sin(s/i*Math.PI*2)])}function $I(e,t,n,i,o,s){const r=Q_(t[0],t[1],n,o);for(let a=0;a<o;a++){const c=r[a],l=r[(a+1)%o];bi(e,[t[0],i,t[1]],[c[0],i,c[1]],[l[0],i,l[1]],s)}}const KI=.25,aa=12,gm=.9,El=.4,_m=1,ui=.2;function j_(e,t=1){return Me(e.surfaceColorHex,t)}function qI(e,t){if(e.surface!=="concrete")return;const n=j_(e,BI),i=e.z+FI;for(const o of e.rings)for(const s of ZI(o)){const r=cP(s,o);r.length>0&&ln(t,r,i,n)}}function ZI(e){const t=e.map(l=>l[0]),n=e.map(l=>l[1]),[i,o,s,r]=[Math.min(...t),Math.max(...t),Math.min(...n),Math.max(...n)],a=UI/2,c=[];for(let l=i+ra;l<o-1e-6;l+=ra)c.push(fn(l-a,s-1,l+a,r+1));for(let l=s+ra;l<r-1e-6;l+=ra)c.push(fn(i-1,l-a,o+1,l+a));return c}function JI(e,t,n){const i=Bn(t,t.z,t.z+t.h);En(e,i,Me(t.colorHex??n.wallColorHex),j_(n))}function QI(e,t){const n=Bn(t,t.z,t.z);ln(e,fn(n.x0,n.y0,n.x1,n.y1),t.z+zI,Me(mm.deck));const i=Me(mm.mark);for(const o of GC(t.x,t.y,t.w))ln(e,o,t.z+GI,i);for(const o of WC(t.mark??"R",t.x,t.y,t.w))ln(e,o,t.z+WI,i)}function tM(e){const t=Bn(e,e.z,e.z+e.h),n=VI;return[{...t,y1:t.y0+n},{...t,y0:t.y1-n},{...t,y0:t.y0+n,y1:t.y1-n,x1:t.x0+n},{...t,y0:t.y0+n,y1:t.y1-n,x0:t.x1-n}]}function jI(e,t){const n=Me(Ce.fence);for(const i of tM(t))En(e,i,n,Me(Ce.fence,1.1))}function tP(e,t){const n=t.z+t.h;En(e,Bn(t,t.z,n),Me(Ce.cubicle));const i=Me(Ce.vent),o=t.w>=t.d,s=(o?t.w:t.d)/2-.2;for(const r of[-.25,.25]){const a=o?fn(t.x-s,t.y+r-.075,t.x+s,t.y+r+.075):fn(t.x+r-.075,t.y-s,t.x+r+.075,t.y+s);ln(e,a,n+.01,i)}}function Bn(e,t,n,i=0){return{x0:e.x-e.w/2+i,y0:e.y-e.d/2+i,x1:e.x+e.w/2-i,y1:e.y+e.d/2-i,z0:t,z1:n}}function eP(e,t){const n=t.z+t.h;En(e,Bn(t,t.z,t.z+Zu,.1),Me(Ce.steel)),En(e,Bn(t,t.z+Zu,n),Me(Ce.tank));const i=t.x-t.w/2,o=t.y-t.d/2,s=Me(Ce.tankSeam);for(let r=1;r<Math.round(t.w);r++)ln(e,fn(i+r-.03,o,i+r+.03,o+t.d),n+.01,s);for(let r=1;r<Math.round(t.d);r++)ln(e,fn(i,o+r-.03,i+t.w,o+r+.03),n+.01,s)}function nP(e,t){const n=t.z+t.h-El;En(e,Bn(t,t.z,n),Me(Ce.towerBody));const i=Q_(t.x,t.y,gm,aa),o=Me(Ce.towerStack);for(let s=0;s<aa;s++){const r=i[s],a=i[(s+1)%aa],c=n+El;bi(e,[r[0],n,r[1]],[a[0],n,a[1]],[a[0],c,a[1]],o),bi(e,[r[0],n,r[1]],[a[0],c,a[1]],[r[0],c,r[1]],o)}$I(e,[t.x,t.y],gm-.05,n+El-.05,aa,Me(Ce.fan))}function iP(e,t){const n=t.z+t.h;En(e,Bn(t,t.z,n),Me(Ce.acBody));const i=Me(Ce.fan),o=t.axis==="x",s=(o?t.x-t.w/2:t.y-t.d/2)+tc/2;for(let r=0;r<(t.units??0);r++){const a=s+r*(tc+ec);for(const c of[-.3,.3]){const l=o?[a+c,t.y]:[t.x,a+c],u=KI;ln(e,fn(l[0]-u,l[1]-u,l[0]+u,l[1]+u),n+.01,i)}}}function Mm(e,t,n,i,o){const[s,r,a,c]=t;bi(e,[s,i,c],[a,i,c],[a,n,r],o),bi(e,[s,i,c],[a,n,r],[s,n,r],o)}function oP(e,t){const n=nc*Math.cos(ic),i=nc*Math.sin(ic),o=t.z+.3,s=t.x-t.w/2,r=Me(Ce.solarFrame),a=Me(Ce.solarCell);for(let c=0;c<(t.rows??0);c++){const l=t.y-t.d/2+c*(n+W_),u=l+n;Mm(e,[s,l,s+t.w,u],o+i,o,r);for(let h=0;h<(t.modules??0);h++){const f=s+h*Ju;Mm(e,[f+.03,l+.03,f+Ju-.03,u-.03],o+i+.01,o+.01,a)}}}function sP(e,t){const n=Bn(t,t.z,t.z);ln(e,fn(n.x0,n.y0,n.x1,n.y1),t.z+.1,Me(Ce.greenRim)),ln(e,fn(n.x0+.15,n.y0+.15,n.x1-.15,n.y1-.15),t.z+t.h,Me(Ce.green))}function ca(e,t,n,i){const o=e.facing??[0,1],s=Math.abs(o[1]),r=Math.abs(o[0]),a=[e.x+s*t[0]+o[0]*n[0],e.x+s*t[1]+o[0]*n[1]],c=[e.y+r*t[0]+o[1]*n[0],e.y+r*t[1]+o[1]*n[1]];return{x0:Math.min(...a),x1:Math.max(...a),y0:Math.min(...c),y1:Math.max(...c),z0:e.z+i[0],z1:e.z+i[1]}}function rP(e,t){const n=t.facing??[0,1],i=n[1]!==0?t.w:t.d,o=n[1]!==0?t.d:t.w,s=i/2,r=o/2,a=-o/2,c=Me(Ce.steel);En(e,ca(t,[-s,s],[r-Gs,r],[_m,t.h]),Me(t.colorHex??14870768));for(const l of[-1,0,1]){const u=[l*(s-ui)-ui/2,l*(s-ui)+ui/2];En(e,ca(t,u,[a,a+ui],[0,t.h]),c),En(e,ca(t,u,[a+ui,r-Gs],[t.h-ui,t.h]),c),En(e,ca(t,u,[r-Gs,r-Gs+ui],[0,_m]),c)}}function aP(e,t,n){switch(e.kind){case"penthouse":JI(n,e,t);break;case"water_tank":eP(n,e);break;case"cooling_tower":nP(n,e);break;case"ac_row":iP(n,e);break;case"solar_array":oP(n,e);break;case"green_roof":sP(n,e);break;case"helipad":QI(n,e);break;case"mech_yard":jI(n,e);break;case"cubicle":tP(n,e);break;default:rP(n,e)}}function Pc(e){return Ai(e)<0?[...e].reverse():[...e]}function cP(e,t){const n=Pc(t);let i=[...e];for(let o=0;o<n.length&&i.length>0;o++)i=lP(i,n[o],n[(o+1)%n.length]);return i.length>=3?i:[]}function lP(e,t,n){const i=[],o=e.map(s=>(n[0]-t[0])*(s[1]-t[1])-(n[1]-t[1])*(s[0]-t[0]));for(let s=0;s<e.length;s++){const r=(s+1)%e.length,a=e[s],c=e[r];if(o[s]>=0&&i.push(a),o[s]>=0!=o[r]>=0){const l=o[s]/(o[s]-o[r]);i.push([a[0]+(c[0]-a[0])*l,a[1]+(c[1]-a[1])*l])}}return i}function eM(e,t){let n=1,i=0,o=-1;for(let h=0;h<e.length;h++){const f=e[h],d=e[(h+1)%e.length],p=Math.hypot(d[0]-f[0],d[1]-f[1]);p<=o+1e-9||(o=p,n=(d[0]-f[0])/p,i=(d[1]-f[1])/p)}let s=Number.POSITIVE_INFINITY,r=Number.NEGATIVE_INFINITY,a=Number.POSITIVE_INFINITY,c=Number.NEGATIVE_INFINITY;for(const[h,f]of e){const d=h*n+f*i,p=-h*i+f*n;s=Math.min(s,d),r=Math.max(r,d),a=Math.min(a,p),c=Math.max(c,p)}const l=(s+r)/2,u=(a+c)/2;return{cx:l*n-u*i,cy:l*i+u*n,hx:Math.max(0,(r-s)/2-t),hy:Math.max(0,(c-a)/2-t),ux:n,uy:i}}function uP(e,t,n,i=dr){if(e.z>t.z+1e-6||e.kind==="green_roof"||e.kind==="helipad")return;const o=eM(t.rings[e.ring],i),s=e.kind==="mech_yard"?tM(e):[Bn(e,0,0)];for(const r of s)n.push({poly:fn(r.x0,r.y0,r.x1,r.y1),z:t.z+Z_,h:e.h,clip:o})}function nM(e,t){const n=Pc(e),i=n.length,o=n.map((s,r)=>{const a=n[(r+1)%i],c=Math.hypot(a[0]-s[0],a[1]-s[1])||1,l=-(a[1]-s[1])/c,u=(a[0]-s[0])/c;return{a:[s[0]+l*t,s[1]+u*t],d:[a[0]-s[0],a[1]-s[1]]}});return o.map((s,r)=>{const a=o[(r-1+i)%i],c=a.d[0]*s.d[1]-a.d[1]*s.d[0];if(Math.abs(c)<1e-12)return s.a;const l=((s.a[0]-a.a[0])*s.d[1]-(s.a[1]-a.a[1])*s.d[0])/c;return[a.a[0]+a.d[0]*l,a.a[1]+a.d[1]*l]})}function hP(e,t){const n=Me(kI),i=e.z+q_;for(const o of e.rings){const s=Pc(o),r=nM(s,dr);for(let a=0;a<s.length;a++){const c=(a+1)%s.length;ln(t,[s[a],s[c],r[c],r[a]],i,n)}}}function fP(e,t){for(const n of e.rings){const i=Pc(n),o=nM(i,dr),s=eM(n,dr);for(let r=0;r<i.length;r++){const a=(r+1)%i.length;t.push({poly:[i[r],i[a],o[a],o[r]],z:e.z+Z_,h:q_,clip:s})}}}function iM(e,t){for(const n of t.positions)e.positions.push(n);for(const n of t.colors)e.colors.push(n)}function dP(e,t){if(!e.inYard)return e.w*e.d;const n=t.items.find(i=>i.kind==="mech_yard");return n?n.w*n.d-1e-6*(1+t.items.indexOf(e)):e.w*e.d}function pP(e,t,n={}){const i=n.parapets??!0,o=hf(),s=[];if(i)for(const l of e)hP(l,o),fP(l,s);const{used:r,dropped:a,keptKinds:c}=mP(e,t,o,s,i);return i&&a===0&&gP(e,t-r,o),{...o,droppedItems:a,keptKinds:c,shadows:s}}function mP(e,t,n,i,o){const s=e.flatMap(l=>l.items.map(u=>({plan:l,it:u,key:dP(u,l)})));s.sort((l,u)=>u.key-l.key);const r=new Set;let a=n.positions.length/9,c=0;for(const{plan:l,it:u}of s){const h=hf();aP(u,l,h);const f=h.positions.length/9;if(c>0||a+f>t){c++;continue}iM(n,h),uP(u,l,i,o?dr:0),a+=f,r.add(u.kind)}return{used:a,dropped:c,keptKinds:r}}function gP(e,t,n){let i=t;for(const o of e){const s=hf();qI(o,s);const r=s.positions.length/9;if(r>i)break;iM(n,s),i-=r}}function _P(e){if(!e)return[];const t=[];for(const n of e.items){if(n.kind!=="helipad")continue;const i=n.z+J_;for(const o of[-1,1])for(const s of[-1,1])t.push([n.x+s*n.w/2,i,n.y+o*n.d/2])}return t}function MP(e,t=null){const n=of(e),i=_P(t);if(n-e.baseZ<XI&&i.length===0)return[];const o=z_(e).flat();if(o.length===0)return[];const s=c=>o.reduce((l,u)=>c(u)>c(l)?u:l),a=[s(c=>-c[0]-c[1]),s(c=>c[0]-c[1]),s(c=>-c[0]+c[1]),s(c=>c[0]+c[1])].map(c=>[c[0],n+J_,c[1]]);return e.roofShape==="stepped_crown"&&a.push([e.x,n+e.roofHeight+YI,e.y]),a.push(...i),a}const xm={heightHaze:!0,footprintAo:!0,contactAo:!0,roadDetail:!0,roadMottle:!0,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!0,bloom:!1,cloudShadows:!0,dappledLight:!0,glassGlare:!0,parkTrees:!0,smokeShading:!0,vehicleSoot:!0,collisionDebris:!0,crows:!0,streetDressing:!0,crowdWave:!0,japaneseSignals:!0,windowGlow:!0,neonLights:!0,vehicleLightPools:!0,searchlight:!0,pigeons:!0,streetLights:!0},oM={low:{heightHaze:!0,footprintAo:!0,contactAo:!1,roadDetail:!0,roadMottle:!1,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!1,bloom:!1,cloudShadows:!0,dappledLight:!1,glassGlare:!0,parkTrees:!0,smokeShading:!1,vehicleSoot:!0,collisionDebris:!0,crows:!1,streetDressing:!1,crowdWave:!1,japaneseSignals:!0,windowGlow:!0,neonLights:!0,vehicleLightPools:!0,searchlight:!0,pigeons:!1,streetLights:!0},medium:xm,high:{...xm,roadSparkle:!0,bloom:!0}},xP=new Set(Object.keys(oM.medium));function sM(e){return e==="low"||e==="medium"||e==="high"}function YH(e,t={}){return{...oM[sM(e)?e:"medium"],...t}}function SP(e){const t=e.trim().toLowerCase();return t==="on"?!0:t==="off"?!1:null}function $H(e){const t=new URLSearchParams(e).get("gfx"),n={};if(!t)return n;for(const i of t.split(",")){const o=i.indexOf(":");if(o<0)continue;const s=i.slice(0,o).trim(),r=SP(i.slice(o+1));!xP.has(s)||r===null||(n[s]=r)}return n}function vP(e){return{detail:e.roadDetail||e.roadMottle||e.roadSparkle?{grain:e.roadDetail,mottle:e.roadMottle,sparkle:e.roadSparkle}:void 0,markings:e.roadMarkings,medianPlanting:e.medianPlanting}}function yP(e,t){return{equipment:e.rooftopEquipment,triangleBudget:OI[sM(t)?t:"medium"],parapets:t!=="low",aviationLights:e.aviationLights}}function KH(e){return{enabled:e.postFx,bloom:e.postFx&&e.bloom}}function qH(e){return{cloudShadows:e.cloudShadows,dappledLight:e.dappledLight}}function ZH(e,t){return{footprintAo:e.footprintAo,roadSurface:vP(e),rooftop:yP(e,t),glassGlare:e.glassGlare,parkTrees:e.parkTrees,streetDressing:e.streetDressing,crowRoosts:e.crows||e.pigeons,japaneseSignals:e.japaneseSignals,nightLights:e.neonLights,streetLights:e.streetLights}}function JH(e){return{contactAo:e.contactAo,smokeShading:e.smokeShading,vehicleSoot:e.vehicleSoot,collisionDebris:e.collisionDebris}}class EP extends Ng{constructor(){super();const t=new Ri;t.deleteAttribute("uv");const n=new Yd({side:He}),i=new Yd,o=new yw(16777215,900,28,2);o.position.set(.418,16.199,.3),this.add(o);const s=new Pt(t,n);s.position.set(-.757,13.219,.717),s.scale.set(31.713,28.305,28.591),this.add(s);const r=new Pt(t,i);r.position.set(-10.906,2.009,1.846),r.rotation.set(0,-.195,0),r.scale.set(2.328,7.905,4.651),this.add(r);const a=new Pt(t,i);a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),this.add(a);const c=new Pt(t,i);c.position.set(6.167,.857,7.803),c.rotation.set(0,.561,0),c.scale.set(3.927,6.285,3.687),this.add(c);const l=new Pt(t,i);l.position.set(-2.017,.018,6.124),l.rotation.set(0,.333,0),l.scale.set(2.002,4.566,2.064),this.add(l);const u=new Pt(t,i);u.position.set(2.291,-.756,-2.621),u.rotation.set(0,-.286,0),u.scale.set(1.546,1.552,1.496),this.add(u);const h=new Pt(t,i);h.position.set(-2.193,-.369,-5.547),h.rotation.set(0,.516,0),h.scale.set(3.875,3.487,2.986),this.add(h);const f=new Pt(t,Po(50));f.position.set(-16.116,14.37,8.208),f.scale.set(.1,2.428,2.739),this.add(f);const d=new Pt(t,Po(50));d.position.set(-16.109,18.021,-8.207),d.scale.set(.1,2.425,2.751),this.add(d);const p=new Pt(t,Po(17));p.position.set(14.904,12.198,-1.832),p.scale.set(.15,4.265,6.331),this.add(p);const g=new Pt(t,Po(43));g.position.set(-.462,8.89,14.52),g.scale.set(4.38,5.441,.088),this.add(g);const m=new Pt(t,Po(20));m.position.set(3.235,11.486,-12.541),m.scale.set(2.5,2,.1),this.add(m);const _=new Pt(t,Po(100));_.position.set(0,20,0),_.scale.set(1,.1,1),this.add(_)}dispose(){const t=new Set;this.traverse(n=>{n.isMesh&&(t.add(n.geometry),t.add(n.material))});for(const n of t)n.dispose()}}function Po(e){const t=new Ve;return t.color.setScalar(e),t}const Ae={x:-Math.SQRT1_2,y:-Math.SQRT1_2},tn=.55,rM={dirX:Ae.x,dirY:Ae.y,lengthPerMeter:tn};function Sm(e,t,n){return(t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0])}function ff(e){const t=[...e].sort((o,s)=>o[0]-s[0]||o[1]-s[1]);if(t.length<=2)return t;const n=[];for(const o of t){for(;n.length>=2&&Sm(n[n.length-2],n[n.length-1],o)<=0;)n.pop();n.push(o)}const i=[];for(let o=t.length-1;o>=0;o--){const s=t[o];for(;i.length>=2&&Sm(i[i.length-2],i[i.length-1],s)<=0;)i.pop();i.push(s)}return n.slice(0,-1).concat(i.slice(0,-1))}function vm(e,t,n=0){const i=o=>{const s=Math.max(0,o)*tn;return e.map(([r,a])=>[r+Ae.x*s,a+Ae.y*s])};return ff([...i(n),...i(t)])}function Sr(e){const n=e.layers.reduce((i,o)=>Math.max(i,o.zBottom+o.height),0)+(e.roofHeight??0);return e.footprintPolygon&&e.footprintPolygon.length>=3?[{polygon:ff(e.footprintPolygon),height:n}]:e.footprintShape==="rounded_barrel"?[{polygon:Qh(e.x,e.y,e.w,e.d),height:n}]:e.collisionParts.map(i=>({polygon:[[i.x-i.w/2,i.y-i.d/2],[i.x+i.w/2,i.y-i.d/2],[i.x+i.w/2,i.y+i.d/2],[i.x-i.w/2,i.y+i.d/2]],height:n}))}function TP(e){const t=-Ae.x*tn,n=-Ae.y*tn,i=e/Math.hypot(t,1,n);return{x:t*i,y:i,z:n*i}}const ji=.06;function aM(e,t,n,i){const o=[];for(let s=0;s+8<e.length;s+=9){let r=!0;const a=[];for(let c=0;c<3;c++){const l=e[s+c*3],u=e[s+c*3+2],h=e[s+c*3+1]-t(l,u);h<n&&(r=!1),a.push(h)}if(r)for(let c=0;c<3;c++){const l=a[c]*tn,u=e[s+c*3]+Ae.x*l,h=e[s+c*3+2]+Ae.y*l;o.push(u,t(u,h)+ji,h),i?.push(a[c])}}return new Float32Array(o)}const js=.55,Je=new Float64Array(8),Qe=new Float64Array(8),Oo=new Int32Array(8),tr=new Int32Array(16);function wP(e,t,n,i,o){return(e[i]-e[n])*(t[o]-t[n])-(t[i]-t[n])*(e[o]-e[n])}function AP(){for(let e=0;e<8;e++)Oo[e]=e;for(let e=1;e<8;e++){const t=Oo[e],n=Je[t],i=Qe[t];let o=e-1;for(;o>=0;){const s=Oo[o],r=Je[s];if(r<n||r===n&&Qe[s]<=i)break;Oo[o+1]=s,o--}Oo[o+1]=t}}function ym(e,t,n,i){let o=0,s=e;for(;s!==t;){const r=Oo[s];for(;o>=2&&wP(Je,Qe,tr[i+o-2],tr[i+o-1],r)<=0;)o--;tr[i+o++]=r,s+=n}return o}function QH(e,t,n,i,o,s,r,a,c,l=rM){const u=Math.cos(o),h=Math.sin(o),f=s*.5,d=r*.5,p=Math.max(0,a)*l.lengthPerMeter,g=Math.max(0,c)*l.lengthPerMeter,m=l.dirX*p,_=l.dirY*p,S=l.dirX*g,x=l.dirY*g,M=n+u*f-h*d,b=i+h*f+u*d,w=n+u*f+h*d,A=i+h*f-u*d,I=n-u*f+h*d,E=i-h*f-u*d,v=n-u*f-h*d,C=i-h*f+u*d;Je[0]=M+m,Qe[0]=b+_,Je[1]=w+m,Qe[1]=A+_,Je[2]=I+m,Qe[2]=E+_,Je[3]=v+m,Qe[3]=C+_,Je[4]=M+S,Qe[4]=b+x,Je[5]=w+S,Qe[5]=A+x,Je[6]=I+S,Qe[6]=E+x,Je[7]=v+S,Qe[7]=C+x,AP();const F=ym(0,8,1,0),U=ym(7,-1,-1,8);let B=0;for(let K=0;K<F-1;K++){const G=tr[K];e[B]=Je[G],t[B]=Qe[G],B++}for(let K=0;K<U-1;K++){const G=tr[8+K];e[B]=Je[G],t[B]=Qe[G],B++}const Y=e[B-1],W=t[B-1];for(let K=B;K<8;K++)e[K]=Y,t[K]=W;return B}const cM=20;function lM(e,t){return(t+32768)*65536+(e+32768)}function ju(e,t,n){let i=!1;for(let o=0,s=e.length-1;o<e.length;s=o++){const r=e[o][0],a=e[o][1],c=e[s][0],l=e[s][1];a>n!=l>n&&t<(c-r)*(n-a)/(l-a)+r&&(i=!i)}return i}function bP(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(let s=0;s<e.length;s++){const r=e[s][0],a=e[s][1];r<t&&(t=r),r>n&&(n=r),a<i&&(i=a),a>o&&(o=a)}return{poly:e,minX:t,maxX:n,minY:i,maxY:o}}function RP(e,t){const n=cM,i=bP(t),o=Math.floor(i.minX/n),s=Math.floor(i.maxX/n),r=Math.floor(i.minY/n),a=Math.floor(i.maxY/n);for(let c=r;c<=a;c++)for(let l=o;l<=s;l++){const u=lM(l,c),h=e.get(u);h?h.push(i):e.set(u,[i])}}function CP(e,t,n){return t<e.minX||t>e.maxX||n<e.minY||n>e.maxY?!1:ju(e.poly,t,n)}function IP(e){const t=cM,n=new Map;let i=0;for(let o=0;o<e.length;o++){const s=e[o];s.length<3||(i++,RP(n,s))}return{polygonCount:i,isShadowedAt(o,s){const r=n.get(lM(Math.floor(o/t),Math.floor(s/t)));if(!r)return!1;for(let a=0;a<r.length;a++)if(CP(r[a],o,s))return!0;return!1}}}function Tl(e,t,n){return e.terrainCells.length>0?We(e).evaluate(t,n).z:0}function PP(e,t,n){if(e.kind!=="road"||e.elevationMode==="viaduct")return null;const i=t.get(e.from),o=t.get(e.to);if(!i||!o||Math.hypot(o.x-i.x,o.y-i.y)<15)return null;const s=n.edges.get(e.id)?.centerline;if(!s)return null;const r=hn(s,je(s)*.5);return{midX:r.point[0],midY:r.point[1],nx:-r.tangent[1],ny:r.tangent[0],offset:Ge[e.roadProfile]*.5+2}}function jH(e){const t=[],n=new Map(e.nodes.map(o=>[o.id,o])),i=fs(e.nodes,e.edges);for(const o of e.edges){const s=PP(o,n,i);if(!s)continue;const{midX:r,midY:a,nx:c,ny:l,offset:u}=s,h=Math.round(r+c*u),f=Math.round(a+l*u);t.push({id:`bulk_lamp_${o.id}`,kind:"lamp",x:h,y:f,z:Tl(e,h,f),rotationRad:Math.atan2(-l,-c),heightMode:"terrain"});const d=Math.round(r-c*u),p=Math.round(a-l*u);t.push({id:`bulk_vend_${o.id}`,kind:"vending",x:d,y:p,z:Tl(e,d,p),rotationRad:Math.atan2(l,c),heightMode:"terrain"});const g=Math.round(r+c*(u+2.5)),m=Math.round(a+l*(u+2.5));t.push({id:`bulk_pk_${o.id}`,kind:"pickup_weapon",x:g,y:m,z:Tl(e,g,m),rotationRad:0,heightMode:"terrain",weaponId:"pistol"})}return t}function uM(e){return[...e.objects??[]]}const LP=60,DP=80,NP=26,Em={along:20,across:12},OP={along:8,across:12},UP={along:24,across:16};function FP(e){if(!e)return[];const t=new Set;for(const[o,s]of Object.entries(e))s==="station"&&t.add(o);const n=[],i=new Set;for(const o of t)i.has(o)||n.push(BP(o,t,i));return n}function BP(e,t,n){n.add(e);const i=[e];let o=0,s=0,r=0;for(;i.length>0;){const[a,c]=i.pop().split(",").map(Number);o+=a+.5,s+=c+.5,r++;for(const l of[`${a+1},${c}`,`${a-1},${c}`,`${a},${c+1}`,`${a},${c-1}`])t.has(l)&&!n.has(l)&&(n.add(l),i.push(l))}return{x:o/r*ie,y:s/r*ie}}function kP(e,t){let n=null;for(const i of e){const o=i.points,s=i.closed?o.length:o.length-1;for(let r=0;r<s;r++){const a=HP(o[r],o[(r+1)%o.length],t);a&&(!n||a.dist<n.dist)&&(n=a)}}return n}function HP(e,t,n){const i=t.x-e.x,o=t.y-e.y,s=Math.hypot(i,o);if(s<1e-6)return null;const r=Math.max(0,Math.min(1,((n.x-e.x)*i+(n.y-e.y)*o)/(s*s))),a=e.x+i*r,c=e.y+o*r;return{x:a,y:c,dx:i/s,dy:o/s,dist:Math.hypot(n.x-a,n.y-c)}}function la(e,t,n,i,o){const s=(Math.abs(n)*o.along+Math.abs(i)*o.across)/2,r=(Math.abs(i)*o.along+Math.abs(n)*o.across)/2;return{x:e-s,y:t-r,w:s*2,h:r*2}}function zP(e,t){const{x:n,y:i,dx:o,dy:s}=e,r=NP;return{id:`station_${t+1}`,name:`駅${t+1}`,entry:la(n-o*r,i-s*r,o,s,Em),stop:la(n,i,o,s,OP),platform:la(n,i,o,s,UP),exit:la(n+o*r,i+s*r,o,s,Em)}}function GP(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(const r of e.points)t=Math.min(t,r.x),n=Math.max(n,r.x),i=Math.min(i,r.y),o=Math.max(o,r.y);const s=(t+n)/2;return[{x:s,y:i},{x:s,y:o}]}function WP(e,t){const n=e.filter(r=>r.points.length>=2);if(n.length===0)return[];const i=t.length>0?t.map(r=>({site:r,paths:n,maxDist:LP})):n.filter(r=>r.closed&&r.points.length>=3).flatMap(r=>GP(r).map(a=>({site:a,paths:[r],maxDist:1/0}))),o=[],s=[];for(const{site:r,paths:a,maxDist:c}of i){const l=kP(a,r);!l||l.dist>c||s.some(u=>Math.hypot(u.x-l.x,u.y-l.y)<DP)||(s.push({x:l.x,y:l.y}),o.push(zP(l,o.length)))}return o}const hM=24,th=40,VP=.35,fM=.7,dM=3,XP=4;function pM(e,t){const n=Math.max(2,e.cycleSec);return((t-e.phaseOffsetSec)%n+n)%n}function YP(e){return Math.abs(Math.cos(e))>=Math.abs(Math.sin(e))}function mM(e,t){const n=Math.max(2,e.cycleSec),i=e.isScramble?VP:.5,o=e.isScramble?fM:1;return YP(t)?[0,n*i]:[n*i,n*o]}function $P(e,t,n){const i=pM(e,t),[o,s]=mM(e,n);return i<o||i>=s?"red":i>=s-Math.min(dM,(s-o)/3)?"yellow":"green"}function KP(e,t){const n=Math.max(2,e.cycleSec);if(e.isScramble)return[n*fM,n];const[i,o]=mM(e,t+Math.PI/2);return[i,o-Math.min(dM,(o-i)/3)]}function qP(e,t,n){const i=pM(e,t),[o,s]=KP(e,n);return i<o||i>=s?"stop":i>=s-Math.min(XP,(s-o)/2)?"blink":"walk"}const ZP=4;var vt=(e=>(e[e.SIDEWALK=0]="SIDEWALK",e[e.ROAD=1]="ROAD",e[e.BUILDING=2]="BUILDING",e[e.PARK=3]="PARK",e[e.WATER=4]="WATER",e[e.RAIL=5]="RAIL",e[e.PAINT_SHOP=6]="PAINT_SHOP",e[e.CRUSHER=7]="CRUSHER",e))(vt||{});const df=1,pf=2,mf=4,gf=8,gM={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:5,R4_6L_MED:7},Tm={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:2,S4_ARCADE:1,S5_WATERFRONT:1},eh={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:3,S4_ARCADE:4,S5_WATERFRONT:5},JP={none:0,planted_trees:1,guardrail_lights:2,expressway_pillars:3},_M=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],MM={imperial_moat:0,marunouchi_cbd:1,shibuya_neon:2,shinjuku_west:3,akiba_rail:4,bunkyo_hill:5,ueno_shitamachi:6,bay_warehouse:7},tz={imperial_moat:"皇居・日比谷エリア",marunouchi_cbd:"丸の内・大手町ビジネス街",shibuya_neon:"渋谷・原宿繁華街",shinjuku_west:"西新宿高層ビル街",akiba_rail:"秋葉原・神田電気街",bunkyo_hill:"本郷・文京山の手台地",ueno_shitamachi:"上野・御徒町下町",bay_warehouse:"芝浦・東京湾岸埠頭"},_f=.5,QP={imperial_moat:["park_moat","courtyard"],marunouchi_cbd:["courtyard","tower_deck","station_plaza"],shibuya_neon:["dense_alley","station_plaza","parking_lot"],shinjuku_west:["tower_deck","parking_lot","courtyard"],akiba_rail:["dense_alley","rooftop_cluster","parking_lot"],bunkyo_hill:["courtyard","park_moat","rooftop_cluster"],ueno_shitamachi:["dense_alley","park_moat","rooftop_cluster"],bay_warehouse:["pier_warehouse","parking_lot","courtyard"]},jP={imperial_moat:[0,2],marunouchi_cbd:[6,8],shibuya_neon:[4,7],shinjuku_west:[7,8],akiba_rail:[3,6],bunkyo_hill:[2,5],ueno_shitamachi:[2,4],bay_warehouse:[2,5]},tL=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],wm=["pistol","smg","shotgun","dual_pistol","flamethrower","rocket","grenade","molotov"];function xM(e){let t=e>>>0;return()=>{t|=0,t=t+1831565813|0;let n=Math.imul(t^t>>>15,1|t);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296}}function Ws(e,t,n){let i=!1;for(let o=0,s=n.length-1;o<n.length;s=o++){const[r,a]=n[o],[c,l]=n[s];a>t!=l>t&&e<(c-r)*(t-a)/(l-a+1e-9)+r&&(i=!i)}return i}function Mn(e,t,n){e.tiles[e.i]=t?vt.BUILDING:vt.SIDEWALK,e.heights[e.i]=t?n:0}const eL={park_moat:e=>{const t=e.lx===0||e.ly===0||e.lx===e.w-1||e.ly===e.h-1;e.tiles[e.i]=e.biome==="imperial_moat"&&t?vt.WATER:vt.PARK,e.heights[e.i]=0},courtyard:e=>{const t=e.lx>=2&&e.lx<=e.w-3&&e.ly>=2&&e.ly<=e.h-3,n=Math.floor(e.w/2);t?(e.tiles[e.i]=e.lx===n&&e.ly===Math.floor(e.h/2)?vt.PARK:vt.SIDEWALK,e.heights[e.i]=0):e.lx===n&&e.ly===0?Mn(e,!1,0):Mn(e,!0,e.pickH())},parking_lot:e=>{Mn(e,e.lx===0&&e.ly===0,2)},dense_alley:e=>{const t=Math.floor(e.w/2);e.lx===t||e.ly===Math.floor(e.h/2)?(Mn(e,!1,0),e.lx===t&&(e.elevatedTiles[e.i]=3,e.elevatedHeights[e.i]=2)):Mn(e,!0,e.pickH(-1))},tower_deck:e=>{e.lx>=Math.floor(e.w*.25)&&e.lx<=Math.floor(e.w*.75)&&e.ly>=Math.floor(e.h*.25)&&e.ly<=Math.floor(e.h*.75)?Mn(e,!0,Math.max(7,e.pickH(2))):(Mn(e,!1,0),e.elevatedTiles[e.i]=3,e.elevatedHeights[e.i]=2)},station_plaza:e=>{Mn(e,e.lx>=1&&e.lx<=e.w-2&&e.ly===0,3)},pier_warehouse:e=>{if(e.ly>=e.h-2&&e.biome==="bay_warehouse"){e.tiles[e.i]=vt.WATER,e.heights[e.i]=0;return}const t=e.lx>=1&&e.lx<=e.w-2&&e.ly>=1&&e.ly<=e.h-3&&e.lx%3!==0;Mn(e,t,2)},rooftop_cluster:e=>{e.lx===Math.floor(e.w/2)?(Mn(e,!1,0),e.ly===Math.floor(e.h/2)&&(e.elevatedTiles[e.i]=3,e.elevatedHeights[e.i]=3)):Mn(e,!0,3+Math.max(0,e.heightBias))}};function nL(e,t,n,i,o,s,r,a){const{tileRect:c,archetype:l,biome:u,seed:h,heightBias:f}=e,d=xM(h),[p,g]=jP[u],m=eL[l],_=(w=0)=>{const A=p+Math.floor(d()*(g-p+1))+f+w;return Math.max(1,Math.min(10,A))},S=Math.max(0,c.x),x=Math.max(0,c.y),M=Math.min(t,c.x+c.w),b=Math.min(n,c.y+c.h);for(let w=x;w<b;w++)for(let A=S;A<M;A++){const I=w*t+A;i[I]===vt.ROAD||s[I]>0||i[I]===vt.RAIL||m({i:I,lx:A-c.x,ly:w-c.y,w:c.w,h:c.h,biome:u,heightBias:f,tiles:i,heights:o,elevatedTiles:r,elevatedHeights:a,pickH:_})}}function Am(e,t,n){let i=e,o=t;for(;i<o&&n(i);)i++;for(;o>i&&n(o);)o--;return[i,o]}function iL(e,t,n,i,o){const s=Math.floor((n+i)/2),r=Math.floor((e+t)/2),[a,c]=Am(e,t,d=>o(d,s)),[l,u]=Am(n,i,d=>o(r,d)),h=c-a+1,f=u-l+1;return h<3||f<3?null:{x:a,y:l,w:h,h:f}}function oL(e,t,n,i){if(e===t&&n>=1)return!0;const o=i.length>0?i[i.length-1].archetype:null,s=i.length>1?i[i.length-2].archetype:null;return e===o&&e===s}function sL(e,t,n,i,o,s,r,a){if(t)return t;const c=e[(n+i)%e.length];if(!oL(c,o,s,a))return c;const l=a.length>0?a[a.length-1].archetype:null,u=h=>h!==o&&h!==r&&h!==l;return e.find(u)??e.find(h=>h!==l)??e[0]}function rL(e,t,n,i,o,s,r,a,c,l,u){const{width:h,height:f,tiles:d,heights:p,sidewalkStyles:g,biomes:m,elevatedTiles:_,elevatedHeights:S}=e,x=Math.floor(t.y+t.h/2)*h+Math.floor(t.x+t.w/2),M=tL[m[x]]??"shibuya_neon",b=`blk_${r}_${n}_${i}`,w=o.blocks[b],A=QP[w?.biome??M],I=sL(A,w?.archetype,n,i,a,c,l,u),E={id:b,biome:w?.biome??M,archetype:I,seed:w?.seed??s+n*31+i*97,heightBias:w?.heightBias??0,tileRect:t};return nL(E,h,f,d,p,g,_,S),E}function aL(e,t,n,i,o){const{width:s,tiles:r,sidewalkStyles:a}=e,c=(d,p)=>{const g=p*s+d;return r[g]===vt.ROAD||a[g]>0},l=Array.from(new Set(t.map(d=>d.gridPos.x))).sort((d,p)=>d-p),u=Array.from(new Set(t.map(d=>d.gridPos.y))).sort((d,p)=>d-p),h=[],f=[];for(let d=0;d<u.length-1;d++){let p=null,g=0;for(let m=0;m<l.length-1;m++){const _=iL(l[m]+1,l[m+1]-1,u[d]+1,u[d+1]-1,c);if(!_)continue;const S=rL(e,_,m,d,n,i,o,p,g,f[m],h);h.push(S),g=S.archetype===p?g+1:1,p=S.archetype,f[m]=S.archetype}}return h}function cL(e,t,n,i){const{width:o,height:s,tiles:r,heights:a,sidewalkStyles:c,elevatedTiles:l,elevatedHeights:u}=e;if(t<0||n<0||t>=o||n>=s)return;const h=n*o+t;r[h]!==vt.ROAD&&(r[h]=vt.SIDEWALK,a[h]=0,c[h]=i,i===eh.S4_ARCADE&&(l[h]=3,u[h]=2))}function lL(e,t,n,i,o,s,r,a){const{width:c,height:l,tiles:u,heights:h,medianTiles:f,roadArrows:d}=e;if(t<0||n<0||t>=c||n>=l)return;const p=n*c+t;if(u[p]=vt.ROAD,h[p]=0,s>0&&i===0){o&&(f[p]=s);return}d[p]|=i<0?r:a}function bm(e,t,n,i,o,s,r){for(let a=1;a<=s;a++){const c=i+o*a;cL(e,n?t:c,n?c:t,r)}}function uL(e){const{targets:t,c:n,isHorizontal:i,fixedCoord:o,halfNeg:s,halfPos:r}=e;bm(t,n,i,o-s,-1,e.negSwW,e.negSwCode),bm(t,n,i,o+r,1,e.posSwW,e.posSwCode);for(let a=-s;a<=r;a++){const c=i?n:o+a,l=i?o+a:n;lL(t,c,l,a,e.allowMedian,e.effMedianCode,e.negArrow,e.posArrow)}}function hL(e,t,n,i,o,s){return(e?t>0:t<0)?{negSwW:n,negSwCode:i,posSwW:o,posSwCode:s}:{negSwW:o,negSwCode:s,posSwW:n,posSwCode:i}}function fL(e,t,n,i,o,s,r,a,c,l,u,h,f,d,p,g,m,_,S,x,M){const b={width:e,height:t,tiles:p,heights:g,sidewalkStyles:m,medianTiles:_,elevatedTiles:S,elevatedHeights:x,roadArrows:M},w=Math.abs(o-n)>=Math.abs(s-i),A=Math.floor(r/2),I=r-1-A,E=r===5||r===7?a:0,v=2,C=w?n:i,F=w?o:s,U=w?i:n,B=Math.min(C,F),Y=Math.max(C,F),W=F>=C?1:-1,{negSwW:K,negSwCode:G,posSwW:et,posSwCode:ut}=hL(w,W,c,l,u,h),Mt=w?pf:df,Lt=w?gf:mf;for(let Ht=B;Ht<=Y;Ht++){const X=E>0&&Math.abs(Ht-C)>f+v&&Math.abs(Ht-F)>d+v;uL({targets:b,c:Ht,isHorizontal:w,fixedCoord:U,halfNeg:A,halfPos:I,negSwW:K,negSwCode:G,posSwW:et,posSwCode:ut,allowMedian:X,effMedianCode:E,negArrow:Mt,posArrow:Lt})}}function dL(e,t,n,i,o,s,r,a,c,l,u,h){const f=Math.max(Math.abs(o-n),Math.abs(s-i),1);for(let d=0;d<=f;d++){const p=Math.round(n+(o-n)*d/f),g=Math.round(i+(s-i)*d/f);if(p<0||g<0||p>=e||g>=t)continue;const m=g*e+p;c[m]=r,l[m]=a,u&&(h[m]=vt.RAIL)}}function pL(e,t){const n=t.get(e.from),i=t.get(e.to);if(!n||!i)return e;const o=Math.abs(n.gridPos.x-i.gridPos.x)+Math.abs(n.gridPos.y-i.gridPos.y),s=e.roadProfile==="R3_4L_MED"||e.roadProfile==="R4_6L_MED";return o<6&&s?{...e,roadProfile:"R2_4L",medianStyle:"none"}:e}function mL(e,t){const n=e.roads.map(o=>pL(o,t)),i=new Map;for(const o of e.anchors)i.set(o.id,{wBox:2,hBox:2});for(const o of n){const s=t.get(o.from),r=t.get(o.to);if(!s||!r)continue;const a=gM[o.roadProfile],c=Math.abs(s.gridPos.x-r.gridPos.x)>=Math.abs(s.gridPos.y-r.gridPos.y),l=i.get(s.id),u=i.get(r.id);!l||!u||(c?(l.hBox=Math.max(l.hBox,a),u.hBox=Math.max(u.hBox,a)):(l.wBox=Math.max(l.wBox,a),u.wBox=Math.max(u.wBox,a)))}return{resolvedRoads:n,nodeBox:i}}function gL(e,t,n,i){const o=n.get(t.from),s=n.get(t.to);if(!o||!s)return;const{width:r,height:a,tiles:c,heights:l,sidewalkStyles:u,medianTiles:h,elevatedTiles:f,elevatedHeights:d,roadArrows:p}=e,g=gM[t.roadProfile],m=JP[t.medianStyle],_=Tm[t.sidewalkLeft],S=eh[t.sidewalkLeft],x=Tm[t.sidewalkRight],M=eh[t.sidewalkRight],b=i.get(o.id),w=i.get(s.id);if(!b||!w)return;const A=Math.abs(o.gridPos.x-s.gridPos.x)>=Math.abs(o.gridPos.y-s.gridPos.y),I=Math.ceil(A?b.wBox/2:b.hBox/2),E=Math.ceil(A?w.wBox/2:w.hBox/2),C=o.gridPos.x===s.gridPos.x||o.gridPos.y===s.gridPos.y?[[o.gridPos.x,o.gridPos.y,s.gridPos.x,s.gridPos.y,I,E]]:[[o.gridPos.x,o.gridPos.y,s.gridPos.x,o.gridPos.y,I,1],[s.gridPos.x,o.gridPos.y,s.gridPos.x,s.gridPos.y,1,E]];for(const[F,U,B,Y,W,K]of C)fL(r,a,F,U,B,Y,g,m,_,S,x,M,W,K,c,l,u,h,f,d,p)}function _L(e,t,n,i){for(const o of t)gL(e,o,n,i)}function ML(e,t,n){const{width:i,height:o,tileSize:s,tiles:r,elevatedTiles:a,elevatedHeights:c}=e,l=t.type==="expressway_2l"?1:2,u=t.type==="railway_loop"&&t.isOuterBoundary,h=t.waypoints;for(let f=0;f<h.length;f++){const[d,p]=h[f];u&&n.push({x:(d+.5)*s,y:(p+.5)*s});const g=f+1;if(g>=h.length&&!u)continue;const[m,_]=h[g%h.length];dL(i,o,d,p,m,_,l,2+t.elevationOffset,a,c,!!u,r)}}function xL(e,t){const n=[];for(const i of t)ML(e,i,n);return n}function SL(e,t){const{width:n,height:i,tiles:o,heights:s,baseElevations:r,elevatedTiles:a,medianTiles:c}=e;if(t.x<0||t.y<0||t.x>=n||t.y>=i)return;const l=t.y*n+t.x;t.tile!==void 0&&(o[l]=t.tile),t.height!==void 0&&(s[l]=t.height),t.baseElevation!==void 0&&(r[l]=t.baseElevation),t.elevatedTile!==void 0&&(a[l]=t.elevatedTile),t.medianTile!==void 0&&(c[l]=t.medianTile)}function vL(e,t){for(const n of t.patches)SL(e,n)}function yL(e){const t=e%6;return t===1?"armor":t===3?"health":"powerup"}function EL(e,t,n,i){const o=(t+.5)*i,s=(n+.5)*i;if(e%2===0)return{id:`pk_${e}`,x:o,y:s,kind:"weapon",weaponId:wm[e/2%wm.length]};const r=yL(e);return{id:`pk_${e}`,x:o,y:s,kind:r,powerupType:r==="powerup"?"invuln":void 0}}function TL(e,t,n,i,o){const{width:s,height:r,tileSize:a,tiles:c}=e;if(t<1||n<1||t>=s-1||n>=r-1)return!1;const l=n*s+t;if(i.has(l))return!1;const u=c[l];return u!==vt.SIDEWALK&&u!==vt.PARK?!1:(i.add(l),o.push(EL(o.length,t,n,a)),!0)}function wL(e,t,n,i,o,s){const{width:r,height:a}=e,c=Math.min(r-2,t.tileRect.x+t.tileRect.w),l=Math.min(a-2,t.tileRect.y+t.tileRect.h),u=Math.min(r-2,t.tileRect.x+Math.floor(t.tileRect.w*.5)),h=Math.min(a-2,t.tileRect.y+Math.floor(t.tileRect.h*.5)),f=[[c,l],[c,i],[n,l],[u,i],[u,l],[n,h],[c,h]];let d=0;for(const[p,g]of f)if(TL(e,p,g,o,s)&&(d+=1,d>=4))break}function AL(e,t){const{width:n,height:i,tileSize:o,tiles:s,medianTiles:r}=e,a=[];for(let c=4;c<i-4;c+=7)for(let l=4;l<n-4;l+=7){const u=c*n+l;s[u]!==vt.ROAD||r[u]!==0||a.push({x:(l+.5)*o,y:(c+.5)*o,angle:t()<.5?0:Math.PI/2})}return a}function bL(e,t){if(t.length>=6)return;const{width:n,height:i,tileSize:o,tiles:s}=e;for(let r=2;r<i-2&&t.length<6;r+=4)for(let a=2;a<n-2&&t.length<6;a+=4){const c=s[r*n+a];(c===vt.SIDEWALK||c===vt.PARK||c===vt.ROAD)&&t.push({x:(a+.5)*o,y:(r+.5)*o})}}function RL(e,t,n){const{width:i,height:o,tileSize:s,tiles:r,heights:a}=e,c=(m,_)=>_*i+m,l=(m,_,S)=>{const x=Math.max(2,Math.min(i-4,m)),M=Math.max(2,Math.min(o-4,_));for(let b=0;b<2;b++)for(let w=0;w<2;w++){const A=c(x+w,M+b);r[A]!==vt.ROAD&&(r[A]=S,a[A]=0)}return{x:(x+1)*s,y:(M+1)*s}},u=[l(Math.min(i-6,18),Math.min(o-6,18),vt.PAINT_SHOP)],h=[l(Math.min(i-6,38),Math.min(o-6,18),vt.CRUSHER)],f=[],d=[],p=new Set;for(const m of t){const _=Math.max(1,m.tileRect.x-1),S=Math.max(1,m.tileRect.y-1),x=r[c(_,S)];(x===vt.SIDEWALK||x===vt.PARK)&&(f.push({x:(_+.5)*s,y:(S+.5)*s}),p.add(c(_,S))),wL(e,m,_,S,p,d)}const g=AL(e,n);return bL(e,f),{paintShops:u,crushers:h,spawnPoints:f,vehicleSpawns:g,pickupSpawns:d}}function CL(e,t,n){const{width:i,height:o,tunnelBlockers:s}=e;for(let r=-1;r<=1;r++)for(let a=-1;a<=1;a++){const c=t+a,l=n+r;c>=0&&l>=0&&c<i&&l<o&&(s[l*i+c]=1)}}function IL(e,t,n){const i=[];n.length>=4&&i.push({points:n,closed:!0});for(const o of e.elevatedNetworks)(o.type==="railway_line"||o.type==="railway_loop"&&!o.isOuterBoundary)&&i.push({points:o.waypoints.map(([r,a])=>({x:(r+.5)*t,y:(a+.5)*t})),closed:o.type==="railway_loop"});for(const o of e.railPaths??[])i.push(o);return i}function PL(e){const{width:t,height:n}=e,i=3,o=[[i,i],[t-1-i,i],[t-1-i,n-1-i],[i,n-1-i]];for(const[s,r]of o)CL(e,s,r)}function LL(e,t,n){return n.length>=4&&PL(e),WP(IL(t,e.tileSize,n),t.stationSites??[])}function DL(e,t,n){let i=e[0],o=1/0;for(const s of e){const r=(s.gridPos.x-t)**2+(s.gridPos.y-n)**2;r<o&&(o=r,i=s)}return i}function NL(e,t,n,i,o,s,r,a,c){for(let l=0;l<o&&i+l<t;l++)for(let u=0;u<o&&n+u<e;u++){const h=(i+l)*e+(n+u);a[h]=s,c[h]=r}}function OL(e,t){if(t.length===0)return;const{width:n,height:i,baseElevations:o,biomes:s}=e,r=4;for(let a=0;a<i;a+=r)for(let c=0;c<n;c+=r){const l=c+r*.5,u=a+r*.5,h=DL(t,l,u),f=MM[h.biome];NL(n,i,c,a,r,h.elevation,f,o,s)}}function UL(e,t,n){let i=t,o=0,s=n,r=0;for(const[a,c]of e)i=Math.min(i,a),o=Math.max(o,a),s=Math.min(s,c),r=Math.max(r,c);return{minX:Math.max(0,i),maxX:Math.min(t-1,o),minY:Math.max(0,s),maxY:Math.min(n-1,r)}}function FL(e,t){const{width:n,height:i,baseElevations:o,biomes:s}=e,{minX:r,maxX:a,minY:c,maxY:l}=UL(t.polygon,n,i),u=MM[t.biome];for(let h=c;h<=l;h++)for(let f=r;f<=a;f++){if(!Ws(f+.5,h+.5,t.polygon))continue;const d=h*n+f;o[d]=t.baseElevation,s[d]=u}}function BL(e,t){for(const n of t)FL(e,n)}function kL(e,t,n,i,o){const{width:s,height:r,tiles:a,heights:c,medianTiles:l,crosswalks:u,stopLines:h,roadArrows:f}=e,d=(g,m)=>m*s+g;for(let g=i;g<=o;g++)for(let m=t;m<=n;m++){const _=d(m,g);a[_]=vt.ROAD,c[_]=0,l[_]=0}const p=(g,m,_,S)=>{if(g<0||m<0||g>=s||m>=r)return;const x=d(g,m);if(a[x]!==vt.ROAD)return;u[x]=1,((f[x]&_)!==0||S)&&(h[x]=1)};for(let g=t;g<=n;g++)p(g,i-1,mf,t===n),p(g,o+1,df,t===n);for(let g=i;g<=o;g++)p(t-1,g,pf,i===o),p(n+1,g,gf,i===o)}function HL(e,t,n){const{width:i,height:o,tileSize:s}=e,r=[];for(const a of t){const c=n.get(a.id);if(!c)continue;const l=Math.max(1,a.gridPos.x-Math.floor(c.wBox/2)),u=Math.min(i-2,l+c.wBox-1),h=Math.max(1,a.gridPos.y-Math.floor(c.hBox/2)),f=Math.min(o-2,h+c.hBox-1);kL(e,l,u,h,f),a.hasTrafficLight&&r.push({id:`tl_${a.id}`,x:(l+u+1)*.5*s,y:(h+f+1)*.5*s,radius:Math.max(c.wBox,c.hBox)*s*.75+s,cycleSec:12,phaseOffsetSec:(a.gridPos.x+a.gridPos.y)%3*2})}return r}function zL(e,t,n){const{width:i,tiles:o,baseElevations:s,slopeTiles:r,roadMask:a,roadArrows:c}=e,l=(g,m)=>m*i+g,u=l(t,n);if(o[u]!==vt.ROAD)return;const h=[[l(t,n-1),1,df,1],[l(t+1,n),2,pf,2],[l(t,n+1),4,mf,3],[l(t-1,n),8,gf,4]];let f=0,d=0;const p=s[u];for(const[g,m,_,S]of h)o[g]===vt.ROAD&&(f|=m,d|=_,r[u]===0&&s[g]>p&&(r[u]=S));a[u]=f,c[u]===0&&(c[u]=d)}function GL(e){const{width:t,height:n}=e;for(let i=1;i<n-1;i++)for(let o=1;o<t-1;o++)zL(e,o,i)}const fi=[{id:"shibuya",name:"渋谷スクランブル・アリーナ",description:"密集商業ビルと交差点での乱戦向き（1〜6人）",width:96,height:96,seed:101,hasCircularTrain:!1},{id:"shinjuku",name:"新宿西口・歌舞伎町エリア",description:"高層ビル街とネオン路地裏の二面性（2〜6人）",width:112,height:112,seed:202,hasCircularTrain:!1},{id:"tokyo",name:"東京・皇居外苑エリア",description:"広い大通りとお濠を巡る高速チェイス（2〜6人）",width:128,height:96,seed:303,hasCircularTrain:!1},{id:"yamanote_full",name:"山手線 全域マップ",description:"環状列車が走るフルスケール都市（4〜6人/探索）",width:320,height:560,seed:404,hasCircularTrain:!0},{id:"test_layers",name:"テスト区画（坂・段差・3レイヤー検証）",description:"坂・段差・高架・幹線/生活道路・抜け道を凝縮した検証専用マップ",width:96,height:96,seed:505,hasCircularTrain:!0}];let wl=null;function ez(){return typeof fetch!="function"?Promise.resolve(fi):(wl||(wl=fetch("./maps/v3/index.json").then(async e=>{if(!e.ok)return fi;const t=await e.json();return Array.isArray(t)&&t.length>0&&fi.splice(0,fi.length,...t),fi}).catch(()=>fi)),wl)}const WL={imperial_moat:{car_density:500,ped_density:450,car_multiplier:1,ped_multiplier:1,police_car_ratio:150,police_ped_ratio:130},marunouchi_cbd:{car_density:850,ped_density:800,car_multiplier:1,ped_multiplier:1,good_car_ratio:500,police_car_ratio:120},shibuya_neon:{car_density:850,ped_density:950,car_multiplier:1,ped_multiplier:1,hansya_car_ratio:120,hansya_char_ratio:140},shinjuku_west:{car_density:800,ped_density:850,car_multiplier:1,ped_multiplier:1},akiba_rail:{car_density:650,ped_density:850,car_multiplier:1,ped_multiplier:1},bunkyo_hill:{car_density:450,ped_density:500,car_multiplier:1,ped_multiplier:1},ueno_shitamachi:{car_density:600,ped_density:750,car_multiplier:1,ped_multiplier:1,mugger_ratio:90,hansya_char_ratio:150},bay_warehouse:{car_density:550,ped_density:350,car_multiplier:1,ped_multiplier:1,bad_car_ratio:550,hansya_car_ratio:150}};function VL(e,t={blocks:{}},n={patches:[]},i,o){const s=fi.find(Gt=>Gt.id===i)??fi[0],r=o?{...s,...o}:s,a=i??r.id,c=e.gridSize.width,l=e.gridSize.height,u=e.chunkSize||16,h=e.tileMeters||4,f=xM(r.seed),d=c*l,p={width:c,height:l,tileSize:h,tiles:new Uint8Array(d),heights:new Uint8Array(d),baseElevations:new Uint8Array(d),slopeTiles:new Uint8Array(d),elevatedTiles:new Uint8Array(d),elevatedHeights:new Uint8Array(d),medianTiles:new Uint8Array(d),sidewalkStyles:new Uint8Array(d),biomes:new Uint8Array(d),crosswalks:new Uint8Array(d),roadMask:new Uint8Array(d),roadArrows:new Uint8Array(d),stopLines:new Uint8Array(d),tunnelBlockers:new Uint8Array(d)};OL(p,e.anchors),BL(p,e.zones);const g=new Map;for(const Gt of e.anchors)g.set(Gt.id,Gt);const{resolvedRoads:m,nodeBox:_}=mL(e,g);_L(p,m,g,_);const S=HL(p,e.anchors,_);GL(p);const x=aL(p,e.anchors,t,r.seed,a),M=xL(p,e.elevatedNetworks);vL(p,n);const{paintShops:b,crushers:w,spawnPoints:A,vehicleSpawns:I,pickupSpawns:E}=RL(p,x,f),v=c*h,C=l*h,F=v/2,U=C/2,B=[{id:"zone_nw",name:"商業・繁華街北西",rect:{x:0,y:0,w:F,h:U},car_density:650,good_car_ratio:350,bad_car_ratio:400,police_car_ratio:100,hansya_car_ratio:100,carthief_ratio:50,ped_density:600,mugger_ratio:50,side_by_side_walker_ratio:20,hansya_char_ratio:100,police_ped_ratio:80,hansyaId:"hansya_alpha"},{id:"zone_ne",name:"オフィス・高級街北東",rect:{x:F,y:0,w:F,h:U},car_density:700,good_car_ratio:500,bad_car_ratio:300,police_car_ratio:120,hansya_car_ratio:30,carthief_ratio:50,ped_density:500,mugger_ratio:30,side_by_side_walker_ratio:30,hansya_char_ratio:50,police_ped_ratio:120},{id:"zone_sw",name:"下町・工業南西",rect:{x:0,y:U,w:F,h:U},car_density:550,good_car_ratio:150,bad_car_ratio:550,police_car_ratio:60,hansya_car_ratio:160,carthief_ratio:80,ped_density:550,mugger_ratio:100,side_by_side_walker_ratio:20,hansya_char_ratio:180,police_ped_ratio:50,hansyaId:"hansya_beta"},{id:"zone_se",name:"歓楽・湾岸南東",rect:{x:F,y:U,w:F,h:U},car_density:600,good_car_ratio:300,bad_car_ratio:400,police_car_ratio:80,hansya_car_ratio:140,carthief_ratio:80,ped_density:650,mugger_ratio:80,side_by_side_walker_ratio:40,hansya_char_ratio:140,police_ped_ratio:60,hansyaId:"hansya_gamma"}],Y=[{id:"fac_police_1",kind:"police_station",x:v*.25,y:C*.25,radius:40},{id:"fac_fire_1",kind:"fire_station",x:v*.75,y:C*.25,radius:40},{id:"fac_hospital_1",kind:"hospital",x:v*.25,y:C*.75,radius:40},{id:"fac_church_1",kind:"church",x:v*.5,y:C*.5,radius:24}];for(let Gt=0;Gt<Math.min(4,S.length);Gt++){const N=S[Gt];Y.push({id:`fac_bus_${Gt}`,kind:"bus_stop",x:N.x+h*2,y:N.y,radius:24})}const W=[{id:"hansya_alpha",name:"ザイバツ・コーポレーション",rect:{x:0,y:0,w:F,h:U},colorHex:9647082,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"smg",hate:"rocket"}},{id:"hansya_beta",name:"ヤクザ・シンジケート",rect:{x:0,y:U,w:F,h:U},colorHex:2450411,hostileHansyaIds:["hansya_alpha","hansya_gamma"],weapons:{basic:"pistol",angry:"shotgun",hate:"flamethrower"}},{id:"hansya_gamma",name:"ルーニー・反社勢",rect:{x:F,y:U,w:F,h:U},colorHex:1483594,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"dual_pistol",hate:"molotov"}}],K=LL(p,e,M),G={};for(const Gt of _M)G[Gt]={...WL[Gt],...e.biomeSpawns?.[Gt]??{}};const{tiles:et,heights:ut,baseElevations:Mt,slopeTiles:Lt,elevatedTiles:Ht,elevatedHeights:X,medianTiles:j,sidewalkStyles:pt,biomes:it,crosswalks:Tt,roadMask:Ct,roadArrows:kt,stopLines:ue,tunnelBlockers:zt}=p;return{id:a,width:c,height:l,chunkSize:u,tileSize:h,tiles:et,heights:ut,baseElevations:Mt,slopeTiles:Lt,elevatedTiles:Ht,elevatedHeights:X,medianTiles:j,sidewalkStyles:pt,biomes:it,crosswalks:Tt,roadMask:Ct,roadArrows:kt,stopLines:ue,tunnelBlockers:zt,blocks:x,topology:e,blockOverrides:t,manualPatches:n,spawnPoints:A,vehicleSpawns:I,pickupSpawns:E,paintShops:b,crushers:w,trainLoopWaypoints:M,mapZones:B,biomeSpawns:G,facilityZones:Y,trafficLightZones:S,hansyaZones:W,trainStations:K}}class nz{maxCachedRegions;regionLru=new Map;summaries=new Map;playerCx=0;playerCy=0;tickCounter=0;constructor(t){if(t.maxCachedRegions<1)throw new Error("RegionStreamManager: maxCachedRegions must be >= 1");this.maxCachedRegions=t.maxCachedRegions}updatePlayerPosition(t,n){this.playerCx=Math.floor(t/pe),this.playerCy=Math.floor(n/pe),this.tickCounter++;for(let i=-2;i<=2;i++)for(let o=-2;o<=2;o++){const s=this.playerCx+o,r=this.playerCy+i;if(s<0||r<0)continue;const a=Math.floor(s/jd),c=Math.floor(r/jd);this.touchRegion(`${a}_${c}`)}}touchRegion(t){for(this.regionLru.has(t)&&this.regionLru.delete(t),this.regionLru.set(t,this.tickCounter);this.regionLru.size>this.maxCachedRegions;){const n=this.regionLru.keys().next().value;n!==void 0&&this.regionLru.delete(n)}}getChunkRingState(t,n){const i=Math.abs(t-this.playerCx),o=Math.abs(n-this.playerCy);return i<=1&&o<=1?"active":i<=2&&o<=2?"visual":"summary_only"}getLoadedRegionKeys(){return Array.from(this.regionLru.keys())}setChunkSummary(t){this.summaries.set(`${t.cx}_${t.cy}`,t)}getChunkSummary(t,n){return this.summaries.get(`${t}_${n}`)}evaluateDelayedEvents(t,n,i){const o=this.summaries.get(`${t}_${n}`);if(!o)throw new Error(`ChunkSummary not found for (${t}, ${n})`);const s=Math.max(0,i-o.lastUpdatedTick);return o.lastUpdatedTick=i,{elapsedTicks:s,congestionFactor:o.congestionFactor}}}function iz(e,t){if(typeof BroadcastChannel>"u")throw new Error("BroadcastChannel is not available in this environment");const n=new BroadcastChannel(e);return n.onmessage=i=>{const o=i.data;o?.type==="MAP_PREVIEW_UPDATE"&&o.project&&t({project:o.project,focusCx:o.focusCx??0,focusCy:o.focusCy??0,focusX:o.focusX,focusY:o.focusY})},()=>{n.close()}}function XL(e,t,n,i){return t.heightMode==="manual"||!n||e.precomputed?.objectZPrebaked?t.z:(i??We(e)).meshHeightAt(t.x,t.y)}function YL(e,t){const n=[],i=e.terrainCells.length>0;for(const o of uM(e)){if(!o.kind.startsWith("pickup"))continue;const s=XL(e,o,i,t);n.push({id:o.id,kind:o.kind,x:o.x,y:o.y,z:s})}return n}function $L(e,t){const n=[],{chunksX:i,chunksY:o}=e.spec;for(let s=0;s<o;s++)for(let r=0;r<i;r++)n.push(h_(e,r,s,t));return n}function KL(e){const t=e.terrainCells.length>0?We(e):void 0,n=$L(e,t),i=y_(e.nodes,e.edges,e.terrainCells,e.spec.chunksX,t),o=Ic(e);i.retainingWalls.length>0&&o.retainingWalls.push(...i.retainingWalls);const s=YL(e,t);return{terrainVertices:n,roadVertices:i.layer1RoadVertices,sidewalkVertices:i.layer1SidewalkVertices,lineVertices:i.layer2LineVertices,decalVertices:i.layer3DecalVertices,markingVertices:i.layer3MarkingVertices,tintVertices:i.layer3TintVertices,tintColors:i.layer3TintColors,planterVertices:i.medianPlanterVertices,planterColors:i.medianPlanterColors,railSleeperVertices:i.railSleeperVertices,railTrackVertices:i.railTrackVertices,viaductPillarCapVertices:i.viaductPillarCapVertices,viaductStructureVertices:i.viaductStructureVertices,viaductDecks:i.viaductDecks,viaductPillars:i.viaductPillars,crosswalkDecals:i.layer3DecalPlacements,pickupMarkers:s,proceduralEnv:o}}const pr=new Map;function oz(e,t){pr.set(e,t)}function sz(e){const t=pr.get(e);if(t)return t;const n=globalThis.__v3TestMapLoader;if(n){const i=n(e);if(i)return pr.set(e,i),i}}async function rz(e){const t=pr.get(e);if(t)return t;if(typeof fetch>"u")throw new Error(`loadV3MapProject: fetch is unavailable for ${e}`);const n=await fetch(`./maps/v3/${e}.json`);if(!n.ok)throw new Error(`Failed to load v3 map ${e}: HTTP ${n.status}`);const i=await n.json();return pr.set(e,i),i}const oc="_wp_";function qL(e){const t=new Map;for(const i of e){const o=i.id.lastIndexOf(oc);if(o<=0)continue;const s=i.id.slice(0,o),r=t.get(s)??[];r.push({index:Number(i.id.slice(o+oc.length)),node:i}),t.set(s,r)}const n=new Map;for(const[i,o]of t)n.set(i,o.sort((s,r)=>s.index-r.index).map(s=>s.node));return n}function ZL(e,t){const n=new Set(e.edges.filter(o=>o.kind==="rail").flatMap(o=>[o.from,o.to])),i=[];for(const[o,s]of qL(e.nodes)){if(s.length<2)continue;const r=s.some(l=>n.has(l.id)),a=r&&o.endsWith("_loop");let c="expressway_2l";r&&(c=a?"railway_loop":"railway_line"),i.push({id:o,type:c,elevationOffset:Math.max(1,Math.round(s[0].z/_f)),isOuterBoundary:a,waypoints:s.map(l=>[Math.round(l.x/t),Math.round(l.y/t)])})}return i}function JL(e){const t=new Map(e.nodes.map(i=>[i.id,i])),n=[];for(const i of e.edges){if(i.kind!=="rail"||i.from.includes(oc)&&i.to.includes(oc))continue;const o=t.get(i.from),s=t.get(i.to);!o||!s||n.push({points:[{x:o.x,y:o.y},...(i.controlPoints??[]).map(([r,a])=>({x:r,y:a})),{x:s.x,y:s.y}],closed:!1})}return n}function SM(e,t,n){return{x:Math.max(1,Math.min(e.width-2,Math.round(t/e.ts))),y:Math.max(1,Math.min(e.height-2,Math.round(n/e.ts)))}}function QL(e,t){return e.nodes.filter(n=>!n.id.includes("_wp_")).map(n=>{const i=We(e).evaluate(n.x,n.y),o=Math.max(0,Math.min(2,Math.round((n.z||i.z)/_f)));return{id:n.id,name:n.id,gridPos:SM(t,n.x,n.y),elevation:o,biome:"shibuya_neon",hasTrafficLight:!!n.hasTrafficLight}})}function nh(e,t,n,i,o){return{id:t,from:n,to:i,roadProfile:e.roadProfile,medianStyle:e.medianStyle,sidewalkLeft:e.sidewalkLeft,sidewalkRight:e.sidewalkRight,elevation:1,trafficDensity:.7,routingStyle:o}}function jL(e,t,n,i,o){return{id:t,name:t,gridPos:SM(e,n,i),elevation:o.elevation,biome:o.biome,hasTrafficLight:!1}}function tD(e,t,n,i,o){const s=vc(t,n,i),r=Math.min(8,Math.max(2,s.length-1));let a=t.from;for(let c=1;c<r;c++){const l=Math.floor(c*(s.length-1)/r),[u,h]=s[l],f=`${t.id}_cp_${c}`;e.anchors.push(jL(e.g,f,u,h,o)),e.roads.push(nh(t,`${t.id}_seg_${c-1}`,a,f,"diagonal_allowed")),a=f}e.roads.push(nh(t,`${t.id}_seg_last`,a,t.to,"diagonal_allowed"))}function eD(e,t,n,i){if(t.elevationMode!=="custom"||e.terrainCells.length===0)return!1;const o=We(e).evaluate((n.x+i.x)*.5,(n.y+i.y)*.5).z;return(t.customHeightMeters??0)-o<=-2}function nD(e,t){const n=new Map(t.anchors.map(o=>[o.id,o])),i=new Map(e.nodes.map(o=>[o.id,o]));for(const o of e.edges){const s=iD(e,o,n,i);s&&oD(t,o,s)}}function iD(e,t,n,i){if(t.elevationMode==="viaduct")return null;const o=n.get(t.from),s=i.get(t.from),r=i.get(t.to);return!o||!n.get(t.to)||!s||!r||eD(e,t,s,r)?null:{fromAnchor:o,a:s,b:r}}function oD(e,t,n){t.controlPoints.length>0?tD(e,t,n.a,n.b,n.fromAnchor):e.roads.push(nh(t,t.id,t.from,t.to,"diagonal_allowed"))}function sD(e,t,n){if(t.terrainCells.length!==0)for(let i=0;i<e.height;i++)for(let o=0;o<e.width;o++){const s=We(t).evaluate((o+.5)*n,(i+.5)*n).z;e.baseElevations[i*e.width+o]=Math.max(0,Math.min(255,Math.round(s/_f)))}}function Mf(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(const[s,r]of e)s<t&&(t=s),s>n&&(n=s),r<i&&(i=r),r>o&&(o=r);return{minX:t,maxX:n,minY:i,maxY:o}}function rD(e){let t=0,n=0;for(const[i,o]of e)t+=i,n+=o;return{cx:t/e.length,cy:n/e.length}}function vM(e,t,n,i){const o=Math.max(0,Math.floor(t.minX/n)),s=Math.max(0,Math.floor(t.minY/n)),r=Math.min(e.width-1,Math.floor(t.maxX/n)),a=Math.min(e.height-1,Math.floor(t.maxY/n));for(let c=s;c<=a;c++)for(let l=o;l<=r;l++)i(l,c)}function aD(e,t,n){const i=Mf(t);vM(e,i,n,(o,s)=>{const r=o*n,a=r+n,c=s*n,l=c+n;Ws(r,c,t)&&Ws(a,c,t)&&Ws(a,l,t)&&Ws(r,l,t)&&xf(e,s*e.width+o)})}function yM(e){if(e.footprintPolygon&&e.footprintPolygon.length>=3)return e.footprintPolygon;if(e.footprintShape==="rounded_barrel")return Qh(e.x,e.y,e.w,e.d)}function cD(e){const t=e.layers.reduce((i,o)=>Math.max(i,o.zBottom+o.height),e.baseZ)+e.roofHeight,n=yM(e);return n?[{...Mf(n),topZ:t,polygon:n}]:e.collisionParts.map(i=>({minX:i.x-i.w*.5,maxX:i.x+i.w*.5,minY:i.y-i.d*.5,maxY:i.y+i.d*.5,topZ:t}))}function Al(e,t,n,i,o=!1){const s=Math.max(0,Math.min(e.width-1,Math.floor(t/i))),a=Math.max(0,Math.min(e.height-1,Math.floor(n/i)))*e.width+s;if(o&&e.tiles[a]===vt.RAIL){e.tiles[a]=vt.BUILDING;return}xf(e,a)}function lD(e,t,n){for(let s=0;s<e.tiles.length;s++)e.tiles[s]===vt.BUILDING&&(e.tiles[s]=vt.PARK);const{buildings:i,waterPads:o}=Ic(t,{includeVisualDetails:!1});for(const s of o)Cm(e,s.x,s.y,s.w,s.d,n,vt.WATER);e.buildingBoxes=i.flatMap(s=>cD(s));for(const s of i){const r=yM(s);if(r){aD(e,r,n);const{cx:c,cy:l}=rD(r);Al(e,c,l,n);const u=Mf(r);Al(e,(u.minX+u.maxX)*.5,(u.minY+u.maxY)*.5,n);continue}const a=s.kind==="station_complex";for(const c of s.collisionParts)Cm(e,c.x,c.y,c.w,c.d,n,vt.BUILDING),Al(e,c.x,c.y,n,a)}}function uD(e,t,n){if(n===vt.BUILDING){xf(e,t);return}(e.tiles[t]===vt.SIDEWALK||e.tiles[t]===vt.PARK)&&(e.tiles[t]=n)}function Rm(e,t,n,i,o){const s=e*t;if(o)return s>=n&&s+t<=i;const r=s+t*.5;return r>=n&&r<=i}function Cm(e,t,n,i,o,s,r){const a=t-i*.5,c=t+i*.5,l=n-o*.5,u=n+o*.5,h=r===vt.BUILDING;vM(e,{minX:a,maxX:c,minY:l,maxY:u},s,(f,d)=>{Rm(d,s,l,u,h)&&Rm(f,s,a,c,h)&&uD(e,d*e.width+f,r)})}const hD=new Set([vt.SIDEWALK,vt.PARK,vt.ROAD]);function xf(e,t){hD.has(e.tiles[t])&&(e.tiles[t]===vt.ROAD&&(e.roadArrows[t]=0,e.stopLines[t]=0,e.crosswalks[t]=0,e.roadMask[t]=0),e.tiles[t]=vt.BUILDING,e.heights[t]=Math.max(2,e.heights[t]))}function fD(e,t,n){e.pickupSpawns=[],e.trafficLightZones=[],e.paintShops=[],e.crushers=[];for(let i=0;i<e.tiles.length;i++)(e.tiles[i]===vt.PAINT_SHOP||e.tiles[i]===vt.CRUSHER)&&(e.tiles[i]=vt.PARK);for(const i of t.objects??[]){const o=Math.max(0,Math.min(e.width-1,Math.floor(i.x/n))),r=Math.max(0,Math.min(e.height-1,Math.floor(i.y/n)))*e.width+o;switch(i.kind){case"pickup_weapon":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"weapon",weaponId:i.weaponId??"pistol"});break;case"pickup_health":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"health"});break;case"pickup_armor":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"armor"});break;case"pickup_powerup":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"powerup",powerupType:"invuln"});break;case"paint_shop":e.paintShops.push({x:i.x,y:i.y}),e.tiles[r]=vt.PAINT_SHOP;break;case"crusher":e.crushers.push({x:i.x,y:i.y}),e.tiles[r]=vt.CRUSHER;break}}dD(e,t)}function dD(e,t){const n=s_(t.nodes,t.edges);for(const i of n)e.trafficLightZones.push({id:`tl_${i.nodeId}`,x:i.x,y:i.y,radius:i.radius,cycleSec:i.isScramble?th:hM,phaseOffsetSec:i.phaseOffsetSec,...i.isScramble?{isScramble:!0}:{}});for(const i of t.nodes)i.override==="scramble"&&(e.trafficLightZones.some(o=>Math.hypot(o.x-i.x,o.y-i.y)<=24)||e.trafficLightZones.push({id:`tl_scramble_${i.id}`,x:i.x,y:i.y,radius:24,cycleSec:th,phaseOffsetSec:0,isScramble:!0}))}function pD(e,t,n,i){if(!e)return!1;for(const o of e)if(t+i>o.minX&&t-i<o.maxX&&n+i>o.minY&&n-i<o.maxY)return!0;return!1}function Sf(e,t,n){if(t<1||n<1||t>=e.width-1||n>=e.height-1)return!1;const i=(t+.5)*e.tileSize,o=(n+.5)*e.tileSize,s=e.playableBounds;if(s?.hasBorder&&(i<s.minX+10||i>s.maxX-10||o<s.minY+10||o>s.maxY-10))return!1;for(let r=-1;r<=1;r++)for(let a=-1;a<=1;a++){const c=e.tiles[(n+r)*e.width+(t+a)];if(c===vt.BUILDING||c===vt.WATER)return!1}return!pD(e.buildingBoxes,i,o,.8)}function mD(e,t,n){e.spawnPoints=e.spawnPoints.filter(i=>Sf(e,Math.floor(i.x/n),Math.floor(i.y/n))),e.spawnPoints.length<6&&gD(e,t,n),e.spawnPoints.length<8&&xD(e,n)}function gD(e,t,n){for(const i of t.nodes){const o=Math.floor(i.x/n),s=Math.floor(i.y/n);Sf(e,o,s)&&e.spawnPoints.push({x:(o+.5)*n,y:(s+.5)*n})}}function _D(e,t){let n=1/0;for(const i of t)n=Math.min(n,Math.hypot(e.x-i.x,e.y-i.y));return n}function MD(e,t){const n=[];for(let i=2;i<e.height-2;i+=4)for(let o=2;o<e.width-2;o+=4)Sf(e,o,i)&&n.push({x:(o+.5)*t,y:(i+.5)*t});return n}function xD(e,t){const n=MD(e,t);for(;e.spawnPoints.length<8&&n.length>0;){let i=0,o=-1;for(let r=0;r<n.length;r++){const a=_D(n[r],e.spawnPoints);a>o&&(o=a,i=r)}const[s]=n.splice(i,1);e.spawnPoints.push(s)}}function Im(e){const t={};for(const n of e.spec.biomes){const i={civilian:Math.max(0,Math.round(n.civilianCount??0)),cop:Math.max(0,Math.round(n.policePedCount??0)),car_thief:Math.max(0,Math.round(n.carthiefCount??0)),mugger:Math.max(0,Math.round(n.muggerCount??0)),side_by_side_walker:Math.max(0,Math.round(n.sideBySideWalkerCount??0)),hansya_member:Math.max(0,Math.round(n.hansyaCharCount??0))},o=i.civilian+i.cop+i.car_thief+i.mugger+i.side_by_side_walker+i.hansya_member,s={good_car:Math.max(0,Math.round(n.goodCarCount??0)),bad_car:Math.max(0,Math.round(n.badCarCount??0)),police:Math.max(0,Math.round(n.policeCarCount??0)),hansya_car:Math.max(0,Math.round(n.hansyaCarCount??0))},r=s.good_car+s.bad_car+s.police+s.hansya_car;t[n.id]={car_density:r>0?600:0,ped_density:o>0?600:0,car_multiplier:n.carMultiplier??1,car_counts:s,ped_counts:i,good_car_ratio:n.goodCarRatio,bad_car_ratio:n.badCarRatio,police_car_ratio:n.policeCarRatio,hansya_car_ratio:n.hansyaCarRatio}}return t}function SD(e){const t=[..._M],n=new Map(t.map((i,o)=>[i,o]));for(const i of e.spec.biomes)n.has(i.id)||(n.set(i.id,t.length),t.push(i.id));return{biomeIds:t,idxOf:n}}function vD(e,t,n){const{biomeIds:i,idxOf:o}=SD(t);e.biomeIds=i;const s=t.chunkBiomes;if(s)for(let r=0;r<e.height;r++){const a=Math.floor(r*n/pe);for(let c=0;c<e.width;c++){const l=Math.floor(c*n/pe),u=s[`${l},${a}`],h=u!==void 0?o.get(u):void 0;h!==void 0&&(e.biomes[r*e.width+c]=h)}}}const ih=new WeakMap;function EM(e){return{...e,tiles:e.tiles.slice(),buildingBoxes:e.buildingBoxes?.slice(),heights:e.heights.slice(),baseElevations:e.baseElevations.slice(),slopeTiles:e.slopeTiles.slice(),elevatedTiles:e.elevatedTiles.slice(),elevatedHeights:e.elevatedHeights.slice(),medianTiles:e.medianTiles.slice(),sidewalkStyles:e.sidewalkStyles.slice(),biomes:e.biomes.slice(),biomeIds:e.biomeIds?.slice(),crosswalks:e.crosswalks.slice(),roadMask:e.roadMask.slice(),roadArrows:e.roadArrows.slice(),stopLines:e.stopLines.slice(),tunnelBlockers:e.tunnelBlockers.slice(),spawnPoints:e.spawnPoints.slice(),vehicleSpawns:e.vehicleSpawns.slice(),pickupSpawns:e.pickupSpawns.map(t=>({...t})),paintShops:e.paintShops.slice(),crushers:e.crushers.slice(),mapZones:e.mapZones.map(t=>({...t})),facilityZones:e.facilityZones.map(t=>({...t}))}}function yD(e,t){const n=ih.get(e)?.get(t);if(n&&!(n.nodesRef!==e.nodes||n.edgesRef!==e.edges||n.cellsRef!==e.terrainCells))return EM(n.map)}function ED(e,t,n){let i=ih.get(e);i||(i=new Map,ih.set(e,i)),i.set(t,{nodesRef:e.nodes,edgesRef:e.edges,cellsRef:e.terrainCells,map:n})}function az(e,t){const n=yD(e,t);if(n)return n;const i=ZP,o={ts:i,width:Math.max(32,Math.round(e.spec.chunksX*pe/i)),height:Math.max(32,Math.round(e.spec.chunksY*pe/i))},s={g:o,anchors:QL(e,o),roads:[]};nD(e,s);const r=e.zoningAreas.map(u=>({id:u.id,biome:u.biome||"shibuya_neon",baseElevation:1,polygon:u.polygon.map(([h,f])=>[Math.round(h/i),Math.round(f/i)])})),a={version:"2.0",gridSize:{width:o.width,height:o.height},chunkSize:16,tileMeters:i,anchors:s.anchors,roads:s.roads,elevatedNetworks:ZL(e,i),zones:r,biomeSpawns:Im(e),railPaths:JL(e),stationSites:FP(e.tileRoles)},c=VL(a,{blocks:{}},{patches:[]},t,{seed:e.spec.seed}),l=Gh(e);if(c.playableBounds=l,l.hasBorder){const u=l.maxX-l.minX,h=l.maxY-l.minY;for(const f of c.facilityZones)f.kind==="police_station"?(f.x=l.minX+u*.25,f.y=l.minY+h*.25):f.kind==="fire_station"?(f.x=l.minX+u*.75,f.y=l.minY+h*.25):f.kind==="hospital"&&(f.x=l.minX+u*.25,f.y=l.minY+h*.75)}return sD(c,e,i),c.biomeSpawns=Im(e),vD(c,e,i),lD(c,e,i),fD(c,e,i),mD(c,e,i),ED(e,t,c),EM(c)}const TM={TERRAIN:{yOffset:0,renderOrder:1},DECAL:{yOffset:.04,renderOrder:2},SHADOW:{yOffset:.08,renderOrder:3},VEHICLE:{yOffset:.12,renderOrder:4},PED:{yOffset:.16,renderOrder:5},VFX:{yOffset:.25,renderOrder:8}},TD={noon:{mode:"noon",skyHex:8900331,fogHex:14477554,fogNear:110,fogFar:460,ambientHex:15331060,groundHex:7893356,ambientIntensity:1.45,sunHex:16776693,sunIntensity:2.6,environmentIntensity:1,shadowTintRgb:[.76,.82,.94],enableHeadlights:!1,hazeNearRatio:.3,hazeFarRatio:4,aviationLightRadius:1,aviationLightIntensity:1},dusk:{mode:"dusk",skyHex:1973038,fogHex:3878218,fogNear:120,fogFar:480,ambientHex:12891645,groundHex:3353402,ambientIntensity:.45,sunHex:16486972,sunIntensity:.65,environmentIntensity:.45,shadowTintRgb:[.46,.48,.68],enableHeadlights:!0,hazeNearRatio:.4,hazeFarRatio:6,aviationLightRadius:1,aviationLightIntensity:1},night:{mode:"night",skyHex:329745,fogHex:593436,fogNear:130,fogFar:520,ambientHex:6583435,groundHex:1120295,ambientIntensity:.25,sunHex:3718648,sunIntensity:.3,environmentIntensity:.2,shadowTintRgb:[.35,.4,.6],enableHeadlights:!0,hazeNearRatio:.5,hazeFarRatio:8,aviationLightRadius:1,aviationLightIntensity:1}};function sc(e){return TD[e]}function wD(e,t,n){let i=0;for(const o of[16,8,0]){const s=e>>o&255,r=t>>o&255;i|=Math.round(s+(r-s)*n)<<o}return i}const AD=["fogNear","fogFar","ambientIntensity","sunIntensity","environmentIntensity","hazeNearRatio","hazeFarRatio","aviationLightRadius","aviationLightIntensity"],bD=["skyHex","fogHex","ambientHex","groundHex","sunHex"];function RD(e,t,n,i){for(const s of AD)i[s]=e[s]+(t[s]-e[s])*n;for(const s of bD)i[s]=wD(e[s],t[s],n);for(let s=0;s<3;s++)i.shadowTintRgb[s]=e.shadowTintRgb[s]+(t.shadowTintRgb[s]-e.shadowTintRgb[s])*n;const o=n<.5?e:t;return i.mode=o.mode,i.enableHeadlights=o.enableHeadlights,i}function CD(e,t,n,i){if(!e||!e.isFog)return;const o=e;if(!i){o.near=t.fogNear,o.far=t.fogFar;return}const s=Math.max(1,n);o.near=s*t.hazeNearRatio,o.far=s*t.hazeFarRatio}const Pm=1.1,cz=.35;function lz(e,t,n,i,o,s){return{x:e,y:s+TM.SHADOW.yOffset,z:t,rotationY:-n,scaleX:i*Pm,scaleZ:o*Pm}}function ID(e,t,n,i,o){let s=0;for(let r=1;r<=4;r++){const a=Math.round(t+i*r),c=Math.round(n+o*r);if(a<0||c<0||a>=e.width||c>=e.height)break;const l=c*e.width+a;if(e.tiles[l]!==vt.BUILDING)continue;const u=e.baseElevations?e.baseElevations[l]:0;if(e.heights[l]+u*.5>=r*1.5){const f=Math.max(1,4-r);s=Math.max(s,f)}}return s}function uz(e,t={x:1,y:1}){const n=new Uint8Array(e.width*e.height),i=Math.hypot(t.x,t.y)||1,o=-t.x/i,s=-t.y/i;for(let r=0;r<e.height;r++)for(let a=0;a<e.width;a++){const c=r*e.width+a;n[c]=e.tiles[c]===vt.BUILDING?0:ID(e,a,r,o,s)}return n}function hz(e,t,n,i=0,o=Ae,s=tn){const r=Math.max(0,n-i),c=.28+s*r;return{x:e+o.x*c,y:t+o.y*c,groundY:i+TM.SHADOW.yOffset}}function fz(e,t,n,i,o){const s=Math.hypot(i-t,o-n);if(s<.1)return!1;const r=e.tileSize*.4,a=Math.ceil(s/r);for(let c=1;c<a;c++){const l=c/a,u=t+(i-t)*l,h=n+(o-n)*l,f=Math.floor(u/e.tileSize),d=Math.floor(h/e.tileSize);if(f<0||d<0||f>=e.width||d>=e.height||e.tiles[d*e.width+f]===vt.BUILDING)return!0}return!1}const PD=1.15,LD=100;function DD(e){e.toneMapping=ag,e.toneMappingExposure=PD}function ND(e){try{const t=new Fu(e),n=new EP,i=t.fromScene(n,.04);return n.dispose(),t.dispose(),i}catch{return null}}function dz(e,t,n,i){const o=sc(n);DD(e),t.background=new lt(o.skyHex),t.fog=new cr(o.fogHex,o.fogNear,o.fogFar),t.environmentIntensity=o.environmentIntensity;const s=ND(e);s&&(t.environment=s.texture);const r=new Sw(o.ambientHex,o.groundHex,o.ambientIntensity),a=new Tw(o.sunHex,o.sunIntensity),c=TP(LD);a.position.set(c.x,c.y,c.z),t.add(r,a);const l={hemi:r,sun:a,envRenderTarget:s,palette:o,updateHaze(u){CD(t.fog,l.palette,u,i)}};return l}const OD="none",UD=300,FD=12/UD,wM={morning:6.5,noon:12,night:21},bl=[[0,"night"],[4.5,"night"],[5.5,"dusk"],[7,"noon"],[16.5,"noon"],[18,"dusk"],[19.5,"night"],[24,"night"]];function pz(e){return e==="morning"||e==="noon"||e==="night"||e==="none"?e:OD}function mz(e){return e==="none"?null:wM[e]}function gz(e,t){const n=(e+t*FD)%24;return n<0?n+24:n}function BD(e,t){const n=Math.min(24,Math.max(0,e));for(let i=1;i<bl.length;i++){const[o,s]=bl[i];if(n>o)continue;const[r,a]=bl[i-1];return t.a=a,t.b=s,t.t=a===s||o<=r?0:(n-r)/(o-r),t}return t.a="night",t.b="night",t.t=0,t}function kD(e){return e.t<.5?e.a:e.b}function Lc(e,t){const n=t[e.a];return n+(t[e.b]-n)*e.t}function _z(e){const t=Math.round(e*60),n=Math.floor(t/60)%24,i=t%60;return`${n}:${i<10?"0":""}${i}`}const HD={noon:0,dusk:.8,night:1};function zD(e){return Lc(e,HD)}const GD={noon:1,dusk:.55,night:.22};function WD(e){return Lc(e,GD)}const VD=3.4,Lm=2.5,XD=.55,Ia=[1,.82,.52],YD=1.6;function ua(e){return Number.isInteger(e)?`${e}.0`:`${e}`}const $D=`
vec3 winCell = floor(vec3(wp.x / ${ua(Lm)}, wp.z / ${ua(Lm)}, wp.y / ${ua(VD)}));
float winHash = fract(sin(winCell.x * 12.9898 + winCell.y * 78.233 + winCell.z * 37.719) * 43758.5453);
float windowLit = step(winHash, ${ua(XD)});
`,KD=3,qD=1,ZD=4,Rl=.2,JD=[.5,.42,.28],AM=1.2,QD=2.2,jD=.8,Dm=.05,bM=.05;function t3(e){const t=e.length;if(t<3)return[];let n=0;for(let o=0;o<t;o++){const s=e[o],r=e[(o+1)%t];n+=s[0]*r[1]-r[0]*s[1]}const i=n>0?1:-1;return e.map((o,s)=>{const r=e[(s+1)%t],a=Math.hypot(r[0]-o[0],r[1]-o[1]),c=a>0?(r[0]-o[0])/a:0,l=a>0?(r[1]-o[1])/a:0;return{ax:o[0],ay:o[1],dx:c,dy:l,nx:l*i,ny:-c*i,len:a}})}function e3(e,t,n,i){if(e.len<=0)return;const o=Math.max(1,Math.round(e.len/t.spacing));for(let s=0;s<o;s++){const r=(s+.5)/o*e.len,a=e.ax+e.dx*r+e.nx*t.offset,c=e.ay+e.dy*r+e.ny*t.offset;i.push({...Dc(a,c,n(a,c)+bM,t.radius,t.rgb),group:t.group})}}const n3=[Ia[0]*Rl,Ia[1]*Rl,Ia[2]*Rl];function i3(e,t){const n={radius:KD,offset:qD,spacing:ZD,rgb:n3,group:"spill"},i=[];for(const o of t3(e))e3(o,n,t,i);return i}function RM(e,t,n,i,o,s){const r=Math.cos(n),a=Math.sin(n),c=-a,l=r,u=s+bM,h=Dm,f=Dm+o,d=i/2,p=Math.min(jD,i/4),g=[-d,-d+p,d-p,d],m=(S,x)=>[e+c*S+r*x,t+l*S+a*x,u];return[[0,1,0,0],[1,1,0,0],[1,0,0,0]].map((S,x)=>({corners:[m(g[x],h),m(g[x+1],h),m(g[x+1],f),m(g[x],f)],rgb:JD,pool:!1,cornerScale:S,group:"shop"}))}function o3(e){return RM(e.x,e.y,e.angle,e.width,e.depth+AM,e.groundZ)}function s3(e,t){return RM(e.x,e.y,e.angle,e.width+AM,QD,t)}const r3=5,Nm=1.5,CM=.06,a3=[1,.78,.45],c3=3,IM=.04;function PM(e){const t=[e>>16&255,e>>8&255,e&255].map(i=>i/255),n=Math.max(.001,...t);return t.map(i=>Math.min(1,.25+i/n*.75))}function Dc(e,t,n,i,o){return{corners:[[e-i,t-i,n],[e+i,t-i,n],[e+i,t+i,n],[e-i,t+i,n]],rgb:o,pool:!0}}function l3(e,t){const n=e.x+Math.cos(e.rotationRad)*Nm,i=e.y+Math.sin(e.rotationRad)*Nm;return Dc(n,i,t(n,i)+CM,r3,a3)}function u3(e,t){const n=e.angleRad??0,i=Math.cos(n),o=Math.sin(n),s=e.width/2,r=e.depth/2+IM,a=PM(e.colorHex),c=e.zBottom,l=e.zBottom+e.height,u=[];for(const h of[1,-1]){const f=e.x-o*r*h,d=e.y+i*r*h,p=[f-i*s*h,d-o*s*h,c],g=[f+i*s*h,d+o*s*h,c];u.push({corners:[p,g,[g[0],g[1],l],[p[0],p[1],l]],rgb:a,pool:!1})}return u.push(Dc(e.x,e.y,t(e.x,e.y)+CM,c3,a)),u}const h3=1;function f3(e){const t=e.facing??[0,1],n=t[1]!==0?e.w:e.d,i=t[1]!==0?e.d:e.w,o=n/2,s=i/2+IM,r=-t[1],a=t[0],c=e.x+t[0]*s,l=e.y+t[1]*s,u=e.z+h3,h=e.z+e.h,f=[c-r*o,l-a*o,u],d=[c+r*o,l+a*o,u];return{corners:[f,d,[d[0],d[1],h],[f[0],f[1],h]],rgb:PM(e.colorHex??14870768),pool:!1}}const LM=1.4,DM=16,NM=12,oh=5,OM=3.5,Mz=[1,.96,.85],xz=[1,.12,.1],Sz=1.35,vz=1.25,sh=.25,yz=90;function kn(e,t,n){const i=Math.min(1,Math.max(0,(n-e)/(t-e)));return i*i*(3-2*i)}function d3(e,t){return kn(.68,.94,t)/(1+.035*e*e)*kn(1.2,2.2,e)}function p3(e,t){return kn(.55,.9,-t)/(1+.25*e*e)*kn(1,1.6,e)}function UM(e,t){return kn(1,1-sh,e)*kn(1,1-sh,Math.abs(t*2-1))}function Ez(e,t){const n=e*DM,i=(t*2-1)*NM,o=Math.hypot(n,i);return o<1e-6?0:d3(o,n/o)*UM(e,t)}function Tz(e,t){const n=e*oh,i=(t*2-1)*OM,o=Math.hypot(n,i);return o<1e-6?0:p3(o,-n/o)*UM(e,t)}function wz(e,t,n=1,i=1,o=0){const s=Math.cos(e.angle),r=Math.sin(e.angle),a=DM*n,c=e.length/2-LM+a/2;return t.x=e.x+s*c-r*o,t.y=e.y+r*c+s*o,t.heading=e.angle,t.length=a,t.width=NM*2*i,t}function Az(e,t){const n=Math.cos(e.angle),i=Math.sin(e.angle),o=e.length/2-LM+oh/2;return t.x=e.x-n*o,t.y=e.y-i*o,t.heading=e.angle+Math.PI,t.length=oh,t.width=OM*2,t}const m3=10,g3=6,_3=8;function Nc(e,t,n,i){const o=(e*2-1)*n,s=(t*2-1)*n,r=Math.hypot(o,s),a=r/n,c=kn(1,1-sh,a);return r<1e-6?i(0,1)*c:i(r,o/r)*c}function bz(e,t){return Nc(e,t,m3,(n,i)=>kn(.8,.97,Math.abs(i))/(1+.03*n*n)*kn(.6,1.4,n))}function Rz(e,t){return Nc(e,t,g3,n=>kn(.3,.9,n)/(1+.08*n*n))}function Cz(e,t){return Nc(e,t,_3,n=>1/(1+.05*n*n))}const FM=5,Om=1,M3=2.5,Um=.5,Fm=.55;function x3(e,t){return Nc(e,t,FM,n=>1/(1+.15*n*n))}const S3=4,Iz=6,Bm=4.5,Pz=40;function Lz(e,t){return e>=S3&&t>.001}function Dz(e,t){return t.x=Bm*Math.sin(e*.53)*Math.cos(e*.21),t.y=Bm*Math.sin(e*.37+1.3),t}const v3=["windowSpill","shopFront","ambient","exposure","fog"],y3=2,BM=Object.freeze({windowSpill:1,shopFront:1,ambient:1,exposure:1,fog:1});function Nz(e){const t=typeof e=="object"&&e!==null?e:{},n={...BM};for(const i of v3){const o=t[i];typeof o=="number"&&Number.isFinite(o)&&(n[i]=Math.min(y3,Math.max(0,o)))}return n}const E3={noon:0,dusk:.4,night:1};function T3(e){return Lc(e,E3)}function kM(e,t,n){let i=0;for(const o of[16,8,0]){const s=e>>o&255,r=t>>o&255;i|=Math.round(s+(r-s)*n)<<o}return i}const w3=10467046,A3=.35,b3=.5;function R3(e,t,n,i,o){const s=n*i;return o.intensity=t+A3*s,o.hex=s>0?kM(e,w3,Math.min(1,b3*s)):e,o}const C3=.35,I3=.25;function P3(e,t,n){const i=e*t;return n.exposure=1+C3*i,n.gamma=1/(1+I3*i),n}const L3=2899824,D3=.6;function N3(e,t,n){const i=t*n;return i>0?kM(e,L3,Math.min(1,D3*i)):e}const O3=62,rc=2.5,U3=12,km=6,F3=18,$i=Object.freeze({dirX:Ae.x,dirY:Ae.y,lengthPerMeter:tn,strength:1});function B3(e,t,n){const i=Math.min(1,Math.max(0,(n-e)/(t-e)));return i*i*(3-2*i)}function k3(e,t){const n=(e-12)*Math.PI/12;t.dirX=Math.sin(n),t.dirY=-Math.cos(n);const i=(e-km)/(F3-km),o=i>0&&i<1?O3*Math.sin(Math.PI*i):0,s=Math.tan(o*Math.PI/180);return t.lengthPerMeter=s>1/rc?1/s:rc,t.strength=B3(0,U3,o),t}function H3(e,t,n){const i=-e.dirX*e.lengthPerMeter,o=-e.dirY*e.lengthPerMeter,s=t/Math.hypot(i,1,o);return n.x=i*s,n.y=s,n.z=o*s,n}const z3=10,Hm=6,G3=.25,W3=.85,V3=.25,X3=.45,zm=.06,Y3=.1,$3=.35,K3=.5,ha=.3,q3=2;function Z3(e,t){const n=e.normal,i=t.dirX*n[0]+t.dirY*n[1],o=t.dirX-2*i*n[0],s=t.dirY-2*i*n[1],r=e.z0*t.lengthPerMeter,a=e.z1*t.lengthPerMeter,[c,l]=e.wall;return[[c[0]+o*r,c[1]+s*r],[l[0]+o*r,l[1]+s*r],[l[0]+o*a,l[1]+s*a],[c[0]+o*a,c[1]+s*a]]}function J3(e){return e.kind==="office_building"||G_(e)>=z3}function Q3(e){let t=Math.imul(Math.round(e.x*10),73856093)^Math.imul(Math.round(e.y*10),19349663)|0;t=Math.imul(t^t>>>15,2246822519),t^=t>>>13;const n=(t>>>0)/4294967296;return zm+(Y3-zm)*n}function j3(e){const t=[];for(const n of e.layers){if(n.role!=="ground"&&n.role!=="lower"&&n.role!=="mid")continue;const i=Math.max(1,n.repeatY),o=n.height/i;for(let s=0;s<i&&t.length<Hm;s++){const r=n.zBottom-e.baseZ+s*o;t.push([r+o*G3,r+o*W3])}}return t.sort((n,i)=>n[0]-i[0]).slice(0,Hm)}function tN(e){let t=0,n=0;for(const i of e)t+=i[0],n+=i[1];return[t/e.length,n/e.length]}function eN(e,t,n){const i=t[0]-e[0],o=t[1]-e[1],s=Math.hypot(i,o);if(s<1e-6)return null;let r=o/s,a=-i/s;return r*((e[0]+t[0])/2-n[0])+a*((e[1]+t[1])/2-n[1])<0&&(r=-r,a=-a),[r,a]}function nN(e,t){return t<=1?1:1-(1-K3)*e/(t-1)}function iN(e,t,n,i,o,s){const r=Math.hypot(t[0]-e[0],t[1]-e[1]);if(r<q3)return;const a=(t[0]-e[0])/r,c=(t[1]-e[1])/r,l=[e[0]+a*ha,e[1]+c*ha],u=[t[0]-a*ha,t[1]-c*ha];for(let h=0;h<i.length;h++){const[f,d]=i[h],p=o*nN(h,i.length);s.push({wall:[l,u],z0:f,z1:d,normal:[n[0],n[1]],opacity:p,farOpacity:p*$3})}}function oN(e){if(!J3(e))return[];const t=j3(e);if(t.length===0)return[];const n=Q3(e),i=[];for(const o of Sr(e)){const s=o.polygon,r=tN(s);for(let a=0;a<s.length;a++){const c=s[a],l=s[(a+1)%s.length],u=eN(c,l,r);u&&iN(c,l,u,t,n,i)}}return i}function ds(e,t,n,i){if(e.userData[t])return;e.userData[t]=!0;const o=e.onBeforeCompile.bind(e),s=e.customProgramCacheKey.bind(e);e.onBeforeCompile=(r,a)=>{o(r,a),i(r)},e.customProgramCacheKey=()=>`${s()}|${n}`,e.needsUpdate=!0}const Bo={uShadowDelta:{value:new yt(0,0)},uSunDir:{value:new yt($i.dirX,$i.dirY)},uSunLength:{value:$i.lengthPerMeter},uSunStrength:{value:$i.strength}},ko={...$i},HM=[];function zM(){return Bo}function sN(){return ko}function GM(e){const t=ko.strength;e.material.opacity=e.opacity*t,e.alphaTest>0&&(e.material.alphaTest=e.alphaTest*t),e.material.visible=t>.001}function rN(e){ko.dirX=e.dirX,ko.dirY=e.dirY,ko.lengthPerMeter=e.lengthPerMeter,ko.strength=e.strength,Bo.uShadowDelta.value.set(e.dirX*e.lengthPerMeter-Ae.x*tn,e.dirY*e.lengthPerMeter-Ae.y*tn),Bo.uSunDir.value.set(e.dirX,e.dirY),Bo.uSunLength.value=e.lengthPerMeter,Bo.uSunStrength.value=e.strength;for(const t of HM)GM(t)}const Cl="#include <common>",ac="#include <project_vertex>",aN=`attribute float shadowH;
uniform vec2 uShadowDelta;
`,cN=`attribute float shadowH;
attribute vec2 shadowSlope;
uniform vec2 uShadowDelta;
`,lN=`${ac}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, 0.0, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`,uN=`${ac}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, dot(shadowSlope, uShadowDelta) * shadowH, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`;function WM(e,t=!1){if(e.userData.sunShadowAttached)return;const n=t?cN:aN,i=t?uN:lN;ds(e,"sunShadowAttached",t?"sunShadowSlope":"sunShadow",o=>{o.vertexShader.includes(ac)&&(o.uniforms.uShadowDelta=Bo.uShadowDelta,o.vertexShader=o.vertexShader.includes(Cl)?o.vertexShader.replace(Cl,`${Cl}
${n}`):n+o.vertexShader,o.vertexShader=o.vertexShader.replace(ac,i))}),VM(e)}function VM(e){const t={material:e,opacity:e.opacity,alphaTest:e.alphaTest};HM.push(t),GM(t)}const hN=16771266,fN=ji+.02,dN=3;let Ds=null;const pN=`attribute vec3 glare;
uniform vec2 uSunDir;
uniform float uSunLength;
uniform float uSunStrength;
varying float vGlareFacing;
`,mN=`#include <begin_vertex>
vec2 glareR = reflect(uSunDir, glare.yz);
transformed.xz += glareR * glare.x * uSunLength;
vGlareFacing = smoothstep(${V3.toFixed(2)}, ${X3.toFixed(2)}, -dot(uSunDir, glare.yz)) * uSunStrength;
`;function gN(e){ds(e,"glareSunAttached","glareSun",t=>{const n=zM();t.uniforms.uSunDir=n.uSunDir,t.uniforms.uSunLength=n.uSunLength,t.uniforms.uSunStrength=n.uSunStrength,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
${pN}`).replace("#include <begin_vertex>",mN),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying float vGlareFacing;`).replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.a *= vGlareFacing;`)})}function XM(){return Ds||(Ds=new Ve({color:hN,vertexColors:!0,transparent:!0,blending:Zo,depthWrite:!1,side:qt,polygonOffset:!0,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),gN(Ds),Ds)}function _N(e){const t=XM();t.opacity=e,t.visible=e>.001}const MN=[0,1,2,0,2,3];function xN(e,t,n){const i=Z3(e,rM);for(const o of MN){const s=e.wall[o===0||o===3?0:1],[r,a]=i[o];n.pos.push(s[0],t(r,a)+fN,s[1]),n.col.push(1,1,1,o<2?e.opacity:e.farOpacity),n.glare.push(o<2?e.z0:e.z1,e.normal[0],e.normal[1])}}function SN(e,t){const n={pos:[],col:[],glare:[]};let i=0;for(const r of e)for(const a of oN(r))xN(a,t,n),i=Math.max(i,a.z1);if(n.pos.length===0)return null;const o=new ae;o.setAttribute("position",new Ut(new Float32Array(n.pos),3)),o.setAttribute("color",new Ut(new Float32Array(n.col),4)),o.setAttribute("glare",new Ut(new Float32Array(n.glare),3)),o.computeBoundingSphere(),o.boundingSphere&&(o.boundingSphere.radius+=i*rc);const s=new Pt(o,XM());return s.name="glassGlare",s.renderOrder=dN,s.userData.noOcclusion=!0,s}const vN=30,Gm=12,yN=15,EN=.5,TN=1.5,wN=8,AN=10,bN=14,Wm=.18,cc=1.8,Vm=.1,lc=.7,vf=.3,RN=.15,Xm=10,CN=1.15,IN=[.55,.5,.4],PN=.07,LN=[1,.92,.78];function Ym(e,t,n,i,o){const s=n==="left"?e.sidewalkLeft:e.sidewalkRight;if((ye[s]??0)<TN)return;const r=je(t),a=Ge[e.roadProfile],c=a*.5+EN,l=a>=bN?AN:wN,u=n==="left"?1:-1,h=Gm+(n==="right"?yN:0);for(let f=h;f<=r-Gm+1e-9;f+=vN){const{point:d,tangent:p}=hn(t,f),g=-p[1]*u,m=p[0]*u,_=d[0]+g*c,S=d[1]+m*c;o.push({edgeId:e.id,side:n,along:f,x:_,y:S,z:i(_,S),angle:Math.atan2(-m,-g),height:l,headX:_-g*cc,headY:S-m*cc})}}function DN(e,t){const n=fs(e.nodes,e.edges),i=(e.objects??[]).filter(r=>r.kind==="lamp"),o=Xm*Xm,s=[];for(const r of e.edges){if(r.kind!=="road"||r.elevationMode!=="ground")continue;const a=n.edges.get(r.id)?.base;!a||a.length<2||(Ym(r,a,"left",t,s),Ym(r,a,"right",t,s))}return s.filter(r=>i.every(a=>(a.x-r.x)**2+(a.y-r.y)**2>o))}function er(e,t,n,i,o){const s=Math.cos(n)*(i/2),r=Math.sin(n)*(i/2),a=-Math.sin(n)*(o/2),c=Math.cos(n)*(o/2);return[[e-s-a,t-r-c],[e+s-a,t+r-c],[e+s+a,t+r+c],[e-s+a,t-r+c]]}function YM(e){const t=e.height,n=cc+lc/2,i=Math.cos(e.angle),o=Math.sin(e.angle);return[{polygon:er(e.x,e.y,e.angle,Wm,Wm),z0:0,z1:t,kind:"pole"},{polygon:er(e.x+i*n/2,e.y+o*n/2,e.angle,n,Vm),z0:t-Vm,z1:t,kind:"arm"},{polygon:er(e.headX,e.headY,e.angle,lc,vf),z0:t-RN,z1:t+.02,kind:"luminaire"}]}function NN(e){const[t,n,i]=YM(e),o=cc+lc/2,s=Math.cos(e.angle),r=Math.sin(e.angle),a=er(e.x+s*o/2,e.y+r*o/2,e.angle,o,vf);return[{polygon:t.polygon,height:t.z1},{polygon:a,baseHeight:i.z0,height:n.z1}]}function ON(e,t){const n=Dc(e.headX,e.headY,t(e.headX,e.headY)+PN,e.height*CN,IN),i=e.z+e.height+.03,o=er(e.headX,e.headY,e.angle,lc*.9,vf*.8),s={corners:[[o[0][0],o[0][1],i],[o[1][0],o[1][1],i],[o[2][0],o[2][1],i],[o[3][0],o[3][1],i]],rgb:LN,pool:!1};return[n,s]}const UN=64;function $M(e){const t=UN,n=new Uint8Array(t*t*4);for(let o=0;o<t;o++)for(let s=0;s<t;s++){const r=(o*t+s)*4;n[r]=255,n[r+1]=255,n[r+2]=255,n[r+3]=Math.round(Math.min(1,Math.max(0,e((s+.5)/t,(o+.5)/t)))*255)}const i=new io(n,t,t,Ne);return i.magFilter=_e,i.minFilter=_e,i.needsUpdate=!0,i}let $m=null;function FN(){return $m??=$M((e,t)=>{const n=Math.max(0,1-Math.hypot(e*2-1,t*2-1));return n*n*(3-2*n)}),$m}let Ns=null;const KM={uGlowGains:{value:new yt(1,1)}};function BN(e,t){KM.uGlowGains.value.set(e,t)}const kN="vColor.rgb *= glowGroup < 0.5 ? 1.0 : (glowGroup < 1.5 ? uGlowGains.x : uGlowGains.y);";function HN(e){e.uniforms.uGlowGains=KM.uGlowGains,e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
attribute float glowGroup;
uniform vec2 uGlowGains;`).replace("#include <color_vertex>",`#include <color_vertex>
${kN}`)}function qM(){return Ns||(Ns=new Ve({map:FN(),vertexColors:!0,transparent:!0,opacity:0,blending:Zo,depthWrite:!1,fog:!1,side:qt,visible:!1}),ds(Ns,"nightGlowGains","nightGlowGains",HN),Ns)}function zN(e){const t=qM();t.opacity=e,t.visible=e>.001}function GN(e,t,n,i,o={}){const s=[];for(const r of e.objects??[])r.kind==="lamp"&&s.push(l3({x:r.x,y:r.y,z:r.z??0,rotationRad:r.rotationRad??0},n));for(const r of o.streetLights??[])s.push(...ON(r,n));for(const r of t)VN(r,n,i,o,s);return o.shopFront&&WN(o.shopFront,n,s),s}const Km=1;function WN(e,t,n){if(e.underAwnings){for(const i of e.awnings)n.push(...o3(i));return}for(const i of e.entrances){const o=i.x+Math.cos(i.angle)*Km,s=i.y+Math.sin(i.angle)*Km;n.push(...s3(i,t(o,s)))}}function VN(e,t,n,i,o){for(const s of e.projectingSigns??[])o.push(...u3(s,t));n&&$N(e,n,o),i.windowSpill&&XN(e,t,o)}function XN(e,t,n){for(const i of Sr(e))(i.baseHeight??0)>0||n.push(...i3(i.polygon,t))}const YN={spill:1,shop:2};function $N(e,t,n){if(e.kind!=="commercial_building")return;const i=uf(e,{biome:t(e.x,e.y)});for(const o of i?.items??[])o.kind==="billboard"&&n.push(f3(o))}const qm=.5,KN=[[0,0],[1,0],[1,1],[0,1]],qN=[0,1,2,0,2,3],ZN=8;function JN(e,t){const[n,i,o,s]=e.corners,r=(n[0]+o[0])*.5,a=(n[1]+o[1])*.5,c=Math.max(.12,n[2]-t(r,a)),l=ZN,u=(f,d)=>{const p=n[0]+(i[0]-n[0])*f+(s[0]-n[0])*d,g=n[1]+(i[1]-n[1])*f+(s[1]-n[1])*d;return[p,g,t(p,g)+c]},h=[];for(let f=0;f<l;f++)for(let d=0;d<l;d++){const p=d/l,g=(d+1)/l,m=f/l,_=(f+1)/l,S=u(p,m),x=u(g,m),M=u(g,_),b=u(p,_),w=QN(S,x,M,b,u,p,g,m,_);w>0&&(S[2]+=w,x[2]+=w,M[2]+=w,b[2]+=w),h.push({...e,corners:[S,x,M,b],uvs:[[p,m],[g,m],[g,_],[p,_]]})}return h}function QN(e,t,n,i,o,s,r,a,c){const l=(s+r)*.5,u=(a+c)*.5,h=o(l,u)[2],f=Math.min((e[2]+n[2])*.5,(t[2]+i[2])*.5);let d=Math.max(0,h-f);const p=[[l,a,(e[2]+t[2])*.5],[r,u,(t[2]+n[2])*.5],[l,c,(i[2]+n[2])*.5],[s,u,(e[2]+i[2])*.5]];for(const[g,m,_]of p){const S=o(g,m)[2]-_;S>d&&(d=S)}return d}function jN(e,t,n,i,o,s,r){r[n]=e.group?YN[e.group]:0;const a=e.corners[t],c=e.cornerScale?e.cornerScale[t]:1,l=n*3;i[l]=a[0],i[l+1]=a[2],i[l+2]=a[1],o[l]=e.rgb[0]*c,o[l+1]=e.rgb[1]*c,o[l+2]=e.rgb[2]*c;const u=n*2,h=e.uvs?e.uvs[t]:KN[t];s[u]=e.pool?h[0]:qm,s[u+1]=e.pool?h[1]:qm}function tO(e,t){if(e.length===0)return null;const n=t?e.flatMap(u=>u.pool?JN(u,t):[u]):e,i=new Float32Array(n.length*18),o=new Float32Array(n.length*18),s=new Float32Array(n.length*12),r=new Float32Array(n.length*6);let a=0;for(const u of n)for(const h of qN)jN(u,h,a++,i,o,s,r);const c=new ae;c.setAttribute("position",new Ut(i,3)),c.setAttribute("color",new Ut(o,3)),c.setAttribute("uv",new Ut(s,2)),c.setAttribute("glowGroup",new Ut(r,1)),c.computeBoundingSphere();const l=new Pt(c,qM());return l.name="nightGlow",l.renderOrder=6,l.userData.noOcclusion=!0,l}function eO(e,...t){const n=t[2],i=tO(GN(...t),n);return i&&e.add(i),i}const ZM=16317180,JM=15857145;let Zm=null,Jm=null;const nO=new lt(ZM),iO=new lt(JM);function QM(){return Zm??=new Ve({color:ZM,side:qt}),Zm}function jM(){return Jm??=new Ve({color:JM,side:qt}),Jm}function oO(e){QM().color.copy(nO).multiplyScalar(e),jM().color.copy(iO).multiplyScalar(e)}const uc={uWindowGlow:{value:0},tWindowMask:{value:null}};function sO(e){uc.uWindowGlow.value=e}function rO(e){uc.tWindowMask.value=e}const aO=Ia.map(e=>(e*YD).toFixed(3)).join(", "),cO=`#include <emissivemap_fragment>
#ifdef USE_MAP
if (uWindowGlow > 0.001) {
  vec3 wp = vWinPos;
${$D}
  float winMask = texture2D(tWindowMask, vMapUv).r;
  totalEmissiveRadiance += vec3(${aO}) * (uWindowGlow * winMask * windowLit);
}
#endif`;function lO(e){if(e.userData.windowGlow)return;e.userData.windowGlow=!0;const t=e.onBeforeCompile.bind(e),n=e.customProgramCacheKey.bind(e);e.onBeforeCompile=(i,o)=>{t(i,o),i.uniforms.uWindowGlow=uc.uWindowGlow,i.uniforms.tWindowMask=uc.tWindowMask,i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vWinPos;`).replace("#include <project_vertex>",`#include <project_vertex>
vWinPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vWinPos;
uniform float uWindowGlow;
uniform sampler2D tWindowMask;`).replace("#include <emissivemap_fragment>",cO)},e.customProgramCacheKey=()=>`${n()}|windowGlow`}const uO=256,hO={noon:1,dusk:0,night:0},fO=100;function Oz(){const e=sc("noon");return{blend:{a:"noon",b:"noon",t:0},palette:{...e,shadowTintRgb:[...e.shadowTintRgb]},sun:{...$i},key:"",cloudStrength:1,nightStrength:0,markingBrightness:1,hours:null,dominant:"noon",tuning:{...BM},nightTuneWeight:0,tone:{exposure:1,gamma:1}}}function Uz(e,t){t.hours=e,e===null?Object.assign(t.sun,$i):k3(e,t.sun);const n=BD(e??wM.noon,t.blend),i=`${n.a}>${n.b}:${Math.round(n.t*uO)}`;return i===t.key?!1:(t.key=i,RD(sc(n.a),sc(n.b),n.t,t.palette),t.cloudStrength=Lc(n,hO),t.nightStrength=zD(n),t.markingBrightness=WD(n),t.dominant=kD(n),t.nightTuneWeight=T3(n),!0)}function Fz(e){return P3(e.tuning.exposure,e.nightTuneWeight,e.tone)}const fa={x:0,y:0,z:0},Il={hex:0,intensity:0};function dO(e,t){t&&(H3(e.sun,fO,fa),t.position.set(fa.x,fa.y,fa.z))}function Bz(e,t){const n=e.palette,i=e.nightTuneWeight;if(t.scene){t.scene.background instanceof lt?t.scene.background.setHex(n.skyHex):t.scene.background=new lt(n.skyHex),t.scene.environmentIntensity=n.environmentIntensity;const o=N3(n.fogHex,e.tuning.fog,i);t.scene.fog instanceof cr?t.scene.fog.color.setHex(o):t.scene.fog=new cr(o,n.fogNear,n.fogFar)}t.hemi&&(R3(n.ambientHex,n.ambientIntensity,e.tuning.ambient,i,Il),t.hemi.color.setHex(Il.hex),t.hemi.groundColor.setHex(n.groundHex),t.hemi.intensity=Il.intensity),t.sun&&(t.sun.color.setHex(n.sunHex),t.sun.intensity=n.sunIntensity,dO(e,t.sun))}function kz(e,t){_N(e.cloudStrength),sO(t.windowGlow?e.nightStrength:0),zN(e.nightStrength),BN(e.tuning.windowSpill,e.tuning.shopFront),oO(e.markingBrightness),rN(e.sun)}const pO={EXPLODE_SMALL:{radiusMeters:6.5,hasRing:!0,shakeAmplitude:.45,shakeDurationSec:.28},EXPLODE_NORMAL:{radiusMeters:11,hasRing:!0,shakeAmplitude:.8,shakeDurationSec:.36},EXPLODE_LARGE:{radiusMeters:18,hasRing:!0,shakeAmplitude:1.2,shakeDurationSec:.45},EXPLODE_NO_RING:{radiusMeters:7,hasRing:!1,shakeAmplitude:.3,shakeDurationSec:.25}},mO=28,gO={maxHp:100,maxArmor:100,walkSpeed:4.5,sprintSpeed:7,respawnWaitSec:3,respawnInvulnSec:2,tileSizeMeters:4},_O={civilianKill:25,civilianVehicleExplode:100,copKill:180,policeCarExplode:250,swatKill:220,swatVehicleExplode:350,agentKill:300,agentVehicleExplode:450,militaryKill:350,militaryVehicleExplode:500},MO=[{level:1,crimeScoreThreshold:100,maxPoliceCars:1,cooldownSec:15,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:2,crimeScoreThreshold:300,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:3,crimeScoreThreshold:600,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:4,crimeScoreThreshold:1e3,maxPoliceCars:3,cooldownSec:0,deployVehicles:["police","swat"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:5,crimeScoreThreshold:1600,maxPoliceCars:5,cooldownSec:0,deployVehicles:["agent_car"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0},{level:6,crimeScoreThreshold:2400,maxPoliceCars:6,cooldownSec:0,deployVehicles:["land_roamer","apc","tank","armed_land_roamer"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0}],xO=["#38bdf8","#f43f5e","#22c55e","#facc15","#c084fc","#fb923c"],ps={EXPLOSION_SPECS:pO,PLAYER_VISIBILITY_RADIUS:mO,PLAYER_CONFIG:gO,CRIME_SCORE_WEIGHTS:_O,WANTED_LEVELS:MO,PLAYER_COLORS:xO},SO={name:"コンパクトカー",maxSpeed:31,accel:24,turnRate:3.4,maxHp:200,massRatio:.8,rearEndStability:1.8,brakeFriction:2.2,handbrakeSlide:.65,skidThreshold:.45,antiStrength:1.4,colorHex:"#38bdf8",widthMeters:1.8,lengthMeters:3.6,heightMeters:1.5,specialAction:"none",classKey:"standard",skidSize:"small",engineSound:"sedan",hornSound:"car",trafficBucket:"bad_car",syncOrder:0},vO={name:"東京タクシー / セダン",maxSpeed:36,accel:27,turnRate:2.8,maxHp:260,massRatio:1,rearEndStability:2.2,brakeFriction:2,handbrakeSlide:.55,skidThreshold:.5,antiStrength:1,colorHex:"#facc15",widthMeters:1.9,lengthMeters:4.3,heightMeters:1.7,specialAction:"none",classKey:"standard",skidSize:"medium",engineSound:"sedan",hornSound:"car",trafficBucket:"bad_car",syncOrder:1},yO={name:"スポーツクーペ",maxSpeed:48,accel:36,turnRate:3.3,maxHp:200,massRatio:.9,rearEndStability:1.4,brakeFriction:3,handbrakeSlide:.8,skidThreshold:.3,antiStrength:1.2,colorHex:"#ef4444",widthMeters:1.9,lengthMeters:4.2,heightMeters:1.45,specialAction:"none",classKey:"standard",skidSize:"medium",engineSound:"sports",hornSound:"car",trafficBucket:"good_car",syncOrder:2},EO={name:"配送トラック",maxSpeed:28,accel:21,turnRate:2,maxHp:400,massRatio:2.4,rearEndStability:2.8,brakeFriction:1.2,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.65,colorHex:"#e2e8f0",widthMeters:2.3,lengthMeters:5.4,heightMeters:2.35,specialAction:"none",classKey:"standard",skidSize:"huge",engineSound:"truck",hornSound:"truck",trafficBucket:"bad_car",syncOrder:3},TO={name:"警視庁パトカー",maxSpeed:42,accel:32,turnRate:3.1,maxHp:300,massRatio:1.15,rearEndStability:2.6,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.4,antiStrength:.85,colorHex:"#1e293b",widthMeters:1.9,lengthMeters:4.4,heightMeters:1.85,specialAction:"siren",isLawEnforcement:!0,classKey:"emergency",skidSize:"medium",engineSound:"emergency",hornSound:"car",trafficBucket:"police",syncOrder:4},wO={name:"救急車",maxSpeed:36,accel:27,turnRate:2.5,maxHp:340,massRatio:1.4,rearEndStability:2.5,brakeFriction:1.8,handbrakeSlide:.45,skidThreshold:.55,antiStrength:.8,colorHex:"#f8fafc",widthMeters:2.2,lengthMeters:5.3,heightMeters:2.5,specialAction:"siren_heal",classKey:"emergency",skidSize:"big",engineSound:"emergency",hornSound:"car",trafficBucket:"none",syncOrder:5},AO={name:"ポンプ消防車",maxSpeed:32,accel:24,turnRate:2.1,maxHp:480,massRatio:2.2,rearEndStability:3,brakeFriction:1.4,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.55,colorHex:"#dc2626",widthMeters:2.3,lengthMeters:5.8,heightMeters:2.2,specialAction:"water_cannon",classKey:"emergency",skidSize:"huge",engineSound:"emergency",hornSound:"car",trafficBucket:"none",syncOrder:6},bO={name:"SWAT 装甲車",maxSpeed:34,aiMaxSpeed:42,accel:26,turnRate:2,maxHp:700,massRatio:2.8,rearEndStability:3.4,brakeFriction:1.8,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.35,colorHex:"#334155",widthMeters:2.4,lengthMeters:5.6,heightMeters:2.55,specialAction:"armored",isLawEnforcement:!0,classKey:"armored",skidSize:"big",engineSound:"emergency",hornSound:"truck",trafficBucket:"none",syncOrder:7},RO={name:"山手線 E235系",maxSpeed:28,accel:10,turnRate:0,maxHp:null,massRatio:null,rearEndStability:4,brakeFriction:4,handbrakeSlide:0,skidThreshold:1,antiStrength:0,colorHex:"#84cc16",widthMeters:2.9,lengthMeters:12,heightMeters:2.6,specialAction:"rail",classKey:"rail",skidSize:"huge",engineSound:"sedan",hornSound:"car",trafficBucket:"none",syncOrder:8},CO={name:"都営バス",maxSpeed:27,accel:21,turnRate:1.9,maxHp:520,massRatio:2.6,rearEndStability:3,brakeFriction:1.3,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.6,colorHex:"#3ea048",widthMeters:3,lengthMeters:10.6,heightMeters:3.1,specialAction:"none",classKey:"transit",skidSize:"huge",engineSound:"truck",hornSound:"truck",trafficBucket:"none",syncOrder:9},IO={name:"タクシー",maxSpeed:38,accel:29,turnRate:2.9,maxHp:260,massRatio:1,rearEndStability:2.2,brakeFriction:2.1,handbrakeSlide:.55,skidThreshold:.48,antiStrength:1,colorHex:"#facc15",widthMeters:1.9,lengthMeters:4.3,heightMeters:1.75,specialAction:"none",classKey:"transit",skidSize:"medium",engineSound:"sedan",hornSound:"car",trafficBucket:"good_car",syncOrder:10},PO={name:"TV中継車",maxSpeed:31,accel:24,turnRate:2.2,maxHp:360,massRatio:1.8,rearEndStability:2.6,brakeFriction:1.6,handbrakeSlide:.4,skidThreshold:.6,antiStrength:.8,colorHex:"#94a3b8",widthMeters:2.2,lengthMeters:5,heightMeters:2,specialAction:"none",classKey:"standard",skidSize:"big",engineSound:"sedan",hornSound:"car",trafficBucket:"bad_car",syncOrder:11},LO={name:"特殊エージェント車",maxSpeed:46,aiMaxSpeed:48,accel:35,turnRate:3.2,maxHp:400,massRatio:1.3,rearEndStability:2.8,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.38,antiStrength:.7,colorHex:"#0f172a",widthMeters:1.95,lengthMeters:4.5,heightMeters:1.65,specialAction:"siren",isLawEnforcement:!0,classKey:"emergency",skidSize:"medium",engineSound:"sports",hornSound:"car",trafficBucket:"none",syncOrder:12},DO={name:"戦車",maxSpeed:22,accel:17,turnRate:1.5,maxHp:2e3,massRatio:8,rearEndStability:4,brakeFriction:3,handbrakeSlide:.1,skidThreshold:.9,antiStrength:.1,colorHex:"#3f6212",widthMeters:2.8,lengthMeters:6.2,heightMeters:2.45,specialAction:"cannon",isLawEnforcement:!0,classKey:"armored",skidSize:"huge",engineSound:"truck",hornSound:"truck",trafficBucket:"none",syncOrder:13},NO={name:"装甲輸送車",maxSpeed:31,accel:24,turnRate:2,maxHp:960,massRatio:3.8,rearEndStability:3.5,brakeFriction:2,handbrakeSlide:.25,skidThreshold:.75,antiStrength:.25,colorHex:"#4d7c0f",widthMeters:2.5,lengthMeters:5.8,heightMeters:2.3,specialAction:"armored",isLawEnforcement:!0,classKey:"armored",skidSize:"huge",engineSound:"truck",hornSound:"truck",trafficBucket:"none",syncOrder:14},OO={name:"ランドローマー",maxSpeed:38,accel:29,turnRate:2.7,maxHp:480,massRatio:1.7,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.65,colorHex:"#65a30d",widthMeters:2.1,lengthMeters:4.6,heightMeters:2,specialAction:"armored",isLawEnforcement:!0,classKey:"armored",skidSize:"big",engineSound:"truck",hornSound:"truck",trafficBucket:"none",syncOrder:15},UO={name:"武装ランドローマー",maxSpeed:38,accel:29,turnRate:2.7,maxHp:560,massRatio:1.9,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.6,colorHex:"#365314",widthMeters:2.1,lengthMeters:4.7,heightMeters:2.1,specialAction:"turret",isLawEnforcement:!0,classKey:"armored",skidSize:"big",engineSound:"truck",hornSound:"truck",trafficBucket:"none",syncOrder:16},FO={name:"反社勢専用車",maxSpeed:42,accel:32,turnRate:3.1,maxHp:300,massRatio:1.1,rearEndStability:2.2,brakeFriction:2.5,handbrakeSlide:.65,skidThreshold:.4,antiStrength:.9,colorHex:"#9333ea",widthMeters:1.95,lengthMeters:4.4,heightMeters:1.65,specialAction:"none",classKey:"standard",skidSize:"medium",engineSound:"sedan",hornSound:"car",trafficBucket:"hansya_car",syncOrder:17},BO={name:"宣伝トラック",maxSpeed:28,accel:21,turnRate:2,maxHp:400,massRatio:2.4,rearEndStability:2.8,brakeFriction:1.2,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.65,colorHex:"#ec96be",widthMeters:3,lengthMeters:7.9,heightMeters:3.5,specialAction:"none",music:{track:"bgm/甘露で決まり！夢の高収入ライフ",when:"always",volume:.3,refDistance:16,rolloff:1,maxDistance:60,randomStart:!0},classKey:"standard",skidSize:"huge",engineSound:"truck",hornSound:"truck",trafficBucket:"bad_car",syncOrder:18},kO={name:"軽トラック",maxSpeed:31,accel:24,turnRate:3.4,maxHp:200,massRatio:.8,rearEndStability:1.8,brakeFriction:2.2,handbrakeSlide:.65,skidThreshold:.45,antiStrength:1.4,colorHex:"#22252b",widthMeters:1.8,lengthMeters:3.4,heightMeters:1.8,specialAction:"none",classKey:"standard",skidSize:"small",engineSound:"sedan",hornSound:"car",trafficBucket:"bad_car",syncOrder:19},HO={name:"郵便配達バン",maxSpeed:31,accel:24,turnRate:2.2,maxHp:360,massRatio:1.8,rearEndStability:2.6,brakeFriction:1.6,handbrakeSlide:.4,skidThreshold:.6,antiStrength:.8,colorHex:"#e4131f",widthMeters:2,lengthMeters:3.4,heightMeters:1.9,specialAction:"none",classKey:"standard",skidSize:"big",engineSound:"sedan",hornSound:"car",trafficBucket:"bad_car",syncOrder:20},zO={name:"ハチロク",maxSpeed:42,accel:32,turnRate:3.5,maxHp:220,massRatio:.9,rearEndStability:1.8,brakeFriction:2.8,handbrakeSlide:.78,skidThreshold:.36,antiStrength:1.1,colorHex:"#e3e6e9",widthMeters:2,lengthMeters:4.2,heightMeters:1.4,specialAction:"none",classKey:"standard",skidSize:"medium",engineSound:"sports",hornSound:"car",trafficBucket:"good_car",syncOrder:21},GO={name:"EV宅配トラック",maxSpeed:28,accel:22,turnRate:2,maxHp:400,massRatio:2.4,rearEndStability:2.8,brakeFriction:1.2,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.65,colorHex:"#e8ecf0",widthMeters:2.2,lengthMeters:5,heightMeters:2.8,specialAction:"none",classKey:"standard",skidSize:"big",engineSound:"sedan",hornSound:"car",trafficBucket:"bad_car",syncOrder:22},WO={name:"高級ミニバン",maxSpeed:34,accel:26,turnRate:2.3,maxHp:330,massRatio:1.6,rearEndStability:2.6,brakeFriction:1.7,handbrakeSlide:.42,skidThreshold:.58,antiStrength:.8,colorHex:"#181a1f",widthMeters:2.2,lengthMeters:5,heightMeters:1.9,specialAction:"none",classKey:"standard",skidSize:"big",engineSound:"sedan",hornSound:"car",trafficBucket:"bad_car",syncOrder:23},VO={compact:SO,sedan:vO,sports:yO,truck:EO,police:TO,ambulance:wO,firetruck:AO,swat:bO,train:RO,bus:CO,taxi:IO,tv_van:PO,agent_car:LO,tank:DO,apc:NO,land_roamer:OO,armed_land_roamer:UO,hansya_car:FO,adtruck:BO,kei_truck:kO,postvan:HO,ae86:zO,ev_delivery_truck:GO,luxury_minivan:WO},XO={name:"二丁拳銃",damage:25,pellets:2,fireIntervalSec:.25,rangeMeters:24,pickupAmmo:40,maxAmmo:120,explosionRadius:0,isThrowable:!1,appliesBurn:!1},YO={name:"エレクトロガン",damage:40,pellets:1,fireIntervalSec:.05,rangeMeters:14,pickupAmmo:100,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isElectro:!0},$O={name:"素手",damage:15,pellets:1,fireIntervalSec:.4,rangeMeters:1.8,pickupAmmo:null,maxAmmo:null,explosionRadius:0,isThrowable:!1,appliesBurn:!1},KO={name:"火炎放射器",damage:8,pellets:1,fireIntervalSec:.08,rangeMeters:9,pickupAmmo:40,maxAmmo:100,explosionRadius:0,isThrowable:!1,appliesBurn:!0},qO={name:"手榴弾",damage:110,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:4.5,isThrowable:!0,appliesBurn:!1},ZO={name:"火炎瓶",damage:50,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:3.5,isThrowable:!0,appliesBurn:!0},JO={name:"ピストル",damage:25,pellets:1,fireIntervalSec:.3,rangeMeters:24,pickupAmmo:24,maxAmmo:99,explosionRadius:0,isThrowable:!1,appliesBurn:!1},QO={name:"ロケットランチャー",damage:120,pellets:1,fireIntervalSec:1.2,rangeMeters:36,pickupAmmo:5,maxAmmo:20,explosionRadius:5,isThrowable:!1,appliesBurn:!1},jO={name:"ショットガン",damage:18,pellets:6,fireIntervalSec:.85,rangeMeters:14,pickupAmmo:12,maxAmmo:50,explosionRadius:0,isThrowable:!1,appliesBurn:!1},tU={name:"サイレンサーSMG",damage:14,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isSilenced:!0},eU={name:"サブマシンガン",damage:15,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1},nU={dual_pistol:XO,electro_gun:YO,fist:$O,flamethrower:KO,grenade:qO,molotov:ZO,pistol:JO,rocket:QO,shotgun:jO,silenced_smg:tU,smg:eU},iU=/^#[0-9a-f]{6}$/i;function tx(e){return Object.fromEntries(Object.entries(e).map(([t,n])=>[t,n===null?1/0:n]))}const Qm=["always","siren","driven"];function Os(e,t){return typeof e=="number"&&Number.isFinite(e)&&e>=t}function oU(e){const t=[];return(typeof e.track!="string"||!e.track.startsWith("bgm/"))&&t.push('track は "bgm/<曲名>"'),Qm.includes(e.when)||t.push(`when は ${Qm.join(" / ")}`),(!Os(e.volume,0)||e.volume>1)&&t.push("volume は 0〜1"),(!Os(e.refDistance,0)||e.refDistance<=0)&&t.push("refDistance は正の数"),Os(e.rolloff,0)||t.push("rolloff は 0 以上"),Os(e.maxDistance,0)&&Os(e.refDistance,0)&&e.maxDistance>e.refDistance||t.push("maxDistance は refDistance より大きい数"),e.randomStart!==void 0&&typeof e.randomStart!="boolean"&&t.push("randomStart は boolean"),t}function sU(e,t){const n=t,i=oU(n);if(i.length>0)throw new Error(`vehicles/${e}: music の設定が不正です（${i.join("、")}）`);return n}function rU(e){const t={};for(const[n,i]of Object.entries(e)){const o=i.colorHex;if(typeof o!="string"||!iU.test(o))throw new Error(`vehicles/${n}: colorHex は "#rrggbb" 形式で指定してください: ${String(o)}`);t[n]={...tx(i),category:n,colorHex:Number.parseInt(o.slice(1),16),...i.music===void 0?{}:{music:sU(n,i.music)}}}return t}function aU(e){const t={};for(const[n,i]of Object.entries(e))t[n]={...tx(i),id:n};return t}const ex=ps.EXPLOSION_SPECS,Hz=ps.PLAYER_VISIBILITY_RADIUS,zz=ps.PLAYER_CONFIG,Gz=aU(nU),cU=rU(VO),Wz=ps.CRIME_SCORE_WEIGHTS,Vz=ps.WANTED_LEVELS,Xz=ps.PLAYER_COLORS;function rh(e,t,n=72){const i=ex[e].shakeAmplitude,o=Math.max(0,1-t/Math.max(.001,n));return i*o*o}const jm=15*Math.PI/180,ah=48,t0=400,lU=1.5;function nx(e,t,n,i,o=0){const s={x:t,y:o,z:n};return e==="classic"?{position:{x:t,y:o+i,z:n+lU},lookAt:s}:{position:{x:t,y:o+i*Math.cos(jm),z:n+i*Math.sin(jm)},lookAt:s}}class uU{camera;mode;currentX=0;currentY=0;currentHeight=32;currentZ=null;shakeAmplitude=0;shakeTimer=0;shakeDuration=.35;shakePhase=0;constructor(t,n="aerial"){this.mode=n,this.camera=new $e(ah,t,1,t0),this.camera.up.set(0,0,-1)}setMode(t){this.mode=t}getMode(){return this.mode}getHudZoomScale(){return Math.max(.4,this.currentHeight/32)}resize(t,n){this.camera.aspect=Math.max(.5,t/Math.max(1,n)),this.camera.updateProjectionMatrix()}restoreProjection(){this.camera.fov=ah,this.camera.near=1,this.camera.far=t0,this.camera.up.set(0,0,-1),this.camera.updateProjectionMatrix()}snapTo(t,n){this.currentX=t,this.currentY=n}triggerExplosionShake(t,n,i,o=72){const s=Math.hypot(t-this.currentX,n-this.currentY),r=rh(i,s,o);if(r<=.001)return;const a=ex[i].shakeDurationSec;r>=this.shakeAmplitude*(this.shakeTimer/Math.max(.001,this.shakeDuration))&&(this.shakeAmplitude=r,this.shakeDuration=a,this.shakeTimer=a)}update(t,n,i,o,s,r,a=0,c=0,l=!1,u=0,h=0){const f=Math.hypot(i,o),d=h>.1||f>.5,{desiredX:p,desiredY:g,desiredHeight:m}=this.computeDesiredTarget(t,n,i,o,s,a,c,l,h),_=l&&d?5.5:8,S=l&&d?3.2:4,x=1-Math.exp(-_*r);this.currentX+=(p-this.currentX)*x,this.currentY+=(g-this.currentY)*x,this.currentHeight+=(m-this.currentHeight)*(1-Math.exp(-S*r)),this.currentZ=this.currentZ===null?u:this.currentZ+(u-this.currentZ)*x;const{shakeOffsetX:M,shakeOffsetY:b}=this.advanceShake(r),{position:w,lookAt:A}=nx(this.mode,this.currentX,this.currentY,this.currentHeight,this.currentZ);this.camera.position.set(w.x+M,w.y,w.z+b),this.camera.lookAt(A.x+M*.5,A.y,A.z+b*.5)}getHeight(){return this.currentHeight}getCenterX(){return this.currentX}getCenterY(){return this.currentY}computeDesiredTarget(t,n,i,o,s,r,a,c,l=0){const u=Math.hypot(i,o),h=l>.1||u>.5;if(c&&!h)return{desiredX:t,desiredY:n,desiredHeight:14};let f=s?.45:.15;c&&(f=.05);const d=s?36:20.8,p=64,g=s?.9:.72,m=Math.max(0,l)*.45;return{desiredX:t+i*f+r,desiredY:n+o*f+a,desiredHeight:Math.min(p,d+u*g+m)}}advanceShake(t){if(this.shakeTimer<=0)return{shakeOffsetX:0,shakeOffsetY:0};this.shakeTimer=Math.max(0,this.shakeTimer-t),this.shakePhase+=t*55;const n=this.shakeTimer/Math.max(.001,this.shakeDuration),i=this.shakeAmplitude*n;return{shakeOffsetX:Math.sin(this.shakePhase*1.7)*i,shakeOffsetY:Math.cos(this.shakePhase*2.3)*i}}}const hc=32,hU={noon:{saturation:1.04,greenBoost:.14,shadowTint:[.97,.99,1.04],highlightTint:[1,1,1],contrast:.08},dusk:{saturation:1.06,greenBoost:.04,shadowTint:[.95,.95,1.06],highlightTint:[1.04,1,.9],contrast:.06},night:{saturation:.95,greenBoost:0,shadowTint:[.9,.97,1.12],highlightTint:[1,1,1.02],contrast:.05}};function nr(e){return Math.min(1,Math.max(0,e))}function Pl(e,t,n){const i=nr((n-e)/(t-e));return i*i*(3-2*i)}function fU(e,t,n,i){const o=hU[e],s=.2126*t+.7152*n+.0722*i,r=nr((n-Math.max(t,i))*4),a=o.saturation+o.greenBoost*r,c=1-Pl(.05,.55,s),l=Pl(.4,1,s),u=[0,0,0],h=[t,n,i];for(let f=0;f<3;f++){let d=s+(h[f]-s)*a;d*=1+(o.shadowTint[f]-1)*c,d*=1+(o.highlightTint[f]-1)*l,d=nr(d),u[f]=nr(d+(Pl(0,1,d)-d)*o.contrast)}return u}function ch(e,t=new Uint8Array(hc**3*4)){const n=hc,i=1/(n-1);for(let o=0;o<n;o++)for(let s=0;s<n;s++)for(let r=0;r<n;r++){const a=fU(e,r*i,o*i,s*i),c=(o*n*n+s*n+r)*4;t[c]=Math.round(a[0]*255),t[c+1]=Math.round(a[1]*255),t[c+2]=Math.round(a[2]*255),t[c+3]=255}return t}const e0=new Map;function n0(e){let t=e0.get(e);return t||(t=ch(e),e0.set(e,t)),t}function dU(e,t,n,i){const o=n0(e),s=n0(t);if(n<=0||e===t)return i.set(o),i;if(n>=1)return i.set(s),i;for(let r=0;r<i.length;r++)i[r]=Math.round(o[r]+(s[r]-o[r])*n);return i}const pU=.45;function Yz(e,t){const n=rh("EXPLODE_LARGE",0);return n<=0?0:nr(rh(e,t)/n)}function i0(e){const t=1-e/pU;return t<=0?0:t*t}const mU=.2,gU=.92,_U=.08,MU=.35,o0=4,ix=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,xU=`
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
`,SU=`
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
`,vU=`
uniform sampler2D tSrc;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
  c += (texture2D(tSrc, vUv + uStep * 1.3846).rgb + texture2D(tSrc, vUv - uStep * 1.3846).rgb) * 0.3162;
  c += (texture2D(tSrc, vUv + uStep * 3.2308).rgb + texture2D(tSrc, vUv - uStep * 3.2308).rgb) * 0.0702;
  gl_FragColor = vec4(c, 1.0);
}
`;function yU(e){return e.extensions.has("EXT_color_buffer_float")||e.extensions.has("EXT_color_buffer_half_float")}function $z(e,t,n){return!t.enabled||!yU(e)?null:new TU(e,{bloom:t.bloom},n)}function s0(e,t){return new bn({vertexShader:ix,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,toneMapped:!1})}const Ll=64;function lh(e){return new wi(1,1,{type:cs,depthBuffer:e,stencilBuffer:e,minFilter:_e,magFilter:_e,generateMipmaps:!1})}function EU(){const e=lh(!0);return e.texture.colorSpace=Be,e.isXRRenderTarget=!0,e}class TU{constructor(t,n,i){this.renderer=t;const o=hc;ch(i,this.lutData),this.lutTexture=new io(this.lutData,o*o,o,Ne,Un),this.lutTexture.minFilter=_e,this.lutTexture.magFilter=_e,this.lutTexture.generateMipmaps=!1,this.lutTexture.needsUpdate=!0,this.bloomA=n.bloom?lh(!1):null,this.bloomB=n.bloom?lh(!1):null;const s={FXAA:""};n.bloom&&(s.BLOOM=""),this.uber=new bn({vertexShader:ix,fragmentShader:xU,defines:s,uniforms:{tScene:{value:this.sceneTarget.texture},tLut:{value:this.lutTexture},tBloom:{value:this.bloomA?.texture??null},uTexel:{value:new yt(1,1)},uAspect:{value:1},uShock:{value:new ne(.5,.5,0,0)},uVignette:{value:mU},uLutSize:{value:o},uBloomStrength:{value:MU},uNightTone:{value:new yt(1,1)}},depthTest:!1,depthWrite:!1,toneMapped:!1}),this.brightMat=n.bloom?s0(SU,{tSrc:{value:this.sceneTarget.texture},uSrcTexel:{value:new yt(1,1)},uThreshold:{value:gU},uKnee:{value:_U}}):null,this.blurMat=n.bloom?s0(vU,{tSrc:{value:null},uStep:{value:new yt(1,0)}}):null;const r=new ae;r.setAttribute("position",new Yt([-1,-1,0,3,-1,0,-1,3,0],3)),this.quad=new Pt(r,this.uber),this.quad.frustumCulled=!1,this.quadScene.add(this.quad),this.setSize()}sceneTarget=EU();bloomA;bloomB;quadScene=new Ng;quadCamera=new Uh(-1,1,1,-1,0,1);quad;uber;brightMat;blurMat;lutData=new Uint8Array(hc**3*4);lutTexture;bufSize=new yt;shockWorld=new L;shockProj=new L;shockStrength=0;lutKey="";shockElapsed=0;getSceneTarget(){return this.sceneTarget}getUberMaterial(){return this.uber}getBloomTargetSize(){return{width:this.bloomA?.width??0,height:this.bloomA?.height??0}}setSize(){const{x:t,y:n}=this.renderer.getDrawingBufferSize(this.bufSize),i=Math.max(1,Math.floor(t)),o=Math.max(1,Math.floor(n));if(this.sceneTarget.setSize(i,o),this.uber.uniforms.uTexel.value.set(1/i,1/o),this.uber.uniforms.uAspect.value=i/o,this.bloomA&&this.bloomB&&this.brightMat){const s=Math.max(1,Math.floor(i/o0)),r=Math.max(1,Math.floor(o/o0));this.bloomA.setSize(s,r),this.bloomB.setSize(s,r),this.brightMat.uniforms.uSrcTexel.value.set(1/i,1/o)}}setTimeOfDay(t){ch(t,this.lutData),this.lutTexture.needsUpdate=!0,this.lutKey=""}setDayBlend(t){const n=Math.round(Math.min(1,Math.max(0,t.t))*Ll);let i=`${t.a}>${t.b}:${n}`;n===0?i=t.a:n===Ll&&(i=t.b),i!==this.lutKey&&(this.lutKey=i,dU(t.a,t.b,n/Ll,this.lutData),this.lutTexture.needsUpdate=!0)}setNightTone(t,n){this.uber.uniforms.uNightTone.value.set(t,n)}triggerShock(t,n,i,o){o<=0||o<this.shockStrength*i0(this.shockElapsed)||(this.shockStrength=o,this.shockElapsed=0,this.shockWorld.set(t,i,n))}update(t,n){const i=this.uber.uniforms.uShock.value;if(this.shockStrength<=0){i.z=0;return}this.shockElapsed+=t;const o=this.shockStrength*i0(this.shockElapsed);if(o<=0){this.shockStrength=0,i.z=0;return}this.shockProj.copy(this.shockWorld).project(n),i.set(this.shockProj.x*.5+.5,this.shockProj.y*.5+.5,o,this.shockElapsed)}render(t,n){const i=this.renderer;i.setRenderTarget(this.sceneTarget),i.render(t,n),this.renderBloom(),i.setRenderTarget(null),this.quad.material=this.uber,i.render(this.quadScene,this.quadCamera)}renderBloom(){if(!this.bloomA||!this.bloomB||!this.brightMat||!this.blurMat)return;const t=this.renderer,n=this.blurMat.uniforms.uStep.value;this.quad.material=this.brightMat,t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera),this.quad.material=this.blurMat,this.blurMat.uniforms.tSrc.value=this.bloomA.texture,n.set(1/this.bloomA.width,0),t.setRenderTarget(this.bloomB),t.render(this.quadScene,this.quadCamera),this.blurMat.uniforms.tSrc.value=this.bloomB.texture,n.set(0,1/this.bloomA.height),t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera)}warmUp(t){const n=this.renderer;if(n.setRenderTarget(this.sceneTarget),t(),this.bloomA&&this.brightMat&&this.blurMat){n.setRenderTarget(this.bloomA);for(const i of[this.brightMat,this.blurMat])this.quad.material=i,n.compile(this.quadScene,this.quadCamera)}n.setRenderTarget(null),this.quad.material=this.uber,n.compile(this.quadScene,this.quadCamera)}dispose(){this.sceneTarget.dispose(),this.bloomA?.dispose(),this.bloomB?.dispose(),this.uber.dispose(),this.brightMat?.dispose(),this.blurMat?.dispose(),this.lutTexture.dispose(),this.quad.geometry.dispose()}}const wU=2.4,r0=1,a0=.3,AU=.5,ox=4,bU=16722458,RU=16,CU=`
uniform float uTime;
uniform float uRadius;
varying vec2 vLocal;
varying float vOn;
void main() {
  vLocal = position.xz;
  float phase = mod(uTime + ${a0.toFixed(2)}, ${wU.toFixed(2)});
  vOn = smoothstep(0.0, ${a0.toFixed(2)}, phase)
    * (1.0 - smoothstep(${r0.toFixed(2)}, ${(r0+AU).toFixed(2)}, phase));
  vec4 world = modelMatrix * instanceMatrix * vec4(position * uRadius * ${ox.toFixed(1)}, 1.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,IU=`
uniform float uIntensity;
uniform vec3 uColor;
varying vec2 vLocal;
varying float vOn;
void main() {
  float e = length(vLocal);
  float coreEdge = e * ${ox.toFixed(1)};
  float core = 1.0 - smoothstep(0.0, 1.0, coreEdge);
  float outer = max(0.0, 1.0 - e);
  float halo = 0.35 * outer * outer * outer;
  float streak = 0.5 * outer * outer * (exp(-abs(vLocal.x) * 40.0) + exp(-abs(vLocal.y) * 40.0));
  float glow = core * core + halo + streak;
  gl_FragColor = vec4(uColor * glow * uIntensity * vOn, 1.0);
}
`;function PU(e,t,n){if(e.length===0)return null;const i=new Bh(1,RU);i.rotateX(-Math.PI/2);const o={uTime:{value:0},uRadius:{value:t},uIntensity:{value:n},uColor:{value:new lt(bU)}},s=new bn({uniforms:o,vertexShader:CU,fragmentShader:IU,transparent:!0,blending:Zo,depthWrite:!1,fog:!1}),r=new oo(i,s,e.length),a=new Zt;return e.forEach(([c,l,u],h)=>{a.makeTranslation(c,l,u),r.setMatrixAt(h,a)}),r.instanceMatrix.needsUpdate=!0,r.frustumCulled=!1,r.renderOrder=10,r.name="aviationLights",r.userData.noOcclusion=!0,r.userData.noSeeThrough=!0,r.userData.aviationUniforms=o,r}function LU(e,t,n){const i=e.userData.aviationUniforms;i&&(i.uRadius.value=t,i.uIntensity.value=n)}function DU(e,t){const n=e.userData.aviationUniforms;n&&(n.uTime.value=t)}const NU=1,OU=1;function uh(e){return(t,n)=>T_(e.zoningAreas,t,n)?.biome??""}function UU(e,t,n,i=!0){return{plans:e.map(s=>uf(s,{biome:t(s.x,s.y)})).filter(s=>s!==null),triangleBudget:n,parapets:i}}function FU(e,t,n){const i=PU(t.flatMap(o=>MP(o,n?uf(o,{biome:n(o.x,o.y)}):null)),NU,OU);return i?(e.add(i),e.userData.aviationLights=i,i):null}function Kz(e,t,n){const i=e.userData.aviationLights;i&&LU(i,t,n)}function BU(e,t){const n=e.userData.aviationLights;n&&DU(n,t)}function kU(e){return e.kind==="road"&&e.elevationMode==="ground"}function c0(e,t,n,i,o,s){const r=n==="left"?e.sidewalkLeft:e.sidewalkRight,a=ye[r]??0;if(a<=0)return;const c=je(t),l=c-o*2;if(l<0)return;const u=Math.max(1,Math.floor(l/i)+1),h=u>1?l/(u-1):0,f=n==="left"?1:-1;for(let d=0;d<u;d++){const p=u>1?o+h*d:c/2,{point:g,tangent:m}=hn(t,p);s.push({edgeId:e.id,side:n,cx:g[0],cy:g[1],tx:m[0],ty:m[1],nx:-m[1]*f,ny:m[0]*f,curbOffset:Ge[e.roadProfile]*.5,sidewalkWidth:a,pattern:r})}}function sx(e,t,n){const i=fs(e.nodes,e.edges),o=[];for(const s of e.edges){if(!kU(s))continue;const r=i.edges.get(s.id)?.base;!r||r.length<2||(c0(s,r,"left",t,n,o),c0(s,r,"right",t,n,o))}return o}function yf(e,t,n=0){const i=e.curbOffset+t;return{x:e.cx+e.nx*i+e.tx*n,y:e.cy+e.ny*i+e.ty*n}}const HU=2.8,zU=8,rx=.15,ax=.02,GU=.25;function WU(e){if(!af(e))return null;const t=e.collisionParts[0]??{x:e.x,y:e.y,w:e.w,d:e.d};return Math.min(t.w,t.d)<zU?null:{x:t.x+t.w/2-HU,y:t.y,z:of(e),groundZ:e.baseZ}}function VU(e,t,n,i){const o=[];for(const s of e){const r=WU(s);r&&o.push(r)}for(const s of t){const r=yf(s,s.sidewalkWidth*GU),a=n(r.x,r.y);o.push({x:r.x,y:r.y,z:a+rx+ax,groundZ:a})}return i?o.filter(s=>s.x>=i.minX&&s.x<=i.maxX&&s.y>=i.minY&&s.y<=i.maxY):o}function XU(e,t){return(n,i)=>e(n,i)+(t.isSidewalk(n,i)?rx+ax:lx)}const da=6,YU=1.5,cx=9,lx=.02,Mi=20;function $U(e){const t=new Map;return e.forEach((n,i)=>{for(const o of n.collisionParts)KU(t,{building:i,x:o.x,y:o.y,hw:o.w/2,hd:o.d/2})}),t}function KU(e,t){const n=cx,i=Math.floor((t.x+t.hw+n)/Mi),o=Math.floor((t.y+t.hd+n)/Mi);for(let s=Math.floor((t.x-t.hw-n)/Mi);s<=i;s++)for(let r=Math.floor((t.y-t.hd-n)/Mi);r<=o;r++){const a=`${s},${r}`,c=e.get(a);c?c.push(t):e.set(a,[t])}}function qU(e,t,n){const i=new Set;for(const o of n){const s=Math.hypot(Math.max(0,Math.abs(e-o.x)-o.hw),Math.max(0,Math.abs(t-o.y)-o.hd));if(s<YU)return!1;s<=cx&&i.add(o.building)}return i.size>=2}function ZU(e,t,n,i){const o=$U(e),s=[],r=(a,c,l)=>(!i||a>=i.minX&&a<=i.maxX&&c>=i.minY&&c<=i.maxY)&&!t.isRoad(a,c)&&!t.isSidewalk(a,c)&&qU(a,c,l);for(const[a,c]of o){const[l,u]=a.split(",").map(Number);for(let h=l*Mi+da/2;h<(l+1)*Mi;h+=da)for(let f=u*Mi+da/2;f<(u+1)*Mi;f+=da){if(!r(h,f,c))continue;const d=n(h,f);s.push({x:h,y:f,z:d+lx,groundZ:d})}}return s}const hh=[12597547,1997382,2051724,13849600,8072486,2899536],fh=[15022389,16635957,2001125,4431943,16777215,16485376],JU=[2236962,12000284,1793568,870305,16361509],l0=1.8,Lo=2.2,QU=.8,jU=.8,tF=1,eF=.7,nF=4,iF=3,oF=7,u0=1.3,sF=3.1,rF=2.35,aF=.7,cF=.6,lF=3,uF=1.3,hF=.7,fF=12,h0=.5;function yn(e,t,n){let i=Math.imul(e|0,739982445)^Math.imul(t|0,695872825)^Math.imul(n|0,2654435761);return i=Math.imul(i^i>>>15,2246822507),i=Math.imul(i^i>>>13,3266489909),((i^i>>>16)>>>0)/4294967296}function f0(e){const t=e.reduce((o,s)=>o+s[0],0)/e.length,n=e.reduce((o,s)=>o+s[1],0)/e.length,i=[];for(let o=0;o<e.length;o++){const s=e[o],r=e[(o+1)%e.length],a=Math.hypot(r[0]-s[0],r[1]-s[1]);if(a<1e-6)continue;let c=(r[1]-s[1])/a,l=-(r[0]-s[0])/a;c*((s[0]+r[0])/2-t)+l*((s[1]+r[1])/2-n)<0&&(c=-c,l=-l),i.push({a:s,b:r,nx:c,ny:l,length:a})}return i}function dF(e){return e.footprintPolygon&&e.footprintPolygon.length>=3?f0(e.footprintPolygon):e.collisionParts.flatMap(t=>f0([[t.x-t.w/2,t.y-t.d/2],[t.x+t.w/2,t.y-t.d/2],[t.x+t.w/2,t.y+t.d/2],[t.x-t.w/2,t.y+t.d/2]]))}function Ki(e,t,n){return[e.a[0]+(e.b[0]-e.a[0])*t+e.nx*n,e.a[1]+(e.b[1]-e.a[1])*t+e.ny*n]}function Dl(e,t,n){for(let i=h0;i<=fF;i+=h0){const[o,s]=Ki(e,t,i);if(n.isSidewalk(o,s))return i;if(n.isRoad(o,s))return null}return null}function pF(e,t){return Dl(e,.5,t)===null?!1:Dl(e,.25,t)!==null||Dl(e,.75,t)!==null}function mF(e,t,n,i,o){if(yn(n[0],n[1],11)>=aF)return null;const s=Math.min(oF,Math.max(iF,e.length*(.4+yn(n[0],n[1],13)*.3)));if(s>e.length-.4)return null;const r=s/2/e.length,a=r+(1-2*r)*(.3+yn(n[0],n[1],17)*.4),[c,l]=Ki(e,a,0),[u,h]=Ki(e,a,u0);return o.push({x:c,y:l,angle:Math.atan2(e.ny,e.nx),width:s,depth:u0,zTop:t+sF,zBottom:t+rF,groundZ:i(u,h),color:Math.floor(yn(n[0],n[1],19)*hh.length),striped:yn(n[0],n[1],23)<.5}),[a-r,a+r]}function gF(e,t,n,i,o,s){const r=(t[0]+t[1])/2,a=Math.atan2(e.ny,e.nx),[c,l]=Ki(e,r,0),[u,h]=Ki(e,r,QU);if(s.entrances.push({x:c,y:l,angle:a,width:l0,floorZ:n,spawnX:u,spawnY:h}),yn(i[0],i[1],41)>=jU)return;const f=yn(i[0],i[1],43)<.5?-1:1,d=r+f*(l0/2+eF)/e.length;if(d<=.02||d>=.98)return;const[p,g]=Ki(e,d,tF);o.isRoad(p,g)||s.signs.push({x:p,y:g,angle:a,color:Math.floor(yn(i[0],i[1],47)*JU.length)})}function _F(e,t,n,i,o,s){if(yn(n[0],n[1],29)>=cF)return;const r=1+Math.floor(yn(n[0],n[1],31)*lF),a=uF/e.length,c=t?t[1]+a*.6:.5-a*(r-1)/2,l=Math.floor(yn(n[0],n[1],37)*fh.length),u=Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0]);for(let h=0;h<r;h++){const f=c+a*h;if(f<=.05||f>=.95)break;const[d,p]=Ki(e,f,hF);i.isRoad(d,p)||s.push({x:d,y:p,z:o(d,p),angle:u,color:l})}}function MF(e,t,n){const i={awnings:[],flags:[],entrances:[],signs:[]};for(const o of e){if(o.kind!=="commercial_building")continue;const s=o.layers.find(r=>r.role==="ground");s&&dF(o).forEach((r,a)=>{if(r.length<nF||!pF(r,t))return;const c=[Math.round(o.x*4)+a*7919,Math.round(o.y*4)],l=mF(r,s.zBottom,c,n,i.awnings);l&&gF(r,l,s.zBottom,c,t,i),_F(r,l,c,t,n,i.flags)})}return i}function xF(e){const t=Math.cos(e.angle),n=Math.sin(e.angle),i=-n*(e.width/2),o=t*(e.width/2),s=e.x+t*e.depth,r=e.y+n*e.depth;return{polygon:[[e.x-i,e.y-o],[e.x+i,e.y+o],[s+i,r+o],[s-i,r-o]],height:e.zTop-e.groundZ,baseHeight:e.zBottom-e.groundZ}}const d0=.12,SF=5,xi=4;function vF(e,t,n,i){const o=e[t],s=e[t+2],r=e[t+3],a=e[t+5],c=e[t+6],l=e[t+8],u=n-c,h=i-l,f=(a-l)*(o-c)+(c-r)*(s-l);if(Math.abs(f)<1e-12)return null;const d=1/f,p=((a-l)*u+(c-r)*h)*d;if(p<-1e-6)return null;const g=((l-s)*u+(o-c)*h)*d;if(g<-1e-6)return null;const m=1-p-g;return m<-1e-6?null:p*e[t+1]+g*e[t+4]+m*e[t+7]}function yF(e,t,n,i){const o=e[t],s=e[t+2],r=e[t+3],a=e[t+5],c=e[t+6],l=e[t+8],u=(a-l)*(o-c)+(c-r)*(s-l);if(Math.abs(u)<1e-12)return!1;const h=1/u,f=n-c,d=i-l,p=((a-l)*f+(c-r)*d)*h;if(p<-1e-6)return!1;const g=((l-s)*f+(o-c)*d)*h;return g<-1e-6?!1:1-p-g>=-1e-6}function EF(e,t,n){for(let i=0;i<9;i+=3)if(e[t+i+1]-n.meshHeightAt(e[t+i],e[t+i+2])>SF)return!1;return!0}function qi(e,t){return(e+32768)*65536+(t+32768)}const cn=16;function p0(e,t,n,i){const o=Math.floor(Math.min(n[i],n[i+3],n[i+6])/xi),s=Math.floor(Math.max(n[i],n[i+3],n[i+6])/xi),r=Math.floor(Math.min(n[i+2],n[i+5],n[i+8])/xi),a=Math.floor(Math.max(n[i+2],n[i+5],n[i+8])/xi);for(let c=r;c<=a;c++)for(let l=o;l<=s;l++){const u=qi(l,c),h=e.get(u);h?h.push(t,i):e.set(u,[t,i])}}const TF=.65;function ux(e,t,n,i,o,s){const r=o-n,a=s-i,c=r*r+a*a;if(c<1e-8){const f=e-n,d=t-i;return{t:0,distSq:f*f+d*d}}const l=Math.max(0,Math.min(1,((e-n)*r+(t-i)*a)/c)),u=e-(n+r*l),h=t-(i+a*l);return{t:l,distSq:u*u+h*h}}function wF(e,t,n,i,o,s){return ux(e,t,n,i,o,s).distSq}function m0(e,t,n,i,o=1/0){const s=t.get(qi(Math.floor(n/xi),Math.floor(i/xi)));if(!s)return null;let r=null;for(let a=0;a<s.length;a+=2){const c=vF(e[s[a]],s[a+1],n,i);c!==null&&c<=o&&(r===null||c>r)&&(r=c)}return r}function hx(e,t,n,i,o,s){const r=Math.floor(t/cn),a=Math.floor(n/cn),c=Math.floor(i/cn),l=Math.floor(o/cn);for(let u=c;u<=l;u++)for(let h=r;h<=a;h++){const f=qi(h,u),d=e.get(f);d?d.push(s):e.set(f,[s])}}function AF(e){if(e.length===0)return null;const t=new Map;for(const n of e){const i=n.w*.5+2,o=n.d*.5+2;hx(t,n.x-i,n.x+i,n.y-o,n.y+o,n)}return t}function g0(e){if(e.length===0)return null;const t=new Map;for(const n of e){const i=Math.min(n.x0,n.x1)-2,o=Math.max(n.x0,n.x1)+2,s=Math.min(n.y0,n.y1)-2,r=Math.max(n.y0,n.y1)+2;hx(t,i,o,s,r,n)}return t}function bF(e,t,n,i,o){if(!e)return!1;for(const s of e)if(i>=s.zBottom-.5&&i<s.zTop&&Math.abs(t-s.x)<s.w*.5+o&&Math.abs(n-s.y)<s.d*.5+o)return!0;return!1}function RF(e,t,n,i,o){if(!e)return!1;for(const s of e)if(i>=s.zBottom-.5&&i<s.zTop-.15&&wF(t,n,s.x0,s.y0,s.x1,s.y1)<o)return!0;return!1}function CF(e,t,n,i,o){if(!e)return!1;for(const s of e){const{t:r,distSq:a}=ux(t,n,s.x0,s.y0,s.x1,s.y1);if(a>=o)continue;const c=s.zBottom+((s.zBottom1??s.zBottom)-s.zBottom)*r,l=s.zTop+((s.zTop1??s.zTop)-s.zTop)*r;if(i>=c-.5&&l>i+TF)return!0}return!1}function IF(e,t,n,i,o){if(!e)return[];const s=Math.floor(t/cn),r=Math.floor(n/cn),a=Math.floor(i/cn),c=Math.floor(o/cn),l=new Set;for(let u=a;u<=c;u++)for(let h=s;h<=r;h++){const f=e.get(qi(h,u));if(f)for(const d of f)l.add(d)}return Array.from(l)}function Nl(e,t,n=[],i=[],o,s=[]){const r=new Map,a=new Map;for(let f=0;f<e.length;f++){const d=e[f];for(let p=0;p+9<=d.length;p+=9)EF(d,p,t)?p0(r,f,d,p):p0(a,f,d,p)}const c=AF(i),l=g0(n),u=g0(s),h=(f,d)=>{const p=m0(e,r,f,d),g=o?o(f,d):null;return p===null?g:g===null?p:Math.max(p,g)};return{viaductBarriers:n,viaductPillars:i,retainingWalls:s,heightAt(f,d){return h(f,d)},heightAtForZ(f,d,p){const g=h(f,d),m=m0(e,a,f,d,p+1.5);return m!==null&&(g===null||m>g)?m:g},isViaductBlocked(f,d,p,g){if(!c&&!l)return!1;const m=qi(Math.floor(f/cn),Math.floor(d/cn));if(c&&bF(c.get(m),f,d,p,g))return!0;if(l){const _=g+.18;if(RF(l.get(m),f,d,p,_*_))return!0}return!1},isRetainingWallBlocked(f,d,p,g){if(!u)return!1;const m=qi(Math.floor(f/cn),Math.floor(d/cn)),_=g+.15;return CF(u.get(m),f,d,p,_*_)},getRetainingWallsNear(f,d,p,g){return IF(u,f,d,p,g)},contains(f,d){const p=r.get(qi(Math.floor(f/xi),Math.floor(d/xi)));if(!p)return!1;for(let g=0;g<p.length;g+=2)if(yF(e[p[g]],p[g+1],f,d))return!0;return!1}}}const _0=new WeakMap;function PF(e){return fx(e).index}function Oc(e){return fx(e).surfaces}function fx(e){const t=_0.get(e);if(t&&t.terrainCells===e.terrainCells&&t.chunksX===e.spec.chunksX&&t.nodes===e.nodes&&t.edges===e.edges&&t.tileRoles===e.tileRoles)return t;const n=We(e),i=y_(e.nodes,e.edges,e.terrainCells,e.spec.chunksX,n),o=e.tileRoles,r=typeof e.spec.chunksY=="number"&&typeof e.spec.seed=="number"?NC(e):null,a=r||o?(d,p)=>{const g=Math.floor(d/ie),m=Math.floor(p/ie);if(r){const S=r[m]?.[g];return S!=="plaza"&&S!=="park"?null:n.meshHeightAt(d,p)+d0}const _=o?.[`${g},${m}`];return _!=="plaza"&&_!=="park"?null:n.meshHeightAt(d,p)+d0}:void 0,c=Nl([i.layer1RoadVertices,i.layer1SidewalkVertices],n,i.viaductBarriers,i.viaductPillars,a,i.retainingWalls),l=Nl([i.layer1RoadVertices],n),u=Nl([i.layer1SidewalkVertices],n),h={isRoad:(d,p)=>(l.contains?.(d,p)??!1)&&!(u.contains?.(d,p)??!1),isSidewalk:(d,p)=>u.contains?.(d,p)??!1},f={terrainCells:e.terrainCells,chunksX:e.spec.chunksX,nodes:e.nodes,edges:e.edges,tileRoles:e.tileRoles,index:c,surfaces:h};return _0.set(e,f),f}function dx(e){const t=e.terrainCells.length>0?We(e):void 0,n=e.terrainCells.length>0?PF(e):null;return(i,o)=>{const s=t?t.meshHeightAt(i,o):0,r=n?.heightAt(i,o)??null;return r!==null&&r>s?r:s}}const LF={awnings:[],flags:[],entrances:[],signs:[]},M0=new WeakMap;function px(e){if(e.terrainCells.length===0)return LF;const t=M0.get(e);if(t)return t;const{buildings:n}=Ic(e,{includeVisualDetails:!1}),i=MF(n,Oc(e),dx(e));return M0.set(e,i),i}const On=20;function mx(e,t){return(t+32768)*65536+(e+32768)}function DF(e,t,n,i,o){const s=i-t,r=o-n;let a=0,c=1;for(let l=0;l<e.length;l++){const u=e[l],h=e[(l+1)%e.length],f=h[0]-u[0],d=h[1]-u[1],p=f*(n-u[1])-d*(t-u[0]),g=f*r-d*s;if(g===0){if(p<0)return!1}else g>0?a=Math.max(a,-p/g):c=Math.min(c,-p/g);if(a>c)return!1}return!0}function NF(e,t){let n=Number.POSITIVE_INFINITY,i=Number.NEGATIVE_INFINITY,o=Number.POSITIVE_INFINITY,s=Number.NEGATIVE_INFINITY;for(const[r,a]of t.poly)n=Math.min(n,r),i=Math.max(i,r),o=Math.min(o,a),s=Math.max(s,a);for(let r=Math.floor(o/On);r<=Math.floor(s/On);r++)for(let a=Math.floor(n/On);a<=Math.floor(i/On);a++){const c=mx(a,r),l=e.get(c);l?l.push(t):e.set(c,[t])}}const Ye=new Float64Array(6);function x0(e,t,n,i){if(t===0){Ye[i]=Number.POSITIVE_INFINITY,Ye[i+1]=Number.POSITIVE_INFINITY,Ye[i+2]=0;return}const o=t>0?n+1:n;Ye[i]=(o*On-e)/t,Ye[i+1]=On/Math.abs(t),Ye[i+2]=Math.sign(t)}function OF(e,t,n,i,o){let s=Math.floor(e/On),r=Math.floor(t/On);const a=Math.abs(Math.floor(n/On)-s)+Math.abs(Math.floor(i/On)-r);x0(e,n-e,s,0),x0(t,i-t,r,3);for(let c=0;c<=a;c++){if(o(s,r))return!0;Ye[0]<Ye[3]?(Ye[0]+=Ye[1],s+=Ye[2]):(Ye[3]+=Ye[4],r+=Ye[5])}return!1}function UF(e,t){const n=new Map;let i=0,o=0;for(const h of e){const f=ff(h.polygon);if(f.length<3||h.height<=0)continue;const d={poly:f,base:Math.max(0,h.baseHeight??0),top:h.height,stamp:-1};NF(n,d),i=Math.max(i,d.top),o++}let s=0,r=0,a=0,c=0,l=0;const u=(h,f)=>{const d=n.get(mx(h,f));if(!d)return!1;for(const p of d)if(p.stamp!==s&&(p.stamp=s,DF(p.poly,r-c*p.base,a-l*p.base,r-c*p.top,a-l*p.top)))return!0;return!1};return{polygonCount:o,isShadowedAt(h,f){return t.strength<=0||o===0?!1:(s++,r=h,a=f,c=t.dirX*t.lengthPerMeter,l=t.dirY*t.lengthPerMeter,OF(h,f,h-c*i,f-l*i,u))}}}function FF(e,t,n){const i=[];for(let o=0;o+8<e.length;o+=9){let s=0,r=!0;const a=[];for(let c=0;c<3;c++){const l=e[o+c*3],u=e[o+c*3+2],h=e[o+c*3+1]-t(l,u);h<n&&(r=!1),s+=h,a.push([l,u])}r&&i.push({polygon:a,height:s/3,baseHeight:s/3})}return i}const BF=1,kF=.3,HF=.6,zF=.9,GF=2,WF=1,VF=.15,XF=.012,YF=1.8,S0=3;function $F(e,t){const n=[];let i=[],o="",s={x:Number.NaN,y:Number.NaN};for(const r of e){const a=`${r.edgeId}:${r.side}`,c=yf(r,r.sidewalkWidth/2),l=r.sidewalkWidth>=GF&&t.isSidewalk(c.x,c.y),u=Math.hypot(c.x-s.x,c.y-s.y),h=Number.isNaN(u)||u>YF;(a!==o||!l||h)&&(i.length>=S0&&n.push(i),i=[],o=a),l&&i.push(r),s=c}return i.length>=S0&&n.push(i),n}function KF(e,t,n){const i=e.map(o=>yf(o,o.sidewalkWidth/2));for(let o=0;o<e.length;o++){const s=e[o],r=i[o],a=i[o+1]??i[o-1],c=Math.hypot(a.x-r.x,a.y-r.y),l=o===0||o===e.length-1,u=Math.atan2(s.ty,s.tx),h=l?HF:c+.02,f=l?zF:kF,d=Math.cos(u)*(h/2),p=Math.sin(u)*(h/2),g=-Math.sin(u)*(f/2),m=Math.cos(u)*(f/2),_=VF+XF;n.push({kind:l?"dot":"line",x:r.x,y:r.y,z:t(r.x,r.y)+_,zCorners:[t(r.x-d-g,r.y-p-m)+_,t(r.x+d-g,r.y+p-m)+_,t(r.x+d+g,r.y+p+m)+_,t(r.x-d+g,r.y-p+m)+_],angle:u,length:h,width:f})}}function qF(e,t,n){const i=[],o=sx(e,BF,WF);for(const s of $F(o,t))KF(s,n,i);return i}const ZF=5.6,v0=5.3,dh=5,JF=2,QF=6,gx=2.45,_x=2.95;function jF(e,t,n){const i=fs(e,t),o=[];for(const s of s_(e,t)){const r=i.nodes.get(s.nodeId);if(!r)continue;const a={cycleSec:s.isScramble?th:hM,phaseOffsetSec:s.phaseOffsetSec,isScramble:s.isScramble};for(const c of r.arms){const[l,u]=c.dir,h=-u,f=l,d=c.halfWidth+c.sidewalkPlus*.5,p=c.mouth[0]+h*d,g=c.mouth[1]+f*d,m=Math.min(QF,Math.max(JF,c.halfWidth*.6+c.sidewalkPlus*.5)),_=Math.atan2(u,l);o.push({nodeId:s.nodeId,timing:a,x:p,y:g,z:n(p,g),armAngle:Math.atan2(-f,-h),armLength:m,headX:p-h*m,headY:g-f*m,facing:_,vehicleHeading:_+Math.PI,roadHeading:_})}}return o}const qz=.7,t5=1.5;function e5(e,t){const n=t.toX-e.x,i=t.toY-e.y,o=Math.hypot(n,i)||1,s=-i/o*t.halfThick,r=n/o*t.halfThick;return{polygon:[[e.x+s,e.y+r],[t.toX+s,t.toY+r],[t.toX-s,t.toY-r],[e.x-s,e.y-r]],height:e.zTop-e.zBottom,baseHeight:Math.max(0,t.zBottom-e.zBottom)}}function Ef(e){const t=[];for(const n of e){const i=n.zTop-n.zBottom;if(i<=0)continue;n.beam&&t.push(e5(n,n.beam));const o=n.w/2,s=n.d/2;t.push({polygon:[[n.x-o,n.y-s],[n.x+o,n.y-s],[n.x+o,n.y+s],[n.x-o,n.y+s]],height:i})}return t}const Mx=20;function ph(e,t){return(t+32768)*65536+(e+32768)}function n5(e,t){const n=t.poly.map(s=>s[0]),i=t.poly.map(s=>s[1]),o=Mx;for(let s=Math.floor(Math.min(...i)/o);s<=Math.floor(Math.max(...i)/o);s++)for(let r=Math.floor(Math.min(...n)/o);r<=Math.floor(Math.max(...n)/o);r++){const a=ph(r,s),c=e.get(a);c?c.push(t):e.set(a,[t])}}function xx(e){const t=new Map;let n=0;for(const o of e)for(let s=0;s+1<o.left.length;s++){const r=o.left[s],a=o.left[s+1],c=o.right[s],l=o.right[s+1];n5(t,{poly:[[r[0],r[1]],[a[0],a[1]],[l[0],l[1]],[c[0],c[1]]],zMin:Math.min(r[2],a[2],c[2],l[2])}),n++}const i=Mx;return{segmentCount:n,isUnderDeckAt(o,s,r){const a=t.get(ph(Math.floor(o/i),Math.floor(s/i)));if(!a)return!1;for(let c=0;c<a.length;c++){const l=a[c];if(r<l.zMin-t5&&ju(l.poly,o,s))return!0}return!1},deckAbove(o,s,r){const a=t.get(ph(Math.floor(o/i),Math.floor(s/i)));if(!a)return null;let c=null;for(let l=0;l<a.length;l++){const u=a[l];u.zMin-Fn<r-Sx||c!==null&&u.zMin>=c||ju(u.poly,o,s)&&(c=u.zMin)}return c}}}const Sx=.05,i5=.3,o5=js;function s5(e,t,n,i){const o=e.deckAbove(t,n,i);if(o===null)return!1;const s=Math.max(0,o-Fn-i),r=s*tn+i5;return e.deckAbove(t-Ae.x*r,n-Ae.y*r,i+s-Sx)!==null}function r5(e,t){const n=new Float32Array(e.length);for(let i=0;i+2<e.length;i+=3){const o=s5(t,e[i],e[i+2],e[i+1])?o5:1;n[i]=o,n[i+1]=o,n[i+2]=o}return n}const Ho={u0:0,v0:0,u1:1,v1:1};class ms{pos=[];uv=[];col=[];pushTri(t,n,i,o,s,r,a){this.pos.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2]),this.uv.push(o[0],o[1],s[0],s[1],r[0],r[1]),this.col.push(a[0],a[1],a[2],a[0],a[1],a[2],a[0],a[1],a[2])}pushQuad(t,n,i,o,s,r){this.pushTri(t,n,i,[s.u0,s.v0],[s.u1,s.v0],[s.u1,s.v1],r),this.pushTri(t,i,o,[s.u0,s.v0],[s.u1,s.v1],[s.u0,s.v1],r)}pushQuadNwSe(t,n,i,o,s,r){this.pushTri(o,t,n,[s.u0,s.v1],[s.u0,s.v0],[s.u1,s.v0],r),this.pushTri(o,n,i,[s.u0,s.v1],[s.u1,s.v0],[s.u1,s.v1],r)}build(){if(this.pos.length===0)return null;const t=new ae;return t.setAttribute("position",new Yt(this.pos,3)),t.setAttribute("uv",new Yt(this.uv,2)),t.setAttribute("color",new Yt(this.col,3)),t.computeVertexNormals(),t}}function un(e,t=1){const n=new lt(e);return[Math.min(1,n.r*t),Math.min(1,n.g*t),Math.min(1,n.b*t)]}function as(e,t,n,i,o){const s=n*.5,r=i*.5;return[[e-s,o,t+r],[e+s,o,t+r],[e+s,o,t-r],[e-s,o,t-r]]}function mr(e,t,n=0){const i=e?.modules[t]??{front:Ho,right:Ho,back:Ho,left:Ho},o=(Math.round(n/(Math.PI/2))%4+4)%4;if(o===0)return i;const s=[i.front,i.right,i.back,i.left];return{front:s[(4-o)%4],right:s[(5-o)%4],back:s[(6-o)%4],left:s[(7-o)%4]}}function mh(e,t,n,i,o){if(t.length<3)return;let s=0,r=0;for(const c of t)s+=c[0],r+=c[1];const a=[s/t.length,n,r/t.length];for(let c=0;c<t.length;c++){const l=t[c],u=t[(c+1)%t.length];e.pushTri(a,[l[0],n,l[1]],[u[0],n,u[1]],i,i,i,o)}}function a5(e,t,n,i,o,s,r,a,c){const l=[o.front,o.right,o.back,o.left];for(let u=0;u<t.length;u++){const h=t[u],f=t[(u+1)%t.length],d=l[u%4];e.pushQuad([h[0],n,h[1]],[f[0],n,f[1]],[f[0],i,f[1]],[h[0],i,h[1]],d,s)}if(c&&t.length>=3){const u=[(a.u0+a.u1)*.5,(a.v0+a.v1)*.5];mh(e,t,i,u,r)}}function c5(e,t,n,i,o=null){const s=mr(i,n.moduleId,t.facingRad),r=un(t.colorHex),a=o===null?un(t.roofColorHex,.9):un(o),c=o===null?mr(i,"roof_tiles").front:yx,l=Math.max(1,n.repeatY),u=n.height/l;for(const h of k_(t,n)){const f=H_(t,n,h);for(let d=0;d<l;d++){const p=n.zBottom+d*u;a5(e,f,p,p+u,s,r,a,c,d===l-1)}}}const y0=new WeakMap,E0=new Map;function gh(e,t={}){const n={vertexColors:!0,side:qt,...t};return e&&(n.map=e),new Oe(n)}function l5(e){return[`vc:${e.vertexColors??!0}`,`side:${e.side??qt}`,`at:${e.alphaTest??0}`,`tr:${e.transparent??!1}`,`po:${e.polygonOffset??!1}`,`pof:${e.polygonOffsetFactor??0}`,`pou:${e.polygonOffsetUnits??0}`].join("|")}function Uc(e,t={}){const n=l5(t);if(!e){let s=E0.get(n);return s||(s=gh(null,t),E0.set(n,s)),s}let i=y0.get(e);i||(i=new Map,y0.set(e,i));let o=i.get(n);return o||(o=gh(e,t),i.set(n,o)),o}function u5(e,t,n){for(const i of t.projectingSigns??[])x5(e,i.x,i.y,i.width,i.depth,i.zBottom,i.height,i.angleRad??0,n,un(i.colorHex))}function h5(e,t,n,i={}){const o=new ms,s=mr(t,"crown_parapet").front;for(const a of e){const c=i.roofFinish&&af(a)?sf(a).colorHex:null,l=a.layers[a.layers.length-1];for(const u of a.layers)c5(o,a,u,t,u===l?c:null);u5(o,a,s)}const r=o.build();return r?new Pt(r,f5(n)):null}function f5(e){const t=Uc(e);return e&&lO(t),t}function d5(e,t){let n=t.baseZ;for(const a of t.layers)n=Math.max(n,a.zBottom+a.height);if(n<=t.baseZ+.3)return;const i=Math.min(n-.15,t.baseZ+1.85),o=[.5,.5],s=un(t.colorHex,.85);if(t.footprintPolygon&&t.footprintPolygon.length>=3){mh(e,B_(t.footprintPolygon,.05),i,o,s);return}const r=t.collisionParts.length>0?t.collisionParts:[{x:t.x,y:t.y,w:t.w,d:t.d}];for(const a of r){const c=F_(a.x,a.y,Math.max(.8,a.w-.1),Math.max(.8,a.d-.1),t.footprintShape);mh(e,c,i,o,s)}}function p5(e){const t=new ms;for(const o of e)d5(t,o);const n=t.build();if(!n)return null;const i=new Pt(n,new Oe({vertexColors:!0,side:qt}));return i.userData.noSeeThrough=!0,i.userData.noOcclusion=!0,i}function m5(e,t){const{builder:n,b:i,zBase:o,uv:s,rgb:r}=e;if(i.roofShape==="stepped_crown"){const a=t?yx:s,c=t?un(sf(i).penthouseColorHex,.95):r;Ol(n,i.x,i.y,i.w*.55,i.d*.55,o,i.roofHeight,a,c),Ol(n,i.x,i.y,.25,.25,o+i.roofHeight,2.5,s,[.85,.88,.92]);return}t||Ol(n,i.x-i.w*.15,i.y+i.d*.1,Math.min(2.2,i.w*.25),Math.min(2.2,i.d*.25),o,Math.max(.6,i.roofHeight*2),s,un(9741240))}function g5(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=as(n.x,n.y,n.w,n.d,i),u=[n.x-n.w*.5,i+n.roofHeight,n.y],h=[n.x+n.w*.5,i+n.roofHeight,n.y];t.pushQuad(r,a,h,u,o,s),t.pushQuad(c,l,u,h,o,s),t.pushTri(l,r,u,[o.u0,o.v0],[o.u1,o.v0],[(o.u0+o.u1)*.5,o.v1],s),t.pushTri(a,c,h,[o.u0,o.v0],[o.u1,o.v0],[(o.u0+o.u1)*.5,o.v1],s)}function _5(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=as(n.x,n.y,n.w,n.d,i),[u,h,f,d]=as(n.x,n.y,n.w*.4,n.d*.4,i+n.roofHeight);t.pushQuad(r,a,h,u,o,s),t.pushQuad(a,c,f,h,o,s),t.pushQuad(c,l,d,f,o,s),t.pushQuad(l,r,u,d,o,s),t.pushQuad(u,h,f,d,o,s)}function M5(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=as(n.x,n.y,n.w,n.d,i),u=[c[0],i+n.roofHeight,c[2]],h=[l[0],i+n.roofHeight,l[2]];t.pushQuad(r,a,u,h,o,s),t.pushQuad(c,l,h,u,o,s),t.pushTri(a,c,u,[o.u0,o.v0],[o.u1,o.v0],[o.u1,o.v1],s),t.pushTri(l,r,h,[o.u0,o.v0],[o.u1,o.v0],[o.u0,o.v1],s)}function vx(e,t,n,i,o,s=!1){const[r,a,c,l]=t,[u,h,f,d]=n;e.pushQuad(r,a,h,u,i,o),e.pushQuad(a,c,f,h,i,o),e.pushQuad(c,l,d,f,i,o),e.pushQuad(l,r,u,d,i,o),e.pushQuad(u,h,f,d,i,o),s&&e.pushQuad(l,c,a,r,i,o)}function Ol(e,t,n,i,o,s,r,a,c){vx(e,as(t,n,i,o,s),as(t,n,i,o,s+r),a,c)}function x5(e,t,n,i,o,s,r,a,c,l){const u=i*.5,h=o*.5,f=Math.cos(a),d=Math.sin(a),p=[t+-u*f-h*d,s,n+-u*d+h*f],g=[t+u*f-h*d,s,n+u*d+h*f],m=[t+u*f- -h*d,s,n+u*d+-h*f],_=[t+-u*f- -h*d,s,n+-u*d+-h*f],S=[p[0],s+r,p[2]],x=[g[0],s+r,g[2]],M=[m[0],s+r,m[2]],b=[_[0],s+r,_[2]];vx(e,[p,g,m,_],[S,x,M,b],c,l,!0)}const Vs=[.0195,.8635],yx={u0:Vs[0],v0:Vs[1],u1:Vs[0],v1:Vs[1]};function S5(e,t){const n=Vs,i=t.positions;for(let o=0;o*9<i.length;o++){const s=o*9,r=t.colors;e.pushTri([i[s],i[s+1],i[s+2]],[i[s+3],i[s+4],i[s+5]],[i[s+6],i[s+7],i[s+8]],n,n,n,[r[o*3],r[o*3+1],r[o*3+2]])}}function v5(e,t){const n=e.b.roofShape;n==="gable"?g5(e):n==="hip"?_5(e):n==="shed"?M5(e):m5(e,t)}function y5(e,t,n,i){const o=new ms,s=mr(t,"roof_tiles").front;for(const l of e){const u=l.layers[l.layers.length-1],h=u?u.zBottom+u.height:l.baseZ,f=un(l.roofColorHex);v5({builder:o,b:l,zBase:h,uv:s,rgb:f},!!i)}let r;if(i){const l=pP(i.plans,i.triangleBudget,{parapets:i.parapets});S5(o,l),r=l.shadows}const a=o.build();if(!a)return null;const c=new Pt(a,Uc(n));return c.name="proceduralRoofs",r&&(c.userData.rooftopShadows=r),c}function Ul(e,t,n){return n>0?[e/n,t/n]:[0,0]}function E5(e,t,n,i,o){const s=t.w*.5,r=t.d*.5,a=[t.x-s,t.y-r],c=[t.x-s,t.y+r],l=[t.x+s,t.y+r],u=[t.x+s,t.y-r],h=[];lr(n,a,c,l,i,h),lr(n,a,l,u,i,h);const f=un(t.colorHex);for(let d=0;d+8<h.length;d+=9){const p=[h[d],h[d+1],h[d+2]],g=[h[d+3],h[d+4],h[d+5]],m=[h[d+6],h[d+7],h[d+8]];e.pushTri(p,g,m,Ul(p[0],p[2],o),Ul(g[0],g[2],o),Ul(m[0],m[2],o),f)}}function Ex(e,t=null,n=0,i={},o,s=.12){const r=new ms;for(const c of e){if(o){E5(r,c,o,s,n);continue}const l=c.w*.5,u=c.d*.5,h=[c.x-l,c.zSW??c.z,c.y+u],f=[c.x+l,c.zSE??c.z,c.y+u],d=[c.x+l,c.zNE??c.z,c.y-u],p=[c.x-l,c.zNW??c.z,c.y-u],g=n>0?{u0:(c.x-l)/n,v0:(c.y-u)/n,u1:(c.x+l)/n,v1:(c.y+u)/n}:Ho;r.pushQuadNwSe(h,f,d,p,g,un(c.colorHex))}const a=r.build();return a?new Pt(a,Uc(t,i)):null}const Tx={polygonOffset:!0,polygonOffsetFactor:1,polygonOffsetUnits:1};function T5(e,t){return Ex(e,null,0,Tx,t)}function w5(e,t,n){return Ex(e,t,4,Tx,n)}function A5(e,t,n){const i=[.95,.96,.98],o=[.75,.8,.85],s=t.zBottom,r=t.zBottom1??t.zBottom,a=t.zTop,c=t.zTop1??t.zTop,l=[t.x0+t.batterX,s,t.y0+t.batterY],u=[t.x1+t.batterX,r,t.y1+t.batterY],h=[t.x0,a,t.y0],f=[t.x1,c,t.y1];if(e.pushQuad(l,u,f,h,n,i),t.noRail)return;const d=[t.x0,a+.65,t.y0],p=[t.x1,c+.65,t.y1];e.pushQuad(h,f,p,d,n,o)}function wx(e,t,n){const i=new ms,o=mr(t,"retaining_wall").front;for(const r of e)A5(i,r,o);const s=i.build();return s?new Pt(s,Uc(n,{polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})):null}function b5(e,t){const i=un(5078031),o=un(165063);for(let s=0;s<4;s++){const r=s/4,a=(s+1)/4,c=.5*(1-Math.cos(r*Math.PI)),l=.5*(1-Math.cos(a*Math.PI)),u=t.zLand+(t.zWater-t.zLand)*c,h=t.zLand+(t.zWater-t.zLand)*l,f=t.widthMeters*r,d=t.widthMeters*a,p=[t.x0+t.dirX*f,u,t.y0+t.dirY*f],g=[t.x1+t.dirX*f,u,t.y1+t.dirY*f],m=[t.x1+t.dirX*d,h,t.y1+t.dirY*d],_=[t.x0+t.dirX*d,h,t.y0+t.dirY*d],S=(c+l)*.5,x=[i[0]*(1-S)+o[0]*S,i[1]*(1-S)+o[1]*S,i[2]*(1-S)+o[2]*S];e.pushQuad(p,g,m,_,Ho,x)}}function R5(e){if(e.length===0)return null;const t=new ms;for(const i of e)b5(t,i);const n=t.build();return n?new Pt(n,new Oe({vertexColors:!0,side:qt})):null}const C5=4,I5=1500,P5=16,L5=1.6;function Tf(e,t){const n=e.length;if(n<=t||t<=0)return e;const i=n/t,o=Math.min(L5,Math.sqrt(i)),s=[];for(let r=0;r<t;r++){const a=e[Math.floor(r*i)];s.push({...a,scale:a.scale*o})}return s}function D5(e,t){const n=Math.max(1,e.sliceCount),i=e.textureSliceCount??P5,o=e.widthMeters*.5,s=[],r=[],a=[],c=[],l=[];for(let f=0;f<n;f++){const d=n<=1?0:f/(n-1),p=(.05+d*.95)*e.heightMeters,g=Math.round(d*(i-1)),m=g/i,_=(g+1)/i,S=.35+.65*d,x=t?[S,S,S]:[.25*S,.72*S,.25*S],M=f*4;s.push(-o,p,o,o,p,o,o,p,-o,-o,p,-o),r.push(m,0,_,0,_,1,m,1);for(let b=0;b<4;b++)a.push(x[0],x[1],x[2]),c.push(d);l.push(M,M+1,M+2,M,M+2,M+3)}const u=new ae;u.setAttribute("position",new Yt(s,3));const h=new Float32Array(s.length);for(let f=1;f<h.length;f+=3)h[f]=1;return u.setAttribute("normal",new Ut(h,3)),u.setAttribute("uv",new Yt(r,2)),u.setAttribute("color",new Yt(a,3)),u.setAttribute("aShellT",new Yt(c,1)),u.setIndex(l),u}const N5={phaseX:.15,phaseZ:.15,speed:2.2,amp:.14,zRatio:.85,cacheKey:"grass-shell"};function wf(e,t,n){e.userData.gpuWindUniform=t;const i=o=>o.toFixed(3);e.onBeforeCompile=o=>{o.uniforms.uWindTime=t,o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
uniform float uWindTime;
attribute float aShellT;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3][0] * ${i(n.phaseX)} + instanceMatrix[3][2] * ${i(n.phaseZ)} + uWindTime * ${i(n.speed)};
          float wAmp = aShellT * aShellT * ${i(n.amp)};
          transformed.x += cos(wPhase) * wAmp;
          transformed.z += sin(wPhase * ${i(n.zRatio)}) * wAmp;
        #endif`)},e.customProgramCacheKey=()=>n.cacheKey}const T0=new WeakMap;function O5(e,t){let n=T0.get(t);n||(n=new Map,T0.set(t,n));let i=n.get(e);return i||(i=gh(e,{vertexColors:!0,alphaTest:.35,transparent:!1}),wf(i,t,N5),n.set(e,i)),i}function U5(e,t,n){const i=new lt(1,1,1),o=new lt(js,js,js);t.forEach((s,r)=>{e.setColorAt(r,n.isShadowedAt(s.x,s.y)?o:i)}),e.instanceColor&&(e.instanceColor.needsUpdate=!0)}function F5(e,t,n,i){if(e.length===0||n.sliceCount<=0)return null;const o=Tf(e,n.maxInstances??Number.POSITIVE_INFINITY),s=new Xi,r=i??{value:0};s.userData.gpuWindUniform=r;const a=D5(n,t!==null),c=new oo(a,O5(t,r),o.length),l=new ge;for(let u=0;u<o.length;u++){const h=o[u];l.position.set(h.x,h.z,h.y),l.rotation.set(0,h.rotationRad,0),l.scale.set(h.scale,h.scaleY??h.scale,h.scale),l.updateMatrix(),c.setMatrixAt(u,l.matrix)}return c.instanceMatrix.needsUpdate=!0,n.shadowField&&U5(c,o,n.shadowField),c.computeBoundingSphere(),s.add(c),s}const zo=8,pi=64,fc=zo+1,B5=.07,k5=.035,Do=[52,86,40],Fl=[118,156,70],Bl=[92,74,58];function pa(e,t,n){let i=Math.imul(e|0,668265261)^Math.imul(t|0,374761393)^Math.imul(n|0,2654435761);return i=Math.imul(i^i>>>16,2246822507),i=Math.imul(i^i>>>13,3266489909),((i^i>>>16)>>>0)/4294967296}function w0(e,t,n){const i=Math.floor(e),o=Math.floor(t),s=e-i,r=t-o,a=s*s*(3-2*s),c=r*r*(3-2*r),l=pa(i,o,n),u=pa(i+1,o,n),h=pa(i,o+1,n),f=pa(i+1,o+1,n);return(l+(u-l)*a)*(1-c)+(h+(f-h)*a)*c}function H5(e,t,n){return .6*w0(e/11,t/11,n)+.4*w0(e/4.5,t/4.5,n+50)}function z5(e,t,n){const i=pi/2,o=Math.hypot(e+.5-i,t+.5-i)/i,s=H5(e,t,n),r=Math.min(1,Math.max(0,(o-.6)/.4)),a=.12+.5*r*r*(3-2*r),c=Math.min(1,Math.max(0,(s-.2)/.7));return[Math.round(Do[0]+(Fl[0]-Do[0])*c),Math.round(Do[1]+(Fl[1]-Do[1])*c),Math.round(Do[2]+(Fl[2]-Do[2])*c),o<=1&&s>a?255:0]}function G5(){const e=pi*fc,t=new Uint8Array(e*pi*4);for(let n=0;n<pi;n++)for(let i=0;i<e;i++){const o=Math.floor(i/pi),s=i%pi,r=(n*e+i)*4;o<zo?t.set(z5(s,n,o),r):t.set([Bl[0],Bl[1],Bl[2],255],r)}return t}let kl=null;function W5(){if(kl)return kl;const e=new io(G5(),pi*fc,pi,Ne);return e.colorSpace=Be,e.magFilter=_e,e.minFilter=_e,e.generateMipmaps=!1,e.needsUpdate=!0,kl=e,e}function Hl(e,t,n,i,o){const s=e.pos.length/3,r=n/fc,a=(n+1)/fc;for(const c of t)e.pos.push(c[0],c[1],c[2]);e.uv.push(r,0,a,0,a,1,r,1);for(let c=0;c<4;c++)e.col.push(i,i,i),e.shellT.push(o);e.index.push(s,s+1,s+2,s,s+2,s+3)}function V5(){const e={pos:[],uv:[],col:[],shellT:[],index:[]},t=Zs+.1,n=B5;Hl(e,[[-n,0,0],[n,0,0],[n,t,0],[-n,t,0]],zo,.75,0),Hl(e,[[0,0,-n],[0,0,n],[0,t,n],[0,t,-n]],zo,.75,0);for(let s=0;s<zo;s++){const r=s/(zo-1),a=Zs+(1-Zs)*r,c=ib(r);Hl(e,[[-c,a,c],[c,a,c],[c,a,-c],[-c,a,-c]],s,.55+.45*r,r)}const i=new ae;i.setAttribute("position",new Yt(e.pos,3));const o=new Float32Array(e.pos.length);for(let s=1;s<o.length;s+=3)o[s]=1;return i.setAttribute("normal",new Ut(o,3)),i.setAttribute("uv",new Yt(e.uv,2)),i.setAttribute("color",new Yt(e.col,3)),i.setAttribute("aShellT",new Yt(e.shellT,1)),i.setIndex(e.index),i}const X5={phaseX:.07,phaseZ:.09,speed:.9,amp:k5,zRatio:.8,cacheKey:"park-tree-canopy"},A0=new WeakMap;function Y5(e){let t=A0.get(e);return t||(t=new Oe({map:W5(),vertexColors:!0,alphaTest:.5,side:qt}),wf(t,e,X5),A0.set(e,t)),t}const $5=new lt(.88,1,.9),K5=new lt(1.06,1.03,.86);function q5(e,t,n){if(e.length===0)return null;const i=new oo(V5(),Y5(t),e.length);i.name="parkTreeCanopy";const o=new ge,s=new lt;return e.forEach((r,a)=>{o.position.set(r.x,r.z,r.y),o.rotation.set(0,r.rotationRad,0),o.scale.set(r.canopyRadius,r.height,r.canopyRadius),o.updateMatrix(),i.setMatrixAt(a,o.matrix),s.copy($5).lerp(K5,r.tint),n?.isShadowedAt(r.x,r.y)&&s.multiplyScalar(js),i.setColorAt(a,s)}),i.instanceMatrix.needsUpdate=!0,i.instanceColor&&(i.instanceColor.needsUpdate=!0),i.computeBoundingSphere(),i}const _h=256,b0=.68,R0=.78,Z5=4,J5=64;function No(e,t,n){let i=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967295}function Q5(e,t,n,i,o){const s=i/n,r=e/n,a=t/n,c=Math.floor(r),l=Math.floor(a),u=r-c,h=a-l,f=u*u*(3-2*u),d=h*h*(3-2*h),p=c%s,g=(c+1)%s,m=l%s,_=(l+1)%s,S=No(p,m,o)+(No(g,m,o)-No(p,m,o))*f,x=No(p,_,o)+(No(g,_,o)-No(p,_,o))*f;return S+(x-S)*d}function zl(e,t,n,i,o,s){let r=0,a=0;for(let l=0;l<n.length;l++){const[u,h]=n[l];r+=Q5(e,t,u,i,o+l*7919)*h,a+=h}const c=.5+(r/a-.5)*s;return Math.max(0,Math.min(255,Math.round(c*255)))}const j5=[[2,.35],[4,.3],[8,.2],[16,.15]],tB=[[32,.6],[64,.4]],eB=[[8,.55],[16,.45]];function nB(e=_h){const t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let i=0;i<e;i++){const o=(n*e+i)*4;t[o]=zl(i,n,j5,e,11,2.4),t[o+1]=zl(i,n,tB,e,23,2),t[o+2]=zl(i,n,eB,e,37,2),t[o+3]=255}return t}let Gl=null;function iB(){if(Gl)return Gl;const e=new io(nB(),_h,_h,Ne);return e.wrapS=wn,e.wrapT=wn,e.generateMipmaps=!0,e.minFilter=mi,e.magFilter=_e,e.needsUpdate=!0,Gl=e,e}function oB(e){const t=[];return(e.grain||e.sparkle)&&t.push(`float roadGrain = texture2D(uRoadDetail, vRoadUv * ${(1/Z5).toFixed(6)}).r;`),e.grain&&t.push("diffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * 0.2;"),e.mottle&&t.push("// ROAD_MOTTLE: 補修跡（新しいアスファルトの暗く青い色）と汚れ",`vec3 roadMottle = texture2D(uRoadDetail, vRoadUv * ${(1/J5).toFixed(6)}).rgb;`,`float roadPatch = smoothstep(${b0.toFixed(3)}, ${(b0+.03).toFixed(3)}, roadMottle.g);`,"diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.89, 0.97), roadPatch);",`float roadStain = smoothstep(${R0.toFixed(3)}, ${(R0+.12).toFixed(3)}, roadMottle.b);`,"diffuseColor.rgb *= 1.0 - 0.1 * roadStain;"),t.join(`
`)}function sB(e){return e.sparkle?["// ROAD_SPARKLE: 粒の値から作る擬似乱数が上位 0.4% の画素を、カメラの位置に応じて弱く光らせる（骨材の反射）","float roadGlint = step(0.996, fract(roadGrain * 97.0 + dot(cameraPosition.xz, vec2(0.05, 0.03))));","totalEmissiveRadiance += vec3(0.08) * roadGlint;"].join(`
`):""}function rB(e,t){if(!t.grain&&!t.mottle&&!t.sparkle)return;const n={...t},i=iB(),o=e.onBeforeCompile.bind(e),s=e.customProgramCacheKey.bind(e),r=`road-detail:g${n.grain?1:0}m${n.mottle?1:0}s${n.sparkle?1:0}`;e.onBeforeCompile=(a,c)=>{o(a,c),a.uniforms.uRoadDetail={value:i},a.vertexShader=`varying vec2 vRoadUv;
${a.vertexShader}`.replace("#include <project_vertex>",`#include <project_vertex>
vRoadUv = (modelMatrix * vec4(transformed, 1.0)).xz;`),a.fragmentShader=`uniform sampler2D uRoadDetail;
varying vec2 vRoadUv;
${a.fragmentShader}`.replace("#include <color_fragment>",`#include <color_fragment>
${oB(n)}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${sB(n)}`)},e.customProgramCacheKey=()=>`${s()}|${r}`}function Wl(e){const t=new Float32Array(e.reduce((i,o)=>i+o.length,0));let n=0;for(const i of e)t.set(i,n),n+=i.length;return t}function aB(e,t){const n=[e.decalVertices],i=[],o=[];return t.markings&&(n.push(e.markingVertices),i.push(e.tintVertices),o.push(e.tintColors)),t.medianPlanting&&(i.push(e.planterVertices),o.push(e.planterColors)),{decalVertices:Wl(n),tintVertices:Wl(i),tintColors:Wl(o)}}const cB=200;function C0(e){return Math.max(0,Math.floor(e/cB))}function lB(e,t){const n=new Map;for(let i=0;i+8<e.length;i+=9){const o=C0((e[i]+e[i+3]+e[i+6])/3),s=C0((e[i+2]+e[i+5]+e[i+8])/3),r=`${o},${s}`;let a=n.get(r);a||(a={cx:o,cy:s,v:[],c:[]},n.set(r,a));for(let c=0;c<9;c++)a.v.push(e[i+c]),a.c.push(t[i+c])}return[...n.values()].map(i=>({cx:i.cx,cy:i.cy,verts:new Float32Array(i.v),colors:new Float32Array(i.c)}))}function uB(e){const t=new Oe({color:Wg,side:qt}),n=new Oe({color:aA,side:qt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),i=new Oe({vertexColors:!0,side:qt});if(e)for(const o of[t,n,i])rB(o,e);return{road:t,sidewalk:n,tint:i}}const hB=.5,fB=.28,Ax=3,Mh=.05,ir=.6,Xs=2.9,Pa=1,dB=new lt(9080726),I0=new lt(1911347),pB=new lt(12106944),mB=.04,gB=.08,_B=new lt(16052714),MB={phaseX:.31,phaseZ:.27,speed:3.2,amp:.16,zRatio:1.3,cacheKey:"nobori-flag-cloth"};function P0(e,t,n){for(const[i,o,s]of t)e.pos.push(i,s,o),e.col.push(n.r,n.g,n.b)}function Tn(e,t,n,i,o,s){P0(e,[t,n,i],s),P0(e,[t,i,o],s)}function bx(e){const t=Math.cos(e.angle)*(e.length/2),n=Math.sin(e.angle)*(e.length/2),i=-Math.sin(e.angle)*(e.width/2),o=Math.cos(e.angle)*(e.width/2);return[[e.x-t-i,e.y-n-o],[e.x+t-i,e.y+n-o],[e.x+t+i,e.y+n+o],[e.x-t+i,e.y-n+o]]}function ma(e,t,n){const i=bx(t);for(let o=0;o<4;o++){const[s,r]=i[o],[a,c]=i[(o+1)%4];Tn(e,[s,r,t.z0],[a,c,t.z0],[a,c,t.z1],[s,r,t.z1],n)}Tn(e,[...i[0],t.z1],[...i[1],t.z1],[...i[2],t.z1],[...i[3],t.z1],n)}const xB=[.93,.74,.08],SB=[.98,.83,.2],vB=new lt().setRGB(...xB),yB=new lt().setRGB(...SB);function EB(e,t){const n=Math.cos(t.angle)*(t.length/2),i=Math.sin(t.angle)*(t.length/2),o=-Math.sin(t.angle)*(t.width/2),s=Math.cos(t.angle)*(t.width/2),r=t.zCorners?.[0]??t.z,a=t.zCorners?.[1]??t.z,c=t.zCorners?.[2]??t.z,l=t.zCorners?.[3]??t.z;Tn(e,[t.x-n-o,t.y-i-s,r],[t.x+n-o,t.y+i-s,a],[t.x+n+o,t.y+i+s,c],[t.x-n+o,t.y-i+s,l],t.kind==="dot"?yB:vB)}function TB(e,t){const n=Math.cos(t.angle),i=Math.sin(t.angle),o=-i,s=n,r=new lt(hh[t.color]??hh[0]),a=Math.max(1,Math.round(t.width/hB)),c=t.zBottom+fB;for(let l=0;l<a;l++){const u=-t.width/2+t.width*l/a,h=-t.width/2+t.width*(l+1)/a,f=t.striped&&l%2===1?_B:r,d=[t.x+o*u,t.y+s*u,t.zTop],p=[t.x+o*h,t.y+s*h,t.zTop],g=[d[0]+n*t.depth,d[1]+i*t.depth,c],m=[p[0]+n*t.depth,p[1]+i*t.depth,c];Tn(e,d,p,m,g,f),Tn(e,g,m,[m[0],m[1],t.zBottom],[g[0],g[1],t.zBottom],f)}}function wB(e,t){const n=Math.cos(t.angle),i=Math.sin(t.angle),o=-i,s=n,r=(h,f,d)=>[t.x+o*h+n*d,t.y+s*h+i*d,t.floorZ+f],a=t.width/2,c=gB,l=mB;Tn(e,r(-a,0,l),r(a,0,l),r(a,Lo,l),r(-a,Lo,l),pB);const u=l+.01;Tn(e,r(-a+c,.02,u),r(-c/2,.02,u),r(-c/2,Lo-c,u),r(-a+c,Lo-c,u),I0),Tn(e,r(c/2,.02,u),r(a-c,.02,u),r(a-c,Lo-c,u),r(c/2,Lo-c,u),I0)}function Rx(e){const t=Mh/2;return[[e.x-t,e.y-t],[e.x+t,e.y-t],[e.x+t,e.y+t],[e.x-t,e.y+t]]}function AB(e,t){const n=Rx(t),i=t.z+Ax;for(let o=0;o<4;o++){const[s,r]=n[o],[a,c]=n[(o+1)%4];Tn(e,[s,r,t.z],[a,c,t.z],[a,c,i],[s,r,i],dB)}}const bB=new lt(9080726),RB=new lt(14278114);function CB(e,t){for(const n of YM(t)){const i=n.polygon,o=t.z+n.z0,s=t.z+n.z1,r=n.kind==="luminaire"?RB:bB;for(let a=0;a<4;a++){const[c,l]=i[a],[u,h]=i[(a+1)%4];Tn(e,[c,l,o],[u,h,o],[u,h,s],[c,l,s],r)}Tn(e,[...i[0],s],[...i[1],s],[...i[2],s],[...i[3],s],r)}}function IB(e,t,n=[],i=[],o=[]){if(e.length===0&&t.length===0&&n.length===0&&o.length===0)return null;const s={pos:[],col:[]};for(const a of e)TB(s,a);for(const a of i)wB(s,a);for(const a of t)AB(s,a);for(const a of n)EB(s,a);for(const a of o)CB(s,a);const r=e.length+t.length+o.length>0;return Cx(s,r?"streetAwnings":"sidewalkTactile")}function Cx(e,t){const n=new ae;n.setAttribute("position",new Yt(e.pos,3)),n.setAttribute("color",new Yt(e.col,3)),n.computeVertexNormals();const i=new Pt(n,PB());return i.name=t,i}let Vl=null;function PB(){return Vl||(Vl=new Oe({vertexColors:!0,side:qt})),Vl}function LB(){const e=new Ci(ir,Xs-Pa,2,3);e.translate(ir/2+Mh/2,(Xs+Pa)/2,0);const t=e.getAttribute("position"),n=new Float32Array(t.count);for(let i=0;i<t.count;i++){const o=(t.getX(i)-Mh/2)/ir,s=(Xs-t.getY(i))/(Xs-Pa);n[i]=Math.min(1,Math.max(0,o*.8+s*.4))}return e.setAttribute("aShellT",new Ut(n,1)),e}const L0=new WeakMap;function DB(e){let t=L0.get(e);return t||(t=new Oe({side:qt}),wf(t,e,MB),L0.set(e,t)),t}function NB(e,t){if(e.length===0)return null;const n=new oo(LB(),DB(t),e.length);n.name="noboriFlags";const i=new ge,o=new lt;return e.forEach((s,r)=>{i.position.set(s.x,s.z,s.y),i.rotation.set(0,-s.angle,0),i.updateMatrix(),n.setMatrixAt(r,i.matrix),n.setColorAt(r,o.set(fh[s.color]??fh[0]))}),n.instanceMatrix.needsUpdate=!0,n.instanceColor&&(n.instanceColor.needsUpdate=!0),n.computeBoundingSphere(),n}function OB(e){const t=Math.cos(e.angle),n=Math.sin(e.angle),i=-n*.03,o=t*.03,s=e.x+t*ir,r=e.y+n*ir;return[{polygon:Rx(e),height:Ax},{polygon:[[e.x-i,e.y-o],[s-i,r-o],[s+i,r+o],[e.x+i,e.y+o]],height:Xs,baseHeight:Pa}]}const D0=.2,Xl=.12,or={length:1.3,height:.42,depth:.3},UB=.42,Go={width:.42,depth:.28,offset:.25},N0=.3,La=.08,Bi=5,FB=2,O0=new lt(9211795),U0=new lt(3816769),Af=new lt(.05,.95,.75),BB=new lt(1,.72,.05),bf=new lt(1,.12,.08),Da=new lt(.1,.11,.12);function Ix(e){const t=Math.cos(e.armAngle),n=Math.sin(e.armAngle),i=or.height/2;return[{x:e.x,y:e.y,z0:e.z,z1:e.z+ZF,angle:0,length:D0,width:D0},{x:e.x+t*e.armLength/2,y:e.y+n*e.armLength/2,z0:e.z+v0-Xl/2,z1:e.z+v0+Xl/2,angle:e.armAngle,length:e.armLength,width:Xl},{x:e.headX,y:e.headY,z0:e.z+dh-i,z1:e.z+dh+i,angle:e.armAngle,length:or.length,width:or.depth},{x:e.x+t*Go.offset,y:e.y+n*Go.offset,z0:e.z+gx-.25,z1:e.z+_x+.25,angle:e.armAngle+Math.PI/2,length:Go.width,width:Go.depth}]}function kB(e){if(e.length===0)return null;const t={pos:[],col:[]};for(const n of e){const[i,o,s,r]=Ix(n);ma(t,i,O0),ma(t,o,O0),ma(t,s,U0),ma(t,r,U0)}return Cx(t,"trafficSignalPoles")}function HB(e){return Ix(e).map(t=>({polygon:bx(t),height:t.z1-e.z,...t.z0>e.z+.01?{baseHeight:t.z0-e.z}:{}}))}function zB(e,t){if(t<3){const s=-Math.sin(e.vehicleHeading),r=Math.cos(e.vehicleHeading),a=(t-1)*UB,c=Math.cos(e.facing)*(or.depth/2+La/2),l=Math.sin(e.facing)*(or.depth/2+La/2);return{x:e.headX+s*a+c,y:e.headY+r*a+l,z:e.z+dh,facing:e.facing}}const n=Math.cos(e.armAngle),i=Math.sin(e.armAngle),o=Go.offset+Go.depth/2+La/2;return{x:e.x+n*o,y:e.y+i*o,z:e.z+(t===3?_x:gx),facing:e.armAngle}}const GB={green:0,yellow:1,red:2};function WB(e,t){const n=$P(e.timing,t,e.vehicleHeading),i=qP(e.timing,t,e.roadHeading),o=GB[n];let s=i==="stop"?2:0;return i==="blink"&&Math.floor(t*FB)%2===1&&(s=3),o*4+s}const F0=[Af,BB,bf];function B0(e,t){const n=Math.floor(e/4),i=e%4;return t<F0.length?n===t?F0[t]:Da:t===3?i===2?bf:Da:i===0?Af:Da}const VB=.07,di=2,xh=new lt(0,0,0);let k0=null;function XB(e){k0??=$M(x3);const t=new Ci(1,1);t.rotateX(-Math.PI/2);const n=new Ve({map:k0,transparent:!0,opacity:0,blending:Zo,depthWrite:!1,fog:!1,visible:!1}),i=new oo(t,n,Math.max(1,e.length*di));i.name="trafficSignalGlow",i.count=e.length*di,i.renderOrder=6,i.frustumCulled=!1;const o=new Zt,s=new to,r=new L,a=new L;return e.forEach((c,l)=>{const u=c.z+VB,h=FM*2;r.set(c.headX+Math.cos(c.facing)*Om,u,c.headY+Math.sin(c.facing)*Om),i.setMatrixAt(l*di,o.compose(r,s,a.set(h,1,h)));const f=M3*2;r.set(c.x+Math.cos(c.armAngle)*Um,u,c.y+Math.sin(c.armAngle)*Um),i.setMatrixAt(l*di+1,o.compose(r,s,a.set(f,1,f))),i.setColorAt(l*di,xh),i.setColorAt(l*di+1,xh)}),i}class YB{constructor(t){this.poles=t;const n=new Ri(N0,N0,La),i=new Ve({color:16777215});this.mesh=new oo(n,i,Math.max(1,t.length*Bi)),this.mesh.name="trafficSignalLamps",this.mesh.count=t.length*Bi,this.codes=new Int8Array(t.length).fill(-1);const o=new Zt,s=new to,r=new L,a=new L(1,1,1),c=new L(0,1,0);t.forEach((l,u)=>{for(let h=0;h<Bi;h++){const f=zB(l,h);s.setFromAxisAngle(c,Math.PI/2-f.facing),o.compose(r.set(f.x,f.z,f.y),s,a),this.mesh.setMatrixAt(u*Bi+h,o),this.mesh.setColorAt(u*Bi+h,Da)}}),this.mesh.frustumCulled=!1,this.glowMesh=XB(t)}mesh;glowMesh;codes;glowColor=new lt;setGlowStrength(t){const n=this.glowMesh.material;n.opacity=t,n.visible=t>.001,this.glowMesh.visible=n.visible}writeGlow(t,n){const i=B0(n,Math.floor(n/4));this.glowMesh.setColorAt(t*di,this.glowColor.copy(i).multiplyScalar(Fm));const o=n%4;let s=xh;o===2?s=bf:o===0&&(s=Af),this.glowMesh.setColorAt(t*di+1,this.glowColor.copy(s).multiplyScalar(Fm))}update(t){let n=!1;for(let i=0;i<this.poles.length;i++){const o=WB(this.poles[i],t);if(o!==this.codes[i]){this.codes[i]=o;for(let s=0;s<Bi;s++)this.mesh.setColorAt(i*Bi+s,B0(o,s));this.writeGlow(i,o),n=!0}}n&&(this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0),this.glowMesh.instanceColor&&(this.glowMesh.instanceColor.needsUpdate=!0))}dispose(){for(const t of[this.mesh,this.glowMesh])t.geometry.dispose(),t.material.dispose(),t.dispose()}}const $B=.04,Px=.07,KB=.35,H0=.25,qB=`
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
`,ZB=`
attribute vec2 aCell;
attribute float aMask;
attribute vec3 aLandColor;
attribute float aShoreKind;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
`,JB=`#include <begin_vertex>
vCell = aCell;
vMask = aMask;
vLandColor = aLandColor;
vShoreKind = aShoreKind;
vWaterXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
`,QB=`
uniform float uWaterTime;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
${qB}
`,jB=`#include <color_fragment>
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
`,tk=`#include <color_fragment>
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
`;function z0(e,t,n,i){e.onBeforeCompile=o=>{o.uniforms.uWaterTime=n??{value:0},o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
${ZB}`).replace("#include <begin_vertex>",JB),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
${QB}`).replace("#include <color_fragment>",t).replace("#include <emissivemap_fragment>",i==="dual-grid-water"?`#include <emissivemap_fragment>
totalEmissiveRadiance += waterGlint;`:"#include <emissivemap_fragment>")},e.customProgramCacheKey=()=>i}function G0(e,t){const n=e.length,i=new Float32Array(n*12),o=new Float32Array(n*12),s=new Float32Array(n*8),r=new Float32Array(n*4),a=new Float32Array(n*12),c=new Float32Array(n*4),l=[],u=[[-1,-1],[1,-1],[-1,1],[1,1]],h=new lt;e.forEach((d,p)=>{const g=d.size*.5;h.setHex(d.landColorHex),u.forEach(([_,S],x)=>{const M=p*4+x;i.set([d.cx+_*g,d.zCorners[x]+t,d.cy+S*g],M*3),o.set([0,1,0],M*3),s.set([_,S],M*2),r[M]=d.mask,a.set([h.r,h.g,h.b],M*3),c[M]=d.mode==="plaza_wall"?1:0});const m=p*4;l.push(m,m+2,m+3,m,m+3,m+1)});const f=new ae;return f.setAttribute("position",new Ut(i,3)),f.setAttribute("normal",new Ut(o,3)),f.setAttribute("aCell",new Ut(s,2)),f.setAttribute("aMask",new Ut(r,1)),f.setAttribute("aLandColor",new Ut(a,3)),f.setAttribute("aShoreKind",new Ut(c,1)),f.setIndex(l),f.computeBoundingSphere(),f}function ek(e){const t=[];for(const n of e){if(n.mode!=="plaza_wall"||n.mask===15)continue;const i=n.size*.5,o=(n.zCorners[0]+n.zCorners[1]+n.zCorners[2]+n.zCorners[3])/4+Px;for(const s of a2(n.mask))t.push({x0:n.cx+s.x0*i,y0:n.cy+s.y0*i,x1:n.cx+s.x1*i,y1:n.cy+s.y1*i,zBottom:o-.04,zTop:o+KB,batterX:s.nx*H0,batterY:s.ny*H0})}return t}function nk(e,t,n,i){if(e.length===0)return{bedMesh:null,waterMesh:null,wallMesh:null};const o=new Oe({side:qt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1});z0(o,jB,i,"dual-grid-bed");const s=new Oe({side:qt,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});z0(s,tk,i,"dual-grid-water");const r=new Pt(G0(e,$B),o),a=new Pt(G0(e,Px),s);a.renderOrder=1;const c=ek(e),l=c.length>0?wx(c,t,n):null;return{bedMesh:r,waterMesh:a,wallMesh:l}}const ik=2.4,W0=.5,ok=.3,sk=.2,rk=21;function ak(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t}function ck(e){const t=[];for(const n of e){const i=t[t.length-1];(!i||i[0]!==n[0]||i[1]!==n[1])&&t.push([n[0],n[1]])}for(;t.length>1&&t[0][0]===t[t.length-1][0]&&t[0][1]===t[t.length-1][1];)t.pop();return t}function lk(e,t=ik,n=W0){const i=ck(e),o=i.length;if(o<3)return new Float32Array(0);const s=ak(i)>=0?1:-1,r=[];for(let h=0;h<o;h++){const[f,d]=i[h],[p,g]=i[(h+1)%o],m=Math.hypot(p-f,g-d);r.push([(g-d)/m*s,-(p-f)/m*s])}const a=[[0,n],[t*ok,n*(sk/W0)],[t,0]],c=new Float32Array(o*rk*3);let l=0;const u=(h,f,d)=>{c[l++]=h,c[l++]=f,c[l++]=d};for(let h=0;h<o;h++){const[f,d]=i[h],[p,g]=i[(h+1)%o],[m,_]=r[h],[S,x]=r[(h+1)%o];for(let M=0;M+1<a.length;M++){const[b,w]=a[M],[A,I]=a[M+1];u(f+m*b,d+_*b,w),u(p+m*b,g+_*b,w),u(p+m*A,g+_*A,I),u(f+m*b,d+_*b,w),u(p+m*A,g+_*A,I),u(f+m*A,d+_*A,I),b===0?u(p,g,w):(u(p+m*b,g+_*b,w),u(p+S*b,g+x*b,w),u(p+S*A,g+x*A,I),u(p+m*b,g+_*b,w)),u(p+m*A,g+_*A,I),u(p+S*A,g+x*A,I)}}return c}function uk(e,t){const n=new Uint8Array(e*e*4);for(let o=0;o<e;o++)for(let s=0;s<e;s++){const r=Math.hypot((s+.5)/e-.5,(o+.5)/e-.5)*2;n.set([255,255,255,Math.round(Math.max(0,Math.min(1,t(r)))*255)],(o*e+s)*4)}const i=new io(n,e,e);return i.needsUpdate=!0,i}const hk=rc+tn,Lx=.3,Fc=2,Dx=1,fk=2;function Rf(e){return{color:1976635,transparent:!0,opacity:Lx,depthWrite:!1,side:qt,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,stencilWrite:!0,stencilRef:e,stencilFuncMask:e,stencilWriteMask:e,stencilFunc:R1,stencilZPass:b1}}let ga=null;const dk=Lx*.5;let Us=null;function pk(){return ga||(ga=new Ve(Rf(Dx)),WM(ga)),ga}function Nx(){if(Us)return Us;const e=uk(32,t=>Math.min(1,Math.max(0,.5+(1-t)*4)));return e.magFilter=_e,e.minFilter=_e,e.needsUpdate=!0,Us=new Ve({...Rf(fk),map:e,alphaTest:dk}),WM(Us,!0),Us}function Cf(e,t){e&&(e.radius+=t*hk)}function Ox(e,t){if(e.length===0)return null;const n=new ae;n.setAttribute("position",new Ut(e,3));const i=t??new Float32Array(e.length/3);n.setAttribute("shadowH",new Ut(i,1)),n.computeBoundingSphere();let o=0;for(const r of i)o=Math.max(o,r);Cf(n.boundingSphere,o);const s=new Pt(n,pk());return s.renderOrder=Fc,s}function V0(e,t,n,i,o){const s=i*tn,r=t+Ae.x*s,a=n+Ae.y*s;e.pos.push(r,o(r,a)+ji,a),e.h.push(i)}function Ux(e,t,n,i,o){for(const s of[n,i])for(let r=1;r+1<t.length;r++)for(const a of[0,r,r+1])V0(e,t[a][0],t[a][1],s,o);for(let s=0;s<t.length;s++){const r=t[s],a=t[(s+1)%t.length];for(const[c,l]of[[r,n],[a,n],[a,i],[r,n],[a,i],[r,i]])V0(e,c[0],c[1],l,o)}}function If(e,t){const n={pos:[],h:[]};for(const i of e)i.polygon.length<3||Ux(n,i.polygon,Math.max(0,i.baseHeight??0),Math.max(0,i.height),t);return Ox(new Float32Array(n.pos),new Float32Array(n.h))}const mk=`attribute float shadowH;
attribute vec4 roofClip;
attribute vec2 roofAxis;
uniform vec2 uShadowDelta;
`,gk=`#include <begin_vertex>
transformed.xz += uShadowDelta * shadowH;
vec2 roofSide = vec2(-roofAxis.y, roofAxis.x);
vec2 roofD = transformed.xz - roofClip.xy;
vec2 roofUv = clamp(vec2(dot(roofD, roofAxis), dot(roofD, roofSide)), -roofClip.zw, roofClip.zw);
transformed.xz = roofClip.xy + roofUv.x * roofAxis + roofUv.y * roofSide;
`;let Yl=null;function _k(){if(Yl)return Yl;const e=new Ve({...Rf(Dx),color:0,opacity:HI});return ds(e,"rooftopShadowAttached","rooftopShadow",t=>{t.uniforms.uShadowDelta=zM().uShadowDelta,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
${mk}`).replace("#include <begin_vertex>",gk)}),VM(e),Yl=e,e}function Mk(e){const t={pos:[],h:[]},n=[],i=[];let o=0;for(const a of e){if(a.poly.length<3)continue;const c=t.h.length,l=a.z-ji;Ux(t,a.poly,0,a.h,()=>l);for(let u=c;u<t.h.length;u++)n.push(a.clip.cx,a.clip.cy,a.clip.hx,a.clip.hy),i.push(a.clip.ux,a.clip.uy);o=Math.max(o,a.h)}if(t.pos.length===0)return null;const s=new ae;s.setAttribute("position",new Ut(new Float32Array(t.pos),3)),s.setAttribute("shadowH",new Ut(new Float32Array(t.h),1)),s.setAttribute("roofClip",new Ut(new Float32Array(n),4)),s.setAttribute("roofAxis",new Ut(new Float32Array(i),2)),s.computeBoundingSphere(),Cf(s.boundingSphere,o);const r=new Pt(s,_k());return r.name="rooftopShadows",r.renderOrder=Fc,r}let X0=null;function xk(){return X0??=new Ve({color:16777215,vertexColors:!0,transparent:!0,depthWrite:!1,side:qt,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),X0}function Sk(e,t){const n=e.map(l=>lk(l.polygon)),i=n.reduce((l,u)=>l+u.length/3,0);if(i===0)return null;const o=new Float32Array(i*3),s=new Float32Array(i*4);let r=0;for(const l of n)for(let u=0;u<l.length;u+=3,r++)o[r*3]=l[u],o[r*3+1]=t(l[u],l[u+1])+ji,o[r*3+2]=l[u+1],s[r*4+3]=l[u+2];const a=new ae;a.setAttribute("position",new Ut(o,3)),a.setAttribute("color",new Ut(s,4)),a.computeBoundingSphere();const c=new Pt(a,xk());return c.renderOrder=Fc,c}function vk(e,t,n,i,o,s){if(e.rotation.order="YZX",!s)return e.position.set(t,i+ji,n),e.rotation.set(0,0,0),{slopeX:0,slopeY:0};const r=Math.max(.25,o*.5),a=s(t-r,n),c=s(t+r,n),l=s(t,n-r),u=s(t,n+r),h=(a+c+l+u)*.25,f=(c-a)/(r*2),d=(u-l)/(r*2),p=Math.atan2(c-a,r*2),g=-Math.atan2(u-l,r*2),m=Math.sin(p),_=Math.cos(p),S=Math.sin(g),x=Math.cos(g);let M=0;for(const b of[-1,-.5,0,.5,1])for(const w of[-1,-.5,0,.5,1]){const A=b*r*_+w*r*S*m,I=w*r*x,E=s(t+A,n+I),v=h+b*r*m-w*r*S*_;E-v>M&&(M=E-v)}return e.position.set(t,h+M+ji,n),e.rotation.set(g,0,p),{slopeX:f,slopeY:d}}function Fx(e,t){if(e.length===0)return null;const n=new Ci(1,1,4,4);n.rotateX(-Math.PI/2);const i=new oo(n,Nx(),e.length),o=new ge,s=new Float32Array(e.length),r=new Float32Array(e.length*2);let a=0;return e.forEach((c,l)=>{s[l]=c.casterHeight,a=Math.max(a,c.casterHeight);const u=c.casterHeight*tn,h=vk(o,c.x+Ae.x*u,c.y+Ae.y*u,c.z,c.size,t);r[l*2]=h.slopeX,r[l*2+1]=h.slopeY,o.scale.set(c.size,1,c.size),o.updateMatrix(),i.setMatrixAt(l,o.matrix)}),i.instanceMatrix.needsUpdate=!0,n.setAttribute("shadowH",new Ua(s,1)),n.setAttribute("shadowSlope",new Ua(r,2)),i.computeBoundingSphere(),Cf(i.boundingSphere,a),i.renderOrder=Fc,i}function yk(e,t,n,i=Number.POSITIVE_INFINITY,o){const s=Tf(e,i);return Fx(s.map(r=>({x:r.x,y:r.y,z:r.z,casterHeight:n*(r.scaleY??r.scale),size:t*r.scale*.9})),o)}const Ek=.35;function Tk(e,t){const n=Fx(e.map(i=>({x:i.x,y:i.y,z:i.z,casterHeight:i.height*(Zs+(1-Zs)*Ek),size:i.canopyRadius*2*.95})),t);return n&&(n.name="parkTreeShadow",n.userData.noOcclusion=!0),n}const dc=new xw;let $l=null,Kl=null,Fs=null;function pc(e){return e.magFilter=ze,e.minFilter=ze,e.colorSpace=Be,e}function wk(){return $l||($l=(async()=>{try{if(typeof fetch>"u")return{meta:null,tex:null};const e=await fetch("./assets/buildings/building_atlas_meta.json");if(!e.ok)return{meta:null,tex:null};const t=await e.json(),n=pc(dc.load("./assets/buildings/building_atlas.png"));return t.windowMask&&rO(pc(dc.load(`./assets/buildings/${t.windowMask}`))),{meta:t,tex:n}}catch{return{meta:null,tex:null}}})()),$l}function Ak(){return typeof Image>"u"?null:(Kl||(Kl=pc(dc.load("./assets/terrain/grass_shells.png"))),Kl)}function bk(){return typeof Image>"u"?null:(Fs||(Fs=pc(dc.load("./assets/terrain/plaza_pavement.png")),Fs.wrapS=wn,Fs.wrapT=wn),Fs)}function ro(e,t,n,i){const o=`${n},${i}`;let s=e.get(o);if(!s){const r=new Xi;t.add(r),s={cx:n,cy:i,centerX:(n+.5)*Sh,centerY:(i+.5)*Sh,group:r,grassGroup:null},e.set(o,s)}return s}function Bx(e,t){if(e.length===0)return[];const n=new Map;for(let o=0;o+8<e.length;o+=9){const s=re((e[o]+e[o+3]+e[o+6])/3),r=re((e[o+2]+e[o+5]+e[o+8])/3),a=`${s},${r}`;let c=n.get(a);c||(c={cx:s,cy:r,arr:[],h:[]},n.set(a,c));const l=o/3;c.h.push(t?.[l]??0,t?.[l+1]??0,t?.[l+2]??0),c.arr.push(e[o],e[o+1],e[o+2],e[o+3],e[o+4],e[o+5],e[o+6],e[o+7],e[o+8])}const i=[];for(const o of n.values())i.push({cx:o.cx,cy:o.cy,verts:new Float32Array(o.arr),heights:new Float32Array(o.h)});return i}function Rk(e,t,n,i){const o=new Oe({vertexColors:!0,side:qt,polygonOffset:!0,polygonOffsetFactor:2,polygonOffsetUnits:2});for(let s=0;s<t.length;s++){const r=t[s];if(r.length===0)continue;const a=s%n,c=Math.floor(s/n),l=new ae;l.setAttribute("position",new Ut(r,3));const u=new Float32Array(r.length);for(let f=0;f<r.length;f+=3){const d=Math.max(0,Math.min(1,(r[f+1]+5)/25));u[f]=.14+d*.28,u[f+1]=.22+d*.32,u[f+2]=.25+d*.18}l.setAttribute("color",new Ut(u,3)),l.computeVertexNormals();const h=new Pt(l,o);h.name="terrainMesh",h.userData.noOcclusion=!0,ro(i,e,a,c).group.add(h)}}function xn(e,t,n,i,o,s,r){if(t.length!==0)for(const a of Bx(t)){const c=new ae;c.setAttribute("position",new Ut(a.verts,3)),c.computeVertexNormals();const l=new Pt(c,n);s&&(l.name=s),o&&(l.userData[o]=!0),r&&(l.userData[r]=!0),ro(i,e,a.cx,a.cy).group.add(l)}}function Y0(e,t,n){const i=[],o=[];for(let s=0;s+8<e.length;s+=9){const r=(e[s]+e[s+3]+e[s+6])/3,a=(e[s+1]+e[s+4]+e[s+7])/3,c=(e[s+2]+e[s+5]+e[s+8])/3,l=a-t(r,c)>=n?o:i;for(let u=0;u<9;u++)l.push(e[s+u])}return{ground:new Float32Array(i),elevated:new Float32Array(o)}}function $0(e,t,n,i,o){for(const s of lB(t,n)){const r=new ae;r.setAttribute("position",new Ut(s.verts,3)),r.setAttribute("color",new Ut(s.colors,3)),r.computeVertexNormals();const a=new Pt(r,i);a.name="roadTint",a.userData.noOcclusion=!0,ro(o,e,s.cx,s.cy).group.add(a)}}function Ck(e,t,n,i,o){const s=uB(i.detail),r=aB(t,i);if(o){const a=Y0(t.roadVertices,o,gr),c=Y0(t.sidewalkVertices,o,gr);xn(e,a.ground,s.road,n,"noOcclusion","roadSurface","noSeeThrough"),xn(e,a.elevated,s.road,n,void 0,"roadSurface"),xn(e,c.ground,s.sidewalk,n,"noOcclusion","sidewalkSurface","noSeeThrough"),xn(e,c.elevated,s.sidewalk,n,void 0,"sidewalkSurface")}else xn(e,t.roadVertices,s.road,n,void 0,"roadSurface"),xn(e,t.sidewalkVertices,s.sidewalk,n,void 0,"sidewalkSurface");$0(e,r.tintVertices,r.tintColors,s.tint,n),xn(e,t.lineVertices,QM(),n,"noOcclusion"),xn(e,r.decalVertices,jM(),n,"noOcclusion"),$0(e,t.viaductStructureVertices,r5(t.viaductStructureVertices,xx(t.viaductDecks??[])),new Oe({color:9741240,vertexColors:!0,side:qt}),n),t.railSleeperVertices&&t.railSleeperVertices.length>0&&xn(e,t.railSleeperVertices,new Oe({color:6045747,side:qt}),n),t.viaductPillarCapVertices&&t.viaductPillarCapVertices.length>0&&xn(e,t.viaductPillarCapVertices,new Oe({color:9741240,side:qt}),n,"noSeeThrough"),t.railTrackVertices&&t.railTrackVertices.length>0&&xn(e,t.railTrackVertices,new Oe({color:13751771,side:qt}),n,"noOcclusion")}const gr=2;function Ik(e,t,n,i){for(const o of[t.roadVertices,t.sidewalkVertices]){const s=[],r=aM(o,n,gr,s);for(const a of Bx(r,s)){const c=Ox(a.verts,a.heights);c&&(c.userData.elevatedShadow=!0,c.userData.noOcclusion=!0,ro(i,e,a.cx,a.cy).group.add(c))}}Pk(e,t,n,i)}function Pk(e,t,n,i){const o=new Map;for(const s of Ef(t.viaductPillars??[])){const r=re(s.polygon[0][0]),a=re(s.polygon[0][1]),c=`${r},${a}`;let l=o.get(c);l||(l={cx:r,cy:a,casters:[]},o.set(c,l)),l.casters.push(s)}for(const s of o.values()){const r=If(s.casters,n);r&&(r.name="viaductPillarShadow",r.userData.elevatedShadow=!0,r.userData.noOcclusion=!0,ro(i,e,s.cx,s.cy).group.add(r))}}function Lk(e,t){const n=e.proceduralEnv.buildings.flatMap(Sr).map(i=>vm(i.polygon,i.height,i.baseHeight));for(const i of Ef(e.viaductPillars??[]))n.push(vm(i.polygon,i.height,i.baseHeight));for(const i of[e.roadVertices,e.sidewalkVertices]){const o=aM(i,t,gr);for(let s=0;s+8<o.length;s+=9)n.push([[o[s],o[s+2]],[o[s+3],o[s+5]],[o[s+6],o[s+8]]])}return IP(n)}function Dk(e,t){const n=e.proceduralEnv.buildings.flatMap(Sr);n.push(...Ef(e.viaductPillars??[]));for(const i of[e.roadVertices,e.sidewalkVertices])n.push(...FF(i,t,gr));return UF(n,sN())}function Nk(e){return dx(e)}const Sh=200,Ok=40,Uk=10,Fk=380,Bk=150,_a=100,kk=105,Hk=75;function sn(e,t,n){const i=`${t},${n}`;let o=e.get(i);return o||(o={cx:t,cy:n,buildings:[],parkPads:[],plazaPads:[],waterShoreCurves:[],dualWaterCells:[],grassClumps:[],parkTrees:[],retainingWalls:[],awnings:[],entrances:[],flags:[],tactile:[],streetLights:[]},e.set(i,o)),o}function re(e){return Math.max(0,Math.floor(e/Sh))}function zk(e,t,n=[],i=[]){const o=new Map;for(const s of e.buildings)sn(o,s.cx,s.cy).buildings.push(s);for(const s of e.parkPads)sn(o,re(s.x),re(s.y)).parkPads.push(s);for(const s of e.plazaPads)sn(o,re(s.x),re(s.y)).plazaPads.push(s);for(const s of e.waterShoreCurves)sn(o,re(s.x0),re(s.y0)).waterShoreCurves.push(s);for(const s of e.dualWaterCells)sn(o,re(s.cx),re(s.cy)).dualWaterCells.push(s);for(const s of e.grassClumps)sn(o,re(s.x),re(s.y)).grassClumps.push(s);for(const s of e.parkTrees??[])sn(o,re(s.x),re(s.y)).parkTrees.push(s);for(const s of e.retainingWalls)sn(o,re(s.x0),re(s.y0)).retainingWalls.push(s);return Gk(o,t,n,i),o}function Gk(e,t,n,i){t?.awnings.forEach((o,s)=>{const r=sn(e,re(o.x),re(o.y));r.awnings.push(o);const a=t.entrances[s];a&&r.entrances.push(a)});for(const o of t?.flags??[])sn(e,re(o.x),re(o.y)).flags.push(o);for(const o of n)sn(e,re(o.x),re(o.y)).tactile.push(o);for(const o of i)sn(e,re(o.x),re(o.y)).streetLights.push(o)}const K0=1.4,q0=.65;function De(e){return e&&(e.userData.noOcclusion=!0),e}function Wk(e,t){const n=Tf(e,I5);if(n.length===0)return null;const i=new Map;for(const r of n){const a=Math.floor(r.x/_a),c=Math.floor(r.y/_a),l=`${a},${c}`;let u=i.get(l);u||(u=[],i.set(l,u)),u.push(r)}const o=new Xi;o.userData.noOcclusion=!0,o.userData.gpuWindUniform=t.windUniform;const s=[];for(const[r,a]of i.entries()){const[c,l]=r.split(","),u=(Number(c)+.5)*_a,h=(Number(l)+.5)*_a,f=De(F5(a,t.grassTex,{sliceCount:C5,widthMeters:K0,heightMeters:q0,shadowField:t.shadowField},t.windUniform)),d=De(yk(a,K0,q0,Number.POSITIVE_INFINITY,t.groundAt));f&&o.add(f),d&&o.add(d),s.push({centerX:u,centerY:h,grass:f,shadow:d})}return{grassGroup:o,subCells:s}}function Vk(e,t){return t.parkTrees?[Tk(e,t.groundAt),q5(e,t.windUniform,t.shadowField)]:[]}function Xk(e,t){const n=[...e];for(const i of t.awnings)n.push(xF(i));for(const i of t.flags)n.push(...OB(i));for(const i of t.streetLights)n.push(...NN(i));return n}function Yk(e,t,n){const{meta:i,tex:o,plazaTex:s,windUniform:r,groundAt:a}=t,c=n.group,l=y5(e.buildings,i,o,t.rooftop?UU(e.buildings,t.rooftop.biomeAt,t.rooftop.triangleBudget,t.rooftop.parapets):void 0),u=[h5(e.buildings,i,o,{roofFinish:!!t.rooftop}),p5(e.buildings),l,De(T5(e.parkPads,t.surface)),De(w5(e.plazaPads,s,t.surface)),De(R5(e.waterShoreCurves))],h=nk(e.dualWaterCells,i,o,r);u.push(De(h.bedMesh),De(h.waterMesh),h.wallMesh,wx(e.retainingWalls,i,o)),u.push(...$k(e,t,l)),t.glassGlare&&u.push(SN(e.buildings,a)),u.push(...Vk(e.parkTrees,t)),u.push(De(IB(e.awnings,e.flags,e.tactile,e.entrances,e.streetLights))),u.push(De(NB(e.flags,r)));const f=Wk(e.grassClumps,t);f?(u.push(f.grassGroup),n.grassGroup=f.grassGroup,n.grassSubCells=f.subCells):(n.grassGroup=null,n.grassSubCells=void 0);for(const d of u)d&&c.add(d);return n}function $k(e,t,n){const{groundAt:i}=t,o=[],s=e.buildings.flatMap(Sr);if(t.footprintAo){const a=De(Sk(s,i));a&&(a.name="footprintAo"),o.push(a)}o.push(De(If(Xk(s,e),i)));const r=n?.userData.rooftopShadows;return r&&o.push(De(Mk(r))),o}const Kk=12;async function Ys(e){performance.now()-e.sliceStart<Kk||(await new Promise(t=>setTimeout(t,0)),e.sliceStart=performance.now())}async function qk(e,t,n,i,o,s,r={}){const{surface:a}=r,{meta:c,tex:l}=await wk(),u={value:0},h={meta:c,tex:l,plazaTex:bk(),grassTex:Ak(),windUniform:u,groundAt:n,shadowField:i,surface:a,footprintAo:r.footprintAo??!1,rooftop:r.rooftop,glassGlare:r.glassGlare??!1,parkTrees:r.parkTrees??!1},f=zk(t,r.streetDressing,r.tactile,r.streetLights);for(const d of f.values()){const p=ro(o,e,d.cx,d.cy);Yk(d,h,p),await Ys(s)}e.userData.gpuWindUniform=u}function Zk(e,t,n){for(let i=0;i<e.length;i++){const o=e[i],s=Math.max(Math.abs(o.centerX-t),Math.abs(o.centerY-n));o.grass&&(o.grass.visible=s<=kk),o.shadow&&(o.shadow.visible=s<=Hk)}}function Zz(e,t,n,i){const o=e.userData.gpuWindUniform;o&&(o.value=i),BU(e,i);const s=e.userData.worldBorderTexture;s&&(s.offset.x=i*.15%1,s.offset.y=-(i*.1)%1);const r=e.userData.v3ChunkEntries;if(r)for(const a of r){const c=Math.max(Math.abs(a.centerX-t),Math.abs(a.centerY-n));if(a.group.visible=c<=Fk,!a.grassGroup)continue;const l=c<=Bk;a.grassGroup.visible=l,l&&a.grassSubCells&&Zk(a.grassSubCells,t,n)}}function Jk(e,t){const n=new Ri(1.5,1.5,1.5),i=new Ve({color:2278750});for(const o of t){const s=new Pt(n,i);s.position.set(o.x,o.z+1,o.y),e.add(s)}}function Qk(e,t){const n=`${re(t.x)},${re(t.y)}`,i=e.get(n);i?i.push(t):e.set(n,[t])}function jk(e,t,n,i){const o=jF(t.nodes,t.edges,n);if(o.length===0)return;const s=new Map;for(const a of o)Qk(s,a);for(const[a,c]of s){const[l,u]=a.split(",").map(Number),h=ro(i,e,l,u).group,f=De(If(c.flatMap(HB),n));f&&h.add(f);const d=De(kB(c));d&&h.add(d)}const r=new YB(o);r.update(0),e.add(De(r.mesh)),e.add(De(r.glowMesh)),e.userData.trafficSignalLights=r}function tH(e,t,n,i,o,s){if(o.rooftop?.aviationLights&&FU(e,n,o.rooftop.equipment?uh(t):null),!o.nightLights)return;const r=o.rooftop?.equipment?uh(t):null,a=px(t);eO(e,t,n,i,r,{streetLights:s,windowSpill:!0,shopFront:{awnings:a.awnings,entrances:a.entrances,underAwnings:o.streetDressing===!0}})}function eH(e,t,n,i){const o=e.terrainCells.length>0;return{surface:o?We(e):void 0,footprintAo:t.footprintAo,rooftop:t.rooftop?.equipment?{biomeAt:uh(e),triangleBudget:t.rooftop.triangleBudget,parapets:t.rooftop.parapets}:void 0,glassGlare:t.glassGlare,parkTrees:t.parkTrees,streetDressing:t.streetDressing&&o?px(e):void 0,tactile:o?qF(e,Oc(e),n):void 0,streetLights:i}}function nH(e,t,n){const i=sx(e,Ok,Uk),o=Gh(e),s=VU(t,i,n,o);return e.terrainCells.length>0&&s.push(...ZU(t,Oc(e),n,o)),s}async function Jz(e,t,n={}){for(;e.children.length>0;)e.remove(e.children[0]);const i={sliceStart:performance.now()},o=new Map,s=KL(t);await Ys(i),Rk(e,s.terrainVertices,t.spec.chunksX,o),await Ys(i);const r=Nk(t);Ck(e,s,o,n.roadSurface??{},r),await Ys(i);const a=n.streetLights&&t.terrainCells.length>0?DN(t,r):[];Ik(e,s,r,o);const c=Lk(s,r);e.userData.shadowField=Dk(s,r),e.userData.underDeckField=xx(s.viaductDecks),await Ys(i),await qk(e,s.proceduralEnv,r,c,o,i,eH(t,n,r,a)),tH(e,t,s.proceduralEnv.buildings,r,n,a),n.crowRoosts&&(e.userData.crowRoostCandidates=nH(t,s.proceduralEnv.buildings,r),t.terrainCells.length>0&&(e.userData.crowPerchAt=XU(r,Oc(t)))),n.includePickupMarkers&&Jk(e,s.pickupMarkers),jk(e,t,r,o),oH(e,t),e.userData.v3ChunkEntries=Array.from(o.values())}function iH(){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=64,e.height=64;const t=e.getContext("2d");if(!t)return null;t.clearRect(0,0,64,64),t.fillStyle="rgba(56, 189, 248, 0.18)",t.fillRect(0,0,64,64),t.strokeStyle="rgba(125, 211, 252, 0.78)",t.lineWidth=10;for(let i=-64;i<=128;i+=32)t.beginPath(),t.moveTo(i,0),t.lineTo(i+64,64),t.stroke();const n=new mw(e);return n.wrapS=wn,n.wrapT=wn,n}function oH(e,t){const n=Gh(t);if(!n.hasBorder)return;const i=n.maxX-n.minX,o=n.maxY-n.minY,s=(n.minX+n.maxX)*.5,r=(n.minY+n.maxY)*.5,a=36,c=14,l=iH();l&&(l.repeat.set(Math.max(4,Math.round(Math.max(i,o)/8)),4),e.userData.worldBorderTexture=l);const u=new Ve({color:3718648,map:l,transparent:!0,opacity:.48,side:qt,depthWrite:!1}),h=[{w:i,x:s,y:n.minY,rotY:0},{w:i,x:s,y:n.maxY,rotY:0},{w:o,x:n.minX,y:r,rotY:Math.PI/2},{w:o,x:n.maxX,y:r,rotY:Math.PI/2}];for(const f of h){const d=new Ci(f.w,a),p=new Pt(d,u);p.position.set(f.x,c,f.y),p.rotation.y=f.rotY,p.userData.noOcclusion=!0,e.add(p)}}function Ma(e,t,n){let i=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967296}function vh(e){return e*e*(3-2*e)}function Z0(e,t,n,i,o){const s=i/n,r=Math.floor(e/n),a=Math.floor(t/n),c=vh(e/n-r),l=vh(t/n-a),u=(r+1)%s,h=(a+1)%s,f=Ma(r%s,a%s,o),d=Ma(u,a%s,o),p=Ma(r%s,h,o),g=Ma(u,h,o);return(f+(d-f)*c)*(1-l)+(p+(g-p)*c)*l}const Ei=256,Ko=640,sH={x:2.4,y:-1.8},Pf=.25,kx=.52,Hx=.62,Lf=.65,Df=.35,rH=48,J0=.5,Q0=.35,aH=.9,cH=.63,lH=.38,uH=.62,hH=16,fH=8;let ql=null;function zx(){if(ql)return ql;const e=Ei,t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let i=0;i<e;i++){const o=(n*e+i)*4;t[o]=Math.round(Z0(i,n,hH,Ei,11)*255),t[o+1]=Math.round(Z0(i,n,fH,Ei,29)*255),t[o+3]=255}return ql=t,t}function xa(e,t,n){const i=Ei,o=(t%i+i)%i,r=((n%i+i)%i*i+o)*4;return(e[r]*Lf+e[r+1]*Df)/255}function dH(e,t){const n=zx(),i=e*Ei-.5,o=t*Ei-.5,s=Math.floor(i),r=Math.floor(o),a=i-s,c=o-r,l=xa(n,s,r),u=xa(n,s+1,r),h=xa(n,s,r+1),f=xa(n,s+1,r+1);return(l+(u-l)*a)*(1-c)+(h+(f-h)*a)*c}function pH(e,t,n){return vh(Math.min(1,Math.max(0,(n-e)/(t-e))))}function mc(e,t){return(sH[t]*e%Ko+Ko)%Ko}function mH(e,t,n){const i=dH((e-mc(n,"x"))/Ko,(t-mc(n,"y"))/Ko);return pH(kx,Hx,i)}function Qz(e,t,n,i){return i<=0?1:1-Pf*i*mH(e,t,n)}function j0(e,t){return t==="x"?Q0*Math.sin(e*aH):Q0*Math.cos(e*cH)}let Zl=null,tg=null;function gH(){if(Zl)return Zl;const e=new io(zx(),Ei,Ei,Ne);return e.wrapS=wn,e.wrapT=wn,e.magFilter=_e,e.minFilter=_e,e.generateMipmaps=!1,e.colorSpace=Kn,e.needsUpdate=!0,Zl=e,e}function jz(){return tg??={uWlNoise:{value:gH()},uCloudOffset:{value:new yt},uCloudDepth:{value:Pf},uDappleSway:{value:new yt}},tg}function t4(e,t,n){e.uCloudOffset.value.set(mc(t,"x"),mc(t,"y")),e.uCloudDepth.value=Pf*n,e.uDappleSway.value.set(j0(t,"x"),j0(t,"y"))}function rn(e){return Number.isInteger(e)?`${e}.0`:`${e}`}const qo="#include <common>",gc="#include <project_vertex>";function Gx(e,t){const n=`varying vec2 ${t};
`,i=`${gc}
vec4 ${t}World = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
${t}World = instanceMatrix * ${t}World;
#endif
${t} = (modelMatrix * ${t}World).xz;
`;return(e.includes(qo)?e.replace(qo,`${qo}
${n}`):n+e).replace(gc,i)}function Wx(e,t){return e.includes(qo)?e.replace(qo,`${qo}
${t}`):t+e}const _H=`uniform sampler2D uWlNoise;
uniform vec2 uCloudOffset;
uniform float uCloudDepth;
varying vec2 vCloudXZ;
`,MH=`#include <lights_fragment_end>
{
  vec4 cloudTex = texture2D(uWlNoise, (vCloudXZ - uCloudOffset) / ${rn(Ko)});
  float cloudN = cloudTex.r * ${rn(Lf)} + cloudTex.g * ${rn(Df)};
  reflectedLight.directDiffuse *= 1.0 - uCloudDepth * smoothstep(${rn(kx)}, ${rn(Hx)}, cloudN);
}
`,xH=`uniform sampler2D uWlNoise;
uniform vec2 uDappleSway;
varying vec2 vDappleXZ;
`,SH=`{
  vec4 dappleTex = texture2D(uWlNoise, (vDappleXZ + uDappleSway) / ${rn(rH)});
  float dappleN = dappleTex.r * ${rn(Lf)} + dappleTex.g * ${rn(Df)};
  diffuseColor.a *= ${rn(J0)} + ${rn(1-J0)} * smoothstep(${rn(lH)}, ${rn(uH)}, dappleN);
}
#include <opaque_fragment>
`;function vH(e){const t=e;return!!(t.isMeshLambertMaterial||t.isMeshPhongMaterial||t.isMeshStandardMaterial)}function yH(e,t){vH(e)&&ds(e,"cloudShadowAttached","cloud-shadow",n=>{!n.fragmentShader.includes("#include <lights_fragment_end>")||!n.vertexShader.includes(gc)||(Object.assign(n.uniforms,{uWlNoise:t.uWlNoise,uCloudOffset:t.uCloudOffset,uCloudDepth:t.uCloudDepth}),n.vertexShader=Gx(n.vertexShader,"vCloudXZ"),n.fragmentShader=Wx(n.fragmentShader,_H).replace("#include <lights_fragment_end>",MH))})}function EH(e,t){ds(e,"dappledLightAttached","dappled-light",n=>{!n.fragmentShader.includes("#include <opaque_fragment>")||!n.vertexShader.includes(gc)||(Object.assign(n.uniforms,{uWlNoise:t.uWlNoise,uDappleSway:t.uDappleSway}),n.vertexShader=Gx(n.vertexShader,"vDappleXZ"),n.fragmentShader=Wx(n.fragmentShader,xH).replace("#include <opaque_fragment>",SH))})}function e4(e,t,n){n.cloudShadows&&e.traverse(i=>{const o=i;if(!o.isMesh)return;const s=Array.isArray(o.material)?o.material:[o.material];for(const r of s)yH(r,t)}),n.dappledLight&&EH(Nx(),t)}const Vx=[{value:"classic",label:"標準（ゲーム本体・真上）"},{value:"aerial",label:"航空写真（ゲーム本体・斜め15°）"},{value:"free-classic",label:"自由俯瞰・標準角度（真上・ズーム可）"},{value:"free-aerial",label:"自由俯瞰・航空写真角度（斜め15°・ズーム可）"},{value:"free",label:"自由俯瞰・従来（斜め約33°・ズーム可）"}],TH=[{value:"walk",label:"徒歩"},{value:"vehicle",label:"乗車"},{value:"vmax",label:"乗車・最高速"}],wH=Math.max(...Object.values(cU).map(e=>e.maxSpeed));function n4(e){return TH.some(t=>t.value===e)?e:"walk"}const eg=.65,AH=75*Math.PI/180,ng=45,bH=3e3,RH=160,CH=40,IH=800,PH=240,LH=30,DH=400,NH=10;function i4(e){return Vx.some(t=>t.value===e)?e:"free"}function ki(e){return e==="classic"||e==="aerial"}function ig(e){return e==="free-classic"?"classic":e==="free-aerial"?"aerial":null}class o4{mode;gameCtrl;freeCamera;centerX=0;centerY=0;freeHeight;freeYawRad=0;freeTiltRad=Math.atan(eg);minFreeHeight;maxFreeHeight;pose;constructor(t,n="free",i={}){this.mode=n,this.freeHeight=i.freeHeight??RH,this.minFreeHeight=i.minFreeHeight??CH,this.maxFreeHeight=i.maxFreeHeight??IH,this.pose=i.pose??"walk",this.gameCtrl=new uU(t,ki(n)?n:"aerial"),this.freeCamera=new $e(ng,t,1,bH),this.freeCamera.up.set(0,0,-1),this.applyFreeFov()}getPose(){return this.pose}getMode(){return this.mode}setMode(t){this.mode=t,ki(t)?(this.gameCtrl.setMode(t),this.gameCtrl.snapTo(this.centerX,this.centerY)):this.applyFreeFov()}getCamera(){return ki(this.mode)?this.gameCtrl.camera:this.freeCamera}getCenter(){return{x:this.centerX,y:this.centerY}}setCenter(t,n){this.centerX=t,this.centerY=n}focusOn(t,n){this.setCenter(t,n),this.gameCtrl.snapTo(t,n)}getHeight(){return ki(this.mode)?this.gameCtrl.getHeight():this.freeHeight}orbitFree(t,n){this.mode==="free"&&(this.freeYawRad+=t,this.freeTiltRad=Math.max(0,Math.min(AH,this.freeTiltRad+n)))}resetFreeOrbit(){this.freeYawRad=0,this.freeTiltRad=Math.atan(eg)}getFreeOrbit(){return{yawRad:this.freeYawRad,tiltRad:this.freeTiltRad}}getDragScale(){return this.getHeight()/DH}getDragDeltaWorld(t,n){const i=this.getDragScale(),o=this.mode==="free"?this.freeYawRad:0,s=Math.cos(o),r=Math.sin(o);return{dx:(-t*s-n*r)*i,dy:(t*r-n*s)*i}}zoom(t){if(ki(this.mode)||t===0)return;const n=this.freeHeight*(t>0?1.12:.89);this.freeHeight=Math.max(this.minFreeHeight,Math.min(this.maxFreeHeight,n))}resize(t,n){this.gameCtrl.resize(t,n),this.freeCamera.aspect=this.gameCtrl.camera.aspect,this.freeCamera.updateProjectionMatrix()}update(t,n,i){const o=ki(this.mode)?LH:PH,s=n*o,r=i*o;if(this.centerX+=s*t,this.centerY+=r*t,ki(this.mode)){const f=s===0&&r===0&&this.pose==="vmax";this.gameCtrl.update(this.centerX,this.centerY,s,f?-wH:r,this.pose!=="walk",t);return}const a=ig(this.mode);if(a){const{position:f,lookAt:d}=nx(a,this.centerX,this.centerY,this.freeHeight);this.freeCamera.up.set(0,0,-1),this.freeCamera.position.set(f.x,f.y,f.z),this.freeCamera.lookAt(d.x,d.y,d.z);return}const c=this.freeHeight*Math.cos(this.freeTiltRad),l=this.freeHeight*Math.sin(this.freeTiltRad),u=Math.sin(this.freeYawRad),h=Math.cos(this.freeYawRad);this.freeCamera.up.set(-u,0,-h),this.freeCamera.position.set(this.centerX+u*l,c,this.centerY+h*l),this.freeCamera.lookAt(this.centerX,0,this.centerY)}settle(){this.update(NH,0,0)}applyFreeFov(){this.freeCamera.fov=ig(this.mode)?ah:ng,this.freeCamera.updateProjectionMatrix()}}function s4(e,t,n,i={}){const o=document.createElement("label");o.style.cssText=`position:${i.position??"fixed"};top:12px;right:12px;z-index:21;background:rgba(15,23,42,0.88);color:#f8fafc;padding:8px 12px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;display:flex;gap:8px;align-items:center;`,o.textContent="カメラモード";const s=document.createElement("select");s.id=i.id??"preview-camera-mode";for(const r of Vx){const a=document.createElement("option");a.value=r.value,a.textContent=r.label,s.appendChild(a)}return s.value=t.getMode(),s.addEventListener("change",()=>{const r=s.value;t.setMode(r),n?.(r),s.blur()}),o.appendChild(s),e.appendChild(o),s}const OH={pickup_weapon:{label:"武器アイテム",color:"#ef4444"},pickup_health:{label:"回復アイテム",color:"#22c55e"},pickup_armor:{label:"アーマー",color:"#38bdf8"},pickup_powerup:{label:"特殊パワーアップ",color:"#a855f7"},lamp:{label:"街灯",color:"#facc15"},vending:{label:"自販機",color:"#0ea5e9"},paint_shop:{label:"塗装修理ショップ",color:"#eab308"},crusher:{label:"カークラッシャー",color:"#dc2626"}},Wo="drafts",og="current_project";function yh(e,t){return new Promise((n,i)=>{e.onsuccess=()=>{n(e.result)},e.onerror=()=>{i(e.error??new Error(t))}})}function sg(e){if(typeof indexedDB>"u")throw new Error("IndexedDB is not available in this environment");const t=indexedDB.open(e,1);return t.onupgradeneeded=()=>{const n=t.result;n.objectStoreNames.contains(Wo)||n.createObjectStore(Wo)},yh(t,"Failed to open IndexedDB")}function Jl(e,t,n){return t>=e.minX&&t<=e.maxX&&n>=e.minY&&n<=e.maxY}class r4{project;undoStack=[];redoStack=[];dragSnapshot=null;constructor(t){this.project=structuredClone(t)}getProject(){return this.project}beginDragTransaction(){this.dragSnapshot=structuredClone(this.project)}applyTransient(t){this.project=t(this.project)}commitDragTransaction(){if(!this.dragSnapshot)return!1;const t=this.dragSnapshot,n=structuredClone(this.project);return this.dragSnapshot=null,JSON.stringify(t)===JSON.stringify(n)?!1:(this.undoStack.push({execute:()=>structuredClone(n),undo:()=>structuredClone(t)}),this.redoStack.length=0,!0)}isInDragTransaction(){return this.dragSnapshot!==null}applyCommand(t){this.project=t.execute(this.project),this.undoStack.push(t),this.redoStack.length=0}undo(){const t=this.undoStack.pop();return t?(this.project=t.undo(this.project),this.redoStack.push(t),!0):!1}redo(){const t=this.redoStack.pop();return t?(this.project=t.execute(this.project),this.undoStack.push(t),!0):!1}buildSimple3DPreview(t,n){const i=this.buildPreviewChunks(t,n),o={minX:(t-1)*pe,maxX:(t+2)*pe,minY:(n-1)*pe,maxY:(n+2)*pe},s=[...this.buildObjectBoxes(o)];return{chunks:i,boxes:s,roadRibbons:this.buildRoadRibbons(o)}}groundZ(t,n){return this.project.terrainCells.length>0?We(this.project).evaluate(t,n).z:0}buildPreviewChunks(t,n){const i=[],{chunksX:o,chunksY:s}=this.project.spec;for(let r=Math.max(0,n-1);r<=Math.min(s-1,n+1);r++)for(let a=Math.max(0,t-1);a<=Math.min(o-1,t+1);a++)i.push({cx:a,cy:r,terrainVertices:h_(this.project,a,r,this.project.terrainCells.length>0?We(this.project):void 0)});return i}buildRoadRibbons(t){const n=new Map(this.project.nodes.map(o=>[o.id,o])),i=[];for(const o of this.project.edges){const s=n.get(o.from),r=n.get(o.to);if(!s||!r||!(Jl(t,s.x,s.y)||Jl(t,r.x,r.y)))continue;const a=vc(o,s,r),c=a.map(([l,u],h)=>{const f=a.length>1?h/(a.length-1):0;return[l,u,Math.max(s.z+(r.z-s.z)*f,this.groundZ(l,u))]});i.push({points:c,width:Ge[o.roadProfile]})}return i}buildObjectBoxes(t){return uM(this.project).filter(n=>Jl(t,n.x,n.y)).map(n=>{const i=n.heightMode==="manual"?n.z:this.groundZ(n.x,n.y),o=n.kind==="paint_shop"||n.kind==="crusher";return{x:n.x,y:n.y,z:i,w:o?8:1.6,h:o?5:2.4,d:o?8:1.6,color:OH[n.kind].color,kind:n.kind.startsWith("pickup")?"pickup":"prop"}})}exportJson(){return JSON.stringify(this.project,null,2)}exportPrecompiledJson(){return JSON.stringify(OC(this.project),null,2)}static importJson(t){const n=JSON.parse(t);if(typeof n.version!="string"||!n.spec||typeof n.spec.chunksX!="number"||typeof n.spec.chunksY!="number"||typeof n.spec.seed!="number"||!Array.isArray(n.nodes)||!Array.isArray(n.edges))throw new Error("Invalid MapProject JSON format");return n}async saveDraftToIndexedDb(t="map-editor-drafts"){const n=await sg(t);try{const i=n.transaction(Wo,"readwrite").objectStore(Wo);await yh(i.put(structuredClone(this.project),og),"Failed to save draft")}finally{n.close()}}static async loadDraftFromIndexedDb(t="map-editor-drafts"){const n=await sg(t);try{const i=n.transaction(Wo,"readonly").objectStore(Wo);return await yh(i.get(og),"Failed to load draft")??null}finally{n.close()}}broadcastPreview(t,n,i){if(typeof BroadcastChannel>"u")throw new Error("BroadcastChannel is not available in this environment");const o=new BroadcastChannel(t);try{o.postMessage({type:"MAP_PREVIEW_UPDATE",project:this.project,focusCx:n,focusCy:i})}finally{o.close()}}}export{uz as $,jz as A,Uz as B,pe as C,Bz as D,kz as E,t4 as F,Xi as G,Kz as H,qH as I,sz as J,oz as K,az as L,r4 as M,cU as N,OH as O,we as P,L as Q,GH as R,Ng as S,me as T,Re as U,yt as V,BH as W,ze as X,Be as Y,wn as Z,ge as _,ie as a,Bg as a$,sc as a0,vt as a1,_f as a2,Oe as a3,Pt as a4,Ci as a5,TM as a6,oo as a7,ae as a8,Yt as a9,Lz as aA,Dz as aB,Ma as aC,Z0 as aD,TP as aE,ex as aF,Vo as aG,fz as aH,bn as aI,zH as aJ,Ut as aK,yw as aL,FH as aM,dw as aN,HH as aO,Bh as aP,jl as aQ,i1 as aR,Gi as aS,Jx as aT,Ug as aU,Yd as aV,qz as aW,js as aX,zz as aY,Xz as aZ,hz as a_,qt as aa,Ri as ab,Ve as ac,gf as ad,pf as ae,mf as af,df as ag,tn as ah,Ae as ai,E_ as aj,Ua as ak,io as al,Ne as am,_e as an,sN as ao,PB as ap,Tn as aq,Zt as ar,to as as,UH as at,JU as au,Zo as av,$M as aw,Iz as ax,kh as ay,Pz as az,y_ as b,JH as b$,Fg as b0,s_ as b1,wc as b2,je as b3,jw as b4,Dn as b5,Vz as b6,Wz as b7,$P as b8,qP as b9,Tz as bA,wz as bB,Az as bC,Mz as bD,xz as bE,yz as bF,Sz as bG,vz as bH,dx as bI,Hi as bJ,Nz as bK,OD as bL,v3 as bM,y3 as bN,BM as bO,fi as bP,ez as bQ,pz as bR,Qz as bS,gz as bT,rN as bU,dO as bV,Fz as bW,Yz as bX,rz as bY,mz as bZ,DD as b_,Hz as ba,Gz as bb,_M as bc,Ws as bd,px as be,Oc as bf,PF as bg,tz as bh,Gh as bi,Cz as bj,bz as bk,Rz as bl,kH as bm,hw as bn,m3 as bo,g3 as bp,_3 as bq,ne as br,pk as bs,cz as bt,uk as bu,QH as bv,lz as bw,Vi as bx,mw as by,Ez as bz,Pn as c,uU as c0,Zz as c1,CD as c2,Sw as c3,Tw as c4,nz as c5,iz as c6,n4 as c7,i4 as c8,TH as c9,Vx as ca,jH as d,uM as e,_z as f,We as g,VH as h,Fb as i,Zh as j,Aw as k,o4 as l,lt as m,rs as n,YH as o,$H as p,dz as q,XH as r,WH as s,$z as t,Oz as u,s4 as v,KH as w,Jz as x,ZH as y,e4 as z};
