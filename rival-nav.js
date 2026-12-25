(function(){
  var header=document.querySelector('header.top');
  var burger=document.getElementById('burger');
  var menu=document.getElementById('menu');
  if(!header||!burger||!menu)return;
  var items=[].slice.call(menu.querySelectorAll('.menuItem'));
  var label=burger.querySelector('.burgerLabel');
  var lockUntil=0;
  function sync(){
    var open=!menu.hidden && window.innerWidth<900;
    burger.setAttribute('aria-expanded',String(open));
    burger.setAttribute('aria-label',open?'Close menu':'Open menu');
    if(label)label.textContent=open?'Close':'Menu';
  }
  new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['hidden']});
  function setActive(href){
    items.forEach(function(a){a.classList.toggle('active',a.getAttribute('href')===href);});
  }
  items.forEach(function(a){
    a.addEventListener('click',function(){
      lockUntil=Date.now()+1200;
      setActive(a.getAttribute('href'));
      if(window.innerWidth<900){menu.hidden=true;sync();}
      a.blur();
    });
  });
  var brand=header.querySelector('.brand');
  if(brand)brand.addEventListener('click',function(){lockUntil=Date.now()+1200;setActive('#top');});
  function onScroll(){header.classList.toggle('scrolled',window.scrollY>24);}
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();sync();
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){
      if(Date.now()<lockUntil)return;
      entries.forEach(function(en){
        if(en.isIntersecting)setActive('#'+en.target.id);
      });
    },{rootMargin:'-25% 0px -65% 0px'});
    ['receipt','pricing','notify','proof'].forEach(function(id){
      var el=document.getElementById(id);if(el)io.observe(el);
    });
  }
})();
