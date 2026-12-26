const authorizeOwnerOrAdmin = (paramName = 'id') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (
      req.user.role === 'admin' ||
      String(req.user.userId) === String(req.params[paramName])
    ) {
      return next();
    }

    return res.status(403).json({ message: 'Forbidden: Access is denied' });
  };
};

module.exports = authorizeOwnerOrAdmin;
