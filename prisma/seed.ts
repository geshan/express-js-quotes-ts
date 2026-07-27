import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const quotesData = [
  {
    text: "There are only two kinds of languages: the ones people complain about and the ones nobody uses.",
    author: "Bjarne Stroustrup",
  },
  {
    text: "Any fool can write code that a computer can understand. Good programmers write code that humans can understand.",
    author: "Martin Fowler",
  },
  {
    text: "First, solve the problem. Then, write the code.",
    author: "John Johnson",
  },
  {
    text: "Java is to JavaScript what car is to Carpet.",
    author: "Chris Heilmann",
  },
  {
    text: "Always code as if the guy who ends up maintaining your code will be a violent psychopath who knows where you live.",
    author: "John Woods",
  },
  {
    text: "I'm not a great programmer; I'm just a good programmer with great habits.",
    author: "Kent Beck",
  },
  {
    text: "Truth can only be found in one place: the code.",
    author: "Robert C. Martin",
  },
  {
    text: "If you have to spend effort looking at a fragment of code and figuring out what it's doing, then you should extract it into a function and name the function after the \"what\".",
    author: "Martin Fowler",
  },
  {
    text: "The real problem is that programmers have spent far too much time worrying about efficiency in the wrong places and at the wrong times; premature optimization is the root of all evil (or at least most of it) in programming.",
    author: "Donald Knuth",
  },
  {
    text: "SQL, Lisp, and Haskell are the only programming languages that I’ve seen where one spends more time thinking than typing.",
    author: "Philip Greenspun",
  },
  {
    text: "Deleted code is debugged code.",
    author: "Jeff Sickel",
  },
  {
    text: "There are two ways of constructing a software design: One way is to make it so simple that there are obviously no deficiencies and the other way is to make it so complicated that there are no obvious deficiencies.",
    author: "C.A.R. Hoare",
  },
  {
    text: "Simplicity is prerequisite for reliability.",
    author: "Edsger W. Dijkstra",
  },
  {
    text: "There are only two hard things in Computer Science: cache invalidation and naming things.",
    author: "Phil Karlton",
  },
  {
    text: "Measuring programming progress by lines of code is like measuring aircraft building progress by weight.",
    author: "Bill Gates",
  },
  {
    text: "Controlling complexity is the essence of computer programming.",
    author: "Brian Kernighan",
  },
  {
    text: "The only way to learn a new programming language is by writing programs in it.",
    author: "Dennis Ritchie",
  },
];

async function main() {
  // Clean database before seeding
  await prisma.quote.deleteMany();
  await prisma.author.deleteMany();

  // Create unique authors
  const uniqueAuthorNames = Array.from(
    new Set(quotesData.map((q) => q.author))
  );

  const authorMap = new Map<string, number>();

  for (const name of uniqueAuthorNames) {
    const createdAuthor = await prisma.author.create({
      data: { name },
    });
    authorMap.set(name, createdAuthor.id);
  }

  // Create quotes linked to authors
  for (const item of quotesData) {
    const authorId = authorMap.get(item.author);
    if (!authorId) {
      throw new Error(`Author ID not found for ${item.author}`);
    }
    await prisma.quote.create({
      data: {
        text: item.text,
        author_id: authorId,
      },
    });
  }

  console.log(
    `Database successfully seeded with ${uniqueAuthorNames.length} authors and ${quotesData.length} quotes!`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

