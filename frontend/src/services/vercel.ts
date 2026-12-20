export async function triggerRedeploy() {
	const response = await fetch("/api/redeploy", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		credentials: "include",
	});

	if (!response.ok) {
		throw new Error(`Fetch failed with status ${response.status}`);
	}

	return { status: response.status };
}
