const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function randomText(length) {
	let text = "";
	const bytes = new Uint8Array(32);

	while (text.length < length) {
		crypto.getRandomValues(bytes);
		for (const byte of bytes) {
			if (byte < 248) text += alphabet[byte % alphabet.length];
			if (text.length === length) break;
		}
	}
	return text;
}

function generateSerial() {
	return `GH43-${randomText(6)}+${randomText(8)}+${randomText(6)}`;
}

function renderQr(serial) {
	const qr = qrcode(0, "M");
	qr.addData(serial, "Byte");
	qr.make();

	const canvas = document.querySelector("#qrcode");
	const context = canvas.getContext("2d");
	const moduleCount = qr.getModuleCount();
	const quietZone = 4;
	const cellSize = 8;
	const size = (moduleCount + quietZone * 2) * cellSize;

	canvas.width = size;
	canvas.height = size;
	context.fillStyle = "#eee";
	context.fillRect(0, 0, size, size);
	context.fillStyle = "#000";

	for (let row = 0; row < moduleCount; row += 1) {
		for (let column = 0; column < moduleCount; column += 1) {
			if (qr.isDark(row, column)) {
				context.fillRect(
					(column + quietZone) * cellSize,
					(row + quietZone) * cellSize,
					cellSize,
					cellSize
				);
			}
		}
	}
}

function generate() {
	const serial = generateSerial();
	document.querySelector("#serial").textContent = serial;
	renderQr(serial);
}

function convertMarkdown(markdown) {
	const output = [];
	let paragraph = "";
	const flushParagraph = () => {
		if (paragraph) output.push(`<p>${paragraph}</p>`);
		paragraph = "";
	};

	for (const line of markdown.replaceAll("\r", "").split("\n")) {
		const heading = line.match(/^(#{1,3})\s+(.+)$/);
		if (!line.trim()) {
			flushParagraph();
			continue;
		}
		if (heading) {
			flushParagraph();
			const level = heading[1].length;
			output.push(`<h${level}>${formatMarkdownText(heading[2])}</h${level}>`);
			continue;
		}

		const hardBreak = line.endsWith("\\");
		const text = hardBreak ? line.slice(0, -1) : line;
		if (paragraph && !paragraph.endsWith("<br>")) paragraph += " ";
		paragraph += formatMarkdownText(text);
		if (hardBreak) paragraph += "<br>";
	}
	flushParagraph();
	return output.join("");
}

function formatMarkdownText(text) {
	return text
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replace(/`([^`]+)`/g, "<code>$1</code>");
}

async function loadReadme() {
	const readme = document.querySelector("#readme");
	try {
		const response = await fetch("README.md");
		if (!response.ok) throw new Error("README unavailable");
		readme.innerHTML = convertMarkdown(await response.text());
		readme.hidden = false;
	} catch {
		readme.hidden = true;
	}
}

async function copySerial() {
	const serial = document.querySelector("#serial").textContent;
	try {
		await navigator.clipboard.writeText(serial);
	} catch {
		const temporaryInput = document.createElement("textarea");
		temporaryInput.value = serial;
		temporaryInput.style.position = "fixed";
		temporaryInput.style.opacity = "0";
		document.body.append(temporaryInput);
		temporaryInput.select();
		document.execCommand("copy");
		temporaryInput.remove();
	}
}

document.querySelector("#generate").addEventListener("click", generate);
document.querySelector("#copy").addEventListener("click", copySerial);
document.querySelector("#serial").addEventListener("click", copySerial);
document.querySelector("#qrcode").addEventListener("click", copySerial);
generate();
loadReadme();
