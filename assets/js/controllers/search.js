import { Highlight } from 'js/helpers';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function newSearchController(clientURL) {
	if (!clientURL) throw new Error('clientURL is required');
	let clientPromise = null;
	const getClient = (clientURL) => {
		if (!clientPromise && clientURL) {
			clientPromise = import(clientURL).then(async ({ createSearch }) => {
				const s = createSearch();
				await s.init();
				return s;
			});
		}
		return clientPromise;
	};

	const highlight = new Highlight();

	return {
		query: '',
		results: [],
		init: function () {
			return this.$nextTick(() => {
				this.$watch('query', () => {
					this.search();
				});
			});
		},
		search: async function () {
			const query = this.query.trim();
			highlight.remove();
			if (!query) {
				this.results = [];
				return;
			}

			const client = await getClient(clientURL);
			if (!client) return;

			const { results } = await client.search(query, { limit: 20 });
			if (query !== this.query.trim()) return;

			const seen = new Set();
			const hits = [];
			for (const r of results) {
				if (!r.anchor || seen.has(r.anchor)) continue;
				seen.add(r.anchor);
				const elem = document.getElementById(r.anchor);
				hits.push({
					id: r.anchor,
					title: elem ? elem.innerText : r.title,
				});
			}
			this.results = hits;

			if (hits.length > 0) {
				const terms = query
					.replace(/"/g, ' ')
					.split(/\s+/)
					.filter((t) => t.length >= 2)
					.map(escapeRegex);
				if (terms.length > 0) {
					highlight.apply(new RegExp(terms.join('|'), 'i'));
				}
			}
		},
	};
}
