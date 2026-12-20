// backend/controllers/quizController.js
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Lesson = require('../models/Lesson');

// Quiz oluştur
exports.createQuiz = async (req, res) => {
  const { lessonId, title, description, timeLimit, passingScore, questions, attempts } = req.body;

  try {
    const lesson = await Lesson.findById(lessonId).populate({
      path: 'module',
      populate: { path: 'course' }
    });

    if (!lesson) {
      return res.status(404).json({ msg: 'Ders bulunamadı' });
    }

    // Yetki kontrolü
    if (lesson.module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu ders size ait değil' });
    }

    const quiz = new Quiz({
      title,
      description,
      course: lesson.module.course._id,
      module: lesson.module._id,
      lesson: lessonId,
      timeLimit,
      passingScore,
      questions,
      attempts
    });

    await quiz.save();

    // Derse quiz'i ekle
    lesson.quiz = quiz._id;
    await lesson.save();

    res.status(201).json(quiz);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Quiz'i getir
exports.getQuiz = async (req, res) => {
  const { quizId } = req.params;

  try {
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ msg: 'Quiz bulunamadı' });
    }

    res.json(quiz);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Quiz güncelle
exports.updateQuiz = async (req, res) => {
  const { quizId } = req.params;
  const updates = req.body;

  try {
    const quiz = await Quiz.findById(quizId).populate({
      path: 'lesson',
      populate: {
        path: 'module',
        populate: { path: 'course' }
      }
    });

    if (!quiz) {
      return res.status(404).json({ msg: 'Quiz bulunamadı' });
    }

    // Yetki kontrolü
    if (quiz.lesson.module.course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Bu quiz size ait değil' });
    }

    Object.keys(updates).forEach(key => {
      quiz[key] = updates[key];
    });

    await quiz.save();
    res.json(quiz);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Quiz sil
exports.deleteQuiz = async (req, res) => {
  const { quizId } = req.params;

  try {
    const quiz = await Quiz.findById(quizId).populate('lesson');
    if (!quiz) {
      return res.status(404).json({ msg: 'Quiz bulunamadı' });
    }

    // Dersin quiz referansını kaldır
    if (quiz.lesson) {
      quiz.lesson.quiz = null;
      await quiz.lesson.save();
    }

    await quiz.deleteOne();
    res.json({ msg: 'Quiz başarıyla silindi' });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Quiz'e başla (öğrenci) - HATA DÜZELTİLDİ
exports.startQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const studentId = req.user.id;

    console.log('🎯 Starting quiz:', { quizId, studentId });

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      console.log('❌ Quiz not found:', quizId);
      return res.status(404).json({ msg: 'Quiz not found' });
    }

    console.log('✅ Quiz found:', quiz.title);

    // Önceki denemeleri kontrol et
    const attempts = await QuizAttempt.find({
      quiz: quizId,
      student: studentId
    });

    console.log(`📊 Previous attempts: ${attempts.length}`);

    if (attempts.length >= quiz.attempts) {
      return res.status(400).json({ msg: 'Maximum attempts reached' });
    }

    const attempt = new QuizAttempt({
      quiz: quizId,
      student: studentId,
      startedAt: new Date()
    });

    await attempt.save();
    console.log('✅ Attempt created:', attempt._id);

    // Quiz sorularını gönder (doğru cevapları gizle)
    const quizForStudent = {
      ...quiz.toObject(),
      questions: quiz.questions.map(q => ({
        _id: q._id,
        question: q.question,
        type: q.type,
        options: q.type === 'multiple' ? q.options : ['True', 'False'],
        points: q.points
      }))
    };

    res.json({ attemptId: attempt._id, quiz: quizForStudent });
  } catch (err) {
    console.error('❌ Start quiz error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};

// Quiz'i tamamla (öğrenci)
exports.completeQuiz = async (req, res) => {
  const { attemptId } = req.params;
  const { answers, timeSpent } = req.body;

  try {
    const attempt = await QuizAttempt.findById(attemptId).populate('quiz');
    if (!attempt) {
      return res.status(404).json({ msg: 'Quiz denemesi bulunamadı' });
    }

    // Hesaplama
    let totalPoints = 0;
    let earnedPoints = 0;
    const processedAnswers = answers.map(answer => {
      const question = attempt.quiz.questions.id(answer.questionId);
      const isCorrect = question.correctAnswer === answer.answer;
      const points = isCorrect ? question.points : 0;

      totalPoints += question.points;
      earnedPoints += points;

      return {
        questionId: answer.questionId,
        answer: answer.answer,
        isCorrect,
        points
      };
    });

    const score = Math.round((earnedPoints / totalPoints) * 100);
    const passed = score >= attempt.quiz.passingScore;

    attempt.answers = processedAnswers;
    attempt.score = score;
    attempt.timeSpent = timeSpent;
    attempt.passed = passed;
    attempt.completedAt = new Date();

    await attempt.save();

    res.json({
      score,
      passed,
      totalQuestions: attempt.quiz.questions.length,
      correctAnswers: processedAnswers.filter(a => a.isCorrect).length
    });
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};

// Quiz sonuçlarını getir
exports.getQuizResults = async (req, res) => {
  const { quizId } = req.params;

  try {
    const attempts = await QuizAttempt.find({ quiz: quizId })
      .populate('student', 'name email')
      .sort('-completedAt');

    res.json(attempts);
  } catch (err) {
    res.status(500).json({ msg: 'Sunucu hatası', error: err.message });
  }
};