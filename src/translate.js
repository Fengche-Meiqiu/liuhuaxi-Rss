const axios = require('axios');

const GOOGLE_TRANSLATE_URL = 'https://translate.googleapis.com/translate_a/single';
const BING_TRANSLATE_URL = 'https://api.microsofttranslator.com/v2/ajax.svc/Translate';

async function translateWithGoogle(text, targetLang = 'zh-CN', sourceLang = 'en') {
  try {
    const response = await axios.get(GOOGLE_TRANSLATE_URL, {
      params: {
        client: 'gtx',
        sl: sourceLang,
        tl: targetLang,
        dt: 't',
        q: text
      },
      timeout: 10000
    });

    if (response.data && response.data[0]) {
      const translatedText = response.data[0]
        .map(item => item[0])
        .join('');
      return translatedText;
    }

    return text;
  } catch (error) {
    console.error('Google翻译错误:', error.message);
    throw new Error('Google翻译失败');
  }
}

async function translateWithBing(text, targetLang = 'zh-CN', sourceLang = 'en') {
  try {
    const langMap = { 'en': 'en', 'zh-CN': 'zh-CN' };
    const from = langMap[sourceLang] || 'en';
    const to = langMap[targetLang] || 'zh-CN';
    
    const response = await axios.get(BING_TRANSLATE_URL, {
      params: {
        appId: '',
        text: text,
        from: from,
        to: to
      },
      timeout: 10000,
      headers: {
        'Referer': 'https://www.bing.com/'
      }
    });

    if (response.data && response.data.d && response.data.d.results) {
      return response.data.d.results[0].translatedText;
    }

    return text;
  } catch (error) {
    console.error('Bing翻译错误:', error.message);
    throw new Error('Bing翻译失败');
  }
}

async function translateWithMyMemory(text, targetLang = 'zh-CN', sourceLang = 'en') {
  try {
    const langPair = `${sourceLang}|${targetLang}`;
    const response = await axios.get('https://api.mymemory.translated.net/get', {
      params: {
        q: text,
        langpair: langPair
      },
      timeout: 10000
    });

    if (response.data && response.data.responseStatus === 200) {
      return response.data.responseData.translatedText;
    }

    return text;
  } catch (error) {
    console.error('MyMemory翻译错误:', error.message);
    throw new Error('MyMemory翻译失败');
  }
}

async function translateWithLibreTranslate(text, targetLang = 'zh-CN', sourceLang = 'en') {
  try {
    const response = await axios.post('https://libretranslate.com/translate', {
      q: text,
      source: sourceLang === 'en' ? 'en' : 'auto',
      target: targetLang === 'zh-CN' ? 'zh' : targetLang,
      format: 'text'
    }, {
      timeout: 10000
    });

    if (response.data && response.data.translatedText) {
      return response.data.translatedText;
    }

    return text;
  } catch (error) {
    console.error('LibreTranslate翻译错误:', error.message);
    throw new Error('LibreTranslate翻译失败');
  }
}

const TRANSLATE_SERVICES = {
  google: {
    name: 'Google 翻译',
    translate: translateWithGoogle
  },
  openai: {
    name: 'OpenAI (GPT)',
    translate: async (text, apiKey, targetLang = 'zh-CN') => {
      try {
        const response = await axios.post(
          'https://api.openai.com/v1/chat/completions',
          {
            model: 'gpt-3.5-turbo',
            messages: [
              {
                role: 'system',
                content: 'You are a translator. Translate the following text to Chinese (Simplified). Only output the translated text, nothing else.'
              },
              {
                role: 'user',
                content: text
              }
            ],
            temperature: 0.3
          },
          {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 30000
          }
        );

        if (response.data && response.data.choices && response.data.choices[0]) {
          return response.data.choices[0].message.content.trim();
        }
        return text;
      } catch (error) {
        console.error('OpenAI翻译错误:', error.message);
        throw new Error('OpenAI翻译失败');
      }
    }
  },
  deepseek: {
    name: 'DeepSeek',
    translate: async (text, apiKey, targetLang = 'zh-CN') => {
      try {
        const response = await axios.post(
          'https://api.deepseek.com/v1/chat/completions',
          {
            model: 'deepseek-chat',
            messages: [
              {
                role: 'system',
                content: 'You are a translator. Translate the following text to Chinese (Simplified). Only output the translated text, nothing else.'
              },
              {
                role: 'user',
                content: text
              }
            ],
            temperature: 0.3
          },
          {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 30000
          }
        );

        if (response.data && response.data.choices && response.data.choices[0]) {
          return response.data.choices[0].message.content.trim();
        }
        return text;
      } catch (error) {
        console.error('DeepSeek翻译错误:', error.message);
        throw new Error('DeepSeek翻译失败');
      }
    }
  },
  qwen: {
    name: '阿里千问 (Qwen)',
    translate: async (text, apiKey, targetLang = 'zh-CN') => {
      try {
        const response = await axios.post(
          'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
          {
            model: 'qwen-turbo',
            messages: [
              {
                role: 'system',
                content: 'You are a translator. Translate the following text to Chinese (Simplified). Only output the translated text, nothing else.'
              },
              {
                role: 'user',
                content: text
              }
            ],
            temperature: 0.3
          },
          {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 30000
          }
        );

        if (response.data && response.data.choices && response.data.choices[0]) {
          return response.data.choices[0].message.content.trim();
        }
        return text;
      } catch (error) {
        console.error('千问翻译错误:', error.message);
        throw new Error('千问翻译失败');
      }
    }
  }
};

async function tryMultipleTranslators(text, apiKey = '', targetLang = 'zh-CN', sourceLang = 'en') {
  const translators = [
    () => translateWithGoogle(text, targetLang, sourceLang),
    () => translateWithMyMemory(text, targetLang, sourceLang)
  ];
  
  let lastError = null;
  for (const translator of translators) {
    try {
      return await translator();
    } catch (error) {
      lastError = error;
      console.error('翻译尝试失败:', error.message);
    }
  }
  
  throw lastError || new Error('所有翻译服务都失败了');
}

async function translateText(text, apiKey = '', service = 'google', targetLang = 'zh-CN', sourceLang = 'en') {
  if (!text || text.trim() === '') {
    return text;
  }

  if (!apiKey || apiKey.trim() === '' || service === 'google') {
    try {
      return await tryMultipleTranslators(text, '', targetLang, sourceLang);
    } catch (error) {
      console.error('免费翻译全部失败:', error.message);
      return text;
    }
  }

  const translateService = TRANSLATE_SERVICES[service];
  if (!translateService) {
    console.error('未知的翻译服务:', service);
    return await tryMultipleTranslators(text, '', targetLang, sourceLang);
  }

  try {
    return await translateService.translate(text, apiKey, targetLang);
  } catch (error) {
    console.error(`${translateService.name}翻译失败，尝试备用方案:`, error.message);
    return await tryMultipleTranslators(text, '', targetLang, sourceLang);
  }
}

async function translateBatch(texts, apiKey = '', service = 'google', targetLang = 'zh-CN', sourceLang = 'en') {
  const results = await Promise.all(
    texts.map(text => translateText(text, apiKey, service, targetLang, sourceLang).catch(() => text))
  );
  return results;
}

module.exports = {
  translateText,
  translateBatch,
  TRANSLATE_SERVICES
};
