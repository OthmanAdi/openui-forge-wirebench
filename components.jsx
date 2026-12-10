import React, { useState } from "react";
import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { z } from "zod";

const text = (description) => z.string().describe(description);
function ChecklistView({ title, first, second, third }) {
  const [checked, mark] = useState({});
  const items = [first, second, third].filter(Boolean);
  return (
    <article className="generated">
      <span className="label">RELEASE CHECKLIST</span>
      <h3>{title}</h3>
      <div className="list">
        {items.map((item, i) => (
          <label className="check" key={i}>
            <input
              type="checkbox"
              checked={!!checked[i]}
              onChange={(e) => mark({ ...checked, [i]: e.target.checked })}
            />
            <span>{item}</span>
          </label>
        ))}
      </div>
      <small>
        {items.filter((_, i) => checked[i]).length} of {items.length} checked
      </small>
    </article>
  );
}
const Checklist = defineComponent({
  name: "Checklist",
  description: "An interactive checklist with three release checks.",
  props: z.object({
    title: text("Heading"),
    first: text("First check"),
    second: text("Second check"),
    third: text("Third check"),
  }),
  component: ({ props }) => <ChecklistView {...props} />,
});
const Comparison = defineComponent({
  name: "Comparison",
  description: "Two formats and their differences.",
  props: z.object({
    title: text("Heading"),
    firstName: text("First format"),
    firstDetail: text("First detail"),
    secondName: text("Second format"),
    secondDetail: text("Second detail"),
  }),
  component: ({ props }) => (
    <article className="generated">
      <span className="label">FORMAT COMPARISON</span>
      <h3>{props.title}</h3>
      <dl className="formats">
        <dt>{props.firstName}</dt>
        <dd>{props.firstDetail}</dd>
        <dt>{props.secondName}</dt>
        <dd>{props.secondDetail}</dd>
      </dl>
    </article>
  ),
});
export const library = createLibrary({
  root: "Checklist",
  components: [Checklist, Comparison],
});
