<script lang="ts">
	// ロゴボタン押下時にトップに遷移、ナビゲーションでページ遷移
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	let isClient = false;
	onMount(() => {
		isClient = true;
	});

	// クリック時トップページへ遷移
	function handleLogoClick() {
		goto('/');
	}
</script>

<header class="bg-gray-800 text-white w-full">
	<div class="container mx-auto flex items-center justify-between px-6 py-3">
		<!-- ロゴ -->
		<button
			type="button"
			class="flex items-center text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-white rounded"
			aria-label="トップページへ戻る"
			on:click={handleLogoClick}
		>
			<span class="text-3xl">🚀</span>
		</button>

		<!-- ナビゲーション -->
		<nav>
			<ul class="flex space-x-6">
				<li>
					<a
						href="/"
						class="hover:underline focus:outline-none focus:ring-2 focus:ring-white rounded transition"
						>ホーム</a
					>
				</li>
				<li>
					<a
						href="/favorite"
						class="hover:underline focus:outline-none focus:ring-2 focus:ring-white rounded transition"
						>お気に入り</a
					>
				</li>
			</ul>
		</nav>
	</div>
</header>
