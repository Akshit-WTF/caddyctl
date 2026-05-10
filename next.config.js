/** @type {import('next').NextConfig} */
module.exports = {
	reactStrictMode: true,
	output: "export",
	turbopack: {
		root: __dirname,
	},
	allowedDevOrigins: ["10.0.2.5"],
};
