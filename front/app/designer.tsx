import { Stage, Layer, Circle, Text, Group } from "react-konva";
import { useState } from "react";
export type Seat = { label: string; x: number; y: number };
export type Venue = {
  id: number;
  name: string;
  city: string;
  layout: Seat[];
  version: number;
};
export default function Designer({
  venue,
  save,
}: {
  venue?: Venue;
  save: (v: Partial<Venue>) => void;
}) {
  const [grid, set] = useState<Seat[]>(venue?.layout || []);
  const [history, record] = useState<Seat[][]>([]);
  const [zoom, scale] = useState(1);
  function change(next: Seat[]) {
    record([...history, grid]);
    set(next);
  }
  return (
    <section>
      <h2>{venue ? "Edit " + venue.name : "New venue"}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          const n = Number(d.get("columns"));
          change(
            Array.from({ length: n * Number(d.get("rows")) }, (_, i) => ({
              x: 300 + ((i % n) - (n - 1) / 2) * 34,
              y: 58 + Math.floor(i / n) * 34,
              label:
                String.fromCharCode(65 + Math.floor(i / n)) + ((i % n) + 1),
            })),
          );
        }}
      >
        <label>
          Rows
          <input
            name="rows"
            type="number"
            min="1"
            max="10"
            defaultValue="6"
            required
          />
        </label>
        <label>
          Seats per row
          <input
            name="columns"
            type="number"
            min="1"
            max="16"
            defaultValue="10"
            required
          />
        </label>
        <button>Generate grid</button>
      </form>
      <p>Drag seats to move. Double-click or double-tap to remove.</p>
      <button
        disabled={!history.length}
        onClick={() => {
          set(history.at(-1)!);
          record(history.slice(0, -1));
        }}
      >
        Undo
      </button>{" "}
      <button onClick={() => scale(zoom === 1 ? 1.5 : 1)}>
        Zoom {zoom === 1 ? "in" : "out"}
      </button>
      <div className="canvas">
        <Stage
          width={640 * zoom}
          height={440 * zoom}
          scaleX={zoom}
          scaleY={zoom}
        >
          <Layer x={20} y={20}>
            <Text text="S T A G E" x={270} fill="#86869a" />
            {grid.map((s, i) => {
              const remove = () => change(grid.filter((a) => a !== s));
              return (
                <Group
                  key={s.label}
                  x={s.x}
                  y={s.y}
                  draggable
                  onDblClick={remove}
                  onDblTap={remove}
                  onDragEnd={(e) => {
                    const x = Math.min(
                        600,
                        Math.max(0, Math.round(e.target.x() / 5) * 5),
                      ),
                      y = Math.min(
                        400,
                        Math.max(30, Math.round(e.target.y() / 5) * 5),
                      );
                    if (
                      grid.some(
                        (a) => a !== s && Math.hypot(a.x - x, a.y - y) < 30,
                      )
                    ) {
                      e.target.position({ x: s.x, y: s.y });
                      return;
                    }
                    e.target.position({ x, y });
                    change(grid.map((a, j) => (i === j ? { ...s, x, y } : a)));
                  }}
                >
                  <Circle radius={15} fill="#6554e8" />
                  <Text
                    x={-15}
                    y={-5}
                    width={30}
                    align="center"
                    text={s.label}
                    fill="white"
                    fontSize={10}
                  />
                </Group>
              );
            })}
          </Layer>
        </Stage>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save({
            ...venue,
            name: String(f.get("name")),
            city: String(f.get("city")),
            layout: grid,
          });
        }}
      >
        <label>
          Venue name
          <input name="name" defaultValue={venue?.name} required />
        </label>
        <label>
          City
          <input name="city" defaultValue={venue?.city} required />
        </label>
        <button className="primary" disabled={!grid.length}>
          Save {grid.length} seats
        </button>
      </form>
    </section>
  );
}
