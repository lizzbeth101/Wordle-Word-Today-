export const STARTERS = [
  { w: "RAISE", why: "A powerful opener that combines three useful vowels (A, I, E) with two common consonants (R, S). It gives you a broad picture of the letters that might appear in the answer." },
  { w: "TRACE", why: "A well-balanced choice featuring T, R, A, C, and E. It tests frequently used consonants alongside two important vowels, helping you narrow down possible answers early." },
  { w: "CRATE", why: "Combines three common consonants with A and E. Its mix of familiar letters makes it an excellent alternative for uncovering useful clues in your first attempt." },
  { w: "SLATE", why: "A reliable opener that checks S, L, and T alongside A and E. These letters appear frequently in five-letter English words, giving you a good chance of receiving helpful feedback." },
  { w: "IRATE", why: "Tests three vowels (I, A, E) together with R and T. It's particularly useful when you want to discover the vowel structure of the hidden word right from the start." },
  { w: "STARE", why: "Brings together five frequently used letters without repeating any. Its balance of consonants and vowels makes it a dependable choice for a consistent Wordle strategy." },
  { w: "ARISE", why: "Combines A, I, and E with R and S, covering several important letters in a single guess. It's a good option for identifying vowels and narrowing down possible word patterns." },
  { w: "SNARE", why: "Tests S, N, A, R, and E, giving you a useful combination of common consonants and vowels. Its distinct letters help you gather more clues without wasting a tile on repetition." },
  { w: "CRANE", why: "A strong opener that tests C, R, and N alongside A and E. These frequently used letters provide a useful mix of consonants and vowels, helping you uncover clues and narrow down possible answers early." },
];
export const FAQS: { q: string; a: string; bullets?: string[] }[] = [
  { q: "What is Wordle?", a: "Wordle is a daily word puzzle in which you have six attempts to guess a hidden five-letter word. Each guess provides color-coded clues to help you find the correct answer." },
  { q: "How many guesses do you get in Wordle?", a: "You get six attempts to solve each puzzle. Every guess must be a valid five-letter word, and the tile colors help you narrow down the possibilities." },
  { q: "What do the green, yellow, and gray tiles mean?", a: "", bullets: ["Green: The letter is in the correct position.", "Yellow: The letter is in the answer but in the wrong position.", "Gray: The letter does not appear in the answer."] },
  { q: "What time does Wordle reset?", a: "Wordle resets at midnight local time, bringing a new daily puzzle. The exact reset time depends on your time zone." },
  { q: "What is the best starting word for Wordle?", a: "RAISE, TRACE, CRATE, and SLATE are strong starting choices. They combine frequently used vowels and consonants without repeating letters, helping you gather useful clues early." },
  { q: "Can Wordle answers contain repeated letters?", a: "Yes. The hidden word can contain repeated letters, such as the double P in APPLE or the repeated E in SHEEP. Remember this when eliminating possible answers." },
  { q: "Can I play previous Wordle puzzles?", a: "The official daily game does not provide a complete public archive of past puzzles. However, you can use Wordle Word Today to explore previous answers and practice with older challenges." },
  { q: "What happens if I run out of guesses?", a: "If you fail to find the answer within six attempts, the game ends and reveals the correct word. You can review the solution and prepare for the next daily challenge." },
  { q: "What is Wordle Hard Mode?", a: "Hard Mode is an optional setting that makes the puzzle more challenging. You must use any revealed green letters in their correct positions and include yellow letters in subsequent guesses. This limits your options and requires more careful thinking." },
  { q: "Is it cheating to use Wordle hints?", a: "Not necessarily! Hints are a helpful way to overcome a difficult puzzle without immediately revealing the answer. You can start with gentle clues and gradually reveal more information until you have enough to make your own guess." },
];
