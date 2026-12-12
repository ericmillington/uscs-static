#!/usr/bin/env node
/**
 * USCS static site builder. No dependencies: needs only Node 18+.
 *
 *   node build.js            build into ./dist
 *   BASE_PATH=/repo node build.js   build for a GitHub Pages project URL
 *
 * Pages live in src/pages/*.html (one file per page). Each starts with a
 * small header between --- lines, for example:
 *
 *   ---
 *   title: Contact Us
 *   description: Phone, fax and addresses for our two offices.
 *   ---
 *   <p>Page content…</p>
 *
 * Shared content (offices, phones, menus) lives in src/data/site.json.
 * The page layout, header and footer are the functions in this file.
 *
 * Shortcodes you can drop into any page body:
 *   [[locations]]   green band with both offices (as on the homepage)
 *   [[offices]]     office cards for light backgrounds (contact page)
 *   [[phones]]      the two phone numbers
 *   [[cta]]         Become a Patient / Refer a Patient buttons
 */

'use strict';

const fs = require( 'fs' );
const path = require( 'path' );

const ROOT = __dirname;
const SRC = path.join( ROOT, 'src' );
const OUT = path.join( ROOT, 'dist' );
const site = JSON.parse( fs.readFileSync( path.join( SRC, 'data', 'site.json' ), 'utf8' ) );
const BASE = ( process.env.BASE_PATH || '' ).replace( /\/+$/, '' );
const YEAR = new Date().getFullYear();

/* ---------- helpers ---------- */

