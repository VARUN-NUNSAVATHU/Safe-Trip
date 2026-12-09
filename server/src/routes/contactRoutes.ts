import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { createContactSchema, updateContactSchema, idParamSchema } from '../schemas/apiSchemas.js';
import { getContacts, addContact, updateContact, deleteContact } from '../controllers/contactController.js';

const router = Router();

router.get('/', requireAuth, getContacts);
router.post('/', requireAuth, validateBody(createContactSchema), addContact);
router.patch('/:id', requireAuth, validateParams(idParamSchema), validateBody(updateContactSchema), updateContact);
router.delete('/:id', requireAuth, validateParams(idParamSchema), deleteContact);

export default router;
