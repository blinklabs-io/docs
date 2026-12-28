// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLlmsTxt from 'starlight-llms-txt';
import optimizeDocImages from './src/plugins/optimize-doc-images.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://docs.blinklabs.io',
	redirects: {
		'/': '/home',
		'/es/guides/adder/002-quick-start-overview': '/es/guides/adder/002-operating-mode-overview/',
		'/ja/guides/adder/002-quick-start-overview': '/ja/guides/adder/002-operating-mode-overview/',
		'/es/guides/cdnsd': '/es/guides/cdnsd/001-cdnsd/',
		'/ja/guides/cdnsd': '/ja/guides/cdnsd/001-cdnsd/',
	},
	markdown: {
		rehypePlugins: [optimizeDocImages],
	},
	integrations: [
		starlight({
			favicon: 'favicon.ico',
			routeMiddleware: './src/sidebar-translations.ts',
			customCss: [
				'./src/styles/main.css',
				'./src/styles/custom.css',
			],
			head: [
				{
					tag: 'link',
					attrs: {
						rel: 'preconnect',
						href: 'https://fonts.googleapis.com',
					},
				},
				{
					tag: 'link',
					attrs: {
						rel: 'preconnect',
						href: 'https://fonts.gstatic.com',
						crossorigin: true,
					},
				},
				{
					tag: 'link',
					attrs: {
						rel: 'stylesheet',
						href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap',
						media: 'print',
						onload: "this.media='all'",
					},
				},
				{
					tag: 'noscript',
					content: '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&amp;family=JetBrains+Mono:wght@400;500;600&amp;display=swap">',
				},
				{
					tag: 'meta',
					attrs: {
						property: 'og:image',
						content: 'https://docs.blinklabs.io/blinklabs-share-image.jpg',
					},
				},
				{
					tag: 'meta',
					attrs: {
						property: 'og:image:width',
						content: '1200',
					},
				},
				{
					tag: 'meta',
					attrs: {
						property: 'og:image:height',
						content: '630',
					},
				},
				{
					tag: 'meta',
					attrs: {
						property: 'og:image:alt',
						content: 'Blink Labs UTxO blockchain engineering',
					},
				},
				{
					tag: 'meta',
					attrs: {
						name: 'twitter:card',
						content: 'summary_large_image',
					},
				},
				{
					tag: 'meta',
					attrs: {
						name: 'twitter:image',
						content: 'https://docs.blinklabs.io/blinklabs-share-image.jpg',
					},
				},
				{
					tag: 'meta',
					attrs: {
						name: 'twitter:image:alt',
						content: 'Blink Labs UTxO blockchain engineering',
					},
				},
			],
			title: 'Blink Labs',
			description: 'Guides and reference documentation for Blink Labs Cardano nodes, APIs, developer libraries, monitoring, and automation tools.',
			editLink: {
				baseUrl: 'https://github.com/blinklabs-io/docs/edit/main/',
			},
			lastUpdated: true,
			plugins: [
				starlightLlmsTxt({
					projectName: 'Blink Labs Cardano Documentation',
					description: 'Official documentation for Blink Labs open-source Cardano infrastructure and developer tooling, including Dingo, Adder, cardano-up, gOuroboros, APIs, monitoring, and automation.',
					details: `Use the abridged documentation for general questions and the product-specific sets for focused retrieval.

- Commands and configuration are product- and version-specific; do not mix instructions between products.
- Prefer quick-start and reference pages for current usage. Release notes describe historical changes.
- English is the canonical source used for these generated LLM documents. Japanese and Spanish translations are available on the documentation website.`,
					customSets: [
						{
							label: 'Quick starts',
							description: 'Entry points and setup guides across Blink Labs products',
							paths: [
								'home',
								'guides/*/001-*',
								'guides/*/002-*',
								'guides/cdnsd',
								'guides/docker-images',
							],
						},
						{
							label: 'Cardano nodes and operations',
							description: 'Dingo, cardano-up, cDNSd, and container operations',
							paths: [
								'guides/dingo/**',
								'guides/dingo-operator/**',
								'guides/cardano-up/**',
								'guides/cdnsd',
								'guides/docker-images',
							],
						},
						{
							label: 'APIs and transaction submission',
							description: 'Tx Submit, Tx Submit Mirror, and Bursa',
							paths: [
								'guides/txsubmit/**',
								'guides/txsubmit-api-mirror/**',
								'guides/bursa/**',
							],
						},
						{
							label: 'Monitoring and automation',
							description: 'Adder, nview, TxTop, and Bluefin guides',
							paths: [
								'guides/adder/**',
								'guides/nview/**',
								'guides/txtop/**',
								'guides/bluefin/**',
							],
						},
						{
							label: 'Developer libraries',
							description: 'gOuroboros and plutigo library documentation',
							paths: [
								'guides/gouroboros/**',
								'guides/plutigo/**',
							],
						},
					],
					optionalLinks: [
						{
							label: 'Documentation source',
							url: 'https://github.com/blinklabs-io/docs',
							description: 'Source repository and issue tracker for this documentation',
						},
						{
							label: 'Blink Labs projects',
							url: 'https://blinklabs.io/projects-open-source',
							description: 'Project overview and downloads',
						},
						{
							label: 'Blink Labs on GitHub',
							url: 'https://github.com/blinklabs-io',
							description: 'Canonical source repositories for Blink Labs software',
						},
					],
					promote: [
						'home',
						'guides/*/001-*',
						'guides/*/002-*',
					],
					demote: ['guides/**/releases/**'],
					exclude: ['guides/**/releases/**'],
					pageSeparator: '\n\n---\n\n',
					minify: {
						note: false,
						tip: false,
						caution: false,
						danger: false,
						details: true,
						whitespace: true,
						collapseCodeBlocks: false,
					},
					customSelectors: {
						all: ['.sl-anchor-link'],
					},
				}),
			],
			logo: {
				src: './src/assets/blinklabs-white.svg',
				replacesTitle: true,
			},
			components: {
				Footer: './src/components/docs-page-meta.astro',
				PageFrame: './src/components/page-frame.astro',
				SiteTitle: './src/components/site-title.astro',
			},
			social: [
				{ icon: 'external', label: 'Blink Labs home', href: 'https://blinklabs.io' },
				{ icon: 'github', label: 'GitHub', href: 'https://github.com/blinklabs-io/docs' },
			],
			defaultLocale: 'root',
			locales: {
				root: {
					label: 'English',
					lang: 'en',
				},
				ja: {
					label: '日本語',
					lang: 'ja',
				},
				es: {
					label: 'Español',
					lang: 'es',
				},
			},
			sidebar: [
				{
					label: 'Start here', translations: { es: 'Empieza aquí', ja: 'はじめに' },
					items: [
						{ label: 'Home', translations: { es: 'Inicio', ja: 'ホーム' }, slug: 'home' },
					],
				},
				{
					label: 'Nodes and operations', translations: { es: 'Nodos y operaciones', ja: 'ノードと運用' },
					items: [
						{ label: 'Dingo', collapsed: true, items: [{ autogenerate: { directory: 'guides/dingo' } }] },
						{ label: 'dingo-operator', collapsed: true, items: [{ autogenerate: { directory: 'guides/dingo-operator' } }] },
						{ label: 'Handshake Node', collapsed: true, items: [{ autogenerate: { directory: 'guides/handshake-node' } }] },
						{ label: 'cardano-up', collapsed: true, items: [{ autogenerate: { directory: 'guides/cardano-up' } }] },
						{ label: 'Bursa', collapsed: true, items: [{ autogenerate: { directory: 'guides/bursa' } }] },
						{ label: 'nview', collapsed: true, items: [{ autogenerate: { directory: 'guides/nview' } }] },
						{ label: 'TxTop', collapsed: true, items: [{ autogenerate: { directory: 'guides/txtop' } }] },
					],
				},
				{
					label: 'Automation', translations: { es: 'Automatización', ja: '自動化' },
					items: [
						{ label: 'Adder', collapsed: true, items: [{ autogenerate: { directory: 'guides/adder' } }] },
						{ label: 'Bluefin', collapsed: true, items: [{ autogenerate: { directory: 'guides/bluefin' } }] },
					],
				},
				{
					label: 'APIs and services', translations: { es: 'APIs y servicios', ja: 'APIとサービス' },
					items: [
						{ label: 'Tx Submit API', collapsed: true, items: [{ autogenerate: { directory: 'guides/txsubmit' } }] },
						{ label: 'Tx Submit API Mirror', collapsed: true, items: [{ autogenerate: { directory: 'guides/txsubmit-api-mirror' } }] },
						{ label: 'cDNSd', collapsed: true, items: [{ autogenerate: { directory: 'guides/cdnsd' } }] },
						{
							label: 'Docker Images', translations: { es: 'Imágenes Docker', ja: 'Dockerイメージ' },
							collapsed: true,
							items: [
								{ label: 'Overview', translations: { es: 'Descripción general', ja: '概要' }, slug: 'guides/docker-images' },
								{ autogenerate: { directory: 'guides/docker-images' } },
							],
						},
					],
				},
				{
					label: 'Developer libraries', translations: { es: 'Bibliotecas de desarrollo', ja: '開発者向けライブラリ' },
					items: [
						{ label: 'gOuroboros', collapsed: true, items: [{ autogenerate: { directory: 'guides/gouroboros' } }] },
						{ label: 'plutigo', collapsed: true, items: [{ autogenerate: { directory: 'guides/plutigo' } }] },
					],
				},
			],
		}),
	],
});
