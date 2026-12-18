interface Section {
  title: string;
  body: string;
}

interface ContentPageProps {
  title: string;
  intro: string;
  sections: Section[];
}

export function ContentPage({ title, intro, sections }: ContentPageProps) {
  return (
    <article className="container mx-auto px-4 py-phi-5 max-w-3xl animate-fade-in">
      <h1 className="font-display text-3xl md:text-4xl mb-phi-3">{title}</h1>
      <p className="text-primary-600 mb-phi-5 leading-relaxed whitespace-pre-line">{intro}</p>
      <div className="space-y-phi-5">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-semibold text-xl mb-phi-2">{section.title}</h2>
            <p className="text-primary-600 leading-relaxed whitespace-pre-line">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}