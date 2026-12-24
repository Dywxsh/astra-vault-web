function jump(){
 const target=document.getElementById(location.hash.slice(1));
 if(!target)return;
 let parent=target;
 while(parent){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement}
 if(target.closest('details'))requestAnimationFrame(()=>target.scrollIntoView());
}
addEventListener('hashchange',jump);
addEventListener('click',e=>{if(e.target.closest('a')?.hash===location.hash && location.hash)jump()});
jump();
