import { z } from "zod";

import type { RouterOutputs } from "@acme/api";
import { Button } from "@acme/ui/button";
import {
  Form,
  FormField,
  FormItem,
  FormMessage,
  useFieldArray,
  useForm,
} from "@acme/ui/form";

import type { Answers } from "./test-mode";
import MultipleChoiceCard from "../shared/multiple-choice-card";
import TrueFalseCard from "../shared/true-false-card";
import WrittenCard from "../shared/written-card";

const flashcard = z.object({
  id: z.number(),
  term: z.string(),
  definition: z.string(),
  studySetId: z.string(),
  userAnswer: z.string().min(1, "Please answer this question"),
  position: z.number(),
});

const trueOrFalse = flashcard.extend({
  answer: z.string(),
});

const multipleChoice = flashcard.extend({
  answers: z.array(z.string()),
});

const testSchema = z.object({
  trueOrFalse: z.array(trueOrFalse),
  multipleChoice: z.array(multipleChoice),
  written: z.array(flashcard),
});

interface TestFormProps {
  test: RouterOutputs["studySet"]["testCards"];
  onSubmit: (answer: Answers) => void;
}

const TestForm = ({ test, onSubmit }: TestFormProps) => {
  const initalData = {
    multipleChoice: test.multipleChoice.map((i) => ({ ...i, userAnswer: "" })),
    trueOrFalse: test.trueOrFalse.map((i) => ({ ...i, userAnswer: "" })),
    written: test.written.map((i) => ({ ...i, userAnswer: "" })),
  };
  const form = useForm({
    schema: testSchema,
    defaultValues: initalData,
  });
  const { fields: multipleChoice } = useFieldArray({
    control: form.control,
    name: "multipleChoice",
  });
  const { fields: trueOrFalse } = useFieldArray({
    control: form.control,
    name: "trueOrFalse",
  });
  const { fields: written } = useFieldArray({
    control: form.control,
    name: "written",
  });

  const errorCount = Object.values(form.formState.errors).reduce(
    (acc, group) =>
      acc + (Array.isArray(group) ? group.filter(Boolean).length : 0),
    0,
  );

  // Radio inputs are hidden, so react-hook-form cannot focus them.
  // Scroll to the first unanswered question instead.
  const onInvalid = () => {
    requestAnimationFrame(() => {
      document
        .querySelector("[data-invalid='true']")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onInvalid)}
        className="space-y-8"
      >
        {trueOrFalse.map(({ term, answer, id }, index) => (
          <FormField
            key={id}
            control={form.control}
            name={`trueOrFalse.${index}.userAnswer`}
            render={({ field, fieldState }) => (
              <FormItem data-invalid={!!fieldState.error}>
                <TrueFalseCard
                  term={term}
                  answer={answer}
                  index={index}
                  {...field}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        {multipleChoice.map(({ term, id, answers }, index) => (
          <FormField
            key={id}
            control={form.control}
            name={`multipleChoice.${index}.userAnswer`}
            render={({ field, fieldState }) => (
              <FormItem data-invalid={!!fieldState.error}>
                <MultipleChoiceCard
                  term={term}
                  index={index}
                  answers={answers}
                  {...field}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        {written.map(({ term, id }, index) => (
          <FormField
            key={id}
            control={form.control}
            name={`written.${index}.userAnswer`}
            render={({ field, fieldState }) => (
              <FormItem data-invalid={!!fieldState.error}>
                <WrittenCard term={term} {...field} />
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        {errorCount > 0 && (
          <p className="text-sm font-medium text-destructive">
            You have {errorCount} unanswered question
            {errorCount > 1 ? "s" : ""}.
          </p>
        )}
        <Button type="submit">Submit</Button>
      </form>
    </Form>
  );
};

export default TestForm;
