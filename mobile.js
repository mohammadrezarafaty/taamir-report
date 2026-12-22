// Mobile helpers: table labels, sticky-nav highlight, back-to-top, one video at a time.
(function(){
  function labelTable(t){
    var heads=[].map.call(t.querySelectorAll('thead th'),function(th){return th.textContent.trim()});
    [].forEach.call(t.querySelectorAll('tbody tr'),function(tr){
      [].forEach.call(tr.children,function(td,i){
        if(td.hasAttribute('data-label'))return;
        var h=heads[i]||'';
        // First column of a comparison table, or "#", becomes the card title.
        if(i===0&&(h==='#'||t.classList.contains('cmp-t'))){td.classList.add('lead');td.setAttribute('data-label','');if(h==='#')td.textContent='#'+td.textContent.trim().replace(/^#/,'');return}
        td.setAttribute('data-label',h);
      });
    });
  }
  function labelAll(){[].forEach.call(document.querySelectorAll('table.ftab'),labelTable)}
  labelAll();
  [].forEach.call(document.querySelectorAll('table.ftab tbody'),function(tb){new MutationObserver(labelAll).observe(tb,{childList:true})});

  // Back to top
  var b=document.createElement('button');b.type='button';b.className='totop';b.setAttribute('aria-label','Back to top');b.textContent='↑';
  b.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});
  document.body.appendChild(b);
  var nav=document.querySelector('nav.scroll'),links=nav?[].slice.call(nav.querySelectorAll('a[href^="#"]')):[];
  var secs=links.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))});
  var tick=false;
  function onScroll(){
    tick=false;
    b.classList.toggle('show',window.scrollY>900);
    // Pick by position on the page: the nav order differs from the page order.
    var cur=-1,best=-Infinity,end=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4;
    secs.forEach(function(s,i){if(!s)return;var t=s.getBoundingClientRect().top;if((end||t<120)&&t>best){best=t;cur=i}});
    links.forEach(function(a,i){
      var on=i===cur;
      if(on!==a.classList.contains('on')){a.classList.toggle('on',on);if(on)nav.scrollLeft=a.offsetLeft-nav.offsetLeft-(nav.clientWidth-a.offsetWidth)/2}
    });
  }
  window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(onScroll)}},{passive:true});
  onScroll();

  // Only one video plays at a time
  document.addEventListener('play',function(e){
    [].forEach.call(document.querySelectorAll('video'),function(v){if(v!==e.target&&!v.paused)v.pause()});
  },true);
})();
