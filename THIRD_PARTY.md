# Third-party parts

**Inter font** (`font/`), copyright 2016 The Inter Project Authors, [github.com/rsms/inter](https://github.com/rsms/inter). SIL Open Font License 1.1, in full in [font/OFL.txt](font/OFL.txt).

**Word list** (the `w` and `quint` parts of `data/data.json`), shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). It is a changed selection: five-letter words only, filtered, with offensive words taken out.

- Words and their order come from [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer. Its data draws on Google Books Ngrams (<http://books.google.com/ngrams>), the Leeds Internet Corpus, Wikipedia, ParaCrawl, OPUS OpenSubtitles 2018 (<http://www.opensubtitles.org/>), and the freely available SUBTLEX word lists by Marc Brysbaert et al.
- Words were checked against Webster's Second (public domain) and GCIDE, the GNU version of the Collaborative International Dictionary of English. No definitions or other dictionary text are included.

The framework files that `build.sh` downloads are used only while compiling. They are not in this repository or in the app.