const esc = ( s ) => String( s ?? '' )
	.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' )
	.replace( /"/g, '&quot;' ).replace( /'/g, '&#39;' );

const tel = ( n ) => 'tel:+1' + String( n ).replace( /\D+/g, '' );

const loc = ( id ) => site.locations.find( ( l ) => l.id === id );

const cityLine = ( l ) => `${ esc( l.city ) }, ${ esc( l.state ) } ${ esc( l.zip ) }`;

const icons = {
	phone: '<path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>',
	fax: '<path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z"/>',
	pin: '<path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>',
	menu: '<path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/>',
	up: '<path d="M12 4.6 4.6 12 6 13.4l5-5V20h2V8.4l5 5 1.4-1.4z"/>',
	heart: '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>',
};
const icon = ( name ) => `<svg class="uscs-icon uscs-icon-${ name }" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">${ icons[ name ] }</svg>`;

/** Parse "---\nkey: value\n---\nbody" */
function parsePage( raw, file ) {
	const m = raw.match( /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/ );
	if ( ! m ) {
		throw new Error( `${ file }: missing --- header --- block` );
	}
	const meta = {};
	m[ 1 ].split( /\r?\n/ ).forEach( ( line ) => {
		const kv = line.match( /^([A-Za-z_]+):\s*(.*)$/ );
		if ( kv ) {
			meta[ kv[ 1 ] ] = kv[ 2 ].trim();
		}
	} );
	return { meta, body: m[ 2 ] };
}

/* ---------- components ---------- */

function phonesBlock( cls = '' ) {
	return `<p class="larger-text brand-phones mb-0 ${ cls }">` +
		site.phoneOrder.map( loc ).map( ( l ) =>
			`<span class="d-block"><span class="home-highlight">${ esc( l.name ) }, NY</span> <a href="${ tel( l.phone ) }" class="phone-link">${ esc( l.phone ) }</a></span>`
		).join( '' ) + '</p>';
}

function ctaButtons( extra = 'btn-group-lg' ) {
	return `<div class="hero-actions ${ extra }">
		<a href="/become-a-patient/" class="btn btn-danger btn-lift">Become a Patient</a>
		<a href="/refer-a-patient/" class="btn btn-primary btn-lift">Refer a Patient</a>
	</div>`;
}

function locationsBand() {
	const cards = site.locations.map( ( l, i ) => `
		<div class="col-md-6 reveal" data-delay="${ ( i * 0.12 ).toFixed( 2 ) }">
			<div class="row align-items-center location-card">
				<div class="col-4">
					<a class="map-link map-thumb" href="${ esc( l.mapUrl ) }" target="_blank" rel="noopener">
						<img src="${ esc( l.mapImage ) }" alt="Map of the ${ esc( l.name ) } office (opens Google Maps)" class="rounded-circle img-fluid" width="215" height="215" loading="lazy">
					</a>
				</div>
				<div class="col-8">
					<p>
						<span class="name-highlight">${ esc( l.name ) } Location</span><br>
						${ esc( l.street ) }<br>
						${ l.suite ? esc( l.suite ) + '<br>' : '' }
						${ cityLine( l ) }<br>
						<a class="map-link locations-link" href="${ esc( l.mapUrl ) }" target="_blank" rel="noopener">View Map</a>
					</p>
					<p class="mb-0">
						<strong>Phone:</strong> <a class="locations-link" href="${ tel( l.phone ) }">${ esc( l.phone ) }</a><br>
						<strong>Fax:</strong> ${ esc( l.fax ) }
					</p>
				</div>
			</div>
		</div>` ).join( '' );

	return `<section class="locations header-spacing" aria-labelledby="locations-heading">
		<div class="container">
			<h2 id="locations-heading" class="visually-hidden">Our offices</h2>
			<div class="row gy-4">${ cards }</div>
		</div>
	</section>`;
}

function officeCards() {
	return '<div class="row gy-4 office-cards">' + site.locations.map( ( l, i ) => `
		<div class="col-md-6 reveal" data-delay="${ ( i * 0.12 ).toFixed( 2 ) }">
			<div class="office-card h-100">
				<a class="map-link map-thumb" href="${ esc( l.mapUrl ) }" target="_blank" rel="noopener">
					<img src="${ esc( l.mapImage ) }" alt="Map of the ${ esc( l.name ) } office (opens Google Maps)" class="rounded-circle" width="120" height="120" loading="lazy">
				</a>
				<div>
					<h2 class="h4">${ esc( l.name ) } Office</h2>
					<p class="mb-2">${ esc( l.street ) }<br>${ l.suite ? esc( l.suite ) + '<br>' : '' }${ cityLine( l ) }<br>
						<a href="${ esc( l.mapUrl ) }" target="_blank" rel="noopener">View map</a></p>
					<p class="mb-0"><strong>Phone:</strong> <a href="${ tel( l.phone ) }">${ esc( l.phone ) }</a><br>
						<strong>Fax:</strong> ${ esc( l.fax ) }</p>
				</div>
			</div>
		</div>` ).join( '' ) + '</div>';
}

/**
 * Placeholder shown where the old WordPress upload forms were, until a
 * HIPAA-compliant form service is chosen. Never replace this with a form that
 * emails or stores patient files without a BAA in place.
 */
function formPending( kind ) {
	const phones = site.phoneOrder.map( loc ).map( ( l ) =>
		`<li><strong>${ esc( l.name ) }:</strong> <a href="${ tel( l.phone ) }">${ esc( l.phone ) }</a></li>` ).join( '' );
	const text = kind === 'employment'
		? 'Our online inquiry form is being updated. In the meantime, please call either office and ask about private practice opportunities.'
		: 'Online form submission is being moved to a new secure service. Until it’s ready, please call either office and our staff will tell you how to send your completed form.';
	return `<div class="form-pending" role="note">
		<h3 class="h5">Online submission coming soon</h3>
		<p>${ text }</p>
		<ul class="list-unstyled mb-0">${ phones }</ul>
	</div>`;
}

const shortcodes = {
	'form-pending-patient': () => formPending( 'patient' ),
	'form-pending-employment': () => formPending( 'employment' ),
	locations: locationsBand,
	offices: officeCards,
	phones: () => phonesBlock(),
	cta: () => ctaButtons(),
};

/** Add "PDF, 420 KB" after every link to a file in /assets/files. */
function annotateFiles( html ) {
	return html.replace( /(<a\b[^>]*href="\/assets\/files\/([^"]+\.pdf)"[^>]*>)([\s\S]*?)<\/a>/g, ( all, open, file, text ) => {
		const full = path.join( SRC, 'assets', 'files', file );
		if ( ! fs.existsSync( full ) ) {
			throw new Error( `Linked file missing: /assets/files/${ file }` );
		}
		const kb = fs.statSync( full ).size / 1024;
		const size = kb >= 1024 ? `${ ( kb / 1024 ).toFixed( 1 ) } MB` : `${ Math.round( kb ) } KB`;
		return `${ open }${ text }</a> <span class="file-meta">PDF, ${ size }</span>`;
	} );
}

function applyShortcodes( body ) {
	return body.replace( /(?:<p>\s*)?\[\[([a-z-]+)\]\](?:\s*<\/p>)?/g, ( all, name ) => {
		if ( ! shortcodes[ name ] ) {
			throw new Error( `Unknown shortcode [[${ name }]]` );
		}
		return shortcodes[ name ]();
	} );
}

