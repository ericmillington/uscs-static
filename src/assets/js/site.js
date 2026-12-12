/**
 * USCS front-end behaviour: sticky header state, scroll reveals,
 * back-to-top button and empty-search guard. No dependencies.
 */
( function () {
	'use strict';

	var doc = document;
	var root = doc.documentElement;
	var reduceMotion = window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

	/* Header shadow + back-to-top visibility */
	var header = doc.getElementById( 'masthead' );
	var toTop = doc.querySelector( '.back-to-top' );
	var ticking = false;

	function onScroll() {
		var y = window.scrollY || root.scrollTop;
		if ( header ) {
			header.classList.toggle( 'is-scrolled', y > 10 );
		}
		if ( toTop ) {
			toTop.classList.toggle( 'is-visible', y > 600 );
		}
		revealPassed();
		ticking = false;
	}

	var pending = [];

	// Reveal anything at or above the bottom of the viewport, so fast flings,
	// anchor jumps and in-page search never leave content hidden.
	function revealPassed() {
		if ( ! pending.length ) {
			return;
		}
		var limit = window.innerHeight;
		pending = pending.filter( function ( el ) {
			if ( el.getBoundingClientRect().top < limit ) {
				el.classList.add( 'is-visible' );
				return false;
			}
			return true;
		} );
	}

	window.addEventListener( 'scroll', function () {
		if ( ! ticking ) {
			window.requestAnimationFrame( onScroll );
			ticking = true;
		}
	}, { passive: true } );

	if ( toTop ) {
		toTop.addEventListener( 'click', function ( e ) {
			e.preventDefault();
			window.scrollTo( { top: 0, behavior: reduceMotion ? 'auto' : 'smooth' } );
			var skip = doc.querySelector( '.skip-link' );
			if ( skip ) {
				skip.focus( { preventScroll: true } );
			}
		} );
	}

	/* Delays set in markup as data-delay="0.2" (seconds) */
	doc.querySelectorAll( '[data-delay]' ).forEach( function ( el ) {
		el.style.setProperty( '--reveal-delay', parseFloat( el.getAttribute( 'data-delay' ) ) + 's' );
	} );

	/* Scroll reveal: also applied to top-level blocks inside page content */
	doc.querySelectorAll( '.page-body .entry-content > *' ).forEach( function ( el, i ) {
		if ( i < 12 && ! el.classList.contains( 'reveal' ) ) {
			el.classList.add( 'reveal' );
			el.style.setProperty( '--reveal-delay', Math.min( i * 0.06, 0.36 ) + 's' );
		}
	} );

	var items = doc.querySelectorAll( '.reveal' );

	if ( reduceMotion || ! ( 'IntersectionObserver' in window ) ) {
		items.forEach( function ( el ) {
			el.classList.add( 'is-visible' );
		} );
	} else {
		var io = new IntersectionObserver( function ( entries ) {
			entries.forEach( function ( entry ) {
				if ( entry.isIntersecting ) {
					entry.target.classList.add( 'is-visible' );
					io.unobserve( entry.target );
				}
			} );
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 } );

		items.forEach( function ( el ) {
			io.observe( el );
		} );
		pending = Array.prototype.slice.call( items );
	}

	onScroll();
	window.addEventListener( 'load', revealPassed );

	/* Don't submit empty searches */
	doc.querySelectorAll( '.search-form' ).forEach( function ( form ) {
		form.addEventListener( 'submit', function ( e ) {
			var input = form.querySelector( 'input[name="s"]' );
			if ( input && ! input.value.trim() ) {
				e.preventDefault();
				input.focus();
			}
		} );
	} );
} )();
