"use client";
import { memo, useRef, useState } from "react";
import type { BarChartProps } from "./BarChart.types";
import { barChartDefaultProps } from "./config";
import { isDisabled,isEmpty,isLoading } from "./utils";
import useResizeObserver from "./hooks/useResizeObserver";
import useChartDimensions from "./hooks/useChartDimensions";
import Skeleton from "./components/Skeleton";
import HorizontalLayout from "./layouts/HorizontalLayout";
import VerticalLayout from "./layouts/VerticalLayout";
import { formatSeconds } from "./components/Value";
import Tooltip from "./components/Tooltip";

function BarChart(props:BarChartProps){const merged={...barChartDefaultProps,...props};const {data=[],padding,rowHeight,valueFormatter,valueType,animate=true,animationDuration=700,showGrid=true,showXAxis=false,showYAxis=false,showLabels=true,showValues=true,state="default",direction="horizontal",labelPosition="left",className,style,...rest}=merged;const [active,setActive]=useState<{index:number;x:number;y:number}|null>(null);const wrapperRef=useRef<HTMLDivElement | null>(null);const {width}=useResizeObserver(wrapperRef);const safeWidth=width||getDefaultWidth(merged.size);const dimensions=useChartDimensions({width:safeWidth,data,padding,rowHeight,direction,labelPosition});const disabled=isDisabled(state);const classes=["shivanya-bar-chart",disabled?"is-disabled":"",isEmpty(state,data)?"is-empty":"",className].filter(Boolean).join(" ");if(isLoading(state))return <div className={classes} style={style}><Skeleton rows={data.length||5}/></div>;if(isEmpty(state,data))return <div className={classes} style={style} role="img" aria-label="Bar chart"><div className="shivanya-chart-empty">No data available.</div></div>;function show(target:EventTarget|null){
  if(disabled||!(target instanceof Element))return;
  const bar=target.closest("[data-bar-index]");
  const wrapper=wrapperRef.current;
  if(!bar||!wrapper)return;
  const index=Number(bar.getAttribute("data-bar-index"));
  if(!data[index])return;
  const bounds=bar.getBoundingClientRect(), parent=wrapper.getBoundingClientRect();
  setActive({index,x:Math.max(0,Math.min(bounds.left-parent.left+8,parent.width- Math.min(280,parent.width))),y:Math.max(0,bounds.top-parent.top)});
}
const selected=active?data[active.index]:undefined;
const tooltipValue=selected?(valueFormatter?valueFormatter(selected.value??0):(selected.type??valueType)==="seconds"?formatSeconds(Number(selected.value??0)):typeof selected.value==="number"?new Intl.NumberFormat("en-IN",{maximumFractionDigits:20}).format(selected.value):selected.value??0):null;
return <div ref={wrapperRef} className={classes} style={style} role="img" aria-label="Bar chart" {...rest}><svg onPointerOver={event=>show(event.target)} onPointerOut={event=>{const next=event.relatedTarget;if(!(next instanceof Element)||!next.closest("[data-bar-index]"))setActive(null);}} onPointerLeave={()=>setActive(null)} onFocus={event=>show(event.target)} onBlur={()=>setActive(null)} onClick={event=>show(event.target)} onKeyDown={event=>{if(event.key==="Escape")setActive(null);else if(event.key==="Enter"||event.key===" ") {event.preventDefault();show(event.target);}}} width="100%" height={dimensions.height} viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}>{direction==="vertical"?<VerticalLayout data={data} dimensions={dimensions} animate={animate} animationDuration={animationDuration} showGrid={showGrid} showXAxis={showXAxis} showYAxis={showYAxis} showLabels={showLabels} showValues={showValues} valueFormatter={valueFormatter}/>:<HorizontalLayout data={data} dimensions={dimensions} animate={animate} animationDuration={animationDuration} showGrid={showGrid} showXAxis={showXAxis} showYAxis={showYAxis} showLabels={showLabels} showValues={showValues} valueFormatter={valueFormatter} labelPosition={labelPosition}/>}</svg>{!disabled&&active&&selected&&<Tooltip x={active.x} y={active.y} label={selected.tooltipLabel??selected.label??selected.name??"Value"} value={tooltipValue}/>}</div>}
function getDefaultWidth(size:BarChartProps["size"]){return ({xs:240,sm:320,md:420,lg:560,xl:720}[size??"lg"]??560)}
export default /*#__PURE__*/ memo(BarChart);
