import {useMemo,useState} from "react";

type Props={onUseCapacity?:(kw:number)=>void};
export default function RoomCalculator({onUseCapacity}:Props){
 const [unit,setUnit]=useState<"m"|"ft">("m");
 const [length,setLength]=useState("5");const [width,setWidth]=useState("4");const [height,setHeight]=useState("2.4");
 const [room,setRoom]=useState("Living room");const [people,setPeople]=useState("2");const [sun,setSun]=useState("Average");const [insulation,setInsulation]=useState("Average");const [equipment,setEquipment]=useState("Normal");
 const result=useMemo(()=>{const factor=unit==="ft"?0.3048:1;const volume=Math.max(0,Number(length)||0)*Math.max(0,Number(width)||0)*Math.max(0,Number(height)||0)*factor**3;if(!volume)return null;
  const base=room==="Commercial / office"?45:room==="Kitchen / high-use"?48:room==="Bedroom"?36:40;
  const sunAdd=sun==="High / south-facing"?7:sun==="Low / shaded"?-3:0;
  const insulationAdd=insulation==="Poor"?7:insulation==="Good"?-4:0;
  const equipmentAdd=equipment==="High"?6:equipment==="Low"?-2:0;
  const occupancyAdd=Math.max(0,(Number(people)||0)-2)*100;
  const low=Math.max(0.5,(volume*(base-4+sunAdd+insulationAdd+equipmentAdd)+occupancyAdd)/1000);
  const high=Math.max(low,(volume*(base+4+sunAdd+insulationAdd+equipmentAdd)+occupancyAdd)/1000);
  return {volume,low,high,nominal:Math.round(((low+high)/2)*2)/2};
 },[unit,length,width,height,room,people,sun,insulation,equipment]);
 return <section className="panel"><div className="section-heading"><div><h2>Room cooling estimate</h2><p>Estimate a starting capacity from room volume and basic heat-gain conditions.</p></div><span>Preliminary estimate</span></div>
 <div className="filters"><label>Units<select value={unit} onChange={e=>setUnit(e.target.value as "m"|"ft")}><option value="m">Metres</option><option value="ft">Feet</option></select></label><label>Room length<input type="number" min="0" step="0.1" value={length} onChange={e=>setLength(e.target.value)}/></label><label>Room width<input type="number" min="0" step="0.1" value={width} onChange={e=>setWidth(e.target.value)}/></label><label>Ceiling height<input type="number" min="0" step="0.1" value={height} onChange={e=>setHeight(e.target.value)}/></label></div>
 <div className="filters"><label>Room use<select value={room} onChange={e=>setRoom(e.target.value)}><option>Living room</option><option>Bedroom</option><option>Commercial / office</option><option>Kitchen / high-use</option></select></label><label>Occupants<input type="number" min="0" max="50" value={people} onChange={e=>setPeople(e.target.value)}/></label><label>Sun exposure<select value={sun} onChange={e=>setSun(e.target.value)}><option>Average</option><option>High / south-facing</option><option>Low / shaded</option></select></label><label>Insulation<select value={insulation} onChange={e=>setInsulation(e.target.value)}><option>Average</option><option>Poor</option><option>Good</option></select></label><label>Equipment / appliances<select value={equipment} onChange={e=>setEquipment(e.target.value)}><option>Normal</option><option>High</option><option>Low</option></select></label></div>
 {result&&<div className="calculator-result"><small>ESTIMATED COOLING CAPACITY RANGE</small><h3>{result.low.toFixed(1)}–{result.high.toFixed(1)} kW</h3><p>Suggested starting point: <b>{result.nominal.toFixed(1)} kW</b> · Room volume {result.volume.toFixed(1)} m³</p><button onClick={()=>onUseCapacity?.(result.nominal)}>Use capacity in system selector →</button></div>}
 <p className="note">Method: preliminary volume-based estimate using an adjustable base range of 36–48 W/m³, with indicative adjustments for room use, occupancy, solar exposure, insulation and equipment. It is not a manufacturer sizing method or a formal heat-load calculation. Window area/orientation, ventilation, construction, local design conditions and detailed internal gains are not fully modelled. Confirm sizing with a competent room-by-room heat-load assessment before specification.</p>
 </section>
}