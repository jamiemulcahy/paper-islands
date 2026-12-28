# Research: calm games for young children

Checked 25 December 2026. Findings are sourced; **Rule** lines are our design decisions drawn from them. Evidence strength is flagged.

## 1. What 4 to 5 year olds are working on

[Development Matters](https://www.gov.uk/government/publications/development-matters--2/development-matters) (non-statutory guidance):

| Area | Age 3-4 | Reception (age 4-5) |
|---|---|---|
| Number | Recite past 5; one number per item; last number = total; numerals to 5; recognise up to 3 at a glance | Count beyond 10; link numeral to amount; subitise; one more/one less; number bonds |
| Shape | Circles, rectangles, triangles, cuboids | Rotate, fit, combine shapes |
| Pattern | ABAB; spot an error | Continue, copy, create (AB, ABB, ABBC) |
| Literacy | Rhymes, syllables, same first sound, own name | Letter sounds; blend into short words; some digraphs |
| Fine motor | Pencil grip, scissors | Handwriting foundations |
| Music | Pitch match, familiar tunes | Move to music, sing |
| Self-regulation | Follow rules, name feelings | Persevere, manage feelings |

The end-of-Reception [Number goal](https://help-for-early-years-providers.education.gov.uk/support-for-practitioners/eyfs-profile-assessment-support/number-early-learning-goal) is deep understanding of numbers to 10, subitising to 5 and bonds to 5. It is a target for the end of the year, not a starting point.

**Rules:** Start with 1-5, stretch to 10. Show small sets in dice and ten-frame layouts. Phonics uses letter *sounds*, British voice. Fine-motor claims for screen play should stay modest: none of this replaces pencils and scissors.

## 2. Touch and mouse

- At least 2cm x 2cm targets ([NN/g](https://www.nngroup.com/articles/children-ux-physical-development/), small-sample usability testing). Precise dropping and two-handed actions are hard. Offer tap-the-destination as well as drag. A 3-year-old struggled with a mouse; trackpads went better.
- [Sesame Workshop](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf) (practitioner advice, 2012):
  - Tap is most intuitive. Drag and trace need partial-completion forgiveness. Pinch is hard; multi-touch happens by accident.
  - Double tap reads as broken; use it only to guard exits or adult areas.
  - Respond on touch-down. Keep active icons off the bottom edge (resting wrists).
  - Speak instructions and show them visually, with the action at the end of the sentence.
  - Prompt after 6-8 seconds idle in games. Escalate help over three wrong tries: encourage, hint, highlight.
- Drag is contested: [Vatavu et al. (2015)](https://doi.org/10.1016/j.ijhcs.2014.10.007), ages 3-6, found it manageable and improving with age (secondary summaries only), while [work with 2-3 year olds](https://riunet.upv.es/bitstream/handle/10251/64752/IJHCS-Nacher.pdf?sequence=2) found it less effective, and [Donker and Reitsma](https://research.vu.nl/en/publications/young-childrens-ability-to-use-a-computer-mouse/) found drag beat click-move-click with a mouse (older children, abstract only).
- Some 4-year-olds do not consistently use the left mouse button ([Hourcade](https://iro.uiowa.edu/esploro/outputs/conferenceProceeding/Preschool-childrens-use-of-mouse-buttons/9984259473702771)).

**Rules:** Targets at least 120 CSS px, well spaced (our conversion of 2cm for tablets). Every drag also works as tap-then-tap, with generous snapping. Any mouse button counts. Ignore extra fingers. No text needed to play.

## 3. Over-stimulation

- The government's [expert panel report](https://assets.publishing.service.gov.uk/media/69c53daf4a06660f085442a7/EYSTAG_report.pdf) advises slow, repetitive, predictable content: limited movement, simple backgrounds, speech against silence, no dense backing tracks. It calls its evidence limited and precautionary.
- A [2024 review](https://bmcpsychology.biomedcentral.com/articles/10.1186/s40359-024-01738-1) of TV studies (ages 2-7) found mixed results for pacing; fantastical content looked more consistently linked to short-term inhibitory-control dips. These are about video, not games.
- A heavily decorated room reduced attention and learning in a [small study](https://pubmed.ncbi.nlm.nih.gov/24855019/) of 24 kindergartners.
- In e-books, a [meta-analysis](https://journals.sagepub.com/doi/full/10.3102/0034654314566989) found story-matched animation and sound helped, while interactive extras such as hotspots distracted.

**Rules:** Plain backgrounds, soft palette, one moving thing at a time. No music by default; one voice at a time. Nothing flashes. Honour [reduced-motion](https://w3.org/WAI/WCAG21/Understanding/animation-from-interactions) settings. Christmas sparkle is the obvious risk: keep snow sparse and still during tasks.

## 4. Manipulative design and stopping points

- A [study of apps used by 160 children aged 3-5](https://www.eurekalert.org/news-releases/956153) (Radesky et al., 2022) found manipulative design very common: characters urging a child to keep playing or looking sad, fake countdowns, collectable and daily rewards, purchase prompts, ads.
- The [ICO Children's Code](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/) warns against reward-seeking hooks, data-driven autoplay and rewards for longer play (read via search extracts; the site blocked direct fetching).
- Scope: it covers services [normally provided for payment](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/services-covered-by-this-code/). A private free family site is probably outside it (our inference, not legal advice). Use it as a benchmark.
- In a [University of Washington study](https://www.washington.edu/news/2016/05/05/two-minute-warnings-make-kids-screen-time-tantrums-worse/) (ages 1-5, parent reports, small), natural break points and routines eased switching off.

**Rules:** No streaks, scores, unlocks, timers, lives, sad characters or autoplay. No ads, analytics, accounts or external links. Each game has a short fixed round (about 3-5 items, our choice) and a calm ending: the scene settles, a goodbye, a suggestion for something off-screen. Playing again needs a deliberate choice.

## 5. Screen time

- [UK government guidance](https://educationbusinessuk.net/news/27032026/government-issues-first-screen-time-guidance-under-5s) (March 2026, trade-press account), based on the panel report above: ages 2-5, about an hour a day or less, not at meals or before bed, shared use preferred. The report suggests chunks of 30 minutes or less and says there is no clear safe threshold.
- [WHO](https://www.who.int/news/item/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more): ages 3-4, no more than 1 hour, less is better.
- [RCPCH (2019)](https://www.justonenorfolk.nhs.uk/media/vxrhvmdh/rcpch_screen_time_guide_-_final.pdf): evidence too weak for a threshold; watch for displaced sleep, activity and family time.
- [AAP (2026)](https://www.healthychildren.org/English/family-life/Media/Pages/helping-kids-thrive-in-a-digital-world-AAP-Policy-Explained.aspx): look at design and co-use as well as minutes; it criticises autoplay and engagement-driven features.
- Co-use (talking, taking turns) is the best-supported helper in the panel report, though much of that evidence is correlational.

**Rules:** Design for a parent beside her: small talking prompts, turn-taking. A session is one or two rounds, roughly 10 minutes (our choice, not guidance).

## Weak spots

- No study found testing calm browser games specifically.
- Hint timing and round length rest on practitioner advice or our judgement.
- Touch research is mostly small, older, tablet-based.

## Ten rules for our games

1. **One skill per game**, from EYFS: counting and subitising, pattern, shape, first sounds.
2. **Small numbers first:** 1-5, then up to 10.
3. **Big, spaced targets** (120px or more), away from the bottom edge.
4. **Tap is enough.** Drag is optional and forgiving; no double tap or pinch.
5. **No reading needed:** short spoken instruction plus a visual demonstration; repeat on request.
6. **Gentle help:** prompt after about 7 seconds idle; encourage, hint, show. No failure state.
7. **Calm screen:** plain background, soft colours, little motion, no background music.
8. **Quiet praise** that names what she did; no fanfares or confetti storms.
9. **No hooks:** no scores, streaks, unlocks, timers, autoplay, ads or tracking.
10. **A real ending** after a short round, made to share with a grown-up.
