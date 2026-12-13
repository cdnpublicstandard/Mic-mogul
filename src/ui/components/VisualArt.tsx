import { visualPath } from '../visualAssets'
export function VisualArt({category,id,alt='',className,width,height}:{category:string;id:string;alt?:string;className?:string;width?:number;height?:number}){
  const src=visualPath(category,id)
  if(!src)return null
  return <img src={src} alt={alt} className={className} width={width} height={height} loading="lazy" decoding="async" />
}
export function VisualIcon({id,size=20}:{id:string;size?:number}){
  const src=visualPath('icons',id)
  if(!src)return null
  return <span aria-hidden="true" className="inline-block shrink-0 bg-current" style={{width:size,height:size,mask:`url("${src}") center / contain no-repeat`}}/>
}
