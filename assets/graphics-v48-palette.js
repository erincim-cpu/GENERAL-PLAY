/* V4.8 visual faction palettes. Only clothing and painted exterior surfaces.
   No rings, flags, insignia, stripes or changes to unit mechanics. */
(function(root){
'use strict';
const neutralNames=/^(face|nose|neck|hand|rider_head|horse_|mane|tail$|hoof|eye|ear|boot|rider_boot|belt|buckle|strap|pouch|extra_pouch|wood_stock|rear_stock|short_stock|gun_|receiver|rifle_silhouette|equipment_grip|hub_bolt|hub_mark|hub_cap|rubber_rim|wheel_tire|tire|lamp|visor|windows|cockpit|sight|blade|blade_tip|muzzle_detail)/;
const clothing=/^(hips|jacket|upper_leg|lower_leg|sleeve|forearm|helmet|helmet_brim|rider_coat|rider_leg|rider_arm|rider_helmet|saddle_blanket|pack|rider_pack|backpack_roll)/;
const armor=/armor|turret_shell|fender|stowage|side_tool|engine_deck|commander_hatch|hatch_rim|mantlet|sleeve|shield|carriage|platform|stabilizer|turntable|mount|chassis|hood|wheel_hub|^hub$|^support|^base_plate|^equipment_crate|^fuselage|^main_wing|^tailplane|^tail_fin|^vertical_fin|^horizontal_fin|^engine_pod|^envelope$|^gondola/;
function role(type,name){
 name=String(name||'').toLowerCase();
 if(neutralNames.test(name))return null;
 if(['rifle','mg','at','storm'].includes(type))return clothing.test(name)?'cloth':null;
 if(type==='cav')return /^(rider_coat|rider_leg|rider_arm|rider_helmet|saddle_blanket)/.test(name)?'cloth':null;
 return armor.test(name)?'paint':null;
}
function apply(T,source,type,team){
 if(team!==1)return 0;
 const changed=new Map();let count=0;
 source.traverse(n=>{
  const r=role(type,n.name);if(!r||!n.isMesh||!n.material)return;
  const replace=m=>{
   if(!m?.color)return m;
   let variants=changed.get(m);if(!variants){variants=new Map();changed.set(m,variants);}
   if(!variants.has(r)){
    const c=m.clone();
    if(c.map){c.color.setHex(r==='paint'?0xa9b9e1:0xa5b5d8);}
    else{c.color.setHex(r==='cloth'?0x536578:0x566575);}
    variants.set(r,c);
   }
   return variants.get(r);
  };
  n.material=Array.isArray(n.material)?n.material.map(replace):replace(n.material);count++;
 });
 // Unused source materials are disposed, but shared textures stay attached.
 const used=new Set();source.traverse(n=>{for(const m of Array.isArray(n.material)?n.material:[n.material])if(m)used.add(m);});
 for(const m of changed.keys())if(!used.has(m))m.dispose();
 return count;
}
root.GeneralV48Palette=Object.freeze({role,apply});
})(window);