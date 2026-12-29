import type {Settings} from './renderer.ts'

type Point = [number,number]

// Distances along a mark are measured on the carrier's edge, not on the x axis.
// Positive relief always points away from the consonant, including on diagonals.
export function fittedMark(carrier:string,vowel:string,s:Settings){
  const scale=s.widthPercent/100
  const lower='oəu'.includes(vowel)
  const split='eə'.includes(vowel)
  const zig='iu'.includes(vowel)
  const side=lower?1:-1
  const radius=(s.stroke+s.markStroke)/2+s.edgeGap

  // A continuous line across a missing edge can look like the edge itself.
  const openEdge=(vowel==='o' && ['n','j','k','g'].includes(carrier)) ||
    (vowel==='a' && ['l','r','ʃ','ʒ'].includes(carrier))
  const span=Math.min(openEdge?34/66:.98,s.mark/66)
  const points:Point[]=[]
  let path=''
  function add([x,y]:Point,move=false){
    points.push([x,y])
    path+=(move?'M':'L')+Number(x.toFixed(3))+' '+Number(y.toFixed(3))
  }

  function zigzag(point:(t:number,out:number)=>Point,start:number,end:number,bumps:1|2){
    const step=(end-start)/(2*bumps)
    const height=Math.min(s.amplitude*2,Math.abs(step)*1.2)
    for(let i=0;i<=2*bumps;i++) add(point(start+i*step,i%2?height:0),i===0)
  }

  // Offset a straight side along its unit normal. Interrupted marks keep the
  // same visible opening regardless of compression or edge angle.
  function edge([ax,ay]:Point,[bx,by]:Point){
    const length=Math.hypot(bx-ax,by-ay)
    const tx=(bx-ax)/length,ty=(by-ay)/length
    const half=Math.min(length/2,Math.max(length*span/2,(s.splitGap+s.markStroke+10)/2))
    function point(t:number,out=0):Point{
      const d=side*(radius+out)
      return [(ax+bx)/2+t*tx-d*ty,(ay+by)/2+t*ty+d*tx]
    }
    if(zig) return zigzag(point,-half,half,2)
    add(point(-half),true)
    if(split){
      const gap=Math.min(half*.68,(s.splitGap+s.markStroke)/2)
      add(point(-gap)); add(point(gap),true)
    }
    add(point(half))
  }

  // Split one two-bump vowel across the apex, not a full zigzag per side.
  function crown(cx:number,cy:number,angle:number,arm:number){
    function flank(sign:number,t:number,out=0):Point{
      const d=radius+out
      return [cx+sign*(d*Math.sin(angle)+t*Math.cos(angle)),cy-d*Math.cos(angle)+t*Math.sin(angle)]
    }
    if(zig){
      const gap=(s.splitGap+s.markStroke)/2
      const start=Math.max(0,(gap-radius*Math.sin(angle))/Math.cos(angle))
      const end=Math.max(arm,start+20)
      zigzag((t,out)=>flank(-1,t,out),end,start,1)
      zigzag((t,out)=>flank(1,t,out),start,end,1)
      return
    }
    add(flank(-1,arm),true)
    add(flank(-1,0))
    if(split){
      const gapAngle=Math.asin(Math.min(Math.sin(angle),(s.splitGap+s.markStroke)/(2*radius)))
      if(gapAngle<angle){
        const y=cy-radius*Math.cos(gapAngle),x=radius*Math.sin(gapAngle)
        add([cx-x,y]); add([cx+x,y],true); add(flank(1,0))
      }else add(flank(1,0),true)
    }else{
      const [x,y]=flank(1,0)
      path+=`A${radius} ${radius} 0 0 1 ${x} ${y}`
      points.push([cx,cy-radius],[x,y])
    }
    add(flank(1,arm))
  }

  // Missing sides affect only the consonant ink, never the parent silhouette.
  const upright=['p','b','k','g','s','z'].includes(carrier)
  if(!lower && upright){
    crown(0,-38,Math.atan2(62,36*scale),Math.hypot(62,36*scale)*span*.52)
  }else if(['t','d','f','v','ʃ','ʒ'].includes(carrier)){
    edge([-24*scale,side*36],[39*scale,0])
  }else{
    const half=(upright?36:33)*scale
    const y=side*(upright?24:33)
    edge([-half,y],[half,y])
  }
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),pad=s.markStroke/2
  return {path,left:Math.min(...xs)-pad,right:Math.max(...xs)+pad,
    top:Math.min(...ys)-pad,bottom:Math.max(...ys)+pad}
}
