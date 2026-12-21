(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))i(o);new MutationObserver(o=>{for(const s of o)if(s.type==="childList")for(const r of s.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&i(r)}).observe(document,{childList:!0,subtree:!0});function n(o){const s={};return o.integrity&&(s.integrity=o.integrity),o.referrerPolicy&&(s.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?s.credentials="include":o.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function i(o){if(o.ep)return;o.ep=!0;const s=n(o);fetch(o.href,s)}})();/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const Yd="170",dE=0,S0=1,pE=2,yx=1,mE=2,xi=3,ro=0,nn=1,Vt=2,no=0,Ns=1,Vs=2,E0=3,w0=4,gE=5,Co=100,_E=101,xE=102,ME=103,vE=104,yE=200,SE=201,EE=202,wE=203,sf=204,rf=205,TE=206,AE=207,bE=208,RE=209,CE=210,PE=211,IE=212,LE=213,DE=214,af=0,cf=1,lf=2,Xs=3,uf=4,hf=5,ff=6,df=7,$d=0,NE=1,OE=2,io=0,UE=1,FE=2,BE=3,Sx=4,kE=5,HE=6,zE=7,Ex=300,Ys=301,$s=302,pf=303,mf=304,ql=306,Wn=1e3,Lo=1001,gf=1002,on=1003,GE=1004,Ha=1005,Ae=1006,Cu=1007,yi=1008,li=1009,wx=1010,Tx=1011,fa=1012,Kd=1013,Go=1014,ti=1015,lr=1016,qd=1017,Zd=1018,Ks=1020,Ax=35902,bx=1021,Rx=1022,qe=1023,Cx=1024,Px=1025,Os=1026,qs=1027,Jd=1028,Qd=1029,Ix=1030,jd=1031,tp=1033,Gc=33776,Wc=33777,Vc=33778,Xc=33779,_f=35840,xf=35841,Mf=35842,vf=35843,yf=36196,Sf=37492,Ef=37496,wf=37808,Tf=37809,Af=37810,bf=37811,Rf=37812,Cf=37813,Pf=37814,If=37815,Lf=37816,Df=37817,Nf=37818,Of=37819,Uf=37820,Ff=37821,Yc=36492,Bf=36494,kf=36495,Lx=36283,Hf=36284,zf=36285,Gf=36286,WE=3200,VE=3201,ep=0,XE=1,Mi="",ze="srgb",ur="srgb-linear",Zl="linear",pe="srgb",Qo=7680,YE=7681,$E=517,T0=519,KE=512,qE=513,ZE=514,Dx=515,JE=516,QE=517,jE=518,tw=519,Wf=35044,jV=35048,A0="300 es",Si=2e3,ol=2001;class hr{addEventListener(t,n){this._listeners===void 0&&(this._listeners={});const i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(n)===-1&&i[t].push(n)}hasEventListener(t,n){if(this._listeners===void 0)return!1;const i=this._listeners;return i[t]!==void 0&&i[t].indexOf(n)!==-1}removeEventListener(t,n){if(this._listeners===void 0)return;const o=this._listeners[t];if(o!==void 0){const s=o.indexOf(n);s!==-1&&o.splice(s,1)}}dispatchEvent(t){if(this._listeners===void 0)return;const i=this._listeners[t.type];if(i!==void 0){t.target=this;const o=i.slice(0);for(let s=0,r=o.length;s<r;s++)o[s].call(this,t);t.target=null}}}const $e=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let b0=1234567;const jr=Math.PI/180,da=180/Math.PI;function Ai(){const e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return($e[e&255]+$e[e>>8&255]+$e[e>>16&255]+$e[e>>24&255]+"-"+$e[t&255]+$e[t>>8&255]+"-"+$e[t>>16&15|64]+$e[t>>24&255]+"-"+$e[n&63|128]+$e[n>>8&255]+"-"+$e[n>>16&255]+$e[n>>24&255]+$e[i&255]+$e[i>>8&255]+$e[i>>16&255]+$e[i>>24&255]).toLowerCase()}function en(e,t,n){return Math.max(t,Math.min(n,e))}function np(e,t){return(e%t+t)%t}function ew(e,t,n,i,o){return i+(e-t)*(o-i)/(n-t)}function nw(e,t,n){return e!==t?(n-e)/(t-e):0}function ta(e,t,n){return(1-n)*e+n*t}function iw(e,t,n,i){return ta(e,t,1-Math.exp(-n*i))}function ow(e,t=1){return t-Math.abs(np(e,t*2)-t)}function sw(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*(3-2*e))}function rw(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*e*(e*(e*6-15)+10))}function aw(e,t){return e+Math.floor(Math.random()*(t-e+1))}function cw(e,t){return e+Math.random()*(t-e)}function lw(e){return e*(.5-Math.random())}function uw(e){e!==void 0&&(b0=e);let t=b0+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function hw(e){return e*jr}function fw(e){return e*da}function dw(e){return(e&e-1)===0&&e!==0}function pw(e){return Math.pow(2,Math.ceil(Math.log(e)/Math.LN2))}function mw(e){return Math.pow(2,Math.floor(Math.log(e)/Math.LN2))}function gw(e,t,n,i,o){const s=Math.cos,r=Math.sin,a=s(n/2),c=r(n/2),l=s((t+i)/2),u=r((t+i)/2),h=s((t-i)/2),f=r((t-i)/2),d=s((i-t)/2),p=r((i-t)/2);switch(o){case"XYX":e.set(a*u,c*h,c*f,a*l);break;case"YZY":e.set(c*f,a*u,c*h,a*l);break;case"ZXZ":e.set(c*h,c*f,a*u,a*l);break;case"XZX":e.set(a*u,c*p,c*d,a*l);break;case"YXY":e.set(c*d,a*u,c*p,a*l);break;case"ZYZ":e.set(c*p,c*d,a*u,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+o)}}function zn(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return e/4294967295;case Uint16Array:return e/65535;case Uint8Array:return e/255;case Int32Array:return Math.max(e/2147483647,-1);case Int16Array:return Math.max(e/32767,-1);case Int8Array:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}function ue(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return Math.round(e*4294967295);case Uint16Array:return Math.round(e*65535);case Uint8Array:return Math.round(e*255);case Int32Array:return Math.round(e*2147483647);case Int16Array:return Math.round(e*32767);case Int8Array:return Math.round(e*127);default:throw new Error("Invalid component type.")}}const t7={DEG2RAD:jr,RAD2DEG:da,generateUUID:Ai,clamp:en,euclideanModulo:np,mapLinear:ew,inverseLerp:nw,lerp:ta,damp:iw,pingpong:ow,smoothstep:sw,smootherstep:rw,randInt:aw,randFloat:cw,randFloatSpread:lw,seededRandom:uw,degToRad:hw,radToDeg:fw,isPowerOfTwo:dw,ceilPowerOfTwo:pw,floorPowerOfTwo:mw,setQuaternionFromProperEuler:gw,normalize:ue,denormalize:zn};class wt{constructor(t=0,n=0){wt.prototype.isVector2=!0,this.x=t,this.y=n}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,n){return this.x=t,this.y=n,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const n=this.x,i=this.y,o=t.elements;return this.x=o[0]*n+o[3]*i+o[6],this.y=o[1]*n+o[4]*i+o[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(en(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y;return n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this}rotateAround(t,n){const i=Math.cos(n),o=Math.sin(n),s=this.x-t.x,r=this.y-t.y;return this.x=s*i-r*o+t.x,this.y=s*o+r*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Wt{constructor(t,n,i,o,s,r,a,c,l){Wt.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,n,i,o,s,r,a,c,l)}set(t,n,i,o,s,r,a,c,l){const u=this.elements;return u[0]=t,u[1]=o,u[2]=a,u[3]=n,u[4]=s,u[5]=c,u[6]=i,u[7]=r,u[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],this}extractBasis(t,n,i){return t.setFromMatrix3Column(this,0),n.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const n=t.elements;return this.set(n[0],n[4],n[8],n[1],n[5],n[9],n[2],n[6],n[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,o=n.elements,s=this.elements,r=i[0],a=i[3],c=i[6],l=i[1],u=i[4],h=i[7],f=i[2],d=i[5],p=i[8],m=o[0],g=o[3],_=o[6],x=o[1],v=o[4],M=o[7],b=o[2],w=o[5],A=o[8];return s[0]=r*m+a*x+c*b,s[3]=r*g+a*v+c*w,s[6]=r*_+a*M+c*A,s[1]=l*m+u*x+h*b,s[4]=l*g+u*v+h*w,s[7]=l*_+u*M+h*A,s[2]=f*m+d*x+p*b,s[5]=f*g+d*v+p*w,s[8]=f*_+d*M+p*A,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[3]*=t,n[6]*=t,n[1]*=t,n[4]*=t,n[7]*=t,n[2]*=t,n[5]*=t,n[8]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8];return n*r*u-n*a*l-i*s*u+i*a*c+o*s*l-o*r*c}invert(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8],h=u*r-a*l,f=a*c-u*s,d=l*s-r*c,p=n*h+i*f+o*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);const m=1/p;return t[0]=h*m,t[1]=(o*l-u*i)*m,t[2]=(a*i-o*r)*m,t[3]=f*m,t[4]=(u*n-o*c)*m,t[5]=(o*s-a*n)*m,t[6]=d*m,t[7]=(i*c-l*n)*m,t[8]=(r*n-i*s)*m,this}transpose(){let t;const n=this.elements;return t=n[1],n[1]=n[3],n[3]=t,t=n[2],n[2]=n[6],n[6]=t,t=n[5],n[5]=n[7],n[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const n=this.elements;return t[0]=n[0],t[1]=n[3],t[2]=n[6],t[3]=n[1],t[4]=n[4],t[5]=n[7],t[6]=n[2],t[7]=n[5],t[8]=n[8],this}setUvTransform(t,n,i,o,s,r,a){const c=Math.cos(s),l=Math.sin(s);return this.set(i*c,i*l,-i*(c*r+l*a)+r+t,-o*l,o*c,-o*(-l*r+c*a)+a+n,0,0,1),this}scale(t,n){return this.premultiply(Pu.makeScale(t,n)),this}rotate(t){return this.premultiply(Pu.makeRotation(-t)),this}translate(t,n){return this.premultiply(Pu.makeTranslation(t,n)),this}makeTranslation(t,n){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,n,0,0,1),this}makeRotation(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,i,n,0,0,0,1),this}makeScale(t,n){return this.set(t,0,0,0,n,0,0,0,1),this}equals(t){const n=this.elements,i=t.elements;for(let o=0;o<9;o++)if(n[o]!==i[o])return!1;return!0}fromArray(t,n=0){for(let i=0;i<9;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const Pu=new Wt;function Nx(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function pa(e){return document.createElementNS("http://www.w3.org/1999/xhtml",e)}function _w(){const e=pa("canvas");return e.style.display="block",e}const R0={};function Vr(e){e in R0||(R0[e]=!0,console.warn(e))}function xw(e,t,n){return new Promise(function(i,o){function s(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:o();break;case e.TIMEOUT_EXPIRED:setTimeout(s,n);break;default:i()}}setTimeout(s,n)})}function Mw(e){const t=e.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function vw(e){const t=e.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}const ee={enabled:!0,workingColorSpace:ur,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===pe&&(e.r=bi(e.r),e.g=bi(e.g),e.b=bi(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===pe&&(e.r=Us(e.r),e.g=Us(e.g),e.b=Us(e.b))),e},fromWorkingColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},toWorkingColorSpace:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===Mi?Zl:this.spaces[e].transfer},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[t].toXYZ).multiply(this.spaces[n].fromXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}};function bi(e){return e<.04045?e*.0773993808:Math.pow(e*.9478672986+.0521327014,2.4)}function Us(e){return e<.0031308?e*12.92:1.055*Math.pow(e,.41666)-.055}const C0=[.64,.33,.3,.6,.15,.06],P0=[.2126,.7152,.0722],I0=[.3127,.329],L0=new Wt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),D0=new Wt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);ee.define({[ur]:{primaries:C0,whitePoint:I0,transfer:Zl,toXYZ:L0,fromXYZ:D0,luminanceCoefficients:P0,workingColorSpaceConfig:{unpackColorSpace:ze},outputColorSpaceConfig:{drawingBufferColorSpace:ze}},[ze]:{primaries:C0,whitePoint:I0,transfer:pe,toXYZ:L0,fromXYZ:D0,luminanceCoefficients:P0,outputColorSpaceConfig:{drawingBufferColorSpace:ze}}});let jo;class yw{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{jo===void 0&&(jo=pa("canvas")),jo.width=t.width,jo.height=t.height;const i=jo.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=jo}return n.width>2048||n.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),n.toDataURL("image/jpeg",.6)):n.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const n=pa("canvas");n.width=t.width,n.height=t.height;const i=n.getContext("2d");i.drawImage(t,0,0,t.width,t.height);const o=i.getImageData(0,0,t.width,t.height),s=o.data;for(let r=0;r<s.length;r++)s[r]=bi(s[r]/255)*255;return i.putImageData(o,0,0),n}else if(t.data){const n=t.data.slice(0);for(let i=0;i<n.length;i++)n instanceof Uint8Array||n instanceof Uint8ClampedArray?n[i]=Math.floor(bi(n[i]/255)*255):n[i]=bi(n[i]);return{data:n,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let Sw=0;class Ox{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Sw++}),this.uuid=Ai(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const i={uuid:this.uuid,url:""},o=this.data;if(o!==null){let s;if(Array.isArray(o)){s=[];for(let r=0,a=o.length;r<a;r++)o[r].isDataTexture?s.push(Iu(o[r].image)):s.push(Iu(o[r]))}else s=Iu(o);i.url=s}return n||(t.images[this.uuid]=i),i}}function Iu(e){return typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap?yw.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let Ew=0;class We extends hr{constructor(t=We.DEFAULT_IMAGE,n=We.DEFAULT_MAPPING,i=Lo,o=Lo,s=Ae,r=yi,a=qe,c=li,l=We.DEFAULT_ANISOTROPY,u=Mi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Ew++}),this.uuid=Ai(),this.name="",this.source=new Ox(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=i,this.wrapT=o,this.magFilter=s,this.minFilter=r,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new wt(0,0),this.repeat=new wt(1,1),this.center=new wt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Wt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),n||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Ex)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Wn:t.x=t.x-Math.floor(t.x);break;case Lo:t.x=t.x<0?0:1;break;case gf:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Wn:t.y=t.y-Math.floor(t.y);break;case Lo:t.y=t.y<0?0:1;break;case gf:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}We.DEFAULT_IMAGE=null;We.DEFAULT_MAPPING=Ex;We.DEFAULT_ANISOTROPY=1;class he{constructor(t=0,n=0,i=0,o=1){he.prototype.isVector4=!0,this.x=t,this.y=n,this.z=i,this.w=o}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,n,i,o){return this.x=t,this.y=n,this.z=i,this.w=o,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;case 3:this.w=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this.w=t.w+n.w,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this.w+=t.w*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this.w=t.w-n.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const n=this.x,i=this.y,o=this.z,s=this.w,r=t.elements;return this.x=r[0]*n+r[4]*i+r[8]*o+r[12]*s,this.y=r[1]*n+r[5]*i+r[9]*o+r[13]*s,this.z=r[2]*n+r[6]*i+r[10]*o+r[14]*s,this.w=r[3]*n+r[7]*i+r[11]*o+r[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const n=Math.sqrt(1-t.w*t.w);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let n,i,o,s;const c=t.elements,l=c[0],u=c[4],h=c[8],f=c[1],d=c[5],p=c[9],m=c[2],g=c[6],_=c[10];if(Math.abs(u-f)<.01&&Math.abs(h-m)<.01&&Math.abs(p-g)<.01){if(Math.abs(u+f)<.1&&Math.abs(h+m)<.1&&Math.abs(p+g)<.1&&Math.abs(l+d+_-3)<.1)return this.set(1,0,0,0),this;n=Math.PI;const v=(l+1)/2,M=(d+1)/2,b=(_+1)/2,w=(u+f)/4,A=(h+m)/4,C=(p+g)/4;return v>M&&v>b?v<.01?(i=0,o=.707106781,s=.707106781):(i=Math.sqrt(v),o=w/i,s=A/i):M>b?M<.01?(i=.707106781,o=0,s=.707106781):(o=Math.sqrt(M),i=w/o,s=C/o):b<.01?(i=.707106781,o=.707106781,s=0):(s=Math.sqrt(b),i=A/s,o=C/s),this.set(i,o,s,n),this}let x=Math.sqrt((g-p)*(g-p)+(h-m)*(h-m)+(f-u)*(f-u));return Math.abs(x)<.001&&(x=1),this.x=(g-p)/x,this.y=(h-m)/x,this.z=(f-u)/x,this.w=Math.acos((l+d+_-1)/2),this}setFromMatrixPosition(t){const n=t.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this.w=n[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this.w=Math.max(t.w,Math.min(n.w,this.w)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this.w=Math.max(t,Math.min(n,this.w)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this.w+=(t.w-this.w)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this.w=t.w+(n.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this.w=t[n+3],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t[n+3]=this.w,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this.w=t.getW(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class ww extends hr{constructor(t=1,n=1,i={}){super(),this.isRenderTarget=!0,this.width=t,this.height=n,this.depth=1,this.scissor=new he(0,0,t,n),this.scissorTest=!1,this.viewport=new he(0,0,t,n);const o={width:t,height:n,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Ae,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);const s=new We(o,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);s.flipY=!1,s.generateMipmaps=i.generateMipmaps,s.internalFormat=i.internalFormat,this.textures=[];const r=i.count;for(let a=0;a<r;a++)this.textures[a]=s.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,n,i=1){if(this.width!==t||this.height!==n||this.depth!==i){this.width=t,this.height=n,this.depth=i;for(let o=0,s=this.textures.length;o<s;o++)this.textures[o].image.width=t,this.textures[o].image.height=n,this.textures[o].image.depth=i;this.dispose()}this.viewport.set(0,0,t,n),this.scissor.set(0,0,t,n)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let i=0,o=t.textures.length;i<o;i++)this.textures[i]=t.textures[i].clone(),this.textures[i].isRenderTargetTexture=!0;const n=Object.assign({},t.texture.image);return this.texture.source=new Ox(n),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class ao extends ww{constructor(t=1,n=1,i={}){super(t,n,i),this.isWebGLRenderTarget=!0}}class Ux extends We{constructor(t=null,n=1,i=1,o=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:n,height:i,depth:o},this.magFilter=on,this.minFilter=on,this.wrapR=Lo,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class Tw extends We{constructor(t=null,n=1,i=1,o=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:n,height:i,depth:o},this.magFilter=on,this.minFilter=on,this.wrapR=Lo,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Xo{constructor(t=0,n=0,i=0,o=1){this.isQuaternion=!0,this._x=t,this._y=n,this._z=i,this._w=o}static slerpFlat(t,n,i,o,s,r,a){let c=i[o+0],l=i[o+1],u=i[o+2],h=i[o+3];const f=s[r+0],d=s[r+1],p=s[r+2],m=s[r+3];if(a===0){t[n+0]=c,t[n+1]=l,t[n+2]=u,t[n+3]=h;return}if(a===1){t[n+0]=f,t[n+1]=d,t[n+2]=p,t[n+3]=m;return}if(h!==m||c!==f||l!==d||u!==p){let g=1-a;const _=c*f+l*d+u*p+h*m,x=_>=0?1:-1,v=1-_*_;if(v>Number.EPSILON){const b=Math.sqrt(v),w=Math.atan2(b,_*x);g=Math.sin(g*w)/b,a=Math.sin(a*w)/b}const M=a*x;if(c=c*g+f*M,l=l*g+d*M,u=u*g+p*M,h=h*g+m*M,g===1-a){const b=1/Math.sqrt(c*c+l*l+u*u+h*h);c*=b,l*=b,u*=b,h*=b}}t[n]=c,t[n+1]=l,t[n+2]=u,t[n+3]=h}static multiplyQuaternionsFlat(t,n,i,o,s,r){const a=i[o],c=i[o+1],l=i[o+2],u=i[o+3],h=s[r],f=s[r+1],d=s[r+2],p=s[r+3];return t[n]=a*p+u*h+c*d-l*f,t[n+1]=c*p+u*f+l*h-a*d,t[n+2]=l*p+u*d+a*f-c*h,t[n+3]=u*p-a*h-c*f-l*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,n,i,o){return this._x=t,this._y=n,this._z=i,this._w=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,n=!0){const i=t._x,o=t._y,s=t._z,r=t._order,a=Math.cos,c=Math.sin,l=a(i/2),u=a(o/2),h=a(s/2),f=c(i/2),d=c(o/2),p=c(s/2);switch(r){case"XYZ":this._x=f*u*h+l*d*p,this._y=l*d*h-f*u*p,this._z=l*u*p+f*d*h,this._w=l*u*h-f*d*p;break;case"YXZ":this._x=f*u*h+l*d*p,this._y=l*d*h-f*u*p,this._z=l*u*p-f*d*h,this._w=l*u*h+f*d*p;break;case"ZXY":this._x=f*u*h-l*d*p,this._y=l*d*h+f*u*p,this._z=l*u*p+f*d*h,this._w=l*u*h-f*d*p;break;case"ZYX":this._x=f*u*h-l*d*p,this._y=l*d*h+f*u*p,this._z=l*u*p-f*d*h,this._w=l*u*h+f*d*p;break;case"YZX":this._x=f*u*h+l*d*p,this._y=l*d*h+f*u*p,this._z=l*u*p-f*d*h,this._w=l*u*h-f*d*p;break;case"XZY":this._x=f*u*h-l*d*p,this._y=l*d*h-f*u*p,this._z=l*u*p+f*d*h,this._w=l*u*h+f*d*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+r)}return n===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,n){const i=n/2,o=Math.sin(i);return this._x=t.x*o,this._y=t.y*o,this._z=t.z*o,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){const n=t.elements,i=n[0],o=n[4],s=n[8],r=n[1],a=n[5],c=n[9],l=n[2],u=n[6],h=n[10],f=i+a+h;if(f>0){const d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(u-c)*d,this._y=(s-l)*d,this._z=(r-o)*d}else if(i>a&&i>h){const d=2*Math.sqrt(1+i-a-h);this._w=(u-c)/d,this._x=.25*d,this._y=(o+r)/d,this._z=(s+l)/d}else if(a>h){const d=2*Math.sqrt(1+a-i-h);this._w=(s-l)/d,this._x=(o+r)/d,this._y=.25*d,this._z=(c+u)/d}else{const d=2*Math.sqrt(1+h-i-a);this._w=(r-o)/d,this._x=(s+l)/d,this._y=(c+u)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,n){let i=t.dot(n)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*n.z-t.z*n.y,this._y=t.z*n.x-t.x*n.z,this._z=t.x*n.y-t.y*n.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(en(this.dot(t),-1,1)))}rotateTowards(t,n){const i=this.angleTo(t);if(i===0)return this;const o=Math.min(1,n/i);return this.slerp(t,o),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,n){const i=t._x,o=t._y,s=t._z,r=t._w,a=n._x,c=n._y,l=n._z,u=n._w;return this._x=i*u+r*a+o*l-s*c,this._y=o*u+r*c+s*a-i*l,this._z=s*u+r*l+i*c-o*a,this._w=r*u-i*a-o*c-s*l,this._onChangeCallback(),this}slerp(t,n){if(n===0)return this;if(n===1)return this.copy(t);const i=this._x,o=this._y,s=this._z,r=this._w;let a=r*t._w+i*t._x+o*t._y+s*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=r,this._x=i,this._y=o,this._z=s,this;const c=1-a*a;if(c<=Number.EPSILON){const d=1-n;return this._w=d*r+n*this._w,this._x=d*i+n*this._x,this._y=d*o+n*this._y,this._z=d*s+n*this._z,this.normalize(),this}const l=Math.sqrt(c),u=Math.atan2(l,a),h=Math.sin((1-n)*u)/l,f=Math.sin(n*u)/l;return this._w=r*h+this._w*f,this._x=i*h+this._x*f,this._y=o*h+this._y*f,this._z=s*h+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,n,i){return this.copy(t).slerp(n,i)}random(){const t=2*Math.PI*Math.random(),n=2*Math.PI*Math.random(),i=Math.random(),o=Math.sqrt(1-i),s=Math.sqrt(i);return this.set(o*Math.sin(t),o*Math.cos(t),s*Math.sin(n),s*Math.cos(n))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,n=0){return this._x=t[n],this._y=t[n+1],this._z=t[n+2],this._w=t[n+3],this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._w,t}fromBufferAttribute(t,n){return this._x=t.getX(n),this._y=t.getY(n),this._z=t.getZ(n),this._w=t.getW(n),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class N{constructor(t=0,n=0,i=0){N.prototype.isVector3=!0,this.x=t,this.y=n,this.z=i}set(t,n,i){return i===void 0&&(i=this.z),this.x=t,this.y=n,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,n){return this.x=t.x*n.x,this.y=t.y*n.y,this.z=t.z*n.z,this}applyEuler(t){return this.applyQuaternion(N0.setFromEuler(t))}applyAxisAngle(t,n){return this.applyQuaternion(N0.setFromAxisAngle(t,n))}applyMatrix3(t){const n=this.x,i=this.y,o=this.z,s=t.elements;return this.x=s[0]*n+s[3]*i+s[6]*o,this.y=s[1]*n+s[4]*i+s[7]*o,this.z=s[2]*n+s[5]*i+s[8]*o,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const n=this.x,i=this.y,o=this.z,s=t.elements,r=1/(s[3]*n+s[7]*i+s[11]*o+s[15]);return this.x=(s[0]*n+s[4]*i+s[8]*o+s[12])*r,this.y=(s[1]*n+s[5]*i+s[9]*o+s[13])*r,this.z=(s[2]*n+s[6]*i+s[10]*o+s[14])*r,this}applyQuaternion(t){const n=this.x,i=this.y,o=this.z,s=t.x,r=t.y,a=t.z,c=t.w,l=2*(r*o-a*i),u=2*(a*n-s*o),h=2*(s*i-r*n);return this.x=n+c*l+r*h-a*u,this.y=i+c*u+a*l-s*h,this.z=o+c*h+s*u-r*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const n=this.x,i=this.y,o=this.z,s=t.elements;return this.x=s[0]*n+s[4]*i+s[8]*o,this.y=s[1]*n+s[5]*i+s[9]*o,this.z=s[2]*n+s[6]*i+s[10]*o,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,n){const i=t.x,o=t.y,s=t.z,r=n.x,a=n.y,c=n.z;return this.x=o*c-s*a,this.y=s*r-i*c,this.z=i*a-o*r,this}projectOnVector(t){const n=t.lengthSq();if(n===0)return this.set(0,0,0);const i=t.dot(this)/n;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Lu.copy(this).projectOnVector(t),this.sub(Lu)}reflect(t){return this.sub(Lu.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(en(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y,o=this.z-t.z;return n*n+i*i+o*o}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,n,i){const o=Math.sin(n)*t;return this.x=o*Math.sin(i),this.y=Math.cos(n)*t,this.z=o*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,n,i){return this.x=t*Math.sin(n),this.y=i,this.z=t*Math.cos(n),this}setFromMatrixPosition(t){const n=t.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this}setFromMatrixScale(t){const n=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),o=this.setFromMatrixColumn(t,2).length();return this.x=n,this.y=i,this.z=o,this}setFromMatrixColumn(t,n){return this.fromArray(t.elements,n*4)}setFromMatrix3Column(t,n){return this.fromArray(t.elements,n*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,n=Math.random()*2-1,i=Math.sqrt(1-n*n);return this.x=i*Math.cos(t),this.y=n,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Lu=new N,N0=new Xo;class Yo{constructor(t=new N(1/0,1/0,1/0),n=new N(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=n}set(t,n){return this.min.copy(t),this.max.copy(n),this}setFromArray(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n+=3)this.expandByPoint(On.fromArray(t,n));return this}setFromBufferAttribute(t){this.makeEmpty();for(let n=0,i=t.count;n<i;n++)this.expandByPoint(On.fromBufferAttribute(t,n));return this}setFromPoints(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n++)this.expandByPoint(t[n]);return this}setFromCenterAndSize(t,n){const i=On.copy(n).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,n=!1){return this.makeEmpty(),this.expandByObject(t,n)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,n=!1){t.updateWorldMatrix(!1,!1);const i=t.geometry;if(i!==void 0){const s=i.getAttribute("position");if(n===!0&&s!==void 0&&t.isInstancedMesh!==!0)for(let r=0,a=s.count;r<a;r++)t.isMesh===!0?t.getVertexPosition(r,On):On.fromBufferAttribute(s,r),On.applyMatrix4(t.matrixWorld),this.expandByPoint(On);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),za.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),za.copy(i.boundingBox)),za.applyMatrix4(t.matrixWorld),this.union(za)}const o=t.children;for(let s=0,r=o.length;s<r;s++)this.expandByObject(o[s],n);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,n){return n.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,On),On.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let n,i;return t.normal.x>0?(n=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(n=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(n+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(n+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(n+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(n+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),n<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(xr),Ga.subVectors(this.max,xr),ts.subVectors(t.a,xr),es.subVectors(t.b,xr),ns.subVectors(t.c,xr),Fi.subVectors(es,ts),Bi.subVectors(ns,es),_o.subVectors(ts,ns);let n=[0,-Fi.z,Fi.y,0,-Bi.z,Bi.y,0,-_o.z,_o.y,Fi.z,0,-Fi.x,Bi.z,0,-Bi.x,_o.z,0,-_o.x,-Fi.y,Fi.x,0,-Bi.y,Bi.x,0,-_o.y,_o.x,0];return!Du(n,ts,es,ns,Ga)||(n=[1,0,0,0,1,0,0,0,1],!Du(n,ts,es,ns,Ga))?!1:(Wa.crossVectors(Fi,Bi),n=[Wa.x,Wa.y,Wa.z],Du(n,ts,es,ns,Ga))}clampPoint(t,n){return n.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,On).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(On).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(fi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),fi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),fi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),fi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),fi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),fi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),fi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),fi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(fi),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const fi=[new N,new N,new N,new N,new N,new N,new N,new N],On=new N,za=new Yo,ts=new N,es=new N,ns=new N,Fi=new N,Bi=new N,_o=new N,xr=new N,Ga=new N,Wa=new N,xo=new N;function Du(e,t,n,i,o){for(let s=0,r=e.length-3;s<=r;s+=3){xo.fromArray(e,s);const a=o.x*Math.abs(xo.x)+o.y*Math.abs(xo.y)+o.z*Math.abs(xo.z),c=t.dot(xo),l=n.dot(xo),u=i.dot(xo);if(Math.max(-Math.max(c,l,u),Math.min(c,l,u))>a)return!1}return!0}const Aw=new Yo,Mr=new N,Nu=new N;class $o{constructor(t=new N,n=-1){this.isSphere=!0,this.center=t,this.radius=n}set(t,n){return this.center.copy(t),this.radius=n,this}setFromPoints(t,n){const i=this.center;n!==void 0?i.copy(n):Aw.setFromPoints(t).getCenter(i);let o=0;for(let s=0,r=t.length;s<r;s++)o=Math.max(o,i.distanceToSquared(t[s]));return this.radius=Math.sqrt(o),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const n=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=n*n}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,n){const i=this.center.distanceToSquared(t);return n.copy(t),i>this.radius*this.radius&&(n.sub(this.center).normalize(),n.multiplyScalar(this.radius).add(this.center)),n}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Mr.subVectors(t,this.center);const n=Mr.lengthSq();if(n>this.radius*this.radius){const i=Math.sqrt(n),o=(i-this.radius)*.5;this.center.addScaledVector(Mr,o/i),this.radius+=o}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Nu.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Mr.copy(t.center).add(Nu)),this.expandByPoint(Mr.copy(t.center).sub(Nu))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const di=new N,Ou=new N,Va=new N,ki=new N,Uu=new N,Xa=new N,Fu=new N;class Jl{constructor(t=new N,n=new N(0,0,-1)){this.origin=t,this.direction=n}set(t,n){return this.origin.copy(t),this.direction.copy(n),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,n){return n.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,di)),this}closestPointToPoint(t,n){n.subVectors(t,this.origin);const i=n.dot(this.direction);return i<0?n.copy(this.origin):n.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const n=di.subVectors(t,this.origin).dot(this.direction);return n<0?this.origin.distanceToSquared(t):(di.copy(this.origin).addScaledVector(this.direction,n),di.distanceToSquared(t))}distanceSqToSegment(t,n,i,o){Ou.copy(t).add(n).multiplyScalar(.5),Va.copy(n).sub(t).normalize(),ki.copy(this.origin).sub(Ou);const s=t.distanceTo(n)*.5,r=-this.direction.dot(Va),a=ki.dot(this.direction),c=-ki.dot(Va),l=ki.lengthSq(),u=Math.abs(1-r*r);let h,f,d,p;if(u>0)if(h=r*c-a,f=r*a-c,p=s*u,h>=0)if(f>=-p)if(f<=p){const m=1/u;h*=m,f*=m,d=h*(h+r*f+2*a)+f*(r*h+f+2*c)+l}else f=s,h=Math.max(0,-(r*f+a)),d=-h*h+f*(f+2*c)+l;else f=-s,h=Math.max(0,-(r*f+a)),d=-h*h+f*(f+2*c)+l;else f<=-p?(h=Math.max(0,-(-r*s+a)),f=h>0?-s:Math.min(Math.max(-s,-c),s),d=-h*h+f*(f+2*c)+l):f<=p?(h=0,f=Math.min(Math.max(-s,-c),s),d=f*(f+2*c)+l):(h=Math.max(0,-(r*s+a)),f=h>0?s:Math.min(Math.max(-s,-c),s),d=-h*h+f*(f+2*c)+l);else f=r>0?-s:s,h=Math.max(0,-(r*f+a)),d=-h*h+f*(f+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,h),o&&o.copy(Ou).addScaledVector(Va,f),d}intersectSphere(t,n){di.subVectors(t.center,this.origin);const i=di.dot(this.direction),o=di.dot(di)-i*i,s=t.radius*t.radius;if(o>s)return null;const r=Math.sqrt(s-o),a=i-r,c=i+r;return c<0?null:a<0?this.at(c,n):this.at(a,n)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const n=t.normal.dot(this.direction);if(n===0)return t.distanceToPoint(this.origin)===0?0:null;const i=-(this.origin.dot(t.normal)+t.constant)/n;return i>=0?i:null}intersectPlane(t,n){const i=this.distanceToPlane(t);return i===null?null:this.at(i,n)}intersectsPlane(t){const n=t.distanceToPoint(this.origin);return n===0||t.normal.dot(this.direction)*n<0}intersectBox(t,n){let i,o,s,r,a,c;const l=1/this.direction.x,u=1/this.direction.y,h=1/this.direction.z,f=this.origin;return l>=0?(i=(t.min.x-f.x)*l,o=(t.max.x-f.x)*l):(i=(t.max.x-f.x)*l,o=(t.min.x-f.x)*l),u>=0?(s=(t.min.y-f.y)*u,r=(t.max.y-f.y)*u):(s=(t.max.y-f.y)*u,r=(t.min.y-f.y)*u),i>r||s>o||((s>i||isNaN(i))&&(i=s),(r<o||isNaN(o))&&(o=r),h>=0?(a=(t.min.z-f.z)*h,c=(t.max.z-f.z)*h):(a=(t.max.z-f.z)*h,c=(t.min.z-f.z)*h),i>c||a>o)||((a>i||i!==i)&&(i=a),(c<o||o!==o)&&(o=c),o<0)?null:this.at(i>=0?i:o,n)}intersectsBox(t){return this.intersectBox(t,di)!==null}intersectTriangle(t,n,i,o,s){Uu.subVectors(n,t),Xa.subVectors(i,t),Fu.crossVectors(Uu,Xa);let r=this.direction.dot(Fu),a;if(r>0){if(o)return null;a=1}else if(r<0)a=-1,r=-r;else return null;ki.subVectors(this.origin,t);const c=a*this.direction.dot(Xa.crossVectors(ki,Xa));if(c<0)return null;const l=a*this.direction.dot(Uu.cross(ki));if(l<0||c+l>r)return null;const u=-a*ki.dot(Fu);return u<0?null:this.at(u/r,s)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class ne{constructor(t,n,i,o,s,r,a,c,l,u,h,f,d,p,m,g){ne.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,n,i,o,s,r,a,c,l,u,h,f,d,p,m,g)}set(t,n,i,o,s,r,a,c,l,u,h,f,d,p,m,g){const _=this.elements;return _[0]=t,_[4]=n,_[8]=i,_[12]=o,_[1]=s,_[5]=r,_[9]=a,_[13]=c,_[2]=l,_[6]=u,_[10]=h,_[14]=f,_[3]=d,_[7]=p,_[11]=m,_[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new ne().fromArray(this.elements)}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],n[9]=i[9],n[10]=i[10],n[11]=i[11],n[12]=i[12],n[13]=i[13],n[14]=i[14],n[15]=i[15],this}copyPosition(t){const n=this.elements,i=t.elements;return n[12]=i[12],n[13]=i[13],n[14]=i[14],this}setFromMatrix3(t){const n=t.elements;return this.set(n[0],n[3],n[6],0,n[1],n[4],n[7],0,n[2],n[5],n[8],0,0,0,0,1),this}extractBasis(t,n,i){return t.setFromMatrixColumn(this,0),n.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,n,i){return this.set(t.x,n.x,i.x,0,t.y,n.y,i.y,0,t.z,n.z,i.z,0,0,0,0,1),this}extractRotation(t){const n=this.elements,i=t.elements,o=1/is.setFromMatrixColumn(t,0).length(),s=1/is.setFromMatrixColumn(t,1).length(),r=1/is.setFromMatrixColumn(t,2).length();return n[0]=i[0]*o,n[1]=i[1]*o,n[2]=i[2]*o,n[3]=0,n[4]=i[4]*s,n[5]=i[5]*s,n[6]=i[6]*s,n[7]=0,n[8]=i[8]*r,n[9]=i[9]*r,n[10]=i[10]*r,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromEuler(t){const n=this.elements,i=t.x,o=t.y,s=t.z,r=Math.cos(i),a=Math.sin(i),c=Math.cos(o),l=Math.sin(o),u=Math.cos(s),h=Math.sin(s);if(t.order==="XYZ"){const f=r*u,d=r*h,p=a*u,m=a*h;n[0]=c*u,n[4]=-c*h,n[8]=l,n[1]=d+p*l,n[5]=f-m*l,n[9]=-a*c,n[2]=m-f*l,n[6]=p+d*l,n[10]=r*c}else if(t.order==="YXZ"){const f=c*u,d=c*h,p=l*u,m=l*h;n[0]=f+m*a,n[4]=p*a-d,n[8]=r*l,n[1]=r*h,n[5]=r*u,n[9]=-a,n[2]=d*a-p,n[6]=m+f*a,n[10]=r*c}else if(t.order==="ZXY"){const f=c*u,d=c*h,p=l*u,m=l*h;n[0]=f-m*a,n[4]=-r*h,n[8]=p+d*a,n[1]=d+p*a,n[5]=r*u,n[9]=m-f*a,n[2]=-r*l,n[6]=a,n[10]=r*c}else if(t.order==="ZYX"){const f=r*u,d=r*h,p=a*u,m=a*h;n[0]=c*u,n[4]=p*l-d,n[8]=f*l+m,n[1]=c*h,n[5]=m*l+f,n[9]=d*l-p,n[2]=-l,n[6]=a*c,n[10]=r*c}else if(t.order==="YZX"){const f=r*c,d=r*l,p=a*c,m=a*l;n[0]=c*u,n[4]=m-f*h,n[8]=p*h+d,n[1]=h,n[5]=r*u,n[9]=-a*u,n[2]=-l*u,n[6]=d*h+p,n[10]=f-m*h}else if(t.order==="XZY"){const f=r*c,d=r*l,p=a*c,m=a*l;n[0]=c*u,n[4]=-h,n[8]=l*u,n[1]=f*h+m,n[5]=r*u,n[9]=d*h-p,n[2]=p*h-d,n[6]=a*u,n[10]=m*h+f}return n[3]=0,n[7]=0,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromQuaternion(t){return this.compose(bw,t,Rw)}lookAt(t,n,i){const o=this.elements;return dn.subVectors(t,n),dn.lengthSq()===0&&(dn.z=1),dn.normalize(),Hi.crossVectors(i,dn),Hi.lengthSq()===0&&(Math.abs(i.z)===1?dn.x+=1e-4:dn.z+=1e-4,dn.normalize(),Hi.crossVectors(i,dn)),Hi.normalize(),Ya.crossVectors(dn,Hi),o[0]=Hi.x,o[4]=Ya.x,o[8]=dn.x,o[1]=Hi.y,o[5]=Ya.y,o[9]=dn.y,o[2]=Hi.z,o[6]=Ya.z,o[10]=dn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,o=n.elements,s=this.elements,r=i[0],a=i[4],c=i[8],l=i[12],u=i[1],h=i[5],f=i[9],d=i[13],p=i[2],m=i[6],g=i[10],_=i[14],x=i[3],v=i[7],M=i[11],b=i[15],w=o[0],A=o[4],C=o[8],S=o[12],y=o[1],P=o[5],I=o[9],L=o[13],U=o[2],V=o[6],H=o[10],X=o[14],k=o[3],tt=o[7],ot=o[11],lt=o[15];return s[0]=r*w+a*y+c*U+l*k,s[4]=r*A+a*P+c*V+l*tt,s[8]=r*C+a*I+c*H+l*ot,s[12]=r*S+a*L+c*X+l*lt,s[1]=u*w+h*y+f*U+d*k,s[5]=u*A+h*P+f*V+d*tt,s[9]=u*C+h*I+f*H+d*ot,s[13]=u*S+h*L+f*X+d*lt,s[2]=p*w+m*y+g*U+_*k,s[6]=p*A+m*P+g*V+_*tt,s[10]=p*C+m*I+g*H+_*ot,s[14]=p*S+m*L+g*X+_*lt,s[3]=x*w+v*y+M*U+b*k,s[7]=x*A+v*P+M*V+b*tt,s[11]=x*C+v*I+M*H+b*ot,s[15]=x*S+v*L+M*X+b*lt,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[4]*=t,n[8]*=t,n[12]*=t,n[1]*=t,n[5]*=t,n[9]*=t,n[13]*=t,n[2]*=t,n[6]*=t,n[10]*=t,n[14]*=t,n[3]*=t,n[7]*=t,n[11]*=t,n[15]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[4],o=t[8],s=t[12],r=t[1],a=t[5],c=t[9],l=t[13],u=t[2],h=t[6],f=t[10],d=t[14],p=t[3],m=t[7],g=t[11],_=t[15];return p*(+s*c*h-o*l*h-s*a*f+i*l*f+o*a*d-i*c*d)+m*(+n*c*d-n*l*f+s*r*f-o*r*d+o*l*u-s*c*u)+g*(+n*l*h-n*a*d-s*r*h+i*r*d+s*a*u-i*l*u)+_*(-o*a*u-n*c*h+n*a*f+o*r*h-i*r*f+i*c*u)}transpose(){const t=this.elements;let n;return n=t[1],t[1]=t[4],t[4]=n,n=t[2],t[2]=t[8],t[8]=n,n=t[6],t[6]=t[9],t[9]=n,n=t[3],t[3]=t[12],t[12]=n,n=t[7],t[7]=t[13],t[13]=n,n=t[11],t[11]=t[14],t[14]=n,this}setPosition(t,n,i){const o=this.elements;return t.isVector3?(o[12]=t.x,o[13]=t.y,o[14]=t.z):(o[12]=t,o[13]=n,o[14]=i),this}invert(){const t=this.elements,n=t[0],i=t[1],o=t[2],s=t[3],r=t[4],a=t[5],c=t[6],l=t[7],u=t[8],h=t[9],f=t[10],d=t[11],p=t[12],m=t[13],g=t[14],_=t[15],x=h*g*l-m*f*l+m*c*d-a*g*d-h*c*_+a*f*_,v=p*f*l-u*g*l-p*c*d+r*g*d+u*c*_-r*f*_,M=u*m*l-p*h*l+p*a*d-r*m*d-u*a*_+r*h*_,b=p*h*c-u*m*c-p*a*f+r*m*f+u*a*g-r*h*g,w=n*x+i*v+o*M+s*b;if(w===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const A=1/w;return t[0]=x*A,t[1]=(m*f*s-h*g*s-m*o*d+i*g*d+h*o*_-i*f*_)*A,t[2]=(a*g*s-m*c*s+m*o*l-i*g*l-a*o*_+i*c*_)*A,t[3]=(h*c*s-a*f*s-h*o*l+i*f*l+a*o*d-i*c*d)*A,t[4]=v*A,t[5]=(u*g*s-p*f*s+p*o*d-n*g*d-u*o*_+n*f*_)*A,t[6]=(p*c*s-r*g*s-p*o*l+n*g*l+r*o*_-n*c*_)*A,t[7]=(r*f*s-u*c*s+u*o*l-n*f*l-r*o*d+n*c*d)*A,t[8]=M*A,t[9]=(p*h*s-u*m*s-p*i*d+n*m*d+u*i*_-n*h*_)*A,t[10]=(r*m*s-p*a*s+p*i*l-n*m*l-r*i*_+n*a*_)*A,t[11]=(u*a*s-r*h*s-u*i*l+n*h*l+r*i*d-n*a*d)*A,t[12]=b*A,t[13]=(u*m*o-p*h*o+p*i*f-n*m*f-u*i*g+n*h*g)*A,t[14]=(p*a*o-r*m*o-p*i*c+n*m*c+r*i*g-n*a*g)*A,t[15]=(r*h*o-u*a*o+u*i*c-n*h*c-r*i*f+n*a*f)*A,this}scale(t){const n=this.elements,i=t.x,o=t.y,s=t.z;return n[0]*=i,n[4]*=o,n[8]*=s,n[1]*=i,n[5]*=o,n[9]*=s,n[2]*=i,n[6]*=o,n[10]*=s,n[3]*=i,n[7]*=o,n[11]*=s,this}getMaxScaleOnAxis(){const t=this.elements,n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],o=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(n,i,o))}makeTranslation(t,n,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,n,0,0,1,i,0,0,0,1),this}makeRotationX(t){const n=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,n,-i,0,0,i,n,0,0,0,0,1),this}makeRotationY(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,0,i,0,0,1,0,0,-i,0,n,0,0,0,0,1),this}makeRotationZ(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,0,i,n,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,n){const i=Math.cos(n),o=Math.sin(n),s=1-i,r=t.x,a=t.y,c=t.z,l=s*r,u=s*a;return this.set(l*r+i,l*a-o*c,l*c+o*a,0,l*a+o*c,u*a+i,u*c-o*r,0,l*c-o*a,u*c+o*r,s*c*c+i,0,0,0,0,1),this}makeScale(t,n,i){return this.set(t,0,0,0,0,n,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,n,i,o,s,r){return this.set(1,i,s,0,t,1,r,0,n,o,1,0,0,0,0,1),this}compose(t,n,i){const o=this.elements,s=n._x,r=n._y,a=n._z,c=n._w,l=s+s,u=r+r,h=a+a,f=s*l,d=s*u,p=s*h,m=r*u,g=r*h,_=a*h,x=c*l,v=c*u,M=c*h,b=i.x,w=i.y,A=i.z;return o[0]=(1-(m+_))*b,o[1]=(d+M)*b,o[2]=(p-v)*b,o[3]=0,o[4]=(d-M)*w,o[5]=(1-(f+_))*w,o[6]=(g+x)*w,o[7]=0,o[8]=(p+v)*A,o[9]=(g-x)*A,o[10]=(1-(f+m))*A,o[11]=0,o[12]=t.x,o[13]=t.y,o[14]=t.z,o[15]=1,this}decompose(t,n,i){const o=this.elements;let s=is.set(o[0],o[1],o[2]).length();const r=is.set(o[4],o[5],o[6]).length(),a=is.set(o[8],o[9],o[10]).length();this.determinant()<0&&(s=-s),t.x=o[12],t.y=o[13],t.z=o[14],Un.copy(this);const l=1/s,u=1/r,h=1/a;return Un.elements[0]*=l,Un.elements[1]*=l,Un.elements[2]*=l,Un.elements[4]*=u,Un.elements[5]*=u,Un.elements[6]*=u,Un.elements[8]*=h,Un.elements[9]*=h,Un.elements[10]*=h,n.setFromRotationMatrix(Un),i.x=s,i.y=r,i.z=a,this}makePerspective(t,n,i,o,s,r,a=Si){const c=this.elements,l=2*s/(n-t),u=2*s/(i-o),h=(n+t)/(n-t),f=(i+o)/(i-o);let d,p;if(a===Si)d=-(r+s)/(r-s),p=-2*r*s/(r-s);else if(a===ol)d=-r/(r-s),p=-r*s/(r-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=l,c[4]=0,c[8]=h,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=d,c[14]=p,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,n,i,o,s,r,a=Si){const c=this.elements,l=1/(n-t),u=1/(i-o),h=1/(r-s),f=(n+t)*l,d=(i+o)*u;let p,m;if(a===Si)p=(r+s)*h,m=-2*h;else if(a===ol)p=s*h,m=-1*h;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-f,c[1]=0,c[5]=2*u,c[9]=0,c[13]=-d,c[2]=0,c[6]=0,c[10]=m,c[14]=-p,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){const n=this.elements,i=t.elements;for(let o=0;o<16;o++)if(n[o]!==i[o])return!1;return!0}fromArray(t,n=0){for(let i=0;i<16;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t[n+9]=i[9],t[n+10]=i[10],t[n+11]=i[11],t[n+12]=i[12],t[n+13]=i[13],t[n+14]=i[14],t[n+15]=i[15],t}}const is=new N,Un=new ne,bw=new N(0,0,0),Rw=new N(1,1,1),Hi=new N,Ya=new N,dn=new N,O0=new ne,U0=new Xo;class Vn{constructor(t=0,n=0,i=0,o=Vn.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=i,this._order=o}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,n,i,o=this._order){return this._x=t,this._y=n,this._z=i,this._order=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,n=this._order,i=!0){const o=t.elements,s=o[0],r=o[4],a=o[8],c=o[1],l=o[5],u=o[9],h=o[2],f=o[6],d=o[10];switch(n){case"XYZ":this._y=Math.asin(en(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,d),this._z=Math.atan2(-r,s)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-en(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-h,s),this._z=0);break;case"ZXY":this._x=Math.asin(en(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-h,d),this._z=Math.atan2(-r,l)):(this._y=0,this._z=Math.atan2(c,s));break;case"ZYX":this._y=Math.asin(-en(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,s)):(this._x=0,this._z=Math.atan2(-r,l));break;case"YZX":this._z=Math.asin(en(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,l),this._y=Math.atan2(-h,s)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-en(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(a,s)):(this._x=Math.atan2(-u,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+n)}return this._order=n,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,n,i){return O0.makeRotationFromQuaternion(t),this.setFromRotationMatrix(O0,n,i)}setFromVector3(t,n=this._order){return this.set(t.x,t.y,t.z,n)}reorder(t){return U0.setFromEuler(this),this.setFromQuaternion(U0,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Vn.DEFAULT_ORDER="XYZ";class ip{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let Cw=0;const F0=new N,os=new Xo,pi=new ne,$a=new N,vr=new N,Pw=new N,Iw=new Xo,B0=new N(1,0,0),k0=new N(0,1,0),H0=new N(0,0,1),z0={type:"added"},Lw={type:"removed"},ss={type:"childadded",child:null},Bu={type:"childremoved",child:null};class Ee extends hr{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Cw++}),this.uuid=Ai(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Ee.DEFAULT_UP.clone();const t=new N,n=new Vn,i=new Xo,o=new N(1,1,1);function s(){i.setFromEuler(n,!1)}function r(){n.setFromQuaternion(i,void 0,!1)}n._onChange(s),i._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:o},modelViewMatrix:{value:new ne},normalMatrix:{value:new Wt}}),this.matrix=new ne,this.matrixWorld=new ne,this.matrixAutoUpdate=Ee.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Ee.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new ip,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,n){this.quaternion.setFromAxisAngle(t,n)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,n){return os.setFromAxisAngle(t,n),this.quaternion.multiply(os),this}rotateOnWorldAxis(t,n){return os.setFromAxisAngle(t,n),this.quaternion.premultiply(os),this}rotateX(t){return this.rotateOnAxis(B0,t)}rotateY(t){return this.rotateOnAxis(k0,t)}rotateZ(t){return this.rotateOnAxis(H0,t)}translateOnAxis(t,n){return F0.copy(t).applyQuaternion(this.quaternion),this.position.add(F0.multiplyScalar(n)),this}translateX(t){return this.translateOnAxis(B0,t)}translateY(t){return this.translateOnAxis(k0,t)}translateZ(t){return this.translateOnAxis(H0,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(pi.copy(this.matrixWorld).invert())}lookAt(t,n,i){t.isVector3?$a.copy(t):$a.set(t,n,i);const o=this.parent;this.updateWorldMatrix(!0,!1),vr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?pi.lookAt(vr,$a,this.up):pi.lookAt($a,vr,this.up),this.quaternion.setFromRotationMatrix(pi),o&&(pi.extractRotation(o.matrixWorld),os.setFromRotationMatrix(pi),this.quaternion.premultiply(os.invert()))}add(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.add(arguments[n]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(z0),ss.child=t,this.dispatchEvent(ss),ss.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}const n=this.children.indexOf(t);return n!==-1&&(t.parent=null,this.children.splice(n,1),t.dispatchEvent(Lw),Bu.child=t,this.dispatchEvent(Bu),Bu.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),pi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),pi.multiply(t.parent.matrixWorld)),t.applyMatrix4(pi),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(z0),ss.child=t,this.dispatchEvent(ss),ss.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,n){if(this[t]===n)return this;for(let i=0,o=this.children.length;i<o;i++){const r=this.children[i].getObjectByProperty(t,n);if(r!==void 0)return r}}getObjectsByProperty(t,n,i=[]){this[t]===n&&i.push(this);const o=this.children;for(let s=0,r=o.length;s<r;s++)o[s].getObjectsByProperty(t,n,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(vr,t,Pw),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(vr,Iw,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const n=this.matrixWorld.elements;return t.set(n[8],n[9],n[10]).normalize()}raycast(){}traverse(t){t(this);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].traverseVisible(t)}traverseAncestors(t){const n=this.parent;n!==null&&(t(n),n.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const n=this.children;for(let i=0,o=n.length;i<o;i++)n[i].updateMatrixWorld(t)}updateWorldMatrix(t,n){const i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),n===!0){const o=this.children;for(let s=0,r=o.length;s<r;s++)o[s].updateWorldMatrix(!1,!0)}}toJSON(t){const n=t===void 0||typeof t=="string",i={};n&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const o={};o.uuid=this.uuid,o.type=this.type,this.name!==""&&(o.name=this.name),this.castShadow===!0&&(o.castShadow=!0),this.receiveShadow===!0&&(o.receiveShadow=!0),this.visible===!1&&(o.visible=!1),this.frustumCulled===!1&&(o.frustumCulled=!1),this.renderOrder!==0&&(o.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(o.userData=this.userData),o.layers=this.layers.mask,o.matrix=this.matrix.toArray(),o.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(o.matrixAutoUpdate=!1),this.isInstancedMesh&&(o.type="InstancedMesh",o.count=this.count,o.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(o.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(o.type="BatchedMesh",o.perObjectFrustumCulled=this.perObjectFrustumCulled,o.sortObjects=this.sortObjects,o.drawRanges=this._drawRanges,o.reservedRanges=this._reservedRanges,o.visibility=this._visibility,o.active=this._active,o.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),o.maxInstanceCount=this._maxInstanceCount,o.maxVertexCount=this._maxVertexCount,o.maxIndexCount=this._maxIndexCount,o.geometryInitialized=this._geometryInitialized,o.geometryCount=this._geometryCount,o.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(o.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(o.boundingSphere={center:o.boundingSphere.center.toArray(),radius:o.boundingSphere.radius}),this.boundingBox!==null&&(o.boundingBox={min:o.boundingBox.min.toArray(),max:o.boundingBox.max.toArray()}));function s(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?o.background=this.background.toJSON():this.background.isTexture&&(o.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(o.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){o.geometry=s(t.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const c=a.shapes;if(Array.isArray(c))for(let l=0,u=c.length;l<u;l++){const h=c[l];s(t.shapes,h)}else s(t.shapes,c)}}if(this.isSkinnedMesh&&(o.bindMode=this.bindMode,o.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),o.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(s(t.materials,this.material[c]));o.material=a}else o.material=s(t.materials,this.material);if(this.children.length>0){o.children=[];for(let a=0;a<this.children.length;a++)o.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){o.animations=[];for(let a=0;a<this.animations.length;a++){const c=this.animations[a];o.animations.push(s(t.animations,c))}}if(n){const a=r(t.geometries),c=r(t.materials),l=r(t.textures),u=r(t.images),h=r(t.shapes),f=r(t.skeletons),d=r(t.animations),p=r(t.nodes);a.length>0&&(i.geometries=a),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),u.length>0&&(i.images=u),h.length>0&&(i.shapes=h),f.length>0&&(i.skeletons=f),d.length>0&&(i.animations=d),p.length>0&&(i.nodes=p)}return i.object=o,i;function r(a){const c=[];for(const l in a){const u=a[l];delete u.metadata,c.push(u)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,n=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),n===!0)for(let i=0;i<t.children.length;i++){const o=t.children[i];this.add(o.clone())}return this}}Ee.DEFAULT_UP=new N(0,1,0);Ee.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ee.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const Fn=new N,mi=new N,ku=new N,gi=new N,rs=new N,as=new N,G0=new N,Hu=new N,zu=new N,Gu=new N,Wu=new he,Vu=new he,Xu=new he;class Cn{constructor(t=new N,n=new N,i=new N){this.a=t,this.b=n,this.c=i}static getNormal(t,n,i,o){o.subVectors(i,n),Fn.subVectors(t,n),o.cross(Fn);const s=o.lengthSq();return s>0?o.multiplyScalar(1/Math.sqrt(s)):o.set(0,0,0)}static getBarycoord(t,n,i,o,s){Fn.subVectors(o,n),mi.subVectors(i,n),ku.subVectors(t,n);const r=Fn.dot(Fn),a=Fn.dot(mi),c=Fn.dot(ku),l=mi.dot(mi),u=mi.dot(ku),h=r*l-a*a;if(h===0)return s.set(0,0,0),null;const f=1/h,d=(l*c-a*u)*f,p=(r*u-a*c)*f;return s.set(1-d-p,p,d)}static containsPoint(t,n,i,o){return this.getBarycoord(t,n,i,o,gi)===null?!1:gi.x>=0&&gi.y>=0&&gi.x+gi.y<=1}static getInterpolation(t,n,i,o,s,r,a,c){return this.getBarycoord(t,n,i,o,gi)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(s,gi.x),c.addScaledVector(r,gi.y),c.addScaledVector(a,gi.z),c)}static getInterpolatedAttribute(t,n,i,o,s,r){return Wu.setScalar(0),Vu.setScalar(0),Xu.setScalar(0),Wu.fromBufferAttribute(t,n),Vu.fromBufferAttribute(t,i),Xu.fromBufferAttribute(t,o),r.setScalar(0),r.addScaledVector(Wu,s.x),r.addScaledVector(Vu,s.y),r.addScaledVector(Xu,s.z),r}static isFrontFacing(t,n,i,o){return Fn.subVectors(i,n),mi.subVectors(t,n),Fn.cross(mi).dot(o)<0}set(t,n,i){return this.a.copy(t),this.b.copy(n),this.c.copy(i),this}setFromPointsAndIndices(t,n,i,o){return this.a.copy(t[n]),this.b.copy(t[i]),this.c.copy(t[o]),this}setFromAttributeAndIndices(t,n,i,o){return this.a.fromBufferAttribute(t,n),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,o),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Fn.subVectors(this.c,this.b),mi.subVectors(this.a,this.b),Fn.cross(mi).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return Cn.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return Cn.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,i,o,s){return Cn.getInterpolation(t,this.a,this.b,this.c,n,i,o,s)}containsPoint(t){return Cn.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return Cn.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,n){const i=this.a,o=this.b,s=this.c;let r,a;rs.subVectors(o,i),as.subVectors(s,i),Hu.subVectors(t,i);const c=rs.dot(Hu),l=as.dot(Hu);if(c<=0&&l<=0)return n.copy(i);zu.subVectors(t,o);const u=rs.dot(zu),h=as.dot(zu);if(u>=0&&h<=u)return n.copy(o);const f=c*h-u*l;if(f<=0&&c>=0&&u<=0)return r=c/(c-u),n.copy(i).addScaledVector(rs,r);Gu.subVectors(t,s);const d=rs.dot(Gu),p=as.dot(Gu);if(p>=0&&d<=p)return n.copy(s);const m=d*l-c*p;if(m<=0&&l>=0&&p<=0)return a=l/(l-p),n.copy(i).addScaledVector(as,a);const g=u*p-d*h;if(g<=0&&h-u>=0&&d-p>=0)return G0.subVectors(s,o),a=(h-u)/(h-u+(d-p)),n.copy(o).addScaledVector(G0,a);const _=1/(g+m+f);return r=m*_,a=f*_,n.copy(i).addScaledVector(rs,r).addScaledVector(as,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const Fx={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},zi={h:0,s:0,l:0},Ka={h:0,s:0,l:0};function Yu(e,t,n){return n<0&&(n+=1),n>1&&(n-=1),n<1/6?e+(t-e)*6*n:n<1/2?t:n<2/3?e+(t-e)*6*(2/3-n):e}class Q{constructor(t,n,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,n,i)}set(t,n,i){if(n===void 0&&i===void 0){const o=t;o&&o.isColor?this.copy(o):typeof o=="number"?this.setHex(o):typeof o=="string"&&this.setStyle(o)}else this.setRGB(t,n,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,n=ze){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,ee.toWorkingColorSpace(this,n),this}setRGB(t,n,i,o=ee.workingColorSpace){return this.r=t,this.g=n,this.b=i,ee.toWorkingColorSpace(this,o),this}setHSL(t,n,i,o=ee.workingColorSpace){if(t=np(t,1),n=en(n,0,1),i=en(i,0,1),n===0)this.r=this.g=this.b=i;else{const s=i<=.5?i*(1+n):i+n-i*n,r=2*i-s;this.r=Yu(r,s,t+1/3),this.g=Yu(r,s,t),this.b=Yu(r,s,t-1/3)}return ee.toWorkingColorSpace(this,o),this}setStyle(t,n=ze){function i(s){s!==void 0&&parseFloat(s)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let o;if(o=/^(\w+)\(([^\)]*)\)/.exec(t)){let s;const r=o[1],a=o[2];switch(r){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,n);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,n);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,n);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(o=/^\#([A-Fa-f\d]+)$/.exec(t)){const s=o[1],r=s.length;if(r===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,n);if(r===6)return this.setHex(parseInt(s,16),n);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,n);return this}setColorName(t,n=ze){const i=Fx[t.toLowerCase()];return i!==void 0?this.setHex(i,n):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=bi(t.r),this.g=bi(t.g),this.b=bi(t.b),this}copyLinearToSRGB(t){return this.r=Us(t.r),this.g=Us(t.g),this.b=Us(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=ze){return ee.fromWorkingColorSpace(Ke.copy(this),t),Math.round(en(Ke.r*255,0,255))*65536+Math.round(en(Ke.g*255,0,255))*256+Math.round(en(Ke.b*255,0,255))}getHexString(t=ze){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,n=ee.workingColorSpace){ee.fromWorkingColorSpace(Ke.copy(this),n);const i=Ke.r,o=Ke.g,s=Ke.b,r=Math.max(i,o,s),a=Math.min(i,o,s);let c,l;const u=(a+r)/2;if(a===r)c=0,l=0;else{const h=r-a;switch(l=u<=.5?h/(r+a):h/(2-r-a),r){case i:c=(o-s)/h+(o<s?6:0);break;case o:c=(s-i)/h+2;break;case s:c=(i-o)/h+4;break}c/=6}return t.h=c,t.s=l,t.l=u,t}getRGB(t,n=ee.workingColorSpace){return ee.fromWorkingColorSpace(Ke.copy(this),n),t.r=Ke.r,t.g=Ke.g,t.b=Ke.b,t}getStyle(t=ze){ee.fromWorkingColorSpace(Ke.copy(this),t);const n=Ke.r,i=Ke.g,o=Ke.b;return t!==ze?`color(${t} ${n.toFixed(3)} ${i.toFixed(3)} ${o.toFixed(3)})`:`rgb(${Math.round(n*255)},${Math.round(i*255)},${Math.round(o*255)})`}offsetHSL(t,n,i){return this.getHSL(zi),this.setHSL(zi.h+t,zi.s+n,zi.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,n){return this.r=t.r+n.r,this.g=t.g+n.g,this.b=t.b+n.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,n){return this.r+=(t.r-this.r)*n,this.g+=(t.g-this.g)*n,this.b+=(t.b-this.b)*n,this}lerpColors(t,n,i){return this.r=t.r+(n.r-t.r)*i,this.g=t.g+(n.g-t.g)*i,this.b=t.b+(n.b-t.b)*i,this}lerpHSL(t,n){this.getHSL(zi),t.getHSL(Ka);const i=ta(zi.h,Ka.h,n),o=ta(zi.s,Ka.s,n),s=ta(zi.l,Ka.l,n);return this.setHSL(i,o,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const n=this.r,i=this.g,o=this.b,s=t.elements;return this.r=s[0]*n+s[3]*i+s[6]*o,this.g=s[1]*n+s[4]*i+s[7]*o,this.b=s[2]*n+s[5]*i+s[8]*o,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,n=0){return this.r=t[n],this.g=t[n+1],this.b=t[n+2],this}toArray(t=[],n=0){return t[n]=this.r,t[n+1]=this.g,t[n+2]=this.b,t}fromBufferAttribute(t,n){return this.r=t.getX(n),this.g=t.getY(n),this.b=t.getZ(n),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Ke=new Q;Q.NAMES=Fx;let Dw=0;class Di extends hr{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Dw++}),this.uuid=Ai(),this.name="",this.blending=Ns,this.side=ro,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=sf,this.blendDst=rf,this.blendEquation=Co,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Q(0,0,0),this.blendAlpha=0,this.depthFunc=Xs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=T0,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Qo,this.stencilZFail=Qo,this.stencilZPass=Qo,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const n in t){const i=t[n];if(i===void 0){console.warn(`THREE.Material: parameter '${n}' has value of undefined.`);continue}const o=this[n];if(o===void 0){console.warn(`THREE.Material: '${n}' is not a property of THREE.${this.type}.`);continue}o&&o.isColor?o.set(i):o&&o.isVector3&&i&&i.isVector3?o.copy(i):this[n]=i}}toJSON(t){const n=t===void 0||typeof t=="string";n&&(t={textures:{},images:{}});const i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==Ns&&(i.blending=this.blending),this.side!==ro&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==sf&&(i.blendSrc=this.blendSrc),this.blendDst!==rf&&(i.blendDst=this.blendDst),this.blendEquation!==Co&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==Xs&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==T0&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Qo&&(i.stencilFail=this.stencilFail),this.stencilZFail!==Qo&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==Qo&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function o(s){const r=[];for(const a in s){const c=s[a];delete c.metadata,r.push(c)}return r}if(n){const s=o(t.textures),r=o(t.images);s.length>0&&(i.textures=s),r.length>0&&(i.images=r)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const n=t.clippingPlanes;let i=null;if(n!==null){const o=n.length;i=new Array(o);for(let s=0;s!==o;++s)i[s]=n[s].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Je extends Di{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new Q(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Vn,this.combine=$d,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const Pe=new N,qa=new wt;class Dt{constructor(t,n,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=n,this.count=t!==void 0?t.length/n:0,this.normalized=i,this.usage=Wf,this.updateRanges=[],this.gpuType=ti,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,n){this.updateRanges.push({start:t,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,n,i){t*=this.itemSize,i*=n.itemSize;for(let o=0,s=this.itemSize;o<s;o++)this.array[t+o]=n.array[i+o];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let n=0,i=this.count;n<i;n++)qa.fromBufferAttribute(this,n),qa.applyMatrix3(t),this.setXY(n,qa.x,qa.y);else if(this.itemSize===3)for(let n=0,i=this.count;n<i;n++)Pe.fromBufferAttribute(this,n),Pe.applyMatrix3(t),this.setXYZ(n,Pe.x,Pe.y,Pe.z);return this}applyMatrix4(t){for(let n=0,i=this.count;n<i;n++)Pe.fromBufferAttribute(this,n),Pe.applyMatrix4(t),this.setXYZ(n,Pe.x,Pe.y,Pe.z);return this}applyNormalMatrix(t){for(let n=0,i=this.count;n<i;n++)Pe.fromBufferAttribute(this,n),Pe.applyNormalMatrix(t),this.setXYZ(n,Pe.x,Pe.y,Pe.z);return this}transformDirection(t){for(let n=0,i=this.count;n<i;n++)Pe.fromBufferAttribute(this,n),Pe.transformDirection(t),this.setXYZ(n,Pe.x,Pe.y,Pe.z);return this}set(t,n=0){return this.array.set(t,n),this}getComponent(t,n){let i=this.array[t*this.itemSize+n];return this.normalized&&(i=zn(i,this.array)),i}setComponent(t,n,i){return this.normalized&&(i=ue(i,this.array)),this.array[t*this.itemSize+n]=i,this}getX(t){let n=this.array[t*this.itemSize];return this.normalized&&(n=zn(n,this.array)),n}setX(t,n){return this.normalized&&(n=ue(n,this.array)),this.array[t*this.itemSize]=n,this}getY(t){let n=this.array[t*this.itemSize+1];return this.normalized&&(n=zn(n,this.array)),n}setY(t,n){return this.normalized&&(n=ue(n,this.array)),this.array[t*this.itemSize+1]=n,this}getZ(t){let n=this.array[t*this.itemSize+2];return this.normalized&&(n=zn(n,this.array)),n}setZ(t,n){return this.normalized&&(n=ue(n,this.array)),this.array[t*this.itemSize+2]=n,this}getW(t){let n=this.array[t*this.itemSize+3];return this.normalized&&(n=zn(n,this.array)),n}setW(t,n){return this.normalized&&(n=ue(n,this.array)),this.array[t*this.itemSize+3]=n,this}setXY(t,n,i){return t*=this.itemSize,this.normalized&&(n=ue(n,this.array),i=ue(i,this.array)),this.array[t+0]=n,this.array[t+1]=i,this}setXYZ(t,n,i,o){return t*=this.itemSize,this.normalized&&(n=ue(n,this.array),i=ue(i,this.array),o=ue(o,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=o,this}setXYZW(t,n,i,o,s){return t*=this.itemSize,this.normalized&&(n=ue(n,this.array),i=ue(i,this.array),o=ue(o,this.array),s=ue(s,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=o,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Wf&&(t.usage=this.usage),t}}class Bx extends Dt{constructor(t,n,i){super(new Uint16Array(t),n,i)}}class kx extends Dt{constructor(t,n,i){super(new Uint32Array(t),n,i)}}class Kt extends Dt{constructor(t,n,i){super(new Float32Array(t),n,i)}}let Nw=0;const wn=new ne,$u=new Ee,cs=new N,pn=new Yo,yr=new Yo,ke=new N;class ce extends hr{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Nw++}),this.uuid=Ai(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Nx(t)?kx:Bx)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,n){return this.attributes[t]=n,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,n,i=0){this.groups.push({start:t,count:n,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,n){this.drawRange.start=t,this.drawRange.count=n}applyMatrix4(t){const n=this.attributes.position;n!==void 0&&(n.applyMatrix4(t),n.needsUpdate=!0);const i=this.attributes.normal;if(i!==void 0){const s=new Wt().getNormalMatrix(t);i.applyNormalMatrix(s),i.needsUpdate=!0}const o=this.attributes.tangent;return o!==void 0&&(o.transformDirection(t),o.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return wn.makeRotationFromQuaternion(t),this.applyMatrix4(wn),this}rotateX(t){return wn.makeRotationX(t),this.applyMatrix4(wn),this}rotateY(t){return wn.makeRotationY(t),this.applyMatrix4(wn),this}rotateZ(t){return wn.makeRotationZ(t),this.applyMatrix4(wn),this}translate(t,n,i){return wn.makeTranslation(t,n,i),this.applyMatrix4(wn),this}scale(t,n,i){return wn.makeScale(t,n,i),this.applyMatrix4(wn),this}lookAt(t){return $u.lookAt(t),$u.updateMatrix(),this.applyMatrix4($u.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(cs).negate(),this.translate(cs.x,cs.y,cs.z),this}setFromPoints(t){const n=this.getAttribute("position");if(n===void 0){const i=[];for(let o=0,s=t.length;o<s;o++){const r=t[o];i.push(r.x,r.y,r.z||0)}this.setAttribute("position",new Kt(i,3))}else{for(let i=0,o=n.count;i<o;i++){const s=t[i];n.setXYZ(i,s.x,s.y,s.z||0)}t.length>n.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),n.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Yo);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new N(-1/0,-1/0,-1/0),new N(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),n)for(let i=0,o=n.length;i<o;i++){const s=n[i];pn.setFromBufferAttribute(s),this.morphTargetsRelative?(ke.addVectors(this.boundingBox.min,pn.min),this.boundingBox.expandByPoint(ke),ke.addVectors(this.boundingBox.max,pn.max),this.boundingBox.expandByPoint(ke)):(this.boundingBox.expandByPoint(pn.min),this.boundingBox.expandByPoint(pn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new $o);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new N,1/0);return}if(t){const i=this.boundingSphere.center;if(pn.setFromBufferAttribute(t),n)for(let s=0,r=n.length;s<r;s++){const a=n[s];yr.setFromBufferAttribute(a),this.morphTargetsRelative?(ke.addVectors(pn.min,yr.min),pn.expandByPoint(ke),ke.addVectors(pn.max,yr.max),pn.expandByPoint(ke)):(pn.expandByPoint(yr.min),pn.expandByPoint(yr.max))}pn.getCenter(i);let o=0;for(let s=0,r=t.count;s<r;s++)ke.fromBufferAttribute(t,s),o=Math.max(o,i.distanceToSquared(ke));if(n)for(let s=0,r=n.length;s<r;s++){const a=n[s],c=this.morphTargetsRelative;for(let l=0,u=a.count;l<u;l++)ke.fromBufferAttribute(a,l),c&&(cs.fromBufferAttribute(t,l),ke.add(cs)),o=Math.max(o,i.distanceToSquared(ke))}this.boundingSphere.radius=Math.sqrt(o),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,n=this.attributes;if(t===null||n.position===void 0||n.normal===void 0||n.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const i=n.position,o=n.normal,s=n.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Dt(new Float32Array(4*i.count),4));const r=this.getAttribute("tangent"),a=[],c=[];for(let C=0;C<i.count;C++)a[C]=new N,c[C]=new N;const l=new N,u=new N,h=new N,f=new wt,d=new wt,p=new wt,m=new N,g=new N;function _(C,S,y){l.fromBufferAttribute(i,C),u.fromBufferAttribute(i,S),h.fromBufferAttribute(i,y),f.fromBufferAttribute(s,C),d.fromBufferAttribute(s,S),p.fromBufferAttribute(s,y),u.sub(l),h.sub(l),d.sub(f),p.sub(f);const P=1/(d.x*p.y-p.x*d.y);isFinite(P)&&(m.copy(u).multiplyScalar(p.y).addScaledVector(h,-d.y).multiplyScalar(P),g.copy(h).multiplyScalar(d.x).addScaledVector(u,-p.x).multiplyScalar(P),a[C].add(m),a[S].add(m),a[y].add(m),c[C].add(g),c[S].add(g),c[y].add(g))}let x=this.groups;x.length===0&&(x=[{start:0,count:t.count}]);for(let C=0,S=x.length;C<S;++C){const y=x[C],P=y.start,I=y.count;for(let L=P,U=P+I;L<U;L+=3)_(t.getX(L+0),t.getX(L+1),t.getX(L+2))}const v=new N,M=new N,b=new N,w=new N;function A(C){b.fromBufferAttribute(o,C),w.copy(b);const S=a[C];v.copy(S),v.sub(b.multiplyScalar(b.dot(S))).normalize(),M.crossVectors(w,S);const P=M.dot(c[C])<0?-1:1;r.setXYZW(C,v.x,v.y,v.z,P)}for(let C=0,S=x.length;C<S;++C){const y=x[C],P=y.start,I=y.count;for(let L=P,U=P+I;L<U;L+=3)A(t.getX(L+0)),A(t.getX(L+1)),A(t.getX(L+2))}}computeVertexNormals(){const t=this.index,n=this.getAttribute("position");if(n!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new Dt(new Float32Array(n.count*3),3),this.setAttribute("normal",i);else for(let f=0,d=i.count;f<d;f++)i.setXYZ(f,0,0,0);const o=new N,s=new N,r=new N,a=new N,c=new N,l=new N,u=new N,h=new N;if(t)for(let f=0,d=t.count;f<d;f+=3){const p=t.getX(f+0),m=t.getX(f+1),g=t.getX(f+2);o.fromBufferAttribute(n,p),s.fromBufferAttribute(n,m),r.fromBufferAttribute(n,g),u.subVectors(r,s),h.subVectors(o,s),u.cross(h),a.fromBufferAttribute(i,p),c.fromBufferAttribute(i,m),l.fromBufferAttribute(i,g),a.add(u),c.add(u),l.add(u),i.setXYZ(p,a.x,a.y,a.z),i.setXYZ(m,c.x,c.y,c.z),i.setXYZ(g,l.x,l.y,l.z)}else for(let f=0,d=n.count;f<d;f+=3)o.fromBufferAttribute(n,f+0),s.fromBufferAttribute(n,f+1),r.fromBufferAttribute(n,f+2),u.subVectors(r,s),h.subVectors(o,s),u.cross(h),i.setXYZ(f+0,u.x,u.y,u.z),i.setXYZ(f+1,u.x,u.y,u.z),i.setXYZ(f+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let n=0,i=t.count;n<i;n++)ke.fromBufferAttribute(t,n),ke.normalize(),t.setXYZ(n,ke.x,ke.y,ke.z)}toNonIndexed(){function t(a,c){const l=a.array,u=a.itemSize,h=a.normalized,f=new l.constructor(c.length*u);let d=0,p=0;for(let m=0,g=c.length;m<g;m++){a.isInterleavedBufferAttribute?d=c[m]*a.data.stride+a.offset:d=c[m]*u;for(let _=0;_<u;_++)f[p++]=l[d++]}return new Dt(f,u,h)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const n=new ce,i=this.index.array,o=this.attributes;for(const a in o){const c=o[a],l=t(c,i);n.setAttribute(a,l)}const s=this.morphAttributes;for(const a in s){const c=[],l=s[a];for(let u=0,h=l.length;u<h;u++){const f=l[u],d=t(f,i);c.push(d)}n.morphAttributes[a]=c}n.morphTargetsRelative=this.morphTargetsRelative;const r=this.groups;for(let a=0,c=r.length;a<c;a++){const l=r[a];n.addGroup(l.start,l.count,l.materialIndex)}return n}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const c=this.parameters;for(const l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};const n=this.index;n!==null&&(t.data.index={type:n.array.constructor.name,array:Array.prototype.slice.call(n.array)});const i=this.attributes;for(const c in i){const l=i[c];t.data.attributes[c]=l.toJSON(t.data)}const o={};let s=!1;for(const c in this.morphAttributes){const l=this.morphAttributes[c],u=[];for(let h=0,f=l.length;h<f;h++){const d=l[h];u.push(d.toJSON(t.data))}u.length>0&&(o[c]=u,s=!0)}s&&(t.data.morphAttributes=o,t.data.morphTargetsRelative=this.morphTargetsRelative);const r=this.groups;r.length>0&&(t.data.groups=JSON.parse(JSON.stringify(r)));const a=this.boundingSphere;return a!==null&&(t.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const n={};this.name=t.name;const i=t.index;i!==null&&this.setIndex(i.clone(n));const o=t.attributes;for(const l in o){const u=o[l];this.setAttribute(l,u.clone(n))}const s=t.morphAttributes;for(const l in s){const u=[],h=s[l];for(let f=0,d=h.length;f<d;f++)u.push(h[f].clone(n));this.morphAttributes[l]=u}this.morphTargetsRelative=t.morphTargetsRelative;const r=t.groups;for(let l=0,u=r.length;l<u;l++){const h=r[l];this.addGroup(h.start,h.count,h.materialIndex)}const a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());const c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const W0=new ne,Mo=new Jl,Za=new $o,V0=new N,Ja=new N,Qa=new N,ja=new N,Ku=new N,tc=new N,X0=new N,ec=new N;class Lt extends Ee{constructor(t=new ce,n=new Je){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}getVertexPosition(t,n){const i=this.geometry,o=i.attributes.position,s=i.morphAttributes.position,r=i.morphTargetsRelative;n.fromBufferAttribute(o,t);const a=this.morphTargetInfluences;if(s&&a){tc.set(0,0,0);for(let c=0,l=s.length;c<l;c++){const u=a[c],h=s[c];u!==0&&(Ku.fromBufferAttribute(h,t),r?tc.addScaledVector(Ku,u):tc.addScaledVector(Ku.sub(n),u))}n.add(tc)}return n}raycast(t,n){const i=this.geometry,o=this.material,s=this.matrixWorld;o!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Za.copy(i.boundingSphere),Za.applyMatrix4(s),Mo.copy(t.ray).recast(t.near),!(Za.containsPoint(Mo.origin)===!1&&(Mo.intersectSphere(Za,V0)===null||Mo.origin.distanceToSquared(V0)>(t.far-t.near)**2))&&(W0.copy(s).invert(),Mo.copy(t.ray).applyMatrix4(W0),!(i.boundingBox!==null&&Mo.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,n,Mo)))}_computeIntersections(t,n,i){let o;const s=this.geometry,r=this.material,a=s.index,c=s.attributes.position,l=s.attributes.uv,u=s.attributes.uv1,h=s.attributes.normal,f=s.groups,d=s.drawRange;if(a!==null)if(Array.isArray(r))for(let p=0,m=f.length;p<m;p++){const g=f[p],_=r[g.materialIndex],x=Math.max(g.start,d.start),v=Math.min(a.count,Math.min(g.start+g.count,d.start+d.count));for(let M=x,b=v;M<b;M+=3){const w=a.getX(M),A=a.getX(M+1),C=a.getX(M+2);o=nc(this,_,t,i,l,u,h,w,A,C),o&&(o.faceIndex=Math.floor(M/3),o.face.materialIndex=g.materialIndex,n.push(o))}}else{const p=Math.max(0,d.start),m=Math.min(a.count,d.start+d.count);for(let g=p,_=m;g<_;g+=3){const x=a.getX(g),v=a.getX(g+1),M=a.getX(g+2);o=nc(this,r,t,i,l,u,h,x,v,M),o&&(o.faceIndex=Math.floor(g/3),n.push(o))}}else if(c!==void 0)if(Array.isArray(r))for(let p=0,m=f.length;p<m;p++){const g=f[p],_=r[g.materialIndex],x=Math.max(g.start,d.start),v=Math.min(c.count,Math.min(g.start+g.count,d.start+d.count));for(let M=x,b=v;M<b;M+=3){const w=M,A=M+1,C=M+2;o=nc(this,_,t,i,l,u,h,w,A,C),o&&(o.faceIndex=Math.floor(M/3),o.face.materialIndex=g.materialIndex,n.push(o))}}else{const p=Math.max(0,d.start),m=Math.min(c.count,d.start+d.count);for(let g=p,_=m;g<_;g+=3){const x=g,v=g+1,M=g+2;o=nc(this,r,t,i,l,u,h,x,v,M),o&&(o.faceIndex=Math.floor(g/3),n.push(o))}}}}function Ow(e,t,n,i,o,s,r,a){let c;if(t.side===nn?c=i.intersectTriangle(r,s,o,!0,a):c=i.intersectTriangle(o,s,r,t.side===ro,a),c===null)return null;ec.copy(a),ec.applyMatrix4(e.matrixWorld);const l=n.ray.origin.distanceTo(ec);return l<n.near||l>n.far?null:{distance:l,point:ec.clone(),object:e}}function nc(e,t,n,i,o,s,r,a,c,l){e.getVertexPosition(a,Ja),e.getVertexPosition(c,Qa),e.getVertexPosition(l,ja);const u=Ow(e,t,n,i,Ja,Qa,ja,X0);if(u){const h=new N;Cn.getBarycoord(X0,Ja,Qa,ja,h),o&&(u.uv=Cn.getInterpolatedAttribute(o,a,c,l,h,new wt)),s&&(u.uv1=Cn.getInterpolatedAttribute(s,a,c,l,h,new wt)),r&&(u.normal=Cn.getInterpolatedAttribute(r,a,c,l,h,new N),u.normal.dot(i.direction)>0&&u.normal.multiplyScalar(-1));const f={a,b:c,c:l,normal:new N,materialIndex:0};Cn.getNormal(Ja,Qa,ja,f.normal),u.face=f,u.barycoord=h}return u}class Ko extends ce{constructor(t=1,n=1,i=1,o=1,s=1,r=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:n,depth:i,widthSegments:o,heightSegments:s,depthSegments:r};const a=this;o=Math.floor(o),s=Math.floor(s),r=Math.floor(r);const c=[],l=[],u=[],h=[];let f=0,d=0;p("z","y","x",-1,-1,i,n,t,r,s,0),p("z","y","x",1,-1,i,n,-t,r,s,1),p("x","z","y",1,1,t,i,n,o,r,2),p("x","z","y",1,-1,t,i,-n,o,r,3),p("x","y","z",1,-1,t,n,i,o,s,4),p("x","y","z",-1,-1,t,n,-i,o,s,5),this.setIndex(c),this.setAttribute("position",new Kt(l,3)),this.setAttribute("normal",new Kt(u,3)),this.setAttribute("uv",new Kt(h,2));function p(m,g,_,x,v,M,b,w,A,C,S){const y=M/A,P=b/C,I=M/2,L=b/2,U=w/2,V=A+1,H=C+1;let X=0,k=0;const tt=new N;for(let ot=0;ot<H;ot++){const lt=ot*P-L;for(let Tt=0;Tt<V;Tt++){const bt=Tt*y-I;tt[m]=bt*x,tt[g]=lt*v,tt[_]=U,l.push(tt.x,tt.y,tt.z),tt[m]=0,tt[g]=0,tt[_]=w>0?1:-1,u.push(tt.x,tt.y,tt.z),h.push(Tt/A),h.push(1-ot/C),X+=1}}for(let ot=0;ot<C;ot++)for(let lt=0;lt<A;lt++){const Tt=f+lt+V*ot,bt=f+lt+V*(ot+1),Y=f+(lt+1)+V*(ot+1),q=f+(lt+1)+V*ot;c.push(Tt,bt,q),c.push(bt,Y,q),k+=6}a.addGroup(d,k,S),d+=k,f+=X}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ko(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function Zs(e){const t={};for(const n in e){t[n]={};for(const i in e[n]){const o=e[n][i];o&&(o.isColor||o.isMatrix3||o.isMatrix4||o.isVector2||o.isVector3||o.isVector4||o.isTexture||o.isQuaternion)?o.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[n][i]=null):t[n][i]=o.clone():Array.isArray(o)?t[n][i]=o.slice():t[n][i]=o}}return t}function tn(e){const t={};for(let n=0;n<e.length;n++){const i=Zs(e[n]);for(const o in i)t[o]=i[o]}return t}function Uw(e){const t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function Hx(e){const t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:ee.workingColorSpace}const Fw={clone:Zs,merge:tn};var Bw=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,kw=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class Xn extends Di{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Bw,this.fragmentShader=kw,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Zs(t.uniforms),this.uniformsGroups=Uw(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const n=super.toJSON(t);n.glslVersion=this.glslVersion,n.uniforms={};for(const o in this.uniforms){const r=this.uniforms[o].value;r&&r.isTexture?n.uniforms[o]={type:"t",value:r.toJSON(t).uuid}:r&&r.isColor?n.uniforms[o]={type:"c",value:r.getHex()}:r&&r.isVector2?n.uniforms[o]={type:"v2",value:r.toArray()}:r&&r.isVector3?n.uniforms[o]={type:"v3",value:r.toArray()}:r&&r.isVector4?n.uniforms[o]={type:"v4",value:r.toArray()}:r&&r.isMatrix3?n.uniforms[o]={type:"m3",value:r.toArray()}:r&&r.isMatrix4?n.uniforms[o]={type:"m4",value:r.toArray()}:n.uniforms[o]={value:r}}Object.keys(this.defines).length>0&&(n.defines=this.defines),n.vertexShader=this.vertexShader,n.fragmentShader=this.fragmentShader,n.lights=this.lights,n.clipping=this.clipping;const i={};for(const o in this.extensions)this.extensions[o]===!0&&(i[o]=!0);return Object.keys(i).length>0&&(n.extensions=i),n}}class zx extends Ee{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ne,this.projectionMatrix=new ne,this.projectionMatrixInverse=new ne,this.coordinateSystem=Si}copy(t,n){return super.copy(t,n),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,n){super.updateWorldMatrix(t,n),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const Gi=new N,Y0=new wt,$0=new wt;class ln extends zx{constructor(t=50,n=1,i=.1,o=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=o,this.focus=10,this.aspect=n,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const n=.5*this.getFilmHeight()/t;this.fov=da*2*Math.atan(n),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(jr*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return da*2*Math.atan(Math.tan(jr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,n,i){Gi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Gi.x,Gi.y).multiplyScalar(-t/Gi.z),Gi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(Gi.x,Gi.y).multiplyScalar(-t/Gi.z)}getViewSize(t,n){return this.getViewBounds(t,Y0,$0),n.subVectors($0,Y0)}setViewOffset(t,n,i,o,s,r){this.aspect=t/n,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=o,this.view.width=s,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let n=t*Math.tan(jr*.5*this.fov)/this.zoom,i=2*n,o=this.aspect*i,s=-.5*o;const r=this.view;if(this.view!==null&&this.view.enabled){const c=r.fullWidth,l=r.fullHeight;s+=r.offsetX*o/c,n-=r.offsetY*i/l,o*=r.width/c,i*=r.height/l}const a=this.filmOffset;a!==0&&(s+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+o,n,n-i,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.fov=this.fov,n.object.zoom=this.zoom,n.object.near=this.near,n.object.far=this.far,n.object.focus=this.focus,n.object.aspect=this.aspect,this.view!==null&&(n.object.view=Object.assign({},this.view)),n.object.filmGauge=this.filmGauge,n.object.filmOffset=this.filmOffset,n}}const ls=-90,us=1;class Hw extends Ee{constructor(t,n,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;const o=new ln(ls,us,t,n);o.layers=this.layers,this.add(o);const s=new ln(ls,us,t,n);s.layers=this.layers,this.add(s);const r=new ln(ls,us,t,n);r.layers=this.layers,this.add(r);const a=new ln(ls,us,t,n);a.layers=this.layers,this.add(a);const c=new ln(ls,us,t,n);c.layers=this.layers,this.add(c);const l=new ln(ls,us,t,n);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){const t=this.coordinateSystem,n=this.children.concat(),[i,o,s,r,a,c]=n;for(const l of n)this.remove(l);if(t===Si)i.up.set(0,1,0),i.lookAt(1,0,0),o.up.set(0,1,0),o.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),r.up.set(0,0,1),r.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===ol)i.up.set(0,-1,0),i.lookAt(-1,0,0),o.up.set(0,-1,0),o.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),r.up.set(0,0,-1),r.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const l of n)this.add(l),l.updateMatrixWorld()}update(t,n){this.parent===null&&this.updateMatrixWorld();const{renderTarget:i,activeMipmapLevel:o}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[s,r,a,c,l,u]=this.children,h=t.getRenderTarget(),f=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),p=t.xr.enabled;t.xr.enabled=!1;const m=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,o),t.render(n,s),t.setRenderTarget(i,1,o),t.render(n,r),t.setRenderTarget(i,2,o),t.render(n,a),t.setRenderTarget(i,3,o),t.render(n,c),t.setRenderTarget(i,4,o),t.render(n,l),i.texture.generateMipmaps=m,t.setRenderTarget(i,5,o),t.render(n,u),t.setRenderTarget(h,f,d),t.xr.enabled=p,i.texture.needsPMREMUpdate=!0}}class Gx extends We{constructor(t,n,i,o,s,r,a,c,l,u){t=t!==void 0?t:[],n=n!==void 0?n:Ys,super(t,n,i,o,s,r,a,c,l,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class zw extends ao{constructor(t=1,n={}){super(t,t,n),this.isWebGLCubeRenderTarget=!0;const i={width:t,height:t,depth:1},o=[i,i,i,i,i,i];this.texture=new Gx(o,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=n.generateMipmaps!==void 0?n.generateMipmaps:!1,this.texture.minFilter=n.minFilter!==void 0?n.minFilter:Ae}fromEquirectangularTexture(t,n){this.texture.type=n.type,this.texture.colorSpace=n.colorSpace,this.texture.generateMipmaps=n.generateMipmaps,this.texture.minFilter=n.minFilter,this.texture.magFilter=n.magFilter;const i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},o=new Ko(5,5,5),s=new Xn({name:"CubemapFromEquirect",uniforms:Zs(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:nn,blending:no});s.uniforms.tEquirect.value=n;const r=new Lt(o,s),a=n.minFilter;return n.minFilter===yi&&(n.minFilter=Ae),new Hw(1,10,this).update(t,r),n.minFilter=a,r.geometry.dispose(),r.material.dispose(),this}clear(t,n,i,o){const s=t.getRenderTarget();for(let r=0;r<6;r++)t.setRenderTarget(this,r),t.clear(n,i,o);t.setRenderTarget(s)}}const qu=new N,Gw=new N,Ww=new Wt;class bo{constructor(t=new N(1,0,0),n=0){this.isPlane=!0,this.normal=t,this.constant=n}set(t,n){return this.normal.copy(t),this.constant=n,this}setComponents(t,n,i,o){return this.normal.set(t,n,i),this.constant=o,this}setFromNormalAndCoplanarPoint(t,n){return this.normal.copy(t),this.constant=-n.dot(this.normal),this}setFromCoplanarPoints(t,n,i){const o=qu.subVectors(i,n).cross(Gw.subVectors(t,n)).normalize();return this.setFromNormalAndCoplanarPoint(o,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,n){return n.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,n){const i=t.delta(qu),o=this.normal.dot(i);if(o===0)return this.distanceToPoint(t.start)===0?n.copy(t.start):null;const s=-(t.start.dot(this.normal)+this.constant)/o;return s<0||s>1?null:n.copy(t.start).addScaledVector(i,s)}intersectsLine(t){const n=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return n<0&&i>0||i<0&&n>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,n){const i=n||Ww.getNormalMatrix(t),o=this.coplanarPoint(qu).applyMatrix4(t),s=this.normal.applyMatrix3(i).normalize();return this.constant=-o.dot(s),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const vo=new $o,ic=new N;class op{constructor(t=new bo,n=new bo,i=new bo,o=new bo,s=new bo,r=new bo){this.planes=[t,n,i,o,s,r]}set(t,n,i,o,s,r){const a=this.planes;return a[0].copy(t),a[1].copy(n),a[2].copy(i),a[3].copy(o),a[4].copy(s),a[5].copy(r),this}copy(t){const n=this.planes;for(let i=0;i<6;i++)n[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,n=Si){const i=this.planes,o=t.elements,s=o[0],r=o[1],a=o[2],c=o[3],l=o[4],u=o[5],h=o[6],f=o[7],d=o[8],p=o[9],m=o[10],g=o[11],_=o[12],x=o[13],v=o[14],M=o[15];if(i[0].setComponents(c-s,f-l,g-d,M-_).normalize(),i[1].setComponents(c+s,f+l,g+d,M+_).normalize(),i[2].setComponents(c+r,f+u,g+p,M+x).normalize(),i[3].setComponents(c-r,f-u,g-p,M-x).normalize(),i[4].setComponents(c-a,f-h,g-m,M-v).normalize(),n===Si)i[5].setComponents(c+a,f+h,g+m,M+v).normalize();else if(n===ol)i[5].setComponents(a,h,m,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+n);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),vo.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const n=t.geometry;n.boundingSphere===null&&n.computeBoundingSphere(),vo.copy(n.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(vo)}intersectsSprite(t){return vo.center.set(0,0,0),vo.radius=.7071067811865476,vo.applyMatrix4(t.matrixWorld),this.intersectsSphere(vo)}intersectsSphere(t){const n=this.planes,i=t.center,o=-t.radius;for(let s=0;s<6;s++)if(n[s].distanceToPoint(i)<o)return!1;return!0}intersectsBox(t){const n=this.planes;for(let i=0;i<6;i++){const o=n[i];if(ic.x=o.normal.x>0?t.max.x:t.min.x,ic.y=o.normal.y>0?t.max.y:t.min.y,ic.z=o.normal.z>0?t.max.z:t.min.z,o.distanceToPoint(ic)<0)return!1}return!0}containsPoint(t){const n=this.planes;for(let i=0;i<6;i++)if(n[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function Wx(){let e=null,t=!1,n=null,i=null;function o(s,r){n(s,r),i=e.requestAnimationFrame(o)}return{start:function(){t!==!0&&n!==null&&(i=e.requestAnimationFrame(o),t=!0)},stop:function(){e.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(s){n=s},setContext:function(s){e=s}}}function Vw(e){const t=new WeakMap;function n(a,c){const l=a.array,u=a.usage,h=l.byteLength,f=e.createBuffer();e.bindBuffer(c,f),e.bufferData(c,l,u),a.onUploadCallback();let d;if(l instanceof Float32Array)d=e.FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?d=e.HALF_FLOAT:d=e.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=e.SHORT;else if(l instanceof Uint32Array)d=e.UNSIGNED_INT;else if(l instanceof Int32Array)d=e.INT;else if(l instanceof Int8Array)d=e.BYTE;else if(l instanceof Uint8Array)d=e.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=e.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:h}}function i(a,c,l){const u=c.array,h=c.updateRanges;if(e.bindBuffer(l,a),h.length===0)e.bufferSubData(l,0,u);else{h.sort((d,p)=>d.start-p.start);let f=0;for(let d=1;d<h.length;d++){const p=h[f],m=h[d];m.start<=p.start+p.count+1?p.count=Math.max(p.count,m.start+m.count-p.start):(++f,h[f]=m)}h.length=f+1;for(let d=0,p=h.length;d<p;d++){const m=h[d];e.bufferSubData(l,m.start*u.BYTES_PER_ELEMENT,u,m.start,m.count)}c.clearUpdateRanges()}c.onUploadCallback()}function o(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function s(a){a.isInterleavedBufferAttribute&&(a=a.data);const c=t.get(a);c&&(e.deleteBuffer(c.buffer),t.delete(a))}function r(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const u=t.get(a);(!u||u.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const l=t.get(a);if(l===void 0)t.set(a,n(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(l.buffer,a,c),l.version=a.version}}return{get:o,remove:s,update:r}}class Ni extends ce{constructor(t=1,n=1,i=1,o=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:n,widthSegments:i,heightSegments:o};const s=t/2,r=n/2,a=Math.floor(i),c=Math.floor(o),l=a+1,u=c+1,h=t/a,f=n/c,d=[],p=[],m=[],g=[];for(let _=0;_<u;_++){const x=_*f-r;for(let v=0;v<l;v++){const M=v*h-s;p.push(M,-x,0),m.push(0,0,1),g.push(v/a),g.push(1-_/c)}}for(let _=0;_<c;_++)for(let x=0;x<a;x++){const v=x+l*_,M=x+l*(_+1),b=x+1+l*(_+1),w=x+1+l*_;d.push(v,M,w),d.push(M,b,w)}this.setIndex(d),this.setAttribute("position",new Kt(p,3)),this.setAttribute("normal",new Kt(m,3)),this.setAttribute("uv",new Kt(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Ni(t.width,t.height,t.widthSegments,t.heightSegments)}}var Xw=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Yw=`#ifdef USE_ALPHAHASH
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
#endif`,$w=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Kw=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,qw=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Zw=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Jw=`#ifdef USE_AOMAP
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
#endif`,Qw=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,jw=`#ifdef USE_BATCHING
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
#endif`,tT=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,eT=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,nT=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,iT=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,oT=`#ifdef USE_IRIDESCENCE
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
#endif`,sT=`#ifdef USE_BUMPMAP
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
#endif`,rT=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,aT=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,cT=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,lT=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,uT=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,hT=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,fT=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,dT=`#if defined( USE_COLOR_ALPHA )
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
#endif`,pT=`#define PI 3.141592653589793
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
} // validated`,mT=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,gT=`vec3 transformedNormal = objectNormal;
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
#endif`,_T=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,xT=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,MT=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,vT=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,yT="gl_FragColor = linearToOutputTexel( gl_FragColor );",ST=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,ET=`#ifdef USE_ENVMAP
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
#endif`,wT=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,TT=`#ifdef USE_ENVMAP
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
#endif`,AT=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,bT=`#ifdef USE_ENVMAP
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
#endif`,RT=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,CT=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,PT=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,IT=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,LT=`#ifdef USE_GRADIENTMAP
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
}`,DT=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,NT=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,OT=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,UT=`uniform bool receiveShadow;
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
#endif`,FT=`#ifdef USE_ENVMAP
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
#endif`,BT=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,kT=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,HT=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,zT=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,GT=`PhysicalMaterial material;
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
#endif`,WT=`struct PhysicalMaterial {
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
}`,VT=`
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
#endif`,XT=`#if defined( RE_IndirectDiffuse )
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
#endif`,YT=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,$T=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,KT=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,qT=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ZT=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,JT=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,QT=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,jT=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,tA=`#if defined( USE_POINTS_UV )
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
#endif`,eA=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,nA=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,iA=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,oA=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,sA=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,rA=`#ifdef USE_MORPHTARGETS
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
#endif`,aA=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,cA=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,lA=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,uA=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,hA=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,fA=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,dA=`#ifdef USE_NORMALMAP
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
#endif`,pA=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,mA=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,gA=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,_A=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,xA=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,MA=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,vA=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,yA=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,SA=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,EA=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,wA=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,TA=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,AA=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,bA=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,RA=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,CA=`float getShadowMask() {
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
}`,PA=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,IA=`#ifdef USE_SKINNING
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
#endif`,LA=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,DA=`#ifdef USE_SKINNING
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
#endif`,NA=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,OA=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,UA=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,FA=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,BA=`#ifdef USE_TRANSMISSION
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
#endif`,kA=`#ifdef USE_TRANSMISSION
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
#endif`,HA=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,zA=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,GA=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,WA=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const VA=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,XA=`uniform sampler2D t2D;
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
}`,YA=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,$A=`#ifdef ENVMAP_TYPE_CUBE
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
}`,KA=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,qA=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ZA=`#include <common>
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
}`,JA=`#if DEPTH_PACKING == 3200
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
}`,QA=`#define DISTANCE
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
}`,jA=`#define DISTANCE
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
}`,t2=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,e2=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,n2=`uniform float scale;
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
}`,i2=`uniform vec3 diffuse;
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
}`,o2=`#include <common>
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
}`,s2=`uniform vec3 diffuse;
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
}`,r2=`#define LAMBERT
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
}`,a2=`#define LAMBERT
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
}`,c2=`#define MATCAP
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
}`,l2=`#define MATCAP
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
}`,u2=`#define NORMAL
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
}`,h2=`#define NORMAL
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
}`,f2=`#define PHONG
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
}`,d2=`#define PHONG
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
}`,p2=`#define STANDARD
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
}`,m2=`#define STANDARD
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
}`,g2=`#define TOON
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
}`,_2=`#define TOON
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
}`,x2=`uniform float size;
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
}`,M2=`uniform vec3 diffuse;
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
}`,v2=`#include <common>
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
}`,y2=`uniform vec3 color;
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
}`,S2=`uniform float rotation;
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
}`,E2=`uniform vec3 diffuse;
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
}`,Yt={alphahash_fragment:Xw,alphahash_pars_fragment:Yw,alphamap_fragment:$w,alphamap_pars_fragment:Kw,alphatest_fragment:qw,alphatest_pars_fragment:Zw,aomap_fragment:Jw,aomap_pars_fragment:Qw,batching_pars_vertex:jw,batching_vertex:tT,begin_vertex:eT,beginnormal_vertex:nT,bsdfs:iT,iridescence_fragment:oT,bumpmap_pars_fragment:sT,clipping_planes_fragment:rT,clipping_planes_pars_fragment:aT,clipping_planes_pars_vertex:cT,clipping_planes_vertex:lT,color_fragment:uT,color_pars_fragment:hT,color_pars_vertex:fT,color_vertex:dT,common:pT,cube_uv_reflection_fragment:mT,defaultnormal_vertex:gT,displacementmap_pars_vertex:_T,displacementmap_vertex:xT,emissivemap_fragment:MT,emissivemap_pars_fragment:vT,colorspace_fragment:yT,colorspace_pars_fragment:ST,envmap_fragment:ET,envmap_common_pars_fragment:wT,envmap_pars_fragment:TT,envmap_pars_vertex:AT,envmap_physical_pars_fragment:FT,envmap_vertex:bT,fog_vertex:RT,fog_pars_vertex:CT,fog_fragment:PT,fog_pars_fragment:IT,gradientmap_pars_fragment:LT,lightmap_pars_fragment:DT,lights_lambert_fragment:NT,lights_lambert_pars_fragment:OT,lights_pars_begin:UT,lights_toon_fragment:BT,lights_toon_pars_fragment:kT,lights_phong_fragment:HT,lights_phong_pars_fragment:zT,lights_physical_fragment:GT,lights_physical_pars_fragment:WT,lights_fragment_begin:VT,lights_fragment_maps:XT,lights_fragment_end:YT,logdepthbuf_fragment:$T,logdepthbuf_pars_fragment:KT,logdepthbuf_pars_vertex:qT,logdepthbuf_vertex:ZT,map_fragment:JT,map_pars_fragment:QT,map_particle_fragment:jT,map_particle_pars_fragment:tA,metalnessmap_fragment:eA,metalnessmap_pars_fragment:nA,morphinstance_vertex:iA,morphcolor_vertex:oA,morphnormal_vertex:sA,morphtarget_pars_vertex:rA,morphtarget_vertex:aA,normal_fragment_begin:cA,normal_fragment_maps:lA,normal_pars_fragment:uA,normal_pars_vertex:hA,normal_vertex:fA,normalmap_pars_fragment:dA,clearcoat_normal_fragment_begin:pA,clearcoat_normal_fragment_maps:mA,clearcoat_pars_fragment:gA,iridescence_pars_fragment:_A,opaque_fragment:xA,packing:MA,premultiplied_alpha_fragment:vA,project_vertex:yA,dithering_fragment:SA,dithering_pars_fragment:EA,roughnessmap_fragment:wA,roughnessmap_pars_fragment:TA,shadowmap_pars_fragment:AA,shadowmap_pars_vertex:bA,shadowmap_vertex:RA,shadowmask_pars_fragment:CA,skinbase_vertex:PA,skinning_pars_vertex:IA,skinning_vertex:LA,skinnormal_vertex:DA,specularmap_fragment:NA,specularmap_pars_fragment:OA,tonemapping_fragment:UA,tonemapping_pars_fragment:FA,transmission_fragment:BA,transmission_pars_fragment:kA,uv_pars_fragment:HA,uv_pars_vertex:zA,uv_vertex:GA,worldpos_vertex:WA,background_vert:VA,background_frag:XA,backgroundCube_vert:YA,backgroundCube_frag:$A,cube_vert:KA,cube_frag:qA,depth_vert:ZA,depth_frag:JA,distanceRGBA_vert:QA,distanceRGBA_frag:jA,equirect_vert:t2,equirect_frag:e2,linedashed_vert:n2,linedashed_frag:i2,meshbasic_vert:o2,meshbasic_frag:s2,meshlambert_vert:r2,meshlambert_frag:a2,meshmatcap_vert:c2,meshmatcap_frag:l2,meshnormal_vert:u2,meshnormal_frag:h2,meshphong_vert:f2,meshphong_frag:d2,meshphysical_vert:p2,meshphysical_frag:m2,meshtoon_vert:g2,meshtoon_frag:_2,points_vert:x2,points_frag:M2,shadow_vert:v2,shadow_frag:y2,sprite_vert:S2,sprite_frag:E2},rt={common:{diffuse:{value:new Q(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Wt},alphaMap:{value:null},alphaMapTransform:{value:new Wt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Wt}},envmap:{envMap:{value:null},envMapRotation:{value:new Wt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Wt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Wt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Wt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Wt},normalScale:{value:new wt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Wt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Wt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Wt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Wt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Q(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Q(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Wt},alphaTest:{value:0},uvTransform:{value:new Wt}},sprite:{diffuse:{value:new Q(16777215)},opacity:{value:1},center:{value:new wt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Wt},alphaMap:{value:null},alphaMapTransform:{value:new Wt},alphaTest:{value:0}}},Qn={basic:{uniforms:tn([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.fog]),vertexShader:Yt.meshbasic_vert,fragmentShader:Yt.meshbasic_frag},lambert:{uniforms:tn([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,rt.lights,{emissive:{value:new Q(0)}}]),vertexShader:Yt.meshlambert_vert,fragmentShader:Yt.meshlambert_frag},phong:{uniforms:tn([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,rt.lights,{emissive:{value:new Q(0)},specular:{value:new Q(1118481)},shininess:{value:30}}]),vertexShader:Yt.meshphong_vert,fragmentShader:Yt.meshphong_frag},standard:{uniforms:tn([rt.common,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.roughnessmap,rt.metalnessmap,rt.fog,rt.lights,{emissive:{value:new Q(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Yt.meshphysical_vert,fragmentShader:Yt.meshphysical_frag},toon:{uniforms:tn([rt.common,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.gradientmap,rt.fog,rt.lights,{emissive:{value:new Q(0)}}]),vertexShader:Yt.meshtoon_vert,fragmentShader:Yt.meshtoon_frag},matcap:{uniforms:tn([rt.common,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,{matcap:{value:null}}]),vertexShader:Yt.meshmatcap_vert,fragmentShader:Yt.meshmatcap_frag},points:{uniforms:tn([rt.points,rt.fog]),vertexShader:Yt.points_vert,fragmentShader:Yt.points_frag},dashed:{uniforms:tn([rt.common,rt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Yt.linedashed_vert,fragmentShader:Yt.linedashed_frag},depth:{uniforms:tn([rt.common,rt.displacementmap]),vertexShader:Yt.depth_vert,fragmentShader:Yt.depth_frag},normal:{uniforms:tn([rt.common,rt.bumpmap,rt.normalmap,rt.displacementmap,{opacity:{value:1}}]),vertexShader:Yt.meshnormal_vert,fragmentShader:Yt.meshnormal_frag},sprite:{uniforms:tn([rt.sprite,rt.fog]),vertexShader:Yt.sprite_vert,fragmentShader:Yt.sprite_frag},background:{uniforms:{uvTransform:{value:new Wt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Yt.background_vert,fragmentShader:Yt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Wt}},vertexShader:Yt.backgroundCube_vert,fragmentShader:Yt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Yt.cube_vert,fragmentShader:Yt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Yt.equirect_vert,fragmentShader:Yt.equirect_frag},distanceRGBA:{uniforms:tn([rt.common,rt.displacementmap,{referencePosition:{value:new N},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Yt.distanceRGBA_vert,fragmentShader:Yt.distanceRGBA_frag},shadow:{uniforms:tn([rt.lights,rt.fog,{color:{value:new Q(0)},opacity:{value:1}}]),vertexShader:Yt.shadow_vert,fragmentShader:Yt.shadow_frag}};Qn.physical={uniforms:tn([Qn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Wt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Wt},clearcoatNormalScale:{value:new wt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Wt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Wt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Wt},sheen:{value:0},sheenColor:{value:new Q(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Wt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Wt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Wt},transmissionSamplerSize:{value:new wt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Wt},attenuationDistance:{value:0},attenuationColor:{value:new Q(0)},specularColor:{value:new Q(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Wt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Wt},anisotropyVector:{value:new wt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Wt}}]),vertexShader:Yt.meshphysical_vert,fragmentShader:Yt.meshphysical_frag};const oc={r:0,b:0,g:0},yo=new Vn,w2=new ne;function T2(e,t,n,i,o,s,r){const a=new Q(0);let c=s===!0?0:1,l,u,h=null,f=0,d=null;function p(x){let v=x.isScene===!0?x.background:null;return v&&v.isTexture&&(v=(x.backgroundBlurriness>0?n:t).get(v)),v}function m(x){let v=!1;const M=p(x);M===null?_(a,c):M&&M.isColor&&(_(M,1),v=!0);const b=e.xr.getEnvironmentBlendMode();b==="additive"?i.buffers.color.setClear(0,0,0,1,r):b==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,r),(e.autoClear||v)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function g(x,v){const M=p(v);M&&(M.isCubeTexture||M.mapping===ql)?(u===void 0&&(u=new Lt(new Ko(1,1,1),new Xn({name:"BackgroundCubeMaterial",uniforms:Zs(Qn.backgroundCube.uniforms),vertexShader:Qn.backgroundCube.vertexShader,fragmentShader:Qn.backgroundCube.fragmentShader,side:nn,depthTest:!1,depthWrite:!1,fog:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(b,w,A){this.matrixWorld.copyPosition(A.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),o.update(u)),yo.copy(v.backgroundRotation),yo.x*=-1,yo.y*=-1,yo.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(yo.y*=-1,yo.z*=-1),u.material.uniforms.envMap.value=M,u.material.uniforms.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(w2.makeRotationFromEuler(yo)),u.material.toneMapped=ee.getTransfer(M.colorSpace)!==pe,(h!==M||f!==M.version||d!==e.toneMapping)&&(u.material.needsUpdate=!0,h=M,f=M.version,d=e.toneMapping),u.layers.enableAll(),x.unshift(u,u.geometry,u.material,0,0,null)):M&&M.isTexture&&(l===void 0&&(l=new Lt(new Ni(2,2),new Xn({name:"BackgroundMaterial",uniforms:Zs(Qn.background.uniforms),vertexShader:Qn.background.vertexShader,fragmentShader:Qn.background.fragmentShader,side:ro,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),o.update(l)),l.material.uniforms.t2D.value=M,l.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,l.material.toneMapped=ee.getTransfer(M.colorSpace)!==pe,M.matrixAutoUpdate===!0&&M.updateMatrix(),l.material.uniforms.uvTransform.value.copy(M.matrix),(h!==M||f!==M.version||d!==e.toneMapping)&&(l.material.needsUpdate=!0,h=M,f=M.version,d=e.toneMapping),l.layers.enableAll(),x.unshift(l,l.geometry,l.material,0,0,null))}function _(x,v){x.getRGB(oc,Hx(e)),i.buffers.color.setClear(oc.r,oc.g,oc.b,v,r)}return{getClearColor:function(){return a},setClearColor:function(x,v=1){a.set(x),c=v,_(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(x){c=x,_(a,c)},render:m,addToRenderList:g}}function A2(e,t){const n=e.getParameter(e.MAX_VERTEX_ATTRIBS),i={},o=f(null);let s=o,r=!1;function a(y,P,I,L,U){let V=!1;const H=h(L,I,P);s!==H&&(s=H,l(s.object)),V=d(y,L,I,U),V&&p(y,L,I,U),U!==null&&t.update(U,e.ELEMENT_ARRAY_BUFFER),(V||r)&&(r=!1,M(y,P,I,L),U!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(U).buffer))}function c(){return e.createVertexArray()}function l(y){return e.bindVertexArray(y)}function u(y){return e.deleteVertexArray(y)}function h(y,P,I){const L=I.wireframe===!0;let U=i[y.id];U===void 0&&(U={},i[y.id]=U);let V=U[P.id];V===void 0&&(V={},U[P.id]=V);let H=V[L];return H===void 0&&(H=f(c()),V[L]=H),H}function f(y){const P=[],I=[],L=[];for(let U=0;U<n;U++)P[U]=0,I[U]=0,L[U]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:P,enabledAttributes:I,attributeDivisors:L,object:y,attributes:{},index:null}}function d(y,P,I,L){const U=s.attributes,V=P.attributes;let H=0;const X=I.getAttributes();for(const k in X)if(X[k].location>=0){const ot=U[k];let lt=V[k];if(lt===void 0&&(k==="instanceMatrix"&&y.instanceMatrix&&(lt=y.instanceMatrix),k==="instanceColor"&&y.instanceColor&&(lt=y.instanceColor)),ot===void 0||ot.attribute!==lt||lt&&ot.data!==lt.data)return!0;H++}return s.attributesNum!==H||s.index!==L}function p(y,P,I,L){const U={},V=P.attributes;let H=0;const X=I.getAttributes();for(const k in X)if(X[k].location>=0){let ot=V[k];ot===void 0&&(k==="instanceMatrix"&&y.instanceMatrix&&(ot=y.instanceMatrix),k==="instanceColor"&&y.instanceColor&&(ot=y.instanceColor));const lt={};lt.attribute=ot,ot&&ot.data&&(lt.data=ot.data),U[k]=lt,H++}s.attributes=U,s.attributesNum=H,s.index=L}function m(){const y=s.newAttributes;for(let P=0,I=y.length;P<I;P++)y[P]=0}function g(y){_(y,0)}function _(y,P){const I=s.newAttributes,L=s.enabledAttributes,U=s.attributeDivisors;I[y]=1,L[y]===0&&(e.enableVertexAttribArray(y),L[y]=1),U[y]!==P&&(e.vertexAttribDivisor(y,P),U[y]=P)}function x(){const y=s.newAttributes,P=s.enabledAttributes;for(let I=0,L=P.length;I<L;I++)P[I]!==y[I]&&(e.disableVertexAttribArray(I),P[I]=0)}function v(y,P,I,L,U,V,H){H===!0?e.vertexAttribIPointer(y,P,I,U,V):e.vertexAttribPointer(y,P,I,L,U,V)}function M(y,P,I,L){m();const U=L.attributes,V=I.getAttributes(),H=P.defaultAttributeValues;for(const X in V){const k=V[X];if(k.location>=0){let tt=U[X];if(tt===void 0&&(X==="instanceMatrix"&&y.instanceMatrix&&(tt=y.instanceMatrix),X==="instanceColor"&&y.instanceColor&&(tt=y.instanceColor)),tt!==void 0){const ot=tt.normalized,lt=tt.itemSize,Tt=t.get(tt);if(Tt===void 0)continue;const bt=Tt.buffer,Y=Tt.type,q=Tt.bytesPerElement,ut=Y===e.INT||Y===e.UNSIGNED_INT||tt.gpuType===Kd;if(tt.isInterleavedBufferAttribute){const st=tt.data,vt=st.stride,Rt=tt.offset;if(st.isInstancedInterleavedBuffer){for(let Ot=0;Ot<k.locationSize;Ot++)_(k.location+Ot,st.meshPerAttribute);y.isInstancedMesh!==!0&&L._maxInstanceCount===void 0&&(L._maxInstanceCount=st.meshPerAttribute*st.count)}else for(let Ot=0;Ot<k.locationSize;Ot++)g(k.location+Ot);e.bindBuffer(e.ARRAY_BUFFER,bt);for(let Ot=0;Ot<k.locationSize;Ot++)v(k.location+Ot,lt/k.locationSize,Y,ot,vt*q,(Rt+lt/k.locationSize*Ot)*q,ut)}else{if(tt.isInstancedBufferAttribute){for(let st=0;st<k.locationSize;st++)_(k.location+st,tt.meshPerAttribute);y.isInstancedMesh!==!0&&L._maxInstanceCount===void 0&&(L._maxInstanceCount=tt.meshPerAttribute*tt.count)}else for(let st=0;st<k.locationSize;st++)g(k.location+st);e.bindBuffer(e.ARRAY_BUFFER,bt);for(let st=0;st<k.locationSize;st++)v(k.location+st,lt/k.locationSize,Y,ot,lt*q,lt/k.locationSize*st*q,ut)}}else if(H!==void 0){const ot=H[X];if(ot!==void 0)switch(ot.length){case 2:e.vertexAttrib2fv(k.location,ot);break;case 3:e.vertexAttrib3fv(k.location,ot);break;case 4:e.vertexAttrib4fv(k.location,ot);break;default:e.vertexAttrib1fv(k.location,ot)}}}}x()}function b(){C();for(const y in i){const P=i[y];for(const I in P){const L=P[I];for(const U in L)u(L[U].object),delete L[U];delete P[I]}delete i[y]}}function w(y){if(i[y.id]===void 0)return;const P=i[y.id];for(const I in P){const L=P[I];for(const U in L)u(L[U].object),delete L[U];delete P[I]}delete i[y.id]}function A(y){for(const P in i){const I=i[P];if(I[y.id]===void 0)continue;const L=I[y.id];for(const U in L)u(L[U].object),delete L[U];delete I[y.id]}}function C(){S(),r=!0,s!==o&&(s=o,l(s.object))}function S(){o.geometry=null,o.program=null,o.wireframe=!1}return{setup:a,reset:C,resetDefaultState:S,dispose:b,releaseStatesOfGeometry:w,releaseStatesOfProgram:A,initAttributes:m,enableAttribute:g,disableUnusedAttributes:x}}function b2(e,t,n){let i;function o(l){i=l}function s(l,u){e.drawArrays(i,l,u),n.update(u,i,1)}function r(l,u,h){h!==0&&(e.drawArraysInstanced(i,l,u,h),n.update(u,i,h))}function a(l,u,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,u,0,h);let d=0;for(let p=0;p<h;p++)d+=u[p];n.update(d,i,1)}function c(l,u,h,f){if(h===0)return;const d=t.get("WEBGL_multi_draw");if(d===null)for(let p=0;p<l.length;p++)r(l[p],u[p],f[p]);else{d.multiDrawArraysInstancedWEBGL(i,l,0,u,0,f,0,h);let p=0;for(let m=0;m<h;m++)p+=u[m]*f[m];n.update(p,i,1)}}this.setMode=o,this.render=s,this.renderInstances=r,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function R2(e,t,n,i){let o;function s(){if(o!==void 0)return o;if(t.has("EXT_texture_filter_anisotropic")===!0){const A=t.get("EXT_texture_filter_anisotropic");o=e.getParameter(A.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else o=0;return o}function r(A){return!(A!==qe&&i.convert(A)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(A){const C=A===lr&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(A!==li&&i.convert(A)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)&&A!==ti&&!C)}function c(A){if(A==="highp"){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return"highp";A="mediump"}return A==="mediump"&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=n.precision!==void 0?n.precision:"highp";const u=c(l);u!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",u,"instead."),l=u);const h=n.logarithmicDepthBuffer===!0,f=n.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),d=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),p=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),x=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),v=e.getParameter(e.MAX_VARYING_VECTORS),M=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),b=p>0,w=e.getParameter(e.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:s,getMaxPrecision:c,textureFormatReadable:r,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:h,reverseDepthBuffer:f,maxTextures:d,maxVertexTextures:p,maxTextureSize:m,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:x,maxVaryings:v,maxFragmentUniforms:M,vertexTextures:b,maxSamples:w}}function C2(e){const t=this;let n=null,i=0,o=!1,s=!1;const r=new bo,a=new Wt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(h,f){const d=h.length!==0||f||i!==0||o;return o=f,i=h.length,d},this.beginShadows=function(){s=!0,u(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(h,f){n=u(h,f,0)},this.setState=function(h,f,d){const p=h.clippingPlanes,m=h.clipIntersection,g=h.clipShadows,_=e.get(h);if(!o||p===null||p.length===0||s&&!g)s?u(null):l();else{const x=s?0:i,v=x*4;let M=_.clippingState||null;c.value=M,M=u(p,f,v,d);for(let b=0;b!==v;++b)M[b]=n[b];_.clippingState=M,this.numIntersection=m?this.numPlanes:0,this.numPlanes+=x}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function u(h,f,d,p){const m=h!==null?h.length:0;let g=null;if(m!==0){if(g=c.value,p!==!0||g===null){const _=d+m*4,x=f.matrixWorldInverse;a.getNormalMatrix(x),(g===null||g.length<_)&&(g=new Float32Array(_));for(let v=0,M=d;v!==m;++v,M+=4)r.copy(h[v]).applyMatrix4(x,a),r.normal.toArray(g,M),g[M+3]=r.constant}c.value=g,c.needsUpdate=!0}return t.numPlanes=m,t.numIntersection=0,g}}function P2(e){let t=new WeakMap;function n(r,a){return a===pf?r.mapping=Ys:a===mf&&(r.mapping=$s),r}function i(r){if(r&&r.isTexture){const a=r.mapping;if(a===pf||a===mf)if(t.has(r)){const c=t.get(r).texture;return n(c,r.mapping)}else{const c=r.image;if(c&&c.height>0){const l=new zw(c.height);return l.fromEquirectangularTexture(e,r),t.set(r,l),r.addEventListener("dispose",o),n(l.texture,r.mapping)}else return null}}return r}function o(r){const a=r.target;a.removeEventListener("dispose",o);const c=t.get(a);c!==void 0&&(t.delete(a),c.dispose())}function s(){t=new WeakMap}return{get:i,dispose:s}}class sp extends zx{constructor(t=-1,n=1,i=1,o=-1,s=.1,r=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=n,this.top=i,this.bottom=o,this.near=s,this.far=r,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,n,i,o,s,r){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=o,this.view.width=s,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),n=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,o=(this.top+this.bottom)/2;let s=i-t,r=i+t,a=o+n,c=o-n;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=l*this.view.offsetX,r=s+l*this.view.width,a-=u*this.view.offsetY,c=a-u*this.view.height}this.projectionMatrix.makeOrthographic(s,r,a,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.zoom=this.zoom,n.object.left=this.left,n.object.right=this.right,n.object.top=this.top,n.object.bottom=this.bottom,n.object.near=this.near,n.object.far=this.far,this.view!==null&&(n.object.view=Object.assign({},this.view)),n}}const As=4,K0=[.125,.215,.35,.446,.526,.582],Po=20,Zu=new sp,q0=new Q;let Ju=null,Qu=0,ju=0,th=!1;const Ro=(1+Math.sqrt(5))/2,hs=1/Ro,Z0=[new N(-Ro,hs,0),new N(Ro,hs,0),new N(-hs,0,Ro),new N(hs,0,Ro),new N(0,Ro,-hs),new N(0,Ro,hs),new N(-1,1,-1),new N(1,1,-1),new N(-1,1,1),new N(1,1,1)];class Vf{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,n=0,i=.1,o=100){Ju=this._renderer.getRenderTarget(),Qu=this._renderer.getActiveCubeFace(),ju=this._renderer.getActiveMipmapLevel(),th=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(t,i,o,s),n>0&&this._blur(s,0,0,n),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(t,n=null){return this._fromTexture(t,n)}fromCubemap(t,n=null){return this._fromTexture(t,n)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=j0(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Q0(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Ju,Qu,ju),this._renderer.xr.enabled=th,t.scissorTest=!1,sc(t,0,0,t.width,t.height)}_fromTexture(t,n){t.mapping===Ys||t.mapping===$s?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Ju=this._renderer.getRenderTarget(),Qu=this._renderer.getActiveCubeFace(),ju=this._renderer.getActiveMipmapLevel(),th=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const i=n||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),n=4*this._cubeSize,i={magFilter:Ae,minFilter:Ae,generateMipmaps:!1,type:lr,format:qe,colorSpace:ur,depthBuffer:!1},o=J0(t,n,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==n){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=J0(t,n,i);const{_lodMax:s}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=I2(s)),this._blurMaterial=L2(s,t,n)}return o}_compileMaterial(t){const n=new Lt(this._lodPlanes[0],t);this._renderer.compile(n,Zu)}_sceneToCubeUV(t,n,i,o){const a=new ln(90,1,n,i),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],u=this._renderer,h=u.autoClear,f=u.toneMapping;u.getClearColor(q0),u.toneMapping=io,u.autoClear=!1;const d=new Je({name:"PMREM.Background",side:nn,depthWrite:!1,depthTest:!1}),p=new Lt(new Ko,d);let m=!1;const g=t.background;g?g.isColor&&(d.color.copy(g),t.background=null,m=!0):(d.color.copy(q0),m=!0);for(let _=0;_<6;_++){const x=_%3;x===0?(a.up.set(0,c[_],0),a.lookAt(l[_],0,0)):x===1?(a.up.set(0,0,c[_]),a.lookAt(0,l[_],0)):(a.up.set(0,c[_],0),a.lookAt(0,0,l[_]));const v=this._cubeSize;sc(o,x*v,_>2?v:0,v,v),u.setRenderTarget(o),m&&u.render(p,a),u.render(t,a)}p.geometry.dispose(),p.material.dispose(),u.toneMapping=f,u.autoClear=h,t.background=g}_textureToCubeUV(t,n){const i=this._renderer,o=t.mapping===Ys||t.mapping===$s;o?(this._cubemapMaterial===null&&(this._cubemapMaterial=j0()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Q0());const s=o?this._cubemapMaterial:this._equirectMaterial,r=new Lt(this._lodPlanes[0],s),a=s.uniforms;a.envMap.value=t;const c=this._cubeSize;sc(n,0,0,3*c,2*c),i.setRenderTarget(n),i.render(r,Zu)}_applyPMREM(t){const n=this._renderer,i=n.autoClear;n.autoClear=!1;const o=this._lodPlanes.length;for(let s=1;s<o;s++){const r=Math.sqrt(this._sigmas[s]*this._sigmas[s]-this._sigmas[s-1]*this._sigmas[s-1]),a=Z0[(o-s-1)%Z0.length];this._blur(t,s-1,s,r,a)}n.autoClear=i}_blur(t,n,i,o,s){const r=this._pingPongRenderTarget;this._halfBlur(t,r,n,i,o,"latitudinal",s),this._halfBlur(r,t,i,i,o,"longitudinal",s)}_halfBlur(t,n,i,o,s,r,a){const c=this._renderer,l=this._blurMaterial;r!=="latitudinal"&&r!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const u=3,h=new Lt(this._lodPlanes[o],l),f=l.uniforms,d=this._sizeLods[i]-1,p=isFinite(s)?Math.PI/(2*d):2*Math.PI/(2*Po-1),m=s/p,g=isFinite(s)?1+Math.floor(u*m):Po;g>Po&&console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${Po}`);const _=[];let x=0;for(let A=0;A<Po;++A){const C=A/m,S=Math.exp(-C*C/2);_.push(S),A===0?x+=S:A<g&&(x+=2*S)}for(let A=0;A<_.length;A++)_[A]=_[A]/x;f.envMap.value=t.texture,f.samples.value=g,f.weights.value=_,f.latitudinal.value=r==="latitudinal",a&&(f.poleAxis.value=a);const{_lodMax:v}=this;f.dTheta.value=p,f.mipInt.value=v-i;const M=this._sizeLods[o],b=3*M*(o>v-As?o-v+As:0),w=4*(this._cubeSize-M);sc(n,b,w,3*M,2*M),c.setRenderTarget(n),c.render(h,Zu)}}function I2(e){const t=[],n=[],i=[];let o=e;const s=e-As+1+K0.length;for(let r=0;r<s;r++){const a=Math.pow(2,o);n.push(a);let c=1/a;r>e-As?c=K0[r-e+As-1]:r===0&&(c=0),i.push(c);const l=1/(a-2),u=-l,h=1+l,f=[u,u,h,u,h,h,u,u,h,h,u,h],d=6,p=6,m=3,g=2,_=1,x=new Float32Array(m*p*d),v=new Float32Array(g*p*d),M=new Float32Array(_*p*d);for(let w=0;w<d;w++){const A=w%3*2/3-1,C=w>2?0:-1,S=[A,C,0,A+2/3,C,0,A+2/3,C+1,0,A,C,0,A+2/3,C+1,0,A,C+1,0];x.set(S,m*p*w),v.set(f,g*p*w);const y=[w,w,w,w,w,w];M.set(y,_*p*w)}const b=new ce;b.setAttribute("position",new Dt(x,m)),b.setAttribute("uv",new Dt(v,g)),b.setAttribute("faceIndex",new Dt(M,_)),t.push(b),o>As&&o--}return{lodPlanes:t,sizeLods:n,sigmas:i}}function J0(e,t,n){const i=new ao(e,t,n);return i.texture.mapping=ql,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function sc(e,t,n,i,o){e.viewport.set(t,n,i,o),e.scissor.set(t,n,i,o)}function L2(e,t,n){const i=new Float32Array(Po),o=new N(0,1,0);return new Xn({name:"SphericalGaussianBlur",defines:{n:Po,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:o}},vertexShader:rp(),fragmentShader:`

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
		`,blending:no,depthTest:!1,depthWrite:!1})}function Q0(){return new Xn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:rp(),fragmentShader:`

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
		`,blending:no,depthTest:!1,depthWrite:!1})}function j0(){return new Xn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:rp(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:no,depthTest:!1,depthWrite:!1})}function rp(){return`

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
	`}function D2(e){let t=new WeakMap,n=null;function i(a){if(a&&a.isTexture){const c=a.mapping,l=c===pf||c===mf,u=c===Ys||c===$s;if(l||u){let h=t.get(a);const f=h!==void 0?h.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==f)return n===null&&(n=new Vf(e)),h=l?n.fromEquirectangular(a,h):n.fromCubemap(a,h),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),h.texture;if(h!==void 0)return h.texture;{const d=a.image;return l&&d&&d.height>0||u&&d&&o(d)?(n===null&&(n=new Vf(e)),h=l?n.fromEquirectangular(a):n.fromCubemap(a),h.texture.pmremVersion=a.pmremVersion,t.set(a,h),a.addEventListener("dispose",s),h.texture):null}}}return a}function o(a){let c=0;const l=6;for(let u=0;u<l;u++)a[u]!==void 0&&c++;return c===l}function s(a){const c=a.target;c.removeEventListener("dispose",s);const l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function r(){t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:r}}function N2(e){const t={};function n(i){if(t[i]!==void 0)return t[i];let o;switch(i){case"WEBGL_depth_texture":o=e.getExtension("WEBGL_depth_texture")||e.getExtension("MOZ_WEBGL_depth_texture")||e.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":o=e.getExtension("EXT_texture_filter_anisotropic")||e.getExtension("MOZ_EXT_texture_filter_anisotropic")||e.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":o=e.getExtension("WEBGL_compressed_texture_s3tc")||e.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":o=e.getExtension("WEBGL_compressed_texture_pvrtc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:o=e.getExtension(i)}return t[i]=o,o}return{has:function(i){return n(i)!==null},init:function(){n("EXT_color_buffer_float"),n("WEBGL_clip_cull_distance"),n("OES_texture_float_linear"),n("EXT_color_buffer_half_float"),n("WEBGL_multisampled_render_to_texture"),n("WEBGL_render_shared_exponent")},get:function(i){const o=n(i);return o===null&&Vr("THREE.WebGLRenderer: "+i+" extension not supported."),o}}}function O2(e,t,n,i){const o={},s=new WeakMap;function r(h){const f=h.target;f.index!==null&&t.remove(f.index);for(const p in f.attributes)t.remove(f.attributes[p]);for(const p in f.morphAttributes){const m=f.morphAttributes[p];for(let g=0,_=m.length;g<_;g++)t.remove(m[g])}f.removeEventListener("dispose",r),delete o[f.id];const d=s.get(f);d&&(t.remove(d),s.delete(f)),i.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,n.memory.geometries--}function a(h,f){return o[f.id]===!0||(f.addEventListener("dispose",r),o[f.id]=!0,n.memory.geometries++),f}function c(h){const f=h.attributes;for(const p in f)t.update(f[p],e.ARRAY_BUFFER);const d=h.morphAttributes;for(const p in d){const m=d[p];for(let g=0,_=m.length;g<_;g++)t.update(m[g],e.ARRAY_BUFFER)}}function l(h){const f=[],d=h.index,p=h.attributes.position;let m=0;if(d!==null){const x=d.array;m=d.version;for(let v=0,M=x.length;v<M;v+=3){const b=x[v+0],w=x[v+1],A=x[v+2];f.push(b,w,w,A,A,b)}}else if(p!==void 0){const x=p.array;m=p.version;for(let v=0,M=x.length/3-1;v<M;v+=3){const b=v+0,w=v+1,A=v+2;f.push(b,w,w,A,A,b)}}else return;const g=new(Nx(f)?kx:Bx)(f,1);g.version=m;const _=s.get(h);_&&t.remove(_),s.set(h,g)}function u(h){const f=s.get(h);if(f){const d=h.index;d!==null&&f.version<d.version&&l(h)}else l(h);return s.get(h)}return{get:a,update:c,getWireframeAttribute:u}}function U2(e,t,n){let i;function o(f){i=f}let s,r;function a(f){s=f.type,r=f.bytesPerElement}function c(f,d){e.drawElements(i,d,s,f*r),n.update(d,i,1)}function l(f,d,p){p!==0&&(e.drawElementsInstanced(i,d,s,f*r,p),n.update(d,i,p))}function u(f,d,p){if(p===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,d,0,s,f,0,p);let g=0;for(let _=0;_<p;_++)g+=d[_];n.update(g,i,1)}function h(f,d,p,m){if(p===0)return;const g=t.get("WEBGL_multi_draw");if(g===null)for(let _=0;_<f.length;_++)l(f[_]/r,d[_],m[_]);else{g.multiDrawElementsInstancedWEBGL(i,d,0,s,f,0,m,0,p);let _=0;for(let x=0;x<p;x++)_+=d[x]*m[x];n.update(_,i,1)}}this.setMode=o,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=u,this.renderMultiDrawInstances=h}function F2(e){const t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function i(s,r,a){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=a*(s/3);break;case e.LINES:n.lines+=a*(s/2);break;case e.LINE_STRIP:n.lines+=a*(s-1);break;case e.LINE_LOOP:n.lines+=a*s;break;case e.POINTS:n.points+=a*s;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",r);break}}function o(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:o,update:i}}function B2(e,t,n){const i=new WeakMap,o=new he;function s(r,a,c){const l=r.morphTargetInfluences,u=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,h=u!==void 0?u.length:0;let f=i.get(a);if(f===void 0||f.count!==h){let S=function(){A.dispose(),i.delete(a),a.removeEventListener("dispose",S)};f!==void 0&&f.texture.dispose();const d=a.morphAttributes.position!==void 0,p=a.morphAttributes.normal!==void 0,m=a.morphAttributes.color!==void 0,g=a.morphAttributes.position||[],_=a.morphAttributes.normal||[],x=a.morphAttributes.color||[];let v=0;d===!0&&(v=1),p===!0&&(v=2),m===!0&&(v=3);let M=a.attributes.position.count*v,b=1;M>t.maxTextureSize&&(b=Math.ceil(M/t.maxTextureSize),M=t.maxTextureSize);const w=new Float32Array(M*b*4*h),A=new Ux(w,M,b,h);A.type=ti,A.needsUpdate=!0;const C=v*4;for(let y=0;y<h;y++){const P=g[y],I=_[y],L=x[y],U=M*b*4*y;for(let V=0;V<P.count;V++){const H=V*C;d===!0&&(o.fromBufferAttribute(P,V),w[U+H+0]=o.x,w[U+H+1]=o.y,w[U+H+2]=o.z,w[U+H+3]=0),p===!0&&(o.fromBufferAttribute(I,V),w[U+H+4]=o.x,w[U+H+5]=o.y,w[U+H+6]=o.z,w[U+H+7]=0),m===!0&&(o.fromBufferAttribute(L,V),w[U+H+8]=o.x,w[U+H+9]=o.y,w[U+H+10]=o.z,w[U+H+11]=L.itemSize===4?o.w:1)}}f={count:h,texture:A,size:new wt(M,b)},i.set(a,f),a.addEventListener("dispose",S)}if(r.isInstancedMesh===!0&&r.morphTexture!==null)c.getUniforms().setValue(e,"morphTexture",r.morphTexture,n);else{let d=0;for(let m=0;m<l.length;m++)d+=l[m];const p=a.morphTargetsRelative?1:1-d;c.getUniforms().setValue(e,"morphTargetBaseInfluence",p),c.getUniforms().setValue(e,"morphTargetInfluences",l)}c.getUniforms().setValue(e,"morphTargetsTexture",f.texture,n),c.getUniforms().setValue(e,"morphTargetsTextureSize",f.size)}return{update:s}}function k2(e,t,n,i){let o=new WeakMap;function s(c){const l=i.render.frame,u=c.geometry,h=t.get(c,u);if(o.get(h)!==l&&(t.update(h),o.set(h,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),o.get(c)!==l&&(n.update(c.instanceMatrix,e.ARRAY_BUFFER),c.instanceColor!==null&&n.update(c.instanceColor,e.ARRAY_BUFFER),o.set(c,l))),c.isSkinnedMesh){const f=c.skeleton;o.get(f)!==l&&(f.update(),o.set(f,l))}return h}function r(){o=new WeakMap}function a(c){const l=c.target;l.removeEventListener("dispose",a),n.remove(l.instanceMatrix),l.instanceColor!==null&&n.remove(l.instanceColor)}return{update:s,dispose:r}}class Vx extends We{constructor(t,n,i,o,s,r,a,c,l,u=Os){if(u!==Os&&u!==qs)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&u===Os&&(i=Go),i===void 0&&u===qs&&(i=Ks),super(null,o,s,r,a,c,u,i,l),this.isDepthTexture=!0,this.image={width:t,height:n},this.magFilter=a!==void 0?a:on,this.minFilter=c!==void 0?c:on,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){const n=super.toJSON(t);return this.compareFunction!==null&&(n.compareFunction=this.compareFunction),n}}const Xx=new We,tm=new Vx(1,1),Yx=new Ux,$x=new Tw,Kx=new Gx,em=[],nm=[],im=new Float32Array(16),om=new Float32Array(9),sm=new Float32Array(4);function fr(e,t,n){const i=e[0];if(i<=0||i>0)return e;const o=t*n;let s=em[o];if(s===void 0&&(s=new Float32Array(o),em[o]=s),t!==0){i.toArray(s,0);for(let r=1,a=0;r!==t;++r)a+=n,e[r].toArray(s,a)}return s}function Ue(e,t){if(e.length!==t.length)return!1;for(let n=0,i=e.length;n<i;n++)if(e[n]!==t[n])return!1;return!0}function Fe(e,t){for(let n=0,i=t.length;n<i;n++)e[n]=t[n]}function Ql(e,t){let n=nm[t];n===void 0&&(n=new Int32Array(t),nm[t]=n);for(let i=0;i!==t;++i)n[i]=e.allocateTextureUnit();return n}function H2(e,t){const n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function z2(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ue(n,t))return;e.uniform2fv(this.addr,t),Fe(n,t)}}function G2(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(Ue(n,t))return;e.uniform3fv(this.addr,t),Fe(n,t)}}function W2(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ue(n,t))return;e.uniform4fv(this.addr,t),Fe(n,t)}}function V2(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ue(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Fe(n,t)}else{if(Ue(n,i))return;sm.set(i),e.uniformMatrix2fv(this.addr,!1,sm),Fe(n,i)}}function X2(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ue(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Fe(n,t)}else{if(Ue(n,i))return;om.set(i),e.uniformMatrix3fv(this.addr,!1,om),Fe(n,i)}}function Y2(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(Ue(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Fe(n,t)}else{if(Ue(n,i))return;im.set(i),e.uniformMatrix4fv(this.addr,!1,im),Fe(n,i)}}function $2(e,t){const n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function K2(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ue(n,t))return;e.uniform2iv(this.addr,t),Fe(n,t)}}function q2(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ue(n,t))return;e.uniform3iv(this.addr,t),Fe(n,t)}}function Z2(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ue(n,t))return;e.uniform4iv(this.addr,t),Fe(n,t)}}function J2(e,t){const n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function Q2(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ue(n,t))return;e.uniform2uiv(this.addr,t),Fe(n,t)}}function j2(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ue(n,t))return;e.uniform3uiv(this.addr,t),Fe(n,t)}}function tb(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ue(n,t))return;e.uniform4uiv(this.addr,t),Fe(n,t)}}function eb(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o);let s;this.type===e.SAMPLER_2D_SHADOW?(tm.compareFunction=Dx,s=tm):s=Xx,n.setTexture2D(t||s,o)}function nb(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTexture3D(t||$x,o)}function ib(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTextureCube(t||Kx,o)}function ob(e,t,n){const i=this.cache,o=n.allocateTextureUnit();i[0]!==o&&(e.uniform1i(this.addr,o),i[0]=o),n.setTexture2DArray(t||Yx,o)}function sb(e){switch(e){case 5126:return H2;case 35664:return z2;case 35665:return G2;case 35666:return W2;case 35674:return V2;case 35675:return X2;case 35676:return Y2;case 5124:case 35670:return $2;case 35667:case 35671:return K2;case 35668:case 35672:return q2;case 35669:case 35673:return Z2;case 5125:return J2;case 36294:return Q2;case 36295:return j2;case 36296:return tb;case 35678:case 36198:case 36298:case 36306:case 35682:return eb;case 35679:case 36299:case 36307:return nb;case 35680:case 36300:case 36308:case 36293:return ib;case 36289:case 36303:case 36311:case 36292:return ob}}function rb(e,t){e.uniform1fv(this.addr,t)}function ab(e,t){const n=fr(t,this.size,2);e.uniform2fv(this.addr,n)}function cb(e,t){const n=fr(t,this.size,3);e.uniform3fv(this.addr,n)}function lb(e,t){const n=fr(t,this.size,4);e.uniform4fv(this.addr,n)}function ub(e,t){const n=fr(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function hb(e,t){const n=fr(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function fb(e,t){const n=fr(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function db(e,t){e.uniform1iv(this.addr,t)}function pb(e,t){e.uniform2iv(this.addr,t)}function mb(e,t){e.uniform3iv(this.addr,t)}function gb(e,t){e.uniform4iv(this.addr,t)}function _b(e,t){e.uniform1uiv(this.addr,t)}function xb(e,t){e.uniform2uiv(this.addr,t)}function Mb(e,t){e.uniform3uiv(this.addr,t)}function vb(e,t){e.uniform4uiv(this.addr,t)}function yb(e,t,n){const i=this.cache,o=t.length,s=Ql(n,o);Ue(i,s)||(e.uniform1iv(this.addr,s),Fe(i,s));for(let r=0;r!==o;++r)n.setTexture2D(t[r]||Xx,s[r])}function Sb(e,t,n){const i=this.cache,o=t.length,s=Ql(n,o);Ue(i,s)||(e.uniform1iv(this.addr,s),Fe(i,s));for(let r=0;r!==o;++r)n.setTexture3D(t[r]||$x,s[r])}function Eb(e,t,n){const i=this.cache,o=t.length,s=Ql(n,o);Ue(i,s)||(e.uniform1iv(this.addr,s),Fe(i,s));for(let r=0;r!==o;++r)n.setTextureCube(t[r]||Kx,s[r])}function wb(e,t,n){const i=this.cache,o=t.length,s=Ql(n,o);Ue(i,s)||(e.uniform1iv(this.addr,s),Fe(i,s));for(let r=0;r!==o;++r)n.setTexture2DArray(t[r]||Yx,s[r])}function Tb(e){switch(e){case 5126:return rb;case 35664:return ab;case 35665:return cb;case 35666:return lb;case 35674:return ub;case 35675:return hb;case 35676:return fb;case 5124:case 35670:return db;case 35667:case 35671:return pb;case 35668:case 35672:return mb;case 35669:case 35673:return gb;case 5125:return _b;case 36294:return xb;case 36295:return Mb;case 36296:return vb;case 35678:case 36198:case 36298:case 36306:case 35682:return yb;case 35679:case 36299:case 36307:return Sb;case 35680:case 36300:case 36308:case 36293:return Eb;case 36289:case 36303:case 36311:case 36292:return wb}}class Ab{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.setValue=sb(n.type)}}class bb{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.size=n.size,this.setValue=Tb(n.type)}}class Rb{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,n,i){const o=this.seq;for(let s=0,r=o.length;s!==r;++s){const a=o[s];a.setValue(t,n[a.id],i)}}}const eh=/(\w+)(\])?(\[|\.)?/g;function rm(e,t){e.seq.push(t),e.map[t.id]=t}function Cb(e,t,n){const i=e.name,o=i.length;for(eh.lastIndex=0;;){const s=eh.exec(i),r=eh.lastIndex;let a=s[1];const c=s[2]==="]",l=s[3];if(c&&(a=a|0),l===void 0||l==="["&&r+2===o){rm(n,l===void 0?new Ab(a,e,t):new bb(a,e,t));break}else{let h=n.map[a];h===void 0&&(h=new Rb(a),rm(n,h)),n=h}}}class $c{constructor(t,n){this.seq=[],this.map={};const i=t.getProgramParameter(n,t.ACTIVE_UNIFORMS);for(let o=0;o<i;++o){const s=t.getActiveUniform(n,o),r=t.getUniformLocation(n,s.name);Cb(s,r,this)}}setValue(t,n,i,o){const s=this.map[n];s!==void 0&&s.setValue(t,i,o)}setOptional(t,n,i){const o=n[i];o!==void 0&&this.setValue(t,i,o)}static upload(t,n,i,o){for(let s=0,r=n.length;s!==r;++s){const a=n[s],c=i[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,o)}}static seqWithValue(t,n){const i=[];for(let o=0,s=t.length;o!==s;++o){const r=t[o];r.id in n&&i.push(r)}return i}}function am(e,t,n){const i=e.createShader(t);return e.shaderSource(i,n),e.compileShader(i),i}const Pb=37297;let Ib=0;function Lb(e,t){const n=e.split(`
`),i=[],o=Math.max(t-6,0),s=Math.min(t+6,n.length);for(let r=o;r<s;r++){const a=r+1;i.push(`${a===t?">":" "} ${a}: ${n[r]}`)}return i.join(`
`)}const cm=new Wt;function Db(e){ee._getMatrix(cm,ee.workingColorSpace,e);const t=`mat3( ${cm.elements.map(n=>n.toFixed(4))} )`;switch(ee.getTransfer(e)){case Zl:return[t,"LinearTransferOETF"];case pe:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",e),[t,"LinearTransferOETF"]}}function lm(e,t,n){const i=e.getShaderParameter(t,e.COMPILE_STATUS),o=e.getShaderInfoLog(t).trim();if(i&&o==="")return"";const s=/ERROR: 0:(\d+)/.exec(o);if(s){const r=parseInt(s[1]);return n.toUpperCase()+`

`+o+`

`+Lb(e.getShaderSource(t),r)}else return o}function Nb(e,t){const n=Db(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,"}"].join(`
`)}function Ob(e,t){let n;switch(t){case UE:n="Linear";break;case FE:n="Reinhard";break;case BE:n="Cineon";break;case Sx:n="ACESFilmic";break;case HE:n="AgX";break;case zE:n="Neutral";break;case kE:n="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),n="Linear"}return"vec3 "+e+"( vec3 color ) { return "+n+"ToneMapping( color ); }"}const rc=new N;function Ub(){ee.getLuminanceCoefficients(rc);const e=rc.x.toFixed(4),t=rc.y.toFixed(4),n=rc.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${e}, ${t}, ${n} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Fb(e){return[e.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",e.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Xr).join(`
`)}function Bb(e){const t=[];for(const n in e){const i=e[n];i!==!1&&t.push("#define "+n+" "+i)}return t.join(`
`)}function kb(e,t){const n={},i=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let o=0;o<i;o++){const s=e.getActiveAttrib(t,o),r=s.name;let a=1;s.type===e.FLOAT_MAT2&&(a=2),s.type===e.FLOAT_MAT3&&(a=3),s.type===e.FLOAT_MAT4&&(a=4),n[r]={type:s.type,location:e.getAttribLocation(t,r),locationSize:a}}return n}function Xr(e){return e!==""}function um(e,t){const n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function hm(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const Hb=/^[ \t]*#include +<([\w\d./]+)>/gm;function Xf(e){return e.replace(Hb,Gb)}const zb=new Map;function Gb(e,t){let n=Yt[t];if(n===void 0){const i=zb.get(t);if(i!==void 0)n=Yt[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return Xf(n)}const Wb=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function fm(e){return e.replace(Wb,Vb)}function Vb(e,t,n,i){let o="";for(let s=parseInt(t);s<parseInt(n);s++)o+=i.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return o}function dm(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}function Xb(e){let t="SHADOWMAP_TYPE_BASIC";return e.shadowMapType===yx?t="SHADOWMAP_TYPE_PCF":e.shadowMapType===mE?t="SHADOWMAP_TYPE_PCF_SOFT":e.shadowMapType===xi&&(t="SHADOWMAP_TYPE_VSM"),t}function Yb(e){let t="ENVMAP_TYPE_CUBE";if(e.envMap)switch(e.envMapMode){case Ys:case $s:t="ENVMAP_TYPE_CUBE";break;case ql:t="ENVMAP_TYPE_CUBE_UV";break}return t}function $b(e){let t="ENVMAP_MODE_REFLECTION";if(e.envMap)switch(e.envMapMode){case $s:t="ENVMAP_MODE_REFRACTION";break}return t}function Kb(e){let t="ENVMAP_BLENDING_NONE";if(e.envMap)switch(e.combine){case $d:t="ENVMAP_BLENDING_MULTIPLY";break;case NE:t="ENVMAP_BLENDING_MIX";break;case OE:t="ENVMAP_BLENDING_ADD";break}return t}function qb(e){const t=e.envMapCubeUVHeight;if(t===null)return null;const n=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,n),112)),texelHeight:i,maxMip:n}}function Zb(e,t,n,i){const o=e.getContext(),s=n.defines;let r=n.vertexShader,a=n.fragmentShader;const c=Xb(n),l=Yb(n),u=$b(n),h=Kb(n),f=qb(n),d=Fb(n),p=Bb(s),m=o.createProgram();let g,_,x=n.glslVersion?"#version "+n.glslVersion+`
`:"";n.isRawShaderMaterial?(g=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p].filter(Xr).join(`
`),g.length>0&&(g+=`
`),_=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p].filter(Xr).join(`
`),_.length>0&&(_+=`
`)):(g=[dm(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p,n.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",n.batching?"#define USE_BATCHING":"",n.batchingColor?"#define USE_BATCHING_COLOR":"",n.instancing?"#define USE_INSTANCING":"",n.instancingColor?"#define USE_INSTANCING_COLOR":"",n.instancingMorph?"#define USE_INSTANCING_MORPH":"",n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+u:"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.displacementMap?"#define USE_DISPLACEMENTMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.mapUv?"#define MAP_UV "+n.mapUv:"",n.alphaMapUv?"#define ALPHAMAP_UV "+n.alphaMapUv:"",n.lightMapUv?"#define LIGHTMAP_UV "+n.lightMapUv:"",n.aoMapUv?"#define AOMAP_UV "+n.aoMapUv:"",n.emissiveMapUv?"#define EMISSIVEMAP_UV "+n.emissiveMapUv:"",n.bumpMapUv?"#define BUMPMAP_UV "+n.bumpMapUv:"",n.normalMapUv?"#define NORMALMAP_UV "+n.normalMapUv:"",n.displacementMapUv?"#define DISPLACEMENTMAP_UV "+n.displacementMapUv:"",n.metalnessMapUv?"#define METALNESSMAP_UV "+n.metalnessMapUv:"",n.roughnessMapUv?"#define ROUGHNESSMAP_UV "+n.roughnessMapUv:"",n.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+n.anisotropyMapUv:"",n.clearcoatMapUv?"#define CLEARCOATMAP_UV "+n.clearcoatMapUv:"",n.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+n.clearcoatNormalMapUv:"",n.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+n.clearcoatRoughnessMapUv:"",n.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+n.iridescenceMapUv:"",n.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+n.iridescenceThicknessMapUv:"",n.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+n.sheenColorMapUv:"",n.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+n.sheenRoughnessMapUv:"",n.specularMapUv?"#define SPECULARMAP_UV "+n.specularMapUv:"",n.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+n.specularColorMapUv:"",n.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+n.specularIntensityMapUv:"",n.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+n.transmissionMapUv:"",n.thicknessMapUv?"#define THICKNESSMAP_UV "+n.thicknessMapUv:"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.flatShading?"#define FLAT_SHADED":"",n.skinning?"#define USE_SKINNING":"",n.morphTargets?"#define USE_MORPHTARGETS":"",n.morphNormals&&n.flatShading===!1?"#define USE_MORPHNORMALS":"",n.morphColors?"#define USE_MORPHCOLORS":"",n.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+n.morphTextureStride:"",n.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+n.morphTargetsCount:"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.sizeAttenuation?"#define USE_SIZEATTENUATION":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Xr).join(`
`),_=[dm(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,p,n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",n.map?"#define USE_MAP":"",n.matcap?"#define USE_MATCAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+l:"",n.envMap?"#define "+u:"",n.envMap?"#define "+h:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoat?"#define USE_CLEARCOAT":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.dispersion?"#define USE_DISPERSION":"",n.iridescence?"#define USE_IRIDESCENCE":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaTest?"#define USE_ALPHATEST":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.sheen?"#define USE_SHEEN":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors||n.instancingColor||n.batchingColor?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.gradientMap?"#define USE_GRADIENTMAP":"",n.flatShading?"#define FLAT_SHADED":"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",n.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",n.toneMapping!==io?"#define TONE_MAPPING":"",n.toneMapping!==io?Yt.tonemapping_pars_fragment:"",n.toneMapping!==io?Ob("toneMapping",n.toneMapping):"",n.dithering?"#define DITHERING":"",n.opaque?"#define OPAQUE":"",Yt.colorspace_pars_fragment,Nb("linearToOutputTexel",n.outputColorSpace),Ub(),n.useDepthPacking?"#define DEPTH_PACKING "+n.depthPacking:"",`
`].filter(Xr).join(`
`)),r=Xf(r),r=um(r,n),r=hm(r,n),a=Xf(a),a=um(a,n),a=hm(a,n),r=fm(r),a=fm(a),n.isRawShaderMaterial!==!0&&(x=`#version 300 es
`,g=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,_=["#define varying in",n.glslVersion===A0?"":"layout(location = 0) out highp vec4 pc_fragColor;",n.glslVersion===A0?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+_);const v=x+g+r,M=x+_+a,b=am(o,o.VERTEX_SHADER,v),w=am(o,o.FRAGMENT_SHADER,M);o.attachShader(m,b),o.attachShader(m,w),n.index0AttributeName!==void 0?o.bindAttribLocation(m,0,n.index0AttributeName):n.morphTargets===!0&&o.bindAttribLocation(m,0,"position"),o.linkProgram(m);function A(P){if(e.debug.checkShaderErrors){const I=o.getProgramInfoLog(m).trim(),L=o.getShaderInfoLog(b).trim(),U=o.getShaderInfoLog(w).trim();let V=!0,H=!0;if(o.getProgramParameter(m,o.LINK_STATUS)===!1)if(V=!1,typeof e.debug.onShaderError=="function")e.debug.onShaderError(o,m,b,w);else{const X=lm(o,b,"vertex"),k=lm(o,w,"fragment");console.error("THREE.WebGLProgram: Shader Error "+o.getError()+" - VALIDATE_STATUS "+o.getProgramParameter(m,o.VALIDATE_STATUS)+`

Material Name: `+P.name+`
Material Type: `+P.type+`

Program Info Log: `+I+`
`+X+`
`+k)}else I!==""?console.warn("THREE.WebGLProgram: Program Info Log:",I):(L===""||U==="")&&(H=!1);H&&(P.diagnostics={runnable:V,programLog:I,vertexShader:{log:L,prefix:g},fragmentShader:{log:U,prefix:_}})}o.deleteShader(b),o.deleteShader(w),C=new $c(o,m),S=kb(o,m)}let C;this.getUniforms=function(){return C===void 0&&A(this),C};let S;this.getAttributes=function(){return S===void 0&&A(this),S};let y=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=o.getProgramParameter(m,Pb)),y},this.destroy=function(){i.releaseStatesOfProgram(this),o.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Ib++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=w,this}let Jb=0;class Qb{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const n=t.vertexShader,i=t.fragmentShader,o=this._getShaderStage(n),s=this._getShaderStage(i),r=this._getShaderCacheForMaterial(t);return r.has(o)===!1&&(r.add(o),o.usedTimes++),r.has(s)===!1&&(r.add(s),s.usedTimes++),this}remove(t){const n=this.materialCache.get(t);for(const i of n)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const n=this.materialCache;let i=n.get(t);return i===void 0&&(i=new Set,n.set(t,i)),i}_getShaderStage(t){const n=this.shaderCache;let i=n.get(t);return i===void 0&&(i=new jb(t),n.set(t,i)),i}}class jb{constructor(t){this.id=Jb++,this.code=t,this.usedTimes=0}}function tR(e,t,n,i,o,s,r){const a=new ip,c=new Qb,l=new Set,u=[],h=o.logarithmicDepthBuffer,f=o.vertexTextures;let d=o.precision;const p={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function m(S){return l.add(S),S===0?"uv":`uv${S}`}function g(S,y,P,I,L){const U=I.fog,V=L.geometry,H=S.isMeshStandardMaterial?I.environment:null,X=(S.isMeshStandardMaterial?n:t).get(S.envMap||H),k=X&&X.mapping===ql?X.image.height:null,tt=p[S.type];S.precision!==null&&(d=o.getMaxPrecision(S.precision),d!==S.precision&&console.warn("THREE.WebGLProgram.getParameters:",S.precision,"not supported, using",d,"instead."));const ot=V.morphAttributes.position||V.morphAttributes.normal||V.morphAttributes.color,lt=ot!==void 0?ot.length:0;let Tt=0;V.morphAttributes.position!==void 0&&(Tt=1),V.morphAttributes.normal!==void 0&&(Tt=2),V.morphAttributes.color!==void 0&&(Tt=3);let bt,Y,q,ut;if(tt){const le=Qn[tt];bt=le.vertexShader,Y=le.fragmentShader}else bt=S.vertexShader,Y=S.fragmentShader,c.update(S),q=c.getVertexShaderID(S),ut=c.getFragmentShaderID(S);const st=e.getRenderTarget(),vt=e.state.buffers.depth.getReversed(),Rt=L.isInstancedMesh===!0,Ot=L.isBatchedMesh===!0,oe=!!S.map,kt=!!S.matcap,Ft=!!X,O=!!S.aoMap,Sn=!!S.lightMap,Jt=!!S.bumpMap,Qt=!!S.normalMap,Ct=!!S.displacementMap,xe=!!S.emissiveMap,At=!!S.metalnessMap,R=!!S.roughnessMap,E=S.anisotropy>0,z=S.clearcoat>0,Z=S.dispersion>0,et=S.iridescence>0,K=S.sheen>0,yt=S.transmission>0,ct=E&&!!S.anisotropyMap,pt=z&&!!S.clearcoatMap,te=z&&!!S.clearcoatNormalMap,nt=z&&!!S.clearcoatRoughnessMap,mt=et&&!!S.iridescenceMap,Pt=et&&!!S.iridescenceThicknessMap,Nt=K&&!!S.sheenColorMap,gt=K&&!!S.sheenRoughnessMap,jt=!!S.specularMap,Xt=!!S.specularColorMap,ge=!!S.specularIntensityMap,D=yt&&!!S.transmissionMap,at=yt&&!!S.thicknessMap,$=!!S.gradientMap,J=!!S.alphaMap,dt=S.alphaTest>0,ht=!!S.alphaHash,Ht=!!S.extensions;let Re=io;S.toneMapped&&(st===null||st.isXRRenderTarget===!0)&&(Re=e.toneMapping);const Ye={shaderID:tt,shaderType:S.type,shaderName:S.name,vertexShader:bt,fragmentShader:Y,defines:S.defines,customVertexShaderID:q,customFragmentShaderID:ut,isRawShaderMaterial:S.isRawShaderMaterial===!0,glslVersion:S.glslVersion,precision:d,batching:Ot,batchingColor:Ot&&L._colorsTexture!==null,instancing:Rt,instancingColor:Rt&&L.instanceColor!==null,instancingMorph:Rt&&L.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:st===null?e.outputColorSpace:st.isXRRenderTarget===!0?st.texture.colorSpace:ur,alphaToCoverage:!!S.alphaToCoverage,map:oe,matcap:kt,envMap:Ft,envMapMode:Ft&&X.mapping,envMapCubeUVHeight:k,aoMap:O,lightMap:Sn,bumpMap:Jt,normalMap:Qt,displacementMap:f&&Ct,emissiveMap:xe,normalMapObjectSpace:Qt&&S.normalMapType===XE,normalMapTangentSpace:Qt&&S.normalMapType===ep,metalnessMap:At,roughnessMap:R,anisotropy:E,anisotropyMap:ct,clearcoat:z,clearcoatMap:pt,clearcoatNormalMap:te,clearcoatRoughnessMap:nt,dispersion:Z,iridescence:et,iridescenceMap:mt,iridescenceThicknessMap:Pt,sheen:K,sheenColorMap:Nt,sheenRoughnessMap:gt,specularMap:jt,specularColorMap:Xt,specularIntensityMap:ge,transmission:yt,transmissionMap:D,thicknessMap:at,gradientMap:$,opaque:S.transparent===!1&&S.blending===Ns&&S.alphaToCoverage===!1,alphaMap:J,alphaTest:dt,alphaHash:ht,combine:S.combine,mapUv:oe&&m(S.map.channel),aoMapUv:O&&m(S.aoMap.channel),lightMapUv:Sn&&m(S.lightMap.channel),bumpMapUv:Jt&&m(S.bumpMap.channel),normalMapUv:Qt&&m(S.normalMap.channel),displacementMapUv:Ct&&m(S.displacementMap.channel),emissiveMapUv:xe&&m(S.emissiveMap.channel),metalnessMapUv:At&&m(S.metalnessMap.channel),roughnessMapUv:R&&m(S.roughnessMap.channel),anisotropyMapUv:ct&&m(S.anisotropyMap.channel),clearcoatMapUv:pt&&m(S.clearcoatMap.channel),clearcoatNormalMapUv:te&&m(S.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:nt&&m(S.clearcoatRoughnessMap.channel),iridescenceMapUv:mt&&m(S.iridescenceMap.channel),iridescenceThicknessMapUv:Pt&&m(S.iridescenceThicknessMap.channel),sheenColorMapUv:Nt&&m(S.sheenColorMap.channel),sheenRoughnessMapUv:gt&&m(S.sheenRoughnessMap.channel),specularMapUv:jt&&m(S.specularMap.channel),specularColorMapUv:Xt&&m(S.specularColorMap.channel),specularIntensityMapUv:ge&&m(S.specularIntensityMap.channel),transmissionMapUv:D&&m(S.transmissionMap.channel),thicknessMapUv:at&&m(S.thicknessMap.channel),alphaMapUv:J&&m(S.alphaMap.channel),vertexTangents:!!V.attributes.tangent&&(Qt||E),vertexColors:S.vertexColors,vertexAlphas:S.vertexColors===!0&&!!V.attributes.color&&V.attributes.color.itemSize===4,pointsUvs:L.isPoints===!0&&!!V.attributes.uv&&(oe||J),fog:!!U,useFog:S.fog===!0,fogExp2:!!U&&U.isFogExp2,flatShading:S.flatShading===!0,sizeAttenuation:S.sizeAttenuation===!0,logarithmicDepthBuffer:h,reverseDepthBuffer:vt,skinning:L.isSkinnedMesh===!0,morphTargets:V.morphAttributes.position!==void 0,morphNormals:V.morphAttributes.normal!==void 0,morphColors:V.morphAttributes.color!==void 0,morphTargetsCount:lt,morphTextureStride:Tt,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:S.dithering,shadowMapEnabled:e.shadowMap.enabled&&P.length>0,shadowMapType:e.shadowMap.type,toneMapping:Re,decodeVideoTexture:oe&&S.map.isVideoTexture===!0&&ee.getTransfer(S.map.colorSpace)===pe,decodeVideoTextureEmissive:xe&&S.emissiveMap.isVideoTexture===!0&&ee.getTransfer(S.emissiveMap.colorSpace)===pe,premultipliedAlpha:S.premultipliedAlpha,doubleSided:S.side===Vt,flipSided:S.side===nn,useDepthPacking:S.depthPacking>=0,depthPacking:S.depthPacking||0,index0AttributeName:S.index0AttributeName,extensionClipCullDistance:Ht&&S.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ht&&S.extensions.multiDraw===!0||Ot)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:S.customProgramCacheKey()};return Ye.vertexUv1s=l.has(1),Ye.vertexUv2s=l.has(2),Ye.vertexUv3s=l.has(3),l.clear(),Ye}function _(S){const y=[];if(S.shaderID?y.push(S.shaderID):(y.push(S.customVertexShaderID),y.push(S.customFragmentShaderID)),S.defines!==void 0)for(const P in S.defines)y.push(P),y.push(S.defines[P]);return S.isRawShaderMaterial===!1&&(x(y,S),v(y,S),y.push(e.outputColorSpace)),y.push(S.customProgramCacheKey),y.join()}function x(S,y){S.push(y.precision),S.push(y.outputColorSpace),S.push(y.envMapMode),S.push(y.envMapCubeUVHeight),S.push(y.mapUv),S.push(y.alphaMapUv),S.push(y.lightMapUv),S.push(y.aoMapUv),S.push(y.bumpMapUv),S.push(y.normalMapUv),S.push(y.displacementMapUv),S.push(y.emissiveMapUv),S.push(y.metalnessMapUv),S.push(y.roughnessMapUv),S.push(y.anisotropyMapUv),S.push(y.clearcoatMapUv),S.push(y.clearcoatNormalMapUv),S.push(y.clearcoatRoughnessMapUv),S.push(y.iridescenceMapUv),S.push(y.iridescenceThicknessMapUv),S.push(y.sheenColorMapUv),S.push(y.sheenRoughnessMapUv),S.push(y.specularMapUv),S.push(y.specularColorMapUv),S.push(y.specularIntensityMapUv),S.push(y.transmissionMapUv),S.push(y.thicknessMapUv),S.push(y.combine),S.push(y.fogExp2),S.push(y.sizeAttenuation),S.push(y.morphTargetsCount),S.push(y.morphAttributeCount),S.push(y.numDirLights),S.push(y.numPointLights),S.push(y.numSpotLights),S.push(y.numSpotLightMaps),S.push(y.numHemiLights),S.push(y.numRectAreaLights),S.push(y.numDirLightShadows),S.push(y.numPointLightShadows),S.push(y.numSpotLightShadows),S.push(y.numSpotLightShadowsWithMaps),S.push(y.numLightProbes),S.push(y.shadowMapType),S.push(y.toneMapping),S.push(y.numClippingPlanes),S.push(y.numClipIntersection),S.push(y.depthPacking)}function v(S,y){a.disableAll(),y.supportsVertexTextures&&a.enable(0),y.instancing&&a.enable(1),y.instancingColor&&a.enable(2),y.instancingMorph&&a.enable(3),y.matcap&&a.enable(4),y.envMap&&a.enable(5),y.normalMapObjectSpace&&a.enable(6),y.normalMapTangentSpace&&a.enable(7),y.clearcoat&&a.enable(8),y.iridescence&&a.enable(9),y.alphaTest&&a.enable(10),y.vertexColors&&a.enable(11),y.vertexAlphas&&a.enable(12),y.vertexUv1s&&a.enable(13),y.vertexUv2s&&a.enable(14),y.vertexUv3s&&a.enable(15),y.vertexTangents&&a.enable(16),y.anisotropy&&a.enable(17),y.alphaHash&&a.enable(18),y.batching&&a.enable(19),y.dispersion&&a.enable(20),y.batchingColor&&a.enable(21),S.push(a.mask),a.disableAll(),y.fog&&a.enable(0),y.useFog&&a.enable(1),y.flatShading&&a.enable(2),y.logarithmicDepthBuffer&&a.enable(3),y.reverseDepthBuffer&&a.enable(4),y.skinning&&a.enable(5),y.morphTargets&&a.enable(6),y.morphNormals&&a.enable(7),y.morphColors&&a.enable(8),y.premultipliedAlpha&&a.enable(9),y.shadowMapEnabled&&a.enable(10),y.doubleSided&&a.enable(11),y.flipSided&&a.enable(12),y.useDepthPacking&&a.enable(13),y.dithering&&a.enable(14),y.transmission&&a.enable(15),y.sheen&&a.enable(16),y.opaque&&a.enable(17),y.pointsUvs&&a.enable(18),y.decodeVideoTexture&&a.enable(19),y.decodeVideoTextureEmissive&&a.enable(20),y.alphaToCoverage&&a.enable(21),S.push(a.mask)}function M(S){const y=p[S.type];let P;if(y){const I=Qn[y];P=Fw.clone(I.uniforms)}else P=S.uniforms;return P}function b(S,y){let P;for(let I=0,L=u.length;I<L;I++){const U=u[I];if(U.cacheKey===y){P=U,++P.usedTimes;break}}return P===void 0&&(P=new Zb(e,y,S,s),u.push(P)),P}function w(S){if(--S.usedTimes===0){const y=u.indexOf(S);u[y]=u[u.length-1],u.pop(),S.destroy()}}function A(S){c.remove(S)}function C(){c.dispose()}return{getParameters:g,getProgramCacheKey:_,getUniforms:M,acquireProgram:b,releaseProgram:w,releaseShaderCache:A,programs:u,dispose:C}}function eR(){let e=new WeakMap;function t(r){return e.has(r)}function n(r){let a=e.get(r);return a===void 0&&(a={},e.set(r,a)),a}function i(r){e.delete(r)}function o(r,a,c){e.get(r)[a]=c}function s(){e=new WeakMap}return{has:t,get:n,remove:i,update:o,dispose:s}}function nR(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.material.id!==t.material.id?e.material.id-t.material.id:e.z!==t.z?e.z-t.z:e.id-t.id}function pm(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.z!==t.z?t.z-e.z:e.id-t.id}function mm(){const e=[];let t=0;const n=[],i=[],o=[];function s(){t=0,n.length=0,i.length=0,o.length=0}function r(h,f,d,p,m,g){let _=e[t];return _===void 0?(_={id:h.id,object:h,geometry:f,material:d,groupOrder:p,renderOrder:h.renderOrder,z:m,group:g},e[t]=_):(_.id=h.id,_.object=h,_.geometry=f,_.material=d,_.groupOrder=p,_.renderOrder=h.renderOrder,_.z=m,_.group=g),t++,_}function a(h,f,d,p,m,g){const _=r(h,f,d,p,m,g);d.transmission>0?i.push(_):d.transparent===!0?o.push(_):n.push(_)}function c(h,f,d,p,m,g){const _=r(h,f,d,p,m,g);d.transmission>0?i.unshift(_):d.transparent===!0?o.unshift(_):n.unshift(_)}function l(h,f){n.length>1&&n.sort(h||nR),i.length>1&&i.sort(f||pm),o.length>1&&o.sort(f||pm)}function u(){for(let h=t,f=e.length;h<f;h++){const d=e[h];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:n,transmissive:i,transparent:o,init:s,push:a,unshift:c,finish:u,sort:l}}function iR(){let e=new WeakMap;function t(i,o){const s=e.get(i);let r;return s===void 0?(r=new mm,e.set(i,[r])):o>=s.length?(r=new mm,s.push(r)):r=s[o],r}function n(){e=new WeakMap}return{get:t,dispose:n}}function oR(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={direction:new N,color:new Q};break;case"SpotLight":n={position:new N,direction:new N,color:new Q,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":n={position:new N,color:new Q,distance:0,decay:0};break;case"HemisphereLight":n={direction:new N,skyColor:new Q,groundColor:new Q};break;case"RectAreaLight":n={color:new Q,position:new N,halfWidth:new N,halfHeight:new N};break}return e[t.id]=n,n}}}function sR(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new wt};break;case"SpotLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new wt};break;case"PointLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new wt,shadowCameraNear:1,shadowCameraFar:1e3};break}return e[t.id]=n,n}}}let rR=0;function aR(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+(t.map?1:0)-(e.map?1:0)}function cR(e){const t=new oR,n=sR(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)i.probe.push(new N);const o=new N,s=new ne,r=new ne;function a(l){let u=0,h=0,f=0;for(let S=0;S<9;S++)i.probe[S].set(0,0,0);let d=0,p=0,m=0,g=0,_=0,x=0,v=0,M=0,b=0,w=0,A=0;l.sort(aR);for(let S=0,y=l.length;S<y;S++){const P=l[S],I=P.color,L=P.intensity,U=P.distance,V=P.shadow&&P.shadow.map?P.shadow.map.texture:null;if(P.isAmbientLight)u+=I.r*L,h+=I.g*L,f+=I.b*L;else if(P.isLightProbe){for(let H=0;H<9;H++)i.probe[H].addScaledVector(P.sh.coefficients[H],L);A++}else if(P.isDirectionalLight){const H=t.get(P);if(H.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){const X=P.shadow,k=n.get(P);k.shadowIntensity=X.intensity,k.shadowBias=X.bias,k.shadowNormalBias=X.normalBias,k.shadowRadius=X.radius,k.shadowMapSize=X.mapSize,i.directionalShadow[d]=k,i.directionalShadowMap[d]=V,i.directionalShadowMatrix[d]=P.shadow.matrix,x++}i.directional[d]=H,d++}else if(P.isSpotLight){const H=t.get(P);H.position.setFromMatrixPosition(P.matrixWorld),H.color.copy(I).multiplyScalar(L),H.distance=U,H.coneCos=Math.cos(P.angle),H.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),H.decay=P.decay,i.spot[m]=H;const X=P.shadow;if(P.map&&(i.spotLightMap[b]=P.map,b++,X.updateMatrices(P),P.castShadow&&w++),i.spotLightMatrix[m]=X.matrix,P.castShadow){const k=n.get(P);k.shadowIntensity=X.intensity,k.shadowBias=X.bias,k.shadowNormalBias=X.normalBias,k.shadowRadius=X.radius,k.shadowMapSize=X.mapSize,i.spotShadow[m]=k,i.spotShadowMap[m]=V,M++}m++}else if(P.isRectAreaLight){const H=t.get(P);H.color.copy(I).multiplyScalar(L),H.halfWidth.set(P.width*.5,0,0),H.halfHeight.set(0,P.height*.5,0),i.rectArea[g]=H,g++}else if(P.isPointLight){const H=t.get(P);if(H.color.copy(P.color).multiplyScalar(P.intensity),H.distance=P.distance,H.decay=P.decay,P.castShadow){const X=P.shadow,k=n.get(P);k.shadowIntensity=X.intensity,k.shadowBias=X.bias,k.shadowNormalBias=X.normalBias,k.shadowRadius=X.radius,k.shadowMapSize=X.mapSize,k.shadowCameraNear=X.camera.near,k.shadowCameraFar=X.camera.far,i.pointShadow[p]=k,i.pointShadowMap[p]=V,i.pointShadowMatrix[p]=P.shadow.matrix,v++}i.point[p]=H,p++}else if(P.isHemisphereLight){const H=t.get(P);H.skyColor.copy(P.color).multiplyScalar(L),H.groundColor.copy(P.groundColor).multiplyScalar(L),i.hemi[_]=H,_++}}g>0&&(e.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=rt.LTC_FLOAT_1,i.rectAreaLTC2=rt.LTC_FLOAT_2):(i.rectAreaLTC1=rt.LTC_HALF_1,i.rectAreaLTC2=rt.LTC_HALF_2)),i.ambient[0]=u,i.ambient[1]=h,i.ambient[2]=f;const C=i.hash;(C.directionalLength!==d||C.pointLength!==p||C.spotLength!==m||C.rectAreaLength!==g||C.hemiLength!==_||C.numDirectionalShadows!==x||C.numPointShadows!==v||C.numSpotShadows!==M||C.numSpotMaps!==b||C.numLightProbes!==A)&&(i.directional.length=d,i.spot.length=m,i.rectArea.length=g,i.point.length=p,i.hemi.length=_,i.directionalShadow.length=x,i.directionalShadowMap.length=x,i.pointShadow.length=v,i.pointShadowMap.length=v,i.spotShadow.length=M,i.spotShadowMap.length=M,i.directionalShadowMatrix.length=x,i.pointShadowMatrix.length=v,i.spotLightMatrix.length=M+b-w,i.spotLightMap.length=b,i.numSpotLightShadowsWithMaps=w,i.numLightProbes=A,C.directionalLength=d,C.pointLength=p,C.spotLength=m,C.rectAreaLength=g,C.hemiLength=_,C.numDirectionalShadows=x,C.numPointShadows=v,C.numSpotShadows=M,C.numSpotMaps=b,C.numLightProbes=A,i.version=rR++)}function c(l,u){let h=0,f=0,d=0,p=0,m=0;const g=u.matrixWorldInverse;for(let _=0,x=l.length;_<x;_++){const v=l[_];if(v.isDirectionalLight){const M=i.directional[h];M.direction.setFromMatrixPosition(v.matrixWorld),o.setFromMatrixPosition(v.target.matrixWorld),M.direction.sub(o),M.direction.transformDirection(g),h++}else if(v.isSpotLight){const M=i.spot[d];M.position.setFromMatrixPosition(v.matrixWorld),M.position.applyMatrix4(g),M.direction.setFromMatrixPosition(v.matrixWorld),o.setFromMatrixPosition(v.target.matrixWorld),M.direction.sub(o),M.direction.transformDirection(g),d++}else if(v.isRectAreaLight){const M=i.rectArea[p];M.position.setFromMatrixPosition(v.matrixWorld),M.position.applyMatrix4(g),r.identity(),s.copy(v.matrixWorld),s.premultiply(g),r.extractRotation(s),M.halfWidth.set(v.width*.5,0,0),M.halfHeight.set(0,v.height*.5,0),M.halfWidth.applyMatrix4(r),M.halfHeight.applyMatrix4(r),p++}else if(v.isPointLight){const M=i.point[f];M.position.setFromMatrixPosition(v.matrixWorld),M.position.applyMatrix4(g),f++}else if(v.isHemisphereLight){const M=i.hemi[m];M.direction.setFromMatrixPosition(v.matrixWorld),M.direction.transformDirection(g),m++}}}return{setup:a,setupView:c,state:i}}function gm(e){const t=new cR(e),n=[],i=[];function o(u){l.camera=u,n.length=0,i.length=0}function s(u){n.push(u)}function r(u){i.push(u)}function a(){t.setup(n)}function c(u){t.setupView(n,u)}const l={lightsArray:n,shadowsArray:i,camera:null,lights:t,transmissionRenderTarget:{}};return{init:o,state:l,setupLights:a,setupLightsView:c,pushLight:s,pushShadow:r}}function lR(e){let t=new WeakMap;function n(o,s=0){const r=t.get(o);let a;return r===void 0?(a=new gm(e),t.set(o,[a])):s>=r.length?(a=new gm(e),r.push(a)):a=r[s],a}function i(){t=new WeakMap}return{get:n,dispose:i}}class uR extends Di{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=WE,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class hR extends Di{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}const fR=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,dR=`uniform sampler2D shadow_pass;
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
}`;function pR(e,t,n){let i=new op;const o=new wt,s=new wt,r=new he,a=new uR({depthPacking:VE}),c=new hR,l={},u=n.maxTextureSize,h={[ro]:nn,[nn]:ro,[Vt]:Vt},f=new Xn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new wt},radius:{value:4}},vertexShader:fR,fragmentShader:dR}),d=f.clone();d.defines.HORIZONTAL_PASS=1;const p=new ce;p.setAttribute("position",new Dt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const m=new Lt(p,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=yx;let _=this.type;this.render=function(w,A,C){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||w.length===0)return;const S=e.getRenderTarget(),y=e.getActiveCubeFace(),P=e.getActiveMipmapLevel(),I=e.state;I.setBlending(no),I.buffers.color.setClear(1,1,1,1),I.buffers.depth.setTest(!0),I.setScissorTest(!1);const L=_!==xi&&this.type===xi,U=_===xi&&this.type!==xi;for(let V=0,H=w.length;V<H;V++){const X=w[V],k=X.shadow;if(k===void 0){console.warn("THREE.WebGLShadowMap:",X,"has no shadow.");continue}if(k.autoUpdate===!1&&k.needsUpdate===!1)continue;o.copy(k.mapSize);const tt=k.getFrameExtents();if(o.multiply(tt),s.copy(k.mapSize),(o.x>u||o.y>u)&&(o.x>u&&(s.x=Math.floor(u/tt.x),o.x=s.x*tt.x,k.mapSize.x=s.x),o.y>u&&(s.y=Math.floor(u/tt.y),o.y=s.y*tt.y,k.mapSize.y=s.y)),k.map===null||L===!0||U===!0){const lt=this.type!==xi?{minFilter:on,magFilter:on}:{};k.map!==null&&k.map.dispose(),k.map=new ao(o.x,o.y,lt),k.map.texture.name=X.name+".shadowMap",k.camera.updateProjectionMatrix()}e.setRenderTarget(k.map),e.clear();const ot=k.getViewportCount();for(let lt=0;lt<ot;lt++){const Tt=k.getViewport(lt);r.set(s.x*Tt.x,s.y*Tt.y,s.x*Tt.z,s.y*Tt.w),I.viewport(r),k.updateMatrices(X,lt),i=k.getFrustum(),M(A,C,k.camera,X,this.type)}k.isPointLightShadow!==!0&&this.type===xi&&x(k,C),k.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(S,y,P)};function x(w,A){const C=t.update(m);f.defines.VSM_SAMPLES!==w.blurSamples&&(f.defines.VSM_SAMPLES=w.blurSamples,d.defines.VSM_SAMPLES=w.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),w.mapPass===null&&(w.mapPass=new ao(o.x,o.y)),f.uniforms.shadow_pass.value=w.map.texture,f.uniforms.resolution.value=w.mapSize,f.uniforms.radius.value=w.radius,e.setRenderTarget(w.mapPass),e.clear(),e.renderBufferDirect(A,null,C,f,m,null),d.uniforms.shadow_pass.value=w.mapPass.texture,d.uniforms.resolution.value=w.mapSize,d.uniforms.radius.value=w.radius,e.setRenderTarget(w.map),e.clear(),e.renderBufferDirect(A,null,C,d,m,null)}function v(w,A,C,S){let y=null;const P=C.isPointLight===!0?w.customDistanceMaterial:w.customDepthMaterial;if(P!==void 0)y=P;else if(y=C.isPointLight===!0?c:a,e.localClippingEnabled&&A.clipShadows===!0&&Array.isArray(A.clippingPlanes)&&A.clippingPlanes.length!==0||A.displacementMap&&A.displacementScale!==0||A.alphaMap&&A.alphaTest>0||A.map&&A.alphaTest>0){const I=y.uuid,L=A.uuid;let U=l[I];U===void 0&&(U={},l[I]=U);let V=U[L];V===void 0&&(V=y.clone(),U[L]=V,A.addEventListener("dispose",b)),y=V}if(y.visible=A.visible,y.wireframe=A.wireframe,S===xi?y.side=A.shadowSide!==null?A.shadowSide:A.side:y.side=A.shadowSide!==null?A.shadowSide:h[A.side],y.alphaMap=A.alphaMap,y.alphaTest=A.alphaTest,y.map=A.map,y.clipShadows=A.clipShadows,y.clippingPlanes=A.clippingPlanes,y.clipIntersection=A.clipIntersection,y.displacementMap=A.displacementMap,y.displacementScale=A.displacementScale,y.displacementBias=A.displacementBias,y.wireframeLinewidth=A.wireframeLinewidth,y.linewidth=A.linewidth,C.isPointLight===!0&&y.isMeshDistanceMaterial===!0){const I=e.properties.get(y);I.light=C}return y}function M(w,A,C,S,y){if(w.visible===!1)return;if(w.layers.test(A.layers)&&(w.isMesh||w.isLine||w.isPoints)&&(w.castShadow||w.receiveShadow&&y===xi)&&(!w.frustumCulled||i.intersectsObject(w))){w.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse,w.matrixWorld);const L=t.update(w),U=w.material;if(Array.isArray(U)){const V=L.groups;for(let H=0,X=V.length;H<X;H++){const k=V[H],tt=U[k.materialIndex];if(tt&&tt.visible){const ot=v(w,tt,S,y);w.onBeforeShadow(e,w,A,C,L,ot,k),e.renderBufferDirect(C,null,L,ot,w,k),w.onAfterShadow(e,w,A,C,L,ot,k)}}}else if(U.visible){const V=v(w,U,S,y);w.onBeforeShadow(e,w,A,C,L,V,null),e.renderBufferDirect(C,null,L,V,w,null),w.onAfterShadow(e,w,A,C,L,V,null)}}const I=w.children;for(let L=0,U=I.length;L<U;L++)M(I[L],A,C,S,y)}function b(w){w.target.removeEventListener("dispose",b);for(const C in l){const S=l[C],y=w.target.uuid;y in S&&(S[y].dispose(),delete S[y])}}}const mR={[af]:cf,[lf]:ff,[uf]:df,[Xs]:hf,[cf]:af,[ff]:lf,[df]:uf,[hf]:Xs};function gR(e,t){function n(){let D=!1;const at=new he;let $=null;const J=new he(0,0,0,0);return{setMask:function(dt){$!==dt&&!D&&(e.colorMask(dt,dt,dt,dt),$=dt)},setLocked:function(dt){D=dt},setClear:function(dt,ht,Ht,Re,Ye){Ye===!0&&(dt*=Re,ht*=Re,Ht*=Re),at.set(dt,ht,Ht,Re),J.equals(at)===!1&&(e.clearColor(dt,ht,Ht,Re),J.copy(at))},reset:function(){D=!1,$=null,J.set(-1,0,0,0)}}}function i(){let D=!1,at=!1,$=null,J=null,dt=null;return{setReversed:function(ht){if(at!==ht){const Ht=t.get("EXT_clip_control");at?Ht.clipControlEXT(Ht.LOWER_LEFT_EXT,Ht.ZERO_TO_ONE_EXT):Ht.clipControlEXT(Ht.LOWER_LEFT_EXT,Ht.NEGATIVE_ONE_TO_ONE_EXT);const Re=dt;dt=null,this.setClear(Re)}at=ht},getReversed:function(){return at},setTest:function(ht){ht?st(e.DEPTH_TEST):vt(e.DEPTH_TEST)},setMask:function(ht){$!==ht&&!D&&(e.depthMask(ht),$=ht)},setFunc:function(ht){if(at&&(ht=mR[ht]),J!==ht){switch(ht){case af:e.depthFunc(e.NEVER);break;case cf:e.depthFunc(e.ALWAYS);break;case lf:e.depthFunc(e.LESS);break;case Xs:e.depthFunc(e.LEQUAL);break;case uf:e.depthFunc(e.EQUAL);break;case hf:e.depthFunc(e.GEQUAL);break;case ff:e.depthFunc(e.GREATER);break;case df:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}J=ht}},setLocked:function(ht){D=ht},setClear:function(ht){dt!==ht&&(at&&(ht=1-ht),e.clearDepth(ht),dt=ht)},reset:function(){D=!1,$=null,J=null,dt=null,at=!1}}}function o(){let D=!1,at=null,$=null,J=null,dt=null,ht=null,Ht=null,Re=null,Ye=null;return{setTest:function(le){D||(le?st(e.STENCIL_TEST):vt(e.STENCIL_TEST))},setMask:function(le){at!==le&&!D&&(e.stencilMask(le),at=le)},setFunc:function(le,Dn,ui){($!==le||J!==Dn||dt!==ui)&&(e.stencilFunc(le,Dn,ui),$=le,J=Dn,dt=ui)},setOp:function(le,Dn,ui){(ht!==le||Ht!==Dn||Re!==ui)&&(e.stencilOp(le,Dn,ui),ht=le,Ht=Dn,Re=ui)},setLocked:function(le){D=le},setClear:function(le){Ye!==le&&(e.clearStencil(le),Ye=le)},reset:function(){D=!1,at=null,$=null,J=null,dt=null,ht=null,Ht=null,Re=null,Ye=null}}}const s=new n,r=new i,a=new o,c=new WeakMap,l=new WeakMap;let u={},h={},f=new WeakMap,d=[],p=null,m=!1,g=null,_=null,x=null,v=null,M=null,b=null,w=null,A=new Q(0,0,0),C=0,S=!1,y=null,P=null,I=null,L=null,U=null;const V=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let H=!1,X=0;const k=e.getParameter(e.VERSION);k.indexOf("WebGL")!==-1?(X=parseFloat(/^WebGL (\d)/.exec(k)[1]),H=X>=1):k.indexOf("OpenGL ES")!==-1&&(X=parseFloat(/^OpenGL ES (\d)/.exec(k)[1]),H=X>=2);let tt=null,ot={};const lt=e.getParameter(e.SCISSOR_BOX),Tt=e.getParameter(e.VIEWPORT),bt=new he().fromArray(lt),Y=new he().fromArray(Tt);function q(D,at,$,J){const dt=new Uint8Array(4),ht=e.createTexture();e.bindTexture(D,ht),e.texParameteri(D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(D,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let Ht=0;Ht<$;Ht++)D===e.TEXTURE_3D||D===e.TEXTURE_2D_ARRAY?e.texImage3D(at,0,e.RGBA,1,1,J,0,e.RGBA,e.UNSIGNED_BYTE,dt):e.texImage2D(at+Ht,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,dt);return ht}const ut={};ut[e.TEXTURE_2D]=q(e.TEXTURE_2D,e.TEXTURE_2D,1),ut[e.TEXTURE_CUBE_MAP]=q(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ut[e.TEXTURE_2D_ARRAY]=q(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ut[e.TEXTURE_3D]=q(e.TEXTURE_3D,e.TEXTURE_3D,1,1),s.setClear(0,0,0,1),r.setClear(1),a.setClear(0),st(e.DEPTH_TEST),r.setFunc(Xs),Jt(!1),Qt(S0),st(e.CULL_FACE),O(no);function st(D){u[D]!==!0&&(e.enable(D),u[D]=!0)}function vt(D){u[D]!==!1&&(e.disable(D),u[D]=!1)}function Rt(D,at){return h[D]!==at?(e.bindFramebuffer(D,at),h[D]=at,D===e.DRAW_FRAMEBUFFER&&(h[e.FRAMEBUFFER]=at),D===e.FRAMEBUFFER&&(h[e.DRAW_FRAMEBUFFER]=at),!0):!1}function Ot(D,at){let $=d,J=!1;if(D){$=f.get(at),$===void 0&&($=[],f.set(at,$));const dt=D.textures;if($.length!==dt.length||$[0]!==e.COLOR_ATTACHMENT0){for(let ht=0,Ht=dt.length;ht<Ht;ht++)$[ht]=e.COLOR_ATTACHMENT0+ht;$.length=dt.length,J=!0}}else $[0]!==e.BACK&&($[0]=e.BACK,J=!0);J&&e.drawBuffers($)}function oe(D){return p!==D?(e.useProgram(D),p=D,!0):!1}const kt={[Co]:e.FUNC_ADD,[_E]:e.FUNC_SUBTRACT,[xE]:e.FUNC_REVERSE_SUBTRACT};kt[ME]=e.MIN,kt[vE]=e.MAX;const Ft={[yE]:e.ZERO,[SE]:e.ONE,[EE]:e.SRC_COLOR,[sf]:e.SRC_ALPHA,[CE]:e.SRC_ALPHA_SATURATE,[bE]:e.DST_COLOR,[TE]:e.DST_ALPHA,[wE]:e.ONE_MINUS_SRC_COLOR,[rf]:e.ONE_MINUS_SRC_ALPHA,[RE]:e.ONE_MINUS_DST_COLOR,[AE]:e.ONE_MINUS_DST_ALPHA,[PE]:e.CONSTANT_COLOR,[IE]:e.ONE_MINUS_CONSTANT_COLOR,[LE]:e.CONSTANT_ALPHA,[DE]:e.ONE_MINUS_CONSTANT_ALPHA};function O(D,at,$,J,dt,ht,Ht,Re,Ye,le){if(D===no){m===!0&&(vt(e.BLEND),m=!1);return}if(m===!1&&(st(e.BLEND),m=!0),D!==gE){if(D!==g||le!==S){if((_!==Co||M!==Co)&&(e.blendEquation(e.FUNC_ADD),_=Co,M=Co),le)switch(D){case Ns:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case Vs:e.blendFunc(e.ONE,e.ONE);break;case E0:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case w0:e.blendFuncSeparate(e.ZERO,e.SRC_COLOR,e.ZERO,e.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",D);break}else switch(D){case Ns:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case Vs:e.blendFunc(e.SRC_ALPHA,e.ONE);break;case E0:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case w0:e.blendFunc(e.ZERO,e.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",D);break}x=null,v=null,b=null,w=null,A.set(0,0,0),C=0,g=D,S=le}return}dt=dt||at,ht=ht||$,Ht=Ht||J,(at!==_||dt!==M)&&(e.blendEquationSeparate(kt[at],kt[dt]),_=at,M=dt),($!==x||J!==v||ht!==b||Ht!==w)&&(e.blendFuncSeparate(Ft[$],Ft[J],Ft[ht],Ft[Ht]),x=$,v=J,b=ht,w=Ht),(Re.equals(A)===!1||Ye!==C)&&(e.blendColor(Re.r,Re.g,Re.b,Ye),A.copy(Re),C=Ye),g=D,S=!1}function Sn(D,at){D.side===Vt?vt(e.CULL_FACE):st(e.CULL_FACE);let $=D.side===nn;at&&($=!$),Jt($),D.blending===Ns&&D.transparent===!1?O(no):O(D.blending,D.blendEquation,D.blendSrc,D.blendDst,D.blendEquationAlpha,D.blendSrcAlpha,D.blendDstAlpha,D.blendColor,D.blendAlpha,D.premultipliedAlpha),r.setFunc(D.depthFunc),r.setTest(D.depthTest),r.setMask(D.depthWrite),s.setMask(D.colorWrite);const J=D.stencilWrite;a.setTest(J),J&&(a.setMask(D.stencilWriteMask),a.setFunc(D.stencilFunc,D.stencilRef,D.stencilFuncMask),a.setOp(D.stencilFail,D.stencilZFail,D.stencilZPass)),xe(D.polygonOffset,D.polygonOffsetFactor,D.polygonOffsetUnits),D.alphaToCoverage===!0?st(e.SAMPLE_ALPHA_TO_COVERAGE):vt(e.SAMPLE_ALPHA_TO_COVERAGE)}function Jt(D){y!==D&&(D?e.frontFace(e.CW):e.frontFace(e.CCW),y=D)}function Qt(D){D!==dE?(st(e.CULL_FACE),D!==P&&(D===S0?e.cullFace(e.BACK):D===pE?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))):vt(e.CULL_FACE),P=D}function Ct(D){D!==I&&(H&&e.lineWidth(D),I=D)}function xe(D,at,$){D?(st(e.POLYGON_OFFSET_FILL),(L!==at||U!==$)&&(e.polygonOffset(at,$),L=at,U=$)):vt(e.POLYGON_OFFSET_FILL)}function At(D){D?st(e.SCISSOR_TEST):vt(e.SCISSOR_TEST)}function R(D){D===void 0&&(D=e.TEXTURE0+V-1),tt!==D&&(e.activeTexture(D),tt=D)}function E(D,at,$){$===void 0&&(tt===null?$=e.TEXTURE0+V-1:$=tt);let J=ot[$];J===void 0&&(J={type:void 0,texture:void 0},ot[$]=J),(J.type!==D||J.texture!==at)&&(tt!==$&&(e.activeTexture($),tt=$),e.bindTexture(D,at||ut[D]),J.type=D,J.texture=at)}function z(){const D=ot[tt];D!==void 0&&D.type!==void 0&&(e.bindTexture(D.type,null),D.type=void 0,D.texture=void 0)}function Z(){try{e.compressedTexImage2D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function et(){try{e.compressedTexImage3D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function K(){try{e.texSubImage2D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function yt(){try{e.texSubImage3D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function ct(){try{e.compressedTexSubImage2D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function pt(){try{e.compressedTexSubImage3D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function te(){try{e.texStorage2D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function nt(){try{e.texStorage3D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function mt(){try{e.texImage2D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function Pt(){try{e.texImage3D.apply(e,arguments)}catch(D){console.error("THREE.WebGLState:",D)}}function Nt(D){bt.equals(D)===!1&&(e.scissor(D.x,D.y,D.z,D.w),bt.copy(D))}function gt(D){Y.equals(D)===!1&&(e.viewport(D.x,D.y,D.z,D.w),Y.copy(D))}function jt(D,at){let $=l.get(at);$===void 0&&($=new WeakMap,l.set(at,$));let J=$.get(D);J===void 0&&(J=e.getUniformBlockIndex(at,D.name),$.set(D,J))}function Xt(D,at){const J=l.get(at).get(D);c.get(at)!==J&&(e.uniformBlockBinding(at,J,D.__bindingPointIndex),c.set(at,J))}function ge(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),u={},tt=null,ot={},h={},f=new WeakMap,d=[],p=null,m=!1,g=null,_=null,x=null,v=null,M=null,b=null,w=null,A=new Q(0,0,0),C=0,S=!1,y=null,P=null,I=null,L=null,U=null,bt.set(0,0,e.canvas.width,e.canvas.height),Y.set(0,0,e.canvas.width,e.canvas.height),s.reset(),r.reset(),a.reset()}return{buffers:{color:s,depth:r,stencil:a},enable:st,disable:vt,bindFramebuffer:Rt,drawBuffers:Ot,useProgram:oe,setBlending:O,setMaterial:Sn,setFlipSided:Jt,setCullFace:Qt,setLineWidth:Ct,setPolygonOffset:xe,setScissorTest:At,activeTexture:R,bindTexture:E,unbindTexture:z,compressedTexImage2D:Z,compressedTexImage3D:et,texImage2D:mt,texImage3D:Pt,updateUBOMapping:jt,uniformBlockBinding:Xt,texStorage2D:te,texStorage3D:nt,texSubImage2D:K,texSubImage3D:yt,compressedTexSubImage2D:ct,compressedTexSubImage3D:pt,scissor:Nt,viewport:gt,reset:ge}}function _m(e,t,n,i){const o=_R(i);switch(n){case bx:return e*t;case Cx:return e*t;case Px:return e*t*2;case Jd:return e*t/o.components*o.byteLength;case Qd:return e*t/o.components*o.byteLength;case Ix:return e*t*2/o.components*o.byteLength;case jd:return e*t*2/o.components*o.byteLength;case Rx:return e*t*3/o.components*o.byteLength;case qe:return e*t*4/o.components*o.byteLength;case tp:return e*t*4/o.components*o.byteLength;case Gc:case Wc:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Vc:case Xc:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case xf:case vf:return Math.max(e,16)*Math.max(t,8)/4;case _f:case Mf:return Math.max(e,8)*Math.max(t,8)/2;case yf:case Sf:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case Ef:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case wf:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case Tf:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case Af:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case bf:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case Rf:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case Cf:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case Pf:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case If:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case Lf:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Df:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case Nf:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case Of:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Uf:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Ff:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case Yc:case Bf:case kf:return Math.ceil(e/4)*Math.ceil(t/4)*16;case Lx:case Hf:return Math.ceil(e/4)*Math.ceil(t/4)*8;case zf:case Gf:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${n} format.`)}function _R(e){switch(e){case li:case wx:return{byteLength:1,components:1};case fa:case Tx:case lr:return{byteLength:2,components:1};case qd:case Zd:return{byteLength:2,components:4};case Go:case Kd:case ti:return{byteLength:4,components:1};case Ax:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${e}.`)}function xR(e,t,n,i,o,s,r){const a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new wt,u=new WeakMap;let h;const f=new WeakMap;let d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(R,E){return d?new OffscreenCanvas(R,E):pa("canvas")}function m(R,E,z){let Z=1;const et=At(R);if((et.width>z||et.height>z)&&(Z=z/Math.max(et.width,et.height)),Z<1)if(typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&R instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&R instanceof ImageBitmap||typeof VideoFrame<"u"&&R instanceof VideoFrame){const K=Math.floor(Z*et.width),yt=Math.floor(Z*et.height);h===void 0&&(h=p(K,yt));const ct=E?p(K,yt):h;return ct.width=K,ct.height=yt,ct.getContext("2d").drawImage(R,0,0,K,yt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+et.width+"x"+et.height+") to ("+K+"x"+yt+")."),ct}else return"data"in R&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+et.width+"x"+et.height+")."),R;return R}function g(R){return R.generateMipmaps}function _(R){e.generateMipmap(R)}function x(R){return R.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:R.isWebGL3DRenderTarget?e.TEXTURE_3D:R.isWebGLArrayRenderTarget||R.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function v(R,E,z,Z,et=!1){if(R!==null){if(e[R]!==void 0)return e[R];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+R+"'")}let K=E;if(E===e.RED&&(z===e.FLOAT&&(K=e.R32F),z===e.HALF_FLOAT&&(K=e.R16F),z===e.UNSIGNED_BYTE&&(K=e.R8)),E===e.RED_INTEGER&&(z===e.UNSIGNED_BYTE&&(K=e.R8UI),z===e.UNSIGNED_SHORT&&(K=e.R16UI),z===e.UNSIGNED_INT&&(K=e.R32UI),z===e.BYTE&&(K=e.R8I),z===e.SHORT&&(K=e.R16I),z===e.INT&&(K=e.R32I)),E===e.RG&&(z===e.FLOAT&&(K=e.RG32F),z===e.HALF_FLOAT&&(K=e.RG16F),z===e.UNSIGNED_BYTE&&(K=e.RG8)),E===e.RG_INTEGER&&(z===e.UNSIGNED_BYTE&&(K=e.RG8UI),z===e.UNSIGNED_SHORT&&(K=e.RG16UI),z===e.UNSIGNED_INT&&(K=e.RG32UI),z===e.BYTE&&(K=e.RG8I),z===e.SHORT&&(K=e.RG16I),z===e.INT&&(K=e.RG32I)),E===e.RGB_INTEGER&&(z===e.UNSIGNED_BYTE&&(K=e.RGB8UI),z===e.UNSIGNED_SHORT&&(K=e.RGB16UI),z===e.UNSIGNED_INT&&(K=e.RGB32UI),z===e.BYTE&&(K=e.RGB8I),z===e.SHORT&&(K=e.RGB16I),z===e.INT&&(K=e.RGB32I)),E===e.RGBA_INTEGER&&(z===e.UNSIGNED_BYTE&&(K=e.RGBA8UI),z===e.UNSIGNED_SHORT&&(K=e.RGBA16UI),z===e.UNSIGNED_INT&&(K=e.RGBA32UI),z===e.BYTE&&(K=e.RGBA8I),z===e.SHORT&&(K=e.RGBA16I),z===e.INT&&(K=e.RGBA32I)),E===e.RGB&&z===e.UNSIGNED_INT_5_9_9_9_REV&&(K=e.RGB9_E5),E===e.RGBA){const yt=et?Zl:ee.getTransfer(Z);z===e.FLOAT&&(K=e.RGBA32F),z===e.HALF_FLOAT&&(K=e.RGBA16F),z===e.UNSIGNED_BYTE&&(K=yt===pe?e.SRGB8_ALPHA8:e.RGBA8),z===e.UNSIGNED_SHORT_4_4_4_4&&(K=e.RGBA4),z===e.UNSIGNED_SHORT_5_5_5_1&&(K=e.RGB5_A1)}return(K===e.R16F||K===e.R32F||K===e.RG16F||K===e.RG32F||K===e.RGBA16F||K===e.RGBA32F)&&t.get("EXT_color_buffer_float"),K}function M(R,E){let z;return R?E===null||E===Go||E===Ks?z=e.DEPTH24_STENCIL8:E===ti?z=e.DEPTH32F_STENCIL8:E===fa&&(z=e.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===Go||E===Ks?z=e.DEPTH_COMPONENT24:E===ti?z=e.DEPTH_COMPONENT32F:E===fa&&(z=e.DEPTH_COMPONENT16),z}function b(R,E){return g(R)===!0||R.isFramebufferTexture&&R.minFilter!==on&&R.minFilter!==Ae?Math.log2(Math.max(E.width,E.height))+1:R.mipmaps!==void 0&&R.mipmaps.length>0?R.mipmaps.length:R.isCompressedTexture&&Array.isArray(R.image)?E.mipmaps.length:1}function w(R){const E=R.target;E.removeEventListener("dispose",w),C(E),E.isVideoTexture&&u.delete(E)}function A(R){const E=R.target;E.removeEventListener("dispose",A),y(E)}function C(R){const E=i.get(R);if(E.__webglInit===void 0)return;const z=R.source,Z=f.get(z);if(Z){const et=Z[E.__cacheKey];et.usedTimes--,et.usedTimes===0&&S(R),Object.keys(Z).length===0&&f.delete(z)}i.remove(R)}function S(R){const E=i.get(R);e.deleteTexture(E.__webglTexture);const z=R.source,Z=f.get(z);delete Z[E.__cacheKey],r.memory.textures--}function y(R){const E=i.get(R);if(R.depthTexture&&(R.depthTexture.dispose(),i.remove(R.depthTexture)),R.isWebGLCubeRenderTarget)for(let Z=0;Z<6;Z++){if(Array.isArray(E.__webglFramebuffer[Z]))for(let et=0;et<E.__webglFramebuffer[Z].length;et++)e.deleteFramebuffer(E.__webglFramebuffer[Z][et]);else e.deleteFramebuffer(E.__webglFramebuffer[Z]);E.__webglDepthbuffer&&e.deleteRenderbuffer(E.__webglDepthbuffer[Z])}else{if(Array.isArray(E.__webglFramebuffer))for(let Z=0;Z<E.__webglFramebuffer.length;Z++)e.deleteFramebuffer(E.__webglFramebuffer[Z]);else e.deleteFramebuffer(E.__webglFramebuffer);if(E.__webglDepthbuffer&&e.deleteRenderbuffer(E.__webglDepthbuffer),E.__webglMultisampledFramebuffer&&e.deleteFramebuffer(E.__webglMultisampledFramebuffer),E.__webglColorRenderbuffer)for(let Z=0;Z<E.__webglColorRenderbuffer.length;Z++)E.__webglColorRenderbuffer[Z]&&e.deleteRenderbuffer(E.__webglColorRenderbuffer[Z]);E.__webglDepthRenderbuffer&&e.deleteRenderbuffer(E.__webglDepthRenderbuffer)}const z=R.textures;for(let Z=0,et=z.length;Z<et;Z++){const K=i.get(z[Z]);K.__webglTexture&&(e.deleteTexture(K.__webglTexture),r.memory.textures--),i.remove(z[Z])}i.remove(R)}let P=0;function I(){P=0}function L(){const R=P;return R>=o.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+R+" texture units while this GPU supports only "+o.maxTextures),P+=1,R}function U(R){const E=[];return E.push(R.wrapS),E.push(R.wrapT),E.push(R.wrapR||0),E.push(R.magFilter),E.push(R.minFilter),E.push(R.anisotropy),E.push(R.internalFormat),E.push(R.format),E.push(R.type),E.push(R.generateMipmaps),E.push(R.premultiplyAlpha),E.push(R.flipY),E.push(R.unpackAlignment),E.push(R.colorSpace),E.join()}function V(R,E){const z=i.get(R);if(R.isVideoTexture&&Ct(R),R.isRenderTargetTexture===!1&&R.version>0&&z.__version!==R.version){const Z=R.image;if(Z===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Z.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Y(z,R,E);return}}n.bindTexture(e.TEXTURE_2D,z.__webglTexture,e.TEXTURE0+E)}function H(R,E){const z=i.get(R);if(R.version>0&&z.__version!==R.version){Y(z,R,E);return}n.bindTexture(e.TEXTURE_2D_ARRAY,z.__webglTexture,e.TEXTURE0+E)}function X(R,E){const z=i.get(R);if(R.version>0&&z.__version!==R.version){Y(z,R,E);return}n.bindTexture(e.TEXTURE_3D,z.__webglTexture,e.TEXTURE0+E)}function k(R,E){const z=i.get(R);if(R.version>0&&z.__version!==R.version){q(z,R,E);return}n.bindTexture(e.TEXTURE_CUBE_MAP,z.__webglTexture,e.TEXTURE0+E)}const tt={[Wn]:e.REPEAT,[Lo]:e.CLAMP_TO_EDGE,[gf]:e.MIRRORED_REPEAT},ot={[on]:e.NEAREST,[GE]:e.NEAREST_MIPMAP_NEAREST,[Ha]:e.NEAREST_MIPMAP_LINEAR,[Ae]:e.LINEAR,[Cu]:e.LINEAR_MIPMAP_NEAREST,[yi]:e.LINEAR_MIPMAP_LINEAR},lt={[KE]:e.NEVER,[tw]:e.ALWAYS,[qE]:e.LESS,[Dx]:e.LEQUAL,[ZE]:e.EQUAL,[jE]:e.GEQUAL,[JE]:e.GREATER,[QE]:e.NOTEQUAL};function Tt(R,E){if(E.type===ti&&t.has("OES_texture_float_linear")===!1&&(E.magFilter===Ae||E.magFilter===Cu||E.magFilter===Ha||E.magFilter===yi||E.minFilter===Ae||E.minFilter===Cu||E.minFilter===Ha||E.minFilter===yi)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),e.texParameteri(R,e.TEXTURE_WRAP_S,tt[E.wrapS]),e.texParameteri(R,e.TEXTURE_WRAP_T,tt[E.wrapT]),(R===e.TEXTURE_3D||R===e.TEXTURE_2D_ARRAY)&&e.texParameteri(R,e.TEXTURE_WRAP_R,tt[E.wrapR]),e.texParameteri(R,e.TEXTURE_MAG_FILTER,ot[E.magFilter]),e.texParameteri(R,e.TEXTURE_MIN_FILTER,ot[E.minFilter]),E.compareFunction&&(e.texParameteri(R,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(R,e.TEXTURE_COMPARE_FUNC,lt[E.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===on||E.minFilter!==Ha&&E.minFilter!==yi||E.type===ti&&t.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||i.get(E).__currentAnisotropy){const z=t.get("EXT_texture_filter_anisotropic");e.texParameterf(R,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,o.getMaxAnisotropy())),i.get(E).__currentAnisotropy=E.anisotropy}}}function bt(R,E){let z=!1;R.__webglInit===void 0&&(R.__webglInit=!0,E.addEventListener("dispose",w));const Z=E.source;let et=f.get(Z);et===void 0&&(et={},f.set(Z,et));const K=U(E);if(K!==R.__cacheKey){et[K]===void 0&&(et[K]={texture:e.createTexture(),usedTimes:0},r.memory.textures++,z=!0),et[K].usedTimes++;const yt=et[R.__cacheKey];yt!==void 0&&(et[R.__cacheKey].usedTimes--,yt.usedTimes===0&&S(E)),R.__cacheKey=K,R.__webglTexture=et[K].texture}return z}function Y(R,E,z){let Z=e.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(Z=e.TEXTURE_2D_ARRAY),E.isData3DTexture&&(Z=e.TEXTURE_3D);const et=bt(R,E),K=E.source;n.bindTexture(Z,R.__webglTexture,e.TEXTURE0+z);const yt=i.get(K);if(K.version!==yt.__version||et===!0){n.activeTexture(e.TEXTURE0+z);const ct=ee.getPrimaries(ee.workingColorSpace),pt=E.colorSpace===Mi?null:ee.getPrimaries(E.colorSpace),te=E.colorSpace===Mi||ct===pt?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,E.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,te);let nt=m(E.image,!1,o.maxTextureSize);nt=xe(E,nt);const mt=s.convert(E.format,E.colorSpace),Pt=s.convert(E.type);let Nt=v(E.internalFormat,mt,Pt,E.colorSpace,E.isVideoTexture);Tt(Z,E);let gt;const jt=E.mipmaps,Xt=E.isVideoTexture!==!0,ge=yt.__version===void 0||et===!0,D=K.dataReady,at=b(E,nt);if(E.isDepthTexture)Nt=M(E.format===qs,E.type),ge&&(Xt?n.texStorage2D(e.TEXTURE_2D,1,Nt,nt.width,nt.height):n.texImage2D(e.TEXTURE_2D,0,Nt,nt.width,nt.height,0,mt,Pt,null));else if(E.isDataTexture)if(jt.length>0){Xt&&ge&&n.texStorage2D(e.TEXTURE_2D,at,Nt,jt[0].width,jt[0].height);for(let $=0,J=jt.length;$<J;$++)gt=jt[$],Xt?D&&n.texSubImage2D(e.TEXTURE_2D,$,0,0,gt.width,gt.height,mt,Pt,gt.data):n.texImage2D(e.TEXTURE_2D,$,Nt,gt.width,gt.height,0,mt,Pt,gt.data);E.generateMipmaps=!1}else Xt?(ge&&n.texStorage2D(e.TEXTURE_2D,at,Nt,nt.width,nt.height),D&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,nt.width,nt.height,mt,Pt,nt.data)):n.texImage2D(e.TEXTURE_2D,0,Nt,nt.width,nt.height,0,mt,Pt,nt.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){Xt&&ge&&n.texStorage3D(e.TEXTURE_2D_ARRAY,at,Nt,jt[0].width,jt[0].height,nt.depth);for(let $=0,J=jt.length;$<J;$++)if(gt=jt[$],E.format!==qe)if(mt!==null)if(Xt){if(D)if(E.layerUpdates.size>0){const dt=_m(gt.width,gt.height,E.format,E.type);for(const ht of E.layerUpdates){const Ht=gt.data.subarray(ht*dt/gt.data.BYTES_PER_ELEMENT,(ht+1)*dt/gt.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,$,0,0,ht,gt.width,gt.height,1,mt,Ht)}E.clearLayerUpdates()}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,$,0,0,0,gt.width,gt.height,nt.depth,mt,gt.data)}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,$,Nt,gt.width,gt.height,nt.depth,0,gt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Xt?D&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,$,0,0,0,gt.width,gt.height,nt.depth,mt,Pt,gt.data):n.texImage3D(e.TEXTURE_2D_ARRAY,$,Nt,gt.width,gt.height,nt.depth,0,mt,Pt,gt.data)}else{Xt&&ge&&n.texStorage2D(e.TEXTURE_2D,at,Nt,jt[0].width,jt[0].height);for(let $=0,J=jt.length;$<J;$++)gt=jt[$],E.format!==qe?mt!==null?Xt?D&&n.compressedTexSubImage2D(e.TEXTURE_2D,$,0,0,gt.width,gt.height,mt,gt.data):n.compressedTexImage2D(e.TEXTURE_2D,$,Nt,gt.width,gt.height,0,gt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Xt?D&&n.texSubImage2D(e.TEXTURE_2D,$,0,0,gt.width,gt.height,mt,Pt,gt.data):n.texImage2D(e.TEXTURE_2D,$,Nt,gt.width,gt.height,0,mt,Pt,gt.data)}else if(E.isDataArrayTexture)if(Xt){if(ge&&n.texStorage3D(e.TEXTURE_2D_ARRAY,at,Nt,nt.width,nt.height,nt.depth),D)if(E.layerUpdates.size>0){const $=_m(nt.width,nt.height,E.format,E.type);for(const J of E.layerUpdates){const dt=nt.data.subarray(J*$/nt.data.BYTES_PER_ELEMENT,(J+1)*$/nt.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,J,nt.width,nt.height,1,mt,Pt,dt)}E.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,nt.width,nt.height,nt.depth,mt,Pt,nt.data)}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,Nt,nt.width,nt.height,nt.depth,0,mt,Pt,nt.data);else if(E.isData3DTexture)Xt?(ge&&n.texStorage3D(e.TEXTURE_3D,at,Nt,nt.width,nt.height,nt.depth),D&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,nt.width,nt.height,nt.depth,mt,Pt,nt.data)):n.texImage3D(e.TEXTURE_3D,0,Nt,nt.width,nt.height,nt.depth,0,mt,Pt,nt.data);else if(E.isFramebufferTexture){if(ge)if(Xt)n.texStorage2D(e.TEXTURE_2D,at,Nt,nt.width,nt.height);else{let $=nt.width,J=nt.height;for(let dt=0;dt<at;dt++)n.texImage2D(e.TEXTURE_2D,dt,Nt,$,J,0,mt,Pt,null),$>>=1,J>>=1}}else if(jt.length>0){if(Xt&&ge){const $=At(jt[0]);n.texStorage2D(e.TEXTURE_2D,at,Nt,$.width,$.height)}for(let $=0,J=jt.length;$<J;$++)gt=jt[$],Xt?D&&n.texSubImage2D(e.TEXTURE_2D,$,0,0,mt,Pt,gt):n.texImage2D(e.TEXTURE_2D,$,Nt,mt,Pt,gt);E.generateMipmaps=!1}else if(Xt){if(ge){const $=At(nt);n.texStorage2D(e.TEXTURE_2D,at,Nt,$.width,$.height)}D&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,mt,Pt,nt)}else n.texImage2D(e.TEXTURE_2D,0,Nt,mt,Pt,nt);g(E)&&_(Z),yt.__version=K.version,E.onUpdate&&E.onUpdate(E)}R.__version=E.version}function q(R,E,z){if(E.image.length!==6)return;const Z=bt(R,E),et=E.source;n.bindTexture(e.TEXTURE_CUBE_MAP,R.__webglTexture,e.TEXTURE0+z);const K=i.get(et);if(et.version!==K.__version||Z===!0){n.activeTexture(e.TEXTURE0+z);const yt=ee.getPrimaries(ee.workingColorSpace),ct=E.colorSpace===Mi?null:ee.getPrimaries(E.colorSpace),pt=E.colorSpace===Mi||yt===ct?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,E.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,E.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,pt);const te=E.isCompressedTexture||E.image[0].isCompressedTexture,nt=E.image[0]&&E.image[0].isDataTexture,mt=[];for(let J=0;J<6;J++)!te&&!nt?mt[J]=m(E.image[J],!0,o.maxCubemapSize):mt[J]=nt?E.image[J].image:E.image[J],mt[J]=xe(E,mt[J]);const Pt=mt[0],Nt=s.convert(E.format,E.colorSpace),gt=s.convert(E.type),jt=v(E.internalFormat,Nt,gt,E.colorSpace),Xt=E.isVideoTexture!==!0,ge=K.__version===void 0||Z===!0,D=et.dataReady;let at=b(E,Pt);Tt(e.TEXTURE_CUBE_MAP,E);let $;if(te){Xt&&ge&&n.texStorage2D(e.TEXTURE_CUBE_MAP,at,jt,Pt.width,Pt.height);for(let J=0;J<6;J++){$=mt[J].mipmaps;for(let dt=0;dt<$.length;dt++){const ht=$[dt];E.format!==qe?Nt!==null?Xt?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,dt,0,0,ht.width,ht.height,Nt,ht.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,dt,jt,ht.width,ht.height,0,ht.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Xt?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,dt,0,0,ht.width,ht.height,Nt,gt,ht.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,dt,jt,ht.width,ht.height,0,Nt,gt,ht.data)}}}else{if($=E.mipmaps,Xt&&ge){$.length>0&&at++;const J=At(mt[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,at,jt,J.width,J.height)}for(let J=0;J<6;J++)if(nt){Xt?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,0,0,mt[J].width,mt[J].height,Nt,gt,mt[J].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,jt,mt[J].width,mt[J].height,0,Nt,gt,mt[J].data);for(let dt=0;dt<$.length;dt++){const Ht=$[dt].image[J].image;Xt?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,dt+1,0,0,Ht.width,Ht.height,Nt,gt,Ht.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,dt+1,jt,Ht.width,Ht.height,0,Nt,gt,Ht.data)}}else{Xt?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,0,0,Nt,gt,mt[J]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,0,jt,Nt,gt,mt[J]);for(let dt=0;dt<$.length;dt++){const ht=$[dt];Xt?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,dt+1,0,0,Nt,gt,ht.image[J]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+J,dt+1,jt,Nt,gt,ht.image[J])}}}g(E)&&_(e.TEXTURE_CUBE_MAP),K.__version=et.version,E.onUpdate&&E.onUpdate(E)}R.__version=E.version}function ut(R,E,z,Z,et,K){const yt=s.convert(z.format,z.colorSpace),ct=s.convert(z.type),pt=v(z.internalFormat,yt,ct,z.colorSpace),te=i.get(E),nt=i.get(z);if(nt.__renderTarget=E,!te.__hasExternalTextures){const mt=Math.max(1,E.width>>K),Pt=Math.max(1,E.height>>K);et===e.TEXTURE_3D||et===e.TEXTURE_2D_ARRAY?n.texImage3D(et,K,pt,mt,Pt,E.depth,0,yt,ct,null):n.texImage2D(et,K,pt,mt,Pt,0,yt,ct,null)}n.bindFramebuffer(e.FRAMEBUFFER,R),Qt(E)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,Z,et,nt.__webglTexture,0,Jt(E)):(et===e.TEXTURE_2D||et>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&et<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,Z,et,nt.__webglTexture,K),n.bindFramebuffer(e.FRAMEBUFFER,null)}function st(R,E,z){if(e.bindRenderbuffer(e.RENDERBUFFER,R),E.depthBuffer){const Z=E.depthTexture,et=Z&&Z.isDepthTexture?Z.type:null,K=M(E.stencilBuffer,et),yt=E.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,ct=Jt(E);Qt(E)?a.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ct,K,E.width,E.height):z?e.renderbufferStorageMultisample(e.RENDERBUFFER,ct,K,E.width,E.height):e.renderbufferStorage(e.RENDERBUFFER,K,E.width,E.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,yt,e.RENDERBUFFER,R)}else{const Z=E.textures;for(let et=0;et<Z.length;et++){const K=Z[et],yt=s.convert(K.format,K.colorSpace),ct=s.convert(K.type),pt=v(K.internalFormat,yt,ct,K.colorSpace),te=Jt(E);z&&Qt(E)===!1?e.renderbufferStorageMultisample(e.RENDERBUFFER,te,pt,E.width,E.height):Qt(E)?a.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,te,pt,E.width,E.height):e.renderbufferStorage(e.RENDERBUFFER,pt,E.width,E.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function vt(R,E){if(E&&E.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(n.bindFramebuffer(e.FRAMEBUFFER,R),!(E.depthTexture&&E.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const Z=i.get(E.depthTexture);Z.__renderTarget=E,(!Z.__webglTexture||E.depthTexture.image.width!==E.width||E.depthTexture.image.height!==E.height)&&(E.depthTexture.image.width=E.width,E.depthTexture.image.height=E.height,E.depthTexture.needsUpdate=!0),V(E.depthTexture,0);const et=Z.__webglTexture,K=Jt(E);if(E.depthTexture.format===Os)Qt(E)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,et,0,K):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,et,0);else if(E.depthTexture.format===qs)Qt(E)?a.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,et,0,K):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,et,0);else throw new Error("Unknown depthTexture format")}function Rt(R){const E=i.get(R),z=R.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==R.depthTexture){const Z=R.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),Z){const et=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,Z.removeEventListener("dispose",et)};Z.addEventListener("dispose",et),E.__depthDisposeCallback=et}E.__boundDepthTexture=Z}if(R.depthTexture&&!E.__autoAllocateDepthBuffer){if(z)throw new Error("target.depthTexture not supported in Cube render targets");vt(E.__webglFramebuffer,R)}else if(z){E.__webglDepthbuffer=[];for(let Z=0;Z<6;Z++)if(n.bindFramebuffer(e.FRAMEBUFFER,E.__webglFramebuffer[Z]),E.__webglDepthbuffer[Z]===void 0)E.__webglDepthbuffer[Z]=e.createRenderbuffer(),st(E.__webglDepthbuffer[Z],R,!1);else{const et=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,K=E.__webglDepthbuffer[Z];e.bindRenderbuffer(e.RENDERBUFFER,K),e.framebufferRenderbuffer(e.FRAMEBUFFER,et,e.RENDERBUFFER,K)}}else if(n.bindFramebuffer(e.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=e.createRenderbuffer(),st(E.__webglDepthbuffer,R,!1);else{const Z=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,et=E.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,et),e.framebufferRenderbuffer(e.FRAMEBUFFER,Z,e.RENDERBUFFER,et)}n.bindFramebuffer(e.FRAMEBUFFER,null)}function Ot(R,E,z){const Z=i.get(R);E!==void 0&&ut(Z.__webglFramebuffer,R,R.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),z!==void 0&&Rt(R)}function oe(R){const E=R.texture,z=i.get(R),Z=i.get(E);R.addEventListener("dispose",A);const et=R.textures,K=R.isWebGLCubeRenderTarget===!0,yt=et.length>1;if(yt||(Z.__webglTexture===void 0&&(Z.__webglTexture=e.createTexture()),Z.__version=E.version,r.memory.textures++),K){z.__webglFramebuffer=[];for(let ct=0;ct<6;ct++)if(E.mipmaps&&E.mipmaps.length>0){z.__webglFramebuffer[ct]=[];for(let pt=0;pt<E.mipmaps.length;pt++)z.__webglFramebuffer[ct][pt]=e.createFramebuffer()}else z.__webglFramebuffer[ct]=e.createFramebuffer()}else{if(E.mipmaps&&E.mipmaps.length>0){z.__webglFramebuffer=[];for(let ct=0;ct<E.mipmaps.length;ct++)z.__webglFramebuffer[ct]=e.createFramebuffer()}else z.__webglFramebuffer=e.createFramebuffer();if(yt)for(let ct=0,pt=et.length;ct<pt;ct++){const te=i.get(et[ct]);te.__webglTexture===void 0&&(te.__webglTexture=e.createTexture(),r.memory.textures++)}if(R.samples>0&&Qt(R)===!1){z.__webglMultisampledFramebuffer=e.createFramebuffer(),z.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let ct=0;ct<et.length;ct++){const pt=et[ct];z.__webglColorRenderbuffer[ct]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,z.__webglColorRenderbuffer[ct]);const te=s.convert(pt.format,pt.colorSpace),nt=s.convert(pt.type),mt=v(pt.internalFormat,te,nt,pt.colorSpace,R.isXRRenderTarget===!0),Pt=Jt(R);e.renderbufferStorageMultisample(e.RENDERBUFFER,Pt,mt,R.width,R.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+ct,e.RENDERBUFFER,z.__webglColorRenderbuffer[ct])}e.bindRenderbuffer(e.RENDERBUFFER,null),R.depthBuffer&&(z.__webglDepthRenderbuffer=e.createRenderbuffer(),st(z.__webglDepthRenderbuffer,R,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(K){n.bindTexture(e.TEXTURE_CUBE_MAP,Z.__webglTexture),Tt(e.TEXTURE_CUBE_MAP,E);for(let ct=0;ct<6;ct++)if(E.mipmaps&&E.mipmaps.length>0)for(let pt=0;pt<E.mipmaps.length;pt++)ut(z.__webglFramebuffer[ct][pt],R,E,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+ct,pt);else ut(z.__webglFramebuffer[ct],R,E,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0);g(E)&&_(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(yt){for(let ct=0,pt=et.length;ct<pt;ct++){const te=et[ct],nt=i.get(te);n.bindTexture(e.TEXTURE_2D,nt.__webglTexture),Tt(e.TEXTURE_2D,te),ut(z.__webglFramebuffer,R,te,e.COLOR_ATTACHMENT0+ct,e.TEXTURE_2D,0),g(te)&&_(e.TEXTURE_2D)}n.unbindTexture()}else{let ct=e.TEXTURE_2D;if((R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(ct=R.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(ct,Z.__webglTexture),Tt(ct,E),E.mipmaps&&E.mipmaps.length>0)for(let pt=0;pt<E.mipmaps.length;pt++)ut(z.__webglFramebuffer[pt],R,E,e.COLOR_ATTACHMENT0,ct,pt);else ut(z.__webglFramebuffer,R,E,e.COLOR_ATTACHMENT0,ct,0);g(E)&&_(ct),n.unbindTexture()}R.depthBuffer&&Rt(R)}function kt(R){const E=R.textures;for(let z=0,Z=E.length;z<Z;z++){const et=E[z];if(g(et)){const K=x(R),yt=i.get(et).__webglTexture;n.bindTexture(K,yt),_(K),n.unbindTexture()}}}const Ft=[],O=[];function Sn(R){if(R.samples>0){if(Qt(R)===!1){const E=R.textures,z=R.width,Z=R.height;let et=e.COLOR_BUFFER_BIT;const K=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,yt=i.get(R),ct=E.length>1;if(ct)for(let pt=0;pt<E.length;pt++)n.bindFramebuffer(e.FRAMEBUFFER,yt.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+pt,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,yt.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+pt,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,yt.__webglMultisampledFramebuffer),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,yt.__webglFramebuffer);for(let pt=0;pt<E.length;pt++){if(R.resolveDepthBuffer&&(R.depthBuffer&&(et|=e.DEPTH_BUFFER_BIT),R.stencilBuffer&&R.resolveStencilBuffer&&(et|=e.STENCIL_BUFFER_BIT)),ct){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,yt.__webglColorRenderbuffer[pt]);const te=i.get(E[pt]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,te,0)}e.blitFramebuffer(0,0,z,Z,0,0,z,Z,et,e.NEAREST),c===!0&&(Ft.length=0,O.length=0,Ft.push(e.COLOR_ATTACHMENT0+pt),R.depthBuffer&&R.resolveDepthBuffer===!1&&(Ft.push(K),O.push(K),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,O)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Ft))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),ct)for(let pt=0;pt<E.length;pt++){n.bindFramebuffer(e.FRAMEBUFFER,yt.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+pt,e.RENDERBUFFER,yt.__webglColorRenderbuffer[pt]);const te=i.get(E[pt]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,yt.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+pt,e.TEXTURE_2D,te,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,yt.__webglMultisampledFramebuffer)}else if(R.depthBuffer&&R.resolveDepthBuffer===!1&&c){const E=R.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[E])}}}function Jt(R){return Math.min(o.maxSamples,R.samples)}function Qt(R){const E=i.get(R);return R.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function Ct(R){const E=r.render.frame;u.get(R)!==E&&(u.set(R,E),R.update())}function xe(R,E){const z=R.colorSpace,Z=R.format,et=R.type;return R.isCompressedTexture===!0||R.isVideoTexture===!0||z!==ur&&z!==Mi&&(ee.getTransfer(z)===pe?(Z!==qe||et!==li)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",z)),E}function At(R){return typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement?(l.width=R.naturalWidth||R.width,l.height=R.naturalHeight||R.height):typeof VideoFrame<"u"&&R instanceof VideoFrame?(l.width=R.displayWidth,l.height=R.displayHeight):(l.width=R.width,l.height=R.height),l}this.allocateTextureUnit=L,this.resetTextureUnits=I,this.setTexture2D=V,this.setTexture2DArray=H,this.setTexture3D=X,this.setTextureCube=k,this.rebindTextures=Ot,this.setupRenderTarget=oe,this.updateRenderTargetMipmap=kt,this.updateMultisampleRenderTarget=Sn,this.setupDepthRenderbuffer=Rt,this.setupFrameBufferTexture=ut,this.useMultisampledRTT=Qt}function MR(e,t){function n(i,o=Mi){let s;const r=ee.getTransfer(o);if(i===li)return e.UNSIGNED_BYTE;if(i===qd)return e.UNSIGNED_SHORT_4_4_4_4;if(i===Zd)return e.UNSIGNED_SHORT_5_5_5_1;if(i===Ax)return e.UNSIGNED_INT_5_9_9_9_REV;if(i===wx)return e.BYTE;if(i===Tx)return e.SHORT;if(i===fa)return e.UNSIGNED_SHORT;if(i===Kd)return e.INT;if(i===Go)return e.UNSIGNED_INT;if(i===ti)return e.FLOAT;if(i===lr)return e.HALF_FLOAT;if(i===bx)return e.ALPHA;if(i===Rx)return e.RGB;if(i===qe)return e.RGBA;if(i===Cx)return e.LUMINANCE;if(i===Px)return e.LUMINANCE_ALPHA;if(i===Os)return e.DEPTH_COMPONENT;if(i===qs)return e.DEPTH_STENCIL;if(i===Jd)return e.RED;if(i===Qd)return e.RED_INTEGER;if(i===Ix)return e.RG;if(i===jd)return e.RG_INTEGER;if(i===tp)return e.RGBA_INTEGER;if(i===Gc||i===Wc||i===Vc||i===Xc)if(r===pe)if(s=t.get("WEBGL_compressed_texture_s3tc_srgb"),s!==null){if(i===Gc)return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Wc)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Vc)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Xc)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(s=t.get("WEBGL_compressed_texture_s3tc"),s!==null){if(i===Gc)return s.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Wc)return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Vc)return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Xc)return s.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===_f||i===xf||i===Mf||i===vf)if(s=t.get("WEBGL_compressed_texture_pvrtc"),s!==null){if(i===_f)return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===xf)return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===Mf)return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===vf)return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===yf||i===Sf||i===Ef)if(s=t.get("WEBGL_compressed_texture_etc"),s!==null){if(i===yf||i===Sf)return r===pe?s.COMPRESSED_SRGB8_ETC2:s.COMPRESSED_RGB8_ETC2;if(i===Ef)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:s.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===wf||i===Tf||i===Af||i===bf||i===Rf||i===Cf||i===Pf||i===If||i===Lf||i===Df||i===Nf||i===Of||i===Uf||i===Ff)if(s=t.get("WEBGL_compressed_texture_astc"),s!==null){if(i===wf)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:s.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===Tf)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:s.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===Af)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:s.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===bf)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:s.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===Rf)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:s.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===Cf)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:s.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===Pf)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:s.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===If)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:s.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===Lf)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:s.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===Df)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:s.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===Nf)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:s.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===Of)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:s.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===Uf)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:s.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===Ff)return r===pe?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:s.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===Yc||i===Bf||i===kf)if(s=t.get("EXT_texture_compression_bptc"),s!==null){if(i===Yc)return r===pe?s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:s.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Bf)return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===kf)return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===Lx||i===Hf||i===zf||i===Gf)if(s=t.get("EXT_texture_compression_rgtc"),s!==null){if(i===Yc)return s.COMPRESSED_RED_RGTC1_EXT;if(i===Hf)return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===zf)return s.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Gf)return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Ks?e.UNSIGNED_INT_24_8:e[i]!==void 0?e[i]:null}return{convert:n}}class vR extends ln{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}}class Ei extends Ee{constructor(){super(),this.isGroup=!0,this.type="Group"}}const yR={type:"move"};class nh{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ei,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ei,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new N,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new N),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ei,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new N,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new N),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const n=this._hand;if(n)for(const i of t.hand.values())this._getHandJoint(n,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,n,i){let o=null,s=null,r=null;const a=this._targetRay,c=this._grip,l=this._hand;if(t&&n.session.visibilityState!=="visible-blurred"){if(l&&t.hand){r=!0;for(const m of t.hand.values()){const g=n.getJointPose(m,i),_=this._getHandJoint(l,m);g!==null&&(_.matrix.fromArray(g.transform.matrix),_.matrix.decompose(_.position,_.rotation,_.scale),_.matrixWorldNeedsUpdate=!0,_.jointRadius=g.radius),_.visible=g!==null}const u=l.joints["index-finger-tip"],h=l.joints["thumb-tip"],f=u.position.distanceTo(h.position),d=.02,p=.005;l.inputState.pinching&&f>d+p?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=d-p&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(s=n.getPose(t.gripSpace,i),s!==null&&(c.matrix.fromArray(s.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,s.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(s.linearVelocity)):c.hasLinearVelocity=!1,s.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(s.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(o=n.getPose(t.targetRaySpace,i),o===null&&s!==null&&(o=s),o!==null&&(a.matrix.fromArray(o.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,o.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(o.linearVelocity)):a.hasLinearVelocity=!1,o.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(o.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(yR)))}return a!==null&&(a.visible=o!==null),c!==null&&(c.visible=s!==null),l!==null&&(l.visible=r!==null),this}_getHandJoint(t,n){if(t.joints[n.jointName]===void 0){const i=new Ei;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[n.jointName]=i,t.add(i)}return t.joints[n.jointName]}}const SR=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,ER=`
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

}`;class wR{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,n,i){if(this.texture===null){const o=new We,s=t.properties.get(o);s.__webglTexture=n.texture,(n.depthNear!=i.depthNear||n.depthFar!=i.depthFar)&&(this.depthNear=n.depthNear,this.depthFar=n.depthFar),this.texture=o}}getMesh(t){if(this.texture!==null&&this.mesh===null){const n=t.cameras[0].viewport,i=new Xn({vertexShader:SR,fragmentShader:ER,uniforms:{depthColor:{value:this.texture},depthWidth:{value:n.z},depthHeight:{value:n.w}}});this.mesh=new Lt(new Ni(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class TR extends hr{constructor(t,n){super();const i=this;let o=null,s=1,r=null,a="local-floor",c=1,l=null,u=null,h=null,f=null,d=null,p=null;const m=new wR,g=n.getContextAttributes();let _=null,x=null;const v=[],M=[],b=new wt;let w=null;const A=new ln;A.viewport=new he;const C=new ln;C.viewport=new he;const S=[A,C],y=new vR;let P=null,I=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Y){let q=v[Y];return q===void 0&&(q=new nh,v[Y]=q),q.getTargetRaySpace()},this.getControllerGrip=function(Y){let q=v[Y];return q===void 0&&(q=new nh,v[Y]=q),q.getGripSpace()},this.getHand=function(Y){let q=v[Y];return q===void 0&&(q=new nh,v[Y]=q),q.getHandSpace()};function L(Y){const q=M.indexOf(Y.inputSource);if(q===-1)return;const ut=v[q];ut!==void 0&&(ut.update(Y.inputSource,Y.frame,l||r),ut.dispatchEvent({type:Y.type,data:Y.inputSource}))}function U(){o.removeEventListener("select",L),o.removeEventListener("selectstart",L),o.removeEventListener("selectend",L),o.removeEventListener("squeeze",L),o.removeEventListener("squeezestart",L),o.removeEventListener("squeezeend",L),o.removeEventListener("end",U),o.removeEventListener("inputsourceschange",V);for(let Y=0;Y<v.length;Y++){const q=M[Y];q!==null&&(M[Y]=null,v[Y].disconnect(q))}P=null,I=null,m.reset(),t.setRenderTarget(_),d=null,f=null,h=null,o=null,x=null,bt.stop(),i.isPresenting=!1,t.setPixelRatio(w),t.setSize(b.width,b.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Y){s=Y,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Y){a=Y,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||r},this.setReferenceSpace=function(Y){l=Y},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return h},this.getFrame=function(){return p},this.getSession=function(){return o},this.setSession=async function(Y){if(o=Y,o!==null){if(_=t.getRenderTarget(),o.addEventListener("select",L),o.addEventListener("selectstart",L),o.addEventListener("selectend",L),o.addEventListener("squeeze",L),o.addEventListener("squeezestart",L),o.addEventListener("squeezeend",L),o.addEventListener("end",U),o.addEventListener("inputsourceschange",V),g.xrCompatible!==!0&&await n.makeXRCompatible(),w=t.getPixelRatio(),t.getSize(b),o.renderState.layers===void 0){const q={antialias:g.antialias,alpha:!0,depth:g.depth,stencil:g.stencil,framebufferScaleFactor:s};d=new XRWebGLLayer(o,n,q),o.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),x=new ao(d.framebufferWidth,d.framebufferHeight,{format:qe,type:li,colorSpace:t.outputColorSpace,stencilBuffer:g.stencil})}else{let q=null,ut=null,st=null;g.depth&&(st=g.stencil?n.DEPTH24_STENCIL8:n.DEPTH_COMPONENT24,q=g.stencil?qs:Os,ut=g.stencil?Ks:Go);const vt={colorFormat:n.RGBA8,depthFormat:st,scaleFactor:s};h=new XRWebGLBinding(o,n),f=h.createProjectionLayer(vt),o.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),x=new ao(f.textureWidth,f.textureHeight,{format:qe,type:li,depthTexture:new Vx(f.textureWidth,f.textureHeight,ut,void 0,void 0,void 0,void 0,void 0,void 0,q),stencilBuffer:g.stencil,colorSpace:t.outputColorSpace,samples:g.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}x.isXRRenderTarget=!0,this.setFoveation(c),l=null,r=await o.requestReferenceSpace(a),bt.setContext(o),bt.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(o!==null)return o.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function V(Y){for(let q=0;q<Y.removed.length;q++){const ut=Y.removed[q],st=M.indexOf(ut);st>=0&&(M[st]=null,v[st].disconnect(ut))}for(let q=0;q<Y.added.length;q++){const ut=Y.added[q];let st=M.indexOf(ut);if(st===-1){for(let Rt=0;Rt<v.length;Rt++)if(Rt>=M.length){M.push(ut),st=Rt;break}else if(M[Rt]===null){M[Rt]=ut,st=Rt;break}if(st===-1)break}const vt=v[st];vt&&vt.connect(ut)}}const H=new N,X=new N;function k(Y,q,ut){H.setFromMatrixPosition(q.matrixWorld),X.setFromMatrixPosition(ut.matrixWorld);const st=H.distanceTo(X),vt=q.projectionMatrix.elements,Rt=ut.projectionMatrix.elements,Ot=vt[14]/(vt[10]-1),oe=vt[14]/(vt[10]+1),kt=(vt[9]+1)/vt[5],Ft=(vt[9]-1)/vt[5],O=(vt[8]-1)/vt[0],Sn=(Rt[8]+1)/Rt[0],Jt=Ot*O,Qt=Ot*Sn,Ct=st/(-O+Sn),xe=Ct*-O;if(q.matrixWorld.decompose(Y.position,Y.quaternion,Y.scale),Y.translateX(xe),Y.translateZ(Ct),Y.matrixWorld.compose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldInverse.copy(Y.matrixWorld).invert(),vt[10]===-1)Y.projectionMatrix.copy(q.projectionMatrix),Y.projectionMatrixInverse.copy(q.projectionMatrixInverse);else{const At=Ot+Ct,R=oe+Ct,E=Jt-xe,z=Qt+(st-xe),Z=kt*oe/R*At,et=Ft*oe/R*At;Y.projectionMatrix.makePerspective(E,z,Z,et,At,R),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert()}}function tt(Y,q){q===null?Y.matrixWorld.copy(Y.matrix):Y.matrixWorld.multiplyMatrices(q.matrixWorld,Y.matrix),Y.matrixWorldInverse.copy(Y.matrixWorld).invert()}this.updateCamera=function(Y){if(o===null)return;let q=Y.near,ut=Y.far;m.texture!==null&&(m.depthNear>0&&(q=m.depthNear),m.depthFar>0&&(ut=m.depthFar)),y.near=C.near=A.near=q,y.far=C.far=A.far=ut,(P!==y.near||I!==y.far)&&(o.updateRenderState({depthNear:y.near,depthFar:y.far}),P=y.near,I=y.far),A.layers.mask=Y.layers.mask|2,C.layers.mask=Y.layers.mask|4,y.layers.mask=A.layers.mask|C.layers.mask;const st=Y.parent,vt=y.cameras;tt(y,st);for(let Rt=0;Rt<vt.length;Rt++)tt(vt[Rt],st);vt.length===2?k(y,A,C):y.projectionMatrix.copy(A.projectionMatrix),ot(Y,y,st)};function ot(Y,q,ut){ut===null?Y.matrix.copy(q.matrixWorld):(Y.matrix.copy(ut.matrixWorld),Y.matrix.invert(),Y.matrix.multiply(q.matrixWorld)),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.updateMatrixWorld(!0),Y.projectionMatrix.copy(q.projectionMatrix),Y.projectionMatrixInverse.copy(q.projectionMatrixInverse),Y.isPerspectiveCamera&&(Y.fov=da*2*Math.atan(1/Y.projectionMatrix.elements[5]),Y.zoom=1)}this.getCamera=function(){return y},this.getFoveation=function(){if(!(f===null&&d===null))return c},this.setFoveation=function(Y){c=Y,f!==null&&(f.fixedFoveation=Y),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=Y)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(y)};let lt=null;function Tt(Y,q){if(u=q.getViewerPose(l||r),p=q,u!==null){const ut=u.views;d!==null&&(t.setRenderTargetFramebuffer(x,d.framebuffer),t.setRenderTarget(x));let st=!1;ut.length!==y.cameras.length&&(y.cameras.length=0,st=!0);for(let Rt=0;Rt<ut.length;Rt++){const Ot=ut[Rt];let oe=null;if(d!==null)oe=d.getViewport(Ot);else{const Ft=h.getViewSubImage(f,Ot);oe=Ft.viewport,Rt===0&&(t.setRenderTargetTextures(x,Ft.colorTexture,f.ignoreDepthValues?void 0:Ft.depthStencilTexture),t.setRenderTarget(x))}let kt=S[Rt];kt===void 0&&(kt=new ln,kt.layers.enable(Rt),kt.viewport=new he,S[Rt]=kt),kt.matrix.fromArray(Ot.transform.matrix),kt.matrix.decompose(kt.position,kt.quaternion,kt.scale),kt.projectionMatrix.fromArray(Ot.projectionMatrix),kt.projectionMatrixInverse.copy(kt.projectionMatrix).invert(),kt.viewport.set(oe.x,oe.y,oe.width,oe.height),Rt===0&&(y.matrix.copy(kt.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),st===!0&&y.cameras.push(kt)}const vt=o.enabledFeatures;if(vt&&vt.includes("depth-sensing")){const Rt=h.getDepthInformation(ut[0]);Rt&&Rt.isValid&&Rt.texture&&m.init(t,Rt,o.renderState)}}for(let ut=0;ut<v.length;ut++){const st=M[ut],vt=v[ut];st!==null&&vt!==void 0&&vt.update(st,q,l||r)}lt&&lt(Y,q),q.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:q}),p=null}const bt=new Wx;bt.setAnimationLoop(Tt),this.setAnimationLoop=function(Y){lt=Y},this.dispose=function(){}}}const So=new Vn,AR=new ne;function bR(e,t){function n(g,_){g.matrixAutoUpdate===!0&&g.updateMatrix(),_.value.copy(g.matrix)}function i(g,_){_.color.getRGB(g.fogColor.value,Hx(e)),_.isFog?(g.fogNear.value=_.near,g.fogFar.value=_.far):_.isFogExp2&&(g.fogDensity.value=_.density)}function o(g,_,x,v,M){_.isMeshBasicMaterial||_.isMeshLambertMaterial?s(g,_):_.isMeshToonMaterial?(s(g,_),h(g,_)):_.isMeshPhongMaterial?(s(g,_),u(g,_)):_.isMeshStandardMaterial?(s(g,_),f(g,_),_.isMeshPhysicalMaterial&&d(g,_,M)):_.isMeshMatcapMaterial?(s(g,_),p(g,_)):_.isMeshDepthMaterial?s(g,_):_.isMeshDistanceMaterial?(s(g,_),m(g,_)):_.isMeshNormalMaterial?s(g,_):_.isLineBasicMaterial?(r(g,_),_.isLineDashedMaterial&&a(g,_)):_.isPointsMaterial?c(g,_,x,v):_.isSpriteMaterial?l(g,_):_.isShadowMaterial?(g.color.value.copy(_.color),g.opacity.value=_.opacity):_.isShaderMaterial&&(_.uniformsNeedUpdate=!1)}function s(g,_){g.opacity.value=_.opacity,_.color&&g.diffuse.value.copy(_.color),_.emissive&&g.emissive.value.copy(_.emissive).multiplyScalar(_.emissiveIntensity),_.map&&(g.map.value=_.map,n(_.map,g.mapTransform)),_.alphaMap&&(g.alphaMap.value=_.alphaMap,n(_.alphaMap,g.alphaMapTransform)),_.bumpMap&&(g.bumpMap.value=_.bumpMap,n(_.bumpMap,g.bumpMapTransform),g.bumpScale.value=_.bumpScale,_.side===nn&&(g.bumpScale.value*=-1)),_.normalMap&&(g.normalMap.value=_.normalMap,n(_.normalMap,g.normalMapTransform),g.normalScale.value.copy(_.normalScale),_.side===nn&&g.normalScale.value.negate()),_.displacementMap&&(g.displacementMap.value=_.displacementMap,n(_.displacementMap,g.displacementMapTransform),g.displacementScale.value=_.displacementScale,g.displacementBias.value=_.displacementBias),_.emissiveMap&&(g.emissiveMap.value=_.emissiveMap,n(_.emissiveMap,g.emissiveMapTransform)),_.specularMap&&(g.specularMap.value=_.specularMap,n(_.specularMap,g.specularMapTransform)),_.alphaTest>0&&(g.alphaTest.value=_.alphaTest);const x=t.get(_),v=x.envMap,M=x.envMapRotation;v&&(g.envMap.value=v,So.copy(M),So.x*=-1,So.y*=-1,So.z*=-1,v.isCubeTexture&&v.isRenderTargetTexture===!1&&(So.y*=-1,So.z*=-1),g.envMapRotation.value.setFromMatrix4(AR.makeRotationFromEuler(So)),g.flipEnvMap.value=v.isCubeTexture&&v.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=_.reflectivity,g.ior.value=_.ior,g.refractionRatio.value=_.refractionRatio),_.lightMap&&(g.lightMap.value=_.lightMap,g.lightMapIntensity.value=_.lightMapIntensity,n(_.lightMap,g.lightMapTransform)),_.aoMap&&(g.aoMap.value=_.aoMap,g.aoMapIntensity.value=_.aoMapIntensity,n(_.aoMap,g.aoMapTransform))}function r(g,_){g.diffuse.value.copy(_.color),g.opacity.value=_.opacity,_.map&&(g.map.value=_.map,n(_.map,g.mapTransform))}function a(g,_){g.dashSize.value=_.dashSize,g.totalSize.value=_.dashSize+_.gapSize,g.scale.value=_.scale}function c(g,_,x,v){g.diffuse.value.copy(_.color),g.opacity.value=_.opacity,g.size.value=_.size*x,g.scale.value=v*.5,_.map&&(g.map.value=_.map,n(_.map,g.uvTransform)),_.alphaMap&&(g.alphaMap.value=_.alphaMap,n(_.alphaMap,g.alphaMapTransform)),_.alphaTest>0&&(g.alphaTest.value=_.alphaTest)}function l(g,_){g.diffuse.value.copy(_.color),g.opacity.value=_.opacity,g.rotation.value=_.rotation,_.map&&(g.map.value=_.map,n(_.map,g.mapTransform)),_.alphaMap&&(g.alphaMap.value=_.alphaMap,n(_.alphaMap,g.alphaMapTransform)),_.alphaTest>0&&(g.alphaTest.value=_.alphaTest)}function u(g,_){g.specular.value.copy(_.specular),g.shininess.value=Math.max(_.shininess,1e-4)}function h(g,_){_.gradientMap&&(g.gradientMap.value=_.gradientMap)}function f(g,_){g.metalness.value=_.metalness,_.metalnessMap&&(g.metalnessMap.value=_.metalnessMap,n(_.metalnessMap,g.metalnessMapTransform)),g.roughness.value=_.roughness,_.roughnessMap&&(g.roughnessMap.value=_.roughnessMap,n(_.roughnessMap,g.roughnessMapTransform)),_.envMap&&(g.envMapIntensity.value=_.envMapIntensity)}function d(g,_,x){g.ior.value=_.ior,_.sheen>0&&(g.sheenColor.value.copy(_.sheenColor).multiplyScalar(_.sheen),g.sheenRoughness.value=_.sheenRoughness,_.sheenColorMap&&(g.sheenColorMap.value=_.sheenColorMap,n(_.sheenColorMap,g.sheenColorMapTransform)),_.sheenRoughnessMap&&(g.sheenRoughnessMap.value=_.sheenRoughnessMap,n(_.sheenRoughnessMap,g.sheenRoughnessMapTransform))),_.clearcoat>0&&(g.clearcoat.value=_.clearcoat,g.clearcoatRoughness.value=_.clearcoatRoughness,_.clearcoatMap&&(g.clearcoatMap.value=_.clearcoatMap,n(_.clearcoatMap,g.clearcoatMapTransform)),_.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=_.clearcoatRoughnessMap,n(_.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),_.clearcoatNormalMap&&(g.clearcoatNormalMap.value=_.clearcoatNormalMap,n(_.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(_.clearcoatNormalScale),_.side===nn&&g.clearcoatNormalScale.value.negate())),_.dispersion>0&&(g.dispersion.value=_.dispersion),_.iridescence>0&&(g.iridescence.value=_.iridescence,g.iridescenceIOR.value=_.iridescenceIOR,g.iridescenceThicknessMinimum.value=_.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=_.iridescenceThicknessRange[1],_.iridescenceMap&&(g.iridescenceMap.value=_.iridescenceMap,n(_.iridescenceMap,g.iridescenceMapTransform)),_.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=_.iridescenceThicknessMap,n(_.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),_.transmission>0&&(g.transmission.value=_.transmission,g.transmissionSamplerMap.value=x.texture,g.transmissionSamplerSize.value.set(x.width,x.height),_.transmissionMap&&(g.transmissionMap.value=_.transmissionMap,n(_.transmissionMap,g.transmissionMapTransform)),g.thickness.value=_.thickness,_.thicknessMap&&(g.thicknessMap.value=_.thicknessMap,n(_.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=_.attenuationDistance,g.attenuationColor.value.copy(_.attenuationColor)),_.anisotropy>0&&(g.anisotropyVector.value.set(_.anisotropy*Math.cos(_.anisotropyRotation),_.anisotropy*Math.sin(_.anisotropyRotation)),_.anisotropyMap&&(g.anisotropyMap.value=_.anisotropyMap,n(_.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=_.specularIntensity,g.specularColor.value.copy(_.specularColor),_.specularColorMap&&(g.specularColorMap.value=_.specularColorMap,n(_.specularColorMap,g.specularColorMapTransform)),_.specularIntensityMap&&(g.specularIntensityMap.value=_.specularIntensityMap,n(_.specularIntensityMap,g.specularIntensityMapTransform))}function p(g,_){_.matcap&&(g.matcap.value=_.matcap)}function m(g,_){const x=t.get(_).light;g.referencePosition.value.setFromMatrixPosition(x.matrixWorld),g.nearDistance.value=x.shadow.camera.near,g.farDistance.value=x.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:o}}function RR(e,t,n,i){let o={},s={},r=[];const a=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(x,v){const M=v.program;i.uniformBlockBinding(x,M)}function l(x,v){let M=o[x.id];M===void 0&&(p(x),M=u(x),o[x.id]=M,x.addEventListener("dispose",g));const b=v.program;i.updateUBOMapping(x,b);const w=t.render.frame;s[x.id]!==w&&(f(x),s[x.id]=w)}function u(x){const v=h();x.__bindingPointIndex=v;const M=e.createBuffer(),b=x.__size,w=x.usage;return e.bindBuffer(e.UNIFORM_BUFFER,M),e.bufferData(e.UNIFORM_BUFFER,b,w),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,v,M),M}function h(){for(let x=0;x<a;x++)if(r.indexOf(x)===-1)return r.push(x),x;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(x){const v=o[x.id],M=x.uniforms,b=x.__cache;e.bindBuffer(e.UNIFORM_BUFFER,v);for(let w=0,A=M.length;w<A;w++){const C=Array.isArray(M[w])?M[w]:[M[w]];for(let S=0,y=C.length;S<y;S++){const P=C[S];if(d(P,w,S,b)===!0){const I=P.__offset,L=Array.isArray(P.value)?P.value:[P.value];let U=0;for(let V=0;V<L.length;V++){const H=L[V],X=m(H);typeof H=="number"||typeof H=="boolean"?(P.__data[0]=H,e.bufferSubData(e.UNIFORM_BUFFER,I+U,P.__data)):H.isMatrix3?(P.__data[0]=H.elements[0],P.__data[1]=H.elements[1],P.__data[2]=H.elements[2],P.__data[3]=0,P.__data[4]=H.elements[3],P.__data[5]=H.elements[4],P.__data[6]=H.elements[5],P.__data[7]=0,P.__data[8]=H.elements[6],P.__data[9]=H.elements[7],P.__data[10]=H.elements[8],P.__data[11]=0):(H.toArray(P.__data,U),U+=X.storage/Float32Array.BYTES_PER_ELEMENT)}e.bufferSubData(e.UNIFORM_BUFFER,I,P.__data)}}}e.bindBuffer(e.UNIFORM_BUFFER,null)}function d(x,v,M,b){const w=x.value,A=v+"_"+M;if(b[A]===void 0)return typeof w=="number"||typeof w=="boolean"?b[A]=w:b[A]=w.clone(),!0;{const C=b[A];if(typeof w=="number"||typeof w=="boolean"){if(C!==w)return b[A]=w,!0}else if(C.equals(w)===!1)return C.copy(w),!0}return!1}function p(x){const v=x.uniforms;let M=0;const b=16;for(let A=0,C=v.length;A<C;A++){const S=Array.isArray(v[A])?v[A]:[v[A]];for(let y=0,P=S.length;y<P;y++){const I=S[y],L=Array.isArray(I.value)?I.value:[I.value];for(let U=0,V=L.length;U<V;U++){const H=L[U],X=m(H),k=M%b,tt=k%X.boundary,ot=k+tt;M+=tt,ot!==0&&b-ot<X.storage&&(M+=b-ot),I.__data=new Float32Array(X.storage/Float32Array.BYTES_PER_ELEMENT),I.__offset=M,M+=X.storage}}}const w=M%b;return w>0&&(M+=b-w),x.__size=M,x.__cache={},this}function m(x){const v={boundary:0,storage:0};return typeof x=="number"||typeof x=="boolean"?(v.boundary=4,v.storage=4):x.isVector2?(v.boundary=8,v.storage=8):x.isVector3||x.isColor?(v.boundary=16,v.storage=12):x.isVector4?(v.boundary=16,v.storage=16):x.isMatrix3?(v.boundary=48,v.storage=48):x.isMatrix4?(v.boundary=64,v.storage=64):x.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",x),v}function g(x){const v=x.target;v.removeEventListener("dispose",g);const M=r.indexOf(v.__bindingPointIndex);r.splice(M,1),e.deleteBuffer(o[v.id]),delete o[v.id],delete s[v.id]}function _(){for(const x in o)e.deleteBuffer(o[x]);r=[],o={},s={}}return{bind:c,update:l,dispose:_}}class e7{constructor(t={}){const{canvas:n=_w(),context:i=null,depth:o=!0,stencil:s=!1,alpha:r=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:h=!1,reverseDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let d;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=i.getContextAttributes().alpha}else d=r;const p=new Uint32Array(4),m=new Int32Array(4);let g=null,_=null;const x=[],v=[];this.domElement=n,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=ze,this.toneMapping=io,this.toneMappingExposure=1;const M=this;let b=!1,w=0,A=0,C=null,S=-1,y=null;const P=new he,I=new he;let L=null;const U=new Q(0);let V=0,H=n.width,X=n.height,k=1,tt=null,ot=null;const lt=new he(0,0,H,X),Tt=new he(0,0,H,X);let bt=!1;const Y=new op;let q=!1,ut=!1;const st=new ne,vt=new ne,Rt=new N,Ot=new he,oe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let kt=!1;function Ft(){return C===null?k:1}let O=i;function Sn(T,F){return n.getContext(T,F)}try{const T={alpha:!0,depth:o,stencil:s,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:u,failIfMajorPerformanceCaveat:h};if("setAttribute"in n&&n.setAttribute("data-engine",`three.js r${Yd}`),n.addEventListener("webglcontextlost",J,!1),n.addEventListener("webglcontextrestored",dt,!1),n.addEventListener("webglcontextcreationerror",ht,!1),O===null){const F="webgl2";if(O=Sn(F,T),O===null)throw Sn(F)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(T){throw console.error("THREE.WebGLRenderer: "+T.message),T}let Jt,Qt,Ct,xe,At,R,E,z,Z,et,K,yt,ct,pt,te,nt,mt,Pt,Nt,gt,jt,Xt,ge,D;function at(){Jt=new N2(O),Jt.init(),Xt=new MR(O,Jt),Qt=new R2(O,Jt,t,Xt),Ct=new gR(O,Jt),Qt.reverseDepthBuffer&&f&&Ct.buffers.depth.setReversed(!0),xe=new F2(O),At=new eR,R=new xR(O,Jt,Ct,At,Qt,Xt,xe),E=new P2(M),z=new D2(M),Z=new Vw(O),ge=new A2(O,Z),et=new O2(O,Z,xe,ge),K=new k2(O,et,Z,xe),Nt=new B2(O,Qt,R),nt=new C2(At),yt=new tR(M,E,z,Jt,Qt,ge,nt),ct=new bR(M,At),pt=new iR,te=new lR(Jt),Pt=new T2(M,E,z,Ct,K,d,c),mt=new pR(M,K,Qt),D=new RR(O,xe,Qt,Ct),gt=new b2(O,Jt,xe),jt=new U2(O,Jt,xe),xe.programs=yt.programs,M.capabilities=Qt,M.extensions=Jt,M.properties=At,M.renderLists=pt,M.shadowMap=mt,M.state=Ct,M.info=xe}at();const $=new TR(M,O);this.xr=$,this.getContext=function(){return O},this.getContextAttributes=function(){return O.getContextAttributes()},this.forceContextLoss=function(){const T=Jt.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){const T=Jt.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return k},this.setPixelRatio=function(T){T!==void 0&&(k=T,this.setSize(H,X,!1))},this.getSize=function(T){return T.set(H,X)},this.setSize=function(T,F,G=!0){if($.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}H=T,X=F,n.width=Math.floor(T*k),n.height=Math.floor(F*k),G===!0&&(n.style.width=T+"px",n.style.height=F+"px"),this.setViewport(0,0,T,F)},this.getDrawingBufferSize=function(T){return T.set(H*k,X*k).floor()},this.setDrawingBufferSize=function(T,F,G){H=T,X=F,k=G,n.width=Math.floor(T*G),n.height=Math.floor(F*G),this.setViewport(0,0,T,F)},this.getCurrentViewport=function(T){return T.copy(P)},this.getViewport=function(T){return T.copy(lt)},this.setViewport=function(T,F,G,W){T.isVector4?lt.set(T.x,T.y,T.z,T.w):lt.set(T,F,G,W),Ct.viewport(P.copy(lt).multiplyScalar(k).round())},this.getScissor=function(T){return T.copy(Tt)},this.setScissor=function(T,F,G,W){T.isVector4?Tt.set(T.x,T.y,T.z,T.w):Tt.set(T,F,G,W),Ct.scissor(I.copy(Tt).multiplyScalar(k).round())},this.getScissorTest=function(){return bt},this.setScissorTest=function(T){Ct.setScissorTest(bt=T)},this.setOpaqueSort=function(T){tt=T},this.setTransparentSort=function(T){ot=T},this.getClearColor=function(T){return T.copy(Pt.getClearColor())},this.setClearColor=function(){Pt.setClearColor.apply(Pt,arguments)},this.getClearAlpha=function(){return Pt.getClearAlpha()},this.setClearAlpha=function(){Pt.setClearAlpha.apply(Pt,arguments)},this.clear=function(T=!0,F=!0,G=!0){let W=0;if(T){let B=!1;if(C!==null){const it=C.texture.format;B=it===tp||it===jd||it===Qd}if(B){const it=C.texture.type,ft=it===li||it===Go||it===fa||it===Ks||it===qd||it===Zd,_t=Pt.getClearColor(),xt=Pt.getClearAlpha(),Ut=_t.r,zt=_t.g,Mt=_t.b;ft?(p[0]=Ut,p[1]=zt,p[2]=Mt,p[3]=xt,O.clearBufferuiv(O.COLOR,0,p)):(m[0]=Ut,m[1]=zt,m[2]=Mt,m[3]=xt,O.clearBufferiv(O.COLOR,0,m))}else W|=O.COLOR_BUFFER_BIT}F&&(W|=O.DEPTH_BUFFER_BIT),G&&(W|=O.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),O.clear(W)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){n.removeEventListener("webglcontextlost",J,!1),n.removeEventListener("webglcontextrestored",dt,!1),n.removeEventListener("webglcontextcreationerror",ht,!1),pt.dispose(),te.dispose(),At.dispose(),E.dispose(),z.dispose(),K.dispose(),ge.dispose(),D.dispose(),yt.dispose(),$.dispose(),$.removeEventListener("sessionstart",p0),$.removeEventListener("sessionend",m0),go.stop()};function J(T){T.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),b=!0}function dt(){console.log("THREE.WebGLRenderer: Context Restored."),b=!1;const T=xe.autoReset,F=mt.enabled,G=mt.autoUpdate,W=mt.needsUpdate,B=mt.type;at(),xe.autoReset=T,mt.enabled=F,mt.autoUpdate=G,mt.needsUpdate=W,mt.type=B}function ht(T){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function Ht(T){const F=T.target;F.removeEventListener("dispose",Ht),Re(F)}function Re(T){Ye(T),At.remove(T)}function Ye(T){const F=At.get(T).programs;F!==void 0&&(F.forEach(function(G){yt.releaseProgram(G)}),T.isShaderMaterial&&yt.releaseShaderCache(T))}this.renderBufferDirect=function(T,F,G,W,B,it){F===null&&(F=oe);const ft=B.isMesh&&B.matrixWorld.determinant()<0,_t=uE(T,F,G,W,B);Ct.setMaterial(W,ft);let xt=G.index,Ut=1;if(W.wireframe===!0){if(xt=et.getWireframeAttribute(G),xt===void 0)return;Ut=2}const zt=G.drawRange,Mt=G.attributes.position;let ie=zt.start*Ut,_e=(zt.start+zt.count)*Ut;it!==null&&(ie=Math.max(ie,it.start*Ut),_e=Math.min(_e,(it.start+it.count)*Ut)),xt!==null?(ie=Math.max(ie,0),_e=Math.min(_e,xt.count)):Mt!=null&&(ie=Math.max(ie,0),_e=Math.min(_e,Mt.count));const Me=_e-ie;if(Me<0||Me===1/0)return;ge.setup(B,W,_t,G,xt);let sn,re=gt;if(xt!==null&&(sn=Z.get(xt),re=jt,re.setIndex(sn)),B.isMesh)W.wireframe===!0?(Ct.setLineWidth(W.wireframeLinewidth*Ft()),re.setMode(O.LINES)):re.setMode(O.TRIANGLES);else if(B.isLine){let St=W.linewidth;St===void 0&&(St=1),Ct.setLineWidth(St*Ft()),B.isLineSegments?re.setMode(O.LINES):B.isLineLoop?re.setMode(O.LINE_LOOP):re.setMode(O.LINE_STRIP)}else B.isPoints?re.setMode(O.POINTS):B.isSprite&&re.setMode(O.TRIANGLES);if(B.isBatchedMesh)if(B._multiDrawInstances!==null)re.renderMultiDrawInstances(B._multiDrawStarts,B._multiDrawCounts,B._multiDrawCount,B._multiDrawInstances);else if(Jt.get("WEBGL_multi_draw"))re.renderMultiDraw(B._multiDrawStarts,B._multiDrawCounts,B._multiDrawCount);else{const St=B._multiDrawStarts,hi=B._multiDrawCounts,ae=B._multiDrawCount,Nn=xt?Z.get(xt).bytesPerElement:1,Jo=At.get(W).currentProgram.getUniforms();for(let fn=0;fn<ae;fn++)Jo.setValue(O,"_gl_DrawID",fn),re.render(St[fn]/Nn,hi[fn])}else if(B.isInstancedMesh)re.renderInstances(ie,Me,B.count);else if(G.isInstancedBufferGeometry){const St=G._maxInstanceCount!==void 0?G._maxInstanceCount:1/0,hi=Math.min(G.instanceCount,St);re.renderInstances(ie,Me,hi)}else re.render(ie,Me)};function le(T,F,G){T.transparent===!0&&T.side===Vt&&T.forceSinglePass===!1?(T.side=nn,T.needsUpdate=!0,ka(T,F,G),T.side=ro,T.needsUpdate=!0,ka(T,F,G),T.side=Vt):ka(T,F,G)}this.compile=function(T,F,G=null){G===null&&(G=T),_=te.get(G),_.init(F),v.push(_),G.traverseVisible(function(B){B.isLight&&B.layers.test(F.layers)&&(_.pushLight(B),B.castShadow&&_.pushShadow(B))}),T!==G&&T.traverseVisible(function(B){B.isLight&&B.layers.test(F.layers)&&(_.pushLight(B),B.castShadow&&_.pushShadow(B))}),_.setupLights();const W=new Set;return T.traverse(function(B){if(!(B.isMesh||B.isPoints||B.isLine||B.isSprite))return;const it=B.material;if(it)if(Array.isArray(it))for(let ft=0;ft<it.length;ft++){const _t=it[ft];le(_t,G,B),W.add(_t)}else le(it,G,B),W.add(it)}),v.pop(),_=null,W},this.compileAsync=function(T,F,G=null){const W=this.compile(T,F,G);return new Promise(B=>{function it(){if(W.forEach(function(ft){At.get(ft).currentProgram.isReady()&&W.delete(ft)}),W.size===0){B(T);return}setTimeout(it,10)}Jt.get("KHR_parallel_shader_compile")!==null?it():setTimeout(it,10)})};let Dn=null;function ui(T){Dn&&Dn(T)}function p0(){go.stop()}function m0(){go.start()}const go=new Wx;go.setAnimationLoop(ui),typeof self<"u"&&go.setContext(self),this.setAnimationLoop=function(T){Dn=T,$.setAnimationLoop(T),T===null?go.stop():go.start()},$.addEventListener("sessionstart",p0),$.addEventListener("sessionend",m0),this.render=function(T,F){if(F!==void 0&&F.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(b===!0)return;if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),F.parent===null&&F.matrixWorldAutoUpdate===!0&&F.updateMatrixWorld(),$.enabled===!0&&$.isPresenting===!0&&($.cameraAutoUpdate===!0&&$.updateCamera(F),F=$.getCamera()),T.isScene===!0&&T.onBeforeRender(M,T,F,C),_=te.get(T,v.length),_.init(F),v.push(_),vt.multiplyMatrices(F.projectionMatrix,F.matrixWorldInverse),Y.setFromProjectionMatrix(vt),ut=this.localClippingEnabled,q=nt.init(this.clippingPlanes,ut),g=pt.get(T,x.length),g.init(),x.push(g),$.enabled===!0&&$.isPresenting===!0){const it=M.xr.getDepthSensingMesh();it!==null&&Ru(it,F,-1/0,M.sortObjects)}Ru(T,F,0,M.sortObjects),g.finish(),M.sortObjects===!0&&g.sort(tt,ot),kt=$.enabled===!1||$.isPresenting===!1||$.hasDepthSensing()===!1,kt&&Pt.addToRenderList(g,T),this.info.render.frame++,q===!0&&nt.beginShadows();const G=_.state.shadowsArray;mt.render(G,T,F),q===!0&&nt.endShadows(),this.info.autoReset===!0&&this.info.reset();const W=g.opaque,B=g.transmissive;if(_.setupLights(),F.isArrayCamera){const it=F.cameras;if(B.length>0)for(let ft=0,_t=it.length;ft<_t;ft++){const xt=it[ft];_0(W,B,T,xt)}kt&&Pt.render(T);for(let ft=0,_t=it.length;ft<_t;ft++){const xt=it[ft];g0(g,T,xt,xt.viewport)}}else B.length>0&&_0(W,B,T,F),kt&&Pt.render(T),g0(g,T,F);C!==null&&(R.updateMultisampleRenderTarget(C),R.updateRenderTargetMipmap(C)),T.isScene===!0&&T.onAfterRender(M,T,F),ge.resetDefaultState(),S=-1,y=null,v.pop(),v.length>0?(_=v[v.length-1],q===!0&&nt.setGlobalState(M.clippingPlanes,_.state.camera)):_=null,x.pop(),x.length>0?g=x[x.length-1]:g=null};function Ru(T,F,G,W){if(T.visible===!1)return;if(T.layers.test(F.layers)){if(T.isGroup)G=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(F);else if(T.isLight)_.pushLight(T),T.castShadow&&_.pushShadow(T);else if(T.isSprite){if(!T.frustumCulled||Y.intersectsSprite(T)){W&&Ot.setFromMatrixPosition(T.matrixWorld).applyMatrix4(vt);const ft=K.update(T),_t=T.material;_t.visible&&g.push(T,ft,_t,G,Ot.z,null)}}else if((T.isMesh||T.isLine||T.isPoints)&&(!T.frustumCulled||Y.intersectsObject(T))){const ft=K.update(T),_t=T.material;if(W&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),Ot.copy(T.boundingSphere.center)):(ft.boundingSphere===null&&ft.computeBoundingSphere(),Ot.copy(ft.boundingSphere.center)),Ot.applyMatrix4(T.matrixWorld).applyMatrix4(vt)),Array.isArray(_t)){const xt=ft.groups;for(let Ut=0,zt=xt.length;Ut<zt;Ut++){const Mt=xt[Ut],ie=_t[Mt.materialIndex];ie&&ie.visible&&g.push(T,ft,ie,G,Ot.z,Mt)}}else _t.visible&&g.push(T,ft,_t,G,Ot.z,null)}}const it=T.children;for(let ft=0,_t=it.length;ft<_t;ft++)Ru(it[ft],F,G,W)}function g0(T,F,G,W){const B=T.opaque,it=T.transmissive,ft=T.transparent;_.setupLightsView(G),q===!0&&nt.setGlobalState(M.clippingPlanes,G),W&&Ct.viewport(P.copy(W)),B.length>0&&Ba(B,F,G),it.length>0&&Ba(it,F,G),ft.length>0&&Ba(ft,F,G),Ct.buffers.depth.setTest(!0),Ct.buffers.depth.setMask(!0),Ct.buffers.color.setMask(!0),Ct.setPolygonOffset(!1)}function _0(T,F,G,W){if((G.isScene===!0?G.overrideMaterial:null)!==null)return;_.state.transmissionRenderTarget[W.id]===void 0&&(_.state.transmissionRenderTarget[W.id]=new ao(1,1,{generateMipmaps:!0,type:Jt.has("EXT_color_buffer_half_float")||Jt.has("EXT_color_buffer_float")?lr:li,minFilter:yi,samples:4,stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:ee.workingColorSpace}));const it=_.state.transmissionRenderTarget[W.id],ft=W.viewport||P;it.setSize(ft.z,ft.w);const _t=M.getRenderTarget();M.setRenderTarget(it),M.getClearColor(U),V=M.getClearAlpha(),V<1&&M.setClearColor(16777215,.5),M.clear(),kt&&Pt.render(G);const xt=M.toneMapping;M.toneMapping=io;const Ut=W.viewport;if(W.viewport!==void 0&&(W.viewport=void 0),_.setupLightsView(W),q===!0&&nt.setGlobalState(M.clippingPlanes,W),Ba(T,G,W),R.updateMultisampleRenderTarget(it),R.updateRenderTargetMipmap(it),Jt.has("WEBGL_multisampled_render_to_texture")===!1){let zt=!1;for(let Mt=0,ie=F.length;Mt<ie;Mt++){const _e=F[Mt],Me=_e.object,sn=_e.geometry,re=_e.material,St=_e.group;if(re.side===Vt&&Me.layers.test(W.layers)){const hi=re.side;re.side=nn,re.needsUpdate=!0,x0(Me,G,W,sn,re,St),re.side=hi,re.needsUpdate=!0,zt=!0}}zt===!0&&(R.updateMultisampleRenderTarget(it),R.updateRenderTargetMipmap(it))}M.setRenderTarget(_t),M.setClearColor(U,V),Ut!==void 0&&(W.viewport=Ut),M.toneMapping=xt}function Ba(T,F,G){const W=F.isScene===!0?F.overrideMaterial:null;for(let B=0,it=T.length;B<it;B++){const ft=T[B],_t=ft.object,xt=ft.geometry,Ut=W===null?ft.material:W,zt=ft.group;_t.layers.test(G.layers)&&x0(_t,F,G,xt,Ut,zt)}}function x0(T,F,G,W,B,it){T.onBeforeRender(M,F,G,W,B,it),T.modelViewMatrix.multiplyMatrices(G.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),B.onBeforeRender(M,F,G,W,T,it),B.transparent===!0&&B.side===Vt&&B.forceSinglePass===!1?(B.side=nn,B.needsUpdate=!0,M.renderBufferDirect(G,F,W,B,T,it),B.side=ro,B.needsUpdate=!0,M.renderBufferDirect(G,F,W,B,T,it),B.side=Vt):M.renderBufferDirect(G,F,W,B,T,it),T.onAfterRender(M,F,G,W,B,it)}function ka(T,F,G){F.isScene!==!0&&(F=oe);const W=At.get(T),B=_.state.lights,it=_.state.shadowsArray,ft=B.state.version,_t=yt.getParameters(T,B.state,it,F,G),xt=yt.getProgramCacheKey(_t);let Ut=W.programs;W.environment=T.isMeshStandardMaterial?F.environment:null,W.fog=F.fog,W.envMap=(T.isMeshStandardMaterial?z:E).get(T.envMap||W.environment),W.envMapRotation=W.environment!==null&&T.envMap===null?F.environmentRotation:T.envMapRotation,Ut===void 0&&(T.addEventListener("dispose",Ht),Ut=new Map,W.programs=Ut);let zt=Ut.get(xt);if(zt!==void 0){if(W.currentProgram===zt&&W.lightsStateVersion===ft)return v0(T,_t),zt}else _t.uniforms=yt.getUniforms(T),T.onBeforeCompile(_t,M),zt=yt.acquireProgram(_t,xt),Ut.set(xt,zt),W.uniforms=_t.uniforms;const Mt=W.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(Mt.clippingPlanes=nt.uniform),v0(T,_t),W.needsLights=fE(T),W.lightsStateVersion=ft,W.needsLights&&(Mt.ambientLightColor.value=B.state.ambient,Mt.lightProbe.value=B.state.probe,Mt.directionalLights.value=B.state.directional,Mt.directionalLightShadows.value=B.state.directionalShadow,Mt.spotLights.value=B.state.spot,Mt.spotLightShadows.value=B.state.spotShadow,Mt.rectAreaLights.value=B.state.rectArea,Mt.ltc_1.value=B.state.rectAreaLTC1,Mt.ltc_2.value=B.state.rectAreaLTC2,Mt.pointLights.value=B.state.point,Mt.pointLightShadows.value=B.state.pointShadow,Mt.hemisphereLights.value=B.state.hemi,Mt.directionalShadowMap.value=B.state.directionalShadowMap,Mt.directionalShadowMatrix.value=B.state.directionalShadowMatrix,Mt.spotShadowMap.value=B.state.spotShadowMap,Mt.spotLightMatrix.value=B.state.spotLightMatrix,Mt.spotLightMap.value=B.state.spotLightMap,Mt.pointShadowMap.value=B.state.pointShadowMap,Mt.pointShadowMatrix.value=B.state.pointShadowMatrix),W.currentProgram=zt,W.uniformsList=null,zt}function M0(T){if(T.uniformsList===null){const F=T.currentProgram.getUniforms();T.uniformsList=$c.seqWithValue(F.seq,T.uniforms)}return T.uniformsList}function v0(T,F){const G=At.get(T);G.outputColorSpace=F.outputColorSpace,G.batching=F.batching,G.batchingColor=F.batchingColor,G.instancing=F.instancing,G.instancingColor=F.instancingColor,G.instancingMorph=F.instancingMorph,G.skinning=F.skinning,G.morphTargets=F.morphTargets,G.morphNormals=F.morphNormals,G.morphColors=F.morphColors,G.morphTargetsCount=F.morphTargetsCount,G.numClippingPlanes=F.numClippingPlanes,G.numIntersection=F.numClipIntersection,G.vertexAlphas=F.vertexAlphas,G.vertexTangents=F.vertexTangents,G.toneMapping=F.toneMapping}function uE(T,F,G,W,B){F.isScene!==!0&&(F=oe),R.resetTextureUnits();const it=F.fog,ft=W.isMeshStandardMaterial?F.environment:null,_t=C===null?M.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:ur,xt=(W.isMeshStandardMaterial?z:E).get(W.envMap||ft),Ut=W.vertexColors===!0&&!!G.attributes.color&&G.attributes.color.itemSize===4,zt=!!G.attributes.tangent&&(!!W.normalMap||W.anisotropy>0),Mt=!!G.morphAttributes.position,ie=!!G.morphAttributes.normal,_e=!!G.morphAttributes.color;let Me=io;W.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(Me=M.toneMapping);const sn=G.morphAttributes.position||G.morphAttributes.normal||G.morphAttributes.color,re=sn!==void 0?sn.length:0,St=At.get(W),hi=_.state.lights;if(q===!0&&(ut===!0||T!==y)){const En=T===y&&W.id===S;nt.setState(W,T,En)}let ae=!1;W.version===St.__version?(St.needsLights&&St.lightsStateVersion!==hi.state.version||St.outputColorSpace!==_t||B.isBatchedMesh&&St.batching===!1||!B.isBatchedMesh&&St.batching===!0||B.isBatchedMesh&&St.batchingColor===!0&&B.colorTexture===null||B.isBatchedMesh&&St.batchingColor===!1&&B.colorTexture!==null||B.isInstancedMesh&&St.instancing===!1||!B.isInstancedMesh&&St.instancing===!0||B.isSkinnedMesh&&St.skinning===!1||!B.isSkinnedMesh&&St.skinning===!0||B.isInstancedMesh&&St.instancingColor===!0&&B.instanceColor===null||B.isInstancedMesh&&St.instancingColor===!1&&B.instanceColor!==null||B.isInstancedMesh&&St.instancingMorph===!0&&B.morphTexture===null||B.isInstancedMesh&&St.instancingMorph===!1&&B.morphTexture!==null||St.envMap!==xt||W.fog===!0&&St.fog!==it||St.numClippingPlanes!==void 0&&(St.numClippingPlanes!==nt.numPlanes||St.numIntersection!==nt.numIntersection)||St.vertexAlphas!==Ut||St.vertexTangents!==zt||St.morphTargets!==Mt||St.morphNormals!==ie||St.morphColors!==_e||St.toneMapping!==Me||St.morphTargetsCount!==re)&&(ae=!0):(ae=!0,St.__version=W.version);let Nn=St.currentProgram;ae===!0&&(Nn=ka(W,F,B));let Jo=!1,fn=!1,gr=!1;const ve=Nn.getUniforms(),Zn=St.uniforms;if(Ct.useProgram(Nn.program)&&(Jo=!0,fn=!0,gr=!0),W.id!==S&&(S=W.id,fn=!0),Jo||y!==T){Ct.buffers.depth.getReversed()?(st.copy(T.projectionMatrix),Mw(st),vw(st),ve.setValue(O,"projectionMatrix",st)):ve.setValue(O,"projectionMatrix",T.projectionMatrix),ve.setValue(O,"viewMatrix",T.matrixWorldInverse);const Oi=ve.map.cameraPosition;Oi!==void 0&&Oi.setValue(O,Rt.setFromMatrixPosition(T.matrixWorld)),Qt.logarithmicDepthBuffer&&ve.setValue(O,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(W.isMeshPhongMaterial||W.isMeshToonMaterial||W.isMeshLambertMaterial||W.isMeshBasicMaterial||W.isMeshStandardMaterial||W.isShaderMaterial)&&ve.setValue(O,"isOrthographic",T.isOrthographicCamera===!0),y!==T&&(y=T,fn=!0,gr=!0)}if(B.isSkinnedMesh){ve.setOptional(O,B,"bindMatrix"),ve.setOptional(O,B,"bindMatrixInverse");const En=B.skeleton;En&&(En.boneTexture===null&&En.computeBoneTexture(),ve.setValue(O,"boneTexture",En.boneTexture,R))}B.isBatchedMesh&&(ve.setOptional(O,B,"batchingTexture"),ve.setValue(O,"batchingTexture",B._matricesTexture,R),ve.setOptional(O,B,"batchingIdTexture"),ve.setValue(O,"batchingIdTexture",B._indirectTexture,R),ve.setOptional(O,B,"batchingColorTexture"),B._colorsTexture!==null&&ve.setValue(O,"batchingColorTexture",B._colorsTexture,R));const _r=G.morphAttributes;if((_r.position!==void 0||_r.normal!==void 0||_r.color!==void 0)&&Nt.update(B,G,Nn),(fn||St.receiveShadow!==B.receiveShadow)&&(St.receiveShadow=B.receiveShadow,ve.setValue(O,"receiveShadow",B.receiveShadow)),W.isMeshGouraudMaterial&&W.envMap!==null&&(Zn.envMap.value=xt,Zn.flipEnvMap.value=xt.isCubeTexture&&xt.isRenderTargetTexture===!1?-1:1),W.isMeshStandardMaterial&&W.envMap===null&&F.environment!==null&&(Zn.envMapIntensity.value=F.environmentIntensity),fn&&(ve.setValue(O,"toneMappingExposure",M.toneMappingExposure),St.needsLights&&hE(Zn,gr),it&&W.fog===!0&&ct.refreshFogUniforms(Zn,it),ct.refreshMaterialUniforms(Zn,W,k,X,_.state.transmissionRenderTarget[T.id]),$c.upload(O,M0(St),Zn,R)),W.isShaderMaterial&&W.uniformsNeedUpdate===!0&&($c.upload(O,M0(St),Zn,R),W.uniformsNeedUpdate=!1),W.isSpriteMaterial&&ve.setValue(O,"center",B.center),ve.setValue(O,"modelViewMatrix",B.modelViewMatrix),ve.setValue(O,"normalMatrix",B.normalMatrix),ve.setValue(O,"modelMatrix",B.matrixWorld),W.isShaderMaterial||W.isRawShaderMaterial){const En=W.uniformsGroups;for(let Oi=0,Ui=En.length;Oi<Ui;Oi++){const y0=En[Oi];D.update(y0,Nn),D.bind(y0,Nn)}}return Nn}function hE(T,F){T.ambientLightColor.needsUpdate=F,T.lightProbe.needsUpdate=F,T.directionalLights.needsUpdate=F,T.directionalLightShadows.needsUpdate=F,T.pointLights.needsUpdate=F,T.pointLightShadows.needsUpdate=F,T.spotLights.needsUpdate=F,T.spotLightShadows.needsUpdate=F,T.rectAreaLights.needsUpdate=F,T.hemisphereLights.needsUpdate=F}function fE(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return w},this.getActiveMipmapLevel=function(){return A},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(T,F,G){At.get(T.texture).__webglTexture=F,At.get(T.depthTexture).__webglTexture=G;const W=At.get(T);W.__hasExternalTextures=!0,W.__autoAllocateDepthBuffer=G===void 0,W.__autoAllocateDepthBuffer||Jt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),W.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(T,F){const G=At.get(T);G.__webglFramebuffer=F,G.__useDefaultFramebuffer=F===void 0},this.setRenderTarget=function(T,F=0,G=0){C=T,w=F,A=G;let W=!0,B=null,it=!1,ft=!1;if(T){const xt=At.get(T);if(xt.__useDefaultFramebuffer!==void 0)Ct.bindFramebuffer(O.FRAMEBUFFER,null),W=!1;else if(xt.__webglFramebuffer===void 0)R.setupRenderTarget(T);else if(xt.__hasExternalTextures)R.rebindTextures(T,At.get(T.texture).__webglTexture,At.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){const Mt=T.depthTexture;if(xt.__boundDepthTexture!==Mt){if(Mt!==null&&At.has(Mt)&&(T.width!==Mt.image.width||T.height!==Mt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");R.setupDepthRenderbuffer(T)}}const Ut=T.texture;(Ut.isData3DTexture||Ut.isDataArrayTexture||Ut.isCompressedArrayTexture)&&(ft=!0);const zt=At.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(zt[F])?B=zt[F][G]:B=zt[F],it=!0):T.samples>0&&R.useMultisampledRTT(T)===!1?B=At.get(T).__webglMultisampledFramebuffer:Array.isArray(zt)?B=zt[G]:B=zt,P.copy(T.viewport),I.copy(T.scissor),L=T.scissorTest}else P.copy(lt).multiplyScalar(k).floor(),I.copy(Tt).multiplyScalar(k).floor(),L=bt;if(Ct.bindFramebuffer(O.FRAMEBUFFER,B)&&W&&Ct.drawBuffers(T,B),Ct.viewport(P),Ct.scissor(I),Ct.setScissorTest(L),it){const xt=At.get(T.texture);O.framebufferTexture2D(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_CUBE_MAP_POSITIVE_X+F,xt.__webglTexture,G)}else if(ft){const xt=At.get(T.texture),Ut=F||0;O.framebufferTextureLayer(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0,xt.__webglTexture,G||0,Ut)}S=-1},this.readRenderTargetPixels=function(T,F,G,W,B,it,ft){if(!(T&&T.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let _t=At.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ft!==void 0&&(_t=_t[ft]),_t){Ct.bindFramebuffer(O.FRAMEBUFFER,_t);try{const xt=T.texture,Ut=xt.format,zt=xt.type;if(!Qt.textureFormatReadable(Ut)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Qt.textureTypeReadable(zt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}F>=0&&F<=T.width-W&&G>=0&&G<=T.height-B&&O.readPixels(F,G,W,B,Xt.convert(Ut),Xt.convert(zt),it)}finally{const xt=C!==null?At.get(C).__webglFramebuffer:null;Ct.bindFramebuffer(O.FRAMEBUFFER,xt)}}},this.readRenderTargetPixelsAsync=async function(T,F,G,W,B,it,ft){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let _t=At.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ft!==void 0&&(_t=_t[ft]),_t){const xt=T.texture,Ut=xt.format,zt=xt.type;if(!Qt.textureFormatReadable(Ut))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Qt.textureTypeReadable(zt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(F>=0&&F<=T.width-W&&G>=0&&G<=T.height-B){Ct.bindFramebuffer(O.FRAMEBUFFER,_t);const Mt=O.createBuffer();O.bindBuffer(O.PIXEL_PACK_BUFFER,Mt),O.bufferData(O.PIXEL_PACK_BUFFER,it.byteLength,O.STREAM_READ),O.readPixels(F,G,W,B,Xt.convert(Ut),Xt.convert(zt),0);const ie=C!==null?At.get(C).__webglFramebuffer:null;Ct.bindFramebuffer(O.FRAMEBUFFER,ie);const _e=O.fenceSync(O.SYNC_GPU_COMMANDS_COMPLETE,0);return O.flush(),await xw(O,_e,4),O.bindBuffer(O.PIXEL_PACK_BUFFER,Mt),O.getBufferSubData(O.PIXEL_PACK_BUFFER,0,it),O.deleteBuffer(Mt),O.deleteSync(_e),it}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(T,F=null,G=0){T.isTexture!==!0&&(Vr("WebGLRenderer: copyFramebufferToTexture function signature has changed."),F=arguments[0]||null,T=arguments[1]);const W=Math.pow(2,-G),B=Math.floor(T.image.width*W),it=Math.floor(T.image.height*W),ft=F!==null?F.x:0,_t=F!==null?F.y:0;R.setTexture2D(T,0),O.copyTexSubImage2D(O.TEXTURE_2D,G,0,0,ft,_t,B,it),Ct.unbindTexture()},this.copyTextureToTexture=function(T,F,G=null,W=null,B=0){T.isTexture!==!0&&(Vr("WebGLRenderer: copyTextureToTexture function signature has changed."),W=arguments[0]||null,T=arguments[1],F=arguments[2],B=arguments[3]||0,G=null);let it,ft,_t,xt,Ut,zt,Mt,ie,_e;const Me=T.isCompressedTexture?T.mipmaps[B]:T.image;G!==null?(it=G.max.x-G.min.x,ft=G.max.y-G.min.y,_t=G.isBox3?G.max.z-G.min.z:1,xt=G.min.x,Ut=G.min.y,zt=G.isBox3?G.min.z:0):(it=Me.width,ft=Me.height,_t=Me.depth||1,xt=0,Ut=0,zt=0),W!==null?(Mt=W.x,ie=W.y,_e=W.z):(Mt=0,ie=0,_e=0);const sn=Xt.convert(F.format),re=Xt.convert(F.type);let St;F.isData3DTexture?(R.setTexture3D(F,0),St=O.TEXTURE_3D):F.isDataArrayTexture||F.isCompressedArrayTexture?(R.setTexture2DArray(F,0),St=O.TEXTURE_2D_ARRAY):(R.setTexture2D(F,0),St=O.TEXTURE_2D),O.pixelStorei(O.UNPACK_FLIP_Y_WEBGL,F.flipY),O.pixelStorei(O.UNPACK_PREMULTIPLY_ALPHA_WEBGL,F.premultiplyAlpha),O.pixelStorei(O.UNPACK_ALIGNMENT,F.unpackAlignment);const hi=O.getParameter(O.UNPACK_ROW_LENGTH),ae=O.getParameter(O.UNPACK_IMAGE_HEIGHT),Nn=O.getParameter(O.UNPACK_SKIP_PIXELS),Jo=O.getParameter(O.UNPACK_SKIP_ROWS),fn=O.getParameter(O.UNPACK_SKIP_IMAGES);O.pixelStorei(O.UNPACK_ROW_LENGTH,Me.width),O.pixelStorei(O.UNPACK_IMAGE_HEIGHT,Me.height),O.pixelStorei(O.UNPACK_SKIP_PIXELS,xt),O.pixelStorei(O.UNPACK_SKIP_ROWS,Ut),O.pixelStorei(O.UNPACK_SKIP_IMAGES,zt);const gr=T.isDataArrayTexture||T.isData3DTexture,ve=F.isDataArrayTexture||F.isData3DTexture;if(T.isRenderTargetTexture||T.isDepthTexture){const Zn=At.get(T),_r=At.get(F),En=At.get(Zn.__renderTarget),Oi=At.get(_r.__renderTarget);Ct.bindFramebuffer(O.READ_FRAMEBUFFER,En.__webglFramebuffer),Ct.bindFramebuffer(O.DRAW_FRAMEBUFFER,Oi.__webglFramebuffer);for(let Ui=0;Ui<_t;Ui++)gr&&O.framebufferTextureLayer(O.READ_FRAMEBUFFER,O.COLOR_ATTACHMENT0,At.get(T).__webglTexture,B,zt+Ui),T.isDepthTexture?(ve&&O.framebufferTextureLayer(O.DRAW_FRAMEBUFFER,O.COLOR_ATTACHMENT0,At.get(F).__webglTexture,B,_e+Ui),O.blitFramebuffer(xt,Ut,it,ft,Mt,ie,it,ft,O.DEPTH_BUFFER_BIT,O.NEAREST)):ve?O.copyTexSubImage3D(St,B,Mt,ie,_e+Ui,xt,Ut,it,ft):O.copyTexSubImage2D(St,B,Mt,ie,_e+Ui,xt,Ut,it,ft);Ct.bindFramebuffer(O.READ_FRAMEBUFFER,null),Ct.bindFramebuffer(O.DRAW_FRAMEBUFFER,null)}else ve?T.isDataTexture||T.isData3DTexture?O.texSubImage3D(St,B,Mt,ie,_e,it,ft,_t,sn,re,Me.data):F.isCompressedArrayTexture?O.compressedTexSubImage3D(St,B,Mt,ie,_e,it,ft,_t,sn,Me.data):O.texSubImage3D(St,B,Mt,ie,_e,it,ft,_t,sn,re,Me):T.isDataTexture?O.texSubImage2D(O.TEXTURE_2D,B,Mt,ie,it,ft,sn,re,Me.data):T.isCompressedTexture?O.compressedTexSubImage2D(O.TEXTURE_2D,B,Mt,ie,Me.width,Me.height,sn,Me.data):O.texSubImage2D(O.TEXTURE_2D,B,Mt,ie,it,ft,sn,re,Me);O.pixelStorei(O.UNPACK_ROW_LENGTH,hi),O.pixelStorei(O.UNPACK_IMAGE_HEIGHT,ae),O.pixelStorei(O.UNPACK_SKIP_PIXELS,Nn),O.pixelStorei(O.UNPACK_SKIP_ROWS,Jo),O.pixelStorei(O.UNPACK_SKIP_IMAGES,fn),B===0&&F.generateMipmaps&&O.generateMipmap(St),Ct.unbindTexture()},this.copyTextureToTexture3D=function(T,F,G=null,W=null,B=0){return T.isTexture!==!0&&(Vr("WebGLRenderer: copyTextureToTexture3D function signature has changed."),G=arguments[0]||null,W=arguments[1]||null,T=arguments[2],F=arguments[3],B=arguments[4]||0),Vr('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(T,F,G,W,B)},this.initRenderTarget=function(T){At.get(T).__webglFramebuffer===void 0&&R.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?R.setTextureCube(T,0):T.isData3DTexture?R.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?R.setTexture2DArray(T,0):R.setTexture2D(T,0),Ct.unbindTexture()},this.resetState=function(){w=0,A=0,C=null,Ct.reset(),ge.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Si}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const n=this.getContext();n.drawingBufferColorspace=ee._getDrawingBufferColorSpace(t),n.unpackColorSpace=ee._getUnpackColorSpace()}}class ma{constructor(t,n=1,i=1e3){this.isFog=!0,this.name="",this.color=new Q(t),this.near=n,this.far=i}clone(){return new ma(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class qx extends Ee{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Vn,this.environmentIntensity=1,this.environmentRotation=new Vn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,n){return super.copy(t,n),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const n=super.toJSON(t);return this.fog!==null&&(n.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(n.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(n.object.backgroundIntensity=this.backgroundIntensity),n.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(n.object.environmentIntensity=this.environmentIntensity),n.object.environmentRotation=this.environmentRotation.toArray(),n}}class CR{constructor(t,n){this.isInterleavedBuffer=!0,this.array=t,this.stride=n,this.count=t!==void 0?t.length/n:0,this.usage=Wf,this.updateRanges=[],this.version=0,this.uuid=Ai()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,n){this.updateRanges.push({start:t,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,n,i){t*=this.stride,i*=n.stride;for(let o=0,s=this.stride;o<s;o++)this.array[t+o]=n.array[i+o];return this}set(t,n=0){return this.array.set(t,n),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Ai()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const n=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),i=new this.constructor(n,this.stride);return i.setUsage(this.usage),i}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Ai()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const je=new N;class sl{constructor(t,n,i,o=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=n,this.offset=i,this.normalized=o}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let n=0,i=this.data.count;n<i;n++)je.fromBufferAttribute(this,n),je.applyMatrix4(t),this.setXYZ(n,je.x,je.y,je.z);return this}applyNormalMatrix(t){for(let n=0,i=this.count;n<i;n++)je.fromBufferAttribute(this,n),je.applyNormalMatrix(t),this.setXYZ(n,je.x,je.y,je.z);return this}transformDirection(t){for(let n=0,i=this.count;n<i;n++)je.fromBufferAttribute(this,n),je.transformDirection(t),this.setXYZ(n,je.x,je.y,je.z);return this}getComponent(t,n){let i=this.array[t*this.data.stride+this.offset+n];return this.normalized&&(i=zn(i,this.array)),i}setComponent(t,n,i){return this.normalized&&(i=ue(i,this.array)),this.data.array[t*this.data.stride+this.offset+n]=i,this}setX(t,n){return this.normalized&&(n=ue(n,this.array)),this.data.array[t*this.data.stride+this.offset]=n,this}setY(t,n){return this.normalized&&(n=ue(n,this.array)),this.data.array[t*this.data.stride+this.offset+1]=n,this}setZ(t,n){return this.normalized&&(n=ue(n,this.array)),this.data.array[t*this.data.stride+this.offset+2]=n,this}setW(t,n){return this.normalized&&(n=ue(n,this.array)),this.data.array[t*this.data.stride+this.offset+3]=n,this}getX(t){let n=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(n=zn(n,this.array)),n}getY(t){let n=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(n=zn(n,this.array)),n}getZ(t){let n=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(n=zn(n,this.array)),n}getW(t){let n=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(n=zn(n,this.array)),n}setXY(t,n,i){return t=t*this.data.stride+this.offset,this.normalized&&(n=ue(n,this.array),i=ue(i,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this}setXYZ(t,n,i,o){return t=t*this.data.stride+this.offset,this.normalized&&(n=ue(n,this.array),i=ue(i,this.array),o=ue(o,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this.data.array[t+2]=o,this}setXYZW(t,n,i,o,s){return t=t*this.data.stride+this.offset,this.normalized&&(n=ue(n,this.array),i=ue(i,this.array),o=ue(o,this.array),s=ue(s,this.array)),this.data.array[t+0]=n,this.data.array[t+1]=i,this.data.array[t+2]=o,this.data.array[t+3]=s,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const n=[];for(let i=0;i<this.count;i++){const o=i*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)n.push(this.data.array[o+s])}return new Dt(new this.array.constructor(n),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new sl(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const n=[];for(let i=0;i<this.count;i++){const o=i*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)n.push(this.data.array[o+s])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:n,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class PR extends Di{static get type(){return"SpriteMaterial"}constructor(t){super(),this.isSpriteMaterial=!0,this.color=new Q(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.rotation=t.rotation,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}let fs;const Sr=new N,ds=new N,ps=new N,ms=new wt,Er=new wt,Zx=new ne,ac=new N,wr=new N,cc=new N,xm=new wt,ih=new wt,Mm=new wt;class n7 extends Ee{constructor(t=new PR){if(super(),this.isSprite=!0,this.type="Sprite",fs===void 0){fs=new ce;const n=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),i=new CR(n,5);fs.setIndex([0,1,2,0,2,3]),fs.setAttribute("position",new sl(i,3,0,!1)),fs.setAttribute("uv",new sl(i,2,3,!1))}this.geometry=fs,this.material=t,this.center=new wt(.5,.5)}raycast(t,n){t.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),ds.setFromMatrixScale(this.matrixWorld),Zx.copy(t.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(t.camera.matrixWorldInverse,this.matrixWorld),ps.setFromMatrixPosition(this.modelViewMatrix),t.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&ds.multiplyScalar(-ps.z);const i=this.material.rotation;let o,s;i!==0&&(s=Math.cos(i),o=Math.sin(i));const r=this.center;lc(ac.set(-.5,-.5,0),ps,r,ds,o,s),lc(wr.set(.5,-.5,0),ps,r,ds,o,s),lc(cc.set(.5,.5,0),ps,r,ds,o,s),xm.set(0,0),ih.set(1,0),Mm.set(1,1);let a=t.ray.intersectTriangle(ac,wr,cc,!1,Sr);if(a===null&&(lc(wr.set(-.5,.5,0),ps,r,ds,o,s),ih.set(0,1),a=t.ray.intersectTriangle(ac,cc,wr,!1,Sr),a===null))return;const c=t.ray.origin.distanceTo(Sr);c<t.near||c>t.far||n.push({distance:c,point:Sr.clone(),uv:Cn.getInterpolation(Sr,ac,wr,cc,xm,ih,Mm,new wt),face:null,object:this})}copy(t,n){return super.copy(t,n),t.center!==void 0&&this.center.copy(t.center),this.material=t.material,this}}function lc(e,t,n,i,o,s){ms.subVectors(e,n).addScalar(.5).multiply(i),o!==void 0?(Er.x=s*ms.x-o*ms.y,Er.y=o*ms.x+s*ms.y):Er.copy(ms),e.copy(t),e.x+=Er.x,e.y+=Er.y,e.applyMatrix4(Zx)}class qo extends We{constructor(t=null,n=1,i=1,o,s,r,a,c,l=on,u=on,h,f){super(null,r,a,c,l,u,o,s,h,f),this.isDataTexture=!0,this.image={data:t,width:n,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class rl extends Dt{constructor(t,n,i,o=1){super(t,n,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=o}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){const t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}}const gs=new ne,vm=new ne,uc=[],ym=new Yo,IR=new ne,Tr=new Lt,Ar=new $o;class Ri extends Lt{constructor(t,n,i){super(t,n),this.isInstancedMesh=!0,this.instanceMatrix=new rl(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let o=0;o<i;o++)this.setMatrixAt(o,IR)}computeBoundingBox(){const t=this.geometry,n=this.count;this.boundingBox===null&&(this.boundingBox=new Yo),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<n;i++)this.getMatrixAt(i,gs),ym.copy(t.boundingBox).applyMatrix4(gs),this.boundingBox.union(ym)}computeBoundingSphere(){const t=this.geometry,n=this.count;this.boundingSphere===null&&(this.boundingSphere=new $o),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<n;i++)this.getMatrixAt(i,gs),Ar.copy(t.boundingSphere).applyMatrix4(gs),this.boundingSphere.union(Ar)}copy(t,n){return super.copy(t,n),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,n){n.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,n){n.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,n){const i=n.morphTargetInfluences,o=this.morphTexture.source.data.data,s=i.length+1,r=t*s+1;for(let a=0;a<i.length;a++)i[a]=o[r+a]}raycast(t,n){const i=this.matrixWorld,o=this.count;if(Tr.geometry=this.geometry,Tr.material=this.material,Tr.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ar.copy(this.boundingSphere),Ar.applyMatrix4(i),t.ray.intersectsSphere(Ar)!==!1))for(let s=0;s<o;s++){this.getMatrixAt(s,gs),vm.multiplyMatrices(i,gs),Tr.matrixWorld=vm,Tr.raycast(t,uc);for(let r=0,a=uc.length;r<a;r++){const c=uc[r];c.instanceId=s,c.object=this,n.push(c)}uc.length=0}}setColorAt(t,n){this.instanceColor===null&&(this.instanceColor=new rl(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),n.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,n){n.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,n){const i=n.morphTargetInfluences,o=i.length+1;this.morphTexture===null&&(this.morphTexture=new qo(new Float32Array(o*this.count),o,this.count,Jd,ti));const s=this.morphTexture.source.data.data;let r=0;for(let l=0;l<i.length;l++)r+=i[l];const a=this.geometry.morphTargetsRelative?1:1-r,c=o*t;s[c]=a,s.set(i,c+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}class LR extends Di{static get type(){return"LineBasicMaterial"}constructor(t){super(),this.isLineBasicMaterial=!0,this.color=new Q(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}}const al=new N,cl=new N,Sm=new ne,br=new Jl,hc=new $o,oh=new N,Em=new N;class i7 extends Ee{constructor(t=new ce,n=new LR){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){const t=this.geometry;if(t.index===null){const n=t.attributes.position,i=[0];for(let o=1,s=n.count;o<s;o++)al.fromBufferAttribute(n,o-1),cl.fromBufferAttribute(n,o),i[o]=i[o-1],i[o]+=al.distanceTo(cl);t.setAttribute("lineDistance",new Kt(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,n){const i=this.geometry,o=this.matrixWorld,s=t.params.Line.threshold,r=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),hc.copy(i.boundingSphere),hc.applyMatrix4(o),hc.radius+=s,t.ray.intersectsSphere(hc)===!1)return;Sm.copy(o).invert(),br.copy(t.ray).applyMatrix4(Sm);const a=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=this.isLineSegments?2:1,u=i.index,f=i.attributes.position;if(u!==null){const d=Math.max(0,r.start),p=Math.min(u.count,r.start+r.count);for(let m=d,g=p-1;m<g;m+=l){const _=u.getX(m),x=u.getX(m+1),v=fc(this,t,br,c,_,x);v&&n.push(v)}if(this.isLineLoop){const m=u.getX(p-1),g=u.getX(d),_=fc(this,t,br,c,m,g);_&&n.push(_)}}else{const d=Math.max(0,r.start),p=Math.min(f.count,r.start+r.count);for(let m=d,g=p-1;m<g;m+=l){const _=fc(this,t,br,c,m,m+1);_&&n.push(_)}if(this.isLineLoop){const m=fc(this,t,br,c,p-1,d);m&&n.push(m)}}}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}}function fc(e,t,n,i,o,s){const r=e.geometry.attributes.position;if(al.fromBufferAttribute(r,o),cl.fromBufferAttribute(r,s),n.distanceSqToSegment(al,cl,oh,Em)>i)return;oh.applyMatrix4(e.matrixWorld);const c=t.ray.origin.distanceTo(oh);if(!(c<t.near||c>t.far))return{distance:c,point:Em.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}class DR extends Di{static get type(){return"PointsMaterial"}constructor(t){super(),this.isPointsMaterial=!0,this.color=new Q(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}const wm=new ne,Yf=new Jl,dc=new $o,pc=new N;class o7 extends Ee{constructor(t=new ce,n=new DR){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,n){const i=this.geometry,o=this.matrixWorld,s=t.params.Points.threshold,r=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),dc.copy(i.boundingSphere),dc.applyMatrix4(o),dc.radius+=s,t.ray.intersectsSphere(dc)===!1)return;wm.copy(o).invert(),Yf.copy(t.ray).applyMatrix4(wm);const a=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=i.index,h=i.attributes.position;if(l!==null){const f=Math.max(0,r.start),d=Math.min(l.count,r.start+r.count);for(let p=f,m=d;p<m;p++){const g=l.getX(p);pc.fromBufferAttribute(h,g),Tm(pc,g,c,o,t,n,this)}}else{const f=Math.max(0,r.start),d=Math.min(h.count,r.start+r.count);for(let p=f,m=d;p<m;p++)pc.fromBufferAttribute(h,p),Tm(pc,p,c,o,t,n,this)}}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const o=n[i[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,r=o.length;s<r;s++){const a=o[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=s}}}}}function Tm(e,t,n,i,o,s,r){const a=Yf.distanceSqToPoint(e);if(a<n){const c=new N;Yf.closestPointToPoint(e,c),c.applyMatrix4(i);const l=o.ray.origin.distanceTo(c);if(l<o.near||l>o.far)return;s.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:t,face:null,faceIndex:null,barycoord:null,object:r})}}class jl extends We{constructor(t,n,i,o,s,r,a,c,l){super(t,n,i,o,s,r,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}}class tu extends ce{constructor(t=1,n=32,i=0,o=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:n,thetaStart:i,thetaLength:o},n=Math.max(3,n);const s=[],r=[],a=[],c=[],l=new N,u=new wt;r.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let h=0,f=3;h<=n;h++,f+=3){const d=i+h/n*o;l.x=t*Math.cos(d),l.y=t*Math.sin(d),r.push(l.x,l.y,l.z),a.push(0,0,1),u.x=(r[f]/t+1)/2,u.y=(r[f+1]/t+1)/2,c.push(u.x,u.y)}for(let h=1;h<=n;h++)s.push(h,h+1,0);this.setIndex(s),this.setAttribute("position",new Kt(r,3)),this.setAttribute("normal",new Kt(a,3)),this.setAttribute("uv",new Kt(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new tu(t.radius,t.segments,t.thetaStart,t.thetaLength)}}class eu extends ce{constructor(t=1,n=1,i=1,o=32,s=1,r=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:n,height:i,radialSegments:o,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:c};const l=this;o=Math.floor(o),s=Math.floor(s);const u=[],h=[],f=[],d=[];let p=0;const m=[],g=i/2;let _=0;x(),r===!1&&(t>0&&v(!0),n>0&&v(!1)),this.setIndex(u),this.setAttribute("position",new Kt(h,3)),this.setAttribute("normal",new Kt(f,3)),this.setAttribute("uv",new Kt(d,2));function x(){const M=new N,b=new N;let w=0;const A=(n-t)/i;for(let C=0;C<=s;C++){const S=[],y=C/s,P=y*(n-t)+t;for(let I=0;I<=o;I++){const L=I/o,U=L*c+a,V=Math.sin(U),H=Math.cos(U);b.x=P*V,b.y=-y*i+g,b.z=P*H,h.push(b.x,b.y,b.z),M.set(V,A,H).normalize(),f.push(M.x,M.y,M.z),d.push(L,1-y),S.push(p++)}m.push(S)}for(let C=0;C<o;C++)for(let S=0;S<s;S++){const y=m[S][C],P=m[S+1][C],I=m[S+1][C+1],L=m[S][C+1];(t>0||S!==0)&&(u.push(y,P,L),w+=3),(n>0||S!==s-1)&&(u.push(P,I,L),w+=3)}l.addGroup(_,w,0),_+=w}function v(M){const b=p,w=new wt,A=new N;let C=0;const S=M===!0?t:n,y=M===!0?1:-1;for(let I=1;I<=o;I++)h.push(0,g*y,0),f.push(0,y,0),d.push(.5,.5),p++;const P=p;for(let I=0;I<=o;I++){const U=I/o*c+a,V=Math.cos(U),H=Math.sin(U);A.x=S*H,A.y=g*y,A.z=S*V,h.push(A.x,A.y,A.z),f.push(0,y,0),w.x=V*.5+.5,w.y=H*.5*y+.5,d.push(w.x,w.y),p++}for(let I=0;I<o;I++){const L=b+I,U=P+I;M===!0?u.push(U,U+1,L):u.push(U+1,U,L),C+=3}l.addGroup(_,C,M===!0?1:2),_+=C}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new eu(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class Jx extends eu{constructor(t=1,n=1,i=32,o=1,s=!1,r=0,a=Math.PI*2){super(0,t,n,i,o,s,r,a),this.type="ConeGeometry",this.parameters={radius:t,height:n,radialSegments:i,heightSegments:o,openEnded:s,thetaStart:r,thetaLength:a}}static fromJSON(t){return new Jx(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}}class Qx extends ce{constructor(t=.5,n=1,i=32,o=1,s=0,r=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:n,thetaSegments:i,phiSegments:o,thetaStart:s,thetaLength:r},i=Math.max(3,i),o=Math.max(1,o);const a=[],c=[],l=[],u=[];let h=t;const f=(n-t)/o,d=new N,p=new wt;for(let m=0;m<=o;m++){for(let g=0;g<=i;g++){const _=s+g/i*r;d.x=h*Math.cos(_),d.y=h*Math.sin(_),c.push(d.x,d.y,d.z),l.push(0,0,1),p.x=(d.x/n+1)/2,p.y=(d.y/n+1)/2,u.push(p.x,p.y)}h+=f}for(let m=0;m<o;m++){const g=m*(i+1);for(let _=0;_<i;_++){const x=_+g,v=x,M=x+i+1,b=x+i+2,w=x+1;a.push(v,M,w),a.push(M,b,w)}}this.setIndex(a),this.setAttribute("position",new Kt(c,3)),this.setAttribute("normal",new Kt(l,3)),this.setAttribute("uv",new Kt(u,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Qx(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}}class jx extends ce{constructor(t=1,n=32,i=16,o=0,s=Math.PI*2,r=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:n,heightSegments:i,phiStart:o,phiLength:s,thetaStart:r,thetaLength:a},n=Math.max(3,Math.floor(n)),i=Math.max(2,Math.floor(i));const c=Math.min(r+a,Math.PI);let l=0;const u=[],h=new N,f=new N,d=[],p=[],m=[],g=[];for(let _=0;_<=i;_++){const x=[],v=_/i;let M=0;_===0&&r===0?M=.5/n:_===i&&c===Math.PI&&(M=-.5/n);for(let b=0;b<=n;b++){const w=b/n;h.x=-t*Math.cos(o+w*s)*Math.sin(r+v*a),h.y=t*Math.cos(r+v*a),h.z=t*Math.sin(o+w*s)*Math.sin(r+v*a),p.push(h.x,h.y,h.z),f.copy(h).normalize(),m.push(f.x,f.y,f.z),g.push(w+M,1-v),x.push(l++)}u.push(x)}for(let _=0;_<i;_++)for(let x=0;x<n;x++){const v=u[_][x+1],M=u[_][x],b=u[_+1][x],w=u[_+1][x+1];(_!==0||r>0)&&d.push(v,M,w),(_!==i-1||c<Math.PI)&&d.push(M,b,w)}this.setIndex(d),this.setAttribute("position",new Kt(p,3)),this.setAttribute("normal",new Kt(m,3)),this.setAttribute("uv",new Kt(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new jx(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}}class Am extends Di{static get type(){return"MeshStandardMaterial"}constructor(t){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.color=new Q(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=ep,this.normalScale=new wt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Vn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class be extends Di{static get type(){return"MeshLambertMaterial"}constructor(t){super(),this.isMeshLambertMaterial=!0,this.color=new Q(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=ep,this.normalScale=new wt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Vn,this.combine=$d,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}const bm={enabled:!1,files:{},add:function(e,t){this.enabled!==!1&&(this.files[e]=t)},get:function(e){if(this.enabled!==!1)return this.files[e]},remove:function(e){delete this.files[e]},clear:function(){this.files={}}};class NR{constructor(t,n,i){const o=this;let s=!1,r=0,a=0,c;const l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=n,this.onError=i,this.itemStart=function(u){a++,s===!1&&o.onStart!==void 0&&o.onStart(u,r,a),s=!0},this.itemEnd=function(u){r++,o.onProgress!==void 0&&o.onProgress(u,r,a),r===a&&(s=!1,o.onLoad!==void 0&&o.onLoad())},this.itemError=function(u){o.onError!==void 0&&o.onError(u)},this.resolveURL=function(u){return c?c(u):u},this.setURLModifier=function(u){return c=u,this},this.addHandler=function(u,h){return l.push(u,h),this},this.removeHandler=function(u){const h=l.indexOf(u);return h!==-1&&l.splice(h,2),this},this.getHandler=function(u){for(let h=0,f=l.length;h<f;h+=2){const d=l[h],p=l[h+1];if(d.global&&(d.lastIndex=0),d.test(u))return p}return null}}}const OR=new NR;class ap{constructor(t){this.manager=t!==void 0?t:OR,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,n){const i=this;return new Promise(function(o,s){i.load(t,o,n,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}}ap.DEFAULT_MATERIAL_NAME="__DEFAULT";class UR extends ap{constructor(t){super(t)}load(t,n,i,o){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);const s=this,r=bm.get(t);if(r!==void 0)return s.manager.itemStart(t),setTimeout(function(){n&&n(r),s.manager.itemEnd(t)},0),r;const a=pa("img");function c(){u(),bm.add(t,this),n&&n(this),s.manager.itemEnd(t)}function l(h){u(),o&&o(h),s.manager.itemError(t),s.manager.itemEnd(t)}function u(){a.removeEventListener("load",c,!1),a.removeEventListener("error",l,!1)}return a.addEventListener("load",c,!1),a.addEventListener("error",l,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),s.manager.itemStart(t),a.src=t,a}}class FR extends ap{constructor(t){super(t)}load(t,n,i,o){const s=new We,r=new UR(this.manager);return r.setCrossOrigin(this.crossOrigin),r.setPath(this.path),r.load(t,function(a){s.image=a,s.needsUpdate=!0,n!==void 0&&n(s)},i,o),s}}class cp extends Ee{constructor(t,n=1){super(),this.isLight=!0,this.type="Light",this.color=new Q(t),this.intensity=n}dispose(){}copy(t,n){return super.copy(t,n),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const n=super.toJSON(t);return n.object.color=this.color.getHex(),n.object.intensity=this.intensity,this.groundColor!==void 0&&(n.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(n.object.distance=this.distance),this.angle!==void 0&&(n.object.angle=this.angle),this.decay!==void 0&&(n.object.decay=this.decay),this.penumbra!==void 0&&(n.object.penumbra=this.penumbra),this.shadow!==void 0&&(n.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(n.object.target=this.target.uuid),n}}class BR extends cp{constructor(t,n,i){super(t,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ee.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Q(n)}copy(t,n){return super.copy(t,n),this.groundColor.copy(t.groundColor),this}}const sh=new ne,Rm=new N,Cm=new N;class tM{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new wt(512,512),this.map=null,this.mapPass=null,this.matrix=new ne,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new op,this._frameExtents=new wt(1,1),this._viewportCount=1,this._viewports=[new he(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){const n=this.camera,i=this.matrix;Rm.setFromMatrixPosition(t.matrixWorld),n.position.copy(Rm),Cm.setFromMatrixPosition(t.target.matrixWorld),n.lookAt(Cm),n.updateMatrixWorld(),sh.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(sh),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(sh)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}const Pm=new ne,Rr=new N,rh=new N;class kR extends tM{constructor(){super(new ln(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new wt(4,2),this._viewportCount=6,this._viewports=[new he(2,1,1,1),new he(0,1,1,1),new he(3,1,1,1),new he(1,1,1,1),new he(3,0,1,1),new he(1,0,1,1)],this._cubeDirections=[new N(1,0,0),new N(-1,0,0),new N(0,0,1),new N(0,0,-1),new N(0,1,0),new N(0,-1,0)],this._cubeUps=[new N(0,1,0),new N(0,1,0),new N(0,1,0),new N(0,1,0),new N(0,0,1),new N(0,0,-1)]}updateMatrices(t,n=0){const i=this.camera,o=this.matrix,s=t.distance||i.far;s!==i.far&&(i.far=s,i.updateProjectionMatrix()),Rr.setFromMatrixPosition(t.matrixWorld),i.position.copy(Rr),rh.copy(i.position),rh.add(this._cubeDirections[n]),i.up.copy(this._cubeUps[n]),i.lookAt(rh),i.updateMatrixWorld(),o.makeTranslation(-Rr.x,-Rr.y,-Rr.z),Pm.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Pm)}}class HR extends cp{constructor(t,n,i=0,o=2){super(t,n),this.isPointLight=!0,this.type="PointLight",this.distance=i,this.decay=o,this.shadow=new kR}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,n){return super.copy(t,n),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}}class zR extends tM{constructor(){super(new sp(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class GR extends cp{constructor(t,n){super(t,n),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ee.DEFAULT_UP),this.updateMatrix(),this.target=new Ee,this.shadow=new zR}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}const Im=new ne;class s7{constructor(t,n,i=0,o=1/0){this.ray=new Jl(t,n),this.near=i,this.far=o,this.camera=null,this.layers=new ip,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,n){this.ray.set(t,n)}setFromCamera(t,n){n.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(n.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(n).sub(this.ray.origin).normalize(),this.camera=n):n.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,(n.near+n.far)/(n.near-n.far)).unproject(n),this.ray.direction.set(0,0,-1).transformDirection(n.matrixWorld),this.camera=n):console.error("THREE.Raycaster: Unsupported camera type: "+n.type)}setFromXRController(t){return Im.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Im),this}intersectObject(t,n=!0,i=[]){return $f(t,this,i,n),i.sort(Lm),i}intersectObjects(t,n=!0,i=[]){for(let o=0,s=t.length;o<s;o++)$f(t[o],this,i,n);return i.sort(Lm),i}}function Lm(e,t){return e.distance-t.distance}function $f(e,t,n,i){let o=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(o=!1),o===!0&&i===!0){const s=e.children;for(let r=0,a=s.length;r<a;r++)$f(s[r],t,n,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Yd}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Yd);const fe=200,Dm=4,Te=25,ei=fe/Te,de=10,Xe=fe/de,WR=1;function VR(e,t,n=!1){if(!(!!n&&e>=3&&t>=3))return{minX:0,maxX:e*fe,minY:0,maxY:t*fe,hasBorder:!1};const o=WR*fe;return{minX:o,maxX:e*fe-o,minY:o,maxY:t*fe-o,hasBorder:!0}}function lp(e){return VR(e.spec.chunksX,e.spec.chunksY,!!e.spec.hasBorderPadding)}const wi=8,Nm=20,Om=new TextEncoder,Um=new TextDecoder;function _s(e,t){return e<0?0:e>=t?Math.max(0,t-1):e}function ko(e,t){return`${e}_${t}`}function XR(e,t,n){const i=new Map;for(let o=0;o<t;o++)for(let s=0;s<e;s++)i.set(ko(s,o),{cx:s,cy:o,biome:n?.[`${s},${o}`],terrainCells:[],tileRoles:{},objects:[]});return i}function YR(e,t=Date.now()){const n=Math.max(1,e.spec.chunksX),i=Math.max(1,e.spec.chunksY),o=e.spec.id||e.id||"untitled",s=XR(n,i,e.chunkBiomes),r=n*wi;for(let c=0;c<e.terrainCells.length;c++){const l=_s(Math.floor(c%r/wi),n),u=_s(Math.floor(Math.floor(c/r)/wi),i);s.get(ko(l,u))?.terrainCells.push(e.terrainCells[c])}for(const[c,l]of Object.entries(e.tileRoles??{})){const[u,h]=c.split(","),f=_s(Math.floor(Number(u)/Nm),n),d=_s(Math.floor(Number(h)/Nm),i),p=s.get(ko(f,d));p&&(p.tileRoles[c]=l)}for(const c of e.objects??[]){const l=_s(Math.floor(c.x/fe),n),u=_s(Math.floor(c.y/fe),i);s.get(ko(l,u))?.objects.push(c)}return{meta:{version:"4.0",id:o,spec:{...e.spec,id:o},nodes:e.nodes,edges:e.edges,zoningAreas:e.zoningAreas,chunkBiomes:e.chunkBiomes,precomputed:e.precomputed,updatedAt:t},chunks:Array.from(s.values())}}function $R(e,t,n){for(let i=0;i<e.terrainCells.length;i++){const o=i%wi,s=Math.floor(i/wi),r=e.cx*wi+o,c=(e.cy*wi+s)*n+r;c>=0&&c<t.length&&(t[c]=e.terrainCells[i])}}function KR(e,t){const n=Math.max(1,e.spec.chunksX),i=Math.max(1,e.spec.chunksY),o=n*wi,s=o*i*wi,r=t.some(h=>h.terrainCells.length>0),a=r?Array.from({length:s},()=>({z:0,slopeNorth:!0,slopeEast:!0,slopeSouth:!0,slopeWest:!0})):[],c={},l=[],u={...e.chunkBiomes??{}};for(const h of t)r&&$R(h,a,o),Object.assign(c,h.tileRoles),l.push(...h.objects),h.biome&&(u[`${h.cx},${h.cy}`]=h.biome);return{version:"3.0",id:e.id,spec:e.spec,nodes:e.nodes,edges:e.edges,zoningAreas:e.zoningAreas,terrainCells:a,objects:l,chunkBiomes:Object.keys(u).length>0?u:void 0,tileRoles:Object.keys(c).length>0?c:void 0,precomputed:e.precomputed}}function qR(e,t){const n=[{name:"meta.json",data:Om.encode(JSON.stringify(e))}];for(const i of t)n.push({name:`chunks/${ko(i.cx,i.cy)}.json`,data:Om.encode(JSON.stringify(i))});return n}function ZR(e){let t=null;const n=[];for(const i of e){const o=i.name.replace(/^\.\//,"");o==="meta.json"?t=JSON.parse(Um.decode(i.data)):o.startsWith("chunks/")&&o.endsWith(".json")&&n.push(JSON.parse(Um.decode(i.data)))}if(!t)throw new Error("Invalid v4 tar archive: meta.json is missing");return{meta:t,chunks:n}}function Yn(e,t,n){const i=Math.min(1,Math.max(0,(n-e)/(t-e)));return i*i*(3-2*i)}function up(e,t,n){let i=0;for(const o of[16,8,0]){const s=e>>o&255,r=t>>o&255;i|=Math.round(s+(r-s)*n)<<o}return i}function Zt(e,t,n,i){return[[e,t],[n,t],[n,i],[e,i]]}function eM(e,t,n,i){return Zt(e-n/2,t-i/2,e+n/2,t+i/2)}function JR(e,t=16){let n=Math.imul(e^e>>>t,2246822507);return n=Math.imul(n^n>>>13,3266489909),((n^n>>>16)>>>0)/4294967296}function nu(e,t,n=0,i=668265261,o=374761393,s=16){const r=Math.imul(e|0,i)^Math.imul(t|0,o)^Math.imul(n|0,2654435761);return JR(r,s)}function iu(e,t,n){let i=!1;for(let o=0,s=n.length-1;o<n.length;s=o++){const[r,a]=n[o],[c,l]=n[s];a>t!=l>t&&e<(c-r)*(t-a)/(l-a+1e-9)+r&&(i=!i)}return i}function nM(e,t,n,i,o,s,r=0){const a=o-n,c=s-i,l=a*a+c*c;return l<=r?0:Math.max(0,Math.min(1,((e-n)*a+(t-i)*c)/l))}const It=4,we=Te/It,QR=we*Math.SQRT2/2,jR=.05,Cr=1e-6;function tC(e,t,n,i){const o=i[0]-n[0],s=i[1]-n[1],r=o*o+s*s,a=r>0?Math.max(0,Math.min(1,((e-n[0])*o+(t-n[1])*s)/r)):0;return Math.hypot(n[0]+o*a-e,n[1]+s*a-t)}function eC(e,t,n){return iu(e,t,n)}function nC(e,t,n){if(e.kind==="polygon"&&eC(t,n,e.polygon))return 0;const i=e.kind==="band"?e.pts:e.polygon;if(i.length===1)return Math.hypot(i[0][0]-t,i[0][1]-n);let o=1/0;const s=e.kind==="band"?i.length-1:i.length;for(let r=0;r<s;r++)o=Math.min(o,tC(t,n,i[r],i[(r+1)%i.length]));return o}class iC{constructor(t,n){this.subCols=t,this.subRows=n}sources=new Map;range(t,n){const i=t.map(s=>s[0]),o=t.map(s=>s[1]);return{sx0:Math.max(0,Math.floor((Math.min(...i)-n)/we)),sx1:Math.min(this.subCols-1,Math.floor((Math.max(...i)+n)/we)),sy0:Math.max(0,Math.floor((Math.min(...o)-n)/we)),sy1:Math.min(this.subRows-1,Math.floor((Math.max(...o)+n)/we))}}add(t){const n=t.kind==="band"?t.pts:t.polygon;if(n.length===0)return;const i=(t.kind==="band"?t.halfWidth:t.margin)+QR,o=this.range(n,i);for(let s=o.sy0;s<=o.sy1;s++)for(let r=o.sx0;r<=o.sx1;r++)nC(t,(r+.5)*we,(s+.5)*we)<=i&&this.mark(s*this.subCols+r,t.sourceId)}mark(t,n){const i=this.sources.get(t);i?i.includes(n)||i.push(n):this.sources.set(t,[n])}has(t,n){return t>=0&&n>=0&&t<this.subCols&&n<this.subRows&&this.sources.has(n*this.subCols+t)}}function oC(e,t){return e.side!==t.side?e.side<t.side?-1:1:e.line!==t.line?e.line-t.line:e.t0-t.t0}function sC(e){const t=(e.t0+e.t1)/2,n=Math.floor(t/Te),i=e.side==="east";return{side:e.side,cellX:i?e.cell:n,cellY:i?n:e.cell,x:i?e.line:t,y:i?t:e.line,dropMeters:e.drop,grade:e.drop/Te,sourceIds:[...e.sources].sort()}}function rC(e){const t=[];for(const n of[...e].sort(oC)){const i=t[t.length-1];i&&aC(i,n)?cC(i,n):t.push({...n,sources:[...n.sources]})}return t.map(sC)}function aC(e,t){return e.side===t.side&&e.line===t.line&&Math.abs(e.t1-t.t0)<1e-6}function cC(e,t){e.t1=t.t1,e.drop=Math.max(e.drop,t.drop);for(const n of t.sources)e.sources.includes(n)||e.sources.push(n)}function xs(e,t,n){return(e.z00*(1-t)+e.z10*t)*(1-n)+(e.z01*(1-t)+e.z11*t)*n}class lC{constructor(t,n,i){if(this.cells=t,this.cols=n*ei,this.cols<=0||t.length===0)throw new Error("buildTerrainSurface: invalid terrain grid");this.rows=Math.floor(t.length/this.cols),this.subCols=this.cols*It,this.subRows=this.rows*It,this.mask=new iC(this.subCols,this.subRows);for(const o of i)this.mask.add(o);this.cliffRamps=rC(this.collectRampPieces())}cols;rows;cliffRamps;subCols;subRows;mask;cellAt(t,n){return this.cells[Math.max(0,Math.min(this.rows-1,n))*this.cols+Math.max(0,Math.min(this.cols-1,t))]}isEastEdgeSlope(t,n){return this.cellAt(t,n).slopeEast&&(this.cellAt(t+1,n).slopeWest??!0)}isSouthEdgeSlope(t,n){return this.cellAt(t,n).slopeSouth&&(this.cellAt(t,n+1).slopeNorth??!0)}corners(t,n,i){const o=this.cellAt(t,n),s=i||this.isEastEdgeSlope(t,n),r=i||this.isSouthEdgeSlope(t,n),a=o.z;return{z00:a,z10:s?this.cellAt(t+1,n).z:a,z01:r?this.cellAt(t,n+1).z:a,z11:s&&r?this.cellAt(t+1,n+1).z:a,east:s,south:r}}locate(t,n){const i=Math.max(0,Math.min(this.cols-1e-6,t/Te)),o=Math.max(0,Math.min(this.rows-1e-6,n/Te)),s=Math.floor(i),r=Math.floor(o),a=Math.min(this.subCols-1,Math.floor(i*It)),c=Math.min(this.subRows-1,Math.floor(o*It));return{k:this.corners(s,r,this.mask.has(a,c)),u:i-s,v:o-r}}heightAt(t,n){const i=this.locate(t,n);return xs(i.k,i.u,i.v)}evaluate(t,n){const{k:i,u:o,v:s}=this.locate(t,n),r=(i.z10-i.z00)/Te,a=(i.z01-i.z00)/Te;return{z:xs(i,o,s),slopeRadians:Math.atan(Math.hypot(r,a)),isCliffEdge:!i.east||!i.south}}outOfBoundsSubCorners(t,n){const i=t*we,o=n*we,s=i+we,r=o+we;return[this.heightAt(i,o),this.heightAt(s,o),this.heightAt(i,r),this.heightAt(s,r)]}subQuadCorners(t,n){if(t<0||n<0||t>=this.subCols||n>=this.subRows)return this.outOfBoundsSubCorners(t,n);const i=Math.floor(t/It),o=Math.floor(n/It),s=this.corners(i,o,this.mask.has(t,n)),r=(t-i*It)/It,a=(n-o*It)/It,c=r+1/It,l=a+1/It;return[xs(s,r,a),xs(s,c,a),xs(s,r,l),xs(s,c,l)]}meshHeightAt(t,n){const i=t/we,o=n/we,s=Math.floor(i),r=Math.floor(o),a=i-s,c=o-r;if(s<0||r<0||s>=this.subCols||r>=this.subRows){const[I,L,U,V]=this.outOfBoundsSubCorners(s,r);return c<=a?I+(L-I)*a+(V-L)*c:I+(U-I)*c+(V-U)*a}const l=Math.floor(s/It),u=Math.floor(r/It),h=this.cellAt(l,u),f=this.mask.has(s,r),d=f||this.isEastEdgeSlope(l,u),p=f||this.isSouthEdgeSlope(l,u),m=h.z,g=d?this.cellAt(l+1,u).z:m,_=p?this.cellAt(l,u+1).z:m,x=d&&p?this.cellAt(l+1,u+1).z:m,v=1/It,M=(s-l*It)*v,b=(r-u*It)*v,w=M+v,A=b+v,C=m*(1-M)*(1-b)+g*M*(1-b)+_*(1-M)*b+x*M*b,S=m*(1-w)*(1-b)+g*w*(1-b)+_*(1-w)*b+x*w*b,y=m*(1-M)*(1-A)+g*M*(1-A)+_*(1-M)*A+x*M*A,P=m*(1-w)*(1-A)+g*w*(1-A)+_*(1-w)*A+x*w*A;return c<=a?C+(S-C)*a+(P-S)*c:C+(y-C)*c+(P-y)*a}isRamp(t,n){return this.mask.has(t,n)}isPlanarCell(t,n){for(let o=0;o<It*It;o++)if(this.mask.has(t*It+o%It,n*It+Math.floor(o/It)))return!1;const i=this.corners(t,n,!1);return Math.abs(i.z00+i.z11-i.z10-i.z01)<Cr}subQuadPlane(t,n){const[i,o,s,r]=this.subQuadCorners(t,n);if(Math.abs(i+r-o-s)>=Cr)return null;const a=(o-i)/we,c=(s-i)/we;return{c:i-a*t*we-c*n*we,gx:a,gy:c}}planeOver(t,n,i,o){const s=this.subQuadPlane(t,n);if(!s)return null;for(let r=n;r<=o;r++)for(let a=t;a<=i;a++){const c=this.subQuadPlane(a,r);if(!c||Math.abs(c.c-s.c)>=Cr||Math.abs(c.gx-s.gx)>=Cr||Math.abs(c.gy-s.gy)>=Cr)return null}return s}collectRampPieces(){const t=[];for(const[n,i]of this.mask.sources){const o=n%this.subCols,s=Math.floor(n/this.subCols),r=this.rampPiece("east",o,s,i),a=this.rampPiece("south",o,s,i);r&&t.push(r),a&&t.push(a)}return t}rampPiece(t,n,i,o){const s=Math.floor(n/It),r=Math.floor(i/It),a=this.cellAt(s,r),c=t==="east";if((c?n:i)%It!==It-1||(c?this.isEastEdgeSlope(s,r)||s+1>=this.cols:this.isSouthEdgeSlope(s,r)||r+1>=this.rows))return null;const u=Math.abs((c?this.cellAt(s+1,r):this.cellAt(s,r+1)).z-a.z);if(u<=jR)return null;const h=c?i:n;return{side:t,line:((c?s:r)+1)*Te,t0:h*we,t1:(h+1)*we,cell:c?s:r,drop:u,sources:o}}}function ll(e){return new lC(e.cells,e.chunksX,e.corridors??[])}const un={R1_1L:3.5,R1_2L:6.5,R2_4L:13,R3_4L_MED:16,R4_6L_MED:22.5},Ce={S1_STANDARD:2.5,S2_BOULEVARD:4.5,S3_COMMERCIAL:4.5,S4_ARCADE:3.5,S5_WATERFRONT:3},ga={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:4,R4_6L_MED:6};function Kn(e){return un[e]*.5}const uC=2,hC=4*Math.PI/180,Fm=8,Bm=257,fC=7,dC=5*Math.PI/180,km=2;function ni(e,t){return Math.hypot(t[0]-e[0],t[1]-e[1])}function Js(e,t,n){return[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n]}function Wo(e,t,n,i){const o=1-i;return[o*o*e[0]+2*o*i*t[0]+i*i*n[0],o*o*e[1]+2*o*i*t[1]+i*i*n[1]]}function Hm(e,t,n,i){const o=2*(1-i)*(t[0]-e[0])+2*i*(n[0]-t[0]),s=2*(1-i)*(t[1]-e[1])+2*i*(n[1]-t[1]);return Math.atan2(s,o)}function iM(e,t){const n=Math.abs(e-t)%(Math.PI*2);return n>Math.PI?Math.PI*2-n:n}function zm(e,t){const n=ni(e,t);return n<1e-9?null:[-(t[1]-e[1])/n,(t[0]-e[0])/n]}function hp(e,t,n){let i=Array.from({length:Fm+1},(o,s)=>s/Fm);for(let o=0;o<8&&i.length<Bm;o++){const s=[i[0]];let r=!1;for(let a=1;a<i.length;a++){const c=i[a-1],l=i[a],u=ni(Wo(e,t,n,c),Wo(e,t,n,l))>uC,h=iM(Hm(e,t,n,c),Hm(e,t,n,l))>hC;(u||h)&&s.length+(i.length-a)<Bm&&(s.push((c+l)/2),r=!0),s.push(l)}if(i=s,!r)break}return i}function Gm(e,t){return[(e[0]+t[0])*.5,(e[1]+t[1])*.5]}function pC(e,t,n){const i=[e];for(let o=0;o<t.length;o++){const s=[t[o][0],t[o][1]],r=o===0?e:Gm([t[o-1][0],t[o-1][1]],s),a=o===t.length-1?n:Gm(s,[t[o+1][0],t[o+1][1]]),c=hp(r,s,a).map(l=>Wo(r,s,a,l));for(let l=1;l<c.length;l++)i.push(c[l])}return i[0]=e,i[i.length-1]=n,i}function fp(e,t,n){const i=[t.x,t.y],o=[n.x,n.y];if(e.geometryType==="spline"&&e.controlPoints.length===1){const r=[e.controlPoints[0][0],e.controlPoints[0][1]],a=hp(i,r,o).map(c=>Wo(i,r,o,c));return a[0]=i,a[a.length-1]=o,a}if(e.geometryType==="spline"&&e.controlPoints.length>=2)return pC(i,e.controlPoints,o);const s=[i,...e.controlPoints.map(r=>[r[0],r[1]]),o];return s.length<=2?s:oM(s,Math.max(fC,Kn(e.roadProfile)+1))}function hn(e){let t=0;for(let n=1;n<e.length;n++)t+=ni(e[n-1],e[n]);return t}function Ze(e,t){if(e.length===0)return{point:[0,0],tangent:[1,0]};if(e.length===1)return{point:[e[0][0],e[0][1]],tangent:[1,0]};let n=Math.max(0,t),i=[1,0];for(let s=1;s<e.length;s++){const r=ni(e[s-1],e[s]);if(!(r<1e-9)){if(i=[(e[s][0]-e[s-1][0])/r,(e[s][1]-e[s-1][1])/r],n<=r)return{point:Js(e[s-1],e[s],n/r),tangent:i};n-=r}}const o=e[e.length-1];return{point:[o[0],o[1]],tangent:i}}function Qs(e,t,n){const i=hn(e);let o=Math.max(0,t),s=Math.max(0,n);if(o+s>i*.98){const c=i*.98/(o+s||1);o*=c,s*=c}const r=[Ze(e,o).point];let a=0;for(let c=1;c<e.length-1;c++)a+=ni(e[c-1],e[c]),a>o+1e-6&&a<i-s-1e-6&&r.push([e[c][0],e[c][1]]);return r.push(Ze(e,i-s).point),r}function ii(e,t){const n=e.length,i=[];for(let o=0;o<n;o++){const s=o>0?zm(e[o-1],e[o]):null,r=o<n-1?zm(e[o],e[o+1]):null,a=s??r??[0,0],c=r??s??[0,0];let l=a[0]+c[0],u=a[1]+c[1];const h=Math.hypot(l,u)||1;l/=h,u/=h;const f=Math.min(km,1/Math.max(1/km,l*a[0]+u*a[1]));i.push([e[o][0]+l*t*f,e[o][1]+u*t*f])}return i}function oM(e,t){const n=e.filter((s,r)=>r===0||ni(e[r-1],s)>1e-6);if(n.length<=2)return n.map(s=>[s[0],s[1]]);const i=[[n[0][0],n[0][1]]];for(let s=1;s<n.length-1;s++){const r=n[s],a=n[s-1],c=n[s+1],l=ni(r,a),u=ni(r,c),h=iM(Math.atan2(r[1]-a[1],r[0]-a[0]),Math.atan2(c[1]-r[1],c[0]-r[0]));if(h<.001){i.push([r[0],r[1]]);continue}const f=Math.min(t,l/2,u/2),d=Js(r,a,f/l),p=Js(r,c,f/u),m=Math.max(2,Math.ceil(h/dC));for(let g=0;g<=m;g++)i.push(Wo(d,r,p,g/m))}const o=n[n.length-1];return i.push([o[0],o[1]]),i.filter((s,r)=>r===0||ni(i[r-1],s)>1e-6)}function mC(e,t){if(e.length<2)return e.map(i=>[i[0],i[1]]);const n=[[e[0][0],e[0][1]]];for(let i=1;i<e.length;i++){const o=Math.max(1,Math.ceil(ni(e[i-1],e[i])/t));for(let s=1;s<=o;s++)n.push(Js(e[i-1],e[i],s/o))}return n}function gC(e,t,n,i){const o=t[0]*i[1]-t[1]*i[0];if(Math.abs(o)<1e-6)return null;const s=n[0]-e[0],r=n[1]-e[1];return{s:(s*i[1]-r*i[0])/o,r:(s*t[1]-r*t[0])/o}}const Wm=5,Vm=.5,_C=2,xC=35,MC=.45,ou=Math.PI/180,Kf=60*ou,vC=.5*ou,yC=30*ou,su=20*ou,SC=40,EC=10,wC=2,TC=.85,Xm=10,AC=8,bC="_wp_",ea=Math.PI*2;function ul(e){return(e%ea+ea)%ea}function sM(e,t){const n=ul(e-t);return n>Math.PI?ea-n:n}function ru(e,t){return ul(t-e)||ea}function rM(e,t){return Math.hypot(t[0]-e[0],t[1]-e[1])}function aM(e){return e.includes(bC)}function dp(e,t){const n=e.lines.get(t.edge.id)??[];return t.end==="from"?n:[...n].reverse()}function cM(e){const t=Ze(e,Math.min(.5,hn(e)/2));return Math.atan2(t.tangent[1],t.tangent[0])}function lM(e){const t=Ce[e.edge.sidewalkLeft],n=Ce[e.edge.sidewalkRight];return e.end==="from"?{plus:t,minus:n}:{plus:n,minus:t}}function Ym(e){const t=lM(e);return Kn(e.edge.roadProfile)+Math.max(t.plus,t.minus)}function uM(e,t){return(e.incident.get(t)??[]).map(n=>({...n,angle:cM(dp(e,n))})).sort((n,i)=>n.angle-i.angle)}function RC(e,t){const n={nodeMap:new Map(e.map(i=>[i.id,i])),lines:new Map,incident:new Map,valid:[],bent:new Set,warnings:[]};for(const i of t){const o=n.nodeMap.get(i.from),s=n.nodeMap.get(i.to);if(!o||!s)continue;if(i.from===i.to){n.warnings.push({code:"SELF_LOOP_EDGE",edgeId:i.id,x:o.x,y:o.y});continue}const r=fp(i,o,s);if(!(hn(r)<.5)){n.lines.set(i.id,r),n.valid.push(i);for(const a of[{id:i.from,end:"from"},{id:i.to,end:"to"}]){const c=n.incident.get(a.id)??[];c.push({edge:i,end:a.end}),n.incident.set(a.id,c)}}}return n}function CC(e,t){const n=uM(e,t.id);if(n.length<2)return;n.some((o,s)=>ru(o.angle,n[(s+1)%n.length].angle)<yC)&&e.warnings.push({code:"ACUTE_INTERSECTION",nodeId:t.id,x:t.x,y:t.y})}function $m(e,t){return t.some(n=>n!==e&&sM(n.angle,e.angle)>=Math.PI-su)}function PC(e,t,n){const i=ga[e.edge.roadProfile],o=ga[t.edge.roadProfile];if(i!==o)return i<o;const s=un[e.edge.roadProfile],r=un[t.edge.roadProfile];if(s!==r)return s<r;const a=$m(e,n),c=$m(t,n);return a!==c?!a:e.edge.id>t.edge.id}function IC(e,t,n){const i=e.angle+n*(Math.PI/2);if(sM(i,t.angle)>=Kf)return i;const o=n>0?ul(t.angle-e.angle):ul(e.angle-t.angle);return o/2<Kf?null:e.angle+n*(o/2)}function LC(e,t,n){const i=e.length,o=e[t],s=e[(t+1)%i],r=ru(o.angle,s.angle);if(r>=Kf-vC)return null;const a=PC(o,s,e),c=a?o:s,l=`${c.edge.id}|${c.end}`;if(n.has(l))return null;n.add(l);const u=a?-1:1,h=e[(e.indexOf(c)+u+i)%i],f=a?s:o,d=IC(f,h,u);return d===null?null:{bendee:c,partner:f,target:d,gap:r}}function DC(e,t){for(let n=0;n<e.length;n++){const i=LC(e,n,t);if(i)return i}return null}function NC(e,t,n){const i=hn(t);if(i<SC)return null;const o=Ym(n.partner),s=Math.min(o+EC,.35*i),r=Math.max(Math.sin(n.gap),.001),a=(o+Ym(n.bendee)+wC)/r,c=Math.min(Math.max(s/r,a,1.5*s),TC*i),l=[e[0]+Math.cos(n.target)*s,e[1]+Math.sin(n.target)*s],u=Qs(t,c,0);return oM([e,l,...u],Math.max(7,Kn(n.bendee.edge.roadProfile)+1))}function OC(e,t){const n=e.incident.get(t.id)?.length??0;if(n<3||aM(t.id))return;const i=new Set;for(let o=0;o<n;o++){const s=DC(uM(e,t.id),i);if(!s)return;const r=NC([t.x,t.y],dp(e,s.bendee),s);r&&(e.lines.set(s.bendee.edge.id,s.bendee.end==="from"?r:[...r].reverse()),e.bent.add(`${t.id}|${s.bendee.edge.id}|${s.bendee.end}`),e.warnings.push({code:"SHALLOW_ARM_BENT",nodeId:t.id,edgeId:s.bendee.edge.id,x:t.x,y:t.y}))}}function UC(e,t){return(e.incident.get(t.id)??[]).map(n=>{const i=dp(e,n),o=lM(n),s=cM(i);return{edgeId:n.edge.id,end:n.end,angle:s,trim:0,mouth:[t.x,t.y],dir:[Math.cos(s),Math.sin(s)],halfWidth:Kn(n.edge.roadProfile),sidewalkPlus:o.plus,sidewalkMinus:o.minus,bent:e.bent.has(`${t.id}|${n.edge.id}|${n.end}`),outward:i}}).sort((n,i)=>n.angle-i.angle)}function FC(e,t,n){return t===1?"dead_end":n==="none"?"none":t===2?aM(e)?"waypoint":"pedestrian_crossing":"junction"}function BC(e,t){const n=ru(e.angle,t.angle);if(n>=Math.PI-1e-6)return[0,0];const i=Math.sin(n),o=Math.cos(n),s=e.halfWidth,r=t.halfWidth,a=s+e.sidewalkPlus,c=r+t.sidewalkMinus;return[Math.max((r+s*o)/i+Wm,(c+a*o)/i+Vm),Math.max((s+r*o)/i+Wm,(a+c*o)/i+Vm)]}function kC(e,t=!1){const n=e.length;if(n<2)return;const i=e.map(()=>t?0:_C);for(let o=0;o<n;o++){const s=(o+1)%n,[r,a]=BC(e[o],e[s]);i[o]=Math.max(i[o],r),i[s]=Math.max(i[s],a)}e.forEach((o,s)=>{o.trim=Math.min(i[s],xC,MC*hn(o.outward));const r=Ze(o.outward,o.trim);o.mouth=r.point,o.dir=r.tangent})}function Pr(e,t){return[e.mouth[0]-e.dir[1]*t,e.mouth[1]+e.dir[0]*t]}function Km(e,t,n){const i=[];for(let o=0;o<=Xm;o++){const s=o/Xm;i.push(t?Wo(e,t,n,s):[e[0]+(n[0]-e[0])*s,e[1]+(n[1]-e[1])*s])}return i}function qm(e,t,n,i,o){const s=gC(t,n,i,o);if(!s||s.s>1e-6||s.r>1e-6)return null;const r=[t[0]+n[0]*s.s,t[1]+n[1]*s.s];return e.reflex&&rM(r,e.center)>e.reach?null:r}function HC(e,t){const{arms:n}=e;if(n.length<2)return;const i=[];n.forEach((o,s)=>{const r=n[(s+1)%n.length],a={center:t,reflex:ru(o.angle,r.angle)>=Math.PI-1e-6,reach:Math.max(o.trim,r.trim)+2*Math.max(o.halfWidth,r.halfWidth)},c=Pr(o,o.halfWidth),l=Pr(r,-r.halfWidth),u=Km(c,qm(a,c,o.dir,l,r.dir),l),h=Pr(o,o.halfWidth+o.sidewalkPlus),f=Pr(r,-(r.halfWidth+r.sidewalkMinus)),d={...a,reach:a.reach+AC},p=Km(h,qm(d,h,o.dir,f,r.dir),f);i.push(Pr(o,-o.halfWidth),...u.slice(0,-1)),e.sidewalkCorners.push({inner:u,outer:p})}),e.carriageway=i.filter((o,s)=>rM(o,i[(s+i.length-1)%i.length])>1e-6)}function au(e,t){const n=RC(e,t);for(const r of e)CC(n,r),OC(n,r);const i=new Map,o=new Map;for(const r of e){const a=UC(n,r);if(a.length===0)continue;kC(a,r.override==="none");for(const l of a)o.set(`${l.edgeId}|${l.end}`,l.trim);const c={nodeId:r.id,kind:FC(r.id,a.length,r.override),arms:a,carriageway:[],sidewalkCorners:[]};HC(c,[r.x,r.y]),i.set(r.id,c)}const s=new Map;for(const r of n.valid){const a=n.lines.get(r.id)??[],c=o.get(`${r.id}|from`)??0,l=o.get(`${r.id}|to`)??0;s.set(r.id,{edgeId:r.id,centerline:a,trimStart:c,trimEnd:l,base:Qs(a,c,l)})}return{nodes:i,edges:s,warnings:n.warnings}}const Zm=new WeakMap;function po(e,t){const n=Zm.get(t);if(n&&n.nodes===e)return n.layout;const i=au(e,t);return Zm.set(t,{nodes:e,layout:i}),i}const Jm=1;function hM(e,t,n=au(e,t)){const i=new Map(t.map(s=>[s.id,s])),o=[];for(const[s,r]of n.edges){const a=i.get(s);if(!a||a.elevationMode!=="ground"||r.centerline.length<2)continue;const c=Math.max(Ce[a.sidewalkLeft],Ce[a.sidewalkRight]);o.push({kind:"band",sourceId:s,pts:r.centerline,halfWidth:un[a.roadProfile]/2+c+Jm})}for(const[s,r]of n.nodes){if(r.carriageway.length<3||!r.arms.every(c=>i.get(c.edgeId)?.elevationMode==="ground"))continue;const a=Math.max(0,...r.arms.map(c=>Math.max(c.sidewalkPlus,c.sidewalkMinus)));o.push({kind:"polygon",sourceId:s,polygon:r.carriageway,margin:a+Jm})}return o}function zC(e){return ll({cells:e.terrainCells,chunksX:e.spec.chunksX,corridors:hM(e.nodes,e.edges)})}const Qm=new WeakMap;function Qe(e){const t=Qm.get(e);if(t&&t.terrainCells===e.terrainCells&&t.chunksX===e.spec.chunksX&&t.nodes===e.nodes&&t.edges===e.edges)return t.surface;const n=zC(e);return Qm.set(e,{terrainCells:e.terrainCells,chunksX:e.spec.chunksX,nodes:e.nodes,edges:e.edges,surface:n}),n}const GC="none",WC=300,VC=12/WC,fM={morning:6.5,noon:12,night:21},ah=[[0,"night"],[4.5,"night"],[5.5,"dusk"],[7,"noon"],[16.5,"noon"],[18,"dusk"],[19.5,"night"],[24,"night"]];function r7(e){return e==="morning"||e==="noon"||e==="night"||e==="none"?e:GC}function a7(e){return e==="none"?null:fM[e]}function c7(e,t){const n=(e+t*VC)%24;return n<0?n+24:n}function XC(e,t){const n=Math.min(24,Math.max(0,e));for(let i=1;i<ah.length;i++){const[o,s]=ah[i];if(n>o)continue;const[r,a]=ah[i-1];return t.a=a,t.b=s,t.t=a===s||o<=r?0:(n-r)/(o-r),t}return t.a="night",t.b="night",t.t=0,t}function YC(e){return e.t<.5?e.a:e.b}function cu(e,t){const n=t[e.a];return n+(t[e.b]-n)*e.t}function l7(e){const t=Math.round(e*60),n=Math.floor(t/60)%24,i=t%60;return`${n}:${i<10?"0":""}${i}`}function lu(e){let t=e>>>0;return()=>{t=t+1831565813|0;let n=Math.imul(t^t>>>15,1|t);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296}}const $C={R1_1L:7,R1_2L:8.5,R2_4L:12,R3_4L_MED:14,R4_6L_MED:17.5},jm=new WeakMap;function KC(e){const t=jm.get(e);if(t)return t;const n=new Float64Array([1/0,1/0,-1/0,-1/0]);for(const[o,s]of e)n[0]=Math.min(n[0],o),n[1]=Math.min(n[1],s),n[2]=Math.max(n[2],o),n[3]=Math.max(n[3],s);const i=4*Number.EPSILON*Math.max(1,Math.abs(n[0]),Math.abs(n[1]),Math.abs(n[2]),Math.abs(n[3]));return n[0]-=i,n[1]-=i,n[2]+=i,n[3]+=i,jm.set(e,n),n}function qC(e,t,n,i){if(t.elevationMode!=="custom")return!1;const o=e.terrainCells.length>0?Qe(e).evaluate(n,i).z:0;return(t.customHeightMeters??0)-o<=-2}function ZC(e,t,n,i){const o=KC(e);if(t<o[0]-i||n<o[1]-i||t>o[2]+i||n>o[3]+i)return null;let s=null;for(let r=0;r<e.length-1;r++){const a=QC(t,n,e[r],e[r+1],i);a&&(s=a,i=a.dist)}return s}function JC(e,t,n,i,o,s){return e.geometryType!=="line"?!1:i<Math.min(t.x,n.x)-s||i>Math.max(t.x,n.x)+s||o<Math.min(t.y,n.y)-s||o>Math.max(t.y,n.y)+s}function pp(e,t,n,i){let o=!1,s=1/0,r=0,a={nx:0,ny:1};const c=po(e.nodes,e.edges);for(const l of e.edges){const u=t.get(l.from),h=t.get(l.to),f=$C[l.roadProfile],d=Math.max(f,s);if(!u||!h||qC(e,l,n,i)||JC(l,u,h,n,i,d+25))continue;const p=c.edges.get(l.id)?.centerline??fp(l,u,h),m=ZC(p,n,i,d);m&&(m.dist<f&&(o=!0),m.dist<s&&(s=m.dist,r=f,a={nx:m.nx,ny:m.ny}))}return{blocked:o,minRoadDist:s,minClearance:r,bestNormal:a}}function QC(e,t,n,i,o){const s=n[0],r=n[1],a=i[0]-s,c=i[1]-r,l=a*a+c*c,u=l>1e-9?Math.max(0,Math.min(1,((e-s)*a+(t-r)*c)/l)):0,h=s+a*u,f=r+c*u,d=e-h,p=t-f;if(Math.abs(d)>o||Math.abs(p)>o)return null;const m=Math.hypot(d,p);return m<o?{dist:m,nx:m>1e-6?d/m:0,ny:m>1e-6?p/m:1}:null}function dM(e,t,n){let i;for(const o of e)iu(t,n,o.polygon)&&(!i||o.priority>i.priority||o.priority===i.priority&&o.id<i.id)&&(i=o);return i}function jC(e,t){const n=Math.atan2(-t,-e);return Math.round(n/(Math.PI/2))*(Math.PI/2)}function Ia(e,t,n,i){return[e*fe+(n+.5)*de,t*fe+(i+.5)*de]}const qf=1e-8;function hl(e){let t=0;for(let n=0;n<e.length;n++){const i=e[n],o=e[(n+1)%e.length];t+=i[0]*o[1]-o[0]*i[1]}return t}function tg(e,t,n,i){return i*((t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0]))}function pM(e,t,n,i=1){const o=[];for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length],c=tg(t,n,r,i),l=tg(t,n,a,i);if(c>=0&&o.push(r),c>=0!=l>=0){const u=c/(c-l);o.push([r[0]+(a[0]-r[0])*u,r[1]+(a[1]-r[1])*u])}}return o}function t3(e,t){const n=Math.sign(hl(t));let i=e;for(let o=0;o<t.length&&i.length>0;o++)i=pM(i,t[o],t[(o+1)%t.length],n);return i}function e3(e,t,n){const i=we,[o,s,r,a]=e.subQuadCorners(t,n),c=t*i,l=n*i,u=c+i,h=l+i;return[{poly:[[c,l],[u,l],[u,h]],z0:o,x0:c,y0:l,gx:(s-o)/i,gy:(a-s)/i},{poly:[[c,l],[u,h],[c,h]],z0:o,x0:c,y0:l,gx:(a-r)/i,gy:(r-o)/i}]}function ch(e,t){return e.z0+e.gx*(t[0]-e.x0)+e.gy*(t[1]-e.y0)}function n3(e,t,n,i){const o=t3(e,t.poly);if(!(o.length<3||Math.abs(hl(o))<qf*2))for(let s=1;s+1<o.length;s++){const[r,a,c]=[o[0],o[s],o[s+1]];Math.abs(hl([r,a,c]))<qf*2||i.push(r[0],ch(t,r)+n,r[1],a[0],ch(t,a)+n,a[1],c[0],ch(t,c)+n,c[1])}}function _a(e,t,n,i,o,s){const r=[t,n,i];if(Math.abs(hl(r))<qf*2)return;const a=we,c=Math.floor(Math.min(t[0],n[0],i[0])/a),l=Math.floor(Math.max(t[0],n[0],i[0])/a),u=Math.floor(Math.min(t[1],n[1],i[1])/a),h=Math.floor(Math.max(t[1],n[1],i[1])/a),f=e.planeOver(c,u,l,h);if(f){for(const d of r)s.push(d[0],f.c+f.gx*d[0]+f.gy*d[1]+o,d[1]);return}for(let d=u;d<=h;d++)for(let p=c;p<=l;p++)for(const m of e3(e,p,d))n3(r,m,o,s)}const Yi=.17,i3=2.4,eg=.48,ng=1.05,o3=.45,ig=2.6,s3=.25;function r3(e){if(e.kind==="stop_line")return[og(e,o3,e.width??4,0)];const t=e.kind==="scramble_crosswalk",n=t?ig:i3,i=t?ig/2+s3+eg/2:-1,o=Math.max(3,Math.floor((e.width??6)/ng)),s=[];for(let r=0;r<o;r++){const a=(r-(o-1)/2)*ng;Math.abs(a)>=i&&s.push(og(e,n,eg,a))}return s}function og(e,t,n,i){const o=Math.cos(e.angle),s=Math.sin(e.angle);return[[-t/2,i-n/2],[t/2,i-n/2],[t/2,i+n/2],[-t/2,i+n/2]].map(([a,c])=>[e.x+a*o-c*s,e.y+a*s+c*o])}function a3(e,t,n,i,o,s){const r=o(e)+Yi,a=o(t)+Yi,c=o(n)+Yi,l=o(i)+Yi,u=o([(e[0]+n[0])*.5,(e[1]+n[1])*.5])+Yi,h=Math.min((r+c)*.5,(a+l)*.5);let f=Math.max(0,u-h);const d=[[e,t,r,a],[t,n,a,c],[n,i,c,l],[i,e,l,r]];for(const[x,v,M,b]of d){const w=o([(x[0]+v[0])*.5,(x[1]+v[1])*.5])+Yi;f=Math.max(f,w-(M+b)*.5)}const p=r+f,m=a+f,g=c+f,_=l+f;s.push(e[0],p,e[1],t[0],m,t[1],n[0],g,n[1],e[0],p,e[1],n[0],g,n[1],i[0],_,i[1])}function c3(e,t,n,i){for(const o of e)for(const[s,r,a,c]of r3(o)){if(i){a3(s,r,a,c,i,t);continue}const l=o.z+Yi;t.push(s[0],l,s[1],r[0],l,r[1],a[0],l,a[1],s[0],l,s[1],a[0],l,a[1],c[0],l,c[1])}}const l3={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3},u3=.65,mM=new Set(["R3_4L_MED","R4_6L_MED"]);function gM(e){return Math.max(1.2,Kn(e)-.35)}function mp(e){const t=gM(e);if(e==="R1_1L")return[t,-t];const n=mM.has(e)?u3:0,i=l3[e];return i===2?[t,Kn(e)*.5,n]:Array.from({length:i+1},(o,s)=>t-(t-n)*s/i)}function h3(e){const t=mp(e);return t.slice(0,-1).map((n,i)=>(n+t[i+1])/2)}function f3(e){return e==="R1_1L"?[]:mp(e).slice(1,-1)}const _M=4869200,d3=10263188,p3=7027250,m3=5988456,g3=2829876,_3=11054515,x3=4156213,M3=.1,sg=.05,rg=1,Kc=3,xM=.4,v3=Kc*3+xM*2,y3=2,xa=5,S3=[5,17],E3=[30,50],mc=.75,Yr=2.5,w3=.2,js=12,T3=.82,A3=.75,ag=.25,cg=6,lg=30,b3=30,Zf=.45,R3=.2,lh=.14,ug=.36,hg=12,Jf=.45,C3=.12,P3=.15,I3=.35,L3=.15,D3=2,MM=new Set(["R3_4L_MED","R4_6L_MED"]),N3={R1_1L:1,R1_2L:1,R2_4L:2,R3_4L_MED:2,R4_6L_MED:3};function Ci(e){const t=n=>{const i=n/255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4};return[t(e>>16&255),t(e>>8&255),t(e&255)]}const $r=80,fl=240;function vM(e,t){const n=[];for(let i=0;i+1<e.length;i++)n.push([e[i],e[i+1],t[i+1]],[e[i],t[i+1],t[i]]);return n}const uh=Zt(32.5,0,47.5,fl),O3=[{char:"れ",polys:[uh,Zt(0,50,32.5,80),[[0,180],[32.5,104],[32.5,141],[0,217]],[[47.5,65],[57.5,40],[57.5,80],[47.5,104]],Zt(57.5,40,72.5,200),[[57.5,200],[80,200],[80,230],[57.5,240]]]},{char:"ま",polys:[uh,Zt(0,35,$r,65),Zt(0,90,$r,120),...vM([[32.5,151.5],[18,155],[5.8,166],[0,181],[0,208],[5.8,222.6],[18,235],[27.8,238.6],[32.5,fl]],[[32.5,166],[25.3,166.3],[16.8,178],[14.4,192],[15.6,212.7],[20,220],[25.3,224],[30,225],[32.5,225]]),[[47.5,151.5],[54.6,154.8],[61.9,158.4],[80,200.4],[80,237.4],[47.5,166]]]},{char:"止",polys:[uh,Zt(47.5,60,$r,90),Zt(9,80,24,210),Zt(0,210,$r,fl)]}];function yM(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t<0?[...e].reverse():e}function U3(){const e=rg/$r,t=Kc/fl;return O3.map((n,i)=>{const o=i*(Kc+xM)+Kc;return{char:n.char,polys:n.polys.map(s=>yM(s.map(([r,a])=>[-rg/2+r*e,o-a*t])))}})}const Ma=.075,fg=.225;function SM(e){const t=xa-e;return[Zt(-Ma,0,Ma,t),[[-fg,t],[fg,t],[0,xa]]]}function dg(){const e=-Ma-.2;return[...SM(2.2),Zt(e,.9,-Ma,1.65),[[e,.15],[e,2.35],[e-.35,1.25]]]}function F3(){const e=Ma,t=-.28;return[Zt(-e,0,e,3.44),[[t,xa-2.2],[t,xa],[e-.75,3.85]],...vM([[t,4.18],[-.08,4.1],[.04,3.95],[e,3.75],[e,3.44]],[[t,3.6],[-.2,3.59],[-.13,3.53],[-.09,3.47],[-e,3.44]])]}function pg(e){return e.map(t=>t.map(([n,i])=>[-n,i]))}function B3(e){let t;return e==="straight"?t=SM(2.5):e==="straight_left"?t=dg():e==="straight_right"?t=pg(dg()):t=pg(F3()),t.map(yM)}function k3(){const e=[[0,-Yr],[mc,0],[0,Yr],[-mc,0]],t=mc*Yr/Math.hypot(mc,Yr),n=1-w3/t,i=e.map(([o,s])=>[o*n,s*n]);return e.map((o,s)=>{const r=(s+1)%4;return[o,e[r],i[r],i[s]]})}function H3(){const e=[],t=Jf,n=t*2;for(let i=.3;i+.3+n<=js;i+=1.2)e.push([[-t,-i],[-t,-(i+.3)],[t,-(i+.3+n)],[t,-(i+n)]]);return e}function gp(e){let t=2166136261;for(let n=0;n<e.length;n++)t=Math.imul(t^e.charCodeAt(n),16777619);return lu(t>>>0)}function z3(e,t){const n=t===1?1:-1;return e.profile!=="R1_1L"||e.onewayDirection!=="backward"===(n===1)?n:null}function G3(e,t){return h3(e).map(n=>-t*n)}function W3(e){return e>=3?["straight_left",...Array(e-2).fill("straight"),"right"]:["straight_left","straight_right"]}function dl(e,t,n,i,o,s,r=!1){if(i>e.input.length/2)return;const a=(r?e.sCross:e.sStop)-e.dir*n;e.plan.shapes.push({kind:t,s:a,offset:o,dir:e.dir,polys:s})}function V3(e){if(!(e.input.profile==="R1_1L"||e.input.profile==="R1_2L")||!e.end.isJunction||e.end.signalized)return;const n=U3().flatMap(o=>o.polys),i=y3+v3;for(const o of e.lanes)dl(e,"stop_text",i,e.end.stopLineFromMouth+i,o,n)}function X3(e){const t=N3[e.input.profile];if(!e.end.signalized||t<2)return;const n=W3(t);e.lanes.forEach((i,o)=>{for(const s of S3){const r=s+xa;dl(e,`arrow_${n[o]}`,r,e.end.stopLineFromMouth+r,i,B3(n[o]))}})}function Y3(e){for(const t of e.lanes)for(const n of E3)dl(e,"diamond",n,e.end.crosswalkFromMouth+n+Yr,t,k3(),!0);MM.has(e.input.profile)&&dl(e,"median_zebra",0,e.end.stopLineFromMouth+js,0,H3())}function $3(e){if(e.end.stopLineFromMouth+js>e.input.length/2)return;const t=Ci(_M),n=qc(t,T3),i=e.sStop-e.dir*js,[o,s]=e.dir===1?[t,n]:[n,t];for(const r of e.lanes)for(const a of[-1,1]){const c=r+a*A3;e.plan.strips.push({kind:"grime",s0:Math.min(i,e.sStop),s1:Math.max(i,e.sStop),o0:c-ag,o1:c+ag,color0:o,color1:s})}}function mg(e,t,n){const i=e.ends[t],o=z3(e,t);if(!i.hasStopLine||o===null)return;const s=t===0,r={input:e,end:i,dir:o,sStop:s?i.stopLineFromMouth:e.length-i.stopLineFromMouth,sCross:s?i.crosswalkFromMouth:e.length-i.crosswalkFromMouth,lanes:G3(e.profile,o),plan:n};V3(r),X3(r),Y3(r),$3(r)}function gg(e,t){return e.hasStopLine?e.stopLineFromMouth+(t?js:0):0}function K3(e,t){if(e.profile!=="R4_6L_MED")return;const[n,i]=mp(e.profile),o=Ci(p3),[s,r]=e.ends;for(const a of[1,-1]){const c=gg(s,a===-1),l=e.length-gg(r,a===1);l-c<1||t.strips.push({kind:"bus_lane",s0:c,s1:l,o0:-a*n,o1:-a*i,color0:o,color1:o})}}function q3(e,t){const n=Kn(e.profile),i=R3+Zf,o=[1,-1].map(c=>({side:c,width:e.sidewalkWidths[c===1?0:1]})).filter(c=>c.width>=i*2);if(o.length===0)return;const s=e.length-cg,r=gp(`manhole:${e.edgeId}`);let a=cg+r()*lg;for(;a<=s;){const{side:c,width:l}=o[Math.floor(r()*o.length)%o.length],u=i+r()*(l-i*2);t.manholes.push({s:a,offset:c*(n+u)}),a+=lg+r()*b3}}function _g(e){return e.hasStopLine?e.stopLineFromMouth+js:D3}function Z3(e,t){if(!MM.has(e.profile)||e.medianStyle!=="planted_trees")return;const n=_g(e.ends[0]),i=e.length-_g(e.ends[1]);i-n>=2&&(t.planter={s0:n,s1:i,seed:Math.floor(gp(`planter:${e.edgeId}`)()*1e9)})}function J3(e){const t={shapes:[],strips:[],manholes:[],planter:null};return e.ground&&(mg(e,0,t),mg(e,1,t),K3(e,t),q3(e,t),Z3(e,t)),t}function tr(e,t){const n=Ze(e,t);return{p:n.point,t:n.tangent,n:[-n.tangent[1],n.tangent[0]]}}function Do(e,t){return[e.p[0]+e.n[0]*t,e.p[1]+e.n[1]*t]}function EM(e,t,n,i,o,s){if(e.drape){_a(e.drape,n,i,o,s,t);return}for(const r of[n,i,o])t.push(r[0],e.surfaceAt(r)+s,r[1])}function na(e,t,n,i,o,s,r,a=M3){const c=e.out.tintVertices,l=c.length;EM(e,c,t,n,i,a);const u=(n[1]-i[1])*(t[0]-i[0])+(i[0]-n[0])*(t[1]-i[1]);for(let h=l;h<c.length;h+=3){let f=.3333333333333333,d=1/3;Math.abs(u)>1e-12&&(f=((n[1]-i[1])*(c[h]-i[0])+(i[0]-n[0])*(c[h+2]-i[1]))/u,d=((i[1]-t[1])*(c[h]-i[0])+(t[0]-i[0])*(c[h+2]-i[1]))/u);const p=1-f-d;for(let m=0;m<3;m++)e.out.tintColors.push(o[m]*f+s[m]*d+r[m]*p)}}function Q3(e,t,n){const i=tr(t,n.s),o=Do(i,n.offset),s=[i.t[0]*n.dir,i.t[1]*n.dir],r=[-s[1],s[0]];for(const a of n.polys){const c=a.map(([l,u])=>[o[0]+r[0]*l+s[0]*u,o[1]+r[1]*l+s[1]*u]);for(let l=1;l+1<c.length;l++)EM(e,e.out.white,c[0],c[l],c[l+1],Yi)}}function wM(e,t,n){const i=Math.max(1,Math.ceil((t-e)/n));return Array.from({length:i+1},(o,s)=>e+(t-e)*s/i)}function j3(e,t,n){const i=wM(n.s0,n.s1,2),o=s=>{const r=n.s1>n.s0?(s-n.s0)/(n.s1-n.s0):0;return[0,1,2].map(a=>n.color0[a]+(n.color1[a]-n.color0[a])*r)};for(let s=0;s+1<i.length;s++){const r=tr(t,i[s]),a=tr(t,i[s+1]),c=o(i[s]),l=o(i[s+1]),u=Do(r,n.o0),h=Do(r,n.o1),f=Do(a,n.o0),d=Do(a,n.o1);na(e,u,h,f,c,c,l),na(e,h,d,f,c,l,l)}}function tP(e,t,n){const i=Do(tr(t,n.s),n.offset),o=Ci(m3),s=Ci(g3),r=(a,c)=>{const l=a/hg*Math.PI*2;return[i[0]+Math.cos(l)*c,i[1]+Math.sin(l)*c]};for(let a=0;a<hg;a++){const c=r(a,Zf),l=r(a+1,Zf),u=r(a,ug),h=r(a+1,ug);na(e,c,l,h,o,o,o,lh),na(e,c,h,u,o,o,o,lh),na(e,i,u,h,s,s,s,lh)}}function Ir(e,t,n){for(const i of[0,1,2,0,2,3])e.planterVertices.push(t[i][0],t[i][1],t[i][2]),e.planterColors.push(n[0],n[1],n[2])}function qc(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function eP(e,t,n){const i=gp(`shrub:${n.seed}`),o=Ci(_3),s=Ci(x3),r=wM(n.s0,n.s1,1),a=Jf-C3;for(let c=0;c+1<r.length;c++){const l=tr(t,r[c]),u=tr(t,r[c+1]),h=e.surfaceAt(l.p)+sg,f=e.surfaceAt(u.p)+sg,d=(v,M,b)=>{const w=Do(v,M);return[w[0],b,w[1]]},p=P3;for(const v of[-1,1]){const M=v*Jf,b=v*a;Ir(e.out,[d(l,M,h+p),d(u,M,f+p),d(u,b,f+p),d(l,b,h+p)],o),Ir(e.out,[d(l,M,h),d(u,M,f),d(u,M,f+p),d(l,M,h+p)],qc(o,.8))}const m=I3+i()*L3,g=.85+i()*.3,_=qc(s,g),x=qc(s,g*.7);Ir(e.out,[d(l,-a,h+m),d(u,-a,f+m),d(u,a,f+m),d(l,a,h+m)],_);for(const v of[-a,a])Ir(e.out,[d(l,v,h+p),d(u,v,f+p),d(u,v,f+m),d(l,v,h+m)],x);for(const[v,M]of[[l,h],[u,f]])Ir(e.out,[d(v,-a,M+p),d(v,a,M+p),d(v,a,M+m),d(v,-a,M+m)],x)}}function nP(e,t,n,i,o={white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]}){const s={surfaceAt:n,drape:i,out:o};for(const r of e.shapes)Q3(s,t,r);for(const r of e.strips)j3(s,t,r);for(const r of e.manholes)tP(s,t,r);return e.planter&&eP(s,t,e.planter),o}const va=.05;function Zi(e){return e>va?Te:0}function iP(e){const{chunksX:t,chunksY:n}=e.spec;if(e.terrainCells.length>0)return ll({cells:e.terrainCells,chunksX:t});const i=[],o=t*n*ei*ei;for(let s=0;s<o;s++)i.push({z:0,slopeEast:!0,slopeSouth:!0});return ll({cells:i,chunksX:t})}function oP(e,t,n,i,o,s){if(t+1>=e.cols*It)return;const[r,,a]=e.subQuadCorners(t+1,n);if(Math.abs(i-r)<=va&&Math.abs(o-a)<=va)return;const c=we,l=(t+1)*c,u=n*c,h=u+c,f=l-Zi(r-i),d=l+Zi(i-r),p=l-Zi(a-o),m=l+Zi(o-a);s.push(f,i,u,d,r,u,m,a,h,f,i,u,m,a,h,p,o,h)}function sP(e,t,n,i,o,s){if(n+1>=e.rows*It)return;const[r,a]=e.subQuadCorners(t,n+1);if(Math.abs(i-r)<=va&&Math.abs(o-a)<=va)return;const c=we,l=t*c,u=l+c,h=(n+1)*c,f=h-Zi(r-i),d=h+Zi(i-r),p=h-Zi(a-o),m=h+Zi(o-a);s.push(l,i,f,u,o,p,u,a,m,l,i,f,u,a,m,l,r,d)}function Qf(e,t,n,i,o,s){const[,r,a,c]=i;s!=="south"&&oP(e,t,n,r,c,o),s!=="east"&&sP(e,t,n,a,c,o)}function rP(e,t,n,i){const o=It,s=t*o,r=n*o,a=e.subQuadCorners(s,r)[0],c=e.subQuadCorners(s+o-1,r)[1],l=e.subQuadCorners(s,r+o-1)[2],u=e.subQuadCorners(s+o-1,r+o-1)[3],h=t*Te,f=n*Te,d=Te;i.push(h,a,f,h+d,c,f,h+d,u,f+d,h,a,f,h+d,u,f+d,h,l,f+d);for(let p=0;p<o;p++)Qf(e,s+o-1,r+p,e.subQuadCorners(s+o-1,r+p),i,"east"),Qf(e,s+p,r+o-1,e.subQuadCorners(s+p,r+o-1),i,"south")}function aP(e,t,n,i){const o=we;for(let s=n*It;s<(n+1)*It;s++)for(let r=t*It;r<(t+1)*It;r++){const a=e.subQuadCorners(r,s),[c,l,u,h]=a,f=r*o,d=s*o;i.push(f,c,d,f+o,l,d,f+o,h,d+o,f,c,d,f+o,h,d+o,f,u,d+o),Qf(e,r,s,a,i,"both")}}function TM(e,t,n,i=iP(e)){const o=[],s=Math.min(i.rows,(n+1)*ei),r=Math.min(i.cols,(t+1)*ei);for(let a=n*ei;a<s;a++)for(let c=t*ei;c<r;c++)i.isPlanarCell(c,a)?rP(i,c,a,o):aP(i,c,a,o);return new Float32Array(o)}function cP(e,t,n,i){const o=t*ei;if(o<=0||e.length===0)throw new Error("evaluateTerrainElevation: invalid terrain grid");const s=Math.floor(e.length/o),r=Math.max(0,Math.min(o-1e-6,n/Te)),a=Math.max(0,Math.min(s-1e-6,i/Te)),c=Math.floor(r),l=Math.floor(a),u=r-c,h=a-l,f=(L,U)=>Math.min(s-1,Math.max(0,U))*o+Math.min(o-1,Math.max(0,L)),d=e[f(c,l)],p=e[f(c+1,l)],m=e[f(c,l+1)],g=e[f(c+1,l+1)],_=d.slopeEast&&(p.slopeWest??!0),x=d.slopeSouth&&(m.slopeNorth??!0),v=_?p.z:d.z,M=x?m.z:d.z,b=_&&x?g.z:d.z,w=d.z*(1-u)+v*u,A=M*(1-u)+b*u,C=w*(1-h)+A*h,S=(v-d.z)/Te,y=(M-d.z)/Te,P=Math.atan(Math.hypot(S,y));return{z:C,slopeRadians:P,isCliffEdge:!_||!x}}const ya=2.2,co=12,Pi=3.5,jf=.15,AM=2,bM=1.2,hh=[3.2,0,-3.2],lP=15911244,uP=12106944,xg=.18,Mg=6,hP=.18,vg=.95,td=2.3,pl=.4,bs=.3,yg=.1,uu=.4,fP=.45,dP=.8,pP=120,Sg=22,Eg=60,mP=1.5,wg=8*Math.PI/180;function gP(e){return ga[e]>=4}function _P(e){return e==="forward"?[1]:e==="backward"?[-1]:[1,-1]}function xP(e,t,n,i){if(!e||e.length<3)return!0;const o=co*.5,s=t===1?o+Pi:o,r=t===1?o:o+Pi,a=Math.max(0,n-s),c=Math.min(i,n+r),l=Ze(e,a).tangent,u=6;let h=0,f=l;for(let d=1;d<=u;d++){const p=a+(c-a)*d/u,m=Ze(e,p).tangent,g=Math.max(-1,Math.min(1,l[0]*m[0]+l[1]*m[1]));if(Math.acos(g)>wg)return!1;const _=Math.max(-1,Math.min(1,f[0]*m[0]+f[1]*m[1]));if(h+=Math.acos(_),h>wg)return!1;f=m}return!0}function MP(e,t,n,i,o,s,r){if(o<mP)return;const a=co*.5,c=Sg+(t===1?a+Pi:a),l=i-Sg-(t===1?a:a+Pi);if(l<c)return;const u=t===-1&&l-c>=Eg?Eg:0,h=-t*n,f=-t*(n-ya*.5);for(let d=c+u;d<=l+1e-6;d+=pP)xP(s,t,d,i)&&r.push({edgeId:e,dir:t,zoneCenterS:d,poleS:d+t*(a-dP),bayCenterOffset:f,curbOffset:h,sidewalkWidth:o})}function RM(e,t,n,i,o,s,r){if(!gP(t))return[];const a=Kn(t),c=[];for(const l of _P(o)){const u=l===1?s[1]:s[0];MP(e,l,a,n,u,r,c)}return c}function Tg(e,t){const n=po(e.nodes,e.edges),i=[];for(const o of e.edges){if(!vP(o))continue;const s=n.edges.get(o.id)?.base;if(!s||s.length<2)continue;const r=hn(s),a=RM(o.id,o.roadProfile,r,!0,o.onewayDirection,[Ce[o.sidewalkLeft],Ce[o.sidewalkRight]],s);for(const c of a){const{point:l,tangent:u}=Ze(s,c.poleS),h=-u[1],f=u[0],d=-c.dir*(Kn(o.roadProfile)+fP),p=l[0]+h*d,m=l[1]+f*d,g=Math.atan2(f*c.dir,h*c.dir),_=Ze(s,c.zoneCenterS),x=-_.tangent[1],v=_.tangent[0],M=_.point[0]+x*c.bayCenterOffset,b=_.point[1]+v*c.bayCenterOffset,w=Math.atan2(_.tangent[1]*c.dir,_.tangent[0]*c.dir);i.push({...c,poleX:p,poleY:m,poleZ:t(p,m),poleAngle:g,bayCenterX:M,bayCenterY:b,headingRad:w})}}return i}function vP(e){return e.kind==="road"&&e.elevationMode==="ground"}function Rs(e,t,n,i){return[[e,t],[n,t],[n,i],[e,i]]}function rn(e,t,n,i,o,s){const r=bM/120,a=AM/200;return Rs(e+(n-60)*r,t+(i-100)*a,e+(o-60)*r,t+(s-100)*a)}function No(e,t,n){const i=bM/120,o=AM/200;return n.map(([s,r])=>[e+(s-60)*i,t+(r-100)*o])}function yP(e,t){return[No(e,t,[[10,20],[28,20],[50,155],[34,155]]),No(e,t,[[92,20],[110,20],[84,155],[68,155]]),No(e,t,[[88,165],[98,165],[92,195],[82,195]]),No(e,t,[[104,165],[114,165],[108,195],[98,195]])]}function SP(e,t){return[rn(e,t,16,155,102,185),No(e,t,[[14,25],[36,25],[102,160],[82,160]]),No(e,t,[[92,20],[110,20],[74,98],[56,98]])]}function EP(e,t){return[No(e,t,[[6,115],[20,115],[36,192],[22,192]]),rn(e,t,16,14,30,130),rn(e,t,66,174,80,196),rn(e,t,38,158,110,178),rn(e,t,46,136,102,150),rn(e,t,46,108,102,122),rn(e,t,46,118,60,140),rn(e,t,88,118,102,140),rn(e,t,38,86,110,102),rn(e,t,38,70,52,92),rn(e,t,96,70,110,92),rn(e,t,42,54,106,72),rn(e,t,68,14,82,62),rn(e,t,52,14,82,30)]}function Eo(e,t,n,i){const o=[];for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length],c=t*r[0]+n*r[1]-i,l=t*a[0]+n*a[1]-i;if(c>=-1e-9&&o.push(r),c>=-1e-9!=l>=-1e-9){const u=c/(c-l);o.push([r[0]+(a[0]-r[0])*u,r[1]+(a[1]-r[1])*u])}}return o}function wP(){const e=ya*.5,t=-co*.5-Pi,n=-co*.5,i=[],o=ya,s=Pi,r=Math.hypot(o,s),a=-s/r*jf,c=o/r*jf;let l=[[-e,t],[e,n],[e+a,n+c],[-e+a,t+c]];l=Eo(l,1,0,-e),l=Eo(l,-1,0,-e),l=Eo(l,0,1,t),l=Eo(l,0,-1,-n),l.length>=3&&i.push(l);const u=Math.SQRT1_2,h=-e-n,f=e-t,d=hP*.5/u;for(let p=h+vg*.6;p<f-.1;p+=vg){let m=Rs(-e,t,e,n);m=Eo(m,-s,o,-17.05),m=Eo(m,1,-1,p-d),m=Eo(m,-1,1,-(p+d)),m.length>=3&&i.push(m)}return i}function TP(){const e=ya*.5,t=co*.5,n=jf;return[Rs(e-n,-t,e,t),Rs(-e,t-n,e,t),Rs(-e,-t-Pi,-e+n,t),Rs(-e,-t,e,-t+n),...wP(),...yP(0,hh[0]),...SP(0,hh[1]),...EP(0,hh[2])]}function AP(e){return{kind:"bus_stop",s:e.zoneCenterS,offset:e.bayCenterOffset,dir:e.dir,polys:TP()}}const Ag=2.5,bg=1;function bP(e,t,n,i){if(e.dir!==i.dir||Math.abs(e.offset-i.bayCenterOffset)>ya+1.5)return!1;const o=co*.5,s=i.zoneCenterS-(i.dir===1?o+Pi:o),r=i.zoneCenterS+(i.dir===1?o:o+Pi);return n>=s&&t<=r}function RP(e,t){if(e.kind!=="diamond"||t.length===0)return!1;const n=e.s-Ag-bg,i=e.s+Ag+bg;return t.some(o=>bP(e,n,i,o))}function CP(e){const t=Ci(lP),n=Ci(uP),i=co*.5,o=e.zoneCenterS-i,s=co/Mg,r=e.dir===1?e.curbOffset:e.curbOffset-xg,a=e.dir===1?e.curbOffset+xg:e.curbOffset,c=[];for(let l=0;l<Mg;l++){const u=l%2===0?t:n;c.push({kind:"bus_stop_curb",s0:o+l*s,s1:o+(l+1)*s,o0:r,o1:a,color0:u,color1:u})}return c}function CM(e,t,n){if(t.kind!=="junction"||e.override==="roundabout"||e.hasTrafficLight===!1)return!1;const i=t.arms.map(o=>n.get(o.edgeId)).filter(o=>!!o&&o.kind==="road");return i.length<3?!1:i.every(o=>o.elevationMode!=="viaduct"&&o.elevationMode!=="ramp")}function PM(e,t){const n=po(e,t),i=new Map(t.map(s=>[s.id,s])),o=[];for(let s=0;s<e.length;s++){const r=e[s],a=n.nodes.get(r.id);if(!a||!CM(r,a,i))continue;const c=a.arms.reduce((u,h)=>Math.max(u,Math.hypot(h.mouth[0]-r.x,h.mouth[1]-r.y)),8),l=r.override==="scramble";o.push({nodeId:r.id,x:r.x,y:r.y,radius:Math.max(l?22:14,Math.ceil(c+6)),phaseOffsetSec:s%2*6,isScramble:l})}return o}const IM=1,PP=1,IP=1e3;function LM(e,t,n){const i=[t.x,t.y],o=[n.x,n.y];if(e.geometryType==="spline"&&e.controlPoints.length>0){const r=[e.controlPoints[0][0],e.controlPoints[0][1]];return hp(i,r,o).map(a=>({p:Wo(i,r,o,a),param:a}))}return[i,...e.controlPoints.map(r=>[r[0],r[1]]),o].map((r,a)=>({p:r,param:a}))}function LP(e,t){return e.kind!==t.kind||e.elevationMode!==t.elevationMode?!1:e.elevationMode==="custom"?Math.abs((e.customHeightMeters??0)-(t.customHeightMeters??0))<.5:!0}function DP(e,t){const n=new Map(e.map(o=>[o.id,o])),i=[];for(const o of t){const s=n.get(o.from),r=n.get(o.to);if(!s||!r||o.from===o.to)continue;const a=LM(o,s,r),c=a.map(u=>u.p[0]),l=a.map(u=>u.p[1]);i.push({e:o,a:s,b:r,pts:a,box:[Math.min(...c),Math.min(...l),Math.max(...c),Math.max(...l)]})}return i}function NP(e,t,n,i){return n&&!n.has(e.e.id)&&!n.has(t.e.id)||(i?!i(e.e,t.e):!LP(e.e,t.e))?!1:!(e.box[0]>t.box[2]||t.box[0]>e.box[2]||e.box[1]>t.box[3]||t.box[1]>e.box[3])}function OP(e,t,n,i){const o=t[0]*i[1]-t[1]*i[0];if(Math.abs(o)<1e-9)return null;const s=((n[0]-e[0])*i[1]-(n[1]-e[1])*i[0])/o,r=((n[0]-e[0])*t[1]-(n[1]-e[1])*t[0])/o;return s<0||s>1||r<0||r>1?null:{t:s,u:r}}function UP(e,t){const n=[e.a,e.b,t.a,t.b],i=[];for(let o=0;o<e.pts.length-1;o++){const s=e.pts[o].p,r=[e.pts[o+1].p[0]-s[0],e.pts[o+1].p[1]-s[1]];for(let a=0;a<t.pts.length-1;a++){const c=t.pts[a].p,l=OP(s,r,c,[t.pts[a+1].p[0]-c[0],t.pts[a+1].p[1]-c[1]]);if(!l)continue;const u=[s[0]+r[0]*l.t,s[1]+r[1]*l.t],h=n.some(d=>Math.hypot(d.x-u[0],d.y-u[1])<IM),f=i.some(d=>Math.hypot(d.point[0]-u[0],d.point[1]-u[1])<PP);h||f||i.push({edgeA:e.e.id,edgeB:t.e.id,point:u,paramA:e.pts[o].param+(e.pts[o+1].param-e.pts[o].param)*l.t,paramB:t.pts[a].param+(t.pts[a+1].param-t.pts[a].param)*l.u})}}return i}function DM(e,t,n={}){const i=n.edgeIds?new Set(n.edgeIds):null,o=DP(e,t),s=[];for(let r=0;r<o.length;r++)for(let a=r+1;a<o.length;a++)NP(o[r],o[a],i,n.pairFilter)&&s.push(...UP(o[r],o[a]));return s}function ml(e,t,n){if(n&&!t.has(e))return e;for(let i=1;;i++){const o=n?`${e}_${i}`:`${e}${i}`;if(!t.has(o))return o}}function NM(e,t,n,i,o,s){if(e.geometryType==="spline"&&e.controlPoints.length===1){const[c,l]=e.controlPoints[0],u=Math.min(1,Math.max(0,i)),h=[t.x+(c-t.x)*u,t.y+(l-t.y)*u],f=[c+(n.x-c)*u,l+(n.y-l)*u];return[{...e,to:o.id,controlPoints:[h]},{...e,id:s,from:o.id,controlPoints:[f]}]}const r=Math.max(0,Math.min(e.controlPoints.length,Math.round(i*e.controlPoints.length))),a=e.geometryType==="spline"?r:Math.floor(i);return[{...e,to:o.id,controlPoints:e.controlPoints.slice(0,a).map(c=>[c[0],c[1]])},{...e,id:s,from:o.id,controlPoints:e.controlPoints.slice(a).map(c=>[c[0],c[1]])}]}function OM(e,t,n,i){const s=e.geometryType==="spline"&&e.controlPoints.length>0?i:i/(e.controlPoints.length+1);return t.z+(n.z-t.z)*Math.min(1,Math.max(0,s))}function FP(e,t){const n=new Map(e.nodes.map(r=>[r.id,r])),i=[{edge:e.edges.find(r=>r.id===t.edgeA),param:t.paramA},{edge:e.edges.find(r=>r.id===t.edgeB),param:t.paramB}].map(r=>({...r,a:r.edge&&n.get(r.edge.from),b:r.edge&&n.get(r.edge.to)})),[o]=i;if(i.some(r=>!r.edge||!r.a||!r.b)||!o.edge||!o.a||!o.b)return null;const s={id:ml(`${t.edgeA}_x_${t.edgeB}`,e.usedNodeIds,!0),x:t.point[0],y:t.point[1],z:OM(o.edge,o.a,o.b,t.paramA)};e.usedNodeIds.add(s.id),e.nodes.push(s);for(const r of i){if(!r.edge||!r.a||!r.b)continue;const a=ml(`${r.edge.id}_p`,e.usedEdgeIds,!1);e.usedEdgeIds.add(a),e.edges.splice(e.edges.indexOf(r.edge),1,...NM(r.edge,r.a,r.b,r.param,s,a)),e.only?.has(r.edge.id)&&e.only.add(a)}return s.id}function u7(e,t={}){const n={nodes:[...e.nodes],edges:[...e.edges],usedNodeIds:new Set(e.nodes.map(o=>o.id)),usedEdgeIds:new Set(e.edges.map(o=>o.id)),only:t.edgeIds?new Set(t.edgeIds):null},i=[];for(let o=0;o<IP;o++){const s=DM(n.nodes,n.edges,n.only?{edgeIds:[...n.only]}:{}),r=s.length>0?FP(n,s[0]):null;if(!r)break;i.push(r)}return{nodes:n.nodes,edges:n.edges,insertedNodeIds:i}}function BP(e,t,n,i){const o=LM(e,t,n);let s={point:o[0].p,param:o[0].param,distance:Math.hypot(i[0]-o[0].p[0],i[1]-o[0].p[1])};for(let r=1;r<o.length;r++){const a=o[r-1],c=o[r],l=c.p[0]-a.p[0],u=c.p[1]-a.p[1],h=l*l+u*u,f=h>1e-9?Math.max(0,Math.min(1,((i[0]-a.p[0])*l+(i[1]-a.p[1])*u)/h)):0,d=[a.p[0]+l*f,a.p[1]+u*f],p=Math.hypot(i[0]-d[0],i[1]-d[1]);p<s.distance&&(s={point:d,param:a.param+(c.param-a.param)*f,distance:p})}return s}function h7(e,t,n,i){const o=e.edges.find(f=>f.id===t),s=o&&e.nodes.find(f=>f.id===o.from),r=o&&e.nodes.find(f=>f.id===o.to);if(!o||!s||!r)return null;const a=BP(o,s,r,n);if([s,r].some(f=>Math.hypot(f.x-a.point[0],f.y-a.point[1])<=IM))return null;const l={id:ml(i,new Set(e.nodes.map(f=>f.id)),!0),x:a.point[0],y:a.point[1],z:OM(o,s,r,a.param)},u=ml(`${o.id}_p`,new Set(e.edges.map(f=>f.id)),!1),h=[...e.edges];return h.splice(h.indexOf(o),1,...NM(o,s,r,a.param,l,u)),{nodes:[...e.nodes,l],edges:h,nodeId:l.id}}const Rg=10,kP=60,ed=10,HP=10,zP=20,GP=80,Cg={rail:0,river:1,road:2,sidewalk:3};function er(e){if(typeof e!="number"||!Number.isFinite(e))return Rg;const t=Math.round(e/ed)*ed;return Math.max(Rg,Math.min(kP,t))}function WP(e,t){return e.elevationMode==="viaduct"&&t.elevationMode==="viaduct"&&e.kind!==t.kind&&Math.abs(er(e.viaductHeightMeters)-er(t.viaductHeightMeters))<ed}function VP(e,t){const n=new Map(t.map(s=>[s.id,s])),i=DM(e,t,{pairFilter:WP}),o=new Map;for(const s of i){const r=n.get(s.edgeA),a=n.get(s.edgeB);if(!r||!a)continue;const c=Cg[r.kind],l=Cg[a.kind],u=c>l||c===l&&r.id>a.id?r.id:a.id,h=o.get(u);h?h.push({point:s.point}):o.set(u,[{point:s.point}])}return o}function XP(e,t){if(!e||e.length===0)return 0;let n=0;for(const i of e){const o=Math.hypot(t[0]-i.point[0],t[1]-i.point[1]),s=Math.max(0,Math.min(1,1-(o-zP)/GP)),r=HP*s;r>n&&(n=r)}return n}const Ln=.8,gl=.35,nr=1,Pg=28,Ig=.7;function Lg(e,t,n,i){e.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2])}function Le(e,t,n,i,o){Lg(e,t,n,i),Lg(e,t,i,o)}function Cs(e,t,n,i,o,s,r){const a=i*.5,c=o*.5,l=t-a,u=t+a,h=n-c,f=n+c;Le(e,[l,s,h],[u,s,h],[u,r,h],[l,r,h]),Le(e,[u,s,f],[l,s,f],[l,r,f],[u,r,f]),Le(e,[l,s,f],[l,s,h],[l,r,h],[l,r,f]),Le(e,[u,s,h],[u,s,f],[u,r,f],[u,r,h]),Le(e,[l,r,h],[u,r,h],[u,r,f],[l,r,f])}function UM(e,t,n,i,o,s){const r=n[0]-t[0],a=n[1]-t[1],c=Math.hypot(r,a);if(c<1e-4)return;const l=-a/c*i,u=r/c*i,h=[t[0]+l,t[1]+u],f=[n[0]+l,n[1]+u],d=[t[0]-l,t[1]-u],p=[n[0]-l,n[1]-u];Le(e,[h[0],o,h[1]],[f[0],o,f[1]],[f[0],s,f[1]],[h[0],s,h[1]]),Le(e,[p[0],o,p[1]],[d[0],o,d[1]],[d[0],s,d[1]],[p[0],s,p[1]]),Le(e,[h[0],s,h[1]],[f[0],s,f[1]],[p[0],s,p[1]],[d[0],s,d[1]]),Le(e,[d[0],o,d[1]],[p[0],o,p[1]],[f[0],o,f[1]],[h[0],o,h[1]])}function FM(e,t,n){return[t(e[n],n),t(e[n+1],n+1)]}function YP(e,t,n,i,o,s){if(e.length<2)return;const r=ii(e,t),a=ii(e,t+gl),c=ii(e,-t),l=ii(e,-(t+gl));s?.push({left:a.map((u,h)=>[u[0],u[1],n(e[h],h)]),right:l.map((u,h)=>[u[0],u[1],n(e[h],h)])});for(let u=0;u<e.length-1;u++){const[h,f]=FM(e,n,u),d=h-Ln,p=f-Ln,m=h+nr,g=f+nr;Le(i,[a[u][0],d,a[u][1]],[l[u][0],d,l[u][1]],[l[u+1][0],p,l[u+1][1]],[a[u+1][0],p,a[u+1][1]]),Le(i,[a[u][0],d,a[u][1]],[a[u+1][0],p,a[u+1][1]],[a[u+1][0],g,a[u+1][1]],[a[u][0],m,a[u][1]]),Le(i,[r[u+1][0],f,r[u+1][1]],[r[u][0],h,r[u][1]],[r[u][0],m,r[u][1]],[r[u+1][0],g,r[u+1][1]]),Le(i,[r[u][0],m,r[u][1]],[a[u][0],m,a[u][1]],[a[u+1][0],g,a[u+1][1]],[r[u+1][0],g,r[u+1][1]]),Le(i,[l[u+1][0],p,l[u+1][1]],[l[u][0],d,l[u][1]],[l[u][0],m,l[u][1]],[l[u+1][0],g,l[u+1][1]]),Le(i,[c[u][0],h,c[u][1]],[c[u+1][0],f,c[u+1][1]],[c[u+1][0],g,c[u+1][1]],[c[u][0],m,c[u][1]]),Le(i,[l[u][0],m,l[u][1]],[c[u][0],m,c[u][1]],[c[u+1][0],g,c[u+1][1]],[l[u+1][0],g,l[u+1][1]]);const _=(h+f)*.5,x=(m+g)*.5;o.push({x0:r[u][0],y0:r[u][1],x1:r[u+1][0],y1:r[u+1][1],zBottom:_,zTop:x},{x0:c[u][0],y0:c[u][1],x1:c[u+1][0],y1:c[u+1][1],zBottom:_,zTop:x})}}const Ps=5;function nd(e,t,n,i,o,s,r,a,c,l){const u=o-Ln,h=s-Ln;(u>r||h>a)&&(Le(c,[e[0],Math.min(u,r-.5),e[1]],[t[0],Math.min(h,a-.5),t[1]],[t[0],h,t[1]],[e[0],u,e[1]]),Le(c,[i[0],Math.min(h,a-.5),i[1]],[n[0],Math.min(u,r-.5),n[1]],[n[0],u,n[1]],[i[0],h,i[1]]));const f=(o+s)*.5,d=(r+a)*.5;if(f-d>=.45){const p=d-.5,m=f-.2;l.push({x0:e[0],y0:e[1],x1:t[0],y1:t[1],zBottom:p,zTop:m},{x0:n[0],y0:n[1],x1:i[0],y1:i[1],zBottom:p,zTop:m})}}function $P(e,t,n,i,o,s){const r=i-.5,a=n-Ln;a>i&&(Le(o,[e[0],r,e[1]],[t[0],r,t[1]],[t[0],a,t[1]],[e[0],a,e[1]]),Le(o,[t[0],r,t[1]],[e[0],r,e[1]],[e[0],a,e[1]],[t[0],a,t[1]])),s.push({x0:e[0],y0:e[1],x1:t[0],y1:t[1],zBottom:r,zTop:n-.2})}function KP(e,t,n){const{l0:i,l1:o,r0:s,r1:r,z0:a,z1:c,g0:l,g1:u}=e,h=a-l,f=c-u,d=Math.max(0,Math.min(1,(Ps-h)/(f-h))),p=Js(i,o,d),m=Js(s,r,d),g=a+(c-a)*d,_=l+(u-l)*d;h<Ps?nd(i,p,s,m,a,g,l,_,t,n):nd(p,o,m,r,g,c,_,u,t,n),$P(p,m,g,_,t,n)}function qP(e,t,n,i,o,s){if(e.length<2)return;const r=t+gl,a=ii(e,r),c=ii(e,-r);for(let l=0;l<e.length-1;l++){const[u,h]=FM(e,n,l),f=(i(a[l])+i(c[l]))*.5,d=(i(a[l+1])+i(c[l+1]))*.5,p=u-f,m=h-d;if(!(p>=Ps&&m>=Ps)){if(p<Ps&&m<Ps){nd(a[l],a[l+1],c[l],c[l+1],u,h,f,d,o,s);continue}KP({l0:a[l],l1:a[l+1],r0:c[l],r1:c[l+1],z0:u,z1:h,g0:f,g1:d},o,s)}}}function ZP(e,t,n,i){for(let o=0;o<e.length-1;o++){const s=e[o],r=e[o+1],a=(t(s)+t(r))*.5;UM(n,s,r,gl*.5,a-Ln,a+nr),i.push({x0:s[0],y0:s[1],x1:r[0],y1:r[1],zBottom:a,zTop:a+nr})}}function JP(e,t){let n=1/0,i=t[0],o=[1,0];for(let s=0;s<t.length-1;s++){const r=t[s],a=t[s+1],c=a[0]-r[0],l=a[1]-r[1],u=c*c+l*l;if(u<1e-8)continue;const h=nM(e[0],e[1],r[0],r[1],a[0],a[1],1e-8),f=r[0]+c*h,d=r[1]+l*h,p=Math.hypot(e[0]-f,e[1]-d);if(p<n){n=p,i=[f,d];const m=Math.sqrt(u);o=[c/m,l/m]}}return{dist:n,closest:i,dir:o}}function Dg(e,t,n,i,o,s,r=2){if(e.length<2)return;const a=[0];for(let f=1;f<e.length;f++)a.push(a[f-1]+Math.hypot(e[f][0]-e[f-1][0],e[f][1]-e[f-1][1]));const c=a[a.length-1];if(c<16)return;let l=Math.min(c*.5,Pg*.5);const u=c-6,h=Math.max(r,2+Ln);for(let f=0;f<e.length-1&&l<=u;f++){if(a[f+1]<l)continue;const d=Math.max(1e-4,a[f+1]-a[f]),p=(l-a[f])/d,m=[e[f][0]+(e[f+1][0]-e[f][0])*p,e[f][1]+(e[f+1][1]-e[f][1])*p],g=t(e[f],f),_=g+(t(e[f+1],f+1)-g)*p,x=n(m);_-x>=h&&QP(m,x,_-Ln,i,o,s),l+=Pg}}function QP(e,t,n,i,o,s){let r=null,a=null;for(const p of i){const m=JP(e,p.pts),g=p.halfWidth+p.sidewalkWidth;m.dist<=g+1&&(!a||m.dist<a.dist)&&(r=p,a=m)}if(!r||!a){Cs(o,e[0],e[1],1.8,1.8,t,n),s.push({x:e[0],y:e[1],w:1.8,d:1.8,zBottom:t,zTop:n,kind:"column"});return}if(r.hasMedian){const p=a.closest[0],m=a.closest[1];Cs(o,p,m,1.1,1.1,t,n),s.push({x:p,y:m,w:1.1,d:1.1,zBottom:t,zTop:n,kind:"column"});return}const c=-a.dir[1],l=a.dir[0],u=r.halfWidth+r.sidewalkWidth+1.5,h=[a.closest[0]+c*u,a.closest[1]+l*u],f=[a.closest[0]-c*u,a.closest[1]-l*u],d=Math.max(t+4.5,n-1.2);Cs(o,h[0],h[1],1.2,1.2,t,n),Cs(o,f[0],f[1],1.2,1.2,t,n),UM(o,h,f,Ig,d,n),s.push({x:h[0],y:h[1],w:1.2,d:1.2,zBottom:t,zTop:n,kind:"portal",beam:{toX:f[0],toY:f[1],zBottom:d,halfThick:Ig}},{x:f[0],y:f[1],w:1.2,d:1.2,zBottom:t,zTop:n,kind:"portal"})}const _p=10,oi=.05,Ji=.12,Ti=.15,jP=6,tI=6.5,xp=16,eI=.03,_l=2,id=3.2,nI=8,iI=_l+id,ia=3,hu=new Set(["R3_4L_MED","R4_6L_MED"]);function oI(e,t){if(e.elevationMode==="viaduct")return"viaduct";if(e.elevationMode==="ramp")return"ramp";if(e.elevationMode==="custom"){const n=(e.customHeightMeters??0)-t;return n<=-2?"tunnel":n>=2?"cliff":"ground"}return"ground"}const sI=.15;function oo(e,t,n,i){return e.surface?e.surface.heightAt(t,n):e.cells&&e.chunksX?cP(e.cells,e.chunksX,t,n).z:i}function Ng(e,t){let n=0;for(const i of e??[])i.id!==t&&i.elevationMode==="viaduct"&&(n=Math.max(n,er(i.viaductHeightMeters)));return n}function BM(e,t){const n=Ng(t.get(e.from),e.id),i=Ng(t.get(e.to),e.id);return n===0&&i===0?[0,_p]:[n,i]}function kM(e,t,n,i,o=0,s=[0,_p],r){if(e.elevationMode==="viaduct")return oo(t,n[0],n[1],i)+er(e.viaductHeightMeters)+XP(r,n);if(e.elevationMode==="ramp"){const a=s[0]+(s[1]-s[0])*Math.max(0,Math.min(1,o));return oo(t,n[0],n[1],i)+a}return e.elevationMode==="custom"?e.customHeightMeters??i:oo(t,n[0],n[1],i)}function fu(e){return e.length===0||!e.some(n=>n.elevationMode==="viaduct")?!1:e.every(n=>n.elevationMode==="viaduct"||n.elevationMode==="ramp")}function rI(e,t,n,i){if(fu(e)){let o=_p;for(const s of e)s.elevationMode==="viaduct"&&(o=Math.max(o,er(s.viaductHeightMeters)));return oo(t,n[0],n[1],i)+o}return e.length>0&&e.every(o=>o.elevationMode==="custom")?e.reduce((o,s)=>o+(s.customHeightMeters??i),0)/e.length:oo(t,n[0],n[1],i)}function od(e,t){const n=t.map(i=>[i[0],i[1]]);for(let i=1;i<n.length;i++){const o=n[i][0]-n[i-1][0],s=n[i][1]-n[i-1][1],r=e[i][0]-e[i-1][0],a=e[i][1]-e[i-1][1];o*r+s*a<0&&(n[i]=n[i-1])}return n}class Ms{data=[];tri(t,n,i,o){this.data.push(t[0],o[0],t[1],n[0],o[1],n[1],i[0],o[2],i[1])}ribbon(t,n,i,o,s,r){if(t.length<2)return;const a=od(t,ii(t,n)),c=od(t,ii(t,i));for(let l=0;l<t.length-1;l++){if(r){_a(r,a[l],c[l],a[l+1],o,this.data),_a(r,c[l],c[l+1],a[l+1],o,this.data);continue}const u=s(a[l],l)+o,h=s(a[l+1],l+1)+o,f=s(c[l],l)+o,d=s(c[l+1],l+1)+o;this.tri(a[l],c[l],a[l+1],[u,f,h]),this.tri(c[l],c[l+1],a[l+1],[f,d,h])}}}function HM(e){const t=[0];for(let n=1;n<e.length;n++)t.push(t[n-1]+Math.hypot(e[n][0]-e[n-1][0],e[n][1]-e[n-1][1]));return t}function aI(e,t,n,i){const o=[Ze(e,n).point];for(let s=1;s<e.length-1;s++)t[s]>n+.05&&t[s]<i-.05&&o.push(e[s]);return o.push(Ze(e,i).point),o}function cI(e,t,n,i,o,s){const c=ii(t,n),l=HM(c),u=l[l.length-1];for(let h=0;h+.05<u;h+=6)e.ribbon(aI(c,l,h,Math.min(u,h+3)),-i,i,Ti,f=>o(f),s)}function gc(e,t,n){return(t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0])}function lI(e){let t=0;for(let n=0;n<e.length;n++){const i=e[n],o=e[(n+1)%e.length];t+=i[0]*o[1]-o[0]*i[1]}return t>=0?1:-1}function uI(e,t,n,i){const o=t[(n+t.length-1)%t.length],s=t[n],r=t[(n+1)%t.length],[a,c,l]=[e[o],e[s],e[r]];return gc(a,c,l)*i<=1e-12?!1:!t.some(u=>u!==o&&u!==s&&u!==r&&gc(a,c,e[u])*i>=-1e-9&&gc(c,l,e[u])*i>=-1e-9&&gc(l,a,e[u])*i>=-1e-9)}function hI(e){const t=e.length;if(t<3)return[];const n=lI(e),i=e.map((s,r)=>r),o=[];for(;i.length>3;){const s=i.findIndex((r,a)=>uI(e,i,a,n));if(s<0)break;o.push([i[(s+i.length-1)%i.length],i[s],i[(s+1)%i.length]]),i.splice(s,1)}return i.length===3?[...o,[i[0],i[1],i[2]]]:Array.from({length:t-2},(s,r)=>[0,r+1,r+2])}const zM=3.2,_c=.72,xc=.08,Wi=1.25,Mc=.14,Og=1.2;function xl(e){const t=Math.max(1,ga[e]);return Math.max(2,t*zM*.5+.4)}function GM(e,t){let n=1/0,i=null;for(let o=0;o<e.length-1;o++){const s=e[o],r=e[o+1],a=nM(t[0],t[1],s[0],s[1],r[0],r[1],1e-8),c=s[0]+(r[0]-s[0])*a,l=s[1]+(r[1]-s[1])*a,u=(c-t[0])**2+(l-t[1])**2;u<n&&(n=u,i={idx:o,t:a,cx:c,cy:l})}return i}function La(e,t,n){if(e.length===0)return 0;if(e.length===1)return t[0];const i=GM(e,n);return i?t[i.idx]+(t[i.idx+1]-t[i.idx])*i.t:t[0]}function Ug(e,t,n,i){if(i===void 0||n<=1e-4||t>=n)return e;const o=Math.max(0,Math.min(1,t/n)),s=o*o*(3-2*o);return Math.max(e,i*(1-s)+e*s)}function Fs(e,t,n){const i=oo(e,t[0],t[1],n);return e.surface?Math.max(i,e.surface.meshHeightAt(t[0],t[1])):i}function fI(e,t,n,i,o,s,r,a){const c=Math.hypot(e[n+1][0]-e[n][0],e[n+1][1]-e[n][1]),l=Math.max(2,Math.ceil(c/2));for(let u=1;u<l;u++){const h=u/l,f=e[n][0]+(e[n+1][0]-e[n][0])*h,d=e[n][1]+(e[n+1][1]-e[n][1])*h,p=WM(i,[f,d],e[n],e[n+1],o,s,t[n]),m=t[n]+(t[n+1]-t[n])*h;if(p<=m)continue;const g=p-m;r&&!a?t[n+1]+=Math.min(g*2,g/Math.max(.5,h)):a&&!r?t[n]+=Math.min(g*2,g/Math.max(.5,1-h)):!r&&!a&&(t[n]+=g,t[n+1]+=g)}}function dI(e,t,n,i,o,s,r){for(let a=0;a<e.length-1;a++)fI(e,t,a,n,i,o,s&&a===0,r&&a+1===e.length-1)}function WM(e,t,n,i,o,s,r){const a=i[0]-n[0],c=i[1]-n[1],l=Math.hypot(a,c);if(l<1e-6)return Fs(e,t,r);const u=-c/l,h=a/l;let f=Fs(e,t,r);for(const d of[-s,-s*.5,o*.5,o]){const p=Fs(e,[t[0]+u*d,t[1]+h*d],r);p>f&&(f=p)}return f}function pI(e,t,n,i,o,s){return WM(e,t[n],t[Math.max(0,n-1)],t[Math.min(t.length-1,n+1)],i,o,s)}function mI(e,t,n,i){const o=[],s=r=>{o.push({x:r[0],y:r[1],z:Fs(i,r,t.z)})};s([t.x,t.y]);for(const r of e.arms){const a=n.get(r.edgeId);if(!a||a.elevationMode!=="ground")continue;const c=un[a.roadProfile]*.5,l=c+Ce[a.sidewalkLeft],u=c+Ce[a.sidewalkRight],h=-Math.sin(r.angle),f=Math.cos(r.angle);s(r.mouth),s([r.mouth[0]+h*l,r.mouth[1]+f*l]),s([r.mouth[0]-h*u,r.mouth[1]-f*u])}for(const r of e.carriageway)s(r),s([(r[0]+t.x)*.5,(r[1]+t.y)*.5]);for(const r of e.sidewalkCorners)for(const a of r.outer)s(a);return o}function gI(e,t){let n=t;for(let o=t+1;o<3;o++)Math.abs(e[o][t])>Math.abs(e[n][t])&&(n=o);if(Math.abs(e[n][t])<1e-8)return!1;[e[t],e[n]]=[e[n],e[t]];const i=1/e[t][t];for(let o=t;o<4;o++)e[t][o]*=i;for(let o=0;o<3;o++){if(o===t)continue;const s=e[o][t];for(let r=t;r<4;r++)e[o][r]-=s*e[t][r]}return!0}function _I(e,t){const n=e.map((i,o)=>[...i,t[o]]);for(let i=0;i<3;i++)if(!gI(n,i))return null;return[n[0][3],n[1][3],n[2][3]]}function xI(e,t,n,i){const o=[[0,0,0],[0,0,0],[0,0,0]],s=[0,0,0];for(const f of e){const d=f.x-t,p=f.y-n;o[0][0]+=1,o[0][1]+=d,o[0][2]+=p,o[1][1]+=d*d,o[1][2]+=d*p,o[2][2]+=p*p,s[0]+=f.z,s[1]+=d*f.z,s[2]+=p*f.z}o[1][0]=o[0][1],o[2][0]=o[0][2],o[2][1]=o[1][2];const r=_I(o,s);if(!r)return()=>i;const[a,c,l]=r;let u=a,h=0;for(const f of e){const d=u+c*(f.x-t)+l*(f.y-n);f.z-d>h&&(h=f.z-d)}return u+=h,f=>u+c*(f[0]-t)+l*(f[1]-n)}function MI(e){let t=1/0,n=-1/0;for(const i of e)i.z<t&&(t=i.z),i.z>n&&(n=i.z);return{minZ:t,maxZ:n}}function vI(e){return{zAt:()=>e}}function yI(e,t,n,i){if(e.carriageway.length<3||!t||e.kind==="pedestrian_crossing"&&e.arms.length===2&&Mp(e.arms[0],e.arms[1])>=Math.PI-su)return null;const o=e.arms.map(c=>n.get(c.edgeId)).filter(c=>!!c);if(fu(o)||o.length>0&&o.every(c=>c.elevationMode==="custom"))return null;const s=mI(e,t,n,i),{minZ:r,maxZ:a}=MI(s);return a-r<=tI?vI(a):{zAt:xI(s,t.x,t.y,a)}}function SI(e,t,n,i){const o=new Map;for(const[s,r]of e.nodes){const a=yI(r,t.get(s),n,i);a!==null&&o.set(s,a)}return o}function Fg(e,t,n,i,o){if(!(e.elevationMode!=="ground"||!i.surface||!n))return o.get(t)?.zAt(n)}function EI(e,t,n,i,o,s,r,a,c){const[l,u]=t,h=hn(n.centerline)||1,f=o[o.length-1]??0,d=Math.min(xp,f*.5),p=e.elevationMode==="ramp"?BM(e,r):[0,0],m=Fg(e,e.from,i[0],s,a),g=Fg(e,e.to,i[i.length-1],s,a),_=e.elevationMode==="ground",x=e.kind==="rail"?xl(e.roadProfile):un[e.roadProfile]*.5+Ce[e.sidewalkLeft],v=e.kind==="rail"?xl(e.roadProfile):un[e.roadProfile]*.5+Ce[e.sidewalkRight],M=i.map((b,w)=>{const A=Math.min(1,(n.trimStart+o[w])/h),C=l.z+(u.z-l.z)*A;if(!_||!s.surface)return kM(e,s,b,C,A,p,c);let S=pI(s,i,w,x,v,C);return S=Ug(S,o[w],d,m),S=Ug(S,f-o[w],d,g),S});return _&&s.surface&&dI(i,M,s,x,v,m!==void 0,g!==void 0),M}function fh(e,t,n,i,o,s,r){Math.max(Math.abs(i-s),Math.abs(o-r))<eI||e.push({x0:t[0],y0:t[1],x1:n[0],y1:n[1],zBottom:Math.min(i,s),zTop:Math.max(i,s),zBottom1:Math.min(o,r),zTop1:Math.max(o,r),batterX:0,batterY:0,noRail:!0})}function VM(e,t,n,i,o,s){const r=t.meshHeightAt(n[0],n[1]),a=t.meshHeightAt(i[0],i[1]),c=o-r,l=s-a;if(c*l<0){const u=c/(c-l),h=[n[0]+(i[0]-n[0])*u,n[1]+(i[1]-n[1])*u],f=o+(s-o)*u,d=r+(a-r)*u;fh(e,n,h,o,f,r,d),fh(e,h,i,f,s,d,a);return}fh(e,n,i,o,s,r,a)}function Ml(e,t,n,i,o,s){if(n.length<2)return;const r=od(n,ii(n,o));for(let a=0;a<r.length-1;a++)VM(e,t,r[a],r[a+1],i[a]+s,i[a+1]+s)}function XM(e,t,n,i,o,s,r){const a=r.viaductDecks.length;if(YP(n,t,i,r.viaductVerts,r.viaductBarriers,r.viaductDecks),e.kind==="rail"&&r.viaductDecks[a]&&(r.viaductDecks[a].rail=!0),e.elevationMode==="viaduct"){Dg(n,i,o,s,r.viaductVerts,r.viaductPillars);return}qP(n,t,i,o,r.viaductVerts,r.viaductBarriers),Dg(n,i,o,s,r.viaductVerts,r.viaductPillars,5)}function wI(e,t,n,i,o,s,r,a,c){const[l]=t,u=e.elevationMode==="ground"?(m,g)=>o[g]:s,h=Math.max(1,ga[e.roadProfile]),f=xl(e.roadProfile);c.road.ribbon(n,-f,f,oi,u),e.elevationMode==="ground"&&r.surface&&(Ml(c.retainingWalls,r.surface,n,o,f,oi),Ml(c.retainingWalls,r.surface,n,o,-f,oi)),(e.elevationMode==="viaduct"||e.elevationMode==="ramp")&&XM(e,f,n,u,m=>oo(r,m[0],m[1],l.z),a,c);const d=Array.from({length:h},(m,g)=>(g-(h-1)*.5)*zM),p=i[i.length-1];for(let m=Og*.5;m<p;m+=Og){const g=Ze(n,m),_=-g.tangent[1],x=g.tangent[0],v=[g.point[0]-g.tangent[0]*Mc,g.point[1]-g.tangent[1]*Mc],M=[g.point[0]+g.tangent[0]*Mc,g.point[1]+g.tangent[1]*Mc],b=La(n,o,g.point)+Ji*.85;for(const w of d){const A=v[0]+_*w,C=v[1]+x*w,S=M[0]+_*w,y=M[1]+x*w,P=[A+_*Wi,C+x*Wi],I=[A-_*Wi,C-x*Wi],L=[S+_*Wi,y+x*Wi],U=[S-_*Wi,y-x*Wi];c.railSleepers.tri(P,I,L,[b,b,b]),c.railSleepers.tri(I,U,L,[b,b,b])}}for(const m of d)c.railTracks.ribbon(n,m-_c-xc,m-_c+xc,Ti,u),c.railTracks.ribbon(n,m+_c-xc,m+_c+xc,Ti,u)}function TI(e,t,n,i){if(hu.has(e.roadProfile)&&e.medianStyle!=="none"&&Math.hypot(n.x-t.x,n.y-t.y)<20&&i.push({code:"SHORT_MEDIAN_FALLBACK",edgeId:e.id,x:(t.x+n.x)*.5,y:(t.y+n.y)*.5}),e.geometryType!=="spline"||e.controlPoints.length===0)return;const o=e.controlPoints[0],s=un[e.roadProfile]*.5+3;(Math.hypot(o[0]-t.x,o[1]-t.y)<s||Math.hypot(n.x-o[0],n.y-o[1])<s)&&i.push({code:"SHARP_CURVE",edgeId:e.id,x:o[0],y:o[1]})}function AI(e,t,n,i,o,s,r,a,c){if(e.elevationMode==="viaduct"||e.elevationMode==="ramp"){XM(e,t,n,o,s,a,c);return}const l=Ce[e.sidewalkLeft],u=Ce[e.sidewalkRight];if(c.sidewalk.ribbon(n,t,t+l,Ji,o),c.sidewalk.ribbon(n,-(t+u),-t,Ji,o),e.elevationMode==="ground"&&r.surface){const h=l>0?Ji:oi,f=u>0?Ji:oi;Ml(c.retainingWalls,r.surface,n,i,t+l,h),Ml(c.retainingWalls,r.surface,n,i,-(t+u),f)}}function bI(e,t,n,i){const o=GM(e,i);return o?{z:n[o.idx]+(n[o.idx+1]-n[o.idx])*o.t,dist:t[o.idx]+(t[o.idx+1]-t[o.idx])*o.t,centerPt:[o.cx,o.cy]}:{z:n[0]??0,dist:0,centerPt:e[0]??i}}function YM(e,t,n,i,o,s,r,a){if(i<=1e-4)return e;let c=e;if(r&&t<i){const u=Math.max(0,Math.min(1,t/i)),h=1-u*u*(3-2*u);c+=h*(r.zAt(o)-r.zAt(s))}const l=n-t;if(a&&l<i){const u=Math.max(0,Math.min(1,l/i)),h=1-u*u*(3-2*u);c+=h*(a.zAt(o)-a.zAt(s))}return c}function RI(e,t,n,i,o){if(!i&&!o||e.length===0)return a=>La(e,n,a);const s=t[t.length-1]??0,r=Math.min(xp,s*.5);return a=>{const c=bI(e,t,n,a);return YM(c.z,c.dist,s,r,a,c.centerPt,i,o)}}function CI(e,t,n,i,o){if(!i&&!o||e.length===0)return(a,c)=>n[c];const s=t[t.length-1]??0,r=Math.min(xp,s*.5);return(a,c)=>YM(n[c],t[c],s,r,a,e[c],i,o)}function PI(e,t,n,i,o,s,r,a,c,l,u,h,f){if(hn(i)<.05)return;const[d,p]=t,m=hn(n.centerline)||1,g=e.elevationMode==="ramp"?BM(e,l):[0,0],_=(S,y)=>{const P=Math.min(1,(n.trimStart+o[y])/m);return kM(e,r,S,d.z+(p.z-d.z)*P,P,g,f)},x=e.elevationMode==="ground"&&r.surface?h.get(e.from):void 0,v=e.elevationMode==="ground"&&r.surface?h.get(e.to):void 0,M=e.elevationMode==="ground"?CI(i,o,s,x,v):_,b=S=>La(i,s,S);if(e.kind==="rail"){wI(e,t,i,o,s,_,r,u,a);return}const w=un[e.roadProfile]*.5;a.road.ribbon(i,-w,w,oi,M),AI(e,w,i,s,M,S=>oo(r,S[0],S[1],d.z),r,u,a);const A=gM(e.roadProfile);a.lines.ribbon(i,A-.09,A+.09,Ti,M),a.lines.ribbon(i,-A-.09,-A+.09,Ti,M),hu.has(e.roadProfile)&&(a.lines.ribbon(i,.45,.65,Ti,M),a.lines.ribbon(i,-.65,-.45,Ti,M));const C=o[o.length-1];II(e,i,C,c,b,void 0,a)}function dh(e,t,n,i,o,s,r){for(const a of t)e.lines.ribbon(a,i-o,i+o,Ti,s,r);n&&cI(e.lines,n,i,o,s,r)}function II(e,t,n,i,o,s,r){if(e.roadProfile==="R1_1L"||n-i[0]-i[1]<1)return;const a=f3(e.roadProfile),c=LI(t,n,i),l=i[0]>0?i[0]+ia:0,u=i[1]>0?i[1]+ia:0,h=n-l-u>=1?Qs(t,l,u):null;if(!hu.has(e.roadProfile))if(a.length===1){const f=Qs(t,i[0],i[1]);r.lines.ribbon(f,-.1,.1,Ti,o,s)}else dh(r,c,h,0,.1,o,s);for(const f of a)dh(r,c,h,f,.08,o,s),dh(r,c,h,-f,.08,o,s)}function LI(e,t,n){const i=[];if(n[0]>0){const o=Math.min(t-n[1],n[0]+ia);o-n[0]>=.5&&i.push(Qs(e,n[0],t-o))}if(n[1]>0){const o=Math.max(n[0]+ia,t-n[1]-ia);t-n[1]-o>=.5&&i.push(Qs(e,o,n[1]))}return i}function Bg(e,t,n,i){return{hasStopLine:n>0,stopLineFromMouth:n,crosswalkFromMouth:_l,signalized:e?CM(t,e,i):!1,isJunction:e?.kind==="junction"}}function DI(e,t,n,i,o){if(e.kind==="rail"||e.elevationMode!=="ground")return;const s=hn(t);if(s<1)return;const r=[Ce[e.sidewalkLeft],Ce[e.sidewalkRight]],a=J3({edgeId:e.id,profile:e.roadProfile,length:s,onewayDirection:e.onewayDirection,medianStyle:e.medianStyle,ground:!0,sidewalkWidths:r,ends:i}),c=RM(e.id,e.roadProfile,s,!0,e.onewayDirection,r,t);if(c.length>0){a.shapes=a.shapes.filter(l=>!RP(l,c));for(const l of c)a.shapes.push(AP(l)),a.strips.push(...CP(l))}nP(a,t,l=>La(t,n,l),void 0,o)}function kg(e,t,n){return!e||t.override==="no_crosswalk"||fu(n.get(t.id)??[])?0:e.kind==="junction"||e.kind==="pedestrian_crossing"?iI:0}function NI(e,t,n,i){if(i&&e.length>=3){const o=t(i)+oi;for(let s=0;s<e.length;s++){const r=e[s],a=e[(s+1)%e.length];n.tri(i,r,a,[o,t(r)+oi,t(a)+oi])}return}for(const[o,s,r]of hI(e)){const a=[e[o],e[s],e[r]].map(c=>t(c)+oi);n.tri(e[o],e[s],e[r],a)}}function OI(e,t,n,i=!1,o){if(NI(e.carriageway,t,n.road,o),i){for(const s of e.sidewalkCorners)ZP(s.inner,t,n.viaductVerts,n.viaductBarriers);return}for(const s of e.sidewalkCorners)for(let r=0;r<s.inner.length-1;r++){const[a,c,l,u]=[s.inner[r],s.inner[r+1],s.outer[r],s.outer[r+1]],[h,f,d,p]=[a,c,l,u].map(m=>t(m)+Ji);n.sidewalk.tri(a,l,c,[h,d,f]),n.sidewalk.tri(l,u,c,[d,p,f])}}function Mp(e,t){const n=Math.abs(e.angle-t.angle)%(Math.PI*2);return n>Math.PI?Math.PI*2-n:n}function $M(e,t){const n=Ze(e.outward,t);return{p:n.point,angle:Math.atan2(n.tangent[1],n.tangent[0]),n:[-n.tangent[1],n.tangent[0]]}}function Hg(e,t,n,i,o){const s=$M(e,t);if(i?.roadProfile==="R1_1L")return(i.onewayDirection==="backward"?i.to:i.from)===n?null:{kind:"stop_line",x:s.p[0],y:s.p[1],z:o(s.p),angle:s.angle,width:e.halfWidth*1.5};const r=e.halfWidth*.48,a=[s.p[0]+s.n[0]*r,s.p[1]+s.n[1]*r];return{kind:"stop_line",x:a[0],y:a[1],z:o(a),angle:s.angle,width:e.halfWidth*.85}}function zg(e,t,n){const i=t.get(e);return i?i.surfaceAt??(o=>La(i.pts,i.centerZs,o)):n}function UI(e,t,n,i,o){const s=e.arms[0],r=Math.cos(s.angle),a=Math.sin(s.angle),c=(o[0]-t.x)*r+(o[1]-t.y)*a,l=t.x+r*c,u=t.y+a*c,h=-a,f=r,d=Math.max(s.halfWidth+Math.max(s.sidewalkPlus,s.sidewalkMinus),...n.map(m=>un[m.roadProfile]*.5+Math.max(Ce[m.sidewalkLeft],Ce[m.sidewalkRight])));let p=Fs(i,[l,u],t.z);for(const m of[-d,-d*.5,d*.5,d])p=Math.max(p,Fs(i,[l+h*m,u+f*m],t.z));return p}function FI(e,t,n,i,o,s){if(e.kind==="dead_end"||e.kind==="waypoint"||e.kind==="none"||t.override==="no_crosswalk"||t.override==="none")return[];const r=e.arms.filter(c=>hn(n.get(c.edgeId)?.base??[])>=nI);if(e.kind==="pedestrian_crossing"&&Mp(e.arms[0],e.arms[1])>=Math.PI-su){if(r.length<e.arms.length)return[];const c=Math.max(...e.arms.map(d=>d.halfWidth)),l=[t.x,t.y],u=o(l),h=[];for(const d of e.arms){const p=zg(d.edgeId,s,o),m=Hg(d,id,t.id,i.get(d.edgeId),p);m&&h.push({decal:m,surfaceAt:p})}const f=d=>Math.max(o(d),u);return[{decal:{kind:"crosswalk",x:t.x,y:t.y,z:u,angle:e.arms[0].angle,width:c*1.9},surfaceAt:f},...h]}return r.flatMap(c=>{const l=zg(c.edgeId,s,o),u=$M(c,c.trim+_l),h=[{decal:{kind:"crosswalk",x:u.p[0],y:u.p[1],z:l(u.p),angle:u.angle,width:c.halfWidth*1.9},surfaceAt:l}],f=Hg(c,c.trim+_l+id,t.id,i.get(c.edgeId),l);return f&&h.push({decal:f,surfaceAt:l}),h})}function BI(e,t,n,i){for(const o of e.sidewalkCorners)for(let s=0;s<o.outer.length-1;s++){const r=o.outer[s],a=o.outer[s+1];VM(i.retainingWalls,t,r,a,n.zAt(r)+Ji,n.zAt(a)+Ji)}}function kI(e,t,n,i){const o=e.arms[0]?.angle??0,s=e.arms.reduce((a,c)=>Math.max(a,Math.hypot(c.mouth[0]-t.x,c.mouth[1]-t.y)),8),r=Math.max(6,s*1.35);i.unshift({kind:"scramble_crosswalk",x:t.x,y:t.y,z:n,angle:o+Math.PI/4,width:r},{kind:"scramble_crosswalk",x:t.x,y:t.y,z:n,angle:o-Math.PI/4,width:r})}function HI(e,t,n,i,o,s){return!s&&o!==void 0?o.zAt:!s&&e.kind==="pedestrian_crossing"&&e.arms.length===2&&Mp(e.arms[0],e.arms[1])>=Math.PI-su&&!!i.surface?a=>UI(e,t,n,i,a):a=>rI(n,i,a,t.z)}function zI(e,t,n,i,o,s,r,a,c){const l=a?[]:FI(e,t,n,i,o,s),u=l.map(h=>h.decal);if(t.override==="scramble"&&!r){const h=u.length;kI(e,t,o([t.x,t.y]),u);for(let f=0;f<u.length-h;f++)l.unshift({decal:u[f],surfaceAt:o})}for(const h of l)c3([h.decal],c,void 0,h.surfaceAt);return u}function GI(e,t,n,i,o,s,r,a){const c=e.arms.map(m=>n.get(m.edgeId)).filter(m=>!!m);if(c.length>0&&c.every(m=>m.kind==="rail"))return{core:null,decals:[]};const l=s.get(t.id),u=fu(c),h=u||c.length>0&&c.every(m=>m.elevationMode==="custom"),f=HI(e,t,c,o,l,h);let d=null;if(e.carriageway.length>=3){d={nodeId:t.id,polygon:e.carriageway};const m=!h&&l===void 0?[t.x,t.y]:void 0;OI(e,f,a,u,m),!h&&o.surface&&l!==void 0&&BI(e,o.surface,l,a)}const p=zI(e,t,i,n,f,r,h,u,a.decals.data);return{core:d,decals:p}}function WI(e,t,n,i,o){if(!(!i||i.length===0||!o))return ll({cells:i,chunksX:o,corridors:hM(e,t,n)})}function VI(e){const t=new Map;for(const n of e){const i=t.get(n.from)??[];i.push(n),t.set(n.from,i);const o=t.get(n.to)??[];o.push(n),t.set(n.to,o)}return t}function XI(e,t){const n=[];for(const[i,o]of e.edges){const s=t.get(i);!s||s.kind!=="road"||s.elevationMode!=="ground"||n.push({pts:o.centerline,halfWidth:un[s.roadProfile]*.5,hasMedian:hu.has(s.roadProfile),sidewalkWidth:Math.max(Ce[s.sidewalkLeft],Ce[s.sidewalkRight])})}return n}function YI(e,t,n,i,o,s,r){const a=e.elevationMode==="ground"&&!!i.surface,c=mC(n.base,jP),l=HM(c),u=EI(e,t,n,c,l,i,o,s,r),h=a?s.get(e.from):void 0,f=a?s.get(e.to):void 0,d=e.elevationMode==="ground"?RI(c,l,u,h,f):void 0;return{pts:c,cum:l,centerZs:u,surfaceAt:d}}function KM(e,t,n,i,o){const s=new Map(e.map(v=>[v.id,v])),r=new Map(t.map(v=>[v.id,v])),a=au(e,t),c={cells:n,chunksX:i,surface:o??WI(e,t,a,n,i)},l=[...a.warnings,...KI(c.surface,e,t)],u={road:new Ms,sidewalk:new Ms,lines:new Ms,decals:new Ms,markings:{white:[],tintVertices:[],tintColors:[],planterVertices:[],planterColors:[]},railSleepers:new Ms,railTracks:new Ms,viaductVerts:[],viaductBarriers:[],viaductPillars:[],viaductDecks:[],retainingWalls:[]},h=VI(t),f=XI(a,r),d=VP(e,t),p=SI(a,s,r,c),m=new Map,g=[],_=[];for(const[v,M]of a.edges){const b=r.get(v),w=b&&s.get(b.from),A=b&&s.get(b.to);if(!b||!w||!A)continue;TI(b,w,A,l);const C=[kg(a.nodes.get(b.from),w,h),kg(a.nodes.get(b.to),A,h)],S=YI(b,[w,A],M,c,h,p,d.get(v)),{pts:y,cum:P,centerZs:I,surfaceAt:L}=S;m.set(v,{pts:y,centerZs:I,surfaceAt:L}),PI(b,[w,A],M,y,P,I,c,u,C,h,f,p,d.get(v));const U=[Bg(a.nodes.get(b.from),w,C[0],r),Bg(a.nodes.get(b.to),A,C[1],r)];DI(b,y,I,U,u.markings)}for(const[v,M]of a.nodes){const b=s.get(v);if(!b)continue;const w=GI(M,b,r,a.edges,c,p,m,u);w.core&&_.push(w.core),g.push(...w.decals)}const x=$I(u.viaductPillars);return{layer1RoadVertices:new Float32Array(u.road.data),layer1SidewalkVertices:new Float32Array(u.sidewalk.data),layer2LineVertices:new Float32Array(u.lines.data),layer3DecalVertices:new Float32Array(u.decals.data),layer3MarkingVertices:new Float32Array(u.markings.white),layer3TintVertices:new Float32Array(u.markings.tintVertices),layer3TintColors:new Float32Array(u.markings.tintColors),medianPlanterVertices:new Float32Array(u.markings.planterVertices),medianPlanterColors:new Float32Array(u.markings.planterColors),railSleeperVertices:new Float32Array(u.railSleepers.data),railTrackVertices:new Float32Array(u.railTracks.data),viaductPillarCapVertices:new Float32Array(x),viaductStructureVertices:new Float32Array(u.viaductVerts),viaductBarriers:u.viaductBarriers,viaductPillars:u.viaductPillars,viaductDecks:u.viaductDecks,layer3DecalPlacements:g,intersectionCores:_,junctions:[...a.nodes.values()].map(v=>({nodeId:v.nodeId,kind:v.kind,arms:v.arms.map(M=>({edgeId:M.edgeId,trim:M.trim,angle:M.angle,bent:M.bent}))})),retainingWalls:u.retainingWalls,warnings:l}}function $I(e){const t=[];for(const n of e){const i=Math.min(n.zTop-.15,n.zBottom+1.85),o=n.x-n.w*.5,s=n.x+n.w*.5,r=n.y-n.d*.5,a=n.y+n.d*.5;t.push(o,i,r,s,i,r,s,i,a),t.push(o,i,r,s,i,a,o,i,a)}return t}function f7(e){return e==="CLIFF_RAMP"?"info":"warning"}function KI(e,t,n){if(!e)return[];const i=new Set([...t.map(s=>s.id),...n.map(s=>s.id)]),o=[];for(const s of e.cliffRamps)s.sourceIds.some(r=>i.has(r))&&(o.push({code:"CLIFF_RAMP",x:s.x,y:s.y}),s.grade>sI&&o.push({code:"STEEP_CLIFF_RAMP",x:s.x,y:s.y}));return o}const qI=1,ZI=2,JI=4,QI=8;function jI(e,t,n,i){return(e?qI:0)|(t?ZI:0)|(n?JI:0)|(i?QI:0)}const tL={3:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:-1},12:{x0:-1,y0:0,x1:1,y1:0,nx:0,ny:1},5:{x0:0,y0:-1,x1:0,y1:1,nx:-1,ny:0},10:{x0:0,y0:-1,x1:0,y1:1,nx:1,ny:0}},eL={1:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1}],14:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:1}],2:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1}],13:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:1}],4:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],11:[{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:1}],8:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}],7:[{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:1}],6:[{ox:1,oy:-1,a0:Math.PI/2,a1:Math.PI,sign:-1},{ox:-1,oy:1,a0:-Math.PI/2,a1:0,sign:-1}],9:[{ox:-1,oy:-1,a0:0,a1:Math.PI/2,sign:-1},{ox:1,oy:1,a0:Math.PI,a1:Math.PI*3/2,sign:-1}]},ph=6;function nL(e){const t=e&15,n=tL[t];if(n)return[{...n}];const i=[];for(const o of eL[t]??[])for(let s=0;s<ph;s++){const r=o.a0+(o.a1-o.a0)*s/ph,a=o.a0+(o.a1-o.a0)*(s+1)/ph,c=(r+a)*.5;i.push({x0:o.ox+Math.cos(r),y0:o.oy+Math.sin(r),x1:o.ox+Math.cos(a),y1:o.oy+Math.sin(a),nx:Math.cos(c)*o.sign,ny:Math.sin(c)*o.sign})}return i}const iL=22,oL=16,Gg=2.5,sL=4.6,rL=5.5,aL=5.5,cL=5,Wg=.6,lL=1.6,Vg=.55,uL=.65;function qM(e,t,n){const i=n.x1-n.x0,o=n.y1-n.y0,s=i*i+o*o,r=s>1e-8?Math.max(0,Math.min(1,((e-n.x0)*i+(t-n.y0)*o)/s)):0,a=n.x0+i*r,c=n.y0+o*r;return{x:a,y:c,dist:Math.hypot(e-a,t-c)}}function hL(e,t){const n=e.w*.5,i=e.d*.5,o=[[e.x,e.y],[e.x-n,e.y-i],[e.x+n,e.y-i],[e.x+n,e.y+i],[e.x-n,e.y+i]];let s=Number.POSITIVE_INFINITY;for(const[r,a]of o){const c=qM(r,a,t).dist;c<s&&(s=c)}return s}function fL(e,t,n){const{localW:i,localD:o}=vp(e,t,n);return i>=rL&&o>=aL}function Xg(e,t,n=0){return Math.abs(e.x-t.x)<(e.w+t.w)*.5+n&&Math.abs(e.y-t.y)<(e.d+t.d)*.5+n}function dL(e,t){return Math.abs(e)>=Math.abs(t)?e>=0?0:Math.PI:t>=0?Math.PI*.5:-Math.PI*.5}function pL(e,t){let n=Number.POSITIVE_INFINITY,i=0,o=0;for(const r of t){const a=r.clearanceHalf;if(a===void 0)continue;const c=hL(e,r);if(c<Math.max(0,a-1.5))return null;const l=c-a;if(l<n){n=l;const u=qM(e.x,e.y,r);i=u.x-e.x,o=u.y-e.y}}if(n>cL||Math.hypot(i,o)<1e-4)return null;const s=dL(i,o);return fL(e.w,e.d,s)?s:null}function mL(e){let t=e.baseZ;for(const n of e.layers){const i=n.zBottom+n.height;i>t&&(t=i)}return Math.max(0,t-e.baseZ)}function gL(e){return e.kind==="station_complex"||e.footprintShape&&e.footprintShape!=="box"||e.footprintPolygon&&e.footprintPolygon.length>0?!1:mL(e)<iL}function _L(e,t){return gL(e)?Math.abs(Math.floor(t))%oL===0:!1}function vp(e,t,n){return Math.abs(Math.cos(n))>.7?{localW:t,localD:e}:{localW:e,localD:t}}function xL(e,t,n,i,o){const s=Math.cos(n),r=Math.sin(n),a=r,c=-s;return[e+a*i+s*o,t+c*i+r*o]}function ML(e,t,n){const i=Math.max(Gg,e-Wg*2),o=Math.max(1,Math.floor(i/Gg)),s=i/o,r=Math.min(sL,Math.max(3.2,t-lL)),a=-t*.5+Wg+r*.5,c=[];let l=1;for(let u=0;u<o;u++){const h=-i*.5+(u+.5)*s,f=(n>>u%16&1)===1;c.push({localX:h,localY:a,width:s,depth:r,index:l++,flapRaised:f})}return c}function vL(e){const{localW:t,localD:n}=vp(e.w,e.d,e.facingRad),i=ML(t,n,e.hash),o=(e.hash&2)===0?-1:1,s={localX:o*(t*.5-Vg),localY:n*.5-Vg},r={localX:o*(t*.5-uL),localY:n*.5-Math.min(2.1,n*.3)},a=[{localX:-o*(t*.5-.5),localY:-n*.5+.5}];return t>=12&&a.push({localX:o*(t*.5-.5),localY:-n*.5+.5}),{cx:e.cx,cy:e.cy,bx:e.bx,by:e.by,x:e.x,y:e.y,w:e.w,d:e.d,baseZ:e.baseZ,facingRad:e.facingRad,stalls:i,signPos:s,payMachinePos:r,lightPositions:a,isVacant:(e.hash&4)===0,variantHash:Math.abs(Math.floor(e.hash))}}const yL=.65,Yg=2.4,SL=3.4,$g=6.5,EL=9.5,wL=1.5,TL=[1,.35],oa=.38;function wo(e,t,n){return nu(e,t,n)}function AL(e,t){const n=Math.round(e.cx),i=Math.round(e.cy);if(wo(n,i,e.seed+101)>=yL)return;const o=Math.max(0,e.size/2-wL),s=wo(n,i,e.seed+103)*2-1,r=wo(n,i,e.seed+107)*2-1,a=TL.find(h=>e.isClear(e.cx+s*o*h,e.cy+r*o*h));if(a===void 0)return;const c=e.cx+s*o*a,l=e.cy+r*o*a,u=wo(n,i,e.seed+109);t.push({x:c,y:l,z:e.groundAt(c,l),canopyRadius:Yg+(SL-Yg)*u,height:$g+(EL-$g)*(.5*u+.5*wo(n,i,e.seed+113)),rotationRad:wo(n,i,e.seed+127)*Math.PI*2,tint:wo(n,i,e.seed+131)})}function bL(e){const t=(e-.35)/.7;return Math.sqrt(Math.max(.08,1-t*t))}const RL=1.5,vl=.12,ZM=.02;function JM(e){return Array.from({length:e.spec.chunksY*Xe},()=>Array(e.spec.chunksX*Xe).fill("plaza"))}function*QM(e,t,n,i,o){for(let s=0;s<e.spec.chunksY;s++)for(let r=0;r<e.spec.chunksX;r++)o&&!o.has(`${r},${s}`)||(YD(e,t,n,r,s,i),yield)}const CL={office:[{value:"office_building",weight:62},{value:"commercial_building",weight:23},{value:"plaza_pavement",weight:8},{value:"park_greenery",weight:7}],commercial:[{value:"commercial_building",weight:58},{value:"office_building",weight:18},{value:"mansion_building",weight:10},{value:"plaza_pavement",weight:7},{value:"park_greenery",weight:7}],residential:[{value:"detached_house",weight:50},{value:"apartment_building",weight:25},{value:"mansion_building",weight:15},{value:"park_greenery",weight:10}],industrial:[{value:"warehouse",weight:70},{value:"office_building",weight:20},{value:"park_greenery",weight:10}],park:[{value:"park_greenery",weight:100}],plaza:[{value:"plaza_pavement",weight:100}],station:[{value:"station_complex",weight:100}]},PL={office_building:[{value:"flat_parapet",weight:75},{value:"stepped_crown",weight:25}],commercial_building:[{value:"flat_parapet",weight:85},{value:"shed",weight:15}],apartment_building:[{value:"gable",weight:50},{value:"hip",weight:30},{value:"shed",weight:20}],mansion_building:[{value:"flat_parapet",weight:85},{value:"stepped_crown",weight:15}],warehouse:[{value:"gable",weight:55},{value:"shed",weight:45}],detached_house:[{value:"gable",weight:45},{value:"hip",weight:35},{value:"shed",weight:20}],station_complex:[{value:"flat_parapet",weight:65},{value:"stepped_crown",weight:35}]},IL={office_building:[15132907,13949150,12633806,11055290,14343392],commercial_building:[15790579,15001321,14475493,15198183,14212580],apartment_building:[15197404,14473165,13617856,13948120],mansion_building:[15131354,14077892,13024688,14473942,12497572,13814466],warehouse:[10265519,9741240,6583435,11051678],detached_house:[16710083,16639626,15197668,14415103,16698835],station_complex:[14870768,13358561,13949150,15131354]},LL={flat_parapet:[6583435,4674921],stepped_crown:[4674921,3359061],gable:[10105874,3621201,1981066,1332013],hip:[8138002,3359061,4153874],shed:[4674921,5722958,1982639]},DL={gable:2.4,hip:2.4,shed:1.8,stepped_crown:2.2,flat_parapet:.4};function yl(e,t,n,i){let o=e*374761393+t*668265263+n*1442695041+i*2147483647|0;return o=(o^o>>13)*1274126177|0,(o^o>>16)>>>0}function jM(e,t){const n=e.reduce((o,s)=>o+s.weight,0);let i=t%n;for(const o of e){if(i<o.weight)return o.value;i-=o.weight}return e[0].value}function Kg(e){const t=(e??"").toLowerCase();return t.includes("station")?"station":t.includes("plaza")||t.includes("square")?"plaza":t.includes("park")||t.includes("green")?"park":t.includes("water")||t.includes("river")?"water":t.includes("res")||t.includes("house")||t.includes("suburb")?"residential":t.includes("ind")||t.includes("ware")||t.includes("factory")?"industrial":t.includes("com")||t.includes("shop")||t.includes("retail")?"commercial":t.includes("off")||t.includes("down")||t.includes("cbd")?"office":"commercial"}function NL(e,t,n,i,o,s,r){const a=Xe,c=t*a+i,l=n*a+o,u=dM(e.zoningAreas,s,r),h=Math.max(.4,u?.heightMultiplier??1),f=u?.id??"",d=e.tileRoles?.[`${c},${l}`];return d!==void 0?{role:Kg(d),zoneId:f,heightMultiplier:h}:u?{role:Kg(u.archetype),zoneId:f,heightMultiplier:h}:e.tileRoles!==void 0?{role:"plaza",zoneId:f,heightMultiplier:h}:{role:"commercial",zoneId:f,heightMultiplier:h}}function tv(e,t,n,i,o){if(!e)return{minZ:0,maxZ:0,centerZ:0};const s=i*.5,r=o*.5,a=[[t,n],[t-s,n-r],[t+s,n-r],[t-s,n+r],[t+s,n+r]];let c=1/0,l=-1/0;for(const[u,h]of a){const f=e.meshHeightAt(u,h);f<c&&(c=f),f>l&&(l=f)}return{minZ:c,maxZ:l,centerZ:e.meshHeightAt(t,n)}}function OL(e){return e==="detached_house"||e==="apartment_building"?"ground_house":e==="office_building"?"ground_lobby":"ground_shop"}const UL=60,qg=3.2,Zg=1.2,FL=5,BL=4;function kL(e,t){return e==="office_building"?(t>>3)%3===0?"mid_office_ribbon":"mid_office":e==="commercial_building"?(t>>3)%2===0?"mid_commercial_glass":"mid_office":e==="station_complex"?"mid_office":e==="mansion_building"||e==="apartment_building"?"mid_apartment":e==="warehouse"?"mid_warehouse":"mid_house"}function HL(e,t,n){const i=Math.max(.5,Math.min(2.5,t)),o=kL(e,n);if(e==="office_building"){const s=Math.floor(n/7)%FL===0?BL:0;return{floors:Math.max(2,Math.round((3+n%7)*i))+s,moduleId:o}}return e==="commercial_building"||e==="station_complex"||e==="mansion_building"?{floors:Math.max(2,Math.round((2+n%4)*i)),moduleId:o}:e==="apartment_building"||e==="warehouse"?{floors:1,moduleId:o}:{floors:n%2===0?1:0,moduleId:o}}function yp(e,t,n,i,o,s){const r=[],c=e==="detached_house"||e==="apartment_building"||e==="mansion_building"?"base_stone":"base_concrete",l=Math.min(n-2,i-1.2);r.push({role:"base",moduleId:c,zBottom:l,height:i-l,repeatY:1,insetMeters:0});const u=e==="detached_house"||e==="apartment_building"?3.2:4;let h=i;if(r.push({role:"ground",moduleId:OL(e),zBottom:h,height:u,repeatY:1,insetMeters:0}),h+=u,e==="office_building"||e==="commercial_building"||e==="station_complex"){const _=s%3===0?2:1,x=_*3.4;r.push({role:"lower",moduleId:"lower_sign",zBottom:h,height:x,repeatY:_,insetMeters:.12}),h+=x}const f=HL(e,o,s),d=t==="flat_parapet"||t==="stepped_crown"?Zg:0,p=Math.floor((UL-(h-i)-d+1e-6)/qg),m=Math.min(f.floors,Math.max(0,p)),g=m*qg;return r.push({role:"mid",moduleId:f.moduleId,zBottom:h,height:g,repeatY:m,insetMeters:e==="office_building"?.2:.1}),h+=g,(t==="flat_parapet"||t==="stepped_crown")&&r.push({role:"crown",moduleId:"crown_parapet",zBottom:h,height:Zg,repeatY:1,insetMeters:t==="stepped_crown"?.65:.15}),r}function ev(e,t,n,i,o,s,r,a,c,l){const u=e.edges.length>0;for(let h=0;h<c;h++){const f=yl(h,Math.round(o),Math.round(s),l+11),d=yl(h,Math.round(s),Math.round(o),l+29),p=o+(f%1e3/1e3-.5)*(r-.8),m=s+(d%1e3/1e3-.5)*(a-.8);if(u){const g=pp(e,t,p,m);if(g.blocked||g.minRoadDist<g.minClearance+.9)continue}n.push({x:p,y:m,z:i?i.meshHeightAt(p,m):0,rotationRad:f%360*Math.PI/180,scale:.8+d%81/100,scaleY:.4+(f>>8)%200/100})}}function zL(e,t,n,i,o,s,r){const a=Xe;if(t+s>a||n+r>a)return!1;for(let c=0;c<r;c++){const l=(n+c)*a+t;for(let u=0;u<s;u++){const h=l+u;if(e.blocked[h]||e.occupied[h]||e.roles[h]!==i||e.zoneIds[h]!==o)return!1}}return!0}function GL(e,t){return e==="office"?t%4===0?[[3,3],[3,2],[2,3],[2,2],[3,1],[1,3],[2,1],[1,2]]:t%2===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:[[2,2],[2,1],[1,2]]:t%3===0?[[3,2],[2,3],[2,2],[2,1],[1,2]]:t%2===0?[[2,2],[2,1],[1,2]]:[[2,1],[1,2]]}function WL(e,t,n,i,o){if(i!=="office"&&i!=="commercial"&&i!=="industrial"&&i!=="station")return[1,1];const s=e.zoneIds[n*Xe+t];for(const[r,a]of GL(i,o))if(zL(e,t,n,i,s,r,a))return[r,a];return[1,1]}const VL=["tetromino_l","tetromino_l","tetromino_t","tetromino_t","tetromino_z","rounded_barrel","rounded_barrel","box","box","box"],XL=["rounded_barrel","rounded_barrel","box","box","box","box","box","box","box","box"];function YL(e,t,n){if(e!=="office_building"&&e!=="commercial_building")return"box";const[i,o]=t,s=(n>>6)%10;return i>=2&&o>=2?VL[s]:XL[s]}function Sp(e,t,n,i){const o=n*.5,s=i*.5,r=Math.min(o,s)*.45;return[[e-o+r,t+s],[e+o-r,t+s],[e+o,t+s-r],[e+o,t-s+r],[e+o-r,t-s],[e-o+r,t-s],[e-o,t-s+r],[e-o,t+s-r]]}function $L(e,t,n,i,o){const s=n*.25,r=i*.25;return o==="tetromino_l"?[{x:e-s,y:t,w:n*.5,d:i},{x:e+s,y:t+r,w:n*.5,d:i*.5}]:o==="tetromino_t"?[{x:e,y:t-r,w:n,d:i*.5},{x:e,y:t+r,w:n*.5,d:i*.5}]:o==="tetromino_z"?[{x:e-s,y:t-r,w:n*.5,d:i*.5},{x:e+s,y:t+r,w:n*.5,d:i*.5},{x:e,y:t,w:n*.5,d:i*.5}]:[{x:e,y:t,w:n,d:i}]}function KL(e,t,n,i,o,s,r,a,c,l,u,h){if(l==="detached_house"){const f=i+((u>>8)%3-1)*.6,d=o+((u>>10)%3-1)*.6;return h&&ev(e,t,h,n,i,o,de*.94,de*.94,8+u%7,e.spec.seed+s*13+r*37),{x:f,y:d,w:5.4+u%15*.1,d:5.4+(u>>4)%15*.1}}return l==="apartment_building"?{x:i,y:o,w:8,d:5.8}:{x:i,y:o,w:Math.max(4,a*de-2),d:Math.max(4,c*de-2)}}function qL(e,t,n){for(const[i,o]of e)if(n-dr(i,o,t).dist>.05)return!0;return!1}function ZL(e,t,n,i){let o=e.map(([r,a])=>[r,a]),s=!1;for(const r of i){const a=r.clearanceHalf;if(a===void 0||!qL(o,r,a))continue;const c=dr(t,n,r);if(c.dist<1e-4)return"remove";const l=(c.x-t)/c.dist,u=(c.y-n)/c.dist,h=cv(o,c.x,c.y,l,u,-a);if(s=!0,h.length<3)return"remove";o=h}return{poly:o,clipped:s}}function JL(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(const[s,r]of e)t=Math.min(t,s),n=Math.max(n,s),i=Math.min(i,r),o=Math.max(o,r);return{x:(t+n)*.5,y:(i+o)*.5,w:n-t,d:o-i}}function QL(e,t,n,i,o,s,r){const a=n*.5,c=i*.5,l=[[e-a,t+c],[e+a,t+c],[e+a,t-c],[e-a,t-c]],u=s==="box"&&o!=="detached_house"?ID(e,t,n,i,r):void 0,h=ZL(u??l,e,t,r);if(h==="remove")return null;if(!h.clipped)return{x:e,y:t,w:n,d:i,footprintShape:s,footprintPolygon:u};const f=uv(h.poly),d=Math.max(1e-4,n*i),p=lv(f),m=JL(f);return p<Math.max(24,d*.35)||m.w<4||m.d<4?null:{x:m.x,y:m.y,w:m.w,d:m.d,footprintShape:"box",footprintPolygon:f}}function jL(e,t,n,i,o,s,r,a,c,l,u,h,f,d){const[p,m]=a,g=i*fe+(s+p*.5)*de,_=o*fe+(r+m*.5)*de,x=KL(e,t,n,g,_,s,r,p,m,c,h,d),v=sd(x.x,x.y,x.w,x.d,f),M=YL(c,a,h),b=QL(v.x,v.y,v.w,v.d,c,M,f);if(!b)return null;const{x:w,y:A,w:C,d:S,footprintShape:y,footprintPolygon:P}=b,{minZ:I,centerZ:L}=tv(n,w,A,C,S),U=y==="box"&&!P?jM(PL[c],h>>3):"flat_parapet",V=IL[c],H=LL[U],X=yp(c,U,I,L,l,h).filter(ot=>ot.height>.05),k=$L(w,A,C,S,y),tt=hD(w,A,C,S,u,c,X,h,f,P,y.startsWith("tetromino_")?k:void 0);return{kind:c,footprintShape:y,cx:i,cy:o,bx:s,by:r,x:w,y:A,w:C,d:S,baseZ:L,facingRad:u,colorHex:V[h%V.length],roofShape:U,roofHeight:DL[U],roofColorHex:H[(h>>5)%H.length],layers:X,collisionParts:k,...P?{footprintPolygon:P}:{},...tt?{projectingSigns:tt}:{}}}const Jg=[15680580,3900150,16096779,1096065,14870768,15485081];function tD(e,t){const n=t.clearanceHalf;if(n===void 0)return;const i=dr(e.x,e.y,t);if(i.dist<=1e-4||i.dist>=n+Math.max(e.w,e.d)*.5)return;const o=(e.x-i.x)/i.dist,s=(e.y-i.y)/i.dist,r=Math.abs(o)>=Math.abs(s),a=r?e.w:e.d,c=Math.abs(r?e.x-i.x:e.y-i.y)-a*.5,l=Math.min(n-c,a-4);l<=.01||(r?(e.w-=l,e.x+=Math.sign(o)*l*.5):(e.d-=l,e.y+=Math.sign(s)*l*.5))}function sd(e,t,n,i,o){const s={x:e,y:t,w:n,d:i};for(const r of o)r.clearanceHalf!==void 0&&tD(s,r);return s}function eD(e,t,n,i){for(const o of i)if(dr(e,t,o).dist<=n)return!0;return!1}const du=1,Ep=.18;function nD(e,t,n,i,o){const s=(o>>9)%5===0?1:2+(o>>10)%2,r=1.35,a=.25,c=[];for(let l=0;l<s;l++)c.push({x:e,y:t,zBottom:n+l*(r+a),height:r,width:du,depth:.28,angleRad:i,colorHex:Jg[(o>>4+l*3)%Jg.length]});return c}function nv(e,t,n){let i=1/0;for(const o of n){const s=dr(e,t,o).dist;s<i&&(i=s)}return i}function iD(e,t){if(t<=.001)return e.map(([r,a])=>[r,a]);let n=0,i=0;for(const[r,a]of e)n+=r,i+=a;n/=e.length,i/=e.length;let o=.5;for(const[r,a]of e)o=Math.max(o,Math.hypot(r-n,a-i));const s=Math.max(.25,1-t/o);return e.map(([r,a])=>[n+(r-n)*s,i+(a-i)*s])}function oD(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t}function sD(e,t,n){const i=t[0]-e[0],o=t[1]-e[1],s=Math.hypot(i,o);return s<1e-6?[1,0]:n?[o/s,-i/s]:[-o/s,i/s]}function rD(e,t,n,i){if(e.length<3||i.length===0)return null;const o=iD(e,t),s=oD(o)>=0;let r=null;for(let f=0;f<o.length;f++){const d=o[f],p=o[(f+1)%o.length],m=Math.hypot(p[0]-d[0],p[1]-d[1]);if(m<1.5)continue;const g=(d[0]+p[0])*.5,_=(d[1]+p[1])*.5,x=nv(g,_,i);if(!r||x<r.dist){const[v,M]=sD(d,p,s);r={mx:g,my:_,nx:v,ny:M,len:m,dist:x}}}if(!r)return null;const a=-r.ny,c=r.nx,l=Math.max(0,r.len*.5-1.2),u=((n>>11)%3-1)*Math.min(1.5,l),h=du*.5-Ep;return{sx:r.mx+a*u+r.nx*h,sy:r.my+c*u+r.ny*h,angleRad:Math.atan2(r.ny,r.nx)}}function aD(e,t,n,i){return e.some((o,s)=>s!==i&&Math.abs(t-o.x)<o.hw-.05&&Math.abs(n-o.y)<o.hd-.05)}function cD(e,t,n){const i=e[t],o=[[i.x+i.hw,i.y,1,0,i.hd*2],[i.x-i.hw,i.y,-1,0,i.hd*2],[i.x,i.y+i.hd,0,1,i.hw*2],[i.x,i.y-i.hd,0,-1,i.hw*2]];let s=null;for(const[r,a,c,l,u]of o){if(aD(e,r+c*.2,a+l*.2,t))continue;const h=nv(r,a,n);(!s||h<s.dist)&&(s={mx:r,my:a,nx:c,ny:l,span:u,dist:h})}return s}function lD(e,t,n,i){if(e.length===0||i.length===0)return null;const o=e.map(l=>({x:l.x,y:l.y,hw:Math.max(1.2,l.w-t*2)*.5,hd:Math.max(1.2,l.d-t*2)*.5}));let s=null;for(let l=0;l<o.length;l++){const u=cD(o,l,i);u&&(!s||u.dist<s.dist)&&(s=u)}if(!s)return null;const r=Math.max(0,s.span*.5-1.2),a=((n>>11)%3-1)*Math.min(1.5,r),c=du*.5-Ep;return{sx:s.mx+-s.ny*a+s.nx*c,sy:s.my+s.nx*a+s.ny*c,angleRad:Math.atan2(s.ny,s.nx)}}function uD(e,t,n,i,o,s,r){const a=Math.round(Math.cos(o)),c=Math.round(Math.sin(o)),l=Math.abs(a)>=Math.abs(c),u=l?Math.sign(a)||1:0,h=l?0:Math.sign(c)||1,f=du*.5-Ep,d=(l?n:i)*.5-s+f,p=Math.max(.5,(l?i:n)*.25),m=((r>>11)%3-1)*p*.6;return{sx:e+u*d+(l?0:m),sy:t+h*d+(l?m:0),angleRad:Math.atan2(h,u)}}function hD(e,t,n,i,o,s,r,a,c,l,u){if(s==="detached_house"||s==="warehouse")return;const h=r.find(_=>_.role==="lower"),f=h??r.find(_=>_.role==="ground");if(!f||(a>>7)%10>=8||!eD(e,t,Math.max(n,i)*.5+18,c))return;const d=h?h.zBottom+.25:f.zBottom+f.height+.25,p=l&&l.length>=3?rD(l,f.insetMeters,a,c):null,m=!p&&u&&u.length>0?lD(u,f.insetMeters,a,c):null,g=p??m??uD(e,t,n,i,o,f.insetMeters,a);return nD(g.sx,g.sy,d,g.angleRad,a)}function fD(e,t,n,i,o,s,r){if(Math.abs(n-i)<.5)return;const c=(o+1)*Te,l=s*Te,u=o*It+It-1,h=(o+1)*It,f=Te,d=n>i?1:-1;for(let p=0;p<It;p++){const m=s*It+p;t.isRamp(u,m)||t.isRamp(h,m)||e.push({x0:c,y0:l+p*r,x1:c,y1:l+(p+1)*r,zBottom:Math.min(n,i),zTop:Math.max(n,i),batterX:d*f,batterY:0})}}function dD(e,t,n,i,o,s,r){if(Math.abs(n-i)<.5)return;const c=o*Te,l=(s+1)*Te,u=s*It+It-1,h=(s+1)*It,f=Te,d=n>i?1:-1;for(let p=0;p<It;p++){const m=o*It+p;t.isRamp(m,u)||t.isRamp(m,h)||e.push({x0:c+p*r,y0:l,x1:c+(p+1)*r,y1:l,zBottom:Math.min(n,i),zTop:Math.max(n,i),batterX:0,batterY:d*f})}}function pD(e,t,n,i,o,s,r,a){const c=o*s+i,l=t.terrainCells[c];if(l){if(i+1<s&&!l.slopeEast){const u=t.terrainCells[c+1];u&&fD(e,n,l.z,u.z,i,o,a)}if(o+1<r&&!l.slopeSouth){const u=t.terrainCells[c+s];u&&dD(e,n,l.z,u.z,i,o,a)}}}function iv(e,t){if(!t||e.terrainCells.length===0)return[];const n=e.spec.chunksX*ei,i=e.spec.chunksY*ei,o=Te/It,s=[];for(let r=0;r<i;r++)for(let a=0;a<n;a++)pD(s,e,t,a,r,n,i,o);return s}function ov(e,t,n){const i=Math.max(0,Math.min(1,n)),o=Math.round((e>>16&255)*(1-i)+(t>>16&255)*i),s=Math.round((e>>8&255)*(1-i)+(t>>8&255)*i),r=Math.round((e&255)*(1-i)+(t&255)*i);return o<<16|s<<8|r}function wp(e,t,n){const i=.5+.5*Math.sin(e*.03+n%17)*Math.cos(t*.03-n%13);return ov(4153874,5078031,i)}function sv(e,t,n){const i=.5+.5*Math.sin(e*.04+n%11)*Math.cos(t*.04+n%7);return ov(13358561,14870768,i)}function Qg(e,t,n,i,o,s){if(!e)return{z:s,zNW:s,zNE:s,zSW:s,zSE:s};const r=i*.5,a=o*.5;return{z:e.meshHeightAt(t,n)+s,zNW:e.meshHeightAt(t-r,n-a)+s,zNE:e.meshHeightAt(t+r,n-a)+s,zSW:e.meshHeightAt(t-r,n+a)+s,zSE:e.meshHeightAt(t+r,n+a)+s}}function rv(e,t,n,i,o,s){const r=o-n,a=s-i,c=r*r+a*a,l=c>1e-6?Math.max(0,Math.min(1,((e-n)*r+(t-i)*a)/c)):0;return Math.hypot(e-(n+r*l),t-(i+a*l))}function av(e,t){let n=1/0,i=-1/0,o=1/0,s=-1/0;for(const[r,a]of e)r<n&&(n=r),r>i&&(i=r),a<o&&(o=a),a>s&&(s=a);return{minX:n-t,maxX:i+t,minY:o-t,maxY:s+t}}function Lr(e,t,n){return iu(e,t,n)}function mD(e,t,n,i,o,s){if(e+n<s.minX||e-n>s.maxX||t+i<s.minY||t-i>s.maxY)return!1;const r=s.polygon;if(Lr(e,t,r)||Lr(e-n,t-i,r)||Lr(e+n,t-i,r)||Lr(e-n,t+i,r)||Lr(e+n,t+i,r))return!0;for(let a=0,c=r.length-1;a<r.length;c=a++)if(rv(e,t,r[c][0],r[c][1],r[a][0],r[a][1])<=o)return!0;return!1}function gD(e,t,n,i,o,s){if(e+n<s.minX||e-n>s.maxX||t+i<s.minY||t-i>s.maxY)return!1;const r=s.halfWidth+o,a=s.points;for(let c=0;c+1<a.length;c++)if(rv(e,t,a[c][0],a[c][1],a[c+1][0],a[c+1][1])<=r)return!0;return!1}function rd(e,t,n,i,o){if(!e)return!1;const s=Math.hypot(i,o);for(const r of e.edges)if(gD(t,n,i,o,s,r))return!0;for(const r of e.junctions)if(mD(t,n,i,o,s,r))return!0;return!1}function _D(e,t,n){const i=[];for(const[o,s]of e.edges){const r=t.get(o);if(!r||r.kind!=="road"||s.centerline.length<2)continue;const a=s.centerline[Math.floor(s.centerline.length/2)],c=n?n.heightAt(a[0],a[1]):0;if(oI(r,c)!=="ground")continue;const l=Kn(r.roadProfile);i.push({points:s.centerline,halfWidth:l,...av(s.centerline,l)})}return i}function xD(e,t){const n=[];for(const i of e.nodes.values()){if(i.carriageway.length<3)continue;i.arms.some(s=>t.get(s.edgeId)?.elevationMode!=="viaduct")&&n.push({polygon:i.carriageway,...av(i.carriageway,0)})}return n}function pu(e,t){const n=au(e.nodes,e.edges),i=new Map(e.edges.map(o=>[o.id,o]));return{edges:_D(n,i,t),junctions:xD(n,i)}}function Tp(e,t,n,i,o,s,r,a,c){const l=Qg(e,n,i,o,s,r),u=Math.max(l.zNW,l.zNE,l.zSW,l.zSE)-Math.min(l.zNW,l.zNE,l.zSW,l.zSE),h=rd(c,n,i,o*.5,s*.5);if(!h&&(!e||u<=.05)){t.push({x:n,y:i,...l,w:o,d:s,colorHex:a});return}const f=h?2:2.5,d=Math.max(1,Math.round(o/f)),p=Math.max(1,Math.round(s/f)),m=o/d,g=s/p,_=n-o*.5,x=i-s*.5;for(let v=0;v<p;v++)for(let M=0;M<d;M++){const b=_+(M+.5)*m,w=x+(v+.5)*g;if(h&&rd(c,b,w,m*.5,g*.5))continue;const A=Qg(e,b,w,m,g,r);t.push({x:b,y:w,...A,w:m,d:g,colorHex:a})}}function MD(e,t,n){if(!e)return!1;if(e.evaluate(t,n).slopeRadians>.25)return!0;const{minZ:i,maxZ:o}=tv(e,t,n,de*.9,de*.9);return o-i>=1.5}const vD=new Set(["paint_shop","crusher"]),yD=6;function SD(e,t,n,i,o){const s=Xe,r=de,a=yD;for(const c of e.objects??[]){if(!vD.has(c.kind))continue;const l=Math.max(0,Math.floor((c.x-a)/r)-t*s),u=Math.min(s-1,Math.floor((c.x+a)/r)-t*s),h=Math.max(0,Math.floor((c.y-a)/r)-n*s),f=Math.min(s-1,Math.floor((c.y+a)/r)-n*s);for(let d=h;d<=f;d++){const p=d*s;for(let m=l;m<=u;m++)i[p+m]=1,o[p+m]=1}}}function ED(e,t,n,i,o,s,r,a){const c=r*Xe+s,[l,u]=Ia(i,o,s,r),h=pp(e,n,l,u),f=MD(t,l,u),d=NL(e,i,o,s,r,l,u);a.roles[c]=d.role,a.zoneIds[c]=d.zoneId,a.heightMults[c]=d.heightMultiplier,a.graphBlocked[c]=h.blocked?1:0,a.steepSlope[c]=f?1:0,a.blocked[c]=h.blocked||d.role!=="water"&&d.role!=="plaza"&&f?1:0,a.facings[c]=jC(h.bestNormal.nx,h.bestNormal.ny)}function wD(e,t,n,i,o){const s=Xe,r=s*s,a={blocked:new Uint8Array(r),graphBlocked:new Uint8Array(r),steepSlope:new Uint8Array(r),occupied:new Uint8Array(r),roles:new Array(r).fill("plaza"),zoneIds:new Array(r).fill(""),heightMults:new Float32Array(r),facings:new Float32Array(r),surfaceKinds:new Array(r).fill("plaza")};for(let c=0;c<s;c++)for(let l=0;l<s;l++)ED(e,t,n,i,o,l,c,a);return SD(e,i,o,a.blocked,a.graphBlocked),a}function jg(e,t,n,i,o,s,r,a,c,l){const u=a*Xe+r;if(i.occupied[u]=1,i.surfaceKinds[u]="park",!l.includeVisualDetails)return;const[h,f]=Ia(o,s,r,a);Tp(n,l.parkPads,h,f,de,de,vl,wp(h,f,e.spec.seed),l.carriagewayMask),ev(e,t,l.grassClumps,n,h,f,de*.96,de*.96,18+c%13,e.spec.seed+r*17+a*31),AL({cx:h,cy:f,size:de,seed:e.spec.seed,isClear:(d,p)=>TD(e,t,d,p),groundAt:(d,p)=>(n?n.meshHeightAt(d,p):0)+vl},l.parkTrees)}function TD(e,t,n,i){if(e.edges.length===0)return!0;const o=pp(e,t,n,i);return!o.blocked&&o.minRoadDist>=o.minClearance+RL}function Zc(e,t,n,i,o,s,r,a){if(!a.includeVisualDetails)return;const[c,l]=r,u=c*de,h=l*de,f=n*fe+(o+c*.5)*de,d=i*fe+(s+l*.5)*de;Tp(t,a.plazaPads,f,d,u,h,vl,sv(f,d,e.spec.seed),a.carriagewayMask)}function AD(e,t,n,i,o,s,r){const a=s*Xe+o;t.occupied[a]=1,t.surfaceKinds[a]="water";const[c,l]=Ia(n,i,o,s);Tp(e,r.waterPads,c,l,de,de,ZM,165063)}function Jc(e,t,n,i,o){const s=Xe;for(let r=0;r<i[1];r++){const a=(n+r)*s+t;for(let c=0;c<i[0];c++)e.occupied[a+c]=1,e.surfaceKinds[a+c]=o}}function dr(e,t,n){const i=n.x1-n.x0,o=n.y1-n.y0,s=i*i+o*o,r=s>1e-6?Math.max(0,Math.min(1,((e-n.x0)*i+(t-n.y0)*o)/s)):0,a=n.x0+i*r,c=n.y0+o*r;return{x:a,y:c,dist:Math.hypot(e-a,t-c)}}function cv(e,t,n,i,o,s){const r=[];for(let a=0;a<e.length;a++){const c=e[a],l=e[(a+1)%e.length],u=(c[0]-t)*i+(c[1]-n)*o-s,h=(l[0]-t)*i+(l[1]-n)*o-s;if(u<=0&&r.push(c),u<=0&&h>0||u>0&&h<=0){const f=u/(u-h);r.push([c[0]+(l[0]-c[0])*f,c[1]+(l[1]-c[1])*f])}}return r}function lv(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return Math.abs(t)*.5}function bD(e,t,n,i){let o=n,s=0,r=0;for(const a of i){const c=Math.hypot(a.x1-a.x0,a.y1-a.y0);if(c<1)continue;const l=(a.x1-a.x0)/c,u=(a.y1-a.y0)/c;if(Math.abs(l)<=.12||Math.abs(u)<=.12)continue;const h=dr(e,t,a);h.dist>=o||h.dist<.5||(o=h.dist,s=(h.x-e)/h.dist,r=(h.y-t)/h.dist)}return s!==0||r!==0?{nx:s,ny:r}:null}const RD=Math.PI/6,CD=2,t_=4;function PD(e,t,n,i,o){const s=e[0]-t[0],r=e[1]-t[1],a=n[0]-t[0],c=n[1]-t[1],l=Math.hypot(s,r),u=Math.hypot(a,c);if(l<1e-4||u<1e-4){o.push([t[0],t[1]]);return}const h=Math.max(-1,Math.min(1,(s*a+r*c)/(l*u)));if(Math.acos(h)>i+1e-6){o.push([t[0],t[1]]);return}const f=Math.min(CD,l*.35,u*.35),d=t[0]+s/l*f,p=t[1]+r/l*f,m=t[0]+a/u*f,g=t[1]+c/u*f;for(let _=0;_<=t_;_++){const x=_/t_,v=1-x;o.push([v*v*d+2*v*x*t[0]+x*x*m,v*v*p+2*v*x*t[1]+x*x*g])}}function uv(e,t=RD){const n=e.length;if(n<3)return e.map(([o,s])=>[o,s]);const i=[];for(let o=0;o<n;o++)PD(e[(o-1+n)%n],e[o],e[(o+1)%n],t,i);return i}function ID(e,t,n,i,o){const s=bD(e,t,Math.max(n,i)*.5+18,o);if(!s)return;const r=n*.5,a=i*.5,c=[[e-r,t+a],[e+r,t+a],[e+r,t-a],[e-r,t-a]];let l=1/0,u=-1/0;for(const[d,p]of c){const m=(d-e)*s.nx+(p-t)*s.ny;l=Math.min(l,m),u=Math.max(u,m)}const h=u-Math.min(3.8,(u-l)*.35),f=cv(c,e,t,s.nx,s.ny,h);if(!(f.length<3||lv(f)<n*i*.45))return uv(f)}function LD(e,t,n,i){const o=i.x-n.x,s=i.y-n.y,r=o*o+s*s;if(r<1e-6)return 1/0;const a=Math.max(0,Math.min(1,((e-n.x)*o+(t-n.y)*s)/r));return Math.hypot(e-(n.x+o*a),t-(n.y+s*a))}function hv(e,t,n,i){for(const o of e.edges){if(o.kind!=="rail")continue;const s=t.get(o.from),r=t.get(o.to);if(!s||!r||LD(n,i,s,r)>9)continue;const a=Math.abs(r.x-s.x)>=Math.abs(r.y-s.y);let c=8;o.elevationMode==="viaduct"?c=er(o.viaductHeightMeters):o.elevationMode==="custom"&&(c=o.customHeightMeters??8);const l=xl(o.roadProfile),u=r.x-s.x,h=r.y-s.y,f=Math.max(1e-6,u*u+h*h),d=Math.max(0,Math.min(1,((n-s.x)*u+(i-s.y)*h)/f));return{offset:c,alongX:a,railHalfWidth:l,railCenterX:s.x+u*d,railCenterY:s.y+h*d}}return null}function DD(e,t,n,i,o){for(const s of o){const[r,a]=Ia(n,i,s.bx,s.by),c=hv(e,t,r,a);if(c)return c}return null}function ND(e,t,n,i,o,s,r,a){const c=i.railHalfWidth+1.2,l=e+i.offset,u=5.2,h=c+r*.5,f=i.alongX?{x:o,y:s-h,w:t,d:r}:{x:o-h,y:s,w:r,d:n},d=i.alongX?{x:o,y:s+h,w:t,d:r}:{x:o+h,y:s,w:r,d:n},p=yp("station_complex","flat_parapet",e,e,1,a),m=p.find(A=>A.role==="base"),g=p.find(A=>A.role==="ground"),_=g.zBottom+g.height,x=l-.8,v=2+a%4,M=v*3.2,b=l+u+1.4,w=[m,g];return x>_+.1&&w.push({role:"lower",moduleId:"lower_sign",zBottom:_,height:x-_,repeatY:1,insetMeters:.12}),w.push({role:"lower",moduleId:"base_stone",zBottom:x,height:.8,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:f},{role:"mid",moduleId:"mid_office",zBottom:l,height:u,repeatY:1,insetMeters:0,customBox:d},{role:"lower",moduleId:"lower_sign",zBottom:l+u,height:1.4,repeatY:1,insetMeters:.05},{role:"mid",moduleId:"mid_office",zBottom:b,height:M,repeatY:v,insetMeters:.3},{role:"crown",moduleId:"crown_parapet",zBottom:b+M,height:1.2,repeatY:1,insetMeters:.35}),w}function OD(e,t,n,i,o,s,r,a,c){if(e+t-.8>e+3)return[{x:s,y:r,w:a,d:c}];const u=n+i*.5;return o?[{x:s,y:r-u,w:a,d:i},{x:s,y:r+u,w:a,d:i}]:[{x:s-u,y:r,w:i,d:c},{x:s+u,y:r,w:i,d:c}]}function UD(e,t,n,i,o,s,r){const a=de;let c=1/0,l=-1/0,u=1/0,h=-1/0;for(const ot of i)c=Math.min(c,ot.bx),l=Math.max(l,ot.bx),u=Math.min(u,ot.by),h=Math.max(h,ot.by);const f=t*fe+(c+l+1)*.5*a,d=n*fe+(u+h+1)*.5*a,p=Math.max(8,(l-c+1)*a-1.2),m=Math.max(8,(h-u+1)*a-1.2),g=sd(f,d,p,m,r),{x:_,y:x,w:v,d:M}=g,b=e?e.meshHeightAt(_,x):0,w=yl(t*31+c,n*31+u,i.length,s);if(!o){const ot=yp("station_complex","flat_parapet",b,b,1,w);return{kind:"station_complex",footprintShape:"box",cx:t,cy:n,bx:c,by:u,x:_,y:x,w:v,d:M,baseZ:b,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:ot,collisionParts:[{x:_,y:x,w:v,d:M}]}}const A=o.railHalfWidth+1.2,C=o.alongX?_:o.railCenterX,S=o.alongX?o.railCenterY:x,y=o.alongX?v:Math.max(v,A*2+3.6),P=o.alongX?Math.max(M,A*2+3.6):M,I=sd(C,S,y,P,r),L=I.x,U=I.y,V=I.w,H=I.d,X=Math.max(1.8,((o.alongX?H:V)-A*2)*.5),k=OD(b,o.offset,A,X,o.alongX,L,U,V,H),tt=ND(b,V,H,o,L,U,X,w);return{kind:"station_complex",footprintShape:"box",cx:t,cy:n,bx:c,by:u,x:L,y:U,w:V,d:H,baseZ:b,facingRad:0,colorHex:14870768,roofShape:"flat_parapet",roofHeight:.4,roofColorHex:4674921,layers:tt,collisionParts:k}}function fv(e,t,n,i,o,s,r){const a=Xe;if(s<0||r<0||s>=a||r>=a)return!1;const c=r*a+s;if(n.occupied[c]||n.roles[c]!=="station"||n.steepSlope[c])return!1;if(!n.graphBlocked[c])return!0;const[l,u]=Ia(i,o,s,r);return hv(e,t,l,u)!==null}function FD(e,t,n,i,o,s,r,a){const c=Xe,l=[],u=[{bx:s,by:r}];for(a[r*c+s]=1;u.length>0;){const h=u.pop();l.push(h);for(const[f,d]of[[1,0],[-1,0],[0,1],[0,-1]]){const p=h.bx+f,m=h.by+d;if(!fv(e,t,n,i,o,p,m))continue;const g=m*c+p;a[g]||(a[g]=1,u.push({bx:p,by:m}))}}return l}function BD(e,t,n,i,o,s,r){for(const a of s)Jc(n,a.bx,a.by,[1,1],"plaza"),Zc(e,t,i,o,a.bx,a.by,[1,1],r)}function kD(e,t,n,i,o,s,r){const a=Xe,c=new Uint8Array(a*a);for(let l=0;l<a;l++)for(let u=0;u<a;u++){if(c[l*a+u]||!fv(e,t,i,o,s,u,l))continue;const h=FD(e,t,i,o,s,u,l,c);if(BD(e,n,i,o,s,h,r),r.skipBuildings)continue;const f=DD(e,t,o,s,h);r.buildings.push(UD(n,o,s,h,f,e.spec.seed,r.roadSegments))}}function HD(e,t){for(const n of t.buildings)for(const i of n.collisionParts)if(Xg(e,i,.2))return!0;for(const n of t.parkingLots)if(Xg(e,n,.2))return!0;return!1}function zD(e,t,n){if(_L(e,t)){const i={x:e.x,y:e.y,w:e.w,d:e.d},o=pL(i,n.roadSegments),s=n.carriagewayMask!==void 0&&rd(n.carriagewayMask,i.x,i.y,i.w*.5,i.d*.5);if(o!==null&&!s&&!HD(i,n)){n.parkingLots.push(vL({cx:e.cx,cy:e.cy,bx:e.bx,by:e.by,x:e.x,y:e.y,w:e.w,d:e.d,baseZ:e.baseZ,facingRad:o,hash:t}));return}}n.buildings.push(e)}function GD(e,t,n,i,o,s,r,a,c){const l=Xe,u=a*l+r;if(i.occupied[u])return;const h=i.roles[u],f=yl(o*l+r,s*l+a,h.length,e.spec.seed);if(i.graphBlocked[u]){Jc(i,r,a,[1,1],"plaza"),Zc(e,n,o,s,r,a,[1,1],c);return}if(h==="water"){AD(n,i,o,s,r,a,c);return}if(i.steepSlope[u]){jg(e,t,n,i,o,s,r,a,f,c);return}const d=jM(CL[h],f);if(d==="park_greenery"){jg(e,t,n,i,o,s,r,a,f,c);return}if(d==="plaza_pavement"){Jc(i,r,a,[1,1],"plaza"),Zc(e,n,o,s,r,a,[1,1],c);return}const p=WL(i,r,a,h,f);if(Jc(i,r,a,p,"plaza"),Zc(e,n,o,s,r,a,p,c),c.skipBuildings)return;const m=jL(e,t,n,o,s,r,a,p,d,i.heightMults[u],i.facings[u],f,c.roadSegments,c.includeVisualDetails?c.grassClumps:void 0);m&&zD(m,f,c)}function vc(e,t,n){const i=Math.max(0,Math.min(e.length-1,n)),o=e[i];return o[Math.max(0,Math.min(o.length-1,t))]}function WD(e,t,n,i){return e==="plaza"?sv(t,n,i):wp(t,n,i)}function VD(e,t,n,i,o){const s=[vc(n,i,o),vc(n,i+1,o),vc(n,i,o+1),vc(n,i+1,o+1)],r=jI(s[0]==="water",s[1]==="water",s[2]==="water",s[3]==="water");if(r===0)return null;const a=de,c=(i+1)*a,l=(o+1)*a,u=a*.5,h=[[c-u,l-u],[c+u,l-u],[c-u,l+u],[c+u,l+u]],f=(_,x)=>t?t.meshHeightAt(_,x):0,d=h.map(([_,x])=>f(_,x)),p=s.findIndex(_=>_!=="water"),m=p>=0?WD(s[p],h[p][0],h[p][1],e.spec.seed):wp(c,l,e.spec.seed),g=f(c,l);return{cx:c,cy:l,size:a,mask:r,mode:s.includes("park")?"park_curve":"plaza_wall",zLand:g+vl,zWater:g+ZM,zCorners:d,landColorHex:m}}function dv(e,t,n){const i=[];if(!n||n.length===0)return i;const o=n[0].length,s=n.length;for(let r=-1;r<s;r++)for(let a=-1;a<o;a++){const c=VD(e,t,n,a,r);c&&i.push(c)}return i}function XD(e,t,n,i){const o=i.surfaceGrid;if(!o)return;const s=Xe;for(let r=0;r<s;r++){const a=r*s,c=o[n*s+r];for(let l=0;l<s;l++)c[t*s+l]=e.surfaceKinds[a+l]}}function YD(e,t,n,i,o,s){const r=Xe,a=wD(e,t,n,i,o);kD(e,n,t,a,i,o,s);for(let c=0;c<r;c++)for(let l=0;l<r;l++)GD(e,n,t,a,i,o,l,c,s);XD(a,i,o,s)}function $D(e,t,n,i){return i&&i.length>=2?i.map(([o,s])=>({x:o,y:s})):[{x:t.x,y:t.y},...(e.controlPoints??[]).map(([o,s])=>({x:o,y:s})),{x:n.x,y:n.y}]}function Ap(e,t){const n=po(e.nodes,e.edges),i=[];for(const o of e.edges){if(o.kind!=="road")continue;const s=t.get(o.from),r=t.get(o.to);if(!s||!r)continue;const a=$D(o,s,r,n.edges.get(o.id)?.base),c=o.elevationMode==="viaduct"?void 0:Kn(o.roadProfile)+Math.max(Ce[o.sidewalkLeft],Ce[o.sidewalkRight])+2;for(let l=0;l+1<a.length;l++)i.push({x0:a[l].x,y0:a[l].y,x1:a[l+1].x,y1:a[l+1].y,clearanceHalf:c})}return i}function Da(e,t){const n=pv(e,t);let i=n.next();for(;!i.done;)i=n.next();return i.value}function*pv(e,t){const n=t?.includeVisualDetails??!0,i=t?.cachedSurface??(e.terrainCells.length>0?Qe(e):void 0),o=new Map(e.nodes.map(l=>[l.id,l])),s=e.precomputed,r=t?.cachedDualWaterCells??s?.dualWaterCells,a=!!t?.skipGlobalWaterAndWalls,c={includeVisualDetails:n,roadSegments:Ap(e,o),carriagewayMask:t?.cachedCarriagewayMask??(n?pu(e,i):void 0),buildings:[],parkingLots:[],parkPads:[],plazaPads:[],waterPads:[],waterShoreCurves:[],dualWaterCells:r?.slice()??[],grassClumps:[],parkTrees:[],retainingWalls:n&&!a?iv(e,i):[],surfaceGrid:n&&!r?JM(e):null};return yield*QM(e,i,o,c,t?.chunkKeysFilter),!r&&!a&&(c.dualWaterCells=dv(e,i,c.surfaceGrid)),c.surfaceGrid=null,c}const e_=new WeakMap;function mv(e){const t=e_.get(e);if(t&&t.nodesRef===e.nodes&&t.edgesRef===e.edges&&t.cellsRef===e.terrainCells&&t.tileRolesRef===e.tileRoles)return t.grid;const n=e.terrainCells.length>0?Qe(e):void 0,i=new Map(e.nodes.map(a=>[a.id,a])),o={includeVisualDetails:!1,skipBuildings:!0,roadSegments:Ap(e,i),buildings:[],parkingLots:[],parkPads:[],plazaPads:[],waterPads:[],grassClumps:[],parkTrees:[],surfaceGrid:JM(e)},s=QM(e,n,i,o);for(;!s.next().done;);const r=o.surfaceGrid??[];return e_.set(e,{nodesRef:e.nodes,edgesRef:e.edges,cellsRef:e.terrainCells,tileRolesRef:e.tileRoles,grid:r}),r}function KD(e){if(e.precomputed?.dualWaterCells)return e.precomputed.dualWaterCells;const t=e.terrainCells.length>0?Qe(e):void 0;return dv(e,t,mv(e))}function d7(e){const t=e.terrainCells.length>0?Qe(e):void 0,n=new Map(e.nodes.map(r=>[r.id,r])),i=Ap(e,n),o=Da({...e,precomputed:void 0}),s=e.objects?.map(r=>r.heightMode==="manual"||!t?r:{...r,z:t.meshHeightAt(r.x,r.y)});return{...e,...s?{objects:s}:{},precomputed:{objectZPrebaked:!0,roadSegments:i,dualWaterCells:o.dualWaterCells}}}function gv(e,t,n,i,o){if(o==="rounded_barrel")return Sp(e,t,n,i);const s=n*.5,r=i*.5;return[[e-s,t+r],[e+s,t+r],[e+s,t-r],[e-s,t-r]]}function _v(e,t){if(t<=.001)return e.map(([r,a])=>[r,a]);let n=0,i=0;for(const[r,a]of e)n+=r,i+=a;n/=e.length,i/=e.length;let o=.5;for(const[r,a]of e)o=Math.max(o,Math.hypot(r-n,a-i));const s=Math.max(.25,1-t/o);return e.map(([r,a])=>[n+(r-n)*s,i+(a-i)*s])}function xv(e,t){return t.customBox?[t.customBox]:e.footprintShape.startsWith("tetromino_")&&e.collisionParts.length>0?e.collisionParts:[{x:e.x,y:e.y,w:e.w,d:e.d}]}function Mv(e,t,n){if(!t.customBox&&e.footprintPolygon&&e.footprintPolygon.length>=3)return _v(e.footprintPolygon,t.insetMeters);const i=Math.max(1.2,n.w-t.insetMeters*2),o=Math.max(1.2,n.d-t.insetMeters*2),s=t.customBox?"box":e.footprintShape;return gv(n.x,n.y,i,o,s)}function bp(e){const t=e.layers[e.layers.length-1];return t?t.zBottom+t.height:e.baseZ}function vv(e){const t=e.layers[e.layers.length-1];return t?xv(e,t).map(n=>Mv(e,t,n)):[]}function yv(e){return e.layers.reduce((t,n)=>n.role==="ground"||n.role==="lower"||n.role==="mid"?t+n.repeatY:t,0)}const qD={concrete:12434356,urethane_gray:10988978,urethane_green:6262144,sheet:13225423},ZD=[["concrete",.4],["urethane_gray",.3],["urethane_green",.08],["sheet",.22]],n_=.92,JD=1.06,QD=13816009,jD=.7;function t5(e){let t=0;for(const[n,i]of ZD)if(t+=i,e<t)return n;return"sheet"}function e5(e,t){const n=i=>Math.min(255,Math.round((e>>i&255)*t));return n(16)<<16|n(8)<<8|n(0)}function Rp(e){const t=lu((Av(e)^795548986)>>>0),n=t5(t()),i=n_+t()*(JD-n_),o=t()<jD?QD:e.colorHex;return{surface:n,colorHex:e5(qD[n],i),penthouseColorHex:o}}const mu=.6,yc=.6,n5=32,i5=3.5,i_=3,ad=.6,o5=2,s5=2.4,r5=2.8,Sl=1.24,o_=.76,a5=1.7,El=.05,wl=1,c5=8,l5=200,u5=48,s_=3,r_=1.2,h5=2.2,a_=10,c_=20,f5=31,d5=45,p5=.5,m5=.1,g5=2,_5=400,x5=.3,M5=.15,cd=1.65,Tl=1,Al=10*Math.PI/180,Sv=.8,v5=12,y5=5,Kr=.3,S5=1.5,E5=1,w5=["shibuya","akihabara","shinjuku"],l_=[15680580,3900150,16096779,1096065,14870768,15485081];function Cp(e){return e.roofShape==="flat_parapet"||e.roofShape==="stepped_crown"}function Ii(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t/2}function Pp(e,t){const n=Ii(e)>=0?1:-1;let i=Number.POSITIVE_INFINITY;for(let o=0;o<e.length;o++){const[s,r]=e[o],[a,c]=e[(o+1)%e.length],l=Math.hypot(a-s,c-r);if(l<1e-9)continue;const u=((a-s)*(t[1]-r)-(c-r)*(t[0]-s))/l;i=Math.min(i,u*n)}return i}function Ev(e,t,n){return[[n.x0,n.y0],[n.x1,n.y0],[n.x1,n.y1],[n.x0,n.y1]].every(o=>Pp(e.rings[t],o)>=mu-1e-9)?e.taken.every(o=>o.ring!==t||n.x1+yc<=o.x0||o.x1+yc<=n.x0||n.y1+yc<=o.y0||o.y1+yc<=n.y0):!1}function Ip(e){const t=e.map(i=>i[0]),n=e.map(i=>i[1]);return[Math.min(...t),Math.min(...n),Math.max(...t),Math.max(...n)]}function Zo(e,t,n){const[i,o,s,r]=Ip(e.rings[t]),a=n.w+(n.aisleX??0),c=n.d+(n.aisleY??0);for(let l=0;l<n5;l++){const u=i+e.rand()*Math.max(0,s-i-a),h=o+e.rand()*Math.max(0,r-o-c),f={x0:u,y0:h,x1:u+a,y1:h+c};if(Ev(e,t,f))return e.taken.push({ring:t,...f}),[u+n.w/2,h+n.d/2]}return null}function Na(e){return e==="office_building"||e==="commercial_building"}function T5(e){let t=0;return e.forEach((n,i)=>{Math.abs(Ii(n))>Math.abs(Ii(e[t]))&&(t=i)}),t}function A5(e,t,n){if(t.b.roofShape!=="flat_parapet"||t.floors<4)return null;const i=Math.abs(Ii(e.rings[t.main]))*(.08+e.rand()*.07),o=1+e.rand();let s=Math.max(i_,Math.sqrt(i*o)),r=Math.max(i_,i/s);e.rand()<.5&&([s,r]=[r,s]);const a=Zo(e,t.main,{w:s,d:r});if(!a)return null;const c={kind:"penthouse",x:a[0],y:a[1],w:s,d:r,z:t.z,h:i5,ring:t.main,colorHex:t.finish.penthouseColorHex};return n.push(c),c}function b5(e,t,n,i){if(t.floors<4||t.floors>9||e.rand()>=.5)return;const o=e.rand()<.5?3:2,s=2,r=ad+o5;if(n&&n.w>=o+.4&&n.d>=s+.4){const c=n.z+n.h;i.push({kind:"water_tank",x:n.x,y:n.y,w:o,d:s,z:c,h:r,ring:n.ring});return}const a=Zo(e,t.main,{w:o,d:s});a&&i.push({kind:"water_tank",x:a[0],y:a[1],w:o,d:s,z:t.z,h:r,ring:t.main})}function R5(e){return e.floors<10||!Na(e.b.kind)?0:e.roofArea*e.floors>5e3?2:1}function C5(e){const t=e.roofArea*e.floors;return e.floors<5||!Na(e.b.kind)||t<2e3?0:t>6e3?2:1}function P5(e,t){return e.b.kind==="mansion_building"?1+Math.floor(t()*2):Math.min(u5,Math.max(2,Math.round(e.roofArea*e.floors/l5)))}function Lp(e,t,n){const i=Zo(e.ctx,t,n);return i?{c:i,ring:e.itemRing??t}:null}function ld(e,t,n,i){const o=s5;let s=0;for(let r=0;r<i;r++){const a=Lp(e,e.rings[0],{w:o,d:o});a?n.push({kind:"cooling_tower",x:a.c[0],y:a.c[1],w:o,d:o,z:t.z,h:r5,ring:a.ring}):s++}return s}function wv(e,t,n,i){let o=0;for(let s=0;s<i;s++){const r=e.ctx.rand()<.5,a=r?s_:r_,c=r?r_:s_,l=Lp(e,e.rings[0],{w:a,d:c});l?n.push({kind:"cubicle",x:l.c[0],y:l.c[1],w:a,d:c,z:t.z,h:h5,ring:l.ring}):o++}return o}function ud(e,t,n,i){let o=i,s=0;const r=Math.ceil(o/Tv(e));for(let a=0;a<r&&o>0;a++){const c=Math.min(o,Math.ceil(o/(r-a)));o-=c;const l=e.ctx.rand()<.5?"x":"y",u=D5(c,l),h=Lp(e,e.rings[a%e.rings.length],u);h?n.push({kind:"ac_row",x:h.c[0],y:h.c[1],w:u.w,d:u.d,z:t.z,h:a5,ring:h.ring,units:c,axis:l}):s+=c}return s}function Tv(e){const[t,n,i,o]=Ip(e.ctx.rings[e.rings[0]]),s=Math.min(i-t,o-n)-2*mu;return Math.max(1,Math.min(c5,Math.floor((s+El)/(Sl+El))))}function I5(e,t,n){const i=t.z-t.b.baseZ;if(!Na(t.b.kind)||i<f5)return;let o=[];i>=d5?o=[c_,a_]:e.rand()<p5&&(o=[a_]);for(const s of o){const r=Zo(e,t.main,{w:s,d:s});if(!r)continue;const a=s===c_?"H":"R";n.push({kind:"helipad",x:r[0],y:r[1],w:s,d:s,z:t.z,h:m5,ring:t.main,mark:a});return}}function L5(e,t,n,i){const o=Math.abs(Ii(e.rings[t.main]));if(!Na(t.b.kind)||o<_5)return i;const s=o*(x5+e.rand()*M5),r=1+e.rand()*.6;let a=Math.sqrt(s*r),c=s/a;e.rand()<.5&&([a,c]=[c,a]);for(let l=1;l>=.5-1e-9;l-=.1){const u=Zo(e,t.main,{w:a*l,d:c*l});if(!u)continue;const h=a*l,f=c*l;n.push({kind:"mech_yard",x:u[0],y:u[1],w:h,d:f,z:t.z,h:g5,ring:t.main});const p={ctx:{rings:[[[u[0]-h/2,u[1]-f/2],[u[0]+h/2,u[1]-f/2],[u[0]+h/2,u[1]+f/2],[u[0]-h/2,u[1]+f/2]]],rand:e.rand,taken:[]},rings:[0],itemRing:t.main},m=n.length,g=Math.min(i.acUnits,Tv(p)),_=ud(p,t,n,g),x=ld(p,t,n,i.towers),v=wv(p,t,n,i.cubicles),M=_+ud(p,t,n,i.acUnits-g);for(let b=m;b<n.length;b++)n[b].inYard=!0;return{towers:x,cubicles:v,acUnits:M}}return i}function D5(e,t){const n=e*Sl+(e-1)*El;return t==="x"?{w:n,d:o_,aisleY:wl}:{w:o_,d:n,aisleX:wl}}function N5(e,t,n){if(!Na(t.b.kind)||e.rand()>=.25)return;const i=1+Math.floor(e.rand()*3),o=Tl*Math.cos(Al);for(let s=0;s<i;s++){const r=2+Math.floor(e.rand()*3);for(let a=4+Math.floor(e.rand()*7);a>=2;a-=2){const c=a*cd,l=r*o+(r-1)*Sv,u=Zo(e,t.main,{w:c,d:l});if(!u)continue;const h=Tl*Math.sin(Al)+.3;n.push({kind:"solar_array",x:u[0],y:u[1],w:c,d:l,z:t.z,h,ring:t.main,rows:r,modules:a});break}}}function O5(e,t,n){if(t.b.kind!=="commercial_building"||t.roofArea<200||e.rand()>=.2)return;const i=Math.abs(Ii(e.rings[t.main]))*(.2+e.rand()*.15),o=1+e.rand();for(let s=1;s>=.4;s-=.15){const r=Math.sqrt(i*o)*s,a=i/Math.sqrt(i*o)*s,c=Zo(e,t.main,{w:r,d:a});if(c){n.push({kind:"green_roof",x:c[0],y:c[1],w:r,d:a,z:t.z,h:.15,ring:t.main});return}}}function U5(e){const t=Math.sin(e),n=Math.cos(e);return Math.abs(t)>=Math.abs(n)?[Math.sign(t),0]:[0,Math.sign(n)]}function F5(e,t,n){if(t.b.kind!=="commercial_building"||t.floors<4||!w5.some(r=>t.biome.includes(r))||e.rand()>=.35)return;const i=U5(t.b.facingRad),o=B5(e.rings[t.main],i),s=l_[Math.floor(e.rand()*l_.length)];for(let r=Math.min(o.span-2,v5);r>=4;r-=1){const a=o.alongX?r:o.depth,c=o.alongX?o.depth:r,l={x0:o.cx-a/2,y0:o.cy-c/2,x1:o.cx+a/2,y1:o.cy+c/2};if(!Ev(e,t.main,l))continue;e.taken.push({ring:t.main,...l});const u=y5+1;n.push({kind:"billboard",x:o.cx,y:o.cy,w:a,d:c,z:t.z,h:u,ring:t.main,facing:i,colorHex:s});return}}function B5(e,t){const[n,i,o,s]=Ip(e),r=t[1]!==0,a=t[0]+t[1],c=Kr+S5,l=r?i:n,u=r?s:o,h=(a>0?u:l)-a*(E5+c/2),f=(r?o-n:s-i)-2*mu;return{cx:r?(n+o)/2:h,cy:r?h:(i+s)/2,alongX:r,span:f,depth:c}}function Av(e){return(Math.imul(Math.round(e.x*10),73856093)^Math.imul(Math.round(e.y*10),19349663)^1540483477)>>>0}function Dp(e,t={}){if(!Cp(e))return null;const n=vv(e).filter(p=>p.length>=3);if(n.length===0)return null;const i=bp(e),o={rings:n,rand:lu(Av(e)),taken:[]};if(e.roofShape==="stepped_crown"){const p=e.w*.55/2,m=e.d*.55/2;o.taken.push({ring:0,x0:e.x-p,y0:e.y-m,x1:e.x+p,y1:e.y+m})}const s=n.reduce((p,m)=>p+Math.abs(Ii(m)),0),r=Rp(e),a=yv(e),c={b:e,floors:a,roofArea:s,main:T5(n),z:i,biome:t.biome??"",finish:r},l=[];F5(o,c,l),I5(o,c,l);const u={towers:R5(c),cubicles:C5(c),acUnits:P5(c,o.rand)},h=A5(o,c,l);O5(o,c,l);const f=L5(o,c,l,u),d={ctx:o,rings:[c.main]};return ld(d,c,l,f.towers),wv(d,c,l,f.cubicles),b5(o,c,h,l),ud({ctx:o,rings:n.map((p,m)=>m)},c,l,f.acUnits),N5(o,c,l),e.kind==="station_complex"&&s>=1e3&&(ld(d,c,l,2),h&&h.w>=9&&h.d>=5&&!l.some(p=>p.z>i)&&(h.ventBank=!0)),{rings:n,z:i,surface:r.surface,surfaceColorHex:r.colorHex,roofColorHex:e.roofColorHex,wallColorHex:e.colorHex,items:l}}const Oo=.24;function k5(e,t){return{x0:Math.min(e[0],t[0])-Oo,x1:Math.max(e[0],t[0])+Oo,y0:Math.min(e[1],t[1])-Oo,y1:Math.max(e[1],t[1])+Oo}}function H5(e,t,n){const i=t.kind==="ac_row"?t.axis:void 0;if(t===n&&!i)return!1;const o=i==="y",s=i==="x",r=t.x+t.w/2,a=t.y+t.d/2,c=t===n&&o?r:r-t.w,l=t===n&&s?a:a-t.d;return e.x1>c&&e.y1>l&&e.x0<r+(o?wl:0)&&e.y0<a+(s?wl:0)}function*z5(e,t){const{x:n,y:i,w:o,d:s}=t,r=o/2+Oo+.1,a=s/2+Oo+.1;for(const c of[0,1.5,3,6,10,15]){const l=n-r-c,u=i-a-c;yield[[e[0],u],[n,u]],yield[[l,e[1]],[l,i]];for(const h of[-1,1]){const f=n+h*(r+c),d=i+h*(a+c);yield[[f,e[1]],[f,i-a],[n,i-a]],yield[[e[0],d],[n-r,d],[n-r,i]]}}}function G5(e,t,n){if(t.ring!==n.ring||n.z!==e.z||n.inYard)return[];const i=[t.x,t.y],o=[n.x,n.y],s=e.rings[t.ring],r=[[[n.x,t.y]],[[t.x,n.y]]];Math.abs(Ii(s))>=1e3&&r.push(...z5(i,n));const a=e.items.filter(l=>l!==t&&l.z===e.z),c=l=>a.every(u=>!H5(l,u,n));for(const l of r){if(l.some(f=>Pp(s,f)<mu))continue;const u=[i,...l,o],h=u.slice(1).map((f,d)=>k5(u[d],f)).filter(f=>Math.max(f.x1-f.x0,f.y1-f.y0)>2*Oo+.001);if(h.every(c))return h}return[]}const W5=.36,V5=.035,X5=16,Y5=.4,$5=6,u_=10,K5={R:[Zt(0,0,1.3,10),Zt(1.3,0,4.6,1.3),[[4.6,0],[5.9,1.3],[5.9,4],[4.6,5.3]],Zt(1.3,4,4.6,5.3),[[2.4,5.3],[3.9,5.3],[6,10],[4.5,10]]],H:[Zt(0,0,1.3,10),Zt(4.7,0,6,10),Zt(1.3,4.35,4.7,5.65)]};function q5(e,t,n){const i=W5*n,o=i-V5*n,s=X5,r=(a,c)=>[e+a*Math.cos(c/s*Math.PI*2),t+a*Math.sin(c/s*Math.PI*2)];return Array.from({length:s},(a,c)=>[r(i,c),r(i,c+1),r(o,c+1),r(o,c)])}function Z5(e,t,n,i){const o=Y5*i/u_;return K5[e].map(s=>s.map(([r,a])=>[t+(r-$5/2)*o,n+(a-u_/2)*o]))}function Ge(e,t,n){(e.details??=[]).push({first:e.positions.length/9-t,count:t,kind:n})}const J5={low:2e3,medium:6e3,high:12e3},Sc=3,Q5=.08,j5=.03,tN=.75,bv=.6,Sa=.3,eN=14473940,Rv=.05,nN=.58,iN=.06,oN=.07,sN=.08,h_={deck:4173467,mark:14707260},rN=.1,aN=35,Cv=.3,cN=2.5,Oe={acBody:14210508,fan:3816770,tank:15129792,tankSeam:11905936,steel:7041144,towerBody:11452362,towerStack:9413552,solarFrame:12633804,solarCell:2043740,green:6261308,greenRim:13222576,fence:12172995,cubicle:13159632,vent:5988456};function Np(){return{positions:[],colors:[]}}function se(e,t=1){const[n,i,o]=Ci(e);return[Math.min(1,n*t),Math.min(1,i*t),Math.min(1,o*t)]}function lo(e,t,n,i,o){e.positions.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2]),e.colors.push(o[0],o[1],o[2])}function Ve(e,t,n,i){for(let o=1;o+1<t.length;o++)lo(e,[t[0][0],n,t[0][1]],[t[o][0],n,t[o][1]],[t[o+1][0],n,t[o+1][1]],i)}function xn(e,t,n,i=n){const o=Zt(t.x0,t.y0,t.x1,t.y1);for(let s=0;s<4;s++){const[r,a]=o[s],[c,l]=o[(s+1)%4];lo(e,[r,t.z0,a],[c,t.z0,l],[c,t.z1,l],n),lo(e,[r,t.z0,a],[c,t.z1,l],[r,t.z1,a],n)}Ve(e,o,t.z1,i)}function Pv(e,t,n,i){return Array.from({length:i},(o,s)=>[e+n*Math.cos(s/i*Math.PI*2),t+n*Math.sin(s/i*Math.PI*2)])}function lN(e,t,n,i,o,s){const r=Pv(t[0],t[1],n,o);for(let a=0;a<o;a++){const c=r[a],l=r[(a+1)%o];lo(e,[t[0],i,t[1]],[c[0],i,c[1]],[l[0],i,l[1]],s)}}const uN=.25,Dr=12,f_=.9,mh=.4,d_=1,Vi=.2;function Iv(e,t=1){return se(e.surfaceColorHex,t)}function hN(e,t){if(e.surface!=="concrete")return;const n=Iv(e,tN),i=e.z+j5;for(const o of e.rings)for(const s of fN(o)){const r=wN(s,o);r.length>0&&Ve(t,r,i,n)}}function fN(e){const t=e.map(l=>l[0]),n=e.map(l=>l[1]),[i,o,s,r]=[Math.min(...t),Math.max(...t),Math.min(...n),Math.max(...n)],a=Q5/2,c=[];for(let l=i+Sc;l<o-1e-6;l+=Sc)c.push(Zt(l-a,s-1,l+a,r+1));for(let l=s+Sc;l<r-1e-6;l+=Sc)c.push(Zt(i-1,l-a,o+1,l+a));return c}function dN(e,t,n){const i=$n(t,t.z,t.z+t.h);if(xn(e,i,se(t.colorHex??n.wallColorHex),Iv(n)),Ge(e,10,7),!t.ventBank)return;const o=t.z+t.h+1.25;xn(e,$n({...t,w:7.8,d:2.8},t.z+t.h,o),se(Oe.towerBody)),Ge(e,10,2);for(const s of[t.x-2.55,t.x,t.x+2.55])Ve(e,Zt(s-1.12,t.y-1.12,s+1.12,t.y+1.12),o+.02,se(Oe.fan)),Ge(e,2,1)}function pN(e,t){const n=$n(t,t.z,t.z);Ve(e,Zt(n.x0,n.y0,n.x1,n.y1),t.z+iN,se(h_.deck)),Ge(e,2,10);const i=se(h_.mark);for(const o of q5(t.x,t.y,t.w))Ve(e,o,t.z+oN,i);for(const o of Z5(t.mark??"R",t.x,t.y,t.w))Ve(e,o,t.z+sN,i)}function Lv(e){const t=$n(e,e.z,e.z+e.h),n=rN;return[{...t,y1:t.y0+n},{...t,y0:t.y1-n},{...t,y0:t.y0+n,y1:t.y1-n,x1:t.x0+n},{...t,y0:t.y0+n,y1:t.y1-n,x0:t.x1-n}]}function mN(e,t){const n=se(Oe.fence);for(const i of Lv(t))xn(e,i,n,se(Oe.fence,1.1))}function gN(e,t){const n=t.z+t.h;xn(e,$n(t,t.z,n),se(Oe.cubicle)),Ge(e,10,8);const i=se(Oe.vent),o=t.w>=t.d,s=(o?t.w:t.d)/2-.2;for(const r of[-.25,.25]){const a=o?Zt(t.x-s,t.y+r-.075,t.x+s,t.y+r+.075):Zt(t.x+r-.075,t.y-s,t.x+r+.075,t.y+s);Ve(e,a,n+.01,i)}}function $n(e,t,n,i=0){return{x0:e.x-e.w/2+i,y0:e.y-e.d/2+i,x1:e.x+e.w/2-i,y1:e.y+e.d/2-i,z0:t,z1:n}}function _N(e,t){const n=t.z+t.h;xn(e,$n(t,t.z,t.z+ad,.1),se(Oe.steel)),xn(e,$n(t,t.z+ad,n),se(Oe.tank)),Ge(e,10,8);const i=t.x-t.w/2,o=t.y-t.d/2,s=se(Oe.tankSeam);for(let r=1;r<Math.round(t.w);r++)Ve(e,Zt(i+r-.03,o,i+r+.03,o+t.d),n+.01,s);for(let r=1;r<Math.round(t.d);r++)Ve(e,Zt(i,o+r-.03,i+t.w,o+r+.03),n+.01,s)}function xN(e,t){const n=t.z+t.h-mh;xn(e,$n(t,t.z,n),se(Oe.towerBody)),Ge(e,10,2);const i=Pv(t.x,t.y,f_,Dr),o=se(Oe.towerStack);for(let s=0;s<Dr;s++){const r=i[s],a=i[(s+1)%Dr],c=n+mh;lo(e,[r[0],n,r[1]],[a[0],n,a[1]],[a[0],c,a[1]],o),lo(e,[r[0],n,r[1]],[a[0],c,a[1]],[r[0],c,r[1]],o)}lN(e,[t.x,t.y],f_-.05,n+mh-.05,Dr,se(Oe.fan)),Ge(e,Dr,1)}function MN(e,t){const n=t.z+t.h;xn(e,$n(t,t.z,n),se(Oe.acBody)),Ge(e,10,2);const i=se(Oe.fan),o=t.axis==="x",s=(o?t.x-t.w/2:t.y-t.d/2)+Sl/2;for(let r=0;r<(t.units??0);r++){const a=s+r*(Sl+El);for(const c of[-.3,.3]){const l=o?[a+c,t.y]:[t.x,a+c],u=uN;Ve(e,Zt(l[0]-u,l[1]-u,l[0]+u,l[1]+u),n+.01,i),Ge(e,2,1)}}}function p_(e,t,n,i,o){const[s,r,a,c]=t;lo(e,[s,i,c],[a,i,c],[a,n,r],o),lo(e,[s,i,c],[a,n,r],[s,n,r],o)}function vN(e,t){const n=Tl*Math.cos(Al),i=Tl*Math.sin(Al),o=t.z+.3,s=t.x-t.w/2,r=se(Oe.solarFrame),a=se(Oe.solarCell);for(let c=0;c<(t.rows??0);c++){const l=t.y-t.d/2+c*(n+Sv),u=l+n;p_(e,[s,l,s+t.w,u],o+i,o,r);for(let h=0;h<(t.modules??0);h++){const f=s+h*cd;p_(e,[f+.03,l+.03,f+cd-.03,u-.03],o+i+.01,o+.01,a),Ge(e,2,11)}}}function yN(e,t){const n=$n(t,t.z,t.z);Ve(e,Zt(n.x0,n.y0,n.x1,n.y1),t.z+.1,se(Oe.greenRim)),Ve(e,Zt(n.x0+.15,n.y0+.15,n.x1-.15,n.y1-.15),t.z+t.h,se(Oe.green)),Ge(e,2,9)}function Ec(e,t,n,i){const o=e.facing??[0,1],s=Math.abs(o[1]),r=Math.abs(o[0]),a=[e.x+s*t[0]+o[0]*n[0],e.x+s*t[1]+o[0]*n[1]],c=[e.y+r*t[0]+o[1]*n[0],e.y+r*t[1]+o[1]*n[1]];return{x0:Math.min(...a),x1:Math.max(...a),y0:Math.min(...c),y1:Math.max(...c),z0:e.z+i[0],z1:e.z+i[1]}}function Dv(e){const t=e.facing??[0,1],n=t[1]!==0?e.w:e.d,i=t[1]!==0?e.d:e.w;return{facing:t,width:n,depth:i}}function SN(e,t){const{width:n,depth:i}=Dv(t),o=n/2,s=i/2,r=-i/2,a=se(Oe.steel);xn(e,Ec(t,[-o,o],[s-Kr,s],[d_,t.h]),se(t.colorHex??14870768)),Ge(e,10,15);for(const c of[-1,0,1]){const l=[c*(o-Vi)-Vi/2,c*(o-Vi)+Vi/2];xn(e,Ec(t,l,[r,r+Vi],[0,t.h]),a),xn(e,Ec(t,l,[r+Vi,s-Kr],[t.h-Vi,t.h]),a),xn(e,Ec(t,l,[s-Kr,s-Kr+Vi],[0,d_]),a)}}function EN(e,t,n){switch(e.kind){case"penthouse":dN(n,e,t);break;case"water_tank":_N(n,e);break;case"cooling_tower":xN(n,e);break;case"ac_row":MN(n,e);break;case"solar_array":vN(n,e);break;case"green_roof":yN(n,e);break;case"helipad":pN(n,e);break;case"mech_yard":mN(n,e);break;case"cubicle":gN(n,e);break;default:SN(n,e)}}function gu(e){return Ii(e)<0?[...e].reverse():[...e]}function wN(e,t){const n=gu(t);let i=[...e];for(let o=0;o<n.length&&i.length>0;o++)i=pM(i,n[o],n[(o+1)%n.length],1);return i.length>=3?i:[]}function Nv(e,t){let n=1,i=0,o=-1;for(let h=0;h<e.length;h++){const f=e[h],d=e[(h+1)%e.length],p=Math.hypot(d[0]-f[0],d[1]-f[1]);p<=o+1e-9||(o=p,n=(d[0]-f[0])/p,i=(d[1]-f[1])/p)}let s=Number.POSITIVE_INFINITY,r=Number.NEGATIVE_INFINITY,a=Number.POSITIVE_INFINITY,c=Number.NEGATIVE_INFINITY;for(const[h,f]of e){const d=h*n+f*i,p=-h*i+f*n;s=Math.min(s,d),r=Math.max(r,d),a=Math.min(a,p),c=Math.max(c,p)}const l=(s+r)/2,u=(a+c)/2;return{cx:l*n-u*i,cy:l*i+u*n,hx:Math.max(0,(r-s)/2-t),hy:Math.max(0,(c-a)/2-t),ux:n,uy:i}}function TN(e,t,n,i=Sa){if(e.z>t.z+1e-6||e.kind==="green_roof"||e.kind==="helipad")return;const o=Nv(t.rings[e.ring],i),s=e.kind==="mech_yard"?Lv(e):[$n(e,0,0)];for(const r of s)n.push({poly:Zt(r.x0,r.y0,r.x1,r.y1),z:t.z+Rv,h:e.h,clip:o})}function Ov(e,t){const n=gu(e),i=n.length,o=n.map((s,r)=>{const a=n[(r+1)%i],c=Math.hypot(a[0]-s[0],a[1]-s[1])||1,l=-(a[1]-s[1])/c,u=(a[0]-s[0])/c;return{a:[s[0]+l*t,s[1]+u*t],d:[a[0]-s[0],a[1]-s[1]]}});return o.map((s,r)=>{const a=o[(r-1+i)%i],c=a.d[0]*s.d[1]-a.d[1]*s.d[0];if(Math.abs(c)<1e-12)return s.a;const l=((s.a[0]-a.a[0])*s.d[1]-(s.a[1]-a.a[1])*s.d[0])/c;return[a.a[0]+a.d[0]*l,a.a[1]+a.d[1]*l]})}function AN(e,t){const n=se(eN),i=e.z+bv;for(const o of e.rings){const s=gu(o),r=Ov(s,Sa);for(let a=0;a<s.length;a++){const c=(a+1)%s.length;Ve(t,[s[a],s[c],r[c],r[a]],i,n),Ge(t,2,12)}}}function bN(e,t){for(const n of e.rings){const i=gu(n),o=Ov(i,Sa),s=Nv(n,Sa);for(let r=0;r<i.length;r++){const a=(r+1)%i.length;t.push({poly:[i[r],i[a],o[a],o[r]],z:e.z+Rv,h:bv,clip:s})}}}function Uv(e,t){for(const n of t.details??[])(e.details??=[]).push({...n,first:n.first+e.positions.length/9});for(const n of t.positions)e.positions.push(n);for(const n of t.colors)e.colors.push(n)}function RN(e,t){if(!e.inYard)return e.w*e.d;const n=t.items.find(i=>i.kind==="mech_yard");return n?n.w*n.d-1e-6*(1+t.items.indexOf(e)):e.w*e.d}function CN(e,t,n={}){const i=n.parapets??!0,o=Np(),s=[],r=n.renderDetails?Math.floor(t*.78):t;i&&PN(e,o,s,r);const{used:a,dropped:c,keptKinds:l,kept:u}=IN(e,r,o,s,i);if(n.renderDetails){if(i){const h=Math.floor(t*.86);DN(e,u,o,h),BN(e,u,o,h)}s.sort((h,f)=>f.h-h.h),s.length=Math.min(s.length,Math.floor((t-o.positions.length/9)/12))}else i&&c===0&&kN(e,t-a,o);return{...o,droppedItems:c,keptKinds:l,shadows:s}}function PN(e,t,n,i){for(const o of e)t.positions.length/9+o.rings.reduce((s,r)=>s+2*r.length,0)>i||(AN(o,t),bN(o,n))}function IN(e,t,n,i,o){const s=new Set,r=e.flatMap(u=>u.items.map(h=>({plan:u,it:h,key:RN(h,u)})));r.sort((u,h)=>h.key-u.key);const a=new Set;let c=n.positions.length/9,l=0;for(const{plan:u,it:h}of r){const f=Np();EN(h,u,f);const d=f.positions.length/9;if(l>0||c+d>t){l++;continue}Uv(n,f),TN(h,u,i,o?Sa:0),c+=d,a.add(h.kind),s.add(h)}return{used:c,dropped:l,keptKinds:a,kept:s}}function LN(e,t,n,i){const o=e.items.filter(a=>t.has(a)),s=o.find(a=>a.kind==="penthouse");if(!s)return n;let r=n;for(const a of o){if(a.kind!=="ac_row"&&a.kind!=="cooling_tower"&&a.kind!=="cubicle")continue;const c=G5(e,s,a),l=c.length*2;l>r||(r-=l,i.push({strips:c,z:e.z}))}return r}function DN(e,t,n,i){const o=[];let s=i-n.positions.length/9;for(const r of e)s=LN(r,t,s,o);for(const{strips:r,z:a}of o){const c=r.length*10,l=s>=c;l&&(s-=c),NN(r,a,n,l)}}function NN(e,t,n,i){for(const o of e){const s=Zt(o.x0,o.y0,o.x1,o.y1);if(!i){Ve(n,s,t+.045,se(11843769)),Ge(n,2,3);continue}const r=o.x1-o.x0>o.y1-o.y0;Ve(n,s,t+.04,se(3817028));const a={x0:o.x0+.045,y0:o.y0+.045,x1:o.x1-.105,y1:o.y1-.105,z0:t+.055,z1:t+(r?.34:.31)};xn(n,a,se(7304829),se(13357264)),Ge(n,10,3)}}function ON(e,t,n,i,o){const[s,r,a,c]=e;return Zt(s,r,a,c).every(l=>Pp(t,l)>=.4)?n.every(l=>l===i||l.ring!==i.ring||l.z>o+.01||a+.1<=l.x-l.w/2||l.x+l.w/2+.1<=s||c+.1<=l.y-l.d/2||l.y+l.d/2+.1<=r):!1}function UN(e,t,n,i){const o=t.find(f=>f.kind==="penthouse"),s=o?e.rings[o.ring]:void 0;if(!o||!s)return 0;const{x:r,y:a,w:c,d:l}=o,h=[[r-c*.45,a+l/2+.14,r+c*.45,a+l/2+1.04],[r-c*.45,a-l/2-1.04,r+c*.45,a-l/2-.14],[r+c/2+.14,a-l*.45,r+c/2+1.04,a+l*.45],[r-c/2-1.04,a-l*.45,r-c/2-.14,a+l*.45]].find(f=>ON(f,s,t,o,e.z));return h?(Ve(n,Zt(h[0],h[1],h[2],h[3]),e.z+.032,i),Ge(n,2,13),2):0}function FN(e,t,n,i,o){if(e.length<4||i<2)return 0;const s=Math.min(4,e.length,Math.floor(i/2));for(let r=0;r<s;r++){const[a,c]=e[r],l=e[(r+1)%e.length],u=e[(r+e.length-1)%e.length],h=Math.hypot(l[0]-a,l[1]-c)||1,f=Math.hypot(u[0]-a,u[1]-c)||1,d=a+((l[0]-a)/h+(u[0]-a)/f)*1.15,p=c+((l[1]-c)/h+(u[1]-c)/f)*1.15;Ve(n,Zt(d-.36,p-.36,d+.36,p+.36),t+.028,o),Ge(n,2,14)}return s*2}function BN(e,t,n,i){const o=se(4947307),s=se(3817026);let r=i-n.positions.length/9;for(const a of e){if(r<2)return;const c=a.items.filter(l=>t.has(l));r-=UN(a,c,n,o),a.rings[0]&&(r-=FN(a.rings[0],a.z,n,r,s))}}function kN(e,t,n){let i=t;for(const o of e){const s=Np();hN(o,s);const r=s.positions.length/9;if(r>i)break;Uv(n,s),i-=r}}function HN(e){if(!e)return[];const t=[];for(const n of e.items){if(n.kind!=="helipad")continue;const i=n.z+Cv;for(const o of[-1,1])for(const s of[-1,1])t.push([n.x+s*n.w/2,i,n.y+o*n.d/2])}return t}function zN(e,t=null){const n=bp(e),i=HN(t);if(n-e.baseZ<aN&&i.length===0)return[];const o=vv(e).flat();if(o.length===0)return[];const s=c=>o.reduce((l,u)=>c(u)>c(l)?u:l),a=[s(c=>-c[0]-c[1]),s(c=>c[0]-c[1]),s(c=>-c[0]+c[1]),s(c=>c[0]+c[1])].map(c=>[c[0],n+Cv,c[1]]);return e.roofShape==="stepped_crown"&&a.push([e.x,n+e.roofHeight+cN,e.y]),a.push(...i),a}const GN=2.4,m_=1,g_=.3,WN=.5,VN=2,XN=16722458,YN=16,$N=`
uniform float uTime;
uniform float uRadius;
varying vec2 vLocal;
varying float vOn;
void main() {
  vLocal = position.xz;
  float phase = mod(uTime + ${g_.toFixed(2)}, ${GN.toFixed(2)});
  vOn = smoothstep(0.0, ${g_.toFixed(2)}, phase)
    * (1.0 - smoothstep(${m_.toFixed(2)}, ${(m_+WN).toFixed(2)}, phase));
  vec4 world = modelMatrix * instanceMatrix * vec4(position * uRadius * ${VN.toFixed(1)}, 1.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,KN=`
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
`;function qN(e,t,n){if(e.length===0)return null;const i=new tu(1,YN);i.rotateX(-Math.PI/2);const o={uTime:{value:0},uRadius:{value:t},uIntensity:{value:n},uColor:{value:new Q(XN)}},s=new Xn({uniforms:o,vertexShader:$N,fragmentShader:KN,transparent:!0,blending:Vs,depthWrite:!1,fog:!1}),r=new Ri(i,s,e.length),a=new ne;return e.forEach(([c,l,u],h)=>{a.makeTranslation(c,l,u),r.setMatrixAt(h,a)}),r.instanceMatrix.needsUpdate=!0,r.frustumCulled=!1,r.renderOrder=10,r.name="aviationLights",r.userData.noOcclusion=!0,r.userData.noSeeThrough=!0,r.userData.aviationUniforms=o,r}function ZN(e,t,n){const i=e.userData.aviationUniforms;i&&(i.uRadius.value=t,i.uIntensity.value=n)}function JN(e,t){const n=e.userData.aviationUniforms;n&&(n.uTime.value=t)}const QN=1,jN=1;function Op(e){return(t,n)=>dM(e.zoningAreas,t,n)?.biome??""}function tO(e,t,n,i=!0){return{plans:e.map(s=>Dp(s,{biome:t(s.x,s.y)})).filter(s=>s!==null),triangleBudget:n,parapets:i}}function __(e,t,n){const i=qN(t.flatMap(o=>zN(o,n?Dp(o,{biome:n(o.x,o.y)}):null)),QN,jN);return i?(e.add(i),e.userData.aviationLights=i,i):null}function p7(e,t,n){const i=e.userData.aviationLights;i&&ZN(i,t,n)}function eO(e,t){const n=e.userData.aviationLights;n&&JN(n,t)}function gh(e,t,n){return e.terrainCells.length>0?Qe(e).evaluate(t,n).z:0}function nO(e,t,n){if(e.kind!=="road"||e.elevationMode==="viaduct")return null;const i=t.get(e.from),o=t.get(e.to);if(!i||!o||Math.hypot(o.x-i.x,o.y-i.y)<15)return null;const s=n.edges.get(e.id)?.centerline;if(!s)return null;const r=Ze(s,hn(s)*.5);return{midX:r.point[0],midY:r.point[1],nx:-r.tangent[1],ny:r.tangent[0],offset:un[e.roadProfile]*.5+2}}function m7(e){const t=[],n=new Map(e.nodes.map(o=>[o.id,o])),i=po(e.nodes,e.edges);for(const o of e.edges){const s=nO(o,n,i);if(!s)continue;const{midX:r,midY:a,nx:c,ny:l,offset:u}=s,h=Math.round(r+c*u),f=Math.round(a+l*u);t.push({id:`bulk_lamp_${o.id}`,kind:"lamp",x:h,y:f,z:gh(e,h,f),rotationRad:Math.atan2(-l,-c),heightMode:"terrain"});const d=Math.round(r-c*u),p=Math.round(a-l*u);t.push({id:`bulk_vend_${o.id}`,kind:"vending",x:d,y:p,z:gh(e,d,p),rotationRad:Math.atan2(l,c),heightMode:"terrain"});const m=Math.round(r+c*(u+2.5)),g=Math.round(a+l*(u+2.5));t.push({id:`bulk_pk_${o.id}`,kind:"pickup_weapon",x:m,y:g,z:gh(e,m,g),rotationRad:0,heightMode:"terrain",weaponId:"pistol"})}return t}function iO(e){return[...e.objects??[]]}const hd=[12597547,1997382,2051724,13849600,8072486,2899536],fd=[15022389,16635957,2001125,4431943,16777215,16485376],oO=[2236962,12000284,1793568,870305,16361509],x_=1.8,vs=2.2,sO=.8,rO=.8,aO=1,cO=.7,lO=4,uO=3,hO=7,M_=1.3,fO=3.1,dO=2.35,pO=.7,mO=.6,gO=3,_O=1.3,xO=.7,MO=12,v_=.5;function Gn(e,t,n){return nu(e,t,n,739982445,695872825,15)}function y_(e){const t=e.reduce((o,s)=>o+s[0],0)/e.length,n=e.reduce((o,s)=>o+s[1],0)/e.length,i=[];for(let o=0;o<e.length;o++){const s=e[o],r=e[(o+1)%e.length],a=Math.hypot(r[0]-s[0],r[1]-s[1]);if(a<1e-6)continue;let c=(r[1]-s[1])/a,l=-(r[0]-s[0])/a;c*((s[0]+r[0])/2-t)+l*((s[1]+r[1])/2-n)<0&&(c=-c,l=-l),i.push({a:s,b:r,nx:c,ny:l,length:a})}return i}function Fv(e){return e.footprintPolygon&&e.footprintPolygon.length>=3?y_(e.footprintPolygon):e.collisionParts.flatMap(t=>y_(eM(t.x,t.y,t.w,t.d)))}function Ho(e,t,n){return[e.a[0]+(e.b[0]-e.a[0])*t+e.nx*n,e.a[1]+(e.b[1]-e.a[1])*t+e.ny*n]}function _h(e,t,n){for(let i=v_;i<=MO;i+=v_){const[o,s]=Ho(e,t,i);if(n.isSidewalk(o,s))return i;if(n.isRoad(o,s))return null}return null}function Bv(e,t){return _h(e,.5,t)===null?!1:_h(e,.25,t)!==null||_h(e,.75,t)!==null}function vO(e,t,n,i,o){if(Gn(n[0],n[1],11)>=pO)return null;const s=Math.min(hO,Math.max(uO,e.length*(.4+Gn(n[0],n[1],13)*.3)));if(s>e.length-.4)return null;const r=s/2/e.length,a=r+(1-2*r)*(.3+Gn(n[0],n[1],17)*.4),[c,l]=Ho(e,a,0),[u,h]=Ho(e,a,M_);return o.push({x:c,y:l,angle:Math.atan2(e.ny,e.nx),width:s,depth:M_,zTop:t+fO,zBottom:t+dO,groundZ:i(u,h),color:Math.floor(Gn(n[0],n[1],19)*hd.length),striped:Gn(n[0],n[1],23)<.5}),[a-r,a+r]}function yO(e,t,n,i,o,s){const r=(t[0]+t[1])/2,a=Math.atan2(e.ny,e.nx),[c,l]=Ho(e,r,0),[u,h]=Ho(e,r,sO);if(s.entrances.push({x:c,y:l,angle:a,width:x_,floorZ:n,spawnX:u,spawnY:h}),Gn(i[0],i[1],41)>=rO)return;const f=Gn(i[0],i[1],43)<.5?-1:1,d=r+f*(x_/2+cO)/e.length;if(d<=.02||d>=.98)return;const[p,m]=Ho(e,d,aO);o.isRoad(p,m)||s.signs.push({x:p,y:m,angle:a,color:Math.floor(Gn(i[0],i[1],47)*oO.length)})}function SO(e,t,n,i,o,s){if(Gn(n[0],n[1],29)>=mO)return;const r=1+Math.floor(Gn(n[0],n[1],31)*gO),a=_O/e.length,c=t?t[1]+a*.6:.5-a*(r-1)/2,l=Math.floor(Gn(n[0],n[1],37)*fd.length),u=Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0]);for(let h=0;h<r;h++){const f=c+a*h;if(f<=.05||f>=.95)break;const[d,p]=Ho(e,f,xO);i.isRoad(d,p)||s.push({x:d,y:p,z:o(d,p),angle:u,color:l})}}function kv(e,t,n){const i={awnings:[],flags:[],entrances:[],signs:[]};for(const o of e){if(o.kind!=="commercial_building")continue;const s=o.layers.find(r=>r.role==="ground");s&&Fv(o).forEach((r,a)=>{if(r.length<lO||!Bv(r,t))return;const c=[Math.round(o.x*4)+a*7919,Math.round(o.y*4)],l=vO(r,s.zBottom,c,n,i.awnings);l&&yO(r,l,s.zBottom,c,t,i),SO(r,l,c,t,n,i.flags)})}return i}function EO(e){const t=Math.cos(e.angle),n=Math.sin(e.angle),i=-n*(e.width/2),o=t*(e.width/2),s=e.x+t*e.depth,r=e.y+n*e.depth;return{polygon:[[e.x-i,e.y-o],[e.x+i,e.y+o],[s+i,r+o],[s-i,r-o]],height:e.zTop-e.groundZ,baseHeight:e.zBottom-e.groundZ}}const dd=[54015,16723349,16758531,2278750],Up=[15087942,1920728,16096779,889992,2042167,16347926,16317180,14362487],bl=.24,wO=8,TO=8.5,AO=4.2,Ea=4,Hv=1;function Pn(e,t,n){return nu(e,t,n,73244475,295559667,16)}function bO(e){return e.kind==="commercial_building"||e.kind==="office_building"||e.kind==="station_complex"}function RO(e){let t=e.baseZ;for(const n of e.layers)t=Math.max(t,n.zBottom+n.height);return t}function CO(e,t,n,i){if(t.length<TO)return null;const o=n-e.baseZ-Ea-Hv;if(o<4)return null;const s=e.kind==="commercial_building"?.65:e.kind==="station_complex"?.72:.3;if(Pn(i,Math.round(t.length*10),101)>=s)return null;const r=Math.min(t.length*.72,6.8+Pn(i,1,103)*5.2),a=Math.min(o,4.8+Pn(i,2,107)*3.4),c=e.baseZ+Ea+Math.min(o-a,o*.25),l=(t.a[0]+t.b[0])*.5+t.nx*bl,u=(t.a[1]+t.b[1])*.5+t.ny*bl,h=Math.floor(Pn(i,3,109)*dd.length);return{kind:"led_vision",x:l,y:u,zBottom:c,zTop:c+a,width:r,angleRad:Math.atan2(t.ny,t.nx),variant:h,colorHex:dd[h],cx:e.cx,cy:e.cy}}function PO(e){return e==="commercial_building"?.9:e==="station_complex"?.55:.62}function zv(e,t,n,i){const o=n.a[0]+(n.b[0]-n.a[0])*i.t+n.nx*i.offset,s=n.a[1]+(n.b[1]-n.a[1])*i.t+n.ny*i.offset,r=e==="led_vision"?dd:Up,a=(i.variant%r.length+r.length)%r.length;return{kind:e,x:o,y:s,zBottom:i.zBottom,zTop:i.zBottom+i.height,width:i.width,depth:i.depth,projecting:i.projecting,angleRad:Math.atan2(n.ny,n.nx),variant:a,colorHex:r[a],cx:t.cx,cy:t.cy}}function IO(e,t,n,i,o,s,r){const a=e.kind==="commercial_building"?5:4,c=Math.min(n,10+Pn(i,o+15,227)*14),l=Math.max(2,Math.min(a,Math.floor(c/3.2))),u=.28,h=Math.max(2.1,(c-u*(l-1))/l),f=e.baseZ+Ea,d=e.kind==="commercial_building"?1.15:.95;for(let p=0;p<l;p++){const m=f+p*(h+u);if(m+h>e.baseZ+Ea+n+.1)break;const g=d+Pn(i,o*13+p,239)*.65;r.push(zv("vertical_sign",e,t,{t:s,offset:bl+g*.5,width:.42,depth:g,projecting:!0,zBottom:m,height:h,variant:Math.floor(Pn(i,o*17+p*7+30,233)*Up.length)}))}}function LO(e,t,n){return t.length>=16&&e.kind==="commercial_building"?[.06,.5,.94]:t.length>=9.5?[.08,.92]:[Pn(n,5,223)<.5?.12:.88]}function DO(e,t,n,i,o){if(t.length<AO)return;const s=n-e.baseZ-Ea-Hv;if(s<4.5||Pn(i,4,211)>=PO(e.kind))return;const r=LO(e,t,i);for(let a=0;a<r.length;a++)IO(e,t,s,i,a,r[a],o)}function NO(e,t,n,i,o,s){const r=e.baseZ+s,a=o===0?1.35:1.15;if(r+a>n-.8)return null;const c=o===0?.82:.42;return Pn(i,8+o*3,307+o)>=c?null:zv("facade_banner",e,t,{t:.5,offset:bl,width:Math.min(t.length*.82,5.2+Pn(i,9+o,311)*5.2),zBottom:r,height:a,variant:Math.floor(Pn(i,10+o*5,313)*Up.length)})}function OO(e,t,n,i,o){if(t.length<5.5||n-e.baseZ<6)return;const s=e.kind==="commercial_building"?[3.35,6.2,9.1]:[3.4];for(let r=0;r<s.length;r++){const a=NO(e,t,n,i,r,s[r]);a&&o.push(a)}}function UO(e,t,n){if(!bO(e))return;const i=RO(e);if(i-e.baseZ<wO)return;const o=Fv(e),s=Math.round(e.x*10)*31+Math.round(e.y*10)*17;for(let r=0;r<o.length;r++){const a=o[r];if(!Bv(a,t))continue;const c=s+r*97,l=CO(e,a,i,c);l&&n.push(l),OO(e,a,i,c,n),DO(e,a,i,c,n)}}function FO(e,t){const n=[];for(const i of e)UO(i,t,n);return n}function BO(e){return e.kind==="road"&&e.elevationMode==="ground"}function S_(e,t,n,i,o,s){const r=n==="left"?e.sidewalkLeft:e.sidewalkRight,a=Ce[r]??0;if(a<=0)return;const c=hn(t),l=c-o*2;if(l<0)return;const u=Math.max(1,Math.floor(l/i)+1),h=u>1?l/(u-1):0,f=n==="left"?1:-1;for(let d=0;d<u;d++){const p=u>1?o+h*d:c/2,{point:m,tangent:g}=Ze(t,p);s.push({edgeId:e.id,side:n,cx:m[0],cy:m[1],tx:g[0],ty:g[1],nx:-g[1]*f,ny:g[0]*f,curbOffset:un[e.roadProfile]*.5,sidewalkWidth:a,pattern:r})}}function Gv(e,t,n){const i=po(e.nodes,e.edges),o=[];for(const s of e.edges){if(!BO(s))continue;const r=i.edges.get(s.id)?.base;!r||r.length<2||(S_(s,r,"left",t,n,o),S_(s,r,"right",t,n,o))}return o}function Fp(e,t,n=0){const i=e.curbOffset+t;return{x:e.cx+e.nx*i+e.tx*n,y:e.cy+e.ny*i+e.ty*n}}const kO=2.8,HO=8,Wv=.15,Vv=.02,zO=.25;function GO(e){if(!Cp(e))return null;const t=e.collisionParts[0]??{x:e.x,y:e.y,w:e.w,d:e.d};return Math.min(t.w,t.d)<HO?null:{x:t.x+t.w/2-kO,y:t.y,z:bp(e),groundZ:e.baseZ}}function WO(e,t,n,i){const o=[];for(const s of e){const r=GO(s);r&&o.push(r)}for(const s of t){const r=Fp(s,s.sidewalkWidth*zO),a=n(r.x,r.y);o.push({x:r.x,y:r.y,z:a+Wv+Vv,groundZ:a})}return i?o.filter(s=>s.x>=i.minX&&s.x<=i.maxX&&s.y>=i.minY&&s.y<=i.maxY):o}function VO(e,t){return(n,i)=>e(n,i)+(t.isSidewalk(n,i)?Wv+Vv:Yv)}const wc=6,XO=1.5,Xv=9,Yv=.02,Qi=20;function YO(e){const t=new Map;return e.forEach((n,i)=>{for(const o of n.collisionParts)$O(t,{building:i,x:o.x,y:o.y,hw:o.w/2,hd:o.d/2})}),t}function $O(e,t){const n=Xv,i=Math.floor((t.x+t.hw+n)/Qi),o=Math.floor((t.y+t.hd+n)/Qi);for(let s=Math.floor((t.x-t.hw-n)/Qi);s<=i;s++)for(let r=Math.floor((t.y-t.hd-n)/Qi);r<=o;r++){const a=`${s},${r}`,c=e.get(a);c?c.push(t):e.set(a,[t])}}function KO(e,t,n){const i=new Set;for(const o of n){const s=Math.hypot(Math.max(0,Math.abs(e-o.x)-o.hw),Math.max(0,Math.abs(t-o.y)-o.hd));if(s<XO)return!1;s<=Xv&&i.add(o.building)}return i.size>=2}function qO(e,t,n,i){const o=YO(e),s=[],r=(a,c,l)=>(!i||a>=i.minX&&a<=i.maxX&&c>=i.minY&&c<=i.maxY)&&!t.isRoad(a,c)&&!t.isSidewalk(a,c)&&KO(a,c,l);for(const[a,c]of o){const[l,u]=a.split(",").map(Number);for(let h=l*Qi+wc/2;h<(l+1)*Qi;h+=wc)for(let f=u*Qi+wc/2;f<(u+1)*Qi;f+=wc){if(!r(h,f,c))continue;const d=n(h,f);s.push({x:h,y:f,z:d+Yv,groundZ:d})}}return s}const Be={x:-Math.SQRT1_2,y:-Math.SQRT1_2},yn=.55,$v={dirX:Be.x,dirY:Be.y,lengthPerMeter:yn};function E_(e,t,n){return(t[0]-e[0])*(n[1]-e[1])-(t[1]-e[1])*(n[0]-e[0])}function Bp(e){const t=[...e].sort((o,s)=>o[0]-s[0]||o[1]-s[1]);if(t.length<=2)return t;const n=[];for(const o of t){for(;n.length>=2&&E_(n[n.length-2],n[n.length-1],o)<=0;)n.pop();n.push(o)}const i=[];for(let o=t.length-1;o>=0;o--){const s=t[o];for(;i.length>=2&&E_(i[i.length-2],i[i.length-1],s)<=0;)i.pop();i.push(s)}return n.slice(0,-1).concat(i.slice(0,-1))}function Rl(e,t,n=0){const i=o=>{const s=Math.max(0,o)*yn;return e.map(([r,a])=>[r+Be.x*s,a+Be.y*s])};return Bp([...i(n),...i(t)])}function pr(e){const n=e.layers.reduce((i,o)=>Math.max(i,o.zBottom+o.height),0)+(e.roofHeight??0);return e.footprintPolygon&&e.footprintPolygon.length>=3?[{polygon:Bp(e.footprintPolygon),height:n}]:e.footprintShape==="rounded_barrel"?[{polygon:Sp(e.x,e.y,e.w,e.d),height:n}]:e.collisionParts.map(i=>({polygon:eM(i.x,i.y,i.w,i.d),height:n}))}function ZO(e){const t=-Be.x*yn,n=-Be.y*yn,i=e/Math.hypot(t,1,n);return{x:t*i,y:i,z:n*i}}const Vo=.085;function Kv(e,t,n,i){let o=!0;const s=[0,0,0];for(let r=0;r<3;r++){const a=e[t+r*3],c=e[t+r*3+2],l=e[t+r*3+1]-n(a,c);l<i&&(o=!1),s[r]=l}return o?s:null}function kp(e,t,n,i){const o=[];for(let s=0;s+8<e.length;s+=9){const r=Kv(e,s,t,n);if(r)for(let a=0;a<3;a++){const c=r[a]*yn,l=e[s+a*3]+Be.x*c,u=e[s+a*3+2]+Be.y*c;o.push(l,t(l,u)+Vo,u),i?.push(r[a])}}return new Float32Array(o)}const sa=.55,gn=new Float64Array(8),_n=new Float64Array(8),Ts=new Int32Array(8),ra=new Int32Array(16);function JO(e,t,n,i,o){return(e[i]-e[n])*(t[o]-t[n])-(t[i]-t[n])*(e[o]-e[n])}function QO(){for(let e=0;e<8;e++)Ts[e]=e;for(let e=1;e<8;e++){const t=Ts[e],n=gn[t],i=_n[t];let o=e-1;for(;o>=0;){const s=Ts[o],r=gn[s];if(r<n||r===n&&_n[s]<=i)break;Ts[o+1]=s,o--}Ts[o+1]=t}}function w_(e,t,n,i){let o=0,s=e;for(;s!==t;){const r=Ts[s];for(;o>=2&&JO(gn,_n,ra[i+o-2],ra[i+o-1],r)<=0;)o--;ra[i+o++]=r,s+=n}return o}function g7(e,t,n,i,o,s,r,a,c,l=$v){const u=Math.cos(o),h=Math.sin(o),f=s*.5,d=r*.5,p=Math.max(0,a)*l.lengthPerMeter,m=Math.max(0,c)*l.lengthPerMeter,g=l.dirX*p,_=l.dirY*p,x=l.dirX*m,v=l.dirY*m,M=n+u*f-h*d,b=i+h*f+u*d,w=n+u*f+h*d,A=i+h*f-u*d,C=n-u*f+h*d,S=i-h*f-u*d,y=n-u*f-h*d,P=i-h*f+u*d;gn[0]=M+g,_n[0]=b+_,gn[1]=w+g,_n[1]=A+_,gn[2]=C+g,_n[2]=S+_,gn[3]=y+g,_n[3]=P+_,gn[4]=M+x,_n[4]=b+v,gn[5]=w+x,_n[5]=A+v,gn[6]=C+x,_n[6]=S+v,gn[7]=y+x,_n[7]=P+v,QO();const I=w_(0,8,1,0),L=w_(7,-1,-1,8);let U=0;for(let X=0;X<I-1;X++){const k=ra[X];e[U]=gn[k],t[U]=_n[k],U++}for(let X=0;X<L-1;X++){const k=ra[8+X];e[U]=gn[k],t[U]=_n[k],U++}const V=e[U-1],H=t[U-1];for(let X=U;X<8;X++)e[X]=V,t[X]=H;return U}const qv=20;function Zv(e,t){return(t+32768)*65536+(e+32768)}function pd(e,t,n){let i=!1;for(let o=0,s=e.length-1;o<e.length;s=o++){const r=e[o][0],a=e[o][1],c=e[s][0],l=e[s][1];a>n!=l>n&&t<(c-r)*(n-a)/(l-a)+r&&(i=!i)}return i}function jO(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(let s=0;s<e.length;s++){const r=e[s][0],a=e[s][1];r<t&&(t=r),r>n&&(n=r),a<i&&(i=a),a>o&&(o=a)}return{poly:e,minX:t,maxX:n,minY:i,maxY:o}}function tU(e,t){const n=qv,i=jO(t),o=Math.floor(i.minX/n),s=Math.floor(i.maxX/n),r=Math.floor(i.minY/n),a=Math.floor(i.maxY/n);for(let c=r;c<=a;c++)for(let l=o;l<=s;l++){const u=Zv(l,c),h=e.get(u);h?h.push(i):e.set(u,[i])}}function eU(e,t,n){return t<e.minX||t>e.maxX||n<e.minY||n>e.maxY?!1:pd(e.poly,t,n)}function Jv(e){const t=qv,n=new Map;let i=0;for(let o=0;o<e.length;o++){const s=e[o];s.length<3||(i++,tU(n,s))}return{polygonCount:i,isShadowedAt(o,s){const r=n.get(Zv(Math.floor(o/t),Math.floor(s/t)));if(!r)return!1;for(let a=0;a<r.length;a++)if(eU(r[a],o,s))return!0;return!1}}}const T_=.12,nU=5,ji=4;function Qv(e,t,n,i){const o=e[t],s=e[t+2],r=e[t+3],a=e[t+5],c=e[t+6],l=e[t+8],u=n-c,h=i-l,f=(a-l)*(o-c)+(c-r)*(s-l);if(Math.abs(f)<1e-12)return null;const d=1/f,p=((a-l)*u+(c-r)*h)*d;if(p<-1e-6)return null;const m=((l-s)*u+(o-c)*h)*d;if(m<-1e-6)return null;const g=1-p-m;return g<-1e-6?null:p*e[t+1]+m*e[t+4]+g*e[t+7]}function iU(e,t,n,i){return Qv(e,t,n,i)!==null}function oU(e,t,n){for(let i=0;i<9;i+=3)if(e[t+i+1]-n.meshHeightAt(e[t+i],e[t+i+2])>nU)return!1;return!0}function zo(e,t){return(e+32768)*65536+(t+32768)}const In=16;function A_(e,t,n,i){const o=Math.floor(Math.min(n[i],n[i+3],n[i+6])/ji),s=Math.floor(Math.max(n[i],n[i+3],n[i+6])/ji),r=Math.floor(Math.min(n[i+2],n[i+5],n[i+8])/ji),a=Math.floor(Math.max(n[i+2],n[i+5],n[i+8])/ji);for(let c=r;c<=a;c++)for(let l=o;l<=s;l++){const u=zo(l,c),h=e.get(u);h?h.push(t,i):e.set(u,[t,i])}}const sU=.65;function jv(e,t,n,i,o,s){const r=o-n,a=s-i,c=r*r+a*a;if(c<1e-8){const f=e-n,d=t-i;return{t:0,distSq:f*f+d*d}}const l=Math.max(0,Math.min(1,((e-n)*r+(t-i)*a)/c)),u=e-(n+r*l),h=t-(i+a*l);return{t:l,distSq:u*u+h*h}}function rU(e,t,n,i,o,s){return jv(e,t,n,i,o,s).distSq}function b_(e,t,n,i,o=1/0){const s=t.get(zo(Math.floor(n/ji),Math.floor(i/ji)));if(!s)return null;let r=null;for(let a=0;a<s.length;a+=2){const c=Qv(e[s[a]],s[a+1],n,i);c!==null&&c<=o&&(r===null||c>r)&&(r=c)}return r}function ty(e,t,n,i,o,s){const r=Math.floor(t/In),a=Math.floor(n/In),c=Math.floor(i/In),l=Math.floor(o/In);for(let u=c;u<=l;u++)for(let h=r;h<=a;h++){const f=zo(h,u),d=e.get(f);d?d.push(s):e.set(f,[s])}}function aU(e){if(e.length===0)return null;const t=new Map;for(const n of e){const i=n.w*.5+2,o=n.d*.5+2;ty(t,n.x-i,n.x+i,n.y-o,n.y+o,n)}return t}function R_(e){if(e.length===0)return null;const t=new Map;for(const n of e){const i=Math.min(n.x0,n.x1)-2,o=Math.max(n.x0,n.x1)+2,s=Math.min(n.y0,n.y1)-2,r=Math.max(n.y0,n.y1)+2;ty(t,i,o,s,r,n)}return t}function cU(e,t,n,i,o){if(!e)return!1;for(const s of e)if(i>=s.zBottom-.5&&i<s.zTop&&Math.abs(t-s.x)<s.w*.5+o&&Math.abs(n-s.y)<s.d*.5+o)return!0;return!1}function lU(e,t,n,i,o){if(!e)return!1;for(const s of e)if(i>=s.zBottom-.5&&i<s.zTop-.15&&rU(t,n,s.x0,s.y0,s.x1,s.y1)<o)return!0;return!1}function uU(e,t,n,i,o){if(!e)return!1;for(const s of e){const{t:r,distSq:a}=jv(t,n,s.x0,s.y0,s.x1,s.y1);if(a>=o)continue;const c=s.zBottom+((s.zBottom1??s.zBottom)-s.zBottom)*r,l=s.zTop+((s.zTop1??s.zTop)-s.zTop)*r;if(i>=c-.5&&l>i+sU)return!0}return!1}function hU(e,t,n,i,o){if(!e)return[];const s=Math.floor(t/In),r=Math.floor(n/In),a=Math.floor(i/In),c=Math.floor(o/In),l=new Set;for(let u=a;u<=c;u++)for(let h=s;h<=r;h++){const f=e.get(zo(h,u));if(f)for(const d of f)l.add(d)}return Array.from(l)}function xh(e,t,n=[],i=[],o,s=[]){const r=new Map,a=new Map;for(let f=0;f<e.length;f++){const d=e[f];for(let p=0;p+9<=d.length;p+=9)oU(d,p,t)?A_(r,f,d,p):A_(a,f,d,p)}const c=aU(i),l=R_(n),u=R_(s),h=(f,d)=>{const p=b_(e,r,f,d),m=o?o(f,d):null;return p===null?m:m===null?p:Math.max(p,m)};return{viaductBarriers:n,viaductPillars:i,retainingWalls:s,heightAt(f,d){return h(f,d)},heightAtForZ(f,d,p){const m=h(f,d),g=b_(e,a,f,d,p+1.5);return g!==null&&(m===null||g>m)?g:m},isViaductBlocked(f,d,p,m){if(!c&&!l)return!1;const g=zo(Math.floor(f/In),Math.floor(d/In));if(c&&cU(c.get(g),f,d,p,m))return!0;if(l){const _=m+.18;if(lU(l.get(g),f,d,p,_*_))return!0}return!1},isRetainingWallBlocked(f,d,p,m){if(!u)return!1;const g=zo(Math.floor(f/In),Math.floor(d/In)),_=m+.15;return uU(u.get(g),f,d,p,_*_)},getRetainingWallsNear(f,d,p,m){return hU(u,f,d,p,m)},contains(f,d){const p=r.get(zo(Math.floor(f/ji),Math.floor(d/ji)));if(!p)return!1;for(let m=0;m<p.length;m+=2)if(iU(e[p[m]],p[m+1],f,d))return!0;return!1}}}const C_=new WeakMap;function fU(e){return ey(e).index}function ir(e){return ey(e).surfaces}function ey(e){const t=C_.get(e);if(t&&t.terrainCells===e.terrainCells&&t.chunksX===e.spec.chunksX&&t.nodes===e.nodes&&t.edges===e.edges&&t.tileRoles===e.tileRoles)return t;const n=Qe(e),i=KM(e.nodes,e.edges,e.terrainCells,e.spec.chunksX,n),o=e.tileRoles,r=typeof e.spec.chunksY=="number"&&typeof e.spec.seed=="number"?mv(e):null,a=r||o?(d,p)=>{const m=Math.floor(d/de),g=Math.floor(p/de);if(r){const x=r[g]?.[m];return x!=="plaza"&&x!=="park"?null:n.meshHeightAt(d,p)+T_}const _=o?.[`${m},${g}`];return _!=="plaza"&&_!=="park"?null:n.meshHeightAt(d,p)+T_}:void 0,c=xh([i.layer1RoadVertices,i.layer1SidewalkVertices],n,i.viaductBarriers,i.viaductPillars,a,i.retainingWalls),l=xh([i.layer1RoadVertices],n),u=xh([i.layer1SidewalkVertices],n),h={isRoad:(d,p)=>(l.contains?.(d,p)??!1)&&!(u.contains?.(d,p)??!1),isSidewalk:(d,p)=>u.contains?.(d,p)??!1,sidewalkHeightAt:(d,p)=>u.heightAt(d,p)},f={terrainCells:e.terrainCells,chunksX:e.spec.chunksX,nodes:e.nodes,edges:e.edges,tileRoles:e.tileRoles,index:c,surfaces:h};return C_.set(e,f),f}function ny(e){const t=e.terrainCells.length>0?Qe(e):void 0,n=e.terrainCells.length>0?fU(e):null;return(i,o)=>{const s=t?t.meshHeightAt(i,o):0,r=n?.heightAt(i,o)??null;return r!==null&&r>s?r:s}}const dU={awnings:[],flags:[],entrances:[],signs:[]},pU=[],P_=new WeakMap;function iy(e){const t=P_.get(e);if(t)return t;const n=e.terrainCells.length>0?Qe(e):void 0,{buildings:i,parkingLots:o}=Da(e,{includeVisualDetails:!1,cachedSurface:n,cachedCarriagewayMask:pu(e,n)}),r={plan:kv(i,ir(e),ny(e)),parkingLots:o};return P_.set(e,r),r}function oy(e){return e.terrainCells.length===0?dU:iy(e).plan}function _7(e){return e.terrainCells.length===0?pU:iy(e).parkingLots}const I_=4.8,mU=4.6*4.6;function gU(e,t,n){return nu(e,t,n,668265263,374761393,15)}function _U(e,t,n,i,o,s){return s?s(e,t)&&s(e-n*o,t-i*o)&&s(e+n*o,t+i*o):!0}function xU(e,t,n){for(const i of n){const o=i.x-e,s=i.y-t;if(o*o+s*s<mU)return!0}return!1}function MU(e,t,n,i,o){if(t<=.08)return;const s=Math.cos(e.angle),r=Math.sin(e.angle),a=-r,c=s,l=Math.atan2(c,a),u=I_*.5;for(const h of[-8.4,-3.2,3.2,8.4]){const f=e.x+a*h+s*.2,d=e.y+c*h+r*.2;_U(f,d,a,c,u,i)&&(xU(f,d,o)||o.push({x:f,y:d,z:n(f,d),angleRad:l,length:I_}))}}function vU(e,t,n){const i=[];for(let o=0;o<e.length;o++){const s=e[o],r=gU(Math.round(s.x*10),Math.round(s.y*10),o+7);MU(s,r,t,n,i)}return i}const yU={noon:0,dusk:.8,night:1};function SU(e){return cu(e,yU)}const EU={noon:1,dusk:.55,night:.22};function wU(e){return cu(e,EU)}const TU=3.4,L_=2.5,AU=.42,Mh=[1,.82,.52],bU=1.05;function Tc(e){return Number.isInteger(e)?`${e}.0`:`${e}`}const RU=`
vec3 winCell = floor(vec3(wp.x / ${Tc(L_)}, wp.z / ${Tc(L_)}, wp.y / ${Tc(TU)}));
float winHash = fract(sin(winCell.x * 12.9898 + winCell.y * 78.233 + winCell.z * 37.719) * 43758.5453);
float windowLit = step(winHash, ${Tc(AU)});
`,CU=3,PU=1,IU=4,vh=.26,LU=[.62,.5,.32],sy=1.2,DU=2.2,NU=.8,D_=.05,ry=.05;function OU(e){const t=e.length;if(t<3)return[];let n=0;for(let o=0;o<t;o++){const s=e[o],r=e[(o+1)%t];n+=s[0]*r[1]-r[0]*s[1]}const i=n>0?1:-1;return e.map((o,s)=>{const r=e[(s+1)%t],a=Math.hypot(r[0]-o[0],r[1]-o[1]),c=a>0?(r[0]-o[0])/a:0,l=a>0?(r[1]-o[1])/a:0;return{ax:o[0],ay:o[1],dx:c,dy:l,nx:l*i,ny:-c*i,len:a}})}function UU(e,t,n,i){if(e.len<=0)return;const o=Math.max(1,Math.round(e.len/t.spacing));for(let s=0;s<o;s++){const r=(s+.5)/o*e.len,a=e.ax+e.dx*r+e.nx*t.offset,c=e.ay+e.dy*r+e.ny*t.offset;i.push({...wa(a,c,n(a,c)+ry,t.radius,t.rgb),group:t.group})}}const FU=[Mh[0]*vh,Mh[1]*vh,Mh[2]*vh];function BU(e,t){const n={radius:CU,offset:PU,spacing:IU,rgb:FU,group:"spill"},i=[];for(const o of OU(e))UU(o,n,t,i);return i}function ay(e,t,n,i,o,s){const r=Math.cos(n),a=Math.sin(n),c=-a,l=r,u=s+ry,h=D_,f=D_+o,d=i/2,p=Math.min(NU,i/4),m=[-d,-d+p,d-p,d],g=(x,v)=>[e+c*x+r*v,t+l*x+a*v,u];return[[0,1,0,0],[1,1,0,0],[1,0,0,0]].map((x,v)=>({corners:[g(m[v],h),g(m[v+1],h),g(m[v+1],f),g(m[v],f)],rgb:LU,pool:!1,cornerScale:x,group:"shop"}))}function kU(e){return ay(e.x,e.y,e.angle,e.width,e.depth+sy,e.groundZ)}function HU(e,t){return ay(e.x,e.y,e.angle,e.width+sy,DU,t)}const zU=5,N_=1.5,cy=.06,GU=[1,.78,.45],WU=5.5,VU=2.6,ly=.04;function XU(e){return[(e>>16&255)/255,(e>>8&255)/255,(e&255)/255]}function YU(e){const t=[e>>16&255,e>>8&255,e&255].map(i=>i/255),n=Math.max(.001,...t);return t.map(i=>Math.min(1,.25+i/n*.75))}function wa(e,t,n,i,o){return{corners:[[e-i,t-i,n],[e+i,t-i,n],[e+i,t+i,n],[e-i,t+i,n]],rgb:o,pool:!0}}function $U(e,t){const n=e.x+Math.cos(e.rotationRad)*N_,i=e.y+Math.sin(e.rotationRad)*N_;return wa(n,i,t(n,i)+cy,zU,GU)}function KU(e,t){const n=e.angleRad??0,i=Math.cos(n),o=Math.sin(n),s=e.width/2,r=e.depth/2+ly,a=XU(e.colorHex),c=e.zBottom,l=e.zBottom+e.height,u=[];for(const f of[1,-1]){const d=e.x-o*r*f,p=e.y+i*r*f,m=[d-i*s*f,p-o*s*f,c],g=[d+i*s*f,p+o*s*f,c];u.push({corners:[m,g,[g[0],g[1],l],[m[0],m[1],l]],rgb:a,pool:!1})}const h=t(e.x,e.y)+cy;return u.push(wa(e.x,e.y,h,WU,a)),u.push(wa(e.x,e.y,h,VU,a)),u}const qU=1;function ZU(e){const{facing:t,width:n,depth:i}=Dv(e),o=n/2,s=i/2+ly,r=-t[1],a=t[0],c=e.x+t[0]*s,l=e.y+t[1]*s,u=e.z+qU,h=e.z+e.h,f=[c-r*o,l-a*o,u],d=[c+r*o,l+a*o,u];return{corners:[f,d,[d[0],d[1],h],[f[0],f[1],h]],rgb:YU(e.colorHex??14870768),pool:!1}}const uy=1.4,hy=16,fy=12,md=5,dy=3.5,x7=[1,.96,.85],M7=[1,.12,.1],v7=1.35,y7=1.25,gd=.25,S7=90;function JU(e,t){return Yn(.68,.94,t)/(1+.035*e*e)*Yn(1.2,2.2,e)}function QU(e,t){return Yn(.55,.9,-t)/(1+.25*e*e)*Yn(1,1.6,e)}function py(e,t){return Yn(1,1-gd,e)*Yn(1,1-gd,Math.abs(t*2-1))}function E7(e,t){const n=e*hy,i=(t*2-1)*fy,o=Math.hypot(n,i);return o<1e-6?0:JU(o,n/o)*py(e,t)}function w7(e,t){const n=e*md,i=(t*2-1)*dy,o=Math.hypot(n,i);return o<1e-6?0:QU(o,-n/o)*py(e,t)}function T7(e,t,n=1,i=1,o=0){const s=Math.cos(e.angle),r=Math.sin(e.angle),a=hy*n,c=e.length/2-uy+a/2;return t.x=e.x+s*c-r*o,t.y=e.y+r*c+s*o,t.heading=e.angle,t.length=a,t.width=fy*2*i,t}function A7(e,t){const n=Math.cos(e.angle),i=Math.sin(e.angle),o=e.length/2-uy+md/2;return t.x=e.x-n*o,t.y=e.y-i*o,t.heading=e.angle+Math.PI,t.length=md,t.width=dy*2,t}const jU=10,tF=6,eF=8;function _u(e,t,n,i){const o=(e*2-1)*n,s=(t*2-1)*n,r=Math.hypot(o,s),a=r/n,c=Yn(1,1-gd,a);return r<1e-6?i(0,1)*c:i(r,o/r)*c}function b7(e,t){return _u(e,t,jU,(n,i)=>Yn(.8,.97,Math.abs(i))/(1+.03*n*n)*Yn(.6,1.4,n))}function R7(e,t){return _u(e,t,tF,n=>Yn(.3,.9,n)/(1+.08*n*n))}function C7(e,t){return _u(e,t,eF,n=>1/(1+.05*n*n))}const my=5,O_=1,nF=2.5,U_=.5,F_=.55;function iF(e,t){return _u(e,t,my,n=>1/(1+.15*n*n))}const oF=4,P7=6,B_=4.5,I7=40;function L7(e,t){return e>=oF&&t>.001}function D7(e,t){return t.x=B_*Math.sin(e*.53)*Math.cos(e*.21),t.y=B_*Math.sin(e*.37+1.3),t}const sF=30,k_=12,rF=15,aF=.5,cF=1.5,lF=5.6,uF=5.6,hF=14,H_=.18,Cl=1.8,z_=.1,Pl=.7,Hp=.3,fF=.15,G_=10,dF=1.75,pF=[.3,.22,.14],mF=[.25,.3,.36],gF=.07,_F=[.78,.72,.6],xF=[.74,.8,.88];function MF(e){let t=2166136261;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return t^=t>>>16,t=Math.imul(t,2246822507),t^=t>>>13,(t>>>0)/4294967295}function W_(e,t,n,i,o){const s=n==="left"?e.sidewalkLeft:e.sidewalkRight;if((Ce[s]??0)<cF)return;const r=hn(t),a=un[e.roadProfile],c=a*.5+aF,l=a>=hF?uF:lF,u=n==="left"?1:-1,h=k_+(n==="right"?rF:0);for(let f=h;f<=r-k_+1e-9;f+=sF){const{point:d,tangent:p}=Ze(t,f),m=-p[1]*u,g=p[0]*u,_=d[0]+m*c,x=d[1]+g*c;o.push({edgeId:e.id,side:n,along:f,x:_,y:x,z:i(_,x),angle:Math.atan2(-g,-m),height:l,headX:_-m*Cl,headY:x-g*Cl})}}function V_(e,t){const n=po(e.nodes,e.edges),i=(e.objects??[]).filter(r=>r.kind==="lamp"),o=G_*G_,s=[];for(const r of e.edges){if(r.kind!=="road"||r.elevationMode!=="ground")continue;const a=n.edges.get(r.id)?.base;!a||a.length<2||(W_(r,a,"left",t,s),W_(r,a,"right",t,s))}return s.filter(r=>i.every(a=>(a.x-r.x)**2+(a.y-r.y)**2>o))}function aa(e,t,n,i,o){const s=Math.cos(n)*(i/2),r=Math.sin(n)*(i/2),a=-Math.sin(n)*(o/2),c=Math.cos(n)*(o/2);return[[e-s-a,t-r-c],[e+s-a,t+r-c],[e+s+a,t+r+c],[e-s+a,t-r+c]]}function gy(e){const t=e.height,n=Cl+Pl/2,i=Math.cos(e.angle),o=Math.sin(e.angle);return[{polygon:aa(e.x,e.y,e.angle,H_,H_),z0:0,z1:t,kind:"pole"},{polygon:aa(e.x+i*n/2,e.y+o*n/2,e.angle,n,z_),z0:t-z_,z1:t,kind:"arm"},{polygon:aa(e.headX,e.headY,e.angle,Pl,Hp),z0:t-fF,z1:t+.02,kind:"luminaire"}]}function vF(e){const[t,n,i]=gy(e),o=Cl+Pl/2,s=Math.cos(e.angle),r=Math.sin(e.angle),a=aa(e.x+s*o/2,e.y+r*o/2,e.angle,o,Hp);return[{polygon:t.polygon,height:t.z1},{polygon:a,baseHeight:i.z0,height:n.z1}]}function yF(e,t){const n=MF(e.edgeId)>=.45,i=n?mF:pF,o=n?xF:_F,s=wa(e.headX,e.headY,t(e.headX,e.headY)+gF,e.height*dF,i),r=e.z+e.height+.03,a=aa(e.headX,e.headY,e.angle,Pl*.9,Hp*.8),c={corners:[[a[0][0],a[0][1],r],[a[1][0],a[1][1],r],[a[2][0],a[2][1],r],[a[3][0],a[3][1],r]],rgb:o,pool:!1};return[s,c]}const si=20;function _y(e,t){return(t+32768)*65536+(e+32768)}function SF(e,t,n,i,o){const s=i-t,r=o-n;let a=0,c=1;for(let l=0;l<e.length;l++){const u=e[l],h=e[(l+1)%e.length],f=h[0]-u[0],d=h[1]-u[1],p=f*(n-u[1])-d*(t-u[0]),m=f*r-d*s;if(m===0){if(p<0)return!1}else m>0?a=Math.max(a,-p/m):c=Math.min(c,-p/m);if(a>c)return!1}return!0}function EF(e,t){let n=Number.POSITIVE_INFINITY,i=Number.NEGATIVE_INFINITY,o=Number.POSITIVE_INFINITY,s=Number.NEGATIVE_INFINITY;for(const[r,a]of t.poly)n=Math.min(n,r),i=Math.max(i,r),o=Math.min(o,a),s=Math.max(s,a);for(let r=Math.floor(o/si);r<=Math.floor(s/si);r++)for(let a=Math.floor(n/si);a<=Math.floor(i/si);a++){const c=_y(a,r),l=e.get(c);l?l.push(t):e.set(c,[t])}}const cn=new Float64Array(6);function X_(e,t,n,i){if(t===0){cn[i]=Number.POSITIVE_INFINITY,cn[i+1]=Number.POSITIVE_INFINITY,cn[i+2]=0;return}const o=t>0?n+1:n;cn[i]=(o*si-e)/t,cn[i+1]=si/Math.abs(t),cn[i+2]=Math.sign(t)}function wF(e,t,n,i,o){let s=Math.floor(e/si),r=Math.floor(t/si);const a=Math.abs(Math.floor(n/si)-s)+Math.abs(Math.floor(i/si)-r);X_(e,n-e,s,0),X_(t,i-t,r,3);for(let c=0;c<=a;c++){if(o(s,r))return!0;cn[0]<cn[3]?(cn[0]+=cn[1],s+=cn[2]):(cn[3]+=cn[4],r+=cn[5])}return!1}function TF(e,t){const n=new Map;let i=0,o=0;for(const h of e){const f=Bp(h.polygon);if(f.length<3||h.height<=0)continue;const d={poly:f,base:Math.max(0,h.baseHeight??0),top:h.height,stamp:-1};EF(n,d),i=Math.max(i,d.top),o++}let s=0,r=0,a=0,c=0,l=0;const u=(h,f)=>{const d=n.get(_y(h,f));if(!d)return!1;for(const p of d)if(p.stamp!==s&&(p.stamp=s,SF(p.poly,r-c*p.base,a-l*p.base,r-c*p.top,a-l*p.top)))return!0;return!1};return{polygonCount:o,isShadowedAt(h,f){return t.strength<=0||o===0?!1:(s++,r=h,a=f,c=t.dirX*t.lengthPerMeter,l=t.dirY*t.lengthPerMeter,wF(h,f,h-c*i,f-l*i,u))}}}function AF(e,t,n){const i=[];for(let o=0;o+8<e.length;o+=9){const s=Kv(e,o,t,n);if(!s)continue;const r=s[0]+s[1]+s[2],a=[[e[o],e[o+2]],[e[o+3],e[o+5]],[e[o+6],e[o+8]]];i.push({polygon:a,height:r/3,baseHeight:r/3})}return i}const bF=1,RF=.3,CF=.6,PF=.9,IF=2,LF=1,DF=.12,NF=.012,OF=1.8,Y_=3;function UF(e,t){const n=[];let i=[],o="",s={x:Number.NaN,y:Number.NaN};for(const r of e){const a=`${r.edgeId}:${r.side}`,c=Fp(r,r.sidewalkWidth/2),l=r.sidewalkWidth>=IF&&t.isSidewalk(c.x,c.y),u=Math.hypot(c.x-s.x,c.y-s.y),h=Number.isNaN(u)||u>OF;(a!==o||!l||h)&&(i.length>=Y_&&n.push(i),i=[],o=a),l&&i.push(r),s=c}return i.length>=Y_&&n.push(i),n}function xy(e){const t=Math.cos(e.angle)*(e.length/2),n=Math.sin(e.angle)*(e.length/2),i=-Math.sin(e.angle)*(e.width/2),o=Math.cos(e.angle)*(e.width/2);return[[e.x-t-i,e.y-n-o],[e.x+t-i,e.y+n-o],[e.x+t+i,e.y+n+o],[e.x-t+i,e.y-n+o]]}function FF(e,t){return e?{kind:"dot",length:CF,width:PF}:{kind:"line",length:t+.02,width:RF}}function BF(e,t,n,i,o){const s=e.map(a=>Fp(a,a.sidewalkWidth/2)),r=(a,c,l)=>(t.sidewalkHeightAt?.(a,c)??l??n(a,c)+DF)+NF;for(let a=0;a<e.length;a++){const c=e[a],l=s[a];if(o&&!o.has(`${Math.floor(l.x/fe)},${Math.floor(l.y/fe)}`))continue;const u=s[a+1]??s[a-1],h=Math.hypot(u.x-l.x,u.y-l.y),f=a===0||a===e.length-1,d=Math.atan2(c.ty,c.tx),p={...l,angle:d,...FF(f,h)},m=xy(p);if(m.some(([_,x])=>t.isRoad?.(Math.fround(_),Math.fround(x))))continue;const g=t.sidewalkHeightAt?.(l.x,l.y)??null;i.push({...p,z:r(l.x,l.y,g),zCorners:m.map(([_,x])=>r(_,x,g))})}}function kF(e,t,n,i){const o=[],s=Gv(e,bF,LF);for(const r of UF(s,t))BF(r,t,n,o,i);return o}const zp=62,Ta=80,$_=.35,My=.7,vy=3,HF=5,zF=2,GF=30,WF=34,yy=2;function Sy(e,t){const n=Math.max(2,e.cycleSec);return((t-e.phaseOffsetSec)%n+n)%n}function K_(e){return Math.abs(Math.cos(e))>=Math.abs(Math.sin(e))}function Ey(e,t){const n=Math.max(2,e.cycleSec);if(e.isScramble){const o=yy*(n/Ta);return K_(t)?[0,n*$_-o]:[n*$_,n*My-o]}const i=n/zp;return K_(t)?[zF*i,GF*i]:[WF*i,n]}function VF(e,t,n){const i=Sy(e,t),[o,s]=Ey(e,n);return i<o||i>=s?"red":i>=s-Math.min(vy,(s-o)/3)?"yellow":"green"}function XF(e,t){const n=Math.max(2,e.cycleSec);if(e.isScramble){const s=yy*(n/Ta);return[n*My,n-s]}const[i,o]=Ey(e,t+Math.PI/2);return[i,o-Math.min(vy,(o-i)/3)]}function Qc(e,t,n){const i=Sy(e,t),[o,s]=XF(e,n);return i<o||i>=s?"stop":i>=s-Math.min(HF,(s-o)/2)?"blink":"walk"}function N7(e,t){return e.isScramble?Qc(e,t,0)==="walk"?"scramble":"none":Qc(e,t,Math.PI/2)==="walk"?"piyo":Qc(e,t,0)==="walk"?"kakko":"none"}const YF=5.6,Aa=5.3,Hn=5,$F=2,KF=6,or=2.45,sr=2.95;function q_(e,t,n,i,o){const[s,r]=n.dir,a=-r*i,c=s*i,l=i===1?n.sidewalkPlus:n.sidewalkMinus,u=n.halfWidth+l*.5,h=n.mouth[0]+a*u,f=n.mouth[1]+c*u,d=Math.min(KF,Math.max($F,n.halfWidth*.6+l*.5)),p=Math.atan2(r,s);return{nodeId:e,timing:t,x:h,y:f,z:o(h,f),armAngle:Math.atan2(-c,-a),armLength:d,headX:h-a*d,headY:f-c*d,facing:p,vehicleHeading:p+Math.PI,roadHeading:p}}function qF(e,t,n,i,o,s){e.push(q_(t,n,i,1,s));const r=o.get(i.edgeId)?.roadProfile;r&&mM.has(r)&&i.sidewalkMinus>0&&e.push(q_(t,n,i,-1,s))}function ZF(e,t,n){const i=po(e,t),o=new Map(t.map(r=>[r.id,r])),s=[];for(const r of PM(e,t)){const a=i.nodes.get(r.nodeId);if(!a)continue;const c={cycleSec:r.isScramble?Ta:zp,phaseOffsetSec:r.phaseOffsetSec,isScramble:r.isScramble};for(const l of a.arms)qF(s,r.nodeId,c,l,o,n)}return s}const Ac=24,bc=6.2,Rc=.4,yh=.34,JF=.18,Z_=.08,Cc=5.4;function Sh(e,t,n,i,o,s,r,a,c){const l=o-t,u=s-n,h=Math.hypot(l,u);if(h<1e-4)return;const f=-u/h*a,d=l/h*a,p=t+f,m=n+d,g=t-f,_=n-d,x=o+f,v=s+d,M=o-f,b=s-d;e.push(p,i,m,x,r,v,x,r+c,v,p,i,m,x,r+c,v,p,i+c,m,M,r,b,g,i,_,g,i+c,_,M,r,b,g,i+c,_,M,r+c,b,p,i+c,m,x,r+c,v,M,r+c,b,p,i+c,m,M,r+c,b,g,i+c,_,g,i,_,M,r,b,x,r,v,g,i,_,x,r,v,p,i,m)}function QF(e,t){const n=Math.min(e.left.length,e.right.length);if(n<2)return;let i=Ac*.5;for(let o=0;o+1<n;o++){const s=e.left[o],r=e.left[o+1],a=e.right[o],c=e.right[o+1],l=(s[0]+a[0])*.5,u=(s[1]+a[1])*.5,h=(s[2]+a[2])*.5,f=(r[0]+c[0])*.5,d=(r[1]+c[1])*.5,p=(r[2]+c[2])*.5,m=Math.hypot(f-l,d-u);if(m<1e-4)continue;const g=(a[0]-s[0])*.22,_=(a[1]-s[1])*.22;for(Sh(t,l-g,u-_,h+Cc,f-g,d-_,p+Cc,Z_,.08),Sh(t,l+g,u+_,h+Cc,f+g,d+_,p+Cc,Z_,.08),i+=m;i>=Ac;){const x=Math.max(0,Math.min(1,1-(i-Ac)/m)),v=s[0]+(r[0]-s[0])*x,M=s[1]+(r[1]-s[1])*x,b=s[2]+(r[2]-s[2])*x,w=a[0]+(c[0]-a[0])*x,A=a[1]+(c[1]-a[1])*x,C=a[2]+(c[2]-a[2])*x;Cs(t,v,M,Rc,Rc,b,b+bc),Cs(t,w,A,Rc,Rc,C,C+bc),Sh(t,v,M,b+bc-yh,w,A,C+bc-yh,JF,yh),i-=Ac}}}function wy(e){const t=[];for(const n of e)QF(n,t);return new Float32Array(t)}const O7=.58,jF=1.5;function t4(e,t){const n=t.toX-e.x,i=t.toY-e.y,o=Math.hypot(n,i)||1,s=-i/o*t.halfThick,r=n/o*t.halfThick;return{polygon:[[e.x+s,e.y+r],[t.toX+s,t.toY+r],[t.toX-s,t.toY-r],[e.x-s,e.y-r]],height:e.zTop-e.zBottom,baseHeight:Math.max(0,t.zBottom-e.zBottom)}}function xu(e){const t=[];for(const n of e){const i=n.zTop-n.zBottom;if(i<=0)continue;n.beam&&t.push(t4(n,n.beam));const o=n.w/2,s=n.d/2;t.push({polygon:[[n.x-o,n.y-s],[n.x+o,n.y-s],[n.x+o,n.y+s],[n.x-o,n.y+s]],height:i})}return t}const Ty=20;function _d(e,t){return(t+32768)*65536+(e+32768)}function e4(e,t){const n=t.poly.map(s=>s[0]),i=t.poly.map(s=>s[1]),o=Ty;for(let s=Math.floor(Math.min(...i)/o);s<=Math.floor(Math.max(...i)/o);s++)for(let r=Math.floor(Math.min(...n)/o);r<=Math.floor(Math.max(...n)/o);r++){const a=_d(r,s),c=e.get(a);c?c.push(t):e.set(a,[t])}}function Ay(e){const t=new Map;let n=0;for(const o of e)for(let s=0;s+1<o.left.length;s++){const r=o.left[s],a=o.left[s+1],c=o.right[s],l=o.right[s+1];e4(t,{poly:[[r[0],r[1]],[a[0],a[1]],[l[0],l[1]],[c[0],c[1]]],zMin:Math.min(r[2],a[2],c[2],l[2])}),n++}const i=Ty;return{segmentCount:n,isUnderDeckAt(o,s,r){const a=t.get(_d(Math.floor(o/i),Math.floor(s/i)));if(!a)return!1;for(let c=0;c<a.length;c++){const l=a[c];if(r<l.zMin-jF&&pd(l.poly,o,s))return!0}return!1},deckAbove(o,s,r){const a=t.get(_d(Math.floor(o/i),Math.floor(s/i)));if(!a)return null;let c=null;for(let l=0;l<a.length;l++){const u=a[l];u.zMin-Ln<r-by||c!==null&&u.zMin>=c||pd(u.poly,o,s)&&(c=u.zMin)}return c}}}const by=.05,n4=.3,i4=sa;function o4(e,t,n,i){const o=e.deckAbove(t,n,i);if(o===null)return!1;const s=Math.max(0,o-Ln-i),r=s*yn+n4;return e.deckAbove(t-Be.x*r,n-Be.y*r,i+s-by)!==null}function s4(e,t){const n=new Float32Array(e.length);for(let i=0;i+2<e.length;i+=3){const o=o4(t,e[i],e[i+2],e[i+1])?i4:1;n[i]=o,n[i+1]=o,n[i+2]=o}return n}function mo(e,t,n,i){if(e.userData[t])return;e.userData[t]=!0;const o=e.onBeforeCompile.bind(e),s=e.customProgramCacheKey.bind(e);e.onBeforeCompile=(r,a)=>{o(r,a),i(r)},e.customProgramCacheKey=()=>`${s()}|${n}`,e.needsUpdate=!0}const J_=.22,Ry={uSignageNight:{value:0}};let Nr,Or=null;const ca=[{bg:"#0c2440",accent:"#0284c7",sub:"#db2777",title:"SHIBUYA",jp:"シティビジョン"},{bg:"#3b0764",accent:"#be123c",sub:"#d97706",title:"NEON 24",jp:"ネオン横丁"},{bg:"#451a03",accent:"#b45309",sub:"#0369a1",title:"TOKYO",jp:"ビートスクエア"},{bg:"#064e3b",accent:"#047857",sub:"#ca8a04",title:"CROSS",jp:"スクランブル館"}],Io=[{bg:"#b91c1c",border:"#fef08a",fg:"#ffffff",text:["シ","ブ","ヤ","館"]},{bg:"#1d4ed8",border:"#93c5fd",fg:"#ffffff",text:["カ","フ","ェ","音"]},{bg:"#facc15",border:"#111827",fg:"#111827",text:["麺","処","東","京"]},{bg:"#0f766e",border:"#99f6e4",fg:"#ffffff",text:["薬","＆","雑","貨"]},{bg:"#111827",border:"#f59e0b",fg:"#fef08a",text:["B","A","R","24"]},{bg:"#ea580c",border:"#ffedd5",fg:"#ffffff",text:["焼","肉","横","丁"]},{bg:"#f8fafc",border:"#0f172a",fg:"#0f172a",text:["書","店","・","CD"]},{bg:"#be185d",border:"#fbcfe8",fg:"#ffffff",text:["カ","ラ","オ","ケ"]}];function r4(e){Ry.uSignageNight.value=Math.max(0,Math.min(1,e))}function a4(e,t,n,i,o,s){const r=e.createLinearGradient(t,n,t+i,n+o);r.addColorStop(0,s.bg),r.addColorStop(.55,s.accent),r.addColorStop(1,s.sub),e.fillStyle=r,e.fillRect(t,n,i,o),e.fillStyle="rgba(0,0,0,0.16)";for(let a=n;a<n+o;a+=4)e.fillRect(t,a,i,1);e.strokeStyle="#0f172a",e.lineWidth=10,e.strokeRect(t+5,n+5,i-10,o-10),e.strokeStyle="rgba(255,255,255,0.85)",e.lineWidth=3,e.strokeRect(t+11,n+11,i-22,o-22),e.fillStyle="#ffffff",e.textAlign="center",e.textBaseline="middle",e.font="bold 42px sans-serif",e.fillText(s.title,t+i*.5,n+o*.4),e.font="bold 26px sans-serif",e.fillStyle="#fef9c3",e.fillText(s.jp,t+i*.5,n+o*.72)}function c4(e,t,n,i,o,s){e.fillStyle=s.bg,e.fillRect(t,n,i,o),e.strokeStyle=s.border,e.lineWidth=6,e.strokeRect(t+4,n+4,i-8,o-8),e.fillStyle=s.fg,e.textAlign="center",e.textBaseline="middle";const r=(o-24)/s.text.length;e.font=`bold ${Math.round(Math.min(i*.62,r*.8))}px sans-serif`;for(let a=0;a<s.text.length;a++)e.fillText(s.text[a],t+i*.5,n+12+r*(a+.5))}function l4(){if(Nr!==void 0)return Nr;if(typeof document>"u")return Nr=null,null;const e=document.createElement("canvas");e.width=512,e.height=512;const t=e.getContext("2d");if(!t)return Nr=null,null;for(let i=0;i<ca.length;i++){const o=i%2,s=Math.floor(i/2);a4(t,o*256,s*128,256,128,ca[i])}for(let i=0;i<Io.length;i++)c4(t,i*64,256,64,256,Io[i]);const n=new jl(e);return n.colorSpace=ze,n.minFilter=yi,n.magFilter=Ae,n.needsUpdate=!0,Nr=n,n}function u4(){if(Or)return Or;const e=l4();return Or=new Je({map:e??void 0,vertexColors:!e,side:Vt}),mo(Or,"buildingSignageGlow","buildingSignageGlow",t=>{t.uniforms.uSignageNight=Ry.uSignageNight,t.fragmentShader=`uniform float uSignageNight;
${t.fragmentShader}`.replace("#include <dithering_fragment>",`gl_FragColor.rgb *= mix(0.68, 0.94, uSignageNight);
#include <dithering_fragment>`)}),Or}function Cy(e){if(e.kind==="led_vision"||e.kind==="facade_banner"){const o=(e.variant%ca.length+ca.length)%ca.length,s=o%2,r=Math.floor(o/2),a=s*.5,c=a+.5,l=1-r*.25,u=l-.25;return[a,u,c,l]}const n=(e.variant%Io.length+Io.length)%Io.length/Io.length,i=n+1/Io.length;return[n,0,i,.5]}function He(e,t,n,i,o,s,r,a,c,l=1){e.push(o,s,r),t.push(a,c),n.push(i.r*l,i.g*l,i.b*l)}function h4(e,t,n,i){const o=Math.cos(i.angleRad),s=Math.sin(i.angleRad),r=i.width*.5,a=(i.depth??1.2)*.5,c=s*r,l=-o*r,u=o*a,h=s*a,f=new Q(i.colorHex),[d,p,m,g]=Cy(i),_=(y,P,I,L,U=1)=>{He(e,t,n,f,y[0],y[1],y[2],d,p,U),He(e,t,n,f,P[0],P[1],P[2],m,p,U),He(e,t,n,f,I[0],I[1],I[2],m,g,U),He(e,t,n,f,y[0],y[1],y[2],d,p,U),He(e,t,n,f,I[0],I[1],I[2],m,g,U),He(e,t,n,f,L[0],L[1],L[2],d,g,U)},x=[i.x-u-c,i.zBottom,i.y-h-l],v=[i.x-u+c,i.zBottom,i.y-h+l],M=[i.x+u-c,i.zBottom,i.y+h-l],b=[i.x+u+c,i.zBottom,i.y+h+l],w=[x[0],i.zTop,x[2]],A=[v[0],i.zTop,v[2]],C=[M[0],i.zTop,M[2]],S=[b[0],i.zTop,b[2]];_(x,M,C,w,1),_(b,v,A,S,1),_(M,b,S,C,.55),_(w,C,S,A,.45),_(x,v,b,M,.4)}function f4(e,t,n,i){if(i.projecting){h4(e,t,n,i);return}const o=Math.cos(i.angleRad),s=Math.sin(i.angleRad),r=s*(i.width*.5),a=-o*(i.width*.5),c=o*J_,l=s*J_,u=new Q(i.colorHex),[h,f,d,p]=Cy(i),m=i.x-r,g=i.y-a,_=i.x+r,x=i.y+a;He(e,t,n,u,m,i.zBottom,g,h,f),He(e,t,n,u,_,i.zBottom,x,d,f),He(e,t,n,u,_,i.zTop,x,d,p),He(e,t,n,u,m,i.zBottom,g,h,f),He(e,t,n,u,_,i.zTop,x,d,p),He(e,t,n,u,m,i.zTop,g,h,p),He(e,t,n,u,m,i.zTop,g,h,p,.45),He(e,t,n,u,_,i.zTop,x,d,p,.45),He(e,t,n,u,_-c,i.zTop,x-l,d,p,.45),He(e,t,n,u,m,i.zTop,g,h,p,.45),He(e,t,n,u,_-c,i.zTop,x-l,d,p,.45),He(e,t,n,u,m-c,i.zTop,g-l,h,p,.45)}function d4(e){if(e.length===0)return null;const t=[],n=[],i=[];for(const r of e)f4(t,n,i,r);const o=new ce;o.setAttribute("position",new Kt(t,3)),o.setAttribute("uv",new Kt(n,2)),o.setAttribute("color",new Kt(i,3)),o.computeBoundingSphere();const s=new Lt(o,u4());return s.name="buildingSignage",s.userData.noOcclusion=!0,s}function p4(e,t,n){const i=n%5;if(t>3)return e;if(e.length===8)return e.flatMap((r,a)=>xd(e,a,t,!1));if(e.length===5)return m4(e,t,n);if(e.length!==4||i===4)return e;const o=(n>>2)%4,s=e.slice();for(let r=3;r>=0;r--){if(r!==o&&!(i===3&&r===(o+1)%4))continue;const a=xd(e,r,t,i===1||i===2);s.splice(r,1,...a)}return s}function m4(e,t,n){for(let i=0;i<e.length;i++){const o=((n>>2)+i)%e.length,s=xd(e,o,t,!0);if(s.length>1)return[...e.slice(0,o),...s,...e.slice(o+1)]}return e}function xd(e,t,n,i){const[o,s]=e[t],r=e[(t+e.length-1)%e.length],a=e[(t+1)%e.length],c=Math.hypot(r[0]-o,r[1]-s),l=Math.hypot(a[0]-o,a[1]-s),u=(r[0]-o)*(a[1]-s)-(r[1]-s)*(a[0]-o),h=e.length===5?5:8;if(Math.min(c,l)<h||Math.abs(u)<.4*c*l)return[e[t]];const f=i?Math.min(5.6,c*.34,l*.34):Math.min(n===3?3.2:2.3,c*.22,l*.22),d=[o+(r[0]-o)*f/c,s+(r[1]-s)*f/c],p=[o+(a[0]-o)*f/l,s+(a[1]-s)*f/l];return i?[0,1/3,2/3,1].map(m=>[o+(d[0]-o)*(1-m)**2+(p[0]-o)*m*m,s+(d[1]-s)*(1-m)**2+(p[1]-s)*m*m]):[d,p]}function Py(e,t){const n=(Math.imul(Math.round(e.x*10),73)^Math.imul(Math.round(e.y*10),151))&255,i=e.kind==="station_complex";if(t.role==="ground"){if(i)return{kind:6,pitch:2.5,tint:n,stationBase:e.baseZ};if(e.kind==="commercial_building")return{kind:5,pitch:2,tint:n}}if(t.role==="mid"){if(i)return{kind:4,pitch:2.4,tint:n,stationBase:e.baseZ};if(t.moduleId==="mid_commercial_glass")return{kind:3,pitch:2,tint:n};if(t.moduleId==="mid_office_ribbon")return{kind:2,pitch:1.8,tint:n};if(t.moduleId==="mid_office")return{kind:1,pitch:1.65,tint:n}}}const g4=`
float facadeMask = -1.0;
vec2 facadePixel = clamp(fwidth(vFacade.xy)*0.48,vec2(0.002),vec2(0.24));
if(vFacade.z > 0.5){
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
`,Md=256,Q_=.68,j_=.78,_4=4,x4=64;function ys(e,t,n){let i=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967295}function M4(e,t,n,i,o){const s=i/n,r=e/n,a=t/n,c=Math.floor(r),l=Math.floor(a),u=r-c,h=a-l,f=u*u*(3-2*u),d=h*h*(3-2*h),p=c%s,m=(c+1)%s,g=l%s,_=(l+1)%s,x=ys(p,g,o)+(ys(m,g,o)-ys(p,g,o))*f,v=ys(p,_,o)+(ys(m,_,o)-ys(p,_,o))*f;return x+(v-x)*d}function Eh(e,t,n,i,o,s){let r=0,a=0;for(let l=0;l<n.length;l++){const[u,h]=n[l];r+=M4(e,t,u,i,o+l*7919)*h,a+=h}const c=.5+(r/a-.5)*s;return Math.max(0,Math.min(255,Math.round(c*255)))}const v4=[[2,.35],[4,.3],[8,.2],[16,.15]],y4=[[32,.6],[64,.4]],S4=[[8,.55],[16,.45]];function E4(e=Md){const t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let i=0;i<e;i++){const o=(n*e+i)*4;t[o]=Eh(i,n,v4,e,11,2.4),t[o+1]=Eh(i,n,y4,e,23,2),t[o+2]=Eh(i,n,S4,e,37,2),t[o+3]=255}return t}let wh=null;const Iy={value:0};function w4(e){Iy.value=Math.max(0,Math.min(1,e))}function Ly(){if(wh)return wh;const e=new qo(E4(),Md,Md,qe);return e.wrapS=Wn,e.wrapT=Wn,e.generateMipmaps=!0,e.minFilter=yi,e.magFilter=Ae,e.needsUpdate=!0,wh=e,e}function T4(){return`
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
    `}function A4(){return["// SIDEWALK_TILE_GRID: 渋谷風インターロッキング舗装（千鳥目地・タイル色むら）＋石造り縁石・側溝","float swAa = max(0.015, 0.45 * length(fwidth(vRoadUv)));","vec2 swUv = vRoadUv / vec2(0.65, 0.45);","float swRow = floor(swUv.y);","vec2 swStagger = vec2(swUv.x + mod(swRow, 2.0) * 0.5, swUv.y);","vec2 swId = floor(swStagger);","vec2 swF = abs(fract(swStagger) - 0.5);","float swJoint = 1.0 - smoothstep(0.42 - swAa, 0.485 + swAa, max(swF.x, swF.y));","vec2 swMacroF = abs(fract(vRoadUv / 3.6) - 0.5);","float swMacroJoint = 1.0 - smoothstep(0.475 - swAa * 0.4, 0.496 + swAa * 0.4, max(swMacroF.x, swMacroF.y));","float swTileHash = fract(sin(dot(swId, vec2(127.1, 311.7))) * 43758.5453);","float swTileTone = 0.91 + 0.14 * swTileHash;","vec3 swTileTint = mix(vec3(0.98, 0.97, 0.96), vec3(1.04, 1.01, 0.96), fract(swTileHash * 7.13));","diffuseColor.rgb *= vec3(1.07, 1.03, 0.96) * mix(vec3(1.0), vec3(1.16, 1.12, 1.06), uRoadWetness) * swTileTint * swTileTone * mix(mix(0.76, 0.85, uRoadWetness), 1.0, swJoint) * mix(mix(0.84, 0.90, uRoadWetness), 1.0, swMacroJoint);","float curbInnerLine = 1.0 - smoothstep(0.0, 0.018, abs(vCurbEdge - 0.875));","diffuseColor.rgb *= 1.0 - 0.24 * curbInnerLine;","float curb = smoothstep(0.875, 0.905, vCurbEdge);","float curbBlock = 1.0 - smoothstep(0.44, 0.49, abs(fract((vRoadUv.x + vRoadUv.y) / 0.95) - 0.5));","vec3 curbColor = vec3(0.57, 0.54, 0.49) * (0.86 + 0.14 * curbBlock);","diffuseColor.rgb = mix(diffuseColor.rgb, curbColor, curb);","float drainBand = smoothstep(0.945, 0.965, vCurbEdge);","float drainSlot = step(0.82, fract((vRoadUv.x + vRoadUv.y) / 5.2));","float drainBars = 0.38 + 0.62 * step(0.45, fract((vRoadUv.x + vRoadUv.y) * 11.0));","diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.16, 0.18) * drainBars, drainBand * drainSlot * 0.85);","diffuseColor.rgb *= 1.0 - mix(0.46, 0.28, uRoadWetness) * smoothstep(0.955, 1.0, vCurbEdge);"].join(`
`)}function b4(e){const t=[],n=e.asphalt?"vec3(0.74, 0.78, 0.88)":"vec3(0.79, 0.83, 0.94)",i=e.asphalt?"0.24":"0.17";return(e.grain||e.sparkle)&&t.push(`float roadGrain = texture2D(uRoadDetail, vRoadUv * ${(1/_4).toFixed(6)}).r;`),e.grain&&t.push(`float roadGrainGain = ${e.asphalt?"mix(0.42, 0.22, uRoadWetness)":"0.30"};`,"diffuseColor.rgb *= 1.0 + (roadGrain - 0.5) * roadGrainGain;"),e.mottle&&t.push("// ROAD_MOTTLE: 補修跡（新しいアスファルトの暗く青い色）と汚れ",`vec3 roadMottle = texture2D(uRoadDetail, vRoadUv * ${(1/x4).toFixed(6)}).rgb;`,`float roadPatch = smoothstep(${Q_.toFixed(3)}, ${(Q_+.03).toFixed(3)}, roadMottle.g);`,`diffuseColor.rgb *= mix(vec3(1.0), ${n}, roadPatch);`,`float roadStain = smoothstep(${j_.toFixed(3)}, ${(j_+.12).toFixed(3)}, roadMottle.b);`,`diffuseColor.rgb *= 1.0 - ${i} * roadStain;`),e.mottle&&e.asphalt&&t.push(T4()),e.tileGrid&&t.push(A4()),t.join(`
`)}function R4(e){const t=[];return e.mottle&&t.push("// ROAD_WETNESS: 天気を変えない乾いた夜路面を保ちつつ、黒つぶれを防いで補修パッチ・走行帯を視認可能にする","if (uRoadWetness > 0.001) {","  float wetMask = smoothstep(0.66, 0.92, max(roadMottle.g, roadMottle.b));","  vec3 wetView = normalize(cameraPosition - vec3(vRoadUv.x, 0.0, vRoadUv.y));","  float wetFresnel = pow(max(0.0, 1.0 - abs(wetView.y)), 2.6);","  totalEmissiveRadiance += vec3(0.004, 0.005, 0.009) * (uRoadWetness * wetMask * (0.25 + 0.75 * wetFresnel));",e.asphalt?"  totalEmissiveRadiance += diffuseColor.rgb * (0.20 * uRoadWetness) + vec3(0.0032, 0.0038, 0.0056) * uRoadWetness;":"  totalEmissiveRadiance += diffuseColor.rgb * (0.10 * uRoadWetness) + vec3(0.004, 0.0048, 0.0068) * uRoadWetness;","}"),e.sparkle&&t.push("// ROAD_SPARKLE: 昼の骨材反射のみに限定し、夜間の白い粒ノイズを抑える","float roadGlint = step(0.996, fract(roadGrain * 97.0 + dot(cameraPosition.xz, vec2(0.05, 0.03))));","totalEmissiveRadiance += vec3(0.08) * roadGlint * (1.0 - clamp(uRoadWetness, 0.0, 1.0));"),t.join(`
`)}function la(e,t){if(!t.grain&&!t.mottle&&!t.sparkle||e.userData.roadDetail)return;e.userData.roadDetail=!0;const n={...t},i=Ly(),o=e.onBeforeCompile.bind(e),s=e.customProgramCacheKey.bind(e),r=`road-detail:g${n.grain?1:0}m${n.mottle?1:0}s${n.sparkle?1:0}t${n.tileGrid?1:0}`;e.onBeforeCompile=(a,c)=>{o(a,c),a.uniforms.uRoadDetail={value:i},a.uniforms.uRoadWetness=Iy,a.vertexShader=`varying vec2 vRoadUv;
${a.vertexShader}`.replace("#include <project_vertex>",`#include <project_vertex>
vRoadUv = (modelMatrix * vec4(transformed, 1.0)).xz;`),a.fragmentShader=`uniform sampler2D uRoadDetail;
uniform float uRoadWetness;
varying vec2 vRoadUv;
${a.fragmentShader}`.replace("#include <color_fragment>",`#include <color_fragment>
${b4(n)}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${R4(n)}`),n.tileGrid&&(a.vertexShader=`attribute float curbEdge; varying float vCurbEdge;
`+a.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
vCurbEdge = curbEdge;`),a.fragmentShader=`varying float vCurbEdge;
`+a.fragmentShader)},e.customProgramCacheKey=()=>`${s()}|${r}${n.asphalt&&n.mottle?":asphalt":""}`}function C4(e,t,n,i,o,s,r){e[t*3]=Math.round(255*(r?i:n));const c=s===1||s>=9&&s!==15?r?n:i:o;e[t*3+1]=Math.round(255*c),e[t*3+2]=s}function P4(e,t,n,i){const o=n+3*i.first,s=o+3*i.count;let r=1/0,a=1/0,c=1/0,l=-1/0,u=-1/0,h=-1/0;for(let m=o;m<s;m++)r=Math.min(r,t.getX(m)),a=Math.min(a,t.getY(m)),c=Math.min(c,t.getZ(m)),l=Math.max(l,t.getX(m)),u=Math.max(u,t.getY(m)),h=Math.max(h,t.getZ(m));const f=Math.max(1e-4,l-r),d=Math.max(1e-4,h-c),p=(i.kind===3||i.kind===12)&&f>d||i.kind===15&&d>f;for(let m=o;m<s;m++){const g=u===a?1:(t.getY(m)-a)/(u-a);C4(e,m,(t.getX(m)-r)/f,(t.getZ(m)-c)/d,g,i.kind,p)}}function I4(e,t,n,i){const o=e.getAttribute("position"),s=new Uint8Array(o.count*3),r=o.count-t*3;for(const a of n)P4(s,o,r,a);for(let a=0;a<i.length;a++)s[(r-i.length+a)*3+2]=i[a];e.setAttribute("roofDetail",new Dt(s,3))}const L4=`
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
`,D4=`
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
`;function N4(e){mo(e,"roofDetail","roof-detail",t=>{t.vertexShader=`attribute vec3 roofDetail; varying vec3 vRoofDetail;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vRoofDetail=roofDetail;`),t.fragmentShader=L4+t.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
`+D4)})}const Il={uWindowGlow:{value:0},tWindowMask:{value:null}};function O4(e){Il.uWindowGlow.value=e}function U4(e){Il.tWindowMask.value=e}const F4=`#include <emissivemap_fragment>
#ifdef USE_MAP
${g4}
if (uWindowGlow > 0.001) {
  vec3 wp = vWinPos;
${RU}
  float winMask = facadeMask < 0.0 ? texture2D(tWindowMask, vMapUv).r : facadeMask;
  float winVar = fract(winHash * 17.31 + winCell.z * 0.37);
  vec3 winTemp = winVar < 0.56
    ? vec3(1.0, 0.74, 0.42)
    : (winVar < 0.86 ? vec3(0.92, 0.88, 0.78) : vec3(0.68, 0.84, 1.0));
  float winDim = mix(0.22, 0.68, fract(winHash * 9.73));
  totalEmissiveRadiance += winTemp * (${(bU*.56).toFixed(3)} * uWindowGlow * winMask * windowLit * winDim);
}
#endif`;function B4(e){if(e.userData.windowGlow)return;e.userData.windowGlow=!0;const t=e.onBeforeCompile.bind(e),n=e.customProgramCacheKey.bind(e);e.onBeforeCompile=(i,o)=>{t(i,o),i.uniforms.uWindowGlow=Il.uWindowGlow,i.uniforms.tWindowMask=Il.tWindowMask,i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 facade;
varying vec4 vFacade;
varying vec3 vWinPos;`).replace("#include <project_vertex>",`#include <project_vertex>
vFacade = facade;
vWinPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
varying vec4 vFacade;
varying vec3 vWinPos;
uniform float uWindowGlow;
uniform sampler2D tWindowMask;`).replace("#include <emissivemap_fragment>",F4)},e.customProgramCacheKey=()=>`${n()}|windowGlow`}const Is={u0:0,v0:0,u1:1,v1:1};class mr{pos=[];uv=[];col=[];facade=[];markWall(t,n,i){const o=Math.max(1,Math.round(n/t.pitch)),s=(this.pos.length/3-6)*4;for(;this.facade.length<s;)this.facade.push(0);const{kind:r,tint:a}=t,c=t.stationBase===void 0?Math.round(i*10)&255:Math.max(0,Math.min(255,Math.round((i-t.stationBase)*2))),u=(t.stationBase===void 0?a:Math.min(255,o))+(c<<8);this.facade.push(0,0,r,u),this.facade.push(o,0,r,u),this.facade.push(o,1,r,u),this.facade.push(0,0,r,u),this.facade.push(o,1,r,u),this.facade.push(0,1,r,u)}pushTri(t,n,i,o,s,r,a){this.pos.push(t[0],t[1],t[2],n[0],n[1],n[2],i[0],i[1],i[2]),this.uv.push(o[0],o[1],s[0],s[1],r[0],r[1]),this.col.push(a[0],a[1],a[2],a[0],a[1],a[2],a[0],a[1],a[2])}pushQuad(t,n,i,o,s,r){this.pushTri(t,n,i,[s.u0,s.v0],[s.u1,s.v0],[s.u1,s.v1],r),this.pushTri(t,i,o,[s.u0,s.v0],[s.u1,s.v1],[s.u0,s.v1],r)}pushQuadNwSe(t,n,i,o,s,r){this.pushTri(o,t,n,[s.u0,s.v1],[s.u0,s.v0],[s.u1,s.v0],r),this.pushTri(o,n,i,[s.u0,s.v1],[s.u1,s.v0],[s.u1,s.v1],r)}build(){if(this.pos.length===0)return null;const t=new ce;if(this.facade.length){const n=new Uint16Array(this.pos.length/3*4);n.set(this.facade),t.setAttribute("facade",new Dt(n,4))}return t.setAttribute("position",new Kt(this.pos,3)),t.setAttribute("uv",new Kt(this.uv,2)),t.setAttribute("color",new Kt(this.col,3)),t.computeVertexNormals(),t}}function vn(e,t=1){const n=new Q(e);return[Math.min(1,n.r*t),Math.min(1,n.g*t),Math.min(1,n.b*t)]}function rr(e,t,n,i,o){const s=n*.5,r=i*.5;return[[e-s,o,t+r],[e+s,o,t+r],[e+s,o,t-r],[e-s,o,t-r]]}function ba(e,t,n=0){const i=e?.modules[t]??{front:Is,right:Is,back:Is,left:Is},o=(Math.round(n/(Math.PI/2))%4+4)%4;if(o===0)return i;const s=[i.front,i.right,i.back,i.left];return{front:s[(4-o)%4],right:s[(5-o)%4],back:s[(6-o)%4],left:s[(7-o)%4]}}function Ll(e,t,n,i,o){if(t.length<3)return;let s=0,r=0;for(const c of t)s+=c[0],r+=c[1];const a=[s/t.length,n,r/t.length];for(let c=0;c<t.length;c++){const l=t[c],u=t[(c+1)%t.length];e.pushTri(a,[l[0],n,l[1]],[u[0],n,u[1]],i,i,i,o)}}function k4(e,t,n,i,o,s,r,a,c,l){const u=[o.front,o.right,o.back,o.left];for(let h=0;h<t.length;h++){const f=t[h],d=t[(h+1)%t.length],p=u[h%4];e.pushQuad([f[0],n,f[1]],[d[0],n,d[1]],[d[0],i,d[1]],[f[0],i,f[1]],p,s),l&&e.markWall(l,Math.hypot(d[0]-f[0],d[1]-f[1]),n)}if(c&&t.length>=3){const h=[(a.u0+a.u1)*.5,(a.v0+a.v1)*.5];Ll(e,t,i,h,r)}}function H4(e,t,n){if(n)return n;if(!(t.role!=="crown"||e.kind==="station_complex"))return Py(e,{...t,role:"mid",moduleId:"mid_office"})}function z4(e,t,n,i,o=null){const s=ba(i,n.moduleId,t.facingRad),r=vn(t.colorHex),a=o===null?vn(t.roofColorHex,.9):vn(o),c=o===null?ba(i,"roof_tiles").front:Dl,l=Math.max(1,n.repeatY),u=n.height/l,h=Py(t,n),f=H4(t,n,h),d=n.zBottom>t.baseZ&&(t.footprintShape==="box"||t.footprintShape==="rounded_barrel");for(const p of xv(t,n)){const m=Mv(t,n,p),g=f&&d?p4(m,f.kind,f.tint):m;for(let _=0;_<l;_++){const x=n.zBottom+_*u;k4(e,g,x,x+u,s,r,a,c,_===l-1,h)}}}const t1=new WeakMap,e1=new Map;function Ra(e,t={}){const n={vertexColors:!0,side:Vt,...t};return e&&(n.map=e),new be(n)}function G4(e){return[`vc:${e.vertexColors??!0}`,`side:${e.side??Vt}`,`at:${e.alphaTest??0}`,`tr:${e.transparent??!1}`,`po:${e.polygonOffset??!1}`,`pof:${e.polygonOffsetFactor??0}`,`pou:${e.polygonOffsetUnits??0}`].join("|")}function Gp(e,t={}){const n=G4(t);if(!e){let s=e1.get(n);return s||(s=Ra(null,t),e1.set(n,s)),s}let i=t1.get(e);i||(i=new Map,t1.set(e,i));let o=i.get(n);return o||(o=Ra(e,t),i.set(n,o)),o}function W4(e,t,n){for(const i of t.projectingSigns??[])j4(e,i.x,i.y,i.width,i.depth,i.zBottom,i.height,i.angleRad??0,n,vn(i.colorHex))}function V4(e,t,n,i={}){const o=new mr,s=ba(t,"crown_parapet").front;for(const a of e){const c=i.roofFinish&&Cp(a)?Rp(a).colorHex:null,l=a.layers[a.layers.length-1];for(const u of a.layers)z4(o,a,u,t,u===l?c:null);W4(o,a,s)}const r=o.build();return r?new Lt(r,Y4(n)):null}const n1=new WeakMap;let Pc=null;function X4(e){if(!e)return Pc||(Pc=Ra(null),la(Pc,{grain:!0,mottle:!0,sparkle:!1})),Pc;let t=n1.get(e);return t||(t=Ra(e),la(t,{grain:!0,mottle:!0,sparkle:!1}),n1.set(e,t)),t}function Y4(e){const t=Gp(e);return e&&B4(t),t}function $4(e,t){let n=t.baseZ;for(const a of t.layers)n=Math.max(n,a.zBottom+a.height);if(n<=t.baseZ+.3)return;const i=Math.min(n-.15,t.baseZ+1.85),o=[.5,.5],s=vn(t.colorHex,.85);if(t.footprintPolygon&&t.footprintPolygon.length>=3){Ll(e,_v(t.footprintPolygon,.05),i,o,s);return}const r=t.collisionParts.length>0?t.collisionParts:[{x:t.x,y:t.y,w:t.w,d:t.d}];for(const a of r){const c=gv(a.x,a.y,Math.max(.8,a.w-.1),Math.max(.8,a.d-.1),t.footprintShape);Ll(e,c,i,o,s)}}function K4(e){const t=new mr;for(const o of e)$4(t,o);const n=t.build();if(!n)return null;const i=new Lt(n,new be({vertexColors:!0,side:Vt}));return i.userData.noSeeThrough=!0,i.userData.noOcclusion=!0,i}function q4(e,t){const{builder:n,b:i,zBase:o,uv:s,rgb:r}=e;if(i.roofShape==="stepped_crown"){const a=t?Dl:s,c=t?vn(Rp(i).penthouseColorHex,.95):r;Th(n,i.x,i.y,i.w*.55,i.d*.55,o,i.roofHeight,a,c),Th(n,i.x,i.y,.25,.25,o+i.roofHeight,2.5,s,[.85,.88,.92]);return}t||Th(n,i.x-i.w*.15,i.y+i.d*.1,Math.min(2.2,i.w*.25),Math.min(2.2,i.d*.25),o,Math.max(.6,i.roofHeight*2),s,vn(9741240))}function Z4(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=rr(n.x,n.y,n.w,n.d,i),u=[n.x-n.w*.5,i+n.roofHeight,n.y],h=[n.x+n.w*.5,i+n.roofHeight,n.y];t.pushQuad(r,a,h,u,o,s),t.pushQuad(c,l,u,h,o,s),t.pushTri(l,r,u,[o.u0,o.v0],[o.u1,o.v0],[(o.u0+o.u1)*.5,o.v1],s),t.pushTri(a,c,h,[o.u0,o.v0],[o.u1,o.v0],[(o.u0+o.u1)*.5,o.v1],s)}function J4(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=rr(n.x,n.y,n.w,n.d,i),[u,h,f,d]=rr(n.x,n.y,n.w*.4,n.d*.4,i+n.roofHeight);t.pushQuad(r,a,h,u,o,s),t.pushQuad(a,c,f,h,o,s),t.pushQuad(c,l,d,f,o,s),t.pushQuad(l,r,u,d,o,s),t.pushQuad(u,h,f,d,o,s)}function Q4(e){const{builder:t,b:n,zBase:i,uv:o,rgb:s}=e,[r,a,c,l]=rr(n.x,n.y,n.w,n.d,i),u=[c[0],i+n.roofHeight,c[2]],h=[l[0],i+n.roofHeight,l[2]];t.pushQuad(r,a,u,h,o,s),t.pushQuad(c,l,h,u,o,s),t.pushTri(a,c,u,[o.u0,o.v0],[o.u1,o.v0],[o.u1,o.v1],s),t.pushTri(l,r,h,[o.u0,o.v0],[o.u1,o.v0],[o.u0,o.v1],s)}function Dy(e,t,n,i,o,s=!1){const[r,a,c,l]=t,[u,h,f,d]=n;e.pushQuad(r,a,h,u,i,o),e.pushQuad(a,c,f,h,i,o),e.pushQuad(c,l,d,f,i,o),e.pushQuad(l,r,u,d,i,o),e.pushQuad(u,h,f,d,i,o),s&&e.pushQuad(l,c,a,r,i,o)}function Th(e,t,n,i,o,s,r,a,c){Dy(e,rr(t,n,i,o,s),rr(t,n,i,o,s+r),a,c)}function j4(e,t,n,i,o,s,r,a,c,l){const u=i*.5,h=o*.5,f=Math.cos(a),d=Math.sin(a),p=[t+-u*f-h*d,s,n+-u*d+h*f],m=[t+u*f-h*d,s,n+u*d+h*f],g=[t+u*f- -h*d,s,n+u*d+-h*f],_=[t+-u*f- -h*d,s,n+-u*d+-h*f],x=[p[0],s+r,p[2]],v=[m[0],s+r,m[2]],M=[g[0],s+r,g[2]],b=[_[0],s+r,_[2]];Dy(e,[p,m,g,_],[x,v,M,b],c,l,!0)}const qr=[.0195,.8635],Dl={u0:qr[0],v0:qr[1],u1:qr[0],v1:qr[1]};function tB(e,t){const n=qr,i=t.positions;for(let o=0;o*9<i.length;o++){const s=o*9,r=t.colors;e.pushTri([i[s],i[s+1],i[s+2]],[i[s+3],i[s+4],i[s+5]],[i[s+6],i[s+7],i[s+8]],n,n,n,[r[o*3],r[o*3+1],r[o*3+2]])}}function eB(e,t){const n=e.b.roofShape;n==="gable"?Z4(e):n==="hip"?J4(e):n==="shed"?Q4(e):q4(e,t)}function nB(e,t){const n=[Dl.u0,Dl.v0],i=[];for(const o of t.plans){const s=vn(o.surfaceColorHex,.88),r=t.parapets===!1?0:iB(o);for(const a of o.rings)a.length<3||i.length/3+a.length>t.triangleBudget||(Ll(e,a,o.z+.015,n,s),i.push(...Array(a.length*3).fill(r)))}return i}function iB(e){return e.surface==="sheet"?4:e.surface==="concrete"?5:6}function oB(e,t,n,i){const o=new mr,s=ba(t,"roof_tiles").front;for(const h of e){const f=h.layers[h.layers.length-1],d=f?f.zBottom+f.height:h.baseZ,p=vn(h.roofColorHex);eB({builder:o,b:h,zBase:d,uv:s,rgb:p},!!i)}let r,a=[];if(i){a=nB(o,i);const h=Math.max(0,i.triangleBudget-a.length/3);r=CN(i.plans,h,{parapets:i.parapets,renderDetails:!0}),tB(o,r)}const c=o.build();if(!c)return null;r&&I4(c,r.positions.length/9,r.details??[],a);const l=X4(n);N4(l);const u=new Lt(c,l);return u.name="proceduralRoofs",r&&(u.userData.rooftopShadows=r.shadows),u}function Ah(e,t,n){return n>0?[e/n,t/n]:[0,0]}function sB(e,t,n,i,o){const s=t.w*.5,r=t.d*.5,a=[t.x-s,t.y-r],c=[t.x-s,t.y+r],l=[t.x+s,t.y+r],u=[t.x+s,t.y-r],h=[];_a(n,a,c,l,i,h),_a(n,a,l,u,i,h);const f=vn(t.colorHex);for(let d=0;d+8<h.length;d+=9){const p=[h[d],h[d+1],h[d+2]],m=[h[d+3],h[d+4],h[d+5]],g=[h[d+6],h[d+7],h[d+8]];e.pushTri(p,m,g,Ah(p[0],p[2],o),Ah(m[0],m[2],o),Ah(g[0],g[2],o),f)}}function Ny(e,t=null,n=0,i={},o,s=.12){const r=new mr;for(const c of e){if(o){sB(r,c,o,s,n);continue}const l=c.w*.5,u=c.d*.5,h=[c.x-l,c.zSW??c.z,c.y+u],f=[c.x+l,c.zSE??c.z,c.y+u],d=[c.x+l,c.zNE??c.z,c.y-u],p=[c.x-l,c.zNW??c.z,c.y-u],m=n>0?{u0:(c.x-l)/n,v0:(c.y-u)/n,u1:(c.x+l)/n,v1:(c.y+u)/n}:Is;r.pushQuadNwSe(h,f,d,p,m,vn(c.colorHex))}const a=r.build();return a?new Lt(a,Gp(t,i)):null}const Oy={polygonOffset:!0,polygonOffsetFactor:1,polygonOffsetUnits:1};function rB(e,t){return Ny(e,null,0,Oy,t)}function aB(e,t,n){return Ny(e,t,4,Oy,n)}function cB(e,t,n){const i=[.95,.96,.98],o=[.75,.8,.85],s=t.zBottom,r=t.zBottom1??t.zBottom,a=t.zTop,c=t.zTop1??t.zTop,l=[t.x0+t.batterX,s,t.y0+t.batterY],u=[t.x1+t.batterX,r,t.y1+t.batterY],h=[t.x0,a,t.y0],f=[t.x1,c,t.y1];if(e.pushQuad(l,u,f,h,n,i),t.noRail)return;const d=[t.x0,a+.65,t.y0],p=[t.x1,c+.65,t.y1];e.pushQuad(h,f,p,d,n,o)}function Uy(e,t,n){const i=new mr,o=ba(t,"retaining_wall").front;for(const r of e)cB(i,r,o);const s=i.build();return s?new Lt(s,Gp(n,{polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})):null}function lB(e,t){const i=vn(5078031),o=vn(165063);for(let s=0;s<4;s++){const r=s/4,a=(s+1)/4,c=.5*(1-Math.cos(r*Math.PI)),l=.5*(1-Math.cos(a*Math.PI)),u=t.zLand+(t.zWater-t.zLand)*c,h=t.zLand+(t.zWater-t.zLand)*l,f=t.widthMeters*r,d=t.widthMeters*a,p=[t.x0+t.dirX*f,u,t.y0+t.dirY*f],m=[t.x1+t.dirX*f,u,t.y1+t.dirY*f],g=[t.x1+t.dirX*d,h,t.y1+t.dirY*d],_=[t.x0+t.dirX*d,h,t.y0+t.dirY*d],x=(c+l)*.5,v=[i[0]*(1-x)+o[0]*x,i[1]*(1-x)+o[1]*x,i[2]*(1-x)+o[2]*x];e.pushQuad(p,m,g,_,Is,v)}}function uB(e){if(e.length===0)return null;const t=new mr;for(const i of e)lB(t,i);const n=t.build();return n?new Lt(n,new be({vertexColors:!0,side:Vt})):null}const hB=4,fB=1500,dB=16,pB=1.6;function Wp(e,t){const n=e.length;if(n<=t||t<=0)return e;const i=n/t,o=Math.min(pB,Math.sqrt(i)),s=[];for(let r=0;r<t;r++){const a=e[Math.floor(r*i)];s.push({...a,scale:a.scale*o})}return s}function mB(e,t){const n=Math.max(1,e.sliceCount),i=e.textureSliceCount??dB,o=e.widthMeters*.5,s=[],r=[],a=[],c=[],l=[];for(let f=0;f<n;f++){const d=n<=1?0:f/(n-1),p=(.05+d*.95)*e.heightMeters,m=Math.round(d*(i-1)),g=m/i,_=(m+1)/i,x=.35+.65*d,v=t?[x,x,x]:[.25*x,.72*x,.25*x],M=f*4;s.push(-o,p,o,o,p,o,o,p,-o,-o,p,-o),r.push(g,0,_,0,_,1,g,1);for(let b=0;b<4;b++)a.push(v[0],v[1],v[2]),c.push(d);l.push(M,M+1,M+2,M,M+2,M+3)}const u=new ce;u.setAttribute("position",new Kt(s,3));const h=new Float32Array(s.length);for(let f=1;f<h.length;f+=3)h[f]=1;return u.setAttribute("normal",new Dt(h,3)),u.setAttribute("uv",new Kt(r,2)),u.setAttribute("color",new Kt(a,3)),u.setAttribute("aShellT",new Kt(c,1)),u.setIndex(l),u}const gB={phaseX:.15,phaseZ:.15,speed:2.2,amp:.14,zRatio:.85,cacheKey:"grass-shell"};function Vp(e,t,n){e.userData.gpuWindUniform=t;const i=o=>o.toFixed(3);e.onBeforeCompile=o=>{o.uniforms.uWindTime=t,o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
uniform float uWindTime;
attribute float aShellT;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3][0] * ${i(n.phaseX)} + instanceMatrix[3][2] * ${i(n.phaseZ)} + uWindTime * ${i(n.speed)};
          float wAmp = aShellT * aShellT * ${i(n.amp)};
          transformed.x += cos(wPhase) * wAmp;
          transformed.z += sin(wPhase * ${i(n.zRatio)}) * wAmp;
        #endif`)},e.customProgramCacheKey=()=>n.cacheKey}const i1=new WeakMap;function _B(e,t){let n=i1.get(t);n||(n=new Map,i1.set(t,n));let i=n.get(e);return i||(i=Ra(e,{vertexColors:!0,alphaTest:.35,transparent:!1}),Vp(i,t,gB),n.set(e,i)),i}function xB(e,t,n){const i=new Q(1,1,1),o=new Q(sa,sa,sa);t.forEach((s,r)=>{e.setColorAt(r,n.isShadowedAt(s.x,s.y)?o:i)}),e.instanceColor&&(e.instanceColor.needsUpdate=!0)}function MB(e,t,n,i){if(e.length===0||n.sliceCount<=0)return null;const o=Wp(e,n.maxInstances??Number.POSITIVE_INFINITY),s=new Ei,r=i??{value:0};s.userData.gpuWindUniform=r;const a=mB(n,t!==null),c=new Ri(a,_B(t,r),o.length),l=new Ee;for(let u=0;u<o.length;u++){const h=o[u];l.position.set(h.x,h.z,h.y),l.rotation.set(0,h.rotationRad,0),l.scale.set(h.scale,h.scaleY??h.scale,h.scale),l.updateMatrix(),c.setMatrixAt(u,l.matrix)}return c.instanceMatrix.needsUpdate=!0,n.shadowField&&xB(c,o,n.shadowField),c.computeBoundingSphere(),s.add(c),s}const vB=.5,yB=.28,Fy=3,vd=.05,ua=.6,Zr=2.9,jc=1,SB=new Q(9080726),o1=new Q(1911347),EB=new Q(12106944),wB=.04,TB=.08,AB=new Q(16052714),bB={phaseX:.31,phaseZ:.27,speed:3.2,amp:.16,zRatio:1.3,cacheKey:"nobori-flag-cloth"};function yd(e,t,n){for(const[i,o,s]of t)e.pos.push(i,s,o),e.col.push(n.r,n.g,n.b)}function $t(e,t,n,i,o,s){yd(e,[t,n,i],s),yd(e,[t,i,o],s)}function Nl(e){const t=Math.cos(e.angle)*(e.length/2),n=Math.sin(e.angle)*(e.length/2),i=-Math.sin(e.angle)*(e.width/2),o=Math.cos(e.angle)*(e.width/2);return[[e.x-t-i,e.y-n-o],[e.x+t-i,e.y+n-o],[e.x+t+i,e.y+n+o],[e.x-t+i,e.y-n+o]]}function ri(e,t,n){const i=Nl(t);for(let o=0;o<4;o++){const[s,r]=i[o],[a,c]=i[(o+1)%4];$t(e,[s,r,t.z0],[a,c,t.z0],[a,c,t.z1],[s,r,t.z1],n)}$t(e,[...i[0],t.z1],[...i[1],t.z1],[...i[2],t.z1],[...i[3],t.z1],n)}const RB=[.93,.74,.08],CB=[.98,.83,.2],PB=new Q().setRGB(...RB),IB=new Q().setRGB(...CB);function LB(e,t){const n=xy(t),i=t.zCorners?.[0]??t.z,o=t.zCorners?.[1]??t.z,s=t.zCorners?.[2]??t.z,r=t.zCorners?.[3]??t.z;$t(e,[...n[0],i],[...n[1],o],[...n[2],s],[...n[3],r],t.kind==="dot"?IB:PB)}function DB(e,t){const n=Math.cos(t.angle),i=Math.sin(t.angle),o=-i,s=n,r=new Q(hd[t.color]??hd[0]),a=Math.max(1,Math.round(t.width/vB)),c=t.zBottom+yB;for(let l=0;l<a;l++){const u=-t.width/2+t.width*l/a,h=-t.width/2+t.width*(l+1)/a,f=t.striped&&l%2===1?AB:r,d=[t.x+o*u,t.y+s*u,t.zTop],p=[t.x+o*h,t.y+s*h,t.zTop],m=[d[0]+n*t.depth,d[1]+i*t.depth,c],g=[p[0]+n*t.depth,p[1]+i*t.depth,c];$t(e,d,p,g,m,f),$t(e,m,g,[g[0],g[1],t.zBottom],[m[0],m[1],t.zBottom],f)}}function NB(e,t){const n=Math.cos(t.angle),i=Math.sin(t.angle),o=-i,s=n,r=(h,f,d)=>[t.x+o*h+n*d,t.y+s*h+i*d,t.floorZ+f],a=t.width/2,c=TB,l=wB;$t(e,r(-a,0,l),r(a,0,l),r(a,vs,l),r(-a,vs,l),EB);const u=l+.01;$t(e,r(-a+c,.02,u),r(-c/2,.02,u),r(-c/2,vs-c,u),r(-a+c,vs-c,u),o1),$t(e,r(c/2,.02,u),r(a-c,.02,u),r(a-c,vs-c,u),r(c/2,vs-c,u),o1)}function By(e){const t=vd/2;return[[e.x-t,e.y-t],[e.x+t,e.y-t],[e.x+t,e.y+t],[e.x-t,e.y+t]]}function OB(e,t){const n=By(t),i=t.z+Fy;for(let o=0;o<4;o++){const[s,r]=n[o],[a,c]=n[(o+1)%4];$t(e,[s,r,t.z],[a,c,t.z],[a,c,i],[s,r,i],SB)}}const UB=new Q(6581366),FB=new Q(15133423),BB=new Q(2633013);function kB(e,t){ri(e,{x:t.x,y:t.y,z0:t.z+.01,z1:t.z+.08,angle:t.angle,length:.42,width:.42},BB);for(const n of gy(t)){const i=n.polygon,o=t.z+n.z0,s=t.z+n.z1,r=n.kind==="luminaire"?FB:UB;for(let a=0;a<4;a++){const[c,l]=i[a],[u,h]=i[(a+1)%4];$t(e,[c,l,o],[u,h,o],[u,h,s],[c,l,s],r)}$t(e,[...i[0],s],[...i[1],s],[...i[2],s],[...i[3],s],r)}}function HB(e,t,n=[],i=[],o=[]){const s={pos:[],col:[]};for(const a of e)DB(s,a);for(const a of i)NB(s,a);for(const a of t)OB(s,a);for(const a of n)LB(s,a);for(const a of o)kB(s,a);if(s.pos.length===0)return null;const r=e.length+t.length+i.length+o.length>0;return Mu(s,r?"streetAwnings":"sidewalkTactile")}function Mu(e,t){const n=new ce;n.setAttribute("position",new Kt(e.pos,3)),n.setAttribute("color",new Kt(e.col,3)),n.computeVertexNormals();const i=new Lt(n,zB());return i.name=t,i}let bh=null;function zB(){return bh||(bh=new be({vertexColors:!0,side:Vt})),bh}function GB(){const e=new Ni(ua,Zr-jc,2,3);e.translate(ua/2+vd/2,(Zr+jc)/2,0);const t=e.getAttribute("position"),n=new Float32Array(t.count);for(let i=0;i<t.count;i++){const o=(t.getX(i)-vd/2)/ua,s=(Zr-t.getY(i))/(Zr-jc);n[i]=Math.min(1,Math.max(0,o*.8+s*.4))}return e.setAttribute("aShellT",new Dt(n,1)),e}const s1=new WeakMap;function WB(e){let t=s1.get(e);return t||(t=new be({side:Vt}),Vp(t,e,bB),s1.set(e,t)),t}function VB(e,t){if(e.length===0)return null;const n=new Ri(GB(),WB(t),e.length);n.name="noboriFlags";const i=new Ee,o=new Q;return e.forEach((s,r)=>{i.position.set(s.x,s.z,s.y),i.rotation.set(0,-s.angle,0),i.updateMatrix(),n.setMatrixAt(r,i.matrix),n.setColorAt(r,o.set(fd[s.color]??fd[0]))}),n.instanceMatrix.needsUpdate=!0,n.instanceColor&&(n.instanceColor.needsUpdate=!0),n.computeBoundingSphere(),n}function XB(e){const t=Math.cos(e.angle),n=Math.sin(e.angle),i=-n*.03,o=t*.03,s=e.x+t*ua,r=e.y+n*ua;return[{polygon:By(e),height:Fy},{polygon:[[e.x-i,e.y-o],[s-i,r-o],[s+i,r+o],[e.x+i,e.y+o]],height:Zr,baseHeight:jc}]}const YB=new Q(5397351),$B=new Q(3554630),KB=new Q(2304048),qB=new Q(2040876);function ZB(e,t){const n=t.length*.5,i=Math.cos(t.angleRad),o=Math.sin(t.angleRad);ri(e,{x:t.x,y:t.y,z0:t.z+.01,z1:t.z+.03,angle:t.angleRad,length:t.length+.12,width:.26},qB),ri(e,{x:t.x,y:t.y,z0:t.z+.72,z1:t.z+.9,angle:t.angleRad,length:t.length,width:.13},YB),ri(e,{x:t.x,y:t.y,z0:t.z+.36,z1:t.z+.48,angle:t.angleRad,length:t.length,width:.1},$B);for(const s of[-n+.18,-n*.33,n*.33,n-.18])ri(e,{x:t.x+i*s,y:t.y+o*s,z0:t.z,z1:t.z+.86,angle:t.angleRad,length:.11,width:.11},KB)}function JB(e){if(e.length===0)return null;const t={pos:[],col:[]};for(const o of e)ZB(t,o);const n=new ce;n.setAttribute("position",new Kt(t.pos,3)),n.setAttribute("color",new Kt(t.col,3)),n.computeVertexNormals();const i=new Lt(n,new be({vertexColors:!0,side:Vt}));return i.name="streetGuardrails",i}const QB=new Q(10396584),Rh=new Q(12765390),Ol=uu*.5,tl=td-Ol,ky=.04,Hy=uu,Xp=1.04,Sd=.78,jB=Sd+Xp*.5,Yp=.045,r1=.002;function tk(){if(typeof document>"u")return null;const e=256,t=document.createElement("canvas");t.width=e,t.height=e;const n=t.getContext("2d");if(!n)return null;const i=e*.5,o=e*.5,s=e*.48;n.clearRect(0,0,e,e),n.beginPath(),n.arc(i,o,s,0,Math.PI*2),n.fillStyle="#f8faf8",n.fill(),n.lineWidth=10,n.strokeStyle="#1f7a3e",n.stroke(),n.save(),n.translate(i,o-18),n.fillStyle="#1e8e46",n.beginPath(),n.moveTo(0,44),n.lineTo(-8,44),n.lineTo(-10,18),n.quadraticCurveTo(-56,10,-72,-32),n.quadraticCurveTo(-40,-68,-6,-54),n.lineTo(0,-28),n.lineTo(6,-54),n.quadraticCurveTo(40,-68,72,-32),n.quadraticCurveTo(56,10,10,18),n.lineTo(8,44),n.closePath(),n.fill(),n.restore(),n.fillStyle="#1f7a3e",n.beginPath(),n.arc(i,o,s-6,.22*Math.PI,.78*Math.PI,!1),n.closePath(),n.fill(),n.fillStyle="#ffffff",n.font="bold 28px sans-serif",n.textAlign="center",n.textBaseline="middle",n.fillText("都営バス",i,o+78);const r=new jl(t);return r.colorSpace=ze,r.needsUpdate=!0,r}function ek(){if(typeof document>"u")return null;const e=160,t=416,n=document.createElement("canvas");n.width=e,n.height=t;const i=n.getContext("2d");if(!i)return null;i.fillStyle="#f5f7f5",i.fillRect(0,0,e,t),i.strokeStyle="#1f7a3e",i.lineWidth=6,i.strokeRect(3,3,e-6,t-6),i.fillStyle="#1f7a3e",i.fillRect(6,6,e-12,46),i.fillStyle="#ffffff",i.font="bold 22px sans-serif",i.textAlign="center",i.textBaseline="middle",i.fillText("バス停留所",e*.5,30),i.fillStyle="#e8f1eb",i.fillRect(10,60,e-20,62),i.strokeStyle="#9db8a6",i.lineWidth=2,i.strokeRect(10,60,e-20,62),i.fillStyle="#1b2d22",i.font="bold 18px sans-serif",i.fillText("都営バス",e*.5,82),i.fillStyle="#3b4a40",i.font="13px sans-serif",i.fillText("BUS STOP",e*.5,106);const o=136,s=228;i.fillStyle="#d7e3ee",i.fillRect(10,o,46,22),i.fillStyle="#e7edf2",i.fillRect(57,o,46,22),i.fillStyle="#f2dede",i.fillRect(104,o,46,22),i.strokeStyle="#aeb6be",i.lineWidth=1.5,i.strokeRect(10,o,e-20,s);for(let a=1;a<=9;a++){const c=o+22+a*21;i.beginPath(),i.moveTo(10,c),i.lineTo(e-10,c),i.stroke()}for(const a of[57,104])i.beginPath(),i.moveTo(a,o),i.lineTo(a,o+s),i.stroke();i.fillStyle="#1f7a3e",i.fillRect(6,t-40,e-12,34),i.fillStyle="#ffffff",i.font="bold 13px sans-serif",i.fillText("東京都交通局",e*.5,t-22);const r=new jl(n);return r.colorSpace=ze,r.needsUpdate=!0,r}let Ch=null,Ph=null,Ih=null,Lh=null;function nk(){if(!Ch){const e=tk(),t={color:e?16777215:2062910,side:Vt,alphaTest:.2};e&&(t.map=e),Ch=new be(t)}return Ch}function ik(){if(!Ph){const e=ek(),t={color:e?16777215:15660014,side:Vt};e&&(t.map=e),Ph=new be(t)}return Ph}function ok(){return Ih||(Ih=new tu(Ol,20)),Ih}function sk(){return Lh||(Lh=new Ni(Hy-.02,Xp-.02)),Lh}function rk(e,t){const n=t.poleZ;ri(e,{x:t.poleX,y:t.poleY,z0:n,z1:n+bs,angle:t.poleAngle,length:pl,width:pl},QB),ri(e,{x:t.poleX,y:t.poleY,z0:n+bs,z1:n+tl,angle:t.poleAngle,length:yg,width:yg},Rh),ri(e,{x:t.poleX,y:t.poleY,z0:n+Sd,z1:n+Sd+Xp,angle:t.poleAngle,length:Yp,width:Hy},Rh),ri(e,{x:t.poleX,y:t.poleY,z0:n+tl-Ol*.85,z1:n+tl+Ol*.85,angle:t.poleAngle,length:ky,width:uu*.85},Rh)}function ak(e){if(e.length===0)return null;const t=new Ei;t.name="busStopPoles";const n={pos:[],col:[]};for(const f of e)rk(n,f);n.pos.length>0&&t.add(Mu(n,"busStopFrames"));const i=ok(),o=nk(),s=sk(),r=ik(),a=e.length*2,c=new Ri(i,o,a);c.name="busStopDiscs";const l=new Ri(s,r,a);l.name="busStopPanels";const u=new Ee;let h=0;for(const f of e){const d=Math.cos(f.poleAngle),p=Math.sin(f.poleAngle),m=Math.atan2(d,p);for(const g of[1,-1]){const _=g===1?m:m+Math.PI,x=ky*.5+r1;u.position.set(f.poleX+d*x*g,f.poleZ+tl,f.poleY+p*x*g),u.rotation.set(0,_,0),u.updateMatrix(),c.setMatrixAt(h,u.matrix);const v=Yp*.5+r1;u.position.set(f.poleX+d*v*g,f.poleZ+jB,f.poleY+p*v*g),u.rotation.set(0,_,0),u.updateMatrix(),l.setMatrixAt(h,u.matrix),h++}}return c.instanceMatrix.needsUpdate=!0,c.computeBoundingSphere(),l.instanceMatrix.needsUpdate=!0,l.computeBoundingSphere(),t.add(c),t.add(l),t}function ck(e){return[{polygon:Nl({x:e.poleX,y:e.poleY,z0:e.poleZ,z1:e.poleZ+bs,angle:e.poleAngle,length:pl,width:pl}),height:e.poleZ+bs,baseHeight:e.poleZ},{polygon:Nl({x:e.poleX,y:e.poleY,z0:e.poleZ+bs,z1:e.poleZ+td,angle:e.poleAngle,length:Yp+.04,width:uu}),height:e.poleZ+td,baseHeight:e.poleZ+bs}]}const lk=10,a1=6,uk=.25,hk=.85,fk=.25,dk=.45,c1=.06,pk=.1,mk=.35,gk=.5,Ic=.3,_k=2;function xk(e,t){const n=e.normal,i=t.dirX*n[0]+t.dirY*n[1],o=t.dirX-2*i*n[0],s=t.dirY-2*i*n[1],r=e.z0*t.lengthPerMeter,a=e.z1*t.lengthPerMeter,[c,l]=e.wall;return[[c[0]+o*r,c[1]+s*r],[l[0]+o*r,l[1]+s*r],[l[0]+o*a,l[1]+s*a],[c[0]+o*a,c[1]+s*a]]}function Mk(e){return e.kind==="office_building"||yv(e)>=lk}function vk(e){let t=Math.imul(Math.round(e.x*10),73856093)^Math.imul(Math.round(e.y*10),19349663)|0;t=Math.imul(t^t>>>15,2246822519),t^=t>>>13;const n=(t>>>0)/4294967296;return c1+(pk-c1)*n}function yk(e){const t=[];for(const n of e.layers){if(n.role!=="ground"&&n.role!=="lower"&&n.role!=="mid")continue;const i=Math.max(1,n.repeatY),o=n.height/i;for(let s=0;s<i&&t.length<a1;s++){const r=n.zBottom-e.baseZ+s*o;t.push([r+o*uk,r+o*hk])}}return t.sort((n,i)=>n[0]-i[0]).slice(0,a1)}function Sk(e){let t=0,n=0;for(const i of e)t+=i[0],n+=i[1];return[t/e.length,n/e.length]}function Ek(e,t,n){const i=t[0]-e[0],o=t[1]-e[1],s=Math.hypot(i,o);if(s<1e-6)return null;let r=o/s,a=-i/s;return r*((e[0]+t[0])/2-n[0])+a*((e[1]+t[1])/2-n[1])<0&&(r=-r,a=-a),[r,a]}function wk(e,t){return t<=1?1:1-(1-gk)*e/(t-1)}function Tk(e,t,n,i,o,s){const r=Math.hypot(t[0]-e[0],t[1]-e[1]);if(r<_k)return;const a=(t[0]-e[0])/r,c=(t[1]-e[1])/r,l=[e[0]+a*Ic,e[1]+c*Ic],u=[t[0]-a*Ic,t[1]-c*Ic];for(let h=0;h<i.length;h++){const[f,d]=i[h],p=o*wk(h,i.length);s.push({wall:[l,u],z0:f,z1:d,normal:[n[0],n[1]],opacity:p,farOpacity:p*mk})}}function Ak(e){if(!Mk(e))return[];const t=yk(e);if(t.length===0)return[];const n=vk(e),i=[];for(const o of pr(e)){const s=o.polygon,r=Sk(s);for(let a=0;a<s.length;a++){const c=s[a],l=s[(a+1)%s.length],u=Ek(c,l,r);u&&Tk(c,l,u,t,n,i)}}return i}const bk=62,Ul=2.5,Rk=12,l1=6,Ck=18,Uo=Object.freeze({dirX:Be.x,dirY:Be.y,lengthPerMeter:yn,strength:1});function Pk(e,t){const n=(e-12)*Math.PI/12;t.dirX=Math.sin(n),t.dirY=-Math.cos(n);const i=(e-l1)/(Ck-l1),o=i>0&&i<1?bk*Math.sin(Math.PI*i):0,s=Math.tan(o*Math.PI/180);return t.lengthPerMeter=s>1/Ul?1/s:Ul,t.strength=Yn(0,Rk,o),t}function Ik(e,t,n){const i=-e.dirX*e.lengthPerMeter,o=-e.dirY*e.lengthPerMeter,s=t/Math.hypot(i,1,o);return n.x=i*s,n.y=s,n.z=o*s,n}const Ls={uShadowDelta:{value:new wt(0,0)},uSunDir:{value:new wt(Uo.dirX,Uo.dirY)},uSunLength:{value:Uo.lengthPerMeter},uSunStrength:{value:Uo.strength}},Ds={...Uo},zy=[];function Gy(){return Ls}function Lk(){return Ds}function Wy(e){const t=Ds.strength;e.material.opacity=e.opacity*t,e.alphaTest>0&&(e.material.alphaTest=e.alphaTest*t),e.material.visible=t>.001}function Dk(e){Ds.dirX=e.dirX,Ds.dirY=e.dirY,Ds.lengthPerMeter=e.lengthPerMeter,Ds.strength=e.strength,Ls.uShadowDelta.value.set(e.dirX*e.lengthPerMeter-Be.x*yn,e.dirY*e.lengthPerMeter-Be.y*yn),Ls.uSunDir.value.set(e.dirX,e.dirY),Ls.uSunLength.value=e.lengthPerMeter,Ls.uSunStrength.value=e.strength;for(const t of zy)Wy(t)}const Dh="#include <common>",Fl="#include <project_vertex>",Nk=`attribute float shadowH;
uniform vec2 uShadowDelta;
`,Ok=`attribute float shadowH;
attribute vec2 shadowSlope;
uniform vec2 uShadowDelta;
`,Uk=`${Fl}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, 0.0, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`,Fk=`${Fl}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, dot(shadowSlope, uShadowDelta) * shadowH, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`;function Vy(e,t=!1){if(e.userData.sunShadowAttached)return;const n=t?Ok:Nk,i=t?Fk:Uk;mo(e,"sunShadowAttached",t?"sunShadowSlope":"sunShadow",o=>{o.vertexShader.includes(Fl)&&(o.uniforms.uShadowDelta=Ls.uShadowDelta,o.vertexShader=o.vertexShader.includes(Dh)?o.vertexShader.replace(Dh,`${Dh}
${n}`):n+o.vertexShader,o.vertexShader=o.vertexShader.replace(Fl,i))}),Xy(e)}function Xy(e){const t={material:e,opacity:e.opacity,alphaTest:e.alphaTest};zy.push(t),Wy(t)}const Bk=16771266,kk=Vo+.02,Hk=3;let Ur=null;const zk=`attribute vec3 glare;
uniform vec2 uSunDir;
uniform float uSunLength;
uniform float uSunStrength;
varying float vGlareFacing;
`,Gk=`#include <begin_vertex>
vec2 glareR = reflect(uSunDir, glare.yz);
transformed.xz += glareR * glare.x * uSunLength;
vGlareFacing = smoothstep(${fk.toFixed(2)}, ${dk.toFixed(2)}, -dot(uSunDir, glare.yz)) * uSunStrength;
`;function Wk(e){mo(e,"glareSunAttached","glareSun",t=>{const n=Gy();t.uniforms.uSunDir=n.uSunDir,t.uniforms.uSunLength=n.uSunLength,t.uniforms.uSunStrength=n.uSunStrength,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
${zk}`).replace("#include <begin_vertex>",Gk),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying float vGlareFacing;`).replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.a *= vGlareFacing;`)})}function Yy(){return Ur||(Ur=new Je({color:Bk,vertexColors:!0,transparent:!0,blending:Vs,depthWrite:!1,side:Vt,polygonOffset:!0,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),Wk(Ur),Ur)}function Vk(e){const t=Yy();t.opacity=e,t.visible=e>.001}const Xk=[0,1,2,0,2,3];function Yk(e,t,n){const i=xk(e,$v);for(const o of Xk){const s=e.wall[o===0||o===3?0:1],[r,a]=i[o];n.pos.push(s[0],t(r,a)+kk,s[1]),n.col.push(1,1,1,o<2?e.opacity:e.farOpacity),n.glare.push(o<2?e.z0:e.z1,e.normal[0],e.normal[1])}}function $k(e,t){const n={pos:[],col:[],glare:[]};let i=0;for(const r of e)for(const a of Ak(r))Yk(a,t,n),i=Math.max(i,a.z1);if(n.pos.length===0)return null;const o=new ce;o.setAttribute("position",new Dt(new Float32Array(n.pos),3)),o.setAttribute("color",new Dt(new Float32Array(n.col),4)),o.setAttribute("glare",new Dt(new Float32Array(n.glare),3)),o.computeBoundingSphere(),o.boundingSphere&&(o.boundingSphere.radius+=i*Ul);const s=new Lt(o,Yy());return s.name="glassGlare",s.renderOrder=Hk,s.userData.noOcclusion=!0,s}const Kk=64;function $y(e){const t=Kk,n=new Uint8Array(t*t*4);for(let o=0;o<t;o++)for(let s=0;s<t;s++){const r=(o*t+s)*4;n[r]=255,n[r+1]=255,n[r+2]=255,n[r+3]=Math.round(Math.min(1,Math.max(0,e((s+.5)/t,(o+.5)/t)))*255)}const i=new qo(n,t,t,qe);return i.magFilter=Ae,i.minFilter=Ae,i.needsUpdate=!0,i}let u1=null;function qk(){return u1??=$y((e,t)=>{const n=Math.max(0,1-Math.hypot(e*2-1,t*2-1));return n*n*(3-2*n)*.65}),u1}let Fr=null;const Ky={uGlowGains:{value:new wt(1,1)}};function Zk(e,t){Ky.uGlowGains.value.set(e,t)}const Jk="vColor.rgb *= glowGroup < 0.5 ? 0.60 : (glowGroup < 1.5 ? 0.36 * uGlowGains.x : 0.42 * uGlowGains.y);";function Qk(e){e.uniforms.uGlowGains=Ky.uGlowGains,e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
attribute float glowGroup;
uniform vec2 uGlowGains;`).replace("#include <color_vertex>",`#include <color_vertex>
${Jk}`)}function qy(){return Fr||(Fr=new Je({map:qk(),vertexColors:!0,transparent:!0,opacity:0,blending:Vs,depthWrite:!1,fog:!1,side:Vt,visible:!1}),mo(Fr,"nightGlowGains","nightGlowGains",Qk),Fr)}function jk(e){const t=qy();t.opacity=e,t.visible=e>.001}function Bl(e,t,n,i,o={}){const s=[];for(const r of e.objects??[])r.kind==="lamp"&&s.push($U({x:r.x,y:r.y,z:r.z??0,rotationRad:r.rotationRad??0},n));for(const r of o.streetLights??[])s.push(...yF(r,n));for(const r of t)eH(r,n,i,o,s);return o.shopFront&&tH(o.shopFront,n,s),s}const h1=1;function tH(e,t,n){if(e.underAwnings){for(const i of e.awnings)n.push(...kU(i));return}for(const i of e.entrances){const o=i.x+Math.cos(i.angle)*h1,s=i.y+Math.sin(i.angle)*h1;n.push(...HU(i,t(o,s)))}}function eH(e,t,n,i,o){for(const s of e.projectingSigns??[])o.push(...KU(s,t));n&&oH(e,n,o),i.windowSpill&&nH(e,t,o)}function nH(e,t,n){for(const i of pr(e))(i.baseHeight??0)>0||n.push(...BU(i.polygon,t))}const iH={spill:1,shop:2};function oH(e,t,n){if(e.kind!=="commercial_building")return;const i=Dp(e,{biome:t(e.x,e.y)});for(const o of i?.items??[])o.kind==="billboard"&&n.push(ZU(o))}const f1=.5,sH=[[0,0],[1,0],[1,1],[0,1]],rH=[0,1,2,0,2,3],Zy=8;function aH(e,t){const[n,i,o,s]=e.corners,r=(n[0]+o[0])*.5,a=(n[1]+o[1])*.5,c=Math.max(.12,n[2]-t(r,a)),l=Zy,u=(f,d)=>{const p=n[0]+(i[0]-n[0])*f+(s[0]-n[0])*d,m=n[1]+(i[1]-n[1])*f+(s[1]-n[1])*d;return[p,m,t(p,m)+c]},h=[];for(let f=0;f<l;f++)for(let d=0;d<l;d++){const p=d/l,m=(d+1)/l,g=f/l,_=(f+1)/l,x=u(p,g),v=u(m,g),M=u(m,_),b=u(p,_),w=cH(x,v,M,b,u,p,m,g,_);w>0&&(x[2]+=w,v[2]+=w,M[2]+=w,b[2]+=w),h.push({...e,corners:[x,v,M,b],uvs:[[p,g],[m,g],[m,_],[p,_]]})}return h}function cH(e,t,n,i,o,s,r,a,c){const l=(s+r)*.5,u=(a+c)*.5,h=o(l,u)[2],f=Math.min((e[2]+n[2])*.5,(t[2]+i[2])*.5);let d=Math.max(0,h-f);const p=[[l,a,(e[2]+t[2])*.5],[r,u,(t[2]+n[2])*.5],[l,c,(i[2]+n[2])*.5],[s,u,(e[2]+i[2])*.5]];for(const[m,g,_]of p){const x=o(m,g)[2]-_;x>d&&(d=x)}return d}function lH(e,t,n,i,o,s,r){r[n]=e.group?iH[e.group]:0;const a=e.corners[t],c=e.cornerScale?e.cornerScale[t]:1,l=n*3;i[l]=a[0],i[l+1]=a[2],i[l+2]=a[1],o[l]=e.rgb[0]*c,o[l+1]=e.rgb[1]*c,o[l+2]=e.rgb[2]*c;const u=n*2,h=e.uvs?e.uvs[t]:sH[t];s[u]=e.pool?h[0]:f1,s[u+1]=e.pool?h[1]:f1}function uH(e,t){return t&&e.pool?aH(e,t):[e]}function*Jy(e,t){const n=t?e.reduce((u,h)=>u+(h.pool?Zy**2:1),0):e.length,i=new Float32Array(n*18),o=new Float32Array(n*18),s=new Float32Array(n*12),r=new Float32Array(n*6);let a=0;for(const u of e){for(const h of uH(u,t))for(const f of rH)lH(h,f,a++,i,o,s,r);yield}const c=new ce;c.setAttribute("position",new Dt(i,3)),c.setAttribute("color",new Dt(o,3)),c.setAttribute("uv",new Dt(s,2)),c.setAttribute("glowGroup",new Dt(r,1)),c.computeBoundingSphere();const l=new Lt(c,qy());return l.name="nightGlow",l.renderOrder=6,l.userData.noOcclusion=!0,l}function Qy(e,t){if(e.length===0)return null;const n=Jy(e,t);let i=n.next();for(;!i.done;)i=n.next();return i.value}async function U7(e,t,n){if(e.length===0||n.aborted)return null;const i=Jy(e,t);let o=performance.now(),s=i.next();for(;!s.done;){if(performance.now()-o>=6){if(await new Promise(r=>setTimeout(r,0)),n.aborted)return null;o=performance.now()}s=i.next()}return s.value}function hH(e,...t){const n=t[2],i=Qy(Bl(...t),n);return i&&e.add(i),i}const De=.05,el=.075,fH=new Q(3553598),dH=new Q(2895668),uo=new Q(16173326),to=new Q(2040617),Nh=new Q(15856629),jy=new Q(12107462),pH=new Q(5396576),d1=new Q(3093564),p1=new Q(1581614),mH=new Q(2830650),gH=new Q(2278750),_H=new Q(15680580),m1=new Q(4937059),xH=new Q(16774604);function An(e,t,n,i){const[o,s]=xL(e.cx,e.cy,e.facingRad,t,n);return[o,s,e.baseZ+i]}function me(e,t,n,i,o,s,r,a,c){const l=An(t,n,o,r),u=An(t,i,o,r),h=An(t,i,s,r),f=An(t,n,s,r),d=An(t,n,o,a),p=An(t,i,o,a),m=An(t,i,s,a),g=An(t,n,s,a);$t(e,d,p,m,g,c),$t(e,l,u,p,d,c),$t(e,u,h,m,p,c),$t(e,h,f,g,m,c),$t(e,f,l,d,g,c)}function Bs(e,t,n,i,o,s,r,a){$t(e,An(t,n,o,r),An(t,i,o,r),An(t,i,s,r),An(t,n,s,r),a)}function MH(e,t){const n=t.localW*.5,i=t.localD*.5;Bs(e,t,-n,n,-i,i,De,fH),Bs(e,t,-n+.15,n-.15,i-.35,i-.12,el,uo),Bs(e,t,-n+.15,n-.15,i-.9,i-.35,De+.01,dH)}function vH(e,t,n){const i=t.localW*.5,o=t.localD*.5,s=Math.max(2,Math.round(t.localW/3)+1);for(let a=0;a<s;a++){const c=-i+.09+(t.localW-.18)*a/(s-1);me(e,t,c-.04,c+.04,-o+.05,-o+.13,De,n+.06,d1)}const r=Math.max(2,Math.round(t.localD/3)+1);for(const a of[-1,1]){const c=a<0?-i+.09:i-.09;for(let l=0;l<r;l++){const u=-o+.09+(t.localD-.55)*l/(r-1);me(e,t,c-.04,c+.04,u-.04,u+.04,De,n+.06,d1)}}}function yH(e,t){const n=t.localW*.5,i=t.localD*.5,o=.62,s=.72,r=.18;me(e,t,-n,n,-i,-i+.18,De,De+r,to),me(e,t,-n+.05,n-.05,-i+.05,-i+.13,o,s,uo);for(const a of[-1,1]){const c=a<0?-n:n-.18,l=a<0?-n+.18:n;me(e,t,c,l,-i,i-.35,De,De+r,to);const u=a<0?-n+.05:n-.13,h=a<0?-n+.13:n-.05;me(e,t,u,h,-i+.05,i-.4,o,s,uo)}vH(e,t,s)}function SH(e,t,n){const i=n.width*.5,o=n.depth*.5,s=n.localX-i,r=n.localX+i,a=n.localY-o,c=n.localY+o,l=.09;Bs(e,t,s-l*.5,s+l*.5,a,c,el,Nh),Bs(e,t,r-l*.5,r+l*.5,a,c,el,Nh),Bs(e,t,s,r,a,a+l,el,Nh);const u=a+.55,h=u+.18;for(const m of[-.55,.55])Math.abs(m)+.3>i||(me(e,t,n.localX+m-.28,n.localX+m+.28,u,h,De,De+.13,jy),me(e,t,n.localX+m-.22,n.localX+m+.22,h-.02,h+.01,De+.05,De+.11,uo));const f=n.localY-.15,d=Math.min(1.4,n.width*.62);me(e,t,n.localX-d*.5,n.localX+d*.5,f-.22,f+.22,De,De+.05,pH);const p=n.flapRaised?.24:.09;me(e,t,n.localX-d*.44,n.localX+d*.44,f-.14,f+.14,De+.04,De+p,uo)}function g1(e,t,n,i,o,s){const r=i+o;me(e,t,n-.24,n-.1,r-.015,r+.015,s,s+.72,to),me(e,t,n-.24,n+.2,r-.015,r+.015,s+.58,s+.72,to),me(e,t,n-.24,n+.2,r-.015,r+.015,s+.3,s+.44,to),me(e,t,n+.08,n+.22,r-.015,r+.015,s+.32,s+.7,to)}function EH(e,t,n){const{localX:i,localY:o}=n.signPos;me(e,t,i-.07,i+.07,o-.07,o+.07,De,4.1,uo),me(e,t,i-.58,i+.58,o-.14,o+.14,3.05,4.35,to),me(e,t,i-.5,i+.5,o-.155,o+.155,3.13,4.27,uo),g1(e,t,i,o,.17,3.38),g1(e,t,i,o,-.17,3.38);const s=n.isVacant?gH:_H;me(e,t,i-.48,i+.48,o-.15,o+.15,2.75,3.02,to),me(e,t,i-.32,i+.32,o-.165,o+.165,2.81,2.96,s)}function wH(e,t,n){const{localX:i,localY:o}=n.payMachinePos;me(e,t,i-.36,i+.36,o-.3,o+.3,De,.18,jy),me(e,t,i-.28,i+.28,o-.22,o+.22,.18,1.58,uo),me(e,t,i-.2,i+.2,o+.2,o+.24,.92,1.38,p1),me(e,t,i-.2,i+.2,o-.24,o-.2,.92,1.38,p1),me(e,t,i-.38,i+.38,o-.36,o+.36,1.58,1.66,mH)}function TH(e,t,n){for(const i of n.lightPositions){const{localX:o,localY:s}=i;me(e,t,o-.05,o+.05,s-.05,s+.05,De,3.85,m1),me(e,t,o-.18,o+.18,s-.12,s+.28,3.82,3.96,m1),me(e,t,o-.13,o+.13,s-.06,s+.22,3.79,3.84,xH)}}function AH(e,t){if(e.length===0)return null;const n={pos:[],col:[]};for(const o of e){const s=o.x,r=o.y,a=t?t(s,r):o.baseZ,{localW:c,localD:l}=vp(o.w,o.d,o.facingRad),u={cx:s,cy:r,facingRad:o.facingRad,baseZ:a,localW:c,localD:l};MH(n,u),yH(n,u);for(const h of o.stalls)SH(n,u,h);EH(n,u,o),wH(n,u,o),TH(n,u,o)}if(n.pos.length===0)return null;const i=Mu(n,"parkingLots");return i.userData.noOcclusion=!0,i}const Fo=8,qi=64,kl=Fo+1,bH=.07,RH=.035,Ss=[52,86,40],Oh=[145,180,72],Uh=[92,74,58];function Lc(e,t,n){let i=Math.imul(e|0,668265261)^Math.imul(t|0,374761393)^Math.imul(n|0,2654435761);return i=Math.imul(i^i>>>16,2246822507),i=Math.imul(i^i>>>13,3266489909),((i^i>>>16)>>>0)/4294967296}function Ed(e,t,n){const i=Math.floor(e),o=Math.floor(t),s=e-i,r=t-o,a=s*s*(3-2*s),c=r*r*(3-2*r),l=Lc(i,o,n),u=Lc(i+1,o,n),h=Lc(i,o+1,n),f=Lc(i+1,o+1,n);return(l+(u-l)*a)*(1-c)+(h+(f-h)*a)*c}function CH(e,t,n){return .6*Ed(e/11,t/11,n)+.4*Ed(e/4.5,t/4.5,n+50)}function PH(e,t,n){const i=qi/2,o=Math.hypot(e+.5-i,t+.5-i)/i,s=CH(e,t,n),r=Math.min(1,Math.max(0,(o-.6)/.4)),a=.12+.5*r*r*(3-2*r),c=n/(Fo-1),l=Ed(e/15,t/15,121)-.5,u=Math.min(1,Math.max(0,(s-.5)*1.55+l*.98+c*.43+.35-.24*o));return[Math.round(Ss[0]+(Oh[0]-Ss[0])*u),Math.round(Ss[1]+(Oh[1]-Ss[1])*u),Math.round(Ss[2]+(Oh[2]-Ss[2])*u),o<=1&&s>a?255:0]}function IH(){const e=qi*kl,t=new Uint8Array(e*qi*4);for(let n=0;n<qi;n++)for(let i=0;i<e;i++){const o=Math.floor(i/qi),s=i%qi,r=(n*e+i)*4;o<Fo?t.set(PH(s,n,o),r):t.set([Uh[0],Uh[1],Uh[2],255],r)}return t}let Fh=null;function LH(){if(Fh)return Fh;const e=new qo(IH(),qi*kl,qi,qe);return e.colorSpace=ze,e.magFilter=Ae,e.minFilter=Ae,e.generateMipmaps=!1,e.needsUpdate=!0,Fh=e,e}function Bh(e,t,n,i,o){const s=e.pos.length/3,r=n/kl,a=(n+1)/kl;for(const c of t)e.pos.push(c[0],c[1],c[2]);e.uv.push(r,0,a,0,a,1,r,1);for(let c=0;c<4;c++)e.col.push(i,i,i),e.shellT.push(o);e.index.push(s,s+1,s+2,s,s+2,s+3)}function DH(){const e={pos:[],uv:[],col:[],shellT:[],index:[]},t=oa+.1,n=bH;Bh(e,[[-n,0,0],[n,0,0],[n,t,0],[-n,t,0]],Fo,.75,0),Bh(e,[[0,0,-n],[0,0,n],[0,t,n],[0,t,-n]],Fo,.75,0);for(let s=0;s<Fo;s++){const r=s/(Fo-1),a=oa+(1-oa)*r,c=bL(r);Bh(e,[[-c,a,c],[c,a,c],[c,a,-c],[-c,a,-c]],s,.55+.45*r,r)}const i=new ce;i.setAttribute("position",new Kt(e.pos,3));const o=new Float32Array(e.pos.length);for(let s=1;s<o.length;s+=3)o[s]=1;return i.setAttribute("normal",new Dt(o,3)),i.setAttribute("uv",new Kt(e.uv,2)),i.setAttribute("color",new Kt(e.col,3)),i.setAttribute("aShellT",new Kt(e.shellT,1)),i.setIndex(e.index),i}const NH={phaseX:.07,phaseZ:.09,speed:.9,amp:RH,zRatio:.8,cacheKey:"park-tree-canopy"},_1=new WeakMap;function OH(e){let t=_1.get(e);return t||(t=new be({map:LH(),vertexColors:!0,alphaTest:.5,side:Vt}),Vp(t,e,NH),_1.set(e,t)),t}const UH=new Q(.88,1,.9),FH=new Q(1.06,1.03,.86);function BH(e,t,n){if(e.length===0)return null;const i=new Ri(DH(),OH(t),e.length);i.name="parkTreeCanopy";const o=new Ee,s=new Q;return e.forEach((r,a)=>{o.position.set(r.x,r.z,r.y),o.rotation.set(0,r.rotationRad,0),o.scale.set(r.canopyRadius,r.height,r.canopyRadius),o.updateMatrix(),i.setMatrixAt(a,o.matrix),s.copy(UH).lerp(FH,r.tint),n?.isShadowedAt(r.x,r.y)&&s.multiplyScalar(sa),i.setColorAt(a,s)}),i.instanceMatrix.needsUpdate=!0,i.instanceColor&&(i.instanceColor.needsUpdate=!0),i.computeBoundingSphere(),i}function x1(e,t){const n=e[0]-t[0],i=e[1]-t[1],o=Math.hypot(n,i)||1;return{x:e[0],y:e[1],z:e[2],nx:n/o,ny:i/o}}function Bo(e,t,n,i,o){const[s,r,a,c,l,u=l]=i;for(const[h,f]of[!1,!0,!0,!1,!0,!1].entries()){const d=f?r:s,p=f?u:l,m=(t.x+t.nx*p)*(1-d)+(n.x+n.nx*p)*d,g=(t.y+t.ny*p)*(1-d)+(n.y+n.ny*p)*d,_=h===0||h===1||h===3?a:c;e.verts.push(m,t.z+(n.z-t.z)*d+_,g),e.colors.push(...o)}}const wd=.035,kh=.105,Hh=2.4,M1=.18;function kH(e,t,n,i,o){const s=.2-Ln,r=nr-.13,a=Math.max(0,i/o),c=Math.min(1,(i+M1)/o);c-a<1e-9||(Bo(e,t,n,[a,c,s,r,kh],[.89,.99,.73]),i>=-1e-8&&Bo(e,t,n,[a,a,s,r,wd,kh],[.35,.28,.18]),i+M1<=o+1e-8&&Bo(e,t,n,[c,c,s,r,kh,wd],[.08,.16,.15]))}function HH(e,t,n,i){const o=Math.hypot(n.x-t.x,n.y-t.y);if(o<.001)return i;const s=-Ln,r=nr;Bo(e,t,n,[0,1,s,r,wd],[.29,.64,.51]),Bo(e,t,n,[0,1,s,s+.2,.11],[.17,.21,.17]),Bo(e,t,n,[0,1,r-.36,r-.13,.055],[.095,.24,.22]),Bo(e,t,n,[0,1,r-.13,r,.11],[.79,1.04,.9]);for(let a=Math.floor(i/Hh);a*Hh<i+o;a++)kH(e,t,n,a*Hh-i,o);return i+o}function zH(e){const t={verts:[],colors:[]};for(const{left:n,right:i,rail:o}of e)if(o)for(const[s,r]of[[n,i],[i,n]]){let a=0;for(let c=1;c<Math.min(s.length,r.length);c++)a=HH(t,x1(s[c-1],r[c-1]),x1(s[c],r[c]),a)}return t}function tS(e,t){const n=zH(t),i=s4(e,Ay(t));if(!n.verts.length)return{verts:e,colors:i};const o=new Float32Array(e.length+n.verts.length),s=new Float32Array(o.length);return o.set(e),o.set(n.verts,e.length),s.set(i),s.set(n.colors,i.length),{verts:o,colors:s}}function GH(e){const t=new Float32Array(e.length),n=new Q(eS),i=new Q(6571827),o=[i.r/n.r,i.g/n.g,i.b/n.b];for(let s=0;s<e.length;s+=9){const[r,a]=WH(e,s),l=.67+((Math.imul(Math.round(r*50),73)^Math.imul(Math.round(a*50),151))&255)/340;for(let u=0;u<9;u++)t[s+u]=o[u%3]*l}return t}function WH(e,t){let n=-1,i=0,o=0;for(let s=0;s<9;s+=3){const r=t+s,a=t+(s+3)%9,c=(e[r]-e[a])**2+(e[r+2]-e[a+2])**2;c<=n||(n=c,i=e[r]+e[a],o=e[r+2]+e[a+2])}return[i,o]}const eS=4862760;function nS(){return new be({name:"railSleepers",color:eS,vertexColors:!0,side:Vt})}const iS=16317180,oS=15857145;let Dc=null,Nc=null;const sS={side:Vt,polygonOffset:!0,polygonOffsetFactor:0},VH=new Q(iS),XH=new Q(oS);function rS(e,t,n){const i=Ly();e.onBeforeCompile=o=>{o.uniforms.uMarkRoadDetail={value:i},o.vertexShader=`varying vec2 vMarkUv;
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
        diffuseColor.rgb = mix(diffuseColor.rgb, mAsphalt, mWear);`)},e.customProgramCacheKey=()=>`road-marking-wear:${n}`}function $p(){return Dc||(Dc=new Je({color:iS,...sS,polygonOffsetUnits:-1}),rS(Dc,.36,"line")),Dc}function Kp(){return Nc||(Nc=new Je({color:oS,...sS,polygonOffsetUnits:-2}),rS(Nc,.48,"decal")),Nc}function YH(e){$p().color.copy(VH).multiplyScalar(e),Kp().color.copy(XH).multiplyScalar(e)}const aS=new WeakMap;function cS(e,t){return Math.round(e[t]*1e3)+","+Math.round(e[t+2]*1e3)}function $H(e,t,n){const i=aS.get(t);if(!i)return;const o=new Uint8Array(n.length/3);for(let s=0;s<n.length;s+=3)o[s/3]=i.has(cS(n,s))?1:0;e.setAttribute("curbEdge",new Dt(o,1))}function zh(e){const t=new Float32Array(e.reduce((i,o)=>i+o.length,0));let n=0;for(const i of e)t.set(i,n),n+=i.length;return t}function lS(e,t){const n=[e.decalVertices],i=[],o=[];return t.markings&&(n.push(e.markingVertices),i.push(e.tintVertices),o.push(e.tintColors)),t.medianPlanting&&(i.push(e.planterVertices),o.push(e.planterColors)),{decalVertices:zh(n),tintVertices:zh(i),tintColors:zh(o)}}const KH=200;function v1(e){return Math.max(0,Math.floor(e/KH))}function Td(e,t,n){const i=new Map;for(let o=0;o+8<e.length;o+=9){const s=v1((e[o]+e[o+3]+e[o+6])/3),r=v1((e[o+2]+e[o+5]+e[o+8])/3),a=`${s},${r}`;if(n&&!n.has(a))continue;const c=i.get(a)??{cx:s,cy:r,v:[],c:[]};i.has(a)||i.set(a,c);for(let l=0;l<9;l++)c.v.push(e[o+l]),c.c.push(t[o+l])}return[...i.values()].map(o=>({cx:o.cx,cy:o.cy,verts:new Float32Array(o.v),colors:new Float32Array(o.c)}))}function uS(e,t){const n=new be({color:_M,side:Vt}),i=new be({color:d3,side:Vt,polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-1}),o=new be({vertexColors:!0,side:Vt});if(e){if(t){const s=new Set;for(let r=0;r<t.length;r+=3)s.add(cS(t,r));aS.set(i,s)}la(n,{...e,asphalt:!0}),la(i,{...e,tileGrid:!0}),la(o,e)}return{road:n,sidewalk:i,tint:o}}const ks=.2,Gh=.12,jn={length:1.3,height:.42,depth:.13,backInsetL:.04,backInsetH:.045},ye={pipeHalfGap:.06,pipeHalfT:.024,tipOverhang:.56,bandOffsets:[-.075,.075],bandHeight:.045,clampOffsets:[-.46,.46],clampHalfU:.045,jboxZ0:Aa+.18,jboxZ1:Aa+.42,jboxDepth:.1,jboxWidth:.12},qH=.015,ZH=.42,qt={width:.42,depth:.26,front:.08,mid:-.04,back:-.18,chamfer:.09,backScaleW:.78,backScaleH:.82,z0:or-.22,z1:sr+.22,forwardOffset:.22,sideOffset:.63},y1=or-.34,S1=sr+.34,JH=.045,E1=.05,Gt={centerU:.26,width:.24,z0:or-.15,z1:sr+.15,halfDepth:.008,frameWidth:.016},w1=.3,Ad=.08,QH=.015,To=8,jH=2,tz=new Q(9211795),ez=new Q(6909556),T1=new Q(5396318),nz=new Q(10923187),Br=new Q(8554639),A1=new Q(2040358),b1=new Q(7896450),R1=new Q(6054246),iz=new Q(2303529),eo=new Q(9409690),oz=new Q(15264492),Es=new Q(1920906),sz=new Q(4079682);function hS(e){const t=Math.cos(e.armAngle),n=Math.sin(e.armAngle);return{x:e.x,y:e.y,z:e.z,fx:t,fy:n,rx:-n,ry:t}}function rz(e){return{x:e.x,y:e.y,z:e.z,fx:Math.cos(e.facing),fy:Math.sin(e.facing),rx:Math.cos(e.armAngle),ry:Math.sin(e.armAngle)}}function j(e,t,n,i){return[e.x+e.rx*t+e.fx*n,e.y+e.ry*t+e.fy*n,e.z+i]}function Oc(e,t,n,i,o,s,r){const a=Math.min(s,i*.8),c=Math.min(s,o*.8);return[j(e,t-i+a,r,n-o),j(e,t+i-a,r,n-o),j(e,t+i,r,n-o+c),j(e,t+i,r,n+o-c),j(e,t+i-a,r,n+o),j(e,t-i+a,r,n+o),j(e,t-i,r,n+o-c),j(e,t-i,r,n-o+c)]}function ha(e,t,n,i=!1){const o=t[0];for(let s=1;s<t.length-1;s++){const r=t[i?s+1:s],a=t[i?s:s+1];yd(e,[o,r,a],n)}}function bd(e,t,n,i){const o=t.length;for(let s=0;s<o;s++){const r=(s+1)%o;$t(e,t[s],t[r],n[r],n[s],i)}}function az(e,t){const n=qt.sideOffset,i=(qt.z0+qt.z1)/2,o=qt.width/2,s=(qt.z1-qt.z0)/2,r=qt.forwardOffset+qt.front,a=qt.forwardOffset+qt.mid,c=qt.forwardOffset+qt.back,l=Oc(t,n,i,o,s,qt.chamfer,r),u=Oc(t,n,i,o,s,qt.chamfer,a),h=Oc(t,n,i,o*qt.backScaleW,s*qt.backScaleH,qt.chamfer*.85,c);ha(e,l,b1,!1),bd(e,l,u,b1),bd(e,u,h,R1),ha(e,h,R1,!0);for(const p of[sr,or]){const m=Oc(t,n,p,.15,.17,.055,r+.006);ha(e,m,iz,!1)}const f=n+o,d=f+.03;for(const p of[sr,or]){const m=p-.035,g=p+.035,_=qt.forwardOffset-.03,x=qt.forwardOffset+.03;$t(e,j(t,d,_,m),j(t,d,x,m),j(t,d,x,g),j(t,d,_,g),eo),$t(e,j(t,f,x,m),j(t,d,x,m),j(t,d,x,g),j(t,f,x,g),eo),$t(e,j(t,f,_,g),j(t,d,_,g),j(t,d,x,g),j(t,f,x,g),eo),$t(e,j(t,f,_,m),j(t,d,_,m),j(t,d,_,g),j(t,f,_,g),eo)}}function Hs(e,t,n,i,o,s,r,a,c){const l=[[n,o],[i,o],[i,s],[n,s]];for(let u=0;u<4;u++){const[h,f]=l[u],[d,p]=l[(u+1)%4];$t(e,j(t,h,f,r),j(t,d,p,r),j(t,d,p,a),j(t,h,f,a),c)}}function fS(e,t,n,i,o,s,r,a){const c=o-r,l=o+r,u=s-r,h=s+r;$t(e,j(t,n,l,u),j(t,i,l,u),j(t,i,l,h),j(t,n,l,h),a),$t(e,j(t,i,c,u),j(t,n,c,u),j(t,n,c,h),j(t,i,c,h),a),$t(e,j(t,n,c,h),j(t,i,c,h),j(t,i,l,h),j(t,n,l,h),a),$t(e,j(t,n,l,u),j(t,i,l,u),j(t,i,c,u),j(t,n,c,u),a)}function cz(e,t){const n=JH/2,i=qt.forwardOffset,o=ks/2+.015;for(const m of[y1,S1])Hs(e,t,-o,o,-o,o,m-E1/2,m+E1/2,eo),fS(e,t,0,qt.sideOffset+n,i,m,n,eo);const s=qt.sideOffset-n,r=qt.sideOffset+n;Hs(e,t,s,r,i-n,i+n,y1,qt.z0+.02,eo),Hs(e,t,s,r,i-n,i+n,qt.z1-.02,S1,eo);const a=Gt.centerU-Gt.width/2,c=Gt.centerU+Gt.width/2,l=i+Gt.halfDepth,u=i-Gt.halfDepth;$t(e,j(t,a,l,Gt.z0),j(t,c,l,Gt.z0),j(t,c,l,Gt.z1),j(t,a,l,Gt.z1),oz),$t(e,j(t,c,u,Gt.z0),j(t,a,u,Gt.z0),j(t,a,u,Gt.z1),j(t,c,u,Gt.z1),sz);const h=Gt.frameWidth,f=l+.002;$t(e,j(t,a,f,Gt.z0),j(t,c,f,Gt.z0),j(t,c,f,Gt.z0+h),j(t,a,f,Gt.z0+h),Es),$t(e,j(t,a,f,Gt.z1-h),j(t,c,f,Gt.z1-h),j(t,c,f,Gt.z1),j(t,a,f,Gt.z1),Es),$t(e,j(t,a,f,Gt.z0+h),j(t,a+h,f,Gt.z0+h),j(t,a+h,f,Gt.z1-h),j(t,a,f,Gt.z1-h),Es),$t(e,j(t,c-h,f,Gt.z0+h),j(t,c,f,Gt.z0+h),j(t,c,f,Gt.z1-h),j(t,c-h,f,Gt.z1-h),Es);const d=Gt.centerU+.036,p=Gt.centerU-.036;$t(e,j(t,d-.018,f,Gt.z0+.25),j(t,d+.018,f,Gt.z0+.25),j(t,d+.018,f,Gt.z1-.07),j(t,d-.018,f,Gt.z1-.07),Es),$t(e,j(t,p-.018,f,Gt.z0+.07),j(t,p+.018,f,Gt.z0+.07),j(t,p+.018,f,Gt.z1-.07),j(t,p-.018,f,Gt.z1-.07),Es)}function lz(e,t){const n=hS(t);az(e,n),cz(e,n)}function uz(e,t,n){const i=Hn,o=jn.length/2,s=jn.height/2,r=jn.depth/2,a=-.13/2,c=o-jn.backInsetL,l=s-jn.backInsetH,u=[j(t,n-o,r,i-s),j(t,n+o,r,i-s),j(t,n+o,r,i+s),j(t,n-o,r,i+s)],h=[j(t,n-c,a,i-l),j(t,n+c,a,i-l),j(t,n+c,a,i+l),j(t,n-c,a,i+l)];ha(e,u,ez,!1),bd(e,u,h,T1),ha(e,h,T1,!0)}function hz(e,t,n){const i=n+ye.tipOverhang,o=Aa;for(const f of[-.06,ye.pipeHalfGap])fS(e,t,0,i,f,o,ye.pipeHalfT,nz);const s=ks/2+.018;for(const f of ye.bandOffsets)Hs(e,t,-s,s,-s,s,o+f-ye.bandHeight/2,o+f+ye.bandHeight/2,Br);const r=-ks/2-ye.jboxDepth,a=-ks/2,c=ye.jboxWidth/2;Hs(e,t,r,a,-c,c,ye.jboxZ0,ye.jboxZ1,Br),$t(e,j(t,r,-c,ye.jboxZ1),j(t,a,-c,ye.jboxZ1),j(t,a,c,ye.jboxZ1),j(t,r,c,ye.jboxZ1),Br);const l=ye.pipeHalfGap+ye.pipeHalfT+.015,u=Hn+jn.height/2-.04;for(const f of ye.clampOffsets){const d=n+f;Hs(e,t,d-ye.clampHalfU,d+ye.clampHalfU,-l,l,o-ye.pipeHalfT-.015,o+ye.pipeHalfT+.015,Br),$t(e,j(t,d-.025,-.02,u),j(t,d+.025,-.02,u),j(t,d+.025,-.04,o-ye.pipeHalfT),j(t,d-.025,-.04,o-ye.pipeHalfT),Br)}const h=n-.14;$t(e,j(t,h-.015,-.13/2,Hn+.08),j(t,h+.015,-.13/2,Hn+.08),j(t,h+.015,-.14,Hn+.17),j(t,h-.015,-.14,Hn+.17),A1),$t(e,j(t,h-.015,-.14,Hn+.17),j(t,h+.015,-.14,Hn+.17),j(t,h+.015,-.06,o-ye.pipeHalfT),j(t,h-.015,-.06,o-ye.pipeHalfT),A1)}function fz(e,t){const n=rz(t);hz(e,n,t.armLength),uz(e,n,t.armLength)}const qp=new Q(.05,.95,.75),dz=new Q(1,.72,.05),Zp=new Q(1,.12,.08),Jr=new Q(.1,.11,.12);function dS(e){const t=Math.cos(e.armAngle),n=Math.sin(e.armAngle),i=-n,o=t,s=jn.height/2;return[{x:e.x,y:e.y,z0:e.z,z1:e.z+YF,angle:0,length:ks,width:ks},{x:e.x+t*e.armLength/2,y:e.y+n*e.armLength/2,z0:e.z+Aa-Gh/2,z1:e.z+Aa+Gh/2,angle:e.armAngle,length:e.armLength,width:Gh},{x:e.headX,y:e.headY,z0:e.z+Hn-s,z1:e.z+Hn+s,angle:e.armAngle,length:jn.length,width:jn.depth},{x:e.x+t*qt.forwardOffset+i*qt.sideOffset,y:e.y+n*qt.forwardOffset+o*qt.sideOffset,z0:e.z+qt.z0,z1:e.z+qt.z1,angle:e.armAngle+Math.PI/2,length:qt.width,width:qt.depth}]}function pz(e){if(e.length===0)return null;const t={pos:[],col:[]};for(const n of e){const[i]=dS(n);ri(t,i,tz),fz(t,n),lz(t,n)}return Mu(t,"trafficSignalPoles")}function mz(e){return dS(e).map(t=>({polygon:Nl(t),height:t.z1-e.z,...t.z0>e.z+.01?{baseHeight:t.z0-e.z}:{}}))}function gz(e,t){if(t<3||t>=5){const a=t>=5,c=a?t-5:t,l=-Math.sin(e.vehicleHeading),u=Math.cos(e.vehicleHeading),h=(c-1)*ZH*(a?-1:1),f=a?e.facing+Math.PI:e.facing,d=jn.depth/2+qH-Ad/2,p=Math.cos(f)*d,m=Math.sin(f)*d;return{x:e.headX+l*h+p,y:e.headY+u*h+m,z:e.z+Hn,facing:f}}const n=hS(e),i=qt.forwardOffset+qt.front+QH-Ad/2,[o,s,r]=j(n,qt.sideOffset,i,t===3?sr:or);return{x:o,y:s,z:r,facing:e.armAngle}}const _z={green:0,yellow:1,red:2};function xz(e,t){const n=VF(e.timing,t,e.vehicleHeading),i=Qc(e.timing,t,e.roadHeading),o=_z[n];let s=i==="stop"?2:0;return i==="blink"&&Math.floor(t*jH)%2===1&&(s=3),o*4+s}const Wh=[qp,dz,Zp];function C1(e,t){const n=Math.floor(e/4),i=e%4;if(t<Wh.length)return n===t?Wh[t]:Jr;if(t>=5){const o=t-5;return n===o?Wh[o]:Jr}return t===3?i===2?Zp:Jr:i===0?qp:Jr}const Mz=.07,$i=2,Rd=new Q(0,0,0);let P1=null;function vz(e){P1??=$y(iF);const t=new Ni(1,1);t.rotateX(-Math.PI/2);const n=new Je({map:P1,transparent:!0,opacity:0,blending:Vs,depthWrite:!1,fog:!1,visible:!1}),i=new Ri(t,n,Math.max(1,e.length*$i));i.name="trafficSignalGlow",i.count=e.length*$i,i.renderOrder=6,i.frustumCulled=!1;const o=new ne,s=new Xo,r=new N,a=new N;return e.forEach((c,l)=>{const u=c.z+Mz,h=my*2;r.set(c.headX+Math.cos(c.facing)*O_,u,c.headY+Math.sin(c.facing)*O_),i.setMatrixAt(l*$i,o.compose(r,s,a.set(h,1,h)));const f=nF*2;r.set(c.x+Math.cos(c.armAngle)*U_,u,c.y+Math.sin(c.armAngle)*U_),i.setMatrixAt(l*$i+1,o.compose(r,s,a.set(f,1,f))),i.setColorAt(l*$i,Rd),i.setColorAt(l*$i+1,Rd)}),i}class yz{constructor(t){this.poles=t;const n=new eu(w1/2,w1/2,Ad,6);n.rotateX(Math.PI/2);const i=new Je({color:16777215});this.mesh=new Ri(n,i,Math.max(1,t.length*To)),this.mesh.name="trafficSignalLamps",this.mesh.count=t.length*To,this.codes=new Int8Array(t.length).fill(-1);const o=new ne,s=new Xo,r=new N,a=new N(1,1,1),c=new N(0,1,0);t.forEach((l,u)=>{for(let h=0;h<To;h++){const f=gz(l,h);s.setFromAxisAngle(c,Math.PI/2-f.facing),o.compose(r.set(f.x,f.z,f.y),s,a),this.mesh.setMatrixAt(u*To+h,o),this.mesh.setColorAt(u*To+h,Jr)}}),this.mesh.frustumCulled=!1,this.glowMesh=vz(t)}mesh;glowMesh;codes;glowColor=new Q;setGlowStrength(t){const n=this.glowMesh.material;n.opacity=t,n.visible=t>.001,this.glowMesh.visible=n.visible}writeGlow(t,n){const i=C1(n,Math.floor(n/4));this.glowMesh.setColorAt(t*$i,this.glowColor.copy(i).multiplyScalar(F_));const o=n%4;let s=Rd;o===2?s=Zp:o===0&&(s=qp),this.glowMesh.setColorAt(t*$i+1,this.glowColor.copy(s).multiplyScalar(F_))}update(t){let n=!1;for(let i=0;i<this.poles.length;i++){const o=xz(this.poles[i],t);if(o!==this.codes[i]){this.codes[i]=o;for(let s=0;s<To;s++)this.mesh.setColorAt(i*To+s,C1(o,s));this.writeGlow(i,o),n=!0}}n&&(this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0),this.glowMesh.instanceColor&&(this.glowMesh.instanceColor.needsUpdate=!0))}dispose(){for(const t of[this.mesh,this.glowMesh])t.geometry.dispose(),t.material.dispose(),t.dispose()}}const Sz=60,Ez=80,wz=26,I1={along:20,across:12},Tz={along:8,across:12},Az={along:24,across:16};function bz(e){if(!e)return[];const t=new Set;for(const[o,s]of Object.entries(e))s==="station"&&t.add(o);const n=[],i=new Set;for(const o of t)i.has(o)||n.push(Rz(o,t,i));return n}function Rz(e,t,n){n.add(e);const i=[e];let o=0,s=0,r=0;for(;i.length>0;){const[a,c]=i.pop().split(",").map(Number);o+=a+.5,s+=c+.5,r++;for(const l of[`${a+1},${c}`,`${a-1},${c}`,`${a},${c+1}`,`${a},${c-1}`])t.has(l)&&!n.has(l)&&(n.add(l),i.push(l))}return{x:o/r*de,y:s/r*de}}function Cz(e,t){let n=null;for(const i of e){const o=i.points,s=i.closed?o.length:o.length-1;for(let r=0;r<s;r++){const a=Pz(o[r],o[(r+1)%o.length],t);a&&(!n||a.dist<n.dist)&&(n=a)}}return n}function Pz(e,t,n){const i=t.x-e.x,o=t.y-e.y,s=Math.hypot(i,o);if(s<1e-6)return null;const r=Math.max(0,Math.min(1,((n.x-e.x)*i+(n.y-e.y)*o)/(s*s))),a=e.x+i*r,c=e.y+o*r;return{x:a,y:c,dx:i/s,dy:o/s,dist:Math.hypot(n.x-a,n.y-c)}}function Uc(e,t,n,i,o){const s=(Math.abs(n)*o.along+Math.abs(i)*o.across)/2,r=(Math.abs(i)*o.along+Math.abs(n)*o.across)/2;return{x:e-s,y:t-r,w:s*2,h:r*2}}function Iz(e,t){const{x:n,y:i,dx:o,dy:s}=e,r=wz;return{id:`station_${t+1}`,name:`駅${t+1}`,entry:Uc(n-o*r,i-s*r,o,s,I1),stop:Uc(n,i,o,s,Tz),platform:Uc(n,i,o,s,Az),exit:Uc(n+o*r,i+s*r,o,s,I1)}}function Lz(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(const r of e.points)t=Math.min(t,r.x),n=Math.max(n,r.x),i=Math.min(i,r.y),o=Math.max(o,r.y);const s=(t+n)/2;return[{x:s,y:i},{x:s,y:o}]}function Dz(e,t){const n=e.filter(r=>r.points.length>=2);if(n.length===0)return[];const i=t.length>0?t.map(r=>({site:r,paths:n,maxDist:Sz})):n.filter(r=>r.closed&&r.points.length>=3).flatMap(r=>Lz(r).map(a=>({site:a,paths:[r],maxDist:1/0}))),o=[],s=[];for(const{site:r,paths:a,maxDist:c}of i){const l=Cz(a,r);!l||l.dist>c||s.some(u=>Math.hypot(u.x-l.x,u.y-l.y)<Ez)||(s.push({x:l.x,y:l.y}),o.push(Iz(l,o.length)))}return o}const Nz=4;var Et=(e=>(e[e.SIDEWALK=0]="SIDEWALK",e[e.ROAD=1]="ROAD",e[e.BUILDING=2]="BUILDING",e[e.PARK=3]="PARK",e[e.WATER=4]="WATER",e[e.RAIL=5]="RAIL",e[e.PAINT_SHOP=6]="PAINT_SHOP",e[e.CRUSHER=7]="CRUSHER",e))(Et||{});const Jp=1,Qp=2,jp=4,t0=8,pS={R1_1L:1,R1_2L:2,R2_4L:4,R3_4L_MED:5,R4_6L_MED:7},L1={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:2,S4_ARCADE:1,S5_WATERFRONT:1},Cd={S1_STANDARD:1,S2_BOULEVARD:2,S3_COMMERCIAL:3,S4_ARCADE:4,S5_WATERFRONT:5},Oz={none:0,planted_trees:1,guardrail_lights:2,expressway_pillars:3},mS=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],gS={imperial_moat:0,marunouchi_cbd:1,shibuya_neon:2,shinjuku_west:3,akiba_rail:4,bunkyo_hill:5,ueno_shitamachi:6,bay_warehouse:7},F7={imperial_moat:"皇居・日比谷エリア",marunouchi_cbd:"丸の内・大手町ビジネス街",shibuya_neon:"渋谷・原宿繁華街",shinjuku_west:"西新宿高層ビル街",akiba_rail:"秋葉原・神田電気街",bunkyo_hill:"本郷・文京山の手台地",ueno_shitamachi:"上野・御徒町下町",bay_warehouse:"芝浦・東京湾岸埠頭"},e0=.5,Uz={imperial_moat:["park_moat","courtyard"],marunouchi_cbd:["courtyard","tower_deck","station_plaza"],shibuya_neon:["dense_alley","station_plaza","parking_lot"],shinjuku_west:["tower_deck","parking_lot","courtyard"],akiba_rail:["dense_alley","rooftop_cluster","parking_lot"],bunkyo_hill:["courtyard","park_moat","rooftop_cluster"],ueno_shitamachi:["dense_alley","park_moat","rooftop_cluster"],bay_warehouse:["pier_warehouse","parking_lot","courtyard"]},Fz={imperial_moat:[0,2],marunouchi_cbd:[6,8],shibuya_neon:[4,7],shinjuku_west:[7,8],akiba_rail:[3,6],bunkyo_hill:[2,5],ueno_shitamachi:[2,4],bay_warehouse:[2,5]},Bz=["imperial_moat","marunouchi_cbd","shibuya_neon","shinjuku_west","akiba_rail","bunkyo_hill","ueno_shitamachi","bay_warehouse"],D1=["pistol","smg","shotgun","dual_pistol","flamethrower","rocket","grenade","molotov"];function _S(e){return lu(e)}function Qr(e,t,n){return iu(e,t,n)}function Bn(e,t,n){e.tiles[e.i]=t?Et.BUILDING:Et.SIDEWALK,e.heights[e.i]=t?n:0}const kz={park_moat:e=>{const t=e.lx===0||e.ly===0||e.lx===e.w-1||e.ly===e.h-1;e.tiles[e.i]=e.biome==="imperial_moat"&&t?Et.WATER:Et.PARK,e.heights[e.i]=0},courtyard:e=>{const t=e.lx>=2&&e.lx<=e.w-3&&e.ly>=2&&e.ly<=e.h-3,n=Math.floor(e.w/2);t?(e.tiles[e.i]=e.lx===n&&e.ly===Math.floor(e.h/2)?Et.PARK:Et.SIDEWALK,e.heights[e.i]=0):e.lx===n&&e.ly===0?Bn(e,!1,0):Bn(e,!0,e.pickH())},parking_lot:e=>{Bn(e,e.lx===0&&e.ly===0,2)},dense_alley:e=>{const t=Math.floor(e.w/2);e.lx===t||e.ly===Math.floor(e.h/2)?(Bn(e,!1,0),e.lx===t&&(e.elevatedTiles[e.i]=3,e.elevatedHeights[e.i]=2)):Bn(e,!0,e.pickH(-1))},tower_deck:e=>{e.lx>=Math.floor(e.w*.25)&&e.lx<=Math.floor(e.w*.75)&&e.ly>=Math.floor(e.h*.25)&&e.ly<=Math.floor(e.h*.75)?Bn(e,!0,Math.max(7,e.pickH(2))):(Bn(e,!1,0),e.elevatedTiles[e.i]=3,e.elevatedHeights[e.i]=2)},station_plaza:e=>{Bn(e,e.lx>=1&&e.lx<=e.w-2&&e.ly===0,3)},pier_warehouse:e=>{if(e.ly>=e.h-2&&e.biome==="bay_warehouse"){e.tiles[e.i]=Et.WATER,e.heights[e.i]=0;return}const t=e.lx>=1&&e.lx<=e.w-2&&e.ly>=1&&e.ly<=e.h-3&&e.lx%3!==0;Bn(e,t,2)},rooftop_cluster:e=>{e.lx===Math.floor(e.w/2)?(Bn(e,!1,0),e.ly===Math.floor(e.h/2)&&(e.elevatedTiles[e.i]=3,e.elevatedHeights[e.i]=3)):Bn(e,!0,3+Math.max(0,e.heightBias))}};function Hz(e,t,n,i,o,s,r,a){const{tileRect:c,archetype:l,biome:u,seed:h,heightBias:f}=e,d=_S(h),[p,m]=Fz[u],g=kz[l],_=(w=0)=>{const A=p+Math.floor(d()*(m-p+1))+f+w;return Math.max(1,Math.min(10,A))},x=Math.max(0,c.x),v=Math.max(0,c.y),M=Math.min(t,c.x+c.w),b=Math.min(n,c.y+c.h);for(let w=v;w<b;w++)for(let A=x;A<M;A++){const C=w*t+A;i[C]===Et.ROAD||s[C]>0||i[C]===Et.RAIL||g({i:C,lx:A-c.x,ly:w-c.y,w:c.w,h:c.h,biome:u,heightBias:f,tiles:i,heights:o,elevatedTiles:r,elevatedHeights:a,pickH:_})}}function N1(e,t,n){let i=e,o=t;for(;i<o&&n(i);)i++;for(;o>i&&n(o);)o--;return[i,o]}function zz(e,t,n,i,o){const s=Math.floor((n+i)/2),r=Math.floor((e+t)/2),[a,c]=N1(e,t,d=>o(d,s)),[l,u]=N1(n,i,d=>o(r,d)),h=c-a+1,f=u-l+1;return h<3||f<3?null:{x:a,y:l,w:h,h:f}}function Gz(e,t,n,i){if(e===t&&n>=1)return!0;const o=i.length>0?i[i.length-1].archetype:null,s=i.length>1?i[i.length-2].archetype:null;return e===o&&e===s}function Wz(e,t,n,i,o,s,r,a){if(t)return t;const c=e[(n+i)%e.length];if(!Gz(c,o,s,a))return c;const l=a.length>0?a[a.length-1].archetype:null,u=h=>h!==o&&h!==r&&h!==l;return e.find(u)??e.find(h=>h!==l)??e[0]}function Vz(e,t,n,i,o,s,r,a,c,l,u){const{width:h,height:f,tiles:d,heights:p,sidewalkStyles:m,biomes:g,elevatedTiles:_,elevatedHeights:x}=e,v=Math.floor(t.y+t.h/2)*h+Math.floor(t.x+t.w/2),M=Bz[g[v]]??"shibuya_neon",b=`blk_${r}_${n}_${i}`,w=o.blocks[b],A=Uz[w?.biome??M],C=Wz(A,w?.archetype,n,i,a,c,l,u),S={id:b,biome:w?.biome??M,archetype:C,seed:w?.seed??s+n*31+i*97,heightBias:w?.heightBias??0,tileRect:t};return Hz(S,h,f,d,p,m,_,x),S}function Xz(e,t,n,i,o){const{width:s,tiles:r,sidewalkStyles:a}=e,c=(d,p)=>{const m=p*s+d;return r[m]===Et.ROAD||a[m]>0},l=Array.from(new Set(t.map(d=>d.gridPos.x))).sort((d,p)=>d-p),u=Array.from(new Set(t.map(d=>d.gridPos.y))).sort((d,p)=>d-p),h=[],f=[];for(let d=0;d<u.length-1;d++){let p=null,m=0;for(let g=0;g<l.length-1;g++){const _=zz(l[g]+1,l[g+1]-1,u[d]+1,u[d+1]-1,c);if(!_)continue;const x=Vz(e,_,g,d,n,i,o,p,m,f[g],h);h.push(x),m=x.archetype===p?m+1:1,p=x.archetype,f[g]=x.archetype}}return h}function Yz(e,t,n,i){const{width:o,height:s,tiles:r,heights:a,sidewalkStyles:c,elevatedTiles:l,elevatedHeights:u}=e;if(t<0||n<0||t>=o||n>=s)return;const h=n*o+t;r[h]!==Et.ROAD&&(r[h]=Et.SIDEWALK,a[h]=0,c[h]=i,i===Cd.S4_ARCADE&&(l[h]=3,u[h]=2))}function $z(e,t,n,i,o,s,r,a){const{width:c,height:l,tiles:u,heights:h,medianTiles:f,roadArrows:d}=e;if(t<0||n<0||t>=c||n>=l)return;const p=n*c+t;if(u[p]=Et.ROAD,h[p]=0,s>0&&i===0){o&&(f[p]=s);return}d[p]|=i<0?r:a}function O1(e,t,n,i,o,s,r){for(let a=1;a<=s;a++){const c=i+o*a;Yz(e,n?t:c,n?c:t,r)}}function Kz(e){const{targets:t,c:n,isHorizontal:i,fixedCoord:o,halfNeg:s,halfPos:r}=e;O1(t,n,i,o-s,-1,e.negSwW,e.negSwCode),O1(t,n,i,o+r,1,e.posSwW,e.posSwCode);for(let a=-s;a<=r;a++){const c=i?n:o+a,l=i?o+a:n;$z(t,c,l,a,e.allowMedian,e.effMedianCode,e.negArrow,e.posArrow)}}function qz(e,t,n,i,o,s){return(e?t>0:t<0)?{negSwW:n,negSwCode:i,posSwW:o,posSwCode:s}:{negSwW:o,negSwCode:s,posSwW:n,posSwCode:i}}function Zz(e,t,n,i,o,s,r,a,c,l,u,h,f,d,p,m,g,_,x,v,M){const b={width:e,height:t,tiles:p,heights:m,sidewalkStyles:g,medianTiles:_,elevatedTiles:x,elevatedHeights:v,roadArrows:M},w=Math.abs(o-n)>=Math.abs(s-i),A=Math.floor(r/2),C=r-1-A,S=r===5||r===7?a:0,y=2,P=w?n:i,I=w?o:s,L=w?i:n,U=Math.min(P,I),V=Math.max(P,I),H=I>=P?1:-1,{negSwW:X,negSwCode:k,posSwW:tt,posSwCode:ot}=qz(w,H,c,l,u,h),lt=w?Qp:Jp,Tt=w?t0:jp;for(let bt=U;bt<=V;bt++){const Y=S>0&&Math.abs(bt-P)>f+y&&Math.abs(bt-I)>d+y;Kz({targets:b,c:bt,isHorizontal:w,fixedCoord:L,halfNeg:A,halfPos:C,negSwW:X,negSwCode:k,posSwW:tt,posSwCode:ot,allowMedian:Y,effMedianCode:S,negArrow:lt,posArrow:Tt})}}function Jz(e,t,n,i,o,s,r,a,c,l,u,h){const f=Math.max(Math.abs(o-n),Math.abs(s-i),1);for(let d=0;d<=f;d++){const p=Math.round(n+(o-n)*d/f),m=Math.round(i+(s-i)*d/f);if(p<0||m<0||p>=e||m>=t)continue;const g=m*e+p;c[g]=r,l[g]=a,u&&(h[g]=Et.RAIL)}}function Qz(e,t){const n=t.get(e.from),i=t.get(e.to);if(!n||!i)return e;const o=Math.abs(n.gridPos.x-i.gridPos.x)+Math.abs(n.gridPos.y-i.gridPos.y),s=e.roadProfile==="R3_4L_MED"||e.roadProfile==="R4_6L_MED";return o<6&&s?{...e,roadProfile:"R2_4L",medianStyle:"none"}:e}function jz(e,t){const n=e.roads.map(o=>Qz(o,t)),i=new Map;for(const o of e.anchors)i.set(o.id,{wBox:2,hBox:2});for(const o of n){const s=t.get(o.from),r=t.get(o.to);if(!s||!r)continue;const a=pS[o.roadProfile],c=Math.abs(s.gridPos.x-r.gridPos.x)>=Math.abs(s.gridPos.y-r.gridPos.y),l=i.get(s.id),u=i.get(r.id);!l||!u||(c?(l.hBox=Math.max(l.hBox,a),u.hBox=Math.max(u.hBox,a)):(l.wBox=Math.max(l.wBox,a),u.wBox=Math.max(u.wBox,a)))}return{resolvedRoads:n,nodeBox:i}}function tG(e,t,n,i){const o=n.get(t.from),s=n.get(t.to);if(!o||!s)return;const{width:r,height:a,tiles:c,heights:l,sidewalkStyles:u,medianTiles:h,elevatedTiles:f,elevatedHeights:d,roadArrows:p}=e,m=pS[t.roadProfile],g=Oz[t.medianStyle],_=L1[t.sidewalkLeft],x=Cd[t.sidewalkLeft],v=L1[t.sidewalkRight],M=Cd[t.sidewalkRight],b=i.get(o.id),w=i.get(s.id);if(!b||!w)return;const A=Math.abs(o.gridPos.x-s.gridPos.x)>=Math.abs(o.gridPos.y-s.gridPos.y),C=Math.ceil(A?b.wBox/2:b.hBox/2),S=Math.ceil(A?w.wBox/2:w.hBox/2),P=o.gridPos.x===s.gridPos.x||o.gridPos.y===s.gridPos.y?[[o.gridPos.x,o.gridPos.y,s.gridPos.x,s.gridPos.y,C,S]]:[[o.gridPos.x,o.gridPos.y,s.gridPos.x,o.gridPos.y,C,1],[s.gridPos.x,o.gridPos.y,s.gridPos.x,s.gridPos.y,1,S]];for(const[I,L,U,V,H,X]of P)Zz(r,a,I,L,U,V,m,g,_,x,v,M,H,X,c,l,u,h,f,d,p)}function eG(e,t,n,i){for(const o of t)tG(e,o,n,i)}function nG(e,t,n){const{width:i,height:o,tileSize:s,tiles:r,elevatedTiles:a,elevatedHeights:c}=e,l=t.type==="expressway_2l"?1:2,u=t.type==="railway_loop"&&t.isOuterBoundary,h=t.waypoints;for(let f=0;f<h.length;f++){const[d,p]=h[f];u&&n.push({x:(d+.5)*s,y:(p+.5)*s});const m=f+1;if(m>=h.length&&!u)continue;const[g,_]=h[m%h.length];Jz(i,o,d,p,g,_,l,2+t.elevationOffset,a,c,!!u,r)}}function iG(e,t){const n=[];for(const i of t)nG(e,i,n);return n}function oG(e,t){const{width:n,height:i,tiles:o,heights:s,baseElevations:r,elevatedTiles:a,medianTiles:c}=e;if(t.x<0||t.y<0||t.x>=n||t.y>=i)return;const l=t.y*n+t.x;t.tile!==void 0&&(o[l]=t.tile),t.height!==void 0&&(s[l]=t.height),t.baseElevation!==void 0&&(r[l]=t.baseElevation),t.elevatedTile!==void 0&&(a[l]=t.elevatedTile),t.medianTile!==void 0&&(c[l]=t.medianTile)}function sG(e,t){for(const n of t.patches)oG(e,n)}function rG(e){const t=e%6;return t===1?"armor":t===3?"health":"powerup"}function aG(e,t,n,i){const o=(t+.5)*i,s=(n+.5)*i;if(e%2===0)return{id:`pk_${e}`,x:o,y:s,kind:"weapon",weaponId:D1[e/2%D1.length]};const r=rG(e);return{id:`pk_${e}`,x:o,y:s,kind:r,powerupType:r==="powerup"?"invuln":void 0}}function cG(e,t,n,i,o){const{width:s,height:r,tileSize:a,tiles:c}=e;if(t<1||n<1||t>=s-1||n>=r-1)return!1;const l=n*s+t;if(i.has(l))return!1;const u=c[l];return u!==Et.SIDEWALK&&u!==Et.PARK?!1:(i.add(l),o.push(aG(o.length,t,n,a)),!0)}function lG(e,t,n,i,o,s){const{width:r,height:a}=e,c=Math.min(r-2,t.tileRect.x+t.tileRect.w),l=Math.min(a-2,t.tileRect.y+t.tileRect.h),u=Math.min(r-2,t.tileRect.x+Math.floor(t.tileRect.w*.5)),h=Math.min(a-2,t.tileRect.y+Math.floor(t.tileRect.h*.5)),f=[[c,l],[c,i],[n,l],[u,i],[u,l],[n,h],[c,h]];let d=0;for(const[p,m]of f)if(cG(e,p,m,o,s)&&(d+=1,d>=4))break}function Hl(e,t,n){const i=Math.max(0,Math.ceil((t-e)/n));return Array.from({length:i},(o,s)=>e+s*n)}function uG(e,t){const{width:n,height:i,tileSize:o,tiles:s,medianTiles:r}=e,a=[],c=Hl(4,n-4,7);for(const l of Hl(4,i-4,7))for(const u of c){const h=l*n+u;s[h]!==Et.ROAD||r[h]!==0||a.push({x:(u+.5)*o,y:(l+.5)*o,angle:t()<.5?0:Math.PI/2})}return a}function hG(e,t){if(t.length>=6)return;const{width:n,height:i,tileSize:o,tiles:s}=e,r=Hl(2,n-2,4);for(const a of Hl(2,i-2,4))for(const c of r){if(t.length>=6)return;const l=s[a*n+c];(l===Et.SIDEWALK||l===Et.PARK||l===Et.ROAD)&&t.push({x:(c+.5)*o,y:(a+.5)*o})}}function fG(e,t,n){const{width:i,height:o,tileSize:s,tiles:r,heights:a}=e,c=(g,_)=>_*i+g,l=(g,_,x)=>{const v=Math.max(2,Math.min(i-4,g)),M=Math.max(2,Math.min(o-4,_));for(let b=0;b<2;b++)for(let w=0;w<2;w++){const A=c(v+w,M+b);r[A]!==Et.ROAD&&(r[A]=x,a[A]=0)}return{x:(v+1)*s,y:(M+1)*s}},u=[l(Math.min(i-6,18),Math.min(o-6,18),Et.PAINT_SHOP)],h=[l(Math.min(i-6,38),Math.min(o-6,18),Et.CRUSHER)],f=[],d=[],p=new Set;for(const g of t){const _=Math.max(1,g.tileRect.x-1),x=Math.max(1,g.tileRect.y-1),v=r[c(_,x)];(v===Et.SIDEWALK||v===Et.PARK)&&(f.push({x:(_+.5)*s,y:(x+.5)*s}),p.add(c(_,x))),lG(e,g,_,x,p,d)}const m=uG(e,n);return hG(e,f),{paintShops:u,crushers:h,spawnPoints:f,vehicleSpawns:m,pickupSpawns:d}}function dG(e,t,n){const{width:i,height:o,tunnelBlockers:s}=e;for(let r=-1;r<=1;r++)for(let a=-1;a<=1;a++){const c=t+a,l=n+r;c>=0&&l>=0&&c<i&&l<o&&(s[l*i+c]=1)}}function pG(e,t,n){const i=[];n.length>=4&&i.push({points:n,closed:!0});for(const o of e.elevatedNetworks)(o.type==="railway_line"||o.type==="railway_loop"&&!o.isOuterBoundary)&&i.push({points:o.waypoints.map(([r,a])=>({x:(r+.5)*t,y:(a+.5)*t})),closed:o.type==="railway_loop"});for(const o of e.railPaths??[])i.push(o);return i}function mG(e){const{width:t,height:n}=e,i=3,o=[[i,i],[t-1-i,i],[t-1-i,n-1-i],[i,n-1-i]];for(const[s,r]of o)dG(e,s,r)}function gG(e,t,n){return n.length>=4&&mG(e),Dz(pG(t,e.tileSize,n),t.stationSites??[])}function _G(e,t,n){let i=e[0],o=1/0;for(const s of e){const r=(s.gridPos.x-t)**2+(s.gridPos.y-n)**2;r<o&&(o=r,i=s)}return i}function xG(e,t,n,i,o,s,r,a,c){for(let l=0;l<o&&i+l<t;l++)for(let u=0;u<o&&n+u<e;u++){const h=(i+l)*e+(n+u);a[h]=s,c[h]=r}}function MG(e,t){if(t.length===0)return;const{width:n,height:i,baseElevations:o,biomes:s}=e,r=4;for(let a=0;a<i;a+=r)for(let c=0;c<n;c+=r){const l=c+r*.5,u=a+r*.5,h=_G(t,l,u),f=gS[h.biome];xG(n,i,c,a,r,h.elevation,f,o,s)}}function vG(e,t,n){let i=t,o=0,s=n,r=0;for(const[a,c]of e)i=Math.min(i,a),o=Math.max(o,a),s=Math.min(s,c),r=Math.max(r,c);return{minX:Math.max(0,i),maxX:Math.min(t-1,o),minY:Math.max(0,s),maxY:Math.min(n-1,r)}}function yG(e,t){const{width:n,height:i,baseElevations:o,biomes:s}=e,{minX:r,maxX:a,minY:c,maxY:l}=vG(t.polygon,n,i),u=gS[t.biome];for(let h=c;h<=l;h++)for(let f=r;f<=a;f++){if(!Qr(f+.5,h+.5,t.polygon))continue;const d=h*n+f;o[d]=t.baseElevation,s[d]=u}}function SG(e,t){for(const n of t)yG(e,n)}function EG(e,t,n,i,o){const{width:s,height:r,tiles:a,heights:c,medianTiles:l,crosswalks:u,stopLines:h,roadArrows:f}=e,d=(m,g)=>g*s+m;for(let m=i;m<=o;m++)for(let g=t;g<=n;g++){const _=d(g,m);a[_]=Et.ROAD,c[_]=0,l[_]=0}const p=(m,g,_,x)=>{if(m<0||g<0||m>=s||g>=r)return;const v=d(m,g);if(a[v]!==Et.ROAD)return;u[v]=1,((f[v]&_)!==0||x)&&(h[v]=1)};for(let m=t;m<=n;m++)p(m,i-1,jp,t===n),p(m,o+1,Jp,t===n);for(let m=i;m<=o;m++)p(t-1,m,Qp,i===o),p(n+1,m,t0,i===o)}function wG(e,t,n){const{width:i,height:o,tileSize:s}=e,r=[];for(const a of t){const c=n.get(a.id);if(!c)continue;const l=Math.max(1,a.gridPos.x-Math.floor(c.wBox/2)),u=Math.min(i-2,l+c.wBox-1),h=Math.max(1,a.gridPos.y-Math.floor(c.hBox/2)),f=Math.min(o-2,h+c.hBox-1);EG(e,l,u,h,f),a.hasTrafficLight&&r.push({id:`tl_${a.id}`,x:(l+u+1)*.5*s,y:(h+f+1)*.5*s,radius:Math.max(c.wBox,c.hBox)*s*.75+s,cycleSec:12,phaseOffsetSec:(a.gridPos.x+a.gridPos.y)%3*2})}return r}function TG(e,t,n){const{width:i,tiles:o,baseElevations:s,slopeTiles:r,roadMask:a,roadArrows:c}=e,l=(m,g)=>g*i+m,u=l(t,n);if(o[u]!==Et.ROAD)return;const h=[[l(t,n-1),1,Jp,1],[l(t+1,n),2,Qp,2],[l(t,n+1),4,jp,3],[l(t-1,n),8,t0,4]];let f=0,d=0;const p=s[u];for(const[m,g,_,x]of h)o[m]===Et.ROAD&&(f|=g,d|=_,r[u]===0&&s[m]>p&&(r[u]=x));a[u]=f,c[u]===0&&(c[u]=d)}function AG(e){const{width:t,height:n}=e;for(let i=1;i<n-1;i++)for(let o=1;o<t-1;o++)TG(e,o,i)}const Ki=[{id:"shibuya",name:"渋谷スクランブル・アリーナ",description:"密集商業ビルと交差点での乱戦向き（1〜6人）",width:96,height:96,seed:101,hasCircularTrain:!1},{id:"shinjuku",name:"新宿西口・歌舞伎町エリア",description:"高層ビル街とネオン路地裏の二面性（2〜6人）",width:112,height:112,seed:202,hasCircularTrain:!1},{id:"tokyo",name:"東京・皇居外苑エリア",description:"広い大通りとお濠を巡る高速チェイス（2〜6人）",width:128,height:96,seed:303,hasCircularTrain:!1},{id:"yamanote_full",name:"山手線 全域マップ",description:"環状列車が走るフルスケール都市（4〜6人/探索）",width:320,height:560,seed:404,hasCircularTrain:!0},{id:"test_layers",name:"テスト区画（坂・段差・3レイヤー検証）",description:"坂・段差・高架・幹線/生活道路・抜け道を凝縮した検証専用マップ",width:96,height:96,seed:505,hasCircularTrain:!0}];let Vh=null;function B7(){return typeof fetch!="function"?Promise.resolve(Ki):(Vh||(Vh=fetch("./maps/v4/index.json").then(async e=>{if(!e.ok)return Ki;const t=await e.json();return Array.isArray(t)&&t.length>0&&Ki.splice(0,Ki.length,...t),Ki}).catch(()=>Ki)),Vh)}const bG={imperial_moat:{car_density:500,ped_density:450,car_multiplier:1,ped_multiplier:1,police_car_ratio:150,police_ped_ratio:130},marunouchi_cbd:{car_density:850,ped_density:800,car_multiplier:1,ped_multiplier:1,good_car_ratio:500,police_car_ratio:120},shibuya_neon:{car_density:850,ped_density:950,car_multiplier:1,ped_multiplier:1,hansya_car_ratio:120,hansya_char_ratio:140},shinjuku_west:{car_density:800,ped_density:850,car_multiplier:1,ped_multiplier:1},akiba_rail:{car_density:650,ped_density:850,car_multiplier:1,ped_multiplier:1},bunkyo_hill:{car_density:450,ped_density:500,car_multiplier:1,ped_multiplier:1},ueno_shitamachi:{car_density:600,ped_density:750,car_multiplier:1,ped_multiplier:1,mugger_ratio:90,hansya_char_ratio:150},bay_warehouse:{car_density:550,ped_density:350,car_multiplier:1,ped_multiplier:1,bad_car_ratio:550,hansya_car_ratio:150}};function RG(e,t={blocks:{}},n={patches:[]},i,o){const s=Ki.find(Ft=>Ft.id===i)??Ki[0],r=o?{...s,...o}:s,a=i??r.id,c=e.gridSize.width,l=e.gridSize.height,u=e.chunkSize||16,h=e.tileMeters||4,f=_S(r.seed),d=c*l,p={width:c,height:l,tileSize:h,tiles:new Uint8Array(d),heights:new Uint8Array(d),baseElevations:new Uint8Array(d),slopeTiles:new Uint8Array(d),elevatedTiles:new Uint8Array(d),elevatedHeights:new Uint8Array(d),medianTiles:new Uint8Array(d),sidewalkStyles:new Uint8Array(d),biomes:new Uint8Array(d),crosswalks:new Uint8Array(d),roadMask:new Uint8Array(d),roadArrows:new Uint8Array(d),stopLines:new Uint8Array(d),tunnelBlockers:new Uint8Array(d)};MG(p,e.anchors),SG(p,e.zones);const m=new Map;for(const Ft of e.anchors)m.set(Ft.id,Ft);const{resolvedRoads:g,nodeBox:_}=jz(e,m);eG(p,g,m,_);const x=wG(p,e.anchors,_);AG(p);const v=Xz(p,e.anchors,t,r.seed,a),M=iG(p,e.elevatedNetworks);sG(p,n);const{paintShops:b,crushers:w,spawnPoints:A,vehicleSpawns:C,pickupSpawns:S}=fG(p,v,f),y=c*h,P=l*h,I=y/2,L=P/2,U=[{id:"zone_nw",name:"商業・繁華街北西",rect:{x:0,y:0,w:I,h:L},car_density:650,good_car_ratio:350,bad_car_ratio:400,police_car_ratio:100,hansya_car_ratio:100,carthief_ratio:50,ped_density:600,mugger_ratio:50,side_by_side_walker_ratio:20,hansya_char_ratio:100,police_ped_ratio:80,hansyaId:"hansya_alpha"},{id:"zone_ne",name:"オフィス・高級街北東",rect:{x:I,y:0,w:I,h:L},car_density:700,good_car_ratio:500,bad_car_ratio:300,police_car_ratio:120,hansya_car_ratio:30,carthief_ratio:50,ped_density:500,mugger_ratio:30,side_by_side_walker_ratio:30,hansya_char_ratio:50,police_ped_ratio:120},{id:"zone_sw",name:"下町・工業南西",rect:{x:0,y:L,w:I,h:L},car_density:550,good_car_ratio:150,bad_car_ratio:550,police_car_ratio:60,hansya_car_ratio:160,carthief_ratio:80,ped_density:550,mugger_ratio:100,side_by_side_walker_ratio:20,hansya_char_ratio:180,police_ped_ratio:50,hansyaId:"hansya_beta"},{id:"zone_se",name:"歓楽・湾岸南東",rect:{x:I,y:L,w:I,h:L},car_density:600,good_car_ratio:300,bad_car_ratio:400,police_car_ratio:80,hansya_car_ratio:140,carthief_ratio:80,ped_density:650,mugger_ratio:80,side_by_side_walker_ratio:40,hansya_char_ratio:140,police_ped_ratio:60,hansyaId:"hansya_gamma"}],V=[{id:"fac_police_1",kind:"police_station",x:y*.25,y:P*.25,radius:40},{id:"fac_fire_1",kind:"fire_station",x:y*.75,y:P*.25,radius:40},{id:"fac_hospital_1",kind:"hospital",x:y*.25,y:P*.75,radius:40},{id:"fac_church_1",kind:"church",x:y*.5,y:P*.5,radius:24}];for(let Ft=0;Ft<Math.min(4,x.length);Ft++){const O=x[Ft];V.push({id:`fac_bus_${Ft}`,kind:"bus_stop",x:O.x+h*2,y:O.y,radius:24})}const H=[{id:"hansya_alpha",name:"ザイバツ・コーポレーション",rect:{x:0,y:0,w:I,h:L},colorHex:9647082,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"smg",hate:"rocket"}},{id:"hansya_beta",name:"ヤクザ・シンジケート",rect:{x:0,y:L,w:I,h:L},colorHex:2450411,hostileHansyaIds:["hansya_alpha","hansya_gamma"],weapons:{basic:"pistol",angry:"shotgun",hate:"flamethrower"}},{id:"hansya_gamma",name:"ルーニー・反社勢",rect:{x:I,y:L,w:I,h:L},colorHex:1483594,hostileHansyaIds:["hansya_beta"],weapons:{basic:"pistol",angry:"dual_pistol",hate:"molotov"}}],X=gG(p,e,M),k={};for(const Ft of mS)k[Ft]={...bG[Ft],...e.biomeSpawns?.[Ft]??{}};const{tiles:tt,heights:ot,baseElevations:lt,slopeTiles:Tt,elevatedTiles:bt,elevatedHeights:Y,medianTiles:q,sidewalkStyles:ut,biomes:st,crosswalks:vt,roadMask:Rt,roadArrows:Ot,stopLines:oe,tunnelBlockers:kt}=p;return{id:a,width:c,height:l,chunkSize:u,tileSize:h,tiles:tt,heights:ot,baseElevations:lt,slopeTiles:Tt,elevatedTiles:bt,elevatedHeights:Y,medianTiles:q,sidewalkStyles:ut,biomes:st,crosswalks:vt,roadMask:Rt,roadArrows:Ot,stopLines:oe,tunnelBlockers:kt,blocks:v,topology:e,blockOverrides:t,manualPatches:n,spawnPoints:A,vehicleSpawns:C,pickupSpawns:S,paintShops:b,crushers:w,trainLoopWaypoints:M,mapZones:U,biomeSpawns:k,facilityZones:V,trafficLightZones:x,hansyaZones:H,trainStations:X}}var Ne=Uint8Array,Mn=Uint16Array,n0=Int32Array,vu=new Ne([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),yu=new Ne([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Pd=new Ne([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),xS=function(e,t){for(var n=new Mn(31),i=0;i<31;++i)n[i]=t+=1<<e[i-1];for(var o=new n0(n[30]),i=1;i<30;++i)for(var s=n[i];s<n[i+1];++s)o[s]=s-n[i]<<5|i;return{b:n,r:o}},MS=xS(vu,2),vS=MS.b,Id=MS.r;vS[28]=258,Id[258]=28;var yS=xS(yu,0),CG=yS.b,U1=yS.r,Ld=new Mn(32768);for(var Se=0;Se<32768;++Se){var Xi=(Se&43690)>>1|(Se&21845)<<1;Xi=(Xi&52428)>>2|(Xi&13107)<<2,Xi=(Xi&61680)>>4|(Xi&3855)<<4,Ld[Se]=((Xi&65280)>>8|(Xi&255)<<8)>>1}var ai=(function(e,t,n){for(var i=e.length,o=0,s=new Mn(t);o<i;++o)e[o]&&++s[e[o]-1];var r=new Mn(t);for(o=1;o<t;++o)r[o]=r[o-1]+s[o-1]<<1;var a;if(n){a=new Mn(1<<t);var c=15-t;for(o=0;o<i;++o)if(e[o])for(var l=o<<4|e[o],u=t-e[o],h=r[e[o]-1]++<<u,f=h|(1<<u)-1;h<=f;++h)a[Ld[h]>>c]=l}else for(a=new Mn(i),o=0;o<i;++o)e[o]&&(a[o]=Ld[r[e[o]-1]++]>>15-e[o]);return a}),ho=new Ne(288);for(var Se=0;Se<144;++Se)ho[Se]=8;for(var Se=144;Se<256;++Se)ho[Se]=9;for(var Se=256;Se<280;++Se)ho[Se]=7;for(var Se=280;Se<288;++Se)ho[Se]=8;var Ca=new Ne(32);for(var Se=0;Se<32;++Se)Ca[Se]=5;var PG=ai(ho,9,0),IG=ai(ho,9,1),LG=ai(Ca,5,0),DG=ai(Ca,5,1),Xh=function(e){for(var t=e[0],n=1;n<e.length;++n)e[n]>t&&(t=e[n]);return t},kn=function(e,t,n){var i=t/8|0;return(e[i]|e[i+1]<<8)>>(t&7)&n},Yh=function(e,t){var n=t/8|0;return(e[n]|e[n+1]<<8|e[n+2]<<16)>>(t&7)},i0=function(e){return(e+7)/8|0},Su=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new Ne(e.subarray(t,n))},NG=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],bn=function(e,t,n){var i=new Error(t||NG[e]);if(i.code=e,Error.captureStackTrace&&Error.captureStackTrace(i,bn),!n)throw i;return i},OG=function(e,t,n,i){var o=e.length,s=0;if(!o||t.f&&!t.l)return n||new Ne(0);var r=!n,a=r||t.i!=2,c=t.i;r&&(n=new Ne(o*3));var l=function(oe){var kt=n.length;if(oe>kt){var Ft=new Ne(Math.max(kt*2,oe));Ft.set(n),n=Ft}},u=t.f||0,h=t.p||0,f=t.b||0,d=t.l,p=t.d,m=t.m,g=t.n,_=o*8;do{if(!d){u=kn(e,h,1);var x=kn(e,h+1,3);if(h+=3,x)if(x==1)d=IG,p=DG,m=9,g=5;else if(x==2){var w=kn(e,h,31)+257,A=kn(e,h+10,15)+4,C=w+kn(e,h+5,31)+1;h+=14;for(var S=new Ne(C),y=new Ne(19),P=0;P<A;++P)y[Pd[P]]=kn(e,h+P*3,7);h+=A*3;for(var I=Xh(y),L=(1<<I)-1,U=ai(y,I,1),P=0;P<C;){var V=U[kn(e,h,L)];h+=V&15;var v=V>>4;if(v<16)S[P++]=v;else{var H=0,X=0;for(v==16?(X=3+kn(e,h,3),h+=2,H=S[P-1]):v==17?(X=3+kn(e,h,7),h+=3):v==18&&(X=11+kn(e,h,127),h+=7);X--;)S[P++]=H}}var k=S.subarray(0,w),tt=S.subarray(w);m=Xh(k),g=Xh(tt),d=ai(k,m,1),p=ai(tt,g,1)}else bn(1);else{var v=i0(h)+4,M=e[v-4]|e[v-3]<<8,b=v+M;if(b>o){c&&bn(0);break}a&&l(f+M),n.set(e.subarray(v,b),f),t.b=f+=M,t.p=h=b*8,t.f=u;continue}if(h>_){c&&bn(0);break}}a&&l(f+131072);for(var ot=(1<<m)-1,lt=(1<<g)-1,Tt=h;;Tt=h){var H=d[Yh(e,h)&ot],bt=H>>4;if(h+=H&15,h>_){c&&bn(0);break}if(H||bn(2),bt<256)n[f++]=bt;else if(bt==256){Tt=h,d=null;break}else{var Y=bt-254;if(bt>264){var P=bt-257,q=vu[P];Y=kn(e,h,(1<<q)-1)+vS[P],h+=q}var ut=p[Yh(e,h)&lt],st=ut>>4;ut||bn(3),h+=ut&15;var tt=CG[st];if(st>3){var q=yu[st];tt+=Yh(e,h)&(1<<q)-1,h+=q}if(h>_){c&&bn(0);break}a&&l(f+131072);var vt=f+Y;if(f<tt){var Rt=s-tt,Ot=Math.min(tt,vt);for(Rt+f<0&&bn(3);f<Ot;++f)n[f]=i[Rt+f]}for(;f<vt;++f)n[f]=n[f-tt]}}t.l=d,t.p=Tt,t.b=f,t.f=u,d&&(u=1,t.m=m,t.d=p,t.n=g)}while(!u);return f!=n.length&&r?Su(n,0,f):n.subarray(0,f)},_i=function(e,t,n){n<<=t&7;var i=t/8|0;e[i]|=n,e[i+1]|=n>>8},kr=function(e,t,n){n<<=t&7;var i=t/8|0;e[i]|=n,e[i+1]|=n>>8,e[i+2]|=n>>16},$h=function(e,t){for(var n=[],i=0;i<e.length;++i)e[i]&&n.push({s:i,f:e[i]});var o=n.length,s=n.slice();if(!o)return{t:ES,l:0};if(o==1){var r=new Ne(n[0].s+1);return r[n[0].s]=1,{t:r,l:1}}n.sort(function(b,w){return b.f-w.f}),n.push({s:-1,f:25001});var a=n[0],c=n[1],l=0,u=1,h=2;for(n[0]={s:-1,f:a.f+c.f,l:a,r:c};u!=o-1;)a=n[n[l].f<n[h].f?l++:h++],c=n[l!=u&&n[l].f<n[h].f?l++:h++],n[u++]={s:-1,f:a.f+c.f,l:a,r:c};for(var f=s[0].s,i=1;i<o;++i)s[i].s>f&&(f=s[i].s);var d=new Mn(f+1),p=Dd(n[u-1],d,0);if(p>t){var i=0,m=0,g=p-t,_=1<<g;for(s.sort(function(w,A){return d[A.s]-d[w.s]||w.f-A.f});i<o;++i){var x=s[i].s;if(d[x]>t)m+=_-(1<<p-d[x]),d[x]=t;else break}for(m>>=g;m>0;){var v=s[i].s;d[v]<t?m-=1<<t-d[v]++-1:++i}for(;i>=0&&m;--i){var M=s[i].s;d[M]==t&&(--d[M],++m)}p=t}return{t:new Ne(d),l:p}},Dd=function(e,t,n){return e.s==-1?Math.max(Dd(e.l,t,n+1),Dd(e.r,t,n+1)):t[e.s]=n},F1=function(e){for(var t=e.length;t&&!e[--t];);for(var n=new Mn(++t),i=0,o=e[0],s=1,r=function(c){n[i++]=c},a=1;a<=t;++a)if(e[a]==o&&a!=t)++s;else{if(!o&&s>2){for(;s>138;s-=138)r(32754);s>2&&(r(s>10?s-11<<5|28690:s-3<<5|12305),s=0)}else if(s>3){for(r(o),--s;s>6;s-=6)r(8304);s>2&&(r(s-3<<5|8208),s=0)}for(;s--;)r(o);s=1,o=e[a]}return{c:n.subarray(0,i),n:t}},Hr=function(e,t){for(var n=0,i=0;i<t.length;++i)n+=e[i]*t[i];return n},SS=function(e,t,n){var i=n.length,o=i0(t+2);e[o]=i&255,e[o+1]=i>>8,e[o+2]=e[o]^255,e[o+3]=e[o+1]^255;for(var s=0;s<i;++s)e[o+s+4]=n[s];return(o+4+i)*8},B1=function(e,t,n,i,o,s,r,a,c,l,u){_i(t,u++,n),++o[256];for(var h=$h(o,15),f=h.t,d=h.l,p=$h(s,15),m=p.t,g=p.l,_=F1(f),x=_.c,v=_.n,M=F1(m),b=M.c,w=M.n,A=new Mn(19),C=0;C<x.length;++C)++A[x[C]&31];for(var C=0;C<b.length;++C)++A[b[C]&31];for(var S=$h(A,7),y=S.t,P=S.l,I=19;I>4&&!y[Pd[I-1]];--I);var L=l+5<<3,U=Hr(o,ho)+Hr(s,Ca)+r,V=Hr(o,f)+Hr(s,m)+r+14+3*I+Hr(A,y)+2*A[16]+3*A[17]+7*A[18];if(c>=0&&L<=U&&L<=V)return SS(t,u,e.subarray(c,c+l));var H,X,k,tt;if(_i(t,u,1+(V<U)),u+=2,V<U){H=ai(f,d,0),X=f,k=ai(m,g,0),tt=m;var ot=ai(y,P,0);_i(t,u,v-257),_i(t,u+5,w-1),_i(t,u+10,I-4),u+=14;for(var C=0;C<I;++C)_i(t,u+3*C,y[Pd[C]]);u+=3*I;for(var lt=[x,b],Tt=0;Tt<2;++Tt)for(var bt=lt[Tt],C=0;C<bt.length;++C){var Y=bt[C]&31;_i(t,u,ot[Y]),u+=y[Y],Y>15&&(_i(t,u,bt[C]>>5&127),u+=bt[C]>>12)}}else H=PG,X=ho,k=LG,tt=Ca;for(var C=0;C<a;++C){var q=i[C];if(q>255){var Y=q>>18&31;kr(t,u,H[Y+257]),u+=X[Y+257],Y>7&&(_i(t,u,q>>23&31),u+=vu[Y]);var ut=q&31;kr(t,u,k[ut]),u+=tt[ut],ut>3&&(kr(t,u,q>>5&8191),u+=yu[ut])}else kr(t,u,H[q]),u+=X[q]}return kr(t,u,H[256]),u+X[256]},UG=new n0([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),ES=new Ne(0),FG=function(e,t,n,i,o,s){var r=s.z||e.length,a=new Ne(i+r+5*(1+Math.ceil(r/7e3))+o),c=a.subarray(i,a.length-o),l=s.l,u=(s.r||0)&7;if(t){u&&(c[0]=s.r>>3);for(var h=UG[t-1],f=h>>13,d=h&8191,p=(1<<n)-1,m=s.p||new Mn(32768),g=s.h||new Mn(p+1),_=Math.ceil(n/3),x=2*_,v=function(O){return(e[O]^e[O+1]<<_^e[O+2]<<x)&p},M=new n0(25e3),b=new Mn(288),w=new Mn(32),A=0,C=0,S=s.i||0,y=0,P=s.w||0,I=0;S+2<r;++S){var L=v(S),U=S&32767,V=g[L];if(m[U]=V,g[L]=U,P<=S){var H=r-S;if((A>7e3||y>24576)&&(H>423||!l)){u=B1(e,c,0,M,b,w,C,y,I,S-I,u),y=A=C=0,I=S;for(var X=0;X<286;++X)b[X]=0;for(var X=0;X<30;++X)w[X]=0}var k=2,tt=0,ot=d,lt=U-V&32767;if(H>2&&L==v(S-lt))for(var Tt=Math.min(f,H)-1,bt=Math.min(32767,S),Y=Math.min(258,H);lt<=bt&&--ot&&U!=V;){if(e[S+k]==e[S+k-lt]){for(var q=0;q<Y&&e[S+q]==e[S+q-lt];++q);if(q>k){if(k=q,tt=lt,q>Tt)break;for(var ut=Math.min(lt,q-2),st=0,X=0;X<ut;++X){var vt=S-lt+X&32767,Rt=m[vt],Ot=vt-Rt&32767;Ot>st&&(st=Ot,V=vt)}}}U=V,V=m[U],lt+=U-V&32767}if(tt){M[y++]=268435456|Id[k]<<18|U1[tt];var oe=Id[k]&31,kt=U1[tt]&31;C+=vu[oe]+yu[kt],++b[257+oe],++w[kt],P=S+k,++A}else M[y++]=e[S],++b[e[S]]}}for(S=Math.max(S,P);S<r;++S)M[y++]=e[S],++b[e[S]];u=B1(e,c,l,M,b,w,C,y,I,S-I,u),l||(s.r=u&7|c[u/8|0]<<3,u-=7,s.h=g,s.p=m,s.i=S,s.w=P)}else{for(var S=s.w||0;S<r+l;S+=65535){var Ft=S+65535;Ft>=r&&(c[u/8|0]=l,Ft=r),u=SS(c,u+1,e.subarray(S,Ft))}s.i=r}return Su(a,0,i+i0(u)+o)},BG=(function(){for(var e=new Int32Array(256),t=0;t<256;++t){for(var n=t,i=9;--i;)n=(n&1&&-306674912)^n>>>1;e[t]=n}return e})(),kG=function(){var e=-1;return{p:function(t){for(var n=e,i=0;i<t.length;++i)n=BG[n&255^t[i]]^n>>>8;e=n},d:function(){return~e}}},HG=function(e,t,n,i,o){if(!o&&(o={l:1},t.dictionary)){var s=t.dictionary.subarray(-32768),r=new Ne(s.length+e.length);r.set(s),r.set(e,s.length),e=r,o.w=s.length}return FG(e,t.level==null?6:t.level,t.mem==null?o.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+t.mem,n,i,o)},Nd=function(e,t,n){for(;n;++t)e[t]=n,n>>>=8},zG=function(e,t){var n=t.filename;if(e[0]=31,e[1]=139,e[2]=8,e[8]=t.level<2?4:t.level==9?2:0,e[9]=3,t.mtime!=0&&Nd(e,4,Math.floor(new Date(t.mtime||Date.now())/1e3)),n){e[3]=8;for(var i=0;i<=n.length;++i)e[i+10]=n.charCodeAt(i)}},GG=function(e){(e[0]!=31||e[1]!=139||e[2]!=8)&&bn(6,"invalid gzip data");var t=e[3],n=10;t&4&&(n+=(e[10]|e[11]<<8)+2);for(var i=(t>>3&1)+(t>>4&1);i>0;i-=!e[n++]);return n+(t&2)},WG=function(e){var t=e.length;return(e[t-4]|e[t-3]<<8|e[t-2]<<16|e[t-1]<<24)>>>0},VG=function(e){return 10+(e.filename?e.filename.length+1:0)};function XG(e,t){t||(t={});var n=kG(),i=e.length;n.p(e);var o=HG(e,t,VG(t),8),s=o.length;return zG(o,t),Nd(o,s-8,n.d()),Nd(o,s-4,i),o}function YG(e,t){var n=GG(e);return n+8>e.length&&bn(6,"invalid gzip data"),OG(e.subarray(n,-8),{i:2},new Ne(WG(e)),t)}var k1=typeof TextEncoder<"u"&&new TextEncoder,Od=typeof TextDecoder<"u"&&new TextDecoder,$G=0;try{Od.decode(ES,{stream:!0}),$G=1}catch{}var KG=function(e){for(var t="",n=0;;){var i=e[n++],o=(i>127)+(i>223)+(i>239);if(n+o>e.length)return{s:t,r:Su(e,n-1)};o?o==3?(i=((i&15)<<18|(e[n++]&63)<<12|(e[n++]&63)<<6|e[n++]&63)-65536,t+=String.fromCharCode(55296|i>>10,56320|i&1023)):o&1?t+=String.fromCharCode((i&31)<<6|e[n++]&63):t+=String.fromCharCode((i&15)<<12|(e[n++]&63)<<6|e[n++]&63):t+=String.fromCharCode(i)}};function k7(e,t){var n;if(k1)return k1.encode(e);for(var i=e.length,o=new Ne(e.length+(e.length>>1)),s=0,r=function(l){o[s++]=l},n=0;n<i;++n){if(s+5>o.length){var a=new Ne(s+8+(i-n<<1));a.set(o),o=a}var c=e.charCodeAt(n);c<128||t?r(c):c<2048?(r(192|c>>6),r(128|c&63)):c>55295&&c<57344?(c=65536+(c&1047552)|e.charCodeAt(++n)&1023,r(240|c>>18),r(128|c>>12&63),r(128|c>>6&63),r(128|c&63)):(r(224|c>>12),r(128|c>>6&63),r(128|c&63))}return Su(o,0,s)}function H7(e,t){var n;if(Od)return Od.decode(e);var i=KG(e),o=i.s,n=i.r;return n.length&&bn(8),o}const ci=512,wS=new TextEncoder,qG=new TextDecoder;function nl(e,t,n,i){const o=wS.encode(i),s=Math.min(o.length,n);e.set(o.subarray(0,s),t)}function zr(e,t,n,i){const o=i.toString(8).padStart(n-1,"0");nl(e,t,n-1,o),e[t+n-1]=0}function Kh(e,t,n){let i=t;const o=t+n;for(;i<o&&e[i]!==0;)i++;return qG.decode(e.subarray(t,i))}function ZG(e,t){const n=new Uint8Array(ci),i=wS.encode(e);if(i.length>100)throw new Error(`tar entry name exceeds 100 bytes: ${e}`);n.set(i,0),zr(n,100,8,420),zr(n,108,8,0),zr(n,116,8,0),zr(n,124,12,t),zr(n,136,12,0),n.fill(32,148,156),n[156]=48,nl(n,257,6,"ustar\0"),nl(n,263,2,"00");let o=0;for(let r=0;r<ci;r++)o+=n[r];const s=o.toString(8).padStart(6,"0");return nl(n,148,6,s),n[154]=0,n[155]=32,n}function Ud(e){return Math.ceil(e/ci)*ci}function JG(e){let t=ci*2;for(const o of e)t+=ci+Ud(o.data.byteLength);const n=new Uint8Array(t);let i=0;for(const o of e){const s=ZG(o.name,o.data.byteLength);n.set(s,i),i+=ci,n.set(o.data,i),i+=Ud(o.data.byteLength)}return n}function QG(e,t){for(let n=0;n<ci;n++)if(e[t+n]!==0)return!1;return!0}function jG(e){const t=[];let n=0;for(;n+ci<=e.byteLength&&!QG(e,n);){const i=Kh(e,n,100),o=Kh(e,n+345,155),s=o?`${o}/${i}`:i,r=Kh(e,n+124,12).trim(),a=Number.parseInt(r||"0",8),c=e[n+156];n+=ci;const l=n+a;if(l>e.byteLength)throw new Error(`Unexpected EOF while reading tar entry "${s}"`);(c===48||c===0)&&t.push({name:s,data:e.slice(n,l)}),n+=Ud(a)}return t}function t6(e,t){const n=qR(e,t),i=JG(n);return XG(i,{level:6})}function e6(e){return e.byteLength>=2&&e[0]===31&&e[1]===139}function n6(e){return e.byteLength<512?!1:e[257]===117&&e[258]===115&&e[259]===116&&e[260]===97&&e[261]===114}function i6(e){let t;if(e6(e))t=YG(e);else if(n6(e))t=e;else throw new Error(`Invalid v4 map archive format (expected gzip or tar, got ${e.byteLength} bytes)`);const n=jG(t);return ZR(n)}const H1=new TextEncoder,TS=new TextDecoder;class o6{files=new Map;async readFile(t){const n=this.files.get(t);return n?new Uint8Array(n):null}async writeFile(t,n){this.files.set(t,new Uint8Array(n))}async listSubDirs(t){const n=t.endsWith("/")?t:`${t}/`,i=new Set;for(const o of this.files.keys()){if(!o.startsWith(n))continue;const s=o.slice(n.length),r=s.indexOf("/");r>0&&i.add(s.slice(0,r))}return Array.from(i).sort()}async deleteDir(t){const n=t.endsWith("/")?t:`${t}/`;for(const i of Array.from(this.files.keys()))i.startsWith(n)&&this.files.delete(i)}}class s6{rootPromise=null;getRoot(){if(!this.rootPromise){const t=globalThis.navigator?.storage;if(!t?.getDirectory)return Promise.reject(new Error("OPFS is not supported in this environment"));this.rootPromise=t.getDirectory()}return this.rootPromise}async resolveDir(t,n){let i=await this.getRoot();for(const o of t)try{i=await i.getDirectoryHandle(o,{create:n})}catch{return null}return i}async readFile(t){const n=t.split("/").filter(Boolean),i=n.pop();if(!i)return null;const o=await this.resolveDir(n,!1);if(!o)return null;try{const r=await(await o.getFileHandle(i,{create:!1})).getFile();return new Uint8Array(await r.arrayBuffer())}catch{return null}}async writeFile(t,n){const i=t.split("/").filter(Boolean),o=i.pop();if(!o)throw new Error(`Invalid OPFS file path: ${t}`);const s=await this.resolveDir(i,!0);if(!s)throw new Error(`Failed to resolve OPFS directory for ${t}`);const a=await(await s.getFileHandle(o,{create:!0})).createWritable();await a.write(n),await a.close()}async listSubDirs(t){const n=t.split("/").filter(Boolean),i=await this.resolveDir(n,!1);if(!i)return[];const o=[];for await(const s of i.values())s.kind==="directory"&&o.push(s.name);return o.sort()}async deleteDir(t){const n=t.split("/").filter(Boolean),i=n.pop();if(!i)return;const o=await this.resolveDir(n,!1);if(o)try{await o.removeEntry(i,{recursive:!0})}catch{}}}const r6=new o6,a6=new s6;function c6(){return typeof globalThis.navigator?.storage?.getDirectory=="function"}function Oa(){return c6()?a6:r6}function AS(e){return e==="custom"?"maps_custom":"maps_cache"}function Eu(e,t){return`${AS(t)}/${e}`}async function bS(e,t,n,i,o){const s=Oa(),r=Eu(e,i);await s.writeFile(`${r}/meta.json`,H1.encode(JSON.stringify(t)));const a=16;for(let c=0;c<n.length;c+=a){const l=n.slice(c,c+a);await Promise.all(l.map(u=>s.writeFile(`${r}/chunks/${ko(u.cx,u.cy)}.json`,H1.encode(JSON.stringify(u))))),o?.(Math.min(n.length,c+l.length),n.length)}return t}async function l6(e,t,n="cache",i){const{meta:o,chunks:s}=i6(t),r={...o,id:e,spec:{...o.spec,id:e}};return bS(e,r,s,n,i)}async function z7(e,t="custom"){const n=e.spec.id||e.id||"untitled",{meta:i,chunks:o}=YR(e);return bS(n,i,o,t)}async function Ua(e,t="cache"){const n=await Oa().readFile(`${Eu(e,t)}/meta.json`);return n?JSON.parse(TS.decode(n)):null}async function RS(e,t,n,i="cache"){const o=await Oa().readFile(`${Eu(e,i)}/chunks/${ko(t,n)}.json`);return o?JSON.parse(TS.decode(o)):null}async function G7(e,t,n,i,o="cache"){const s=await Ua(e,o);if(!s)return null;const r=Math.max(0,Math.floor((t-i)/fe)),a=Math.min(s.spec.chunksX-1,Math.floor((t+i)/fe)),c=Math.max(0,Math.floor((n-i)/fe)),l=Math.min(s.spec.chunksY-1,Math.floor((n+i)/fe)),u=[];for(let f=c;f<=l;f++)for(let d=r;d<=a;d++)u.push(RS(e,d,f,o));const h=await Promise.all(u);return{meta:s,chunks:h.filter(f=>f!==null)}}async function CS(e,t,n){const i=[];for(let s=0;s<t.spec.chunksY;s++)for(let r=0;r<t.spec.chunksX;r++)i.push(RS(e,r,s,n));return(await Promise.all(i)).filter(s=>s!==null)}async function Fd(e,t="custom"){const n=await Ua(e,t);if(!n)return null;const i=await CS(e,n,t);return KR(n,i)}async function W7(e,t){const n=["custom","cache"];for(const i of n){const o=await Ua(e,i);if(!o)continue;const s=await CS(e,o,i);return t6(o,s)}return null}async function V7(e="custom"){const n=await Oa().listSubDirs(AS(e)),i=await Promise.all(n.map(s=>Ua(s,e))),o=[];for(const s of i)s&&o.push({id:s.id,name:s.spec.name,description:s.spec.description,chunksX:s.spec.chunksX,chunksY:s.spec.chunksY,seed:s.spec.seed,hasCircularTrain:!!s.spec.hasCircularTrain,updatedAt:s.updatedAt??0,scope:e});return o.sort((s,r)=>r.updatedAt-s.updatedAt)}async function X7(e,t="custom"){await Oa().deleteDir(Eu(e,t))}async function z1(e,t="custom"){return await Ua(e,t)!==null}class Y7{maxCachedRegions;regionLru=new Set;summaries=new Map;playerCx=0;playerCy=0;constructor(t){if(t.maxCachedRegions<1)throw new Error("RegionStreamManager: maxCachedRegions must be >= 1");this.maxCachedRegions=t.maxCachedRegions}updatePlayerPosition(t,n){this.playerCx=Math.floor(t/fe),this.playerCy=Math.floor(n/fe);for(let i=-2;i<=2;i++)for(let o=-2;o<=2;o++){const s=this.playerCx+o,r=this.playerCy+i;if(s<0||r<0)continue;const a=Math.floor(s/Dm),c=Math.floor(r/Dm);this.touchRegion(`${a}_${c}`)}}touchRegion(t){if(this.regionLru.delete(t),this.regionLru.add(t),this.regionLru.size<=this.maxCachedRegions)return;const[n]=this.regionLru;this.regionLru.delete(n)}getChunkRingState(t,n){const i=Math.abs(t-this.playerCx),o=Math.abs(n-this.playerCy);return i<=1&&o<=1?"active":i<=2&&o<=2?"visual":"summary_only"}getLoadedRegionKeys(){return Array.from(this.regionLru)}setChunkSummary(t){this.summaries.set(`${t.cx}_${t.cy}`,t)}getChunkSummary(t,n){return this.summaries.get(`${t}_${n}`)}evaluateDelayedEvents(t,n,i){const o=this.summaries.get(`${t}_${n}`);if(!o)throw new Error(`ChunkSummary not found for (${t}, ${n})`);const s=Math.max(0,i-o.lastUpdatedTick);return o.lastUpdatedTick=i,{elapsedTicks:s,congestionFactor:o.congestionFactor}}}function $7(e,t){if(typeof BroadcastChannel>"u")throw new Error("BroadcastChannel is not available in this environment");const n=new BroadcastChannel(e);return n.onmessage=i=>{const o=i.data;o?.type==="MAP_PREVIEW_UPDATE"&&o.project&&t({project:o.project,focusCx:o.focusCx??0,focusCy:o.focusCy??0,focusX:o.focusX,focusY:o.focusY})},()=>{n.close()}}const ar="drafts",PS="current_project";function o0(e,t){return new Promise((n,i)=>{e.onsuccess=()=>{n(e.result)},e.onerror=()=>{i(e.error??new Error(t))}})}function IS(e){if(typeof indexedDB>"u")throw new Error("IndexedDB is not available in this environment");const t=indexedDB.open(e,1);return t.onupgradeneeded=()=>{const n=t.result;n.objectStoreNames.contains(ar)||n.createObjectStore(ar)},o0(t,"Failed to open IndexedDB")}async function K7(e,t="map-editor-drafts"){const n=await IS(t);try{const i=n.transaction(ar,"readwrite").objectStore(ar);await o0(i.put(structuredClone(e),PS),"Failed to save draft")}finally{n.close()}}async function q7(e="map-editor-drafts"){const t=await IS(e);try{const n=t.transaction(ar,"readonly").objectStore(ar);return await o0(n.get(PS),"Failed to load draft")??null}finally{t.close()}}function u6(e,t,n,i){return t.heightMode==="manual"||!n||e.precomputed?.objectZPrebaked?t.z:(i??Qe(e)).meshHeightAt(t.x,t.y)}function h6(e,t){const n=[],i=e.terrainCells.length>0;for(const o of iO(e)){if(!o.kind.startsWith("pickup"))continue;const s=u6(e,o,i,t);n.push({id:o.id,kind:o.kind,x:o.x,y:o.y,z:s})}return n}function f6(e,t,n){const i=[],{chunksX:o,chunksY:s}=e.spec;for(let r=0;r<s;r++)for(let a=0;a<o;a++)n&&!n.has(`${a},${r}`)?i.push(new Float32Array(0)):i.push(TM(e,a,r,t));return i}function d6(e,t){const n=Da(e,{chunkKeysFilter:t});return LS(e,n,t)}async function p6(e,t,n,i){const o=e.terrainCells.length>0?Qe(e):void 0;n.water??=KD(e),await i(),n.carriagewayMask??=pu(e,o),await i(),n.retainingWalls??=iv(e,o),await i();const s=pv(e,{chunkKeysFilter:t,cachedSurface:o,cachedDualWaterCells:n.water,cachedCarriagewayMask:n.carriagewayMask,skipGlobalWaterAndWalls:!0});let r=s.next();for(;!r.done;)await i(),r=s.next();const a=r.value;return n.retainingWalls.length>0&&(a.retainingWalls=n.retainingWalls.slice()),LS(e,a,t,n)}function LS(e,t,n,i){const o=e.terrainCells.length>0?Qe(e):void 0,s=f6(e,o,n),r=i?.geometry??KM(e.nodes,e.edges,e.terrainCells,e.spec.chunksX,o);i&&(i.geometry=r),r.retainingWalls.length>0&&t.retainingWalls.push(...r.retainingWalls);const a=h6(e,o);return{terrainVertices:s,roadVertices:r.layer1RoadVertices,sidewalkVertices:r.layer1SidewalkVertices,lineVertices:r.layer2LineVertices,decalVertices:r.layer3DecalVertices,markingVertices:r.layer3MarkingVertices,tintVertices:r.layer3TintVertices,tintColors:r.layer3TintColors,planterVertices:r.medianPlanterVertices,planterColors:r.medianPlanterColors,railSleeperVertices:r.railSleeperVertices,railTrackVertices:r.railTrackVertices,viaductPillarCapVertices:r.viaductPillarCapVertices,viaductStructureVertices:r.viaductStructureVertices,viaductDecks:r.viaductDecks,viaductPillars:r.viaductPillars,crosswalkDecals:r.layer3DecalPlacements,pickupMarkers:a,proceduralEnv:t}}const Li=new Map,cr=new Map;class m6 extends Error{status=404;mapId;constructor(t){super(`Map "${t}" was not found (404)`),this.name="MapNotFoundError",this.mapId=t}}function Z7(e){return cr.get(e)??"cache"}function J7(e){e?(Li.delete(e),cr.delete(e)):(Li.clear(),cr.clear())}function Q7(e,t){Li.set(e,t)}function j7(e){const t=Li.get(e);if(t)return t;const n=globalThis.__v3TestMapLoader;if(n){const i=n(e);if(i)return Li.set(e,i),i}}async function g6(e,t){if(await z1(e,"custom")){const n=await Fd(e,"custom");if(n)return cr.set(e,"custom"),Li.set(e,n),n}if(!t&&await z1(e,"cache")){const n=await Fd(e,"cache");if(n)return cr.set(e,"cache"),Li.set(e,n),n}return null}async function _6(e,t){if(typeof fetch>"u")throw new Error(`loadV4MapProject: fetch is unavailable for ${e}`);const n=await fetch(`./maps/v4/${e}.tar.gz`),i=n.headers?.get("content-type")??"";if(n.status===404||i.includes("text/html")){const o=t?await t(e):null;if(!o)throw new m6(e);return o}if(!n.ok)throw new Error(`Failed to load v4 map ${e}: HTTP ${n.status}`);return new Uint8Array(await n.arrayBuffer())}async function x6(e,t={}){if(!t.forceReload){const s=Li.get(e);if(s)return t.onProgress?.("マップデータをキャッシュから準備しました",100),s}t.onProgress?.("OPFS のマップデータを確認しています...",10);const n=await g6(e,!!t.forceReload);if(n)return t.onProgress?.("OPFS からマップデータを読み込みました",100),n;t.onProgress?.("マップデータをダウンロードしています...",20);const i=await _6(e,t.onNotFound);t.onProgress?.("マップデータを OPFS へ展開しています...",40),await l6(e,i,"cache",(s,r)=>{const a=40+Math.round(s/Math.max(1,r)*45);t.onProgress?.(`マップデータを OPFS へ展開しています... (${s}/${r} チャンク)`,a)}),cr.set(e,"cache"),t.onProgress?.("OPFS からマップデータを読み込んでいます...",90);const o=await Fd(e,"cache");if(!o)throw new Error(`Failed to load extracted v4 map ${e} from OPFS`);return Li.set(e,o),t.onProgress?.("マップデータの読み込みが完了しました",100),o}async function t9(e,t){return x6(e,t)}const zl="_wp_";function M6(e){const t=new Map;for(const i of e){const o=i.id.lastIndexOf(zl);if(o<=0)continue;const s=i.id.slice(0,o),r=t.get(s)??[];r.push({index:Number(i.id.slice(o+zl.length)),node:i}),t.set(s,r)}const n=new Map;for(const[i,o]of t)n.set(i,o.sort((s,r)=>s.index-r.index).map(s=>s.node));return n}function v6(e,t){const n=new Set(e.edges.filter(o=>o.kind==="rail").flatMap(o=>[o.from,o.to])),i=[];for(const[o,s]of M6(e.nodes)){if(s.length<2)continue;const r=s.some(l=>n.has(l.id)),a=r&&o.endsWith("_loop");let c="expressway_2l";r&&(c=a?"railway_loop":"railway_line"),i.push({id:o,type:c,elevationOffset:Math.max(1,Math.round(s[0].z/e0)),isOuterBoundary:a,waypoints:s.map(l=>[Math.round(l.x/t),Math.round(l.y/t)])})}return i}function y6(e){const t=new Map(e.nodes.map(i=>[i.id,i])),n=[];for(const i of e.edges){if(i.kind!=="rail"||i.from.includes(zl)&&i.to.includes(zl))continue;const o=t.get(i.from),s=t.get(i.to);!o||!s||n.push({points:[{x:o.x,y:o.y},...(i.controlPoints??[]).map(([r,a])=>({x:r,y:a})),{x:s.x,y:s.y}],closed:!1})}return n}function DS(e,t,n){return{x:Math.max(1,Math.min(e.width-2,Math.round(t/e.ts))),y:Math.max(1,Math.min(e.height-2,Math.round(n/e.ts)))}}function S6(e,t){return e.nodes.filter(n=>!n.id.includes("_wp_")).map(n=>{const i=Qe(e).evaluate(n.x,n.y),o=Math.max(0,Math.min(2,Math.round((n.z||i.z)/e0)));return{id:n.id,name:n.id,gridPos:DS(t,n.x,n.y),elevation:o,biome:"shibuya_neon",hasTrafficLight:!!n.hasTrafficLight}})}function Bd(e,t,n,i,o){return{id:t,from:n,to:i,roadProfile:e.roadProfile,medianStyle:e.medianStyle,sidewalkLeft:e.sidewalkLeft,sidewalkRight:e.sidewalkRight,elevation:1,trafficDensity:.7,routingStyle:o}}function E6(e,t,n,i,o){return{id:t,name:t,gridPos:DS(e,n,i),elevation:o.elevation,biome:o.biome,hasTrafficLight:!1}}function w6(e,t,n,i,o){const s=fp(t,n,i),r=Math.min(8,Math.max(2,s.length-1));let a=t.from;for(let c=1;c<r;c++){const l=Math.floor(c*(s.length-1)/r),[u,h]=s[l],f=`${t.id}_cp_${c}`;e.anchors.push(E6(e.g,f,u,h,o)),e.roads.push(Bd(t,`${t.id}_seg_${c-1}`,a,f,"diagonal_allowed")),a=f}e.roads.push(Bd(t,`${t.id}_seg_last`,a,t.to,"diagonal_allowed"))}function T6(e,t,n,i){if(t.elevationMode!=="custom"||e.terrainCells.length===0)return!1;const o=Qe(e).evaluate((n.x+i.x)*.5,(n.y+i.y)*.5).z;return(t.customHeightMeters??0)-o<=-2}function A6(e,t){const n=new Map(t.anchors.map(o=>[o.id,o])),i=new Map(e.nodes.map(o=>[o.id,o]));for(const o of e.edges){const s=b6(e,o,n,i);s&&R6(t,o,s)}}function b6(e,t,n,i){if(t.elevationMode==="viaduct")return null;const o=n.get(t.from),s=i.get(t.from),r=i.get(t.to);return!o||!n.get(t.to)||!s||!r||T6(e,t,s,r)?null:{fromAnchor:o,a:s,b:r}}function R6(e,t,n){t.controlPoints.length>0?w6(e,t,n.a,n.b,n.fromAnchor):e.roads.push(Bd(t,t.id,t.from,t.to,"diagonal_allowed"))}function C6(e,t,n){if(t.terrainCells.length!==0)for(let i=0;i<e.height;i++)for(let o=0;o<e.width;o++){const s=Qe(t).evaluate((o+.5)*n,(i+.5)*n).z;e.baseElevations[i*e.width+o]=Math.max(0,Math.min(255,Math.round(s/e0)))}}function s0(e){let t=1/0,n=-1/0,i=1/0,o=-1/0;for(const[s,r]of e)s<t&&(t=s),s>n&&(n=s),r<i&&(i=r),r>o&&(o=r);return{minX:t,maxX:n,minY:i,maxY:o}}function P6(e){let t=0,n=0;for(const[i,o]of e)t+=i,n+=o;return{cx:t/e.length,cy:n/e.length}}function NS(e,t,n,i){const o=Math.max(0,Math.floor(t.minX/n)),s=Math.max(0,Math.floor(t.minY/n)),r=Math.min(e.width-1,Math.floor(t.maxX/n)),a=Math.min(e.height-1,Math.floor(t.maxY/n));for(let c=s;c<=a;c++)for(let l=o;l<=r;l++)i(l,c)}function I6(e,t,n){const i=s0(t);NS(e,i,n,(o,s)=>{const r=o*n,a=r+n,c=s*n,l=c+n;Qr(r,c,t)&&Qr(a,c,t)&&Qr(a,l,t)&&Qr(r,l,t)&&r0(e,s*e.width+o)})}function OS(e){if(e.footprintPolygon&&e.footprintPolygon.length>=3)return e.footprintPolygon;if(e.footprintShape==="rounded_barrel")return Sp(e.x,e.y,e.w,e.d)}function L6(e){const t=e.layers.reduce((i,o)=>Math.max(i,o.zBottom+o.height),e.baseZ)+e.roofHeight,n=OS(e);return n?[{...s0(n),topZ:t,polygon:n}]:e.collisionParts.map(i=>({minX:i.x-i.w*.5,maxX:i.x+i.w*.5,minY:i.y-i.d*.5,maxY:i.y+i.d*.5,topZ:t}))}function qh(e,t,n,i,o=!1){const s=Math.max(0,Math.min(e.width-1,Math.floor(t/i))),a=Math.max(0,Math.min(e.height-1,Math.floor(n/i)))*e.width+s;if(o&&e.tiles[a]===Et.RAIL){e.tiles[a]=Et.BUILDING;return}r0(e,a)}function D6(e,t,n){for(let s=0;s<e.tiles.length;s++)e.tiles[s]===Et.BUILDING&&(e.tiles[s]=Et.PARK);const{buildings:i,waterPads:o}=Da(t,{includeVisualDetails:!1});for(const s of o)W1(e,s.x,s.y,s.w,s.d,n,Et.WATER);e.buildingBoxes=i.flatMap(s=>L6(s));for(const s of i){const r=OS(s);if(r){I6(e,r,n);const{cx:c,cy:l}=P6(r);qh(e,c,l,n);const u=s0(r);qh(e,(u.minX+u.maxX)*.5,(u.minY+u.maxY)*.5,n);continue}const a=s.kind==="station_complex";for(const c of s.collisionParts)W1(e,c.x,c.y,c.w,c.d,n,Et.BUILDING),qh(e,c.x,c.y,n,a)}}function N6(e,t,n){if(n===Et.BUILDING){r0(e,t);return}(e.tiles[t]===Et.SIDEWALK||e.tiles[t]===Et.PARK)&&(e.tiles[t]=n)}function G1(e,t,n,i,o){const s=e*t;if(o)return s>=n&&s+t<=i;const r=s+t*.5;return r>=n&&r<=i}function W1(e,t,n,i,o,s,r){const a=t-i*.5,c=t+i*.5,l=n-o*.5,u=n+o*.5,h=r===Et.BUILDING;NS(e,{minX:a,maxX:c,minY:l,maxY:u},s,(f,d)=>{G1(d,s,l,u,h)&&G1(f,s,a,c,h)&&N6(e,d*e.width+f,r)})}const O6=new Set([Et.SIDEWALK,Et.PARK,Et.ROAD]);function r0(e,t){O6.has(e.tiles[t])&&(e.tiles[t]===Et.ROAD&&(e.roadArrows[t]=0,e.stopLines[t]=0,e.crosswalks[t]=0,e.roadMask[t]=0),e.tiles[t]=Et.BUILDING,e.heights[t]=Math.max(2,e.heights[t]))}function U6(e,t,n){e.pickupSpawns=[],e.trafficLightZones=[],e.paintShops=[],e.crushers=[];for(let i=0;i<e.tiles.length;i++)(e.tiles[i]===Et.PAINT_SHOP||e.tiles[i]===Et.CRUSHER)&&(e.tiles[i]=Et.PARK);for(const i of t.objects??[]){const o=Math.max(0,Math.min(e.width-1,Math.floor(i.x/n))),r=Math.max(0,Math.min(e.height-1,Math.floor(i.y/n)))*e.width+o;switch(i.kind){case"pickup_weapon":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"weapon",weaponId:i.weaponId??"pistol"});break;case"pickup_health":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"health"});break;case"pickup_armor":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"armor"});break;case"pickup_powerup":e.pickupSpawns.push({id:i.id,x:i.x,y:i.y,kind:"powerup",powerupType:"invuln"});break;case"paint_shop":e.paintShops.push({x:i.x,y:i.y}),e.tiles[r]=Et.PAINT_SHOP;break;case"crusher":e.crushers.push({x:i.x,y:i.y}),e.tiles[r]=Et.CRUSHER;break}}F6(e,t)}function F6(e,t){const n=PM(t.nodes,t.edges);for(const i of n)e.trafficLightZones.push({id:`tl_${i.nodeId}`,x:i.x,y:i.y,radius:i.radius,cycleSec:i.isScramble?Ta:zp,phaseOffsetSec:i.phaseOffsetSec,...i.isScramble?{isScramble:!0}:{}});for(const i of t.nodes)i.override==="scramble"&&(e.trafficLightZones.some(o=>Math.hypot(o.x-i.x,o.y-i.y)<=24)||e.trafficLightZones.push({id:`tl_scramble_${i.id}`,x:i.x,y:i.y,radius:24,cycleSec:Ta,phaseOffsetSec:0,isScramble:!0}))}function B6(e,t,n,i){if(!e)return!1;for(const o of e)if(t+i>o.minX&&t-i<o.maxX&&n+i>o.minY&&n-i<o.maxY)return!0;return!1}function a0(e,t,n){if(t<1||n<1||t>=e.width-1||n>=e.height-1)return!1;const i=(t+.5)*e.tileSize,o=(n+.5)*e.tileSize,s=e.playableBounds;if(s?.hasBorder&&(i<s.minX+10||i>s.maxX-10||o<s.minY+10||o>s.maxY-10))return!1;for(let r=-1;r<=1;r++)for(let a=-1;a<=1;a++){const c=e.tiles[(n+r)*e.width+(t+a)];if(c===Et.BUILDING||c===Et.WATER)return!1}return!B6(e.buildingBoxes,i,o,.8)}function k6(e,t,n){e.spawnPoints=e.spawnPoints.filter(i=>a0(e,Math.floor(i.x/n),Math.floor(i.y/n))),e.spawnPoints.length<6&&H6(e,t,n),W6(e,n)}function H6(e,t,n){for(const i of t.nodes){const o=Math.floor(i.x/n),s=Math.floor(i.y/n);a0(e,o,s)&&e.spawnPoints.push({x:(o+.5)*n,y:(s+.5)*n})}}function z6(e,t){let n=1/0;for(const i of t)n=Math.min(n,Math.hypot(e.x-i.x,e.y-i.y));return n}function G6(e,t){const n=[];for(let i=2;i<e.height-2;i+=4)for(let o=2;o<e.width-2;o+=4)a0(e,o,i)&&n.push({x:(o+.5)*t,y:(i+.5)*t});return n}function W6(e,t){const n=G6(e,t),i=Math.min(8-e.spawnPoints.length,n.length);for(let o=0;o<i;o++){let s=0,r=-1;for(let c=0;c<n.length;c++){const l=z6(n[c],e.spawnPoints);l>r&&(r=l,s=c)}const[a]=n.splice(s,1);e.spawnPoints.push(a)}}function V1(e){const t={};for(const n of e.spec.biomes){const i={civilian:Math.max(0,Math.round(n.civilianCount??0)),cop:Math.max(0,Math.round(n.policePedCount??0)),car_thief:Math.max(0,Math.round(n.carthiefCount??0)),mugger:Math.max(0,Math.round(n.muggerCount??0)),side_by_side_walker:Math.max(0,Math.round(n.sideBySideWalkerCount??0)),hansya_member:Math.max(0,Math.round(n.hansyaCharCount??0))},o=i.civilian+i.cop+i.car_thief+i.mugger+i.side_by_side_walker+i.hansya_member,s={good_car:Math.max(0,Math.round(n.goodCarCount??0)),bad_car:Math.max(0,Math.round(n.badCarCount??0)),police:Math.max(0,Math.round(n.policeCarCount??0)),hansya_car:Math.max(0,Math.round(n.hansyaCarCount??0))},r=s.good_car+s.bad_car+s.police+s.hansya_car;t[n.id]={car_density:r>0?600:0,ped_density:o>0?600:0,car_multiplier:n.carMultiplier??1,car_counts:s,ped_counts:i,good_car_ratio:n.goodCarRatio,bad_car_ratio:n.badCarRatio,police_car_ratio:n.policeCarRatio,hansya_car_ratio:n.hansyaCarRatio}}return t}function V6(e){const t=[...mS],n=new Map(t.map((i,o)=>[i,o]));for(const i of e.spec.biomes)n.has(i.id)||(n.set(i.id,t.length),t.push(i.id));return{biomeIds:t,idxOf:n}}function X6(e,t,n){const{biomeIds:i,idxOf:o}=V6(t);e.biomeIds=i;const s=t.chunkBiomes;if(s)for(let r=0;r<e.height;r++){const a=Math.floor(r*n/fe);for(let c=0;c<e.width;c++){const l=Math.floor(c*n/fe),u=s[`${l},${a}`],h=u!==void 0?o.get(u):void 0;h!==void 0&&(e.biomes[r*e.width+c]=h)}}}const kd=new WeakMap;function US(e){return{...e,tiles:e.tiles.slice(),buildingBoxes:e.buildingBoxes?.slice(),heights:e.heights.slice(),baseElevations:e.baseElevations.slice(),slopeTiles:e.slopeTiles.slice(),elevatedTiles:e.elevatedTiles.slice(),elevatedHeights:e.elevatedHeights.slice(),medianTiles:e.medianTiles.slice(),sidewalkStyles:e.sidewalkStyles.slice(),biomes:e.biomes.slice(),biomeIds:e.biomeIds?.slice(),crosswalks:e.crosswalks.slice(),roadMask:e.roadMask.slice(),roadArrows:e.roadArrows.slice(),stopLines:e.stopLines.slice(),tunnelBlockers:e.tunnelBlockers.slice(),spawnPoints:e.spawnPoints.slice(),vehicleSpawns:e.vehicleSpawns.slice(),pickupSpawns:e.pickupSpawns.map(t=>({...t})),paintShops:e.paintShops.slice(),crushers:e.crushers.slice(),mapZones:e.mapZones.map(t=>({...t})),facilityZones:e.facilityZones.map(t=>({...t}))}}function Y6(e,t){const n=kd.get(e)?.get(t);if(n&&!(n.nodesRef!==e.nodes||n.edgesRef!==e.edges||n.cellsRef!==e.terrainCells))return US(n.map)}function $6(e,t,n){let i=kd.get(e);i||(i=new Map,kd.set(e,i)),i.set(t,{nodesRef:e.nodes,edgesRef:e.edges,cellsRef:e.terrainCells,map:n})}function e9(e,t){const n=Y6(e,t);if(n)return n;const i=Nz,o={ts:i,width:Math.max(32,Math.round(e.spec.chunksX*fe/i)),height:Math.max(32,Math.round(e.spec.chunksY*fe/i))},s={g:o,anchors:S6(e,o),roads:[]};A6(e,s);const r=e.zoningAreas.map(u=>({id:u.id,biome:u.biome||"shibuya_neon",baseElevation:1,polygon:u.polygon.map(([h,f])=>[Math.round(h/i),Math.round(f/i)])})),a={version:"2.0",gridSize:{width:o.width,height:o.height},chunkSize:16,tileMeters:i,anchors:s.anchors,roads:s.roads,elevatedNetworks:v6(e,i),zones:r,biomeSpawns:V1(e),railPaths:y6(e),stationSites:bz(e.tileRoles)},c=RG(a,{blocks:{}},{patches:[]},t,{seed:e.spec.seed}),l=lp(e);if(c.playableBounds=l,l.hasBorder){const u=l.maxX-l.minX,h=l.maxY-l.minY;for(const f of c.facilityZones)f.kind==="police_station"?(f.x=l.minX+u*.25,f.y=l.minY+h*.25):f.kind==="fire_station"?(f.x=l.minX+u*.75,f.y=l.minY+h*.25):f.kind==="hospital"&&(f.x=l.minX+u*.25,f.y=l.minY+h*.75)}return C6(c,e,i),c.biomeSpawns=V1(e),X6(c,e,i),D6(c,e,i),U6(c,e,i),k6(c,e,i),$6(e,t,c),US(c)}const K6=.04,FS=.07,q6=.35,X1=.25,Z6=`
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
`,J6=`
attribute vec2 aCell;
attribute float aMask;
attribute vec3 aLandColor;
attribute float aShoreKind;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
`,Q6=`#include <begin_vertex>
vCell = aCell;
vMask = aMask;
vLandColor = aLandColor;
vShoreKind = aShoreKind;
vWaterXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
`,j6=`
uniform float uWaterTime;
varying vec2 vCell;
varying float vMask;
varying vec3 vLandColor;
varying float vShoreKind;
varying vec2 vWaterXZ;
${Z6}
`,t8=`#include <color_fragment>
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
`,e8=`#include <color_fragment>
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
`;function Y1(e,t,n,i){e.onBeforeCompile=o=>{o.uniforms.uWaterTime=n??{value:0},o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
${J6}`).replace("#include <begin_vertex>",Q6),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
${j6}`).replace("#include <color_fragment>",t).replace("#include <emissivemap_fragment>",i==="dual-grid-water"?`#include <emissivemap_fragment>
totalEmissiveRadiance += waterGlint;`:"#include <emissivemap_fragment>")},e.customProgramCacheKey=()=>i}function $1(e,t){const n=e.length,i=new Float32Array(n*12),o=new Float32Array(n*12),s=new Float32Array(n*8),r=new Float32Array(n*4),a=new Float32Array(n*12),c=new Float32Array(n*4),l=[],u=[[-1,-1],[1,-1],[-1,1],[1,1]],h=new Q;e.forEach((d,p)=>{const m=d.size*.5;h.setHex(d.landColorHex),u.forEach(([_,x],v)=>{const M=p*4+v;i.set([d.cx+_*m,d.zCorners[v]+t,d.cy+x*m],M*3),o.set([0,1,0],M*3),s.set([_,x],M*2),r[M]=d.mask,a.set([h.r,h.g,h.b],M*3),c[M]=d.mode==="plaza_wall"?1:0});const g=p*4;l.push(g,g+2,g+3,g,g+3,g+1)});const f=new ce;return f.setAttribute("position",new Dt(i,3)),f.setAttribute("normal",new Dt(o,3)),f.setAttribute("aCell",new Dt(s,2)),f.setAttribute("aMask",new Dt(r,1)),f.setAttribute("aLandColor",new Dt(a,3)),f.setAttribute("aShoreKind",new Dt(c,1)),f.setIndex(l),f.computeBoundingSphere(),f}function n8(e){const t=[];for(const n of e){if(n.mode!=="plaza_wall"||n.mask===15)continue;const i=n.size*.5,o=(n.zCorners[0]+n.zCorners[1]+n.zCorners[2]+n.zCorners[3])/4+FS;for(const s of nL(n.mask))t.push({x0:n.cx+s.x0*i,y0:n.cy+s.y0*i,x1:n.cx+s.x1*i,y1:n.cy+s.y1*i,zBottom:o-.04,zTop:o+q6,batterX:s.nx*X1,batterY:s.ny*X1})}return t}function i8(e,t,n,i){if(e.length===0)return{bedMesh:null,waterMesh:null,wallMesh:null};const o=new be({side:Vt,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1});Y1(o,t8,i,"dual-grid-bed");const s=new be({side:Vt,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});Y1(s,e8,i,"dual-grid-water");const r=new Lt($1(e,K6),o),a=new Lt($1(e,FS),s);a.renderOrder=1;const c=n8(e),l=c.length>0?Uy(c,t,n):null;return{bedMesh:r,waterMesh:a,wallMesh:l}}const o8=3,K1=.82,s8=.22,r8=.34,a8=21;function c8(e){let t=0;for(let n=0;n<e.length;n++){const[i,o]=e[n],[s,r]=e[(n+1)%e.length];t+=i*r-s*o}return t}function l8(e){const t=[];for(const n of e){const i=t[t.length-1];(!i||i[0]!==n[0]||i[1]!==n[1])&&t.push([n[0],n[1]])}for(;t.length>1&&t[0][0]===t[t.length-1][0]&&t[0][1]===t[t.length-1][1];)t.pop();return t}function u8(e,t=o8,n=K1){const i=l8(e),o=i.length;if(o<3)return new Float32Array(0);const s=c8(i)>=0?1:-1,r=[];for(let h=0;h<o;h++){const[f,d]=i[h],[p,m]=i[(h+1)%o],g=Math.hypot(p-f,m-d);r.push([(m-d)/g*s,-(p-f)/g*s])}const a=[[0,n],[t*s8,n*(r8/K1)],[t,0]],c=new Float32Array(o*a8*3);let l=0;const u=(h,f,d)=>{c[l++]=h,c[l++]=f,c[l++]=d};for(let h=0;h<o;h++){const[f,d]=i[h],[p,m]=i[(h+1)%o],[g,_]=r[h],[x,v]=r[(h+1)%o];for(let M=0;M+1<a.length;M++){const[b,w]=a[M],[A,C]=a[M+1];u(f+g*b,d+_*b,w),u(p+g*b,m+_*b,w),u(p+g*A,m+_*A,C),u(f+g*b,d+_*b,w),u(p+g*A,m+_*A,C),u(f+g*A,d+_*A,C),b===0?u(p,m,w):(u(p+g*b,m+_*b,w),u(p+x*b,m+v*b,w),u(p+x*A,m+v*A,C),u(p+g*b,m+_*b,w)),u(p+g*A,m+_*A,C),u(p+x*A,m+v*A,C)}}return c}function h8(e,t){const n=new Uint8Array(e*e*4);for(let o=0;o<e;o++)for(let s=0;s<e;s++){const r=Math.hypot((s+.5)/e-.5,(o+.5)/e-.5)*2;n.set([255,255,255,Math.round(Math.max(0,Math.min(1,t(r)))*255)],(o*e+s)*4)}const i=new qo(n,e,e);return i.needsUpdate=!0,i}const f8=Ul+yn,BS=.48,wu=2,kS=1,d8=2;function c0(e){return{color:1976635,transparent:!0,opacity:BS,depthWrite:!1,side:Vt,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,stencilWrite:!0,stencilRef:e,stencilFuncMask:e,stencilWriteMask:e,stencilFunc:$E,stencilZPass:YE}}let Fc=null;const p8=BS*.5;let Gr=null;function m8(){return Fc||(Fc=new Je(c0(kS)),Vy(Fc)),Fc}function HS(){if(Gr)return Gr;const e=h8(32,t=>Math.min(1,Math.max(0,.5+(1-t)*4)));return e.magFilter=Ae,e.minFilter=Ae,e.needsUpdate=!0,Gr=new Je({...c0(d8),map:e,alphaTest:p8}),Vy(Gr,!0),Gr}function l0(e,t){e&&(e.radius+=t*f8)}function u0(e,t){if(e.length===0)return null;const n=new ce;n.setAttribute("position",new Dt(e,3));const i=t??new Float32Array(e.length/3);n.setAttribute("shadowH",new Dt(i,1)),n.computeBoundingSphere();let o=0;for(const r of i)o=Math.max(o,r);l0(n.boundingSphere,o);const s=new Lt(n,m8());return s.renderOrder=wu,s}function q1(e,t,n,i,o){const s=i*yn,r=t+Be.x*s,a=n+Be.y*s;e.pos.push(r,o(r,a)+Vo,a),e.h.push(i)}function zS(e,t,n,i,o){for(const s of[n,i])for(let r=1;r+1<t.length;r++)for(const a of[0,r,r+1])q1(e,t[a][0],t[a][1],s,o);for(let s=0;s<t.length;s++){const r=t[s],a=t[(s+1)%t.length];for(const[c,l]of[[r,n],[a,n],[a,i],[r,n],[a,i],[r,i]])q1(e,c[0],c[1],l,o)}}function Tu(e,t){const n={pos:[],h:[]};for(const i of e)i.polygon.length<3||zS(n,i.polygon,Math.max(0,i.baseHeight??0),Math.max(0,i.height),t);return u0(new Float32Array(n.pos),new Float32Array(n.h))}const g8=`attribute float shadowH;
attribute vec4 roofClip;
attribute vec2 roofAxis;
uniform vec2 uShadowDelta;
`,_8=`#include <begin_vertex>
transformed.xz += uShadowDelta * shadowH;
vec2 roofSide = vec2(-roofAxis.y, roofAxis.x);
vec2 roofD = transformed.xz - roofClip.xy;
vec2 roofUv = clamp(vec2(dot(roofD, roofAxis), dot(roofD, roofSide)), -roofClip.zw, roofClip.zw);
transformed.xz = roofClip.xy + roofUv.x * roofAxis + roofUv.y * roofSide;
`;let Zh=null;function x8(){if(Zh)return Zh;const e=new Je({...c0(kS),color:0,opacity:nN});return mo(e,"rooftopShadowAttached","rooftopShadow",t=>{t.uniforms.uShadowDelta=Gy().uShadowDelta,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
${g8}`).replace("#include <begin_vertex>",_8)}),Xy(e),Zh=e,e}function M8(e){const t={pos:[],h:[]},n=[],i=[];let o=0;for(const a of e){if(a.poly.length<3)continue;const c=t.h.length,l=a.z-Vo;zS(t,a.poly,0,a.h,()=>l);for(let u=c;u<t.h.length;u++)n.push(a.clip.cx,a.clip.cy,a.clip.hx,a.clip.hy),i.push(a.clip.ux,a.clip.uy);o=Math.max(o,a.h)}if(t.pos.length===0)return null;const s=new ce;s.setAttribute("position",new Dt(new Float32Array(t.pos),3)),s.setAttribute("shadowH",new Dt(new Float32Array(t.h),1)),s.setAttribute("roofClip",new Dt(new Float32Array(n),4)),s.setAttribute("roofAxis",new Dt(new Float32Array(i),2)),s.computeBoundingSphere(),l0(s.boundingSphere,o);const r=new Lt(s,x8());return r.name="rooftopShadows",r.renderOrder=wu,r}let Z1=null;function v8(){return Z1??=new Je({color:16777215,vertexColors:!0,transparent:!0,depthWrite:!1,side:Vt,polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-2}),Z1}function y8(e,t){const n=new Map(e.map(u=>[u.polygon.join(";"),u.polygon])),i=Array.from(n.values(),u=>u8(u)),o=i.reduce((u,h)=>u+h.length/3,0);if(o===0)return null;const s=new Float32Array(o*3),r=new Float32Array(o*4);let a=0;for(const u of i)for(let h=0;h<u.length;h+=3,a++)s[a*3]=u[h],s[a*3+1]=t(u[h],u[h+1])+Vo,s[a*3+2]=u[h+1],r[a*4+3]=u[h+2];const c=new ce;c.setAttribute("position",new Dt(s,3)),c.setAttribute("color",new Dt(r,4)),c.computeBoundingSphere();const l=new Lt(c,v8());return l.renderOrder=wu,l}function S8(e,t,n,i,o,s){if(e.rotation.order="YZX",!s)return e.position.set(t,i+Vo,n),e.rotation.set(0,0,0),{slopeX:0,slopeY:0};const r=Math.max(.25,o*.5),a=s(t-r,n),c=s(t+r,n),l=s(t,n-r),u=s(t,n+r),h=(a+c+l+u)*.25,f=(c-a)/(r*2),d=(u-l)/(r*2),p=Math.atan2(c-a,r*2),m=-Math.atan2(u-l,r*2),g=Math.sin(p),_=Math.cos(p),x=Math.sin(m),v=Math.cos(m);let M=0;for(const b of[-1,-.5,0,.5,1])for(const w of[-1,-.5,0,.5,1]){const A=b*r*_+w*r*x*g,C=w*r*v,S=s(t+A,n+C),y=h+b*r*g-w*r*x*_;S-y>M&&(M=S-y)}return e.position.set(t,h+M+Vo,n),e.rotation.set(m,0,p),{slopeX:f,slopeY:d}}function GS(e,t){if(e.length===0)return null;const n=new Ni(1,1,4,4);n.rotateX(-Math.PI/2);const i=new Ri(n,HS(),e.length),o=new Ee,s=new Float32Array(e.length),r=new Float32Array(e.length*2);let a=0;return e.forEach((c,l)=>{s[l]=c.casterHeight,a=Math.max(a,c.casterHeight);const u=c.casterHeight*yn,h=S8(o,c.x+Be.x*u,c.y+Be.y*u,c.z,c.size,t);r[l*2]=h.slopeX,r[l*2+1]=h.slopeY,o.scale.set(c.size,1,c.size),o.updateMatrix(),i.setMatrixAt(l,o.matrix)}),i.instanceMatrix.needsUpdate=!0,n.setAttribute("shadowH",new rl(s,1)),n.setAttribute("shadowSlope",new rl(r,2)),i.computeBoundingSphere(),l0(i.boundingSphere,a),i.renderOrder=wu,i}function E8(e,t,n,i=Number.POSITIVE_INFINITY,o){const s=Wp(e,i);return GS(s.map(r=>({x:r.x,y:r.y,z:r.z,casterHeight:n*(r.scaleY??r.scale),size:t*r.scale*.9})),o)}const w8=.35;function T8(e,t){const n=GS(e.map(i=>({x:i.x,y:i.y,z:i.z,casterHeight:i.height*(oa+(1-oa)*w8),size:i.canopyRadius*2*.95})),t);return n&&(n.name="parkTreeShadow",n.userData.noOcclusion=!0),n}const Gl=new FR;let Jh=null,Qh=null,Wr=null;function Wl(e){return e.magFilter=on,e.minFilter=on,e.colorSpace=ze,e}function A8(){return Jh||(Jh=(async()=>{try{const e=await fetch("./assets/buildings/building_atlas_meta.json");if(!e.ok)return{meta:null,tex:null};const t=await e.json(),n=Wl(Gl.load("./assets/buildings/building_atlas.png"));return t.windowMask&&U4(Wl(Gl.load(`./assets/buildings/${t.windowMask}`))),{meta:t,tex:n}}catch{return{meta:null,tex:null}}})()),Jh}function b8(){return typeof Image>"u"?null:(Qh||(Qh=Wl(Gl.load("./assets/terrain/grass_shells.png"))),Qh)}function R8(){return typeof Image>"u"?null:(Wr||(Wr=Wl(Gl.load("./assets/terrain/plaza_pavement.png")),Wr.wrapS=Wn,Wr.wrapT=Wn),Wr)}function qn(e,t,n,i){const o=`${n},${i}`;let s=e.get(o);if(!s){const r=new Ei;t.add(r),s={cx:n,cy:i,centerX:(n+.5)*Hd,centerY:(i+.5)*Hd,group:r,grassGroup:null},e.set(o,s)}return s}const C8=9;function Fa(e){return WS(e,C8)}function WS(e,t){return Array.from({length:Math.floor(e.length/t)},(n,i)=>i*t)}function Au(e,t,n){const i=new Map;for(const s of Fa(e)){const r=Bt((e[s]+e[s+3]+e[s+6])/3),a=Bt((e[s+2]+e[s+5]+e[s+8])/3),c=`${r},${a}`;if(n&&!n.has(c))continue;let l=i.get(c);l||(l={cx:r,cy:a,arr:[],h:[]},i.set(c,l));const u=s/3;l.h.push(t?.[u]??0,t?.[u+1]??0,t?.[u+2]??0),l.arr.push(e[s],e[s+1],e[s+2],e[s+3],e[s+4],e[s+5],e[s+6],e[s+7],e[s+8])}const o=[];for(const s of i.values())o.push({cx:s.cx,cy:s.cy,verts:new Float32Array(s.arr),heights:new Float32Array(s.h)});return o}function P8(e,t,n,i){const o=VS();t.forEach((s,r)=>{XS(e,s,o,r%n,Math.floor(r/n),i)})}function VS(){return new be({vertexColors:!0,side:Vt,polygonOffset:!0,polygonOffsetFactor:2,polygonOffsetUnits:2})}function I8(e){const t=new Float32Array(e.length);for(const n of WS(e,3)){const i=Math.max(0,Math.min(1,(e[n+1]+5)/25));t[n]=.14+i*.28,t[n+1]=.22+i*.32,t[n+2]=.25+i*.18}return t}function XS(e,t,n,i,o,s){if(t.length===0)return;const r=new ce;r.setAttribute("position",new Dt(t,3)),r.setAttribute("color",new Dt(I8(t),3)),r.computeVertexNormals();const a=new Lt(r,n);a.name="terrainMesh",a.userData.noOcclusion=!0,a.userData.v3TerrainOrEnv=!0,qn(s,e,i,o).group.add(a)}function Tn(e,t,n,i,o,s,r,a){for(const c of Au(t,void 0,a))mn(qn(i,e,c.cx,c.cy).group,c.verts,n,void 0,o,s,r)}function Vl(e,t,n,i){const o=[],s=[];for(const r of Fa(e)){const a=(e[r]+e[r+3]+e[r+6])/3,c=(e[r+1]+e[r+4]+e[r+7])/3,l=(e[r+2]+e[r+5]+e[r+8])/3;if(i&&!i.has(`${Bt(a)},${Bt(l)}`))continue;const u=c-t(a,l)>=n?s:o;for(let h=0;h<9;h++)u.push(e[r+h])}return{ground:new Float32Array(o),elevated:new Float32Array(s)}}function J1(e,t,n,i,o,s){for(const r of Td(t,n,s)){const a=new ce;a.setAttribute("position",new Dt(r.verts,3)),a.setAttribute("color",new Dt(r.colors,3)),a.computeVertexNormals();const c=new Lt(a,i);c.name="roadTint",c.userData.noOcclusion=!0,qn(o,e,r.cx,r.cy).group.add(c)}}function L8(e,t,n,i,o,s){const r=uS(i.detail,t.roadVertices),a=lS(t,i);if(o){const l=Vl(t.roadVertices,o,fo,s),u=Vl(t.sidewalkVertices,o,fo,s);Tn(e,l.ground,r.road,n,"noOcclusion","roadSurface","noSeeThrough",s),Tn(e,l.elevated,r.road,n,void 0,"roadSurface",void 0,s),Tn(e,u.ground,r.sidewalk,n,"noOcclusion","sidewalkSurface","noSeeThrough",s),Tn(e,u.elevated,r.sidewalk,n,void 0,"sidewalkSurface",void 0,s)}else Tn(e,t.roadVertices,r.road,n,void 0,"roadSurface",void 0,s),Tn(e,t.sidewalkVertices,r.sidewalk,n,void 0,"sidewalkSurface",void 0,s);J1(e,a.tintVertices,a.tintColors,r.tint,n,s),Tn(e,t.lineVertices,$p(),n,"noOcclusion",void 0,void 0,s),Tn(e,a.decalVertices,Kp(),n,"noOcclusion",void 0,void 0,s);const c=tS(t.viaductStructureVertices,t.viaductDecks);J1(e,c.verts,c.colors,new be({color:10134445,vertexColors:!0,side:Vt}),n,s),Tn(e,wy(t.viaductDecks),new be({color:6583435,side:Vt}),n,"noOcclusion",void 0,void 0,s),Tn(e,t.railSleeperVertices??zs,nS(),n,void 0,void 0,void 0,s),Tn(e,t.viaductPillarCapVertices??zs,new be({color:10134445,side:Vt}),n,"noSeeThrough",void 0,void 0,s),Tn(e,t.railTrackVertices??zs,new be({color:15067115,side:Vt}),n,"noOcclusion",void 0,void 0,s)}const zs=new Float32Array(0),fo=2;function D8(e){const t=new Set;for(const n of e){const[i,o]=n.split(",").map(Number);for(let s=-1;s<=1;s++)for(let r=-1;r<=1;r++)t.add(`${i+r},${o+s}`)}return t}function YS(e,t){const n=D8(t),i=[];for(const o of Fa(e)){const s=Bt((e[o]+e[o+3]+e[o+6])/3),r=Bt((e[o+2]+e[o+5]+e[o+8])/3);if(n.has(`${s},${r}`))for(let a=0;a<9;a++)i.push(e[o+a])}return new Float32Array(i)}function N8(e,t,n,i,o){for(const s of[t.roadVertices,t.sidewalkVertices]){const r=o?YS(s,o):s,a=[],c=kp(r,n,fo,a);for(const l of Au(c,a,o)){const u=u0(l.verts,l.heights);u&&(u.userData.elevatedShadow=!0,u.userData.noOcclusion=!0,qn(i,e,l.cx,l.cy).group.add(u))}}O8(e,t,n,i,o)}function O8(e,t,n,i,o){const s=new Map;for(const r of xu(t.viaductPillars)){const a=Bt(r.polygon[0][0]),c=Bt(r.polygon[0][1]),l=`${a},${c}`;if(o&&!o.has(l))continue;let u=s.get(l);u||(u={cx:a,cy:c,casters:[]},s.set(l,u)),u.casters.push(r)}for(const r of s.values()){const a=Tu(r.casters,n);a&&(a.name="viaductPillarShadow",a.userData.elevatedShadow=!0,a.userData.noOcclusion=!0,qn(i,e,r.cx,r.cy).group.add(a))}}function Q1(e,t,n,i){const o=i?YS(t,i):t,s=kp(o,n,fo);for(const r of Fa(s)){const a=Bt((s[r]+s[r+3]+s[r+6])/3),c=Bt((s[r+2]+s[r+5]+s[r+8])/3);i&&!i.has(`${a},${c}`)||e.push([[s[r],s[r+2]],[s[r+3],s[r+5]],[s[r+6],s[r+8]]])}}function j1(e,t,n){const i=e.proceduralEnv.buildings.flatMap(pr).map(o=>Rl(o.polygon,o.height,o.baseHeight));for(const o of xu(e.viaductPillars))n&&!n.has(`${Bt(o.polygon[0][0])},${Bt(o.polygon[0][1])}`)||i.push(Rl(o.polygon,o.height,o.baseHeight));return Q1(i,e.roadVertices,t,n),Q1(i,e.sidewalkVertices,t,n),Jv(i)}function U8(e,t){const n=e.proceduralEnv.buildings.flatMap(pr);n.push(...xu(e.viaductPillars));for(const i of[e.roadVertices,e.sidewalkVertices])n.push(...AF(i,t,fo));return TF(n,Lk())}function F8(e){return ny(e)}const Hd=200,B8=40,k8=10,H8=380,z8=150,Bc=100,G8=105,W8=75,V8=360,X8=new Set(["rooftopShadows","streetAwnings","footprintAo","glassGlare","noboriFlags"]);function an(e,t,n){const i=`${t},${n}`;let o=e.get(i);return o||(o={cx:t,cy:n,buildings:[],parkingLots:[],parkPads:[],plazaPads:[],waterShoreCurves:[],dualWaterCells:[],grassClumps:[],parkTrees:[],retainingWalls:[],awnings:[],entrances:[],flags:[],tactile:[],streetLights:[],busStops:[]},e.set(i,o)),o}function Bt(e){return Math.max(0,Math.floor(e/Hd))}function $S(e,t,n=[],i=[],o=[]){const s=new Map;for(const r of e.buildings)an(s,r.cx,r.cy).buildings.push(r);for(const r of e.parkingLots??[])an(s,r.cx,r.cy).parkingLots.push(r);for(const r of e.parkPads)an(s,Bt(r.x),Bt(r.y)).parkPads.push(r);for(const r of e.plazaPads)an(s,Bt(r.x),Bt(r.y)).plazaPads.push(r);for(const r of e.waterShoreCurves)an(s,Bt(r.x0),Bt(r.y0)).waterShoreCurves.push(r);for(const r of e.dualWaterCells)an(s,Bt(r.cx),Bt(r.cy)).dualWaterCells.push(r);for(const r of e.grassClumps)an(s,Bt(r.x),Bt(r.y)).grassClumps.push(r);for(const r of e.parkTrees??[])an(s,Bt(r.x),Bt(r.y)).parkTrees.push(r);for(const r of e.retainingWalls)an(s,Bt(r.x0),Bt(r.y0)).retainingWalls.push(r);return Y8(s,t,n,i,o),s}function Y8(e,t,n,i,o){t?.awnings.forEach((s,r)=>{const a=an(e,Bt(s.x),Bt(s.y));a.awnings.push(s);const c=t.entrances[r];c&&a.entrances.push(c)});for(const s of t?.flags??[])an(e,Bt(s.x),Bt(s.y)).flags.push(s);for(const s of n)an(e,Bt(s.x),Bt(s.y)).tactile.push(s);for(const s of i)an(e,Bt(s.x),Bt(s.y)).streetLights.push(s);for(const s of o)an(e,Bt(s.poleX),Bt(s.poleY)).busStops.push(s)}const tx=1.4,ex=.65;function Ie(e){return e&&(e.userData.noOcclusion=!0),e}function $8(e,t){const n=Wp(e,fB);if(n.length===0)return null;const i=new Map;for(const r of n){const a=Math.floor(r.x/Bc),c=Math.floor(r.y/Bc),l=`${a},${c}`;let u=i.get(l);u||(u=[],i.set(l,u)),u.push(r)}const o=new Ei;o.userData.noOcclusion=!0,o.userData.gpuWindUniform=t.windUniform;const s=[];for(const[r,a]of i.entries()){const[c,l]=r.split(","),u=(Number(c)+.5)*Bc,h=(Number(l)+.5)*Bc,f=Ie(MB(a,t.grassTex,{sliceCount:hB,widthMeters:tx,heightMeters:ex,shadowField:t.shadowField},t.windUniform)),d=Ie(E8(a,tx,ex,Number.POSITIVE_INFINITY,t.groundAt));f&&o.add(f),d&&o.add(d),s.push({centerX:u,centerY:h,grass:f,shadow:d})}return{grassGroup:o,subCells:s}}function K8(e,t){return t.parkTrees?[T8(e,t.groundAt),BH(e,t.windUniform,t.shadowField)]:[]}function q8(e,t){const n=[...e];for(const i of t.awnings)n.push(EO(i));for(const i of t.flags)n.push(...XB(i));for(const i of t.streetLights)n.push(...vF(i));for(const i of t.busStops)n.push(...ck(i));return n}function KS(e,t,n){const{meta:i,tex:o,plazaTex:s,windUniform:r,groundAt:a}=t,c=n.group,l=oB(e.buildings,i,o,t.rooftop?tO(e.buildings,t.rooftop.biomeAt,t.rooftop.triangleBudget,t.rooftop.parapets):void 0),u=[V4(e.buildings,i,o,{roofFinish:!!t.rooftop}),K4(e.buildings),l,Ie(rB(e.parkPads,t.surface)),Ie(aB(e.plazaPads,s,t.surface)),Ie(AH(e.parkingLots,a)),Ie(uB(e.waterShoreCurves))],h=i8(e.dualWaterCells,i,o,r);u.push(Ie(h.bedMesh),Ie(h.waterMesh),h.wallMesh,Uy(e.retainingWalls,i,o)),u.push(...J8(e,t,l)),t.glassGlare&&u.push($k(e.buildings,a)),u.push(...K8(e.parkTrees,t)),u.push(Ie(HB(e.awnings,e.flags,e.tactile,e.entrances,e.streetLights))),u.push(Ie(VB(e.flags,r))),u.push(Ie(ak(e.busStops))),u.push(...Z8(e,t));const f=$8(e.grassClumps,t);f&&(u.push(f.grassGroup),n.grassGroup=f.grassGroup,n.grassSubCells=f.subCells);const d=[];for(const p of u)p&&(c.add(p),X8.has(p.name)&&d.push(p));return d.length>0&&(n.detailObjects=d),n}function Z8(e,t){const n=[];if(t.roadSurfaces&&n.push(Ie(d4(FO(e.buildings,t.roadSurfaces)))),e.streetLights.length>0){const i=t.roadSurfaces?(o,s)=>t.roadSurfaces.isSidewalk(o,s):void 0;n.push(Ie(JB(vU(e.streetLights,t.groundAt,i))))}return n}function J8(e,t,n){const{groundAt:i}=t,o=[],s=e.buildings.flatMap(pr);if(t.footprintAo){const a=Ie(y8(s,i));a&&(a.name="footprintAo"),o.push(a)}o.push(Ie(Tu(q8(s,e),i)));const r=n?.userData.rooftopShadows;return r&&o.push(Ie(M8(r))),o}const Q8=12;async function vi(e,t=Q8){performance.now()-e.sliceStart<t||(await new Promise(n=>setTimeout(n,0)),e.sliceStart=performance.now())}async function j8(e,t,n,i,o,s,r={}){const{surface:a}=r,{meta:c,tex:l}=await A8(),u={value:0},h={meta:c,tex:l,plazaTex:R8(),grassTex:b8(),windUniform:u,groundAt:n,shadowField:i,surface:a,footprintAo:r.footprintAo??!1,rooftop:r.rooftop,glassGlare:r.glassGlare??!1,parkTrees:r.parkTrees??!1,roadSurfaces:r.roadSurfaces},f=$S(t,r.streetDressing,r.tactile,r.streetLights,r.busStops);for(const[d,p]of f){if(r.signal?.throwIfAborted(),r.chunkKeysFilter&&!r.chunkKeysFilter.has(d))continue;const m=qn(o,e,p.cx,p.cy),g=m.group.children.length;KS(p,h,m);for(let _=g;_<m.group.children.length;_++)m.group.children[_].userData.v3TerrainOrEnv=!0;await vi(s)}return e.userData.gpuWindUniform=u,h}function tW(e,t,n){for(let i=0;i<e.length;i++){const o=e[i],s=Math.max(Math.abs(o.centerX-t),Math.abs(o.centerY-n));o.grass&&(o.grass.visible=s<=G8),o.shadow&&(o.shadow.visible=s<=W8)}}function eW(e,t){if(!e)return;const n=t<=V8;for(const i of e)i.visible=n}function nW(e,t,n,i){if(!e.grassGroup)return;const o=i<=z8;e.grassGroup.visible=o,o&&e.grassSubCells&&tW(e.grassSubCells,t,n)}function n9(e,t,n,i){const o=e.userData.gpuWindUniform;o&&(o.value=i),eO(e,i);const s=e.userData.worldBorderTexture;s&&(s.offset.x=i*.15%1,s.offset.y=-(i*.1)%1);const r=e.userData.v3ChunkEntries;if(r)for(const a of r){const c=Math.max(Math.abs(a.centerX-t),Math.abs(a.centerY-n)),l=c<=H8;a.group.visible=l,l&&(eW(a.detailObjects,c),nW(a,t,n,c))}}function nx(e,t){const n=new Ko(1.5,1.5,1.5),i=new Je({color:2278750});for(const o of t){const s=new Lt(n,i);s.name="pickupMarker",s.position.set(o.x,o.z+1,o.y),e.add(s)}}function iW(e,t,n,i){if(!i){nx(e,n);return}const o=new Map;for(const s of n)bu(o,s);for(const[s,r]of o){if(!i.has(s))continue;const[a,c]=s.split(",").map(Number);nx(qn(t,e,a,c).group,r)}}function bu(e,t){const n=`${Bt(t.x)},${Bt(t.y)}`,i=e.get(n);i?i.push(t):e.set(n,[t])}function qS(e,t){const n=new yz(t);return n.update(0),e.add(Ie(n.mesh)),e.add(Ie(n.glowMesh)),n}function oW(e,t,n,i){const o=Ie(Tu(t.flatMap(mz),n));o&&e.add(o);const s=Ie(pz(t));s&&e.add(s),i&&qS(e,t)}function sW(e,t,n){if(n?.signalPolesByChunk)return n.signalPolesByChunk;const i=ZF(e.nodes,e.edges,t),o=new Map;for(const s of i)bu(o,s);return n&&(n.signalPolesByChunk=o),o}function rW(e,t,n,i,o){const s=sW(t,n,o.preview?.cache);if(s.size===0)return;const r=o.chunkKeysFilter,a=[...s].filter(([l])=>r?.has(l)!==!1);for(const[l,u]of a){const[h,f]=l.split(",").map(Number);oW(qn(i,e,h,f).group,u,n,!!o.preview)}if(o.preview)return;const c=r?a.flatMap(([,l])=>l):[...s.values()].flat();c.length!==0&&(e.userData.trafficSignalLights=qS(e,c))}function aW(e,t,n,i,o,s,r,a){const c=o.preview&&r;if(cW(e,n,t,o.rooftop,c),!o.nightLights)return;const l=o.rooftop?.equipment?Op(t):null,u=a??oy(t),h=[t,n,i,l,{streetLights:s,windowSpill:!0,shopFront:{awnings:u.awnings,entrances:u.entrances,underAwnings:o.streetDressing===!0}}];c&&o.chunkKeysFilter?lW(e,c,o.chunkKeysFilter,h):r&&o.chunkKeysFilter&&!o.enableStreamCache?uW(e,r,o.chunkKeysFilter,h):hH(e,...h)}function cW(e,t,n,i,o){if(!i?.aviationLights)return;const s=i.equipment?Op(n):null;if(!o){__(e,t,s);return}const r=new Map;for(const a of t)bu(r,a);for(const[a,c]of r){const l=o.get(a);l&&__(l.group,c,s)}}function lW(e,t,n,i){const[o,s,r,a,c]=i,l=Bl(o,[],r,null,c),u=ZS(e,t,n,l),h=new Map;for(const d of s)bu(h,d);const f={...o,objects:[]};for(const[d,p]of h){const m=Bl(f,p,r,a,{windowSpill:!0}),g=u.get(d);g?u.set(d,g.concat(m)):u.set(d,m)}for(const[d,p]of u){const m=t.get(d);m&&p.length>0&&(m.nightGlow={quads:p,groundAt:r})}}function uW(e,t,n,i){const o=ZS(e,t,n,Bl(...i));for(const[s,r]of o){const a=Qy(r,i[2]);a&&t.get(s)?.group.add(a)}}function ZS(e,t,n,i){const o=new Map;for(const s of i){const[r,,a]=s.corners,c=Bt((r[0]+a[0])*.5),l=Bt((r[1]+a[1])*.5),u=`${c},${l}`;if(!n.has(u))continue;qn(t,e,c,l);const h=o.get(u)??[];h.push(s),o.set(u,h)}return o}function hW(e,t,n,i,o,s=[]){const r=e.terrainCells.length>0,a=r?kF(e,ir(e),n,t.chunkKeysFilter):void 0;return{surface:r?Qe(e):void 0,footprintAo:t.footprintAo,rooftop:t.rooftop?.equipment?{biomeAt:Op(e),triangleBudget:t.rooftop.triangleBudget,parapets:t.rooftop.parapets}:void 0,glassGlare:t.glassGlare,parkTrees:t.parkTrees,streetDressing:t.streetDressing&&r?o??oy(e):void 0,tactile:a,streetLights:i,busStops:s,roadSurfaces:r?ir(e):void 0,chunkKeysFilter:t.chunkKeysFilter,signal:t.preview?.signal}}function Pa(e,t,n){const i=`${t},${n}`;let o=e.get(i);return o||(o={cx:t,cy:n,elevatedShadows:[],pillarCasters:[],elevatedShadowPolygons:[]},e.set(i,o)),o}function fW(e,t,n,i){for(const o of t){const s=[],r=kp(o,i,fo,s);for(const a of Au(r,s)){const c=Pa(e,a.cx,a.cy);c.elevatedShadows.push({verts:a.verts,heights:a.heights});for(const l of Fa(a.verts))c.elevatedShadowPolygons.push([[a.verts[l],a.verts[l+2]],[a.verts[l+3],a.verts[l+5]],[a.verts[l+6],a.verts[l+8]]])}}for(const o of xu(n)){const s=Pa(e,Bt(o.polygon[0][0]),Bt(o.polygon[0][1]));s.pillarCasters.push(o),s.elevatedShadowPolygons.push(Rl(o.polygon,o.height,o.baseHeight))}}function Jn(e,t,n){for(const i of Au(t))Pa(e,i.cx,i.cy)[n]=i.verts}function dW(e,t,n){const i=new Map,o=uS(t.detail,e.roadVertices),s=lS(e,t),r=Vl(e.roadVertices,n,fo),a=Vl(e.sidewalkVertices,n,fo);Jn(i,r.ground,"roadGround"),Jn(i,r.elevated,"roadElevated"),Jn(i,a.ground,"sidewalkGround"),Jn(i,a.elevated,"sidewalkElevated");for(const l of Td(s.tintVertices,s.tintColors))Pa(i,l.cx,l.cy).tint=l;Jn(i,e.lineVertices,"line"),Jn(i,s.decalVertices,"decal");const c=tS(e.viaductStructureVertices,e.viaductDecks);for(const l of Td(c.verts,c.colors))Pa(i,l.cx,l.cy).viaductStructure=l;return Jn(i,wy(e.viaductDecks),"viaductCatenary"),Jn(i,e.railSleeperVertices??zs,"railSleeper"),Jn(i,e.viaductPillarCapVertices??zs,"viaductPillarCap"),Jn(i,e.railTrackVertices??zs,"railTrack"),fW(i,[r.elevated,a.elevated],e.viaductPillars,n),{detailKey:JSON.stringify(t.detail??null),markingsKey:`${t.markings??!1}:${t.medianPlanting??!1}`,chunks:i,mats:o,viaductMat:new be({color:10134445,vertexColors:!0,side:Vt}),catenaryMat:new be({color:5924211,side:Vt}),sleeperMat:nS(),pillarCapMat:new be({color:10134445,side:Vt}),railTrackMat:new be({color:15067115,side:Vt})}}function mn(e,t,n,i,o,s,r){if(!t||t.length===0)return;const a=new ce;a.setAttribute("position",new Dt(t,3)),s==="sidewalkSurface"&&$H(a,n,t),n.name==="railSleepers"&&a.setAttribute("color",new Dt(GH(t),3)),i&&a.setAttribute("color",new Dt(i,3)),a.computeVertexNormals();const c=new Lt(a,n);s&&(c.name=s),o&&(c.userData[o]=!0),r&&(c.userData[r]=!0),e.add(c)}function pW(e,t,n){for(const i of t.elevatedShadows){const o=u0(i.verts,i.heights);o&&(o.userData.elevatedShadow=!0,o.userData.noOcclusion=!0,e.add(o))}if(t.pillarCasters.length>0){const i=Tu(t.pillarCasters,n);if(!i)return;i.name="viaductPillarShadow",i.userData.elevatedShadow=!0,i.userData.noOcclusion=!0,e.add(i)}}function mW(e,t,n,i,o){const s=o?[...o]:[...t.chunks.keys()],{mats:r}=t;for(const a of s){const c=t.chunks.get(a);if(!c)continue;const l=qn(n,e,c.cx,c.cy).group;mn(l,c.roadGround,r.road,void 0,"noOcclusion","roadSurface","noSeeThrough"),mn(l,c.roadElevated,r.road,void 0,void 0,"roadSurface"),mn(l,c.sidewalkGround,r.sidewalk,void 0,"noOcclusion","sidewalkSurface","noSeeThrough"),mn(l,c.sidewalkElevated,r.sidewalk,void 0,void 0,"sidewalkSurface"),mn(l,c.tint?.verts,r.tint,c.tint?.colors,"noOcclusion","roadTint"),mn(l,c.line,$p(),void 0,"noOcclusion"),mn(l,c.decal,Kp(),void 0,"noOcclusion"),mn(l,c.viaductStructure?.verts,t.viaductMat,c.viaductStructure?.colors),mn(l,c.viaductCatenary,t.catenaryMat,void 0,"noOcclusion"),mn(l,c.railSleeper,t.sleeperMat),mn(l,c.viaductPillarCap,t.pillarCapMat,void 0,"noSeeThrough"),mn(l,c.railTrack,t.railTrackMat,void 0,"noOcclusion"),pW(l,c,i)}}function gW(e,t,n,i,o){const s=o.roadSurface??{},r=o.preview?.cache;if(r){const c=JSON.stringify(s.detail??null),l=`${s.markings??!1}:${s.medianPlanting??!1}`;(!r.roadCache||r.roadCache.detailKey!==c||r.roadCache.markingsKey!==l)&&(r.roadCache=dW(t,s,i)),mW(e,r.roadCache,n,i,o.chunkKeysFilter);return}const a=o.preview?o.chunkKeysFilter:void 0;L8(e,t,n,s,i,a),N8(e,t,i,n,a)}function _W(e,t,n){if(!t.streetLights||e.terrainCells.length===0)return[];const i=t.preview?.cache;return i?(i.streetLights??=V_(e,n),i.streetLights):V_(e,n)}function xW(e,t,n){const i=t.preview?.cache;return i?(i.busStops??=Tg(e,n),i.busStops):Tg(e,n)}function MW(e,t,n,i,o,s){if(!i)return e.userData.shadowField=U8(t,n),e.userData.underDeckField=Ay(t.viaductDecks),j1(t,n);if(s){const r=t.proceduralEnv.buildings.flatMap(pr).map(c=>Rl(c.polygon,c.height,c.baseHeight)),a=o?[...o]:[...s.chunks.keys()];for(const c of a){const l=s.chunks.get(c);l&&r.push(...l.elevatedShadowPolygons)}return Jv(r)}return j1(t,n,o)}function vW(e,t,n){const i=Gv(e,B8,k8),o=lp(e),s=WO(t,i,n,o);return e.terrainCells.length>0&&s.push(...qO(t,ir(e),n,o)),s}async function yW(e,t,n={}){e.clear();const i={sliceStart:performance.now()},o=new Map,s=n.preview?.signal,r=async()=>{await vi(i,6),s?.throwIfAborted()},a=n.preview?await p6(t,n.chunkKeysFilter,n.preview.cache,r):d6(t,n.chunkKeysFilter);await vi(i),s?.throwIfAborted(),P8(e,a.terrainVertices,t.spec.chunksX,o),await vi(i),s?.throwIfAborted();const c=F8(t);gW(e,a,o,c,n),await vi(i),s?.throwIfAborted();const l=_W(t,n,c),u=xW(t,n,c),h=MW(e,a,c,!!n.preview,n.chunkKeysFilter,n.preview?.cache.roadCache);await vi(i);const f=n.preview&&t.terrainCells.length>0&&(n.streetDressing||n.nightLights)?kv(a.proceduralEnv.buildings,ir(t),c):void 0,d=hW(t,n,c,l,f,u),p=await j8(e,a.proceduralEnv,c,h,o,i,d);aW(e,t,a.proceduralEnv.buildings,c,n,l,o,f),n.crowRoosts&&(e.userData.crowRoostCandidates=vW(t,a.proceduralEnv.buildings,c),t.terrainCells.length>0&&(e.userData.crowPerchAt=VO(c,ir(t)))),rW(e,t,c,o,n),n.skipWorldBorder||bW(e,t);const m=new Map;EW(e,o,n.chunkKeysFilter,n.enableStreamCache?m:void 0),n.includePickupMarkers&&iW(e,o,a.pickupMarkers,n.chunkKeysFilter),n.enableStreamCache&&(e.userData.v3StreamCache={surface:d?.surface,carriagewayMask:pu(t,d?.surface),terrainMaterial:VS(),groundAt:c,shadowField:h,assets:p,streetDressing:d?.streetDressing,tactile:d?.tactile,streetLights:l,busStops:u,standbyRoadObjects:m}),e.userData.v3ChunkEntries=Array.from(o.values())}function SW(e,t){if(!t)return;const n=`${e.cx},${e.cy}`,i=[];for(const o of[...e.group.children])o.userData.v3TerrainOrEnv!==!0&&(e.group.remove(o),i.push(o));i.length>0&&t.set(n,i)}function EW(e,t,n,i){if(n)for(const[o,s]of t)n.has(o)||(e.remove(s.group),JS(s,i),t.delete(o))}function JS(e,t){SW(e,t),e.group.traverse(n=>{const i=n;i.geometry&&typeof i.geometry.dispose=="function"&&i.geometry.dispose()})}const zd=3;async function wW(e,t,n,i,o,s){const[r,a]=i.split(","),c=Number(r),l=Number(a),u=qn(o,e,c,l);if(n.terrainCells.length>0){const d=TM(n,c,l,t.surface);XS(e,d,t.terrainMaterial,c,l,o)}await vi(s,zd);const h=Da(n,{chunkKeysFilter:new Set([i]),cachedSurface:t.surface,cachedCarriagewayMask:t.carriagewayMask,skipGlobalWaterAndWalls:!0});await vi(s,zd);const f=$S(h,t.streetDressing,t.tactile,t.streetLights,t.busStops).get(i);f&&KS(f,t.assets,u);for(const d of u.group.children)d.userData.v3TerrainOrEnv=!0;for(const d of t.standbyRoadObjects.get(i)??[])u.group.add(d);return t.standbyRoadObjects.delete(i),u}async function TW(e,t,n,i){const o=e.userData.v3ChunkEntries??[],s=new Set(o.map(l=>`${l.cx},${l.cy}`)),r=new Map,a={sliceStart:performance.now()},c=[];for(const l of i){if(s.has(l))continue;const u=await wW(e,t,n,l,r,a);o.push(u),c.push(u),await vi(a,zd)}return e.userData.v3ChunkEntries=o,c}async function i9(e,t,n,i={}){if(n.size===0)return[];const o=e.userData.v3StreamCache;if(o)return TW(e,o,t,n);const s=new Ei;await yW(s,t,{...i,chunkKeysFilter:n,skipWorldBorder:!0});const r=s.userData.v3ChunkEntries??[],a=e.userData.v3ChunkEntries??[],c=new Set(a.map(u=>`${u.cx},${u.cy}`)),l=[];for(const u of r){const h=`${u.cx},${u.cy}`;if(c.has(h)){JS(u);continue}e.add(u.group),a.push(u),l.push(u)}return e.userData.v3ChunkEntries=a,l}function AW(){if(typeof document>"u")return null;const e=document.createElement("canvas");e.width=64,e.height=64;const t=e.getContext("2d");if(!t)return null;t.clearRect(0,0,64,64),t.fillStyle="rgba(56, 189, 248, 0.18)",t.fillRect(0,0,64,64),t.strokeStyle="rgba(125, 211, 252, 0.78)",t.lineWidth=10;for(let i=-64;i<=128;i+=32)t.beginPath(),t.moveTo(i,0),t.lineTo(i+64,64),t.stroke();const n=new jl(e);return n.wrapS=Wn,n.wrapT=Wn,n}function bW(e,t){const n=lp(t);if(!n.hasBorder)return;const i=n.maxX-n.minX,o=n.maxY-n.minY,s=(n.minX+n.maxX)*.5,r=(n.minY+n.maxY)*.5,a=36,c=14,l=AW();l&&(l.repeat.set(Math.max(4,Math.round(Math.max(i,o)/8)),4),e.userData.worldBorderTexture=l);const u=new Je({color:3718648,map:l,transparent:!0,opacity:.48,side:Vt,depthWrite:!1}),h=[{w:i,x:s,y:n.minY,rotY:0},{w:i,x:s,y:n.maxY,rotY:0},{w:o,x:n.minX,y:r,rotY:Math.PI/2},{w:o,x:n.maxX,y:r,rotY:Math.PI/2}];for(const f of h){const d=new Ni(f.w,a),p=new Lt(d,u);p.position.set(f.x,c,f.y),p.name="worldBorderWall",p.rotation.y=f.rotY,p.userData.noOcclusion=!0,e.add(p)}}function kc(e,t,n){let i=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),i^=i>>>16,(i>>>0)/4294967296}function Gd(e){return e*e*(3-2*e)}function ix(e,t,n,i,o){const s=i/n,r=Math.floor(e/n),a=Math.floor(t/n),c=Gd(e/n-r),l=Gd(t/n-a),u=(r+1)%s,h=(a+1)%s,f=kc(r%s,a%s,o),d=kc(u,a%s,o),p=kc(r%s,h,o),m=kc(u,h,o);return(f+(d-f)*c)*(1-l)+(p+(m-p)*c)*l}const so=256,Gs=640,RW={x:2.4,y:-1.8},h0=.25,QS=.52,jS=.62,f0=.65,d0=.35,CW=48,ox=.5,sx=.35,PW=.9,IW=.63,LW=.38,DW=.62,NW=16,OW=8;let jh=null;function tE(){if(jh)return jh;const e=so,t=new Uint8Array(e*e*4);for(let n=0;n<e;n++)for(let i=0;i<e;i++){const o=(n*e+i)*4;t[o]=Math.round(ix(i,n,NW,so,11)*255),t[o+1]=Math.round(ix(i,n,OW,so,29)*255),t[o+3]=255}return jh=t,t}function Hc(e,t,n){const i=so,o=(t%i+i)%i,r=((n%i+i)%i*i+o)*4;return(e[r]*f0+e[r+1]*d0)/255}function UW(e,t){const n=tE(),i=e*so-.5,o=t*so-.5,s=Math.floor(i),r=Math.floor(o),a=i-s,c=o-r,l=Hc(n,s,r),u=Hc(n,s+1,r),h=Hc(n,s,r+1),f=Hc(n,s+1,r+1);return(l+(u-l)*a)*(1-c)+(h+(f-h)*a)*c}function FW(e,t,n){return Gd(Math.min(1,Math.max(0,(n-e)/(t-e))))}function Xl(e,t){return(RW[t]*e%Gs+Gs)%Gs}function BW(e,t,n){const i=UW((e-Xl(n,"x"))/Gs,(t-Xl(n,"y"))/Gs);return FW(QS,jS,i)}function o9(e,t,n,i){return i<=0?1:1-h0*i*BW(e,t,n)}function rx(e,t){return t==="x"?sx*Math.sin(e*PW):sx*Math.cos(e*IW)}let tf=null,ax=null;function kW(){if(tf)return tf;const e=new qo(tE(),so,so,qe);return e.wrapS=Wn,e.wrapT=Wn,e.magFilter=Ae,e.minFilter=Ae,e.generateMipmaps=!1,e.colorSpace=Mi,e.needsUpdate=!0,tf=e,e}function s9(){return ax??={uWlNoise:{value:kW()},uCloudOffset:{value:new wt},uCloudDepth:{value:h0},uDappleSway:{value:new wt}},ax}function r9(e,t,n){e.uCloudOffset.value.set(Xl(t,"x"),Xl(t,"y")),e.uCloudDepth.value=h0*n,e.uDappleSway.value.set(rx(t,"x"),rx(t,"y"))}function Rn(e){return Number.isInteger(e)?`${e}.0`:`${e}`}const Ws="#include <common>",Yl="#include <project_vertex>";function eE(e,t){const n=`varying vec2 ${t};
`,i=`${Yl}
vec4 ${t}World = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
${t}World = instanceMatrix * ${t}World;
#endif
${t} = (modelMatrix * ${t}World).xz;
`;return(e.includes(Ws)?e.replace(Ws,`${Ws}
${n}`):n+e).replace(Yl,i)}function nE(e,t){return e.includes(Ws)?e.replace(Ws,`${Ws}
${t}`):t+e}const HW=`uniform sampler2D uWlNoise;
uniform vec2 uCloudOffset;
uniform float uCloudDepth;
varying vec2 vCloudXZ;
`,zW=`#include <lights_fragment_end>
{
  vec4 cloudTex = texture2D(uWlNoise, (vCloudXZ - uCloudOffset) / ${Rn(Gs)});
  float cloudN = cloudTex.r * ${Rn(f0)} + cloudTex.g * ${Rn(d0)};
  reflectedLight.directDiffuse *= 1.0 - uCloudDepth * smoothstep(${Rn(QS)}, ${Rn(jS)}, cloudN);
}
`,GW=`uniform sampler2D uWlNoise;
uniform vec2 uDappleSway;
varying vec2 vDappleXZ;
`,WW=`{
  vec4 dappleTex = texture2D(uWlNoise, (vDappleXZ + uDappleSway) / ${Rn(CW)});
  float dappleN = dappleTex.r * ${Rn(f0)} + dappleTex.g * ${Rn(d0)};
  diffuseColor.a *= ${Rn(ox)} + ${Rn(1-ox)} * smoothstep(${Rn(LW)}, ${Rn(DW)}, dappleN);
}
#include <opaque_fragment>
`;function VW(e){const t=e;return!!(t.isMeshLambertMaterial||t.isMeshPhongMaterial||t.isMeshStandardMaterial)}function XW(e,t){VW(e)&&mo(e,"cloudShadowAttached","cloud-shadow",n=>{!n.fragmentShader.includes("#include <lights_fragment_end>")||!n.vertexShader.includes(Yl)||(Object.assign(n.uniforms,{uWlNoise:t.uWlNoise,uCloudOffset:t.uCloudOffset,uCloudDepth:t.uCloudDepth}),n.vertexShader=eE(n.vertexShader,"vCloudXZ"),n.fragmentShader=nE(n.fragmentShader,HW).replace("#include <lights_fragment_end>",zW))})}function YW(e,t){mo(e,"dappledLightAttached","dappled-light",n=>{!n.fragmentShader.includes("#include <opaque_fragment>")||!n.vertexShader.includes(Yl)||(Object.assign(n.uniforms,{uWlNoise:t.uWlNoise,uDappleSway:t.uDappleSway}),n.vertexShader=eE(n.vertexShader,"vDappleXZ"),n.fragmentShader=nE(n.fragmentShader,GW).replace("#include <opaque_fragment>",WW))})}function a9(e,t,n){n.cloudShadows&&e.traverse(i=>{const o=i;if(!o.isMesh)return;const s=Array.isArray(o.material)?o.material:[o.material];for(const r of s)XW(r,t)}),n.dappledLight&&YW(HS(),t)}class $W extends qx{constructor(){super();const t=new Ko;t.deleteAttribute("uv");const n=new Am({side:nn}),i=new Am,o=new HR(16777215,900,28,2);o.position.set(.418,16.199,.3),this.add(o);const s=new Lt(t,n);s.position.set(-.757,13.219,.717),s.scale.set(31.713,28.305,28.591),this.add(s);const r=new Lt(t,i);r.position.set(-10.906,2.009,1.846),r.rotation.set(0,-.195,0),r.scale.set(2.328,7.905,4.651),this.add(r);const a=new Lt(t,i);a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),this.add(a);const c=new Lt(t,i);c.position.set(6.167,.857,7.803),c.rotation.set(0,.561,0),c.scale.set(3.927,6.285,3.687),this.add(c);const l=new Lt(t,i);l.position.set(-2.017,.018,6.124),l.rotation.set(0,.333,0),l.scale.set(2.002,4.566,2.064),this.add(l);const u=new Lt(t,i);u.position.set(2.291,-.756,-2.621),u.rotation.set(0,-.286,0),u.scale.set(1.546,1.552,1.496),this.add(u);const h=new Lt(t,i);h.position.set(-2.193,-.369,-5.547),h.rotation.set(0,.516,0),h.scale.set(3.875,3.487,2.986),this.add(h);const f=new Lt(t,ws(50));f.position.set(-16.116,14.37,8.208),f.scale.set(.1,2.428,2.739),this.add(f);const d=new Lt(t,ws(50));d.position.set(-16.109,18.021,-8.207),d.scale.set(.1,2.425,2.751),this.add(d);const p=new Lt(t,ws(17));p.position.set(14.904,12.198,-1.832),p.scale.set(.15,4.265,6.331),this.add(p);const m=new Lt(t,ws(43));m.position.set(-.462,8.89,14.52),m.scale.set(4.38,5.441,.088),this.add(m);const g=new Lt(t,ws(20));g.position.set(3.235,11.486,-12.541),g.scale.set(2.5,2,.1),this.add(g);const _=new Lt(t,ws(100));_.position.set(0,20,0),_.scale.set(1,.1,1),this.add(_)}dispose(){const t=new Set;this.traverse(n=>{n.isMesh&&(t.add(n.geometry),t.add(n.material))});for(const n of t)n.dispose()}}function ws(e){const t=new Je;return t.color.setScalar(e),t}const iE={TERRAIN:{yOffset:0,renderOrder:1},DECAL:{yOffset:.04,renderOrder:2},SHADOW:{yOffset:.08,renderOrder:3},VEHICLE:{yOffset:.12,renderOrder:4},PED:{yOffset:.16,renderOrder:5},VFX:{yOffset:.25,renderOrder:8}},KW={noon:{mode:"noon",skyHex:8900331,fogHex:14477554,fogNear:110,fogFar:460,ambientHex:14870768,groundHex:6051924,ambientIntensity:.88,sunHex:16776693,sunIntensity:2.3,environmentIntensity:1,shadowTintRgb:[.76,.82,.94],enableHeadlights:!1,hazeNearRatio:.3,hazeFarRatio:4,aviationLightRadius:1,aviationLightIntensity:1},dusk:{mode:"dusk",skyHex:2500925,fogHex:3486276,fogNear:120,fogFar:480,ambientHex:9347268,groundHex:3681318,ambientIntensity:.46,sunHex:16747563,sunIntensity:1.75,environmentIntensity:.55,shadowTintRgb:[.46,.5,.72],enableHeadlights:!0,hazeNearRatio:.4,hazeFarRatio:6,aviationLightRadius:1,aviationLightIntensity:1},night:{mode:"night",skyHex:725536,fogHex:1449779,fogNear:130,fogFar:520,ambientHex:9675189,groundHex:2370100,ambientIntensity:.44,sunHex:8364236,sunIntensity:.44,environmentIntensity:.44,shadowTintRgb:[.42,.48,.62],enableHeadlights:!0,hazeNearRatio:.5,hazeFarRatio:8,aviationLightRadius:1,aviationLightIntensity:1}};function $l(e){return KW[e]}const qW=["fogNear","fogFar","ambientIntensity","sunIntensity","environmentIntensity","hazeNearRatio","hazeFarRatio","aviationLightRadius","aviationLightIntensity"],ZW=["skyHex","fogHex","ambientHex","groundHex","sunHex"];function JW(e,t,n,i){for(const s of qW)i[s]=e[s]+(t[s]-e[s])*n;for(const s of ZW)i[s]=up(e[s],t[s],n);for(let s=0;s<3;s++)i.shadowTintRgb[s]=e.shadowTintRgb[s]+(t.shadowTintRgb[s]-e.shadowTintRgb[s])*n;const o=n<.5?e:t;return i.mode=o.mode,i.enableHeadlights=o.enableHeadlights,i}function QW(e,t,n,i){if(!e||!e.isFog)return;const o=e;if(!i){o.near=t.fogNear,o.far=t.fogFar;return}const s=Math.max(1,n);o.near=s*t.hazeNearRatio,o.far=s*t.hazeFarRatio}const cx=1.1,c9=.35;function l9(e,t,n,i,o,s){return{x:e,y:s+iE.SHADOW.yOffset,z:t,rotationY:-n,scaleX:i*cx,scaleZ:o*cx}}function jW(e,t,n,i,o){let s=0;for(let r=1;r<=4;r++){const a=Math.round(t+i*r),c=Math.round(n+o*r);if(a<0||c<0||a>=e.width||c>=e.height)break;const l=c*e.width+a;if(e.tiles[l]!==Et.BUILDING)continue;const u=e.baseElevations?e.baseElevations[l]:0;if(e.heights[l]+u*.5>=r*1.5){const f=Math.max(1,4-r);s=Math.max(s,f)}}return s}function u9(e,t={x:1,y:1}){const n=new Uint8Array(e.width*e.height),i=Math.hypot(t.x,t.y)||1,o=-t.x/i,s=-t.y/i;for(let r=0;r<e.height;r++)for(let a=0;a<e.width;a++){const c=r*e.width+a;n[c]=e.tiles[c]===Et.BUILDING?0:jW(e,a,r,o,s)}return n}function h9(e,t,n,i=0,o=Be,s=yn){const r=Math.max(0,n-i),c=.28+s*r;return{x:e+o.x*c,y:t+o.y*c,groundY:i+iE.SHADOW.yOffset}}function f9(e,t,n,i,o){const s=Math.hypot(i-t,o-n);if(s<.1)return!1;const r=e.tileSize*.4,a=Math.ceil(s/r);for(let c=1;c<a;c++){const l=c/a,u=t+(i-t)*l,h=n+(o-n)*l,f=Math.floor(u/e.tileSize),d=Math.floor(h/e.tileSize);if(f<0||d<0||f>=e.width||d>=e.height||e.tiles[d*e.width+f]===Et.BUILDING)return!0}return!1}const tV=1.15,eV=100;function nV(e){e.toneMapping=Sx,e.toneMappingExposure=tV}function iV(e){try{const t=new Vf(e),n=new $W,i=t.fromScene(n,.04);return n.dispose(),t.dispose(),i}catch{return null}}function d9(e,t,n,i){const o=$l(n);nV(e),t.background=new Q(o.skyHex),t.fog=new ma(o.fogHex,o.fogNear,o.fogFar),t.environmentIntensity=o.environmentIntensity;const s=iV(e);s&&(t.environment=s.texture);const r=new BR(o.ambientHex,o.groundHex,o.ambientIntensity),a=new GR(o.sunHex,o.sunIntensity),c=ZO(eV);a.position.set(c.x,c.y,c.z),t.add(r,a);const l={hemi:r,sun:a,envRenderTarget:s,palette:o,updateHaze(u){QW(t.fog,l.palette,u,i)}};return l}const oV=["windowSpill","shopFront","ambient","exposure","fog"],sV=2,oE=Object.freeze({windowSpill:1,shopFront:1,ambient:1,exposure:1,fog:1});function p9(e){const t=typeof e=="object"&&e!==null?e:{},n={...oE};for(const i of oV){const o=t[i];typeof o=="number"&&Number.isFinite(o)&&(n[i]=Math.min(sV,Math.max(0,o)))}return n}const rV={noon:0,dusk:.4,night:1};function aV(e){return cu(e,rV)}const cV=10467046,lV=.35,uV=.5;function hV(e,t,n,i,o){const s=n*i;return o.intensity=t+lV*s,o.hex=s>0?up(e,cV,Math.min(1,uV*s)):e,o}const fV=.35,dV=.25;function pV(e,t,n){const i=e*t;return n.exposure=1+fV*i,n.gamma=1/(1+dV*i),n}const mV=2899824,gV=.6;function _V(e,t,n){const i=t*n;return i>0?up(e,mV,Math.min(1,gV*i)):e}const xV=256,MV={noon:1,dusk:0,night:0},vV=100;function m9(){const e=$l("noon");return{blend:{a:"noon",b:"noon",t:0},palette:{...e,shadowTintRgb:[...e.shadowTintRgb]},sun:{...Uo},key:"",cloudStrength:1,nightStrength:0,markingBrightness:1,hours:null,dominant:"noon",tuning:{...oE},nightTuneWeight:0,tone:{exposure:1,gamma:1}}}function g9(e,t){t.hours=e,e===null?Object.assign(t.sun,Uo):Pk(e,t.sun);const n=XC(e??fM.noon,t.blend),i=`${n.a}>${n.b}:${Math.round(n.t*xV)}`;return i===t.key?!1:(t.key=i,JW($l(n.a),$l(n.b),n.t,t.palette),t.cloudStrength=cu(n,MV),t.nightStrength=SU(n),t.markingBrightness=wU(n),t.dominant=YC(n),t.nightTuneWeight=aV(n),!0)}function _9(e){return pV(e.tuning.exposure,e.nightTuneWeight,e.tone)}const zc={x:0,y:0,z:0},ef={hex:0,intensity:0};function yV(e,t){t&&(Ik(e.sun,vV,zc),t.position.set(zc.x,zc.y,zc.z))}function x9(e,t){const n=e.palette,i=e.nightTuneWeight;if(t.scene){t.scene.background instanceof Q?t.scene.background.setHex(n.skyHex):t.scene.background=new Q(n.skyHex),t.scene.environmentIntensity=n.environmentIntensity;const o=_V(n.fogHex,e.tuning.fog,i);t.scene.fog instanceof ma?t.scene.fog.color.setHex(o):t.scene.fog=new ma(o,n.fogNear,n.fogFar)}t.hemi&&(hV(n.ambientHex,n.ambientIntensity,e.tuning.ambient,i,ef),t.hemi.color.setHex(ef.hex),t.hemi.groundColor.setHex(n.groundHex),t.hemi.intensity=ef.intensity),t.sun&&(t.sun.color.setHex(n.sunHex),t.sun.intensity=n.sunIntensity,yV(e,t.sun))}function M9(e,t){Vk(e.cloudStrength),O4(t.windowGlow?e.nightStrength:0),jk(e.nightStrength),r4(e.nightStrength),Zk(e.tuning.windowSpill,e.tuning.shopFront),YH(e.markingBrightness),w4(e.nightStrength),Dk(e.sun)}const lx={heightHaze:!0,footprintAo:!0,contactAo:!0,roadDetail:!0,roadMottle:!0,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!0,bloom:!1,cloudShadows:!0,dappledLight:!0,glassGlare:!0,parkTrees:!0,smokeShading:!0,vehicleSoot:!0,collisionDebris:!0,crows:!0,streetDressing:!0,crowdWave:!0,japaneseSignals:!0,windowGlow:!0,neonLights:!0,vehicleLightPools:!0,searchlight:!0,pigeons:!0,streetLights:!0},sE={low:{heightHaze:!0,footprintAo:!0,contactAo:!1,roadDetail:!0,roadMottle:!1,roadSparkle:!1,roadMarkings:!0,medianPlanting:!0,rooftopEquipment:!0,aviationLights:!0,postFx:!1,bloom:!1,cloudShadows:!0,dappledLight:!1,glassGlare:!0,parkTrees:!0,smokeShading:!1,vehicleSoot:!0,collisionDebris:!0,crows:!1,streetDressing:!1,crowdWave:!1,japaneseSignals:!0,windowGlow:!0,neonLights:!0,vehicleLightPools:!0,searchlight:!0,pigeons:!1,streetLights:!0},medium:lx,high:{...lx,roadSparkle:!0,bloom:!0}},SV=new Set(Object.keys(sE.medium));function rE(e){return e==="low"||e==="medium"||e==="high"}function v9(e,t={}){return{...sE[rE(e)?e:"medium"],...t}}function EV(e){const t=e.trim().toLowerCase();return t==="on"?!0:t==="off"?!1:null}function y9(e){const t=new URLSearchParams(e).get("gfx"),n={};if(!t)return n;for(const i of t.split(",")){const o=i.indexOf(":");if(o<0)continue;const s=i.slice(0,o).trim(),r=EV(i.slice(o+1));!SV.has(s)||r===null||(n[s]=r)}return n}function wV(e){return{detail:e.roadDetail||e.roadMottle||e.roadSparkle?{grain:e.roadDetail,mottle:e.roadMottle,sparkle:e.roadSparkle}:void 0,markings:e.roadMarkings,medianPlanting:e.medianPlanting}}function TV(e,t){return{equipment:e.rooftopEquipment,triangleBudget:J5[rE(t)?t:"medium"],parapets:t!=="low",aviationLights:e.aviationLights}}function S9(e){return{enabled:e.postFx,bloom:e.postFx&&e.bloom}}function E9(e){return{cloudShadows:e.cloudShadows,dappledLight:e.dappledLight}}function w9(e,t){return{footprintAo:e.footprintAo,roadSurface:wV(e),rooftop:TV(e,t),glassGlare:e.glassGlare,parkTrees:e.parkTrees,streetDressing:e.streetDressing,crowRoosts:e.crows||e.pigeons,japaneseSignals:e.japaneseSignals,nightLights:e.neonLights,streetLights:e.streetLights}}function T9(e){return{contactAo:e.contactAo,smokeShading:e.smokeShading,vehicleSoot:e.vehicleSoot,collisionDebris:e.collisionDebris}}const Kl=32,AV={noon:{saturation:1.05,greenBoost:.2,shadowTint:[.96,.985,1.022],highlightTint:[1.045,1.015,.96],contrast:.24},dusk:{saturation:1.12,greenBoost:.06,shadowTint:[.9,.94,1.1],highlightTint:[1.1,.98,.82],contrast:.13},night:{saturation:1.08,greenBoost:.04,shadowTint:[.95,.97,1.045],highlightTint:[1.02,1,.985],contrast:.07}};function il(e){return Math.min(1,Math.max(0,e))}function nf(e,t,n){const i=il((n-e)/(t-e));return i*i*(3-2*i)}function bV(e,t,n,i){const o=AV[e],s=.2126*t+.7152*n+.0722*i,r=il((n-Math.max(t,i))*4),a=o.saturation+o.greenBoost*r,c=1-nf(.05,.55,s),l=nf(.4,1,s),u=[0,0,0],h=[t,n,i];for(let f=0;f<3;f++){let d=s+(h[f]-s)*a;d*=1+(o.shadowTint[f]-1)*c,d*=1+(o.highlightTint[f]-1)*l,d=il(d),u[f]=il(d+(nf(0,1,d)-d)*o.contrast)}return u}function Wd(e,t=new Uint8Array(Kl**3*4)){const n=Kl,i=1/(n-1);for(let o=0;o<n;o++)for(let s=0;s<n;s++)for(let r=0;r<n;r++){const a=bV(e,r*i,o*i,s*i),c=(o*n*n+s*n+r)*4;t[c]=Math.round(a[0]*255),t[c+1]=Math.round(a[1]*255),t[c+2]=Math.round(a[2]*255),t[c+3]=255}return t}const ux=new Map;function hx(e){let t=ux.get(e);return t||(t=Wd(e),ux.set(e,t)),t}function RV(e,t,n,i){const o=hx(e),s=hx(t);if(n<=0||e===t)return i.set(o),i;if(n>=1)return i.set(s),i;for(let r=0;r<i.length;r++)i[r]=Math.round(o[r]+(s[r]-o[r])*n);return i}const CV=.45;function fx(e){const t=1-e/CV;return t<=0?0:t*t}const PV=.2,IV=.86,LV=.08,DV=.24,dx=4,aE=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,NV=`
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
`,OV=`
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
`,UV=`
uniform sampler2D tSrc;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
  c += (texture2D(tSrc, vUv + uStep * 1.3846).rgb + texture2D(tSrc, vUv - uStep * 1.3846).rgb) * 0.3162;
  c += (texture2D(tSrc, vUv + uStep * 3.2308).rgb + texture2D(tSrc, vUv - uStep * 3.2308).rgb) * 0.0702;
  gl_FragColor = vec4(c, 1.0);
}
`;function FV(e){return e.extensions.has("EXT_color_buffer_float")||e.extensions.has("EXT_color_buffer_half_float")}function A9(e,t,n){return!t.enabled||!FV(e)?null:new kV(e,{bloom:t.bloom},n)}function px(e,t){return new Xn({vertexShader:aE,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,toneMapped:!1})}const of=64;function Vd(e){return new ao(1,1,{type:lr,depthBuffer:e,stencilBuffer:e,minFilter:Ae,magFilter:Ae,generateMipmaps:!1})}function BV(){const e=Vd(!0);return e.texture.colorSpace=ze,e.isXRRenderTarget=!0,e}class kV{constructor(t,n,i){this.renderer=t;const o=Kl;Wd(i,this.lutData),this.lutTexture=new qo(this.lutData,o*o,o,qe,li),this.lutTexture.minFilter=Ae,this.lutTexture.magFilter=Ae,this.lutTexture.generateMipmaps=!1,this.lutTexture.needsUpdate=!0,this.bloomA=n.bloom?Vd(!1):null,this.bloomB=n.bloom?Vd(!1):null;const s={FXAA:""};n.bloom&&(s.BLOOM=""),this.uber=new Xn({vertexShader:aE,fragmentShader:NV,defines:s,uniforms:{tScene:{value:this.sceneTarget.texture},tLut:{value:this.lutTexture},tBloom:{value:this.bloomA?.texture??null},uTexel:{value:new wt(1,1)},uAspect:{value:1},uShock:{value:new he(.5,.5,0,0)},uVignette:{value:PV},uLutSize:{value:o},uBloomStrength:{value:DV},uNightTone:{value:new wt(1,1)}},depthTest:!1,depthWrite:!1,toneMapped:!1}),this.brightMat=n.bloom?px(OV,{tSrc:{value:this.sceneTarget.texture},uSrcTexel:{value:new wt(1,1)},uThreshold:{value:IV},uKnee:{value:LV}}):null,this.blurMat=n.bloom?px(UV,{tSrc:{value:null},uStep:{value:new wt(1,0)}}):null;const r=new ce;r.setAttribute("position",new Kt([-1,-1,0,3,-1,0,-1,3,0],3)),this.quad=new Lt(r,this.uber),this.quad.frustumCulled=!1,this.quadScene.add(this.quad),this.setSize()}sceneTarget=BV();bloomA;bloomB;quadScene=new qx;quadCamera=new sp(-1,1,1,-1,0,1);quad;uber;brightMat;blurMat;lutData=new Uint8Array(Kl**3*4);lutTexture;bufSize=new wt;shockWorld=new N;shockProj=new N;shockStrength=0;lutKey="";shockElapsed=0;getSceneTarget(){return this.sceneTarget}getUberMaterial(){return this.uber}getBloomTargetSize(){return{width:this.bloomA?.width??0,height:this.bloomA?.height??0}}setSize(){const{x:t,y:n}=this.renderer.getDrawingBufferSize(this.bufSize),i=Math.max(1,Math.floor(t)),o=Math.max(1,Math.floor(n));if(this.sceneTarget.setSize(i,o),this.uber.uniforms.uTexel.value.set(1/i,1/o),this.uber.uniforms.uAspect.value=i/o,this.bloomA&&this.bloomB&&this.brightMat){const s=Math.max(1,Math.floor(i/dx)),r=Math.max(1,Math.floor(o/dx));this.bloomA.setSize(s,r),this.bloomB.setSize(s,r),this.brightMat.uniforms.uSrcTexel.value.set(1/i,1/o)}}setTimeOfDay(t){Wd(t,this.lutData),this.lutTexture.needsUpdate=!0,this.lutKey=""}setDayBlend(t){const n=Math.round(Math.min(1,Math.max(0,t.t))*of);let i=`${t.a}>${t.b}:${n}`;n===0?i=t.a:n===of&&(i=t.b),i!==this.lutKey&&(this.lutKey=i,RV(t.a,t.b,n/of,this.lutData),this.lutTexture.needsUpdate=!0)}setNightTone(t,n){this.uber.uniforms.uNightTone.value.set(t,n)}triggerShock(t,n,i,o){o<=0||o<this.shockStrength*fx(this.shockElapsed)||(this.shockStrength=o,this.shockElapsed=0,this.shockWorld.set(t,i,n))}update(t,n){const i=this.uber.uniforms.uShock.value;if(this.shockStrength<=0){i.z=0;return}this.shockElapsed+=t;const o=this.shockStrength*fx(this.shockElapsed);if(o<=0){this.shockStrength=0,i.z=0;return}this.shockProj.copy(this.shockWorld).project(n),i.set(this.shockProj.x*.5+.5,this.shockProj.y*.5+.5,o,this.shockElapsed)}render(t,n){const i=this.renderer;i.setRenderTarget(this.sceneTarget),i.render(t,n),this.renderBloom(),i.setRenderTarget(null),this.quad.material=this.uber,i.render(this.quadScene,this.quadCamera)}renderBloom(){if(!this.bloomA||!this.bloomB||!this.brightMat||!this.blurMat)return;const t=this.renderer,n=this.blurMat.uniforms.uStep.value;this.quad.material=this.brightMat,t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera),this.quad.material=this.blurMat,this.blurMat.uniforms.tSrc.value=this.bloomA.texture,n.set(1/this.bloomA.width,0),t.setRenderTarget(this.bloomB),t.render(this.quadScene,this.quadCamera),this.blurMat.uniforms.tSrc.value=this.bloomB.texture,n.set(0,1/this.bloomA.height),t.setRenderTarget(this.bloomA),t.render(this.quadScene,this.quadCamera)}warmUp(t){const n=this.renderer;if(n.setRenderTarget(this.sceneTarget),t(),this.bloomA&&this.brightMat&&this.blurMat){n.setRenderTarget(this.bloomA);for(const i of[this.brightMat,this.blurMat])this.quad.material=i,n.compile(this.quadScene,this.quadCamera)}n.setRenderTarget(null),this.quad.material=this.uber,n.compile(this.quadScene,this.quadCamera)}dispose(){this.sceneTarget.dispose(),this.bloomA?.dispose(),this.bloomB?.dispose(),this.uber.dispose(),this.brightMat?.dispose(),this.blurMat?.dispose(),this.lutTexture.dispose(),this.quad.geometry.dispose()}}const mx=15*Math.PI/180,Xd=48,gx=400,HV=1.5,zV=1.7;function cE(e,t,n,i,o=0){const s={x:t,y:o,z:n};return e==="classic"?{position:{x:t,y:o+i,z:n+HV},lookAt:s}:{position:{x:t,y:o+i*Math.cos(mx),z:n+i*Math.sin(mx)},lookAt:s}}class GV{camera;mode;currentX=0;currentY=0;currentHeight=32;baseZoom=1;currentZ=null;shakeAmplitude=0;shakeTimer=0;shakeDuration=.35;shakePhase=0;constructor(t,n="aerial"){this.mode=n,this.camera=new ln(Xd,t,1,gx),this.camera.up.set(0,0,-1)}setMode(t){this.mode=t}setBaseZoom(t){this.baseZoom=t}getMode(){return this.mode}getHudZoomScale(){return Math.max(.4,this.currentHeight/32)}resize(t,n){this.camera.aspect=Math.max(.5,t/Math.max(1,n)),this.camera.updateProjectionMatrix()}restoreProjection(){this.camera.fov=Xd,this.camera.near=1,this.camera.far=gx,this.camera.up.set(0,0,-1),this.camera.updateProjectionMatrix()}snapTo(t,n){this.currentX=t,this.currentY=n}triggerShake(t,n){t<=.001||t>=this.shakeAmplitude*(this.shakeTimer/Math.max(.001,this.shakeDuration))&&(this.shakeAmplitude=t,this.shakeDuration=n,this.shakeTimer=n)}update(t,n,i,o,s,r,a=0,c=0,l=!1,u=0,h=0){const f=Math.hypot(i,o),d=h>.1||f>.5,{desiredX:p,desiredY:m,desiredHeight:g}=this.computeDesiredTarget(t,n,i,o,s,a,c,l,h),_=l&&d?5.5:8,x=l&&d?3.2:4,v=1-Math.exp(-_*r);this.currentX+=(p-this.currentX)*v,this.currentY+=(m-this.currentY)*v,this.currentHeight+=(g-this.currentHeight)*(1-Math.exp(-x*r)),this.currentZ=this.currentZ===null?u:this.currentZ+(u-this.currentZ)*v;const{shakeOffsetX:M,shakeOffsetY:b}=this.advanceShake(r),{position:w,lookAt:A}=cE(this.mode,this.currentX,this.currentY,this.currentHeight,this.currentZ);this.camera.position.set(w.x+M,w.y,w.z+b),this.camera.lookAt(A.x+M*.5,A.y,A.z+b*.5)}getHeight(){return this.currentHeight}getCenterX(){return this.currentX}getCenterY(){return this.currentY}computeDesiredTarget(t,n,i,o,s,r,a,c,l=0){const u=Math.hypot(i,o),h=l>.1||u>.5;if(c&&!h)return{desiredX:t,desiredY:n,desiredHeight:14};let f=s?.45:.15;c&&(f=.05);const d=s?36:20.8,p=d/(zV*this.baseZoom),m=64+Math.max(0,p-d),g=s?.9:.72,_=Math.max(0,l)*.45;return{desiredX:t+i*f+r,desiredY:n+o*f+a,desiredHeight:Math.min(m,p+u*g+_)}}advanceShake(t){if(this.shakeTimer<=0)return{shakeOffsetX:0,shakeOffsetY:0};this.shakeTimer=Math.max(0,this.shakeTimer-t),this.shakePhase+=t*55;const n=this.shakeTimer/Math.max(.001,this.shakeDuration),i=this.shakeAmplitude*n;return{shakeOffsetX:Math.sin(this.shakePhase*1.7)*i,shakeOffsetY:Math.cos(this.shakePhase*2.3)*i}}}const lE=[{value:"classic",label:"標準（ゲーム本体・真上）"},{value:"aerial",label:"航空写真（ゲーム本体・斜め15°）"},{value:"free-classic",label:"自由俯瞰・標準角度（真上・ズーム可）"},{value:"free-aerial",label:"自由俯瞰・航空写真角度（斜め15°・ズーム可）"},{value:"free",label:"自由俯瞰・従来（斜め約33°・ズーム可）"}],WV=[{value:"walk",label:"徒歩"},{value:"vehicle",label:"乗車"},{value:"vmax",label:"乗車・最高速"}],VV=48;function b9(e){return WV.some(t=>t.value===e)?e:"walk"}const _x=.65,xx=75*Math.PI/180,Mx=45,XV=3e3,YV=160,$V=40,KV=800,qV=240,ZV=30,JV=400,QV=10;function R9(e){return lE.some(t=>t.value===e)?e:"free"}function Ao(e){return e==="classic"||e==="aerial"}function vx(e){return e==="free-classic"?"classic":e==="free-aerial"?"aerial":null}class C9{mode;gameCtrl;freeCamera;centerX=0;centerY=0;freeHeight;freeYawRad=0;freeTiltRad=Math.atan(_x);minFreeHeight;maxFreeHeight;pose;vehicleTopSpeed;constructor(t,n="free",i={}){this.mode=n,this.freeHeight=i.freeHeight??YV,this.minFreeHeight=i.minFreeHeight??$V,this.maxFreeHeight=i.maxFreeHeight??KV,this.pose=i.pose??"walk",this.vehicleTopSpeed=i.vehicleTopSpeed??VV,this.gameCtrl=new GV(t,Ao(n)?n:"aerial"),this.freeCamera=new ln(Mx,t,1,XV),this.freeCamera.up.set(0,0,-1),this.applyFreeFov()}getPose(){return this.pose}getMode(){return this.mode}setMode(t){this.mode=t,Ao(t)?(this.gameCtrl.setMode(t),this.gameCtrl.snapTo(this.centerX,this.centerY)):this.applyFreeFov()}getCamera(){return Ao(this.mode)?this.gameCtrl.camera:this.freeCamera}getCenter(){return{x:this.centerX,y:this.centerY}}setCenter(t,n){this.centerX=t,this.centerY=n}focusOn(t,n){this.setCenter(t,n),this.gameCtrl.snapTo(t,n)}getHeight(){return Ao(this.mode)?this.gameCtrl.getHeight():this.freeHeight}orbitFree(t,n){this.mode==="free"&&(this.freeYawRad+=t,this.freeTiltRad=Math.max(0,Math.min(xx,this.freeTiltRad+n)))}resetFreeOrbit(){this.freeYawRad=0,this.freeTiltRad=Math.atan(_x)}setFreeOrbit(t,n){this.freeYawRad=t,this.freeTiltRad=Math.max(0,Math.min(xx,n))}getFreeOrbit(){return{yawRad:this.freeYawRad,tiltRad:this.freeTiltRad}}setFreeHeight(t){Number.isFinite(t)&&(this.freeHeight=Math.max(this.minFreeHeight,Math.min(this.maxFreeHeight,t)))}getDragScale(){return this.getHeight()/JV}getDragDeltaWorld(t,n){const i=this.getDragScale(),o=this.mode==="free"?this.freeYawRad:0,s=Math.cos(o),r=Math.sin(o);return{dx:(-t*s-n*r)*i,dy:(t*r-n*s)*i}}zoom(t){if(Ao(this.mode)||t===0)return;const n=this.freeHeight*(t>0?1.12:.89);this.freeHeight=Math.max(this.minFreeHeight,Math.min(this.maxFreeHeight,n))}resize(t,n){this.gameCtrl.resize(t,n),this.freeCamera.aspect=this.gameCtrl.camera.aspect,this.freeCamera.updateProjectionMatrix()}update(t,n,i){const o=Ao(this.mode)?ZV:qV,s=n*o,r=i*o;if(this.centerX+=s*t,this.centerY+=r*t,Ao(this.mode)){const f=s===0&&r===0&&this.pose==="vmax";this.gameCtrl.update(this.centerX,this.centerY,s,f?-this.vehicleTopSpeed:r,this.pose!=="walk",t);return}const a=vx(this.mode);if(a){const{position:f,lookAt:d}=cE(a,this.centerX,this.centerY,this.freeHeight);this.freeCamera.up.set(0,0,-1),this.freeCamera.position.set(f.x,f.y,f.z),this.freeCamera.lookAt(d.x,d.y,d.z);return}const c=this.freeHeight*Math.cos(this.freeTiltRad),l=this.freeHeight*Math.sin(this.freeTiltRad),u=Math.sin(this.freeYawRad),h=Math.cos(this.freeYawRad);this.freeCamera.up.set(-u,0,-h),this.freeCamera.position.set(this.centerX+u*l,c,this.centerY+h*l),this.freeCamera.lookAt(this.centerX,0,this.centerY)}settle(){this.update(QV,0,0)}applyFreeFov(){this.freeCamera.fov=vx(this.mode)?Xd:Mx,this.freeCamera.updateProjectionMatrix()}}function P9(e,t,n,i={}){const o=document.createElement("label");o.style.cssText=`position:${i.position??"fixed"};top:12px;right:12px;z-index:21;background:rgba(15,23,42,0.88);color:#f8fafc;padding:8px 12px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;display:flex;gap:8px;align-items:center;`,o.textContent="カメラモード";const s=document.createElement("select");s.id=i.id??"preview-camera-mode";for(const r of lE){const a=document.createElement("option");a.value=r.value,a.textContent=r.label,s.appendChild(a)}return s.value=t.getMode(),s.addEventListener("change",()=>{const r=s.value;t.setMode(r),n?.(r),s.blur()}),o.appendChild(s),e.appendChild(o),s}export{KR as $,TM as A,fp as B,fe as C,un as D,d7 as E,K7 as F,Ei as G,q7 as H,Ri as I,Q as J,v9 as K,y9 as L,t7 as M,d9 as N,A9 as O,Xe as P,m9 as Q,s7 as R,qx as S,Te as T,w9 as U,wt as V,e7 as W,a9 as X,s9 as Y,P9 as Z,i6 as _,de as a,Am as a$,g9 as a0,x9 as a1,M9 as a2,r9 as a3,p7 as a4,E9 as a5,S9 as a6,n9 as a7,j7 as a8,Q7 as a9,v7 as aA,y7 as aB,rl as aC,jV as aD,f9 as aE,kc as aF,ix as aG,ZO as aH,qo as aI,qe as aJ,Wn as aK,Ae as aL,Ns as aM,iE as aN,Xn as aO,o7 as aP,ce as aQ,Dt as aR,HR as aS,LR as aT,i7 as aU,tu as aV,rf as aW,SE as aX,Co as aY,gE as aZ,Jx as a_,e9 as aa,N as ab,G7 as ac,JS as ad,Ua as ae,RS as af,i9 as ag,GV as ah,Ni as ai,Je as aj,Vs as ak,$y as al,P7 as am,eu as an,I7 as ao,Vt as ap,L7 as aq,D7 as ar,Ee as as,E7 as at,w7 as au,T7 as av,A7 as aw,x7 as ax,M7 as ay,S7 as az,KM as b,Xo as b$,Et as b0,on as b1,Lo as b2,O7 as b3,sa as b4,be as b5,h9 as b6,jx as b7,Ko as b8,Qx as b9,oy as bA,ir as bB,fU as bC,F7 as bD,C7 as bE,b7 as bF,R7 as bG,n7 as bH,PR as bI,jU as bJ,tF as bK,eF as bL,he as bM,$l as bN,m8 as bO,c9 as bP,h8 as bQ,g7 as bR,l9 as bS,DR as bT,u9 as bU,Kt as bV,yn as bW,Be as bX,lu as bY,zB as bZ,$t as b_,Lk as ba,ne as bb,We as bc,ze as bd,jl as be,PM as bf,au as bg,hn as bh,h3 as bi,ii as bj,nM as bk,JR as bl,VF as bm,Qp as bn,jp as bo,t0 as bp,Jp as bq,Qc as br,nu as bs,Tg as bt,lp as bu,_7 as bv,xL as bw,mS as bx,e0 as by,Qr as bz,ei as c,oO as c0,ny as c1,bo as c2,XG as c3,k7 as c4,H7 as c5,YG as c6,N7 as c7,W7 as c8,x6 as c9,oV as ca,sV as cb,p9 as cc,GC as cd,oE as ce,Ki as cf,B7 as cg,r7 as ch,o9 as ci,c7 as cj,Dk as ck,yV as cl,_9 as cm,t9 as cn,a7 as co,nV as cp,T9 as cq,Z7 as cr,z1 as cs,QW as ct,BR as cu,GR as cv,Y7 as cw,$7 as cx,b9 as cy,WV as cz,m7 as d,iO as e,l7 as f,Qe as g,h7 as h,BP as i,pp as j,VR as k,z7 as l,J7 as m,er as n,Fd as o,V7 as p,X7 as q,f7 as r,u7 as s,C9 as t,H8 as u,yW as v,U7 as w,Lt as x,lE as y,R9 as z};