/* ---------- layout ---------- */

function navMenu( current ) {
	const isActive = ( item ) => item.url === current || ( item.children || [] ).some( ( c ) => c.url === current );
	return '<ul id="primary-menu" class="navbar-nav">' + site.nav.map( ( item, i ) => {
		const active = isActive( item ) ? ' active' : '';
		if ( item.children ) {
			return `<li class="nav-item dropdown">
				<a href="#" class="nav-link dropdown-toggle${ active }" id="nav-dd-${ i }" role="button" data-bs-toggle="dropdown" aria-expanded="false">${ esc( item.label ) }</a>
				<ul class="dropdown-menu depth_0" aria-labelledby="nav-dd-${ i }">` +
				item.children.map( ( c ) => `<li><a class="dropdown-item${ c.url === current ? ' active" aria-current="page' : '' }" href="${ esc( c.url ) }">${ esc( c.label ) }</a></li>` ).join( '' ) +
				'</ul></li>';
		}
		return `<li class="nav-item"><a class="nav-link${ active }" href="${ esc( item.url ) }"${ item.url === current ? ' aria-current="page"' : '' }>${ esc( item.label ) }</a></li>`;
	} ).join( '' ) + '</ul>';
}

function header( current ) {
	const phones = site.phoneOrder.map( loc ).map( ( l ) =>
		`<a href="${ tel( l.phone ) }">${ icon( 'phone' ) } <span>${ esc( l.name ) }</span> ${ esc( l.phone ) }</a>` ).join( '' );

	return `<a class="skip-link visually-hidden-focusable" href="#main">Skip to content</a>
<div id="page" class="site">
	<header id="masthead" class="site-header">
		<nav id="nav-main" class="navbar navbar-expand-lg site-navbar" aria-label="Main">
			<div class="container">
				<div class="offcanvas offcanvas-end" tabindex="-1" id="offcanvas-navbar" aria-labelledby="offcanvas-navbar-label">
					<div class="offcanvas-header">
						<span class="h5 mb-0" id="offcanvas-navbar-label">Menu</span>
						<button type="button" class="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Close menu"></button>
					</div>
					<div class="offcanvas-body">
						${ navMenu( current ) }
						<div class="offcanvas-contact d-lg-none">${ phones }</div>
					</div>
				</div>
				<button class="navbar-toggler-btn d-lg-none ms-auto" type="button" data-bs-toggle="offcanvas" data-bs-target="#offcanvas-navbar" aria-controls="offcanvas-navbar" aria-label="Open menu">
					${ icon( 'menu' ) }<span>Menu</span>
				</button>
			</div>
		</nav>
	</header>`;
}

function footer() {
	const offices = site.locations.map( ( l, i ) => `
		<div class="col-sm-6 col-lg-3 footer-location reveal" data-delay="${ ( ( i + 1 ) * 0.1 ).toFixed( 2 ) }">
			<h2 class="footer-heading">${ esc( l.name ) } Office</h2>
			<address class="mb-2">
				<a href="${ esc( l.mapUrl ) }" target="_blank" rel="noopener" class="footer-address">${ icon( 'pin' ) }
					<span>${ esc( l.street ) }<br>${ l.suite ? esc( l.suite ) + '<br>' : '' }${ cityLine( l ) }</span></a>
			</address>
			<ul class="list-unstyled footer-contact mb-0">
				<li><a href="${ tel( l.phone ) }">${ icon( 'phone' ) }<span class="visually-hidden">Phone:</span> ${ esc( l.phone ) }</a></li>
				<li class="footer-fax">${ icon( 'fax' ) }<span class="visually-hidden">Fax:</span> ${ esc( l.fax ) } <small>(fax)</small></li>
			</ul>
		</div>` ).join( '' );

	const links = site.quickLinks.map( ( q ) => `<li><a href="${ esc( q.url ) }">${ esc( q.label ) }</a></li>` ).join( '' );

	return `<footer id="colophon" class="site-footer">
		<div class="footer-crisis">
			<div class="container d-flex flex-wrap align-items-center gap-2 gap-md-3">
				<span class="crisis-icon" aria-hidden="true">${ icon( 'heart' ) }</span>
				<p class="mb-0"><strong>In crisis or need to talk now?</strong> Call or text <a href="tel:988">988</a>
				(Suicide &amp; Crisis Lifeline, 24/7) or chat at <a href="https://988lifeline.org/" target="_blank" rel="noopener">988lifeline.org</a>.
				In an emergency, call <a href="tel:911">911</a>.</p>
			</div>
		</div>
		<div class="footer-main">
			<div class="container">
				<div class="row gy-5">
					<div class="col-lg-3 footer-about reveal">
						<a href="/" class="footer-logo" rel="home"><img src="/assets/img/logo.svg" width="300" height="94" alt="${ esc( site.name ) } – home" loading="lazy"></a>
						<p class="mt-3">A full spectrum of mental health services for children, adolescents, adults and families in Malta and Niskayuna, New York.</p>
						<div class="footer-cta d-flex flex-wrap gap-2">
							<a href="/become-a-patient/" class="btn btn-danger btn-lift">Become a Patient</a>
							<a href="/refer-a-patient/" class="btn btn-outline-light btn-lift">Refer a Patient</a>
						</div>
					</div>
					${ offices }
					<nav class="col-sm-6 col-lg-3 footer-links reveal" data-delay="0.30" aria-labelledby="footer-links-heading">
						<h2 class="footer-heading" id="footer-links-heading">Quick Links</h2>
						<ul class="list-unstyled footer-menu">${ links }</ul>
					</nav>
				</div>
			</div>
		</div>
		<div class="bootscore-info footer-bottom">
			<div class="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-2">
				<small>&copy; ${ YEAR } ${ esc( site.shortName ) }. All rights reserved.</small>
			</div>
		</div>
	</footer>
	<a href="#page" class="back-to-top" aria-label="Back to top">${ icon( 'up' ) }</a>
</div>`;
}

