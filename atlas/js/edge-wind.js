const sin = Math.sin
function soft(x) { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x) }
// 由位置确定纹路，拖动、缩放时不重新随机取样。
export function seed(i,j){
  let h=Math.imul(i,0x1f1f1f1f)^Math.imul(j,0x6db9b31b)^0x4c8b235a
  h=Math.imul(h^(h>>>16),0x7feb352d)
  h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
// 沿每一条投影边的切向画几段渐消的风纹。遇到另一条边，提前淡出。
export function breeze(g,f,t){
  const {w,h,origin,nx,ny,mx,my,ha,hb,far}=f
  const reach=Math.hypot(w,h)*.5+240
  for(const [a,b,r,c,e,s] of [[nx,ny,ha,mx,my,hb],[mx,my,hb,nx,ny,ha]]){
    for(const side of [-1,1]){
      const ox=origin.x+side*r*a,oy=origin.y+side*r*b
      const vx=b,vy=-a
      const middle=vx*(w/2-ox)+vy*(h/2-oy)
      if(Math.abs((w/2-ox)*a+(h/2-oy)*b)>reach)continue
      const phase=t*27+420*side+237*b
      for(let i=Math.floor((middle-reach-phase)/580);i*580+phase<middle+reach;i++){
        const p=seed(i+13,Math.round(7*a)+side),q=seed(i+9,Math.round(8*b)-side)
        const position=i*580+phase+105*p
        const pulse=.55+.45*sin(t*.75+q*32)
        for(let n=0;n<3;n++){
          const mid=position-31*n+20*sin(n*.85+t*.68+p*23)
          const size=(150+60*q)*(1-.21*n)
          const base=38+12*n+13*sin(p*14+t*.64)+n*5*sin(t*.76+q*24)
          const cross=(ox-origin.x+vx*mid)*c+(oy-origin.y+vy*mid)*e
          const power=(.14+.86*pulse)*(.54+far*.46)*soft((s-Math.abs(cross)-size*.77)/104)
          if(power<.02)continue
          const x=ox+vx*mid,y=oy+vy*mid
          const stroke=g.createLinearGradient(x-vx*size,y-vy*size,x+vx*size,y+vy*size)
          stroke.addColorStop(0,'rgba(154,209,248,0)')
          stroke.addColorStop(.56,'rgba(174,216,246,'+power*[.36,.20,.105][n]+')')
          stroke.addColorStop(1,'rgba(154,209,248,0)')
          g.beginPath()
          for(let k=-36;k<=36;k++){
            const run=size*k/36
            const drift=base+8*sin((run+mid)*.016-t*1.08+.36*n)+4*sin(run*.027+t*.69+p*12)
            g.lineTo(x+vx*run+side*a*drift,y+vy*run+side*b*drift)
          }
          g.strokeStyle=stroke;g.lineWidth=1.15/(f.windScale||1);g.stroke()
        }
      }
    }
  }
}
