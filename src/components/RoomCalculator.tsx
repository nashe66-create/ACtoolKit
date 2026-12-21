import {useMemo,useState} from "react";

type Props={onUseCapacity?:(kw:number)=>void};
export default function RoomCalculator({onUseCapacity}:Props){
 const [length,setLength]=useState("5");const [width,setWidth]=useState("5");const [height,setHeight]=useState("2.4");
 const [people,setPeople]=useState("0");const [printers,setPrinters]=useState("0");const [computers,setComputers]=useState("0");const [coffeeMachines,setCoffeeMachines]=useState("0");
 const result=useMemo(()=>{const l=Number(length),w=Number(width),h=Number(height),valid=[l,w,h].every(v=>Number.isFinite(v)&&v>0);if(!valid)return null;
  const area=l*w,volume=area*h,emptyWatts=volume*40;
  const additionalWatts=(Math.max(0,Number(people)||0)*150)+(Math.max(0,Number(printers)||0)*250)+(Math.max(0,Number(computers)||0)*200)+(Math.max(0,Number(coffeeMachines)||0)*500);
  const totalWatts=emptyWatts+additionalWatts;
  return {area,volume,emptyWatts,additionalWatts,totalWatts,capacityKw:totalWatts/1000};
 },[length,width,height,people,printers,computers,coffeeMachines]);
 return <section className="panel"><div className="section-heading"><div><h2>Cooling capacity calculator</h2><p>Quick room sizing using the AC Quick Selector workbook method.</p></div><span>Preliminary estimate</span></div>
 <div className="filters"><label>Length (m)<input type="number" min="0.1" step="0.1" value={length} onChange={e=>setLength(e.target.value)}/></label><label>Width (m)<input type="number" min="0.1" step="0.1" value={width} onChange={e=>setWidth(e.target.value)}/></label><label>Height (m)<input type="number" min="0.1" step="0.1" value={height} onChange={e=>setHeight(e.target.value)}/></label></div>
 <h3>Additional heat sources</h3><p className="note">Enter the quantity of each item in the room. Workbook wattage allowances are applied automatically.</p>
 <div className="filters"><label>People (150 W each)<input type="number" min="0" step="1" value={people} onChange={e=>setPeople(e.target.value)}/></label><label>Printers (250 W each)<input type="number" min="0" step="1" value={printers} onChange={e=>setPrinters(e.target.value)}/></label><label>Computers (200 W each)<input type="number" min="0" step="1" value={computers} onChange={e=>setComputers(e.target.value)}/></label><label>Coffee machines (500 W each)<input type="number" min="0" step="1" value={coffeeMachines} onChange={e=>setCoffeeMachines(e.target.value)}/></label></div>
 {result&&<div className="calculator-result"><small>CALCULATED COOLING CAPACITY</small><h3>{result.capacityKw.toFixed(2)} kW</h3><p>{result.area.toFixed(1)} m² floor area · {result.volume.toFixed(1)} m³ room volume</p><div className="attribute"><span>Empty-room allowance (volume × 40 W/m³)</span><b>{Math.round(result.emptyWatts).toLocaleString("en-GB")} W</b></div><div className="attribute"><span>Additional heat sources</span><b>{Math.round(result.additionalWatts).toLocaleString("en-GB")} W</b></div><div className="attribute"><span>Total cooling requirement</span><b>{Math.round(result.totalWatts).toLocaleString("en-GB")} W</b></div><button onClick={()=>onUseCapacity?.(result.capacityKw)}>Use capacity in system selector →</button></div>}
 <p className="note">Method from the AC Quick Selector workbook: room volume (length × width × height) × 40 W/m³, plus additional heat-source allowances: people 150 W, printer 250 W, computer 200 W and coffee machine 500 W per item. This is a basic guide only. The workbook states that the on-site engineer is responsible for accurately determining sufficient room capacity. Confirm with a proper site assessment before specification.</p>
 </section>
}