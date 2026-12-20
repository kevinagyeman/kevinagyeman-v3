// Site motion: animated contour map (marching squares over drifting noise)
// and scroll reveals. Respects prefers-reduced-motion: one still frame.
(() => {
	const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

	// ---- Scroll reveal -------------------------------------------------
	const items = document.querySelectorAll("[data-reveal]");
	if (!reduce && "IntersectionObserver" in window && items.length) {
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (!e.isIntersecting) continue;
					e.target.setAttribute("data-shown", "");
					io.unobserve(e.target);
				}
			},
			{ rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
		);
		for (const el of items) io.observe(el);
	} else {
		for (const el of items) el.setAttribute("data-shown", "");
	}

	// ---- Noise (3D value noise, fbm) -------------------------------------
	const perm = new Uint8Array(512);
	{
		const p = Array.from({ length: 256 }, (_, i) => i);
		let s = 1337;
		for (let i = 255; i > 0; i--) {
			s = (s * 16807) % 2147483647;
			const j = s % (i + 1);
			[p[i], p[j]] = [p[j], p[i]];
		}
		for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
	}
	const fade = (t) => t * t * (3 - 2 * t);
	const lerp = (a, b, t) => a + (b - a) * t;
	const hash = (x, y, z) => perm[(perm[(perm[x & 255] + y) & 511] + z) & 511] / 255;
	function noise(x, y, z) {
		const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
		const xf = x - xi, yf = y - yi, zf = z - zi;
		const u = fade(xf), v = fade(yf), w = fade(zf);
		const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
		return lerp(
			lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
			lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v),
			w,
		);
	}
	const fbm = (x, y, z) =>
		noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 1.3) * 0.3 + noise(x * 4.3, y * 4.3, z * 1.7) * 0.15;

	// ---- Contour field -----------------------------------------------------
	const LEVELS = 14;

	for (const canvas of document.querySelectorAll("canvas[data-field]")) {
		const ctx = canvas.getContext("2d");
		if (!ctx) continue;
		const host = canvas.parentElement;
		const step = canvas.dataset.field === "soft" ? 18 : 14; // px per grid cell
		const scale = 0.0021; // noise frequency per px
		let W = 0, H = 0, cols = 0, rows = 0, dpr = 1;
		let grid = new Float32Array(0);
		let running = false, visible = true, raf = 0, last = 0;
		const pointer = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, s: 0, ts: 0 };

		const resize = () => {
			const r = canvas.getBoundingClientRect();
			dpr = Math.min(2, window.devicePixelRatio || 1);
			W = Math.max(1, r.width);
			H = Math.max(1, r.height);
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			cols = Math.ceil(W / step) + 1;
			rows = Math.ceil(H / step) + 1;
			grid = new Float32Array(cols * rows);
		};

		const sample = (t) => {
			const reach = Math.max(W, H) * 0.16;
			for (let j = 0; j < rows; j++) {
				for (let i = 0; i < cols; i++) {
					const x = i * step, y = j * step;
					let v = fbm(x * scale + 3.1, y * scale * 1.25 + 7.7, t);
					// A hill rises under the pointer
					if (pointer.s > 0.01) {
						const d = Math.hypot(x - pointer.x, y - pointer.y) / reach;
						if (d < 1.6) v += Math.exp(-d * d * 2.2) * 0.22 * pointer.s;
					}
					grid[j * cols + i] = v;
				}
			}
		};

		// Marching squares for one iso level → path segments
		const trace = (level) => {
			ctx.beginPath();
			for (let j = 0; j < rows - 1; j++) {
				for (let i = 0; i < cols - 1; i++) {
					const a = grid[j * cols + i], b = grid[j * cols + i + 1];
					const c = grid[(j + 1) * cols + i + 1], d = grid[(j + 1) * cols + i];
					const idx = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
					if (idx === 0 || idx === 15) continue;
					const x = i * step, y = j * step;
					const top = [x + step * ((level - a) / (b - a)), y];
					const right = [x + step, y + step * ((level - b) / (c - b))];
					const bottom = [x + step * ((level - d) / (c - d)), y + step];
					const left = [x, y + step * ((level - a) / (d - a))];
					const seg = (p, q) => {
						ctx.moveTo(p[0], p[1]);
						ctx.lineTo(q[0], q[1]);
					};
					switch (idx) {
						case 1: case 14: seg(left, bottom); break;
						case 2: case 13: seg(bottom, right); break;
						case 3: case 12: seg(left, right); break;
						case 4: case 11: seg(top, right); break;
						case 5: seg(left, top); seg(bottom, right); break;
						case 6: case 9: seg(top, bottom); break;
						case 7: case 8: seg(left, top); break;
						case 10: seg(top, right); seg(left, bottom); break;
					}
				}
			}
			ctx.stroke();
		};

		let colors = { ink: "241,236,228", accent: "59,114,235", k: 1 };
		const readColors = () => {
			const cs = getComputedStyle(canvas);
			colors = {
				ink: cs.getPropertyValue("--field-ink").trim() || colors.ink,
				accent: cs.getPropertyValue("--field-accent").trim() || colors.accent,
				k: Number.parseFloat(cs.getPropertyValue("--field-ink-alpha")) || 1,
			};
		};
		readColors();

		const draw = (t) => {
			sample(t);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, W, H);
			ctx.lineJoin = ctx.lineCap = "round";
			for (let k = 1; k < LEVELS; k++) {
				const level = 0.18 + (k / LEVELS) * 0.7;
				const index = k % 4 === 0; // every 4th line is an "index contour"
				ctx.lineWidth = index ? 1.4 : 0.8;
				ctx.strokeStyle = index
					? `rgba(${colors.accent},${0.34 + k * 0.03})`
					: `rgba(${colors.ink},${(0.07 + k * 0.012) * colors.k})`;
				trace(level);
			}
		};

		const loop = (now) => {
			raf = requestAnimationFrame(loop);
			if (now - last < 1000 / 30) return;
			last = now;
			pointer.x += (pointer.tx - pointer.x) * 0.08;
			pointer.y += (pointer.ty - pointer.y) * 0.08;
			pointer.s += (pointer.ts - pointer.s) * 0.06;
			draw(now / 9000);
		};
		const start = () => {
			if (running || reduce || !visible || document.hidden) return;
			running = true;
			raf = requestAnimationFrame(loop);
		};
		const stop = () => {
			running = false;
			cancelAnimationFrame(raf);
		};

		resize();
		draw(performance.now() / 9000);
		canvas.setAttribute("data-live", "");

		new ResizeObserver(() => {
			resize();
			draw(performance.now() / 9000);
		}).observe(canvas);
		new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			visible ? start() : stop();
		}).observe(canvas);
		document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
		// Redraw with the new colors when the theme changes.
		new MutationObserver(() => {
			readColors();
			draw(performance.now() / 9000);
		}).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
		host?.addEventListener("pointermove", (e) => {
			const r = canvas.getBoundingClientRect();
			pointer.tx = e.clientX - r.left;
			pointer.ty = e.clientY - r.top;
			if (pointer.s < 0.01) {
				pointer.x = pointer.tx;
				pointer.y = pointer.ty;
			}
			pointer.ts = 1;
		});
		host?.addEventListener("pointerleave", () => {
			pointer.ts = 0;
		});
		start();
	}
})();
