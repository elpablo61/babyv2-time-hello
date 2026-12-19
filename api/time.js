module.exports = (req, res) => { res.status(200).json({ message: 'Hello!', project: 'babyv2-time-hello', time: new Date().toISOString() }); };