function brandBar() {
	return `<div class="row align-items-center brand-bar">
		<div class="col-md-5 col-lg-4">
			<a href="/" class="brand-logo" rel="home"><img src="/assets/img/logo.svg" width="300" height="94" alt="${ esc( site.name ) } – home"></a>
		</div>
		<div class="col-md-7 col-lg-8 text-md-end">${ phonesBlock() }</div>
	</div>`;
}

function homeMain( body ) {
	return `<main id="main" class="site-main">
	<section class="home-hero">
		<div class="container">
			<div class="row align-items-center header-spacing">
				<div class="col-md-6 center-for-phone">
					<a href="/" class="brand-logo reveal" rel="home"><img src="/assets/img/logo.svg" width="300" height="94" alt="${ esc( site.name ) } – ${ esc( site.practice ) }"></a>
					<h1 class="visually-hidden">${ esc( site.name ) }</h1>
					<div class="homepage-copy reveal" data-delay="0.10">${ applyShortcodes( body ) }</div>
					<div class="reveal" data-delay="0.20">${ phonesBlock( 'home-phones' ) }</div>
					<div class="button-padding reveal" data-delay="0.30">${ ctaButtons() }</div>
				</div>
				<div class="col-md-6 center-for-phone hero-art">
					<picture class="reveal reveal-zoom" data-delay="0.15">
						<source type="image/webp" srcset="/assets/img/uscs-puzzle-man-600.webp 600w, /assets/img/uscs-puzzle-man-900.webp 900w" sizes="(min-width: 768px) 450px, 75vw">
						<img class="img-fluid puzzle-guy" src="/assets/img/uscs-puzzle-man-900.jpg" srcset="/assets/img/uscs-puzzle-man-600.jpg 600w, /assets/img/uscs-puzzle-man-900.jpg 900w" sizes="(min-width: 768px) 450px, 75vw" width="900" height="879" alt="" fetchpriority="high">
					</picture>
				</div>
			</div>
		</div>
	</section>
	${ locationsBand() }
</main>`;
}

function pageMain( meta, body ) {
	return `<main id="main" class="site-main">
	<div class="container page-shell">
		${ brandBar() }
		<article class="content page-body">
			<h1 class="entry-title reveal">${ esc( meta.title ) }</h1>
			<div class="entry-content">${ annotateFiles( applyShortcodes( body ) ) }</div>
		</article>
	</div>
</main>`;
}

