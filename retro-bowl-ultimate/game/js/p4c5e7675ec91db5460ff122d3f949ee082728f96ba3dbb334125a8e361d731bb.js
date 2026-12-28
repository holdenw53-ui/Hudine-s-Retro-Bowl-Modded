/* Division II 2026: 32 berths, 15 AQs, 17 at-large, 8 per Super Region.
 * Uses the existing native postseason fixtures / savegame maps. */
(function(root){
"use strict";
if(!root || root.__rbc27D2Playoffs)return;
root.__rbc27D2Playoffs=true;
var REGIONS=[
 {id:4101,confs:[40,41,42,43],aq:[40,41,42,43]},
 {id:4102,confs:[44,45,46,47],aq:[44,45,46]},
 {id:4103,confs:[48,49,50,51],aq:[48,49,50,51]},
 {id:4104,confs:[52,53,54,55,56],aq:[52,53,54,55]}
];
var D3_REGIONS=[
 {id:4201,confs:[57,58,59,60,61,62,63,64],aq:[57,58,59,60,61,62,63,64]},
 {id:4202,confs:[65,66,67,68,69,70,71,72],aq:[65,66,67,68,69,70,71,72]},
 {id:4203,confs:[73,74,75,76,77,78,79],aq:[73,74,75,76,77,78,79]},
 {id:4204,confs:[80,81,82,83,84,85,86],aq:[80,81,82,83,84,85,86]}
];
var TITLES={40:7100,43:7101,46:7102,44:7103};
function hook(name,handler){
 var old=root[name]; if(typeof old!=="function")return;
 root[name]=handler(old);
 if(name==="gml_Script_s_get_pool_position" && root.RBC27?.layer)
   root.RBC27.layer('s_get_pool_position','dynasty/d2-playoffs',old);
 var game=root.JSON_game;
 if(!game||!Array.isArray(game.Scripts))return;
 var indexes=[];
 if(Array.isArray(game.ScriptNames)){
  var i=game.ScriptNames.indexOf(name);
  if(i>=0)indexes.push(i);
 }
 for(var j=0;j<game.Scripts.length;j++)
  if(game.Scripts[j]===old)indexes.push(j);
 indexes.forEach(function(i){game.Scripts[i]=root[name];});
}
function master(inst,other){
 try{
  return root.yyInst(inst,other,root.global.gmlg_m);
 }catch(e){
  try{return root.yyInst(inst,other,root.YYASSET_REF(0x00000062));}
  catch(_){return null;}
 }
}
function deref(inst,other,ref){
 try{return root.yyInst(inst,other,ref)||ref;}catch(e){return ref;}
}
function uid(ref,inst,other){
 var o=deref(inst,other,ref);
 return Number(o&&o.gmluid);
}
function cnf(ref,inst,other){
 var o=deref(inst,other,ref);
 return Number(o&&o.gmlcnf_id);
}
function map(map,key){
 try{return root.ds_map_find_value(map,key);}catch(e){return undefined;}
}
function allFixtures(gm){
 var schedule=gm&&gm.gmlschedule,items=[];
 if(!schedule)return items;
 try{
  for(var i=0,n=root.ds_list_size(schedule);i<n;i++)
   items.push(root.ds_list_find_value(schedule,i));
 }catch(e){console.warn("[D2 playoffs] Cannot inspect schedule",e);}
 return items;
}
function fixtureByCid(fixtures,cid,mid){
 return fixtures.find(function(f){
  return Number(map(f,"cid"))===cid&&(mid==null||String(map(f,"mid"))===mid);
 });
}
function winner(f){
 if(!f)return -1;
 var a=Number(map(f,"away_team")),h=Number(map(f,"home_team")),
     as=Number(map(f,"away_score")),hs=Number(map(f,"home_score"));
 return a>=0&&h>=0&&as>=0&&hs>=0&&as!==hs?(as>hs?a:h):-1;
}
function rankRows(inst,other,tier){
 var gm=master(inst,other);
 if(!gm)return [];
 tier=Number(tier)||3;
 try{root.gml_Script_s_subdivision_update_rankings(inst,other,tier);}
 catch(e){console.warn("["+(tier===4?"D3":"D2")+" playoffs] rankings unavailable",e);}
 var d=gm.gmlsubdiv_data&&deref(inst,other,gm.gmlsubdiv_data[tier]);
 return d&&Array.isArray(d.gmlrankings)?d.gmlrankings:[];
}
function confWinner(cid,inst,other,fixtures){
 var title=TITLES[cid];
 if(title){
  var f=fixtureByCid(fixtures,title);
  if(f)return winner(f);
  // Older saves can lack the newly added Week 15 title fixture.
 }
 try{
  var comp=cid>=57&&cid<=86?257+cid-57:240+cid-40;
  return uid(root.gml_Script_s_get_competition_winner(inst,other,comp),inst,other);
 }catch(e){return -1;}
}
function playedDivision(fixtures,tier){
 var records=new Map();
 var min=tier===4?459:(tier===3?299:0),max=tier===4?702:(tier===3?458:0);
 fixtures.forEach(function(f){
  var week=Number(map(f,"week")),a=Number(map(f,"away_team")),
      h=Number(map(f,"home_team")),as=Number(map(f,"away_score")),
      hs=Number(map(f,"home_score"));
  if(week>14||a<min||a>max||h<min||h>max||
     as<0||hs<0||as===hs)return;
  if(!records.has(a))records.set(a,{played:0,wins:0});
  if(!records.has(h))records.set(h,{played:0,wins:0});
  records.get(a).played++;records.get(h).played++;
  if(as>hs)records.get(a).wins++;else records.get(h).wins++;
 });
 return records;
}
function selectRegion(rows,region,inst,other,fixtures,tier){
 var eligible=rows.filter(function(r){return region.confs.indexOf(cnf(r,inst,other))>=0;});
 var byId=new Map(eligible.map(function(r){return [uid(r,inst,other),r];}));
 var selected=[],seen=new Set();
 function add(r){var id=uid(r,inst,other);
  if(!r||!Number.isInteger(id)||seen.has(id))return;
  selected.push(r);seen.add(id);
 }
 for(var i=0;i<region.aq.length;i++){
  var cid=region.aq[i],id=confWinner(cid,inst,other,fixtures);
  var team=byId.get(id);
  if(!team){
   console.warn("[D2 playoffs] Missing AQ",cid,id);
   return [];
  }
  add(team);
 }
 // The NCAA normally requires a .500 DII record for at-large eligibility.
 // If a simulated region has too few eligible schools, fill with the best
 // remaining teams rather than leave its eight-team regional bracket empty.
 var records=playedDivision(fixtures,tier||3);
 eligible.forEach(function(team){
  if(selected.length===8)return;
  var r=records.get(uid(team,inst,other));
  if(!r||r.played===0||r.wins*2>=r.played)add(team);
 });
 eligible.forEach(function(team){if(selected.length<8)add(team);});
 var order=new Map(rows.map(function(r,i){return [uid(r,inst,other),i];}));
 selected.sort(function(a,b){return order.get(uid(a,inst,other))-order.get(uid(b,inst,other));});
 return selected.length===8?selected:[];
}
function regionalWinners(fixtures,regions){
 var results={};
 (regions||REGIONS).forEach(function(r){
  var f=fixtureByCid(fixtures,r.id,"1.01");
  var id=winner(f);
  if(id>=0)results[r.id]=id;
 });
 return results;
}
function compete(inst,other,cid){
 try{return deref(inst,other,root.gml_Script_s_get_competition(inst,other,cid));}
 catch(e){return null;}
}
function compute(inst,other,cid){
 var gm=master(inst,other);
 var d3=cid>=4200&&cid<=4204,tier=d3?4:3;
 var national=d3?4200:4100;
 if(!gm||Number(gm.gmlweek)<(cid===national?20:16))return [];
 var rows=rankRows(inst,other,tier);
 if(!rows.length)return [];
 var fixtures=allFixtures(gm);
 if(cid===national){
  var regions=d3?D3_REGIONS:REGIONS;
  var winners=regionalWinners(fixtures,regions);
  if(Object.keys(winners).length!==4)return [];
  var byId=new Map(rows.map(function(r){return [uid(r,inst,other),r];}));
  var four=regions.map(function(r){return byId.get(winners[r.id]);});
  if(four.some(function(r){return !r;}))return [];
  var order=new Map(rows.map(function(r,i){return [uid(r,inst,other),i];}));
  four.sort(function(a,b){return order.get(uid(a,inst,other))-order.get(uid(b,inst,other));});
  return four;
 }
 var regions=d3?D3_REGIONS:REGIONS;
 var region=regions.find(function(r){return r.id===cid;});
 return region?selectRegion(rows,region,inst,other,fixtures,tier):[];
}
function getPool(inst,other,cid){
 var gm=master(inst,other),comp=compete(inst,other,cid);
 if(!gm||!comp||comp===-4)return [];
 var d3=cid>=4200&&cid<=4204,national=d3?4200:4100;
 var count=cid===national?4:8;
 var seedKey=d3?"gmlrbcD3SeedYear":"gmlrbcD2SeedYear";
 if(comp[seedKey]===gm.gmlyear&&Array.isArray(comp.gmlpool)&&comp.gmlpool.length===count)
  return comp.gmlpool;
 var result=compute(inst,other,cid);
 if(result.length===count){
  comp.gmlpool=result;
  comp[seedKey]=gm.gmlyear;
  console.info("["+(d3?"D3":"D2")+" playoffs] Seeded "+cid+": "+result.map(function(r){return uid(r,inst,other);}).join(","));
 } else if(Number(gm.gmlweek)>=(cid===national?20:16)){
  console.warn("["+(d3?"D3":"D2")+" playoffs] Pending/incomplete bracket "+cid+": "+result.length+"/"+count);
 }
 return result;
}
function competitionId(cfg){
 var s=String(cfg||"");
 if(!/^tier:[34];\s*num:(?:8|4);/.test(s))return -1;
 if(s.indexOf("tm:c_win:4101,4102,4103,4104")>=0)return 4100;
 if(s.indexOf("tm:c_win:4201,4202,4203,4204")>=0)return 4200;
 for(var i=0;i<REGIONS.length;i++){
  var region=REGIONS[i];
  var compIds=region.aq.map(function(cid){return cid+200;}).join(",");
  if(s.indexOf("tm:win:"+compIds)>=0)return region.id;
 }
 for(var j=0;j<D3_REGIONS.length;j++){
  var d3=D3_REGIONS[j];
  var d3CompIds=d3.aq.map(function(cid){return cid+200;}).join(",");
  if(s.indexOf("tm:win:"+d3CompIds)>=0)return d3.id;
 }
 return -1;
}
hook("gml_Script_s_get_competition_pool",function(old){
 return function(inst,other,config){
  var id=competitionId(config);
  return id<0?old.apply(this,arguments):getPool(inst,other,id);
 };
});
hook("gml_Script_s_get_pool_position",function(old){
 return function(inst,other,seed,fixture){
  var cid=Number(map(fixture,"cid"));
  var d2=cid===4100||(cid>=4101&&cid<=4104);
  var d3=cid===4200||(cid>=4201&&cid<=4204);
  if(!d2&&!d3)return old.apply(this,arguments);
  var items=getPool(inst,other,cid),n=Number(seed);
  return n>=1&&n<=items.length?uid(items[n-1],inst,other):-1;
 };
});
// Native m_win looks up the first matching mid in the entire FCS/D2 schedule.
// D2 match IDs repeat between all four regions; always match BOTH cid and mid.
hook("gml_Script_s_get_team_from_tag",function(old){
 return function(inst,other,source,schedule,pass,fixture){
  var cid=Number(map(fixture,"cid"));
  var d2=cid===4100||(cid>=4101&&cid<=4104);
  var d3=cid===4200||(cid>=4201&&cid<=4204);
  if((!d2&&!d3)||
    typeof source!=="string"||source.slice(0,9)!=="tm:m_win:")
   return old.apply(this,arguments);
  if(pass!==undefined&&Number(pass)>1)return -4;
  var gm=master(inst,other),list=gm&&allFixtures(gm);
  if(!list)return -1;
  var mid=source.slice(9),f=fixtureByCid(list,cid,mid);
  return winner(f);
 };
});
root.RBC27D2PlayoffDiagnostics={
 compute:compute,selectRegion:selectRegion,regionalWinners:regionalWinners,
 regions:REGIONS,d3Regions:D3_REGIONS,titles:TITLES,scan:function(){
  var gm=master(null,null),list=allFixtures(gm);
  return {year:gm&&gm.gmlyear,week:gm&&gm.gmlweek,
   championships:list.filter(function(f){return [7100,7101,7102,7103].includes(Number(map(f,"cid")));}).length,
   regional:list.filter(function(f){return Number(map(f,"cid"))>=4101&&Number(map(f,"cid"))<=4104;}).length,
   national:list.filter(function(f){return Number(map(f,"cid"))===4100;}).length,
   d3Regional:list.filter(function(f){return Number(map(f,"cid"))>=4201&&Number(map(f,"cid"))<=4204;}).length,
   d3National:list.filter(function(f){return Number(map(f,"cid"))===4200;}).length};
 }
};
})(typeof window!=="undefined"?window:null);
