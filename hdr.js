/* Header prototype: the GenZ round button pops a ring and a burst of little stars when it is pressed.
   (The switch itself is still handled by script.js; this only adds the press animation.) */
(function(){
  var sw=document.querySelector('.gzw .sw');if(!sw)return;
  sw.addEventListener('pointerdown',function(e){
    if(e.button>0)return;
    sw.classList.remove('pop');void sw.offsetWidth;sw.classList.add('pop');
    clearTimeout(sw._pop);sw._pop=setTimeout(function(){sw.classList.remove('pop')},750);
  });
})();
