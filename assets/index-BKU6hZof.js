(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const r of i)if(r.type==="childList")for(const o of r.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&n(o)}).observe(document,{childList:!0,subtree:!0});function t(i){const r={};return i.integrity&&(r.integrity=i.integrity),i.referrerPolicy&&(r.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?r.credentials="include":i.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(i){if(i.ep)return;i.ep=!0;const r=t(i);fetch(i.href,r)}})();/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const Uo="170",au=0,al=1,ou=2,rh=1,lu=2,yn=3,Vn=0,Ft=1,Nt=2,Bn=0,ni=1,Fi=2,ol=3,ll=4,cu=5,Qn=100,hu=101,uu=102,du=103,fu=104,pu=200,mu=201,gu=202,xu=203,Ia=204,Da=205,_u=206,vu=207,yu=208,Mu=209,Su=210,wu=211,Eu=212,bu=213,Tu=214,La=0,Ua=1,Na=2,ki=3,Fa=4,ka=5,ar=6,Oa=7,No=0,Au=1,Cu=2,zn=0,Ru=1,Pu=2,Iu=3,Du=4,Lu=5,Uu=6,Nu=7,ah=300,Oi=301,Bi=302,Ba=303,za=304,fr=306,zi=1e3,On=1001,Ha=1002,ct=1003,Fu=1004,ws=1005,Yt=1006,Mr=1007,ti=1008,wn=1009,oh=1010,lh=1011,gs=1012,Fo=1013,si=1014,cn=1015,_s=1016,ko=1017,Oo=1018,Hi=1020,ch=35902,hh=1021,uh=1022,$t=1023,dh=1024,fh=1025,Li=1026,Vi=1027,Bo=1028,zo=1029,ph=1030,Ho=1031,Vo=1033,er=33776,tr=33777,nr=33778,ir=33779,Va=35840,Ga=35841,Wa=35842,Xa=35843,qa=36196,Ya=37492,$a=37496,Ka=37808,ja=37809,Za=37810,Ja=37811,Qa=37812,eo=37813,to=37814,no=37815,io=37816,so=37817,ro=37818,ao=37819,oo=37820,lo=37821,sr=36492,co=36494,ho=36495,mh=36283,uo=36284,fo=36285,po=36286,ku=3200,Ou=3201,gh=0,Bu=1,kn="",Dt="srgb",Wi="srgb-linear",pr="linear",Qe="srgb",ui=7680,cl=519,zu=512,Hu=513,Vu=514,xh=515,Gu=516,Wu=517,Xu=518,qu=519,mo=35044,hs=35048,hl="300 es",Mn=2e3,or=2001;class Xi{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){if(this._listeners===void 0)return!1;const n=this._listeners;return n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){if(this._listeners===void 0)return;const i=this._listeners[e];if(i!==void 0){const r=i.indexOf(t);r!==-1&&i.splice(r,1)}}dispatchEvent(e){if(this._listeners===void 0)return;const n=this._listeners[e.type];if(n!==void 0){e.target=this;const i=n.slice(0);for(let r=0,o=i.length;r<o;r++)i[r].call(this,e);e.target=null}}}const bt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Sr=Math.PI/180,go=180/Math.PI;function Hn(){const s=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(bt[s&255]+bt[s>>8&255]+bt[s>>16&255]+bt[s>>24&255]+"-"+bt[e&255]+bt[e>>8&255]+"-"+bt[e>>16&15|64]+bt[e>>24&255]+"-"+bt[t&63|128]+bt[t>>8&255]+"-"+bt[t>>16&255]+bt[t>>24&255]+bt[n&255]+bt[n>>8&255]+bt[n>>16&255]+bt[n>>24&255]).toLowerCase()}function Lt(s,e,t){return Math.max(e,Math.min(t,s))}function Yu(s,e){return(s%e+e)%e}function wr(s,e,t){return(1-t)*s+t*e}function on(s,e){switch(e.constructor){case Float32Array:return s;case Uint32Array:return s/4294967295;case Uint16Array:return s/65535;case Uint8Array:return s/255;case Int32Array:return Math.max(s/2147483647,-1);case Int16Array:return Math.max(s/32767,-1);case Int8Array:return Math.max(s/127,-1);default:throw new Error("Invalid component type.")}}function et(s,e){switch(e.constructor){case Float32Array:return s;case Uint32Array:return Math.round(s*4294967295);case Uint16Array:return Math.round(s*65535);case Uint8Array:return Math.round(s*255);case Int32Array:return Math.round(s*2147483647);case Int16Array:return Math.round(s*32767);case Int8Array:return Math.round(s*127);default:throw new Error("Invalid component type.")}}class Le{constructor(e=0,t=0){Le.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6],this.y=i[1]*t+i[4]*n+i[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Lt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),i=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*i+e.x,this.y=r*i+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Fe{constructor(e,t,n,i,r,o,a,l,c){Fe.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,o,a,l,c)}set(e,t,n,i,r,o,a,l,c){const h=this.elements;return h[0]=e,h[1]=i,h[2]=a,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],u=n[7],d=n[2],p=n[5],g=n[8],x=i[0],m=i[3],f=i[6],S=i[1],M=i[4],_=i[7],R=i[2],b=i[5],T=i[8];return r[0]=o*x+a*S+l*R,r[3]=o*m+a*M+l*b,r[6]=o*f+a*_+l*T,r[1]=c*x+h*S+u*R,r[4]=c*m+h*M+u*b,r[7]=c*f+h*_+u*T,r[2]=d*x+p*S+g*R,r[5]=d*m+p*M+g*b,r[8]=d*f+p*_+g*T,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8];return t*o*h-t*a*c-n*r*h+n*a*l+i*r*c-i*o*l}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=h*o-a*c,d=a*l-h*r,p=c*r-o*l,g=t*u+n*d+i*p;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);const x=1/g;return e[0]=u*x,e[1]=(i*c-h*n)*x,e[2]=(a*n-i*o)*x,e[3]=d*x,e[4]=(h*t-i*l)*x,e[5]=(i*r-a*t)*x,e[6]=p*x,e[7]=(n*l-c*t)*x,e[8]=(o*t-n*r)*x,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,i,r,o,a){const l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-i*c,i*l,-i*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return this.premultiply(Er.makeScale(e,t)),this}rotate(e){return this.premultiply(Er.makeRotation(-e)),this}translate(e,t){return this.premultiply(Er.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<9;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}}const Er=new Fe;function _h(s){for(let e=s.length-1;e>=0;--e)if(s[e]>=65535)return!0;return!1}function lr(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function $u(){const s=lr("canvas");return s.style.display="block",s}const ul={};function us(s){s in ul||(ul[s]=!0,console.warn(s))}function Ku(s,e,t){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(e,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}function ju(s){const e=s.elements;e[2]=.5*e[2]+.5*e[3],e[6]=.5*e[6]+.5*e[7],e[10]=.5*e[10]+.5*e[11],e[14]=.5*e[14]+.5*e[15]}function Zu(s){const e=s.elements;e[11]===-1?(e[10]=-e[10]-1,e[14]=-e[14]):(e[10]=-e[10],e[14]=-e[14]+1)}const Ye={enabled:!0,workingColorSpace:Wi,spaces:{},convert:function(s,e,t){return this.enabled===!1||e===t||!e||!t||(this.spaces[e].transfer===Qe&&(s.r=Sn(s.r),s.g=Sn(s.g),s.b=Sn(s.b)),this.spaces[e].primaries!==this.spaces[t].primaries&&(s.applyMatrix3(this.spaces[e].toXYZ),s.applyMatrix3(this.spaces[t].fromXYZ)),this.spaces[t].transfer===Qe&&(s.r=Ui(s.r),s.g=Ui(s.g),s.b=Ui(s.b))),s},fromWorkingColorSpace:function(s,e){return this.convert(s,this.workingColorSpace,e)},toWorkingColorSpace:function(s,e){return this.convert(s,e,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===kn?pr:this.spaces[s].transfer},getLuminanceCoefficients:function(s,e=this.workingColorSpace){return s.fromArray(this.spaces[e].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,e,t){return s.copy(this.spaces[e].toXYZ).multiply(this.spaces[t].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}};function Sn(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Ui(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}const dl=[.64,.33,.3,.6,.15,.06],fl=[.2126,.7152,.0722],pl=[.3127,.329],ml=new Fe().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),gl=new Fe().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Ye.define({[Wi]:{primaries:dl,whitePoint:pl,transfer:pr,toXYZ:ml,fromXYZ:gl,luminanceCoefficients:fl,workingColorSpaceConfig:{unpackColorSpace:Dt},outputColorSpaceConfig:{drawingBufferColorSpace:Dt}},[Dt]:{primaries:dl,whitePoint:pl,transfer:Qe,toXYZ:ml,fromXYZ:gl,luminanceCoefficients:fl,outputColorSpaceConfig:{drawingBufferColorSpace:Dt}}});let di;class Ju{static getDataURL(e){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let t;if(e instanceof HTMLCanvasElement)t=e;else{di===void 0&&(di=lr("canvas")),di.width=e.width,di.height=e.height;const n=di.getContext("2d");e instanceof ImageData?n.putImageData(e,0,0):n.drawImage(e,0,0,e.width,e.height),t=di}return t.width>2048||t.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",e),t.toDataURL("image/jpeg",.6)):t.toDataURL("image/png")}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=lr("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const i=n.getImageData(0,0,e.width,e.height),r=i.data;for(let o=0;o<r.length;o++)r[o]=Sn(r[o]/255)*255;return n.putImageData(i,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(Sn(t[n]/255)*255):t[n]=Sn(t[n]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let Qu=0;class vh{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Qu++}),this.uuid=Hn(),this.data=e,this.dataReady=!0,this.version=0}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let o=0,a=i.length;o<a;o++)i[o].isDataTexture?r.push(br(i[o].image)):r.push(br(i[o]))}else r=br(i);n.url=r}return t||(e.images[this.uuid]=n),n}}function br(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Ju.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let ed=0;class wt extends Xi{constructor(e=wt.DEFAULT_IMAGE,t=wt.DEFAULT_MAPPING,n=On,i=On,r=Yt,o=ti,a=$t,l=wn,c=wt.DEFAULT_ANISOTROPY,h=kn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:ed++}),this.uuid=Hn(),this.name="",this.source=new vh(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Le(0,0),this.repeat=new Le(1,1),this.center=new Le(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Fe,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==ah)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case zi:e.x=e.x-Math.floor(e.x);break;case On:e.x=e.x<0?0:1;break;case Ha:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case zi:e.y=e.y-Math.floor(e.y);break;case On:e.y=e.y<0?0:1;break;case Ha:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}wt.DEFAULT_IMAGE=null;wt.DEFAULT_MAPPING=ah;wt.DEFAULT_ANISOTROPY=1;class ut{constructor(e=0,t=0,n=0,i=1){ut.prototype.isVector4=!0,this.x=e,this.y=t,this.z=n,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,i){return this.x=e,this.y=t,this.z=n,this.w=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*i+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*i+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*i+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*i+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,i,r;const l=e.elements,c=l[0],h=l[4],u=l[8],d=l[1],p=l[5],g=l[9],x=l[2],m=l[6],f=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-x)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+x)<.1&&Math.abs(g+m)<.1&&Math.abs(c+p+f-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const M=(c+1)/2,_=(p+1)/2,R=(f+1)/2,b=(h+d)/4,T=(u+x)/4,C=(g+m)/4;return M>_&&M>R?M<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(M),i=b/n,r=T/n):_>R?_<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(_),n=b/i,r=C/i):R<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(R),n=T/r,i=C/r),this.set(n,i,r,t),this}let S=Math.sqrt((m-g)*(m-g)+(u-x)*(u-x)+(d-h)*(d-h));return Math.abs(S)<.001&&(S=1),this.x=(m-g)/S,this.y=(u-x)/S,this.z=(d-h)/S,this.w=Math.acos((c+p+f-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this.w=Math.max(e.w,Math.min(t.w,this.w)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this.w=Math.max(e,Math.min(t,this.w)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class td extends Xi{constructor(e=1,t=1,n={}){super(),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=1,this.scissor=new ut(0,0,e,t),this.scissorTest=!1,this.viewport=new ut(0,0,e,t);const i={width:e,height:t,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Yt,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);const r=new wt(i,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);r.flipY=!1,r.generateMipmaps=n.generateMipmaps,r.internalFormat=n.internalFormat,this.textures=[];const o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let i=0,r=this.textures.length;i<r;i++)this.textures[i].image.width=e,this.textures[i].image.height=t,this.textures[i].image.depth=n;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let n=0,i=e.textures.length;n<i;n++)this.textures[n]=e.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0;const t=Object.assign({},e.texture.image);return this.texture.source=new vh(t),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class ri extends td{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class yh extends wt{constructor(e=null,t=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=ct,this.minFilter=ct,this.wrapR=On,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class nd extends wt{constructor(e=null,t=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=ct,this.minFilter=ct,this.wrapR=On,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class vs{constructor(e=0,t=0,n=0,i=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=i}static slerpFlat(e,t,n,i,r,o,a){let l=n[i+0],c=n[i+1],h=n[i+2],u=n[i+3];const d=r[o+0],p=r[o+1],g=r[o+2],x=r[o+3];if(a===0){e[t+0]=l,e[t+1]=c,e[t+2]=h,e[t+3]=u;return}if(a===1){e[t+0]=d,e[t+1]=p,e[t+2]=g,e[t+3]=x;return}if(u!==x||l!==d||c!==p||h!==g){let m=1-a;const f=l*d+c*p+h*g+u*x,S=f>=0?1:-1,M=1-f*f;if(M>Number.EPSILON){const R=Math.sqrt(M),b=Math.atan2(R,f*S);m=Math.sin(m*b)/R,a=Math.sin(a*b)/R}const _=a*S;if(l=l*m+d*_,c=c*m+p*_,h=h*m+g*_,u=u*m+x*_,m===1-a){const R=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=R,c*=R,h*=R,u*=R}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,i,r,o){const a=n[i],l=n[i+1],c=n[i+2],h=n[i+3],u=r[o],d=r[o+1],p=r[o+2],g=r[o+3];return e[t]=a*g+h*u+l*p-c*d,e[t+1]=l*g+h*d+c*u-a*p,e[t+2]=c*g+h*p+a*d-l*u,e[t+3]=h*g-a*u-l*d-c*p,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,i){return this._x=e,this._y=t,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,i=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(i/2),u=a(r/2),d=l(n/2),p=l(i/2),g=l(r/2);switch(o){case"XYZ":this._x=d*h*u+c*p*g,this._y=c*p*u-d*h*g,this._z=c*h*g+d*p*u,this._w=c*h*u-d*p*g;break;case"YXZ":this._x=d*h*u+c*p*g,this._y=c*p*u-d*h*g,this._z=c*h*g-d*p*u,this._w=c*h*u+d*p*g;break;case"ZXY":this._x=d*h*u-c*p*g,this._y=c*p*u+d*h*g,this._z=c*h*g+d*p*u,this._w=c*h*u-d*p*g;break;case"ZYX":this._x=d*h*u-c*p*g,this._y=c*p*u+d*h*g,this._z=c*h*g-d*p*u,this._w=c*h*u+d*p*g;break;case"YZX":this._x=d*h*u+c*p*g,this._y=c*p*u+d*h*g,this._z=c*h*g-d*p*u,this._w=c*h*u-d*p*g;break;case"XZY":this._x=d*h*u-c*p*g,this._y=c*p*u-d*h*g,this._z=c*h*g+d*p*u,this._w=c*h*u+d*p*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,i=Math.sin(n);return this._x=e.x*i,this._y=e.y*i,this._z=e.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],i=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],h=t[6],u=t[10],d=n+a+u;if(d>0){const p=.5/Math.sqrt(d+1);this._w=.25/p,this._x=(h-l)*p,this._y=(r-c)*p,this._z=(o-i)*p}else if(n>a&&n>u){const p=2*Math.sqrt(1+n-a-u);this._w=(h-l)/p,this._x=.25*p,this._y=(i+o)/p,this._z=(r+c)/p}else if(a>u){const p=2*Math.sqrt(1+a-n-u);this._w=(r-c)/p,this._x=(i+o)/p,this._y=.25*p,this._z=(l+h)/p}else{const p=2*Math.sqrt(1+u-n-a);this._w=(o-i)/p,this._x=(r+c)/p,this._y=(l+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<Number.EPSILON?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Lt(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const i=Math.min(1,t/n);return this.slerp(e,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,i=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+o*a+i*c-r*l,this._y=i*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-i*a,this._w=o*h-n*a-i*l-r*c,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);const n=this._x,i=this._y,r=this._z,o=this._w;let a=o*e._w+n*e._x+i*e._y+r*e._z;if(a<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,a=-a):this.copy(e),a>=1)return this._w=o,this._x=n,this._y=i,this._z=r,this;const l=1-a*a;if(l<=Number.EPSILON){const p=1-t;return this._w=p*o+t*this._w,this._x=p*n+t*this._x,this._y=p*i+t*this._y,this._z=p*r+t*this._z,this.normalize(),this}const c=Math.sqrt(l),h=Math.atan2(c,a),u=Math.sin((1-t)*h)/c,d=Math.sin(t*h)/c;return this._w=o*u+this._w*d,this._x=n*u+this._x*d,this._y=i*u+this._y*d,this._z=r*u+this._z*d,this._onChangeCallback(),this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(e),i*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class z{constructor(e=0,t=0,n=0){z.prototype.isVector3=!0,this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(xl.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(xl.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*i,this.y=r[1]*t+r[4]*n+r[7]*i,this.z=r[2]*t+r[5]*n+r[8]*i,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*i+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*i+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*i+r[14])*o,this}applyQuaternion(e){const t=this.x,n=this.y,i=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*i-a*n),h=2*(a*t-r*i),u=2*(r*n-o*t);return this.x=t+l*c+o*u-a*h,this.y=n+l*h+a*c-r*u,this.z=i+l*u+r*h-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*i,this.y=r[1]*t+r[5]*n+r[9]*i,this.z=r[2]*t+r[6]*n+r[10]*i,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(e,Math.min(t,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,i=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=i*l-r*a,this.y=r*o-n*l,this.z=n*a-i*o,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Tr.copy(this).projectOnVector(e),this.sub(Tr)}reflect(e){return this.sub(Tr.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Lt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,i=this.z-e.z;return t*t+n*n+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const i=Math.sin(t)*e;return this.x=i*Math.sin(n),this.y=Math.cos(t)*e,this.z=i*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),i=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=i,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Tr=new z,xl=new vs;class ai{constructor(e=new z(1/0,1/0,1/0),t=new z(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Zt.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Zt.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=Zt.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,Zt):Zt.fromBufferAttribute(r,o),Zt.applyMatrix4(e.matrixWorld),this.expandByPoint(Zt);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Es.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Es.copy(n.boundingBox)),Es.applyMatrix4(e.matrixWorld),this.union(Es)}const i=e.children;for(let r=0,o=i.length;r<o;r++)this.expandByObject(i[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Zt),Zt.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(ji),bs.subVectors(this.max,ji),fi.subVectors(e.a,ji),pi.subVectors(e.b,ji),mi.subVectors(e.c,ji),Cn.subVectors(pi,fi),Rn.subVectors(mi,pi),Xn.subVectors(fi,mi);let t=[0,-Cn.z,Cn.y,0,-Rn.z,Rn.y,0,-Xn.z,Xn.y,Cn.z,0,-Cn.x,Rn.z,0,-Rn.x,Xn.z,0,-Xn.x,-Cn.y,Cn.x,0,-Rn.y,Rn.x,0,-Xn.y,Xn.x,0];return!Ar(t,fi,pi,mi,bs)||(t=[1,0,0,0,1,0,0,0,1],!Ar(t,fi,pi,mi,bs))?!1:(Ts.crossVectors(Cn,Rn),t=[Ts.x,Ts.y,Ts.z],Ar(t,fi,pi,mi,bs))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Zt).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Zt).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(pn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),pn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),pn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),pn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),pn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),pn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),pn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),pn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(pn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}}const pn=[new z,new z,new z,new z,new z,new z,new z,new z],Zt=new z,Es=new ai,fi=new z,pi=new z,mi=new z,Cn=new z,Rn=new z,Xn=new z,ji=new z,bs=new z,Ts=new z,qn=new z;function Ar(s,e,t,n,i){for(let r=0,o=s.length-3;r<=o;r+=3){qn.fromArray(s,r);const a=i.x*Math.abs(qn.x)+i.y*Math.abs(qn.y)+i.z*Math.abs(qn.z),l=e.dot(qn),c=t.dot(qn),h=n.dot(qn);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}const id=new ai,Zi=new z,Cr=new z;class qi{constructor(e=new z,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):id.setFromPoints(e).getCenter(n);let i=0;for(let r=0,o=e.length;r<o;r++)i=Math.max(i,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(i),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Zi.subVectors(e,this.center);const t=Zi.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),i=(n-this.radius)*.5;this.center.addScaledVector(Zi,i/n),this.radius+=i}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Cr.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Zi.copy(e.center).add(Cr)),this.expandByPoint(Zi.copy(e.center).sub(Cr))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}}const mn=new z,Rr=new z,As=new z,Pn=new z,Pr=new z,Cs=new z,Ir=new z;class Mh{constructor(e=new z,t=new z(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,mn)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=mn.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(mn.copy(this.origin).addScaledVector(this.direction,t),mn.distanceToSquared(e))}distanceSqToSegment(e,t,n,i){Rr.copy(e).add(t).multiplyScalar(.5),As.copy(t).sub(e).normalize(),Pn.copy(this.origin).sub(Rr);const r=e.distanceTo(t)*.5,o=-this.direction.dot(As),a=Pn.dot(this.direction),l=-Pn.dot(As),c=Pn.lengthSq(),h=Math.abs(1-o*o);let u,d,p,g;if(h>0)if(u=o*l-a,d=o*a-l,g=r*h,u>=0)if(d>=-g)if(d<=g){const x=1/h;u*=x,d*=x,p=u*(u+o*d+2*a)+d*(o*u+d+2*l)+c}else d=r,u=Math.max(0,-(o*d+a)),p=-u*u+d*(d+2*l)+c;else d=-r,u=Math.max(0,-(o*d+a)),p=-u*u+d*(d+2*l)+c;else d<=-g?(u=Math.max(0,-(-o*r+a)),d=u>0?-r:Math.min(Math.max(-r,-l),r),p=-u*u+d*(d+2*l)+c):d<=g?(u=0,d=Math.min(Math.max(-r,-l),r),p=d*(d+2*l)+c):(u=Math.max(0,-(o*r+a)),d=u>0?r:Math.min(Math.max(-r,-l),r),p=-u*u+d*(d+2*l)+c);else d=o>0?-r:r,u=Math.max(0,-(o*d+a)),p=-u*u+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),i&&i.copy(Rr).addScaledVector(As,d),p}intersectSphere(e,t){mn.subVectors(e.center,this.origin);const n=mn.dot(this.direction),i=mn.dot(mn)-n*n,r=e.radius*e.radius;if(i>r)return null;const o=Math.sqrt(r-i),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,t):this.at(a,t)}intersectsSphere(e){return this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,i,r,o,a,l;const c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,i=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,i=(e.min.x-d.x)*c),h>=0?(r=(e.min.y-d.y)*h,o=(e.max.y-d.y)*h):(r=(e.max.y-d.y)*h,o=(e.min.y-d.y)*h),n>o||r>i||((r>n||isNaN(n))&&(n=r),(o<i||isNaN(i))&&(i=o),u>=0?(a=(e.min.z-d.z)*u,l=(e.max.z-d.z)*u):(a=(e.max.z-d.z)*u,l=(e.min.z-d.z)*u),n>l||a>i)||((a>n||n!==n)&&(n=a),(l<i||i!==i)&&(i=l),i<0)?null:this.at(n>=0?n:i,t)}intersectsBox(e){return this.intersectBox(e,mn)!==null}intersectTriangle(e,t,n,i,r){Pr.subVectors(t,e),Cs.subVectors(n,e),Ir.crossVectors(Pr,Cs);let o=this.direction.dot(Ir),a;if(o>0){if(i)return null;a=1}else if(o<0)a=-1,o=-o;else return null;Pn.subVectors(this.origin,e);const l=a*this.direction.dot(Cs.crossVectors(Pn,Cs));if(l<0)return null;const c=a*this.direction.dot(Pr.cross(Pn));if(c<0||l+c>o)return null;const h=-a*Pn.dot(Ir);return h<0?null:this.at(h/o,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class tt{constructor(e,t,n,i,r,o,a,l,c,h,u,d,p,g,x,m){tt.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,o,a,l,c,h,u,d,p,g,x,m)}set(e,t,n,i,r,o,a,l,c,h,u,d,p,g,x,m){const f=this.elements;return f[0]=e,f[4]=t,f[8]=n,f[12]=i,f[1]=r,f[5]=o,f[9]=a,f[13]=l,f[2]=c,f[6]=h,f[10]=u,f[14]=d,f[3]=p,f[7]=g,f[11]=x,f[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new tt().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){const t=this.elements,n=e.elements,i=1/gi.setFromMatrixColumn(e,0).length(),r=1/gi.setFromMatrixColumn(e,1).length(),o=1/gi.setFromMatrixColumn(e,2).length();return t[0]=n[0]*i,t[1]=n[1]*i,t[2]=n[2]*i,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,i=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(i),c=Math.sin(i),h=Math.cos(r),u=Math.sin(r);if(e.order==="XYZ"){const d=o*h,p=o*u,g=a*h,x=a*u;t[0]=l*h,t[4]=-l*u,t[8]=c,t[1]=p+g*c,t[5]=d-x*c,t[9]=-a*l,t[2]=x-d*c,t[6]=g+p*c,t[10]=o*l}else if(e.order==="YXZ"){const d=l*h,p=l*u,g=c*h,x=c*u;t[0]=d+x*a,t[4]=g*a-p,t[8]=o*c,t[1]=o*u,t[5]=o*h,t[9]=-a,t[2]=p*a-g,t[6]=x+d*a,t[10]=o*l}else if(e.order==="ZXY"){const d=l*h,p=l*u,g=c*h,x=c*u;t[0]=d-x*a,t[4]=-o*u,t[8]=g+p*a,t[1]=p+g*a,t[5]=o*h,t[9]=x-d*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){const d=o*h,p=o*u,g=a*h,x=a*u;t[0]=l*h,t[4]=g*c-p,t[8]=d*c+x,t[1]=l*u,t[5]=x*c+d,t[9]=p*c-g,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){const d=o*l,p=o*c,g=a*l,x=a*c;t[0]=l*h,t[4]=x-d*u,t[8]=g*u+p,t[1]=u,t[5]=o*h,t[9]=-a*h,t[2]=-c*h,t[6]=p*u+g,t[10]=d-x*u}else if(e.order==="XZY"){const d=o*l,p=o*c,g=a*l,x=a*c;t[0]=l*h,t[4]=-u,t[8]=c*h,t[1]=d*u+x,t[5]=o*h,t[9]=p*u-g,t[2]=g*u-p,t[6]=a*h,t[10]=x*u+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(sd,e,rd)}lookAt(e,t,n){const i=this.elements;return Ot.subVectors(e,t),Ot.lengthSq()===0&&(Ot.z=1),Ot.normalize(),In.crossVectors(n,Ot),In.lengthSq()===0&&(Math.abs(n.z)===1?Ot.x+=1e-4:Ot.z+=1e-4,Ot.normalize(),In.crossVectors(n,Ot)),In.normalize(),Rs.crossVectors(Ot,In),i[0]=In.x,i[4]=Rs.x,i[8]=Ot.x,i[1]=In.y,i[5]=Rs.y,i[9]=Ot.y,i[2]=In.z,i[6]=Rs.z,i[10]=Ot.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],u=n[5],d=n[9],p=n[13],g=n[2],x=n[6],m=n[10],f=n[14],S=n[3],M=n[7],_=n[11],R=n[15],b=i[0],T=i[4],C=i[8],v=i[12],y=i[1],A=i[5],I=i[9],D=i[13],U=i[2],G=i[6],H=i[10],Y=i[14],B=i[3],ne=i[7],re=i[11],ae=i[15];return r[0]=o*b+a*y+l*U+c*B,r[4]=o*T+a*A+l*G+c*ne,r[8]=o*C+a*I+l*H+c*re,r[12]=o*v+a*D+l*Y+c*ae,r[1]=h*b+u*y+d*U+p*B,r[5]=h*T+u*A+d*G+p*ne,r[9]=h*C+u*I+d*H+p*re,r[13]=h*v+u*D+d*Y+p*ae,r[2]=g*b+x*y+m*U+f*B,r[6]=g*T+x*A+m*G+f*ne,r[10]=g*C+x*I+m*H+f*re,r[14]=g*v+x*D+m*Y+f*ae,r[3]=S*b+M*y+_*U+R*B,r[7]=S*T+M*A+_*G+R*ne,r[11]=S*C+M*I+_*H+R*re,r[15]=S*v+M*D+_*Y+R*ae,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],i=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],h=e[2],u=e[6],d=e[10],p=e[14],g=e[3],x=e[7],m=e[11],f=e[15];return g*(+r*l*u-i*c*u-r*a*d+n*c*d+i*a*p-n*l*p)+x*(+t*l*p-t*c*d+r*o*d-i*o*p+i*c*h-r*l*h)+m*(+t*c*u-t*a*p-r*o*u+n*o*p+r*a*h-n*c*h)+f*(-i*a*h-t*l*u+t*a*d+i*o*u-n*o*d+n*l*h)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const i=this.elements;return e.isVector3?(i[12]=e.x,i[13]=e.y,i[14]=e.z):(i[12]=e,i[13]=t,i[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],u=e[9],d=e[10],p=e[11],g=e[12],x=e[13],m=e[14],f=e[15],S=u*m*c-x*d*c+x*l*p-a*m*p-u*l*f+a*d*f,M=g*d*c-h*m*c-g*l*p+o*m*p+h*l*f-o*d*f,_=h*x*c-g*u*c+g*a*p-o*x*p-h*a*f+o*u*f,R=g*u*l-h*x*l-g*a*d+o*x*d+h*a*m-o*u*m,b=t*S+n*M+i*_+r*R;if(b===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const T=1/b;return e[0]=S*T,e[1]=(x*d*r-u*m*r-x*i*p+n*m*p+u*i*f-n*d*f)*T,e[2]=(a*m*r-x*l*r+x*i*c-n*m*c-a*i*f+n*l*f)*T,e[3]=(u*l*r-a*d*r-u*i*c+n*d*c+a*i*p-n*l*p)*T,e[4]=M*T,e[5]=(h*m*r-g*d*r+g*i*p-t*m*p-h*i*f+t*d*f)*T,e[6]=(g*l*r-o*m*r-g*i*c+t*m*c+o*i*f-t*l*f)*T,e[7]=(o*d*r-h*l*r+h*i*c-t*d*c-o*i*p+t*l*p)*T,e[8]=_*T,e[9]=(g*u*r-h*x*r-g*n*p+t*x*p+h*n*f-t*u*f)*T,e[10]=(o*x*r-g*a*r+g*n*c-t*x*c-o*n*f+t*a*f)*T,e[11]=(h*a*r-o*u*r-h*n*c+t*u*c+o*n*p-t*a*p)*T,e[12]=R*T,e[13]=(h*x*i-g*u*i+g*n*d-t*x*d-h*n*m+t*u*m)*T,e[14]=(g*a*i-o*x*i-g*n*l+t*x*l+o*n*m-t*a*m)*T,e[15]=(o*u*i-h*a*i+h*n*l-t*u*l-o*n*d+t*a*d)*T,this}scale(e){const t=this.elements,n=e.x,i=e.y,r=e.z;return t[0]*=n,t[4]*=i,t[8]*=r,t[1]*=n,t[5]*=i,t[9]*=r,t[2]*=n,t[6]*=i,t[10]*=r,t[3]*=n,t[7]*=i,t[11]*=r,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],i=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,i))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),i=Math.sin(t),r=1-n,o=e.x,a=e.y,l=e.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-i*l,c*l+i*a,0,c*a+i*l,h*a+n,h*l-i*o,0,c*l-i*a,h*l+i*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,i,r,o){return this.set(1,n,r,0,e,1,o,0,t,i,1,0,0,0,0,1),this}compose(e,t,n){const i=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,h=o+o,u=a+a,d=r*c,p=r*h,g=r*u,x=o*h,m=o*u,f=a*u,S=l*c,M=l*h,_=l*u,R=n.x,b=n.y,T=n.z;return i[0]=(1-(x+f))*R,i[1]=(p+_)*R,i[2]=(g-M)*R,i[3]=0,i[4]=(p-_)*b,i[5]=(1-(d+f))*b,i[6]=(m+S)*b,i[7]=0,i[8]=(g+M)*T,i[9]=(m-S)*T,i[10]=(1-(d+x))*T,i[11]=0,i[12]=e.x,i[13]=e.y,i[14]=e.z,i[15]=1,this}decompose(e,t,n){const i=this.elements;let r=gi.set(i[0],i[1],i[2]).length();const o=gi.set(i[4],i[5],i[6]).length(),a=gi.set(i[8],i[9],i[10]).length();this.determinant()<0&&(r=-r),e.x=i[12],e.y=i[13],e.z=i[14],Jt.copy(this);const c=1/r,h=1/o,u=1/a;return Jt.elements[0]*=c,Jt.elements[1]*=c,Jt.elements[2]*=c,Jt.elements[4]*=h,Jt.elements[5]*=h,Jt.elements[6]*=h,Jt.elements[8]*=u,Jt.elements[9]*=u,Jt.elements[10]*=u,t.setFromRotationMatrix(Jt),n.x=r,n.y=o,n.z=a,this}makePerspective(e,t,n,i,r,o,a=Mn){const l=this.elements,c=2*r/(t-e),h=2*r/(n-i),u=(t+e)/(t-e),d=(n+i)/(n-i);let p,g;if(a===Mn)p=-(o+r)/(o-r),g=-2*o*r/(o-r);else if(a===or)p=-o/(o-r),g=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return l[0]=c,l[4]=0,l[8]=u,l[12]=0,l[1]=0,l[5]=h,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=p,l[14]=g,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,n,i,r,o,a=Mn){const l=this.elements,c=1/(t-e),h=1/(n-i),u=1/(o-r),d=(t+e)*c,p=(n+i)*h;let g,x;if(a===Mn)g=(o+r)*u,x=-2*u;else if(a===or)g=r*u,x=-1*u;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return l[0]=2*c,l[4]=0,l[8]=0,l[12]=-d,l[1]=0,l[5]=2*h,l[9]=0,l[13]=-p,l[2]=0,l[6]=0,l[10]=x,l[14]=-g,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<16;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}}const gi=new z,Jt=new tt,sd=new z(0,0,0),rd=new z(1,1,1),In=new z,Rs=new z,Ot=new z,_l=new tt,vl=new vs;class un{constructor(e=0,t=0,n=0,i=un.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,i=this._order){return this._x=e,this._y=t,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const i=e.elements,r=i[0],o=i[4],a=i[8],l=i[1],c=i[5],h=i[9],u=i[2],d=i[6],p=i[10];switch(t){case"XYZ":this._y=Math.asin(Lt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Lt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,p),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Lt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Lt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,p),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Lt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,p));break;case"XZY":this._z=Math.asin(-Lt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,p),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return _l.makeRotationFromQuaternion(e),this.setFromRotationMatrix(_l,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return vl.setFromEuler(this),this.setFromQuaternion(vl,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}un.DEFAULT_ORDER="XYZ";class Sh{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let ad=0;const yl=new z,xi=new vs,gn=new tt,Ps=new z,Ji=new z,od=new z,ld=new vs,Ml=new z(1,0,0),Sl=new z(0,1,0),wl=new z(0,0,1),El={type:"added"},cd={type:"removed"},_i={type:"childadded",child:null},Dr={type:"childremoved",child:null};class ft extends Xi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ad++}),this.uuid=Hn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=ft.DEFAULT_UP.clone();const e=new z,t=new un,n=new vs,i=new z(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new tt},normalMatrix:{value:new Fe}}),this.matrix=new tt,this.matrixWorld=new tt,this.matrixAutoUpdate=ft.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=ft.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Sh,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return xi.setFromAxisAngle(e,t),this.quaternion.multiply(xi),this}rotateOnWorldAxis(e,t){return xi.setFromAxisAngle(e,t),this.quaternion.premultiply(xi),this}rotateX(e){return this.rotateOnAxis(Ml,e)}rotateY(e){return this.rotateOnAxis(Sl,e)}rotateZ(e){return this.rotateOnAxis(wl,e)}translateOnAxis(e,t){return yl.copy(e).applyQuaternion(this.quaternion),this.position.add(yl.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ml,e)}translateY(e){return this.translateOnAxis(Sl,e)}translateZ(e){return this.translateOnAxis(wl,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(gn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Ps.copy(e):Ps.set(e,t,n);const i=this.parent;this.updateWorldMatrix(!0,!1),Ji.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?gn.lookAt(Ji,Ps,this.up):gn.lookAt(Ps,Ji,this.up),this.quaternion.setFromRotationMatrix(gn),i&&(gn.extractRotation(i.matrixWorld),xi.setFromRotationMatrix(gn),this.quaternion.premultiply(xi.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(El),_i.child=e,this.dispatchEvent(_i),_i.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(cd),Dr.child=e,this.dispatchEvent(Dr),Dr.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),gn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),gn.multiply(e.parent.matrixWorld)),e.applyMatrix4(gn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(El),_i.child=e,this.dispatchEvent(_i),_i.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,i=this.children.length;n<i;n++){const o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ji,e,od),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ji,ld,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t){const n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){const i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].updateWorldMatrix(!1,!0)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const i={};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.castShadow===!0&&(i.castShadow=!0),this.receiveShadow===!0&&(i.receiveShadow=!0),this.visible===!1&&(i.visible=!1),this.frustumCulled===!1&&(i.frustumCulled=!1),this.renderOrder!==0&&(i.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(i.matrixAutoUpdate=!1),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.visibility=this._visibility,i.active=this._active,i.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.geometryCount=this._geometryCount,i.matricesTexture=this._matricesTexture.toJSON(e),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(i.boundingSphere={center:i.boundingSphere.center.toArray(),radius:i.boundingSphere.radius}),this.boundingBox!==null&&(i.boundingBox={min:i.boundingBox.min.toArray(),max:i.boundingBox.max.toArray()}));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(e.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){const u=l[c];r(e.shapes,u)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));i.material=a}else i.material=r(e.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){const l=this.animations[a];i.animations.push(r(e.animations,l))}}if(t){const a=o(e.geometries),l=o(e.materials),c=o(e.textures),h=o(e.images),u=o(e.shapes),d=o(e.skeletons),p=o(e.animations),g=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),p.length>0&&(n.animations=p),g.length>0&&(n.nodes=g)}return n.object=i,n;function o(a){const l=[];for(const c in a){const h=a[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const i=e.children[n];this.add(i.clone())}return this}}ft.DEFAULT_UP=new z(0,1,0);ft.DEFAULT_MATRIX_AUTO_UPDATE=!0;ft.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const Qt=new z,xn=new z,Lr=new z,_n=new z,vi=new z,yi=new z,bl=new z,Ur=new z,Nr=new z,Fr=new z,kr=new ut,Or=new ut,Br=new ut;class qt{constructor(e=new z,t=new z,n=new z){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,i){i.subVectors(n,t),Qt.subVectors(e,t),i.cross(Qt);const r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(e,t,n,i,r){Qt.subVectors(i,t),xn.subVectors(n,t),Lr.subVectors(e,t);const o=Qt.dot(Qt),a=Qt.dot(xn),l=Qt.dot(Lr),c=xn.dot(xn),h=xn.dot(Lr),u=o*c-a*a;if(u===0)return r.set(0,0,0),null;const d=1/u,p=(c*l-a*h)*d,g=(o*h-a*l)*d;return r.set(1-p-g,g,p)}static containsPoint(e,t,n,i){return this.getBarycoord(e,t,n,i,_n)===null?!1:_n.x>=0&&_n.y>=0&&_n.x+_n.y<=1}static getInterpolation(e,t,n,i,r,o,a,l){return this.getBarycoord(e,t,n,i,_n)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,_n.x),l.addScaledVector(o,_n.y),l.addScaledVector(a,_n.z),l)}static getInterpolatedAttribute(e,t,n,i,r,o){return kr.setScalar(0),Or.setScalar(0),Br.setScalar(0),kr.fromBufferAttribute(e,t),Or.fromBufferAttribute(e,n),Br.fromBufferAttribute(e,i),o.setScalar(0),o.addScaledVector(kr,r.x),o.addScaledVector(Or,r.y),o.addScaledVector(Br,r.z),o}static isFrontFacing(e,t,n,i){return Qt.subVectors(n,t),xn.subVectors(e,t),Qt.cross(xn).dot(i)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,i){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[i]),this}setFromAttributeAndIndices(e,t,n,i){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,i),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Qt.subVectors(this.c,this.b),xn.subVectors(this.a,this.b),Qt.cross(xn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return qt.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return qt.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,i,r){return qt.getInterpolation(e,this.a,this.b,this.c,t,n,i,r)}containsPoint(e){return qt.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return qt.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,i=this.b,r=this.c;let o,a;vi.subVectors(i,n),yi.subVectors(r,n),Ur.subVectors(e,n);const l=vi.dot(Ur),c=yi.dot(Ur);if(l<=0&&c<=0)return t.copy(n);Nr.subVectors(e,i);const h=vi.dot(Nr),u=yi.dot(Nr);if(h>=0&&u<=h)return t.copy(i);const d=l*u-h*c;if(d<=0&&l>=0&&h<=0)return o=l/(l-h),t.copy(n).addScaledVector(vi,o);Fr.subVectors(e,r);const p=vi.dot(Fr),g=yi.dot(Fr);if(g>=0&&p<=g)return t.copy(r);const x=p*c-l*g;if(x<=0&&c>=0&&g<=0)return a=c/(c-g),t.copy(n).addScaledVector(yi,a);const m=h*g-p*u;if(m<=0&&u-h>=0&&p-g>=0)return bl.subVectors(r,i),a=(u-h)/(u-h+(p-g)),t.copy(i).addScaledVector(bl,a);const f=1/(m+x+d);return o=x*f,a=d*f,t.copy(n).addScaledVector(vi,o).addScaledVector(yi,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}const wh={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Dn={h:0,s:0,l:0},Is={h:0,s:0,l:0};function zr(s,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?s+(e-s)*6*t:t<1/2?e:t<2/3?s+(e-s)*6*(2/3-t):s}class Be{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const i=e;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Dt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Ye.toWorkingColorSpace(this,t),this}setRGB(e,t,n,i=Ye.workingColorSpace){return this.r=e,this.g=t,this.b=n,Ye.toWorkingColorSpace(this,i),this}setHSL(e,t,n,i=Ye.workingColorSpace){if(e=Yu(e,1),t=Lt(t,0,1),n=Lt(n,0,1),t===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=zr(o,r,e+1/3),this.g=zr(o,r,e),this.b=zr(o,r,e-1/3)}return Ye.toWorkingColorSpace(this,i),this}setStyle(e,t=Dt){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(e)){let r;const o=i[1],a=i[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,t);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(e)){const r=i[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Dt){const n=wh[e.toLowerCase()];return n!==void 0?this.setHex(n,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Sn(e.r),this.g=Sn(e.g),this.b=Sn(e.b),this}copyLinearToSRGB(e){return this.r=Ui(e.r),this.g=Ui(e.g),this.b=Ui(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Dt){return Ye.fromWorkingColorSpace(Tt.copy(this),e),Math.round(Lt(Tt.r*255,0,255))*65536+Math.round(Lt(Tt.g*255,0,255))*256+Math.round(Lt(Tt.b*255,0,255))}getHexString(e=Dt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Ye.workingColorSpace){Ye.fromWorkingColorSpace(Tt.copy(this),t);const n=Tt.r,i=Tt.g,r=Tt.b,o=Math.max(n,i,r),a=Math.min(n,i,r);let l,c;const h=(a+o)/2;if(a===o)l=0,c=0;else{const u=o-a;switch(c=h<=.5?u/(o+a):u/(2-o-a),o){case n:l=(i-r)/u+(i<r?6:0);break;case i:l=(r-n)/u+2;break;case r:l=(n-i)/u+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=Ye.workingColorSpace){return Ye.fromWorkingColorSpace(Tt.copy(this),t),e.r=Tt.r,e.g=Tt.g,e.b=Tt.b,e}getStyle(e=Dt){Ye.fromWorkingColorSpace(Tt.copy(this),e);const t=Tt.r,n=Tt.g,i=Tt.b;return e!==Dt?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(e,t,n){return this.getHSL(Dn),this.setHSL(Dn.h+e,Dn.s+t,Dn.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Dn),e.getHSL(Is);const n=wr(Dn.h,Is.h,t),i=wr(Dn.s,Is.s,t),r=wr(Dn.l,Is.l,t);return this.setHSL(n,i,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,i=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*i,this.g=r[1]*t+r[4]*n+r[7]*i,this.b=r[2]*t+r[5]*n+r[8]*i,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Tt=new Be;Be.NAMES=wh;let hd=0;class oi extends Xi{static get type(){return"Material"}get type(){return this.constructor.type}set type(e){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:hd++}),this.uuid=Hn(),this.name="",this.blending=ni,this.side=Vn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Ia,this.blendDst=Da,this.blendEquation=Qn,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Be(0,0,0),this.blendAlpha=0,this.depthFunc=ki,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=cl,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ui,this.stencilZFail=ui,this.stencilZPass=ui,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);continue}const i=this[t];if(i===void 0){console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==ni&&(n.blending=this.blending),this.side!==Vn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==Ia&&(n.blendSrc=this.blendSrc),this.blendDst!==Da&&(n.blendDst=this.blendDst),this.blendEquation!==Qn&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==ki&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==cl&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==ui&&(n.stencilFail=this.stencilFail),this.stencilZFail!==ui&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==ui&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){const o=[];for(const a in r){const l=r[a];delete l.metadata,o.push(l)}return o}if(t){const r=i(e.textures),o=i(e.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const i=t.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class xt extends oi{static get type(){return"MeshBasicMaterial"}constructor(e){super(),this.isMeshBasicMaterial=!0,this.color=new Be(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new un,this.combine=No,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const pt=new z,Ds=new Le;class mt{constructor(e,t,n=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=mo,this.updateRanges=[],this.gpuType=cn,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[e+i]=t.array[n+i];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Ds.fromBufferAttribute(this,t),Ds.applyMatrix3(e),this.setXY(t,Ds.x,Ds.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)pt.fromBufferAttribute(this,t),pt.applyMatrix3(e),this.setXYZ(t,pt.x,pt.y,pt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)pt.fromBufferAttribute(this,t),pt.applyMatrix4(e),this.setXYZ(t,pt.x,pt.y,pt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)pt.fromBufferAttribute(this,t),pt.applyNormalMatrix(e),this.setXYZ(t,pt.x,pt.y,pt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)pt.fromBufferAttribute(this,t),pt.transformDirection(e),this.setXYZ(t,pt.x,pt.y,pt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=on(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=et(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=on(t,this.array)),t}setX(e,t){return this.normalized&&(t=et(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=on(t,this.array)),t}setY(e,t){return this.normalized&&(t=et(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=on(t,this.array)),t}setZ(e,t){return this.normalized&&(t=et(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=on(t,this.array)),t}setW(e,t){return this.normalized&&(t=et(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=et(t,this.array),n=et(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,i){return e*=this.itemSize,this.normalized&&(t=et(t,this.array),n=et(n,this.array),i=et(i,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this}setXYZW(e,t,n,i,r){return e*=this.itemSize,this.normalized&&(t=et(t,this.array),n=et(n,this.array),i=et(i,this.array),r=et(r,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==mo&&(e.usage=this.usage),e}}class Eh extends mt{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class bh extends mt{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class gt extends mt{constructor(e,t,n){super(new Float32Array(e),t,n)}}let ud=0;const Gt=new tt,Hr=new ft,Mi=new z,Bt=new ai,Qi=new ai,yt=new z;class At extends Xi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:ud++}),this.uuid=Hn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(_h(e)?bh:Eh)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new Fe().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}const i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(e),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return Gt.makeRotationFromQuaternion(e),this.applyMatrix4(Gt),this}rotateX(e){return Gt.makeRotationX(e),this.applyMatrix4(Gt),this}rotateY(e){return Gt.makeRotationY(e),this.applyMatrix4(Gt),this}rotateZ(e){return Gt.makeRotationZ(e),this.applyMatrix4(Gt),this}translate(e,t,n){return Gt.makeTranslation(e,t,n),this.applyMatrix4(Gt),this}scale(e,t,n){return Gt.makeScale(e,t,n),this.applyMatrix4(Gt),this}lookAt(e){return Hr.lookAt(e),Hr.updateMatrix(),this.applyMatrix4(Hr.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Mi).negate(),this.translate(Mi.x,Mi.y,Mi.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let i=0,r=e.length;i<r;i++){const o=e[i];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new gt(n,3))}else{for(let n=0,i=t.count;n<i;n++){const r=e[n];t.setXYZ(n,r.x,r.y,r.z||0)}e.length>t.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ai);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new z(-1/0,-1/0,-1/0),new z(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,i=t.length;n<i;n++){const r=t[n];Bt.setFromBufferAttribute(r),this.morphTargetsRelative?(yt.addVectors(this.boundingBox.min,Bt.min),this.boundingBox.expandByPoint(yt),yt.addVectors(this.boundingBox.max,Bt.max),this.boundingBox.expandByPoint(yt)):(this.boundingBox.expandByPoint(Bt.min),this.boundingBox.expandByPoint(Bt.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new qi);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new z,1/0);return}if(e){const n=this.boundingSphere.center;if(Bt.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){const a=t[r];Qi.setFromBufferAttribute(a),this.morphTargetsRelative?(yt.addVectors(Bt.min,Qi.min),Bt.expandByPoint(yt),yt.addVectors(Bt.max,Qi.max),Bt.expandByPoint(yt)):(Bt.expandByPoint(Qi.min),Bt.expandByPoint(Qi.max))}Bt.getCenter(n);let i=0;for(let r=0,o=e.count;r<o;r++)yt.fromBufferAttribute(e,r),i=Math.max(i,n.distanceToSquared(yt));if(t)for(let r=0,o=t.length;r<o;r++){const a=t[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)yt.fromBufferAttribute(a,c),l&&(Mi.fromBufferAttribute(e,c),yt.add(Mi)),i=Math.max(i,n.distanceToSquared(yt))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,i=t.normal,r=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new mt(new Float32Array(4*n.count),4));const o=this.getAttribute("tangent"),a=[],l=[];for(let C=0;C<n.count;C++)a[C]=new z,l[C]=new z;const c=new z,h=new z,u=new z,d=new Le,p=new Le,g=new Le,x=new z,m=new z;function f(C,v,y){c.fromBufferAttribute(n,C),h.fromBufferAttribute(n,v),u.fromBufferAttribute(n,y),d.fromBufferAttribute(r,C),p.fromBufferAttribute(r,v),g.fromBufferAttribute(r,y),h.sub(c),u.sub(c),p.sub(d),g.sub(d);const A=1/(p.x*g.y-g.x*p.y);isFinite(A)&&(x.copy(h).multiplyScalar(g.y).addScaledVector(u,-p.y).multiplyScalar(A),m.copy(u).multiplyScalar(p.x).addScaledVector(h,-g.x).multiplyScalar(A),a[C].add(x),a[v].add(x),a[y].add(x),l[C].add(m),l[v].add(m),l[y].add(m))}let S=this.groups;S.length===0&&(S=[{start:0,count:e.count}]);for(let C=0,v=S.length;C<v;++C){const y=S[C],A=y.start,I=y.count;for(let D=A,U=A+I;D<U;D+=3)f(e.getX(D+0),e.getX(D+1),e.getX(D+2))}const M=new z,_=new z,R=new z,b=new z;function T(C){R.fromBufferAttribute(i,C),b.copy(R);const v=a[C];M.copy(v),M.sub(R.multiplyScalar(R.dot(v))).normalize(),_.crossVectors(b,v);const A=_.dot(l[C])<0?-1:1;o.setXYZW(C,M.x,M.y,M.z,A)}for(let C=0,v=S.length;C<v;++C){const y=S[C],A=y.start,I=y.count;for(let D=A,U=A+I;D<U;D+=3)T(e.getX(D+0)),T(e.getX(D+1)),T(e.getX(D+2))}}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new mt(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,p=n.count;d<p;d++)n.setXYZ(d,0,0,0);const i=new z,r=new z,o=new z,a=new z,l=new z,c=new z,h=new z,u=new z;if(e)for(let d=0,p=e.count;d<p;d+=3){const g=e.getX(d+0),x=e.getX(d+1),m=e.getX(d+2);i.fromBufferAttribute(t,g),r.fromBufferAttribute(t,x),o.fromBufferAttribute(t,m),h.subVectors(o,r),u.subVectors(i,r),h.cross(u),a.fromBufferAttribute(n,g),l.fromBufferAttribute(n,x),c.fromBufferAttribute(n,m),a.add(h),l.add(h),c.add(h),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(x,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let d=0,p=t.count;d<p;d+=3)i.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),h.subVectors(o,r),u.subVectors(i,r),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)yt.fromBufferAttribute(e,t),yt.normalize(),e.setXYZ(t,yt.x,yt.y,yt.z)}toNonIndexed(){function e(a,l){const c=a.array,h=a.itemSize,u=a.normalized,d=new c.constructor(l.length*h);let p=0,g=0;for(let x=0,m=l.length;x<m;x++){a.isInterleavedBufferAttribute?p=l[x]*a.data.stride+a.offset:p=l[x]*h;for(let f=0;f<h;f++)d[g++]=c[p++]}return new mt(d,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new At,n=this.index.array,i=this.attributes;for(const a in i){const l=i[a],c=e(l,n);t.setAttribute(a,c)}const r=this.morphAttributes;for(const a in r){const l=[],c=r[a];for(let h=0,u=c.length;h<u;h++){const d=c[h],p=e(d,n);l.push(p)}t.morphAttributes[a]=l}t.morphTargetsRelative=this.morphTargetsRelative;const o=this.groups;for(let a=0,l=o.length;a<l;a++){const c=o[a];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){const e={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const l in n){const c=n[l];e.data.attributes[l]=c.toJSON(e.data)}const i={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],h=[];for(let u=0,d=c.length;u<d;u++){const p=c[u];h.push(p.toJSON(e.data))}h.length>0&&(i[l]=h,r=!0)}r&&(e.data.morphAttributes=i,e.data.morphTargetsRelative=this.morphTargetsRelative);const o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));const a=this.boundingSphere;return a!==null&&(e.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone(t));const i=e.attributes;for(const c in i){const h=i[c];this.setAttribute(c,h.clone(t))}const r=e.morphAttributes;for(const c in r){const h=[],u=r[c];for(let d=0,p=u.length;d<p;d++)h.push(u[d].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;const o=e.groups;for(let c=0,h=o.length;c<h;c++){const u=o[c];this.addGroup(u.start,u.count,u.materialIndex)}const a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());const l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const Tl=new tt,Yn=new Mh,Ls=new qi,Al=new z,Us=new z,Ns=new z,Fs=new z,Vr=new z,ks=new z,Cl=new z,Os=new z;class Ve extends ft{constructor(e=new At,t=new xt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){const n=this.geometry,i=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;t.fromBufferAttribute(i,e);const a=this.morphTargetInfluences;if(r&&a){ks.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const h=a[l],u=r[l];h!==0&&(Vr.fromBufferAttribute(u,e),o?ks.addScaledVector(Vr,h):ks.addScaledVector(Vr.sub(t),h))}t.add(ks)}return t}raycast(e,t){const n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Ls.copy(n.boundingSphere),Ls.applyMatrix4(r),Yn.copy(e.ray).recast(e.near),!(Ls.containsPoint(Yn.origin)===!1&&(Yn.intersectSphere(Ls,Al)===null||Yn.origin.distanceToSquared(Al)>(e.far-e.near)**2))&&(Tl.copy(r).invert(),Yn.copy(e.ray).applyMatrix4(Tl),!(n.boundingBox!==null&&Yn.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Yn)))}_computeIntersections(e,t,n){let i;const r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,p=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,x=d.length;g<x;g++){const m=d[g],f=o[m.materialIndex],S=Math.max(m.start,p.start),M=Math.min(a.count,Math.min(m.start+m.count,p.start+p.count));for(let _=S,R=M;_<R;_+=3){const b=a.getX(_),T=a.getX(_+1),C=a.getX(_+2);i=Bs(this,f,e,n,c,h,u,b,T,C),i&&(i.faceIndex=Math.floor(_/3),i.face.materialIndex=m.materialIndex,t.push(i))}}else{const g=Math.max(0,p.start),x=Math.min(a.count,p.start+p.count);for(let m=g,f=x;m<f;m+=3){const S=a.getX(m),M=a.getX(m+1),_=a.getX(m+2);i=Bs(this,o,e,n,c,h,u,S,M,_),i&&(i.faceIndex=Math.floor(m/3),t.push(i))}}else if(l!==void 0)if(Array.isArray(o))for(let g=0,x=d.length;g<x;g++){const m=d[g],f=o[m.materialIndex],S=Math.max(m.start,p.start),M=Math.min(l.count,Math.min(m.start+m.count,p.start+p.count));for(let _=S,R=M;_<R;_+=3){const b=_,T=_+1,C=_+2;i=Bs(this,f,e,n,c,h,u,b,T,C),i&&(i.faceIndex=Math.floor(_/3),i.face.materialIndex=m.materialIndex,t.push(i))}}else{const g=Math.max(0,p.start),x=Math.min(l.count,p.start+p.count);for(let m=g,f=x;m<f;m+=3){const S=m,M=m+1,_=m+2;i=Bs(this,o,e,n,c,h,u,S,M,_),i&&(i.faceIndex=Math.floor(m/3),t.push(i))}}}}function dd(s,e,t,n,i,r,o,a){let l;if(e.side===Ft?l=n.intersectTriangle(o,r,i,!0,a):l=n.intersectTriangle(i,r,o,e.side===Vn,a),l===null)return null;Os.copy(a),Os.applyMatrix4(s.matrixWorld);const c=t.ray.origin.distanceTo(Os);return c<t.near||c>t.far?null:{distance:c,point:Os.clone(),object:s}}function Bs(s,e,t,n,i,r,o,a,l,c){s.getVertexPosition(a,Us),s.getVertexPosition(l,Ns),s.getVertexPosition(c,Fs);const h=dd(s,e,t,n,Us,Ns,Fs,Cl);if(h){const u=new z;qt.getBarycoord(Cl,Us,Ns,Fs,u),i&&(h.uv=qt.getInterpolatedAttribute(i,a,l,c,u,new Le)),r&&(h.uv1=qt.getInterpolatedAttribute(r,a,l,c,u,new Le)),o&&(h.normal=qt.getInterpolatedAttribute(o,a,l,c,u,new z),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const d={a,b:l,c,normal:new z,materialIndex:0};qt.getNormal(Us,Ns,Fs,d.normal),h.face=d,h.barycoord=u}return h}class Ut extends At{constructor(e=1,t=1,n=1,i=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:i,heightSegments:r,depthSegments:o};const a=this;i=Math.floor(i),r=Math.floor(r),o=Math.floor(o);const l=[],c=[],h=[],u=[];let d=0,p=0;g("z","y","x",-1,-1,n,t,e,o,r,0),g("z","y","x",1,-1,n,t,-e,o,r,1),g("x","z","y",1,1,e,n,t,i,o,2),g("x","z","y",1,-1,e,n,-t,i,o,3),g("x","y","z",1,-1,e,t,n,i,r,4),g("x","y","z",-1,-1,e,t,-n,i,r,5),this.setIndex(l),this.setAttribute("position",new gt(c,3)),this.setAttribute("normal",new gt(h,3)),this.setAttribute("uv",new gt(u,2));function g(x,m,f,S,M,_,R,b,T,C,v){const y=_/T,A=R/C,I=_/2,D=R/2,U=b/2,G=T+1,H=C+1;let Y=0,B=0;const ne=new z;for(let re=0;re<H;re++){const ae=re*A-D;for(let Me=0;Me<G;Me++){const $=Me*y-I;ne[x]=$*S,ne[m]=ae*M,ne[f]=U,c.push(ne.x,ne.y,ne.z),ne[x]=0,ne[m]=0,ne[f]=b>0?1:-1,h.push(ne.x,ne.y,ne.z),u.push(Me/T),u.push(1-re/C),Y+=1}}for(let re=0;re<C;re++)for(let ae=0;ae<T;ae++){const Me=d+ae+G*re,$=d+ae+G*(re+1),L=d+(ae+1)+G*(re+1),V=d+(ae+1)+G*re;l.push(Me,$,V),l.push($,L,V),B+=6}a.addGroup(p,B,v),p+=B,d+=Y}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Ut(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}function Gi(s){const e={};for(const t in s){e[t]={};for(const n in s[t]){const i=s[t][n];i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)?i.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=i.clone():Array.isArray(i)?e[t][n]=i.slice():e[t][n]=i}}return e}function Rt(s){const e={};for(let t=0;t<s.length;t++){const n=Gi(s[t]);for(const i in n)e[i]=n[i]}return e}function fd(s){const e=[];for(let t=0;t<s.length;t++)e.push(s[t].clone());return e}function Th(s){const e=s.getRenderTarget();return e===null?s.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:Ye.workingColorSpace}const pd={clone:Gi,merge:Rt};var md=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,gd=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class En extends oi{static get type(){return"ShaderMaterial"}constructor(e){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=md,this.fragmentShader=gd,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Gi(e.uniforms),this.uniformsGroups=fd(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const i in this.uniforms){const o=this.uniforms[i].value;o&&o.isTexture?t.uniforms[i]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[i]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[i]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[i]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[i]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[i]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[i]={type:"m4",value:o.toArray()}:t.uniforms[i]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}}class Ah extends ft{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new tt,this.projectionMatrix=new tt,this.projectionMatrixInverse=new tt,this.coordinateSystem=Mn}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const Ln=new z,Rl=new Le,Pl=new Le;class Wt extends Ah{constructor(e=50,t=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=go*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(Sr*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return go*2*Math.atan(Math.tan(Sr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Ln.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Ln.x,Ln.y).multiplyScalar(-e/Ln.z),Ln.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Ln.x,Ln.y).multiplyScalar(-e/Ln.z)}getViewSize(e,t){return this.getViewBounds(e,Rl,Pl),t.subVectors(Pl,Rl)}setViewOffset(e,t,n,i,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(Sr*.5*this.fov)/this.zoom,n=2*t,i=this.aspect*n,r=-.5*i;const o=this.view;if(this.view!==null&&this.view.enabled){const l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*i/l,t-=o.offsetY*n/c,i*=o.width/l,n*=o.height/c}const a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,t,t-n,e,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}const Si=-90,wi=1;class xd extends ft{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const i=new Wt(Si,wi,e,t);i.layers=this.layers,this.add(i);const r=new Wt(Si,wi,e,t);r.layers=this.layers,this.add(r);const o=new Wt(Si,wi,e,t);o.layers=this.layers,this.add(o);const a=new Wt(Si,wi,e,t);a.layers=this.layers,this.add(a);const l=new Wt(Si,wi,e,t);l.layers=this.layers,this.add(l);const c=new Wt(Si,wi,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,i,r,o,a,l]=t;for(const c of t)this.remove(c);if(e===Mn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===or)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[r,o,a,l,c,h]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;const x=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,e.setRenderTarget(n,0,i),e.render(t,r),e.setRenderTarget(n,1,i),e.render(t,o),e.setRenderTarget(n,2,i),e.render(t,a),e.setRenderTarget(n,3,i),e.render(t,l),e.setRenderTarget(n,4,i),e.render(t,c),n.texture.generateMipmaps=x,e.setRenderTarget(n,5,i),e.render(t,h),e.setRenderTarget(u,d,p),e.xr.enabled=g,n.texture.needsPMREMUpdate=!0}}class Ch extends wt{constructor(e,t,n,i,r,o,a,l,c,h){e=e!==void 0?e:[],t=t!==void 0?t:Oi,super(e,t,n,i,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class _d extends ri{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},i=[n,n,n,n,n,n];this.texture=new Ch(i,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.format,t.type,t.anisotropy,t.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=t.generateMipmaps!==void 0?t.generateMipmaps:!1,this.texture.minFilter=t.minFilter!==void 0?t.minFilter:Yt}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},i=new Ut(5,5,5),r=new En({name:"CubemapFromEquirect",uniforms:Gi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ft,blending:Bn});r.uniforms.tEquirect.value=t;const o=new Ve(i,r),a=t.minFilter;return t.minFilter===ti&&(t.minFilter=Yt),new xd(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t,n,i){const r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,n,i);e.setRenderTarget(r)}}const Gr=new z,vd=new z,yd=new Fe;class Zn{constructor(e=new z(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,i){return this.normal.set(e,t,n),this.constant=i,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const i=Gr.subVectors(n,t).cross(vd.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(i,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){const n=e.delta(Gr),i=this.normal.dot(n);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const r=-(e.start.dot(this.normal)+this.constant)/i;return r<0||r>1?null:t.copy(e.start).addScaledVector(n,r)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||yd.getNormalMatrix(e),i=this.coplanarPoint(Gr).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}}const $n=new qi,zs=new z;class Go{constructor(e=new Zn,t=new Zn,n=new Zn,i=new Zn,r=new Zn,o=new Zn){this.planes=[e,t,n,i,r,o]}set(e,t,n,i,r,o){const a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(i),a[4].copy(r),a[5].copy(o),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Mn){const n=this.planes,i=e.elements,r=i[0],o=i[1],a=i[2],l=i[3],c=i[4],h=i[5],u=i[6],d=i[7],p=i[8],g=i[9],x=i[10],m=i[11],f=i[12],S=i[13],M=i[14],_=i[15];if(n[0].setComponents(l-r,d-c,m-p,_-f).normalize(),n[1].setComponents(l+r,d+c,m+p,_+f).normalize(),n[2].setComponents(l+o,d+h,m+g,_+S).normalize(),n[3].setComponents(l-o,d-h,m-g,_-S).normalize(),n[4].setComponents(l-a,d-u,m-x,_-M).normalize(),t===Mn)n[5].setComponents(l+a,d+u,m+x,_+M).normalize();else if(t===or)n[5].setComponents(a,u,x,M).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),$n.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),$n.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere($n)}intersectsSprite(e){return $n.center.set(0,0,0),$n.radius=.7071067811865476,$n.applyMatrix4(e.matrixWorld),this.intersectsSphere($n)}intersectsSphere(e){const t=this.planes,n=e.center,i=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const i=t[n];if(zs.x=i.normal.x>0?e.max.x:e.min.x,zs.y=i.normal.y>0?e.max.y:e.min.y,zs.z=i.normal.z>0?e.max.z:e.min.z,i.distanceToPoint(zs)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function Rh(){let s=null,e=!1,t=null,n=null;function i(r,o){t(r,o),n=s.requestAnimationFrame(i)}return{start:function(){e!==!0&&t!==null&&(n=s.requestAnimationFrame(i),e=!0)},stop:function(){s.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){s=r}}}function Md(s){const e=new WeakMap;function t(a,l){const c=a.array,h=a.usage,u=c.byteLength,d=s.createBuffer();s.bindBuffer(l,d),s.bufferData(l,c,h),a.onUploadCallback();let p;if(c instanceof Float32Array)p=s.FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?p=s.HALF_FLOAT:p=s.UNSIGNED_SHORT;else if(c instanceof Int16Array)p=s.SHORT;else if(c instanceof Uint32Array)p=s.UNSIGNED_INT;else if(c instanceof Int32Array)p=s.INT;else if(c instanceof Int8Array)p=s.BYTE;else if(c instanceof Uint8Array)p=s.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)p=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:p,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,l,c){const h=l.array,u=l.updateRanges;if(s.bindBuffer(c,a),u.length===0)s.bufferSubData(c,0,h);else{u.sort((p,g)=>p.start-g.start);let d=0;for(let p=1;p<u.length;p++){const g=u[d],x=u[p];x.start<=g.start+g.count+1?g.count=Math.max(g.count,x.start+x.count-g.start):(++d,u[d]=x)}u.length=d+1;for(let p=0,g=u.length;p<g;p++){const x=u[p];s.bufferSubData(c,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}l.clearUpdateRanges()}l.onUploadCallback()}function i(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);const l=e.get(a);l&&(s.deleteBuffer(l.buffer),e.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const h=e.get(a);(!h||h.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const c=e.get(a);if(c===void 0)e.set(a,t(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:i,remove:r,update:o}}class tn extends At{constructor(e=1,t=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:i};const r=e/2,o=t/2,a=Math.floor(n),l=Math.floor(i),c=a+1,h=l+1,u=e/a,d=t/l,p=[],g=[],x=[],m=[];for(let f=0;f<h;f++){const S=f*d-o;for(let M=0;M<c;M++){const _=M*u-r;g.push(_,-S,0),x.push(0,0,1),m.push(M/a),m.push(1-f/l)}}for(let f=0;f<l;f++)for(let S=0;S<a;S++){const M=S+c*f,_=S+c*(f+1),R=S+1+c*(f+1),b=S+1+c*f;p.push(M,_,b),p.push(_,R,b)}this.setIndex(p),this.setAttribute("position",new gt(g,3)),this.setAttribute("normal",new gt(x,3)),this.setAttribute("uv",new gt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new tn(e.width,e.height,e.widthSegments,e.heightSegments)}}var Sd=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,wd=`#ifdef USE_ALPHAHASH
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
#endif`,Ed=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,bd=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Td=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Ad=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Cd=`#ifdef USE_AOMAP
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
#endif`,Rd=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Pd=`#ifdef USE_BATCHING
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
#endif`,Id=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Dd=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Ld=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Ud=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Nd=`#ifdef USE_IRIDESCENCE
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
#endif`,Fd=`#ifdef USE_BUMPMAP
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
#endif`,kd=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Od=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Bd=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,zd=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Hd=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Vd=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Gd=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Wd=`#if defined( USE_COLOR_ALPHA )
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
#endif`,Xd=`#define PI 3.141592653589793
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
} // validated`,qd=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,Yd=`vec3 transformedNormal = objectNormal;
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
#endif`,$d=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Kd=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,jd=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Zd=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Jd="gl_FragColor = linearToOutputTexel( gl_FragColor );",Qd=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,ef=`#ifdef USE_ENVMAP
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
#endif`,tf=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,nf=`#ifdef USE_ENVMAP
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
#endif`,sf=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,rf=`#ifdef USE_ENVMAP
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
#endif`,af=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,of=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,lf=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,cf=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,hf=`#ifdef USE_GRADIENTMAP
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
}`,uf=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,df=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,ff=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,pf=`uniform bool receiveShadow;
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
#endif`,mf=`#ifdef USE_ENVMAP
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
#endif`,gf=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,xf=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,_f=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,vf=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,yf=`PhysicalMaterial material;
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
#endif`,Mf=`struct PhysicalMaterial {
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
}`,Sf=`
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
#endif`,wf=`#if defined( RE_IndirectDiffuse )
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
#endif`,Ef=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,bf=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Tf=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Af=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Cf=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Rf=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Pf=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,If=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Df=`#if defined( USE_POINTS_UV )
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
#endif`,Lf=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Uf=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Nf=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Ff=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,kf=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Of=`#ifdef USE_MORPHTARGETS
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
#endif`,Bf=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,zf=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Hf=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Vf=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Gf=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Wf=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Xf=`#ifdef USE_NORMALMAP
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
#endif`,qf=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Yf=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,$f=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Kf=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,jf=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Zf=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Jf=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Qf=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ep=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,tp=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,np=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,ip=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,sp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,rp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,ap=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,op=`float getShadowMask() {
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
}`,lp=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,cp=`#ifdef USE_SKINNING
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
#endif`,hp=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,up=`#ifdef USE_SKINNING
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
#endif`,dp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,fp=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,pp=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,mp=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,gp=`#ifdef USE_TRANSMISSION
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
#endif`,xp=`#ifdef USE_TRANSMISSION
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
#endif`,_p=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,vp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,yp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Mp=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const Sp=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,wp=`uniform sampler2D t2D;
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
}`,Ep=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,bp=`#ifdef ENVMAP_TYPE_CUBE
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
}`,Tp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ap=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Cp=`#include <common>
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
}`,Rp=`#if DEPTH_PACKING == 3200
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
}`,Pp=`#define DISTANCE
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
}`,Ip=`#define DISTANCE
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
}`,Dp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Lp=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Up=`uniform float scale;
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
}`,Np=`uniform vec3 diffuse;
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
}`,Fp=`#include <common>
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
}`,kp=`uniform vec3 diffuse;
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
}`,Op=`#define LAMBERT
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
}`,Bp=`#define LAMBERT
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
}`,zp=`#define MATCAP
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
}`,Hp=`#define MATCAP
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
}`,Vp=`#define NORMAL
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
}`,Gp=`#define NORMAL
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
}`,Wp=`#define PHONG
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
}`,Xp=`#define PHONG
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
}`,qp=`#define STANDARD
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
}`,Yp=`#define STANDARD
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
}`,$p=`#define TOON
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
}`,Kp=`#define TOON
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
}`,jp=`uniform float size;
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
}`,Zp=`uniform vec3 diffuse;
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
}`,Jp=`#include <common>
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
}`,Qp=`uniform vec3 color;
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
}`,em=`uniform float rotation;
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
}`,tm=`uniform vec3 diffuse;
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
}`,Oe={alphahash_fragment:Sd,alphahash_pars_fragment:wd,alphamap_fragment:Ed,alphamap_pars_fragment:bd,alphatest_fragment:Td,alphatest_pars_fragment:Ad,aomap_fragment:Cd,aomap_pars_fragment:Rd,batching_pars_vertex:Pd,batching_vertex:Id,begin_vertex:Dd,beginnormal_vertex:Ld,bsdfs:Ud,iridescence_fragment:Nd,bumpmap_pars_fragment:Fd,clipping_planes_fragment:kd,clipping_planes_pars_fragment:Od,clipping_planes_pars_vertex:Bd,clipping_planes_vertex:zd,color_fragment:Hd,color_pars_fragment:Vd,color_pars_vertex:Gd,color_vertex:Wd,common:Xd,cube_uv_reflection_fragment:qd,defaultnormal_vertex:Yd,displacementmap_pars_vertex:$d,displacementmap_vertex:Kd,emissivemap_fragment:jd,emissivemap_pars_fragment:Zd,colorspace_fragment:Jd,colorspace_pars_fragment:Qd,envmap_fragment:ef,envmap_common_pars_fragment:tf,envmap_pars_fragment:nf,envmap_pars_vertex:sf,envmap_physical_pars_fragment:mf,envmap_vertex:rf,fog_vertex:af,fog_pars_vertex:of,fog_fragment:lf,fog_pars_fragment:cf,gradientmap_pars_fragment:hf,lightmap_pars_fragment:uf,lights_lambert_fragment:df,lights_lambert_pars_fragment:ff,lights_pars_begin:pf,lights_toon_fragment:gf,lights_toon_pars_fragment:xf,lights_phong_fragment:_f,lights_phong_pars_fragment:vf,lights_physical_fragment:yf,lights_physical_pars_fragment:Mf,lights_fragment_begin:Sf,lights_fragment_maps:wf,lights_fragment_end:Ef,logdepthbuf_fragment:bf,logdepthbuf_pars_fragment:Tf,logdepthbuf_pars_vertex:Af,logdepthbuf_vertex:Cf,map_fragment:Rf,map_pars_fragment:Pf,map_particle_fragment:If,map_particle_pars_fragment:Df,metalnessmap_fragment:Lf,metalnessmap_pars_fragment:Uf,morphinstance_vertex:Nf,morphcolor_vertex:Ff,morphnormal_vertex:kf,morphtarget_pars_vertex:Of,morphtarget_vertex:Bf,normal_fragment_begin:zf,normal_fragment_maps:Hf,normal_pars_fragment:Vf,normal_pars_vertex:Gf,normal_vertex:Wf,normalmap_pars_fragment:Xf,clearcoat_normal_fragment_begin:qf,clearcoat_normal_fragment_maps:Yf,clearcoat_pars_fragment:$f,iridescence_pars_fragment:Kf,opaque_fragment:jf,packing:Zf,premultiplied_alpha_fragment:Jf,project_vertex:Qf,dithering_fragment:ep,dithering_pars_fragment:tp,roughnessmap_fragment:np,roughnessmap_pars_fragment:ip,shadowmap_pars_fragment:sp,shadowmap_pars_vertex:rp,shadowmap_vertex:ap,shadowmask_pars_fragment:op,skinbase_vertex:lp,skinning_pars_vertex:cp,skinning_vertex:hp,skinnormal_vertex:up,specularmap_fragment:dp,specularmap_pars_fragment:fp,tonemapping_fragment:pp,tonemapping_pars_fragment:mp,transmission_fragment:gp,transmission_pars_fragment:xp,uv_pars_fragment:_p,uv_pars_vertex:vp,uv_vertex:yp,worldpos_vertex:Mp,background_vert:Sp,background_frag:wp,backgroundCube_vert:Ep,backgroundCube_frag:bp,cube_vert:Tp,cube_frag:Ap,depth_vert:Cp,depth_frag:Rp,distanceRGBA_vert:Pp,distanceRGBA_frag:Ip,equirect_vert:Dp,equirect_frag:Lp,linedashed_vert:Up,linedashed_frag:Np,meshbasic_vert:Fp,meshbasic_frag:kp,meshlambert_vert:Op,meshlambert_frag:Bp,meshmatcap_vert:zp,meshmatcap_frag:Hp,meshnormal_vert:Vp,meshnormal_frag:Gp,meshphong_vert:Wp,meshphong_frag:Xp,meshphysical_vert:qp,meshphysical_frag:Yp,meshtoon_vert:$p,meshtoon_frag:Kp,points_vert:jp,points_frag:Zp,shadow_vert:Jp,shadow_frag:Qp,sprite_vert:em,sprite_frag:tm},le={common:{diffuse:{value:new Be(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Fe},alphaMap:{value:null},alphaMapTransform:{value:new Fe},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Fe}},envmap:{envMap:{value:null},envMapRotation:{value:new Fe},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Fe}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Fe}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Fe},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Fe},normalScale:{value:new Le(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Fe},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Fe}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Fe}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Fe}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Be(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Be(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Fe},alphaTest:{value:0},uvTransform:{value:new Fe}},sprite:{diffuse:{value:new Be(16777215)},opacity:{value:1},center:{value:new Le(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Fe},alphaMap:{value:null},alphaMapTransform:{value:new Fe},alphaTest:{value:0}}},an={basic:{uniforms:Rt([le.common,le.specularmap,le.envmap,le.aomap,le.lightmap,le.fog]),vertexShader:Oe.meshbasic_vert,fragmentShader:Oe.meshbasic_frag},lambert:{uniforms:Rt([le.common,le.specularmap,le.envmap,le.aomap,le.lightmap,le.emissivemap,le.bumpmap,le.normalmap,le.displacementmap,le.fog,le.lights,{emissive:{value:new Be(0)}}]),vertexShader:Oe.meshlambert_vert,fragmentShader:Oe.meshlambert_frag},phong:{uniforms:Rt([le.common,le.specularmap,le.envmap,le.aomap,le.lightmap,le.emissivemap,le.bumpmap,le.normalmap,le.displacementmap,le.fog,le.lights,{emissive:{value:new Be(0)},specular:{value:new Be(1118481)},shininess:{value:30}}]),vertexShader:Oe.meshphong_vert,fragmentShader:Oe.meshphong_frag},standard:{uniforms:Rt([le.common,le.envmap,le.aomap,le.lightmap,le.emissivemap,le.bumpmap,le.normalmap,le.displacementmap,le.roughnessmap,le.metalnessmap,le.fog,le.lights,{emissive:{value:new Be(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Oe.meshphysical_vert,fragmentShader:Oe.meshphysical_frag},toon:{uniforms:Rt([le.common,le.aomap,le.lightmap,le.emissivemap,le.bumpmap,le.normalmap,le.displacementmap,le.gradientmap,le.fog,le.lights,{emissive:{value:new Be(0)}}]),vertexShader:Oe.meshtoon_vert,fragmentShader:Oe.meshtoon_frag},matcap:{uniforms:Rt([le.common,le.bumpmap,le.normalmap,le.displacementmap,le.fog,{matcap:{value:null}}]),vertexShader:Oe.meshmatcap_vert,fragmentShader:Oe.meshmatcap_frag},points:{uniforms:Rt([le.points,le.fog]),vertexShader:Oe.points_vert,fragmentShader:Oe.points_frag},dashed:{uniforms:Rt([le.common,le.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Oe.linedashed_vert,fragmentShader:Oe.linedashed_frag},depth:{uniforms:Rt([le.common,le.displacementmap]),vertexShader:Oe.depth_vert,fragmentShader:Oe.depth_frag},normal:{uniforms:Rt([le.common,le.bumpmap,le.normalmap,le.displacementmap,{opacity:{value:1}}]),vertexShader:Oe.meshnormal_vert,fragmentShader:Oe.meshnormal_frag},sprite:{uniforms:Rt([le.sprite,le.fog]),vertexShader:Oe.sprite_vert,fragmentShader:Oe.sprite_frag},background:{uniforms:{uvTransform:{value:new Fe},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Oe.background_vert,fragmentShader:Oe.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Fe}},vertexShader:Oe.backgroundCube_vert,fragmentShader:Oe.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Oe.cube_vert,fragmentShader:Oe.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Oe.equirect_vert,fragmentShader:Oe.equirect_frag},distanceRGBA:{uniforms:Rt([le.common,le.displacementmap,{referencePosition:{value:new z},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Oe.distanceRGBA_vert,fragmentShader:Oe.distanceRGBA_frag},shadow:{uniforms:Rt([le.lights,le.fog,{color:{value:new Be(0)},opacity:{value:1}}]),vertexShader:Oe.shadow_vert,fragmentShader:Oe.shadow_frag}};an.physical={uniforms:Rt([an.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Fe},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Fe},clearcoatNormalScale:{value:new Le(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Fe},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Fe},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Fe},sheen:{value:0},sheenColor:{value:new Be(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Fe},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Fe},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Fe},transmissionSamplerSize:{value:new Le},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Fe},attenuationDistance:{value:0},attenuationColor:{value:new Be(0)},specularColor:{value:new Be(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Fe},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Fe},anisotropyVector:{value:new Le},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Fe}}]),vertexShader:Oe.meshphysical_vert,fragmentShader:Oe.meshphysical_frag};const Hs={r:0,b:0,g:0},Kn=new un,nm=new tt;function im(s,e,t,n,i,r,o){const a=new Be(0);let l=r===!0?0:1,c,h,u=null,d=0,p=null;function g(S){let M=S.isScene===!0?S.background:null;return M&&M.isTexture&&(M=(S.backgroundBlurriness>0?t:e).get(M)),M}function x(S){let M=!1;const _=g(S);_===null?f(a,l):_&&_.isColor&&(f(_,1),M=!0);const R=s.xr.getEnvironmentBlendMode();R==="additive"?n.buffers.color.setClear(0,0,0,1,o):R==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(s.autoClear||M)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function m(S,M){const _=g(M);_&&(_.isCubeTexture||_.mapping===fr)?(h===void 0&&(h=new Ve(new Ut(1,1,1),new En({name:"BackgroundCubeMaterial",uniforms:Gi(an.backgroundCube.uniforms),vertexShader:an.backgroundCube.vertexShader,fragmentShader:an.backgroundCube.fragmentShader,side:Ft,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(R,b,T){this.matrixWorld.copyPosition(T.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(h)),Kn.copy(M.backgroundRotation),Kn.x*=-1,Kn.y*=-1,Kn.z*=-1,_.isCubeTexture&&_.isRenderTargetTexture===!1&&(Kn.y*=-1,Kn.z*=-1),h.material.uniforms.envMap.value=_,h.material.uniforms.flipEnvMap.value=_.isCubeTexture&&_.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=M.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(nm.makeRotationFromEuler(Kn)),h.material.toneMapped=Ye.getTransfer(_.colorSpace)!==Qe,(u!==_||d!==_.version||p!==s.toneMapping)&&(h.material.needsUpdate=!0,u=_,d=_.version,p=s.toneMapping),h.layers.enableAll(),S.unshift(h,h.geometry,h.material,0,0,null)):_&&_.isTexture&&(c===void 0&&(c=new Ve(new tn(2,2),new En({name:"BackgroundMaterial",uniforms:Gi(an.background.uniforms),vertexShader:an.background.vertexShader,fragmentShader:an.background.fragmentShader,side:Vn,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(c)),c.material.uniforms.t2D.value=_,c.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,c.material.toneMapped=Ye.getTransfer(_.colorSpace)!==Qe,_.matrixAutoUpdate===!0&&_.updateMatrix(),c.material.uniforms.uvTransform.value.copy(_.matrix),(u!==_||d!==_.version||p!==s.toneMapping)&&(c.material.needsUpdate=!0,u=_,d=_.version,p=s.toneMapping),c.layers.enableAll(),S.unshift(c,c.geometry,c.material,0,0,null))}function f(S,M){S.getRGB(Hs,Th(s)),n.buffers.color.setClear(Hs.r,Hs.g,Hs.b,M,o)}return{getClearColor:function(){return a},setClearColor:function(S,M=1){a.set(S),l=M,f(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(S){l=S,f(a,l)},render:x,addToRenderList:m}}function sm(s,e){const t=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=d(null);let r=i,o=!1;function a(y,A,I,D,U){let G=!1;const H=u(D,I,A);r!==H&&(r=H,c(r.object)),G=p(y,D,I,U),G&&g(y,D,I,U),U!==null&&e.update(U,s.ELEMENT_ARRAY_BUFFER),(G||o)&&(o=!1,_(y,A,I,D),U!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,e.get(U).buffer))}function l(){return s.createVertexArray()}function c(y){return s.bindVertexArray(y)}function h(y){return s.deleteVertexArray(y)}function u(y,A,I){const D=I.wireframe===!0;let U=n[y.id];U===void 0&&(U={},n[y.id]=U);let G=U[A.id];G===void 0&&(G={},U[A.id]=G);let H=G[D];return H===void 0&&(H=d(l()),G[D]=H),H}function d(y){const A=[],I=[],D=[];for(let U=0;U<t;U++)A[U]=0,I[U]=0,D[U]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:A,enabledAttributes:I,attributeDivisors:D,object:y,attributes:{},index:null}}function p(y,A,I,D){const U=r.attributes,G=A.attributes;let H=0;const Y=I.getAttributes();for(const B in Y)if(Y[B].location>=0){const re=U[B];let ae=G[B];if(ae===void 0&&(B==="instanceMatrix"&&y.instanceMatrix&&(ae=y.instanceMatrix),B==="instanceColor"&&y.instanceColor&&(ae=y.instanceColor)),re===void 0||re.attribute!==ae||ae&&re.data!==ae.data)return!0;H++}return r.attributesNum!==H||r.index!==D}function g(y,A,I,D){const U={},G=A.attributes;let H=0;const Y=I.getAttributes();for(const B in Y)if(Y[B].location>=0){let re=G[B];re===void 0&&(B==="instanceMatrix"&&y.instanceMatrix&&(re=y.instanceMatrix),B==="instanceColor"&&y.instanceColor&&(re=y.instanceColor));const ae={};ae.attribute=re,re&&re.data&&(ae.data=re.data),U[B]=ae,H++}r.attributes=U,r.attributesNum=H,r.index=D}function x(){const y=r.newAttributes;for(let A=0,I=y.length;A<I;A++)y[A]=0}function m(y){f(y,0)}function f(y,A){const I=r.newAttributes,D=r.enabledAttributes,U=r.attributeDivisors;I[y]=1,D[y]===0&&(s.enableVertexAttribArray(y),D[y]=1),U[y]!==A&&(s.vertexAttribDivisor(y,A),U[y]=A)}function S(){const y=r.newAttributes,A=r.enabledAttributes;for(let I=0,D=A.length;I<D;I++)A[I]!==y[I]&&(s.disableVertexAttribArray(I),A[I]=0)}function M(y,A,I,D,U,G,H){H===!0?s.vertexAttribIPointer(y,A,I,U,G):s.vertexAttribPointer(y,A,I,D,U,G)}function _(y,A,I,D){x();const U=D.attributes,G=I.getAttributes(),H=A.defaultAttributeValues;for(const Y in G){const B=G[Y];if(B.location>=0){let ne=U[Y];if(ne===void 0&&(Y==="instanceMatrix"&&y.instanceMatrix&&(ne=y.instanceMatrix),Y==="instanceColor"&&y.instanceColor&&(ne=y.instanceColor)),ne!==void 0){const re=ne.normalized,ae=ne.itemSize,Me=e.get(ne);if(Me===void 0)continue;const $=Me.buffer,L=Me.type,V=Me.bytesPerElement,J=L===s.INT||L===s.UNSIGNED_INT||ne.gpuType===Fo;if(ne.isInterleavedBufferAttribute){const Z=ne.data,oe=Z.stride,he=ne.offset;if(Z.isInstancedInterleavedBuffer){for(let Se=0;Se<B.locationSize;Se++)f(B.location+Se,Z.meshPerAttribute);y.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=Z.meshPerAttribute*Z.count)}else for(let Se=0;Se<B.locationSize;Se++)m(B.location+Se);s.bindBuffer(s.ARRAY_BUFFER,$);for(let Se=0;Se<B.locationSize;Se++)M(B.location+Se,ae/B.locationSize,L,re,oe*V,(he+ae/B.locationSize*Se)*V,J)}else{if(ne.isInstancedBufferAttribute){for(let Z=0;Z<B.locationSize;Z++)f(B.location+Z,ne.meshPerAttribute);y.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=ne.meshPerAttribute*ne.count)}else for(let Z=0;Z<B.locationSize;Z++)m(B.location+Z);s.bindBuffer(s.ARRAY_BUFFER,$);for(let Z=0;Z<B.locationSize;Z++)M(B.location+Z,ae/B.locationSize,L,re,ae*V,ae/B.locationSize*Z*V,J)}}else if(H!==void 0){const re=H[Y];if(re!==void 0)switch(re.length){case 2:s.vertexAttrib2fv(B.location,re);break;case 3:s.vertexAttrib3fv(B.location,re);break;case 4:s.vertexAttrib4fv(B.location,re);break;default:s.vertexAttrib1fv(B.location,re)}}}}S()}function R(){C();for(const y in n){const A=n[y];for(const I in A){const D=A[I];for(const U in D)h(D[U].object),delete D[U];delete A[I]}delete n[y]}}function b(y){if(n[y.id]===void 0)return;const A=n[y.id];for(const I in A){const D=A[I];for(const U in D)h(D[U].object),delete D[U];delete A[I]}delete n[y.id]}function T(y){for(const A in n){const I=n[A];if(I[y.id]===void 0)continue;const D=I[y.id];for(const U in D)h(D[U].object),delete D[U];delete I[y.id]}}function C(){v(),o=!0,r!==i&&(r=i,c(r.object))}function v(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:a,reset:C,resetDefaultState:v,dispose:R,releaseStatesOfGeometry:b,releaseStatesOfProgram:T,initAttributes:x,enableAttribute:m,disableUnusedAttributes:S}}function rm(s,e,t){let n;function i(c){n=c}function r(c,h){s.drawArrays(n,c,h),t.update(h,n,1)}function o(c,h,u){u!==0&&(s.drawArraysInstanced(n,c,h,u),t.update(h,n,u))}function a(c,h,u){if(u===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,h,0,u);let p=0;for(let g=0;g<u;g++)p+=h[g];t.update(p,n,1)}function l(c,h,u,d){if(u===0)return;const p=e.get("WEBGL_multi_draw");if(p===null)for(let g=0;g<c.length;g++)o(c[g],h[g],d[g]);else{p.multiDrawArraysInstancedWEBGL(n,c,0,h,0,d,0,u);let g=0;for(let x=0;x<u;x++)g+=h[x]*d[x];t.update(g,n,1)}}this.setMode=i,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=l}function am(s,e,t,n){let i;function r(){if(i!==void 0)return i;if(e.has("EXT_texture_filter_anisotropic")===!0){const T=e.get("EXT_texture_filter_anisotropic");i=s.getParameter(T.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(T){return!(T!==$t&&n.convert(T)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(T){const C=T===_s&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(T!==wn&&n.convert(T)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE)&&T!==cn&&!C)}function l(T){if(T==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";T="mediump"}return T==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp";const h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const u=t.logarithmicDepthBuffer===!0,d=t.reverseDepthBuffer===!0&&e.has("EXT_clip_control"),p=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),g=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=s.getParameter(s.MAX_TEXTURE_SIZE),m=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),f=s.getParameter(s.MAX_VERTEX_ATTRIBS),S=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),M=s.getParameter(s.MAX_VARYING_VECTORS),_=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),R=g>0,b=s.getParameter(s.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:u,reverseDepthBuffer:d,maxTextures:p,maxVertexTextures:g,maxTextureSize:x,maxCubemapSize:m,maxAttributes:f,maxVertexUniforms:S,maxVaryings:M,maxFragmentUniforms:_,vertexTextures:R,maxSamples:b}}function om(s){const e=this;let t=null,n=0,i=!1,r=!1;const o=new Zn,a=new Fe,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){const p=u.length!==0||d||n!==0||i;return i=d,n=u.length,p},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){t=h(u,d,0)},this.setState=function(u,d,p){const g=u.clippingPlanes,x=u.clipIntersection,m=u.clipShadows,f=s.get(u);if(!i||g===null||g.length===0||r&&!m)r?h(null):c();else{const S=r?0:n,M=S*4;let _=f.clippingState||null;l.value=_,_=h(g,d,M,p);for(let R=0;R!==M;++R)_[R]=t[R];f.clippingState=_,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=S}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(u,d,p,g){const x=u!==null?u.length:0;let m=null;if(x!==0){if(m=l.value,g!==!0||m===null){const f=p+x*4,S=d.matrixWorldInverse;a.getNormalMatrix(S),(m===null||m.length<f)&&(m=new Float32Array(f));for(let M=0,_=p;M!==x;++M,_+=4)o.copy(u[M]).applyMatrix4(S,a),o.normal.toArray(m,_),m[_+3]=o.constant}l.value=m,l.needsUpdate=!0}return e.numPlanes=x,e.numIntersection=0,m}}function lm(s){let e=new WeakMap;function t(o,a){return a===Ba?o.mapping=Oi:a===za&&(o.mapping=Bi),o}function n(o){if(o&&o.isTexture){const a=o.mapping;if(a===Ba||a===za)if(e.has(o)){const l=e.get(o).texture;return t(l,o.mapping)}else{const l=o.image;if(l&&l.height>0){const c=new _d(l.height);return c.fromEquirectangularTexture(s,o),e.set(o,c),o.addEventListener("dispose",i),t(c.texture,o.mapping)}else return null}}return o}function i(o){const a=o.target;a.removeEventListener("dispose",i);const l=e.get(a);l!==void 0&&(e.delete(a),l.dispose())}function r(){e=new WeakMap}return{get:n,dispose:r}}class Ph extends Ah{constructor(e=-1,t=1,n=1,i=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=i,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,i,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2;let r=n-e,o=n+e,a=i+t,l=i-t;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}const Di=4,Il=[.125,.215,.35,.446,.526,.582],ei=20,Wr=new Ph,Dl=new Be;let Xr=null,qr=0,Yr=0,$r=!1;const Jn=(1+Math.sqrt(5))/2,Ei=1/Jn,Ll=[new z(-Jn,Ei,0),new z(Jn,Ei,0),new z(-Ei,0,Jn),new z(Ei,0,Jn),new z(0,Jn,-Ei),new z(0,Jn,Ei),new z(-1,1,-1),new z(1,1,-1),new z(-1,1,1),new z(1,1,1)];class Ul{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,n=.1,i=100){Xr=this._renderer.getRenderTarget(),qr=this._renderer.getActiveCubeFace(),Yr=this._renderer.getActiveMipmapLevel(),$r=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(e,n,i,r),t>0&&this._blur(r,0,0,t),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=kl(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Fl(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(Xr,qr,Yr),this._renderer.xr.enabled=$r,e.scissorTest=!1,Vs(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===Oi||e.mapping===Bi?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Xr=this._renderer.getRenderTarget(),qr=this._renderer.getActiveCubeFace(),Yr=this._renderer.getActiveMipmapLevel(),$r=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:Yt,minFilter:Yt,generateMipmaps:!1,type:_s,format:$t,colorSpace:Wi,depthBuffer:!1},i=Nl(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Nl(e,t,n);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=cm(r)),this._blurMaterial=hm(r,e,t)}return i}_compileMaterial(e){const t=new Ve(this._lodPlanes[0],e);this._renderer.compile(t,Wr)}_sceneToCubeUV(e,t,n,i){const a=new Wt(90,1,t,n),l=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],h=this._renderer,u=h.autoClear,d=h.toneMapping;h.getClearColor(Dl),h.toneMapping=zn,h.autoClear=!1;const p=new xt({name:"PMREM.Background",side:Ft,depthWrite:!1,depthTest:!1}),g=new Ve(new Ut,p);let x=!1;const m=e.background;m?m.isColor&&(p.color.copy(m),e.background=null,x=!0):(p.color.copy(Dl),x=!0);for(let f=0;f<6;f++){const S=f%3;S===0?(a.up.set(0,l[f],0),a.lookAt(c[f],0,0)):S===1?(a.up.set(0,0,l[f]),a.lookAt(0,c[f],0)):(a.up.set(0,l[f],0),a.lookAt(0,0,c[f]));const M=this._cubeSize;Vs(i,S*M,f>2?M:0,M,M),h.setRenderTarget(i),x&&h.render(g,a),h.render(e,a)}g.geometry.dispose(),g.material.dispose(),h.toneMapping=d,h.autoClear=u,e.background=m}_textureToCubeUV(e,t){const n=this._renderer,i=e.mapping===Oi||e.mapping===Bi;i?(this._cubemapMaterial===null&&(this._cubemapMaterial=kl()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Fl());const r=i?this._cubemapMaterial:this._equirectMaterial,o=new Ve(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=e;const l=this._cubeSize;Vs(t,0,0,3*l,2*l),n.setRenderTarget(t),n.render(o,Wr)}_applyPMREM(e){const t=this._renderer,n=t.autoClear;t.autoClear=!1;const i=this._lodPlanes.length;for(let r=1;r<i;r++){const o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Ll[(i-r-1)%Ll.length];this._blur(e,r-1,r,o,a)}t.autoClear=n}_blur(e,t,n,i,r){const o=this._pingPongRenderTarget;this._halfBlur(e,o,t,n,i,"latitudinal",r),this._halfBlur(o,e,n,n,i,"longitudinal",r)}_halfBlur(e,t,n,i,r,o,a){const l=this._renderer,c=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,u=new Ve(this._lodPlanes[i],c),d=c.uniforms,p=this._sizeLods[n]-1,g=isFinite(r)?Math.PI/(2*p):2*Math.PI/(2*ei-1),x=r/g,m=isFinite(r)?1+Math.floor(h*x):ei;m>ei&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${ei}`);const f=[];let S=0;for(let T=0;T<ei;++T){const C=T/x,v=Math.exp(-C*C/2);f.push(v),T===0?S+=v:T<m&&(S+=2*v)}for(let T=0;T<f.length;T++)f[T]=f[T]/S;d.envMap.value=e.texture,d.samples.value=m,d.weights.value=f,d.latitudinal.value=o==="latitudinal",a&&(d.poleAxis.value=a);const{_lodMax:M}=this;d.dTheta.value=g,d.mipInt.value=M-n;const _=this._sizeLods[i],R=3*_*(i>M-Di?i-M+Di:0),b=4*(this._cubeSize-_);Vs(t,R,b,3*_,2*_),l.setRenderTarget(t),l.render(u,Wr)}}function cm(s){const e=[],t=[],n=[];let i=s;const r=s-Di+1+Il.length;for(let o=0;o<r;o++){const a=Math.pow(2,i);t.push(a);let l=1/a;o>s-Di?l=Il[o-s+Di-1]:o===0&&(l=0),n.push(l);const c=1/(a-2),h=-c,u=1+c,d=[h,h,u,h,u,u,h,h,u,u,h,u],p=6,g=6,x=3,m=2,f=1,S=new Float32Array(x*g*p),M=new Float32Array(m*g*p),_=new Float32Array(f*g*p);for(let b=0;b<p;b++){const T=b%3*2/3-1,C=b>2?0:-1,v=[T,C,0,T+2/3,C,0,T+2/3,C+1,0,T,C,0,T+2/3,C+1,0,T,C+1,0];S.set(v,x*g*b),M.set(d,m*g*b);const y=[b,b,b,b,b,b];_.set(y,f*g*b)}const R=new At;R.setAttribute("position",new mt(S,x)),R.setAttribute("uv",new mt(M,m)),R.setAttribute("faceIndex",new mt(_,f)),e.push(R),i>Di&&i--}return{lodPlanes:e,sizeLods:t,sigmas:n}}function Nl(s,e,t){const n=new ri(s,e,t);return n.texture.mapping=fr,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Vs(s,e,t,n,i){s.viewport.set(e,t,n,i),s.scissor.set(e,t,n,i)}function hm(s,e,t){const n=new Float32Array(ei),i=new z(0,1,0);return new En({name:"SphericalGaussianBlur",defines:{n:ei,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:Wo(),fragmentShader:`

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
		`,blending:Bn,depthTest:!1,depthWrite:!1})}function Fl(){return new En({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Wo(),fragmentShader:`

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
		`,blending:Bn,depthTest:!1,depthWrite:!1})}function kl(){return new En({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Wo(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Bn,depthTest:!1,depthWrite:!1})}function Wo(){return`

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
	`}function um(s){let e=new WeakMap,t=null;function n(a){if(a&&a.isTexture){const l=a.mapping,c=l===Ba||l===za,h=l===Oi||l===Bi;if(c||h){let u=e.get(a);const d=u!==void 0?u.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==d)return t===null&&(t=new Ul(s)),u=c?t.fromEquirectangular(a,u):t.fromCubemap(a,u),u.texture.pmremVersion=a.pmremVersion,e.set(a,u),u.texture;if(u!==void 0)return u.texture;{const p=a.image;return c&&p&&p.height>0||h&&p&&i(p)?(t===null&&(t=new Ul(s)),u=c?t.fromEquirectangular(a):t.fromCubemap(a),u.texture.pmremVersion=a.pmremVersion,e.set(a,u),a.addEventListener("dispose",r),u.texture):null}}}return a}function i(a){let l=0;const c=6;for(let h=0;h<c;h++)a[h]!==void 0&&l++;return l===c}function r(a){const l=a.target;l.removeEventListener("dispose",r);const c=e.get(l);c!==void 0&&(e.delete(l),c.dispose())}function o(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:n,dispose:o}}function dm(s){const e={};function t(n){if(e[n]!==void 0)return e[n];let i;switch(n){case"WEBGL_depth_texture":i=s.getExtension("WEBGL_depth_texture")||s.getExtension("MOZ_WEBGL_depth_texture")||s.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":i=s.getExtension("EXT_texture_filter_anisotropic")||s.getExtension("MOZ_EXT_texture_filter_anisotropic")||s.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":i=s.getExtension("WEBGL_compressed_texture_s3tc")||s.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":i=s.getExtension("WEBGL_compressed_texture_pvrtc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:i=s.getExtension(n)}return e[n]=i,i}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const i=t(n);return i===null&&us("THREE.WebGLRenderer: "+n+" extension not supported."),i}}}function fm(s,e,t,n){const i={},r=new WeakMap;function o(u){const d=u.target;d.index!==null&&e.remove(d.index);for(const g in d.attributes)e.remove(d.attributes[g]);for(const g in d.morphAttributes){const x=d.morphAttributes[g];for(let m=0,f=x.length;m<f;m++)e.remove(x[m])}d.removeEventListener("dispose",o),delete i[d.id];const p=r.get(d);p&&(e.remove(p),r.delete(d)),n.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,t.memory.geometries--}function a(u,d){return i[d.id]===!0||(d.addEventListener("dispose",o),i[d.id]=!0,t.memory.geometries++),d}function l(u){const d=u.attributes;for(const g in d)e.update(d[g],s.ARRAY_BUFFER);const p=u.morphAttributes;for(const g in p){const x=p[g];for(let m=0,f=x.length;m<f;m++)e.update(x[m],s.ARRAY_BUFFER)}}function c(u){const d=[],p=u.index,g=u.attributes.position;let x=0;if(p!==null){const S=p.array;x=p.version;for(let M=0,_=S.length;M<_;M+=3){const R=S[M+0],b=S[M+1],T=S[M+2];d.push(R,b,b,T,T,R)}}else if(g!==void 0){const S=g.array;x=g.version;for(let M=0,_=S.length/3-1;M<_;M+=3){const R=M+0,b=M+1,T=M+2;d.push(R,b,b,T,T,R)}}else return;const m=new(_h(d)?bh:Eh)(d,1);m.version=x;const f=r.get(u);f&&e.remove(f),r.set(u,m)}function h(u){const d=r.get(u);if(d){const p=u.index;p!==null&&d.version<p.version&&c(u)}else c(u);return r.get(u)}return{get:a,update:l,getWireframeAttribute:h}}function pm(s,e,t){let n;function i(d){n=d}let r,o;function a(d){r=d.type,o=d.bytesPerElement}function l(d,p){s.drawElements(n,p,r,d*o),t.update(p,n,1)}function c(d,p,g){g!==0&&(s.drawElementsInstanced(n,p,r,d*o,g),t.update(p,n,g))}function h(d,p,g){if(g===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,p,0,r,d,0,g);let m=0;for(let f=0;f<g;f++)m+=p[f];t.update(m,n,1)}function u(d,p,g,x){if(g===0)return;const m=e.get("WEBGL_multi_draw");if(m===null)for(let f=0;f<d.length;f++)c(d[f]/o,p[f],x[f]);else{m.multiDrawElementsInstancedWEBGL(n,p,0,r,d,0,x,0,g);let f=0;for(let S=0;S<g;S++)f+=p[S]*x[S];t.update(f,n,1)}}this.setMode=i,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function mm(s){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(t.calls++,o){case s.TRIANGLES:t.triangles+=a*(r/3);break;case s.LINES:t.lines+=a*(r/2);break;case s.LINE_STRIP:t.lines+=a*(r-1);break;case s.LINE_LOOP:t.lines+=a*r;break;case s.POINTS:t.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function i(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:i,update:n}}function gm(s,e,t){const n=new WeakMap,i=new ut;function r(o,a,l){const c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0;let d=n.get(a);if(d===void 0||d.count!==u){let y=function(){C.dispose(),n.delete(a),a.removeEventListener("dispose",y)};var p=y;d!==void 0&&d.texture.dispose();const g=a.morphAttributes.position!==void 0,x=a.morphAttributes.normal!==void 0,m=a.morphAttributes.color!==void 0,f=a.morphAttributes.position||[],S=a.morphAttributes.normal||[],M=a.morphAttributes.color||[];let _=0;g===!0&&(_=1),x===!0&&(_=2),m===!0&&(_=3);let R=a.attributes.position.count*_,b=1;R>e.maxTextureSize&&(b=Math.ceil(R/e.maxTextureSize),R=e.maxTextureSize);const T=new Float32Array(R*b*4*u),C=new yh(T,R,b,u);C.type=cn,C.needsUpdate=!0;const v=_*4;for(let A=0;A<u;A++){const I=f[A],D=S[A],U=M[A],G=R*b*4*A;for(let H=0;H<I.count;H++){const Y=H*v;g===!0&&(i.fromBufferAttribute(I,H),T[G+Y+0]=i.x,T[G+Y+1]=i.y,T[G+Y+2]=i.z,T[G+Y+3]=0),x===!0&&(i.fromBufferAttribute(D,H),T[G+Y+4]=i.x,T[G+Y+5]=i.y,T[G+Y+6]=i.z,T[G+Y+7]=0),m===!0&&(i.fromBufferAttribute(U,H),T[G+Y+8]=i.x,T[G+Y+9]=i.y,T[G+Y+10]=i.z,T[G+Y+11]=U.itemSize===4?i.w:1)}}d={count:u,texture:C,size:new Le(R,b)},n.set(a,d),a.addEventListener("dispose",y)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",o.morphTexture,t);else{let g=0;for(let m=0;m<c.length;m++)g+=c[m];const x=a.morphTargetsRelative?1:1-g;l.getUniforms().setValue(s,"morphTargetBaseInfluence",x),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(s,"morphTargetsTextureSize",d.size)}return{update:r}}function xm(s,e,t,n){let i=new WeakMap;function r(l){const c=n.render.frame,h=l.geometry,u=e.get(l,h);if(i.get(u)!==c&&(e.update(u),i.set(u,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),i.get(l)!==c&&(t.update(l.instanceMatrix,s.ARRAY_BUFFER),l.instanceColor!==null&&t.update(l.instanceColor,s.ARRAY_BUFFER),i.set(l,c))),l.isSkinnedMesh){const d=l.skeleton;i.get(d)!==c&&(d.update(),i.set(d,c))}return u}function o(){i=new WeakMap}function a(l){const c=l.target;c.removeEventListener("dispose",a),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:r,dispose:o}}class Ih extends wt{constructor(e,t,n,i,r,o,a,l,c,h=Li){if(h!==Li&&h!==Vi)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===Li&&(n=si),n===void 0&&h===Vi&&(n=Hi),super(null,i,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.image={width:e,height:t},this.magFilter=a!==void 0?a:ct,this.minFilter=l!==void 0?l:ct,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}}const Dh=new wt,Ol=new Ih(1,1),Lh=new yh,Uh=new nd,Nh=new Ch,Bl=[],zl=[],Hl=new Float32Array(16),Vl=new Float32Array(9),Gl=new Float32Array(4);function Yi(s,e,t){const n=s[0];if(n<=0||n>0)return s;const i=e*t;let r=Bl[i];if(r===void 0&&(r=new Float32Array(i),Bl[i]=r),e!==0){n.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,s[o].toArray(r,a)}return r}function _t(s,e){if(s.length!==e.length)return!1;for(let t=0,n=s.length;t<n;t++)if(s[t]!==e[t])return!1;return!0}function vt(s,e){for(let t=0,n=e.length;t<n;t++)s[t]=e[t]}function mr(s,e){let t=zl[e];t===void 0&&(t=new Int32Array(e),zl[e]=t);for(let n=0;n!==e;++n)t[n]=s.allocateTextureUnit();return t}function _m(s,e){const t=this.cache;t[0]!==e&&(s.uniform1f(this.addr,e),t[0]=e)}function vm(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(s.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(_t(t,e))return;s.uniform2fv(this.addr,e),vt(t,e)}}function ym(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(s.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(s.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(_t(t,e))return;s.uniform3fv(this.addr,e),vt(t,e)}}function Mm(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(s.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(_t(t,e))return;s.uniform4fv(this.addr,e),vt(t,e)}}function Sm(s,e){const t=this.cache,n=e.elements;if(n===void 0){if(_t(t,e))return;s.uniformMatrix2fv(this.addr,!1,e),vt(t,e)}else{if(_t(t,n))return;Gl.set(n),s.uniformMatrix2fv(this.addr,!1,Gl),vt(t,n)}}function wm(s,e){const t=this.cache,n=e.elements;if(n===void 0){if(_t(t,e))return;s.uniformMatrix3fv(this.addr,!1,e),vt(t,e)}else{if(_t(t,n))return;Vl.set(n),s.uniformMatrix3fv(this.addr,!1,Vl),vt(t,n)}}function Em(s,e){const t=this.cache,n=e.elements;if(n===void 0){if(_t(t,e))return;s.uniformMatrix4fv(this.addr,!1,e),vt(t,e)}else{if(_t(t,n))return;Hl.set(n),s.uniformMatrix4fv(this.addr,!1,Hl),vt(t,n)}}function bm(s,e){const t=this.cache;t[0]!==e&&(s.uniform1i(this.addr,e),t[0]=e)}function Tm(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(s.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(_t(t,e))return;s.uniform2iv(this.addr,e),vt(t,e)}}function Am(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(s.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(_t(t,e))return;s.uniform3iv(this.addr,e),vt(t,e)}}function Cm(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(s.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(_t(t,e))return;s.uniform4iv(this.addr,e),vt(t,e)}}function Rm(s,e){const t=this.cache;t[0]!==e&&(s.uniform1ui(this.addr,e),t[0]=e)}function Pm(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(s.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(_t(t,e))return;s.uniform2uiv(this.addr,e),vt(t,e)}}function Im(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(s.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(_t(t,e))return;s.uniform3uiv(this.addr,e),vt(t,e)}}function Dm(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(s.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(_t(t,e))return;s.uniform4uiv(this.addr,e),vt(t,e)}}function Lm(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?(Ol.compareFunction=xh,r=Ol):r=Dh,t.setTexture2D(e||r,i)}function Um(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),t.setTexture3D(e||Uh,i)}function Nm(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),t.setTextureCube(e||Nh,i)}function Fm(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),t.setTexture2DArray(e||Lh,i)}function km(s){switch(s){case 5126:return _m;case 35664:return vm;case 35665:return ym;case 35666:return Mm;case 35674:return Sm;case 35675:return wm;case 35676:return Em;case 5124:case 35670:return bm;case 35667:case 35671:return Tm;case 35668:case 35672:return Am;case 35669:case 35673:return Cm;case 5125:return Rm;case 36294:return Pm;case 36295:return Im;case 36296:return Dm;case 35678:case 36198:case 36298:case 36306:case 35682:return Lm;case 35679:case 36299:case 36307:return Um;case 35680:case 36300:case 36308:case 36293:return Nm;case 36289:case 36303:case 36311:case 36292:return Fm}}function Om(s,e){s.uniform1fv(this.addr,e)}function Bm(s,e){const t=Yi(e,this.size,2);s.uniform2fv(this.addr,t)}function zm(s,e){const t=Yi(e,this.size,3);s.uniform3fv(this.addr,t)}function Hm(s,e){const t=Yi(e,this.size,4);s.uniform4fv(this.addr,t)}function Vm(s,e){const t=Yi(e,this.size,4);s.uniformMatrix2fv(this.addr,!1,t)}function Gm(s,e){const t=Yi(e,this.size,9);s.uniformMatrix3fv(this.addr,!1,t)}function Wm(s,e){const t=Yi(e,this.size,16);s.uniformMatrix4fv(this.addr,!1,t)}function Xm(s,e){s.uniform1iv(this.addr,e)}function qm(s,e){s.uniform2iv(this.addr,e)}function Ym(s,e){s.uniform3iv(this.addr,e)}function $m(s,e){s.uniform4iv(this.addr,e)}function Km(s,e){s.uniform1uiv(this.addr,e)}function jm(s,e){s.uniform2uiv(this.addr,e)}function Zm(s,e){s.uniform3uiv(this.addr,e)}function Jm(s,e){s.uniform4uiv(this.addr,e)}function Qm(s,e,t){const n=this.cache,i=e.length,r=mr(t,i);_t(n,r)||(s.uniform1iv(this.addr,r),vt(n,r));for(let o=0;o!==i;++o)t.setTexture2D(e[o]||Dh,r[o])}function eg(s,e,t){const n=this.cache,i=e.length,r=mr(t,i);_t(n,r)||(s.uniform1iv(this.addr,r),vt(n,r));for(let o=0;o!==i;++o)t.setTexture3D(e[o]||Uh,r[o])}function tg(s,e,t){const n=this.cache,i=e.length,r=mr(t,i);_t(n,r)||(s.uniform1iv(this.addr,r),vt(n,r));for(let o=0;o!==i;++o)t.setTextureCube(e[o]||Nh,r[o])}function ng(s,e,t){const n=this.cache,i=e.length,r=mr(t,i);_t(n,r)||(s.uniform1iv(this.addr,r),vt(n,r));for(let o=0;o!==i;++o)t.setTexture2DArray(e[o]||Lh,r[o])}function ig(s){switch(s){case 5126:return Om;case 35664:return Bm;case 35665:return zm;case 35666:return Hm;case 35674:return Vm;case 35675:return Gm;case 35676:return Wm;case 5124:case 35670:return Xm;case 35667:case 35671:return qm;case 35668:case 35672:return Ym;case 35669:case 35673:return $m;case 5125:return Km;case 36294:return jm;case 36295:return Zm;case 36296:return Jm;case 35678:case 36198:case 36298:case 36306:case 35682:return Qm;case 35679:case 36299:case 36307:return eg;case 35680:case 36300:case 36308:case 36293:return tg;case 36289:case 36303:case 36311:case 36292:return ng}}class sg{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=km(t.type)}}class rg{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=ig(t.type)}}class ag{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const i=this.seq;for(let r=0,o=i.length;r!==o;++r){const a=i[r];a.setValue(e,t[a.id],n)}}}const Kr=/(\w+)(\])?(\[|\.)?/g;function Wl(s,e){s.seq.push(e),s.map[e.id]=e}function og(s,e,t){const n=s.name,i=n.length;for(Kr.lastIndex=0;;){const r=Kr.exec(n),o=Kr.lastIndex;let a=r[1];const l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===i){Wl(t,c===void 0?new sg(a,s,e):new rg(a,s,e));break}else{let u=t.map[a];u===void 0&&(u=new ag(a),Wl(t,u)),t=u}}}class rr{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let i=0;i<n;++i){const r=e.getActiveUniform(t,i),o=e.getUniformLocation(t,r.name);og(r,o,this)}}setValue(e,t,n,i){const r=this.map[t];r!==void 0&&r.setValue(e,n,i)}setOptional(e,t,n){const i=t[n];i!==void 0&&this.setValue(e,n,i)}static upload(e,t,n,i){for(let r=0,o=t.length;r!==o;++r){const a=t[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,i)}}static seqWithValue(e,t){const n=[];for(let i=0,r=e.length;i!==r;++i){const o=e[i];o.id in t&&n.push(o)}return n}}function Xl(s,e,t){const n=s.createShader(e);return s.shaderSource(n,t),s.compileShader(n),n}const lg=37297;let cg=0;function hg(s,e){const t=s.split(`
`),n=[],i=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=i;o<r;o++){const a=o+1;n.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return n.join(`
`)}const ql=new Fe;function ug(s){Ye._getMatrix(ql,Ye.workingColorSpace,s);const e=`mat3( ${ql.elements.map(t=>t.toFixed(4))} )`;switch(Ye.getTransfer(s)){case pr:return[e,"LinearTransferOETF"];case Qe:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",s),[e,"LinearTransferOETF"]}}function Yl(s,e,t){const n=s.getShaderParameter(e,s.COMPILE_STATUS),i=s.getShaderInfoLog(e).trim();if(n&&i==="")return"";const r=/ERROR: 0:(\d+)/.exec(i);if(r){const o=parseInt(r[1]);return t.toUpperCase()+`

`+i+`

`+hg(s.getShaderSource(e),o)}else return i}function dg(s,e){const t=ug(e);return[`vec4 ${s}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}function fg(s,e){let t;switch(e){case Ru:t="Linear";break;case Pu:t="Reinhard";break;case Iu:t="Cineon";break;case Du:t="ACESFilmic";break;case Uu:t="AgX";break;case Nu:t="Neutral";break;case Lu:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+s+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const Gs=new z;function pg(){Ye.getLuminanceCoefficients(Gs);const s=Gs.x.toFixed(4),e=Gs.y.toFixed(4),t=Gs.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function mg(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ds).join(`
`)}function gg(s){const e=[];for(const t in s){const n=s[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function xg(s,e){const t={},n=s.getProgramParameter(e,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const r=s.getActiveAttrib(e,i),o=r.name;let a=1;r.type===s.FLOAT_MAT2&&(a=2),r.type===s.FLOAT_MAT3&&(a=3),r.type===s.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:s.getAttribLocation(e,o),locationSize:a}}return t}function ds(s){return s!==""}function $l(s,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return s.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function Kl(s,e){return s.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const _g=/^[ \t]*#include +<([\w\d./]+)>/gm;function xo(s){return s.replace(_g,yg)}const vg=new Map;function yg(s,e){let t=Oe[e];if(t===void 0){const n=vg.get(e);if(n!==void 0)t=Oe[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,n);else throw new Error("Can not resolve #include <"+e+">")}return xo(t)}const Mg=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function jl(s){return s.replace(Mg,Sg)}function Sg(s,e,t,n){let i="";for(let r=parseInt(e);r<parseInt(t);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function Zl(s){let e=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?e+=`
#define HIGH_PRECISION`:s.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function wg(s){let e="SHADOWMAP_TYPE_BASIC";return s.shadowMapType===rh?e="SHADOWMAP_TYPE_PCF":s.shadowMapType===lu?e="SHADOWMAP_TYPE_PCF_SOFT":s.shadowMapType===yn&&(e="SHADOWMAP_TYPE_VSM"),e}function Eg(s){let e="ENVMAP_TYPE_CUBE";if(s.envMap)switch(s.envMapMode){case Oi:case Bi:e="ENVMAP_TYPE_CUBE";break;case fr:e="ENVMAP_TYPE_CUBE_UV";break}return e}function bg(s){let e="ENVMAP_MODE_REFLECTION";if(s.envMap)switch(s.envMapMode){case Bi:e="ENVMAP_MODE_REFRACTION";break}return e}function Tg(s){let e="ENVMAP_BLENDING_NONE";if(s.envMap)switch(s.combine){case No:e="ENVMAP_BLENDING_MULTIPLY";break;case Au:e="ENVMAP_BLENDING_MIX";break;case Cu:e="ENVMAP_BLENDING_ADD";break}return e}function Ag(s){const e=s.envMapCubeUVHeight;if(e===null)return null;const t=Math.log2(e)-2,n=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:n,maxMip:t}}function Cg(s,e,t,n){const i=s.getContext(),r=t.defines;let o=t.vertexShader,a=t.fragmentShader;const l=wg(t),c=Eg(t),h=bg(t),u=Tg(t),d=Ag(t),p=mg(t),g=gg(r),x=i.createProgram();let m,f,S=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(ds).join(`
`),m.length>0&&(m+=`
`),f=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(ds).join(`
`),f.length>0&&(f+=`
`)):(m=[Zl(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ds).join(`
`),f=[Zl(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+u:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==zn?"#define TONE_MAPPING":"",t.toneMapping!==zn?Oe.tonemapping_pars_fragment:"",t.toneMapping!==zn?fg("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Oe.colorspace_pars_fragment,dg("linearToOutputTexel",t.outputColorSpace),pg(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(ds).join(`
`)),o=xo(o),o=$l(o,t),o=Kl(o,t),a=xo(a),a=$l(a,t),a=Kl(a,t),o=jl(o),a=jl(a),t.isRawShaderMaterial!==!0&&(S=`#version 300 es
`,m=[p,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,f=["#define varying in",t.glslVersion===hl?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===hl?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+f);const M=S+m+o,_=S+f+a,R=Xl(i,i.VERTEX_SHADER,M),b=Xl(i,i.FRAGMENT_SHADER,_);i.attachShader(x,R),i.attachShader(x,b),t.index0AttributeName!==void 0?i.bindAttribLocation(x,0,t.index0AttributeName):t.morphTargets===!0&&i.bindAttribLocation(x,0,"position"),i.linkProgram(x);function T(A){if(s.debug.checkShaderErrors){const I=i.getProgramInfoLog(x).trim(),D=i.getShaderInfoLog(R).trim(),U=i.getShaderInfoLog(b).trim();let G=!0,H=!0;if(i.getProgramParameter(x,i.LINK_STATUS)===!1)if(G=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,x,R,b);else{const Y=Yl(i,R,"vertex"),B=Yl(i,b,"fragment");console.error("THREE.WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(x,i.VALIDATE_STATUS)+`

Material Name: `+A.name+`
Material Type: `+A.type+`

Program Info Log: `+I+`
`+Y+`
`+B)}else I!==""?console.warn("THREE.WebGLProgram: Program Info Log:",I):(D===""||U==="")&&(H=!1);H&&(A.diagnostics={runnable:G,programLog:I,vertexShader:{log:D,prefix:m},fragmentShader:{log:U,prefix:f}})}i.deleteShader(R),i.deleteShader(b),C=new rr(i,x),v=xg(i,x)}let C;this.getUniforms=function(){return C===void 0&&T(this),C};let v;this.getAttributes=function(){return v===void 0&&T(this),v};let y=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=i.getProgramParameter(x,lg)),y},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(x),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=cg++,this.cacheKey=e,this.usedTimes=1,this.program=x,this.vertexShader=R,this.fragmentShader=b,this}let Rg=0;class Pg{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const t=e.vertexShader,n=e.fragmentShader,i=this._getShaderStage(t),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(e);return o.has(i)===!1&&(o.add(i),i.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new Ig(e),t.set(e,n)),n}}class Ig{constructor(e){this.id=Rg++,this.code=e,this.usedTimes=0}}function Dg(s,e,t,n,i,r,o){const a=new Sh,l=new Pg,c=new Set,h=[],u=i.logarithmicDepthBuffer,d=i.vertexTextures;let p=i.precision;const g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function x(v){return c.add(v),v===0?"uv":`uv${v}`}function m(v,y,A,I,D){const U=I.fog,G=D.geometry,H=v.isMeshStandardMaterial?I.environment:null,Y=(v.isMeshStandardMaterial?t:e).get(v.envMap||H),B=Y&&Y.mapping===fr?Y.image.height:null,ne=g[v.type];v.precision!==null&&(p=i.getMaxPrecision(v.precision),p!==v.precision&&console.warn("THREE.WebGLProgram.getParameters:",v.precision,"not supported, using",p,"instead."));const re=G.morphAttributes.position||G.morphAttributes.normal||G.morphAttributes.color,ae=re!==void 0?re.length:0;let Me=0;G.morphAttributes.position!==void 0&&(Me=1),G.morphAttributes.normal!==void 0&&(Me=2),G.morphAttributes.color!==void 0&&(Me=3);let $,L,V,J;if(ne){const Ze=an[ne];$=Ze.vertexShader,L=Ze.fragmentShader}else $=v.vertexShader,L=v.fragmentShader,l.update(v),V=l.getVertexShaderID(v),J=l.getFragmentShaderID(v);const Z=s.getRenderTarget(),oe=s.state.buffers.depth.getReversed(),he=D.isInstancedMesh===!0,Se=D.isBatchedMesh===!0,Re=!!v.map,Ae=!!v.matcap,ze=!!Y,F=!!v.aoMap,Ht=!!v.lightMap,Ge=!!v.bumpMap,We=!!v.normalMap,Te=!!v.displacementMap,st=!!v.emissiveMap,be=!!v.metalnessMap,P=!!v.roughnessMap,w=v.anisotropy>0,W=v.clearcoat>0,Q=v.dispersion>0,te=v.iridescence>0,j=v.sheen>0,we=v.transmission>0,ue=w&&!!v.anisotropyMap,me=W&&!!v.clearcoatMap,qe=W&&!!v.clearcoatNormalMap,ie=W&&!!v.clearcoatRoughnessMap,ge=te&&!!v.iridescenceMap,Ce=te&&!!v.iridescenceThicknessMap,Pe=j&&!!v.sheenColorMap,xe=j&&!!v.sheenRoughnessMap,Xe=!!v.specularMap,ke=!!v.specularColorMap,nt=!!v.specularIntensityMap,N=we&&!!v.transmissionMap,ce=we&&!!v.thicknessMap,K=!!v.gradientMap,ee=!!v.alphaMap,pe=v.alphaTest>0,de=!!v.alphaHash,Ue=!!v.extensions;let ht=zn;v.toneMapped&&(Z===null||Z.isXRRenderTarget===!0)&&(ht=s.toneMapping);const Et={shaderID:ne,shaderType:v.type,shaderName:v.name,vertexShader:$,fragmentShader:L,defines:v.defines,customVertexShaderID:V,customFragmentShaderID:J,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:p,batching:Se,batchingColor:Se&&D._colorsTexture!==null,instancing:he,instancingColor:he&&D.instanceColor!==null,instancingMorph:he&&D.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:Z===null?s.outputColorSpace:Z.isXRRenderTarget===!0?Z.texture.colorSpace:Wi,alphaToCoverage:!!v.alphaToCoverage,map:Re,matcap:Ae,envMap:ze,envMapMode:ze&&Y.mapping,envMapCubeUVHeight:B,aoMap:F,lightMap:Ht,bumpMap:Ge,normalMap:We,displacementMap:d&&Te,emissiveMap:st,normalMapObjectSpace:We&&v.normalMapType===Bu,normalMapTangentSpace:We&&v.normalMapType===gh,metalnessMap:be,roughnessMap:P,anisotropy:w,anisotropyMap:ue,clearcoat:W,clearcoatMap:me,clearcoatNormalMap:qe,clearcoatRoughnessMap:ie,dispersion:Q,iridescence:te,iridescenceMap:ge,iridescenceThicknessMap:Ce,sheen:j,sheenColorMap:Pe,sheenRoughnessMap:xe,specularMap:Xe,specularColorMap:ke,specularIntensityMap:nt,transmission:we,transmissionMap:N,thicknessMap:ce,gradientMap:K,opaque:v.transparent===!1&&v.blending===ni&&v.alphaToCoverage===!1,alphaMap:ee,alphaTest:pe,alphaHash:de,combine:v.combine,mapUv:Re&&x(v.map.channel),aoMapUv:F&&x(v.aoMap.channel),lightMapUv:Ht&&x(v.lightMap.channel),bumpMapUv:Ge&&x(v.bumpMap.channel),normalMapUv:We&&x(v.normalMap.channel),displacementMapUv:Te&&x(v.displacementMap.channel),emissiveMapUv:st&&x(v.emissiveMap.channel),metalnessMapUv:be&&x(v.metalnessMap.channel),roughnessMapUv:P&&x(v.roughnessMap.channel),anisotropyMapUv:ue&&x(v.anisotropyMap.channel),clearcoatMapUv:me&&x(v.clearcoatMap.channel),clearcoatNormalMapUv:qe&&x(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ie&&x(v.clearcoatRoughnessMap.channel),iridescenceMapUv:ge&&x(v.iridescenceMap.channel),iridescenceThicknessMapUv:Ce&&x(v.iridescenceThicknessMap.channel),sheenColorMapUv:Pe&&x(v.sheenColorMap.channel),sheenRoughnessMapUv:xe&&x(v.sheenRoughnessMap.channel),specularMapUv:Xe&&x(v.specularMap.channel),specularColorMapUv:ke&&x(v.specularColorMap.channel),specularIntensityMapUv:nt&&x(v.specularIntensityMap.channel),transmissionMapUv:N&&x(v.transmissionMap.channel),thicknessMapUv:ce&&x(v.thicknessMap.channel),alphaMapUv:ee&&x(v.alphaMap.channel),vertexTangents:!!G.attributes.tangent&&(We||w),vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!G.attributes.color&&G.attributes.color.itemSize===4,pointsUvs:D.isPoints===!0&&!!G.attributes.uv&&(Re||ee),fog:!!U,useFog:v.fog===!0,fogExp2:!!U&&U.isFogExp2,flatShading:v.flatShading===!0,sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:u,reverseDepthBuffer:oe,skinning:D.isSkinnedMesh===!0,morphTargets:G.morphAttributes.position!==void 0,morphNormals:G.morphAttributes.normal!==void 0,morphColors:G.morphAttributes.color!==void 0,morphTargetsCount:ae,morphTextureStride:Me,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:v.dithering,shadowMapEnabled:s.shadowMap.enabled&&A.length>0,shadowMapType:s.shadowMap.type,toneMapping:ht,decodeVideoTexture:Re&&v.map.isVideoTexture===!0&&Ye.getTransfer(v.map.colorSpace)===Qe,decodeVideoTextureEmissive:st&&v.emissiveMap.isVideoTexture===!0&&Ye.getTransfer(v.emissiveMap.colorSpace)===Qe,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===Nt,flipSided:v.side===Ft,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:Ue&&v.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ue&&v.extensions.multiDraw===!0||Se)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return Et.vertexUv1s=c.has(1),Et.vertexUv2s=c.has(2),Et.vertexUv3s=c.has(3),c.clear(),Et}function f(v){const y=[];if(v.shaderID?y.push(v.shaderID):(y.push(v.customVertexShaderID),y.push(v.customFragmentShaderID)),v.defines!==void 0)for(const A in v.defines)y.push(A),y.push(v.defines[A]);return v.isRawShaderMaterial===!1&&(S(y,v),M(y,v),y.push(s.outputColorSpace)),y.push(v.customProgramCacheKey),y.join()}function S(v,y){v.push(y.precision),v.push(y.outputColorSpace),v.push(y.envMapMode),v.push(y.envMapCubeUVHeight),v.push(y.mapUv),v.push(y.alphaMapUv),v.push(y.lightMapUv),v.push(y.aoMapUv),v.push(y.bumpMapUv),v.push(y.normalMapUv),v.push(y.displacementMapUv),v.push(y.emissiveMapUv),v.push(y.metalnessMapUv),v.push(y.roughnessMapUv),v.push(y.anisotropyMapUv),v.push(y.clearcoatMapUv),v.push(y.clearcoatNormalMapUv),v.push(y.clearcoatRoughnessMapUv),v.push(y.iridescenceMapUv),v.push(y.iridescenceThicknessMapUv),v.push(y.sheenColorMapUv),v.push(y.sheenRoughnessMapUv),v.push(y.specularMapUv),v.push(y.specularColorMapUv),v.push(y.specularIntensityMapUv),v.push(y.transmissionMapUv),v.push(y.thicknessMapUv),v.push(y.combine),v.push(y.fogExp2),v.push(y.sizeAttenuation),v.push(y.morphTargetsCount),v.push(y.morphAttributeCount),v.push(y.numDirLights),v.push(y.numPointLights),v.push(y.numSpotLights),v.push(y.numSpotLightMaps),v.push(y.numHemiLights),v.push(y.numRectAreaLights),v.push(y.numDirLightShadows),v.push(y.numPointLightShadows),v.push(y.numSpotLightShadows),v.push(y.numSpotLightShadowsWithMaps),v.push(y.numLightProbes),v.push(y.shadowMapType),v.push(y.toneMapping),v.push(y.numClippingPlanes),v.push(y.numClipIntersection),v.push(y.depthPacking)}function M(v,y){a.disableAll(),y.supportsVertexTextures&&a.enable(0),y.instancing&&a.enable(1),y.instancingColor&&a.enable(2),y.instancingMorph&&a.enable(3),y.matcap&&a.enable(4),y.envMap&&a.enable(5),y.normalMapObjectSpace&&a.enable(6),y.normalMapTangentSpace&&a.enable(7),y.clearcoat&&a.enable(8),y.iridescence&&a.enable(9),y.alphaTest&&a.enable(10),y.vertexColors&&a.enable(11),y.vertexAlphas&&a.enable(12),y.vertexUv1s&&a.enable(13),y.vertexUv2s&&a.enable(14),y.vertexUv3s&&a.enable(15),y.vertexTangents&&a.enable(16),y.anisotropy&&a.enable(17),y.alphaHash&&a.enable(18),y.batching&&a.enable(19),y.dispersion&&a.enable(20),y.batchingColor&&a.enable(21),v.push(a.mask),a.disableAll(),y.fog&&a.enable(0),y.useFog&&a.enable(1),y.flatShading&&a.enable(2),y.logarithmicDepthBuffer&&a.enable(3),y.reverseDepthBuffer&&a.enable(4),y.skinning&&a.enable(5),y.morphTargets&&a.enable(6),y.morphNormals&&a.enable(7),y.morphColors&&a.enable(8),y.premultipliedAlpha&&a.enable(9),y.shadowMapEnabled&&a.enable(10),y.doubleSided&&a.enable(11),y.flipSided&&a.enable(12),y.useDepthPacking&&a.enable(13),y.dithering&&a.enable(14),y.transmission&&a.enable(15),y.sheen&&a.enable(16),y.opaque&&a.enable(17),y.pointsUvs&&a.enable(18),y.decodeVideoTexture&&a.enable(19),y.decodeVideoTextureEmissive&&a.enable(20),y.alphaToCoverage&&a.enable(21),v.push(a.mask)}function _(v){const y=g[v.type];let A;if(y){const I=an[y];A=pd.clone(I.uniforms)}else A=v.uniforms;return A}function R(v,y){let A;for(let I=0,D=h.length;I<D;I++){const U=h[I];if(U.cacheKey===y){A=U,++A.usedTimes;break}}return A===void 0&&(A=new Cg(s,y,v,r),h.push(A)),A}function b(v){if(--v.usedTimes===0){const y=h.indexOf(v);h[y]=h[h.length-1],h.pop(),v.destroy()}}function T(v){l.remove(v)}function C(){l.dispose()}return{getParameters:m,getProgramCacheKey:f,getUniforms:_,acquireProgram:R,releaseProgram:b,releaseShaderCache:T,programs:h,dispose:C}}function Lg(){let s=new WeakMap;function e(o){return s.has(o)}function t(o){let a=s.get(o);return a===void 0&&(a={},s.set(o,a)),a}function n(o){s.delete(o)}function i(o,a,l){s.get(o)[a]=l}function r(){s=new WeakMap}return{has:e,get:t,remove:n,update:i,dispose:r}}function Ug(s,e){return s.groupOrder!==e.groupOrder?s.groupOrder-e.groupOrder:s.renderOrder!==e.renderOrder?s.renderOrder-e.renderOrder:s.material.id!==e.material.id?s.material.id-e.material.id:s.z!==e.z?s.z-e.z:s.id-e.id}function Jl(s,e){return s.groupOrder!==e.groupOrder?s.groupOrder-e.groupOrder:s.renderOrder!==e.renderOrder?s.renderOrder-e.renderOrder:s.z!==e.z?e.z-s.z:s.id-e.id}function Ql(){const s=[];let e=0;const t=[],n=[],i=[];function r(){e=0,t.length=0,n.length=0,i.length=0}function o(u,d,p,g,x,m){let f=s[e];return f===void 0?(f={id:u.id,object:u,geometry:d,material:p,groupOrder:g,renderOrder:u.renderOrder,z:x,group:m},s[e]=f):(f.id=u.id,f.object=u,f.geometry=d,f.material=p,f.groupOrder=g,f.renderOrder=u.renderOrder,f.z=x,f.group=m),e++,f}function a(u,d,p,g,x,m){const f=o(u,d,p,g,x,m);p.transmission>0?n.push(f):p.transparent===!0?i.push(f):t.push(f)}function l(u,d,p,g,x,m){const f=o(u,d,p,g,x,m);p.transmission>0?n.unshift(f):p.transparent===!0?i.unshift(f):t.unshift(f)}function c(u,d){t.length>1&&t.sort(u||Ug),n.length>1&&n.sort(d||Jl),i.length>1&&i.sort(d||Jl)}function h(){for(let u=e,d=s.length;u<d;u++){const p=s[u];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:t,transmissive:n,transparent:i,init:r,push:a,unshift:l,finish:h,sort:c}}function Ng(){let s=new WeakMap;function e(n,i){const r=s.get(n);let o;return r===void 0?(o=new Ql,s.set(n,[o])):i>=r.length?(o=new Ql,r.push(o)):o=r[i],o}function t(){s=new WeakMap}return{get:e,dispose:t}}function Fg(){const s={};return{get:function(e){if(s[e.id]!==void 0)return s[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new z,color:new Be};break;case"SpotLight":t={position:new z,direction:new z,color:new Be,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new z,color:new Be,distance:0,decay:0};break;case"HemisphereLight":t={direction:new z,skyColor:new Be,groundColor:new Be};break;case"RectAreaLight":t={color:new Be,position:new z,halfWidth:new z,halfHeight:new z};break}return s[e.id]=t,t}}}function kg(){const s={};return{get:function(e){if(s[e.id]!==void 0)return s[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Le};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Le};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Le,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[e.id]=t,t}}}let Og=0;function Bg(s,e){return(e.castShadow?2:0)-(s.castShadow?2:0)+(e.map?1:0)-(s.map?1:0)}function zg(s){const e=new Fg,t=kg(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new z);const i=new z,r=new tt,o=new tt;function a(c){let h=0,u=0,d=0;for(let v=0;v<9;v++)n.probe[v].set(0,0,0);let p=0,g=0,x=0,m=0,f=0,S=0,M=0,_=0,R=0,b=0,T=0;c.sort(Bg);for(let v=0,y=c.length;v<y;v++){const A=c[v],I=A.color,D=A.intensity,U=A.distance,G=A.shadow&&A.shadow.map?A.shadow.map.texture:null;if(A.isAmbientLight)h+=I.r*D,u+=I.g*D,d+=I.b*D;else if(A.isLightProbe){for(let H=0;H<9;H++)n.probe[H].addScaledVector(A.sh.coefficients[H],D);T++}else if(A.isDirectionalLight){const H=e.get(A);if(H.color.copy(A.color).multiplyScalar(A.intensity),A.castShadow){const Y=A.shadow,B=t.get(A);B.shadowIntensity=Y.intensity,B.shadowBias=Y.bias,B.shadowNormalBias=Y.normalBias,B.shadowRadius=Y.radius,B.shadowMapSize=Y.mapSize,n.directionalShadow[p]=B,n.directionalShadowMap[p]=G,n.directionalShadowMatrix[p]=A.shadow.matrix,S++}n.directional[p]=H,p++}else if(A.isSpotLight){const H=e.get(A);H.position.setFromMatrixPosition(A.matrixWorld),H.color.copy(I).multiplyScalar(D),H.distance=U,H.coneCos=Math.cos(A.angle),H.penumbraCos=Math.cos(A.angle*(1-A.penumbra)),H.decay=A.decay,n.spot[x]=H;const Y=A.shadow;if(A.map&&(n.spotLightMap[R]=A.map,R++,Y.updateMatrices(A),A.castShadow&&b++),n.spotLightMatrix[x]=Y.matrix,A.castShadow){const B=t.get(A);B.shadowIntensity=Y.intensity,B.shadowBias=Y.bias,B.shadowNormalBias=Y.normalBias,B.shadowRadius=Y.radius,B.shadowMapSize=Y.mapSize,n.spotShadow[x]=B,n.spotShadowMap[x]=G,_++}x++}else if(A.isRectAreaLight){const H=e.get(A);H.color.copy(I).multiplyScalar(D),H.halfWidth.set(A.width*.5,0,0),H.halfHeight.set(0,A.height*.5,0),n.rectArea[m]=H,m++}else if(A.isPointLight){const H=e.get(A);if(H.color.copy(A.color).multiplyScalar(A.intensity),H.distance=A.distance,H.decay=A.decay,A.castShadow){const Y=A.shadow,B=t.get(A);B.shadowIntensity=Y.intensity,B.shadowBias=Y.bias,B.shadowNormalBias=Y.normalBias,B.shadowRadius=Y.radius,B.shadowMapSize=Y.mapSize,B.shadowCameraNear=Y.camera.near,B.shadowCameraFar=Y.camera.far,n.pointShadow[g]=B,n.pointShadowMap[g]=G,n.pointShadowMatrix[g]=A.shadow.matrix,M++}n.point[g]=H,g++}else if(A.isHemisphereLight){const H=e.get(A);H.skyColor.copy(A.color).multiplyScalar(D),H.groundColor.copy(A.groundColor).multiplyScalar(D),n.hemi[f]=H,f++}}m>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=le.LTC_FLOAT_1,n.rectAreaLTC2=le.LTC_FLOAT_2):(n.rectAreaLTC1=le.LTC_HALF_1,n.rectAreaLTC2=le.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=d;const C=n.hash;(C.directionalLength!==p||C.pointLength!==g||C.spotLength!==x||C.rectAreaLength!==m||C.hemiLength!==f||C.numDirectionalShadows!==S||C.numPointShadows!==M||C.numSpotShadows!==_||C.numSpotMaps!==R||C.numLightProbes!==T)&&(n.directional.length=p,n.spot.length=x,n.rectArea.length=m,n.point.length=g,n.hemi.length=f,n.directionalShadow.length=S,n.directionalShadowMap.length=S,n.pointShadow.length=M,n.pointShadowMap.length=M,n.spotShadow.length=_,n.spotShadowMap.length=_,n.directionalShadowMatrix.length=S,n.pointShadowMatrix.length=M,n.spotLightMatrix.length=_+R-b,n.spotLightMap.length=R,n.numSpotLightShadowsWithMaps=b,n.numLightProbes=T,C.directionalLength=p,C.pointLength=g,C.spotLength=x,C.rectAreaLength=m,C.hemiLength=f,C.numDirectionalShadows=S,C.numPointShadows=M,C.numSpotShadows=_,C.numSpotMaps=R,C.numLightProbes=T,n.version=Og++)}function l(c,h){let u=0,d=0,p=0,g=0,x=0;const m=h.matrixWorldInverse;for(let f=0,S=c.length;f<S;f++){const M=c[f];if(M.isDirectionalLight){const _=n.directional[u];_.direction.setFromMatrixPosition(M.matrixWorld),i.setFromMatrixPosition(M.target.matrixWorld),_.direction.sub(i),_.direction.transformDirection(m),u++}else if(M.isSpotLight){const _=n.spot[p];_.position.setFromMatrixPosition(M.matrixWorld),_.position.applyMatrix4(m),_.direction.setFromMatrixPosition(M.matrixWorld),i.setFromMatrixPosition(M.target.matrixWorld),_.direction.sub(i),_.direction.transformDirection(m),p++}else if(M.isRectAreaLight){const _=n.rectArea[g];_.position.setFromMatrixPosition(M.matrixWorld),_.position.applyMatrix4(m),o.identity(),r.copy(M.matrixWorld),r.premultiply(m),o.extractRotation(r),_.halfWidth.set(M.width*.5,0,0),_.halfHeight.set(0,M.height*.5,0),_.halfWidth.applyMatrix4(o),_.halfHeight.applyMatrix4(o),g++}else if(M.isPointLight){const _=n.point[d];_.position.setFromMatrixPosition(M.matrixWorld),_.position.applyMatrix4(m),d++}else if(M.isHemisphereLight){const _=n.hemi[x];_.direction.setFromMatrixPosition(M.matrixWorld),_.direction.transformDirection(m),x++}}}return{setup:a,setupView:l,state:n}}function ec(s){const e=new zg(s),t=[],n=[];function i(h){c.camera=h,t.length=0,n.length=0}function r(h){t.push(h)}function o(h){n.push(h)}function a(){e.setup(t)}function l(h){e.setupView(t,h)}const c={lightsArray:t,shadowsArray:n,camera:null,lights:e,transmissionRenderTarget:{}};return{init:i,state:c,setupLights:a,setupLightsView:l,pushLight:r,pushShadow:o}}function Hg(s){let e=new WeakMap;function t(i,r=0){const o=e.get(i);let a;return o===void 0?(a=new ec(s),e.set(i,[a])):r>=o.length?(a=new ec(s),o.push(a)):a=o[r],a}function n(){e=new WeakMap}return{get:t,dispose:n}}class Vg extends oi{static get type(){return"MeshDepthMaterial"}constructor(e){super(),this.isMeshDepthMaterial=!0,this.depthPacking=ku,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class Gg extends oi{static get type(){return"MeshDistanceMaterial"}constructor(e){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}const Wg=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Xg=`uniform sampler2D shadow_pass;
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
}`;function qg(s,e,t){let n=new Go;const i=new Le,r=new Le,o=new ut,a=new Vg({depthPacking:Ou}),l=new Gg,c={},h=t.maxTextureSize,u={[Vn]:Ft,[Ft]:Vn,[Nt]:Nt},d=new En({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Le},radius:{value:4}},vertexShader:Wg,fragmentShader:Xg}),p=d.clone();p.defines.HORIZONTAL_PASS=1;const g=new At;g.setAttribute("position",new mt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const x=new Ve(g,d),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=rh;let f=this.type;this.render=function(b,T,C){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||b.length===0)return;const v=s.getRenderTarget(),y=s.getActiveCubeFace(),A=s.getActiveMipmapLevel(),I=s.state;I.setBlending(Bn),I.buffers.color.setClear(1,1,1,1),I.buffers.depth.setTest(!0),I.setScissorTest(!1);const D=f!==yn&&this.type===yn,U=f===yn&&this.type!==yn;for(let G=0,H=b.length;G<H;G++){const Y=b[G],B=Y.shadow;if(B===void 0){console.warn("THREE.WebGLShadowMap:",Y,"has no shadow.");continue}if(B.autoUpdate===!1&&B.needsUpdate===!1)continue;i.copy(B.mapSize);const ne=B.getFrameExtents();if(i.multiply(ne),r.copy(B.mapSize),(i.x>h||i.y>h)&&(i.x>h&&(r.x=Math.floor(h/ne.x),i.x=r.x*ne.x,B.mapSize.x=r.x),i.y>h&&(r.y=Math.floor(h/ne.y),i.y=r.y*ne.y,B.mapSize.y=r.y)),B.map===null||D===!0||U===!0){const ae=this.type!==yn?{minFilter:ct,magFilter:ct}:{};B.map!==null&&B.map.dispose(),B.map=new ri(i.x,i.y,ae),B.map.texture.name=Y.name+".shadowMap",B.camera.updateProjectionMatrix()}s.setRenderTarget(B.map),s.clear();const re=B.getViewportCount();for(let ae=0;ae<re;ae++){const Me=B.getViewport(ae);o.set(r.x*Me.x,r.y*Me.y,r.x*Me.z,r.y*Me.w),I.viewport(o),B.updateMatrices(Y,ae),n=B.getFrustum(),_(T,C,B.camera,Y,this.type)}B.isPointLightShadow!==!0&&this.type===yn&&S(B,C),B.needsUpdate=!1}f=this.type,m.needsUpdate=!1,s.setRenderTarget(v,y,A)};function S(b,T){const C=e.update(x);d.defines.VSM_SAMPLES!==b.blurSamples&&(d.defines.VSM_SAMPLES=b.blurSamples,p.defines.VSM_SAMPLES=b.blurSamples,d.needsUpdate=!0,p.needsUpdate=!0),b.mapPass===null&&(b.mapPass=new ri(i.x,i.y)),d.uniforms.shadow_pass.value=b.map.texture,d.uniforms.resolution.value=b.mapSize,d.uniforms.radius.value=b.radius,s.setRenderTarget(b.mapPass),s.clear(),s.renderBufferDirect(T,null,C,d,x,null),p.uniforms.shadow_pass.value=b.mapPass.texture,p.uniforms.resolution.value=b.mapSize,p.uniforms.radius.value=b.radius,s.setRenderTarget(b.map),s.clear(),s.renderBufferDirect(T,null,C,p,x,null)}function M(b,T,C,v){let y=null;const A=C.isPointLight===!0?b.customDistanceMaterial:b.customDepthMaterial;if(A!==void 0)y=A;else if(y=C.isPointLight===!0?l:a,s.localClippingEnabled&&T.clipShadows===!0&&Array.isArray(T.clippingPlanes)&&T.clippingPlanes.length!==0||T.displacementMap&&T.displacementScale!==0||T.alphaMap&&T.alphaTest>0||T.map&&T.alphaTest>0){const I=y.uuid,D=T.uuid;let U=c[I];U===void 0&&(U={},c[I]=U);let G=U[D];G===void 0&&(G=y.clone(),U[D]=G,T.addEventListener("dispose",R)),y=G}if(y.visible=T.visible,y.wireframe=T.wireframe,v===yn?y.side=T.shadowSide!==null?T.shadowSide:T.side:y.side=T.shadowSide!==null?T.shadowSide:u[T.side],y.alphaMap=T.alphaMap,y.alphaTest=T.alphaTest,y.map=T.map,y.clipShadows=T.clipShadows,y.clippingPlanes=T.clippingPlanes,y.clipIntersection=T.clipIntersection,y.displacementMap=T.displacementMap,y.displacementScale=T.displacementScale,y.displacementBias=T.displacementBias,y.wireframeLinewidth=T.wireframeLinewidth,y.linewidth=T.linewidth,C.isPointLight===!0&&y.isMeshDistanceMaterial===!0){const I=s.properties.get(y);I.light=C}return y}function _(b,T,C,v,y){if(b.visible===!1)return;if(b.layers.test(T.layers)&&(b.isMesh||b.isLine||b.isPoints)&&(b.castShadow||b.receiveShadow&&y===yn)&&(!b.frustumCulled||n.intersectsObject(b))){b.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse,b.matrixWorld);const D=e.update(b),U=b.material;if(Array.isArray(U)){const G=D.groups;for(let H=0,Y=G.length;H<Y;H++){const B=G[H],ne=U[B.materialIndex];if(ne&&ne.visible){const re=M(b,ne,v,y);b.onBeforeShadow(s,b,T,C,D,re,B),s.renderBufferDirect(C,null,D,re,b,B),b.onAfterShadow(s,b,T,C,D,re,B)}}}else if(U.visible){const G=M(b,U,v,y);b.onBeforeShadow(s,b,T,C,D,G,null),s.renderBufferDirect(C,null,D,G,b,null),b.onAfterShadow(s,b,T,C,D,G,null)}}const I=b.children;for(let D=0,U=I.length;D<U;D++)_(I[D],T,C,v,y)}function R(b){b.target.removeEventListener("dispose",R);for(const C in c){const v=c[C],y=b.target.uuid;y in v&&(v[y].dispose(),delete v[y])}}}const Yg={[La]:Ua,[Na]:ar,[Fa]:Oa,[ki]:ka,[Ua]:La,[ar]:Na,[Oa]:Fa,[ka]:ki};function $g(s,e){function t(){let N=!1;const ce=new ut;let K=null;const ee=new ut(0,0,0,0);return{setMask:function(pe){K!==pe&&!N&&(s.colorMask(pe,pe,pe,pe),K=pe)},setLocked:function(pe){N=pe},setClear:function(pe,de,Ue,ht,Et){Et===!0&&(pe*=ht,de*=ht,Ue*=ht),ce.set(pe,de,Ue,ht),ee.equals(ce)===!1&&(s.clearColor(pe,de,Ue,ht),ee.copy(ce))},reset:function(){N=!1,K=null,ee.set(-1,0,0,0)}}}function n(){let N=!1,ce=!1,K=null,ee=null,pe=null;return{setReversed:function(de){if(ce!==de){const Ue=e.get("EXT_clip_control");ce?Ue.clipControlEXT(Ue.LOWER_LEFT_EXT,Ue.ZERO_TO_ONE_EXT):Ue.clipControlEXT(Ue.LOWER_LEFT_EXT,Ue.NEGATIVE_ONE_TO_ONE_EXT);const ht=pe;pe=null,this.setClear(ht)}ce=de},getReversed:function(){return ce},setTest:function(de){de?Z(s.DEPTH_TEST):oe(s.DEPTH_TEST)},setMask:function(de){K!==de&&!N&&(s.depthMask(de),K=de)},setFunc:function(de){if(ce&&(de=Yg[de]),ee!==de){switch(de){case La:s.depthFunc(s.NEVER);break;case Ua:s.depthFunc(s.ALWAYS);break;case Na:s.depthFunc(s.LESS);break;case ki:s.depthFunc(s.LEQUAL);break;case Fa:s.depthFunc(s.EQUAL);break;case ka:s.depthFunc(s.GEQUAL);break;case ar:s.depthFunc(s.GREATER);break;case Oa:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}ee=de}},setLocked:function(de){N=de},setClear:function(de){pe!==de&&(ce&&(de=1-de),s.clearDepth(de),pe=de)},reset:function(){N=!1,K=null,ee=null,pe=null,ce=!1}}}function i(){let N=!1,ce=null,K=null,ee=null,pe=null,de=null,Ue=null,ht=null,Et=null;return{setTest:function(Ze){N||(Ze?Z(s.STENCIL_TEST):oe(s.STENCIL_TEST))},setMask:function(Ze){ce!==Ze&&!N&&(s.stencilMask(Ze),ce=Ze)},setFunc:function(Ze,Kt,dn){(K!==Ze||ee!==Kt||pe!==dn)&&(s.stencilFunc(Ze,Kt,dn),K=Ze,ee=Kt,pe=dn)},setOp:function(Ze,Kt,dn){(de!==Ze||Ue!==Kt||ht!==dn)&&(s.stencilOp(Ze,Kt,dn),de=Ze,Ue=Kt,ht=dn)},setLocked:function(Ze){N=Ze},setClear:function(Ze){Et!==Ze&&(s.clearStencil(Ze),Et=Ze)},reset:function(){N=!1,ce=null,K=null,ee=null,pe=null,de=null,Ue=null,ht=null,Et=null}}}const r=new t,o=new n,a=new i,l=new WeakMap,c=new WeakMap;let h={},u={},d=new WeakMap,p=[],g=null,x=!1,m=null,f=null,S=null,M=null,_=null,R=null,b=null,T=new Be(0,0,0),C=0,v=!1,y=null,A=null,I=null,D=null,U=null;const G=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let H=!1,Y=0;const B=s.getParameter(s.VERSION);B.indexOf("WebGL")!==-1?(Y=parseFloat(/^WebGL (\d)/.exec(B)[1]),H=Y>=1):B.indexOf("OpenGL ES")!==-1&&(Y=parseFloat(/^OpenGL ES (\d)/.exec(B)[1]),H=Y>=2);let ne=null,re={};const ae=s.getParameter(s.SCISSOR_BOX),Me=s.getParameter(s.VIEWPORT),$=new ut().fromArray(ae),L=new ut().fromArray(Me);function V(N,ce,K,ee){const pe=new Uint8Array(4),de=s.createTexture();s.bindTexture(N,de),s.texParameteri(N,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(N,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let Ue=0;Ue<K;Ue++)N===s.TEXTURE_3D||N===s.TEXTURE_2D_ARRAY?s.texImage3D(ce,0,s.RGBA,1,1,ee,0,s.RGBA,s.UNSIGNED_BYTE,pe):s.texImage2D(ce+Ue,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,pe);return de}const J={};J[s.TEXTURE_2D]=V(s.TEXTURE_2D,s.TEXTURE_2D,1),J[s.TEXTURE_CUBE_MAP]=V(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),J[s.TEXTURE_2D_ARRAY]=V(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),J[s.TEXTURE_3D]=V(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),Z(s.DEPTH_TEST),o.setFunc(ki),Ge(!1),We(al),Z(s.CULL_FACE),F(Bn);function Z(N){h[N]!==!0&&(s.enable(N),h[N]=!0)}function oe(N){h[N]!==!1&&(s.disable(N),h[N]=!1)}function he(N,ce){return u[N]!==ce?(s.bindFramebuffer(N,ce),u[N]=ce,N===s.DRAW_FRAMEBUFFER&&(u[s.FRAMEBUFFER]=ce),N===s.FRAMEBUFFER&&(u[s.DRAW_FRAMEBUFFER]=ce),!0):!1}function Se(N,ce){let K=p,ee=!1;if(N){K=d.get(ce),K===void 0&&(K=[],d.set(ce,K));const pe=N.textures;if(K.length!==pe.length||K[0]!==s.COLOR_ATTACHMENT0){for(let de=0,Ue=pe.length;de<Ue;de++)K[de]=s.COLOR_ATTACHMENT0+de;K.length=pe.length,ee=!0}}else K[0]!==s.BACK&&(K[0]=s.BACK,ee=!0);ee&&s.drawBuffers(K)}function Re(N){return g!==N?(s.useProgram(N),g=N,!0):!1}const Ae={[Qn]:s.FUNC_ADD,[hu]:s.FUNC_SUBTRACT,[uu]:s.FUNC_REVERSE_SUBTRACT};Ae[du]=s.MIN,Ae[fu]=s.MAX;const ze={[pu]:s.ZERO,[mu]:s.ONE,[gu]:s.SRC_COLOR,[Ia]:s.SRC_ALPHA,[Su]:s.SRC_ALPHA_SATURATE,[yu]:s.DST_COLOR,[_u]:s.DST_ALPHA,[xu]:s.ONE_MINUS_SRC_COLOR,[Da]:s.ONE_MINUS_SRC_ALPHA,[Mu]:s.ONE_MINUS_DST_COLOR,[vu]:s.ONE_MINUS_DST_ALPHA,[wu]:s.CONSTANT_COLOR,[Eu]:s.ONE_MINUS_CONSTANT_COLOR,[bu]:s.CONSTANT_ALPHA,[Tu]:s.ONE_MINUS_CONSTANT_ALPHA};function F(N,ce,K,ee,pe,de,Ue,ht,Et,Ze){if(N===Bn){x===!0&&(oe(s.BLEND),x=!1);return}if(x===!1&&(Z(s.BLEND),x=!0),N!==cu){if(N!==m||Ze!==v){if((f!==Qn||_!==Qn)&&(s.blendEquation(s.FUNC_ADD),f=Qn,_=Qn),Ze)switch(N){case ni:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Fi:s.blendFunc(s.ONE,s.ONE);break;case ol:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case ll:s.blendFuncSeparate(s.ZERO,s.SRC_COLOR,s.ZERO,s.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}else switch(N){case ni:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Fi:s.blendFunc(s.SRC_ALPHA,s.ONE);break;case ol:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case ll:s.blendFunc(s.ZERO,s.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}S=null,M=null,R=null,b=null,T.set(0,0,0),C=0,m=N,v=Ze}return}pe=pe||ce,de=de||K,Ue=Ue||ee,(ce!==f||pe!==_)&&(s.blendEquationSeparate(Ae[ce],Ae[pe]),f=ce,_=pe),(K!==S||ee!==M||de!==R||Ue!==b)&&(s.blendFuncSeparate(ze[K],ze[ee],ze[de],ze[Ue]),S=K,M=ee,R=de,b=Ue),(ht.equals(T)===!1||Et!==C)&&(s.blendColor(ht.r,ht.g,ht.b,Et),T.copy(ht),C=Et),m=N,v=!1}function Ht(N,ce){N.side===Nt?oe(s.CULL_FACE):Z(s.CULL_FACE);let K=N.side===Ft;ce&&(K=!K),Ge(K),N.blending===ni&&N.transparent===!1?F(Bn):F(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),o.setFunc(N.depthFunc),o.setTest(N.depthTest),o.setMask(N.depthWrite),r.setMask(N.colorWrite);const ee=N.stencilWrite;a.setTest(ee),ee&&(a.setMask(N.stencilWriteMask),a.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),a.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),st(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?Z(s.SAMPLE_ALPHA_TO_COVERAGE):oe(s.SAMPLE_ALPHA_TO_COVERAGE)}function Ge(N){y!==N&&(N?s.frontFace(s.CW):s.frontFace(s.CCW),y=N)}function We(N){N!==au?(Z(s.CULL_FACE),N!==A&&(N===al?s.cullFace(s.BACK):N===ou?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):oe(s.CULL_FACE),A=N}function Te(N){N!==I&&(H&&s.lineWidth(N),I=N)}function st(N,ce,K){N?(Z(s.POLYGON_OFFSET_FILL),(D!==ce||U!==K)&&(s.polygonOffset(ce,K),D=ce,U=K)):oe(s.POLYGON_OFFSET_FILL)}function be(N){N?Z(s.SCISSOR_TEST):oe(s.SCISSOR_TEST)}function P(N){N===void 0&&(N=s.TEXTURE0+G-1),ne!==N&&(s.activeTexture(N),ne=N)}function w(N,ce,K){K===void 0&&(ne===null?K=s.TEXTURE0+G-1:K=ne);let ee=re[K];ee===void 0&&(ee={type:void 0,texture:void 0},re[K]=ee),(ee.type!==N||ee.texture!==ce)&&(ne!==K&&(s.activeTexture(K),ne=K),s.bindTexture(N,ce||J[N]),ee.type=N,ee.texture=ce)}function W(){const N=re[ne];N!==void 0&&N.type!==void 0&&(s.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function Q(){try{s.compressedTexImage2D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function te(){try{s.compressedTexImage3D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function j(){try{s.texSubImage2D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function we(){try{s.texSubImage3D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function ue(){try{s.compressedTexSubImage2D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function me(){try{s.compressedTexSubImage3D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function qe(){try{s.texStorage2D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function ie(){try{s.texStorage3D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function ge(){try{s.texImage2D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Ce(){try{s.texImage3D.apply(s,arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Pe(N){$.equals(N)===!1&&(s.scissor(N.x,N.y,N.z,N.w),$.copy(N))}function xe(N){L.equals(N)===!1&&(s.viewport(N.x,N.y,N.z,N.w),L.copy(N))}function Xe(N,ce){let K=c.get(ce);K===void 0&&(K=new WeakMap,c.set(ce,K));let ee=K.get(N);ee===void 0&&(ee=s.getUniformBlockIndex(ce,N.name),K.set(N,ee))}function ke(N,ce){const ee=c.get(ce).get(N);l.get(ce)!==ee&&(s.uniformBlockBinding(ce,ee,N.__bindingPointIndex),l.set(ce,ee))}function nt(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),o.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),h={},ne=null,re={},u={},d=new WeakMap,p=[],g=null,x=!1,m=null,f=null,S=null,M=null,_=null,R=null,b=null,T=new Be(0,0,0),C=0,v=!1,y=null,A=null,I=null,D=null,U=null,$.set(0,0,s.canvas.width,s.canvas.height),L.set(0,0,s.canvas.width,s.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:Z,disable:oe,bindFramebuffer:he,drawBuffers:Se,useProgram:Re,setBlending:F,setMaterial:Ht,setFlipSided:Ge,setCullFace:We,setLineWidth:Te,setPolygonOffset:st,setScissorTest:be,activeTexture:P,bindTexture:w,unbindTexture:W,compressedTexImage2D:Q,compressedTexImage3D:te,texImage2D:ge,texImage3D:Ce,updateUBOMapping:Xe,uniformBlockBinding:ke,texStorage2D:qe,texStorage3D:ie,texSubImage2D:j,texSubImage3D:we,compressedTexSubImage2D:ue,compressedTexSubImage3D:me,scissor:Pe,viewport:xe,reset:nt}}function tc(s,e,t,n){const i=Kg(n);switch(t){case hh:return s*e;case dh:return s*e;case fh:return s*e*2;case Bo:return s*e/i.components*i.byteLength;case zo:return s*e/i.components*i.byteLength;case ph:return s*e*2/i.components*i.byteLength;case Ho:return s*e*2/i.components*i.byteLength;case uh:return s*e*3/i.components*i.byteLength;case $t:return s*e*4/i.components*i.byteLength;case Vo:return s*e*4/i.components*i.byteLength;case er:case tr:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*8;case nr:case ir:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case Ga:case Xa:return Math.max(s,16)*Math.max(e,8)/4;case Va:case Wa:return Math.max(s,8)*Math.max(e,8)/2;case qa:case Ya:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*8;case $a:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case Ka:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case ja:return Math.floor((s+4)/5)*Math.floor((e+3)/4)*16;case Za:return Math.floor((s+4)/5)*Math.floor((e+4)/5)*16;case Ja:return Math.floor((s+5)/6)*Math.floor((e+4)/5)*16;case Qa:return Math.floor((s+5)/6)*Math.floor((e+5)/6)*16;case eo:return Math.floor((s+7)/8)*Math.floor((e+4)/5)*16;case to:return Math.floor((s+7)/8)*Math.floor((e+5)/6)*16;case no:return Math.floor((s+7)/8)*Math.floor((e+7)/8)*16;case io:return Math.floor((s+9)/10)*Math.floor((e+4)/5)*16;case so:return Math.floor((s+9)/10)*Math.floor((e+5)/6)*16;case ro:return Math.floor((s+9)/10)*Math.floor((e+7)/8)*16;case ao:return Math.floor((s+9)/10)*Math.floor((e+9)/10)*16;case oo:return Math.floor((s+11)/12)*Math.floor((e+9)/10)*16;case lo:return Math.floor((s+11)/12)*Math.floor((e+11)/12)*16;case sr:case co:case ho:return Math.ceil(s/4)*Math.ceil(e/4)*16;case mh:case uo:return Math.ceil(s/4)*Math.ceil(e/4)*8;case fo:case po:return Math.ceil(s/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function Kg(s){switch(s){case wn:case oh:return{byteLength:1,components:1};case gs:case lh:case _s:return{byteLength:2,components:1};case ko:case Oo:return{byteLength:2,components:4};case si:case Fo:case cn:return{byteLength:4,components:1};case ch:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${s}.`)}function jg(s,e,t,n,i,r,o){const a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Le,h=new WeakMap;let u;const d=new WeakMap;let p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(P,w){return p?new OffscreenCanvas(P,w):lr("canvas")}function x(P,w,W){let Q=1;const te=be(P);if((te.width>W||te.height>W)&&(Q=W/Math.max(te.width,te.height)),Q<1)if(typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&P instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&P instanceof ImageBitmap||typeof VideoFrame<"u"&&P instanceof VideoFrame){const j=Math.floor(Q*te.width),we=Math.floor(Q*te.height);u===void 0&&(u=g(j,we));const ue=w?g(j,we):u;return ue.width=j,ue.height=we,ue.getContext("2d").drawImage(P,0,0,j,we),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+te.width+"x"+te.height+") to ("+j+"x"+we+")."),ue}else return"data"in P&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+te.width+"x"+te.height+")."),P;return P}function m(P){return P.generateMipmaps}function f(P){s.generateMipmap(P)}function S(P){return P.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:P.isWebGL3DRenderTarget?s.TEXTURE_3D:P.isWebGLArrayRenderTarget||P.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function M(P,w,W,Q,te=!1){if(P!==null){if(s[P]!==void 0)return s[P];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+P+"'")}let j=w;if(w===s.RED&&(W===s.FLOAT&&(j=s.R32F),W===s.HALF_FLOAT&&(j=s.R16F),W===s.UNSIGNED_BYTE&&(j=s.R8)),w===s.RED_INTEGER&&(W===s.UNSIGNED_BYTE&&(j=s.R8UI),W===s.UNSIGNED_SHORT&&(j=s.R16UI),W===s.UNSIGNED_INT&&(j=s.R32UI),W===s.BYTE&&(j=s.R8I),W===s.SHORT&&(j=s.R16I),W===s.INT&&(j=s.R32I)),w===s.RG&&(W===s.FLOAT&&(j=s.RG32F),W===s.HALF_FLOAT&&(j=s.RG16F),W===s.UNSIGNED_BYTE&&(j=s.RG8)),w===s.RG_INTEGER&&(W===s.UNSIGNED_BYTE&&(j=s.RG8UI),W===s.UNSIGNED_SHORT&&(j=s.RG16UI),W===s.UNSIGNED_INT&&(j=s.RG32UI),W===s.BYTE&&(j=s.RG8I),W===s.SHORT&&(j=s.RG16I),W===s.INT&&(j=s.RG32I)),w===s.RGB_INTEGER&&(W===s.UNSIGNED_BYTE&&(j=s.RGB8UI),W===s.UNSIGNED_SHORT&&(j=s.RGB16UI),W===s.UNSIGNED_INT&&(j=s.RGB32UI),W===s.BYTE&&(j=s.RGB8I),W===s.SHORT&&(j=s.RGB16I),W===s.INT&&(j=s.RGB32I)),w===s.RGBA_INTEGER&&(W===s.UNSIGNED_BYTE&&(j=s.RGBA8UI),W===s.UNSIGNED_SHORT&&(j=s.RGBA16UI),W===s.UNSIGNED_INT&&(j=s.RGBA32UI),W===s.BYTE&&(j=s.RGBA8I),W===s.SHORT&&(j=s.RGBA16I),W===s.INT&&(j=s.RGBA32I)),w===s.RGB&&W===s.UNSIGNED_INT_5_9_9_9_REV&&(j=s.RGB9_E5),w===s.RGBA){const we=te?pr:Ye.getTransfer(Q);W===s.FLOAT&&(j=s.RGBA32F),W===s.HALF_FLOAT&&(j=s.RGBA16F),W===s.UNSIGNED_BYTE&&(j=we===Qe?s.SRGB8_ALPHA8:s.RGBA8),W===s.UNSIGNED_SHORT_4_4_4_4&&(j=s.RGBA4),W===s.UNSIGNED_SHORT_5_5_5_1&&(j=s.RGB5_A1)}return(j===s.R16F||j===s.R32F||j===s.RG16F||j===s.RG32F||j===s.RGBA16F||j===s.RGBA32F)&&e.get("EXT_color_buffer_float"),j}function _(P,w){let W;return P?w===null||w===si||w===Hi?W=s.DEPTH24_STENCIL8:w===cn?W=s.DEPTH32F_STENCIL8:w===gs&&(W=s.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):w===null||w===si||w===Hi?W=s.DEPTH_COMPONENT24:w===cn?W=s.DEPTH_COMPONENT32F:w===gs&&(W=s.DEPTH_COMPONENT16),W}function R(P,w){return m(P)===!0||P.isFramebufferTexture&&P.minFilter!==ct&&P.minFilter!==Yt?Math.log2(Math.max(w.width,w.height))+1:P.mipmaps!==void 0&&P.mipmaps.length>0?P.mipmaps.length:P.isCompressedTexture&&Array.isArray(P.image)?w.mipmaps.length:1}function b(P){const w=P.target;w.removeEventListener("dispose",b),C(w),w.isVideoTexture&&h.delete(w)}function T(P){const w=P.target;w.removeEventListener("dispose",T),y(w)}function C(P){const w=n.get(P);if(w.__webglInit===void 0)return;const W=P.source,Q=d.get(W);if(Q){const te=Q[w.__cacheKey];te.usedTimes--,te.usedTimes===0&&v(P),Object.keys(Q).length===0&&d.delete(W)}n.remove(P)}function v(P){const w=n.get(P);s.deleteTexture(w.__webglTexture);const W=P.source,Q=d.get(W);delete Q[w.__cacheKey],o.memory.textures--}function y(P){const w=n.get(P);if(P.depthTexture&&(P.depthTexture.dispose(),n.remove(P.depthTexture)),P.isWebGLCubeRenderTarget)for(let Q=0;Q<6;Q++){if(Array.isArray(w.__webglFramebuffer[Q]))for(let te=0;te<w.__webglFramebuffer[Q].length;te++)s.deleteFramebuffer(w.__webglFramebuffer[Q][te]);else s.deleteFramebuffer(w.__webglFramebuffer[Q]);w.__webglDepthbuffer&&s.deleteRenderbuffer(w.__webglDepthbuffer[Q])}else{if(Array.isArray(w.__webglFramebuffer))for(let Q=0;Q<w.__webglFramebuffer.length;Q++)s.deleteFramebuffer(w.__webglFramebuffer[Q]);else s.deleteFramebuffer(w.__webglFramebuffer);if(w.__webglDepthbuffer&&s.deleteRenderbuffer(w.__webglDepthbuffer),w.__webglMultisampledFramebuffer&&s.deleteFramebuffer(w.__webglMultisampledFramebuffer),w.__webglColorRenderbuffer)for(let Q=0;Q<w.__webglColorRenderbuffer.length;Q++)w.__webglColorRenderbuffer[Q]&&s.deleteRenderbuffer(w.__webglColorRenderbuffer[Q]);w.__webglDepthRenderbuffer&&s.deleteRenderbuffer(w.__webglDepthRenderbuffer)}const W=P.textures;for(let Q=0,te=W.length;Q<te;Q++){const j=n.get(W[Q]);j.__webglTexture&&(s.deleteTexture(j.__webglTexture),o.memory.textures--),n.remove(W[Q])}n.remove(P)}let A=0;function I(){A=0}function D(){const P=A;return P>=i.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+P+" texture units while this GPU supports only "+i.maxTextures),A+=1,P}function U(P){const w=[];return w.push(P.wrapS),w.push(P.wrapT),w.push(P.wrapR||0),w.push(P.magFilter),w.push(P.minFilter),w.push(P.anisotropy),w.push(P.internalFormat),w.push(P.format),w.push(P.type),w.push(P.generateMipmaps),w.push(P.premultiplyAlpha),w.push(P.flipY),w.push(P.unpackAlignment),w.push(P.colorSpace),w.join()}function G(P,w){const W=n.get(P);if(P.isVideoTexture&&Te(P),P.isRenderTargetTexture===!1&&P.version>0&&W.__version!==P.version){const Q=P.image;if(Q===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Q.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{L(W,P,w);return}}t.bindTexture(s.TEXTURE_2D,W.__webglTexture,s.TEXTURE0+w)}function H(P,w){const W=n.get(P);if(P.version>0&&W.__version!==P.version){L(W,P,w);return}t.bindTexture(s.TEXTURE_2D_ARRAY,W.__webglTexture,s.TEXTURE0+w)}function Y(P,w){const W=n.get(P);if(P.version>0&&W.__version!==P.version){L(W,P,w);return}t.bindTexture(s.TEXTURE_3D,W.__webglTexture,s.TEXTURE0+w)}function B(P,w){const W=n.get(P);if(P.version>0&&W.__version!==P.version){V(W,P,w);return}t.bindTexture(s.TEXTURE_CUBE_MAP,W.__webglTexture,s.TEXTURE0+w)}const ne={[zi]:s.REPEAT,[On]:s.CLAMP_TO_EDGE,[Ha]:s.MIRRORED_REPEAT},re={[ct]:s.NEAREST,[Fu]:s.NEAREST_MIPMAP_NEAREST,[ws]:s.NEAREST_MIPMAP_LINEAR,[Yt]:s.LINEAR,[Mr]:s.LINEAR_MIPMAP_NEAREST,[ti]:s.LINEAR_MIPMAP_LINEAR},ae={[zu]:s.NEVER,[qu]:s.ALWAYS,[Hu]:s.LESS,[xh]:s.LEQUAL,[Vu]:s.EQUAL,[Xu]:s.GEQUAL,[Gu]:s.GREATER,[Wu]:s.NOTEQUAL};function Me(P,w){if(w.type===cn&&e.has("OES_texture_float_linear")===!1&&(w.magFilter===Yt||w.magFilter===Mr||w.magFilter===ws||w.magFilter===ti||w.minFilter===Yt||w.minFilter===Mr||w.minFilter===ws||w.minFilter===ti)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(P,s.TEXTURE_WRAP_S,ne[w.wrapS]),s.texParameteri(P,s.TEXTURE_WRAP_T,ne[w.wrapT]),(P===s.TEXTURE_3D||P===s.TEXTURE_2D_ARRAY)&&s.texParameteri(P,s.TEXTURE_WRAP_R,ne[w.wrapR]),s.texParameteri(P,s.TEXTURE_MAG_FILTER,re[w.magFilter]),s.texParameteri(P,s.TEXTURE_MIN_FILTER,re[w.minFilter]),w.compareFunction&&(s.texParameteri(P,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(P,s.TEXTURE_COMPARE_FUNC,ae[w.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(w.magFilter===ct||w.minFilter!==ws&&w.minFilter!==ti||w.type===cn&&e.has("OES_texture_float_linear")===!1)return;if(w.anisotropy>1||n.get(w).__currentAnisotropy){const W=e.get("EXT_texture_filter_anisotropic");s.texParameterf(P,W.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(w.anisotropy,i.getMaxAnisotropy())),n.get(w).__currentAnisotropy=w.anisotropy}}}function $(P,w){let W=!1;P.__webglInit===void 0&&(P.__webglInit=!0,w.addEventListener("dispose",b));const Q=w.source;let te=d.get(Q);te===void 0&&(te={},d.set(Q,te));const j=U(w);if(j!==P.__cacheKey){te[j]===void 0&&(te[j]={texture:s.createTexture(),usedTimes:0},o.memory.textures++,W=!0),te[j].usedTimes++;const we=te[P.__cacheKey];we!==void 0&&(te[P.__cacheKey].usedTimes--,we.usedTimes===0&&v(w)),P.__cacheKey=j,P.__webglTexture=te[j].texture}return W}function L(P,w,W){let Q=s.TEXTURE_2D;(w.isDataArrayTexture||w.isCompressedArrayTexture)&&(Q=s.TEXTURE_2D_ARRAY),w.isData3DTexture&&(Q=s.TEXTURE_3D);const te=$(P,w),j=w.source;t.bindTexture(Q,P.__webglTexture,s.TEXTURE0+W);const we=n.get(j);if(j.version!==we.__version||te===!0){t.activeTexture(s.TEXTURE0+W);const ue=Ye.getPrimaries(Ye.workingColorSpace),me=w.colorSpace===kn?null:Ye.getPrimaries(w.colorSpace),qe=w.colorSpace===kn||ue===me?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,w.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,w.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,qe);let ie=x(w.image,!1,i.maxTextureSize);ie=st(w,ie);const ge=r.convert(w.format,w.colorSpace),Ce=r.convert(w.type);let Pe=M(w.internalFormat,ge,Ce,w.colorSpace,w.isVideoTexture);Me(Q,w);let xe;const Xe=w.mipmaps,ke=w.isVideoTexture!==!0,nt=we.__version===void 0||te===!0,N=j.dataReady,ce=R(w,ie);if(w.isDepthTexture)Pe=_(w.format===Vi,w.type),nt&&(ke?t.texStorage2D(s.TEXTURE_2D,1,Pe,ie.width,ie.height):t.texImage2D(s.TEXTURE_2D,0,Pe,ie.width,ie.height,0,ge,Ce,null));else if(w.isDataTexture)if(Xe.length>0){ke&&nt&&t.texStorage2D(s.TEXTURE_2D,ce,Pe,Xe[0].width,Xe[0].height);for(let K=0,ee=Xe.length;K<ee;K++)xe=Xe[K],ke?N&&t.texSubImage2D(s.TEXTURE_2D,K,0,0,xe.width,xe.height,ge,Ce,xe.data):t.texImage2D(s.TEXTURE_2D,K,Pe,xe.width,xe.height,0,ge,Ce,xe.data);w.generateMipmaps=!1}else ke?(nt&&t.texStorage2D(s.TEXTURE_2D,ce,Pe,ie.width,ie.height),N&&t.texSubImage2D(s.TEXTURE_2D,0,0,0,ie.width,ie.height,ge,Ce,ie.data)):t.texImage2D(s.TEXTURE_2D,0,Pe,ie.width,ie.height,0,ge,Ce,ie.data);else if(w.isCompressedTexture)if(w.isCompressedArrayTexture){ke&&nt&&t.texStorage3D(s.TEXTURE_2D_ARRAY,ce,Pe,Xe[0].width,Xe[0].height,ie.depth);for(let K=0,ee=Xe.length;K<ee;K++)if(xe=Xe[K],w.format!==$t)if(ge!==null)if(ke){if(N)if(w.layerUpdates.size>0){const pe=tc(xe.width,xe.height,w.format,w.type);for(const de of w.layerUpdates){const Ue=xe.data.subarray(de*pe/xe.data.BYTES_PER_ELEMENT,(de+1)*pe/xe.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,K,0,0,de,xe.width,xe.height,1,ge,Ue)}w.clearLayerUpdates()}else t.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,K,0,0,0,xe.width,xe.height,ie.depth,ge,xe.data)}else t.compressedTexImage3D(s.TEXTURE_2D_ARRAY,K,Pe,xe.width,xe.height,ie.depth,0,xe.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ke?N&&t.texSubImage3D(s.TEXTURE_2D_ARRAY,K,0,0,0,xe.width,xe.height,ie.depth,ge,Ce,xe.data):t.texImage3D(s.TEXTURE_2D_ARRAY,K,Pe,xe.width,xe.height,ie.depth,0,ge,Ce,xe.data)}else{ke&&nt&&t.texStorage2D(s.TEXTURE_2D,ce,Pe,Xe[0].width,Xe[0].height);for(let K=0,ee=Xe.length;K<ee;K++)xe=Xe[K],w.format!==$t?ge!==null?ke?N&&t.compressedTexSubImage2D(s.TEXTURE_2D,K,0,0,xe.width,xe.height,ge,xe.data):t.compressedTexImage2D(s.TEXTURE_2D,K,Pe,xe.width,xe.height,0,xe.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ke?N&&t.texSubImage2D(s.TEXTURE_2D,K,0,0,xe.width,xe.height,ge,Ce,xe.data):t.texImage2D(s.TEXTURE_2D,K,Pe,xe.width,xe.height,0,ge,Ce,xe.data)}else if(w.isDataArrayTexture)if(ke){if(nt&&t.texStorage3D(s.TEXTURE_2D_ARRAY,ce,Pe,ie.width,ie.height,ie.depth),N)if(w.layerUpdates.size>0){const K=tc(ie.width,ie.height,w.format,w.type);for(const ee of w.layerUpdates){const pe=ie.data.subarray(ee*K/ie.data.BYTES_PER_ELEMENT,(ee+1)*K/ie.data.BYTES_PER_ELEMENT);t.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,ee,ie.width,ie.height,1,ge,Ce,pe)}w.clearLayerUpdates()}else t.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,ie.width,ie.height,ie.depth,ge,Ce,ie.data)}else t.texImage3D(s.TEXTURE_2D_ARRAY,0,Pe,ie.width,ie.height,ie.depth,0,ge,Ce,ie.data);else if(w.isData3DTexture)ke?(nt&&t.texStorage3D(s.TEXTURE_3D,ce,Pe,ie.width,ie.height,ie.depth),N&&t.texSubImage3D(s.TEXTURE_3D,0,0,0,0,ie.width,ie.height,ie.depth,ge,Ce,ie.data)):t.texImage3D(s.TEXTURE_3D,0,Pe,ie.width,ie.height,ie.depth,0,ge,Ce,ie.data);else if(w.isFramebufferTexture){if(nt)if(ke)t.texStorage2D(s.TEXTURE_2D,ce,Pe,ie.width,ie.height);else{let K=ie.width,ee=ie.height;for(let pe=0;pe<ce;pe++)t.texImage2D(s.TEXTURE_2D,pe,Pe,K,ee,0,ge,Ce,null),K>>=1,ee>>=1}}else if(Xe.length>0){if(ke&&nt){const K=be(Xe[0]);t.texStorage2D(s.TEXTURE_2D,ce,Pe,K.width,K.height)}for(let K=0,ee=Xe.length;K<ee;K++)xe=Xe[K],ke?N&&t.texSubImage2D(s.TEXTURE_2D,K,0,0,ge,Ce,xe):t.texImage2D(s.TEXTURE_2D,K,Pe,ge,Ce,xe);w.generateMipmaps=!1}else if(ke){if(nt){const K=be(ie);t.texStorage2D(s.TEXTURE_2D,ce,Pe,K.width,K.height)}N&&t.texSubImage2D(s.TEXTURE_2D,0,0,0,ge,Ce,ie)}else t.texImage2D(s.TEXTURE_2D,0,Pe,ge,Ce,ie);m(w)&&f(Q),we.__version=j.version,w.onUpdate&&w.onUpdate(w)}P.__version=w.version}function V(P,w,W){if(w.image.length!==6)return;const Q=$(P,w),te=w.source;t.bindTexture(s.TEXTURE_CUBE_MAP,P.__webglTexture,s.TEXTURE0+W);const j=n.get(te);if(te.version!==j.__version||Q===!0){t.activeTexture(s.TEXTURE0+W);const we=Ye.getPrimaries(Ye.workingColorSpace),ue=w.colorSpace===kn?null:Ye.getPrimaries(w.colorSpace),me=w.colorSpace===kn||we===ue?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,w.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,w.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,me);const qe=w.isCompressedTexture||w.image[0].isCompressedTexture,ie=w.image[0]&&w.image[0].isDataTexture,ge=[];for(let ee=0;ee<6;ee++)!qe&&!ie?ge[ee]=x(w.image[ee],!0,i.maxCubemapSize):ge[ee]=ie?w.image[ee].image:w.image[ee],ge[ee]=st(w,ge[ee]);const Ce=ge[0],Pe=r.convert(w.format,w.colorSpace),xe=r.convert(w.type),Xe=M(w.internalFormat,Pe,xe,w.colorSpace),ke=w.isVideoTexture!==!0,nt=j.__version===void 0||Q===!0,N=te.dataReady;let ce=R(w,Ce);Me(s.TEXTURE_CUBE_MAP,w);let K;if(qe){ke&&nt&&t.texStorage2D(s.TEXTURE_CUBE_MAP,ce,Xe,Ce.width,Ce.height);for(let ee=0;ee<6;ee++){K=ge[ee].mipmaps;for(let pe=0;pe<K.length;pe++){const de=K[pe];w.format!==$t?Pe!==null?ke?N&&t.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe,0,0,de.width,de.height,Pe,de.data):t.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe,Xe,de.width,de.height,0,de.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):ke?N&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe,0,0,de.width,de.height,Pe,xe,de.data):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe,Xe,de.width,de.height,0,Pe,xe,de.data)}}}else{if(K=w.mipmaps,ke&&nt){K.length>0&&ce++;const ee=be(ge[0]);t.texStorage2D(s.TEXTURE_CUBE_MAP,ce,Xe,ee.width,ee.height)}for(let ee=0;ee<6;ee++)if(ie){ke?N&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0,0,0,ge[ee].width,ge[ee].height,Pe,xe,ge[ee].data):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0,Xe,ge[ee].width,ge[ee].height,0,Pe,xe,ge[ee].data);for(let pe=0;pe<K.length;pe++){const Ue=K[pe].image[ee].image;ke?N&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe+1,0,0,Ue.width,Ue.height,Pe,xe,Ue.data):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe+1,Xe,Ue.width,Ue.height,0,Pe,xe,Ue.data)}}else{ke?N&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0,0,0,Pe,xe,ge[ee]):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0,Xe,Pe,xe,ge[ee]);for(let pe=0;pe<K.length;pe++){const de=K[pe];ke?N&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe+1,0,0,Pe,xe,de.image[ee]):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ee,pe+1,Xe,Pe,xe,de.image[ee])}}}m(w)&&f(s.TEXTURE_CUBE_MAP),j.__version=te.version,w.onUpdate&&w.onUpdate(w)}P.__version=w.version}function J(P,w,W,Q,te,j){const we=r.convert(W.format,W.colorSpace),ue=r.convert(W.type),me=M(W.internalFormat,we,ue,W.colorSpace),qe=n.get(w),ie=n.get(W);if(ie.__renderTarget=w,!qe.__hasExternalTextures){const ge=Math.max(1,w.width>>j),Ce=Math.max(1,w.height>>j);te===s.TEXTURE_3D||te===s.TEXTURE_2D_ARRAY?t.texImage3D(te,j,me,ge,Ce,w.depth,0,we,ue,null):t.texImage2D(te,j,me,ge,Ce,0,we,ue,null)}t.bindFramebuffer(s.FRAMEBUFFER,P),We(w)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,Q,te,ie.__webglTexture,0,Ge(w)):(te===s.TEXTURE_2D||te>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&te<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,Q,te,ie.__webglTexture,j),t.bindFramebuffer(s.FRAMEBUFFER,null)}function Z(P,w,W){if(s.bindRenderbuffer(s.RENDERBUFFER,P),w.depthBuffer){const Q=w.depthTexture,te=Q&&Q.isDepthTexture?Q.type:null,j=_(w.stencilBuffer,te),we=w.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ue=Ge(w);We(w)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,ue,j,w.width,w.height):W?s.renderbufferStorageMultisample(s.RENDERBUFFER,ue,j,w.width,w.height):s.renderbufferStorage(s.RENDERBUFFER,j,w.width,w.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,we,s.RENDERBUFFER,P)}else{const Q=w.textures;for(let te=0;te<Q.length;te++){const j=Q[te],we=r.convert(j.format,j.colorSpace),ue=r.convert(j.type),me=M(j.internalFormat,we,ue,j.colorSpace),qe=Ge(w);W&&We(w)===!1?s.renderbufferStorageMultisample(s.RENDERBUFFER,qe,me,w.width,w.height):We(w)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,qe,me,w.width,w.height):s.renderbufferStorage(s.RENDERBUFFER,me,w.width,w.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function oe(P,w){if(w&&w.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(s.FRAMEBUFFER,P),!(w.depthTexture&&w.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const Q=n.get(w.depthTexture);Q.__renderTarget=w,(!Q.__webglTexture||w.depthTexture.image.width!==w.width||w.depthTexture.image.height!==w.height)&&(w.depthTexture.image.width=w.width,w.depthTexture.image.height=w.height,w.depthTexture.needsUpdate=!0),G(w.depthTexture,0);const te=Q.__webglTexture,j=Ge(w);if(w.depthTexture.format===Li)We(w)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,te,0,j):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,te,0);else if(w.depthTexture.format===Vi)We(w)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,te,0,j):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,te,0);else throw new Error("Unknown depthTexture format")}function he(P){const w=n.get(P),W=P.isWebGLCubeRenderTarget===!0;if(w.__boundDepthTexture!==P.depthTexture){const Q=P.depthTexture;if(w.__depthDisposeCallback&&w.__depthDisposeCallback(),Q){const te=()=>{delete w.__boundDepthTexture,delete w.__depthDisposeCallback,Q.removeEventListener("dispose",te)};Q.addEventListener("dispose",te),w.__depthDisposeCallback=te}w.__boundDepthTexture=Q}if(P.depthTexture&&!w.__autoAllocateDepthBuffer){if(W)throw new Error("target.depthTexture not supported in Cube render targets");oe(w.__webglFramebuffer,P)}else if(W){w.__webglDepthbuffer=[];for(let Q=0;Q<6;Q++)if(t.bindFramebuffer(s.FRAMEBUFFER,w.__webglFramebuffer[Q]),w.__webglDepthbuffer[Q]===void 0)w.__webglDepthbuffer[Q]=s.createRenderbuffer(),Z(w.__webglDepthbuffer[Q],P,!1);else{const te=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,j=w.__webglDepthbuffer[Q];s.bindRenderbuffer(s.RENDERBUFFER,j),s.framebufferRenderbuffer(s.FRAMEBUFFER,te,s.RENDERBUFFER,j)}}else if(t.bindFramebuffer(s.FRAMEBUFFER,w.__webglFramebuffer),w.__webglDepthbuffer===void 0)w.__webglDepthbuffer=s.createRenderbuffer(),Z(w.__webglDepthbuffer,P,!1);else{const Q=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,te=w.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,te),s.framebufferRenderbuffer(s.FRAMEBUFFER,Q,s.RENDERBUFFER,te)}t.bindFramebuffer(s.FRAMEBUFFER,null)}function Se(P,w,W){const Q=n.get(P);w!==void 0&&J(Q.__webglFramebuffer,P,P.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),W!==void 0&&he(P)}function Re(P){const w=P.texture,W=n.get(P),Q=n.get(w);P.addEventListener("dispose",T);const te=P.textures,j=P.isWebGLCubeRenderTarget===!0,we=te.length>1;if(we||(Q.__webglTexture===void 0&&(Q.__webglTexture=s.createTexture()),Q.__version=w.version,o.memory.textures++),j){W.__webglFramebuffer=[];for(let ue=0;ue<6;ue++)if(w.mipmaps&&w.mipmaps.length>0){W.__webglFramebuffer[ue]=[];for(let me=0;me<w.mipmaps.length;me++)W.__webglFramebuffer[ue][me]=s.createFramebuffer()}else W.__webglFramebuffer[ue]=s.createFramebuffer()}else{if(w.mipmaps&&w.mipmaps.length>0){W.__webglFramebuffer=[];for(let ue=0;ue<w.mipmaps.length;ue++)W.__webglFramebuffer[ue]=s.createFramebuffer()}else W.__webglFramebuffer=s.createFramebuffer();if(we)for(let ue=0,me=te.length;ue<me;ue++){const qe=n.get(te[ue]);qe.__webglTexture===void 0&&(qe.__webglTexture=s.createTexture(),o.memory.textures++)}if(P.samples>0&&We(P)===!1){W.__webglMultisampledFramebuffer=s.createFramebuffer(),W.__webglColorRenderbuffer=[],t.bindFramebuffer(s.FRAMEBUFFER,W.__webglMultisampledFramebuffer);for(let ue=0;ue<te.length;ue++){const me=te[ue];W.__webglColorRenderbuffer[ue]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,W.__webglColorRenderbuffer[ue]);const qe=r.convert(me.format,me.colorSpace),ie=r.convert(me.type),ge=M(me.internalFormat,qe,ie,me.colorSpace,P.isXRRenderTarget===!0),Ce=Ge(P);s.renderbufferStorageMultisample(s.RENDERBUFFER,Ce,ge,P.width,P.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+ue,s.RENDERBUFFER,W.__webglColorRenderbuffer[ue])}s.bindRenderbuffer(s.RENDERBUFFER,null),P.depthBuffer&&(W.__webglDepthRenderbuffer=s.createRenderbuffer(),Z(W.__webglDepthRenderbuffer,P,!0)),t.bindFramebuffer(s.FRAMEBUFFER,null)}}if(j){t.bindTexture(s.TEXTURE_CUBE_MAP,Q.__webglTexture),Me(s.TEXTURE_CUBE_MAP,w);for(let ue=0;ue<6;ue++)if(w.mipmaps&&w.mipmaps.length>0)for(let me=0;me<w.mipmaps.length;me++)J(W.__webglFramebuffer[ue][me],P,w,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,me);else J(W.__webglFramebuffer[ue],P,w,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0);m(w)&&f(s.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(we){for(let ue=0,me=te.length;ue<me;ue++){const qe=te[ue],ie=n.get(qe);t.bindTexture(s.TEXTURE_2D,ie.__webglTexture),Me(s.TEXTURE_2D,qe),J(W.__webglFramebuffer,P,qe,s.COLOR_ATTACHMENT0+ue,s.TEXTURE_2D,0),m(qe)&&f(s.TEXTURE_2D)}t.unbindTexture()}else{let ue=s.TEXTURE_2D;if((P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(ue=P.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),t.bindTexture(ue,Q.__webglTexture),Me(ue,w),w.mipmaps&&w.mipmaps.length>0)for(let me=0;me<w.mipmaps.length;me++)J(W.__webglFramebuffer[me],P,w,s.COLOR_ATTACHMENT0,ue,me);else J(W.__webglFramebuffer,P,w,s.COLOR_ATTACHMENT0,ue,0);m(w)&&f(ue),t.unbindTexture()}P.depthBuffer&&he(P)}function Ae(P){const w=P.textures;for(let W=0,Q=w.length;W<Q;W++){const te=w[W];if(m(te)){const j=S(P),we=n.get(te).__webglTexture;t.bindTexture(j,we),f(j),t.unbindTexture()}}}const ze=[],F=[];function Ht(P){if(P.samples>0){if(We(P)===!1){const w=P.textures,W=P.width,Q=P.height;let te=s.COLOR_BUFFER_BIT;const j=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,we=n.get(P),ue=w.length>1;if(ue)for(let me=0;me<w.length;me++)t.bindFramebuffer(s.FRAMEBUFFER,we.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+me,s.RENDERBUFFER,null),t.bindFramebuffer(s.FRAMEBUFFER,we.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+me,s.TEXTURE_2D,null,0);t.bindFramebuffer(s.READ_FRAMEBUFFER,we.__webglMultisampledFramebuffer),t.bindFramebuffer(s.DRAW_FRAMEBUFFER,we.__webglFramebuffer);for(let me=0;me<w.length;me++){if(P.resolveDepthBuffer&&(P.depthBuffer&&(te|=s.DEPTH_BUFFER_BIT),P.stencilBuffer&&P.resolveStencilBuffer&&(te|=s.STENCIL_BUFFER_BIT)),ue){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,we.__webglColorRenderbuffer[me]);const qe=n.get(w[me]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,qe,0)}s.blitFramebuffer(0,0,W,Q,0,0,W,Q,te,s.NEAREST),l===!0&&(ze.length=0,F.length=0,ze.push(s.COLOR_ATTACHMENT0+me),P.depthBuffer&&P.resolveDepthBuffer===!1&&(ze.push(j),F.push(j),s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,F)),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,ze))}if(t.bindFramebuffer(s.READ_FRAMEBUFFER,null),t.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),ue)for(let me=0;me<w.length;me++){t.bindFramebuffer(s.FRAMEBUFFER,we.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+me,s.RENDERBUFFER,we.__webglColorRenderbuffer[me]);const qe=n.get(w[me]).__webglTexture;t.bindFramebuffer(s.FRAMEBUFFER,we.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+me,s.TEXTURE_2D,qe,0)}t.bindFramebuffer(s.DRAW_FRAMEBUFFER,we.__webglMultisampledFramebuffer)}else if(P.depthBuffer&&P.resolveDepthBuffer===!1&&l){const w=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[w])}}}function Ge(P){return Math.min(i.maxSamples,P.samples)}function We(P){const w=n.get(P);return P.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&w.__useRenderToTexture!==!1}function Te(P){const w=o.render.frame;h.get(P)!==w&&(h.set(P,w),P.update())}function st(P,w){const W=P.colorSpace,Q=P.format,te=P.type;return P.isCompressedTexture===!0||P.isVideoTexture===!0||W!==Wi&&W!==kn&&(Ye.getTransfer(W)===Qe?(Q!==$t||te!==wn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",W)),w}function be(P){return typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement?(c.width=P.naturalWidth||P.width,c.height=P.naturalHeight||P.height):typeof VideoFrame<"u"&&P instanceof VideoFrame?(c.width=P.displayWidth,c.height=P.displayHeight):(c.width=P.width,c.height=P.height),c}this.allocateTextureUnit=D,this.resetTextureUnits=I,this.setTexture2D=G,this.setTexture2DArray=H,this.setTexture3D=Y,this.setTextureCube=B,this.rebindTextures=Se,this.setupRenderTarget=Re,this.updateRenderTargetMipmap=Ae,this.updateMultisampleRenderTarget=Ht,this.setupDepthRenderbuffer=he,this.setupFrameBufferTexture=J,this.useMultisampledRTT=We}function Zg(s,e){function t(n,i=kn){let r;const o=Ye.getTransfer(i);if(n===wn)return s.UNSIGNED_BYTE;if(n===ko)return s.UNSIGNED_SHORT_4_4_4_4;if(n===Oo)return s.UNSIGNED_SHORT_5_5_5_1;if(n===ch)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===oh)return s.BYTE;if(n===lh)return s.SHORT;if(n===gs)return s.UNSIGNED_SHORT;if(n===Fo)return s.INT;if(n===si)return s.UNSIGNED_INT;if(n===cn)return s.FLOAT;if(n===_s)return s.HALF_FLOAT;if(n===hh)return s.ALPHA;if(n===uh)return s.RGB;if(n===$t)return s.RGBA;if(n===dh)return s.LUMINANCE;if(n===fh)return s.LUMINANCE_ALPHA;if(n===Li)return s.DEPTH_COMPONENT;if(n===Vi)return s.DEPTH_STENCIL;if(n===Bo)return s.RED;if(n===zo)return s.RED_INTEGER;if(n===ph)return s.RG;if(n===Ho)return s.RG_INTEGER;if(n===Vo)return s.RGBA_INTEGER;if(n===er||n===tr||n===nr||n===ir)if(o===Qe)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===er)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===tr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===nr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===ir)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===er)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===tr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===nr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===ir)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Va||n===Ga||n===Wa||n===Xa)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Va)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Ga)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Wa)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Xa)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===qa||n===Ya||n===$a)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===qa||n===Ya)return o===Qe?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===$a)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Ka||n===ja||n===Za||n===Ja||n===Qa||n===eo||n===to||n===no||n===io||n===so||n===ro||n===ao||n===oo||n===lo)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Ka)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===ja)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Za)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Ja)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Qa)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===eo)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===to)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===no)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===io)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===so)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===ro)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===ao)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===oo)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===lo)return o===Qe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===sr||n===co||n===ho)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===sr)return o===Qe?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===co)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===ho)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===mh||n===uo||n===fo||n===po)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===sr)return r.COMPRESSED_RED_RGTC1_EXT;if(n===uo)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===fo)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===po)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Hi?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:t}}class Jg extends Wt{constructor(e=[]){super(),this.isArrayCamera=!0,this.cameras=e}}class dt extends ft{constructor(){super(),this.isGroup=!0,this.type="Group"}}const Qg={type:"move"};class jr{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new dt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new dt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new z,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new z),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new dt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new z,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new z),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let i=null,r=null,o=null;const a=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){o=!0;for(const x of e.hand.values()){const m=t.getJointPose(x,n),f=this._getHandJoint(c,x);m!==null&&(f.matrix.fromArray(m.transform.matrix),f.matrix.decompose(f.position,f.rotation,f.scale),f.matrixWorldNeedsUpdate=!0,f.jointRadius=m.radius),f.visible=m!==null}const h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=h.position.distanceTo(u.position),p=.02,g=.005;c.inputState.pinching&&d>p+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=p-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));a!==null&&(i=t.getPose(e.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(a.matrix.fromArray(i.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,i.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(i.linearVelocity)):a.hasLinearVelocity=!1,i.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(i.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(Qg)))}return a!==null&&(a.visible=i!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new dt;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const e0=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,t0=`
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

}`;class n0{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,n){if(this.texture===null){const i=new wt,r=e.properties.get(i);r.__webglTexture=t.texture,(t.depthNear!=n.depthNear||t.depthFar!=n.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=i}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new En({vertexShader:e0,fragmentShader:t0,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Ve(new tn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class i0 extends Xi{constructor(e,t){super();const n=this;let i=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,u=null,d=null,p=null,g=null;const x=new n0,m=t.getContextAttributes();let f=null,S=null;const M=[],_=[],R=new Le;let b=null;const T=new Wt;T.viewport=new ut;const C=new Wt;C.viewport=new ut;const v=[T,C],y=new Jg;let A=null,I=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(L){let V=M[L];return V===void 0&&(V=new jr,M[L]=V),V.getTargetRaySpace()},this.getControllerGrip=function(L){let V=M[L];return V===void 0&&(V=new jr,M[L]=V),V.getGripSpace()},this.getHand=function(L){let V=M[L];return V===void 0&&(V=new jr,M[L]=V),V.getHandSpace()};function D(L){const V=_.indexOf(L.inputSource);if(V===-1)return;const J=M[V];J!==void 0&&(J.update(L.inputSource,L.frame,c||o),J.dispatchEvent({type:L.type,data:L.inputSource}))}function U(){i.removeEventListener("select",D),i.removeEventListener("selectstart",D),i.removeEventListener("selectend",D),i.removeEventListener("squeeze",D),i.removeEventListener("squeezestart",D),i.removeEventListener("squeezeend",D),i.removeEventListener("end",U),i.removeEventListener("inputsourceschange",G);for(let L=0;L<M.length;L++){const V=_[L];V!==null&&(_[L]=null,M[L].disconnect(V))}A=null,I=null,x.reset(),e.setRenderTarget(f),p=null,d=null,u=null,i=null,S=null,$.stop(),n.isPresenting=!1,e.setPixelRatio(b),e.setSize(R.width,R.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(L){r=L,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(L){a=L,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(L){c=L},this.getBaseLayer=function(){return d!==null?d:p},this.getBinding=function(){return u},this.getFrame=function(){return g},this.getSession=function(){return i},this.setSession=async function(L){if(i=L,i!==null){if(f=e.getRenderTarget(),i.addEventListener("select",D),i.addEventListener("selectstart",D),i.addEventListener("selectend",D),i.addEventListener("squeeze",D),i.addEventListener("squeezestart",D),i.addEventListener("squeezeend",D),i.addEventListener("end",U),i.addEventListener("inputsourceschange",G),m.xrCompatible!==!0&&await t.makeXRCompatible(),b=e.getPixelRatio(),e.getSize(R),i.renderState.layers===void 0){const V={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:r};p=new XRWebGLLayer(i,t,V),i.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),S=new ri(p.framebufferWidth,p.framebufferHeight,{format:$t,type:wn,colorSpace:e.outputColorSpace,stencilBuffer:m.stencil})}else{let V=null,J=null,Z=null;m.depth&&(Z=m.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,V=m.stencil?Vi:Li,J=m.stencil?Hi:si);const oe={colorFormat:t.RGBA8,depthFormat:Z,scaleFactor:r};u=new XRWebGLBinding(i,t),d=u.createProjectionLayer(oe),i.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),S=new ri(d.textureWidth,d.textureHeight,{format:$t,type:wn,depthTexture:new Ih(d.textureWidth,d.textureHeight,J,void 0,void 0,void 0,void 0,void 0,void 0,V),stencilBuffer:m.stencil,colorSpace:e.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await i.requestReferenceSpace(a),$.setContext(i),$.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return x.getDepthTexture()};function G(L){for(let V=0;V<L.removed.length;V++){const J=L.removed[V],Z=_.indexOf(J);Z>=0&&(_[Z]=null,M[Z].disconnect(J))}for(let V=0;V<L.added.length;V++){const J=L.added[V];let Z=_.indexOf(J);if(Z===-1){for(let he=0;he<M.length;he++)if(he>=_.length){_.push(J),Z=he;break}else if(_[he]===null){_[he]=J,Z=he;break}if(Z===-1)break}const oe=M[Z];oe&&oe.connect(J)}}const H=new z,Y=new z;function B(L,V,J){H.setFromMatrixPosition(V.matrixWorld),Y.setFromMatrixPosition(J.matrixWorld);const Z=H.distanceTo(Y),oe=V.projectionMatrix.elements,he=J.projectionMatrix.elements,Se=oe[14]/(oe[10]-1),Re=oe[14]/(oe[10]+1),Ae=(oe[9]+1)/oe[5],ze=(oe[9]-1)/oe[5],F=(oe[8]-1)/oe[0],Ht=(he[8]+1)/he[0],Ge=Se*F,We=Se*Ht,Te=Z/(-F+Ht),st=Te*-F;if(V.matrixWorld.decompose(L.position,L.quaternion,L.scale),L.translateX(st),L.translateZ(Te),L.matrixWorld.compose(L.position,L.quaternion,L.scale),L.matrixWorldInverse.copy(L.matrixWorld).invert(),oe[10]===-1)L.projectionMatrix.copy(V.projectionMatrix),L.projectionMatrixInverse.copy(V.projectionMatrixInverse);else{const be=Se+Te,P=Re+Te,w=Ge-st,W=We+(Z-st),Q=Ae*Re/P*be,te=ze*Re/P*be;L.projectionMatrix.makePerspective(w,W,Q,te,be,P),L.projectionMatrixInverse.copy(L.projectionMatrix).invert()}}function ne(L,V){V===null?L.matrixWorld.copy(L.matrix):L.matrixWorld.multiplyMatrices(V.matrixWorld,L.matrix),L.matrixWorldInverse.copy(L.matrixWorld).invert()}this.updateCamera=function(L){if(i===null)return;let V=L.near,J=L.far;x.texture!==null&&(x.depthNear>0&&(V=x.depthNear),x.depthFar>0&&(J=x.depthFar)),y.near=C.near=T.near=V,y.far=C.far=T.far=J,(A!==y.near||I!==y.far)&&(i.updateRenderState({depthNear:y.near,depthFar:y.far}),A=y.near,I=y.far),T.layers.mask=L.layers.mask|2,C.layers.mask=L.layers.mask|4,y.layers.mask=T.layers.mask|C.layers.mask;const Z=L.parent,oe=y.cameras;ne(y,Z);for(let he=0;he<oe.length;he++)ne(oe[he],Z);oe.length===2?B(y,T,C):y.projectionMatrix.copy(T.projectionMatrix),re(L,y,Z)};function re(L,V,J){J===null?L.matrix.copy(V.matrixWorld):(L.matrix.copy(J.matrixWorld),L.matrix.invert(),L.matrix.multiply(V.matrixWorld)),L.matrix.decompose(L.position,L.quaternion,L.scale),L.updateMatrixWorld(!0),L.projectionMatrix.copy(V.projectionMatrix),L.projectionMatrixInverse.copy(V.projectionMatrixInverse),L.isPerspectiveCamera&&(L.fov=go*2*Math.atan(1/L.projectionMatrix.elements[5]),L.zoom=1)}this.getCamera=function(){return y},this.getFoveation=function(){if(!(d===null&&p===null))return l},this.setFoveation=function(L){l=L,d!==null&&(d.fixedFoveation=L),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=L)},this.hasDepthSensing=function(){return x.texture!==null},this.getDepthSensingMesh=function(){return x.getMesh(y)};let ae=null;function Me(L,V){if(h=V.getViewerPose(c||o),g=V,h!==null){const J=h.views;p!==null&&(e.setRenderTargetFramebuffer(S,p.framebuffer),e.setRenderTarget(S));let Z=!1;J.length!==y.cameras.length&&(y.cameras.length=0,Z=!0);for(let he=0;he<J.length;he++){const Se=J[he];let Re=null;if(p!==null)Re=p.getViewport(Se);else{const ze=u.getViewSubImage(d,Se);Re=ze.viewport,he===0&&(e.setRenderTargetTextures(S,ze.colorTexture,d.ignoreDepthValues?void 0:ze.depthStencilTexture),e.setRenderTarget(S))}let Ae=v[he];Ae===void 0&&(Ae=new Wt,Ae.layers.enable(he),Ae.viewport=new ut,v[he]=Ae),Ae.matrix.fromArray(Se.transform.matrix),Ae.matrix.decompose(Ae.position,Ae.quaternion,Ae.scale),Ae.projectionMatrix.fromArray(Se.projectionMatrix),Ae.projectionMatrixInverse.copy(Ae.projectionMatrix).invert(),Ae.viewport.set(Re.x,Re.y,Re.width,Re.height),he===0&&(y.matrix.copy(Ae.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),Z===!0&&y.cameras.push(Ae)}const oe=i.enabledFeatures;if(oe&&oe.includes("depth-sensing")){const he=u.getDepthInformation(J[0]);he&&he.isValid&&he.texture&&x.init(e,he,i.renderState)}}for(let J=0;J<M.length;J++){const Z=_[J],oe=M[J];Z!==null&&oe!==void 0&&oe.update(Z,V,c||o)}ae&&ae(L,V),V.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:V}),g=null}const $=new Rh;$.setAnimationLoop(Me),this.setAnimationLoop=function(L){ae=L},this.dispose=function(){}}}const jn=new un,s0=new tt;function r0(s,e){function t(m,f){m.matrixAutoUpdate===!0&&m.updateMatrix(),f.value.copy(m.matrix)}function n(m,f){f.color.getRGB(m.fogColor.value,Th(s)),f.isFog?(m.fogNear.value=f.near,m.fogFar.value=f.far):f.isFogExp2&&(m.fogDensity.value=f.density)}function i(m,f,S,M,_){f.isMeshBasicMaterial||f.isMeshLambertMaterial?r(m,f):f.isMeshToonMaterial?(r(m,f),u(m,f)):f.isMeshPhongMaterial?(r(m,f),h(m,f)):f.isMeshStandardMaterial?(r(m,f),d(m,f),f.isMeshPhysicalMaterial&&p(m,f,_)):f.isMeshMatcapMaterial?(r(m,f),g(m,f)):f.isMeshDepthMaterial?r(m,f):f.isMeshDistanceMaterial?(r(m,f),x(m,f)):f.isMeshNormalMaterial?r(m,f):f.isLineBasicMaterial?(o(m,f),f.isLineDashedMaterial&&a(m,f)):f.isPointsMaterial?l(m,f,S,M):f.isSpriteMaterial?c(m,f):f.isShadowMaterial?(m.color.value.copy(f.color),m.opacity.value=f.opacity):f.isShaderMaterial&&(f.uniformsNeedUpdate=!1)}function r(m,f){m.opacity.value=f.opacity,f.color&&m.diffuse.value.copy(f.color),f.emissive&&m.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity),f.map&&(m.map.value=f.map,t(f.map,m.mapTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,t(f.alphaMap,m.alphaMapTransform)),f.bumpMap&&(m.bumpMap.value=f.bumpMap,t(f.bumpMap,m.bumpMapTransform),m.bumpScale.value=f.bumpScale,f.side===Ft&&(m.bumpScale.value*=-1)),f.normalMap&&(m.normalMap.value=f.normalMap,t(f.normalMap,m.normalMapTransform),m.normalScale.value.copy(f.normalScale),f.side===Ft&&m.normalScale.value.negate()),f.displacementMap&&(m.displacementMap.value=f.displacementMap,t(f.displacementMap,m.displacementMapTransform),m.displacementScale.value=f.displacementScale,m.displacementBias.value=f.displacementBias),f.emissiveMap&&(m.emissiveMap.value=f.emissiveMap,t(f.emissiveMap,m.emissiveMapTransform)),f.specularMap&&(m.specularMap.value=f.specularMap,t(f.specularMap,m.specularMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest);const S=e.get(f),M=S.envMap,_=S.envMapRotation;M&&(m.envMap.value=M,jn.copy(_),jn.x*=-1,jn.y*=-1,jn.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(jn.y*=-1,jn.z*=-1),m.envMapRotation.value.setFromMatrix4(s0.makeRotationFromEuler(jn)),m.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=f.reflectivity,m.ior.value=f.ior,m.refractionRatio.value=f.refractionRatio),f.lightMap&&(m.lightMap.value=f.lightMap,m.lightMapIntensity.value=f.lightMapIntensity,t(f.lightMap,m.lightMapTransform)),f.aoMap&&(m.aoMap.value=f.aoMap,m.aoMapIntensity.value=f.aoMapIntensity,t(f.aoMap,m.aoMapTransform))}function o(m,f){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,f.map&&(m.map.value=f.map,t(f.map,m.mapTransform))}function a(m,f){m.dashSize.value=f.dashSize,m.totalSize.value=f.dashSize+f.gapSize,m.scale.value=f.scale}function l(m,f,S,M){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,m.size.value=f.size*S,m.scale.value=M*.5,f.map&&(m.map.value=f.map,t(f.map,m.uvTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,t(f.alphaMap,m.alphaMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest)}function c(m,f){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,m.rotation.value=f.rotation,f.map&&(m.map.value=f.map,t(f.map,m.mapTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,t(f.alphaMap,m.alphaMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest)}function h(m,f){m.specular.value.copy(f.specular),m.shininess.value=Math.max(f.shininess,1e-4)}function u(m,f){f.gradientMap&&(m.gradientMap.value=f.gradientMap)}function d(m,f){m.metalness.value=f.metalness,f.metalnessMap&&(m.metalnessMap.value=f.metalnessMap,t(f.metalnessMap,m.metalnessMapTransform)),m.roughness.value=f.roughness,f.roughnessMap&&(m.roughnessMap.value=f.roughnessMap,t(f.roughnessMap,m.roughnessMapTransform)),f.envMap&&(m.envMapIntensity.value=f.envMapIntensity)}function p(m,f,S){m.ior.value=f.ior,f.sheen>0&&(m.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen),m.sheenRoughness.value=f.sheenRoughness,f.sheenColorMap&&(m.sheenColorMap.value=f.sheenColorMap,t(f.sheenColorMap,m.sheenColorMapTransform)),f.sheenRoughnessMap&&(m.sheenRoughnessMap.value=f.sheenRoughnessMap,t(f.sheenRoughnessMap,m.sheenRoughnessMapTransform))),f.clearcoat>0&&(m.clearcoat.value=f.clearcoat,m.clearcoatRoughness.value=f.clearcoatRoughness,f.clearcoatMap&&(m.clearcoatMap.value=f.clearcoatMap,t(f.clearcoatMap,m.clearcoatMapTransform)),f.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=f.clearcoatRoughnessMap,t(f.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),f.clearcoatNormalMap&&(m.clearcoatNormalMap.value=f.clearcoatNormalMap,t(f.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(f.clearcoatNormalScale),f.side===Ft&&m.clearcoatNormalScale.value.negate())),f.dispersion>0&&(m.dispersion.value=f.dispersion),f.iridescence>0&&(m.iridescence.value=f.iridescence,m.iridescenceIOR.value=f.iridescenceIOR,m.iridescenceThicknessMinimum.value=f.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=f.iridescenceThicknessRange[1],f.iridescenceMap&&(m.iridescenceMap.value=f.iridescenceMap,t(f.iridescenceMap,m.iridescenceMapTransform)),f.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=f.iridescenceThicknessMap,t(f.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),f.transmission>0&&(m.transmission.value=f.transmission,m.transmissionSamplerMap.value=S.texture,m.transmissionSamplerSize.value.set(S.width,S.height),f.transmissionMap&&(m.transmissionMap.value=f.transmissionMap,t(f.transmissionMap,m.transmissionMapTransform)),m.thickness.value=f.thickness,f.thicknessMap&&(m.thicknessMap.value=f.thicknessMap,t(f.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=f.attenuationDistance,m.attenuationColor.value.copy(f.attenuationColor)),f.anisotropy>0&&(m.anisotropyVector.value.set(f.anisotropy*Math.cos(f.anisotropyRotation),f.anisotropy*Math.sin(f.anisotropyRotation)),f.anisotropyMap&&(m.anisotropyMap.value=f.anisotropyMap,t(f.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=f.specularIntensity,m.specularColor.value.copy(f.specularColor),f.specularColorMap&&(m.specularColorMap.value=f.specularColorMap,t(f.specularColorMap,m.specularColorMapTransform)),f.specularIntensityMap&&(m.specularIntensityMap.value=f.specularIntensityMap,t(f.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,f){f.matcap&&(m.matcap.value=f.matcap)}function x(m,f){const S=e.get(f).light;m.referencePosition.value.setFromMatrixPosition(S.matrixWorld),m.nearDistance.value=S.shadow.camera.near,m.farDistance.value=S.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function a0(s,e,t,n){let i={},r={},o=[];const a=s.getParameter(s.MAX_UNIFORM_BUFFER_BINDINGS);function l(S,M){const _=M.program;n.uniformBlockBinding(S,_)}function c(S,M){let _=i[S.id];_===void 0&&(g(S),_=h(S),i[S.id]=_,S.addEventListener("dispose",m));const R=M.program;n.updateUBOMapping(S,R);const b=e.render.frame;r[S.id]!==b&&(d(S),r[S.id]=b)}function h(S){const M=u();S.__bindingPointIndex=M;const _=s.createBuffer(),R=S.__size,b=S.usage;return s.bindBuffer(s.UNIFORM_BUFFER,_),s.bufferData(s.UNIFORM_BUFFER,R,b),s.bindBuffer(s.UNIFORM_BUFFER,null),s.bindBufferBase(s.UNIFORM_BUFFER,M,_),_}function u(){for(let S=0;S<a;S++)if(o.indexOf(S)===-1)return o.push(S),S;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(S){const M=i[S.id],_=S.uniforms,R=S.__cache;s.bindBuffer(s.UNIFORM_BUFFER,M);for(let b=0,T=_.length;b<T;b++){const C=Array.isArray(_[b])?_[b]:[_[b]];for(let v=0,y=C.length;v<y;v++){const A=C[v];if(p(A,b,v,R)===!0){const I=A.__offset,D=Array.isArray(A.value)?A.value:[A.value];let U=0;for(let G=0;G<D.length;G++){const H=D[G],Y=x(H);typeof H=="number"||typeof H=="boolean"?(A.__data[0]=H,s.bufferSubData(s.UNIFORM_BUFFER,I+U,A.__data)):H.isMatrix3?(A.__data[0]=H.elements[0],A.__data[1]=H.elements[1],A.__data[2]=H.elements[2],A.__data[3]=0,A.__data[4]=H.elements[3],A.__data[5]=H.elements[4],A.__data[6]=H.elements[5],A.__data[7]=0,A.__data[8]=H.elements[6],A.__data[9]=H.elements[7],A.__data[10]=H.elements[8],A.__data[11]=0):(H.toArray(A.__data,U),U+=Y.storage/Float32Array.BYTES_PER_ELEMENT)}s.bufferSubData(s.UNIFORM_BUFFER,I,A.__data)}}}s.bindBuffer(s.UNIFORM_BUFFER,null)}function p(S,M,_,R){const b=S.value,T=M+"_"+_;if(R[T]===void 0)return typeof b=="number"||typeof b=="boolean"?R[T]=b:R[T]=b.clone(),!0;{const C=R[T];if(typeof b=="number"||typeof b=="boolean"){if(C!==b)return R[T]=b,!0}else if(C.equals(b)===!1)return C.copy(b),!0}return!1}function g(S){const M=S.uniforms;let _=0;const R=16;for(let T=0,C=M.length;T<C;T++){const v=Array.isArray(M[T])?M[T]:[M[T]];for(let y=0,A=v.length;y<A;y++){const I=v[y],D=Array.isArray(I.value)?I.value:[I.value];for(let U=0,G=D.length;U<G;U++){const H=D[U],Y=x(H),B=_%R,ne=B%Y.boundary,re=B+ne;_+=ne,re!==0&&R-re<Y.storage&&(_+=R-re),I.__data=new Float32Array(Y.storage/Float32Array.BYTES_PER_ELEMENT),I.__offset=_,_+=Y.storage}}}const b=_%R;return b>0&&(_+=R-b),S.__size=_,S.__cache={},this}function x(S){const M={boundary:0,storage:0};return typeof S=="number"||typeof S=="boolean"?(M.boundary=4,M.storage=4):S.isVector2?(M.boundary=8,M.storage=8):S.isVector3||S.isColor?(M.boundary=16,M.storage=12):S.isVector4?(M.boundary=16,M.storage=16):S.isMatrix3?(M.boundary=48,M.storage=48):S.isMatrix4?(M.boundary=64,M.storage=64):S.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",S),M}function m(S){const M=S.target;M.removeEventListener("dispose",m);const _=o.indexOf(M.__bindingPointIndex);o.splice(_,1),s.deleteBuffer(i[M.id]),delete i[M.id],delete r[M.id]}function f(){for(const S in i)s.deleteBuffer(i[S]);o=[],i={},r={}}return{bind:l,update:c,dispose:f}}class o0{constructor(e={}){const{canvas:t=$u(),context:n=null,depth:i=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reverseDepthBuffer:d=!1}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=o;const g=new Uint32Array(4),x=new Int32Array(4);let m=null,f=null;const S=[],M=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Dt,this.toneMapping=zn,this.toneMappingExposure=1;const _=this;let R=!1,b=0,T=0,C=null,v=-1,y=null;const A=new ut,I=new ut;let D=null;const U=new Be(0);let G=0,H=t.width,Y=t.height,B=1,ne=null,re=null;const ae=new ut(0,0,H,Y),Me=new ut(0,0,H,Y);let $=!1;const L=new Go;let V=!1,J=!1;const Z=new tt,oe=new tt,he=new z,Se=new ut,Re={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Ae=!1;function ze(){return C===null?B:1}let F=n;function Ht(E,k){return t.getContext(E,k)}try{const E={alpha:!0,depth:i,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Uo}`),t.addEventListener("webglcontextlost",ee,!1),t.addEventListener("webglcontextrestored",pe,!1),t.addEventListener("webglcontextcreationerror",de,!1),F===null){const k="webgl2";if(F=Ht(k,E),F===null)throw Ht(k)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(E){throw console.error("THREE.WebGLRenderer: "+E.message),E}let Ge,We,Te,st,be,P,w,W,Q,te,j,we,ue,me,qe,ie,ge,Ce,Pe,xe,Xe,ke,nt,N;function ce(){Ge=new dm(F),Ge.init(),ke=new Zg(F,Ge),We=new am(F,Ge,e,ke),Te=new $g(F,Ge),We.reverseDepthBuffer&&d&&Te.buffers.depth.setReversed(!0),st=new mm(F),be=new Lg,P=new jg(F,Ge,Te,be,We,ke,st),w=new lm(_),W=new um(_),Q=new Md(F),nt=new sm(F,Q),te=new fm(F,Q,st,nt),j=new xm(F,te,Q,st),Pe=new gm(F,We,P),ie=new om(be),we=new Dg(_,w,W,Ge,We,nt,ie),ue=new r0(_,be),me=new Ng,qe=new Hg(Ge),Ce=new im(_,w,W,Te,j,p,l),ge=new qg(_,j,We),N=new a0(F,st,We,Te),xe=new rm(F,Ge,st),Xe=new pm(F,Ge,st),st.programs=we.programs,_.capabilities=We,_.extensions=Ge,_.properties=be,_.renderLists=me,_.shadowMap=ge,_.state=Te,_.info=st}ce();const K=new i0(_,F);this.xr=K,this.getContext=function(){return F},this.getContextAttributes=function(){return F.getContextAttributes()},this.forceContextLoss=function(){const E=Ge.get("WEBGL_lose_context");E&&E.loseContext()},this.forceContextRestore=function(){const E=Ge.get("WEBGL_lose_context");E&&E.restoreContext()},this.getPixelRatio=function(){return B},this.setPixelRatio=function(E){E!==void 0&&(B=E,this.setSize(H,Y,!1))},this.getSize=function(E){return E.set(H,Y)},this.setSize=function(E,k,X=!0){if(K.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}H=E,Y=k,t.width=Math.floor(E*B),t.height=Math.floor(k*B),X===!0&&(t.style.width=E+"px",t.style.height=k+"px"),this.setViewport(0,0,E,k)},this.getDrawingBufferSize=function(E){return E.set(H*B,Y*B).floor()},this.setDrawingBufferSize=function(E,k,X){H=E,Y=k,B=X,t.width=Math.floor(E*X),t.height=Math.floor(k*X),this.setViewport(0,0,E,k)},this.getCurrentViewport=function(E){return E.copy(A)},this.getViewport=function(E){return E.copy(ae)},this.setViewport=function(E,k,X,q){E.isVector4?ae.set(E.x,E.y,E.z,E.w):ae.set(E,k,X,q),Te.viewport(A.copy(ae).multiplyScalar(B).round())},this.getScissor=function(E){return E.copy(Me)},this.setScissor=function(E,k,X,q){E.isVector4?Me.set(E.x,E.y,E.z,E.w):Me.set(E,k,X,q),Te.scissor(I.copy(Me).multiplyScalar(B).round())},this.getScissorTest=function(){return $},this.setScissorTest=function(E){Te.setScissorTest($=E)},this.setOpaqueSort=function(E){ne=E},this.setTransparentSort=function(E){re=E},this.getClearColor=function(E){return E.copy(Ce.getClearColor())},this.setClearColor=function(){Ce.setClearColor.apply(Ce,arguments)},this.getClearAlpha=function(){return Ce.getClearAlpha()},this.setClearAlpha=function(){Ce.setClearAlpha.apply(Ce,arguments)},this.clear=function(E=!0,k=!0,X=!0){let q=0;if(E){let O=!1;if(C!==null){const se=C.texture.format;O=se===Vo||se===Ho||se===zo}if(O){const se=C.texture.type,fe=se===wn||se===si||se===gs||se===Hi||se===ko||se===Oo,_e=Ce.getClearColor(),ve=Ce.getClearAlpha(),Ie=_e.r,Ne=_e.g,ye=_e.b;fe?(g[0]=Ie,g[1]=Ne,g[2]=ye,g[3]=ve,F.clearBufferuiv(F.COLOR,0,g)):(x[0]=Ie,x[1]=Ne,x[2]=ye,x[3]=ve,F.clearBufferiv(F.COLOR,0,x))}else q|=F.COLOR_BUFFER_BIT}k&&(q|=F.DEPTH_BUFFER_BIT),X&&(q|=F.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),F.clear(q)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",ee,!1),t.removeEventListener("webglcontextrestored",pe,!1),t.removeEventListener("webglcontextcreationerror",de,!1),me.dispose(),qe.dispose(),be.dispose(),w.dispose(),W.dispose(),j.dispose(),nt.dispose(),N.dispose(),we.dispose(),K.dispose(),K.removeEventListener("sessionstart",Jo),K.removeEventListener("sessionend",Qo),Wn.stop()};function ee(E){E.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),R=!0}function pe(){console.log("THREE.WebGLRenderer: Context Restored."),R=!1;const E=st.autoReset,k=ge.enabled,X=ge.autoUpdate,q=ge.needsUpdate,O=ge.type;ce(),st.autoReset=E,ge.enabled=k,ge.autoUpdate=X,ge.needsUpdate=q,ge.type=O}function de(E){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",E.statusMessage)}function Ue(E){const k=E.target;k.removeEventListener("dispose",Ue),ht(k)}function ht(E){Et(E),be.remove(E)}function Et(E){const k=be.get(E).programs;k!==void 0&&(k.forEach(function(X){we.releaseProgram(X)}),E.isShaderMaterial&&we.releaseShaderCache(E))}this.renderBufferDirect=function(E,k,X,q,O,se){k===null&&(k=Re);const fe=O.isMesh&&O.matrixWorld.determinant()<0,_e=iu(E,k,X,q,O);Te.setMaterial(q,fe);let ve=X.index,Ie=1;if(q.wireframe===!0){if(ve=te.getWireframeAttribute(X),ve===void 0)return;Ie=2}const Ne=X.drawRange,ye=X.attributes.position;let $e=Ne.start*Ie,it=(Ne.start+Ne.count)*Ie;se!==null&&($e=Math.max($e,se.start*Ie),it=Math.min(it,(se.start+se.count)*Ie)),ve!==null?($e=Math.max($e,0),it=Math.min(it,ve.count)):ye!=null&&($e=Math.max($e,0),it=Math.min(it,ye.count));const rt=it-$e;if(rt<0||rt===1/0)return;nt.setup(O,q,_e,X,ve);let It,Ke=xe;if(ve!==null&&(It=Q.get(ve),Ke=Xe,Ke.setIndex(It)),O.isMesh)q.wireframe===!0?(Te.setLineWidth(q.wireframeLinewidth*ze()),Ke.setMode(F.LINES)):Ke.setMode(F.TRIANGLES);else if(O.isLine){let Ee=q.linewidth;Ee===void 0&&(Ee=1),Te.setLineWidth(Ee*ze()),O.isLineSegments?Ke.setMode(F.LINES):O.isLineLoop?Ke.setMode(F.LINE_LOOP):Ke.setMode(F.LINE_STRIP)}else O.isPoints?Ke.setMode(F.POINTS):O.isSprite&&Ke.setMode(F.TRIANGLES);if(O.isBatchedMesh)if(O._multiDrawInstances!==null)Ke.renderMultiDrawInstances(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount,O._multiDrawInstances);else if(Ge.get("WEBGL_multi_draw"))Ke.renderMultiDraw(O._multiDrawStarts,O._multiDrawCounts,O._multiDrawCount);else{const Ee=O._multiDrawStarts,fn=O._multiDrawCounts,je=O._multiDrawCount,jt=ve?Q.get(ve).bytesPerElement:1,hi=be.get(q).currentProgram.getUniforms();for(let kt=0;kt<je;kt++)hi.setValue(F,"_gl_DrawID",kt),Ke.render(Ee[kt]/jt,fn[kt])}else if(O.isInstancedMesh)Ke.renderInstances($e,rt,O.count);else if(X.isInstancedBufferGeometry){const Ee=X._maxInstanceCount!==void 0?X._maxInstanceCount:1/0,fn=Math.min(X.instanceCount,Ee);Ke.renderInstances($e,rt,fn)}else Ke.render($e,rt)};function Ze(E,k,X){E.transparent===!0&&E.side===Nt&&E.forceSinglePass===!1?(E.side=Ft,E.needsUpdate=!0,Ss(E,k,X),E.side=Vn,E.needsUpdate=!0,Ss(E,k,X),E.side=Nt):Ss(E,k,X)}this.compile=function(E,k,X=null){X===null&&(X=E),f=qe.get(X),f.init(k),M.push(f),X.traverseVisible(function(O){O.isLight&&O.layers.test(k.layers)&&(f.pushLight(O),O.castShadow&&f.pushShadow(O))}),E!==X&&E.traverseVisible(function(O){O.isLight&&O.layers.test(k.layers)&&(f.pushLight(O),O.castShadow&&f.pushShadow(O))}),f.setupLights();const q=new Set;return E.traverse(function(O){if(!(O.isMesh||O.isPoints||O.isLine||O.isSprite))return;const se=O.material;if(se)if(Array.isArray(se))for(let fe=0;fe<se.length;fe++){const _e=se[fe];Ze(_e,X,O),q.add(_e)}else Ze(se,X,O),q.add(se)}),M.pop(),f=null,q},this.compileAsync=function(E,k,X=null){const q=this.compile(E,k,X);return new Promise(O=>{function se(){if(q.forEach(function(fe){be.get(fe).currentProgram.isReady()&&q.delete(fe)}),q.size===0){O(E);return}setTimeout(se,10)}Ge.get("KHR_parallel_shader_compile")!==null?se():setTimeout(se,10)})};let Kt=null;function dn(E){Kt&&Kt(E)}function Jo(){Wn.stop()}function Qo(){Wn.start()}const Wn=new Rh;Wn.setAnimationLoop(dn),typeof self<"u"&&Wn.setContext(self),this.setAnimationLoop=function(E){Kt=E,K.setAnimationLoop(E),E===null?Wn.stop():Wn.start()},K.addEventListener("sessionstart",Jo),K.addEventListener("sessionend",Qo),this.render=function(E,k){if(k!==void 0&&k.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(R===!0)return;if(E.matrixWorldAutoUpdate===!0&&E.updateMatrixWorld(),k.parent===null&&k.matrixWorldAutoUpdate===!0&&k.updateMatrixWorld(),K.enabled===!0&&K.isPresenting===!0&&(K.cameraAutoUpdate===!0&&K.updateCamera(k),k=K.getCamera()),E.isScene===!0&&E.onBeforeRender(_,E,k,C),f=qe.get(E,M.length),f.init(k),M.push(f),oe.multiplyMatrices(k.projectionMatrix,k.matrixWorldInverse),L.setFromProjectionMatrix(oe),J=this.localClippingEnabled,V=ie.init(this.clippingPlanes,J),m=me.get(E,S.length),m.init(),S.push(m),K.enabled===!0&&K.isPresenting===!0){const se=_.xr.getDepthSensingMesh();se!==null&&yr(se,k,-1/0,_.sortObjects)}yr(E,k,0,_.sortObjects),m.finish(),_.sortObjects===!0&&m.sort(ne,re),Ae=K.enabled===!1||K.isPresenting===!1||K.hasDepthSensing()===!1,Ae&&Ce.addToRenderList(m,E),this.info.render.frame++,V===!0&&ie.beginShadows();const X=f.state.shadowsArray;ge.render(X,E,k),V===!0&&ie.endShadows(),this.info.autoReset===!0&&this.info.reset();const q=m.opaque,O=m.transmissive;if(f.setupLights(),k.isArrayCamera){const se=k.cameras;if(O.length>0)for(let fe=0,_e=se.length;fe<_e;fe++){const ve=se[fe];tl(q,O,E,ve)}Ae&&Ce.render(E);for(let fe=0,_e=se.length;fe<_e;fe++){const ve=se[fe];el(m,E,ve,ve.viewport)}}else O.length>0&&tl(q,O,E,k),Ae&&Ce.render(E),el(m,E,k);C!==null&&(P.updateMultisampleRenderTarget(C),P.updateRenderTargetMipmap(C)),E.isScene===!0&&E.onAfterRender(_,E,k),nt.resetDefaultState(),v=-1,y=null,M.pop(),M.length>0?(f=M[M.length-1],V===!0&&ie.setGlobalState(_.clippingPlanes,f.state.camera)):f=null,S.pop(),S.length>0?m=S[S.length-1]:m=null};function yr(E,k,X,q){if(E.visible===!1)return;if(E.layers.test(k.layers)){if(E.isGroup)X=E.renderOrder;else if(E.isLOD)E.autoUpdate===!0&&E.update(k);else if(E.isLight)f.pushLight(E),E.castShadow&&f.pushShadow(E);else if(E.isSprite){if(!E.frustumCulled||L.intersectsSprite(E)){q&&Se.setFromMatrixPosition(E.matrixWorld).applyMatrix4(oe);const fe=j.update(E),_e=E.material;_e.visible&&m.push(E,fe,_e,X,Se.z,null)}}else if((E.isMesh||E.isLine||E.isPoints)&&(!E.frustumCulled||L.intersectsObject(E))){const fe=j.update(E),_e=E.material;if(q&&(E.boundingSphere!==void 0?(E.boundingSphere===null&&E.computeBoundingSphere(),Se.copy(E.boundingSphere.center)):(fe.boundingSphere===null&&fe.computeBoundingSphere(),Se.copy(fe.boundingSphere.center)),Se.applyMatrix4(E.matrixWorld).applyMatrix4(oe)),Array.isArray(_e)){const ve=fe.groups;for(let Ie=0,Ne=ve.length;Ie<Ne;Ie++){const ye=ve[Ie],$e=_e[ye.materialIndex];$e&&$e.visible&&m.push(E,fe,$e,X,Se.z,ye)}}else _e.visible&&m.push(E,fe,_e,X,Se.z,null)}}const se=E.children;for(let fe=0,_e=se.length;fe<_e;fe++)yr(se[fe],k,X,q)}function el(E,k,X,q){const O=E.opaque,se=E.transmissive,fe=E.transparent;f.setupLightsView(X),V===!0&&ie.setGlobalState(_.clippingPlanes,X),q&&Te.viewport(A.copy(q)),O.length>0&&Ms(O,k,X),se.length>0&&Ms(se,k,X),fe.length>0&&Ms(fe,k,X),Te.buffers.depth.setTest(!0),Te.buffers.depth.setMask(!0),Te.buffers.color.setMask(!0),Te.setPolygonOffset(!1)}function tl(E,k,X,q){if((X.isScene===!0?X.overrideMaterial:null)!==null)return;f.state.transmissionRenderTarget[q.id]===void 0&&(f.state.transmissionRenderTarget[q.id]=new ri(1,1,{generateMipmaps:!0,type:Ge.has("EXT_color_buffer_half_float")||Ge.has("EXT_color_buffer_float")?_s:wn,minFilter:ti,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Ye.workingColorSpace}));const se=f.state.transmissionRenderTarget[q.id],fe=q.viewport||A;se.setSize(fe.z,fe.w);const _e=_.getRenderTarget();_.setRenderTarget(se),_.getClearColor(U),G=_.getClearAlpha(),G<1&&_.setClearColor(16777215,.5),_.clear(),Ae&&Ce.render(X);const ve=_.toneMapping;_.toneMapping=zn;const Ie=q.viewport;if(q.viewport!==void 0&&(q.viewport=void 0),f.setupLightsView(q),V===!0&&ie.setGlobalState(_.clippingPlanes,q),Ms(E,X,q),P.updateMultisampleRenderTarget(se),P.updateRenderTargetMipmap(se),Ge.has("WEBGL_multisampled_render_to_texture")===!1){let Ne=!1;for(let ye=0,$e=k.length;ye<$e;ye++){const it=k[ye],rt=it.object,It=it.geometry,Ke=it.material,Ee=it.group;if(Ke.side===Nt&&rt.layers.test(q.layers)){const fn=Ke.side;Ke.side=Ft,Ke.needsUpdate=!0,nl(rt,X,q,It,Ke,Ee),Ke.side=fn,Ke.needsUpdate=!0,Ne=!0}}Ne===!0&&(P.updateMultisampleRenderTarget(se),P.updateRenderTargetMipmap(se))}_.setRenderTarget(_e),_.setClearColor(U,G),Ie!==void 0&&(q.viewport=Ie),_.toneMapping=ve}function Ms(E,k,X){const q=k.isScene===!0?k.overrideMaterial:null;for(let O=0,se=E.length;O<se;O++){const fe=E[O],_e=fe.object,ve=fe.geometry,Ie=q===null?fe.material:q,Ne=fe.group;_e.layers.test(X.layers)&&nl(_e,k,X,ve,Ie,Ne)}}function nl(E,k,X,q,O,se){E.onBeforeRender(_,k,X,q,O,se),E.modelViewMatrix.multiplyMatrices(X.matrixWorldInverse,E.matrixWorld),E.normalMatrix.getNormalMatrix(E.modelViewMatrix),O.onBeforeRender(_,k,X,q,E,se),O.transparent===!0&&O.side===Nt&&O.forceSinglePass===!1?(O.side=Ft,O.needsUpdate=!0,_.renderBufferDirect(X,k,q,O,E,se),O.side=Vn,O.needsUpdate=!0,_.renderBufferDirect(X,k,q,O,E,se),O.side=Nt):_.renderBufferDirect(X,k,q,O,E,se),E.onAfterRender(_,k,X,q,O,se)}function Ss(E,k,X){k.isScene!==!0&&(k=Re);const q=be.get(E),O=f.state.lights,se=f.state.shadowsArray,fe=O.state.version,_e=we.getParameters(E,O.state,se,k,X),ve=we.getProgramCacheKey(_e);let Ie=q.programs;q.environment=E.isMeshStandardMaterial?k.environment:null,q.fog=k.fog,q.envMap=(E.isMeshStandardMaterial?W:w).get(E.envMap||q.environment),q.envMapRotation=q.environment!==null&&E.envMap===null?k.environmentRotation:E.envMapRotation,Ie===void 0&&(E.addEventListener("dispose",Ue),Ie=new Map,q.programs=Ie);let Ne=Ie.get(ve);if(Ne!==void 0){if(q.currentProgram===Ne&&q.lightsStateVersion===fe)return sl(E,_e),Ne}else _e.uniforms=we.getUniforms(E),E.onBeforeCompile(_e,_),Ne=we.acquireProgram(_e,ve),Ie.set(ve,Ne),q.uniforms=_e.uniforms;const ye=q.uniforms;return(!E.isShaderMaterial&&!E.isRawShaderMaterial||E.clipping===!0)&&(ye.clippingPlanes=ie.uniform),sl(E,_e),q.needsLights=ru(E),q.lightsStateVersion=fe,q.needsLights&&(ye.ambientLightColor.value=O.state.ambient,ye.lightProbe.value=O.state.probe,ye.directionalLights.value=O.state.directional,ye.directionalLightShadows.value=O.state.directionalShadow,ye.spotLights.value=O.state.spot,ye.spotLightShadows.value=O.state.spotShadow,ye.rectAreaLights.value=O.state.rectArea,ye.ltc_1.value=O.state.rectAreaLTC1,ye.ltc_2.value=O.state.rectAreaLTC2,ye.pointLights.value=O.state.point,ye.pointLightShadows.value=O.state.pointShadow,ye.hemisphereLights.value=O.state.hemi,ye.directionalShadowMap.value=O.state.directionalShadowMap,ye.directionalShadowMatrix.value=O.state.directionalShadowMatrix,ye.spotShadowMap.value=O.state.spotShadowMap,ye.spotLightMatrix.value=O.state.spotLightMatrix,ye.spotLightMap.value=O.state.spotLightMap,ye.pointShadowMap.value=O.state.pointShadowMap,ye.pointShadowMatrix.value=O.state.pointShadowMatrix),q.currentProgram=Ne,q.uniformsList=null,Ne}function il(E){if(E.uniformsList===null){const k=E.currentProgram.getUniforms();E.uniformsList=rr.seqWithValue(k.seq,E.uniforms)}return E.uniformsList}function sl(E,k){const X=be.get(E);X.outputColorSpace=k.outputColorSpace,X.batching=k.batching,X.batchingColor=k.batchingColor,X.instancing=k.instancing,X.instancingColor=k.instancingColor,X.instancingMorph=k.instancingMorph,X.skinning=k.skinning,X.morphTargets=k.morphTargets,X.morphNormals=k.morphNormals,X.morphColors=k.morphColors,X.morphTargetsCount=k.morphTargetsCount,X.numClippingPlanes=k.numClippingPlanes,X.numIntersection=k.numClipIntersection,X.vertexAlphas=k.vertexAlphas,X.vertexTangents=k.vertexTangents,X.toneMapping=k.toneMapping}function iu(E,k,X,q,O){k.isScene!==!0&&(k=Re),P.resetTextureUnits();const se=k.fog,fe=q.isMeshStandardMaterial?k.environment:null,_e=C===null?_.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:Wi,ve=(q.isMeshStandardMaterial?W:w).get(q.envMap||fe),Ie=q.vertexColors===!0&&!!X.attributes.color&&X.attributes.color.itemSize===4,Ne=!!X.attributes.tangent&&(!!q.normalMap||q.anisotropy>0),ye=!!X.morphAttributes.position,$e=!!X.morphAttributes.normal,it=!!X.morphAttributes.color;let rt=zn;q.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(rt=_.toneMapping);const It=X.morphAttributes.position||X.morphAttributes.normal||X.morphAttributes.color,Ke=It!==void 0?It.length:0,Ee=be.get(q),fn=f.state.lights;if(V===!0&&(J===!0||E!==y)){const Vt=E===y&&q.id===v;ie.setState(q,E,Vt)}let je=!1;q.version===Ee.__version?(Ee.needsLights&&Ee.lightsStateVersion!==fn.state.version||Ee.outputColorSpace!==_e||O.isBatchedMesh&&Ee.batching===!1||!O.isBatchedMesh&&Ee.batching===!0||O.isBatchedMesh&&Ee.batchingColor===!0&&O.colorTexture===null||O.isBatchedMesh&&Ee.batchingColor===!1&&O.colorTexture!==null||O.isInstancedMesh&&Ee.instancing===!1||!O.isInstancedMesh&&Ee.instancing===!0||O.isSkinnedMesh&&Ee.skinning===!1||!O.isSkinnedMesh&&Ee.skinning===!0||O.isInstancedMesh&&Ee.instancingColor===!0&&O.instanceColor===null||O.isInstancedMesh&&Ee.instancingColor===!1&&O.instanceColor!==null||O.isInstancedMesh&&Ee.instancingMorph===!0&&O.morphTexture===null||O.isInstancedMesh&&Ee.instancingMorph===!1&&O.morphTexture!==null||Ee.envMap!==ve||q.fog===!0&&Ee.fog!==se||Ee.numClippingPlanes!==void 0&&(Ee.numClippingPlanes!==ie.numPlanes||Ee.numIntersection!==ie.numIntersection)||Ee.vertexAlphas!==Ie||Ee.vertexTangents!==Ne||Ee.morphTargets!==ye||Ee.morphNormals!==$e||Ee.morphColors!==it||Ee.toneMapping!==rt||Ee.morphTargetsCount!==Ke)&&(je=!0):(je=!0,Ee.__version=q.version);let jt=Ee.currentProgram;je===!0&&(jt=Ss(q,k,O));let hi=!1,kt=!1,$i=!1;const at=jt.getUniforms(),nn=Ee.uniforms;if(Te.useProgram(jt.program)&&(hi=!0,kt=!0,$i=!0),q.id!==v&&(v=q.id,kt=!0),hi||y!==E){Te.buffers.depth.getReversed()?(Z.copy(E.projectionMatrix),ju(Z),Zu(Z),at.setValue(F,"projectionMatrix",Z)):at.setValue(F,"projectionMatrix",E.projectionMatrix),at.setValue(F,"viewMatrix",E.matrixWorldInverse);const Tn=at.map.cameraPosition;Tn!==void 0&&Tn.setValue(F,he.setFromMatrixPosition(E.matrixWorld)),We.logarithmicDepthBuffer&&at.setValue(F,"logDepthBufFC",2/(Math.log(E.far+1)/Math.LN2)),(q.isMeshPhongMaterial||q.isMeshToonMaterial||q.isMeshLambertMaterial||q.isMeshBasicMaterial||q.isMeshStandardMaterial||q.isShaderMaterial)&&at.setValue(F,"isOrthographic",E.isOrthographicCamera===!0),y!==E&&(y=E,kt=!0,$i=!0)}if(O.isSkinnedMesh){at.setOptional(F,O,"bindMatrix"),at.setOptional(F,O,"bindMatrixInverse");const Vt=O.skeleton;Vt&&(Vt.boneTexture===null&&Vt.computeBoneTexture(),at.setValue(F,"boneTexture",Vt.boneTexture,P))}O.isBatchedMesh&&(at.setOptional(F,O,"batchingTexture"),at.setValue(F,"batchingTexture",O._matricesTexture,P),at.setOptional(F,O,"batchingIdTexture"),at.setValue(F,"batchingIdTexture",O._indirectTexture,P),at.setOptional(F,O,"batchingColorTexture"),O._colorsTexture!==null&&at.setValue(F,"batchingColorTexture",O._colorsTexture,P));const Ki=X.morphAttributes;if((Ki.position!==void 0||Ki.normal!==void 0||Ki.color!==void 0)&&Pe.update(O,X,jt),(kt||Ee.receiveShadow!==O.receiveShadow)&&(Ee.receiveShadow=O.receiveShadow,at.setValue(F,"receiveShadow",O.receiveShadow)),q.isMeshGouraudMaterial&&q.envMap!==null&&(nn.envMap.value=ve,nn.flipEnvMap.value=ve.isCubeTexture&&ve.isRenderTargetTexture===!1?-1:1),q.isMeshStandardMaterial&&q.envMap===null&&k.environment!==null&&(nn.envMapIntensity.value=k.environmentIntensity),kt&&(at.setValue(F,"toneMappingExposure",_.toneMappingExposure),Ee.needsLights&&su(nn,$i),se&&q.fog===!0&&ue.refreshFogUniforms(nn,se),ue.refreshMaterialUniforms(nn,q,B,Y,f.state.transmissionRenderTarget[E.id]),rr.upload(F,il(Ee),nn,P)),q.isShaderMaterial&&q.uniformsNeedUpdate===!0&&(rr.upload(F,il(Ee),nn,P),q.uniformsNeedUpdate=!1),q.isSpriteMaterial&&at.setValue(F,"center",O.center),at.setValue(F,"modelViewMatrix",O.modelViewMatrix),at.setValue(F,"normalMatrix",O.normalMatrix),at.setValue(F,"modelMatrix",O.matrixWorld),q.isShaderMaterial||q.isRawShaderMaterial){const Vt=q.uniformsGroups;for(let Tn=0,An=Vt.length;Tn<An;Tn++){const rl=Vt[Tn];N.update(rl,jt),N.bind(rl,jt)}}return jt}function su(E,k){E.ambientLightColor.needsUpdate=k,E.lightProbe.needsUpdate=k,E.directionalLights.needsUpdate=k,E.directionalLightShadows.needsUpdate=k,E.pointLights.needsUpdate=k,E.pointLightShadows.needsUpdate=k,E.spotLights.needsUpdate=k,E.spotLightShadows.needsUpdate=k,E.rectAreaLights.needsUpdate=k,E.hemisphereLights.needsUpdate=k}function ru(E){return E.isMeshLambertMaterial||E.isMeshToonMaterial||E.isMeshPhongMaterial||E.isMeshStandardMaterial||E.isShadowMaterial||E.isShaderMaterial&&E.lights===!0}this.getActiveCubeFace=function(){return b},this.getActiveMipmapLevel=function(){return T},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(E,k,X){be.get(E.texture).__webglTexture=k,be.get(E.depthTexture).__webglTexture=X;const q=be.get(E);q.__hasExternalTextures=!0,q.__autoAllocateDepthBuffer=X===void 0,q.__autoAllocateDepthBuffer||Ge.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),q.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(E,k){const X=be.get(E);X.__webglFramebuffer=k,X.__useDefaultFramebuffer=k===void 0},this.setRenderTarget=function(E,k=0,X=0){C=E,b=k,T=X;let q=!0,O=null,se=!1,fe=!1;if(E){const ve=be.get(E);if(ve.__useDefaultFramebuffer!==void 0)Te.bindFramebuffer(F.FRAMEBUFFER,null),q=!1;else if(ve.__webglFramebuffer===void 0)P.setupRenderTarget(E);else if(ve.__hasExternalTextures)P.rebindTextures(E,be.get(E.texture).__webglTexture,be.get(E.depthTexture).__webglTexture);else if(E.depthBuffer){const ye=E.depthTexture;if(ve.__boundDepthTexture!==ye){if(ye!==null&&be.has(ye)&&(E.width!==ye.image.width||E.height!==ye.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");P.setupDepthRenderbuffer(E)}}const Ie=E.texture;(Ie.isData3DTexture||Ie.isDataArrayTexture||Ie.isCompressedArrayTexture)&&(fe=!0);const Ne=be.get(E).__webglFramebuffer;E.isWebGLCubeRenderTarget?(Array.isArray(Ne[k])?O=Ne[k][X]:O=Ne[k],se=!0):E.samples>0&&P.useMultisampledRTT(E)===!1?O=be.get(E).__webglMultisampledFramebuffer:Array.isArray(Ne)?O=Ne[X]:O=Ne,A.copy(E.viewport),I.copy(E.scissor),D=E.scissorTest}else A.copy(ae).multiplyScalar(B).floor(),I.copy(Me).multiplyScalar(B).floor(),D=$;if(Te.bindFramebuffer(F.FRAMEBUFFER,O)&&q&&Te.drawBuffers(E,O),Te.viewport(A),Te.scissor(I),Te.setScissorTest(D),se){const ve=be.get(E.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_CUBE_MAP_POSITIVE_X+k,ve.__webglTexture,X)}else if(fe){const ve=be.get(E.texture),Ie=k||0;F.framebufferTextureLayer(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,ve.__webglTexture,X||0,Ie)}v=-1},this.readRenderTargetPixels=function(E,k,X,q,O,se,fe){if(!(E&&E.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let _e=be.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&fe!==void 0&&(_e=_e[fe]),_e){Te.bindFramebuffer(F.FRAMEBUFFER,_e);try{const ve=E.texture,Ie=ve.format,Ne=ve.type;if(!We.textureFormatReadable(Ie)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!We.textureTypeReadable(Ne)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}k>=0&&k<=E.width-q&&X>=0&&X<=E.height-O&&F.readPixels(k,X,q,O,ke.convert(Ie),ke.convert(Ne),se)}finally{const ve=C!==null?be.get(C).__webglFramebuffer:null;Te.bindFramebuffer(F.FRAMEBUFFER,ve)}}},this.readRenderTargetPixelsAsync=async function(E,k,X,q,O,se,fe){if(!(E&&E.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let _e=be.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&fe!==void 0&&(_e=_e[fe]),_e){const ve=E.texture,Ie=ve.format,Ne=ve.type;if(!We.textureFormatReadable(Ie))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!We.textureTypeReadable(Ne))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(k>=0&&k<=E.width-q&&X>=0&&X<=E.height-O){Te.bindFramebuffer(F.FRAMEBUFFER,_e);const ye=F.createBuffer();F.bindBuffer(F.PIXEL_PACK_BUFFER,ye),F.bufferData(F.PIXEL_PACK_BUFFER,se.byteLength,F.STREAM_READ),F.readPixels(k,X,q,O,ke.convert(Ie),ke.convert(Ne),0);const $e=C!==null?be.get(C).__webglFramebuffer:null;Te.bindFramebuffer(F.FRAMEBUFFER,$e);const it=F.fenceSync(F.SYNC_GPU_COMMANDS_COMPLETE,0);return F.flush(),await Ku(F,it,4),F.bindBuffer(F.PIXEL_PACK_BUFFER,ye),F.getBufferSubData(F.PIXEL_PACK_BUFFER,0,se),F.deleteBuffer(ye),F.deleteSync(it),se}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(E,k=null,X=0){E.isTexture!==!0&&(us("WebGLRenderer: copyFramebufferToTexture function signature has changed."),k=arguments[0]||null,E=arguments[1]);const q=Math.pow(2,-X),O=Math.floor(E.image.width*q),se=Math.floor(E.image.height*q),fe=k!==null?k.x:0,_e=k!==null?k.y:0;P.setTexture2D(E,0),F.copyTexSubImage2D(F.TEXTURE_2D,X,0,0,fe,_e,O,se),Te.unbindTexture()},this.copyTextureToTexture=function(E,k,X=null,q=null,O=0){E.isTexture!==!0&&(us("WebGLRenderer: copyTextureToTexture function signature has changed."),q=arguments[0]||null,E=arguments[1],k=arguments[2],O=arguments[3]||0,X=null);let se,fe,_e,ve,Ie,Ne,ye,$e,it;const rt=E.isCompressedTexture?E.mipmaps[O]:E.image;X!==null?(se=X.max.x-X.min.x,fe=X.max.y-X.min.y,_e=X.isBox3?X.max.z-X.min.z:1,ve=X.min.x,Ie=X.min.y,Ne=X.isBox3?X.min.z:0):(se=rt.width,fe=rt.height,_e=rt.depth||1,ve=0,Ie=0,Ne=0),q!==null?(ye=q.x,$e=q.y,it=q.z):(ye=0,$e=0,it=0);const It=ke.convert(k.format),Ke=ke.convert(k.type);let Ee;k.isData3DTexture?(P.setTexture3D(k,0),Ee=F.TEXTURE_3D):k.isDataArrayTexture||k.isCompressedArrayTexture?(P.setTexture2DArray(k,0),Ee=F.TEXTURE_2D_ARRAY):(P.setTexture2D(k,0),Ee=F.TEXTURE_2D),F.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,k.flipY),F.pixelStorei(F.UNPACK_PREMULTIPLY_ALPHA_WEBGL,k.premultiplyAlpha),F.pixelStorei(F.UNPACK_ALIGNMENT,k.unpackAlignment);const fn=F.getParameter(F.UNPACK_ROW_LENGTH),je=F.getParameter(F.UNPACK_IMAGE_HEIGHT),jt=F.getParameter(F.UNPACK_SKIP_PIXELS),hi=F.getParameter(F.UNPACK_SKIP_ROWS),kt=F.getParameter(F.UNPACK_SKIP_IMAGES);F.pixelStorei(F.UNPACK_ROW_LENGTH,rt.width),F.pixelStorei(F.UNPACK_IMAGE_HEIGHT,rt.height),F.pixelStorei(F.UNPACK_SKIP_PIXELS,ve),F.pixelStorei(F.UNPACK_SKIP_ROWS,Ie),F.pixelStorei(F.UNPACK_SKIP_IMAGES,Ne);const $i=E.isDataArrayTexture||E.isData3DTexture,at=k.isDataArrayTexture||k.isData3DTexture;if(E.isRenderTargetTexture||E.isDepthTexture){const nn=be.get(E),Ki=be.get(k),Vt=be.get(nn.__renderTarget),Tn=be.get(Ki.__renderTarget);Te.bindFramebuffer(F.READ_FRAMEBUFFER,Vt.__webglFramebuffer),Te.bindFramebuffer(F.DRAW_FRAMEBUFFER,Tn.__webglFramebuffer);for(let An=0;An<_e;An++)$i&&F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,be.get(E).__webglTexture,O,Ne+An),E.isDepthTexture?(at&&F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,be.get(k).__webglTexture,O,it+An),F.blitFramebuffer(ve,Ie,se,fe,ye,$e,se,fe,F.DEPTH_BUFFER_BIT,F.NEAREST)):at?F.copyTexSubImage3D(Ee,O,ye,$e,it+An,ve,Ie,se,fe):F.copyTexSubImage2D(Ee,O,ye,$e,it+An,ve,Ie,se,fe);Te.bindFramebuffer(F.READ_FRAMEBUFFER,null),Te.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else at?E.isDataTexture||E.isData3DTexture?F.texSubImage3D(Ee,O,ye,$e,it,se,fe,_e,It,Ke,rt.data):k.isCompressedArrayTexture?F.compressedTexSubImage3D(Ee,O,ye,$e,it,se,fe,_e,It,rt.data):F.texSubImage3D(Ee,O,ye,$e,it,se,fe,_e,It,Ke,rt):E.isDataTexture?F.texSubImage2D(F.TEXTURE_2D,O,ye,$e,se,fe,It,Ke,rt.data):E.isCompressedTexture?F.compressedTexSubImage2D(F.TEXTURE_2D,O,ye,$e,rt.width,rt.height,It,rt.data):F.texSubImage2D(F.TEXTURE_2D,O,ye,$e,se,fe,It,Ke,rt);F.pixelStorei(F.UNPACK_ROW_LENGTH,fn),F.pixelStorei(F.UNPACK_IMAGE_HEIGHT,je),F.pixelStorei(F.UNPACK_SKIP_PIXELS,jt),F.pixelStorei(F.UNPACK_SKIP_ROWS,hi),F.pixelStorei(F.UNPACK_SKIP_IMAGES,kt),O===0&&k.generateMipmaps&&F.generateMipmap(Ee),Te.unbindTexture()},this.copyTextureToTexture3D=function(E,k,X=null,q=null,O=0){return E.isTexture!==!0&&(us("WebGLRenderer: copyTextureToTexture3D function signature has changed."),X=arguments[0]||null,q=arguments[1]||null,E=arguments[2],k=arguments[3],O=arguments[4]||0),us('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(E,k,X,q,O)},this.initRenderTarget=function(E){be.get(E).__webglFramebuffer===void 0&&P.setupRenderTarget(E)},this.initTexture=function(E){E.isCubeTexture?P.setTextureCube(E,0):E.isData3DTexture?P.setTexture3D(E,0):E.isDataArrayTexture||E.isCompressedArrayTexture?P.setTexture2DArray(E,0):P.setTexture2D(E,0),Te.unbindTexture()},this.resetState=function(){b=0,T=0,C=null,Te.reset(),nt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Mn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorspace=Ye._getDrawingBufferColorSpace(e),t.unpackColorSpace=Ye._getUnpackColorSpace()}}class l0 extends ft{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new un,this.environmentIntensity=1,this.environmentRotation=new un,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}}class c0{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=mo,this.updateRanges=[],this.version=0,this.uuid=Hn()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let i=0,r=this.stride;i<r;i++)this.array[e+i]=t.array[n+i];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Hn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const t=new this.array.constructor(e.arrayBuffers[this.array.buffer._uuid]),n=new this.constructor(t,this.stride);return n.setUsage(this.usage),n}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){return e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Hn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const Ct=new z;class cr{constructor(e,t,n,i=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=i}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)Ct.fromBufferAttribute(this,t),Ct.applyMatrix4(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Ct.fromBufferAttribute(this,t),Ct.applyNormalMatrix(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Ct.fromBufferAttribute(this,t),Ct.transformDirection(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=on(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=et(n,this.array)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=et(t,this.array)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=et(t,this.array)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=et(t,this.array)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=et(t,this.array)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=on(t,this.array)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=on(t,this.array)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=on(t,this.array)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=on(t,this.array)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=et(t,this.array),n=et(n,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=et(t,this.array),n=et(n,this.array),i=et(i,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this}setXYZW(e,t,n,i,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=et(t,this.array),n=et(n,this.array),i=et(i,this.array),r=et(r,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this.data.array[e+3]=r,this}clone(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[i+r])}return new mt(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new cr(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[i+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class _o extends oi{static get type(){return"SpriteMaterial"}constructor(e){super(),this.isSpriteMaterial=!0,this.color=new Be(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}let bi;const es=new z,Ti=new z,Ai=new z,Ci=new Le,ts=new Le,Fh=new tt,Ws=new z,ns=new z,Xs=new z,nc=new Le,Zr=new Le,ic=new Le;class sc extends ft{constructor(e=new _o){if(super(),this.isSprite=!0,this.type="Sprite",bi===void 0){bi=new At;const t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new c0(t,5);bi.setIndex([0,1,2,0,2,3]),bi.setAttribute("position",new cr(n,3,0,!1)),bi.setAttribute("uv",new cr(n,2,3,!1))}this.geometry=bi,this.material=e,this.center=new Le(.5,.5)}raycast(e,t){e.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Ti.setFromMatrixScale(this.matrixWorld),Fh.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),Ai.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Ti.multiplyScalar(-Ai.z);const n=this.material.rotation;let i,r;n!==0&&(r=Math.cos(n),i=Math.sin(n));const o=this.center;qs(Ws.set(-.5,-.5,0),Ai,o,Ti,i,r),qs(ns.set(.5,-.5,0),Ai,o,Ti,i,r),qs(Xs.set(.5,.5,0),Ai,o,Ti,i,r),nc.set(0,0),Zr.set(1,0),ic.set(1,1);let a=e.ray.intersectTriangle(Ws,ns,Xs,!1,es);if(a===null&&(qs(ns.set(-.5,.5,0),Ai,o,Ti,i,r),Zr.set(0,1),a=e.ray.intersectTriangle(Ws,Xs,ns,!1,es),a===null))return;const l=e.ray.origin.distanceTo(es);l<e.near||l>e.far||t.push({distance:l,point:es.clone(),uv:qt.getInterpolation(es,Ws,ns,Xs,nc,Zr,ic,new Le),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}}function qs(s,e,t,n,i,r){Ci.subVectors(s,t).addScalar(.5).multiply(n),i!==void 0?(ts.x=r*Ci.x-i*Ci.y,ts.y=i*Ci.x+r*Ci.y):ts.copy(Ci),s.copy(e),s.x+=ts.x,s.y+=ts.y,s.applyMatrix4(Fh)}class kh extends wt{constructor(e=null,t=1,n=1,i,r,o,a,l,c=ct,h=ct,u,d){super(null,o,a,l,c,h,i,r,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class fs extends mt{constructor(e,t,n,i=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const Ri=new tt,rc=new tt,Ys=[],ac=new ai,h0=new tt,is=new Ve,ss=new qi;class Fn extends Ve{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new fs(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,h0)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new ai),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Ri),ac.copy(e.boundingBox).applyMatrix4(Ri),this.boundingBox.union(ac)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new qi),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Ri),ss.copy(e.boundingSphere).applyMatrix4(Ri),this.boundingSphere.union(ss)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){const n=t.morphTargetInfluences,i=this.morphTexture.source.data.data,r=n.length+1,o=e*r+1;for(let a=0;a<n.length;a++)n[a]=i[o+a]}raycast(e,t){const n=this.matrixWorld,i=this.count;if(is.geometry=this.geometry,is.material=this.material,is.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ss.copy(this.boundingSphere),ss.applyMatrix4(n),e.ray.intersectsSphere(ss)!==!1))for(let r=0;r<i;r++){this.getMatrixAt(r,Ri),rc.multiplyMatrices(n,Ri),is.matrixWorld=rc,is.raycast(e,Ys);for(let o=0,a=Ys.length;o<a;o++){const l=Ys[o];l.instanceId=r,l.object=this,t.push(l)}Ys.length=0}}setColorAt(e,t){this.instanceColor===null&&(this.instanceColor=new fs(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3)}setMatrixAt(e,t){t.toArray(this.instanceMatrix.array,e*16)}setMorphAt(e,t){const n=t.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new kh(new Float32Array(i*this.count),i,this.count,Bo,cn));const r=this.morphTexture.source.data.data;let o=0;for(let c=0;c<n.length;c++)o+=n[c];const a=this.geometry.morphTargetsRelative?1:1-o,l=i*e;r[l]=a,r.set(n,l+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}}class vo extends oi{static get type(){return"LineBasicMaterial"}constructor(e){super(),this.isLineBasicMaterial=!0,this.color=new Be(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}}const hr=new z,ur=new z,oc=new tt,rs=new Mh,$s=new qi,Jr=new z,lc=new z;class cc extends ft{constructor(e=new At,t=new vo){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){const e=this.geometry;if(e.index===null){const t=e.attributes.position,n=[0];for(let i=1,r=t.count;i<r;i++)hr.fromBufferAttribute(t,i-1),ur.fromBufferAttribute(t,i),n[i]=n[i-1],n[i]+=hr.distanceTo(ur);e.setAttribute("lineDistance",new gt(n,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(e,t){const n=this.geometry,i=this.matrixWorld,r=e.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),$s.copy(n.boundingSphere),$s.applyMatrix4(i),$s.radius+=r,e.ray.intersectsSphere($s)===!1)return;oc.copy(i).invert(),rs.copy(e.ray).applyMatrix4(oc);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){const p=Math.max(0,o.start),g=Math.min(h.count,o.start+o.count);for(let x=p,m=g-1;x<m;x+=c){const f=h.getX(x),S=h.getX(x+1),M=Ks(this,e,rs,l,f,S);M&&t.push(M)}if(this.isLineLoop){const x=h.getX(g-1),m=h.getX(p),f=Ks(this,e,rs,l,x,m);f&&t.push(f)}}else{const p=Math.max(0,o.start),g=Math.min(d.count,o.start+o.count);for(let x=p,m=g-1;x<m;x+=c){const f=Ks(this,e,rs,l,x,x+1);f&&t.push(f)}if(this.isLineLoop){const x=Ks(this,e,rs,l,g-1,p);x&&t.push(x)}}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function Ks(s,e,t,n,i,r){const o=s.geometry.attributes.position;if(hr.fromBufferAttribute(o,i),ur.fromBufferAttribute(o,r),t.distanceSqToSegment(hr,ur,Jr,lc)>n)return;Jr.applyMatrix4(s.matrixWorld);const l=e.ray.origin.distanceTo(Jr);if(!(l<e.near||l>e.far))return{distance:l,point:lc.clone().applyMatrix4(s.matrixWorld),index:i,face:null,faceIndex:null,barycoord:null,object:s}}class ys extends wt{constructor(e,t,n,i,r,o,a,l,c){super(e,t,n,i,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class ps extends At{constructor(e=1,t=32,n=0,i=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:i},t=Math.max(3,t);const r=[],o=[],a=[],l=[],c=new z,h=new Le;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let u=0,d=3;u<=t;u++,d+=3){const p=n+u/t*i;c.x=e*Math.cos(p),c.y=e*Math.sin(p),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[d]/e+1)/2,h.y=(o[d+1]/e+1)/2,l.push(h.x,h.y)}for(let u=1;u<=t;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new gt(o,3)),this.setAttribute("normal",new gt(a,3)),this.setAttribute("uv",new gt(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ps(e.radius,e.segments,e.thetaStart,e.thetaLength)}}class ii extends At{constructor(e=1,t=1,n=1,i=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:i,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};const c=this;i=Math.floor(i),r=Math.floor(r);const h=[],u=[],d=[],p=[];let g=0;const x=[],m=n/2;let f=0;S(),o===!1&&(e>0&&M(!0),t>0&&M(!1)),this.setIndex(h),this.setAttribute("position",new gt(u,3)),this.setAttribute("normal",new gt(d,3)),this.setAttribute("uv",new gt(p,2));function S(){const _=new z,R=new z;let b=0;const T=(t-e)/n;for(let C=0;C<=r;C++){const v=[],y=C/r,A=y*(t-e)+e;for(let I=0;I<=i;I++){const D=I/i,U=D*l+a,G=Math.sin(U),H=Math.cos(U);R.x=A*G,R.y=-y*n+m,R.z=A*H,u.push(R.x,R.y,R.z),_.set(G,T,H).normalize(),d.push(_.x,_.y,_.z),p.push(D,1-y),v.push(g++)}x.push(v)}for(let C=0;C<i;C++)for(let v=0;v<r;v++){const y=x[v][C],A=x[v+1][C],I=x[v+1][C+1],D=x[v][C+1];(e>0||v!==0)&&(h.push(y,A,D),b+=3),(t>0||v!==r-1)&&(h.push(A,I,D),b+=3)}c.addGroup(f,b,0),f+=b}function M(_){const R=g,b=new Le,T=new z;let C=0;const v=_===!0?e:t,y=_===!0?1:-1;for(let I=1;I<=i;I++)u.push(0,m*y,0),d.push(0,y,0),p.push(.5,.5),g++;const A=g;for(let I=0;I<=i;I++){const U=I/i*l+a,G=Math.cos(U),H=Math.sin(U);T.x=v*H,T.y=m*y,T.z=v*G,u.push(T.x,T.y,T.z),d.push(0,y,0),b.x=G*.5+.5,b.y=H*.5*y+.5,p.push(b.x,b.y),g++}for(let I=0;I<i;I++){const D=R+I,U=A+I;_===!0?h.push(U,U+1,D):h.push(U+1,U,D),C+=3}c.addGroup(f,C,_===!0?1:2),f+=C}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ii(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class Xo extends ii{constructor(e=1,t=1,n=32,i=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,n,i,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:i,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new Xo(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class qo extends At{constructor(e=.5,t=1,n=32,i=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:i,thetaStart:r,thetaLength:o},n=Math.max(3,n),i=Math.max(1,i);const a=[],l=[],c=[],h=[];let u=e;const d=(t-e)/i,p=new z,g=new Le;for(let x=0;x<=i;x++){for(let m=0;m<=n;m++){const f=r+m/n*o;p.x=u*Math.cos(f),p.y=u*Math.sin(f),l.push(p.x,p.y,p.z),c.push(0,0,1),g.x=(p.x/t+1)/2,g.y=(p.y/t+1)/2,h.push(g.x,g.y)}u+=d}for(let x=0;x<i;x++){const m=x*(n+1);for(let f=0;f<n;f++){const S=f+m,M=S,_=S+n+1,R=S+n+2,b=S+1;a.push(M,_,b),a.push(_,R,b)}}this.setIndex(a),this.setAttribute("position",new gt(l,3)),this.setAttribute("normal",new gt(c,3)),this.setAttribute("uv",new gt(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new qo(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}}class ms extends At{constructor(e=1,t=32,n=16,i=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:i,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const l=Math.min(o+a,Math.PI);let c=0;const h=[],u=new z,d=new z,p=[],g=[],x=[],m=[];for(let f=0;f<=n;f++){const S=[],M=f/n;let _=0;f===0&&o===0?_=.5/t:f===n&&l===Math.PI&&(_=-.5/t);for(let R=0;R<=t;R++){const b=R/t;u.x=-e*Math.cos(i+b*r)*Math.sin(o+M*a),u.y=e*Math.cos(o+M*a),u.z=e*Math.sin(i+b*r)*Math.sin(o+M*a),g.push(u.x,u.y,u.z),d.copy(u).normalize(),x.push(d.x,d.y,d.z),m.push(b+_,1-M),S.push(c++)}h.push(S)}for(let f=0;f<n;f++)for(let S=0;S<t;S++){const M=h[f][S+1],_=h[f][S],R=h[f+1][S],b=h[f+1][S+1];(f!==0||o>0)&&p.push(M,_,b),(f!==n-1||l<Math.PI)&&p.push(_,R,b)}this.setIndex(p),this.setAttribute("position",new gt(g,3)),this.setAttribute("normal",new gt(x,3)),this.setAttribute("uv",new gt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ms(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class Xt extends oi{static get type(){return"MeshLambertMaterial"}constructor(e){super(),this.isMeshLambertMaterial=!0,this.color=new Be(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Be(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=gh,this.normalScale=new Le(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new un,this.combine=No,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class Oh extends ft{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Be(e),this.intensity=t}dispose(){}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,this.groundColor!==void 0&&(t.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(t.object.distance=this.distance),this.angle!==void 0&&(t.object.angle=this.angle),this.decay!==void 0&&(t.object.decay=this.decay),this.penumbra!==void 0&&(t.object.penumbra=this.penumbra),this.shadow!==void 0&&(t.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(t.object.target=this.target.uuid),t}}const Qr=new tt,hc=new z,uc=new z;class u0{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Le(512,512),this.map=null,this.mapPass=null,this.matrix=new tt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Go,this._frameExtents=new Le(1,1),this._viewportCount=1,this._viewports=[new ut(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera,n=this.matrix;hc.setFromMatrixPosition(e.matrixWorld),t.position.copy(hc),uc.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(uc),t.updateMatrixWorld(),Qr.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Qr),n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Qr)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}class d0 extends u0{constructor(){super(new Ph(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class f0 extends Oh{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(ft.DEFAULT_UP),this.updateMatrix(),this.target=new ft,this.shadow=new d0}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}}class p0 extends Oh{constructor(e,t){super(e,t),this.isAmbientLight=!0,this.type="AmbientLight"}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Uo}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Uo);function m0(s){return s&&s.__esModule&&Object.prototype.hasOwnProperty.call(s,"default")?s.default:s}var Pi={},ea,dc;function g0(){return dc||(dc=1,ea=function(){return typeof Promise=="function"&&Promise.prototype&&Promise.prototype.then}),ea}var ta={},Un={},fc;function li(){if(fc)return Un;fc=1;let s;const e=[0,26,44,70,100,134,172,196,242,292,346,404,466,532,581,655,733,815,901,991,1085,1156,1258,1364,1474,1588,1706,1828,1921,2051,2185,2323,2465,2611,2761,2876,3034,3196,3362,3532,3706];return Un.getSymbolSize=function(n){if(!n)throw new Error('"version" cannot be null or undefined');if(n<1||n>40)throw new Error('"version" should be in range from 1 to 40');return n*4+17},Un.getSymbolTotalCodewords=function(n){return e[n]},Un.getBCHDigit=function(t){let n=0;for(;t!==0;)n++,t>>>=1;return n},Un.setToSJISFunction=function(n){if(typeof n!="function")throw new Error('"toSJISFunc" is not a valid function.');s=n},Un.isKanjiModeEnabled=function(){return typeof s<"u"},Un.toSJIS=function(n){return s(n)},Un}var na={},pc;function Yo(){return pc||(pc=1,(function(s){s.L={bit:1},s.M={bit:0},s.Q={bit:3},s.H={bit:2};function e(t){if(typeof t!="string")throw new Error("Param is not a string");switch(t.toLowerCase()){case"l":case"low":return s.L;case"m":case"medium":return s.M;case"q":case"quartile":return s.Q;case"h":case"high":return s.H;default:throw new Error("Unknown EC Level: "+t)}}s.isValid=function(n){return n&&typeof n.bit<"u"&&n.bit>=0&&n.bit<4},s.from=function(n,i){if(s.isValid(n))return n;try{return e(n)}catch{return i}}})(na)),na}var ia,mc;function x0(){if(mc)return ia;mc=1;function s(){this.buffer=[],this.length=0}return s.prototype={get:function(e){const t=Math.floor(e/8);return(this.buffer[t]>>>7-e%8&1)===1},put:function(e,t){for(let n=0;n<t;n++)this.putBit((e>>>t-n-1&1)===1)},getLengthInBits:function(){return this.length},putBit:function(e){const t=Math.floor(this.length/8);this.buffer.length<=t&&this.buffer.push(0),e&&(this.buffer[t]|=128>>>this.length%8),this.length++}},ia=s,ia}var sa,gc;function _0(){if(gc)return sa;gc=1;function s(e){if(!e||e<1)throw new Error("BitMatrix size must be defined and greater than 0");this.size=e,this.data=new Uint8Array(e*e),this.reservedBit=new Uint8Array(e*e)}return s.prototype.set=function(e,t,n,i){const r=e*this.size+t;this.data[r]=n,i&&(this.reservedBit[r]=!0)},s.prototype.get=function(e,t){return this.data[e*this.size+t]},s.prototype.xor=function(e,t,n){this.data[e*this.size+t]^=n},s.prototype.isReserved=function(e,t){return this.reservedBit[e*this.size+t]},sa=s,sa}var ra={},xc;function v0(){return xc||(xc=1,(function(s){const e=li().getSymbolSize;s.getRowColCoords=function(n){if(n===1)return[];const i=Math.floor(n/7)+2,r=e(n),o=r===145?26:Math.ceil((r-13)/(2*i-2))*2,a=[r-7];for(let l=1;l<i-1;l++)a[l]=a[l-1]-o;return a.push(6),a.reverse()},s.getPositions=function(n){const i=[],r=s.getRowColCoords(n),o=r.length;for(let a=0;a<o;a++)for(let l=0;l<o;l++)a===0&&l===0||a===0&&l===o-1||a===o-1&&l===0||i.push([r[a],r[l]]);return i}})(ra)),ra}var aa={},_c;function y0(){if(_c)return aa;_c=1;const s=li().getSymbolSize,e=7;return aa.getPositions=function(n){const i=s(n);return[[0,0],[i-e,0],[0,i-e]]},aa}var oa={},vc;function M0(){return vc||(vc=1,(function(s){s.Patterns={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7};const e={N1:3,N2:3,N3:40,N4:10};s.isValid=function(i){return i!=null&&i!==""&&!isNaN(i)&&i>=0&&i<=7},s.from=function(i){return s.isValid(i)?parseInt(i,10):void 0},s.getPenaltyN1=function(i){const r=i.size;let o=0,a=0,l=0,c=null,h=null;for(let u=0;u<r;u++){a=l=0,c=h=null;for(let d=0;d<r;d++){let p=i.get(u,d);p===c?a++:(a>=5&&(o+=e.N1+(a-5)),c=p,a=1),p=i.get(d,u),p===h?l++:(l>=5&&(o+=e.N1+(l-5)),h=p,l=1)}a>=5&&(o+=e.N1+(a-5)),l>=5&&(o+=e.N1+(l-5))}return o},s.getPenaltyN2=function(i){const r=i.size;let o=0;for(let a=0;a<r-1;a++)for(let l=0;l<r-1;l++){const c=i.get(a,l)+i.get(a,l+1)+i.get(a+1,l)+i.get(a+1,l+1);(c===4||c===0)&&o++}return o*e.N2},s.getPenaltyN3=function(i){const r=i.size;let o=0,a=0,l=0;for(let c=0;c<r;c++){a=l=0;for(let h=0;h<r;h++)a=a<<1&2047|i.get(c,h),h>=10&&(a===1488||a===93)&&o++,l=l<<1&2047|i.get(h,c),h>=10&&(l===1488||l===93)&&o++}return o*e.N3},s.getPenaltyN4=function(i){let r=0;const o=i.data.length;for(let l=0;l<o;l++)r+=i.data[l];return Math.abs(Math.ceil(r*100/o/5)-10)*e.N4};function t(n,i,r){switch(n){case s.Patterns.PATTERN000:return(i+r)%2===0;case s.Patterns.PATTERN001:return i%2===0;case s.Patterns.PATTERN010:return r%3===0;case s.Patterns.PATTERN011:return(i+r)%3===0;case s.Patterns.PATTERN100:return(Math.floor(i/2)+Math.floor(r/3))%2===0;case s.Patterns.PATTERN101:return i*r%2+i*r%3===0;case s.Patterns.PATTERN110:return(i*r%2+i*r%3)%2===0;case s.Patterns.PATTERN111:return(i*r%3+(i+r)%2)%2===0;default:throw new Error("bad maskPattern:"+n)}}s.applyMask=function(i,r){const o=r.size;for(let a=0;a<o;a++)for(let l=0;l<o;l++)r.isReserved(l,a)||r.xor(l,a,t(i,l,a))},s.getBestMask=function(i,r){const o=Object.keys(s.Patterns).length;let a=0,l=1/0;for(let c=0;c<o;c++){r(c),s.applyMask(c,i);const h=s.getPenaltyN1(i)+s.getPenaltyN2(i)+s.getPenaltyN3(i)+s.getPenaltyN4(i);s.applyMask(c,i),h<l&&(l=h,a=c)}return a}})(oa)),oa}var js={},yc;function Bh(){if(yc)return js;yc=1;const s=Yo(),e=[1,1,1,1,1,1,1,1,1,1,2,2,1,2,2,4,1,2,4,4,2,4,4,4,2,4,6,5,2,4,6,6,2,5,8,8,4,5,8,8,4,5,8,11,4,8,10,11,4,9,12,16,4,9,16,16,6,10,12,18,6,10,17,16,6,11,16,19,6,13,18,21,7,14,21,25,8,16,20,25,8,17,23,25,9,17,23,34,9,18,25,30,10,20,27,32,12,21,29,35,12,23,34,37,12,25,34,40,13,26,35,42,14,28,38,45,15,29,40,48,16,31,43,51,17,33,45,54,18,35,48,57,19,37,51,60,19,38,53,63,20,40,56,66,21,43,59,70,22,45,62,74,24,47,65,77,25,49,68,81],t=[7,10,13,17,10,16,22,28,15,26,36,44,20,36,52,64,26,48,72,88,36,64,96,112,40,72,108,130,48,88,132,156,60,110,160,192,72,130,192,224,80,150,224,264,96,176,260,308,104,198,288,352,120,216,320,384,132,240,360,432,144,280,408,480,168,308,448,532,180,338,504,588,196,364,546,650,224,416,600,700,224,442,644,750,252,476,690,816,270,504,750,900,300,560,810,960,312,588,870,1050,336,644,952,1110,360,700,1020,1200,390,728,1050,1260,420,784,1140,1350,450,812,1200,1440,480,868,1290,1530,510,924,1350,1620,540,980,1440,1710,570,1036,1530,1800,570,1064,1590,1890,600,1120,1680,1980,630,1204,1770,2100,660,1260,1860,2220,720,1316,1950,2310,750,1372,2040,2430];return js.getBlocksCount=function(i,r){switch(r){case s.L:return e[(i-1)*4+0];case s.M:return e[(i-1)*4+1];case s.Q:return e[(i-1)*4+2];case s.H:return e[(i-1)*4+3];default:return}},js.getTotalCodewordsCount=function(i,r){switch(r){case s.L:return t[(i-1)*4+0];case s.M:return t[(i-1)*4+1];case s.Q:return t[(i-1)*4+2];case s.H:return t[(i-1)*4+3];default:return}},js}var la={},as={},Mc;function S0(){if(Mc)return as;Mc=1;const s=new Uint8Array(512),e=new Uint8Array(256);return(function(){let n=1;for(let i=0;i<255;i++)s[i]=n,e[n]=i,n<<=1,n&256&&(n^=285);for(let i=255;i<512;i++)s[i]=s[i-255]})(),as.log=function(n){if(n<1)throw new Error("log("+n+")");return e[n]},as.exp=function(n){return s[n]},as.mul=function(n,i){return n===0||i===0?0:s[e[n]+e[i]]},as}var Sc;function w0(){return Sc||(Sc=1,(function(s){const e=S0();s.mul=function(n,i){const r=new Uint8Array(n.length+i.length-1);for(let o=0;o<n.length;o++)for(let a=0;a<i.length;a++)r[o+a]^=e.mul(n[o],i[a]);return r},s.mod=function(n,i){let r=new Uint8Array(n);for(;r.length-i.length>=0;){const o=r[0];for(let l=0;l<i.length;l++)r[l]^=e.mul(i[l],o);let a=0;for(;a<r.length&&r[a]===0;)a++;r=r.slice(a)}return r},s.generateECPolynomial=function(n){let i=new Uint8Array([1]);for(let r=0;r<n;r++)i=s.mul(i,new Uint8Array([1,e.exp(r)]));return i}})(la)),la}var ca,wc;function E0(){if(wc)return ca;wc=1;const s=w0();function e(t){this.genPoly=void 0,this.degree=t,this.degree&&this.initialize(this.degree)}return e.prototype.initialize=function(n){this.degree=n,this.genPoly=s.generateECPolynomial(this.degree)},e.prototype.encode=function(n){if(!this.genPoly)throw new Error("Encoder not initialized");const i=new Uint8Array(n.length+this.degree);i.set(n);const r=s.mod(i,this.genPoly),o=this.degree-r.length;if(o>0){const a=new Uint8Array(this.degree);return a.set(r,o),a}return r},ca=e,ca}var ha={},ua={},da={},Ec;function zh(){return Ec||(Ec=1,da.isValid=function(e){return!isNaN(e)&&e>=1&&e<=40}),da}var sn={},bc;function Hh(){if(bc)return sn;bc=1;const s="[0-9]+",e="[A-Z $%*+\\-./:]+";let t="(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";t=t.replace(/u/g,"\\u");const n="(?:(?![A-Z0-9 $%*+\\-./:]|"+t+`)(?:.|[\r
]))+`;sn.KANJI=new RegExp(t,"g"),sn.BYTE_KANJI=new RegExp("[^A-Z0-9 $%*+\\-./:]+","g"),sn.BYTE=new RegExp(n,"g"),sn.NUMERIC=new RegExp(s,"g"),sn.ALPHANUMERIC=new RegExp(e,"g");const i=new RegExp("^"+t+"$"),r=new RegExp("^"+s+"$"),o=new RegExp("^[A-Z0-9 $%*+\\-./:]+$");return sn.testKanji=function(l){return i.test(l)},sn.testNumeric=function(l){return r.test(l)},sn.testAlphanumeric=function(l){return o.test(l)},sn}var Tc;function ci(){return Tc||(Tc=1,(function(s){const e=zh(),t=Hh();s.NUMERIC={id:"Numeric",bit:1,ccBits:[10,12,14]},s.ALPHANUMERIC={id:"Alphanumeric",bit:2,ccBits:[9,11,13]},s.BYTE={id:"Byte",bit:4,ccBits:[8,16,16]},s.KANJI={id:"Kanji",bit:8,ccBits:[8,10,12]},s.MIXED={bit:-1},s.getCharCountIndicator=function(r,o){if(!r.ccBits)throw new Error("Invalid mode: "+r);if(!e.isValid(o))throw new Error("Invalid version: "+o);return o>=1&&o<10?r.ccBits[0]:o<27?r.ccBits[1]:r.ccBits[2]},s.getBestModeForData=function(r){return t.testNumeric(r)?s.NUMERIC:t.testAlphanumeric(r)?s.ALPHANUMERIC:t.testKanji(r)?s.KANJI:s.BYTE},s.toString=function(r){if(r&&r.id)return r.id;throw new Error("Invalid mode")},s.isValid=function(r){return r&&r.bit&&r.ccBits};function n(i){if(typeof i!="string")throw new Error("Param is not a string");switch(i.toLowerCase()){case"numeric":return s.NUMERIC;case"alphanumeric":return s.ALPHANUMERIC;case"kanji":return s.KANJI;case"byte":return s.BYTE;default:throw new Error("Unknown mode: "+i)}}s.from=function(r,o){if(s.isValid(r))return r;try{return n(r)}catch{return o}}})(ua)),ua}var Ac;function b0(){return Ac||(Ac=1,(function(s){const e=li(),t=Bh(),n=Yo(),i=ci(),r=zh(),o=7973,a=e.getBCHDigit(o);function l(d,p,g){for(let x=1;x<=40;x++)if(p<=s.getCapacity(x,g,d))return x}function c(d,p){return i.getCharCountIndicator(d,p)+4}function h(d,p){let g=0;return d.forEach(function(x){const m=c(x.mode,p);g+=m+x.getBitsLength()}),g}function u(d,p){for(let g=1;g<=40;g++)if(h(d,g)<=s.getCapacity(g,p,i.MIXED))return g}s.from=function(p,g){return r.isValid(p)?parseInt(p,10):g},s.getCapacity=function(p,g,x){if(!r.isValid(p))throw new Error("Invalid QR Code version");typeof x>"u"&&(x=i.BYTE);const m=e.getSymbolTotalCodewords(p),f=t.getTotalCodewordsCount(p,g),S=(m-f)*8;if(x===i.MIXED)return S;const M=S-c(x,p);switch(x){case i.NUMERIC:return Math.floor(M/10*3);case i.ALPHANUMERIC:return Math.floor(M/11*2);case i.KANJI:return Math.floor(M/13);case i.BYTE:default:return Math.floor(M/8)}},s.getBestVersionForData=function(p,g){let x;const m=n.from(g,n.M);if(Array.isArray(p)){if(p.length>1)return u(p,m);if(p.length===0)return 1;x=p[0]}else x=p;return l(x.mode,x.getLength(),m)},s.getEncodedBits=function(p){if(!r.isValid(p)||p<7)throw new Error("Invalid QR Code version");let g=p<<12;for(;e.getBCHDigit(g)-a>=0;)g^=o<<e.getBCHDigit(g)-a;return p<<12|g}})(ha)),ha}var fa={},Cc;function T0(){if(Cc)return fa;Cc=1;const s=li(),e=1335,t=21522,n=s.getBCHDigit(e);return fa.getEncodedBits=function(r,o){const a=r.bit<<3|o;let l=a<<10;for(;s.getBCHDigit(l)-n>=0;)l^=e<<s.getBCHDigit(l)-n;return(a<<10|l)^t},fa}var pa={},ma,Rc;function A0(){if(Rc)return ma;Rc=1;const s=ci();function e(t){this.mode=s.NUMERIC,this.data=t.toString()}return e.getBitsLength=function(n){return 10*Math.floor(n/3)+(n%3?n%3*3+1:0)},e.prototype.getLength=function(){return this.data.length},e.prototype.getBitsLength=function(){return e.getBitsLength(this.data.length)},e.prototype.write=function(n){let i,r,o;for(i=0;i+3<=this.data.length;i+=3)r=this.data.substr(i,3),o=parseInt(r,10),n.put(o,10);const a=this.data.length-i;a>0&&(r=this.data.substr(i),o=parseInt(r,10),n.put(o,a*3+1))},ma=e,ma}var ga,Pc;function C0(){if(Pc)return ga;Pc=1;const s=ci(),e=["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"," ","$","%","*","+","-",".","/",":"];function t(n){this.mode=s.ALPHANUMERIC,this.data=n}return t.getBitsLength=function(i){return 11*Math.floor(i/2)+6*(i%2)},t.prototype.getLength=function(){return this.data.length},t.prototype.getBitsLength=function(){return t.getBitsLength(this.data.length)},t.prototype.write=function(i){let r;for(r=0;r+2<=this.data.length;r+=2){let o=e.indexOf(this.data[r])*45;o+=e.indexOf(this.data[r+1]),i.put(o,11)}this.data.length%2&&i.put(e.indexOf(this.data[r]),6)},ga=t,ga}var xa,Ic;function R0(){if(Ic)return xa;Ic=1;const s=ci();function e(t){this.mode=s.BYTE,typeof t=="string"?this.data=new TextEncoder().encode(t):this.data=new Uint8Array(t)}return e.getBitsLength=function(n){return n*8},e.prototype.getLength=function(){return this.data.length},e.prototype.getBitsLength=function(){return e.getBitsLength(this.data.length)},e.prototype.write=function(t){for(let n=0,i=this.data.length;n<i;n++)t.put(this.data[n],8)},xa=e,xa}var _a,Dc;function P0(){if(Dc)return _a;Dc=1;const s=ci(),e=li();function t(n){this.mode=s.KANJI,this.data=n}return t.getBitsLength=function(i){return i*13},t.prototype.getLength=function(){return this.data.length},t.prototype.getBitsLength=function(){return t.getBitsLength(this.data.length)},t.prototype.write=function(n){let i;for(i=0;i<this.data.length;i++){let r=e.toSJIS(this.data[i]);if(r>=33088&&r<=40956)r-=33088;else if(r>=57408&&r<=60351)r-=49472;else throw new Error("Invalid SJIS character: "+this.data[i]+`
Make sure your charset is UTF-8`);r=(r>>>8&255)*192+(r&255),n.put(r,13)}},_a=t,_a}var va={exports:{}},Lc;function I0(){return Lc||(Lc=1,(function(s){var e={single_source_shortest_paths:function(t,n,i){var r={},o={};o[n]=0;var a=e.PriorityQueue.make();a.push(n,0);for(var l,c,h,u,d,p,g,x,m;!a.empty();){l=a.pop(),c=l.value,u=l.cost,d=t[c]||{};for(h in d)d.hasOwnProperty(h)&&(p=d[h],g=u+p,x=o[h],m=typeof o[h]>"u",(m||x>g)&&(o[h]=g,a.push(h,g),r[h]=c))}if(typeof i<"u"&&typeof o[i]>"u"){var f=["Could not find a path from ",n," to ",i,"."].join("");throw new Error(f)}return r},extract_shortest_path_from_predecessor_list:function(t,n){for(var i=[],r=n;r;)i.push(r),t[r],r=t[r];return i.reverse(),i},find_path:function(t,n,i){var r=e.single_source_shortest_paths(t,n,i);return e.extract_shortest_path_from_predecessor_list(r,i)},PriorityQueue:{make:function(t){var n=e.PriorityQueue,i={},r;t=t||{};for(r in n)n.hasOwnProperty(r)&&(i[r]=n[r]);return i.queue=[],i.sorter=t.sorter||n.default_sorter,i},default_sorter:function(t,n){return t.cost-n.cost},push:function(t,n){var i={value:t,cost:n};this.queue.push(i),this.queue.sort(this.sorter)},pop:function(){return this.queue.shift()},empty:function(){return this.queue.length===0}}};s.exports=e})(va)),va.exports}var Uc;function D0(){return Uc||(Uc=1,(function(s){const e=ci(),t=A0(),n=C0(),i=R0(),r=P0(),o=Hh(),a=li(),l=I0();function c(f){return unescape(encodeURIComponent(f)).length}function h(f,S,M){const _=[];let R;for(;(R=f.exec(M))!==null;)_.push({data:R[0],index:R.index,mode:S,length:R[0].length});return _}function u(f){const S=h(o.NUMERIC,e.NUMERIC,f),M=h(o.ALPHANUMERIC,e.ALPHANUMERIC,f);let _,R;return a.isKanjiModeEnabled()?(_=h(o.BYTE,e.BYTE,f),R=h(o.KANJI,e.KANJI,f)):(_=h(o.BYTE_KANJI,e.BYTE,f),R=[]),S.concat(M,_,R).sort(function(T,C){return T.index-C.index}).map(function(T){return{data:T.data,mode:T.mode,length:T.length}})}function d(f,S){switch(S){case e.NUMERIC:return t.getBitsLength(f);case e.ALPHANUMERIC:return n.getBitsLength(f);case e.KANJI:return r.getBitsLength(f);case e.BYTE:return i.getBitsLength(f)}}function p(f){return f.reduce(function(S,M){const _=S.length-1>=0?S[S.length-1]:null;return _&&_.mode===M.mode?(S[S.length-1].data+=M.data,S):(S.push(M),S)},[])}function g(f){const S=[];for(let M=0;M<f.length;M++){const _=f[M];switch(_.mode){case e.NUMERIC:S.push([_,{data:_.data,mode:e.ALPHANUMERIC,length:_.length},{data:_.data,mode:e.BYTE,length:_.length}]);break;case e.ALPHANUMERIC:S.push([_,{data:_.data,mode:e.BYTE,length:_.length}]);break;case e.KANJI:S.push([_,{data:_.data,mode:e.BYTE,length:c(_.data)}]);break;case e.BYTE:S.push([{data:_.data,mode:e.BYTE,length:c(_.data)}])}}return S}function x(f,S){const M={},_={start:{}};let R=["start"];for(let b=0;b<f.length;b++){const T=f[b],C=[];for(let v=0;v<T.length;v++){const y=T[v],A=""+b+v;C.push(A),M[A]={node:y,lastCount:0},_[A]={};for(let I=0;I<R.length;I++){const D=R[I];M[D]&&M[D].node.mode===y.mode?(_[D][A]=d(M[D].lastCount+y.length,y.mode)-d(M[D].lastCount,y.mode),M[D].lastCount+=y.length):(M[D]&&(M[D].lastCount=y.length),_[D][A]=d(y.length,y.mode)+4+e.getCharCountIndicator(y.mode,S))}}R=C}for(let b=0;b<R.length;b++)_[R[b]].end=0;return{map:_,table:M}}function m(f,S){let M;const _=e.getBestModeForData(f);if(M=e.from(S,_),M!==e.BYTE&&M.bit<_.bit)throw new Error('"'+f+'" cannot be encoded with mode '+e.toString(M)+`.
 Suggested mode is: `+e.toString(_));switch(M===e.KANJI&&!a.isKanjiModeEnabled()&&(M=e.BYTE),M){case e.NUMERIC:return new t(f);case e.ALPHANUMERIC:return new n(f);case e.KANJI:return new r(f);case e.BYTE:return new i(f)}}s.fromArray=function(S){return S.reduce(function(M,_){return typeof _=="string"?M.push(m(_,null)):_.data&&M.push(m(_.data,_.mode)),M},[])},s.fromString=function(S,M){const _=u(S,a.isKanjiModeEnabled()),R=g(_),b=x(R,M),T=l.find_path(b.map,"start","end"),C=[];for(let v=1;v<T.length-1;v++)C.push(b.table[T[v]].node);return s.fromArray(p(C))},s.rawSplit=function(S){return s.fromArray(u(S,a.isKanjiModeEnabled()))}})(pa)),pa}var Nc;function L0(){if(Nc)return ta;Nc=1;const s=li(),e=Yo(),t=x0(),n=_0(),i=v0(),r=y0(),o=M0(),a=Bh(),l=E0(),c=b0(),h=T0(),u=ci(),d=D0();function p(b,T){const C=b.size,v=r.getPositions(T);for(let y=0;y<v.length;y++){const A=v[y][0],I=v[y][1];for(let D=-1;D<=7;D++)if(!(A+D<=-1||C<=A+D))for(let U=-1;U<=7;U++)I+U<=-1||C<=I+U||(D>=0&&D<=6&&(U===0||U===6)||U>=0&&U<=6&&(D===0||D===6)||D>=2&&D<=4&&U>=2&&U<=4?b.set(A+D,I+U,!0,!0):b.set(A+D,I+U,!1,!0))}}function g(b){const T=b.size;for(let C=8;C<T-8;C++){const v=C%2===0;b.set(C,6,v,!0),b.set(6,C,v,!0)}}function x(b,T){const C=i.getPositions(T);for(let v=0;v<C.length;v++){const y=C[v][0],A=C[v][1];for(let I=-2;I<=2;I++)for(let D=-2;D<=2;D++)I===-2||I===2||D===-2||D===2||I===0&&D===0?b.set(y+I,A+D,!0,!0):b.set(y+I,A+D,!1,!0)}}function m(b,T){const C=b.size,v=c.getEncodedBits(T);let y,A,I;for(let D=0;D<18;D++)y=Math.floor(D/3),A=D%3+C-8-3,I=(v>>D&1)===1,b.set(y,A,I,!0),b.set(A,y,I,!0)}function f(b,T,C){const v=b.size,y=h.getEncodedBits(T,C);let A,I;for(A=0;A<15;A++)I=(y>>A&1)===1,A<6?b.set(A,8,I,!0):A<8?b.set(A+1,8,I,!0):b.set(v-15+A,8,I,!0),A<8?b.set(8,v-A-1,I,!0):A<9?b.set(8,15-A-1+1,I,!0):b.set(8,15-A-1,I,!0);b.set(v-8,8,1,!0)}function S(b,T){const C=b.size;let v=-1,y=C-1,A=7,I=0;for(let D=C-1;D>0;D-=2)for(D===6&&D--;;){for(let U=0;U<2;U++)if(!b.isReserved(y,D-U)){let G=!1;I<T.length&&(G=(T[I]>>>A&1)===1),b.set(y,D-U,G),A--,A===-1&&(I++,A=7)}if(y+=v,y<0||C<=y){y-=v,v=-v;break}}}function M(b,T,C){const v=new t;C.forEach(function(U){v.put(U.mode.bit,4),v.put(U.getLength(),u.getCharCountIndicator(U.mode,b)),U.write(v)});const y=s.getSymbolTotalCodewords(b),A=a.getTotalCodewordsCount(b,T),I=(y-A)*8;for(v.getLengthInBits()+4<=I&&v.put(0,4);v.getLengthInBits()%8!==0;)v.putBit(0);const D=(I-v.getLengthInBits())/8;for(let U=0;U<D;U++)v.put(U%2?17:236,8);return _(v,b,T)}function _(b,T,C){const v=s.getSymbolTotalCodewords(T),y=a.getTotalCodewordsCount(T,C),A=v-y,I=a.getBlocksCount(T,C),D=v%I,U=I-D,G=Math.floor(v/I),H=Math.floor(A/I),Y=H+1,B=G-H,ne=new l(B);let re=0;const ae=new Array(I),Me=new Array(I);let $=0;const L=new Uint8Array(b.buffer);for(let he=0;he<I;he++){const Se=he<U?H:Y;ae[he]=L.slice(re,re+Se),Me[he]=ne.encode(ae[he]),re+=Se,$=Math.max($,Se)}const V=new Uint8Array(v);let J=0,Z,oe;for(Z=0;Z<$;Z++)for(oe=0;oe<I;oe++)Z<ae[oe].length&&(V[J++]=ae[oe][Z]);for(Z=0;Z<B;Z++)for(oe=0;oe<I;oe++)V[J++]=Me[oe][Z];return V}function R(b,T,C,v){let y;if(Array.isArray(b))y=d.fromArray(b);else if(typeof b=="string"){let G=T;if(!G){const H=d.rawSplit(b);G=c.getBestVersionForData(H,C)}y=d.fromString(b,G||40)}else throw new Error("Invalid data");const A=c.getBestVersionForData(y,C);if(!A)throw new Error("The amount of data is too big to be stored in a QR Code");if(!T)T=A;else if(T<A)throw new Error(`
The chosen QR Code version cannot contain this amount of data.
Minimum version required to store current data is: `+A+`.
`);const I=M(T,C,y),D=s.getSymbolSize(T),U=new n(D);return p(U,T),g(U),x(U,T),f(U,C,0),T>=7&&m(U,T),S(U,I),isNaN(v)&&(v=o.getBestMask(U,f.bind(null,U,C))),o.applyMask(v,U),f(U,C,v),{modules:U,version:T,errorCorrectionLevel:C,maskPattern:v,segments:y}}return ta.create=function(T,C){if(typeof T>"u"||T==="")throw new Error("No input text");let v=e.M,y,A;return typeof C<"u"&&(v=e.from(C.errorCorrectionLevel,e.M),y=c.from(C.version),A=o.from(C.maskPattern),C.toSJISFunc&&s.setToSJISFunction(C.toSJISFunc)),R(T,y,v,A)},ta}var ya={},Ma={},Fc;function Vh(){return Fc||(Fc=1,(function(s){function e(t){if(typeof t=="number"&&(t=t.toString()),typeof t!="string")throw new Error("Color should be defined as hex string");let n=t.slice().replace("#","").split("");if(n.length<3||n.length===5||n.length>8)throw new Error("Invalid hex color: "+t);(n.length===3||n.length===4)&&(n=Array.prototype.concat.apply([],n.map(function(r){return[r,r]}))),n.length===6&&n.push("F","F");const i=parseInt(n.join(""),16);return{r:i>>24&255,g:i>>16&255,b:i>>8&255,a:i&255,hex:"#"+n.slice(0,6).join("")}}s.getOptions=function(n){n||(n={}),n.color||(n.color={});const i=typeof n.margin>"u"||n.margin===null||n.margin<0?4:n.margin,r=n.width&&n.width>=21?n.width:void 0,o=n.scale||4;return{width:r,scale:r?4:o,margin:i,color:{dark:e(n.color.dark||"#000000ff"),light:e(n.color.light||"#ffffffff")},type:n.type,rendererOpts:n.rendererOpts||{}}},s.getScale=function(n,i){return i.width&&i.width>=n+i.margin*2?i.width/(n+i.margin*2):i.scale},s.getImageWidth=function(n,i){const r=s.getScale(n,i);return Math.floor((n+i.margin*2)*r)},s.qrToImageData=function(n,i,r){const o=i.modules.size,a=i.modules.data,l=s.getScale(o,r),c=Math.floor((o+r.margin*2)*l),h=r.margin*l,u=[r.color.light,r.color.dark];for(let d=0;d<c;d++)for(let p=0;p<c;p++){let g=(d*c+p)*4,x=r.color.light;if(d>=h&&p>=h&&d<c-h&&p<c-h){const m=Math.floor((d-h)/l),f=Math.floor((p-h)/l);x=u[a[m*o+f]?1:0]}n[g++]=x.r,n[g++]=x.g,n[g++]=x.b,n[g]=x.a}}})(Ma)),Ma}var kc;function U0(){return kc||(kc=1,(function(s){const e=Vh();function t(i,r,o){i.clearRect(0,0,r.width,r.height),r.style||(r.style={}),r.height=o,r.width=o,r.style.height=o+"px",r.style.width=o+"px"}function n(){try{return document.createElement("canvas")}catch{throw new Error("You need to specify a canvas element")}}s.render=function(r,o,a){let l=a,c=o;typeof l>"u"&&(!o||!o.getContext)&&(l=o,o=void 0),o||(c=n()),l=e.getOptions(l);const h=e.getImageWidth(r.modules.size,l),u=c.getContext("2d"),d=u.createImageData(h,h);return e.qrToImageData(d.data,r,l),t(u,c,h),u.putImageData(d,0,0),c},s.renderToDataURL=function(r,o,a){let l=a;typeof l>"u"&&(!o||!o.getContext)&&(l=o,o=void 0),l||(l={});const c=s.render(r,o,l),h=l.type||"image/png",u=l.rendererOpts||{};return c.toDataURL(h,u.quality)}})(ya)),ya}var Sa={},Oc;function N0(){if(Oc)return Sa;Oc=1;const s=Vh();function e(i,r){const o=i.a/255,a=r+'="'+i.hex+'"';return o<1?a+" "+r+'-opacity="'+o.toFixed(2).slice(1)+'"':a}function t(i,r,o){let a=i+r;return typeof o<"u"&&(a+=" "+o),a}function n(i,r,o){let a="",l=0,c=!1,h=0;for(let u=0;u<i.length;u++){const d=Math.floor(u%r),p=Math.floor(u/r);!d&&!c&&(c=!0),i[u]?(h++,u>0&&d>0&&i[u-1]||(a+=c?t("M",d+o,.5+p+o):t("m",l,0),l=0,c=!1),d+1<r&&i[u+1]||(a+=t("h",h),h=0)):l++}return a}return Sa.render=function(r,o,a){const l=s.getOptions(o),c=r.modules.size,h=r.modules.data,u=c+l.margin*2,d=l.color.light.a?"<path "+e(l.color.light,"fill")+' d="M0 0h'+u+"v"+u+'H0z"/>':"",p="<path "+e(l.color.dark,"stroke")+' d="'+n(h,c,l.margin)+'"/>',g='viewBox="0 0 '+u+" "+u+'"',m='<svg xmlns="http://www.w3.org/2000/svg" '+(l.width?'width="'+l.width+'" height="'+l.width+'" ':"")+g+' shape-rendering="crispEdges">'+d+p+`</svg>
`;return typeof a=="function"&&a(null,m),m},Sa}var Bc;function F0(){if(Bc)return Pi;Bc=1;const s=g0(),e=L0(),t=U0(),n=N0();function i(r,o,a,l,c){const h=[].slice.call(arguments,1),u=h.length,d=typeof h[u-1]=="function";if(!d&&!s())throw new Error("Callback required as last argument");if(d){if(u<2)throw new Error("Too few arguments provided");u===2?(c=a,a=o,o=l=void 0):u===3&&(o.getContext&&typeof c>"u"?(c=l,l=void 0):(c=l,l=a,a=o,o=void 0))}else{if(u<1)throw new Error("Too few arguments provided");return u===1?(a=o,o=l=void 0):u===2&&!o.getContext&&(l=a,a=o,o=void 0),new Promise(function(p,g){try{const x=e.create(a,l);p(r(x,o,l))}catch(x){g(x)}})}try{const p=e.create(a,l);c(null,r(p,o,l))}catch(p){c(p)}}return Pi.create=e.create,Pi.toCanvas=i.bind(null,t.render),Pi.toDataURL=i.bind(null,t.renderToDataURL),Pi.toString=i.bind(null,function(r,o,a){return n.render(r,a)}),Pi}var k0=F0();const O0=m0(k0),gr={EXPLODE_SMALL:{radiusMeters:6.5,hasRing:!0,shakeAmplitude:.45,shakeDurationSec:.28},EXPLODE_NORMAL:{radiusMeters:11,hasRing:!0,shakeAmplitude:.8,shakeDurationSec:.36},EXPLODE_LARGE:{radiusMeters:18,hasRing:!0,shakeAmplitude:1.2,shakeDurationSec:.45},EXPLODE_NO_RING:{radiusMeters:7,hasRing:!1,shakeAmplitude:.3,shakeDurationSec:.25}},Pt={maxHp:100,maxArmor:100,walkSpeed:4.5,sprintSpeed:7,respawnWaitSec:3,respawnInvulnSec:2,tileSizeMeters:4},Ii={fist:{id:"fist",name:"素手",damage:15,pellets:1,fireIntervalSec:.4,rangeMeters:1.8,pickupAmmo:1/0,maxAmmo:1/0,explosionRadius:0,isThrowable:!1,appliesBurn:!1},pistol:{id:"pistol",name:"ピストル",damage:25,pellets:1,fireIntervalSec:.3,rangeMeters:24,pickupAmmo:24,maxAmmo:99,explosionRadius:0,isThrowable:!1,appliesBurn:!1},dual_pistol:{id:"dual_pistol",name:"二丁拳銃",damage:25,pellets:2,fireIntervalSec:.25,rangeMeters:24,pickupAmmo:40,maxAmmo:120,explosionRadius:0,isThrowable:!1,appliesBurn:!1},smg:{id:"smg",name:"サブマシンガン",damage:15,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1},silenced_smg:{id:"silenced_smg",name:"サイレンサーSMG",damage:14,pellets:1,fireIntervalSec:.1,rangeMeters:22,pickupAmmo:50,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isSilenced:!0},shotgun:{id:"shotgun",name:"ショットガン",damage:18,pellets:6,fireIntervalSec:.85,rangeMeters:14,pickupAmmo:12,maxAmmo:50,explosionRadius:0,isThrowable:!1,appliesBurn:!1},flamethrower:{id:"flamethrower",name:"火炎放射器",damage:8,pellets:1,fireIntervalSec:.08,rangeMeters:9,pickupAmmo:40,maxAmmo:100,explosionRadius:0,isThrowable:!1,appliesBurn:!0},rocket:{id:"rocket",name:"ロケットランチャー",damage:120,pellets:1,fireIntervalSec:1.2,rangeMeters:36,pickupAmmo:5,maxAmmo:20,explosionRadius:5,isThrowable:!1,appliesBurn:!1},grenade:{id:"grenade",name:"手榴弾",damage:110,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:4.5,isThrowable:!0,appliesBurn:!1},molotov:{id:"molotov",name:"火炎瓶",damage:50,pellets:1,fireIntervalSec:.8,rangeMeters:16,pickupAmmo:6,maxAmmo:20,explosionRadius:3.5,isThrowable:!0,appliesBurn:!0},electro_gun:{id:"electro_gun",name:"エレクトロガン",damage:40,pellets:1,fireIntervalSec:.05,rangeMeters:14,pickupAmmo:100,maxAmmo:200,explosionRadius:0,isThrowable:!1,appliesBurn:!1,isElectro:!0}},St={compact:{category:"compact",name:"コンパクトカー",maxSpeed:22,accel:18,turnRate:3.4,maxHp:100,massRatio:.8,rearEndStability:1.8,brakeFriction:2.2,handbrakeSlide:.65,skidThreshold:.45,antiStrength:1.4,colorHex:3718648,widthMeters:1.8,lengthMeters:3.6,specialAction:"none"},sedan:{category:"sedan",name:"東京タクシー / セダン",maxSpeed:26,accel:16,turnRate:2.8,maxHp:130,massRatio:1,rearEndStability:2.2,brakeFriction:2,handbrakeSlide:.55,skidThreshold:.5,antiStrength:1,colorHex:16436245,widthMeters:1.9,lengthMeters:4.3,specialAction:"none"},sports:{category:"sports",name:"スポーツクーペ",maxSpeed:34,accel:24,turnRate:3.3,maxHp:100,massRatio:.9,rearEndStability:1.4,brakeFriction:3,handbrakeSlide:.8,skidThreshold:.3,antiStrength:1.2,colorHex:15680580,widthMeters:1.9,lengthMeters:4.2,specialAction:"none"},truck:{category:"truck",name:"配送トラック",maxSpeed:20,accel:11,turnRate:2,maxHp:200,massRatio:2.4,rearEndStability:2.8,brakeFriction:1.2,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.65,colorHex:14870768,widthMeters:2.3,lengthMeters:5.4,specialAction:"none"},police:{category:"police",name:"警視庁パトカー",maxSpeed:30,accel:20,turnRate:3.1,maxHp:150,massRatio:1.15,rearEndStability:2.6,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.4,antiStrength:.85,colorHex:1976635,widthMeters:1.9,lengthMeters:4.4,specialAction:"siren",isLawEnforcement:!0},ambulance:{category:"ambulance",name:"救急車",maxSpeed:26,accel:15,turnRate:2.5,maxHp:170,massRatio:1.4,rearEndStability:2.5,brakeFriction:1.8,handbrakeSlide:.45,skidThreshold:.55,antiStrength:.8,colorHex:16317180,widthMeters:2.1,lengthMeters:4.8,specialAction:"siren_heal"},firetruck:{category:"firetruck",name:"ポンプ消防車",maxSpeed:23,accel:12,turnRate:2.1,maxHp:240,massRatio:2.2,rearEndStability:3,brakeFriction:1.4,handbrakeSlide:.35,skidThreshold:.65,antiStrength:.55,colorHex:14427686,widthMeters:2.3,lengthMeters:5.8,specialAction:"water_cannon"},swat:{category:"swat",name:"SWAT 装甲車",maxSpeed:24,aiMaxSpeed:30,accel:13,turnRate:2,maxHp:350,massRatio:2.8,rearEndStability:3.4,brakeFriction:1.8,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.35,colorHex:3359061,widthMeters:2.4,lengthMeters:5.6,specialAction:"armored",isLawEnforcement:!0},train:{category:"train",name:"山手線 E235系",maxSpeed:28,accel:10,turnRate:0,maxHp:1/0,massRatio:1/0,rearEndStability:4,brakeFriction:4,handbrakeSlide:0,skidThreshold:1,antiStrength:0,colorHex:8702998,widthMeters:2.9,lengthMeters:12,specialAction:"rail"},bus:{category:"bus",name:"都営バス",maxSpeed:19,accel:10,turnRate:1.9,maxHp:260,massRatio:2.6,rearEndStability:3,brakeFriction:1.3,handbrakeSlide:.3,skidThreshold:.7,antiStrength:.6,colorHex:2278750,widthMeters:2.4,lengthMeters:7.2,specialAction:"none"},taxi:{category:"taxi",name:"タクシー",maxSpeed:27,accel:17,turnRate:2.9,maxHp:130,massRatio:1,rearEndStability:2.2,brakeFriction:2.1,handbrakeSlide:.55,skidThreshold:.48,antiStrength:1,colorHex:16436245,widthMeters:1.9,lengthMeters:4.3,specialAction:"none"},tv_van:{category:"tv_van",name:"TV中継車",maxSpeed:22,accel:13,turnRate:2.2,maxHp:180,massRatio:1.8,rearEndStability:2.6,brakeFriction:1.6,handbrakeSlide:.4,skidThreshold:.6,antiStrength:.8,colorHex:9741240,widthMeters:2.2,lengthMeters:5,specialAction:"none"},agent_car:{category:"agent_car",name:"特殊エージェント車",maxSpeed:33,aiMaxSpeed:34,accel:22,turnRate:3.2,maxHp:200,massRatio:1.3,rearEndStability:2.8,brakeFriction:3.2,handbrakeSlide:.6,skidThreshold:.38,antiStrength:.7,colorHex:988970,widthMeters:1.95,lengthMeters:4.5,specialAction:"siren",isLawEnforcement:!0},tank:{category:"tank",name:"戦車",maxSpeed:16,accel:8,turnRate:1.5,maxHp:1e3,massRatio:8,rearEndStability:4,brakeFriction:3,handbrakeSlide:.1,skidThreshold:.9,antiStrength:.1,colorHex:4153874,widthMeters:2.8,lengthMeters:6.2,specialAction:"cannon",isLawEnforcement:!0},apc:{category:"apc",name:"装甲輸送車",maxSpeed:22,accel:12,turnRate:2,maxHp:480,massRatio:3.8,rearEndStability:3.5,brakeFriction:2,handbrakeSlide:.25,skidThreshold:.75,antiStrength:.25,colorHex:5078031,widthMeters:2.5,lengthMeters:5.8,specialAction:"armored",isLawEnforcement:!0},land_roamer:{category:"land_roamer",name:"ランドローマー",maxSpeed:27,accel:17,turnRate:2.7,maxHp:240,massRatio:1.7,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.65,colorHex:6660877,widthMeters:2.1,lengthMeters:4.6,specialAction:"armored",isLawEnforcement:!0},armed_land_roamer:{category:"armed_land_roamer",name:"武装ランドローマー",maxSpeed:27,accel:17,turnRate:2.7,maxHp:280,massRatio:1.9,rearEndStability:2.6,brakeFriction:2.2,handbrakeSlide:.45,skidThreshold:.5,antiStrength:.6,colorHex:3560212,widthMeters:2.1,lengthMeters:4.7,specialAction:"turret",isLawEnforcement:!0},gang_car:{category:"gang_car",name:"勢力専用車",maxSpeed:30,accel:20,turnRate:3.1,maxHp:150,massRatio:1.1,rearEndStability:2.2,brakeFriction:2.5,handbrakeSlide:.65,skidThreshold:.4,antiStrength:.9,colorHex:9647082,widthMeters:1.95,lengthMeters:4.4,specialAction:"none"}},ln={civilianKill:25,civilianVehicleExplode:100,copKill:180,policeCarExplode:250,swatKill:220,swatVehicleExplode:350,agentKill:300,agentVehicleExplode:450,militaryKill:350,militaryVehicleExplode:500},dr=[{level:1,crimeScoreThreshold:100,maxPoliceCars:1,cooldownSec:15,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:2,crimeScoreThreshold:300,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!1,arrestAllowed:!0,replacesPolice:!1},{level:3,crimeScoreThreshold:600,maxPoliceCars:2,cooldownSec:0,deployVehicles:["police"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:4,crimeScoreThreshold:1e3,maxPoliceCars:4,cooldownSec:0,deployVehicles:["police","swat"],hasRoadblock:!0,arrestAllowed:!0,replacesPolice:!1},{level:5,crimeScoreThreshold:1600,maxPoliceCars:5,cooldownSec:0,deployVehicles:["agent_car"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0},{level:6,crimeScoreThreshold:2400,maxPoliceCars:6,cooldownSec:0,deployVehicles:["land_roamer","apc","tank","armed_land_roamer"],hasRoadblock:!0,arrestAllowed:!1,replacesPolice:!0}],yo=[{id:"shibuya",name:"渋谷スクランブル・アリーナ",description:"密集商業ビルと交差点での乱戦向き（1〜6人）",width:96,height:96,seed:101,hasCircularTrain:!1},{id:"shinjuku",name:"新宿西口・歌舞伎町エリア",description:"高層ビル街とネオン路地裏の二面性（2〜6人）",width:112,height:112,seed:202,hasCircularTrain:!1},{id:"tokyo",name:"東京・皇居外苑エリア",description:"広い大通りとお濠を巡る高速チェイス（2〜6人）",width:128,height:96,seed:303,hasCircularTrain:!1},{id:"yamanote_full",name:"山手線 全域マップ",description:"環状列車が走るフルスケール都市（4〜6人/探索）",width:256,height:512,seed:404,hasCircularTrain:!0}],bn=["#38bdf8","#f43f5e","#22c55e","#facc15","#c084fc","#fb923c"];var Je=(s=>(s[s.SIDEWALK=0]="SIDEWALK",s[s.ROAD=1]="ROAD",s[s.BUILDING=2]="BUILDING",s[s.PARK=3]="PARK",s[s.WATER=4]="WATER",s[s.RAIL=5]="RAIL",s[s.PAINT_SHOP=6]="PAINT_SHOP",s[s.CRUSHER=7]="CRUSHER",s))(Je||{});const Mo=1,So=2,wo=4,Eo=8;function B0(s){let e=s>>>0;return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}function z0(s){const e=yo.find($=>$.id===s)??yo[0],{width:t,height:n,seed:i,hasCircularTrain:r}=e,o=Pt.tileSizeMeters,a=B0(i),l=new Uint8Array(t*n),c=new Uint8Array(t*n),h=new Uint8Array(t*n),u=($,L)=>L*t+$,d=14,p=($,L)=>{if($<=2||$>=L-3)return!1;const V=($-4)%d;return V===0||V===1},g=($,L)=>{if($<=1||$>=L-2)return!1;const V=($-4)%d;return V===d-1||V===2};for(let $=0;$<n;$++)for(let L=0;L<t;L++){const V=u(L,$),J=L>=3&&$>=3&&L<t-3&&$<n-3,Z=J&&p(L,t),oe=J&&p($,n);if(Z||oe)l[V]=1,c[V]=0;else if(g(L,t)||g($,n)||L<=3||$<=3||L>=t-4||$>=n-4)l[V]=0,c[V]=0;else{const he=Math.floor((L-4)/d),Se=Math.floor(($-4)/d);if((he+Se*3)%7===0)l[V]=3,c[V]=0;else{const Ae=(L-4)%d,ze=($-4)%d;if(Ae>=6&&Ae<=8&&ze>=6&&ze<=8&&a()<.5)l[V]=0,c[V]=0;else{l[V]=2;const F=s==="shinjuku"?4+Math.floor(a()*6):2+Math.floor(a()*5);c[V]=F}}}}if(s==="tokyo"){const $=Math.floor(t/2),L=Math.floor(n/2);for(let V=L-10;V<=L+10;V++)for(let J=$-14;J<=$+14;J++){const Z=u(J,V);if(l[Z]===1)continue;const oe=Math.abs(J-$),he=Math.abs(V-L);oe>=10||he>=7?(l[Z]=4,c[Z]=0):(l[Z]=3,c[Z]=0)}}const x=[];if(r){for(let L=2;L<t-2;L++)l[u(L,2)]=5,l[u(L,n-1-2)]=5;for(let L=2;L<n-2;L++)l[u(2,L)]=5,l[u(t-1-2,L)]=5;x.push({x:(2+.5)*o,y:(2+.5)*o},{x:(t-2-.5)*o,y:(2+.5)*o},{x:(t-2-.5)*o,y:(n-2-.5)*o},{x:(2+.5)*o,y:(n-2-.5)*o})}const m=new Uint8Array(t*n),f=new Uint8Array(t*n),S=new Uint8Array(t*n),M=[];for(let $=1;$<n-1;$++)for(let L=1;L<t-1;L++){const V=u(L,$);if(l[V]!==1)continue;let J=0;l[u(L,$-1)]===1&&(J|=1),l[u(L+1,$)]===1&&(J|=2),l[u(L,$+1)]===1&&(J|=4),l[u(L-1,$)]===1&&(J|=8),h[V]=J;const Z=p(L,t),oe=p($,n),he=(L-4)%d,Se=($-4)%d;let Re=0;if(Z&&(he===0&&J&1&&(Re|=Mo),he===1&&J&4&&(Re|=wo)),oe&&(Se===0&&J&8&&(Re|=Eo),Se===1&&J&2&&(Re|=So)),Re===0&&(J&1&&(Re|=Mo),J&2&&(Re|=So),J&4&&(Re|=wo),J&8&&(Re|=Eo)),m[V]=Re,Z&&oe&&he===0&&Se===0){const Ae=(L+1)*o,ze=($+1)*o;$-1>=0&&l[u(L,$-1)]===1&&(f[u(L,$-1)]=1),L+2<t&&l[u(L+2,$)]===1&&(f[u(L+2,$)]=1),$+2<n&&l[u(L+1,$+2)]===1&&(f[u(L+1,$+2)]=1),L-1>=0&&l[u(L-1,$+1)]===1&&(f[u(L-1,$+1)]=1),((L+$)/d%2===0||M.length<4)&&M.push({id:`tl_${L}_${$}`,x:Ae,y:ze,radius:o*2.5,cycleSec:12,phaseOffsetSec:(L+$)%3*2})}}const _=[],R=Math.min(t-6,20),b=Math.min(n-6,20);for(let $=0;$<2;$++)for(let L=0;L<2;L++){const V=u(R+L,b+$);l[V]=6,c[V]=0}_.push({x:(R+1)*o,y:(b+1)*o});const T=[],C=Math.min(t-6,34),v=Math.min(n-6,20);for(let $=0;$<2;$++)for(let L=0;L<2;L++){const V=u(C+L,v+$);l[V]=7,c[V]=0}T.push({x:(C+1)*o,y:(v+1)*o});const y=[],A=[],I=[],D=["pistol","smg","shotgun","dual_pistol","flamethrower","rocket","grenade","molotov"];let U=0;for(let $=6;$<n-6;$+=d)for(let L=6;L<t-6;L+=d){(l[u(L,$)]===0||l[u(L,$)]===3)&&y.push({x:(L+.5)*o,y:($+.5)*o});const V=L-2,J=$-2;if(V>4&&J>4&&l[u(V,J)]===1&&A.push({x:(V+.5)*o,y:(J+.5)*o,angle:a()<.5?0:Math.PI/2}),U%2===0){const Z=D[U/2%D.length];I.push({id:`pk_${U}`,x:(L+1.5)*o,y:($+.5)*o,kind:"weapon",weaponId:Z})}else{const Z=U%6===1?"armor":U%6===3?"health":"powerup";I.push({id:`pk_${U}`,x:(L+1.5)*o,y:($+.5)*o,kind:Z,powerupType:Z==="powerup"?"invuln":void 0})}U++}if(y.length<6)for(let $=0;$<6;$++)y.push({x:(5+$*4)*o,y:5*o});const G=t*o,H=n*o,Y=G/2,B=H/2,ne=[{id:"zone_nw",name:"商業・繁華街北西",rect:{x:0,y:0,w:Y,h:B},car_density:650,good_car_ratio:.35,bad_car_ratio:.4,police_car_ratio:.1,gang_car_ratio:.1,carthief_ratio:.05,ped_density:600,mugger_ratio:.05,elvis_ratio:.02,gang_char_ratio:.1,police_ped_ratio:.08,gangId:"gang_alpha"},{id:"zone_ne",name:"オフィス・高級街北東",rect:{x:Y,y:0,w:Y,h:B},car_density:700,good_car_ratio:.5,bad_car_ratio:.3,police_car_ratio:.12,gang_car_ratio:.03,carthief_ratio:.05,ped_density:500,mugger_ratio:.03,elvis_ratio:.03,gang_char_ratio:.05,police_ped_ratio:.12},{id:"zone_sw",name:"下町・工業南西",rect:{x:0,y:B,w:Y,h:B},car_density:550,good_car_ratio:.15,bad_car_ratio:.55,police_car_ratio:.06,gang_car_ratio:.16,carthief_ratio:.08,ped_density:550,mugger_ratio:.1,elvis_ratio:.02,gang_char_ratio:.18,police_ped_ratio:.05,gangId:"gang_beta"},{id:"zone_se",name:"歓楽・湾岸南東",rect:{x:Y,y:B,w:Y,h:B},car_density:600,good_car_ratio:.3,bad_car_ratio:.4,police_car_ratio:.08,gang_car_ratio:.14,carthief_ratio:.08,ped_density:650,mugger_ratio:.08,elvis_ratio:.04,gang_char_ratio:.14,police_ped_ratio:.06,gangId:"gang_gamma"}],re=[{id:"fac_police_1",kind:"police_station",x:G*.25,y:H*.25,radius:40},{id:"fac_fire_1",kind:"fire_station",x:G*.75,y:H*.25,radius:40},{id:"fac_hospital_1",kind:"hospital",x:G*.25,y:H*.75,radius:40},{id:"fac_church_1",kind:"church",x:G*.5,y:H*.5,radius:24}];for(let $=0;$<Math.min(4,M.length);$++){const L=M[$];re.push({id:`fac_bus_${$}`,kind:"bus_stop",x:L.x+o*2,y:L.y,radius:24})}const ae=[{id:"gang_alpha",name:"ザイバツ・コーポレーション",rect:{x:0,y:0,w:Y,h:B},colorHex:9647082,hostileGangIds:["gang_beta"],weapons:{basic:"pistol",angry:"smg",hate:"rocket"}},{id:"gang_beta",name:"ヤクザ・シンジケート",rect:{x:0,y:B,w:Y,h:B},colorHex:2450411,hostileGangIds:["gang_alpha","gang_gamma"],weapons:{basic:"pistol",angry:"shotgun",hate:"flamethrower"}},{id:"gang_gamma",name:"ルーニー・ギャング",rect:{x:Y,y:B,w:Y,h:B},colorHex:1483594,hostileGangIds:["gang_beta"],weapons:{basic:"pistol",angry:"dual_pistol",hate:"molotov"}}],Me=[];if(r&&x.length>=4){const L=[[2,2],[t-1-2,2],[t-1-2,n-1-2],[2,n-1-2]];for(const[oe,he]of L)for(let Se=-1;Se<=1;Se++)for(let Re=-1;Re<=1;Re++){const Ae=oe+Re,ze=he+Se;Ae>=0&&ze>=0&&Ae<t&&ze<n&&(S[u(Ae,ze)]=1)}const V=(2+.5)*o,J=G*.5;Me.push({id:"station_north",name:"池袋駅",entry:{x:J-36,y:V-6,w:20,h:12},stop:{x:J-4,y:V-6,w:8,h:12},platform:{x:J-12,y:V-8,w:24,h:16},exit:{x:J+16,y:V-6,w:20,h:12}});const Z=(n-2-.5)*o;Me.push({id:"station_south",name:"品川駅",entry:{x:J+16,y:Z-6,w:20,h:12},stop:{x:J-4,y:Z-6,w:8,h:12},platform:{x:J-12,y:Z-8,w:24,h:16},exit:{x:J-36,y:Z-6,w:20,h:12}})}return{id:s,width:t,height:n,tileSize:o,tiles:l,heights:c,roadMask:h,roadArrows:m,stopLines:f,tunnelBlockers:S,spawnPoints:y,vehicleSpawns:A,pickupSpawns:I,paintShops:_,crushers:T,trainLoopWaypoints:x,mapZones:ne,facilityZones:re,trafficLightZones:M,gangZones:ae,trainStations:Me}}var De=(s=>(s[s.NONE=0]="NONE",s[s.FIRE=1]="FIRE",s[s.ENTER_EXIT=2]="ENTER_EXIT",s[s.SPECIAL=4]="SPECIAL",s[s.NEXT_WEAPON=8]="NEXT_WEAPON",s[s.PREV_WEAPON=16]="PREV_WEAPON",s[s.SPRINT=32]="SPRINT",s[s.RADIO=64]="RADIO",s[s.JUMP_HANDBRAKE=128]="JUMP_HANDBRAKE",s[s.CAMERA_PAN=256]="CAMERA_PAN",s[s.TANK_MODE=512]="TANK_MODE",s[s.WEAPON_1=1024]="WEAPON_1",s[s.WEAPON_2=2048]="WEAPON_2",s[s.WEAPON_3=4096]="WEAPON_3",s))(De||{});const zc={type1:{up:["ArrowUp"],down:["ArrowDown"],left:["ArrowLeft"],right:["ArrowRight"],fire:["ControlLeft","ControlRight"],enterExit:["Enter"],jumpHandbrake:["Space"],prevWeapon:["KeyZ"],nextWeapon:["KeyX"],special:["Tab"],cameraPan:["AltLeft","AltRight"],sprint:["ShiftLeft","ShiftRight"],radio:["KeyR"],isTank:!0},type2:{up:["KeyU"],down:["KeyI"],left:["KeyZ"],right:["KeyX"],fire:["Space"],enterExit:["KeyW"],jumpHandbrake:["KeyP"],prevWeapon:["ShiftLeft"],nextWeapon:["Tab"],special:["KeyS"],cameraPan:["KeyA"],sprint:[],radio:["KeyR"],isTank:!0},wasd_direct:{up:["KeyW","ArrowUp"],down:["KeyS","ArrowDown"],left:["KeyA","ArrowLeft"],right:["KeyD","ArrowRight"],fire:["Space","ControlLeft","KeyJ"],enterExit:["KeyF","Enter"],jumpHandbrake:["KeyC"],prevWeapon:["KeyZ"],nextWeapon:["KeyQ","KeyX"],special:["KeyH","KeyE","Tab"],cameraPan:["AltLeft"],sprint:["ShiftLeft","ShiftRight"],radio:["KeyR"],isTank:!1}},Zs=.15;class H0{preset="type1";pressedKeys=new Set;touchMoveX=0;touchMoveY=0;touchPedalY=0;touchActions=0;oneShotActions=0;aimAngle=0;hasExplicitAim=!1;seq=0;setPreset(e){this.preset=e in zc?e:"type1"}getPreset(){return this.preset}handleKeyDown(e){this.pressedKeys.add(e)}handleKeyUp(e){this.pressedKeys.delete(e)}setMouseAim(e){this.aimAngle=e,this.hasExplicitAim=!0}setTouchStick(e,t){const n=Math.hypot(e,t);if(n<Zs){this.touchMoveX=0,this.touchMoveY=0;return}const r=(Math.min(1,n)-Zs)/(1-Zs);this.touchMoveX=e/n*r,this.touchMoveY=t/n*r}setTouchPedal(e){this.touchPedalY=Math.max(-1,Math.min(1,e))}setTouchAction(e,t){t?this.touchActions|=e:this.touchActions&=~e}triggerOneShotAction(e){this.oneShotActions|=e}clearAll(){this.pressedKeys.clear(),this.touchMoveX=0,this.touchMoveY=0,this.touchActions=0,this.oneShotActions=0}anyPressed(e){return e.some(t=>this.pressedKeys.has(t))}sampleState(){const e=zc[this.preset];let t=0,n=0;if(this.anyPressed(e.left)&&(t-=1),this.anyPressed(e.right)&&(t+=1),this.anyPressed(e.up)&&(n-=1),this.anyPressed(e.down)&&(n+=1),!e.isTank&&t!==0&&n!==0){const u=Math.SQRT1_2;t*=u,n*=u}let i=0,r=0,o=0;if(typeof navigator<"u"&&typeof navigator.getGamepads=="function"){const d=navigator.getGamepads()[0];if(d){const p=d.axes[0]??0,g=d.axes[1]??0;Math.hypot(p,g)>Zs&&(i=p,r=g),(d.buttons[0]?.pressed||d.buttons[7]?.pressed)&&(o|=1),d.buttons[3]?.pressed&&(o|=2),d.buttons[2]?.pressed&&(o|=4),(d.buttons[1]?.pressed||d.buttons[5]?.pressed)&&(o|=128),d.buttons[4]?.pressed&&(o|=8)}}const a=Math.abs(this.touchMoveX)>0||Math.abs(this.touchMoveY)>0,l=Math.max(-1,Math.min(1,t+this.touchMoveX+i)),c=Math.max(-1,Math.min(1,n+this.touchMoveY+this.touchPedalY+r));!e.isTank&&!this.hasExplicitAim&&(Math.abs(l)>.05||Math.abs(c)>.05)&&(this.aimAngle=Math.atan2(c,l));let h=this.touchActions|this.oneShotActions|o;return e.isTank&&!a&&(h|=512),this.anyPressed(e.fire)&&(h|=1),this.anyPressed(e.enterExit)&&(h|=2),this.anyPressed(e.jumpHandbrake)&&(h|=128),this.anyPressed(e.prevWeapon)&&(h|=16),this.anyPressed(e.nextWeapon)&&(h|=8),this.anyPressed(e.special)&&(h|=4),this.anyPressed(e.cameraPan)&&(h|=256),this.anyPressed(e.sprint)&&(h|=32),this.anyPressed(e.radio)&&(h|=64),this.pressedKeys.has("Digit1")&&(h|=1024),this.pressedKeys.has("Digit2")&&(h|=2048),this.pressedKeys.has("Digit3")&&(h|=4096),this.oneShotActions=0,this.seq+=1,{seq:this.seq,moveX:l,moveY:c,aimAngle:this.aimAngle,actions:h}}}var ot=(s=>(s.VEHICLE_RAM="vehicle_ram",s.WEAPON="weapon",s.CAR_BOMB="car_bomb",s.SUICIDE_OR_COP="suicide_or_cop",s))(ot||{});class V0{config;combatants;killFeed=[];killsMatrix={};elapsedSec=0;finished=!1;winner=null;constructor(e,t){this.config=e,this.combatants=t;for(const n of t)this.killsMatrix[n.id]={};this.config.mode==="tag"&&this.combatants.length>=2&&(this.combatants.forEach(n=>{n.isTagTarget=!1}),this.combatants[0].isTagTarget=!0)}tick(e){if(!this.finished){if(this.elapsedSec+=e,this.config.mode==="tag"){const t=this.combatants.find(n=>n.isTagTarget);t&&(t.tagTimeSec+=e)}this.config.timeLimitSec>0&&this.elapsedSec>=this.config.timeLimitSec&&this.finishMatch()}}addActionPoints(e,t){if(this.finished||t<=0)return;const n=this.combatants.find(i=>i.id===e);n&&(n.score+=t,this.checkTargetWin(n))}recordKill(e,t,n){if(this.finished)return;const i=this.combatants.find(a=>a.id===t);if(!i)return;if(i.deaths+=1,!e||e===t||n==="suicide_or_cop"){if(i.kills-=1,this.pushFeed(`${i.name} committed suicide`),this.config.mode==="tag"&&i.isTagTarget&&this.combatants.length>=2){i.isTagTarget=!1;const a=this.combatants.find(l=>l.id!==i.id)??this.combatants[0];a.isTagTarget=!0}return}const r=this.combatants.find(a=>a.id===e);if(!r)return;r.kills+=1,this.killsMatrix[r.id]||(this.killsMatrix[r.id]={}),this.killsMatrix[r.id][i.id]=(this.killsMatrix[r.id][i.id]??0)+1;let o=2e3;n==="vehicle_ram"&&(o=1e3),n==="car_bomb"&&(o=3e3),r.score+=o,this.pushFeed(`${r.name} wasted ${i.name}`),this.config.mode==="tag"&&i.isTagTarget&&(i.isTagTarget=!1,r.isTagTarget=!0,this.pushFeed(`${r.name} が新たなターゲット！`)),this.checkTargetWin(r)}checkTargetWin(e){this.config.targetValue<=0||(this.config.mode==="frag"&&e.kills>=this.config.targetValue?(this.finished=!0,this.winner=e):this.config.mode==="points"&&e.score>=this.config.targetValue&&(this.finished=!0,this.winner=e))}forceFinish(){this.finished||this.finishMatch()}finishMatch(){this.finished=!0;const e=this.getRankedCombatants();this.winner=e[0]??null}getRankedCombatants(){return[...this.combatants].sort((e,t)=>this.config.mode==="frag"?t.kills-e.kills||t.score-e.score:this.config.mode==="tag"?t.tagTimeSec-e.tagTimeSec||t.score-e.score:t.score-e.score||t.kills-e.kills)}isFinished(){return this.finished}getWinner(){return this.winner}getRemainingSec(){return this.config.timeLimitSec<=0?null:Math.max(0,this.config.timeLimitSec-this.elapsedSec)}pushFeed(e){this.killFeed.unshift({timeSec:this.elapsedSec,message:e}),this.killFeed.length>5&&this.killFeed.pop()}}const G0=[{bit:So,angle:0},{bit:wo,angle:Math.PI/2},{bit:Eo,angle:Math.PI},{bit:Mo,angle:-Math.PI/2}];function Ni(s,e){return Math.atan2(Math.sin(s-e),Math.cos(s-e))}function wa(s,e,t,n){const i=[];for(const h of G0)(s&h.bit)!==0&&i.push(h.angle);if(i.length===0)return e;if(i.length===1)return i[0];let r=i[0],o=1/0;for(const h of i){const u=Math.abs(Ni(h,e));u<o&&(o=u,r=h)}if(!t)return r;const a=i.filter(h=>Math.abs(Ni(h,e))<Math.PI*.75),c=(a.length>0?a:i).filter(h=>Math.abs(Ni(h,r))>.1);if(n>=.6&&c.length>0){const h=Math.min(c.length-1,Math.floor((n-.6)/.4*c.length));return c[h]}return r}function Gh(s,e,t){const n=Math.max(2,s.cycleSec),r=((e-s.phaseOffsetSec)%n+n)%n<n*.5;return Math.abs(Math.cos(t))>=Math.abs(Math.sin(t))===r?"green":"red"}function bo(s,e,t){for(const n of s.trafficLightZones)if(Math.hypot(n.x-e,n.y-t)<=n.radius)return n;return null}function W0(s,e,t,n,i,r,o){if(r)return!1;const a=Math.floor(e/s.tileSize),l=Math.floor(t/s.tileSize);if(a>=0&&l>=0&&a<s.width&&l<s.height){const h=l*s.width+a;if(!o&&s.stopLines[h]>0)return!0}const c=bo(s,e,t);return!!(c&&Gh(c,i,n)==="red")}function X0(s,e,t,n){if(n)return!1;const i=Math.floor(e/s.tileSize),r=Math.floor(t/s.tileSize);return i<0||r<0||i>=s.width||r>=s.height?!0:s.tiles[r*s.width+i]===Je.SIDEWALK}function q0(s,e,t,n){if(n==="train")return!1;const i=Math.floor(e/s.tileSize),r=Math.floor(t/s.tileSize);return i<0||r<0||i>=s.width||r>=s.height?!1:s.tunnelBlockers[r*s.width+i]>0}const Hc=18,Y0=140,Vc=26,$0=72,Gc=3.5;class K0{constructor(e){this.world=e}pedestrians=[];policeSpottingPlayer=new Map;gangRespect=new Map;seq=1;spawnTimer=0;busSpawnTimer=0;emergencyCooldown=0;roadblockSpawnedForLevel=new Map;spawnPedestrian(e,t,n,i,r="fist"){const o={id:`ped_${this.seq++}`,role:e,state:"walk",x:t,y:n,vx:0,vy:0,angle:this.seq*.7%(Math.PI*2),hp:e==="swat_trooper"||e==="soldier"?120:60,maxHp:e==="swat_trooper"||e==="soldier"?120:60,alive:!0,downed:!1,timer:0,weaponId:r,fireCooldown:0,gangId:i};return this.pedestrians.push(o),o}damagePedestrian(e,t,n=null){if(!(!e.alive||e.state==="dead"))if(e.hp=Math.max(0,e.hp-t),e.hp<=0){if(this.killPedestrian(e),n&&this.world.players.has(n)&&this.world.rules.config.copsEnabled){let i=ln.civilianKill;e.role==="cop"?i=ln.copKill:e.role==="swat_trooper"?i=ln.swatKill:e.role==="agent"?i=ln.agentKill:e.role==="soldier"&&(i=ln.militaryKill),this.world.addCrimeScore(n,i)}}else n&&(e.role==="cop"||e.role==="swat_trooper"||e.role==="agent"||e.role==="soldier"||e.role==="gang_member")&&(e.state="retaliate",e.targetId=n)}killPedestrian(e,t=Gc){e.state!=="dead"&&(e.hp=0,e.alive=!1,e.downed=!0,e.state="dead",e.vx=0,e.vy=0,e.timer=t)}getRespect(e,t){return this.gangRespect.get(`${e}:${t}`)??0}setRespect(e,t,n){this.gangRespect.set(`${e}:${t}`,Math.max(-100,Math.min(100,n)))}getMapZoneAt(e,t){for(const n of this.world.map.mapZones)if(e>=n.rect.x&&e<n.rect.x+n.rect.w&&t>=n.rect.y&&t<n.rect.y+n.rect.h)return n;return this.world.map.mapZones[0]??null}getGangZoneAt(e,t){for(const n of this.world.map.gangZones)if(e>=n.rect.x&&e<n.rect.x+n.rect.w&&t>=n.rect.y&&t<n.rect.y+n.rect.h)return n;return null}pickCategoryForZone(e,t){if(!e)return"sedan";const n=e.good_car_ratio+e.bad_car_ratio+e.police_car_ratio+e.gang_car_ratio;if(n<=0)return"sedan";let i=t%1*n;if(i<e.good_car_ratio)return t*10%2<1?"sports":"taxi";if(i-=e.good_car_ratio,i<e.bad_car_ratio){const r=["compact","sedan","truck","tv_van"];return r[Math.floor(t*100%r.length)]}return i-=e.bad_car_ratio,i<e.police_car_ratio?"police":"gang_car"}spawnNpcVehicle(e,t,n,i,r){const o=r==="police"||r==="swat"||r==="agent"||r==="military"||e==="police"||e==="swat"||e==="agent_car",a=this.world.spawnVehicle(e,t,n,i,o);a.isNpc=!0,a.aiControlMode=o?"physics":"dummy",a.driverId=`npc_${a.id}`;let l=r??"civilian";r||(e==="police"?l="police":e==="swat"?l="swat":e==="agent_car"?l="agent":e==="ambulance"?l="paramedic":e==="firetruck"?l="firefighter":e==="bus"?l="bus_driver":e==="taxi"?l="taxi_driver":e==="tv_van"?l="tv_crew":e==="gang_car"?l="gang":(e==="tank"||e==="apc"||e==="land_roamer"||e==="armed_land_roamer")&&(l="civilian"));const c=e==="gang_car"?this.getGangZoneAt(t,n):null;return a.gangId=c?.id,a.aiDriver={role:l,state:o?"pursuing":"patrol",aggression:o,maxDriveSpeed:null,stayInCar:!1,useCarWeapon:!1,isAggressivePersonality:this.seq%5===0,isDummyTraffic:!o,gangId:c?.id,targetEntityId:null,stateTimer:0,stopLineCooldown:0,lastTileKey:"",threatSearch:e==="gang_car"?"line_of_sight":"none",threatReaction:e==="gang_car"?"attack":"none",crewDeployed:!1,missionOrder:null},(e==="ambulance"||e==="firetruck")&&(a.sirenActive=!0,a.aiDriver.aggression=!0,a.aiControlMode="physics"),this.seq++,a}getEffectiveMaxSpeed(e){const t=St[e.category];let n=t.maxSpeed;return e.isNpc&&e.aiDriver&&(t.aiMaxSpeed!==void 0&&(n=t.aiMaxSpeed),e.aiDriver.maxDriveSpeed!==null&&(n=Math.min(n,e.aiDriver.maxDriveSpeed)),!e.aiDriver.aggression&&e.aiDriver.state==="patrol"&&(n=Math.min(n,14))),n}notifyDangerEvent(e,t,n,i){const r=n==="explosion"?32:22;for(const o of this.world.vehicles.values())!o.isNpc||o.exploded||!o.aiDriver||!o.driverId||o.aiDriver.stayInCar||Math.hypot(o.x-e,o.y-t)>r||(o.aiDriver.role==="gang"?(o.aiControlMode="physics",this.ejectDriverAsPedestrian(o,"combat",i??null)):(o.aiDriver.role==="civilian"||o.aiDriver.role==="taxi_driver"||o.aiDriver.role==="tv_crew"||o.aiDriver.role==="bus_driver")&&(o.aiControlMode="physics",o.aiDriver.aggression=!0,this.seq++%2===0?(o.aiDriver.state="panic_drive",o.aiDriver.stateTimer=5):this.ejectDriverAsPedestrian(o,"flee",i??null)));(n==="explosion"||n==="fire")&&this.emergencyCooldown<=0&&(this.dispatchEmergencyVehicle("firetruck",e,t),this.emergencyCooldown=4)}handleCarjack(e,t){if(!e.aiDriver)return;const n=e.aiDriver.isAggressivePersonality||e.aiDriver.role==="gang",i=this.ejectDriverAsPedestrian(e,"knockdown",t);i&&(i.timer=.8,i.state="knockdown",i.targetId=n?t:null,i.fleeOriginX=e.x,i.fleeOriginY=e.y),e.isNpc=!1,e.aiDriver=void 0,e.aiControlMode="physics",e.honking=!1}ejectDriverAsPedestrian(e,t,n){if(!e.driverId)return null;const i=e.aiDriver?.role??"civilian",r=i==="gang"?"gang_member":i==="police"?"cop":i==="swat"?"swat_trooper":i==="agent"?"agent":i==="military"?"soldier":i==="paramedic"?"paramedic":i==="firefighter"?"firefighter":"civilian",o=e.x+Math.cos(e.angle+Math.PI/2)*2,a=e.y+Math.sin(e.angle+Math.PI/2)*2,l={id:`driver_${e.id}_${this.seq++}`,role:r,state:t,x:o,y:a,vx:0,vy:0,angle:e.angle+Math.PI/2,hp:60,maxHp:60,alive:!0,downed:!1,timer:t==="flee"?6:4,weaponId:r==="gang_member"?"pistol":"fist",fireCooldown:0,gangId:e.gangId,sourceVehicleId:e.id,targetId:n,fleeOriginX:e.x,fleeOriginY:e.y};return this.pedestrians.push(l),e.driverId=null,e.isNpc=!1,l}step(e){this.spawnTimer-=e,this.busSpawnTimer-=e,this.emergencyCooldown>0&&(this.emergencyCooldown-=e),this.manageTrafficPopulation(),this.busSpawnTimer<=0&&(this.busSpawnTimer=3,this.trySpawnBusNearBusStop());for(const t of this.world.vehicles.values())!t.isNpc||t.exploded||!t.aiDriver||this.updateNpcVehicle(t,e);this.updateSpecialVehicleFeatures(e),this.updatePedestrians(e),this.checkVehiclePedestrianCollisions()}checkVehiclePedestrianCollisions(){for(const e of this.world.vehicles.values())if(!(e.exploded||Math.hypot(e.vx,e.vy)<6))for(const n of this.pedestrians)!n.alive||n.downed||Math.hypot(n.x-e.x,n.y-e.y)<1.8&&(n.downed=!0,n.hp=0,n.state="knockdown",n.timer=Gc,n.vx=0,n.vy=0,e.tireCoat=2,this.emergencyCooldown<=0&&(this.dispatchEmergencyVehicle("ambulance",n.x,n.y),this.emergencyCooldown=4))}manageTrafficPopulation(){const e=Array.from(this.world.players.values()).filter(a=>a.alive);if(e.length===0)return;for(const[a,l]of this.world.vehicles.entries()){if(!l.isNpc||l.isPoliceNpc||l.isRoadblock)continue;Math.min(...e.map(h=>Math.hypot(h.x-l.x,h.y-l.y)))>Y0&&this.world.vehicles.delete(a)}if(this.spawnTimer>0)return;this.spawnTimer=.6;const t=Array.from(this.world.vehicles.values()).filter(a=>a.isNpc&&!a.exploded&&!a.isPoliceNpc).length;if(t>=Hc)return;const n=e[this.seq%e.length],i=this.getMapZoneAt(n.x,n.y),r=i?i.car_density/1e3:.5;if(t>=Math.max(4,Math.round(Hc*r)))return;const o=this.world.map;for(let a=0;a<8;a++){const l=(this.seq*1.618+a*.785)%(Math.PI*2),c=Vc+(this.seq*13+a*7)%($0-Vc),h=n.x+Math.cos(l)*c,u=n.y+Math.sin(l)*c,d=Math.floor(h/o.tileSize),p=Math.floor(u/o.tileSize);if(d<3||p<3||d>=o.width-3||p>=o.height-3)continue;const g=p*o.width+d;if(o.tiles[g]!==Je.ROAD||o.tunnelBlockers[g]>0)continue;const x=o.roadArrows[g],m=wa(x,0,!1,.2),f=this.pickCategoryForZone(i,this.seq*.37%1);this.spawnNpcVehicle(f,(d+.5)*o.tileSize,(p+.5)*o.tileSize,m);break}}trySpawnBusNearBusStop(){const e=Array.from(this.world.players.values()).filter(n=>n.alive);if(!(Array.from(this.world.vehicles.values()).filter(n=>n.category==="bus"&&!n.exploded).length>=2))for(const n of this.world.map.facilityZones){if(n.kind!=="bus_stop"||!e.some(a=>Math.hypot(a.x-n.x,a.y-n.y)<35))continue;const r=Math.floor(n.x/this.world.map.tileSize),o=Math.floor(n.y/this.world.map.tileSize);for(let a=-2;a<=2;a++)for(let l=-2;l<=2;l++){const c=r+l,h=o+a;if(c<=2||h<=2||c>=this.world.map.width-2||h>=this.world.map.height-2)continue;const u=h*this.world.map.width+c;if(this.world.map.tiles[u]===Je.ROAD){const d=wa(this.world.map.roadArrows[u],0,!1,.2);this.spawnNpcVehicle("bus",(c+.5)*this.world.map.tileSize,(h+.5)*this.world.map.tileSize,d,"bus_driver");return}}}}updateNpcVehicle(e,t){const n=e.aiDriver;if(n.stateTimer=Math.max(0,n.stateTimer-t),n.stopLineCooldown>0&&(n.stopLineCooldown=Math.max(0,n.stopLineCooldown-t)),e.isBurning&&!n.stayInCar){this.ejectDriverAsPedestrian(e,"flee",null);return}if(n.state==="responding_emergency"&&n.targetX!==void 0&&n.targetY!==void 0&&Math.hypot(n.targetX-e.x,n.targetY-e.y)<5.5){if(e.braking=!0,e.vx*=Math.max(0,1-8*t),e.vy*=Math.max(0,1-8*t),!n.crewDeployed){if(n.crewDeployed=!0,e.category==="ambulance")for(let h=0;h<2;h++){const u=this.spawnPedestrian("paramedic",e.x+(h===0?-1.2:1.2),e.y+1.5);u.state="reviving",u.sourceVehicleId=e.id,u.targetX=n.targetX,u.targetY=n.targetY}else if(e.category==="firetruck")for(let h=0;h<2;h++){const u=this.spawnPedestrian("firefighter",e.x+(h===0?-1.2:1.2),e.y+1.5);u.state="walk",u.sourceVehicleId=e.id}}return}if(n.role==="gang"&&n.gangId){const c=this.world.map.gangZones.find(h=>h.id===n.gangId);if(c)for(const h of this.world.players.values()){if(!h.alive)continue;const u=this.getRespect(h.id,c.id);if(u<-20&&Math.hypot(h.x-e.x,h.y-e.y)<18){const d=u<=-75?c.weapons.hate:u<=-45?c.weapons.angry:c.weapons.basic;e.braking=!0,e.vx=0,e.vy=0;const p=this.ejectDriverAsPedestrian(e,"combat",h.id);p&&(p.weaponId=d,p.gangId=c.id);return}}}if(e.jammedAccelerator){const c=this.getEffectiveMaxSpeed(e);e.vx=Math.cos(e.angle)*c,e.vy=Math.sin(e.angle)*c,e.braking=!1,e.throttleActive=!0;return}if(n.state==="braking_stop"){e.braking=!0,e.vx*=Math.max(0,1-12*t),e.vy*=Math.max(0,1-12*t),Math.hypot(e.vx,e.vy)<.3&&(e.vx=0,e.vy=0);return}if(!n.aggression&&e.category!=="ambulance"&&e.category!=="firetruck"&&!e.isPoliceNpc){let c=!1;for(const h of this.world.vehicles.values())if(!(h.id===e.id||h.exploded||!h.sirenActive)&&Math.hypot(h.x-e.x,h.y-e.y)<18){c=!0;break}if(c){n.state="yielding_to_siren",e.braking=!0,e.vx*=Math.max(0,1-5*t),e.vy*=Math.max(0,1-5*t);return}else n.state==="yielding_to_siren"&&(n.state="patrol")}if(e.honking=!1,!n.aggression){const c=Math.cos(e.angle),h=Math.sin(e.angle);let u=!1;for(const d of this.world.vehicles.values()){if(d.id===e.id||d.exploded)continue;const p=d.x-e.x,g=d.y-e.y,x=Math.hypot(p,g);if(x<6.5&&x>.1&&(p*c+g*h)/x>.75){u=!0;break}}if(u){n.state="blocked_honking",e.honking=!0,e.braking=!0,e.vx*=Math.max(0,1-7*t),e.vy*=Math.max(0,1-7*t);return}else n.state==="blocked_honking"&&(n.state="patrol")}const i=this.world.map,r=this.getEffectiveMaxSpeed(e);if(n.missionOrder==="goto_area"&&n.targetX!==void 0&&n.targetY!==void 0){const c=n.targetX-e.x,h=n.targetY-e.y;if(Math.hypot(c,h)<4){e.braking=!0,e.vx*=.5,e.vy*=.5;return}const u=Math.atan2(h,c);this.steerTowards(e,u,r,t);return}if((n.missionOrder==="follow_car"||n.state==="pursuing")&&n.targetEntityId){const c=this.world.vehicles.get(n.targetEntityId),h=this.world.players.get(n.targetEntityId),u=c?.x??h?.x,d=c?.y??h?.y;if(u!==void 0&&d!==void 0){const p=Math.atan2(d-e.y,u-e.x);this.steerTowards(e,p,r,t);return}}const o=Math.floor(e.x/i.tileSize),a=Math.floor(e.y/i.tileSize),l=`${o},${a}`;if(o>=0&&a>=0&&o<i.width&&a<i.height){const c=a*i.width+o,h=n.stopLineCooldown>0||n.lastTileKey===l;if(W0(i,e.x,e.y,e.angle,this.world.elapsedSec,n.aggression,h)){i.stopLines[c]>0&&n.stopLineCooldown<=0&&n.lastTileKey!==l&&(n.stopLineCooldown=.8,n.lastTileKey=l),e.braking=!0,e.vx*=Math.max(0,1-6*t),e.vy*=Math.max(0,1-6*t);return}if(n.lastTileKey!==l){n.lastTileKey=l;const p=i.roadArrows[c];if(p>0){const g=bo(i,e.x,e.y),x=wa(p,e.angle,g!==null,(this.seq*37+o*13+a*7)%100/100);if(e.aiControlMode==="dummy")e.angle=x;else{this.steerTowards(e,x,r,t);return}}}const u=e.x+Math.cos(e.angle)*i.tileSize*.8,d=e.y+Math.sin(e.angle)*i.tileSize*.8;(X0(i,u,d,n.aggression)||q0(i,u,d,e.category))&&(e.angle+=Math.PI*.5*t*2)}e.braking=!1,e.throttleActive=!0,e.vx=Math.cos(e.angle)*r,e.vy=Math.sin(e.angle)*r}updatePoliceAndMilitary(e){if(!this.world.rules.config.copsEnabled)return;for(const i of this.world.players.values()){if(!i.alive||i.wantedLevel<=0){this.policeSpottingPlayer.set(i.id,!1),this.roadblockSpawnedForLevel.delete(i.id);continue}const r=dr[Math.min(dr.length-1,i.wantedLevel-1)];if(r.replacesPolice)for(const[c,h]of this.world.vehicles.entries())h.isPoliceNpc&&!h.isRoadblock&&h.policeTargetId===i.id&&(r.deployVehicles.includes(h.category)||this.world.vehicles.delete(c));const o=Array.from(this.world.vehicles.values()).filter(c=>c.isPoliceNpc&&!c.isRoadblock&&!c.exploded&&c.policeTargetId===i.id),l=this.world.map.facilityZones.some(c=>c.kind==="police_station"&&Math.hypot(c.x-i.x,c.y-i.y)<=c.radius)?18:28;if(o.length<r.maxPoliceCars){const c=(this.world.elapsedSec+o.length)%(Math.PI*2),h=Math.max(8,Math.min(this.world.map.width*this.world.map.tileSize-8,i.x+Math.cos(c)*l)),u=Math.max(8,Math.min(this.world.map.height*this.world.map.tileSize-8,i.y+Math.sin(c)*l)),d=r.deployVehicles,p=d[o.length%d.length],g=i.wantedLevel>=6?"military":i.wantedLevel===5?"agent":p==="swat"?"swat":"police",x=this.spawnNpcVehicle(p,h,u,c+Math.PI,g);x.isPoliceNpc=!0,x.policeTargetId=i.id,x.sirenActive=p!=="tank",x.aiDriver.targetEntityId=i.id,x.aiDriver.state="pursuing"}if(r.hasRoadblock&&this.roadblockSpawnedForLevel.get(i.id)!==i.wantedLevel){this.roadblockSpawnedForLevel.set(i.id,i.wantedLevel);const c=i.wantedLevel>=6?"tank":i.wantedLevel===5?"agent_car":"police",h=i.wantedLevel>=6?"military":i.wantedLevel===5?"agent":"police",d=Math.hypot(i.vx,i.vy)>1?Math.atan2(i.vy,i.vx):i.angle,p=Math.max(12,Math.min(this.world.map.width*this.world.map.tileSize-12,i.x+Math.cos(d)*22)),g=Math.max(12,Math.min(this.world.map.height*this.world.map.tileSize-12,i.y+Math.sin(d)*22)),x=d+Math.PI/2;for(const m of[-3.2,0,3.2]){const f=Math.max(8,Math.min(this.world.map.width*this.world.map.tileSize-8,p+Math.cos(x)*m)),S=Math.max(8,Math.min(this.world.map.height*this.world.map.tileSize-8,g+Math.sin(x)*m)),M=this.spawnNpcVehicle(c,f,S,x,h);M.isPoliceNpc=!0,M.isRoadblock=!0,M.policeTargetId=i.id,M.aiDriver.state="braking_stop",M.aiDriver.useCarWeapon=c==="tank",M.aiDriver.stayInCar=!0}if(i.wantedLevel>=3&&i.wantedLevel<=4)for(const m of[-2,2]){const f=this.spawnPedestrian("cop",p+Math.cos(x)*m,g+Math.sin(x)*m,void 0,"pistol");f.state="combat",f.targetId=i.id}else if(i.wantedLevel===5)for(const m of[-2,2]){const f=this.spawnPedestrian("agent",p+Math.cos(x)*m,g+Math.sin(x)*m,void 0,m<0?"shotgun":"silenced_smg");f.state="combat",f.targetId=i.id}}if(i.wantedLevel>=6){const c=this.pedestrians.filter(h=>h.alive&&h.role==="soldier"&&h.targetId===i.id);if(c.length<6){const h=(this.world.elapsedSec*2+c.length*1.1)%(Math.PI*2),u=Math.max(8,Math.min(this.world.map.width*this.world.map.tileSize-8,i.x+Math.cos(h)*20)),d=Math.max(8,Math.min(this.world.map.height*this.world.map.tileSize-8,i.y+Math.sin(h)*20)),p=this.spawnPedestrian("soldier",u,d,void 0,"smg");p.state="combat",p.targetId=i.id}}}const t=new Map;for(const i of this.world.vehicles.values()){if(!i.isPoliceNpc||i.exploded||i.isRoadblock||!i.policeTargetId)continue;const r=t.get(i.policeTargetId)??[];r.push(i),t.set(i.policeTargetId,r)}const n=new Set;for(const i of this.world.vehicles.values()){if(!i.isPoliceNpc||i.exploded||!i.policeTargetId)continue;const r=this.world.players.get(i.policeTargetId);if(!r||!r.alive||r.wantedLevel<=0){i.policeTargetId=null;continue}const o=r.x-i.x,a=r.y-i.y,l=Math.hypot(o,a);if(l<40&&(l<14||this.hasLineOfSight(i.x,i.y,r.x,r.y))&&n.add(r.id),i.isRoadblock){i.vx=0,i.vy=0,i.category==="tank"&&l<32&&i.vehicleFireCooldown<=0&&(i.turretAngle=Math.atan2(a,o),i.vehicleFireCooldown=2.5,this.world.damagePlayer(r.id,35,null,ot.SUICIDE_OR_COP)),i.vehicleFireCooldown=Math.max(0,i.vehicleFireCooldown-e);continue}if(this.isRestrictedArea(r.x,r.y)){const _=i.x+Math.cos(i.angle)*this.world.map.tileSize*.9,R=i.y+Math.sin(i.angle)*this.world.map.tileSize*.9;if(l<14||this.isRestrictedArea(_,R)){i.vx=0,i.vy=0,i.braking=!0,i.skidding=!1,i.aiDriver&&(i.aiDriver.state="braking_stop");continue}}const h=Math.hypot(r.vx,r.vy);if(l<7.5&&(h<2.5||r.vehicleId===null)){if(i.vx=0,i.vy=0,i.braking=!0,i.skidding=!1,i.aiDriver&&!i.aiDriver.crewDeployed){if(i.aiDriver.crewDeployed=!0,i.aiDriver.state="braking_stop",i.category==="police"){const _=r.wantedLevel===1?1:2,R=[1,-1];for(let b=0;b<_;b++){const T=R[b%2],C=i.x+Math.cos(i.angle+Math.PI/2*T)*1.8,v=i.y+Math.sin(i.angle+Math.PI/2*T)*1.8,y=this.spawnPedestrian("cop",C,v,void 0,"pistol");y.sourceVehicleId=i.id,y.state=r.vehicleId?"arrest":"combat",y.targetId=r.id}}else if(i.category==="swat")for(let _=0;_<4;_++){const R=i.x-Math.cos(i.angle)*(_*1.1),b=i.y-Math.sin(i.angle)*(_*1.1)+1.8,T=this.spawnPedestrian("swat_trooper",R,b,void 0,"smg");T.sourceVehicleId=i.id,T.state=_===0?"arrest":"combat",T.targetId=r.id}else if(i.category==="agent_car")for(let _=0;_<2;_++){const R=_===0?1:-1,b=i.x+Math.cos(i.angle+Math.PI/2*R)*1.8,T=i.y+Math.sin(i.angle+Math.PI/2*R)*1.8,C=this.spawnPedestrian("agent",b,T,void 0,_===0?"shotgun":"silenced_smg");C.sourceVehicleId=i.id,C.state="combat",C.targetId=r.id}}continue}const u=t.get(r.id)??[i],d=u.indexOf(i),p=u.length>=2&&d%2===1;let g=r.x,x=r.y;if(p&&h>3){const _=l<10?.45:1.1;g=r.x+r.vx*_,x=r.y+r.vy*_}const m=Math.atan2(x-i.y,g-i.x),f=Ni(m,i.angle),S=r.wantedLevel>=3?3.8:3;i.angle+=Math.max(-S*e,Math.min(S*e,f*3.5));const M=Math.hypot(i.vx,i.vy);if(i.skidding=Math.abs(f)>.45&&M>8,i.braking=!1,i.throttleActive=!0,p&&l<5.5&&h>2.5){const R=Math.atan2(r.vy,r.vx)+Math.PI/2,b=Ni(R,i.angle);i.angle+=Math.max(-4.5*e,Math.min(4.5*e,b*4)),i.braking=!0,i.skidding=!0,i.vx*=Math.max(0,1-4*e),i.vy*=Math.max(0,1-4*e)}else{const _=this.getEffectiveMaxSpeed(i)*.85;i.vx=Math.cos(i.angle)*_,i.vy=Math.sin(i.angle)*_}l<2.2&&this.world.damagePlayer(r.id,25*e,null,ot.SUICIDE_OR_COP)}for(const i of this.pedestrians)if(!(!i.alive||!i.targetId)&&(i.role==="cop"||i.role==="swat_trooper"||i.role==="agent"||i.role==="soldier")){const r=this.world.players.get(i.targetId);if(r&&r.alive&&r.wantedLevel>0){const o=Math.hypot(r.x-i.x,r.y-i.y);o<28&&(o<12||this.hasLineOfSight(i.x,i.y,r.x,r.y))&&n.add(r.id)}}for(const i of this.world.players.values())this.policeSpottingPlayer.set(i.id,n.has(i.id))}isRestrictedArea(e,t){const n=this.world.map,i=Math.floor(e/n.tileSize),r=Math.floor(t/n.tileSize);if(i<0||r<0||i>=n.width||r>=n.height)return!0;const o=n.tiles[r*n.width+i];return o===Je.BUILDING||o===Je.WATER||o===Je.RAIL}hasLineOfSight(e,t,n,i){const r=this.world.map,o=Math.hypot(n-e,i-t),a=Math.max(1,Math.ceil(o/(r.tileSize*.5)));for(let l=1;l<a;l++){const c=l/a,h=e+(n-e)*c,u=t+(i-t)*c,d=Math.floor(h/r.tileSize),p=Math.floor(u/r.tileSize);if(d<0||p<0||d>=r.width||p>=r.height||r.tiles[p*r.width+d]===Je.BUILDING)return!1}return!0}steerTowards(e,t,n,i){const r=Ni(t,e.angle),o=St[e.category].turnRate*1.4*i;e.angle+=Math.max(-o,Math.min(o,r*3)),e.braking=!1,e.throttleActive=!0,e.vx=Math.cos(e.angle)*n,e.vy=Math.sin(e.angle)*n}updateSpecialVehicleFeatures(e){const t=this.world.map.facilityZones.find(n=>n.kind==="church");for(const n of this.world.vehicles.values()){if(n.exploded)continue;n.category==="tv_van"&&t&&(n.antennaAngle=Math.atan2(t.y-n.y,t.x-n.x));const i=Math.hypot(n.vx,n.vy);if(n.category==="bus"&&i<2.5&&this.world.map.facilityZones.some(o=>o.kind==="bus_stop"&&Math.hypot(o.x-n.x,o.y-n.y)<=o.radius)){for(const o of this.pedestrians)if(!(!o.alive||o.role!=="civilian"||o.downed)&&Math.hypot(o.x-n.x,o.y-n.y)<6){n.passengersCount=(n.passengersCount??0)+1,o.alive=!1;break}}if(n.category==="taxi"&&!n.isNpc&&n.driverId&&i<1.5)if((n.passengersCount??0)===0){for(const r of this.pedestrians)if(!(!r.alive||r.role!=="civilian"||r.downed)&&Math.hypot(r.x-n.x,r.y-n.y)<5){n.passengersCount=1,n.taxiFareTimer=5,r.alive=!1;break}}else n.taxiFareTimer=(n.taxiFareTimer??5)-e,n.taxiFareTimer<=0&&(n.passengersCount=0,n.taxiFareTimer=0,this.world.rules.addActionPoints(n.driverId,150))}}updatePedestrians(e){const t=this.world.map.tileSize;for(let n=this.pedestrians.length-1;n>=0;n--){const i=this.pedestrians[n];if(!i.alive){i.state==="dead"&&(i.timer-=e,i.timer<=0&&this.pedestrians.splice(n,1));continue}const r=i.timer;if(i.timer=Math.max(0,i.timer-e),i.fireCooldown>0&&(i.fireCooldown=Math.max(0,i.fireCooldown-e)),!((i.shockProgress??0)>0)){if(i.state==="wait_crosswalk"){const o=bo(this.world.map,i.x,i.y);o&&Gh(o,this.world.elapsedSec,i.angle)==="red"&&(i.state="walk");continue}if(i.state==="steal_car"&&i.role==="car_thief"){const o=i.targetId?this.world.vehicles.get(i.targetId):null;if(o&&!o.exploded&&!St[o.category].isLawEnforcement){const a=o.x-i.x,l=o.y-i.y,c=Math.hypot(a,l);if(i.angle=Math.atan2(l,a),c>2.2)i.x+=Math.cos(i.angle)*6*e,i.y+=Math.sin(i.angle)*6*e;else if(o.isNpc&&o.driverId&&this.ejectDriverAsPedestrian(o,"flee",i.id),o.driverId=i.id,o.isNpc=!0,o.aiControlMode="physics",o.aiDriver={role:"car_thief",state:"panic_drive",aggression:!0,maxDriveSpeed:null,stayInCar:!1,useCarWeapon:!1,isAggressivePersonality:!0,isDummyTraffic:!1,stateTimer:8,stopLineCooldown:0,lastTileKey:"",threatSearch:"none",threatReaction:"none",crewDeployed:!1,missionOrder:null},i.alive=!1,o.gangId)for(const h of this.pedestrians)h.alive&&h.role==="gang_member"&&h.gangId===o.gangId&&Math.hypot(h.x-o.x,h.y-o.y)<25&&(h.state="combat",h.targetId=i.id)}continue}if(i.role==="gang_member"&&i.gangId&&i.state==="walk"){const o=this.world.map.gangZones.find(a=>a.id===i.gangId);if(o){const a=this.pedestrians.find(l=>l.id!==i.id&&l.alive&&!l.downed&&l.role==="gang_member"&&l.gangId&&o.hostileGangIds.includes(l.gangId)&&Math.hypot(l.x-i.x,l.y-i.y)<20);a&&(i.state="combat",i.targetId=a.id)}}if(i.state==="knockdown"){i.timer<=0&&(i.hp<=0?r>0&&this.pedestrians.splice(n,1):(i.downed=!1,i.state=i.targetId?"retaliate":"flee",i.timer=5));continue}if(i.state==="flee"){const o=i.fleeOriginX??i.x,a=i.fleeOriginY??i.y;Math.hypot(i.x-o,i.y-a)<t*6?(i.vx=Math.cos(i.angle)*6.5,i.vy=Math.sin(i.angle)*6.5,i.x+=i.vx*e,i.y+=i.vy*e):(i.vx=0,i.vy=0);continue}if(i.state==="reviving"&&i.role==="paramedic"){const o=this.pedestrians.find(a=>a.alive&&a.downed&&Math.hypot(a.x-i.x,a.y-i.y)<16);if(o){const a=o.x-i.x,l=o.y-i.y,c=Math.hypot(a,l);i.angle=Math.atan2(l,a),c>1.5?(i.x+=Math.cos(i.angle)*5*e,i.y+=Math.sin(i.angle)*5*e):(o.downed=!1,o.hp=o.maxHp,o.state="walk",i.state="walk")}continue}if((i.state==="retaliate"||i.state==="combat"||i.state==="arrest")&&i.targetId){const o=this.world.players.get(i.targetId),a=o?null:this.pedestrians.find(u=>u.id===i.targetId&&u.alive&&!u.downed),l=!o&&!a?Array.from(this.world.vehicles.values()).find(u=>u.driverId===i.targetId&&!u.exploded):null,c=o?.alive?o.x:a?a.x:l?.x,h=o?.alive?o.y:a?a.y:l?.y;if(c!==void 0&&h!==void 0){const u=c-i.x,d=h-i.y,p=Math.hypot(u,d);i.angle=Math.atan2(d,u);let g=5;if(i.role==="cop"?g=(o?.wantedLevel??1)<=2?3.6:Pt.sprintSpeed:(i.role==="swat_trooper"||i.role==="agent"||i.role==="soldier")&&(g=6.5),o&&(i.role==="cop"||i.role==="swat_trooper"||i.role==="agent")){const m=o.vehicleId?this.world.vehicles.get(o.vehicleId):null,f=m?Math.hypot(m.vx,m.vy):0;if(i.role==="cop"){if(m&&f<2.5&&p<=2.2){this.world.bustPlayer(o.id);continue}if(!m&&p<=1.6){this.world.bustPlayer(o.id);continue}p>1.6&&(i.x+=Math.cos(i.angle)*g*e,i.y+=Math.sin(i.angle)*g*e),p<=14&&i.fireCooldown<=0&&(this.world.damagePlayer(o.id,10,null,ot.SUICIDE_OR_COP),i.fireCooldown=.6);continue}if(i.role==="swat_trooper"){i.state==="arrest"&&m&&f<2.5?p>2.2?(i.x+=Math.cos(i.angle)*g*e,i.y+=Math.sin(i.angle)*g*e):(this.world.forceExitVehicle(o.id),i.state="combat"):(p>6&&(i.x+=Math.cos(i.angle)*g*e,i.y+=Math.sin(i.angle)*g*e),p<=16&&i.fireCooldown<=0&&(this.world.damagePlayer(o.id,14,null,ot.SUICIDE_OR_COP),i.fireCooldown=.25));continue}if(i.role==="agent"){if(m&&f<2.5&&p<=2.4&&this.world.forceExitVehicle(o.id),p>2.2&&(i.x+=Math.cos(i.angle)*g*e,i.y+=Math.sin(i.angle)*g*e),p<=14&&i.fireCooldown<=0){const S=i.weaponId==="shotgun"?28:16;this.world.damagePlayer(o.id,S,null,ot.SUICIDE_OR_COP),i.fireCooldown=i.weaponId==="shotgun"?.7:.22}continue}}const x=i.state==="arrest"?1.8:14;p>x?(i.x+=Math.cos(i.angle)*g*e,i.y+=Math.sin(i.angle)*g*e):i.fireCooldown<=0&&(o?this.world.damagePlayer(o.id,i.state==="arrest"?15:10,null,ot.WEAPON):a?this.damagePedestrian(a,15):l&&(l.hp=Math.max(0,l.hp-12)),i.fireCooldown=.6)}}}}}dispatchEmergencyVehicle(e,t,n){const i=this.world.map,r=e==="ambulance"?"hospital":"fire_station",a=i.facilityZones.some(u=>u.kind===r&&Math.hypot(u.x-t,u.y-n)<=u.radius*1.5)?18:34,l=Math.max(8,Math.min(i.width*i.tileSize-8,t-a)),c=Math.max(8,Math.min(i.height*i.tileSize-8,n)),h=this.spawnNpcVehicle(e,l,c,0,e==="ambulance"?"paramedic":"firefighter");return h.aiDriver.state="responding_emergency",h.aiDriver.missionOrder="goto_area",h.aiDriver.targetX=t,h.aiDriver.targetY=n,h.sirenActive=!0,h}ensureAiDriver(e){const t=this.world.vehicles.get(e);return!t||t.exploded?null:(t.aiDriver||(t.isNpc=!0,t.driverId=t.driverId??`npc_${t.id}`,t.aiDriver={role:"civilian",state:"patrol",aggression:!1,maxDriveSpeed:null,stayInCar:!1,useCarWeapon:!1,isAggressivePersonality:!1,isDummyTraffic:!0,stateTimer:0,stopLineCooldown:0,lastTileKey:"",threatSearch:"none",threatReaction:"none",crewDeployed:!1,missionOrder:null}),t)}gotoAreaInCar(e,t,n){const i=this.ensureAiDriver(e);!i||!i.aiDriver||(i.aiControlMode="physics",i.aiDriver.state="goto_area",i.aiDriver.missionOrder="goto_area",i.aiDriver.targetX=t,i.aiDriver.targetY=n)}followCarInCar(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiControlMode="physics",n.aiDriver.state="follow_car",n.aiDriver.missionOrder="follow_car",n.aiDriver.targetEntityId=t)}setCharToStayInCar(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiDriver.stayInCar=t)}setCharDriveAggression(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiDriver.aggression=t)}setCharMaxDriveSpeed(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiDriver.maxDriveSpeed=t)}setCharToUseCarWeapon(e,t){const n=this.ensureAiDriver(e);!n||!n.aiDriver||(n.aiDriver.useCarWeapon=t)}makeCarADummy(e){const t=this.ensureAiDriver(e);!t||!t.aiDriver||(t.isNpc=!0,t.aiControlMode="dummy",t.aiDriver.state="patrol",t.aiDriver.missionOrder=null,t.aiDriver.aggression=!1,t.aiDriver.isDummyTraffic=!0)}makeCarDriveAway(e){const t=this.ensureAiDriver(e);!t||!t.aiDriver||(t.aiDriver.state="panic_drive",t.aiDriver.missionOrder="drive_away",t.aiDriver.aggression=!0)}giveDriverAndBrake(e){const t=this.ensureAiDriver(e);!t||!t.aiDriver||(t.aiDriver.state="braking_stop",t.aiDriver.missionOrder=null)}setCarJammedAccelerator(e,t){const n=this.ensureAiDriver(e);n&&(n.jammedAccelerator=t)}setCharThreatSearch(e,t,n){const i=this.ensureAiDriver(e);!i||!i.aiDriver||(i.aiDriver.threatSearch=t,i.aiDriver.threatReaction=n)}}function Wh(s){if(s.exploded)return 5;if(s.hp<=0||s.burnGraceTimer>0)return 4;if(!Number.isFinite(s.maxHp)||s.maxHp<=0)return 0;const e=s.hp/s.maxHp;return e<=.2?3:e<=.45?2:e<=.75?1:0}class Wc{map;rules;players=new Map;vehicles=new Map;pickups=[];projectiles=[];hazards=[];fireZones=[];guards=[];recentExplosions=[];recentSparks=[];recentBloodSparks=[];recentCollisions=[];recentShots=[];recentPickups=[];recentScorePopups=[];recentHudNotices=[];recentWantedIncreases=[];activeLightningArcs=[];recentWaterJets=[];train={active:!1,x:0,y:0,angle:0,waypointIndex:0};npcManager;elapsedSec=0;latestInputs=new Map;nextEntitySeq=1;constructor(e){this.map=z0(e.mapId),this.rules=new V0(e,[]),this.npcManager=new K0(this);const t=["compact","sedan","sports","truck","police","ambulance","firetruck"];this.map.vehicleSpawns.slice(0,28).forEach((n,i)=>{const r=t[i%t.length];this.spawnVehicle(r,n.x,n.y,n.angle)});for(const n of this.map.pickupSpawns)this.pickups.push({id:n.id,x:n.x,y:n.y,kind:n.kind,weaponId:n.weaponId,vehicleWeapon:n.vehicleWeapon,powerupType:n.powerupType,respawnTimer:0});this.map.trainLoopWaypoints.length>=2&&(this.train.active=!0,this.train.x=this.map.trainLoopWaypoints[0].x,this.train.y=this.map.trainLoopWaypoints[0].y,this.train.waypointIndex=1)}addPlayer(e,t,n,i){const r=this.players.size,o=this.map.spawnPoints[r%this.map.spawnPoints.length],a=bn.length,l=new Set(Array.from(this.players.values(),u=>u.colorIndex%a));let c=((i??r)%a+a)%a;if(l.has(c)&&l.size<a){for(let u=0;u<a;u++)if(!l.has(u)){c=u;break}}const h={id:e,name:t,isBot:n,colorIndex:c,score:0,kills:0,deaths:0,tagTimeSec:0,isTagTarget:this.rules.config.mode==="tag"&&r===0,x:o.x,y:o.y,z:0,vz:0,vx:0,vy:0,angle:0,hp:Pt.maxHp,armor:0,alive:!0,respawnTimer:0,invulnTimer:Pt.respawnInvulnSec,invisTimer:0,electroTimer:0,electroCooldown:0,doubleDamageTimer:0,fastReloadTimer:0,stunTimer:0,stunCooldown:0,throwChargeSec:0,pendingExit:!1,wantedLevel:0,crimeScore:0,wantedCooldownTimer:0,vehicleId:null,weapons:[{id:"fist",ammo:1/0}],activeWeaponIndex:0,fireCooldown:0,lastEnterExitPressed:!1,lastNextWeaponPressed:!1,lastPrevWeaponPressed:!1,lastWeaponSlotMask:0,lastJumpPressed:!1,lastSpecialPressed:!1,lastDamageBy:null};return this.players.set(e,h),this.rules.combatants.push(h),h}spawnVehicle(e,t,n,i,r=!1){const o=St[e],a=this.nextEntitySeq++,l=`veh_${a}`,c={id:l,numericId:1e3+a,category:e,x:t,y:n,z:0,vz:0,vx:0,vy:0,angle:i,turretAngle:i,gear:1,hp:o.maxHp,maxHp:o.maxHp,driverId:null,sirenActive:!1,braking:!1,handbraking:!1,skidding:!1,tireCoat:0,throttleActive:!1,isSmoking:!1,isBurning:!1,onFire:!1,burnTimer:0,burnGraceTimer:0,bombTimer:0,chainExplosionTimer:0,doorTimer:0,damageMask:0,hitFlashTimer:0,exploded:!1,isPoliceNpc:r,policeTargetId:null,vehicleWeapon:null,vehicleWeaponAmmo:0,vehicleFireCooldown:0};return this.vehicles.set(l,c),c}applyInput(e,t){this.latestInputs.set(e,t)}step(e){if(!this.rules.isFinished()){this.elapsedSec+=e,this.recentExplosions.length=0,this.recentSparks.length=0,this.recentBloodSparks.length=0,this.recentCollisions.length=0,this.recentShots.length=0,this.recentPickups.length=0,this.recentScorePopups.length=0,this.recentHudNotices.length=0,this.recentWantedIncreases.length=0,this.activeLightningArcs.length=0,this.recentWaterJets.length=0;for(const t of this.players.values())t.isShockedThisTick=!1;for(const t of this.npcManager.pedestrians)t.isShockedThisTick=!1;for(const t of this.players.values())t.isBot&&t.alive&&this.latestInputs.set(t.id,this.computeBotInput(t,e));for(const t of this.players.values())this.updatePlayer(t,e);for(const t of this.vehicles.values())this.updateVehicle(t,e);this.resolveVehicleCollisions(),this.npcManager.step(e),this.updatePoliceAI(e),this.updateGuards(e),this.updateHazards(e),this.updateFireZones(e),this.updateProjectiles(e),this.updatePickups(e),this.updateTrain(e);for(const t of this.players.values())!t.isShockedThisTick&&t.shockProgress&&(t.shockProgress=0);for(const t of this.npcManager.pedestrians)!t.isShockedThisTick&&t.shockProgress&&(t.shockProgress=0);this.updateBurningEntities(e),this.rules.tick(e)}}updatePlayer(e,t){if(!e.alive){e.respawnTimer-=t,e.respawnTimer<=0&&this.respawnPlayer(e);return}if(e.invulnTimer>0&&(e.invulnTimer=Math.max(0,e.invulnTimer-t)),e.invisTimer>0&&(e.invisTimer=Math.max(0,e.invisTimer-t)),e.electroTimer>0&&(e.electroTimer=Math.max(0,e.electroTimer-t)),e.electroCooldown>0&&(e.electroCooldown=Math.max(0,e.electroCooldown-t)),e.doubleDamageTimer>0&&(e.doubleDamageTimer=Math.max(0,e.doubleDamageTimer-t)),e.fastReloadTimer>0&&(e.fastReloadTimer=Math.max(0,e.fastReloadTimer-t)),e.stunCooldown>0&&(e.stunCooldown=Math.max(0,e.stunCooldown-t)),e.fireCooldown>0&&(e.fireCooldown=Math.max(0,e.fireCooldown-t)),e.electroTimer>0&&e.electroCooldown<=0&&e.vehicleId===null){for(const x of this.players.values())if(!(x.id===e.id||!x.alive||x.vehicleId!==null)&&Math.hypot(x.x-e.x,x.y-e.y)<=1.2){this.damagePlayer(x.id,50,e.id,ot.WEAPON),x.stunTimer=1.5,e.electroCooldown=1;break}}if(e.stunTimer>0){e.stunTimer=Math.max(0,e.stunTimer-t),e.vx=0,e.vy=0,e.stunTimer===0&&(e.stunCooldown=1.5);return}if(e.wantedLevel===1){const x=dr[0];this.npcManager.policeSpottingPlayer.get(e.id)??!1?e.wantedCooldownTimer=0:x.cooldownSec>0&&(e.wantedCooldownTimer+=t,e.wantedCooldownTimer>=x.cooldownSec&&this.clearWantedLevel(e.id))}const n=this.latestInputs.get(e.id);if(!n)return;const i=(n.actions&De.NEXT_WEAPON)!==0,r=(n.actions&De.PREV_WEAPON)!==0;i&&!e.lastNextWeaponPressed&&e.weapons.length>1&&(e.activeWeaponIndex=(e.activeWeaponIndex+1)%e.weapons.length,e.throwChargeSec=0),r&&!e.lastPrevWeaponPressed&&e.weapons.length>1&&(e.activeWeaponIndex=(e.activeWeaponIndex-1+e.weapons.length)%e.weapons.length,e.throwChargeSec=0),e.lastNextWeaponPressed=i,e.lastPrevWeaponPressed=r;const o=n.actions&(De.WEAPON_1|De.WEAPON_2|De.WEAPON_3);if(!e.vehicleId){const x=o&~e.lastWeaponSlotMask,m=(x&De.WEAPON_1)!==0?0:(x&De.WEAPON_2)!==0?1:(x&De.WEAPON_3)!==0?2:-1;m>=0&&m<e.weapons.length&&(e.activeWeaponIndex=m,e.throwChargeSec=0)}e.lastWeaponSlotMask=o;const a=(n.actions&De.ENTER_EXIT)!==0;if(a&&!e.lastEnterExitPressed)if(e.vehicleId){const x=this.vehicles.get(e.vehicleId);x&&Math.hypot(x.vx,x.vy)>4?e.pendingExit=!0:this.exitVehicle(e)}else this.tryEnterNearestVehicle(e);if(e.lastEnterExitPressed=a,e.vehicleId){const x=this.vehicles.get(e.vehicleId);if(!x||x.exploded)e.vehicleId=null,e.pendingExit=!1;else{if(e.pendingExit){if(x.vx*=Math.max(0,1-5.5*t),x.vy*=Math.max(0,1-5.5*t),Math.hypot(x.vx,x.vy)<=4){this.exitVehicle(e);return}}else this.driveVehicle(e,x,n,t);if(e.x=x.x,e.y=x.y,e.angle=x.angle,x.category==="ambulance"&&e.hp<Pt.maxHp&&(e.hp=Math.min(Pt.maxHp,e.hp+5*t)),!["police","ambulance","firetruck","swat"].includes(x.category))for(const f of this.map.paintShops)Math.hypot(x.x-f.x,x.y-f.y)<4.5&&(e.wantedLevel>0||x.hp<x.maxHp)&&e.score>=1e3&&(e.score-=1e3,x.hp=x.maxHp,x.burnTimer=0,x.isSmoking=!1,x.isBurning=!1,this.clearWantedLevel(e.id));return}}const l=(n.actions&De.CAMERA_PAN)!==0;if(!l&&e.z===0){const x=(n.actions&De.TANK_MODE)!==0,m=(n.actions&De.SPRINT)!==0?Pt.sprintSpeed:Pt.walkSpeed;if(x){e.angle+=n.moveX*4.2*t;const f=-n.moveY,S=f>=0?m:m*.65;e.vx=Math.cos(e.angle)*f*S,e.vy=Math.sin(e.angle)*f*S}else e.vx=n.moveX*m,e.vy=n.moveY*m,e.angle=n.aimAngle}else l&&e.z===0&&(e.vx=0,e.vy=0);const c=(n.actions&De.JUMP_HANDBRAKE)!==0;c&&!e.lastJumpPressed&&e.z===0&&(e.vz=6.5),e.lastJumpPressed=c,(e.z>0||e.vz!==0)&&(e.z+=e.vz*t,e.vz-=18*t,e.z<=0&&(e.z=0,e.vz=0));const h=e.x+e.vx*t,u=e.y+e.vy*t;if(this.isPointBlocked(h,e.y,.45)||(e.x=h),this.isPointBlocked(e.x,u,.45)||(e.y=u),e.z===0&&this.getTileAtWorld(e.x,e.y)===Je.WATER){this.killPlayer(e,null,ot.SUICIDE_OR_COP);return}const d=e.weapons[e.activeWeaponIndex]??e.weapons[0],p=Ii[d.id],g=(n.actions&De.FIRE)!==0;p.isThrowable?g&&e.fireCooldown<=0&&d.ammo>0?e.throwChargeSec=Math.min(1.5,e.throwChargeSec+t):!g&&e.throwChargeSec>0&&(this.fireWeapon(e,e.throwChargeSec),e.throwChargeSec=0):g&&e.fireCooldown<=0&&this.fireWeapon(e,0)}tryEnterNearestVehicle(e){let t=null,n=3.5;for(const i of this.vehicles.values()){if(i.exploded||i.category==="train")continue;const r=i.driverId!==null&&!this.players.has(i.driverId);if((i.isPoliceNpc||St[i.category].isLawEnforcement&&r)&&i.driverId!==null)continue;const o=Math.hypot(i.x-e.x,i.y-e.y);o<n&&(n=o,t=i)}if(t){if(t.isNpc&&t.driverId!==null)this.npcManager.handleCarjack(t,e.id);else if(t.driverId!==null&&t.driverId!==e.id){const i=this.players.get(t.driverId);i&&this.exitVehicle(i)}t.driverId=e.id,t.doorTimer=.4,e.vehicleId=t.id,e.pendingExit=!1,e.x=t.x,e.y=t.y,this.rules.addActionPoints(e.id,50),this.recentScorePopups.push({x:t.x,y:t.y,z:t.z+.8,amount:50,category:"carjack"}),this.recentHudNotices.push({playerId:e.id,kind:"vehicle",text:St[t.category].name.toUpperCase()})}}exitVehicle(e){const t=e.vehicleId?this.vehicles.get(e.vehicleId):null;if(t){t.driverId=null,t.doorTimer=.4;const n=t.x+Math.cos(t.angle+Math.PI/2)*2,i=t.y+Math.sin(t.angle+Math.PI/2)*2;if(!this.isPointBlocked(n,i,.45))e.x=n,e.y=i;else{const r=t.x+Math.cos(t.angle-Math.PI/2)*2,o=t.y+Math.sin(t.angle-Math.PI/2)*2;this.isPointBlocked(r,o,.45)||(e.x=r,e.y=o)}for(const r of this.map.crushers)if(Math.hypot(t.x-r.x,t.y-r.y)<4.5&&!t.exploded){t.exploded=!0,t.hp=0;const o=Math.round(t.maxHp*10);this.rules.addActionPoints(e.id,o);break}}e.vehicleId=null,e.pendingExit=!1}driveVehicle(e,t,n,i){if((n.actions&De.CAMERA_PAN)!==0)return;if(t.z>.1){t.throttleActive=!1,t.braking=!1;return}const r=St[t.category],o=(n.actions&De.SPECIAL)!==0;o&&r.specialAction==="water_cannon"&&(t.turretAngle+=n.moveX*2.5*i);const a=-n.moveY,l=o&&r.specialAction==="water_cannon"?0:n.moveX,c=(n.actions&De.JUMP_HANDBRAKE)!==0,h=Math.cos(t.angle),u=Math.sin(t.angle),d=t.vx*h+t.vy*u,p=Wh(t),g=p>=3?.78:p===2?.9:1,x=r.maxSpeed*g,f=Math.hypot(t.vx,t.vy)/Math.max(1,x);t.gear=f<.35?1:f<.7?2:3;const S=t.gear===1?1.35:t.gear===2?1:.82;if(t.throttleActive=a>.05,t.handbraking=c,t.braking=d>.5&&a<-.05||c,!c&&Math.abs(a)>.05){const T=a<0&&d>.5?r.accel*(.45+r.brakeFriction*.25):r.accel*S;t.vx+=h*a*T*i,t.vy+=u*a*T*i}else c&&(t.vx*=Math.max(0,1-1.1*i),t.vy*=Math.max(0,1-1.1*i));const M=Math.min(1,Math.hypot(t.vx,t.vy)/6),_=d>=-.5?1:-1,R=c?1+r.handbrakeSlide*.8:1;t.angle+=l*r.turnRate*R*M*_*i;const b=Math.hypot(t.vx,t.vy);if(b>x&&(t.vx=t.vx/b*x,t.vy=t.vy/b*x),o&&!e.lastSpecialPressed&&(r.specialAction==="siren"||r.specialAction==="siren_heal")&&(t.sirenActive=!t.sirenActive),e.lastSpecialPressed=o,(n.actions&De.FIRE)!==0&&r.specialAction==="water_cannon"&&this.fireWaterCannon(t,i),t.vehicleFireCooldown>0&&(t.vehicleFireCooldown=Math.max(0,t.vehicleFireCooldown-i)),(n.actions&De.FIRE)!==0&&t.vehicleWeapon&&t.vehicleWeaponAmmo>0&&t.vehicleFireCooldown<=0&&(t.vehicleWeaponAmmo-=1,t.vehicleWeapon==="car_bomb"?(t.bombTimer=5,t.vehicleFireCooldown=1):t.vehicleWeapon==="machine_gun"?(t.vehicleFireCooldown=.1,this.projectiles.push({id:`prj_${this.nextEntitySeq++}`,ownerId:e.id,weaponId:"smg",x:t.x+Math.cos(t.angle)*2.4,y:t.y+Math.sin(t.angle)*2.4,vx:Math.cos(t.angle)*48,vy:Math.sin(t.angle)*48,ttl:.6,damage:18,explosionRadius:0})):t.vehicleWeapon==="oil_slick"?(t.vehicleFireCooldown=.5,this.hazards.push({id:`haz_${this.nextEntitySeq++}`,kind:"oil",ownerId:e.id,x:t.x-Math.cos(t.angle)*2.6,y:t.y-Math.sin(t.angle)*2.6,armTimer:.3,ttl:20})):t.vehicleWeapon==="mine"&&(t.vehicleFireCooldown=.6,this.hazards.push({id:`haz_${this.nextEntitySeq++}`,kind:"mine",ownerId:e.id,x:t.x-Math.cos(t.angle)*2.6,y:t.y-Math.sin(t.angle)*2.6,armTimer:1,ttl:40})),t.vehicleWeaponAmmo<=0&&(t.vehicleWeapon=null)),r.specialAction==="water_cannon"&&(n.actions&De.FIRE)!==0)for(const T of this.players.values()){if(T.id===e.id||!T.alive||T.vehicleId)continue;const C=T.x-t.x,v=T.y-t.y,y=Math.hypot(C,v);y<10&&y>.1&&(T.x+=C/y*12*i,T.y+=v/y*12*i)}}updateVehicle(e,t){if(e.exploded)return;const n=St[e.category];if(e.doorTimer>0&&(e.doorTimer=Math.max(0,e.doorTimer-t)),e.hitFlashTimer>0&&(e.hitFlashTimer=Math.max(0,e.hitFlashTimer-t)),(e.z>0||e.vz!==0)&&(e.z+=e.vz*t,e.vz-=18*t,e.z<=0&&(e.z=0,e.vz=0)),e.chainExplosionTimer>0&&(e.chainExplosionTimer-=t,e.chainExplosionTimer<=0)){e.chainExplosionTimer=0,this.explodeVehicle(e);return}if(e.bombTimer>0&&(e.bombTimer-=t,e.bombTimer<=0)){this.explodeVehicle(e,"EXPLODE_LARGE");return}const i=Math.cos(e.angle),r=Math.sin(e.angle),o=-r,a=i,l=e.vx*i+e.vy*r,c=e.vx*o+e.vy*a,h=e.handbraking?Math.max(.45,(1-n.handbrakeSlide)*2.2):Math.max(1.8,n.rearEndStability*2),u=c*Math.max(0,1-h*t),d=l*Math.max(0,1-(e.driverId?.55:2.5)*t);e.vx=i*d+o*u,e.vy=r*d+a*u;const p=Math.hypot(e.vx,e.vy),g=e.throttleActive&&p<6&&n.skidThreshold<.7;e.skidding=e.z<=.1&&(Math.abs(c)>n.skidThreshold*4.5||e.handbraking&&p>4||e.braking&&p>6||g),e.driverId||(e.handbraking=!1,e.braking=!1);const x=e.x+e.vx*t,m=e.y+e.vy*t;if(!this.isPointBlocked(x,e.y,1.1))e.x=x;else{const _=Math.abs(e.vx);if(_>3){const R=e.x+Math.sign(e.vx)*1.1;this.recentSparks.push({x:R,y:e.y,vx:-e.vx*.35,vy:e.vy*.5,paintHex:n.colorHex,kind:"scrape_spark"}),this.applyVehicleQuadrantDamage(e,R,e.y)}_>12&&(e.hp-=_*.8*n.antiStrength),e.vx*=-.3}if(!this.isPointBlocked(e.x,m,1.1))e.y=m;else{const _=Math.abs(e.vy);if(_>3){const R=e.y+Math.sign(e.vy)*1.1;this.recentSparks.push({x:e.x,y:R,vx:e.vx*.5,vy:-e.vy*.35,paintHex:n.colorHex,kind:"scrape_spark"}),this.applyVehicleQuadrantDamage(e,e.x,R)}_>12&&(e.hp-=_*.8*n.antiStrength),e.vy*=-.3}const f=this.getTileAtWorld(e.x,e.y);f===Je.PARK?e.tireCoat=1:f===Je.WATER?e.tireCoat=3:e.tireCoat!==2&&(e.tireCoat=0);const S=Math.hypot(e.vx,e.vy);let M=!1;if(S>8&&e.driverId)for(const _ of this.players.values())!_.alive||_.vehicleId||_.id===e.driverId||_.z>.3||Math.hypot(_.x-e.x,_.y-e.y)<1.8&&(this.damagePlayer(_.id,100,e.driverId,ot.VEHICLE_RAM),e.tireCoat=2,M=!0);!M&&e.tireCoat===2&&S>.5&&(e.tireCoat=0),e.isSmoking=e.hp<=e.maxHp*.45,e.isBurning=e.hp<=e.maxHp*.2||e.onFire,e.hp>0&&e.isBurning&&(e.hp-=5*t),e.hp<=0&&!e.exploded&&e.chainExplosionTimer<=0&&e.bombTimer<=0&&(e.burnGraceTimer<=0?(e.burnGraceTimer=3,e.onFire=!0,e.isBurning=!0):(e.burnGraceTimer-=t,e.burnGraceTimer<=0&&this.explodeVehicle(e)))}applyVehicleQuadrantDamage(e,t,n){const i=t-e.x,r=n-e.y,o=Math.cos(e.angle),a=Math.sin(e.angle),l=i*o+r*a,c=-i*a+r*o;let h=0;l>=0?h=c<0?1:2:h=c<0?4:8,e.damageMask|=h,e.hitFlashTimer=.05}resolveVehicleCollisions(){const e=Array.from(this.vehicles.values()).filter(t=>!t.exploded);for(let t=0;t<e.length;t++)for(let n=t+1;n<e.length;n++){const i=e[t],r=e[n],o=r.x-i.x,a=r.y-i.y,l=Math.hypot(o,a),c=2.8;if(l>.001&&l<c){const h=o/l,u=a/l,d=i.vx-r.vx,p=i.vy-r.vy,g=Math.abs(d*h+p*u),x=St[i.category],m=St[r.category],f=x.massRatio+m.massRatio,S=m.massRatio/f,M=x.massRatio/f,_=(c-l)*.5;if(i.x-=h*_,i.y-=u*_,r.x+=h*_,r.y+=u*_,g>3){i.isNpc&&(i.aiControlMode="physics"),r.isNpc&&(r.aiControlMode="physics");const R=g*.85;i.vx-=h*R*S,i.vy-=u*R*S,r.vx+=h*R*M,r.vy+=u*R*M,i.hp-=g*.9*S*x.antiStrength,r.hp-=g*.9*M*m.antiStrength,this.recentCollisions.push({x:(i.x+r.x)*.5,y:(i.y+r.y)*.5,speed:g})}}}}explodeVehicle(e,t="EXPLODE_NORMAL",n=null){if(e.exploded)return;e.exploded=!0,e.chainExplosionTimer=0,e.hp=0;const i=n??e.lastDamageBy??null,r=e.driverId;if(r){const a=this.players.get(r);a&&a.alive&&this.damagePlayer(a.id,999,r,ot.SUICIDE_OR_COP)}if(i&&i!==r&&this.rules.config.copsEnabled){let a=ln.civilianVehicleExplode;e.category==="police"?a=ln.policeCarExplode:e.category==="swat"?a=ln.swatVehicleExplode:e.category==="agent_car"?a=ln.agentVehicleExplode:(e.category==="tank"||e.category==="apc"||e.category==="land_roamer"||e.category==="armed_land_roamer")&&(a=ln.militaryVehicleExplode),this.addCrimeScore(i,a)}const o=e.category==="tank"||e.category==="truck"?"EXPLODE_LARGE":t;this.triggerExplosionEvent(e.x,e.y,o,120,i??r,t==="EXPLODE_LARGE"?ot.CAR_BOMB:ot.WEAPON,e.z)}findAutoAimAngle(e,t){let n=e.angle,i=.35;for(const r of this.players.values()){if(r.id===e.id||!r.alive)continue;const o=r.x-e.x,a=r.y-e.y,l=Math.hypot(o,a);if(l>t||l<.1)continue;const c=Math.atan2(a,o),h=Math.abs(Math.atan2(Math.sin(c-e.angle),Math.cos(c-e.angle)));h<i&&(i=h,n=c)}return n}fireWeapon(e,t){const n=e.weapons[e.activeWeaponIndex]??e.weapons[0],i=Ii[n.id];if(e.fireCooldown=e.fastReloadTimer>0?i.fireIntervalSec*.5:i.fireIntervalSec,e.invulnTimer=0,n.id==="fist"){for(const o of this.players.values())o.id===e.id||!o.alive||o.vehicleId!==null||o.invulnTimer>0||o.stunTimer>0||o.stunCooldown>0||Math.hypot(o.x-e.x,o.y-e.y)<=i.rangeMeters&&(o.stunTimer=3);for(const o of this.npcManager.pedestrians)!o.alive||o.downed||Math.hypot(o.x-e.x,o.y-e.y)<=i.rangeMeters&&this.npcManager.damagePedestrian(o,i.damage,e.id);return}if(n.ammo<=0){e.activeWeaponIndex=0;return}const r=this.findAutoAimAngle(e,i.rangeMeters);if(this.recentShots.push({playerId:e.id,weaponId:i.id,x:e.x,y:e.y,isSilenced:!!i.isSilenced}),i.id==="electro_gun"){Number.isFinite(n.ammo)&&(n.ammo=Math.max(0,n.ammo-10*(1/60)),n.ammo<=0&&(e.weapons.splice(e.activeWeaponIndex,1),e.activeWeaponIndex=0)),e.fireCooldown=0,this.fireElectroGun(e,r,i.rangeMeters);return}if(Number.isFinite(n.ammo)&&(n.ammo-=1,n.ammo<=0&&(e.weapons.splice(e.activeWeaponIndex,1),e.activeWeaponIndex=0)),i.isThrowable){const o=8+t*12,a=Math.cos(r)*o+e.vx*.65,l=Math.sin(r)*o+e.vy*.65;this.projectiles.push({id:`prj_${this.nextEntitySeq++}`,ownerId:e.id,weaponId:i.id,x:e.x+Math.cos(r)*.6,y:e.y+Math.sin(r)*.6,z:.6,vx:a,vy:l,vz:4.2+t*3,ttl:i.id==="grenade"?2.2:3,damage:e.doubleDamageTimer>0?i.damage*2:i.damage,explosionRadius:i.explosionRadius,isThrowable:!0,fuseTimer:i.id==="grenade"?2.2:void 0})}else{const o=i.id==="rocket"?28:i.id==="flamethrower"?16:45;for(let a=0;a<i.pellets;a++){const l=i.pellets>1?(a-(i.pellets-1)/2)*.1:0,c=r+l;this.projectiles.push({id:`prj_${this.nextEntitySeq++}`,ownerId:e.id,weaponId:i.id,x:e.x+Math.cos(c)*.8,y:e.y+Math.sin(c)*.8,vx:Math.cos(c)*o,vy:Math.sin(c)*o,ttl:i.rangeMeters/o,damage:e.doubleDamageTimer>0?i.damage*2:i.damage,explosionRadius:i.explosionRadius})}}this.rules.config.copsEnabled&&!i.isSilenced&&this.addCrimeScore(e.id,15)}fireElectroGun(e,t,n){const i=.016666666666666666,r=Math.PI/4;let o=0;const a=4;for(const l of this.npcManager.pedestrians){if(!l.alive||o>=a)continue;const c=l.x-e.x,h=l.y-e.y;if(Math.hypot(c,h)>n)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(h,c)-t),Math.cos(Math.atan2(h,c)-t)))<=r&&(o++,l.isShockedThisTick=!0,l.shockProgress=(l.shockProgress??0)+i,l.vx*=.2,l.vy*=.2,this.activeLightningArcs.push({startX:e.x,startY:e.y,startZ:e.z+.6,endX:l.x,endY:l.y,endZ:.6}),l.shockProgress>=2&&(l.isCharred=!0,this.npcManager.damagePedestrian(l,l.hp+999,e.id)))}for(const l of this.players.values()){if(!l.alive||l.id===e.id||l.vehicleId!==null||o>=a)continue;const c=l.x-e.x,h=l.y-e.y;if(Math.hypot(c,h)>n)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(h,c)-t),Math.cos(Math.atan2(h,c)-t)))<=r&&(o++,l.isShockedThisTick=!0,l.shockProgress=(l.shockProgress??0)+i,l.vx*=.2,l.vy*=.2,this.activeLightningArcs.push({startX:e.x,startY:e.y,startZ:e.z+.6,endX:l.x,endY:l.y,endZ:l.z+.6}),l.shockProgress>=2&&(l.isCharred=!0,this.damagePlayer(l.id,999,e.id,ot.WEAPON)))}for(const l of this.vehicles.values()){if(l.exploded||o>=a)continue;const c=l.x-e.x,h=l.y-e.y;if(Math.hypot(c,h)>n)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(h,c)-t),Math.cos(Math.atan2(h,c)-t)))<=r&&(o++,l.hp=Math.max(1,l.hp-3*i),this.activeLightningArcs.push({startX:e.x,startY:e.y,startZ:e.z+.6,endX:l.x,endY:l.y,endZ:l.z+.5}))}}fireWaterCannon(e,t){this.recentWaterJets.push({x:e.x,y:e.y,angle:e.angle,rangeMeters:14});const r=Math.cos(e.angle),o=Math.sin(e.angle);for(const a of this.npcManager.pedestrians){if(!a.alive)continue;const l=a.x-e.x,c=a.y-e.y,h=Math.hypot(l,c);if(h>14||h<.5)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(c,l)-e.angle),Math.cos(Math.atan2(c,l)-e.angle)))<=.4&&(a.onFire=!1,a.fireTimer=0,a.x+=r*12*t,a.y+=o*12*t)}for(const a of this.vehicles.values()){if(a.exploded||a.id===e.id)continue;const l=a.x-e.x,c=a.y-e.y;if(Math.hypot(l,c)>14)continue;Math.abs(Math.atan2(Math.sin(Math.atan2(c,l)-e.angle),Math.cos(Math.atan2(c,l)-e.angle)))<=.4&&(a.onFire=!1,a.isBurning=!1,a.burnGraceTimer=0,a.hp<=a.maxHp*.2&&(a.hp=Math.ceil(a.maxHp*.25)))}for(let a=this.fireZones.length-1;a>=0;a--){const l=this.fireZones[a],c=l.x-e.x,h=l.y-e.y;Math.hypot(c,h)<=14&&Math.abs(Math.atan2(Math.sin(Math.atan2(h,c)-e.angle),Math.cos(Math.atan2(h,c)-e.angle)))<=.4&&this.fireZones.splice(a,1)}}updateProjectiles(e){for(let t=this.projectiles.length-1;t>=0;t--){const n=this.projectiles[t],i=n.x,r=n.y;if(n.x+=n.vx*e,n.y+=n.vy*e,n.ttl-=e,n.isThrowable){const c=(n.z??.5)+(n.vz??0)*e;let h=(n.vz??0)-16*e;if(c<=0){if(n.z=0,n.weaponId==="molotov"){this.detonateMolotov(n.x,n.y,n.ownerId),this.projectiles.splice(t,1);continue}n.vz=Math.abs(h)*.45,n.vx*=.72,n.vy*=.72}else n.z=c,n.vz=h;n.fuseTimer!==void 0&&(n.fuseTimer-=e)}let o=!1,a=!1;if(this.isPointBlocked(n.x,n.y,.15))n.weaponId==="grenade"?(this.isPointBlocked(n.x,r,.15)&&(n.vx=-n.vx*.65),this.isPointBlocked(i,n.y,.15)&&(n.vy=-n.vy*.65),n.x=i,n.y=r):(o=!0,a=!0,this.recentSparks.push({x:n.x,y:n.y,vx:-n.vx*.2,vy:-n.vy*.2,kind:"bullet_spark"}));else if(!n.isThrowable){for(const c of this.players.values())if(!(!c.alive||c.id===n.ownerId)&&Math.hypot(c.x-n.x,c.y-n.y)<1){if(n.weaponId==="flamethrower"&&(c.onFire=!0,c.fireTimer=5),n.explosionRadius===0){this.damagePlayer(c.id,n.damage,n.ownerId,ot.WEAPON);const h=Math.hypot(n.vx,n.vy)||1;this.recentBloodSparks.push({x:c.x,y:c.y,dirX:n.vx/h,dirY:n.vy/h,isFatal:!c.alive,isCharred:!!c.isCharred})}o=!0;break}if(!o){for(const c of this.npcManager.pedestrians)if(!(!c.alive||c.downed)&&Math.hypot(c.x-n.x,c.y-n.y)<.9){if(n.weaponId==="flamethrower"&&(c.onFire=!0,c.fireTimer=5),n.explosionRadius===0){this.npcManager.damagePedestrian(c,n.damage,n.ownerId);const h=Math.hypot(n.vx,n.vy)||1;this.recentBloodSparks.push({x:c.x,y:c.y,dirX:n.vx/h,dirY:n.vy/h,isFatal:!c.alive,isCharred:!!c.isCharred})}o=!0;break}}if(!o){for(const c of this.vehicles.values())if(!c.exploded&&c.driverId!==n.ownerId&&Math.hypot(c.x-n.x,c.y-n.y)<1.6){n.weaponId==="flamethrower"&&(c.onFire=!0),this.recentSparks.push({x:n.x,y:n.y,vx:-n.vx*.2,vy:-n.vy*.2,kind:"bullet_spark"}),this.applyVehicleQuadrantDamage(c,n.x,n.y),c.hp-=n.damage,n.ownerId&&(c.lastDamageBy=n.ownerId),o=!0;break}}}const l=n.fuseTimer!==void 0?n.fuseTimer<=0:n.ttl<=0;(o||l)&&(n.weaponId==="molotov"?this.detonateMolotov(n.x,n.y,n.ownerId):a&&n.weaponId==="rocket"?this.spawnFireZone(n.x,n.y,1.8,4,n.ownerId,!0):n.weaponId==="flamethrower"&&this.spawnFireZone(n.x,n.y,1.2,2.5,n.ownerId,!1),n.explosionRadius>0&&n.weaponId!=="molotov"&&this.triggerExplosionEvent(n.x,n.y,"EXPLODE_NORMAL",n.damage,n.ownerId,ot.WEAPON,0,n.explosionRadius),this.projectiles.splice(t,1))}}detonateMolotov(e,t,n){this.spawnFireZone(e,t,3.5,5,n,!1);for(const r of this.vehicles.values())r.exploded||Math.hypot(r.x-e,r.y-t)<=3.5&&(r.onFire=!0);for(const r of this.npcManager.pedestrians)r.alive&&Math.hypot(r.x-e,r.y-t)<=3.5&&(r.onFire=!0,r.fireTimer=5);for(const r of this.players.values())r.alive&&Math.hypot(r.x-e,r.y-t)<=3.5&&(r.onFire=!0,r.fireTimer=5)}spawnFireZone(e,t,n,i,r,o=!1){const a={id:`fire_${this.nextEntitySeq++}`,x:e,y:t,z:0,radius:n,ttl:i,maxTtl:i,ownerId:r,isWallFire:o};return this.fireZones.push(a),a}updateBurningEntities(e){const t=this.npcManager.pedestrians;for(const n of t)if(!(!n.alive||!n.onFire)){n.state="flee",n.hp-=12*e,n.fireTimer!==void 0&&(n.fireTimer-=e,n.fireTimer<=0&&(n.onFire=!1));for(const i of t)!i.alive||i.id===n.id||i.onFire||Math.hypot(i.x-n.x,i.y-n.y)<=1.1&&(i.onFire=!0,i.fireTimer=5,i.state="flee");n.hp<=0&&(n.isCharred=!0,n.onFire=!1,this.npcManager.damagePedestrian(n,n.hp+10,null))}for(const n of this.players.values())if(!(!n.alive||!n.onFire)){if(n.fireTimer!==void 0&&(n.fireTimer-=e,n.fireTimer<=0)){n.onFire=!1;continue}this.damagePlayer(n.id,12*e,n.lastDamageBy,ot.WEAPON),n.alive||(n.isCharred=!0,n.onFire=!1)}}updateFireZones(e){for(let t=this.fireZones.length-1;t>=0;t--){const n=this.fireZones[t];n.ttl-=e,n.ttl<=0&&this.fireZones.splice(t,1)}}triggerExplosionEvent(e,t,n,i,r,o=ot.WEAPON,a=0,l){const c=gr[n],h=l??c.radiusMeters,u={eventId:this.nextEntitySeq++,x:e,y:t,z:a,radius:h,explosionClass:n,attackerId:r};this.recentExplosions.push(u),this.npcManager.notifyDangerEvent(e,t,"explosion",r);const d=n==="EXPLODE_LARGE"?16:n==="EXPLODE_SMALL"?8:12;for(const p of this.players.values()){if(!p.alive)continue;const g=p.x-e,x=p.y-t,m=Math.hypot(g,x);if(m<=h){const f=1-m/(h+.5),S=i*f;this.damagePlayer(p.id,S,r,o);const M=m>.001?g/m:1,_=m>.001?x/m:0;p.vx+=M*d*f,p.vy+=_*d*f,p.vz=Math.max(p.vz,4+4.5*f)}}for(const p of this.npcManager.pedestrians){if(!p.alive)continue;const g=Math.hypot(p.x-e,p.y-t);if(g<=h){const x=i*(1-g/(h+.5));this.npcManager.damagePedestrian(p,x,r)}}for(const p of this.vehicles.values()){if(p.exploded)continue;const g=p.x-e,x=p.y-t,m=Math.hypot(g,x);if(m<=h){const f=1-m/(h+.5);p.hp-=i*f,r&&(p.lastDamageBy=r);const S=m>.001?g/m:1,M=m>.001?x/m:0,_=Math.max(.5,St[p.category].massRatio);p.vx+=S*d*f/_,p.vy+=M*d*f/_,p.vz=Math.max(p.vz,(3.2+4*f)/_),p.hp<=0&&p.chainExplosionTimer<=0&&(p.chainExplosionTimer=.12+this.nextEntitySeq++%23*.01)}}return u}triggerExplosion(e,t,n,i,r,o,a="EXPLODE_NORMAL"){this.triggerExplosionEvent(e,t,a,i,r,o,0,n)}updatePoliceAI(e){this.npcManager.updatePoliceAndMilitary(e)}summonGang(e){const t=this.players.get(e);if(!t||!t.alive)return;const i=4-this.guards.filter(r=>r.ownerId===e).length;for(let r=0;r<i;r++){const o=r/4*Math.PI*2;this.guards.push({id:`grd_${this.nextEntitySeq++}`,ownerId:e,x:t.x+Math.cos(o)*1.8,y:t.y+Math.sin(o)*1.8,hp:60,fireCooldown:0})}}updateGuards(e){for(let t=this.guards.length-1;t>=0;t--){const n=this.guards[t];if(n.hp<=0){this.guards.splice(t,1);continue}const i=this.players.get(n.ownerId);if(!i||!i.alive){this.guards.splice(t,1);continue}n.fireCooldown>0&&(n.fireCooldown=Math.max(0,n.fireCooldown-e));const r=i.x-n.x,o=i.y-n.y,a=Math.hypot(r,o);if(a>3.5&&(n.x+=r/a*5*e,n.y+=o/a*5*e),n.fireCooldown<=0){let l=null,c=18;for(const h of this.players.values()){if(h.id===n.ownerId||!h.alive)continue;const u=Math.hypot(h.x-n.x,h.y-n.y);u<c&&(c=u,l=h)}if(l){n.fireCooldown=.45;const h=Math.atan2(l.y-n.y,l.x-n.x);this.projectiles.push({id:`prj_${this.nextEntitySeq++}`,ownerId:n.ownerId,weaponId:"pistol",x:n.x+Math.cos(h)*.6,y:n.y+Math.sin(h)*.6,vx:Math.cos(h)*42,vy:Math.sin(h)*42,ttl:.6,damage:20,explosionRadius:0})}}}}updateHazards(e){for(let t=this.hazards.length-1;t>=0;t--){const n=this.hazards[t];if(n.ttl-=e,n.armTimer>0&&(n.armTimer=Math.max(0,n.armTimer-e)),n.ttl<=0){this.hazards.splice(t,1);continue}if(n.armTimer>0)continue;let i=!1;for(const r of this.vehicles.values())if(!r.exploded&&Math.hypot(r.x-n.x,r.y-n.y)<2){if(n.kind==="oil"){r.throttleActive&&(r.angle+=.45),i=!0;break}else if(n.kind==="mine"){this.triggerExplosion(n.x,n.y,5.5,110,n.ownerId,ot.WEAPON,"EXPLODE_SMALL"),i=!0;break}}i&&this.hazards.splice(t,1)}}updatePickups(e){for(const t of this.pickups){if(t.respawnTimer>0){t.respawnTimer=Math.max(0,t.respawnTimer-e);continue}for(const n of this.players.values())if(n.alive&&Math.hypot(n.x-t.x,n.y-t.y)<1.8){if(t.kind==="health")n.hp=Pt.maxHp,t.respawnTimer=25,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Health"});else if(t.kind==="armor")n.armor=Pt.maxArmor,t.respawnTimer=25,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Armor"});else if(t.kind==="bribe")this.clearWantedLevel(n.id),t.respawnTimer=45,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Police Bribe"});else if(t.kind==="powerup")t.powerupType==="invuln"&&(n.invulnTimer=15,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Invulnerability"})),t.powerupType==="invis"&&(n.invisTimer=20,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Invisibility"})),t.powerupType==="electro"&&(n.electroTimer=15,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"ElectroFingers"})),t.powerupType==="double_damage"&&(n.doubleDamageTimer=15,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Double Damage"})),t.powerupType==="fast_reload"&&(n.fastReloadTimer=15,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Fast Reload"})),t.powerupType==="gang"&&(this.summonGang(n.id),this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:"Gang Support"})),t.respawnTimer=45;else if(t.kind==="vehicle_weapon"&&t.vehicleWeapon&&n.vehicleId){const i=this.vehicles.get(n.vehicleId);i&&(i.vehicleWeapon=t.vehicleWeapon,i.vehicleWeaponAmmo=t.vehicleWeapon==="machine_gun"?50:10,t.respawnTimer=25,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:t.vehicleWeapon==="machine_gun"?"Vehicle Machine Guns":t.vehicleWeapon}))}else t.kind==="weapon"&&t.weaponId&&(this.giveWeapon(n,t.weaponId),t.respawnTimer=25,this.recentHudNotices.push({playerId:n.id,kind:"pickup",text:Ii[t.weaponId].name}));t.respawnTimer>0&&this.recentPickups.push({playerId:n.id,x:n.x,y:n.y});break}}}giveWeapon(e,t){const n=Ii[t],i=e.weapons.find(r=>r.id===t);i?i.ammo=Math.min(n.maxAmmo,i.ammo+n.pickupAmmo):(e.weapons.push({id:t,ammo:n.pickupAmmo}),e.activeWeaponIndex=e.weapons.length-1)}updateTrain(e){if(!this.train.active||this.map.trainLoopWaypoints.length<2)return;const t=St.train.maxSpeed;this.train.speed===void 0&&(this.train.speed=t),this.train.stationPhase||(this.train.stationPhase="cruise"),this.train.stationTimer===void 0&&(this.train.stationTimer=0);const n=c=>this.train.x>=c.x&&this.train.x<=c.x+c.w&&this.train.y>=c.y&&this.train.y<=c.y+c.h;for(const c of this.map.trainStations)n(c.stop)&&this.train.stationPhase==="entry"?(this.train.stationPhase="platform",this.train.stationTimer=2,this.train.speed=0,this.train.currentStationId=c.id):n(c.entry)&&this.train.stationPhase==="cruise"?(this.train.stationPhase="entry",this.train.currentStationId=c.id):n(c.exit)&&(this.train.stationPhase==="exit"||this.train.stationPhase==="entry")&&(this.train.stationPhase="cruise",this.train.currentStationId=null);if(this.train.stationPhase==="platform"){this.train.stationTimer-=e,this.train.speed=0,this.train.stationTimer<=0&&(this.train.stationPhase="exit");return}this.train.stationPhase==="entry"?this.train.speed=Math.max(4,this.train.speed-14*e):this.train.speed=Math.min(t,this.train.speed+12*e);const i=this.map.trainLoopWaypoints[this.train.waypointIndex],r=i.x-this.train.x,o=i.y-this.train.y,a=Math.hypot(r,o),l=this.train.speed;a<l*e?(this.train.x=i.x,this.train.y=i.y,this.train.waypointIndex=(this.train.waypointIndex+1)%this.map.trainLoopWaypoints.length):(this.train.angle=Math.atan2(o,r),this.train.x+=r/a*l*e,this.train.y+=o/a*l*e)}damagePlayer(e,t,n,i=ot.WEAPON){const r=this.players.get(e);if(!r||!r.alive||r.invulnTimer>0)return;r.lastDamageBy=n;let o=t;if(r.armor>0){const a=Math.min(r.armor,o);r.armor-=a,o-=a}r.hp=Math.max(0,r.hp-o),r.hp<=0&&this.killPlayer(r,n,i)}killPlayer(e,t,n){if(e.alive=!1,e.respawnTimer=Pt.respawnWaitSec,e.pendingExit=!1,e.throwChargeSec=0,e.vehicleId){const i=this.vehicles.get(e.vehicleId);i&&(i.driverId=null),e.vehicleId=null}if(this.clearWantedLevel(e.id),this.rules.recordKill(t,e.id,n),t&&t!==e.id&&n!==ot.SUICIDE_OR_COP){const i=n===ot.VEHICLE_RAM?1e3:n===ot.CAR_BOMB?3e3:2e3,r=n===ot.VEHICLE_RAM?"kill_ram":n===ot.CAR_BOMB?"kill_bomb":"kill_weapon";this.recentScorePopups.push({x:e.x,y:e.y,z:e.z+1,amount:i,category:r}),this.players.get(t)&&this.recentHudNotices.push({playerId:t,kind:"kill",text:`You wasted ${e.name}`}),this.rules.config.copsEnabled&&this.addCrimeScore(t,50)}else this.recentHudNotices.push({playerId:e.id,kind:"kill",text:`${e.name} committed suicide`})}respawnPlayer(e){const t=this.map.spawnPoints[Math.floor(this.elapsedSec*10+e.deaths)%this.map.spawnPoints.length];e.x=t.x,e.y=t.y,e.z=0,e.vz=0,e.vx=0,e.vy=0,e.stunTimer=0,e.stunCooldown=0,e.hp=Pt.maxHp,e.armor=0,e.alive=!0,e.invulnTimer=Pt.respawnInvulnSec,e.invisTimer=0,e.electroTimer=0,e.electroCooldown=0,e.doubleDamageTimer=0,e.fastReloadTimer=0,e.weapons=[{id:"fist",ammo:1/0}],e.activeWeaponIndex=0,e.botTargetId=null,e.botTargetTimer=0}addCrimeScore(e,t){const n=this.players.get(e);if(!n||!this.rules.config.copsEnabled)return;n.crimeScore+=t,n.wantedCooldownTimer=0;let i=0;for(const r of dr)r.level<=this.rules.config.maxWantedLevel&&n.crimeScore>=r.crimeScoreThreshold&&(i=r.level);i>n.wantedLevel&&this.recentWantedIncreases.push(e),n.wantedLevel=i}clearWantedLevel(e){const t=this.players.get(e);t&&(t.wantedLevel=0,t.crimeScore=0,t.wantedCooldownTimer=0)}forceExitVehicle(e){const t=this.players.get(e);return!t||!t.alive||!t.vehicleId?!1:(this.exitVehicle(t),!0)}bustPlayer(e){const t=this.players.get(e);!t||!t.alive||(t.vehicleId&&this.exitVehicle(t),t.alive=!1,t.respawnTimer=Pt.respawnWaitSec,t.pendingExit=!1,t.throwChargeSec=0,t.vx=0,t.vy=0,this.clearWantedLevel(e),this.recentHudNotices.push({playerId:t.id,kind:"busted",text:"BUSTED!"}))}findNearestAvailableVehicle(e,t,n){let i=null,r=n;for(const o of this.vehicles.values()){if(o.exploded||o.category==="train"||o.driverId!==null)continue;const a=Math.hypot(o.x-e,o.y-t);a<r&&(r=a,i=o)}return i}driveBotTowards(e,t,n,i=!1){const r=e.vehicleId?this.vehicles.get(e.vehicleId):null,o=r?r.angle:e.angle,a=Math.atan2(n-e.y,t-e.x),l=Math.atan2(Math.sin(a-o),Math.cos(a-o)),c=Math.max(-1,Math.min(1,l*2)),h=i&&!e.lastEnterExitPressed?De.ENTER_EXIT:0;return{seq:0,moveX:c,moveY:i?0:-1,aimAngle:a,actions:h}}computeBotInput(e,t=1/60){const n=e.weapons.findIndex(m=>m.id!=="fist"&&m.ammo>0),i=n>=0;i&&e.weapons[e.activeWeaponIndex]?.id==="fist"&&(e.activeWeaponIndex=n);const r=[];for(const m of this.players.values())m.id===e.id||!m.alive||r.push({player:m,dist:Math.hypot(m.x-e.x,m.y-e.y)});if(r.sort((m,f)=>m.dist-f.dist),!i){const m=r[0],f=e.vehicleId?24:12;if(m&&m.dist<=f){const _=e.x+(e.x-m.player.x),R=e.y+(e.y-m.player.y);if(e.vehicleId)return this.driveBotTowards(e,_,R,!1);const b=this.findNearestAvailableVehicle(e.x,e.y,8);if(b){const C=Math.hypot(b.x-e.x,b.y-e.y),v=Math.atan2(b.y-e.y,b.x-e.x),y=C<=3&&!e.lastEnterExitPressed?De.ENTER_EXIT:0;return{seq:0,moveX:Math.cos(v),moveY:Math.sin(v),aimAngle:v,actions:De.SPRINT|y}}const T=Math.atan2(e.y-m.player.y,e.x-m.player.x);return{seq:0,moveX:Math.cos(T),moveY:Math.sin(T),aimAngle:T,actions:De.SPRINT}}if(e.vehicleId)return this.driveBotTowards(e,e.x,e.y,!0);let S=null,M=1/0;for(const _ of this.pickups){if(_.kind!=="weapon"||_.respawnTimer>0)continue;const R=Math.hypot(_.x-e.x,_.y-e.y);R<M&&(M=R,S=_)}if(S){const _=S.x-e.x,R=S.y-e.y,b=Math.hypot(_,R)||1;return{seq:0,moveX:_/b,moveY:R/b,aimAngle:Math.atan2(R,_),actions:De.SPRINT}}return{seq:0,moveX:0,moveY:0,aimAngle:e.angle,actions:0}}if(r.length===0)return{seq:0,moveX:0,moveY:0,aimAngle:e.angle,actions:0};e.botTargetTimer=Math.max(0,(e.botTargetTimer??0)-t);const o=e.botTargetId?this.players.get(e.botTargetId):void 0;if(!o||!o.alive||e.botTargetTimer<=0){const m=r.slice(0,Math.min(2,r.length)),f=m[Math.floor(Math.random()*m.length)].player;e.botTargetId=f.id,e.botTargetTimer=4}const a=this.players.get(e.botTargetId),l=a.x-e.x,c=a.y-e.y,h=Math.hypot(l,c),u=Math.atan2(c,l);if(e.vehicleId){const m=h<=14;return this.driveBotTowards(e,a.x,a.y,m)}if(h>26){const m=this.findNearestAvailableVehicle(e.x,e.y,Math.min(24,h*.7));if(m){const f=Math.hypot(m.x-e.x,m.y-e.y),S=Math.atan2(m.y-e.y,m.x-e.x),M=f<=3&&!e.lastEnterExitPressed?De.ENTER_EXIT:0;return{seq:0,moveX:Math.cos(S),moveY:Math.sin(S),aimAngle:S,actions:De.SPRINT|M}}}const d=e.weapons[e.activeWeaponIndex]??e.weapons[0],p=Ii[d.id]?.rangeMeters??18,x=h<=Math.min(22,p)?De.FIRE:De.SPRINT;return{seq:0,moveX:h>4?l/h:0,moveY:h>4?c/h:0,aimAngle:u,actions:x}}getTileAtWorld(e,t){const n=Math.floor(e/this.map.tileSize),i=Math.floor(t/this.map.tileSize);return n<0||i<0||n>=this.map.width||i>=this.map.height?Je.BUILDING:this.map.tiles[i*this.map.width+n]}isPointBlocked(e,t,n){const i=[[e-n,t-n],[e+n,t-n],[e-n,t+n],[e+n,t+n]];for(const[r,o]of i)if(this.getTileAtWorld(r,o)===Je.BUILDING)return!0;return!1}}class j0{constructor(e){this.input=e,this.root=document.createElement("div"),this.root.className="touch-overlay";const t=document.createElement("div");t.className="touch-left-zone",this.stickBase=document.createElement("div"),this.stickBase.className="touch-stick-base",this.stickKnob=document.createElement("div"),this.stickKnob.className="touch-stick-knob",this.stickBase.appendChild(this.stickKnob),t.appendChild(this.stickBase);const n=document.createElement("div");n.className="touch-right-zone",this.fireBtn=this.makeHoldBtn("🔫 攻撃","touch-btn touch-btn-fire",De.FIRE),this.enterBtn=this.makeTapBtn("🚗 乗降","touch-btn touch-btn-enter",De.ENTER_EXIT),this.weaponBtn=document.createElement("button"),this.weaponBtn.type="button",this.weaponBtn.className="touch-btn touch-btn-small",this.weaponBtn.textContent="🔄 武器",this.weaponBtn.addEventListener("pointerdown",i=>{i.preventDefault(),this.input.triggerOneShotAction(this.inVehicle?De.RADIO:De.NEXT_WEAPON)}),this.jumpBtn=this.makeHoldBtn("🦘 跳躍","touch-btn touch-btn-small",De.JUMP_HANDBRAKE),this.accelBtn=this.makePedalBtn("🔼 アクセル",-1,"accel"),this.brakeBtn=this.makePedalBtn("🔽 ブレーキ",1,"brake"),this.accelBtn.style.display="none",this.brakeBtn.style.display="none",n.append(this.enterBtn,this.weaponBtn,this.jumpBtn,this.fireBtn,this.brakeBtn,this.accelBtn),this.root.append(t,n),this.bindStickEvents(t)}root;stickBase;stickKnob;fireBtn;enterBtn;weaponBtn;jumpBtn;accelBtn;brakeBtn;stickPointerId=null;stickCenterX=0;stickCenterY=0;maxRadius=52;inVehicle=!1;controlMode="single_stick";makePedalBtn(e,t,n){const i=document.createElement("button");i.type="button",i.className="touch-btn touch-btn-small",i.dataset.pedal=n,i.textContent=e,i.addEventListener("pointerdown",o=>{o.preventDefault(),this.input.setTouchPedal(t)});const r=()=>this.input.setTouchPedal(0);return i.addEventListener("pointerup",r),i.addEventListener("pointercancel",r),i.addEventListener("pointerleave",r),i}setControlMode(e){this.controlMode=e,this.refreshLayout()}makeHoldBtn(e,t,n){const i=document.createElement("button");i.type="button",i.className=t,i.textContent=e,i.addEventListener("pointerdown",o=>{o.preventDefault(),this.input.setTouchAction(n,!0)});const r=()=>this.input.setTouchAction(n,!1);return i.addEventListener("pointerup",r),i.addEventListener("pointercancel",r),i.addEventListener("pointerleave",r),i}makeTapBtn(e,t,n){const i=document.createElement("button");return i.type="button",i.className=t,i.textContent=e,i.addEventListener("pointerdown",r=>{r.preventDefault(),this.input.triggerOneShotAction(n)}),i}bindStickEvents(e){e.addEventListener("pointerdown",n=>{if(this.stickPointerId!==null)return;n.preventDefault(),this.stickPointerId=n.pointerId,e.setPointerCapture(n.pointerId);const i=this.stickBase.getBoundingClientRect();this.stickCenterX=i.left+i.width/2,this.stickCenterY=i.top+i.height/2,this.updateStick(n.clientX,n.clientY)}),e.addEventListener("pointermove",n=>{n.pointerId===this.stickPointerId&&this.updateStick(n.clientX,n.clientY)});const t=n=>{n.pointerId===this.stickPointerId&&(this.stickPointerId=null,this.stickKnob.style.transform="translate(0px, 0px)",this.input.setTouchStick(0,0))};e.addEventListener("pointerup",t),e.addEventListener("pointercancel",t)}updateStick(e,t){const n=e-this.stickCenterX,i=t-this.stickCenterY,r=Math.hypot(n,i),o=Math.min(this.maxRadius,r),a=Math.atan2(i,n),l=Math.cos(a)*o,c=Math.sin(a)*o;this.stickKnob.style.transform=`translate(${l}px, ${c}px)`,this.input.setTouchStick(l/this.maxRadius,c/this.maxRadius)}setInVehicle(e){this.inVehicle=e,this.refreshLayout()}refreshLayout(){const e=this.inVehicle,t=e&&this.controlMode==="two_pedal";this.enterBtn.textContent=e?"🚶 降車":"🚗 乗車",this.fireBtn.textContent=e?"🚨 特殊/撃":"🔫 攻撃",this.weaponBtn.textContent=e?"📻 ラジオ":"🔄 武器",this.weaponBtn.style.display="flex",this.jumpBtn.textContent=e?"🛑 ブレーキ":"🦘 跳躍",this.accelBtn.style.display=t?"flex":"none",this.brakeBtn.style.display=t?"flex":"none"}}function Z0(s,e,t=72){const n=gr[s].shakeAmplitude,i=Math.max(0,1-e/Math.max(.001,t));return n*i*i}class J0{camera;currentX=0;currentY=0;currentHeight=32;shakeAmplitude=0;shakeTimer=0;shakeDuration=.35;shakePhase=0;constructor(e){this.camera=new Wt(48,e,1,400),this.camera.up.set(0,0,-1)}resize(e,t){this.camera.aspect=Math.max(.5,e/Math.max(1,t)),this.camera.updateProjectionMatrix()}snapTo(e,t){this.currentX=e,this.currentY=t}triggerExplosionShake(e,t,n,i=72){const r=Math.hypot(e-this.currentX,t-this.currentY),o=Z0(n,r,i);if(o<=.001)return;const a=gr[n].shakeDurationSec;o>=this.shakeAmplitude*(this.shakeTimer/Math.max(.001,this.shakeDuration))&&(this.shakeAmplitude=o,this.shakeDuration=a,this.shakeTimer=a)}update(e,t,n,i,r,o,a=0,l=0,c=!1){const h=Math.hypot(n,i),u=c?0:r?.45:.15,d=e+n*u+(c?0:a),p=t+i*u+(c?0:l),m=c?14:Math.min(64,(c?14:r?36:26)+h*.9),f=1-Math.exp(-8*o);this.currentX+=(d-this.currentX)*f,this.currentY+=(p-this.currentY)*f,this.currentHeight+=(m-this.currentHeight)*(1-Math.exp(-4*o));let S=0,M=0;if(this.shakeTimer>0){this.shakeTimer=Math.max(0,this.shakeTimer-o),this.shakePhase+=o*55;const _=this.shakeTimer/Math.max(.001,this.shakeDuration),R=this.shakeAmplitude*_;S=Math.sin(this.shakePhase*1.7)*R,M=Math.cos(this.shakePhase*2.3)*R}this.camera.position.set(this.currentX+S,this.currentHeight,this.currentY+1.5+M),this.camera.lookAt(this.currentX+S*.5,0,this.currentY+M*.5)}}const He={TERRAIN:{yOffset:0,renderOrder:1},DECAL:{yOffset:.04,renderOrder:2},SHADOW:{yOffset:.08,renderOrder:3},VEHICLE:{yOffset:.12,renderOrder:4},PED:{yOffset:.16,renderOrder:5},XRAY:{renderOrder:7},VFX:{yOffset:.25,renderOrder:8}},Q0={noon:{mode:"noon",skyHex:988970,ambientHex:16777215,ambientIntensity:.8,sunHex:16776171,sunIntensity:.85,shadowTintRgb:[.68,.74,.88],enableHeadlights:!1},dusk:{mode:"dusk",skyHex:1973038,ambientHex:12891645,ambientIntensity:.45,sunHex:16486972,sunIntensity:.65,shadowTintRgb:[.46,.48,.68],enableHeadlights:!0},night:{mode:"night",skyHex:329745,ambientHex:6583435,ambientIntensity:.25,sunHex:3718648,sunIntensity:.3,shadowTintRgb:[.35,.4,.6],enableHeadlights:!0}};function $o(s){return Q0[s]}function ex(s,e={x:1,y:1}){const t=new Uint8Array(s.width*s.height),n=Math.hypot(e.x,e.y)||1,i=-e.x/n,r=-e.y/n;for(let o=0;o<s.height;o++)for(let a=0;a<s.width;a++){const l=o*s.width+a;if(s.tiles[l]===Je.BUILDING){t[l]=0;continue}let c=0;for(let h=1;h<=4;h++){const u=Math.round(a+i*h),d=Math.round(o+r*h);if(u<0||d<0||u>=s.width||d>=s.height)break;const p=d*s.width+u;s.tiles[p]===Je.BUILDING&&s.heights[p]>=h*1.5&&(c=Math.max(c,h===1?3:h===2?2:1))}t[l]=c}return t}function Ea(s,e,t,n=0,i={x:.707,y:.707}){const l=.28+.55*Math.max(0,t-n);return{x:s+i.x*l,y:e+i.y*l,groundY:n+He.SHADOW.yOffset}}function tx(s,e,t,n,i){const r=Math.hypot(n-e,i-t);if(r<.1)return!1;const o=s.tileSize*.4,a=Math.ceil(r/o);for(let l=1;l<a;l++){const c=l/a,h=e+(n-e)*c,u=t+(i-t)*c,d=Math.floor(h/s.tileSize),p=Math.floor(u/s.tileSize);if(d<0||p<0||d>=s.width||p>=s.height||s.tiles[p*s.width+d]===Je.BUILDING)return!0}return!1}function ba(s,e=32){const t=document.createElement("canvas");t.width=e,t.height=e;const n=t.getContext("2d");s(n,e);const i=new ys(t);return i.magFilter=ct,i.minFilter=ct,i.wrapS=zi,i.wrapT=zi,i}class nx{group=new dt;bldgUniforms={uPlayerScreenPos:{value:new Le(.5,.5)},uPlayerDepth:{value:1},uCutoutRadiusPx:{value:64},uResolution:{value:new Le(1280,720)},uOccludedFactor:{value:0}};constructor(e,t="noon"){const n=e.tileSize,i=e.width*n,r=e.height*n,o=$o(t),a=ex(e,{x:1,y:1}),l=ba((v,y)=>{v.fillStyle="#3b4252",v.fillRect(0,0,y,y),v.fillStyle="#434c5e",v.fillRect(0,0,y/2,y/2),v.fillRect(y/2,y/2,y/2,y/2)});l.repeat.set(e.width,e.height);const c=new Xt({map:l}),h=new Ve(new tn(i,r),c);h.rotation.x=-Math.PI/2,h.position.set(i/2,He.TERRAIN.yOffset,r/2),h.renderOrder=He.TERRAIN.renderOrder,this.group.add(h);const u=[],d=[],p=[],g=[],x=[],m=[],f=[];for(let v=0;v<e.tiles.length;v++)switch(e.tiles[v]){case Je.ROAD:u.push(v);break;case Je.PARK:d.push(v);break;case Je.WATER:p.push(v);break;case Je.RAIL:g.push(v);break;case Je.PAINT_SHOP:x.push(v);break;case Je.CRUSHER:m.push(v);break;case Je.BUILDING:f.push(v);break}const S=new ft,M=new Be,_=(v,y,A)=>{A.setHex(v);const I=a[y];if(I>0){const D=I===1?.84:I===2?.68:.54,[U,G,H]=o.shadowTintRgb;A.r*=D*(.5+.5*U),A.g*=D*(.5+.5*G),A.b*=D*(.5+.5*H)}};if(u.length>0){const v=ba((I,D)=>{I.fillStyle="#e2e8f0",I.fillRect(0,0,D,D),I.fillStyle="#cbd5e1",I.fillRect(2,2,4,4),I.fillRect(18,18,4,4)}),y=new tn(n,n),A=new Fn(y,new Xt({map:v}),u.length);A.renderOrder=He.TERRAIN.renderOrder,u.forEach((I,D)=>{const U=I%e.width,G=Math.floor(I/e.width);S.position.set((U+.5)*n,.01,(G+.5)*n),S.rotation.set(-Math.PI/2,0,0),S.scale.set(1,1,1),S.updateMatrix(),A.setMatrixAt(D,S.matrix),_(2238776,I,M),A.setColorAt(D,M)}),A.instanceMatrix.needsUpdate=!0,A.instanceColor&&(A.instanceColor.needsUpdate=!0),this.group.add(A)}const R=(v,y,A)=>{if(v.length===0)return;const I=new Fn(new tn(n,n),new Xt({color:16777215}),v.length);I.renderOrder=He.TERRAIN.renderOrder,v.forEach((D,U)=>{const G=D%e.width,H=Math.floor(D/e.width);S.position.set((G+.5)*n,A,(H+.5)*n),S.rotation.set(-Math.PI/2,0,0),S.scale.set(1,1,1),S.updateMatrix(),I.setMatrixAt(U,S.matrix),_(y,D,M),I.setColorAt(U,M)}),I.instanceMatrix.needsUpdate=!0,I.instanceColor&&(I.instanceColor.needsUpdate=!0),this.group.add(I)};if(R(d,2976335,.015),R(p,165063,.012),R(g,7434618,.02),R(x,16096779,.02),R(m,9647082,.02),f.length>0){const v=ba((D,U)=>{D.fillStyle="#334155",D.fillRect(0,0,U,U),D.fillStyle=t==="noon"?"#94a3b8":"#fef08a";for(let G=4;G<U;G+=8)for(let H=4;H<U;H+=8)D.fillRect(H,G,4,4)}),y=new Ut(n*.96,1,n*.96),A=new Xt({map:v});A.onBeforeCompile=D=>{Object.assign(D.uniforms,this.bldgUniforms),D.fragmentShader=`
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
          `+D.fragmentShader.replace("#include <dithering_fragment>",`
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
            `)};const I=new Fn(y,A,f.length);I.renderOrder=He.TERRAIN.renderOrder,f.forEach((D,U)=>{const G=D%e.width,H=Math.floor(D/e.width),Y=Math.max(1,e.heights[D])*n*.85;S.position.set((G+.5)*n,Y/2,(H+.5)*n),S.rotation.set(0,0,0),S.scale.set(1,Y,1),S.updateMatrix(),I.setMatrixAt(U,S.matrix);const B=.65+(G*7+H*13)%5*.08;M.setRGB(B,B,B+.08),I.setColorAt(U,M)}),I.instanceMatrix.needsUpdate=!0,I.instanceColor&&(I.instanceColor.needsUpdate=!0),this.group.add(I)}const b=[];for(let v=6;v<e.height-6;v+=14)for(let y=6;y<e.width-6;y+=14)e.tiles[v*e.width+y]===Je.SIDEWALK&&(b.push({x:(y+.25)*n,y:(v+.25)*n,kind:"lamp"}),(y+v)%28===12&&b.push({x:(y+.8)*n,y:(v+.25)*n,kind:"vending"}));const T=b.filter(v=>v.kind==="lamp");if(T.length>0){const v=new Fn(new ii(.1,.12,3.2,6),new Xt({color:6583435}),T.length),y=new Fn(new Ut(.45,.2,.45),new xt({color:t==="noon"?13358561:16707722}),T.length);T.forEach((A,I)=>{S.position.set(A.x,1.6,A.y),S.rotation.set(0,0,0),S.scale.set(1,1,1),S.updateMatrix(),v.setMatrixAt(I,S.matrix),S.position.set(A.x,3.25,A.y),S.updateMatrix(),y.setMatrixAt(I,S.matrix)}),this.group.add(v,y)}const C=b.filter(v=>v.kind==="vending");if(C.length>0){const v=new Fn(new Ut(.85,1.6,.6),new xt({color:959977}),C.length);C.forEach((y,A)=>{S.position.set(y.x,.8,y.y),S.rotation.set(0,0,0),S.scale.set(1,1,1),S.updateMatrix(),v.setMatrixAt(A,S.matrix)}),this.group.add(v)}}updateSeeThrough(e,t,n,i,r,o,a){this.bldgUniforms.uPlayerScreenPos.value.set(e,t),this.bldgUniforms.uPlayerDepth.value=n,this.bldgUniforms.uResolution.value.set(i,r);const l=o?1:0,c=this.bldgUniforms.uOccludedFactor.value;this.bldgUniforms.uOccludedFactor.value+=(l-c)*Math.min(1,a*12)}}const Ta={small:{sx:.75,sy:.72},medium:{sx:1,sy:1},big:{sx:1.3,sy:1.35},huge:{sx:1.65,sy:1.75}};class ix{constructor(e=2048){this.maxDecals=e;const t=new tn(1.15,.32),n=new xt({color:16777215,transparent:!0,opacity:.85,depthTest:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1});this.mesh=new Fn(t,n,e),this.mesh.renderOrder=He.DECAL.renderOrder,this.mesh.instanceMatrix.setUsage(hs),this.dummy.scale.set(0,0,0),this.dummy.updateMatrix();for(let i=0;i<e;i++)this.mesh.setMatrixAt(i,this.dummy.matrix),this.mesh.setColorAt(i,this.color.setHex(329482))}mesh;totalAdded=0;cursor=0;dummy=new ft;color=new Be;addSkidMark(e,t,n,i="medium"){const r=Ta[i];this.putDecal(e,t,n,r.sx,r.sy,329482)}addMudSkidMark(e,t,n,i="medium"){const r=Ta[i];this.putDecal(e,t,n,r.sx*1.05,r.sy*1.1,7877903)}addWhiteSkidMark(e,t,n,i="medium"){const r=Ta[i];this.putDecal(e,t,n,r.sx*.9,r.sy*.9,14870768)}addScorchMark(e,t,n){this.putDecal(e,t,0,n*1.4,n*4.5,1579035)}addBloodPool(e,t){this.putDecal(e,t,this.totalAdded*.7%Math.PI,.9,2.8,10033947)}putDecal(e,t,n,i,r,o){const a=this.cursor;this.cursor=(this.cursor+1)%this.maxDecals,this.totalAdded+=1,this.dummy.position.set(e,He.DECAL.yOffset,t),this.dummy.rotation.set(-Math.PI/2,0,-n),this.dummy.scale.set(i,r,1),this.dummy.updateMatrix(),this.mesh.setMatrixAt(a,this.dummy.matrix),this.mesh.setColorAt(a,this.color.setHex(o)),this.mesh.instanceMatrix.needsUpdate=!0,this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0)}}const sx={GREY:{rgb:[.015,.02,.03],lifetime:32},BROWN:{rgb:[.47,.25,.08],lifetime:28},RED:{rgb:[.75,.08,.08],lifetime:45},WHITE:{rgb:[.88,.91,.95],lifetime:6},OIL_BLACK:{rgb:[.01,.01,.02],lifetime:35}},os={1:{color:"BROWN",maxDist:10},2:{color:"RED",maxDist:16},3:{color:"WHITE",maxDist:12}},rx=`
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
`,ax=`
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
`;function ox(){const t=new Uint8Array(1024);for(let i=0;i<8;i++)for(let r=0;r<32;r++){const o=Math.floor(r/8),a=r%8;let l=248;(a===0||a===7)&&(l=150),o===1&&(a===3||a===4)&&(l=95),o===2&&i%2===0&&(l=115),o===3&&(a+i)%3===0&&(l=175);const c=(i*32+r)*4;t[c+0]=255,t[c+1]=255,t[c+2]=255,t[c+3]=l}const n=new kh(t,32,8,$t);return n.magFilter=ct,n.minFilter=ct,n.wrapS=On,n.wrapT=zi,n.needsUpdate=!0,n}function lx(s,e,t,n,i){const r=Math.cos(t),o=Math.sin(t),a=n*.32,l=-n*.34,c=i*.36,h=(u,d)=>({x:s+r*u-o*d,y:e+o*u+r*d});return[h(a,-c),h(a,c),h(l,-c),h(l,c)]}function cx(s,e,t,n){const o=Math.abs(s),a=o<=2.2?0:Math.min(1,(o-2.2)/(12-2.2)),l=e?.8:0,c=t?.75:0,h=Math.max(0,Math.min(1,n));return Math.max(a,l,c,h)}function hx(s){return s==="truck"||s==="firetruck"||s==="swat"?{halfWidth:.24,uStart:.25,uEnd:.5}:s==="train"?{halfWidth:.28,uStart:.5,uEnd:.75}:s==="compact"?{halfWidth:.13,uStart:0,uEnd:.25}:{halfWidth:.17,uStart:0,uEnd:.25}}class ux{maxSegments;writeIndex=0;totalSegmentsPushed=0;positions;uvs;colors;timings;geometry;mesh;isDirty=!1;wheelStates=new Map;constructor(e=4096,t=!0){this.maxSegments=e;const n=e*4;this.positions=new Float32Array(n*3),this.uvs=new Float32Array(n*2),this.colors=new Float32Array(n*4),this.timings=new Float32Array(n*2);const i=n<=65535?new Uint16Array(e*6):new Uint32Array(e*6);for(let o=0;o<e;o++){const a=o*4,l=o*6;i[l+0]=a+0,i[l+1]=a+1,i[l+2]=a+2,i[l+3]=a+2,i[l+4]=a+1,i[l+5]=a+3}this.geometry=new At,this.geometry.setAttribute("position",new mt(this.positions,3)),this.geometry.setAttribute("uv",new mt(this.uvs,2)),this.geometry.setAttribute("aColor",new mt(this.colors,4)),this.geometry.setAttribute("aTiming",new mt(this.timings,2)),this.geometry.setIndex(new mt(i,1));const r=new En({uniforms:{uSkidAtlas:{value:ox()},uTime:{value:0},uUsePixelDither:{value:t?1:0}},vertexShader:rx,fragmentShader:ax,transparent:!0,depthTest:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:Nt});this.mesh=new Ve(this.geometry,r),this.mesh.frustumCulled=!1,this.mesh.renderOrder=He.DECAL.renderOrder}writeVertex(e,t,n,i,r,o,a,l,c,h){const u=e*3;this.positions[u+0]=t.x,this.positions[u+1]=t.y,this.positions[u+2]=t.z;const d=e*2;this.uvs[d+0]=n,this.uvs[d+1]=i;const p=e*4;this.colors[p+0]=r,this.colors[p+1]=o,this.colors[p+2]=a,this.colors[p+3]=l,this.timings[d+0]=c,this.timings[d+1]=h}pushSegment(e,t,n,i,r,o,a,l,c,h,u,d,p,g,x){const f=this.writeIndex*4;this.writeVertex(f+0,e,r,a,c,h,u,d,g,x),this.writeVertex(f+1,t,o,a,c,h,u,d,g,x),this.writeVertex(f+2,n,r,l,c,h,u,p,g,x),this.writeVertex(f+3,i,o,l,c,h,u,p,g,x),this.isDirty=!0,this.writeIndex=(this.writeIndex+1)%this.maxSegments,this.totalSegmentsPushed+=1}createEmptyWheelState(){return{isEmitting:!1,lastPos:{x:0,y:0,z:0},lastRight:{x:0,y:0},lastLeftEdge:{x:0,y:0,z:0},lastRightEdge:{x:0,y:0,z:0},lastAlpha:0,cumDist:0,coatType:null,coatRemainingDist:0,coatMaxDist:1}}updateVehicleTrails(e,t,n){let i=this.wheelStates.get(e.id);if(i||(i=[this.createEmptyWheelState(),this.createEmptyWheelState(),this.createEmptyWheelState(),this.createEmptyWheelState()],this.wheelStates.set(e.id,i)),e.exploded||e.z>.05){for(const S of i)S.isEmitting=!1;return}const r=St[e.category],o=lx(e.x,e.y,e.angle,r.lengthMeters,r.widthMeters),{halfWidth:a,uStart:l,uEnd:c}=hx(e.category),h=Math.cos(e.angle),d=-Math.sin(e.angle),p=h,g=e.vx*d+e.vy*p,x=Math.hypot(e.vx,e.vy),m=e.handbraking&&x>4||e.braking&&x>6,f=e.throttleActive&&x<6&&r.skidThreshold<.7;for(let S=0;S<4;S++){const M=i[S],_=o[S],R=t.getTileAtWorld(_.x,_.y);if(e.tireCoat!==0){const he=os[e.tireCoat];M.coatType=he.color,M.coatRemainingDist=he.maxDist,M.coatMaxDist=he.maxDist}else R===Je.PARK?(M.coatType="BROWN",M.coatRemainingDist=os[1].maxDist,M.coatMaxDist=os[1].maxDist):R===Je.WATER&&(M.coatType="WHITE",M.coatRemainingDist=os[3].maxDist,M.coatMaxDist=os[3].maxDist);const b=_.x-M.lastPos.x,T=_.y-M.lastPos.z,C=M.isEmitting?Math.hypot(b,T):0;if(M.coatRemainingDist>0&&M.lastPos.x!==0){const he=Math.hypot(_.x-M.lastPos.x,_.y-M.lastPos.z);he<1.5&&(M.coatRemainingDist=Math.max(0,M.coatRemainingDist-he)),M.coatRemainingDist<=0&&(M.coatType=null)}const v=M.coatType!==null&&M.coatMaxDist>0?Math.pow(M.coatRemainingDist/M.coatMaxDist,1.5):0,y=S>=2,A=Math.abs(g)>5||e.braking&&x>8,I=e.skidding&&(y||A),D=cx(I?Math.max(Math.abs(g),4):0,I&&m,I&&f,v);if(D<=.02){M.isEmitting=!1,M.lastPos={x:_.x,y:He.DECAL.yOffset,z:_.y};continue}M.isEmitting&&C>1.5&&(M.isEmitting=!1);const U={x:_.x,y:He.DECAL.yOffset,z:_.y};if(!M.isEmitting){M.isEmitting=!0,M.lastPos=U,M.lastRight={x:d,y:p},M.lastLeftEdge={x:U.x-d*a,y:U.y,z:U.z-p*a},M.lastRightEdge={x:U.x+d*a,y:U.y,z:U.z+p*a},M.lastAlpha=0;continue}if(C<.25)continue;const G=b/C,Y=-(T/C),B=G;if(Y*M.lastRight.x+B*M.lastRight.y<0){M.isEmitting=!1;continue}const ne={x:U.x-Y*a,y:U.y,z:U.z-B*a},re={x:U.x+Y*a,y:U.y,z:U.z+B*a},ae=M.coatType??(R===Je.PARK?"BROWN":"GREY"),Me=sx[ae],[$,L,V]=Me.rgb,J=ae==="GREY"?Math.min(.85,.25+D*.6):Math.min(.72,D*.72),Z=M.cumDist,oe=M.cumDist+C;this.pushSegment(M.lastLeftEdge,M.lastRightEdge,ne,re,l,c,Z,oe,$,L,V,M.lastAlpha,J,n,Me.lifetime),M.lastPos=U,M.lastRight={x:Y,y:B},M.lastLeftEdge=ne,M.lastRightEdge=re,M.lastAlpha=J,M.cumDist=oe}}flushToGPU(e){this.mesh.material.uniforms.uTime.value=e,this.isDirty&&(this.geometry.attributes.position.needsUpdate=!0,this.geometry.attributes.uv.needsUpdate=!0,this.geometry.attributes.aColor.needsUpdate=!0,this.geometry.attributes.aTiming.needsUpdate=!0,this.isDirty=!1)}getTotalSegmentsPushed(){return this.totalSegmentsPushed}getWriteIndex(){return this.writeIndex}getVehicleWheelStates(e){return this.wheelStates.get(e)}}class dx{meta=null;textures=new Map;images=new Map;composedCharTextures=new Map;loadPromise=null;ready=!1;loadAll(){return this.loadPromise?this.loadPromise:typeof window>"u"||typeof fetch>"u"?Promise.resolve():(this.loadPromise=(async()=>{try{const e=await fetch("./assets/assets_atlas_meta.json");if(!e.ok)return;const t=await e.json();this.meta=t;const n=[];for(const[i,r]of Object.entries(t.assets))n.push(this.loadTextureEntry(i,`./${r.path}`));for(const i of["sedan","sports","police","truck"])t.assets[`vehicles/${i}`]&&n.push(this.loadTextureEntry(`vehicles/${i}_damaged`,`./assets/vehicles/${i}_damaged_slices.png`),this.loadTextureEntry(`vehicles/${i}_burned`,`./assets/vehicles/${i}_burned_slices.png`));await Promise.all(n),this.ready=!0}catch{}})(),this.loadPromise)}loadTextureEntry(e,t){return new Promise(n=>{const i=new Image;i.onload=()=>{const r=new wt(i);r.magFilter=ct,r.minFilter=ct,r.generateMipmaps=!1,r.colorSpace=Dt,r.needsUpdate=!0,this.images.set(e,i),this.textures.set(e,r),n()},i.onerror=()=>n(),i.src=t})}getMeta(e){return this.meta?.assets[e]}getTexture(e){return this.textures.get(e)}getComposedCharacterTexture(e,t,n){const i=`${e}|w${t}|${n}`,r=this.composedCharTextures.get(i);if(r)return r;const o=this.images.get(e),a=this.getMeta(e);if(!o||!a||typeof document>"u")return this.textures.get(e);const l=document.createElement("canvas");l.width=a.sliceW*a.sliceCount,l.height=a.sliceH;const c=l.getContext("2d");if(!c)return this.textures.get(e);c.imageSmoothingEnabled=!1,c.drawImage(o,0,0);const h=this.images.get(`characters/walk_${t}`);h&&t!==0&&(c.clearRect(0,0,a.sliceW*4,a.sliceH),c.drawImage(h,0,0));const u=this.images.get(`characters/weapon_${n}`);u&&c.drawImage(u,a.sliceW*4,0);const d=new ys(l);return d.magFilter=ct,d.minFilter=ct,d.generateMipmaps=!1,d.colorSpace=Dt,d.needsUpdate=!0,this.composedCharTextures.set(i,d),d}}function fx(s){const{sliceCount:e,widthMeters:t,lengthMeters:n,heightMeters:i,yBase:r=0}=s,o=e>1?i/e:i,a=new Float32Array(e*4*3),l=new Float32Array(e*4*3),c=new Float32Array(e*4*2),h=[],u=t*.5,d=n*.5,p=5e-4/Math.max(1,e);for(let x=0;x<e;x++){const m=r+x*o,f=x/e+p,S=(x+1)/e-p,M=x*4,_=M*3,R=M*2;a[_+0]=-d,a[_+1]=m,a[_+2]=u,c[R+0]=f,c[R+1]=1,a[_+3]=-d,a[_+4]=m,a[_+5]=-u,c[R+2]=S,c[R+3]=1,a[_+6]=d,a[_+7]=m,a[_+8]=u,c[R+4]=f,c[R+5]=0,a[_+9]=d,a[_+10]=m,a[_+11]=-u,c[R+6]=S,c[R+7]=0;for(let b=0;b<4;b++)l[_+b*3+0]=0,l[_+b*3+1]=1,l[_+b*3+2]=0;h.push(M+0,M+2,M+1,M+1,M+2,M+3)}const g=new At;return g.setAttribute("position",new mt(a,3)),g.setAttribute("normal",new mt(l,3)),g.setAttribute("uv",new mt(c,2)),g.setIndex(h),g.computeBoundingSphere(),g}function Js(s){return new Xt({map:s,alphaTest:.5,transparent:!1,depthTest:!0,depthWrite:!0,side:Nt})}class Xc{mesh;posScaleAttr;rotAlphaAttr;uvRectAttr;slots;cursor=0;activeCount=0;dummy=new ft;color=new Be;constructor(e,t){const n=new tn(1,1),i=new Float32Array(e*4),r=new Float32Array(e*4),o=new Float32Array(e*4);this.posScaleAttr=new fs(i,4),this.rotAlphaAttr=new fs(r,4),this.uvRectAttr=new fs(o,4),this.posScaleAttr.setUsage(hs),this.rotAlphaAttr.setUsage(hs),this.uvRectAttr.setUsage(hs),n.setAttribute("aPosScale",this.posScaleAttr),n.setAttribute("aRotAlpha",this.rotAlphaAttr),n.setAttribute("aUvRect",this.uvRectAttr);const a=new xt({color:16777215,transparent:!0,opacity:t?.92:.78,blending:t?Fi:ni,depthWrite:!1,side:Nt});this.mesh=new Fn(n,a,e),this.mesh.renderOrder=He.VFX.renderOrder,this.mesh.instanceMatrix.setUsage(hs),this.mesh.frustumCulled=!1,this.slots=new Array(e),this.dummy.scale.set(0,0,0),this.dummy.updateMatrix();for(let l=0;l<e;l++)this.slots[l]={active:!1,kind:"spark",x:0,y:0,z:0,vx:0,vy:0,vz:0,delay:0,age:0,ttl:.1,startScale:1,endScale:1,rotation:0,spin:0,startAlpha:1,horizontal:!1,gravity:0,bounce:0,colorHex:16777215},this.mesh.setMatrixAt(l,this.dummy.matrix),this.mesh.setColorAt(l,this.color.setHex(16777215))}allocate(e){const t=this.slots.length,n=this.cursor;this.cursor=(this.cursor+1)%t;const i=this.slots[n];i.active=!0,i.kind=e.kind,i.x=e.x,i.y=e.y,i.z=e.z,i.vx=e.vx,i.vy=e.vy,i.vz=e.vz,i.delay=e.delay,i.age=0,i.ttl=e.ttl,i.startScale=e.startScale,i.endScale=e.endScale,i.rotation=e.rotation,i.spin=e.spin,i.startAlpha=e.startAlpha,i.horizontal=e.horizontal,i.gravity=e.gravity,i.bounce=e.bounce,i.colorHex=e.colorHex}update(e){let t=0,n=!1;const i=this.posScaleAttr.array,r=this.rotAlphaAttr.array,o=this.uvRectAttr.array;for(let a=0;a<this.slots.length;a++){const l=this.slots[a];if(!l.active)continue;if(l.delay>0){l.delay-=e;continue}if(l.age+=e,l.age>=l.ttl){l.active=!1,this.dummy.scale.set(0,0,0),this.dummy.updateMatrix(),this.mesh.setMatrixAt(a,this.dummy.matrix),n=!0;continue}t++,n=!0,l.x+=l.vx*e,l.y+=l.vy*e,l.z+=l.vz*e,l.gravity!==0&&(l.vz-=l.gravity*e,l.z<=0&&(l.z=0,l.vz=Math.abs(l.vz)*l.bounce,l.vx*=.75,l.vy*=.75)),l.rotation+=l.spin*e;const c=Math.min(1,l.age/Math.max(.001,l.ttl)),h=l.kind==="blast_ring"?1-Math.pow(1-c,3):c,u=l.startScale+(l.endScale-l.startScale)*h,d=l.startAlpha*(1-c);this.dummy.position.set(l.x,He.VFX.yOffset+l.z,l.y),l.horizontal?this.dummy.rotation.set(-Math.PI/2,0,l.rotation):this.dummy.rotation.set(-Math.PI/3,0,l.rotation),this.dummy.scale.set(u,u,1),this.dummy.updateMatrix(),this.mesh.setMatrixAt(a,this.dummy.matrix),this.mesh.setColorAt(a,this.color.setHex(l.colorHex));const p=a*4;i[p+0]=l.x,i[p+1]=l.y,i[p+2]=l.z,i[p+3]=u,r[p+0]=l.rotation,r[p+1]=d,r[p+2]=c,r[p+3]=1,o[p+0]=0,o[p+1]=0,o[p+2]=1,o[p+3]=1}this.activeCount=t,n&&(this.mesh.instanceMatrix.needsUpdate=!0,this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0),this.posScaleAttr.needsUpdate=!0,this.rotAlphaAttr.needsUpdate=!0,this.uvRectAttr.needsUpdate=!0)}getActiveCount(){return this.activeCount}hasActiveKind(e){for(let t=0;t<this.slots.length;t++)if(this.slots[t].active&&this.slots[t].kind===e)return!0;return!1}}class px{group=new dt;additivePool;alphaPool;get additiveMesh(){return this.additivePool.mesh}get alphaMesh(){return this.alphaPool.mesh}constructor(e=2048){this.additivePool=new Xc(e,!0),this.alphaPool=new Xc(e,!1),this.group.add(this.additivePool.mesh,this.alphaPool.mesh)}spawnExplosion(e){const t=gr[e.explosionClass],n=e.radius||t.radiusMeters;this.additivePool.allocate({kind:"core_flash",x:e.x,y:e.y,z:e.z+.3,vx:0,vy:0,vz:0,delay:0,ttl:.08,startScale:1.8,endScale:3.4,rotation:0,spin:0,startAlpha:1,horizontal:!1,gravity:0,bounce:0,colorHex:16777215}),t.hasRing&&this.additivePool.allocate({kind:"blast_ring",x:e.x,y:e.y,z:e.z+.05,vx:0,vy:0,vz:0,delay:0,ttl:.26,startScale:.6,endScale:n*1.4,rotation:0,spin:0,startAlpha:.85,horizontal:!0,gravity:0,bounce:0,colorHex:16710083}),this.additivePool.allocate({kind:"fireball",x:e.x,y:e.y,z:e.z+.35,vx:0,vy:0,vz:.8,delay:.02,ttl:.44,startScale:1.5,endScale:n*.55,rotation:0,spin:1.2,startAlpha:.95,horizontal:!1,gravity:0,bounce:0,colorHex:16347926});for(let i=0;i<4;i++){const r=i/4*Math.PI*2+.3,o=n*.22;this.additivePool.allocate({kind:"fireball",x:e.x+Math.cos(r)*o,y:e.y+Math.sin(r)*o,z:e.z+.25,vx:Math.cos(r)*1.5,vy:Math.sin(r)*1.5,vz:1.1,delay:.02+i*.02,ttl:.38,startScale:1,endScale:n*.38,rotation:r,spin:-1.5,startAlpha:.9,horizontal:!1,gravity:0,bounce:0,colorHex:i%2===0?16436245:15357964})}for(let i=0;i<8;i++){const r=i/8*Math.PI*2;this.alphaPool.allocate({kind:"smoke_plume",x:e.x+Math.cos(r)*.9,y:e.y+Math.sin(r)*.9,z:e.z+.4,vx:Math.cos(r)*1.2+.4,vy:Math.sin(r)*1.2,vz:2+i%3*.5,delay:.12+i%4*.03,ttl:1.1,startScale:1.2,endScale:3.8,rotation:r,spin:.6,startAlpha:.72,horizontal:!1,gravity:0,bounce:0,colorHex:1976635})}for(let i=0;i<12;i++){const r=i/12*Math.PI*2,o=6+i%4*2.5;this.additivePool.allocate({kind:"spark",x:e.x,y:e.y,z:e.z+.3,vx:Math.cos(r)*o,vy:Math.sin(r)*o,vz:4.5+i%3*1.8,delay:0,ttl:.65,startScale:.25,endScale:.08,rotation:r,spin:0,startAlpha:1,horizontal:!1,gravity:16,bounce:.4,colorHex:16638023})}for(let i=0;i<5;i++){const r=i/5*Math.PI*2+.2,o=4.5+i*1.2;this.alphaPool.allocate({kind:"debris",x:e.x,y:e.y,z:e.z+.35,vx:Math.cos(r)*o,vy:Math.sin(r)*o,vz:6.5,delay:0,ttl:.85,startScale:.32,endScale:.26,rotation:r,spin:6,startAlpha:.95,horizontal:!1,gravity:18,bounce:.4,colorHex:3359061})}}spawnMuzzleFlash(e,t,n,i=!1){this.additivePool.allocate({kind:"muzzle_flash",x:e+Math.cos(n)*.7,y:t+Math.sin(n)*.7,z:.65,vx:0,vy:0,vz:0,delay:0,ttl:.05,startScale:i?.28:.75,endScale:i?.15:.35,rotation:n,spin:0,startAlpha:i?.25:.95,horizontal:!0,gravity:0,bounce:0,colorHex:16707722})}spawnSpark(e,t,n,i,r){this.additivePool.allocate({kind:"spark",x:e,y:t,z:.45,vx:n,vy:i,vz:2.2,delay:0,ttl:.18,startScale:.35,endScale:.1,rotation:Math.atan2(i,n),spin:0,startAlpha:.95,horizontal:!1,gravity:14,bounce:.4,colorHex:14742270}),r!==void 0&&this.alphaPool.allocate({kind:"debris",x:e,y:t,z:.35,vx:n*.7,vy:i*.7,vz:2.5,delay:0,ttl:.32,startScale:.16,endScale:.12,rotation:0,spin:8,startAlpha:.9,horizontal:!1,gravity:16,bounce:.4,colorHex:r})}spawnBloodSpark(e,t,n,i){for(let r=-1;r<=1;r++)this.alphaPool.allocate({kind:"blood_spark",x:e,y:t,z:.5,vx:n*4+r*1.4,vy:i*4-r*1.4,vz:1.8,delay:0,ttl:.25,startScale:.28,endScale:.12,rotation:Math.atan2(i,n),spin:0,startAlpha:.92,horizontal:!1,gravity:12,bounce:.1,colorHex:14427686})}spawnSmoke(e,t,n=!1){this.alphaPool.allocate({kind:"smoke_plume",x:e,y:t,z:.65,vx:0,vy:0,vz:1.4,delay:0,ttl:.6,startScale:.45,endScale:1.5,rotation:0,spin:.8,startAlpha:n?.68:.45,horizontal:!1,gravity:0,bounce:0,colorHex:n?1976635:14870768})}spawnFirePuff(e,t){this.additivePool.allocate({kind:"fire_puff",x:e,y:t,z:.55,vx:0,vy:0,vz:1.6,delay:0,ttl:.28,startScale:.7,endScale:1.2,rotation:0,spin:1.5,startAlpha:.9,horizontal:!1,gravity:0,bounce:0,colorHex:16347926})}spawnWaterSplash(e,t,n){this.alphaPool.allocate({kind:"water_splash",x:e+Math.cos(n)*2.5,y:t+Math.sin(n)*2.5,z:.5,vx:Math.cos(n)*14,vy:Math.sin(n)*14,vz:.4,delay:0,ttl:.35,startScale:.4,endScale:1.1,rotation:n,spin:0,startAlpha:.8,horizontal:!1,gravity:2,bounce:0,colorHex:8246268})}update(e){this.additivePool.update(e),this.alphaPool.update(e)}getActiveCount(e){return e==="additive"?this.additivePool.getActiveCount():this.alphaPool.getActiveCount()}hasActiveKind(e){return this.additivePool.hasActiveKind(e)||this.alphaPool.hasActiveKind(e)}}const mx={explosion:3,fire:2,electro:2,muzzle:1},gx={explosion:16750899,fire:16347926,electro:52479,muzzle:16707722},xx={explosion:2.5,fire:1.2,electro:1.4,muzzle:.9};class _x{constructor(e=16){this.maxLights=e}slots=[];spawnLight(e){const t=e.intensity??xx[e.kind];this.slots.push({active:!0,x:e.x,y:e.y,z:e.z,kind:e.kind,priority:mx[e.kind],baseIntensity:t,intensity:t,colorHex:e.colorHex??gx[e.kind],age:0,ttl:e.ttl})}update(e,t,n){for(let i=this.slots.length-1;i>=0;i--){const r=this.slots[i];if(r.age+=e,r.age>=r.ttl){this.slots.splice(i,1);continue}r.kind==="explosion"?r.intensity=r.baseIntensity*Math.exp(-r.age/.14):r.intensity=r.baseIntensity*Math.max(0,1-r.age/Math.max(.001,r.ttl))}this.slots.length>this.maxLights&&(this.slots.sort((i,r)=>{if(r.priority!==i.priority)return r.priority-i.priority;const o=Math.hypot(i.x-t,i.y-n),a=Math.hypot(r.x-t,r.y-n);return o-a}),this.slots.length=this.maxLights)}getSortedActiveLights(e,t){return[...this.slots].sort((n,i)=>{if(i.priority!==n.priority)return i.priority-n.priority;const r=Math.hypot(n.x-e,n.y-t),o=Math.hypot(i.x-e,i.y-t);return r-o}).slice(0,this.maxLights)}computeVisibleIntensityAt(e,t,n,i){const r=this.slots[e];return!r||!r.active||tx(t,r.x,r.y,n,i)?0:r.intensity}}function vx(s,e,t=8,n=.28,i){const r=e.x-s.x,o=e.y-s.y,a=Math.hypot(r,o)||1,l=-o/a,c=r/a;for(let h=0;h<=t;h++){const u=h/t,d=Math.sin(u*Math.PI),p=h===0||h===t?0:(Math.random()*2-1)*n*d;i[h].x=s.x+r*u+l*p,i[h].y=s.y+o*u+c*p,i[h].z=s.z+(e.z-s.z)*u+.25}}class yx{group=new dt;refreshAccum=0;refreshInterval=.05;cachedLines=[];pointsBuffer=Array.from({length:9},()=>({x:0,y:0,z:0}));sync(e,t){if(this.refreshAccum+=t,e.length===0){if(this.cachedLines.length>0){for(const n of this.cachedLines)this.group.remove(n);this.cachedLines.length=0}return}if(!(this.refreshAccum<this.refreshInterval&&this.cachedLines.length>0)){this.refreshAccum=0;for(const n of this.cachedLines)this.group.remove(n);this.cachedLines.length=0;for(const n of e){vx({x:n.startX,y:n.startY,z:n.startZ},{x:n.endX,y:n.endY,z:n.endZ},8,.28,this.pointsBuffer);const i=this.pointsBuffer.map(l=>new z(l.x,He.VFX.yOffset+l.z,l.y)),r=new At().setFromPoints(i),o=new cc(r,new vo({color:52479,transparent:!0,opacity:.85,blending:Fi,depthWrite:!1}));o.renderOrder=He.VFX.renderOrder;const a=new cc(r,new vo({color:16777215,transparent:!0,opacity:.95,blending:Fi,depthWrite:!1}));a.renderOrder=He.VFX.renderOrder+1,this.group.add(o,a),this.cachedLines.push(o,a)}}}}const qc=["characters/player_sky","characters/player_rose","characters/player_green","characters/player_yellow","characters/player_purple","characters/player_orange"],Mx={fist:"fist",pistol:"pistol",dual_pistol:"dual_pistol",smg:"smg",shotgun:"shotgun",flamethrower:"flamethrower",rocket:"rocket",grenade:"fist",molotov:"fist"};class Sx{group=new dt;decals;skidMarks;assets=new dx;vfxPool=new px(2048);lightPool=new _x(16);lightningRenderer=new yx;lastSkidPos=new Map;vehicleMeshes=new Map;vehicleShadows=new Map;playerMeshes=new Map;playerShadows=new Map;pedestrianMeshes=new Map;pedestrianShadows=new Map;xrayMesh;pickupMeshes=new Map;projectileGroup=new dt;hazardGroup=new dt;explosionGroup=new dt;smokeGroup=new dt;sparkGroup=new dt;staticPropGroup=new dt;trainGroup=null;activeSmokes=[];enableHeadlights;stackGeoCache=new Map;constructor(e="noon",t=2048){this.decals=new ix(t),this.skidMarks=new ux(Math.max(4096,t)),this.enableHeadlights=$o(e).enableHeadlights,this.assets.loadAll();const n=new xt({color:3718648,transparent:!0,opacity:.45,depthTest:!0,depthFunc:ar,depthWrite:!1});this.xrayMesh=new Ve(new ii(.55,.55,1.3,10),n),this.xrayMesh.renderOrder=He.XRAY.renderOrder,this.xrayMesh.visible=!1,this.group.add(this.decals.mesh,this.skidMarks.mesh,this.staticPropGroup,this.hazardGroup,this.projectileGroup,this.explosionGroup,this.smokeGroup,this.sparkGroup,this.vfxPool.group,this.lightningRenderer.group,this.xrayMesh)}getOrCreateStackGeometry(e,t,n,i,r=0){const o=`${e}|${t}|${n}|${i}|${r}`,a=this.stackGeoCache.get(o);if(a)return a;const l=this.assets.getMeta(e);if(!l)return null;const c=fx({sliceW:l.sliceW,sliceH:l.sliceH,sliceCount:l.sliceCount,widthMeters:t,lengthMeters:n,heightMeters:i,yBase:r});return this.stackGeoCache.set(o,c),c}upgradeVehicleToSpriteStack(e,t){if(e.userData.usingSpriteStack||!this.assets.ready)return;const n=`vehicles/${t}`,i=this.assets.getTexture(n),r=this.assets.getMeta(n);if(!i||!r)return;const o=St[t],a=o.lengthMeters/r.sliceH,l=r.sliceCount*a*1.15,c=this.getOrCreateStackGeometry(n,o.widthMeters,o.lengthMeters,l,He.VEHICLE.yOffset);if(!c)return;const h=e.userData.bodyGroup;h&&e.remove(h);const u=new Ve(c,Js(i));u.renderOrder=He.VEHICLE.renderOrder,e.add(u),e.userData.stackMesh=u,e.userData.usingSpriteStack=!0,e.userData.damageState="normal"}upgradeCharacterToSpriteStack(e){if(e.userData.usingSpriteStack||!this.assets.ready)return;const t=e.userData.baseKey;if(!t)return;const n=this.assets.getTexture(t);if(!n)return;const i=this.getOrCreateStackGeometry(t,1.35,1.35,1.45,0);if(!i)return;const r=e.userData.bodyGroup;r&&e.remove(r);const o=new Ve(i,Js(n));o.renderOrder=He.PED.renderOrder,e.add(o),e.userData.stackMesh=o,e.userData.usingSpriteStack=!0,this.applyCharacterDownedPose(e,!!e.userData.isDowned)}applyCharacterDownedPose(e,t){e.userData.isDowned=t;const n=e.userData.stackMesh??e.userData.bodyGroup;n&&(t?(n.rotation.z=Math.PI/2,n.position.y=.675):(n.rotation.z=0,n.position.y=0))}updateCharacterTexture(e,t,n,i){const r=e.userData.stackMesh,o=e.userData.baseKey;if(!r||!o||!this.assets.ready)return;const a=t>.4?Math.floor(i*8)%4:0,l=Mx[n]??"fist",c=`${a}|${l}`;if(e.userData.partKey!==c){const h=this.assets.getComposedCharacterTexture(o,a,l);if(h){const u=r.material;u.map=h,u.needsUpdate=!0}e.userData.partKey=c}}getPedestrianAppearance(e,t){return e==="cop"||e==="swat_trooper"||e==="soldier"?{baseKey:"characters/police_officer",fallbackColor:1981066}:e==="paramedic"?{baseKey:"characters/ped_casual",fallbackColor:16317180}:e==="firefighter"?{baseKey:"characters/ped_suit",fallbackColor:14427686}:e==="gang_member"||e==="agent"?{baseKey:"characters/ped_suit",fallbackColor:4674921}:t.charCodeAt(t.length-1)%2===0?{baseKey:"characters/ped_suit",fallbackColor:4674921}:{baseKey:"characters/ped_casual",fallbackColor:16053493}}addStaticProp(e,t,n,i,r=0,o=1.8){const a=`props/${e}`,l=this.assets.getTexture(a),c=this.assets.getMeta(a);if(!l||!c)return null;const h=o/Math.max(c.sliceW,c.sliceH),u=this.getOrCreateStackGeometry(a,c.sliceW*h,c.sliceH*h,c.sliceCount*h*1.15,0);if(!u)return null;const d=new Ve(u,Js(l));return d.position.set(t,n+He.VEHICLE.yOffset,i),d.rotation.y=-r,d.renderOrder=He.VEHICLE.renderOrder,this.staticPropGroup.add(d),d}createVehicleStack(e){const t=St[e],n=new dt,i=new dt,r=6,o=new Be(t.colorHex);for(let a=0;a<r;a++){const l=a>=4?.72:1,c=new Ut(t.lengthMeters*l,.24,t.widthMeters*(a>=4?.82:1)),h=o.clone().multiplyScalar(.75+a*.05);a===4&&e!=="truck"&&h.setHex(1976635);const u=new Xt({color:h}),d=new Ve(c,u);d.position.y=He.VEHICLE.yOffset+a*.24,i.add(d)}if(n.add(i),n.userData.bodyGroup=i,n.userData.category=e,this.upgradeVehicleToSpriteStack(n,e),e==="police"||e==="ambulance"||e==="firetruck"){const a=new Ve(new Ut(.4,.22,.9),new xt({color:15680580}));a.position.y=1.65,n.userData.sirenLight=a,n.add(a)}if(e!=="train"){const a=new Ve(new Ut(.15,.2,t.widthMeters*.72),new xt({color:16719426}));a.position.set(-t.lengthMeters*.5,.55,0),a.visible=!1,n.userData.brakeLight=a,n.add(a);const l=new Ve(new ms(.45,6,6),new xt({color:6583435,transparent:!0,opacity:.75}));l.position.set(t.lengthMeters*.25,1.5,0),l.visible=!1,n.userData.damageMarker=l,n.add(l);const c=new dt;c.position.set(t.lengthMeters*.15,.58,t.widthMeters*.5);const h=new Ve(new Ut(t.lengthMeters*.28,.42,.12),new Xt({color:o.clone().multiplyScalar(.9)}));h.position.set(-t.lengthMeters*.14,0,0),c.add(h),n.userData.driverDoor=c,n.add(c)}if(this.enableHeadlights&&e!=="train"){const a=new Ve(new Xo(2.2,8.5,12,1,!0),new xt({color:16710083,transparent:!0,opacity:.22,blending:Fi,depthWrite:!1,side:Nt}));a.rotation.z=Math.PI/2,a.position.set(t.lengthMeters*.5+4.2,.35,0),n.add(a)}return n}createVehicleShadow(e){const t=St[e],n=new xt({color:0,transparent:!0,opacity:.55,depthTest:!0,depthWrite:!1}),i=new Ve(new tn(t.lengthMeters*1.02,t.widthMeters*1.02),n);return i.rotation.x=-Math.PI/2,i.renderOrder=He.SHADOW.renderOrder,i}createCharacterMesh(e,t,n=!1){const i=new dt,r=new dt,o=new Ve(new ii(.42,.48,1.1,8),new Xt({color:e}));o.position.y=.65,r.add(o);const a=new Ve(new ms(.32,8,8),new Xt({color:16639626}));a.position.y=1.35,r.add(a);const l=new Ve(new Ut(.65,.18,.18),new Xt({color:988970}));if(l.position.set(.45,.9,.15),r.add(l),i.add(r),i.userData.bodyGroup=r,i.userData.baseKey=t,this.upgradeCharacterToSpriteStack(i),n){const c=new Ve(new qo(.7,.95,16),new xt({color:16007006,side:Nt}));c.rotation.x=-Math.PI/2,c.position.y=.08,i.add(c)}return i}createPickupObject(e){const t=new dt,n=e==="health"?2278750:e==="armor"?3718648:e==="powerup"?12616956:16436245,i=new Ve(new Ut(.9,.9,.9),new xt({color:n}));return t.add(i),t.userData.fallback=i,t.userData.kind=e,this.upgradePickupToSpriteStack(t),t}upgradePickupToSpriteStack(e){if(e.userData.usingSpriteStack||!this.assets.ready)return;const t=e.userData.kind??"health",i=`items/${t==="health"?"pickup_health":t==="armor"?"pickup_armor":t==="powerup"?"pickup_powerup":t==="weapon"?"pickup_weapon":"pickup_money"}`,r=this.assets.getTexture(i),o=this.assets.getMeta(i);if(!r||!o)return;const a=1.05/Math.max(o.sliceW,o.sliceH),l=this.getOrCreateStackGeometry(i,o.sliceW*a,o.sliceH*a,o.sliceCount*a*1.15,-.35);if(!l)return;const c=e.userData.fallback;c&&e.remove(c);const h=new Ve(l,Js(r));h.renderOrder=He.PED.renderOrder,e.add(h),e.userData.usingSpriteStack=!0}createPlayerShadow(){const e=new xt({color:0,transparent:!0,opacity:.6,depthTest:!0,depthWrite:!1}),t=new Ve(new ps(.55,12),e);return t.rotation.x=-Math.PI/2,t.renderOrder=He.SHADOW.renderOrder,t}sync(e,t,n="p1"){const i=new Set;for(const a of e.vehicles.values()){i.add(a.id);let l=this.vehicleMeshes.get(a.id),c=this.vehicleShadows.get(a.id);l||(l=this.createVehicleStack(a.category),l.renderOrder=He.VEHICLE.renderOrder,this.vehicleMeshes.set(a.id,l),this.group.add(l),c=this.createVehicleShadow(a.category),this.vehicleShadows.set(a.id,c),this.group.add(c)),this.upgradeVehicleToSpriteStack(l,a.category),l.position.set(a.x,a.z,a.y),l.rotation.y=-a.angle,l.visible=!a.exploded;const h=l.userData.stackMesh;if(h&&this.assets.ready){const f=a.isBurning?"burned":a.isSmoking?"damaged":"normal";if(l.userData.damageState!==f){const S=f==="normal"?"":`_${f}`,M=this.assets.getTexture(`vehicles/${a.category}${S}`)??this.assets.getTexture(`vehicles/${a.category}`);if(M){const _=h.material;_.map=M,_.needsUpdate=!0}l.userData.damageState=f}}const u=l.userData.brakeLight;u&&(u.visible=a.braking);const d=l.userData.sirenLight;if(d){const f=d.material;a.sirenActive?f.color.setHex(Math.floor(e.elapsedSec*10)%2===0?15680580:3900150):f.color.setHex(10033947)}const p=l.userData.damageMarker;p&&(p.visible=a.isSmoking||a.isBurning,p.visible&&p.material.color.setHex(a.isBurning?16347926:6583435));const g=Wh(a),x=l.userData.stackMesh;if(x&&x.material instanceof Xt&&(a.hitFlashTimer>0?(x.material.emissive.setHex(16707722),x.material.emissiveIntensity=.7):a.exploded?(x.material.color.setHex(2565930),x.material.emissive.setHex(0),x.material.emissiveIntensity=0):(x.material.color.setHex(16777215),x.material.emissive.setHex(0),x.material.emissiveIntensity=0)),!a.exploded&&(g===2||g===3||g===4)&&Math.random()<.35){const f=a.x+Math.cos(a.angle)*1.1,S=a.y+Math.sin(a.angle)*1.1;g===4||a.onFire?this.vfxPool.spawnFirePuff(f,S):this.vfxPool.spawnSmoke(f,S,g===3)}const m=l.userData.driverDoor;if(m)if(a.doorTimer>0){const f=Math.min(1,a.doorTimer/.4),S=Math.ceil(Math.sin(f*Math.PI)*4)/4;m.rotation.y=S*(Math.PI/3)}else m.rotation.y=0;if(c){const f=Ea(a.x,a.y,a.z,0);c.position.set(f.x,f.groundY,f.y),c.rotation.z=-a.angle,c.visible=!a.exploded}if(this.skidMarks.updateVehicleTrails(a,e,e.elapsedSec),!a.exploded&&a.skidding){const f=this.lastSkidPos.get(a.id);if((f?Math.hypot(a.x-f.x,a.y-f.y):1/0)>=.65){this.lastSkidPos.set(a.id,{x:a.x,y:a.y});const M=St[a.category],_=-M.lengthMeters*.34,R=M.widthMeters*.36,b=Math.cos(a.angle),T=Math.sin(a.angle),C=a.x+b*_,v=a.y+T*_,y=C-T*R,A=v+b*R,I=C+T*R,D=v-b*R;e.getTileAtWorld(a.x,a.y)!==Je.PARK&&(this.spawnTireSmoke(y,A),this.spawnTireSmoke(I,D))}}}for(const[a,l]of this.vehicleMeshes.entries())if(!i.has(a)){this.group.remove(l),this.vehicleMeshes.delete(a),this.lastSkidPos.delete(a);const c=this.vehicleShadows.get(a);c&&(this.group.remove(c),this.vehicleShadows.delete(a))}for(const a of e.players.values()){let l=this.playerMeshes.get(a.id),c=this.playerShadows.get(a.id);if(!l){const p=bn[a.colorIndex%bn.length],g=qc[a.colorIndex%qc.length];l=this.createCharacterMesh(p,g,a.isTagTarget),l.renderOrder=He.PED.renderOrder,this.playerMeshes.set(a.id,l),this.group.add(l),c=this.createPlayerShadow(),this.playerShadows.set(a.id,c),this.group.add(c)}this.upgradeCharacterToSpriteStack(l);const h=a.alive&&a.vehicleId===null,u=!a.alive&&a.respawnTimer>0,d=h||u;if(l.visible=d,c&&(c.visible=h),d){l.position.set(a.x,a.z+He.PED.yOffset,a.y),l.rotation.y=-a.angle,l.scale.setScalar(a.alive&&a.invisTimer>0?.85:1),this.applyCharacterDownedPose(l,u);const p=a.weapons[a.activeWeaponIndex]?.id??"fist";if(this.updateCharacterTexture(l,u?0:Math.hypot(a.vx,a.vy),p,e.elapsedSec),c&&h){const g=Ea(a.x,a.y,a.z,0);c.position.set(g.x,g.groundY,g.y)}}a.id===n&&(this.xrayMesh.visible=a.alive,this.xrayMesh.position.set(a.x,a.z+.7,a.y))}const r=new Set;for(const a of e.npcManager.pedestrians){r.add(a.id);let l=this.pedestrianMeshes.get(a.id),c=this.pedestrianShadows.get(a.id);if(!l){const{baseKey:d,fallbackColor:p}=this.getPedestrianAppearance(a.role,a.id);l=this.createCharacterMesh(p,d,!1),l.renderOrder=He.PED.renderOrder,this.pedestrianMeshes.set(a.id,l),this.group.add(l),c=this.createPlayerShadow(),this.pedestrianShadows.set(a.id,c),this.group.add(c)}this.upgradeCharacterToSpriteStack(l);const h=a.downed||a.state==="dead",u=a.alive||a.state==="dead"&&a.timer>0;if(l.visible=u,c&&(c.visible=a.alive&&!h),u&&(l.position.set(a.x,He.PED.yOffset,a.y),l.rotation.y=-a.angle,this.applyCharacterDownedPose(l,h),this.updateCharacterTexture(l,h?0:Math.hypot(a.vx,a.vy),a.weaponId,e.elapsedSec),c&&a.alive&&!h)){const d=Ea(a.x,a.y,0,0);c.position.set(d.x,d.groundY,d.y)}}for(const[a,l]of this.pedestrianMeshes.entries())if(!r.has(a)){this.group.remove(l),this.pedestrianMeshes.delete(a);const c=this.pedestrianShadows.get(a);c&&(this.group.remove(c),this.pedestrianShadows.delete(a))}for(const a of e.pickups){let l=this.pickupMeshes.get(a.id);l||(l=this.createPickupObject(a.kind),l.renderOrder=He.PED.renderOrder,this.pickupMeshes.set(a.id,l),this.group.add(l)),this.upgradePickupToSpriteStack(l),l.visible=a.respawnTimer<=0,l.position.set(a.x,.7+Math.sin(e.elapsedSec*4)*.2,a.y),l.rotation.y=e.elapsedSec*2}for(;this.projectileGroup.children.length>0;)this.projectileGroup.remove(this.projectileGroup.children[0]);for(const a of e.projectiles){const l=new Ve(new ms(a.explosionRadius>0?.35:.16,6,6),new xt({color:a.explosionRadius>0?16347926:16707722}));l.position.set(a.x,.9,a.y),this.projectileGroup.add(l)}for(;this.hazardGroup.children.length>0;)this.hazardGroup.remove(this.hazardGroup.children[0]);for(const a of e.hazards){const l=new Ve(a.kind==="oil"?new ps(1.1,10):new ii(.35,.4,.2,8),new xt({color:a.kind==="oil"?592139:15680580}));a.kind==="oil"&&(l.rotation.x=-Math.PI/2),l.position.set(a.x,He.DECAL.yOffset+.02,a.y),l.renderOrder=He.DECAL.renderOrder,this.hazardGroup.add(l)}e.train.active&&(this.trainGroup||(this.trainGroup=this.createVehicleStack("train"),this.group.add(this.trainGroup)),this.upgradeVehicleToSpriteStack(this.trainGroup,"train"),this.trainGroup.position.set(e.train.x,.4,e.train.y),this.trainGroup.rotation.y=-e.train.angle);for(const a of e.recentExplosions)this.decals.addScorchMark(a.x,a.y,a.radius),this.vfxPool.spawnExplosion(a),this.lightPool.spawnLight({x:a.x,y:a.y,z:a.z+.3,kind:"explosion",ttl:.45});for(const a of e.recentShots){const l=e.players.get(a.playerId),c=l?l.angle:0;this.vfxPool.spawnMuzzleFlash(a.x,a.y,c,!!a.isSilenced),this.lightPool.spawnLight({x:a.x,y:a.y,z:.6,kind:"muzzle",ttl:.08,intensity:a.isSilenced?.25:.9})}for(const a of e.recentBloodSparks)this.vfxPool.spawnBloodSpark(a.x,a.y,a.dirX,a.dirY),a.isFatal&&!a.isCharred&&this.decals.addBloodPool(a.x,a.y);for(const a of e.recentWaterJets)this.vfxPool.spawnWaterSplash(a.x,a.y,a.angle);for(const a of e.fireZones)Math.random()<.45&&this.vfxPool.spawnFirePuff(a.x,a.y);this.lightningRenderer.sync(e.activeLightningArcs,t);for(let a=this.activeSmokes.length-1;a>=0;a--){const l=this.activeSmokes[a];l.ttl-=t;const c=1-l.ttl/l.maxTtl;l.mesh.scale.setScalar(1+c*1.4),l.mesh.position.y+=t*.7,l.mesh.material.opacity=Math.max(0,.55*(1-c)),l.ttl<=0&&(this.smokeGroup.remove(l.mesh),this.activeSmokes.splice(a,1))}for(const a of e.recentSparks)this.vfxPool.spawnSpark(a.x,a.y,a.vx,a.vy,a.paintHex);const o=n?e.players.get(n):void 0;this.vfxPool.update(t),this.lightPool.update(t,o?.x??0,o?.y??0),this.skidMarks.flushToGPU(e.elapsedSec)}spawnTireSmoke(e,t){const n=new Ve(new ps(.32,8),new xt({color:15857145,transparent:!0,opacity:.55,depthWrite:!1}));n.rotation.x=-Math.PI/2,n.position.set(e,He.VFX.yOffset,t),n.renderOrder=He.VFX.renderOrder,this.smokeGroup.add(n),this.activeSmokes.push({mesh:n,ttl:.35,maxTtl:.35})}getActiveSmokeCount(){return this.activeSmokes.length}getActiveSparkCount(){return this.vfxPool.getActiveCount("additive")}getVehicleDoorAngle(e){const n=this.vehicleMeshes.get(e)?.userData.driverDoor;return n?n.rotation.y:0}}const Qs=[{id:"off",name:"RADIO OFF",tempoBpm:0,notesHz:[]},{id:"kirakira",name:"CH1: キラキラ (MusMus)",tempoBpm:124,notesHz:[523.25,587.33,659.25,783.99,659.25,587.33,523.25,440],assetKey:"bgm/radio_kirakira"},{id:"summertime_accel",name:"CH2: サマータイム・アクセル (MusMus)",tempoBpm:136,notesHz:[329.63,392,440,493.88,587.33,493.88,440,392],assetKey:"bgm/radio_summertime_accel"},{id:"curiosity",name:"CH3: キュリオシティ (MusMus)",tempoBpm:108,notesHz:[293.66,349.23,440,523.25,493.88,440,349.23,329.63],assetKey:"bgm/radio_curiosity"},{id:"shibuya_fm",name:"FM SHIBUYA (City Pop)",tempoBpm:112,notesHz:[261.63,329.63,392,493.88,440,392,349.23,329.63],assetKey:"bgm/radio_shibuya_fm"},{id:"tokyo_synth",name:"TOKYO SYNTH (Electro)",tempoBpm:128,notesHz:[220,220,261.63,329.63,293.66,261.63,246.94,196],assetKey:"bgm/radio_tokyo_synth"},{id:"shinjuku_rock",name:"SHINJUKU ROCK",tempoBpm:140,notesHz:[164.81,196,220,246.94,220,196,164.81,146.83],assetKey:"bgm/radio_shinjuku_rock"},{id:"akiba_lofi",name:"AKIBA LO-FI (Hip-Hop)",tempoBpm:92,notesHz:[293.66,349.23,440,392,349.23,329.63,293.66,261.63],assetKey:"bgm/radio_akiba_lofi"}];function Xh(s){return s?s==="sports"||s==="agent_car"?"sports":s==="truck"||s==="bus"||s==="tank"||s==="apc"||s==="land_roamer"||s==="armed_land_roamer"?"truck":s==="police"||s==="ambulance"||s==="firetruck"||s==="swat"?"emergency":"sedan":"sedan"}function wx(s,e,t){const n=Math.max(0,Math.min(36,s)),i=Xh(t),r=i==="sports"?1.25:i==="truck"?.72:i==="emergency"?1.08:1,a=((e===1?46:e===2?60:76)+n*2.6)*r,l=(280+n*45+e*90)*(i==="truck"?.78:1),c=Math.max(.65,Math.min(2.4,.75+(e-1)*.22+n/36*.95));return{pitchHz:a,cutoffHz:l,playbackRate:c}}const Ex={"sfx/engine_sedan":"assets/sfx/engine_sedan.wav","sfx/engine_sports":"assets/sfx/engine_sports.wav","sfx/engine_truck":"assets/sfx/engine_truck.wav","sfx/engine_emergency":"assets/sfx/engine_emergency.wav","sfx/siren_police_jp":"assets/sfx/siren_police_jp.wav","sfx/siren_ambulance_jp":"assets/sfx/siren_ambulance_jp.wav","sfx/train_loop":"assets/sfx/train_loop.wav","sfx/city_ambience":"assets/sfx/city_ambience.wav","sfx/shot_pistol":"assets/sfx/shot_pistol.wav","sfx/shot_smg":"assets/sfx/shot_smg.wav","sfx/shot_shotgun":"assets/sfx/shot_shotgun.wav","sfx/shot_rocket":"assets/sfx/shot_rocket.wav","sfx/shot_flame":"assets/sfx/shot_flame.wav","sfx/explosion":"assets/sfx/explosion.wav","sfx/collision":"assets/sfx/collision.wav","sfx/pickup":"assets/sfx/pickup.wav","sfx/ui_click":"assets/sfx/ui_click.wav","sfx/radio_static":"assets/sfx/radio_static.wav","sfx/police_radio_squelch":"assets/sfx/police_radio_squelch.wav","bgm/radio_kirakira":["assets/bgm/radio_kirakira.ogg","assets/bgm/radio_kirakira.mp3"],"bgm/radio_summertime_accel":["assets/bgm/radio_summertime_accel.ogg","assets/bgm/radio_summertime_accel.mp3"],"bgm/radio_curiosity":["assets/bgm/radio_curiosity.ogg","assets/bgm/radio_curiosity.mp3"],"bgm/radio_shibuya_fm":["assets/bgm/radio_shibuya_fm.ogg","assets/bgm/radio_shibuya_fm.mp3"],"bgm/radio_tokyo_synth":["assets/bgm/radio_tokyo_synth.ogg","assets/bgm/radio_tokyo_synth.mp3"],"bgm/radio_shinjuku_rock":["assets/bgm/radio_shinjuku_rock.ogg","assets/bgm/radio_shinjuku_rock.mp3"],"bgm/radio_akiba_lofi":["assets/bgm/radio_akiba_lofi.ogg","assets/bgm/radio_akiba_lofi.mp3"],"bgm/title_theme":["assets/bgm/title_theme.ogg","assets/bgm/title_theme.mp3"]};class bx{ctx=null;masterGain=null;buffers=new Map;preloadStarted=!1;noiseBuffer=null;engineBufSource=null;engineOsc=null;engineFilter=null;engineGain=null;engineProfile=null;radioLoop=null;radioNoiseSource=null;radioNoiseGain=null;menuBgmLoop=null;ambienceLoop=null;sirenLoop=null;trainLoop=null;volume=.6;stationIndex=0;radioStep=0;radioTimer=0;lastCollisionMs=0;lastPoliceRadioMs=0;unlock(){!this.ctx&&typeof AudioContext<"u"&&(this.ctx=new AudioContext,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.volume,this.masterGain.connect(this.ctx.destination),this.noiseBuffer=this.createWhiteNoiseBuffer(this.ctx,2)),this.ctx&&this.ctx.state==="suspended"&&this.ctx.resume(),this.ctx&&!this.preloadStarted&&(this.preloadStarted=!0,this.preloadAssets())}async preloadAssets(){if(!this.ctx||typeof fetch>"u")return;const e=Object.entries(Ex);await Promise.allSettled(e.map(async([t,n])=>{if(this.buffers.has(t)||!this.ctx)return;const i=Array.isArray(n)?n:[n];for(const r of i)try{const o=await fetch(r);if(!o.ok)continue;const a=await o.arrayBuffer(),l=await this.ctx.decodeAudioData(a);this.buffers.set(t,l);return}catch{}}))}setVolume(e){this.volume=Math.max(0,Math.min(1,e)),this.masterGain&&(this.masterGain.gain.value=this.volume)}getCurrentStation(){return Qs[this.stationIndex]}cycleRadioStation(){return this.stationIndex=(this.stationIndex+1)%Qs.length,this.radioStep=0,this.radioTimer=0,this.stopRadioLoop(),this.playBufferOrFallback("sfx/radio_static",.25,()=>this.playProceduralNoiseBurst(.18,1200,.14)),this.getCurrentStation()}selectRadioStation(e){return e<0||e>=Qs.length?this.getCurrentStation():(this.stationIndex!==e&&(this.stationIndex=e,this.radioStep=0,this.radioTimer=0,this.stopRadioLoop(),this.playBufferOrFallback("sfx/radio_static",.25,()=>this.playProceduralNoiseBurst(.18,1200,.14))),this.getCurrentStation())}selectRandomRadioStation(e=Math.random){const t=Qs.length-1;if(t<=0)return this.getCurrentStation();const n=1+Math.floor(e()*t)%t;return this.stationIndex=n,this.radioStep=0,this.radioTimer=0,this.stopRadioLoop(),this.getCurrentStation()}playShot(e="pistol"){if(!this.ctx||!this.masterGain)return;if(e==="fist"){this.playProceduralNoiseBurst(.08,700,.14);return}const n={pistol:"sfx/shot_pistol",dual_pistol:"sfx/shot_pistol",smg:"sfx/shot_smg",shotgun:"sfx/shot_shotgun",rocket:"sfx/shot_rocket",flamethrower:"sfx/shot_flame",grenade:"sfx/shot_pistol",molotov:"sfx/shot_flame"}[e]??"sfx/shot_pistol";this.playBufferOrFallback(n,.34,()=>{if(!this.ctx||!this.masterGain)return;const i=this.ctx.currentTime,r=this.ctx.createOscillator(),o=this.ctx.createGain();r.type="sawtooth",r.frequency.setValueAtTime(e==="shotgun"?140:220,i),r.frequency.exponentialRampToValueAtTime(45,i+.09),o.gain.setValueAtTime(.25,i),o.gain.exponentialRampToValueAtTime(.001,i+.09),r.connect(o).connect(this.masterGain),r.start(i),r.stop(i+.1)})}playExplosion(e=0){if(!this.ctx||!this.masterGain)return;const t=Math.max(.12,1-Math.min(80,e)/85);this.playBufferOrFallback("sfx/explosion",.55*t,()=>{if(!this.ctx||!this.masterGain)return;const n=this.ctx.currentTime,i=this.ctx.createOscillator(),r=this.ctx.createGain();i.type="triangle",i.frequency.setValueAtTime(110,n),i.frequency.exponentialRampToValueAtTime(28,n+.35),r.gain.setValueAtTime(.5*t,n),r.gain.exponentialRampToValueAtTime(.001,n+.35),i.connect(r).connect(this.masterGain),i.start(n),i.stop(n+.36)})}playCollision(e=8){if(!this.ctx||!this.masterGain)return;const t=Date.now();if(t-this.lastCollisionMs<85)return;this.lastCollisionMs=t;const n=Math.max(.15,Math.min(1,e/22));this.playBufferOrFallback("sfx/collision",.38*n,()=>this.playProceduralNoiseBurst(.15,420,.28*n),.85+n*.25)}playPickup(){!this.ctx||!this.masterGain||this.playBufferOrFallback("sfx/pickup",.32,()=>{if(!this.ctx||!this.masterGain)return;const e=this.ctx.currentTime,t=this.ctx.createOscillator(),n=this.ctx.createGain();t.type="sine",t.frequency.setValueAtTime(587.33,e),t.frequency.setValueAtTime(880,e+.08),n.gain.setValueAtTime(.22,e),n.gain.exponentialRampToValueAtTime(.001,e+.2),t.connect(n).connect(this.masterGain),t.start(e),t.stop(e+.21)})}playUiClick(){!this.ctx||!this.masterGain||this.playBufferOrFallback("sfx/ui_click",.26,()=>{if(!this.ctx||!this.masterGain)return;const e=this.ctx.currentTime,t=this.ctx.createOscillator(),n=this.ctx.createGain();t.type="triangle",t.frequency.setValueAtTime(900,e),t.frequency.exponentialRampToValueAtTime(500,e+.05),n.gain.setValueAtTime(.18,e),n.gain.exponentialRampToValueAtTime(.001,e+.05),t.connect(n).connect(this.masterGain),t.start(e),t.stop(e+.06)})}playPoliceRadio(){if(!this.ctx||!this.masterGain)return;const e=Date.now();e-this.lastPoliceRadioMs<2500||(this.lastPoliceRadioMs=e,this.playBufferOrFallback("sfx/police_radio_squelch",.3,()=>this.playProceduralNoiseBurst(.25,1350,.16)))}startMenuBgm(){if(!this.ctx||!this.masterGain)return;const e=this.buffers.get("bgm/title_theme");if(!e||this.menuBgmLoop)return;const t=this.ctx.createBufferSource();t.buffer=e,t.loop=!0;const n=this.ctx.createGain();n.gain.value=.22,t.connect(n).connect(this.masterGain),t.start(),this.menuBgmLoop={key:"bgm/title_theme",source:t,gain:n}}stopMenuBgm(){if(this.menuBgmLoop){try{this.menuBgmLoop.source.stop(),this.menuBgmLoop.source.disconnect(),this.menuBgmLoop.gain.disconnect()}catch{}this.menuBgmLoop=null}}updateEngine(e,t,n=1,i=.016,r){if(!(!this.ctx||!this.masterGain))if(e){const o=Xh(r),a=`sfx/engine_${o}`,l=this.buffers.get(a);this.engineProfile!==o&&(this.stopEngineNodes(),this.engineProfile=o),(!this.engineFilter||!this.engineGain)&&(this.engineFilter=this.ctx.createBiquadFilter(),this.engineFilter.type="lowpass",this.engineGain=this.ctx.createGain(),this.engineGain.gain.value=l?.16:.06,this.engineFilter.connect(this.engineGain).connect(this.masterGain),l?(this.engineBufSource=this.ctx.createBufferSource(),this.engineBufSource.buffer=l,this.engineBufSource.loop=!0,this.engineBufSource.connect(this.engineFilter),this.engineBufSource.start()):(this.engineOsc=this.ctx.createOscillator(),this.engineOsc.type="sawtooth",this.engineOsc.connect(this.engineFilter),this.engineOsc.start()));const{pitchHz:c,cutoffHz:h,playbackRate:u}=wx(t,n,r);this.engineBufSource?this.engineBufSource.playbackRate.setTargetAtTime(u,this.ctx.currentTime,.05):this.engineOsc&&this.engineOsc.frequency.setTargetAtTime(c,this.ctx.currentTime,.05),this.engineFilter.frequency.setTargetAtTime(h,this.ctx.currentTime,.05),this.updateCarRadio(i)}else this.stopEngineNodes(),this.stopRadioLoop()}updateSpatialAmbience(e){if(!this.ctx||!this.masterGain)return;if(!e.inGame){this.stopAmbienceAndSpatial();return}const t=this.buffers.get("sfx/city_ambience");if(t){const n=e.inVehicle?.04:.11;this.ambienceLoop?this.ambienceLoop.gain.gain.setTargetAtTime(n,this.ctx.currentTime,.15):this.ambienceLoop=this.startSimpleLoop("sfx/city_ambience",t,n)}if(e.sirenType!=="none"&&e.sirenDistance<65){const n=e.sirenType==="ambulance"?"sfx/siren_ambulance_jp":"sfx/siren_police_jp",i=this.buffers.get(n),r=Math.max(0,1-e.sirenDistance/65)*.22;i&&(!this.sirenLoop||this.sirenLoop.key!==n?(this.stopLoopHandle(this.sirenLoop),this.sirenLoop=this.startSimpleLoop(n,i,r)):this.sirenLoop.gain.gain.setTargetAtTime(r,this.ctx.currentTime,.08))}else this.sirenLoop&&(this.stopLoopHandle(this.sirenLoop),this.sirenLoop=null);if(e.trainActive&&e.trainSpeed>.5&&e.trainDistance<70){const n=this.buffers.get("sfx/train_loop"),i=Math.max(0,1-e.trainDistance/70)*.24*Math.min(1,e.trainSpeed/12);n&&(this.trainLoop?this.trainLoop.gain.gain.setTargetAtTime(i,this.ctx.currentTime,.1):this.trainLoop=this.startSimpleLoop("sfx/train_loop",n,i))}else this.trainLoop&&(this.stopLoopHandle(this.trainLoop),this.trainLoop=null)}stopAllGameLoops(){this.stopEngineNodes(),this.stopRadioLoop(),this.stopAmbienceAndSpatial()}updateCarRadio(e){if(!this.ctx||!this.masterGain)return;const t=this.getCurrentStation();if(t.id==="off"){this.stopRadioLoop();return}const n=t.assetKey?this.buffers.get(t.assetKey):void 0;if(n){if(!this.radioLoop||this.radioLoop.key!==t.assetKey){this.stopRadioLoop();const i=this.ctx.createBufferSource();i.buffer=n,i.loop=!0;const r=this.ctx.createBiquadFilter();r.type="bandpass",r.frequency.value=1150,r.Q.value=.75;const o=this.ctx.createGain();if(o.gain.value=.2,i.connect(r).connect(o).connect(this.masterGain),i.start(),this.radioLoop={key:t.assetKey??t.id,source:i,gain:o,filter:r},this.noiseBuffer){const a=this.ctx.createBufferSource();a.buffer=this.noiseBuffer,a.loop=!0;const l=this.ctx.createGain();l.gain.value=.012,a.connect(l).connect(r),a.start(),this.radioNoiseSource=a,this.radioNoiseGain=l}}return}if(t.notesHz.length>0){const i=60/t.tempoBpm/2;if(this.radioTimer+=e,this.radioTimer>=i){this.radioTimer-=i;const r=t.notesHz[this.radioStep%t.notesHz.length];this.radioStep++;const o=this.ctx.currentTime,a=this.ctx.createOscillator(),l=this.ctx.createBiquadFilter();l.type="bandpass",l.frequency.value=1200;const c=this.ctx.createGain();a.type="triangle",a.frequency.setValueAtTime(r,o),c.gain.setValueAtTime(.06,o),c.gain.exponentialRampToValueAtTime(.001,o+i*.9),a.connect(l).connect(c).connect(this.masterGain),a.start(o),a.stop(o+i*.95)}}}playBufferOrFallback(e,t,n,i=1){if(!this.ctx||!this.masterGain)return;const r=this.buffers.get(e);if(r){const o=this.ctx.createBufferSource();o.buffer=r,o.playbackRate.value=i;const a=this.ctx.createGain();a.gain.value=t,o.connect(a).connect(this.masterGain),o.start()}else n()}playProceduralNoiseBurst(e,t,n){if(!this.ctx||!this.masterGain||!this.noiseBuffer)return;const i=this.ctx.currentTime,r=this.ctx.createBufferSource();r.buffer=this.noiseBuffer;const o=this.ctx.createBiquadFilter();o.type="bandpass",o.frequency.value=t,o.Q.value=1;const a=this.ctx.createGain();a.gain.setValueAtTime(n,i),a.gain.exponentialRampToValueAtTime(.001,i+e),r.connect(o).connect(a).connect(this.masterGain),r.start(i),r.stop(i+e+.01)}createWhiteNoiseBuffer(e,t){const n=Math.floor(e.sampleRate*t),i=e.createBuffer(1,n,e.sampleRate),r=i.getChannelData(0);for(let o=0;o<n;o++)r[o]=Math.random()*2-1;return i}startSimpleLoop(e,t,n){const i=this.ctx.createBufferSource();i.buffer=t,i.loop=!0;const r=this.ctx.createGain();return r.gain.value=n,i.connect(r).connect(this.masterGain),i.start(),{key:e,source:i,gain:r}}stopLoopHandle(e){if(e)try{e.source.stop(),e.source.disconnect(),e.filter?.disconnect(),e.gain.disconnect()}catch{}}stopEngineNodes(){try{this.engineBufSource?.stop(),this.engineBufSource?.disconnect(),this.engineOsc?.stop(),this.engineOsc?.disconnect(),this.engineFilter?.disconnect(),this.engineGain?.disconnect()}catch{}this.engineBufSource=null,this.engineOsc=null,this.engineFilter=null,this.engineGain=null,this.engineProfile=null}stopRadioLoop(){if(this.stopLoopHandle(this.radioLoop),this.radioLoop=null,this.radioNoiseSource){try{this.radioNoiseSource.stop(),this.radioNoiseSource.disconnect(),this.radioNoiseGain?.disconnect()}catch{}this.radioNoiseSource=null,this.radioNoiseGain=null}}stopAmbienceAndSpatial(){this.stopLoopHandle(this.ambienceLoop),this.ambienceLoop=null,this.stopLoopHandle(this.sirenLoop),this.sirenLoop=null,this.stopLoopHandle(this.trainLoop),this.trainLoop=null}}const Yc="urban25d_v1_",Tx={name:"Player1",colorIndex:0,lastMapId:"shibuya"},Ax={masterVolume:.7,seVolume:.8,bgmVolume:.5,quality:"medium",mobileControlMode:"single_stick",joystickSensitivity:1},Cx={totalMatches:0,totalKills:0,highScores:{}};class Rx{readJson(e,t){try{const n=localStorage.getItem(Yc+e);return n?{...structuredClone(t),...JSON.parse(n)}:structuredClone(t)}catch{return structuredClone(t)}}writeJson(e,t){try{localStorage.setItem(Yc+e,JSON.stringify(t))}catch{}}loadProfile(){return this.readJson("profile",Tx)}saveProfile(e){this.writeJson("profile",e)}loadSettings(){return this.readJson("settings",Ax)}saveSettings(e){this.writeJson("settings",e)}loadStats(){return this.readJson("stats",Cx)}recordMatchResult(e,t,n){const i=this.loadStats();i.totalMatches+=1,i.totalKills+=n;const r=i.highScores[e]??0;return t>r&&(i.highScores[e]=t),this.writeJson("stats",i),i}}function Px(s){const e=s.split(/\r?\n/).map(n=>n.trim()).filter(n=>n.length>0);if(e.length<=1)return[];const t=[];for(let n=1;n<e.length;n++){const i=e[n].split(",").map(r=>r.trim());i.length<9||t.push({assetPath:i[0],category:i[1],sourceName:i[2],sourceUrl:i[3],author:i[4],licenseType:i[5],attributionRequired:i[6].toLowerCase()==="true",modificationAllowed:i[7].toLowerCase()==="true",notes:i.slice(8).join(",")})}return t}function Ix(s,e){const t=[];for(const n of e){if(n.id===s.id||!n.alive||n.invisTimer>0)continue;const i=n.x-s.x,r=n.y-s.y;t.push({id:n.id,angleRad:Math.atan2(r,i),distanceMeters:Math.hypot(i,r),colorHex:bn[n.colorIndex%bn.length],isTagTarget:n.isTagTarget})}return t}function Dx(s,e,t,n,i=6){const o=(t?1.1:.7)*Pt.tileSizeMeters;return n.map(a=>{const l=s+o*Math.cos(a.angleRad),c=e+o*Math.sin(a.angleRad);let h=1,u=1;if(a.distanceMeters<i){const d=Math.max(0,a.distanceMeters/Math.max(.001,i));h=Math.max(.15,d),u=.55+.45*d}return{...a,worldX:l,worldY:c,alpha:h,scale:u}})}function Lx(s,e){const t=[];for(const n of e)n.id===s||!n.alive||n.invisTimer>0||t.push({id:n.id,name:n.name,worldX:n.x,worldY:n.y+(n.inVehicle?1.4:.9),worldZ:n.z,colorHex:bn[n.colorIndex%bn.length],inVehicle:n.inVehicle});return t}function Ux(s,e){const t=s.targetScore-s.displayScore;if(t===0)return;const n=Math.min(1,e*12),i=Math.sign(t)*Math.max(1,Math.ceil(Math.abs(t)*n));s.displayScore+=Math.abs(i)>Math.abs(t)?t:i}class $c{states=new Map;setTargetScore(e,t){let n=this.states.get(e);n?n.targetScore=t:(n={targetScore:t,displayScore:0},this.states.set(e,n))}snapScore(e,t){this.states.set(e,{targetScore:t,displayScore:t})}getDisplayScore(e){return this.states.get(e)?.displayScore??0}update(e){for(const t of this.states.values())Ux(t,e)}}function Nx(s,e=100){return s<=0||e<=0?0:Math.max(0,Math.min(5,Math.ceil(s/e*5)))}function Fx(s,e){if(e&&e.vehicleWeapon){const n={machine_gun:"Vehicle Machine Guns",oil_slick:"Oil Slick",mine:"Vehicle Mine",car_bomb:"Car Bomb"};return{weaponKey:e.vehicleWeapon,label:n[e.vehicleWeapon]??e.vehicleWeapon,ammoText:Number.isFinite(e.vehicleWeaponAmmo)?`${Math.max(0,Math.floor(e.vehicleWeaponAmmo))}`:"∞",isVehicleWeapon:!0}}const t=Ii[s.id];return{weaponKey:s.id,label:t.name,ammoText:Number.isFinite(s.ammo)?`${Math.max(0,Math.floor(s.ammo))}`:"∞",isVehicleWeapon:!1}}function kx(s){if(!s.alive)return[];const e=[];return s.armor>0&&e.push({type:"armor",label:"Armor",color:"#38bdf8",symbol:"🛡",valueText:`${Math.round(s.armor)}`}),s.doubleDamageTimer>0&&e.push({type:"double_damage",label:"Double Damage",color:"#22c55e",symbol:"✚"}),s.fastReloadTimer>0&&e.push({type:"fast_reload",label:"Fast Reload",color:"#ef4444",symbol:"✚"}),s.electroTimer>0&&e.push({type:"electro",label:"ElectroFingers",color:"#67e8f9",symbol:"⚡"}),s.invulnTimer>0&&e.push({type:"invuln",label:"Invulnerability",color:"#facc15",symbol:"★"}),s.invisTimer>0&&e.push({type:"invis",label:"Invisibility",color:"#cbd5e1",symbol:"👻"}),s.guardCount>0&&e.push({type:"gang",label:"Gang",color:"#a855f7",symbol:"👥",valueText:`${s.guardCount}`}),e}class Kc{visibleTimerSec=0;initialized=!1;triggeredMilestones=new Set;milestonesSec;displayDurationSec;constructor(e=[600,300,120,60,30,10],t=10){this.milestonesSec=e,this.displayDurationSec=t}update(e,t){if(e===null){this.visibleTimerSec=0;return}if(!this.initialized){this.initialized=!0,this.visibleTimerSec=this.displayDurationSec;for(const n of this.milestonesSec)e<=n&&this.triggeredMilestones.add(n);return}for(const n of this.milestonesSec)!this.triggeredMilestones.has(n)&&e<=n&&(this.triggeredMilestones.add(n),this.visibleTimerSec=this.displayDurationSec);this.visibleTimerSec>0&&(this.visibleTimerSec=Math.max(0,this.visibleTimerSec-t))}triggerCheckpoint(){this.visibleTimerSec=this.displayDurationSec}isVisible(){return this.visibleTimerSec>0}formatTime(e){if(e===null)return"ENDLESS";const t=Math.max(0,Math.floor(e)),n=Math.floor(t/60),i=t%60;return`${String(n).padStart(2,"0")}:${String(i).padStart(2,"0")}`}}class jc{vehicleBanner=null;centerNotices=[];chatMessages=[];wastedVisible=!1;nextId=1;showVehicleBanner(e,t=2.6){this.vehicleBanner={text:e,ttl:t}}pushCenterNotice(e,t,n=4){this.centerNotices.unshift({id:this.nextId++,text:e,kind:t,ttl:n}),this.centerNotices.length>4&&(this.centerNotices.length=4)}setWasted(e){this.wastedVisible=e}pushChatMessage(e,t,n,i,r=8){const o=i.trim();o&&(this.chatMessages.push({id:this.nextId++,senderId:e,senderName:t,colorHex:n,text:o,ttl:r}),this.chatMessages.length>6&&this.chatMessages.shift())}update(e){this.vehicleBanner&&(this.vehicleBanner.ttl-=e,this.vehicleBanner.ttl<=0&&(this.vehicleBanner=null));for(let t=this.centerNotices.length-1;t>=0;t--)this.centerNotices[t].ttl-=e,this.centerNotices[t].ttl<=0&&this.centerNotices.splice(t,1);for(let t=this.chatMessages.length-1;t>=0;t--)this.chatMessages[t].ttl-=e,this.chatMessages[t].ttl<=0&&this.chatMessages.splice(t,1)}getLayoutState(){return{vehicleBanner:this.vehicleBanner?{...this.vehicleBanner}:null,centerNotices:this.centerNotices.map(e=>({...e})),wastedVisible:this.wastedVisible,chatMessages:this.chatMessages.map(e=>({...e}))}}}const qh=32;function Zc(s,e){return e==="kill_weapon"||e==="kill_bomb"||s>=2e3?{topColor:"#fef08a",bottomColor:"#ef4444",scaleMultiplier:1.25}:e==="kill_ram"||s>=1e3?{topColor:"#ffffff",bottomColor:"#84cc16",scaleMultiplier:1.15}:e==="vehicle_destroy"||s>=250?{topColor:"#f8fafc",bottomColor:"#94a3b8",scaleMultiplier:1}:e==="vehicle_hit"||s>=100?{topColor:"#fef08a",bottomColor:"#38bdf8",scaleMultiplier:.9}:e==="carjack"||s>=50?{topColor:"#ffffff",bottomColor:"#bae6fd",scaleMultiplier:.95}:{topColor:"#86efac",bottomColor:"#22c55e",scaleMultiplier:.6}}function Ox(s){const e=1-s;return 1-e*e*e}class Jc{capacity=qh;slots=[];nextSeq=1;constructor(){const e=Zc(1,"minor_hit");for(let t=0;t<this.capacity;t++)this.slots.push({active:!1,seq:0,x:0,y:0,z:0,amount:0,category:"minor_hit",elapsed:0,duration:.95,scale:.6,alpha:.95,style:e})}get activeCount(){let e=0;for(const t of this.slots)t.active&&e++;return e}spawn(e,t,n,i,r,o=.95){let a=this.slots.find(l=>!l.active);if(!a){a=this.slots[0];for(let l=1;l<this.slots.length;l++)this.slots[l].seq<a.seq&&(a=this.slots[l])}a.active=!0,a.seq=this.nextSeq++,a.x=e,a.y=t,a.z=n,a.amount=i,a.category=r,a.elapsed=0,a.duration=Math.max(.8,Math.min(1.1,o)),a.scale=.6,a.alpha=.95,a.style=Zc(i,r)}update(e){for(const t of this.slots){if(!t.active)continue;t.elapsed+=e;const n=t.elapsed/t.duration;if(n>=1){t.active=!1;continue}const i=.6,r=2.7;if(n<=.25){const o=Ox(n/.25);t.scale=i+(r-i)*o}else t.scale=r;if(n<=.35)t.alpha=.95;else{const o=(n-.35)/.65;t.alpha=Math.max(0,.55*(1-o))}}}getActiveItems(){return this.slots.filter(e=>e.active)}}function Bx(){const s=document.createElement("canvas");s.width=64,s.height=64;const e=s.getContext("2d");e.clearRect(0,0,64,64),e.beginPath(),e.moveTo(32,6),e.lineTo(54,54),e.lineTo(32,42),e.lineTo(10,54),e.closePath(),e.lineWidth=6,e.strokeStyle="#000000",e.stroke(),e.fillStyle="#ffffff",e.fill();const t=new ys(s);return t.magFilter=ct,t.minFilter=ct,t}function zx(s,e,t){const n=document.createElement("canvas");n.width=256,n.height=96;const i=n.getContext("2d");i.clearRect(0,0,256,96);const r=`${s}`;i.font='900 58px Impact, "Arial Black", sans-serif',i.textAlign="center",i.textBaseline="middle";const o=i.createLinearGradient(0,16,0,80);o.addColorStop(0,e),o.addColorStop(1,t),i.lineWidth=10,i.strokeStyle="#000000",i.strokeText(r,128,48),i.fillStyle=o,i.fillText(r,128,48);const a=new ys(n);return a.minFilter=Yt,a}function Hx(s,e){const t=document.createElement("canvas");t.width=256,t.height=48;const n=t.getContext("2d");n.clearRect(0,0,256,48),n.font="bold 26px system-ui, sans-serif",n.textAlign="center",n.textBaseline="middle",n.lineWidth=6,n.strokeStyle="#000000",n.strokeText(s,128,24),n.fillStyle=e,n.fillText(s,128,24);const i=new ys(t);return i.minFilter=Yt,i}class Vx{group=new dt;scoreSprites=[];scoreTexCache=new Map;arrowMeshes=[];arrowGeo=new tn(1.5,1.5);arrowTex;nameSprites=[];nameTexCache=new Map;constructor(){this.arrowTex=Bx();for(let e=0;e<qh;e++){const t=new _o({transparent:!0,depthTest:!1,depthWrite:!1}),n=new sc(t);n.visible=!1,n.renderOrder=30,this.scoreSprites.push(n),this.group.add(n)}for(let e=0;e<8;e++){const t=new xt({map:this.arrowTex,transparent:!0,depthTest:!1,depthWrite:!1}),n=new Ve(this.arrowGeo,t);n.rotation.x=-Math.PI/2,n.visible=!1,n.renderOrder=25,this.arrowMeshes.push(n),this.group.add(n)}for(let e=0;e<8;e++){const t=new _o({transparent:!0,depthTest:!1,depthWrite:!1}),n=new sc(t);n.visible=!1,n.renderOrder=26,this.nameSprites.push(n),this.group.add(n)}}sync(e,t,n){const i=e.getActiveItems();for(let r=0;r<this.scoreSprites.length;r++){const o=this.scoreSprites[r],a=i[r];if(!a){o.visible=!1;continue}const l=`${a.amount}_${a.style.topColor}_${a.style.bottomColor}`;let c=this.scoreTexCache.get(l);c||(c=zx(a.amount,a.style.topColor,a.style.bottomColor),this.scoreTexCache.set(l,c));const h=o.material;h.map!==c&&(h.map=c,h.needsUpdate=!0),h.opacity=a.alpha;const u=a.z+1.2+a.scale*1.4;o.position.set(a.x,u,a.y);const d=3.2*a.scale*a.style.scaleMultiplier,p=1.2*a.scale*a.style.scaleMultiplier;o.scale.set(d,p,1),o.visible=!0}for(let r=0;r<this.arrowMeshes.length;r++){const o=this.arrowMeshes[r],a=t[r];if(!a){o.visible=!1;continue}const l=o.material;l.color.set(a.colorHex),l.opacity=a.alpha,o.position.set(a.worldX,.45,a.worldY),o.rotation.z=-a.angleRad-Math.PI/2,o.scale.setScalar(a.scale),o.visible=!0}for(let r=0;r<this.nameSprites.length;r++){const o=this.nameSprites[r],a=n[r];if(!a){o.visible=!1;continue}const l=`${a.name}_${a.colorHex}`;let c=this.nameTexCache.get(l);c||(c=Hx(a.name,a.colorHex),this.nameTexCache.set(l,c));const h=o.material;h.map!==c&&(h.map=c,h.needsUpdate=!0),o.position.set(a.worldX,a.worldZ+.5,a.worldY),o.scale.set(4.5,.85,1),o.visible=!0}}}function Gx(s,e,t){const n=s.getRankedCombatants(),i=s.getWinner(),r=i?.id===e?"YOU WIN!":"YOU LOSE!",o=n.map((c,h)=>({rank:h+1,id:c.id,name:c.name,colorHex:t[c.id]??"#38bdf8",kills:c.kills,deaths:c.deaths,score:c.score})),a=n.map(c=>({id:c.id,name:c.name,colorHex:t[c.id]??"#38bdf8"})),l=n.map(c=>{const h={};for(const u of n)h[u.id]=s.killsMatrix[c.id]?.[u.id]??0;return{killerId:c.id,killerName:c.name,colorHex:t[c.id]??"#38bdf8",killsByTarget:h}});return{outcomeLabel:r,winnerName:i?.name??"-",fragsRows:o,killsMatrix:l,columns:a}}const Wx=`asset_path,category,source_name,source_url,author,license_type,attribution_required,modification_allowed,notes
procedural/vehicles/taxi_jp,vehicle,Procedural Sprite Stack,-,Project Team,Original,false,true,Tokyo Taxi 6-layer stack
procedural/vehicles/yamanote_e235,vehicle,Procedural Sprite Stack,-,Project Team,Original,false,true,Yamanote Line E235 circular train
procedural/props/tokyo_street,prop,Procedural Tokyo Props,-,Project Team,Original,false,true,Streetlights and vending machines
procedural/audio/synth_se,se,Web Audio API Procedural,-,Project Team,Original,false,true,Gunshot / explosion / engine modulation
procedural/audio/car_radio,bgm,Web Audio API Synth Radio,-,Project Team,Original,false,true,3 procedural radio channels
threejs/core,engine,Three.js,https://threejs.org/,Three.js Authors,MIT,true,true,3D WebGL renderer
dimforge/rapier2d-compat,physics,Rapier2D,https://rapier.rs/,Dimforge,Apache-2.0,true,true,Single-thread WASM physics
fflate/core,net,fflate,https://github.com/101arrowz/fflate,101arrowz,MIT,true,true,SDP Deflate compression
`;var Mt=Uint8Array,zt=Uint16Array,Ko=Int32Array,xr=new Mt([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),_r=new Mt([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),To=new Mt([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Yh=function(s,e){for(var t=new zt(31),n=0;n<31;++n)t[n]=e+=1<<s[n-1];for(var i=new Ko(t[30]),n=1;n<30;++n)for(var r=t[n];r<t[n+1];++r)i[r]=r-t[n]<<5|n;return{b:t,r:i}},$h=Yh(xr,2),Kh=$h.b,Ao=$h.r;Kh[28]=258,Ao[258]=28;var jh=Yh(_r,0),Xx=jh.b,Qc=jh.r,Co=new zt(32768);for(var lt=0;lt<32768;++lt){var Nn=(lt&43690)>>1|(lt&21845)<<1;Nn=(Nn&52428)>>2|(Nn&13107)<<2,Nn=(Nn&61680)>>4|(Nn&3855)<<4,Co[lt]=((Nn&65280)>>8|(Nn&255)<<8)>>1}var hn=(function(s,e,t){for(var n=s.length,i=0,r=new zt(e);i<n;++i)s[i]&&++r[s[i]-1];var o=new zt(e);for(i=1;i<e;++i)o[i]=o[i-1]+r[i-1]<<1;var a;if(t){a=new zt(1<<e);var l=15-e;for(i=0;i<n;++i)if(s[i])for(var c=i<<4|s[i],h=e-s[i],u=o[s[i]-1]++<<h,d=u|(1<<h)-1;u<=d;++u)a[Co[u]>>l]=c}else for(a=new zt(n),i=0;i<n;++i)s[i]&&(a[i]=Co[o[s[i]-1]++]>>15-s[i]);return a}),Gn=new Mt(288);for(var lt=0;lt<144;++lt)Gn[lt]=8;for(var lt=144;lt<256;++lt)Gn[lt]=9;for(var lt=256;lt<280;++lt)Gn[lt]=7;for(var lt=280;lt<288;++lt)Gn[lt]=8;var xs=new Mt(32);for(var lt=0;lt<32;++lt)xs[lt]=5;var qx=hn(Gn,9,0),Yx=hn(Gn,9,1),$x=hn(xs,5,0),Kx=hn(xs,5,1),Aa=function(s){for(var e=s[0],t=1;t<s.length;++t)s[t]>e&&(e=s[t]);return e},en=function(s,e,t){var n=e/8|0;return(s[n]|s[n+1]<<8)>>(e&7)&t},Ca=function(s,e){var t=e/8|0;return(s[t]|s[t+1]<<8|s[t+2]<<16)>>(e&7)},jo=function(s){return(s+7)/8|0},vr=function(s,e,t){return(e==null||e<0)&&(e=0),(t==null||t>s.length)&&(t=s.length),new Mt(s.subarray(e,t))},jx=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],rn=function(s,e,t){var n=new Error(e||jx[s]);if(n.code=s,Error.captureStackTrace&&Error.captureStackTrace(n,rn),!t)throw n;return n},Zx=function(s,e,t,n){var i=s.length,r=0;if(!i||e.f&&!e.l)return t||new Mt(0);var o=!t,a=o||e.i!=2,l=e.i;o&&(t=new Mt(i*3));var c=function(Re){var Ae=t.length;if(Re>Ae){var ze=new Mt(Math.max(Ae*2,Re));ze.set(t),t=ze}},h=e.f||0,u=e.p||0,d=e.b||0,p=e.l,g=e.d,x=e.m,m=e.n,f=i*8;do{if(!p){h=en(s,u,1);var S=en(s,u+1,3);if(u+=3,S)if(S==1)p=Yx,g=Kx,x=9,m=5;else if(S==2){var b=en(s,u,31)+257,T=en(s,u+10,15)+4,C=b+en(s,u+5,31)+1;u+=14;for(var v=new Mt(C),y=new Mt(19),A=0;A<T;++A)y[To[A]]=en(s,u+A*3,7);u+=T*3;for(var I=Aa(y),D=(1<<I)-1,U=hn(y,I,1),A=0;A<C;){var G=U[en(s,u,D)];u+=G&15;var M=G>>4;if(M<16)v[A++]=M;else{var H=0,Y=0;for(M==16?(Y=3+en(s,u,3),u+=2,H=v[A-1]):M==17?(Y=3+en(s,u,7),u+=3):M==18&&(Y=11+en(s,u,127),u+=7);Y--;)v[A++]=H}}var B=v.subarray(0,b),ne=v.subarray(b);x=Aa(B),m=Aa(ne),p=hn(B,x,1),g=hn(ne,m,1)}else rn(1);else{var M=jo(u)+4,_=s[M-4]|s[M-3]<<8,R=M+_;if(R>i){l&&rn(0);break}a&&c(d+_),t.set(s.subarray(M,R),d),e.b=d+=_,e.p=u=R*8,e.f=h;continue}if(u>f){l&&rn(0);break}}a&&c(d+131072);for(var re=(1<<x)-1,ae=(1<<m)-1,Me=u;;Me=u){var H=p[Ca(s,u)&re],$=H>>4;if(u+=H&15,u>f){l&&rn(0);break}if(H||rn(2),$<256)t[d++]=$;else if($==256){Me=u,p=null;break}else{var L=$-254;if($>264){var A=$-257,V=xr[A];L=en(s,u,(1<<V)-1)+Kh[A],u+=V}var J=g[Ca(s,u)&ae],Z=J>>4;J||rn(3),u+=J&15;var ne=Xx[Z];if(Z>3){var V=_r[Z];ne+=Ca(s,u)&(1<<V)-1,u+=V}if(u>f){l&&rn(0);break}a&&c(d+131072);var oe=d+L;if(d<ne){var he=r-ne,Se=Math.min(ne,oe);for(he+d<0&&rn(3);d<Se;++d)t[d]=n[he+d]}for(;d<oe;++d)t[d]=t[d-ne]}}e.l=p,e.p=Me,e.b=d,e.f=h,p&&(h=1,e.m=x,e.d=g,e.n=m)}while(!h);return d!=t.length&&o?vr(t,0,d):t.subarray(0,d)},vn=function(s,e,t){t<<=e&7;var n=e/8|0;s[n]|=t,s[n+1]|=t>>8},ls=function(s,e,t){t<<=e&7;var n=e/8|0;s[n]|=t,s[n+1]|=t>>8,s[n+2]|=t>>16},Ra=function(s,e){for(var t=[],n=0;n<s.length;++n)s[n]&&t.push({s:n,f:s[n]});var i=t.length,r=t.slice();if(!i)return{t:Jh,l:0};if(i==1){var o=new Mt(t[0].s+1);return o[t[0].s]=1,{t:o,l:1}}t.sort(function(R,b){return R.f-b.f}),t.push({s:-1,f:25001});var a=t[0],l=t[1],c=0,h=1,u=2;for(t[0]={s:-1,f:a.f+l.f,l:a,r:l};h!=i-1;)a=t[t[c].f<t[u].f?c++:u++],l=t[c!=h&&t[c].f<t[u].f?c++:u++],t[h++]={s:-1,f:a.f+l.f,l:a,r:l};for(var d=r[0].s,n=1;n<i;++n)r[n].s>d&&(d=r[n].s);var p=new zt(d+1),g=Ro(t[h-1],p,0);if(g>e){var n=0,x=0,m=g-e,f=1<<m;for(r.sort(function(b,T){return p[T.s]-p[b.s]||b.f-T.f});n<i;++n){var S=r[n].s;if(p[S]>e)x+=f-(1<<g-p[S]),p[S]=e;else break}for(x>>=m;x>0;){var M=r[n].s;p[M]<e?x-=1<<e-p[M]++-1:++n}for(;n>=0&&x;--n){var _=r[n].s;p[_]==e&&(--p[_],++x)}g=e}return{t:new Mt(p),l:g}},Ro=function(s,e,t){return s.s==-1?Math.max(Ro(s.l,e,t+1),Ro(s.r,e,t+1)):e[s.s]=t},eh=function(s){for(var e=s.length;e&&!s[--e];);for(var t=new zt(++e),n=0,i=s[0],r=1,o=function(l){t[n++]=l},a=1;a<=e;++a)if(s[a]==i&&a!=e)++r;else{if(!i&&r>2){for(;r>138;r-=138)o(32754);r>2&&(o(r>10?r-11<<5|28690:r-3<<5|12305),r=0)}else if(r>3){for(o(i),--r;r>6;r-=6)o(8304);r>2&&(o(r-3<<5|8208),r=0)}for(;r--;)o(i);r=1,i=s[a]}return{c:t.subarray(0,n),n:e}},cs=function(s,e){for(var t=0,n=0;n<e.length;++n)t+=s[n]*e[n];return t},Zh=function(s,e,t){var n=t.length,i=jo(e+2);s[i]=n&255,s[i+1]=n>>8,s[i+2]=s[i]^255,s[i+3]=s[i+1]^255;for(var r=0;r<n;++r)s[i+r+4]=t[r];return(i+4+n)*8},th=function(s,e,t,n,i,r,o,a,l,c,h){vn(e,h++,t),++i[256];for(var u=Ra(i,15),d=u.t,p=u.l,g=Ra(r,15),x=g.t,m=g.l,f=eh(d),S=f.c,M=f.n,_=eh(x),R=_.c,b=_.n,T=new zt(19),C=0;C<S.length;++C)++T[S[C]&31];for(var C=0;C<R.length;++C)++T[R[C]&31];for(var v=Ra(T,7),y=v.t,A=v.l,I=19;I>4&&!y[To[I-1]];--I);var D=c+5<<3,U=cs(i,Gn)+cs(r,xs)+o,G=cs(i,d)+cs(r,x)+o+14+3*I+cs(T,y)+2*T[16]+3*T[17]+7*T[18];if(l>=0&&D<=U&&D<=G)return Zh(e,h,s.subarray(l,l+c));var H,Y,B,ne;if(vn(e,h,1+(G<U)),h+=2,G<U){H=hn(d,p,0),Y=d,B=hn(x,m,0),ne=x;var re=hn(y,A,0);vn(e,h,M-257),vn(e,h+5,b-1),vn(e,h+10,I-4),h+=14;for(var C=0;C<I;++C)vn(e,h+3*C,y[To[C]]);h+=3*I;for(var ae=[S,R],Me=0;Me<2;++Me)for(var $=ae[Me],C=0;C<$.length;++C){var L=$[C]&31;vn(e,h,re[L]),h+=y[L],L>15&&(vn(e,h,$[C]>>5&127),h+=$[C]>>12)}}else H=qx,Y=Gn,B=$x,ne=xs;for(var C=0;C<a;++C){var V=n[C];if(V>255){var L=V>>18&31;ls(e,h,H[L+257]),h+=Y[L+257],L>7&&(vn(e,h,V>>23&31),h+=xr[L]);var J=V&31;ls(e,h,B[J]),h+=ne[J],J>3&&(ls(e,h,V>>5&8191),h+=_r[J])}else ls(e,h,H[V]),h+=Y[V]}return ls(e,h,H[256]),h+Y[256]},Jx=new Ko([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),Jh=new Mt(0),Qx=function(s,e,t,n,i,r){var o=r.z||s.length,a=new Mt(n+o+5*(1+Math.ceil(o/7e3))+i),l=a.subarray(n,a.length-i),c=r.l,h=(r.r||0)&7;if(e){h&&(l[0]=r.r>>3);for(var u=Jx[e-1],d=u>>13,p=u&8191,g=(1<<t)-1,x=r.p||new zt(32768),m=r.h||new zt(g+1),f=Math.ceil(t/3),S=2*f,M=function(F){return(s[F]^s[F+1]<<f^s[F+2]<<S)&g},_=new Ko(25e3),R=new zt(288),b=new zt(32),T=0,C=0,v=r.i||0,y=0,A=r.w||0,I=0;v+2<o;++v){var D=M(v),U=v&32767,G=m[D];if(x[U]=G,m[D]=U,A<=v){var H=o-v;if((T>7e3||y>24576)&&(H>423||!c)){h=th(s,l,0,_,R,b,C,y,I,v-I,h),y=T=C=0,I=v;for(var Y=0;Y<286;++Y)R[Y]=0;for(var Y=0;Y<30;++Y)b[Y]=0}var B=2,ne=0,re=p,ae=U-G&32767;if(H>2&&D==M(v-ae))for(var Me=Math.min(d,H)-1,$=Math.min(32767,v),L=Math.min(258,H);ae<=$&&--re&&U!=G;){if(s[v+B]==s[v+B-ae]){for(var V=0;V<L&&s[v+V]==s[v+V-ae];++V);if(V>B){if(B=V,ne=ae,V>Me)break;for(var J=Math.min(ae,V-2),Z=0,Y=0;Y<J;++Y){var oe=v-ae+Y&32767,he=x[oe],Se=oe-he&32767;Se>Z&&(Z=Se,G=oe)}}}U=G,G=x[U],ae+=U-G&32767}if(ne){_[y++]=268435456|Ao[B]<<18|Qc[ne];var Re=Ao[B]&31,Ae=Qc[ne]&31;C+=xr[Re]+_r[Ae],++R[257+Re],++b[Ae],A=v+B,++T}else _[y++]=s[v],++R[s[v]]}}for(v=Math.max(v,A);v<o;++v)_[y++]=s[v],++R[s[v]];h=th(s,l,c,_,R,b,C,y,I,v-I,h),c||(r.r=h&7|l[h/8|0]<<3,h-=7,r.h=m,r.p=x,r.i=v,r.w=A)}else{for(var v=r.w||0;v<o+c;v+=65535){var ze=v+65535;ze>=o&&(l[h/8|0]=c,ze=o),h=Zh(l,h+1,s.subarray(v,ze))}r.i=o}return vr(a,0,n+jo(h)+i)},e_=function(s,e,t,n,i){if(!i&&(i={l:1},e.dictionary)){var r=e.dictionary.subarray(-32768),o=new Mt(r.length+s.length);o.set(r),o.set(s,r.length),s=o,i.w=r.length}return Qx(s,e.level==null?6:e.level,e.mem==null?i.l?Math.ceil(Math.max(8,Math.min(13,Math.log(s.length)))*1.5):20:12+e.mem,t,n,i)};function t_(s,e){return e_(s,e||{},0,0)}function n_(s,e){return Zx(s,{i:2},e,e)}var nh=typeof TextEncoder<"u"&&new TextEncoder,Po=typeof TextDecoder<"u"&&new TextDecoder,i_=0;try{Po.decode(Jh,{stream:!0}),i_=1}catch{}var s_=function(s){for(var e="",t=0;;){var n=s[t++],i=(n>127)+(n>223)+(n>239);if(t+i>s.length)return{s:e,r:vr(s,t-1)};i?i==3?(n=((n&15)<<18|(s[t++]&63)<<12|(s[t++]&63)<<6|s[t++]&63)-65536,e+=String.fromCharCode(55296|n>>10,56320|n&1023)):i&1?e+=String.fromCharCode((n&31)<<6|s[t++]&63):e+=String.fromCharCode((n&15)<<12|(s[t++]&63)<<6|s[t++]&63):e+=String.fromCharCode(n)}};function r_(s,e){var t;if(nh)return nh.encode(s);for(var n=s.length,i=new Mt(s.length+(s.length>>1)),r=0,o=function(c){i[r++]=c},t=0;t<n;++t){if(r+5>i.length){var a=new Mt(r+8+(n-t<<1));a.set(i),i=a}var l=s.charCodeAt(t);l<128||e?o(l):l<2048?(o(192|l>>6),o(128|l&63)):l>55295&&l<57344?(l=65536+(l&1047552)|s.charCodeAt(++t)&1023,o(240|l>>18),o(128|l>>12&63),o(128|l>>6&63),o(128|l&63)):(o(224|l>>12),o(128|l>>6&63),o(128|l&63))}return vr(i,0,r)}function a_(s,e){var t;if(Po)return Po.decode(s);var n=s_(s),i=n.s,t=n.r;return t.length&&rn(8),i}function o_(s){let e="";for(let t=0;t<s.length;t++)e+=String.fromCharCode(s[t]);return btoa(e).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function l_(s){const e=s.replace(/-/g,"+").replace(/_/g,"/"),t=e.length%4===0?"":"=".repeat(4-e.length%4),n=atob(e+t),i=new Uint8Array(n.length);for(let r=0;r<n.length;r++)i[r]=n.charCodeAt(r);return i}function Qh(s){const e=r_(JSON.stringify(s)),t=t_(e,{level:9});return o_(t)}function eu(s){const e=l_(s.trim()),t=n_(e);return JSON.parse(a_(t))}function c_(s,e){return`${s.split("#")[0]}#offer=${e}`}function h_(s){return s.startsWith("#")?new URLSearchParams(s.slice(1)).get("offer"):null}const tu={iceServers:[{urls:"stun:stun.l.google.com:19302"}]};function nu(s,e=3e3){return s.iceGatheringState==="complete"?Promise.resolve():new Promise(t=>{const n=setTimeout(()=>{s.removeEventListener("icegatheringstatechange",i),t()},e),i=()=>{s.iceGatheringState==="complete"&&(clearTimeout(n),s.removeEventListener("icegatheringstatechange",i),t())};s.addEventListener("icegatheringstatechange",i)})}async function u_(){const s=new RTCPeerConnection(tu),e=s.createDataChannel("realtime_state",{ordered:!1,maxRetransmits:0}),t=s.createDataChannel("reliable_events",{ordered:!0});e.binaryType="arraybuffer";const n=await s.createOffer();await s.setLocalDescription(n),await nu(s);const i=s.localDescription;if(!i?.sdp)throw new Error("SDP offer generation failed");const r=Qh({type:"offer",sdp:i.sdp});return{session:{pc:s,stateChannel:e,eventChannel:t},offerToken:r}}async function d_(s,e){const t=eu(e);await s.setRemoteDescription(new RTCSessionDescription({type:"answer",sdp:t.sdp}))}async function f_(s,e){const t=new RTCPeerConnection(tu);let n=null,i=null;t.ondatachannel=c=>{c.channel.label==="realtime_state"?(n=c.channel,n.binaryType="arraybuffer"):c.channel.label==="reliable_events"&&(i=c.channel),n&&i&&e(n,i)};const r=eu(s);await t.setRemoteDescription(new RTCSessionDescription({type:"offer",sdp:r.sdp}));const o=await t.createAnswer();await t.setLocalDescription(o),await nu(t);const a=t.localDescription;if(!a?.sdp)throw new Error("SDP answer generation failed");const l=Qh({type:"answer",sdp:a.sdp});return{pc:t,answerToken:l}}const p_=12,Io=6,Do=12;function m_(s){const e=new ArrayBuffer(p_),t=new DataView(e);t.setUint32(0,s.seq>>>0,!0),t.setInt16(4,Math.round(Math.max(-1,Math.min(1,s.moveX))*1e4),!0),t.setInt16(6,Math.round(Math.max(-1,Math.min(1,s.moveY))*1e4),!0);const n=Math.atan2(Math.sin(s.aimAngle),Math.cos(s.aimAngle));return t.setInt16(8,Math.round(n/Math.PI*32767),!0),t.setUint16(10,s.actions&65535,!0),e}function g_(s){const e=new DataView(s);return{seq:e.getUint32(0,!0),moveX:e.getInt16(4,!0)/1e4,moveY:e.getInt16(6,!0)/1e4,aimAngle:e.getInt16(8,!0)/32767*Math.PI,actions:e.getUint16(10,!0)}}function x_(s,e){const t=new ArrayBuffer(Io+e.length*Do),n=new DataView(t);n.setUint32(0,s>>>0,!0),n.setUint16(4,e.length,!0);let i=Io;for(const r of e){n.setUint16(i,r.numericId&65535,!0),n.setUint8(i+2,r.kind&255),n.setUint8(i+3,Math.max(0,Math.min(255,Math.round(r.z)))),n.setUint16(i+4,Math.max(0,Math.min(65535,Math.round(r.x*10))),!0),n.setUint16(i+6,Math.max(0,Math.min(65535,Math.round(r.y*10))),!0);const o=(r.angle%(Math.PI*2)+Math.PI*2)%(Math.PI*2);n.setUint8(i+8,Math.round(o/(Math.PI*2)*255)&255),n.setInt8(i+9,Math.max(-127,Math.min(127,Math.round(r.vx*2)))),n.setInt8(i+10,Math.max(-127,Math.min(127,Math.round(r.vy*2)))),n.setUint8(i+11,r.flags&255),i+=Do}return t}function __(s){const e=new DataView(s),t=e.getUint32(0,!0),n=e.getUint16(4,!0),i=[];let r=Io;for(let o=0;o<n;o++)i.push({numericId:e.getUint16(r,!0),kind:e.getUint8(r+2),z:e.getUint8(r+3),x:e.getUint16(r+4,!0)/10,y:e.getUint16(r+6,!0)/10,angle:e.getUint8(r+8)/255*Math.PI*2,vx:e.getInt8(r+9)/2,vy:e.getInt8(r+10)/2,flags:e.getUint8(r+11)}),r+=Do;return{serverTick:t,entities:i}}function v_(s,e,t,n){const i=n*n;return s.filter(r=>{const o=r.x-e,a=r.y-t;return o*o+a*a<=i})}function y_(s){const e=new ArrayBuffer(s.length*4),t=new DataView(e);let n=0;for(const i of s)t.setUint16(n,Math.max(0,Math.min(65535,Math.round(i.x*10))),!0),t.setUint16(n+2,Math.max(0,Math.min(65535,Math.round(i.y*10))),!0),n+=4;return e}function M_(s){const e=new DataView(s),t=Math.floor(s.byteLength/4),n=[];let i=0;for(let r=0;r<t;r++)n.push({x:e.getUint16(i,!0)/10,y:e.getUint16(i+2,!0)/10}),i+=4;return n}const Zo=["compact","sedan","sports","truck","police","ambulance","firetruck","swat","train","bus","taxi","tv_van","agent_car","tank","apc","land_roamer","armed_land_roamer","gang_car"];function S_(s){return s===1||s>=10&&s<10+Zo.length}function w_(s){const e=s===1?0:s-10;return Zo[e]??"sedan"}function Lo(s){if(typeof s.numericId=="number")return s.numericId;const e=/(\d+)$/.exec(s.id);return e?1e3+Number(e[1]):1e3}function E_(s){const e=[];let t=1;for(const n of s.players.values())e.push({numericId:t++,kind:0,x:n.x,y:n.y,z:n.z,angle:n.angle,vx:n.vx,vy:n.vy,flags:(n.alive?1:0)|(n.vehicleId?2:0)});for(const n of s.vehicles.values()){const i=Math.max(0,Zo.indexOf(n.category)),r=i===0?1:10+i;e.push({numericId:Lo(n),kind:r,x:n.x,y:n.y,z:n.z,angle:n.angle,vx:n.vx,vy:n.vy,flags:(n.exploded?0:1)|(n.sirenActive?2:0)|(n.skidding?4:0)|(n.tireCoat&3)<<3})}return e}function b_(s,e){if(e.length===0)return;const t=Array.from(s.players.values()),n=new Map;for(const r of s.vehicles.values())n.set(Lo(r),r);const i=new Set;for(const r of e)if(S_(r.kind)){i.add(r.numericId);const o=w_(r.kind);let a=n.get(r.numericId);if(a)a.category!==o&&(a.category=o);else{const l=s.spawnVehicle(o,r.x,r.y,r.angle);s.vehicles.delete(l.id);const c=`veh_${r.numericId-1e3}`;l.id=c,l.numericId=r.numericId,s.vehicles.set(c,l),n.set(r.numericId,l),a=l}a.x=r.x,a.y=r.y,a.z=r.z,a.angle=r.angle,a.vx=r.vx,a.vy=r.vy,a.exploded=(r.flags&1)===0,a.sirenActive=(r.flags&2)!==0,a.skidding=(r.flags&4)!==0,a.tireCoat=r.flags>>3&3}for(const[r,o]of s.vehicles.entries())i.has(Lo(o))||s.vehicles.delete(r);for(const r of e)if(r.kind===0){const o=t[r.numericId-1];if(o)if(o.x=r.x,o.y=r.y,o.z=r.z,o.angle=r.angle,o.vx=r.vx,o.vy=r.vy,o.alive=(r.flags&1)!==0,!((r.flags&2)!==0))o.vehicleId=null;else{let l=o.vehicleId,c=1/0;for(const h of s.vehicles.values()){if(h.exploded)continue;const u=Math.hypot(h.x-o.x,h.y-o.y);u<c&&(c=u,l=h.id)}o.vehicleId=c<6?l:o.vehicleId}}}function Pa(s,e,t=0){const n=s.players.get(e)?.colorIndex??t;return bn[n%bn.length]}function T_(s){return{combatants:s.rules.combatants.map(e=>({id:e.id,score:e.score,kills:e.kills,deaths:e.deaths,tagTimeSec:e.tagTimeSec,isTagTarget:e.isTagTarget})),killsMatrix:s.rules.killsMatrix}}function A_(s,e){for(const t of e.combatants){const n=s.rules.combatants.find(i=>i.id===t.id);n&&(n.score=t.score,n.kills=t.kills,n.deaths=t.deaths,n.tagTimeSec=t.tagTimeSec,n.isTagTarget=t.isTagTarget)}if(e.killsMatrix)for(const[t,n]of Object.entries(e.killsMatrix))s.rules.killsMatrix[t]={...n};s.rules.forceFinish()}function C_(s,e){const t=Array.from(s.players.values());for(let n=0;n<t.length&&n<e.length;n++)t[n].x=e[n].x,t[n].y=e[n].y}function R_(s,e,t){const n=Math.atan2(Math.sin(e-s),Math.cos(e-s));return s+n*t}class ih{constructor(e=80){this.delayMs=e}buffer=[];pushSnapshot(e,t){const n=new Map;for(const i of t)n.set(i.numericId,i);this.buffer.push({timeMs:e,byId:n}),this.buffer.length>20&&this.buffer.shift()}sample(e){if(this.buffer.length===0)return[];const t=e-this.delayMs;if(t<=this.buffer[0].timeMs)return Array.from(this.buffer[0].byId.values());const n=this.buffer[this.buffer.length-1];if(t>=n.timeMs)return Array.from(n.byId.values());let i=this.buffer[0],r=n;for(let c=0;c<this.buffer.length-1;c++)if(this.buffer[c].timeMs<=t&&this.buffer[c+1].timeMs>=t){i=this.buffer[c],r=this.buffer[c+1];break}const o=Math.max(1,r.timeMs-i.timeMs),a=Math.max(0,Math.min(1,(t-i.timeMs)/o)),l=[];for(const[c,h]of r.byId){const u=i.byId.get(c);u?l.push({numericId:h.numericId,kind:h.kind,x:u.x+(h.x-u.x)*a,y:u.y+(h.y-u.y)*a,z:u.z+(h.z-u.z)*a,angle:R_(u.angle,h.angle,a),vx:u.vx+(h.vx-u.vx)*a,vy:u.vy+(h.vy-u.vy)*a,flags:h.flags}):l.push(h)}return l}}class P_{constructor(e){this.container=e,this.bindGlobalInputs()}storage=new Rx;input=new H0;audio=new bx;touchOverlay=new j0(this.input);renderer=null;scene=null;cameraCtrl=null;chunkRenderer=null;spriteRenderer=null;worldHudRenderer=null;scoreHud=new $c;timerHud=new Kc;noticeStack=new jc;floatingPool=new Jc;world=null;localPlayerId="p1";rafId=null;paused=!1;hostSessions=[];guestStateChannel=null;guestEventChannel=null;guestInterpolator=new ih(80);isGuest=!1;matchEndedSent=!1;lastRadioPressed=!1;lastInVehicle=!1;lastRadioSlotMask=0;hudLayer=null;overlayLayer=null;start(){const e=this.storage.loadSettings();e.controlPreset&&this.input.setPreset(e.controlPreset),this.touchOverlay.setControlMode(e.mobileControlMode);const t=h_(window.location.hash);t?this.showGuestJoinScreen(t):this.showTitleScreen()}bindGlobalInputs(){window.addEventListener("keydown",e=>{["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","Tab","AltLeft","AltRight"].includes(e.code)&&e.preventDefault(),this.input.handleKeyDown(e.code)}),window.addEventListener("keyup",e=>{this.input.handleKeyUp(e.code)}),window.addEventListener("resize",()=>{if(this.renderer&&this.cameraCtrl){const e=window.innerWidth,t=window.innerHeight;this.renderer.setSize(e,t),this.cameraCtrl.resize(e,t)}})}clearOverlay(){this.overlayLayer&&(this.overlayLayer.remove(),this.overlayLayer=null)}createOverlay(e){this.clearOverlay();const t=document.createElement("div");return t.className="screen-overlay",t.innerHTML=`<div class="card">${e}</div>`,this.container.appendChild(t),this.overlayLayer=t,t}showTitleScreen(){this.stopGameLoop();const e=this.storage.loadProfile(),t=this.storage.loadStats(),n=this.createOverlay(`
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
    `),i=()=>{const r=n.querySelector("#inp-name").value.trim()||"Player1";this.storage.saveProfile({...e,name:r})};n.querySelector("#btn-solo").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),i(),this.showLobbyScreen(!1)}),n.querySelector("#btn-host").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),i(),this.showLobbyScreen(!0)}),n.querySelector("#btn-join").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),i(),this.showGuestJoinScreen("")}),n.querySelector("#btn-settings").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),this.showSettingsScreen()}),n.querySelector("#btn-credits").addEventListener("click",()=>{this.audio.unlock(),this.audio.playUiClick(),this.showCreditsScreen()}),this.audio.startMenuBgm()}showCreditsScreen(){const t=Px(Wx).map(i=>`<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.78rem">
          <strong>${i.sourceName}</strong> (${i.licenseType}) — ${i.author}
          <div style="color:#94a3b8">${i.notes}</div>
        </div>`).join("");this.createOverlay(`
      <h2 style="margin-bottom:10px">📜 クレジット・ライセンス台帳</h2>
      <div style="max-height:280px;overflow-y:auto;margin-bottom:14px">${t}</div>
      <button id="btn-back" class="btn btn-primary" style="width:100%">← 戻る</button>
    `).querySelector("#btn-back").addEventListener("click",()=>this.showTitleScreen())}showLobbyScreen(e){const t=this.storage.loadProfile(),n=yo.map(r=>`<option value="${r.id}" ${r.id===t.lastMapId?"selected":""}>${r.name}</option>`).join(""),i=this.createOverlay(`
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
      ${e?`<div id="invite-area" style="margin-bottom:12px">
               <button id="btn-gen-invite" class="btn" style="width:100%">🔑 ゲスト招待コード / QR を生成</button>
               <div id="invite-output"></div>
             </div>`:""}
      <div class="btn-stack">
        <button id="btn-start-match" class="btn btn-primary">▶ ゲーム開始</button>
        <button id="btn-back" class="btn">← 戻る</button>
      </div>
    `);if(e){const r=i.querySelector("#invite-output");r.style.maxHeight="280px",r.style.overflowY="auto",i.querySelector("#btn-gen-invite").addEventListener("click",async()=>{const o=this.hostSessions.length+1,a=`guest_${o}`,l=document.createElement("div");l.className="invite-card",l.dataset.peerId=a,l.style.marginTop="10px",l.style.paddingTop="10px",l.style.borderTop="1px solid var(--border)",l.innerHTML=`<p style="font-size:0.8rem">ゲスト #${o} の ICE 収集中...</p>`,r.appendChild(l);const{session:c,offerToken:h}=await u_(),u={peerId:a,session:c};c.eventChannel.onmessage=M=>{try{const _=JSON.parse(M.data);_.type==="guest_profile"&&(typeof _.name=="string"&&_.name.trim()&&(u.guestName=_.name.trim()),typeof _.colorIndex=="number"&&(u.guestColorIndex=_.colorIndex))}catch{}},this.hostSessions.push(u);const d=c_(window.location.href,h),p=await O0.toDataURL(d,{width:140,margin:1}),g=o===1?"":`-${o}`;l.innerHTML=`
          <div style="font-size:0.82rem;font-weight:700;margin-bottom:6px">ゲスト #${o} (${a})</div>
          <div class="qr-box">
            <img src="${p}" alt="Invite QR ${o}" />
            <div style="font-size:0.75rem">招待URLをゲスト #${o} へ共有後、下の欄に Answer コードを貼付</div>
          </div>
          <div class="field">
            <div style="display:flex;gap:6px;align-items:center">
              <input id="inp-invite-url${g}" class="inp-invite-url" style="flex:1" readonly value="${d}" />
              <button id="btn-copy-invite${g}" class="btn btn-copy-invite" type="button" style="white-space:nowrap">📋 コピー</button>
            </div>
            <textarea id="inp-answer${g}" class="inp-answer" rows="2" placeholder="ゲスト #${o} の Answer コードを貼り付け"></textarea>
            <button id="btn-accept-ans${g}" class="btn btn-primary btn-accept-ans">接続を承認 (#${o})</button>
          </div>
        `;const x=l.querySelector(".btn-copy-invite"),m=l.querySelector(".inp-invite-url");x.addEventListener("click",()=>{this.copyWithFeedback(d,x,m)});const f=l.querySelector(".btn-accept-ans"),S=l.querySelector(".inp-answer");f.addEventListener("click",async()=>{const M=S.value.trim();M&&(await d_(c.pc,M),f.textContent=`✅ ゲスト #${o} 承認済み（接続待機中）`)})})}i.querySelector("#btn-start-match").addEventListener("click",()=>{const r=i.querySelector("#sel-map").value,o=i.querySelector("#sel-mode").value,a=Number(i.querySelector("#sel-bots").value),l=Number(i.querySelector("#sel-time").value),c=i.querySelector("#sel-cops").value==="1",h=Number(i.querySelector("#inp-target").value);if(o==="tag"&&a===0&&this.hostSessions.length===0){alert("Tagモードは最低2名（Bot 1体以上またはゲスト）が必要です。");return}this.storage.saveProfile({...t,lastMapId:r}),this.startMatchAsHost({mode:o,mapId:r,targetValue:h,timeLimitSec:l,copsEnabled:c,maxWantedLevel:4},a)}),i.querySelector("#btn-back").addEventListener("click",()=>this.showTitleScreen())}showGuestJoinScreen(e){const t=this.createOverlay(`
      <h2 style="margin-bottom:12px">🔗 ルームに参加（サーバーレス P2P）</h2>
      <div class="field" style="margin-bottom:10px">
        <label>ホストからの招待コード（または招待URL）</label>
        <textarea id="inp-offer" rows="3" placeholder="Offer コードまたは #offer=... URLを貼り付け">${e}</textarea>
      </div>
      <button id="btn-make-answer" class="btn btn-primary" style="width:100%;margin-bottom:10px">Answer コードを生成</button>
      <div id="answer-out"></div>
      <button id="btn-back" class="btn" style="width:100%;margin-top:8px">← 戻る</button>
    `);t.querySelector("#btn-make-answer").addEventListener("click",async()=>{let n=t.querySelector("#inp-offer").value.trim();n.includes("#offer=")&&(n=n.split("#offer=")[1]);const i=t.querySelector("#answer-out");i.innerHTML='<p style="font-size:0.8rem">ICE 収集中...</p>';const{answerToken:r}=await f_(n,(l,c)=>{this.guestStateChannel=l,this.guestEventChannel=c,this.isGuest=!0,this.setupGuestReceivers()});i.innerHTML=`
        <div class="field">
          <label>この Answer コードをホストへ送ってください（接続完了で自動開始）</label>
          <textarea id="inp-answer-out" readonly rows="3">${r}</textarea>
          <button id="btn-copy-answer" class="btn" type="button" style="width:100%">📋 Answer コードをコピー</button>
        </div>
      `;const o=i.querySelector("#btn-copy-answer"),a=i.querySelector("#inp-answer-out");o.addEventListener("click",()=>{this.copyWithFeedback(r,o,a)})}),t.querySelector("#btn-back").addEventListener("click",()=>this.showTitleScreen())}async copyWithFeedback(e,t,n){const i=t.textContent??"コピー";try{navigator.clipboard?.writeText?await navigator.clipboard.writeText(e):n&&(n.focus(),n.select(),document.execCommand("copy")),t.textContent="✅ コピー済み"}catch{n&&(n.focus(),n.select(),document.execCommand("copy"),t.textContent="✅ コピー済み")}window.setTimeout(()=>{t.textContent=i},1500)}showSettingsScreen(){const e=this.storage.loadSettings(),t=e.controlPreset??"type1",n=e.timeOfDay??"noon",i=this.createOverlay(`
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
    `);i.querySelector("#btn-save").addEventListener("click",()=>{const r=i.querySelector("#sel-qual").value,o=i.querySelector("#sel-ctrl").value,a=i.querySelector("#sel-tod").value,l=i.querySelector("#sel-mob").value,c=Number(i.querySelector("#inp-vol").value);this.storage.saveSettings({...e,quality:r,masterVolume:c,controlPreset:o,timeOfDay:a,mobileControlMode:l}),this.input.setPreset(o),this.touchOverlay.setControlMode(l),this.audio.setVolume(c),this.showTitleScreen()})}setupGuestReceivers(){if(!this.guestEventChannel||!this.guestStateChannel)return;const e=()=>{if(this.guestEventChannel?.readyState!=="open")return;const t=this.storage.loadProfile();this.guestEventChannel.send(JSON.stringify({type:"guest_profile",name:t.name,colorIndex:t.colorIndex}))};this.guestEventChannel.readyState==="open"?e():this.guestEventChannel.addEventListener("open",e,{once:!0}),this.guestEventChannel.onmessage=t=>{const n=JSON.parse(t.data);n.type==="match_start"?this.startMatchAsGuest(n.config,n.peerId,n.guestCount,n.players):n.type==="match_end"&&this.world&&n.payload?(A_(this.world,n.payload),this.showResultScreen()):n.type==="SCORE_POPUP"?this.floatingPool.spawn(Number(n.x??0),Number(n.y??0),Number(n.z??.5),Number(n.amount??0),n.category??"minor_hit"):n.type==="HUD_NOTICE"?n.kind==="vehicle"?this.noticeStack.showVehicleBanner(String(n.text??"")):this.noticeStack.pushCenterNotice(String(n.text??""),n.kind==="pickup"?"pickup":"kill"):n.type==="CHAT"&&this.noticeStack.pushChatMessage(String(n.senderId??""),String(n.senderName??"Player"),String(n.colorHex??"#38bdf8"),String(n.text??""))},this.guestStateChannel.onmessage=t=>{if(t.data instanceof ArrayBuffer)if(t.data.byteLength%12!==6&&this.world)C_(this.world,M_(t.data));else{const n=__(t.data);this.guestInterpolator.pushSnapshot(performance.now(),n.entities)}}}startMatchAsGuest(e,t,n,i){if(this.audio.stopMenuBgm(),this.clearOverlay(),this.paused=!1,this.matchEndedSent=!1,this.guestInterpolator=new ih(80),this.world=new Wc(e),i&&i.length>0)for(const o of i)this.world.addPlayer(o.id,o.name,o.isBot,o.colorIndex);else{this.world.addPlayer("p1","Host",!1,0);for(let o=1;o<=n;o++)this.world.addPlayer(`guest_${o}`,`Guest-${o}`,!1,o%6)}this.localPlayerId=t;const r=this.world.players.get(this.localPlayerId)??this.world.players.get("p1");this.initThreeScene(this.world),this.cameraCtrl?.snapTo(r.x,r.y),this.mountHud(),this.startGameLoop()}startMatchAsHost(e,t){this.audio.stopMenuBgm(),this.clearOverlay(),this.paused=!1,this.isGuest=!1,this.matchEndedSent=!1,this.world=new Wc(e);const n=this.storage.loadProfile();this.localPlayerId="p1";const i=this.world.addPlayer(this.localPlayerId,n.name,!1,n.colorIndex);for(let a=0;a<t;a++)this.world.addPlayer(`bot_${a+1}`,`Bot-${a+1}`,!0);const r=this.hostSessions.filter(a=>a.session.eventChannel.readyState==="open");for(const a of r)this.world.addPlayer(a.peerId,a.guestName??`Guest-${a.peerId}`,!1,a.guestColorIndex),a.session.stateChannel.onmessage=l=>{if(l.data instanceof ArrayBuffer){const c=g_(l.data);this.world?.applyInput(a.peerId,c)}};const o=Array.from(this.world.players.values()).map(a=>({id:a.id,name:a.name,isBot:a.isBot,colorIndex:a.colorIndex}));for(const a of r)a.session.eventChannel.send(JSON.stringify({type:"match_start",config:e,peerId:a.peerId,guestCount:r.length,players:o}));this.initThreeScene(this.world),this.cameraCtrl?.snapTo(i.x,i.y),this.mountHud(),this.startGameLoop()}initThreeScene(e){this.container.querySelectorAll("canvas").forEach(c=>c.remove());const t=this.storage.loadSettings(),n=t.timeOfDay??"noon",i=$o(n),r=t.quality==="low"?1:t.quality==="medium"?1.5:2,o=t.quality==="low"?256:t.quality==="medium"?1024:2048;this.renderer=new o0({antialias:!1,powerPreference:"high-performance"}),this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,r)),this.renderer.setSize(window.innerWidth,window.innerHeight),this.container.appendChild(this.renderer.domElement),this.scene=new l0,this.scene.background=new Be(i.skyHex);const a=new p0(i.ambientHex,i.ambientIntensity),l=new f0(i.sunHex,i.sunIntensity);l.position.set(40,80,30),this.scene.add(a,l),this.chunkRenderer=new nx(e.map,n),this.spriteRenderer=new Sx(n,o),this.worldHudRenderer=new Vx,this.scene.add(this.chunkRenderer.group,this.spriteRenderer.group,this.worldHudRenderer.group),this.cameraCtrl=new J0(window.innerWidth/Math.max(1,window.innerHeight))}mountHud(){this.hudLayer?.remove(),this.scoreHud=new $c,this.timerHud=new Kc,this.noticeStack=new jc,this.floatingPool=new Jc;const e=document.createElement("div");e.className="hud-layer",e.innerHTML=`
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
    `,this.container.appendChild(e),this.container.appendChild(this.touchOverlay.root),this.hudLayer=e,e.querySelector("#hud-pause").addEventListener("click",()=>{this.paused=!0,this.showPauseMenu()})}showPauseMenu(){const e=this.createOverlay(`
      <h2 style="margin-bottom:12px">⏸ ポーズメニュー</h2>
      <p style="font-size:0.8rem;color:#94a3b8;margin-bottom:14px">
        Type1: ↑↓←→=移動・旋回 / LeftCtrl=攻撃 / Enter=乗降 / Space=ジャンプ・ハンドブレーキ / Z・X=武器切替 / 1・2・3=武器切替(徒歩)・ラジオ局切替(車) / R=ラジオ切替 / Tab=Special / LeftAlt+方向=カメラ移動
      </p>
      <div class="btn-stack">
        <button id="btn-resume" class="btn btn-primary">▶ ゲームに戻る</button>
        <button id="btn-finish" class="btn btn-danger">🏁 試合を終了してリザルトへ</button>
        <button id="btn-quit" class="btn">🏠 タイトルへ戻る</button>
      </div>
    `);e.querySelector("#btn-resume").addEventListener("click",()=>{this.paused=!1,this.clearOverlay()}),e.querySelector("#btn-finish").addEventListener("click",()=>{this.clearOverlay(),this.world?.rules.forceFinish(),this.paused=!1}),e.querySelector("#btn-quit").addEventListener("click",()=>{this.showTitleScreen()})}startGameLoop(){this.lastInVehicle=!1,this.lastRadioSlotMask=0,this.lastRadioPressed=!1;let e=performance.now(),t=0;const n=1/60;let i=0,r=null;const o=a=>{if(this.rafId=requestAnimationFrame(o),!this.world||!this.renderer||!this.scene||!this.cameraCtrl||!this.spriteRenderer)return;const l=Math.min(.05,(a-e)/1e3);if(e=a,!this.paused)for(t+=l;t>=n;){const h=this.input.sampleState();if(r=h,this.isGuest)this.guestStateChannel?.readyState==="open"&&this.guestStateChannel.send(m_(h));else{this.world.applyInput(this.localPlayerId,h),this.world.step(n);const u=this.world.players.get(this.localPlayerId),d=u?.x??0,p=u?.y??0;for(const g of this.world.recentShots)(g.playerId===this.localPlayerId||Math.hypot(g.x-d,g.y-p)<35)&&this.audio.playShot(g.weaponId);for(const g of this.world.recentExplosions)this.audio.playExplosion(Math.hypot(g.x-d,g.y-p)),this.cameraCtrl?.triggerExplosionShake(g.x,g.y,g.explosionClass);for(const g of this.world.recentCollisions)Math.hypot(g.x-d,g.y-p)<40&&this.audio.playCollision(g.speed);for(const g of this.world.recentPickups)g.playerId===this.localPlayerId&&this.audio.playPickup();this.world.recentWantedIncreases.includes(this.localPlayerId)&&this.audio.playPoliceRadio();for(const g of this.world.recentScorePopups){this.floatingPool.spawn(g.x,g.y,g.z,g.amount,g.category);for(const x of this.hostSessions)x.session.eventChannel.readyState==="open"&&x.session.eventChannel.send(JSON.stringify({type:"SCORE_POPUP",...g}))}for(const g of this.world.recentHudNotices)if((g.kind==="kill"||g.playerId===this.localPlayerId)&&(g.kind==="vehicle"?this.noticeStack.showVehicleBanner(g.text):this.noticeStack.pushCenterNotice(g.text,g.kind)),g.kind==="kill")for(const x of this.hostSessions)x.session.eventChannel.readyState==="open"&&x.session.eventChannel.send(JSON.stringify({type:"HUD_NOTICE",kind:g.kind,text:g.text}));else{const x=this.hostSessions.find(m=>m.peerId===g.playerId);x&&x.session.eventChannel.readyState==="open"&&x.session.eventChannel.send(JSON.stringify({type:"HUD_NOTICE",kind:g.kind,text:g.text}))}}if(i++,!this.isGuest&&i%3===0&&this.hostSessions.length>0&&this.broadcastSnapshots(i),!this.isGuest&&i%12===0&&this.hostSessions.length>0){const u=Array.from(this.world.players.values()).map(p=>({x:p.x,y:p.y})),d=y_(u);for(const p of this.hostSessions)p.session.stateChannel.readyState==="open"&&p.session.stateChannel.send(d)}t-=n}if(this.isGuest){const h=this.guestInterpolator.sample(performance.now());b_(this.world,h)}const c=this.world.players.get(this.localPlayerId);if(c){const h=c.vehicleId?this.world.vehicles.get(c.vehicleId):null,u=!!h;u&&!this.lastInVehicle&&this.audio.selectRandomRadioStation(),this.lastInVehicle=u;const d=r?r.actions&(De.WEAPON_1|De.WEAPON_2|De.WEAPON_3):0;if(u){const R=d&~this.lastRadioSlotMask;(R&De.WEAPON_1)!==0?this.audio.selectRadioStation(1):(R&De.WEAPON_2)!==0?this.audio.selectRadioStation(2):(R&De.WEAPON_3)!==0&&this.audio.selectRadioStation(3)}this.lastRadioSlotMask=d;const p=r?(r.actions&De.RADIO)!==0:!1;h&&p&&!this.lastRadioPressed&&this.audio.cycleRadioStation(),this.lastRadioPressed=p;const g=h?Math.hypot(h.vx,h.vy):Math.hypot(c.vx,c.vy);this.audio.updateEngine(!!h,g,h?h.gear:1,l,h?.category);let x="none",m=1/0;for(const R of this.world.vehicles.values()){if(!R.sirenActive||R.exploded)continue;const b=Math.hypot(R.x-c.x,R.y-c.y);b<m&&(m=b,x=R.category==="ambulance"?"ambulance":"police")}const f=this.world.train.active?Math.hypot(this.world.train.x-c.x,this.world.train.y-c.y):1/0;this.audio.updateSpatialAmbience({inGame:!0,inVehicle:!!h,sirenType:x,sirenDistance:m,trainActive:this.world.train.active,trainSpeed:this.world.train.speed??0,trainDistance:f}),this.touchOverlay.setInVehicle(!!h),this.noticeStack.setWasted(!c.alive);const S=r?(r.actions&De.CAMERA_PAN)!==0:!1,M=S&&r?r.moveX*16:0,_=S&&r?r.moveY*16:0;if(this.cameraCtrl.update(c.x,c.y,h?h.vx:c.vx,h?h.vy:c.vy,!!h,l,M,_,!c.alive),this.chunkRenderer){const R=new z(c.x,c.z+.8,c.y).project(this.cameraCtrl.camera),b=(R.x+1)*.5,T=(R.y+1)*.5,C=(R.z+1)*.5,y=this.world.getTileAtWorld(c.x,c.y+this.world.map.tileSize)===Je.BUILDING,A=this.renderer.getSize(new Le),I=this.renderer.getPixelRatio();this.chunkRenderer.updateSeeThrough(b,T,C,A.x*I,A.y*I,y,l)}}for(const h of this.world.rules.combatants)this.scoreHud.setTargetScore(h.id,h.score);if(this.scoreHud.update(l),this.timerHud.update(this.world.rules.getRemainingSec(),l),this.noticeStack.update(l),this.floatingPool.update(l),this.worldHudRenderer&&c){const h=Array.from(this.world.players.values()),u=Ix(c,h),d=Dx(c.x,c.y,!!c.vehicleId,u),p=Lx(c.id,h.map(g=>({id:g.id,name:g.name,x:g.x,y:g.y,z:g.z,alive:g.alive,invisTimer:g.invisTimer,colorIndex:g.colorIndex,inVehicle:!!g.vehicleId})));this.worldHudRenderer.sync(this.floatingPool,d,p)}if(this.spriteRenderer.sync(this.world,l,this.localPlayerId),this.renderer.render(this.scene,this.cameraCtrl.camera),this.updateHud(),this.world.rules.isFinished()){if(!this.isGuest&&!this.matchEndedSent){this.matchEndedSent=!0;const h=T_(this.world);for(const u of this.hostSessions)u.session.eventChannel.readyState==="open"&&u.session.eventChannel.send(JSON.stringify({type:"match_end",payload:h}))}this.showResultScreen()}};this.rafId=requestAnimationFrame(o)}broadcastSnapshots(e){if(!this.world)return;const t=E_(this.world);for(const n of this.hostSessions){if(n.session.stateChannel.readyState!=="open")continue;const i=this.world.players.get(n.peerId),r=i?v_(t,i.x,i.y,90):t;n.session.stateChannel.send(x_(e,r))}}updateHud(){if(!this.world||!this.hudLayer)return;const e=this.hudLayer.querySelector("#hud-ranks"),t=this.hudLayer.querySelector("#hud-timer"),n=this.hudLayer.querySelector("#hud-center"),i=this.hudLayer.querySelector("#hud-wasted"),r=this.hudLayer.querySelector("#hud-chat"),o=this.hudLayer.querySelector("#hud-self"),a=this.world.rules.getRankedCombatants().slice(0,4),l=this.world;e.innerHTML=a.map((m,f)=>{const S=Pa(l,m.id,f),M=this.scoreHud.getDisplayScore(m.id);return`<div class="hud-rank-item" style="border-left-color:${S};color:${S}">
          ${m.isTagTarget?"👑 ":""}${m.name}: $${M.toLocaleString()} (${m.kills}K)
        </div>`}).join("");const c=this.world.rules.getRemainingSec();t&&(t.innerHTML=this.timerHud.isVisible()?`<div class="hud-lcd-timer">${this.timerHud.formatTime(c)}</div>`:"");const h=this.world.players.get(this.localPlayerId),u=h&&h.wantedLevel>0?"👮".repeat(h.wantedLevel):"",d=h?this.world.npcManager.policeSpottingPlayer.get(h.id)??!1:!1,p=this.noticeStack.getLayoutState(),g=p.vehicleBanner?`<div class="hud-vehicle-banner">${p.vehicleBanner.text}</div>`:"",x=p.centerNotices.map(m=>`<div class="hud-center-notice">${m.text}</div>`).join("");if(n.innerHTML=`
      ${u?`<div class="hud-wanted-icons${d?" hud-wanted-spotting":""}" style="font-size:1.1rem;text-shadow:0 1px 3px #000">${u}</div>`:""}
      ${g}
      ${x}
    `,i&&(i.innerHTML=p.wastedVisible?'<div class="hud-wasted-overlay">WASTED!</div>':""),r&&(r.innerHTML=p.chatMessages.map(m=>`<div class="hud-chat-line" style="color:${m.colorHex}">${m.senderName}: ${m.text}</div>`).join("")),h){const m=Pa(l,h.id,0),f=Nx(h.hp,100),S=f>0?"❤️".repeat(f):"💀",M=h.weapons[h.activeWeaponIndex]??h.weapons[0],_=h.vehicleId?this.world.vehicles.get(h.vehicleId)??null:null,R=Fx(M,_),b=this.world.guards.filter(A=>A.ownerId===h.id).length,T=kx({alive:h.alive,armor:h.armor,doubleDamageTimer:h.doubleDamageTimer,fastReloadTimer:h.fastReloadTimer,electroTimer:h.electroTimer,invulnTimer:h.invulnTimer,invisTimer:h.invisTimer,guardCount:b}),C=T.length?`<div class="hud-buffs-row">${T.map(A=>`<div class="hud-buff-item" style="color:${A.color}" title="${A.label}"><span>${A.symbol}</span>${A.valueText?`<span style="font-size:0.7rem">${A.valueText}</span>`:""}</div>`).join("")}</div>`:"",v=h.vehicleId?`📻 ${this.audio.getCurrentStation().name}`:"",y=this.scoreHud.getDisplayScore(h.id);o.innerHTML=`
        <div style="color:${m};font-weight:900">${h.kills}K | $${y.toLocaleString()}</div>
        <div style="text-align:left;min-width:110px">${S}</div>
        <div>🔫 ${R.label} <span style="color:#22d3ee;font-weight:900">[${R.ammoText}]</span></div>
        ${C}
        ${v?`<div style="font-size:0.72rem;color:#38bdf8">${v}</div>`:""}
      `}}showResultScreen(){const e=this.world;if(this.stopGameLoop(),!e)return;const t=e.players.get(this.localPlayerId);t&&this.storage.recordMatchResult(e.map.id,t.score,t.kills);const n={};e.rules.combatants.forEach((c,h)=>{n[c.id]=Pa(e,c.id,h)});const i=Gx(e.rules,this.localPlayerId,n),r=i.fragsRows.map(c=>`<tr>
          <td style="color:${c.colorHex};font-weight:800">#${c.rank} ${c.name}</td>
          <td>${c.kills}</td>
          <td>${c.deaths}</td>
          <td>$${c.score.toLocaleString()}</td>
        </tr>`).join(""),o=i.columns.map(c=>`<th style="color:${c.colorHex}">${c.name}</th>`).join(""),a=i.killsMatrix.map(c=>{const h=i.columns.map(u=>`<td>${c.killsByTarget[u.id]??0}</td>`).join("");return`<tr><td style="color:${c.colorHex};font-weight:800">${c.killerName}</td>${h}</tr>`}).join(""),l=this.createOverlay(`
      <div class="result-ribbon">${i.outcomeLabel}</div>
      <h2 style="margin-bottom:4px">🏆 GAME OVER!</h2>
      <div class="subtitle">勝者: ${i.winnerName}</div>
      <h3 style="font-size:0.85rem;margin-bottom:4px;color:#38bdf8">FRAGS</h3>
      <table class="result-table">
        <thead><tr><th>Player</th><th>Frags</th><th>Deaths</th><th>Score</th></tr></thead>
        <tbody>${r}</tbody>
      </table>
      <h3 style="font-size:0.85rem;margin-bottom:4px;color:#facc15">KILLS</h3>
      <table class="result-table">
        <thead><tr><th>Killer \\ Victim</th>${o}</tr></thead>
        <tbody>${a}</tbody>
      </table>
      <div class="btn-stack">
        <button id="btn-again" class="btn btn-primary">🔄 もう一度遊ぶ</button>
        <button id="btn-title" class="btn">🏠 タイトルへ戻る</button>
      </div>
    `);l.querySelector("#btn-again").addEventListener("click",()=>this.showLobbyScreen(!1)),l.querySelector("#btn-title").addEventListener("click",()=>this.showTitleScreen())}stopGameLoop(){this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.audio.stopAllGameLoops(),this.hudLayer?.remove(),this.hudLayer=null,this.touchOverlay.root.remove()}}const sh=document.getElementById("app");sh&&new P_(sh).start();