function document( meta, main, current ) {
	const title = current === '/' ? `${ site.name } | ${ site.practice }` : `${ meta.title } | ${ site.name }`;
	const description = meta.description || site.description;
	const canonical = site.url + current;
	const csp = [
		"default-src 'self'",
		"img-src 'self' data:",
		"font-src 'self'",
		"style-src 'self'",
		"script-src 'self'",
		"connect-src 'self'",
		"frame-src " + ( meta.frames || "'none'" ),
		"form-action " + ( meta.forms || "'self'" ),
		"base-uri 'self'",
		"object-src 'none'",
	].join( '; ' );

	return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<meta http-equiv="Content-Security-Policy" content="${ csp }">
	<meta name="referrer" content="strict-origin-when-cross-origin">
	<title>${ esc( title ) }</title>
	<meta name="description" content="${ esc( description ) }">
	<link rel="canonical" href="${ esc( canonical ) }">
	<meta property="og:type" content="website">
	<meta property="og:title" content="${ esc( title ) }">
	<meta property="og:description" content="${ esc( description ) }">
	<meta property="og:url" content="${ esc( canonical ) }">
	<meta property="og:image" content="${ esc( site.url ) }/assets/img/logo@2x.png">
	<meta name="theme-color" content="${ esc( site.themeColor ) }">
	<link rel="icon" href="/assets/img/puzzle-piece.ico">
	<link rel="preload" href="/assets/fonts/roboto-400.woff" as="font" type="font/woff" crossorigin>
	<script src="/assets/js/head.js"></script>
	<link rel="stylesheet" href="/assets/css/fonts.css">
	<link rel="stylesheet" href="/assets/css/bootstrap.css">
	<link rel="stylesheet" href="/assets/css/site-styles.css">
	<link rel="stylesheet" href="/assets/css/enhancements.css">
	${ meta.noindex === 'true' ? '<meta name="robots" content="noindex">' : '' }
</head>
<body class="${ current === '/' ? 'home' : 'page' }">
${ header( current ) }
${ main }
${ footer() }
<script defer src="/assets/js/bootstrap.bundle.js"></script>
<script defer src="/assets/js/site.js"></script>
</body>
</html>
`;
}

/* ---------- build ---------- */

function withBase( html ) {
	if ( ! BASE ) {
		return html;
	}
	return html
		.replace( /\b(href|src|action)="\/(?!\/)/g, `$1="${ BASE }/` )
		.replace( /\bsrcset="([^"]+)"/g, ( m, v ) => `srcset="${ v.replace( /(^|,\s*)\/(?!\/)/g, `$1${ BASE }/` ) }"` );
}

function copyDir( from, to ) {
	fs.mkdirSync( to, { recursive: true } );
	for ( const entry of fs.readdirSync( from, { withFileTypes: true } ) ) {
		const a = path.join( from, entry.name );
		const b = path.join( to, entry.name );
		if ( entry.isDirectory() ) {
			copyDir( a, b );
		} else {
			fs.copyFileSync( a, b );
		}
	}
}

function build() {
	fs.rmSync( OUT, { recursive: true, force: true } );
	copyDir( path.join( SRC, 'assets' ), path.join( OUT, 'assets' ) );

	const urls = [];
	const files = fs.readdirSync( path.join( SRC, 'pages' ) ).filter( ( f ) => f.endsWith( '.html' ) ).sort();

	for ( const file of files ) {
		const { meta, body } = parsePage( fs.readFileSync( path.join( SRC, 'pages', file ), 'utf8' ), file );
		const slug = file.replace( /\.html$/, '' );
		if ( ! meta.title ) {
			throw new Error( `${ file }: needs a title:` );
		}

		let current;
		let outFile;
		if ( slug === 'index' ) {
			current = '/';
			outFile = path.join( OUT, 'index.html' );
		} else if ( slug === '404' ) {
			current = '/404.html';
			outFile = path.join( OUT, '404.html' );
			meta.noindex = 'true';
		} else {
			current = `/${ slug }/`;
			outFile = path.join( OUT, slug, 'index.html' );
		}

		const main = slug === 'index' ? homeMain( body ) : pageMain( meta, body );
		fs.mkdirSync( path.dirname( outFile ), { recursive: true } );
		fs.writeFileSync( outFile, withBase( document( meta, main, current ) ) );

		if ( slug !== '404' && meta.noindex !== 'true' ) {
			urls.push( current );
		}
	}

	fs.writeFileSync( path.join( OUT, 'sitemap.xml' ),
		'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		urls.map( ( u ) => `  <url><loc>${ site.url }${ u }</loc></url>` ).join( '\n' ) + '\n</urlset>\n' );
	fs.writeFileSync( path.join( OUT, 'robots.txt' ), `User-agent: *\nAllow: /\n\nSitemap: ${ site.url }/sitemap.xml\n` );
	if ( site.customDomain ) {
		fs.writeFileSync( path.join( OUT, 'CNAME' ), site.customDomain + '\n' );
	}

	console.log( `Built ${ files.length } pages into dist/${ BASE ? ` (base path ${ BASE })` : '' }` );
}

build();
