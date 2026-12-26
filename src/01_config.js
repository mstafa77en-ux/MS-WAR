'use strict';
/* MS WAR — الإعدادات العامة للعب */
const CONFIG={ walkSpeed:4.6, runSpeed:7.8, jumpSpeed:6.9, gravity:17, lookSpeed:0.0052, stepHeight:0.42 };
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const approach=(cur,to,rate,dt)=>lerp(cur,to,1-Math.exp(-rate*dt));
