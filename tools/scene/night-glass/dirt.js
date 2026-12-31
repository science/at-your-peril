// What lies upon the glass: dust and smears (red), scratches (green), damp (blue). Always the same, from one seed: it is one telescope.
function dirt(){const c=document.createElement("canvas");c.width=c.height=1024;const x=c.getContext("2d");let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;x.fillStyle="#000";x.fillRect(0,0,1024,1024);x.globalCompositeOperation="lighter";
 for(let i=0;i<70;i++){const a=r()*1024,b=r()*1024,w=2+r()*r()*13,g=x.createRadialGradient(a,b,0,a,b,w);g.addColorStop(0,"rgba(255,0,0,"+(.35+.5*r())+")");g.addColorStop(.6,"rgba(255,0,0,.3)");g.addColorStop(1,"rgba(255,0,0,0)");x.fillStyle=g;x.fillRect(a-w,b-w,2*w,2*w)}
 for(let i=0;i<9;i++){const a=r()*1024,b=r()*1024,w=30+r()*70,g=x.createRadialGradient(a,b,0,a,b,w);g.addColorStop(0,"rgba(120,0,0,.45)");g.addColorStop(1,"rgba(120,0,0,0)");x.fillStyle=g;x.fillRect(a-w,b-w,2*w,2*w)}
 x.filter="blur(1.2px)";x.strokeStyle="rgb(0,230,0)";for(const [a,b,d,e,f,g] of [[250,180,420,330,640,720],[700,90,760,300,745,470],[140,620,300,640,470,585]]){x.lineWidth=1.6;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(d,e,f,g);x.stroke()}
 x.strokeStyle="rgb(210,0,0)";x.lineWidth=3;x.beginPath();x.moveTo(640,640);x.bezierCurveTo(700,600,760,720,700,760);x.stroke();
 for(const [a,b,w] of [[610,250,9],[340,760,6],[800,560,7]]){x.strokeStyle="rgb(0,170,0)";x.lineWidth=2;x.beginPath();x.arc(a,b,w,0,7);x.stroke()}
 x.filter="blur(26px)";x.fillStyle="rgb(0,0,235)";x.beginPath();x.ellipse(760,900,430,170,-.35,0,7);x.fill();x.fillStyle="rgb(0,0,110)";x.beginPath();x.ellipse(860,620,150,260,.2,0,7);x.fill();return c}
