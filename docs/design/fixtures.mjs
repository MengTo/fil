// Synthetic data only. Node 22+. No network, clipboard, or workspaces.
import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import path from "node:path";
const target = process.argv[2];
if (!target) throw Error("Pass an empty output directory.");
fs.mkdirSync(target, { recursive: true });
const save = (name, data) => {
  fs.writeFileSync(path.join(target, name), data, { flag: "wx" });
  console.log(createHash("sha256").update(data).digest("hex"), name);
};
for (const n of [10000, 20000]) {
  const children = [];
  for (let i = 0; i < n; i++) {
    let row = Math.floor(i / 100),
      col = i % 100;
    let item = {
      id: "cell" + i,
      type: "rectangle",
      name: "Tile " + i,
      x: col * 32 + 2,
      y: row * 22 + 2,
      width: 27,
      height: 17,
      cornerRadius: i % 5,
      fill: ["#115077", "#358BA2", "#15426A", "#EF964D", "#59A086"][i % 5],
      opacity: 0.72 + (i % 6) / 22,
    };
    if (i % 11 === 0)
      item = {
        type: "text",
        name: "Label " + i,
        id: item.id,
        x: item.x,
        y: item.y,
        content: String(i),
        fontFamily: "Inter",
        fontSize: 8,
        fontWeight: "600",
        fill: "#E3F7FF",
      };
    else if (i % 13 === 0)
      item.effect = {
        type: "shadow",
        shadowType: "outer",
        color: "#03060880",
        offset: { x: 1, y: 2 },
        blur: 4,
        spread: 0,
      };
    children.push(item);
  }
  const source = Buffer.from(
    JSON.stringify({
      version: "2.22",
      children: [
        {
          id: "perfroot",
          type: "frame",
          name: "Stress " + n,
          width: 3200,
          height: Math.ceil(n / 100) * 22,
          clip: true,
          layout: "none",
          fill: "#081820",
          x: 0,
          y: 0,
          children,
        },
      ],
    }),
  );
  save("Stress" + n + ".pen", source);
  if (n === 10000) {
    const fixture = JSON.parse(source);
    const art = fixture.children[0];
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      art.width +
      '" height="' +
      art.height +
      '" viewBox="0 0 ' +
      art.width +
      " " +
      art.height +
      '"><rect width="100%" height="100%" fill="#081820"/>' +
      art.children
        .map(
          (r, i) =>
            '<rect x="' +
            r.x +
            '" y="' +
            r.y +
            '" width="27" height="17" rx="' +
            (i % 5) +
            '" fill="' +
            r.fill +
            '"/>',
        )
        .join("") +
      "</svg>";
    assert.equal(
      createHash("sha256").update(svg).digest("hex"),
      "e9c131a15275dda03f245a0d2c188d414d43a395c4bb4faa16298f9b32d2f1b3",
    );
    save("board-10000.svg", svg);
  }
}
