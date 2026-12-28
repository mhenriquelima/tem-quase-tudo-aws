const { Router } = require('express');
const { autenticar, somenteAdmin } = require('../middlewares/auth');
const iaController = require('../controllers/ia');

const router = Router();

router.post('/assistente', iaController.assistente);
router.post('/reindexar', autenticar, somenteAdmin, iaController.reindexar);

module.exports = router;
