
(function(){
 var s=document.currentScript,style=s.dataset.style,cta=s.dataset.cta||'Start',groups=(s.dataset.groups||'').split(',').filter(Boolean);
 var panel=document.querySelector('.menu-panel,.menu,.mobile-menu,.mobilemenu,.menuBackdrop,#drawer,#menu');
 var burger=document.querySelector('.menu-button,.burger,.menu-btn,.hamburger,.menuBtn,#menuBtn,#burger');
 if(!panel||!burger)return;
 document.body.classList.add('navstyle-'+style);
 panel.classList.add('nav-panel-varied');burger.classList.add('nav-burger-varied');
 var links=[].slice.call(panel.querySelectorAll('a[href]')).filter(function(a){return a.textContent.trim()&&!/mailto:/.test(a.getAttribute('href'))});
 var seen={},uniq=[];links.forEach(function(a){var t=a.textContent.trim().replace(/\s+/g,' ');if(!seen[t]){seen[t]=1;uniq.push(a)}});
 function clean(a){return a.textContent.trim().replace(/[›→↗]$/,'').trim()}
 if(style==='brex'&&uniq.length>=3&&!document.querySelector('.navstyle-top')){
  var nav=document.createElement('nav');nav.className='navstyle-top';nav.setAttribute('aria-label','Primary');
  var per=Math.ceil(uniq.length/Math.max(groups.length,1));
  groups.forEach(function(g,gi){
   var slice=uniq.slice(gi*per,(gi+1)*per);if(!slice.length)return;
   var d=document.createElement('div');d.className='navstyle-group';
   var b=document.createElement('button');b.type='button';b.textContent=g;b.setAttribute('aria-haspopup','true');
   var m=document.createElement('div');m.className='navstyle-drop';
   slice.forEach(function(a){var c=document.createElement('a');c.href=a.getAttribute('href');c.innerHTML='<span></span><span aria-hidden="true">›</span>';c.firstChild.textContent=clean(a);m.appendChild(c)});
   d.appendChild(b);d.appendChild(m);nav.appendChild(d);
  });
  var q=document.createElement('a');q.className='navstyle-quiet';q.href=uniq[0].getAttribute('href');q.textContent=s.dataset.quiet||'See sample';nav.appendChild(q);
  var c=document.createElement('a');c.className='navstyle-cta';c.href=s.dataset.ctaHref||uniq[uniq.length-1].getAttribute('href');c.textContent=cta;nav.appendChild(c);
  burger.parentNode.insertBefore(nav,burger);
 }
 if(style==='bold'&&!panel.querySelector('.navstyle-segbar')){
  var brand=document.querySelector('.brand');var brandText=brand?brand.textContent.trim().replace(/\s+/g,' '):'Menu';
  var bar=document.createElement('div');bar.className='navstyle-segbar';
  bar.innerHTML='<span class="seg-brand"></span><button type="button" class="seg-close" aria-label="Close menu">✕ Close</button><a class="seg-cta"></a>';
  bar.querySelector('.seg-brand').textContent=brandText;
  var segCta=bar.querySelector('.seg-cta');segCta.textContent=cta+'  →';segCta.href=s.dataset.ctaHref||(uniq[0]&&uniq[0].getAttribute('href'))||'#top';
  bar.querySelector('.seg-close').addEventListener('click',function(){burger.click()});
  panel.insertBefore(bar,panel.firstChild);
  var wrap=document.createElement('div');wrap.className='navstyle-bigwords';
  uniq.forEach(function(a){wrap.appendChild(a)});
  panel.appendChild(wrap);
  var foot=document.createElement('div');foot.className='navstyle-overlay-foot';
  foot.innerHTML='<div><b>Honest by default</b>Sample data is labelled. Nothing simulated is sold as live.</div><div><b>Proof first</b>Every score prints its reason. Check the method before you trust it.</div><div><b>Built to argue with</b>Move a weight, rerun the board, keep the brief.</div>';
  panel.appendChild(foot);
  var word=document.createElement('span');word.className='navstyle-menuword';word.textContent='Menu';burger.appendChild(word);
 }
})();
