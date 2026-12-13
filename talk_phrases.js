/* Phrase book for the defence talk (23 Nov 2026): the speaker notes of presentation\defence_deck.pptx, cut into short
   subtitle pieces, with French and Arabic written ahead of time (not by the small translation program).
   When what the speaker says is close to a piece, the subtitles show these ready translations at once (even before the
   sentence ends). Anything else goes through the translation program as before.
   s = slide number (the talk goes forward, so pieces near the last one are preferred). Edit freely: one piece per line.
   Arabic = standard Arabic; to check by a native speaker. */
window.NidhamTalk = [
  // 1 title
  { s: 1, en: "Good morning.", fr: "Bonjour.", ar: "صباح الخير." },
  { s: 1, en: "My name is Mohamed Ahmed Ltaief.", fr: "Je m'appelle Mohamed Ahmed Ltaief.", ar: "اسمي محمد أحمد لطيف." },
  { s: 1, en: "Today I present my thesis.", fr: "Aujourd'hui, je présente ma thèse.", ar: "اليوم أقدّم أطروحتي." },
  { s: 1, en: "Small surprise first: I will not touch the computer.", fr: "Petite surprise d'abord : je ne toucherai pas l'ordinateur.", ar: "مفاجأة صغيرة أولاً: لن ألمس الحاسوب." },
  { s: 1, en: "The device on my arm changes the slides.", fr: "C'est l'appareil sur mon bras qui change les diapositives.", ar: "الجهاز الذي على ذراعي هو الذي يغيّر الشرائح." },
  // 2 contents
  { s: 2, en: "This is the plan of the talk. Ten parts.", fr: "Voici le plan de la présentation, en dix parties.", ar: "هذه خطة العرض: عشرة أجزاء." },
  { s: 2, en: "The live demo is in part 5 and part 9.", fr: "La démonstration en direct est dans les parties 5 et 9.", ar: "العرض المباشر في الجزأين 5 و9." },
  // 3 problem
  { s: 3, en: "The problem.", fr: "Le problème.", ar: "المشكلة." },
  { s: 3, en: "We train a decoder in a few minutes, but we use it for a long time.", fr: "On entraîne un décodeur en quelques minutes, mais on l'utilise longtemps.", ar: "ندرّب نموذج فكّ الإشارة في دقائق قليلة، لكننا نستخدمه لوقت طويل." },
  { s: 3, en: "During that time the muscles get tired, the arm moves, and the sensors move.", fr: "Pendant ce temps, les muscles se fatiguent, le bras bouge et les capteurs bougent.", ar: "خلال هذا الوقت تتعب العضلات، ويتحرك الذراع، وتتحرك الحسّاسات." },
  { s: 3, en: "Also the user can slow down without being tired.", fr: "L'utilisateur peut aussi ralentir sans être fatigué.", ar: "ويمكن للمستخدم أيضاً أن يبطئ دون أن يكون متعباً." },
  { s: 3, en: "A static decoder becomes worse.", fr: "Un décodeur statique devient moins bon.", ar: "نموذج فكّ الإشارة الثابت يصبح أسوأ." },
  // 4 goal
  { s: 4, en: "My goal: a low-cost EMG and IMU interface that keeps working for a long time.", fr: "Mon objectif : une interface EMG et IMU à bas coût qui continue de fonctionner longtemps.", ar: "هدفي: واجهة EMG وIMU منخفضة التكلفة تبقى تعمل لوقت طويل." },
  { s: 4, en: "I split it into five questions.", fr: "Je l'ai divisé en cinq questions.", ar: "قسّمته إلى خمسة أسئلة." },
  { s: 4, en: "Q1 the instrument, Q2 fatigue, Q3 a new user, Q4 adaptation, Q5 real devices.", fr: "Q1 l'instrument, Q2 la fatigue, Q3 un nouvel utilisateur, Q4 l'adaptation, Q5 les vrais appareils.", ar: "س1 الأداة، س2 التعب، س3 مستخدم جديد، س4 التكيّف، س5 الأجهزة الحقيقية." },
  // 5 rig
  { s: 5, en: "This is the rig.", fr: "Voici le dispositif.", ar: "هذا هو الجهاز." },
  { s: 5, en: "Two EMG sensors: one on the palmaris longus, one on the flexor carpi radialis.", fr: "Deux capteurs EMG : un sur le long palmaire, un sur le fléchisseur radial du carpe.", ar: "حسّاسا EMG: واحد على العضلة الراحية الطويلة، وواحد على العضلة المثنية الكعبرية للرسغ." },
  { s: 5, en: "One IMU on the back of the hand.", fr: "Une IMU sur le dos de la main.", ar: "وحسّاس حركة IMU على ظهر اليد." },
  { s: 5, en: "Everything is sampled together at 2 kilohertz.", fr: "Tout est échantillonné ensemble à 2 kilohertz.", ar: "كل شيء يُسجَّل معاً بتردد 2 كيلوهرتز." },
  // 6 electrodes
  { s: 6, en: "I chose the muscles from the anatomy.", fr: "J'ai choisi les muscles à partir de l'anatomie.", ar: "اخترت العضلات بناءً على علم التشريح." },
  { s: 6, en: "PL and FCR are close to the skin.", fr: "PL et FCR sont proches de la peau.", ar: "العضلتان PL وFCR قريبتان من الجلد." },
  { s: 6, en: "In a pinch, PL is 23 times its rest level and FCR only 4 times.", fr: "Pendant un pincement, PL monte à 23 fois son niveau de repos, et FCR seulement à 4 fois.", ar: "عند القرص، تصل PL إلى 23 ضعف مستوى الراحة، وFCR إلى 4 أضعاف فقط." },
  { s: 6, en: "In a fist both are high.", fr: "Avec le poing fermé, les deux sont élevés.", ar: "عند قبض اليد، تكون الاثنتان مرتفعتين." },
  { s: 6, en: "So two channels are enough to tell pinch from fist.", fr: "Donc deux canaux suffisent pour distinguer le pincement du poing.", ar: "إذن قناتان تكفيان للتمييز بين القرص والقبضة." },
  // 7 Q1 instrument
  { s: 7, en: "First question: is the rig a real instrument?", fr: "Première question : le dispositif est-il un vrai instrument de mesure ?", ar: "السؤال الأول: هل الجهاز أداة قياس حقيقية؟" },
  { s: 7, en: "I ran it 90 minutes without stopping.", fr: "Je l'ai fait tourner 90 minutes sans arrêt.", ar: "شغّلته 90 دقيقة دون توقف." },
  { s: 7, en: "Ten point eight million rows, zero gaps, exactly 2000 samples per second.", fr: "10,8 millions de lignes, aucune perte, exactement 2000 échantillons par seconde.", ar: "10.8 مليون سطر، دون أي فجوة، وبالضبط 2000 عينة في الثانية." },
  // 8 Q1 wireless
  { s: 8, en: "Then I made it wireless with an ESP32.", fr: "Ensuite, je l'ai rendu sans fil avec un ESP32.", ar: "ثم جعلته لاسلكياً باستخدام ESP32." },
  { s: 8, en: "Ten minutes over Wi-Fi: 1.2 million rows, zero lost.", fr: "Dix minutes en Wi-Fi : 1,2 million de lignes, aucune perdue.", ar: "عشر دقائق عبر الواي فاي: 1.2 مليون سطر، دون أي فقدان." },
  { s: 8, en: "The delay is the same as USB.", fr: "Le délai est le même qu'en USB.", ar: "التأخير نفسه كما في USB." },
  { s: 8, en: "And this is the link that changes my slides right now.", fr: "Et c'est cette liaison qui change mes diapositives en ce moment.", ar: "وهذا هو الاتصال الذي يغيّر شرائحي الآن." },
  // 9 commands
  { s: 9, en: "How do commands work?", fr: "Comment fonctionnent les commandes ?", ar: "كيف تعمل الأوامر؟" },
  { s: 9, en: "The IMU sees the movement: up, down, left, right, twist.", fr: "L'IMU voit le mouvement : haut, bas, gauche, droite, rotation.", ar: "حسّاس IMU يرى الحركة: أعلى، أسفل، يسار، يمين، التفاف." },
  { s: 9, en: "The EMG sees if the hand is relaxed, pinched or a fist.", fr: "L'EMG voit si la main est détendue, en pincement ou en poing.", ar: "وحسّاس EMG يرى إن كانت اليد مرتخية أو في وضع القرص أو مقبوضة." },
  { s: 9, en: "Together that gives 13 commands.", fr: "Ensemble, cela donne 13 commandes.", ar: "معاً يعطي ذلك 13 أمراً." },
  { s: 9, en: "With 6 commands: 30 out of 30 correct.", fr: "Avec 6 commandes : 30 sur 30 corrects.", ar: "مع 6 أوامر: 30 صحيحة من 30." },
  { s: 9, en: "With 13 commands: 93 percent.", fr: "Avec 13 commandes : 93 pour cent.", ar: "مع 13 أمراً: 93 بالمئة." },
  // 10 live demo (what is said while showing)
  { s: 10, en: "Now a live demo.", fr: "Maintenant, une démonstration en direct.", ar: "الآن عرض مباشر." },
  { s: 10, en: "Pinch: the first line goes up.", fr: "Pincement : la première courbe monte.", ar: "القرص: يرتفع الخط الأول." },
  { s: 10, en: "Fist: both go up.", fr: "Poing : les deux montent.", ar: "القبضة: يرتفع الخطان معاً." },
  { s: 10, en: "Relax.", fr: "Je relâche.", ar: "استرخاء." },
  { s: 10, en: "Then I flick to go to the next slide.", fr: "Puis un petit coup de poignet pour passer à la diapositive suivante.", ar: "ثم حركة سريعة بالمعصم للانتقال إلى الشريحة التالية." },
  // 11 fatigue
  { s: 11, en: "Second question: fatigue.", fr: "Deuxième question : la fatigue.", ar: "السؤال الثاني: التعب." },
  { s: 11, en: "In the first pilot, on myself, twelve minutes.", fr: "Dans le premier essai pilote, sur moi-même, douze minutes.", ar: "في التجربة الأولية الأولى، على نفسي، لمدة اثنتي عشرة دقيقة." },
  { s: 11, en: "The median frequency of FCR fell by ten percent, about two hertz per minute.", fr: "La fréquence médiane du FCR a baissé de dix pour cent, environ deux hertz par minute.", ar: "انخفض التردد الوسيط لعضلة FCR بعشرة بالمئة، أي نحو 2 هرتز في الدقيقة." },
  { s: 11, en: "All indices moved in the fatigue direction.", fr: "Tous les indicateurs ont évolué dans le sens de la fatigue.", ar: "كل المؤشرات تحركت في اتجاه التعب." },
  { s: 11, en: "It is a pilot with one person, so I mark it as a pilot.", fr: "C'est un essai pilote avec une seule personne, donc je le présente comme tel.", ar: "إنها تجربة أولية على شخص واحد، لذلك أقدّمها كتجربة أولية." },
  // 12 tired or slow
  { s: 12, en: "Is the user tired, or just slow?", fr: "L'utilisateur est-il fatigué, ou juste lent ?", ar: "هل المستخدم متعب، أم بطيء فقط؟" },
  { s: 12, en: "When I slowed down on purpose, the IMU pace fell to 36 percent.", fr: "Quand j'ai ralenti exprès, le rythme mesuré par l'IMU est tombé à 36 pour cent.", ar: "عندما أبطأت عمداً، انخفض الإيقاع الذي يقيسه IMU إلى 36 بالمئة." },
  { s: 12, en: "But the EMG fatigue signs come from the muscle.", fr: "Mais les signes de fatigue de l'EMG viennent du muscle.", ar: "لكن علامات التعب في EMG تأتي من العضلة نفسها." },
  { s: 12, en: "So the two sensors tell two different stories.", fr: "Donc les deux capteurs racontent deux histoires différentes.", ar: "إذن الحسّاسان يرويان قصتين مختلفتين." },
  // 13 adaptation
  { s: 13, en: "Questions three and four.", fr: "Questions trois et quatre.", ar: "السؤالان الثالث والرابع." },
  { s: 13, en: "In simulation, two calibration gestures bring a new user from 90 to 94 percent.", fr: "En simulation, deux gestes de calibration font passer un nouvel utilisateur de 90 à 94 pour cent.", ar: "في المحاكاة، حركتا معايرة ترفعان دقة مستخدم جديد من 90 إلى 94 بالمئة." },
  { s: 13, en: "In a real pilot, static and adaptive decoders judged the same movements.", fr: "Dans un vrai essai pilote, les décodeurs statique et adaptatif ont jugé les mêmes mouvements.", ar: "في تجربة أولية حقيقية، قيّم النموذجان الثابت والمتكيّف الحركات نفسها." },
  { s: 13, en: "Adaptive was a little better, 1.30 against 1.26 bits per second,", fr: "L'adaptatif était un peu meilleur, 1,30 contre 1,26 bits par seconde,", ar: "كان المتكيّف أفضل قليلاً، 1.30 مقابل 1.26 بت في الثانية،" },
  { s: 13, en: "but not significant, and there was no fatigue yet.", fr: "mais ce n'est pas significatif, et il n'y avait pas encore de fatigue.", ar: "لكن الفرق غير دالّ إحصائياً، ولم يكن هناك تعب بعد." },
  // 14 interfaces
  { s: 14, en: "Question five: real devices.", fr: "Question cinq : les vrais appareils.", ar: "السؤال الخامس: الأجهزة الحقيقية." },
  { s: 14, en: "The same decoder presses keys on the PC, moves the mouse,", fr: "Le même décodeur appuie sur les touches du PC, bouge la souris,", ar: "النموذج نفسه يضغط مفاتيح الحاسوب، ويحرّك الفأرة،" },
  { s: 14, en: "shows live data on the phone and on the website,", fr: "affiche les données en direct sur le téléphone et sur le site web,", ar: "ويعرض البيانات مباشرة على الهاتف وعلى الموقع،" },
  { s: 14, en: "and controls another PC over the internet.", fr: "et contrôle un autre PC par internet.", ar: "ويتحكم في حاسوب آخر عبر الإنترنت." },
  // 15 arming
  { s: 15, en: "When I talk I move my hands.", fr: "Quand je parle, je bouge les mains.", ar: "عندما أتكلم أحرّك يديّ." },
  { s: 15, en: "Without a gate, the slides would jump.", fr: "Sans verrou, les diapositives sauteraient.", ar: "بدون قفل، ستقفز الشرائح." },
  { s: 15, en: "So a gesture becomes a command only after an arm signal: a pinch, or a double squeeze.", fr: "Donc un geste ne devient une commande qu'après un signal d'activation : un pincement ou une double pression.", ar: "لذلك لا تصبح الحركة أمراً إلا بعد إشارة تفعيل: قرصة، أو ضغطة مزدوجة." },
  { s: 15, en: "The test that picks the best one is planned.", fr: "Le test qui choisira la meilleure est prévu.", ar: "الاختبار الذي سيختار الأفضل مُخطَّط له." },
  // 16 sleeve
  { s: 16, en: "The product idea is an arm sleeve.", fr: "L'idée de produit est un manchon pour le bras.", ar: "فكرة المنتج هي كُمّ يُلبس على الذراع." },
  { s: 16, en: "Version zero is this rig inside a sleeve.", fr: "La version zéro, c'est ce dispositif dans un manchon.", ar: "النسخة صفر هي هذا الجهاز داخل كُمّ." },
  { s: 16, en: "Later, a flexible board and dry electrodes.", fr: "Plus tard, une carte flexible et des électrodes sèches.", ar: "لاحقاً، لوحة إلكترونية مرنة وأقطاب جافة." },
  // 17 limits
  { s: 17, en: "Now the limits.", fr: "Maintenant, les limites.", ar: "الآن، الحدود." },
  { s: 17, en: "All human data so far is from me.", fr: "Toutes les données humaines jusqu'ici viennent de moi.", ar: "كل البيانات البشرية حتى الآن مأخوذة مني." },
  { s: 17, en: "Fatigue and adaptation are pilots.", fr: "La fatigue et l'adaptation sont des essais pilotes.", ar: "التعب والتكيّف تجارب أولية." },
  { s: 17, en: "The ladder is a simulation.", fr: "L'échelle est une simulation.", ar: "السُّلّم محاكاة." },
  { s: 17, en: "The confirmatory sessions with three to five people are planned.", fr: "Les sessions de confirmation avec trois à cinq personnes sont prévues.", ar: "جلسات التأكيد مع ثلاثة إلى خمسة أشخاص مُخطَّط لها." },
  // 18 conclusion
  { s: 18, en: "To conclude: Q1 yes. Q5 yes.", fr: "Pour conclure : Q1 oui. Q5 oui.", ar: "في الختام: س1 نعم. س5 نعم." },
  { s: 18, en: "Q2, Q3 and Q4 have first results that I will confirm.", fr: "Q2, Q3 et Q4 ont des premiers résultats que je vais confirmer.", ar: "س2 وس3 وس4 لها نتائج أولى سأؤكدها." },
  { s: 18, en: "And the best proof: the whole talk was controlled by the rig.", fr: "Et la meilleure preuve : toute la présentation a été contrôlée par le dispositif.", ar: "وأفضل دليل: العرض كله كان يُتحكَّم فيه بالجهاز." },
  // 19 thanks
  { s: 19, en: "Thank you.", fr: "Merci.", ar: "شكراً لكم." },
  { s: 19, en: "I am happy to answer questions,", fr: "Je serai heureux de répondre à vos questions,", ar: "يسعدني الإجابة عن أسئلتكم،" },
  { s: 19, en: "and you can try the rig yourself.", fr: "et vous pouvez essayer le dispositif vous-mêmes.", ar: "ويمكنكم تجربة الجهاز بأنفسكم." },
  // questions time (any slide)
  { s: 0, en: "Thank you for the question.", fr: "Merci pour la question.", ar: "شكراً على السؤال." },
  { s: 0, en: "That is a good question.", fr: "C'est une bonne question.", ar: "هذا سؤال جيد." },
  { s: 0, en: "Can you repeat the question, please?", fr: "Pouvez-vous répéter la question, s'il vous plaît ?", ar: "هل يمكنك إعادة السؤال من فضلك؟" },
  { s: 0, en: "I don't know yet.", fr: "Je ne sais pas encore.", ar: "لا أعرف بعد." },
  { s: 0, en: "This is planned for the next step.", fr: "C'est prévu pour la prochaine étape.", ar: "هذا مُخطَّط للمرحلة القادمة." },
  { s: 0, en: "Let me show you.", fr: "Je vais vous montrer.", ar: "دعوني أريكم." },
];
