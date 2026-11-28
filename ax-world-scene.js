(()=>{"use strict";
function attachWorld(canvas,options={}){
 const ctx=canvas.getContext("2d");if(!ctx)return null;
 let w=0,h=0,dpr=1,raf=0,disposed=false,angle=0.0,zoom=1;
 let state={links:[],nodes:[false,false,false],order:30,stage:"survey",theme:0,...options.state};
 let hits=[],focus=-1;const palette=[["#e6a76d","#bd7545","#fff2da"],["#78a7d6","#497caa","#eaf5ff"],["#9bc5bc","#63968c","#e8f7ef"]];
 const labels=options.labels||["매장","창고","공급업체"],sub=options.sub||["판매 100잔","재고 5L","주문 30L"];
 const points=[[-3.1,-1.6],[2.7,-1.6],[0,2.7]];
 let time=0;
 const P=(x,y,z=0)=>{const a=angle,xx=x*Math.cos(a)-y*Math.sin(a),yy=x*Math.sin(a)+y*Math.cos(a),u=Math.min(w/13.7,h/7.9)*zoom;return [w*.5+(xx-yy)*u*.87,h*.50+(xx+yy)*u*.44-z*u*.91]};
 function poly(v,fill,stroke){ctx.beginPath();v.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
 function line(v,stroke,width=1,dash=[]){ctx.beginPath();v.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
 function floor(x,y,dx,dy,fill,stroke,z=0){poly([P(x,y,z),P(x+dx,y,z),P(x+dx,y+dy,z),P(x,y+dy,z)],fill,stroke)}
 function block(x,y,dx,dy,z,ht,c){const a=P(x,y,z),b=P(x+dx,y,z),d=P(x,y+dy,z),e=P(x+dx,y+dy,z),A=P(x,y,z+ht),B=P(x+dx,y,z+ht),D=P(x,y+dy,z+ht),F=P(x+dx,y+dy,z+ht);
 poly([d,e,F,D],c[1],"#19365530");poly([b,e,F,B],c[0],"#19365530");poly([A,B,F,D],c[2],"#19365530")}
 function glass(x,y,z,dx,ht,face){if(face==="front"){poly([P(x,y,z),P(x+dx,y,z),P(x+dx,y,z+ht),P(x,y,z+ht)],"#35638c","#e6f2ff");line([P(x+dx*.5,y,z),P(x+dx*.5,y,z+ht)],"#8dc5ed",1)}else poly([P(x,y,z),P(x,y+dx,z),P(x,y+dx,z+ht),P(x,y,z+ht)],"#527ea0","#dceeff")}
 function tree(x,y){block(x-.05,y-.05,.12,.12,.02,.35,["#8e795e","#6b5943","#a9916f"]);const q=P(x,y,.57),r=Math.max(5,Math.min(w/52,h/26));ctx.fillStyle="#a1ba9c";ctx.beginPath();ctx.arc(q[0],q[1],r,0,7);ctx.fill();ctx.fillStyle="#7ca18c";ctx.beginPath();ctx.arc(q[0]+r*.28,q[1]+r*.25,r*.72,0,7);ctx.fill()}
 function building(i){const [x,y]=points[i],col=palette[i],ht=[1.35,1.13,1.6][i];floor(x-1.18,y-.86,2.36,1.72,"#aebfd62b");block(x-1,y-.72,2,1.44,0,ht,col);block(x-1.12,y-.83,2.24,1.66,ht,.12,[col[0],col[1],col[2]]);
 if(i===0){for(let k=0;k<3;k++)glass(x-.87+k*.6,y+.728,.31,.45,.65,"front");glass(x+1.003,y-.48,.3,.94,.65,"side");block(x-.82,y+.76,1.64,.38,.96,.08,["#f9d2a2","#d99c62","#fff4d8"]);for(let k=0;k<4;k++)floor(x-.82+k*.41,y+.76,.2,.38,k%2?"#fff5dc":"#b86e46",null,1.055);floor(x-.65,y+1.15,1.3,.48,"#e4d7b8");for(let k=0;k<2;k++){block(x-.45+k*.75,y+1.3,.25,.25,0,.27,["#b59876","#8c7252","#f5d8ae"])}}
 else if(i===1){for(let k=0;k<3;k++)glass(x-.85+k*.62,y+.727,.12,.47,.76,"front");for(let k=0;k<2;k++)block(x-.93+k*.42,y+1.05,.34,.34,0,.32,["#d4ac79","#af8555","#f6d6a7"]);block(x+.36,y-.55,.42,.39,ht+.12,.22,["#bac9d8","#8f9fb2","#eff6ff"])}
 else {for(let k=0;k<3;k++)glass(x-.88+k*.61,y+.727,.66,.46,.52,"front");glass(x+1.003,y-.48,.66,.8,.52,"side");block(x-.55,y-.35,.72,.58,ht+.12,.25,["#92b9bc","#73979f","#e9fafa"]);block(x+.48,y+.8,.35,.35,0,.35,["#d0ad7e","#a8845d","#f1d2a7"])}
 const q=P(x,y,ht+.46),scale=Math.min(w/650,h/365),bw=Math.max(84,118*scale),bh=43;
 hits.push({i,x:q[0]-bw/2,y:q[1]-bh/2,w:bw,h:bh});
 ctx.shadowColor="#1b477a35";ctx.shadowBlur=9;ctx.fillStyle=state.nodes[i]?"#e6f1ff":"#ffffff";ctx.strokeStyle=focus===i?"#1857bd":state.nodes[i]?"#3b83d4":"#b7cde7";ctx.lineWidth=focus===i?2:1;
 ctx.beginPath();ctx.roundRect(q[0]-bw/2,q[1]-bh/2,bw,bh,7);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.textAlign="center";ctx.fillStyle="#14365c";ctx.font="bold 12px system-ui";ctx.fillText(labels[i],q[0],q[1]-3,bw-8);ctx.fillStyle=state.nodes[i]?"#1857bd":"#59738d";ctx.font="10px system-ui";ctx.fillText(state.nodes[i]?sub[i]:"클릭하여 확인",q[0],q[1]+12,bw-6);
 }
 function truck(x,y,color){block(x-.28,y-.13,.55,.27,.08,.29,[color,"#6686a6","#e8f5ff"]);block(x+.15,y-.13,.18,.27,.08,.22,["#87b5df","#4e81b3","#f0f7ff"]);for(let k of [-.16,.22]){let q=P(x+k,y+.15,.085);ctx.beginPath();ctx.arc(q[0],q[1],3,0,7);ctx.fillStyle="#233852";ctx.fill()}}
 function draw(ts){if(disposed)return;time=ts/1000;const cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch){raf=requestAnimationFrame(draw);return}if(cw!==w||ch!==h){w=cw;h=ch;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);hits=[];
 const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#f7fbff");bg.addColorStop(1,"#dbe8f8");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 block(-5,-4.15,10,8.3,-.25,.25,["#a4b9d0","#849fbf","#ecf2f7"]);
 for(let x=-5;x<=5;x++)line([P(x,-4.15,.008),P(x,4.15,.008)],"#cddceb",.55);
 for(let y=-4;y<=4;y++)line([P(-5,y,.008),P(5,y,.008)],"#cddceb",.55);
 floor(-4.7,-.12,9.4,.93,"#bacde0",null,.015);floor(-.48,-3.85,.95,7.7,"#bacde0",null,.017);line([P(-4.6,.35,.023),P(4.6,.35,.023)],"#ffffff",1.6,[8,7]);line([P(0,-3.8,.023),P(0,3.8,.023)],"#ffffff",1.5,[7,6]);
 for(const [x,y] of [[-4.5,-3.5],[4.4,-3.4],[-4.2,2.9],[3.8,3.2],[-3.5,3.5],[4.4,.98]])tree(x,y);
 let t=(time*.42)%1;truck(-4.5+t*9,.35,state.stage==="win"?"#3a80c1":"#93a9be");if(state.links.length===2)truck(.03,-3.7+((time*.5)%1)*7.1,"#4388d4");
 points.map((p,i)=>({i,depth:p[0]+p[1]})).sort((a,b)=>a.depth-b.depth).forEach(o=>building(o.i));
 for(const [a,b] of state.links){const A=points[a],B=points[b],p=P(A[0],A[1],2.3),q=P(B[0],B[1],2.3);ctx.shadowColor="#1a83ed";ctx.shadowBlur=8;line([p,q],"#2678e6",2.6,[7,5]);ctx.shadowBlur=0;for(let k=0;k<3;k++){const t=(time*.65+k/3)%1;ctx.beginPath();ctx.arc(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,3.5,0,7);ctx.fillStyle="#2277e6";ctx.fill()}}
 if(state.stage==="order"||state.stage==="win"){const p=P(2.7,-1.6,2.1),q=P(0,2.7,2.2);ctx.fillStyle=state.order>15?"#c24b48":"#1857bd";ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.fillText(state.order+"L 발주",q[0],q[1]+35);ctx.fillText("초과 "+Math.max(0,state.order-15)+"L",p[0],p[1]+33)}
 raf=requestAnimationFrame(draw)}
 function onClick(e){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const hit=hits.findLast(v=>x>=v.x&&x<=v.x+v.w&&y>=v.y&&y<=v.y+v.h);if(hit){focus=hit.i;options.onSelect?.(hit.i)}}
 canvas.addEventListener("click",onClick);raf=requestAnimationFrame(draw);
 return {update(s){state={...state,...s}},focus(i){focus=i},rotate(){angle=angle===0?.16:0},zoom(){zoom=zoom===1?1.13:1},destroy(){disposed=true;cancelAnimationFrame(raf);canvas.removeEventListener("click",onClick)}}}
 window.attachAXWorld=attachWorld;
})();