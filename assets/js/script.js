  // Every block below is isolated: if one fails, the others still run.
  // Menu itself works via pure CSS (checkbox hack) even if ALL of this JS fails.

  // nav scroll state (visual only, non-critical)
  try{
    var nav = document.getElementById('nav');
    window.addEventListener('scroll', function(){
      nav.classList.toggle('scrolled', window.scrollY > 40);
    });
  }catch(e){}

  // close mobile menu after tapping a link (enhancement only; menu still opens/closes without this)
  try{
    var navCheck = document.getElementById('nav-check');
    var navLinks = document.querySelectorAll('#nav-list a');
    for (var i=0; i<navLinks.length; i++){
      navLinks[i].addEventListener('click', function(){
        if (navCheck) navCheck.checked = false;
      });
    }
  }catch(e){}

  // scroll spy (active nav link)
  try{
    var links = document.querySelectorAll('#nav-list a');
    var sections = [];
    for (var i=0; i<links.length; i++){
      var target = document.querySelector(links[i].getAttribute('href'));
      sections.push(target);
    }
    var spy = function(){
      var idx = 0;
      var y = window.scrollY + 140;
      for (var i=0; i<sections.length; i++){
        if (sections[i] && sections[i].offsetTop <= y) idx = i;
      }
      for (var i=0; i<links.length; i++){
        links[i].classList.toggle('active', i===idx);
      }
    };
    window.addEventListener('scroll', spy);
    spy();
  }catch(e){}

  // reveal on scroll — progressive enhancement; content is visible by default in CSS,
  // this only ADDS a fade-in effect where supported.
  try{
    if ('IntersectionObserver' in window){
      var revealEls = document.querySelectorAll('.reveal');
      for (var i=0; i<revealEls.length; i++){ revealEls[i].classList.add('pre'); }
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(e){
          if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { threshold:.12, rootMargin:'0px 0px -40px 0px' });
      for (var i=0; i<revealEls.length; i++){ io.observe(revealEls[i]); }
    }
  }catch(e){}

  // competencia pills: scroll-to + active state
  try{
    var pills = document.querySelectorAll('.comp-pill');
    var compTargets = [];
    for (var i=0; i<pills.length; i++){
      compTargets.push(document.querySelector(pills[i].dataset.target));
    }
    for (var i=0; i<pills.length; i++){
      (function(target){
        pills[i].addEventListener('click', function(){
          if (target) target.scrollIntoView({behavior:'smooth', block:'start'});
        });
      })(compTargets[i]);
    }
    var compSpy = function(){
      var idx = -1;
      var y = window.scrollY + 200;
      for (var i=0; i<compTargets.length; i++){
        var s = compTargets[i];
        if (s && s.offsetTop <= y && s.offsetTop + s.offsetHeight > y) idx = i;
      }
      for (var i=0; i<pills.length; i++){ pills[i].classList.toggle('active', i===idx); }
    };
    window.addEventListener('scroll', compSpy);
    compSpy();
  }catch(e){}
