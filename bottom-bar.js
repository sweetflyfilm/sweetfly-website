/* One shared bottom bar for every company page. */
(function () {
  if (document.querySelector('.sf-bottom-bar')) return;

  var bar = document.createElement('aside');
  var community = document.body.dataset.bottomAction === 'post';
  bar.className = 'sf-bottom-bar';
  bar.setAttribute('aria-label', community ? 'Newsletter, rent gear or post to the community' : 'Newsletter, rent gear or contact Sweet Flypaper');
  // Newsletter Signup (Grant 2026-12-08): left end of the bar; opens the Tally form 7XWEB0 in Tally's corner popup.
  bar.innerHTML = '<a class="sf-bottom-contact sf-bottom-news" href="https://tally.so/r/7XWEB0" data-tally-open="7XWEB0" data-tally-hide-title="1" target="_blank" rel="noopener noreferrer">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12h7M7 15h4"/></svg>' +
    '<span>Newsletter<span class="sf-bottom-news-detail"> Signup</span></span></a>' +
    '<a class="sf-bottom-rent" href="https://rent.sweetflyfilm.com/">' +
    '<span>Rent <span class="sf-bottom-rent-detail">gear from </span><strong>SweetFly Shop</strong></span><span aria-hidden="true">↗</span></a>' +
    '<a class="sf-bottom-contact" href="https://tally.so/r/ODPpg7" data-tally-open=\"ODPpg7\" data-tally-hide-title=\"1\" data-tally-emoji-text=\"👋🏾\" data-tally-emoji-animation=\"wave\" target="_blank" rel="noopener noreferrer">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 6 9 7 9-7"/></svg>' +
    '<span>Contact Us</span></a>';
  if (community) {
    var contact = bar.querySelector('.sf-bottom-contact:not(.sf-bottom-news)');
    var post = document.createElement('button');
    post.type = 'button';
    post.className = 'sf-bottom-contact';
    post.dataset.openPost = '';
    post.setAttribute('aria-haspopup', 'dialog');
    post.setAttribute('aria-controls', 'post-dialog');
    post.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m4 10 14-5v14L4 14zM4 10H2v4h2m3 1 1 6h4l-2-5M21 8v8"/></svg><span>Post Here</span>';
    contact.replaceWith(post);
  }
  document.body.appendChild(bar);

  var spacer = document.createElement('div');
  spacer.className = 'sf-bottom-bar-spacer';
  spacer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(spacer);

})();
