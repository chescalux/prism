# Contributing to prism

**Found a wrong number?** Open an issue with the inputs, the result you got and the result you expected. Use fictional figures. Issues are public.

**Changing a formula?** Add a test that fails before your change and passes after it, and update `docs/method.md`. If the rule comes from a standard or an agency, link it.

**Changing the interface?** Check it at 390 and 1440 pixels, in both light and dark, and with the keyboard only.

Please keep the engine free of dependencies and the page free of network requests. Run `npm test` before you open a pull request.
